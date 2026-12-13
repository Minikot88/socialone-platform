"""SocialOne features layered on the original local panel."""
import hashlib
import hmac
import ipaddress
import json
import logging
import os
import re
import socket
import sqlite3
import time
import uuid
from collections import defaultdict, deque
from contextlib import closing
from datetime import datetime, timezone
from decimal import ROUND_CEILING, Decimal, localcontext
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit

import access
import game_topup
import provider_sync

_RATE_LIMIT_SCRIPT = """
local clock = redis.call('TIME')
local now = tonumber(clock[1]) * 1000 + math.floor(tonumber(clock[2]) / 1000)
local window = tonumber(ARGV[1]) * 1000
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then return 0 end
redis.call('ZADD', KEYS[1], now, tostring(now) .. ':' .. ARGV[3])
redis.call('PEXPIRE', KEYS[1], window)
return 1
"""
RATE_LIMIT_CLIENT_HEADER = 'x-socialone-client-address'
AUTH_RATE_LIMIT_UNAVAILABLE = 'ไม่สามารถตรวจสอบการจำกัดคำขอได้ชั่วคราว'
_PRIVATE_SCOPE_DOMAIN = b'SocialOne/private-rate-limit/scope/v1\x00'


class RateLimitUnavailable(RuntimeError):
    """A required privacy key, transport identity or limiter is unavailable."""


def _ip_identity(value):
    if not isinstance(value, str) or '%' in value:
        return None
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return None
    return str(getattr(address, 'ipv4_mapped', None) or address)


def _scope_key_from_file(path):
    if not path:
        return None
    try:
        with Path(path).open('rb') as handle:
            raw = handle.read(67)
    except (OSError, ValueError):
        return None
    raw = raw.removesuffix(b'\n').removesuffix(b'\r')
    if re.fullmatch(rb'[0-9a-fA-F]{64}', raw):
        return bytes.fromhex(raw.decode('ascii'))
    return None


class RateLimits:
    def __init__(self, redis_url=None, redis_client=None, *, scope_key=None, trusted_proxy=None):
        self.lock = Lock()
        self.requests = defaultdict(deque)
        self.local_expiry = {}
        self.next_local_cleanup = 0
        self.redis_client = redis_client
        self.trusted_proxy = trusted_proxy
        self.logger = logging.getLogger(__name__)
        self._backend_error_reported = False
        self.redis_error_types = (OSError, TimeoutError)
        if redis_url or redis_client is not None:
            try:
                from redis.exceptions import RedisError

                self.redis_error_types += (RedisError,)
            except ImportError:
                pass
        if redis_url and self.redis_client is None:
            from redis import Redis

            self.redis_client = Redis.from_url(
                redis_url,
                socket_connect_timeout=0.25,
                socket_timeout=0.25,
                retry_on_timeout=False,
                health_check_interval=0,
            )
        # Standalone local mode has only process-local buckets. Redis workers
        # require the same dedicated key and must never fall back to random keys.
        self.scope_key = (os.urandom(32) if scope_key is None and self.redis_client is None
                          else scope_key)

    def peer_identity(self, socket_host, forwarded_hosts=()):
        peer = _ip_identity(socket_host)
        if self.trusted_proxy is None:
            # ASGI's in-process test transport may have a non-IP peer name.
            if peer is None and self.redis_client is None:
                return 'local'
            if peer is None:
                raise RateLimitUnavailable
            return peer

        if peer is None or len(forwarded_hosts) != 1:
            raise RateLimitUnavailable
        forwarded = _ip_identity(forwarded_hosts[0])
        if forwarded is None:
            raise RateLimitUnavailable
        proxy = _ip_identity(self.trusted_proxy)
        if proxy is not None:
            proxies = {proxy}
        else:
            try:
                # Resolve the configured Compose service for each request. A
                # stale container IP may be assigned to a different service.
                resolved = socket.getaddrinfo(self.trusted_proxy, None, type=socket.SOCK_STREAM)
            except OSError:
                raise RateLimitUnavailable from None
            proxies = {_ip_identity(entry[4][0]) for entry in resolved}
        if peer not in proxies:
            raise RateLimitUnavailable
        return forwarded

    def accept_sensitive(self, scope, maximum, window):
        if not isinstance(self.scope_key, bytes) or len(self.scope_key) != 32:
            raise RateLimitUnavailable
        canonical = json.dumps(scope, separators=(',', ':'), ensure_ascii=True).encode('utf-8')
        digest = hmac.new(self.scope_key, _PRIVATE_SCOPE_DOMAIN + canonical, hashlib.sha256).hexdigest()
        return self._accept_key('socialone:rate-limit:private:v1:' + digest, maximum, window, private=True)

    def accept(self, scope, maximum, window):
        if self.redis_client is None:
            return self._accept_key(scope, maximum, window)
        canonical = json.dumps(scope, sort_keys=True, separators=(',', ':'), default=str)
        key = 'socialone:rate-limit:' + hashlib.sha256(canonical.encode('utf-8')).hexdigest()
        return self._accept_key(key, maximum, window)

    def _accept_key(self, key, maximum, window, *, private=False):
        if self.redis_client is not None:
            try:
                return bool(self.redis_client.eval(
                    _RATE_LIMIT_SCRIPT, 1, key, int(window), int(maximum), uuid.uuid4().hex,
                ))
            except self.redis_error_types:
                with self.lock:
                    if not self._backend_error_reported:
                        self.logger.error('Shared rate-limit store unavailable; rejecting limited requests')
                        self._backend_error_reported = True
                if private:
                    raise RateLimitUnavailable from None
                return False
        with self.lock:
            now = time.monotonic()
            if now >= self.next_local_cleanup:
                expired = [bucket for bucket, expiry in self.local_expiry.items() if expiry <= now]
                for bucket in expired:
                    del self.local_expiry[bucket]
                    del self.requests[bucket]
                self.next_local_cleanup = now + 30
            timestamps = self.requests[key]
            while timestamps and timestamps[0] <= now - window:
                timestamps.popleft()
            if len(timestamps) >= maximum:
                return False
            timestamps.append(now)
            self.local_expiry[key] = now + window
            return True


def build_rate_limits(redis_url=None, *, require_shared=False, scope_key_file=None, trusted_proxy=None):
    if require_shared and not redis_url:
        raise RuntimeError('SOCIALONE_REDIS_URL is required for shared rate limiting')
    scope_key = _scope_key_from_file(scope_key_file) if redis_url else None
    return RateLimits(redis_url=redis_url, scope_key=scope_key, trusted_proxy=trusted_proxy)


limits = build_rate_limits(
    os.environ.get('SOCIALONE_REDIS_URL') or None,
    require_shared=os.environ.get('SOCIALONE_REQUIRE_SHARED_RATE_LIMITS') == '1',
    scope_key_file=os.environ.get('SOCIALONE_RATE_LIMIT_KEY_FILE'),
    trusted_proxy=os.environ.get('SOCIALONE_RATE_LIMIT_TRUSTED_PROXY') or None,
)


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
                     'external_id': 'TEXT', 'minimum_price':'INTEGER NOT NULL DEFAULT 0'}, 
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
    provider_sync.migrate(c)
    order_columns={row['name'] for row in c.execute('PRAGMA table_info(orders)')}
    if 'mode' not in order_columns:
        c.execute("ALTER TABLE orders ADD COLUMN mode TEXT NOT NULL DEFAULT 'TEST' CHECK(mode='TEST')")
    c.execute('''CREATE TABLE IF NOT EXISTS test_wallet_adjustments(
        reference TEXT PRIMARY KEY, actor_id INTEGER NOT NULL REFERENCES users(id),
        customer_id INTEGER NOT NULL REFERENCES users(id), amount INTEGER NOT NULL CHECK(amount<>0),
        reason TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)''')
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
    game_topup.migrate(c)
    version = c.execute('PRAGMA user_version').fetchone()[0]
    if version < 2:
        for row in c.execute('SELECT token FROM sessions').fetchall():
            token = row['token']
            c.execute('UPDATE sessions SET token=? WHERE token=?', (session_digest(token),token))
    if version < 7:
        c.execute('PRAGMA user_version=7')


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


def live_store(c):
    if type(c).__module__ != 'app.database.legacy_contract':
        return False
    from app.publication import fixture_mode
    return not fixture_mode()


def mock_catalog(c):
    if live_store(c):
        return []
    rows = result_rows(c, """SELECT id,name,platform,category,description,price,unit,minimum,maximum,active,refill,cancel,
        CASE WHEN external_id IS NULL THEN 'mock' ELSE '24social' END AS source
        FROM services WHERE active=1 AND (external_id IS NULL OR external_id IN (SELECT external_id FROM provider_drafts WHERE available=1 AND review_status='approved')) ORDER BY id""")
    return rows


def result_rows(c, sql, params=()):
    return [dict(row) for row in c.execute(sql, params)]


def sellable_service(c,sid):
    if live_store(c):
        return None
    row = c.execute("""SELECT * FROM services
        WHERE id=? AND active=1 AND (external_id IS NULL OR external_id IN
            (SELECT external_id FROM provider_drafts WHERE available=1 AND review_status='approved'))""", (sid,)).fetchone()
    return row


def service_coupon_code(d, api):
    code = d.get('coupon') or ''
    return game_topup.coupon_code(api.string(code, 1, 30, 'คูปอง'), api) if code else ''


def purchase_coupon_discount(c, u, code, subtotal, *, game_id=None, lock=False):
    if not code:
        return 0
    if hasattr(type(c), 'coupon_discount'):
        return c.coupon_discount(code, u['id'], subtotal, game_id=game_id, lock=lock)
    row = c.execute('SELECT discount FROM coupons WHERE code=? AND active=1', (code,)).fetchone()
    return row[0] if row is not None else None


def quote(c, u, d, api, *, lock_coupon=False):
    sid = api.integer(d.get('service_id'), 1, 2**31 - 1, 'บริการ')
    service = sellable_service(c,sid)
    if not service:
        raise api.ApiError(400, 'ไม่พบบริการที่เปิดให้ใช้')
    qty = api.integer(d.get('quantity'), service['minimum'], service['maximum'], 'จำนวน')
    code = service_coupon_code(d, api)
    if 'rate_unit' in service.keys() and service['rate_unit']:
        with localcontext() as ctx:
            ctx.prec = 60
            subtotal = int((Decimal(service['price']) * qty / service['rate_unit']).to_integral_value(rounding=ROUND_CEILING))
            minimum = int((Decimal(service['minimum_price']) * qty / service['rate_unit']).to_integral_value(rounding=ROUND_CEILING))
    else:
        subtotal = service['price'] * qty
        minimum = service['minimum_price'] * qty
    coupon = purchase_coupon_discount(c, u, code, subtotal, lock=lock_coupon)
    if coupon is None:
        raise api.ApiError(400, 'ใช้คูปองนี้ไม่ได้')
    member = c.execute('SELECT discount FROM memberships WHERE id=?', (u['membership'],)).fetchone()
    discount = max(member[0] if member else 0, coupon)
    discounted = (subtotal * (100 - discount) + 50) // 100
    total = max(1, discounted, minimum, service_cost(service, qty))
    return service, qty, {'subtotal': subtotal, 'total': total, 'discount': discount, 'minimum_applied': total > discounted}


def service_cost(service, quantity):
    if 'rate_unit' in service.keys() and service['rate_unit']:
        with localcontext() as ctx:
            ctx.prec = 60
            return int((Decimal(service['rate_cost_thb']) * 100 * quantity / service['rate_unit']).to_integral_value(rounding=ROUND_CEILING))
    return service['cost'] * quantity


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
    service, qty, price = quote(c, u, d, api, lock_coupon=True)
    expected = api.integer(d.get('expected_total'), 1, 2**53 - 1, 'ยอดที่ยืนยัน')
    charge = price['total'] * len(targets)
    if expected != charge:
        raise api.ApiError(409, 'ราคาเปลี่ยนแล้ว กรุณาตรวจสอบราคาอีกครั้ง')
    if not c.execute('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',
                     (charge, uid, charge)).rowcount:
        raise api.ApiError(400, 'เครดิตทดลองไม่เพียงพอ')
    c.execute('INSERT INTO batches(user_id,reference,requests) VALUES(?,?,?)', (uid, ref, normalized))
    code = service_coupon_code(d, api)
    if code and hasattr(type(c), 'coupon_discount'):
        c.execute('UPDATE batches SET coupon=? WHERE user_id=? AND reference=?', (code, uid, ref))
    orders = []
    for index, target in enumerate(targets):
        oid = c.execute("""INSERT INTO orders(user_id,service_id,service_name,target,quantity,total,cost,status,request_id)
             VALUES(?,?,?,?,?,?,?,'pending',?)""",
             (uid,service['id'],service['name'],target,qty,price['total'],service_cost(service,qty),item_ref(index))).lastrowid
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
                ('id','service_name','target','status','quantity','total','created','refill','cancel','refunded','mode')},
                'events': result_rows(c, 'SELECT status,created FROM order_events WHERE order_id=? ORDER BY id', (oid,)),
                'refills': result_rows(c, 'SELECT status,created FROM refills WHERE order_id=?', (oid,))}
    if resource == 'portal':
        member = c.execute('SELECT label,discount FROM memberships WHERE id=?', (u['membership'],)).fetchone()
        return {
            'membership': dict(member),
            'referral_code': f'DEMO-{uid}',
            'referred': c.execute('SELECT count(*) FROM referrals WHERE inviter_id=?',(uid,)).fetchone()[0],
            'total_orders': c.execute('SELECT count(*) FROM orders WHERE user_id=?', (uid,)).fetchone()[0],
            'game_count': c.execute('''SELECT count(DISTINCT g.id) FROM game_products g
                JOIN game_packages p ON p.game_id=g.id WHERE g.available=1 AND p.available=1 AND p.published=1 AND p.retail>0''').fetchone()[0],
            'spent': c.execute("SELECT -coalesce(sum(amount),0) FROM ledger WHERE user_id=? AND kind IN ('order','refund','game_order','game_refund','shop_order','shop_refund')", (uid,)).fetchone()[0],
            'refills': result_rows(c, 'SELECT r.order_id,r.status,r.created FROM refills r JOIN orders o ON o.id=r.order_id WHERE o.user_id=? ORDER BY r.created DESC',(uid,)),
            'payments': result_rows(c, 'SELECT channel,amount,created FROM demo_payments WHERE user_id=? ORDER BY created DESC', (uid,)),
            'checkins': result_rows(c, 'SELECT day FROM checkins WHERE user_id=? ORDER BY day DESC', (uid,)),
            'tickets': result_rows(c, 'SELECT id,subject,message,status,reply,created FROM tickets WHERE user_id=? ORDER BY id DESC', (uid,)),
            'announcements': result_rows(c, 'SELECT title,message,created FROM announcements ORDER BY id DESC LIMIT 20'),
            'faq': result_rows(c, 'SELECT question,answer FROM faq ORDER BY id'),
            'game_notifications': result_rows(c, """SELECT o.id AS order_id,o.game_name,e.status,e.created
                FROM game_order_events e JOIN game_orders o ON o.id=e.order_id
                WHERE o.user_id=? AND o.mode='MOCK' AND e.status IN ('success','canceled')
                ORDER BY e.id DESC LIMIT 25""", (uid,)),
            'notifications': result_rows(c, """SELECT e.order_id,e.status,e.created FROM order_events e
                JOIN orders o ON e.order_id=o.id WHERE o.user_id=? ORDER BY e.id DESC LIMIT 25""", (uid,)),
        }
    if resource == 'admin/operations':
        allowed = lambda permission: access.can(u,permission)
        return {
            'provider_allowed': provider_allowed(c) if allowed('provider') else False,
            'role_data': access.role_data(c,api) if allowed('roles') else None,
            'users': result_rows(c, 'SELECT id,email,name,role,membership,suspended,balance FROM users ORDER BY id') if allowed('users') else [],
            'wallet_customers': result_rows(c,"""SELECT id,email,balance FROM users
                WHERE role='customer' AND id NOT IN (SELECT user_id FROM role_assignments) ORDER BY email""") if allowed('finance') else [],
            'ledger': result_rows(c, """SELECT l.kind,l.amount,l.reference,l.created,u.email FROM ledger l
                JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 250""") if allowed('finance') else [],
            'tickets': result_rows(c, 'SELECT * FROM tickets ORDER BY id DESC LIMIT 100') if allowed('support') else [],
            'audit': result_rows(c, 'SELECT * FROM audit_log ORDER BY id DESC LIMIT 100') if u['is_owner'] else [],
            'prices': result_rows(c, 'SELECT * FROM price_history ORDER BY id DESC LIMIT 100') if allowed('finance') and allowed('catalog') else [],
            'drafts': provider_sync.draft_rows(c,True) if allowed('provider') or allowed('catalog') else [],
            'provider_balance': next(iter(result_rows(c,"SELECT balance,currency,checked FROM provider_balance_snapshots WHERE provider_id='24social'")),None) if allowed('provider') else None,
            'provider_sync_completed': c.execute("SELECT max(created) FROM provider_sync_log WHERE action='services' AND outcome='ok' AND summary IS NOT NULL").fetchone()[0] if allowed('provider') else None,
            'sync': result_rows(c, 'SELECT action,outcome,created,summary FROM provider_sync_log ORDER BY id DESC LIMIT 20') if allowed('provider') else [],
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
    elif resource == 'admin/wallet-adjust':
        customer = api.integer(d.get('customer_id'),1,2**31-1,'บัญชีลูกค้า')
        amount = api.integer(d.get('amount'),-1000000,1000000,'ยอดปรับเครดิต')
        reason = api.string(d.get('reason'),3,240,'เหตุผล')
        reference = api.string(d.get('request_id'),16,80,'รหัสธุรกรรม')
        if not amount:
            raise api.ApiError(400,'ยอดปรับเครดิตต้องไม่เป็นศูนย์')
        existing=c.execute('SELECT actor_id,customer_id,amount,reason FROM test_wallet_adjustments WHERE reference=?',(reference,)).fetchone()
        if existing:
            saved_adjustment = (existing['actor_id'], existing['customer_id'], existing['amount'], existing['reason'])
            if saved_adjustment != (uid, customer, amount, reason):
                raise api.ApiError(409,'รหัสธุรกรรมถูกใช้งานแล้ว')
            return {'ok':True,'duplicate':True}
        selected=c.execute("SELECT 1 FROM users WHERE id=? AND role='customer' AND NOT EXISTS(SELECT 1 FROM role_assignments WHERE user_id=users.id)",(customer,)).fetchone()
        if not selected:
            raise api.ApiError(404,'ไม่พบบัญชีลูกค้า')
        if not c.execute('UPDATE users SET balance=balance+? WHERE id=? AND balance+?>=0',(amount,customer,amount)).rowcount:
            raise api.ApiError(400,'เครดิตทดสอบไม่เพียงพอ')
        c.execute('INSERT INTO test_wallet_adjustments(reference,actor_id,customer_id,amount,reason) VALUES(?,?,?,?,?)',
                  (reference,uid,customer,amount,reason))
        c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'test_adjustment',?,?)",(customer,amount,reference))
        audit(c,uid,'test_wallet_adjust',reference)
    elif resource == 'admin/draft-review':
        code = api.string(d.get('external_id'),1,20,'รหัสรายการ Draft')
        note = api.string(d.get('note'),10,500,'หลักฐานตรวจสิทธิ์ให้บริการ')
        decision = d.get('decision')
        if decision not in ('approved','rejected'):
            raise api.ApiError(400,'สถานะตรวจสอบไม่ถูกต้อง')
        updated=c.execute('''UPDATE provider_drafts SET review_status=?,review_note=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP
            WHERE external_id=? AND available=1''',(decision,note,uid,code)).rowcount
        if not updated:
            raise api.ApiError(404,'ไม่พบรายการ Draft ที่ใช้งานได้')
        audit(c,uid,'draft_'+decision,code)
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
        elif d.get('pricing_mode')=='fixed_markup':
            markup=api.integer(d.get('fixed_markup'),0,10000000,'ส่วนต่างคงที่')
            price=api.integer(cost+markup,max(1,cost),10000000,'ราคาขาย')
        else:
            price = api.integer(d.get('price'),max(1,cost),10000000,'ราคาขาย')
        minimum_price=api.integer(d.get('minimum_price',0),0,price,'ราคาขายขั้นต่ำ')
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
        if external and flags[0] and not provider_sync.is_reviewed(c,external):
            raise api.ApiError(409,'ต้องตรวจสิทธิ์บริการ Draft ก่อนเผยแพร่เป็น Mock')
        metadata = values + [cost,price,minimum,maximum,*flags,review,external,minimum_price]
        if sid is not None:
            sql = ("UPDATE services SET platform=?,category=?,name=?,description=?,unit=?,"
                   "cost=?,price=?,minimum=?,maximum=?,active=?,refill=?,cancel=?,review=?,external_id=?,minimum_price=? WHERE id=?")
            if not c.execute(sql, (*metadata,sid)).rowcount:
                raise api.ApiError(404,'ไม่พบบริการ')
        else:
            sql = ("INSERT INTO services(platform,category,name,description,unit,cost,price,"
                   "minimum,maximum,active,refill,cancel,review,external_id,minimum_price) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
            sid=c.execute(sql,metadata).lastrowid
        audit(c, uid, 'catalog_update', sid)
    elif resource == 'admin/coupon':
        code = api.string(d.get('code'),2,30,'คูปอง')
        if not re.fullmatch(r'[A-Za-z0-9_-]+', code):
            raise api.ApiError(400, 'รหัสคูปองใช้ A–Z, 0–9, _ และ -')
        code = code.upper()
        discount = api.integer(d.get('discount'),1,50,'ส่วนลด')
        active = api.integer(d.get('active'),0,1,'สถานะ')
        c.execute("""INSERT INTO coupons(code,discount,active) VALUES(?,?,?) ON CONFLICT(code) DO UPDATE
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

