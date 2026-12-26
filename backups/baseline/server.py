"""Local-only reseller panel prototype. No live orders or payments."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import contextlib, hashlib, hmac, json, os, re, secrets, sqlite3, ssl, time
from http.cookies import SimpleCookie
from urllib.parse import urlsplit, urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler, HTTPSHandler
from urllib.error import URLError, HTTPError

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get('PANEL_DB', str(ROOT / 'data' / 'panel.sqlite3')))
PORT = int(os.environ.get('PANEL_PORT', '8000'))
PROVIDER_URL = 'https://24social.in.th/api/v2'
DEMO_PASSWORD = 'LocalDemo123!'
ADMIN_PASSWORD = 'LocalAdmin123!'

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
    salt = salt or secrets.token_hex(16)
    return salt + ':' + hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt), 310_000).hex()

def verify(pw, stored):
    return hmac.compare_digest(password_hash(pw, stored.split(':')[0]), stored)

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
        for email,name,pw,role,amount in [('demo@local.test','Demo Customer',DEMO_PASSWORD,'customer',25000),('admin@local.test','Local Admin',ADMIN_PASSWORD,'admin',0)]:
            if not c.execute('SELECT 1 FROM users WHERE email=?',(email,)).fetchone():
                uid=c.execute('INSERT INTO users(email,name,password,role,balance) VALUES(?,?,?,?,?)',(email,name,password_hash(pw),role,amount)).lastrowid
                if amount: c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'demo_credit',amount,'initial'))
        c.executemany('INSERT OR IGNORE INTO services VALUES(?,?,?,?,?,?,1)',[
            (101,'Social Profile Review','Consulting','แพ็กเกจจำลองสำหรับตรวจสอบและให้คำแนะนำโปรไฟล์',2500,3900),
            (102,'Content Audit','Content','แพ็กเกจจำลองสำหรับประเมินเนื้อหาและสรุปข้อเสนอแนะ',4000,5900),
            (103,'Campaign Planning','Marketing','แพ็กเกจจำลองสำหรับวางแผนแคมเปญ',7000,9900),
            (104,'Analytics Report','Analytics','แพ็กเกจจำลองสำหรับรายงานผลการตลาด',3500,4900)])

def rows(c, sql, params=()): return [dict(r) for r in c.execute(sql,params).fetchall()]

def integer(value, low, high, label):
    if type(value) is not int or not low <= value <= high: raise ApiError(400, f'{label} ไม่ถูกต้อง')
    return value

def string(value, low, high, label):
    if not isinstance(value,str) or not low <= len(value.strip()) <= high: raise ApiError(400,f'{label} ไม่ถูกต้อง')
    return value.strip()

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def provider_read(action):
    # Deliberately no support for add/refill/cancel in this local prototype.
    if action not in ('services','balance'): raise ApiError(400,'อนุญาตเฉพาะการอ่านข้อมูล')
    key=os.environ.get('SOCIAL_API_KEY','').strip()
    if not key: raise ApiError(400,'ยังไม่ได้ตั้ง SOCIAL_API_KEY ที่เครื่อง Backend')
    req=Request(PROVIDER_URL,data=urlencode({'key':key,'action':action}).encode(),headers={'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json','User-Agent':'SocialPanelLocal/1.0'},method='POST')
    try:
        opener=build_opener(HTTPSHandler(context=ssl.create_default_context()),NoRedirect())
        with opener.open(req, timeout=15) as response:
            raw=response.read(5_000_001)
            if len(raw)>5_000_000: raise ValueError('large response')
        result=json.loads(raw)
    except (URLError,HTTPError,TimeoutError,ValueError,OSError):
        raise ApiError(502,'ติดต่อ Provider ไม่สำเร็จ หรือข้อมูลตอบกลับไม่ถูกต้อง')
    if isinstance(result,dict) and 'error' in result: raise ApiError(502,'Provider ปฏิเสธคำขอ กรุณาตรวจสอบ API Key และสิทธิ์')
    if action=='balance':
        if not isinstance(result,dict) or 'balance' not in result: raise ApiError(502,'รูปแบบ Balance ไม่ถูกต้อง')
        return {k:str(result[k])[:80] for k in ('balance','currency') if k in result}
    if not isinstance(result,list): raise ApiError(502,'รูปแบบ Services ไม่ถูกต้อง')
    allowed=('service','name','type','category','rate','min','max','refill','cancel')
    return {'count':len(result),'services':[{k:str(item[k])[:300] for k in allowed if k in item} for item in result[:500] if isinstance(item,dict)],'truncated':len(result)>500}

class Handler(BaseHTTPRequestHandler):
    server_version='SocialPanelLocal/1.0'
    def log_message(self, fmt, *args):
        # No credentials or request bodies in logs.
        super().log_message(fmt,*args)
    def respond(self, code, data, kind='application/json; charset=utf-8', cookie=None):
        content=json.dumps(data,ensure_ascii=False).encode() if kind.startswith('application/json') else data
        self.send_response(code)
        self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(content)))
        self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY'); self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        if cookie: self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(content)
    def cookie(self):
        try:
            cookies=SimpleCookie(self.headers.get('Cookie',''))
            return cookies['panel_session'].value if 'panel_session' in cookies else ''
        except Exception: return ''
    def session(self,c,required=True,admin=False,csrf=False):
        user=c.execute('SELECT u.id,u.email,u.name,u.role,u.balance,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?',(self.cookie(),int(time.time()))).fetchone()
        if not user:
            if required: raise ApiError(401,'กรุณาเข้าสู่ระบบ')
            return None
        if admin and user['role']!='admin': raise ApiError(403,'ต้องใช้สิทธิ์ผู้ดูแลระบบ')
        if csrf and not hmac.compare_digest(user['csrf'],self.headers.get('X-CSRF-Token','')): raise ApiError(403,'CSRF token ไม่ถูกต้อง')
        return dict(user)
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
                static={'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','application/javascript; charset=utf-8'),'/style.css':('style.css','text/css; charset=utf-8')}
                if method!='GET' or path not in static: raise ApiError(404,'ไม่พบหน้า')
                filename,kind=static[path]; return self.respond(200,(ROOT/'web'/filename).read_bytes(),kind)
            data=self.body() if method=='POST' else {}
            with db() as c:
                result,cookie=self.route(c,method,path,data)
            self.respond(200,result,cookie=cookie)
        except ApiError as e: self.respond(e.code,{'error':e.message})
        except sqlite3.Error as e:
            print('SQLite error:',type(e).__name__,flush=True); self.respond(500,{'error':'เกิดข้อผิดพลาดฐานข้อมูล'})
        except Exception as e:
            print('Server error:',type(e).__name__,flush=True); self.respond(500,{'error':'เกิดข้อผิดพลาดภายใน'})
    def route(self,c,m,p,d):
        if (m,p)==('GET','/api/me'):
            return {'user':self.session(c,required=False),'mode':'mock'},None
        if m=='POST' and p in ('/api/login','/api/register'):
            email=string(d.get('email'),3,120,'อีเมล').lower(); pw=string(d.get('password'),8,128,'รหัสผ่าน')
            if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email): raise ApiError(400,'อีเมลไม่ถูกต้อง')
            if p.endswith('register'):
                name=string(d.get('name'),2,80,'ชื่อ')
                try: c.execute('INSERT INTO users(email,name,password,role) VALUES(?,?,?,?)',(email,name,password_hash(pw),'customer'))
                except sqlite3.IntegrityError: raise ApiError(409,'อีเมลนี้มีบัญชีแล้ว')
            u=c.execute('SELECT * FROM users WHERE email=?',(email,)).fetchone()
            if not u or not verify(pw,u['password']): raise ApiError(401,'อีเมลหรือรหัสผ่านไม่ถูกต้อง')
            token=secrets.token_urlsafe(32); csrf=secrets.token_urlsafe(24)
            c.execute('DELETE FROM sessions WHERE expires<=? OR token=?',(int(time.time()),self.cookie()))
            c.execute('INSERT INTO sessions VALUES(?,?,?,?)',(token,u['id'],csrf,int(time.time())+43200))
            return {'user':{**{k:u[k] for k in ('id','email','name','role','balance')},'csrf':csrf}},f'panel_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200'
        u=self.session(c,admin=p.startswith('/api/admin/'),csrf=m=='POST')
        uid=u['id']
        if (m,p)==('POST','/api/logout'):
            c.execute('DELETE FROM sessions WHERE token=?',(self.cookie(),)); return {'ok':True},'panel_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'
        if (m,p)==('GET','/api/services'):
            return {'services':rows(c,'SELECT id,name,category,description,price FROM services WHERE active=1 ORDER BY id')},None
        if (m,p)==('GET','/api/orders'):
            return {'orders':rows(c,'SELECT id,service_name,target,quantity,total,status,created FROM orders WHERE user_id=? ORDER BY id DESC',(uid,))},None
        if (m,p)==('GET','/api/wallet'):
            return {'balance':u['balance'],'ledger':rows(c,'SELECT kind,amount,reference,created FROM ledger WHERE user_id=? ORDER BY id DESC',(uid,))},None
        if m=='POST' and p in ('/api/topup','/api/order','/api/cancel'):
            if u['role']!='customer': raise ApiError(403,'เฉพาะบัญชีลูกค้า')
            c.execute('BEGIN IMMEDIATE')
            if p=='/api/topup':
                amount=integer(d.get('amount'),100,1000000,'เครดิตทดลอง'); ref=string(d.get('request_id'),16,80,'รหัสธุรกรรม')
                exists=c.execute('SELECT amount FROM ledger WHERE user_id=? AND kind=? AND reference=?',(uid,'demo_topup',ref)).fetchone()
                if exists and exists['amount']!=amount: raise ApiError(409,'รหัสธุรกรรมถูกใช้กับยอดอื่นแล้ว')
                if not exists:
                    c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'demo_topup',amount,ref)); c.execute('UPDATE users SET balance=balance+? WHERE id=?',(amount,uid))
                return {'ok':True,'balance':c.execute('SELECT balance FROM users WHERE id=?',(uid,)).fetchone()[0]},None
            if p=='/api/order':
                sid=integer(d.get('service_id'),1,2**31-1,'บริการ'); qty=integer(d.get('quantity'),1,100,'จำนวนแพ็กเกจ'); target=string(d.get('target'),1,500,'ลิงก์หรือรายละเอียด'); ref=string(d.get('request_id'),16,80,'รหัสคำสั่งซื้อ')
                old=c.execute('SELECT * FROM orders WHERE user_id=? AND request_id=?',(uid,ref)).fetchone()
                if old:
                    if (old['service_id'],old['quantity'],old['target'])!=(sid,qty,target): raise ApiError(409,'รหัสคำสั่งซื้อถูกใช้กับข้อมูลอื่นแล้ว')
                    return {'order':old['id'],'status':old['status'],'duplicate':True},None
                s=c.execute('SELECT * FROM services WHERE id=? AND active=1',(sid,)).fetchone()
                if not s: raise ApiError(400,'ไม่พบบริการที่เปิดให้ใช้')
                total=s['price']*qty
                if not c.execute('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',(total,uid,total)).rowcount: raise ApiError(400,'เครดิตทดลองไม่เพียงพอ')
                oid=c.execute('INSERT INTO orders(user_id,service_id,service_name,target,quantity,total,cost,status,request_id) VALUES(?,?,?,?,?,?,?,?,?)',(uid,sid,s['name'],target,qty,total,s['cost']*qty,'pending',ref)).lastrowid
                c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'order',-total,str(oid)))
                return {'order':oid,'status':'pending'},None
            oid=integer(d.get('order_id'),1,2**31-1,'คำสั่งซื้อ'); o=c.execute('SELECT * FROM orders WHERE id=? AND user_id=?',(oid,uid)).fetchone()
            if not o: raise ApiError(404,'ไม่พบคำสั่งซื้อ')
            if o['status']=='cancelled': return {'ok':True,'status':'cancelled'},None
            if o['status']!='pending': raise ApiError(409,'ยกเลิกได้เฉพาะรายการรอดำเนินการ')
            c.execute("UPDATE orders SET status='cancelled' WHERE id=?",(oid,)); c.execute('UPDATE users SET balance=balance+? WHERE id=?',(o['total'],uid)); c.execute('INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,?,?,?)',(uid,'refund',o['total'],str(oid)))
            return {'ok':True,'status':'cancelled'},None
        if (m,p)==('GET','/api/admin/dashboard'):
            stats=dict(c.execute("SELECT count(*) orders,coalesce(sum(CASE WHEN status='completed' THEN total ELSE 0 END),0) revenue,coalesce(sum(CASE WHEN status='completed' THEN total-cost ELSE 0 END),0) gross_profit FROM orders").fetchone())
            stats['customers']=c.execute("SELECT count(*) FROM users WHERE role='customer'").fetchone()[0]
            return {'stats':stats,'orders':rows(c,'SELECT o.id,o.service_name,o.quantity,o.total,o.status,o.created,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC'),'services':rows(c,'SELECT * FROM services ORDER BY id'),'provider_configured':bool(os.environ.get('SOCIAL_API_KEY','').strip())},None
        if (m,p)==('POST','/api/admin/service'):
            sid=integer(d.get('id'),1,2**31-1,'บริการ'); price=integer(d.get('price'),1,10000000,'ราคา'); active=integer(d.get('active'),0,1,'สถานะ')
            if not c.execute('UPDATE services SET price=?,active=? WHERE id=? AND cost<=?',(price,active,sid,price)).rowcount: raise ApiError(400,'ไม่พบรายการหรือราคาต่ำกว่าต้นทุน')
            return {'ok':True},None
        if (m,p)==('POST','/api/admin/advance'):
            oid=integer(d.get('order_id'),1,2**31-1,'คำสั่งซื้อ'); c.execute('BEGIN IMMEDIATE')
            o=c.execute('SELECT status FROM orders WHERE id=?',(oid,)).fetchone(); expected=d.get('expected_status')
            if not o: raise ApiError(404,'ไม่พบคำสั่งซื้อ')
            next_status={'pending':'processing','processing':'completed'}.get(o['status'])
            if o['status']!=expected or not next_status: raise ApiError(409,'สถานะเปลี่ยนแล้ว กรุณาโหลดใหม่')
            c.execute('UPDATE orders SET status=? WHERE id=?',(next_status,oid)); return {'ok':True,'status':next_status},None
        if (m,p)==('POST','/api/admin/provider'):
            return {'mode':'read_only','result':provider_read(d.get('action'))},None
        raise ApiError(404,'ไม่พบ API')

if __name__=='__main__':
    init()
    print(f'Social Panel Local • http://127.0.0.1:{PORT}\nMock mode only | Demo credentials are for localhost only.',flush=True)
    with ThreadingHTTPServer(('127.0.0.1',PORT),Handler) as httpd:
        try: httpd.serve_forever()
        except KeyboardInterrupt: pass
