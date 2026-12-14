"""Local-only reseller panel prototype. No live orders or payments."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from decimal import Decimal
import contextlib, hashlib, hmac, json, os, re, secrets, sqlite3, ssl, time
from http.cookies import SimpleCookie
from urllib.parse import urlsplit, urlencode, parse_qs
import socialone
import access
import provider_payload
import provider_sync
import game_topup
import sys
from urllib.request import Request, build_opener, HTTPRedirectHandler, HTTPSHandler
from urllib.error import URLError, HTTPError

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get('PANEL_DB', str(ROOT / 'data' / 'panel.sqlite3')))
PORT = int(os.environ.get('PANEL_PORT', '8014'))
PROVIDER_URL = 'https://24social.in.th/api/v2'
DEMO_PASSWORD = 'LocalDemo123!'
ADMIN_PASSWORD = 'LocalAdmin123!'
DEMO_ACCOUNTS = (
    ('demo@local.test','Demo Customer',DEMO_PASSWORD,'customer',25000),
    ('admin@local.test','Local Admin',ADMIN_PASSWORD,'admin',0),
)


def demo_enabled():
    return os.environ.get('SOCIALONE_DEMO','1') == '1'


def create_owner(email,password):
    email=string(email,3,120,'อีเมล').lower()
    password=string(password,12,128,'รหัสผ่าน')
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email) or email in {a[0] for a in DEMO_ACCOUNTS}:
        raise ApiError(400,'ใช้อีเมล Owner ที่ต่างจากบัญชี Demo')
    if password in (DEMO_PASSWORD,ADMIN_PASSWORD):
        raise ApiError(400,'ใช้รหัสผ่านสำหรับบัญชี Owner โดยเฉพาะ')
    with db() as connection:
        try:
            connection.execute("INSERT INTO users(email,name,password,role) VALUES(?, 'Local Owner', ?, 'admin')",
                               (email,password_hash(password)))
        except sqlite3.IntegrityError:
            raise ApiError(409,'อีเมลนี้มีบัญชีแล้ว') from None


class ApiError(Exception):
    def __init__(self, code, message):
        self.code, self.message = code, message

@contextlib.contextmanager
def db():
    with contextlib.closing(sqlite3.connect(DB, timeout=10)) as c:
        c.row_factory = sqlite3.Row
        c.execute('PRAGMA foreign_keys=ON')
        with c:
            yield c

def password_hash(pw, salt=None):
    if salt is None and os.environ.get('SOCIALONE_PASSWORD_SCHEME') == 'argon2id':
        from argon2 import PasswordHasher
        return PasswordHasher().hash(pw)
    salt = salt or secrets.token_hex(16)
    return salt + ':' + hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt), 310_000).hex()

def verify(pw, stored):
    if stored.startswith('$argon2id$'):
        from argon2 import PasswordHasher
        from argon2.exceptions import InvalidHashError, VerificationError
        try:
            return PasswordHasher().verify(stored, pw)
        except (InvalidHashError, VerificationError):
            return False
    try:
        return hmac.compare_digest(password_hash(pw, stored.split(':')[0]), stored)
    except ValueError:
        return False

def init():
    DB.parent.mkdir(parents=True, exist_ok=True)
    with db() as c:
        c.executescript('''
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','customer')), balance INTEGER NOT NULL DEFAULT 0 CHECK(balance>=0));
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, cost INTEGER NOT NULL, price INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)));
        CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), service_id INTEGER NOT NULL REFERENCES services(id), service_name TEXT NOT NULL, target TEXT NOT NULL, quantity INTEGER NOT NULL, total INTEGER NOT NULL, cost INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','processing','completed','cancelled')), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, request_id TEXT NOT NULL, UNIQUE(user_id,request_id));
        CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), kind TEXT NOT NULL, amount INTEGER NOT NULL, reference TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_id,kind,reference));
        ''')
        for email,name,pw,role,amount in (DEMO_ACCOUNTS if demo_enabled() else ()):
            if not c.execute('SELECT 1 FROM users WHERE email=?',(email,)).fetchone():
                uid=c.execute('INSERT INTO users(email,name,password,role,balance) VALUES(?,?,?,?,?)',(email,name,password_hash(pw),role,amount)).lastrowid
                if amount: c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'demo_credit',amount,'initial'))
        c.executemany('INSERT OR IGNORE INTO services(id,name,category,description,cost,price,active) VALUES(?,?,?,?,?,?,1)',[
            (101,'Social Profile Review','Consulting','แพ็กเกจจำลองสำหรับตรวจสอบและให้คำแนะนำโปรไฟล์',2500,3900),
            (102,'Content Audit','Content','แพ็กเกจจำลองสำหรับประเมินเนื้อหาและสรุปข้อเสนอแนะ',4000,5900),
            (103,'Campaign Planning','Marketing','แพ็กเกจจำลองสำหรับวางแผนแคมเปญ',7000,9900),
            (104,'Analytics Report','Analytics','แพ็กเกจจำลองสำหรับรายงานผลการตลาด',3500,4900)])

        c.commit()
        socialone.migrate(c)


def rows(c, sql, params=()): return [dict(r) for r in c.execute(sql,params).fetchall()]

def integer(value, low, high, label):
    if type(value) is not int or not low <= value <= high: raise ApiError(400, f'{label} ไม่ถูกต้อง')
    return value

def string(value, low, high, label):
    if not isinstance(value,str) or not low <= len(value.strip()) <= high: raise ApiError(400,f'{label} ไม่ถูกต้อง')
    return value.strip()

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def provider_enabled():
    return os.environ.get('SOCIAL_API_ENABLED')=='1' and bool(provider_key())


def provider_key():
    path = os.environ.get('SOCIAL_API_KEY_FILE')
    if path:
        try:
            value = Path(path).read_text(encoding='utf-8-sig').strip()
        except (OSError, UnicodeError):
            return ''
        return value if value and not value.startswith('24t_') and not any(c.isspace() for c in value) else ''
    return os.environ.get('SOCIAL_API_KEY','').strip()


class MockProvider:
    def __init__(self, connection):
        self.connection = connection

    def read(self, action):
        if action == 'services':
            return {'services': socialone.mock_catalog(self.connection)}
        if action == 'balance':
            return {'balance': '0', 'currency': 'THB', 'mode': 'mock'}
        raise ApiError(400, 'ไม่รองรับการอ่านข้อมูลนี้')

    def create_orders(self, user, data):
        return socialone.create_orders(self.connection,user,data,sys.modules[__name__])

    def order(self, user, order_id):
        return socialone.read_order(self.connection,user,order_id,sys.modules[__name__])

    def statuses(self, user, order_ids):
        orders = [self.order(user,order_id) for order_id in order_ids]
        return {order['id']: ('refunded' if order['refunded'] else order['status']) for order in orders}

    def action(self, user, data):
        return socialone.order_action(self.connection,user,data,data.get('action'),sys.modules[__name__])


class ReadOnlyProvider:
    def read(self, action):
        return provider_read(action)


def provider_read(action, order_id=None):
    # Deliberately no support for add/refill/cancel in this local prototype.
    if action not in ('services','balance','status'): raise ApiError(400,'อนุญาตเฉพาะการอ่านข้อมูล')
    fields = {'action': action}
    if action == 'status':
        if not isinstance(order_id, str) or not re.fullmatch(r'[1-9][0-9]{0,19}', order_id):
            raise ApiError(400, 'ระบุ order ID ที่บัญชีนี้มีสิทธิ์ตรวจ')
        fields['order'] = order_id
    key=provider_key()
    if not provider_enabled(): raise ApiError(400,'เปิด SOCIAL_API_ENABLED=1 และตั้งคีย์ฝั่ง Backend ก่อนใช้งาน')
    req=Request(PROVIDER_URL,data=urlencode({'key':key,**fields}).encode(),headers={'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json','User-Agent':'SocialPanelLocal/1.0'},method='POST')
    try:
        if os.environ.get('SOCIALONE_V4_HTTPX') == '1':
            import httpx

            from app.providers.http_transport import read_json
            try:
                status,result=read_json('POST',PROVIDER_URL,dict(req.header_items()),req.data.decode(),parse_float=Decimal)
            except httpx.TimeoutException:
                raise TimeoutError from None
            except httpx.HTTPError:
                raise ValueError('provider connection failed') from None
        else:
            opener=build_opener(HTTPSHandler(context=ssl.create_default_context()),NoRedirect())
            try:
                with opener.open(req, timeout=15) as response:
                    status = response.status
                    result = None
                    if 200 <= status < 300:
                        raw = response.read(5_000_001)
                        if len(raw) > 5_000_000:
                            raise ValueError('large response')
                        result = json.loads(raw, parse_float=Decimal)
            except HTTPError as error:
                with error:
                    status, result = error.code, None
            except URLError as error:
                if isinstance(error.reason, TimeoutError):
                    raise TimeoutError from None
                raise
        if status == 429:
            raise ApiError(429,'24Social จำกัดอัตราการอ่านข้อมูลชั่วคราว')
        if not 200 <= status < 300:
            raise ValueError('provider returned HTTP error')
    except TimeoutError:
        raise ApiError(504,'24Social ใช้เวลาตอบกลับเกินกำหนด') from None
    except (ValueError,OSError):
        raise ApiError(502,'ติดต่อ Provider ไม่สำเร็จ หรือข้อมูลตอบกลับไม่ถูกต้อง') from None
    if isinstance(result,dict) and 'error' in result: raise ApiError(502,'Provider ปฏิเสธคำขอ กรุณาตรวจสอบ API Key และสิทธิ์')
    try:
        validated = provider_payload.validate(action,result,key)
    except ValueError:
        raise ApiError(502,'รูปแบบข้อมูล Provider ไม่ถูกต้อง') from None
    if action == 'services' and not provider_sync.snapshot_completeness(validated)[0]:
        raise ApiError(502, 'แค็ตตาล็อก Provider ที่ได้รับไม่ครบถ้วน')
    return validated

class Handler(BaseHTTPRequestHandler):
    server_version='SocialPanelLocal/1.0'
    def log_message(self, fmt, *args):
        # No credentials or request bodies in logs.
        if len(args) == 3:
            super().log_message('%s %s', self.command, args[1])
    def respond(self, code, data, kind='application/json; charset=utf-8', cookie=None):
        content=json.dumps(data,ensure_ascii=False).encode() if kind.startswith('application/json') else data
        self.send_response(code)
        self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(content)))
        self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY'); self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://24term.in.th https://cdn.24term.in.th; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        if cookie: self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(content)
    def cookie(self):
        try:
            cookies=SimpleCookie(self.headers.get('Cookie',''))
            return cookies['panel_session'].value if 'panel_session' in cookies else ''
        except Exception: return ''
    def session(self,c,required=True,csrf=False):
        user=c.execute('SELECT u.id,u.email,u.name,u.role,u.balance,u.membership,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>? AND u.suspended=0',(socialone.session_digest(self.cookie()),int(time.time()))).fetchone()
        if not user:
            if required: raise ApiError(401,'กรุณาเข้าสู่ระบบ')
            return None
        if csrf and not hmac.compare_digest(user['csrf'].encode(),self.headers.get('X-CSRF-Token','').encode()): raise ApiError(403,'CSRF token ไม่ถูกต้อง')
        if not demo_enabled():
            for email,_,password,_,_ in DEMO_ACCOUNTS:
                if user['email']==email:
                    stored=c.execute('SELECT password FROM users WHERE id=?',(user['id'],)).fetchone()[0]
                    if verify(password,stored):
                        if required: raise ApiError(401,'บัญชีสาธิตถูกปิดใช้งาน')
                        return None
        return access.identity(c,user)
    def body(self):
        if self.headers.get('Origin') not in (f'http://127.0.0.1:{PORT}',f'http://localhost:{PORT}'):
            raise ApiError(403,'อนุญาตเฉพาะหน้าเว็บ Local ที่กำหนด')
        if self.headers.get('Content-Type','').split(';')[0]!='application/json': raise ApiError(415,'ต้องส่ง JSON')
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=65536: raise ValueError()
            b=json.loads(self.rfile.read(size))
            if not isinstance(b,dict): raise ValueError()
            return b
        except (ValueError,TypeError): raise ApiError(400,'JSON ไม่ถูกต้อง')
    def do_GET(self): self.dispatch('GET')
    def do_POST(self): self.dispatch('POST')
    def dispatch(self,method):
        try:
            if self.headers.get('Host') not in (f'127.0.0.1:{PORT}',f'localhost:{PORT}'):
                raise ApiError(403,'Local host only')
            path=urlsplit(self.path).path
            if not path.startswith('/api/'):
                static={'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','application/javascript; charset=utf-8'),'/style.css':('style.css','text/css; charset=utf-8'),'/portal.js':('portal.js','application/javascript; charset=utf-8'),'/games.js':('games.js','application/javascript; charset=utf-8')}
                if method!='GET' or path not in static: raise ApiError(404,'ไม่พบหน้า')
                filename,kind=static[path]; return self.respond(200,(ROOT/'web'/filename).read_bytes(),kind)
            data=self.body() if method=='POST' else parse_qs(urlsplit(self.path).query, max_num_fields=20)
            with db() as c:
                result,cookie=self.route(c,method,path,data)
            self.respond(200,result,cookie=cookie)
        except ValueError: self.respond(400,{'error':'คำขอไม่ถูกต้อง'})
        except ApiError as e: self.respond(e.code,{'error':e.message})
        except sqlite3.Error as e:
            print('SQLite error:',type(e).__name__,flush=True); self.respond(500,{'error':'เกิดข้อผิดพลาดฐานข้อมูล'})
        except Exception as e:
            print('Server error:',type(e).__name__,flush=True); self.respond(500,{'error':'เกิดข้อผิดพลาดภายใน'})
    def auth_rate_limit_peer(self):
        return socialone.limits.peer_identity(self.client_address[0])

    def route(self,c,m,p,d):
        if (m,p)==('GET','/api/health'):
            c.execute('SELECT 1 FROM users LIMIT 1').fetchone()
            return {'application':'SocialOne','status':'ok','mode':'mock','instance_pid':os.getpid()},None
        if (m,p)==('GET','/api/me'):
            return {'user':self.session(c,required=False),'mode':'mock','demo_enabled':demo_enabled()},None
        if m=='POST' and p in ('/api/login','/api/register'):
            try:
                peer = self.auth_rate_limit_peer()
                accepted = socialone.limits.accept_sensitive(('account-auth', 'peer', peer), 120, 60)
            except socialone.RateLimitUnavailable:
                raise ApiError(503, socialone.AUTH_RATE_LIMIT_UNAVAILABLE) from None
            if not accepted:
                raise ApiError(429,'กรุณารอก่อนลองอีกครั้ง')
            email=string(d.get('email'),3,120,'อีเมล').lower(); pw=string(d.get('password'),8,128,'รหัสผ่าน')
            if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email): raise ApiError(400,'อีเมลไม่ถูกต้อง')
            if p.endswith('register'):
                name=string(d.get('name'),2,80,'ชื่อ')
                try: registered=c.execute('INSERT INTO users(email,name,password,role) VALUES(?,?,?,?)',(email,name,password_hash(pw),'customer')).lastrowid
                except sqlite3.IntegrityError: raise ApiError(409,'อีเมลนี้มีบัญชีแล้ว')
                if d.get('referral'):
                    code=string(d['referral'],6,40,'โค้ดแนะนำเพื่อน')
                    if not re.fullmatch(r'DEMO-[1-9][0-9]{0,9}',code):
                        raise ApiError(400,'โค้ดแนะนำเพื่อนไม่ถูกต้อง')
                    inviter=int(code[5:])
                    if inviter==registered or not c.execute("SELECT 1 FROM users WHERE id=? AND role='customer' AND suspended=0",(inviter,)).fetchone():
                        raise ApiError(400,'โค้ดแนะนำเพื่อนไม่ถูกต้อง')
                    c.execute('INSERT INTO referrals(user_id,inviter_id) VALUES(?,?)',(registered,inviter))
            u=c.execute('SELECT * FROM users WHERE email=?',(email,)).fetchone()
            if not demo_enabled() and any(email==a[0] and pw==a[2] for a in DEMO_ACCOUNTS):
                raise ApiError(401,'อีเมลหรือรหัสผ่านไม่ถูกต้อง')
            if not u or not verify(pw,u['password']) or u['suspended']: raise ApiError(401,'อีเมลหรือรหัสผ่านไม่ถูกต้อง')
            token=secrets.token_urlsafe(32); csrf=secrets.token_urlsafe(24)
            c.execute('DELETE FROM sessions WHERE expires<=? OR token=?',(int(time.time()),socialone.session_digest(self.cookie())))
            c.execute('INSERT INTO sessions VALUES(?,?,?,?)',(socialone.session_digest(token),u['id'],csrf,int(time.time())+43200))
            return {'user':access.identity(c,{**{k:u[k] for k in ('id','email','name','role','balance','membership')},'csrf':csrf})},f'panel_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200'
        resource=p.removeprefix('/api/')
        extensions={'quote','mock-orders','order-action','payment','profile','password','checkin','ticket',
                    'admin/user','admin/coupon','admin/announcement','admin/faq','admin/ticket','admin/catalog','admin/settings','admin/backup','admin/role','admin/role-assignment','admin/draft-review','admin/wallet-adjust'}
        writes=(extensions - {'quote','admin/backup'}) | {'order','cancel','topup','admin/service','admin/advance'}
        game_write=resource in game_topup.POSTS and resource not in ('admin/game-provider','admin/game-existing-status','admin/game-v2-status','admin/game-live-intent','game-quote')
        if m=='POST' and (resource in writes or game_write):
            c.execute('BEGIN IMMEDIATE')
        u=self.session(c,csrf=m=='POST')
        if resource.startswith('admin/'):
            access.authorize_admin(u,m,resource,sys.modules[__name__])
        uid=u['id']
        if (m,resource)==('POST','admin/live-order'):
            socialone.audit(c,uid,'live_order_blocked','spending_limit_zero')
            c.commit()
            raise ApiError(403,'CONTROLLED LIVE TEST ปิดอยู่ วงเงินจริงเป็นศูนย์')
        if m=='POST' and resource in ('mock-orders','order') and d.get('mode','TEST')!='TEST':
            raise ApiError(400,'เลือกได้เฉพาะ TEST MODE')
        if (m=='GET' and resource in game_topup.READS) or (m=='POST' and resource in game_topup.POSTS):
            return game_topup.route(c,u,m,resource,d,sys.modules[__name__]),None
        if m=='GET' and resource=='mock-status':
            values=d.get('id',[])
            if not values or len(values)>20: raise ApiError(400,'กรอกรหัสคำสั่งซื้อ 1 ถึง 20 รายการ')
            ids=[integer(int(value),1,2**31-1,'คำสั่งซื้อ') for value in values]
            return {'statuses':MockProvider(c).statuses(u,ids)},None
        if m=='GET' and resource in {'portal','order-detail','admin/operations'}:
            return socialone.portal_get(c,u,resource,d,sys.modules[__name__]),None
        if m=='POST' and resource in extensions:
            if resource=='order-action':
                return MockProvider(c).action(u,d),None
            if resource=='mock-orders':
                if u['role']!='customer': raise ApiError(403,'เฉพาะบัญชีลูกค้า')
                try:
                    return {'orders':MockProvider(c).create_orders(u,d)},None
                except TimeoutError:
                    raise ApiError(504,'Mock Provider ตอบกลับช้า กรุณาลองใหม่') from None
            return socialone.portal_post(c,u,resource,d,sys.modules[__name__]),None
        if (m,p)==('POST','/api/logout'):
            c.execute('DELETE FROM sessions WHERE token=?',(socialone.session_digest(self.cookie()),)); return {'ok':True},'panel_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'
        if (m,p)==('GET','/api/services'):
            return MockProvider(c).read('services'),None
        if (m,p)==('GET','/api/orders'):
            return {'orders':rows(c,'SELECT id,service_name,target,quantity,total,CASE WHEN id IN (SELECT order_id FROM refunded_orders) THEN \'refunded\' ELSE status END AS status,created FROM orders WHERE user_id=? ORDER BY id DESC',(uid,))},None
        if (m,p)==('GET','/api/wallet'):
            # Read balance and entries in the same snapshot, including an empty ledger.
            entries = c.execute('''SELECT u.balance, l.kind, l.amount, l.reference, l.created
                                   FROM users u LEFT JOIN ledger l ON l.user_id=u.id
                                   WHERE u.id=? ORDER BY l.id DESC''', (uid,)).fetchall()
            if not entries:
                raise ApiError(401, 'ต้องเข้าสู่ระบบ')
            ledger = [{field: entry[field] for field in ('kind', 'amount', 'reference', 'created')}
                      for entry in entries if entry['kind'] is not None]
            return {'balance': entries[0]['balance'], 'ledger': ledger}, None
        if m=='POST' and p in ('/api/topup','/api/order','/api/cancel'):
            if u['role']!='customer': raise ApiError(403,'เฉพาะบัญชีลูกค้า')
            if p=='/api/topup':
                amount=integer(d.get('amount'),100,1000000,'เครดิตทดลอง'); ref=string(d.get('request_id'),16,80,'รหัสธุรกรรม')
                exists=c.execute('SELECT amount FROM ledger WHERE user_id=? AND kind=? AND reference=?',(uid,'demo_topup',ref)).fetchone()
                if exists and exists['amount']!=amount: raise ApiError(409,'รหัสธุรกรรมถูกใช้กับยอดอื่นแล้ว')
                # Both simulators share demo_topup entries. A payment receipt cannot
                # be replayed as a direct credit, even for the same amount.
                if c.execute('SELECT 1 FROM demo_payments WHERE user_id=? AND reference=?',(uid,ref)).fetchone():
                    raise ApiError(409,'รหัสธุรกรรมถูกใช้แล้ว')
                if not exists:
                    c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'demo_topup',amount,ref)); c.execute('UPDATE users SET balance=balance+? WHERE id=?',(amount,uid))
                return {'ok':True,'balance':c.execute('SELECT balance FROM users WHERE id=?',(uid,)).fetchone()[0]},None
            if p=='/api/order':
                sid=integer(d.get('service_id'),1,2**31-1,'บริการ'); qty=integer(d.get('quantity'),1,1000000,'จำนวนแพ็กเกจ'); target=string(d.get('target'),1,500,'ลิงก์หรือรายละเอียด'); ref=string(d.get('request_id'),16,80,'รหัสคำสั่งซื้อ')
                old=c.execute('SELECT * FROM orders WHERE user_id=? AND request_id=?',(uid,ref)).fetchone()
                api=sys.modules[__name__]
                tracks_coupon=hasattr(type(c),'coupon_discount')
                if old:
                    if (old['service_id'],old['quantity'],old['target'])!=(sid,qty,target): raise ApiError(409,'รหัสคำสั่งซื้อถูกใช้กับข้อมูลอื่นแล้ว')
                    # Original direct receipts did not store coupon details. Match their
                    # original replay tuple without re-quoting or writing a second charge.
                    if not tracks_coupon or (not old['coupon_recorded'] and old['coupon'] is None):
                        return {'order':old['id'],'status':old['status'],'duplicate':True},None
                    code=socialone.service_coupon_code(d,api)
                    if (old['coupon'] or '')!=code:
                        raise ApiError(409,'รหัสคำสั่งซื้อถูกใช้กับข้อมูลอื่นแล้ว')
                    if (code or 'expected_total' in d) and integer(d.get('expected_total'),1,2**53-1,'ยอดที่ยืนยัน')!=old['total']:
                        raise ApiError(409,'รหัสคำสั่งซื้อถูกใช้กับยอดอื่นแล้ว')
                    return {'order':old['id'],'status':old['status'],'duplicate':True},None
                code=socialone.service_coupon_code(d,api)
                s=socialone.sellable_service(c,sid)
                if not s: raise ApiError(400,'ไม่พบบริการที่เปิดให้ใช้')
                integer(qty,s['minimum'],s['maximum'],'จำนวนแพ็กเกจ')
                # Keep the compatibility checkout consistent with the canonical
                # quote: exact provider rate units, discounts and cost floors.
                total=socialone.quote(c,u,d,api,lock_coupon=True)[2]['total']
                if (code or 'expected_total' in d) and integer(d.get('expected_total'),1,2**53-1,'ยอดที่ยืนยัน')!=total:
                    raise ApiError(409,'ราคาเปลี่ยนแล้ว กรุณาตรวจสอบราคาอีกครั้ง')
                if not c.execute('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',(total,uid,total)).rowcount: raise ApiError(400,'เครดิตทดลองไม่เพียงพอ')
                oid=c.execute('INSERT INTO orders(user_id,service_id,service_name,target,quantity,total,cost,status,request_id) VALUES(?,?,?,?,?,?,?,?,?)',(uid,sid,s['name'],target,qty,total,socialone.service_cost(s,qty),'pending',ref)).lastrowid
                if tracks_coupon:
                    c.execute('UPDATE orders SET coupon=?,coupon_recorded=TRUE WHERE id=?',(code or None,oid))
                c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'order',-total,str(oid)))
                return {'order':oid,'status':'pending'},None
            socialone.order_action(c,u,d,'cancel',sys.modules[__name__])
            return {'ok':True,'status':'cancelled'},None
        if (m,p)==('GET','/api/admin/dashboard'):
            stats=dict(c.execute("SELECT count(*) orders,coalesce(sum(CASE WHEN status='completed' THEN total ELSE 0 END),0) revenue,coalesce(sum(CASE WHEN status='completed' THEN total-cost ELSE 0 END),0) gross_profit FROM orders WHERE mode='TEST' AND id NOT IN (SELECT order_id FROM refunded_orders)").fetchone())
            stats['orders']=c.execute('SELECT count(*) FROM orders').fetchone()[0]
            stats['active_users']=c.execute('SELECT count(*) FROM users WHERE suspended=0').fetchone()[0]
            stats['total_users']=c.execute('SELECT count(*) FROM users').fetchone()[0]
            stats['status_summary']=rows(c,"""SELECT CASE WHEN id IN (SELECT order_id FROM refunded_orders)
                THEN 'refunded' ELSE status END AS current_status,count(*) AS total FROM orders GROUP BY current_status""")
            stats['customers']=c.execute("SELECT count(*) FROM users WHERE role='customer'").fetchone()[0]
            if not access.can(u,'finance'):
                stats.pop('revenue')
                stats.pop('gross_profit')
            else:
                stats['test_data_class']='SIMULATED'
            if not access.can(u,'orders'):
                stats.pop('orders')
                stats.pop('status_summary')
            if not access.can(u,'users'):
                for key in ('active_users','total_users','customers'): stats.pop(key)
            return {'stats':stats,'orders':rows(c,'SELECT o.id,o.service_name,o.quantity,o.total,CASE WHEN o.id IN (SELECT order_id FROM refunded_orders) THEN \'refunded\' ELSE o.status END AS status,o.created,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC') if access.can(u,'orders') else [],
                'services':rows(c,'SELECT * FROM services ORDER BY id') if access.can(u,'catalog') else [],'provider_configured':access.can(u,'provider') and provider_enabled() and socialone.provider_allowed(c),
                'mock_provider':MockProvider(c).read('balance') if access.can(u,'provider') else None},None
        if (m,p)==('POST','/api/admin/service'):
            sid=integer(d.get('id'),1,2**31-1,'บริการ'); price=integer(d.get('price'),1,10000000,'ราคา'); active=integer(d.get('active'),0,1,'สถานะ')
            mapping=c.execute('SELECT external_id FROM services WHERE id=?',(sid,)).fetchone()
            if active and mapping and mapping['external_id'] and not provider_sync.is_reviewed(c,mapping['external_id']):
                raise ApiError(409,'ต้องตรวจสิทธิ์บริการ Draft ก่อนเผยแพร่เป็น Mock')
            if not c.execute('UPDATE services SET price=?,active=? WHERE id=? AND cost<=? AND minimum_price<=?',(price,active,sid,price,price)).rowcount: raise ApiError(400,'ไม่พบรายการหรือราคาต่ำกว่าต้นทุน')
            socialone.audit(c,uid,'service_update',sid)
            return {'ok':True},None
        if (m,p)==('POST','/api/admin/advance'):
            oid=integer(d.get('order_id'),1,2**31-1,'คำสั่งซื้อ')
            o=c.execute('SELECT status FROM orders WHERE id=?',(oid,)).fetchone(); expected=d.get('expected_status')
            if not o: raise ApiError(404,'ไม่พบคำสั่งซื้อ')
            next_status={'pending':'processing','processing':'completed'}.get(o['status'])
            if o['status']!=expected or not next_status: raise ApiError(409,'สถานะเปลี่ยนแล้ว กรุณาโหลดใหม่')
            c.execute('UPDATE orders SET status=? WHERE id=?',(next_status,oid)); socialone.audit(c,uid,'order_advance',oid); return {'ok':True,'status':next_status},None
        if (m,p)==('POST','/api/admin/provider'):
            action=d.get('action')
            if action not in ('services','balance'): raise ApiError(400,'อนุญาตเฉพาะการอ่านข้อมูล')
            if not socialone.provider_allowed(c): raise ApiError(400,'Provider ถูกปิดจากการตั้งค่า Local')
            if not socialone.limits.accept(('provider',action),4,60):
                raise ApiError(429,'กรุณารอก่อนอ่านข้อมูล Provider อีกครั้ง')
            with game_topup.provider_read_lock(c, provider_sync.read_lock) as defer_commit:
                importing = action=='services' and d.get('import_drafts') is True
                if importing and not provider_sync.catalog_sync_available(c, '24social'):
                    raise ApiError(409,'กำลังซิงก์แค็ตตาล็อก 24Social')
                try:
                    result=ReadOnlyProvider().read(action)
                    summary=None
                    if importing:
                        c.execute('BEGIN IMMEDIATE')
                        summary=provider_sync.sync_catalog(c,result)
                        if not summary['complete']:
                            raise ApiError(502,'แค็ตตาล็อก Provider ที่ได้รับไม่ครบถ้วน')
                        socialone.audit(c,uid,'provider_sync','24social')
                except ApiError as error:
                    c.rollback()
                    if action=='services':
                        failure=json.dumps({'origin':'manual','http_status':error.code})
                        c.execute("INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services','read_failed',?)",
                                  (failure,))
                    else:
                        c.execute('INSERT INTO provider_sync_log(action,outcome) VALUES(?,?)',(action,str(error.code)))
                    c.commit()
                    raise
                if action=='balance':
                    provider_sync.store_balance(c,result)
                receipt = {**summary, 'origin':'manual',
                           'source_hashes':provider_sync.source_fingerprints(result['services'])} if summary else None
                c.execute("INSERT INTO provider_sync_log(action,outcome,summary) VALUES(?,'ok',?)",
                          (action,json.dumps(receipt) if receipt is not None else None))
                if not defer_commit:
                    c.commit()
            return {'mode':'read_only','result':result,'sync':summary},None
        raise ApiError(404,'ไม่พบ API')

if __name__=='__main__':
    if PORT in (8000, 18014, 18015):
        raise SystemExit('Choose an unused legacy PANEL_PORT outside the V4 storefront and QA ports.')
    import argparse
    import getpass
    cli=argparse.ArgumentParser(description='Start the local SocialOne server')
    cli.add_argument('--create-owner',metavar='EMAIL',help='Create a local Owner interactively')
    options=cli.parse_args()
    init()
    if options.create_owner:
        try:
            secret=getpass.getpass('Owner password: ')
            if secret != getpass.getpass('Confirm password: '):
                raise ApiError(400,'รหัสผ่านยืนยันไม่ตรงกัน')
            create_owner(options.create_owner,secret)
        except ApiError as error:
            cli.exit(1,error.message+'\n')
        print('Local Owner created.')
        raise SystemExit(0)
    print(f'SocialOne • http://127.0.0.1:{PORT}\nMock mode only | Demo credentials are for localhost only.',flush=True)
    from threading import Event, Thread
    stop_polling=Event()
    poller=Thread(target=game_topup.poll_loop,args=(sys.modules[__name__],stop_polling),daemon=True)
    syncer=Thread(target=game_topup.sync_loop,args=(sys.modules[__name__],stop_polling),daemon=True)
    with ThreadingHTTPServer(('127.0.0.1',PORT),Handler) as httpd:
        poller.start()
        syncer.start()
        try: httpd.serve_forever()
        except KeyboardInterrupt: pass
        finally: stop_polling.set()
