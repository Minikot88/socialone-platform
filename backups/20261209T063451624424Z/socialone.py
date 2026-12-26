"""SocialOne features layered on the original local panel."""
from collections import defaultdict, deque
from threading import Lock
from urllib.parse import urlsplit
from contextlib import closing
from datetime import datetime, timezone
import hashlib
import json
import re
import sqlite3
import time

import access


class RateLimits:
    def __init__(self):
        self.lock = Lock()
        self.requests = defaultdict(deque)

    def accept(self, scope, maximum, window):
        with self.lock:
            now = time.monotonic()
            timestamps = self.requests[scope]
            while timestamps and timestamps[0] <= now - window:
                timestamps.popleft()
            if len(timestamps) >= maximum:
                return False
            timestamps.append(now)
            return True


limits = RateLimits()


def migrate(c):
    """Add columns and features in a single transaction; preserve legacy IDs."""
    c.execute('BEGIN IMMEDIATE')
    for table, columns in {
        'users': {'suspended': 'INTEGER NOT NULL DEFAULT 0',
                  'membership': "TEXT NOT NULL DEFAULT 'standard'"},
        'services': {'platform': "TEXT NOT NULL DEFAULT 'Digital'",
                     'unit': "TEXT NOT NULL DEFAULT 'แพ็กเกจ'",
                     'minimum': 'INTEGER NOT NULL DEFAULT 1',
                     'maximum': 'INTEGER NOT NULL DEFAULT 100',
                     'refill': 'INTEGER NOT NULL DEFAULT 1',
                     'cancel': 'INTEGER NOT NULL DEFAULT 1',
                     'review': "TEXT NOT NULL DEFAULT 'mock'",
                     'external_id': 'TEXT'}, 
    }.items():
        existing = {row['name'] for row in c.execute(f'PRAGMA table_info({table})')}
        for name, declaration in columns.items():
            if name not in existing:
                c.execute(f'ALTER TABLE {table} ADD COLUMN {name} {declaration}')
    statements = (
        """CREATE TABLE IF NOT EXISTS memberships(
            id TEXT PRIMARY KEY,label TEXT NOT NULL, discount INTEGER NOT NULL CHECK(discount BETWEEN 0 AND 50))""",
        """CREATE TABLE IF NOT EXISTS coupons(
            code TEXT PRIMARY KEY,discount INTEGER NOT NULL CHECK(discount BETWEEN 1 AND 50),
            active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)))""",
        """CREATE TABLE IF NOT EXISTS order_events(
            id INTEGER PRIMARY KEY,order_id INTEGER NOT NULL REFERENCES orders(id),status TEXT NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS refills(
            order_id INTEGER PRIMARY KEY REFERENCES orders(id),status TEXT NOT NULL DEFAULT 'pending',
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS refunded_orders(
            order_id INTEGER PRIMARY KEY REFERENCES orders(id),created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS demo_payments(
            user_id INTEGER NOT NULL REFERENCES users(id),reference TEXT NOT NULL,channel TEXT NOT NULL,
            amount INTEGER NOT NULL CHECK(amount>0),created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(user_id,reference))""",
        """CREATE TABLE IF NOT EXISTS checkins(
            user_id INTEGER NOT NULL REFERENCES users(id),day TEXT NOT NULL,PRIMARY KEY(user_id,day))""",
        """CREATE TABLE IF NOT EXISTS tickets(
            id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),subject TEXT NOT NULL,
            message TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',reply TEXT,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS announcements(
            id INTEGER PRIMARY KEY,title TEXT NOT NULL,message TEXT NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS faq(
            id INTEGER PRIMARY KEY,question TEXT NOT NULL,answer TEXT NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS audit_log(
            id INTEGER PRIMARY KEY,actor_id INTEGER NOT NULL REFERENCES users(id),action TEXT NOT NULL,
            subject TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS price_history(
            id INTEGER PRIMARY KEY,service_id INTEGER NOT NULL REFERENCES services(id),
            previous INTEGER NOT NULL,current INTEGER NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS provider_drafts(
            external_id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,
            payload TEXT NOT NULL, imported TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS provider_sync_log(
            id INTEGER PRIMARY KEY,action TEXT NOT NULL,outcome TEXT NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS referrals(
            user_id INTEGER PRIMARY KEY REFERENCES users(id),inviter_id INTEGER NOT NULL REFERENCES users(id),
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,CHECK(user_id<>inviter_id))""",
        """CREATE TABLE IF NOT EXISTS application_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS batches(
            user_id INTEGER NOT NULL REFERENCES users(id),reference TEXT NOT NULL,requests TEXT NOT NULL,
            PRIMARY KEY(user_id,reference))""",
        """CREATE INDEX IF NOT EXISTS orders_by_user ON orders(user_id,id)""",
        """CREATE INDEX IF NOT EXISTS ledger_by_user ON ledger(user_id,id)""",
        """CREATE INDEX IF NOT EXISTS events_by_order ON order_events(order_id,id)""",
        """CREATE TRIGGER IF NOT EXISTS record_order_creation AFTER INSERT ON orders
            BEGIN INSERT INTO order_events(order_id,status) VALUES(new.id,new.status); END""",
        """CREATE TRIGGER IF NOT EXISTS record_order_update AFTER UPDATE OF status ON orders
            WHEN old.status<>new.status
            BEGIN INSERT INTO order_events(order_id,status) VALUES(new.id,new.status); END""",
        """CREATE TRIGGER IF NOT EXISTS record_price_update AFTER UPDATE OF price ON services
            WHEN old.price<>new.price
            BEGIN INSERT INTO price_history(service_id,previous,current) VALUES(new.id,old.price,new.price); END""",
    )
    for statement in statements:
        c.execute(statement)
    c.execute("""INSERT INTO order_events(order_id,status,created)
        SELECT id,status,created FROM orders WHERE id NOT IN (SELECT order_id FROM order_events)""")
    c.executemany('INSERT OR IGNORE INTO memberships VALUES(?,?,?)', [
        ('standard', 'ทั่วไป', 0), ('plus', 'Plus', 5), ('premium', 'Premium', 10)])
    c.execute("INSERT OR IGNORE INTO application_settings VALUES('provider_allowed','1')")
    c.execute("INSERT OR IGNORE INTO coupons VALUES('DEMO5',5,1)")
    c.execute("INSERT OR IGNORE INTO announcements(id,title,message) VALUES(1,?,?)",
              ('ทดลองใช้งาน SocialOne', 'เครดิตและคำสั่งซื้อทั้งหมดเป็นข้อมูลจำลอง'))
    c.execute('INSERT OR IGNORE INTO faq VALUES(1,?,?)',
              ('รายการทดลองทำงานอย่างไร?', 'เติมเครดิตทดลอง เลือกบริการ แล้วติดตามสถานะในประวัติคำสั่งซื้อ'))
    access.migrate(c)
    # Existing installations keep a single source of truth for money and line items.
    c.execute("CREATE TABLE IF NOT EXISTS providers(id TEXT PRIMARY KEY,name TEXT NOT NULL,mode TEXT NOT NULL)")
    c.executemany('INSERT OR IGNORE INTO providers VALUES(?,?,?)',
                  [('mock','Mock Local','mock'),('24social','24Social','read_only')])
    for statement in (
        "CREATE VIEW IF NOT EXISTS wallets AS SELECT id AS user_id,balance,'THB' AS currency FROM users",
        "CREATE VIEW IF NOT EXISTS wallet_transactions AS SELECT * FROM ledger",
        "CREATE VIEW IF NOT EXISTS order_items AS SELECT id AS order_id,service_id,quantity,total,cost FROM orders",
        "CREATE VIEW IF NOT EXISTS platforms AS SELECT DISTINCT platform AS name FROM services",
        "CREATE VIEW IF NOT EXISTS categories AS SELECT DISTINCT platform,category AS name FROM services",
        "CREATE VIEW IF NOT EXISTS demo_topups AS SELECT user_id,reference,channel,amount,created FROM demo_payments",
        "CREATE VIEW IF NOT EXISTS refunds AS SELECT user_id,reference AS order_reference,amount,created FROM ledger WHERE kind='refund'",
        "CREATE VIEW IF NOT EXISTS provider_services AS SELECT '24social' AS provider_id,external_id,name,category,payload,imported FROM provider_drafts",
        "CREATE VIEW IF NOT EXISTS notifications AS SELECT o.user_id,e.order_id,e.status,e.created FROM order_events e JOIN orders o ON e.order_id=o.id",
    ):
        c.execute(statement)
    version = c.execute('PRAGMA user_version').fetchone()[0]
    if version < 2:
        for row in c.execute('SELECT token FROM sessions').fetchall():
            token = row['token']
            c.execute('UPDATE sessions SET token=? WHERE token=?', (session_digest(token),token))
    if version < 4:
        c.execute('PRAGMA user_version=4')


def session_digest(token):
    return hashlib.sha256(token.encode()).hexdigest() if token else ''


def create_backup(source, folder):
    folder = folder / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    folder.mkdir(parents=True, exist_ok=False)
    path = folder / 'panel.sqlite3'
    with closing(sqlite3.connect(source.resolve().as_uri()+'?mode=ro',uri=True)) as original:
        with closing(sqlite3.connect(path)) as copy:
            original.backup(copy)
            if copy.execute('PRAGMA quick_check').fetchone()[0] != 'ok':
                raise RuntimeError('Backup integrity check failed')
    return path


def provider_allowed(c):
    return c.execute("SELECT value FROM application_settings WHERE key='provider_allowed'").fetchone()[0]=='1'


def audit(c, user, action, subject):
    c.execute('INSERT INTO audit_log(actor_id,action,subject) VALUES(?,?,?)',
              (user, action, str(subject)))


def mock_catalog(c):
    return result_rows(c, """SELECT id,name,platform,category,description,price,unit,minimum,maximum,active,refill,cancel
        FROM services WHERE active=1 ORDER BY id""")


def result_rows(c, sql, params=()):
    return [dict(row) for row in c.execute(sql, params)]


def quote(c, u, d, api):
    sid = api.integer(d.get('service_id'), 1, 2**31 - 1, 'บริการ')
    service = c.execute('SELECT * FROM services WHERE id=? AND active=1', (sid,)).fetchone()
    if not service:
        raise api.ApiError(400, 'ไม่พบบริการที่เปิดให้ใช้')
    qty = api.integer(d.get('quantity'), service['minimum'], service['maximum'], 'จำนวน')
    code = d.get('coupon') or ''
    if code:
        code = api.string(code, 1, 30, 'คูปอง').upper()
        coupon = c.execute('SELECT discount FROM coupons WHERE code=? AND active=1', (code,)).fetchone()
        if not coupon:
            raise api.ApiError(400, 'ใช้คูปองนี้ไม่ได้')
    else:
        coupon = (0,)
    member = c.execute('SELECT discount FROM memberships WHERE id=?', (u['membership'],)).fetchone()
    discount = max(member[0] if member else 0, coupon[0])
    subtotal = service['price'] * qty
    total = (subtotal * (100 - discount) + 50) // 100
    return service, qty, {'subtotal': subtotal, 'total': total, 'discount': discount}


def validate_target(value, api):
    target = api.string(value, 1, 500, 'URL')
    try:
        parsed = urlsplit(target)
        valid = (parsed.scheme in ('https', 'http') and parsed.hostname
                 and not parsed.username and not parsed.password and not re.search(r'[\s\\]', target))
        parsed.port
    except ValueError:
        valid = False
    if not valid:
        raise api.ApiError(400, 'กรุณากรอก URL แบบ HTTP หรือ HTTPS')
    return target


def create_orders(c, u, d, api):
    ref = api.string(d.get('request_id'), 16, 80, 'รหัสคำสั่งซื้อ')
    targets = d.get('targets')
    if not isinstance(targets, list) or not 1 <= len(targets) <= 25:
        raise api.ApiError(400, 'กรอก 1 ถึง 25 ลิงก์')
    targets = [validate_target(target, api) for target in targets]
    normalized = json.dumps([d.get('service_id'), d.get('quantity'), d.get('coupon') or '', targets],
                            ensure_ascii=False, separators=(',', ':'))
    uid = u['id']
    prior = c.execute('SELECT requests FROM batches WHERE user_id=? AND reference=?', (uid, ref)).fetchone()
    def item_ref(index):
        return 'batch:' + hashlib.sha256(f'{ref}:{index}'.encode()).hexdigest()
    if prior:
        if prior[0] != normalized:
            raise api.ApiError(409, 'รหัสคำสั่งซื้อถูกใช้กับข้อมูลอื่นแล้ว')
        return [c.execute('SELECT id FROM orders WHERE user_id=? AND request_id=?',
                          (uid, item_ref(i))).fetchone()[0] for i in range(len(targets))]
    service, qty, price = quote(c, u, d, api)
    expected = api.integer(d.get('expected_total'), 1, 2**53 - 1, 'ยอดที่ยืนยัน')
    charge = price['total'] * len(targets)
    if expected != charge:
        raise api.ApiError(409, 'ราคาเปลี่ยนแล้ว กรุณาตรวจสอบราคาอีกครั้ง')
    if not c.execute('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',
                     (charge, uid, charge)).rowcount:
        raise api.ApiError(400, 'เครดิตทดลองไม่เพียงพอ')
    c.execute('INSERT INTO batches VALUES(?,?,?)', (uid, ref, normalized))
    orders = []
    for index, target in enumerate(targets):
        oid = c.execute("""INSERT INTO orders(user_id,service_id,service_name,target,quantity,total,cost,status,request_id)
             VALUES(?,?,?,?,?,?,?,'pending',?)""",
             (uid,service['id'],service['name'],target,qty,price['total'],service['cost']*qty,item_ref(index))).lastrowid
        c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'order',?,?)",
                  (uid,-price['total'],str(oid)))
        orders.append(oid)
    return orders


def read_order(c, u, order_id, api):
    order = c.execute("""SELECT o.*,s.refill,s.cancel,u.email,
        EXISTS(SELECT 1 FROM refunded_orders r WHERE r.order_id=o.id) AS refunded
        FROM orders o JOIN services s ON s.id=o.service_id JOIN users u ON o.user_id=u.id
        WHERE o.id=? AND (o.user_id=? OR ?)""", (order_id,u['id'],access.can(u,'orders'))).fetchone()
    if not order:
        raise api.ApiError(404, 'ไม่พบคำสั่งซื้อ')
    return order


def order_action(c, u, d, action, api):
    oid = api.integer(d.get('order_id'), 1, 2**31 - 1, 'คำสั่งซื้อ')
    if action == 'refund' and not access.can(u,'finance'):
        raise api.ApiError(403,'ต้องใช้สิทธิ์การเงิน')
    if u['role']=='admin' and action in ('cancel','refill','complete-refill','refund') and not access.can(u,'orders'):
        raise api.ApiError(403,'ต้องใช้สิทธิ์จัดการคำสั่งซื้อ')
    order = read_order(c, u, oid, api)
    if action == 'refill':
        if order['status'] != 'completed' or not order['refill'] or order['refunded']:
            raise api.ApiError(409, 'รายการนี้ไม่รองรับการเติมซ้ำ')
        changed = c.execute('INSERT OR IGNORE INTO refills(order_id) VALUES(?)', (oid,)).rowcount
    elif action == 'complete-refill' and u['role'] == 'admin':
        changed = c.execute("UPDATE refills SET status='completed' WHERE order_id=? AND status='pending'", (oid,)).rowcount
    elif action in ('cancel','refund'):
        if order['status'] == 'cancelled' or order['refunded']:
            return {'ok': True}
        if action == 'cancel':
            if order['status'] != 'pending' or not order['cancel']:
                raise api.ApiError(409, 'รายการนี้ยกเลิกไม่ได้')
            c.execute("UPDATE orders SET status='cancelled' WHERE id=?", (oid,))
        else:
            if order['status'] != 'completed':
                raise api.ApiError(409, 'คืนเครดิตได้เฉพาะรายการสำเร็จ')
            c.execute('INSERT INTO refunded_orders(order_id) VALUES(?)', (oid,))
            c.execute("INSERT INTO order_events(order_id,status) VALUES(?,'refunded')", (oid,))
            c.execute("UPDATE refills SET status='cancelled' WHERE order_id=? AND status='pending'", (oid,))
        c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'refund',?,?)",
                  (order['user_id'],order['total'],str(oid)))
        c.execute('UPDATE users SET balance=balance+? WHERE id=?', (order['total'], order['user_id']))
        changed = True
    else:
        raise api.ApiError(400, 'การดำเนินการไม่ถูกต้อง')
    if changed:
        audit(c, u['id'], action, oid)
    return {'ok': True}


def portal_get(c, u, resource, args, api):
    uid = u['id']
    if resource == 'order-detail':
        try:
            oid = int(args.get('id', [''])[0])
        except ValueError:
            raise api.ApiError(400, 'รหัสคำสั่งซื้อไม่ถูกต้อง')
        api.integer(oid, 1, 2**31-1, 'คำสั่งซื้อ')
        order = read_order(c, u, oid, api)
        return {'order': {k: order[k] for k in
                ('id','service_name','target','status','quantity','total','created','refill','cancel','refunded')},
                'events': result_rows(c, 'SELECT status,created FROM order_events WHERE order_id=? ORDER BY id', (oid,)),
                'refills': result_rows(c, 'SELECT status,created FROM refills WHERE order_id=?', (oid,))}
    if resource == 'portal':
        member = c.execute('SELECT label,discount FROM memberships WHERE id=?', (u['membership'],)).fetchone()
        return {
            'membership': dict(member),
            'referral_code': f'DEMO-{uid}',
            'referred': c.execute('SELECT count(*) FROM referrals WHERE inviter_id=?',(uid,)).fetchone()[0],
            'total_orders': c.execute('SELECT count(*) FROM orders').fetchone()[0],
            'spent': c.execute("SELECT -coalesce(sum(amount),0) FROM ledger WHERE user_id=? AND kind IN ('order','refund')", (uid,)).fetchone()[0],
            'payments': result_rows(c, 'SELECT channel,amount,created FROM demo_payments WHERE user_id=? ORDER BY created DESC', (uid,)),
            'checkins': result_rows(c, 'SELECT day FROM checkins WHERE user_id=? ORDER BY day DESC', (uid,)),
            'tickets': result_rows(c, 'SELECT id,subject,message,status,reply,created FROM tickets WHERE user_id=? ORDER BY id DESC', (uid,)),
            'announcements': result_rows(c, 'SELECT title,message,created FROM announcements ORDER BY id DESC LIMIT 20'),
            'faq': result_rows(c, 'SELECT question,answer FROM faq ORDER BY id'),
            'notifications': result_rows(c, """SELECT e.order_id,e.status,e.created FROM order_events e
                JOIN orders o ON e.order_id=o.id WHERE o.user_id=? ORDER BY e.id DESC LIMIT 25""", (uid,)),
        }
    if resource == 'admin/operations':
        allowed = lambda permission: access.can(u,permission)
        return {
            'provider_allowed': provider_allowed(c) if allowed('provider') else False,
            'role_data': access.role_data(c,api) if allowed('roles') else None,
            'users': result_rows(c, 'SELECT id,email,name,role,membership,suspended,balance FROM users ORDER BY id') if allowed('users') else [],
            'ledger': result_rows(c, """SELECT l.kind,l.amount,l.reference,l.created,u.email FROM ledger l
                JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 250""") if allowed('finance') else [],
            'tickets': result_rows(c, 'SELECT * FROM tickets ORDER BY id DESC LIMIT 100') if allowed('support') else [],
            'audit': result_rows(c, 'SELECT * FROM audit_log ORDER BY id DESC LIMIT 100') if u['is_owner'] else [],
            'prices': result_rows(c, 'SELECT * FROM price_history ORDER BY id DESC LIMIT 100') if allowed('finance') and allowed('catalog') else [],
            'drafts': result_rows(c, 'SELECT external_id,name,category,imported FROM provider_drafts ORDER BY external_id') if allowed('provider') or allowed('catalog') else [],
            'sync': result_rows(c, 'SELECT action,outcome,created FROM provider_sync_log ORDER BY id DESC LIMIT 20') if allowed('provider') else [],
            'memberships': result_rows(c, 'SELECT id,label,discount FROM memberships ORDER BY discount') if allowed('users') else [],
            'coupons': result_rows(c, 'SELECT code,discount,active FROM coupons ORDER BY code') if allowed('finance') else [],
        }
    raise api.ApiError(404, 'ไม่พบ API')


def portal_post(c, u, resource, d, api):
    uid = u['id']
    if resource == 'quote':
        return quote(c, u, d, api)[2]
    if resource == 'mock-orders':
        if u['role'] != 'customer':
            raise api.ApiError(403, 'เฉพาะบัญชีลูกค้า')
        return {'orders': create_orders(c, u, d, api)}
    if resource == 'payment':
        if u['role'] != 'customer':
            raise api.ApiError(403, 'เฉพาะบัญชีลูกค้า')
        amount = api.integer(d.get('amount'),100,1000000,'เครดิตทดลอง')
        ref = api.string(d.get('request_id'),16,80,'รหัสธุรกรรม')
        channel = d.get('channel')
        if channel not in ('demo-transfer','demo-wallet'):
            raise api.ApiError(400, 'เลือกช่องทางจำลอง')
        paid = c.execute('SELECT amount,channel FROM demo_payments WHERE user_id=? AND reference=?', (uid,ref)).fetchone()
        if paid and (paid[0],paid[1]) != (amount,channel):
            raise api.ApiError(409, 'รหัสธุรกรรมถูกใช้แล้ว')
        if not paid:
            if c.execute("SELECT 1 FROM ledger WHERE user_id=? AND kind='demo_topup' AND reference=?", (uid,ref)).fetchone():
                raise api.ApiError(409, 'รหัสธุรกรรมถูกใช้แล้ว')
            c.execute('INSERT INTO demo_payments(user_id,reference,channel,amount) VALUES(?,?,?,?)', (uid,ref,channel,amount))
            c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'demo_topup',?,?)", (uid,amount,ref))
            c.execute('UPDATE users SET balance=balance+? WHERE id=?', (amount,uid))
        return {'ok': True}
    if resource == 'profile':
        name = api.string(d.get('name'),2,80,'ชื่อ')
        c.execute('UPDATE users SET name=? WHERE id=?', (name,uid))
    elif resource == 'password':
        current = api.string(d.get('current'),8,128,'รหัสผ่านปัจจุบัน')
        new = api.string(d.get('password'),10,128,'รหัสผ่านใหม่')
        old = c.execute('SELECT password FROM users WHERE id=?', (uid,)).fetchone()[0]
        if not api.verify(current,old):
            raise api.ApiError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง')
        c.execute('UPDATE users SET password=? WHERE id=?', (api.password_hash(new),uid))
        c.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
        audit(c, uid, 'password_change', uid)
    elif resource == 'checkin':
        return {'recorded': bool(c.execute("INSERT OR IGNORE INTO checkins VALUES(?,date('now','+7 hours'))", (uid,)).rowcount)}
    elif resource == 'ticket':
        subject = api.string(d.get('subject'),3,120,'หัวข้อ')
        message = api.string(d.get('message'),3,2000,'ข้อความ')
        cid = c.execute('INSERT INTO tickets(user_id,subject,message) VALUES(?,?,?)', (uid,subject,message)).lastrowid
        return {'id': cid}
    elif resource == 'admin/role':
        role_id,action=access.change_role(c,d,api)
        audit(c,uid,action,role_id)
        return {'ok':True,'id':role_id}
    elif resource == 'admin/role-assignment':
        audit(c,uid,'role_assignment',access.assign_role(c,d,api))
    elif resource == 'admin/user':
        customer = api.integer(d.get('id'),1,2**31-1,'บัญชี')
        suspended = api.integer(d.get('suspended'),0,1,'สถานะ')
        membership = d.get('membership')
        if not isinstance(membership,str) or not c.execute('SELECT 1 FROM memberships WHERE id=?', (membership,)).fetchone():
            raise api.ApiError(400, 'ระดับสมาชิกไม่ถูกต้อง')
        if not u['is_owner'] and c.execute('SELECT 1 FROM role_assignments WHERE user_id=?',(customer,)).fetchone():
            raise api.ApiError(403,'เฉพาะ Owner จัดการบัญชีของเจ้าหน้าที่ได้')
        if not c.execute("UPDATE users SET suspended=?,membership=? WHERE id=? AND role='customer'",
                         (suspended,membership,customer)).rowcount:
            raise api.ApiError(404, 'ไม่พบบัญชีลูกค้า')
        if suspended:
            c.execute('DELETE FROM sessions WHERE user_id=?', (customer,))
        audit(c, uid, 'user_update', customer)
    elif resource == 'admin/settings':
        allowed = api.integer(d.get('provider_allowed'),0,1,'สถานะ Provider')
        c.execute("UPDATE application_settings SET value=? WHERE key='provider_allowed'", (str(allowed),))
        audit(c,uid,'provider_allowed',allowed)
    elif resource == 'admin/backup':
        path = create_backup(api.DB, api.ROOT / 'backups')
        audit(c,uid,'backup',path.parent.name)
        return {'backup': 'backups/' + path.parent.name + '/' + path.name}
    elif resource == 'admin/catalog':
        sid = d.get('id')
        if sid is not None:
            sid = api.integer(sid,1,2**31-1,'บริการ')
        values = [api.string(d.get(key),1,limit,label) for key,limit,label in
                  [('platform',50,'แพลตฟอร์ม'),('category',80,'หมวดหมู่'),('name',120,'ชื่อบริการ'),
                   ('description',1000,'รายละเอียด'),('unit',40,'หน่วย')]]
        cost = api.integer(d.get('cost'),0,10000000,'ต้นทุน')
        if d.get('pricing_mode') == 'markup':
            markup = api.integer(d.get('markup'),0,100000,'Markup')
            price = api.integer((cost * (10000 + markup) + 5000) // 10000,max(1,cost),10000000,'ราคาขาย')
        else:
            price = api.integer(d.get('price'),max(1,cost),10000000,'ราคาขาย')
        review = d.get('review','mock')
        if review not in ('mock','review','approved'):
            raise api.ApiError(400,'สถานะตรวจสอบไม่ถูกต้อง')
        external = d.get('external_id') or None
        if external is not None:
            if not isinstance(external,str) or not c.execute(
                    'SELECT 1 FROM provider_drafts WHERE external_id=?',(external,)).fetchone():
                raise api.ApiError(400,'ไม่พบรหัส Draft')
        minimum = api.integer(d.get('minimum'),1,1000000,'ขั้นต่ำ')
        maximum = api.integer(d.get('maximum'),minimum,1000000,'ขั้นสูง')
        flags = [api.integer(d.get(key),0,1,label) for key,label in
                 [('active','เผยแพร่'),('refill','เติมซ้ำ'),('cancel','ยกเลิก')]]
        metadata = values + [cost,price,minimum,maximum,*flags,review,external]
        if sid is not None:
            sql = ("UPDATE services SET platform=?,category=?,name=?,description=?,unit=?,"
                   "cost=?,price=?,minimum=?,maximum=?,active=?,refill=?,cancel=?,review=?,external_id=? WHERE id=?")
            if not c.execute(sql, (*metadata,sid)).rowcount:
                raise api.ApiError(404,'ไม่พบบริการ')
        else:
            sql = ("INSERT INTO services(platform,category,name,description,unit,cost,price,"
                   "minimum,maximum,active,refill,cancel,review,external_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
            sid=c.execute(sql,metadata).lastrowid
        audit(c, uid, 'catalog_update', sid)
    elif resource == 'admin/coupon':
        code = api.string(d.get('code'),2,30,'คูปอง').upper()
        if not re.fullmatch(r'[A-Z0-9_-]+', code):
            raise api.ApiError(400, 'รหัสคูปองใช้ A–Z, 0–9, _ และ -')
        discount = api.integer(d.get('discount'),1,50,'ส่วนลด')
        active = api.integer(d.get('active'),0,1,'สถานะ')
        c.execute("""INSERT INTO coupons VALUES(?,?,?) ON CONFLICT(code) DO UPDATE
            SET discount=excluded.discount,active=excluded.active""", (code,discount,active))
        audit(c, uid, 'coupon_update', code)
    elif resource in ('admin/announcement','admin/faq'):
        title = api.string(d.get('title'),3,120,'หัวข้อ')
        message = api.string(d.get('message'),3,2000,'ข้อความ')
        sql = ("INSERT INTO announcements(title,message) VALUES(?,?)" if resource.endswith('announcement')
               else "INSERT INTO faq(question,answer) VALUES(?,?)")
        cid = c.execute(sql, (title,message)).lastrowid
        audit(c, uid, resource, cid)
    elif resource == 'admin/ticket':
        tid = api.integer(d.get('id'),1,2**31-1,'คำร้อง')
        reply = api.string(d.get('reply'),3,2000,'ข้อความตอบกลับ')
        if not c.execute("UPDATE tickets SET status='closed',reply=? WHERE id=? AND status='open'", (reply,tid)).rowcount:
            raise api.ApiError(409, 'คำร้องถูกปิดแล้วหรือไม่พบคำร้อง')
        audit(c, uid, 'ticket_reply', tid)
    else:
        raise api.ApiError(404, 'ไม่พบ API')
    return {'ok': True}

