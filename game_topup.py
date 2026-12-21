"""24TERM catalog, game order snapshots and isolated accounting."""
import hashlib
import json
import os
import re
from contextlib import contextmanager
from decimal import ROUND_CEILING, ROUND_HALF_UP, Decimal
from threading import Lock
from time import monotonic, time

import provider_sync
import term24

sync_lock=Lock()


def migrate(c):
    statements=(
        """CREATE TABLE IF NOT EXISTS game_products(
            id INTEGER PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id),
            source TEXT NOT NULL CHECK(source IN ('mock','live')), code TEXT NOT NULL,
            name TEXT NOT NULL, description TEXT NOT NULL, image_url TEXT, kind TEXT NOT NULL,
            available INTEGER NOT NULL DEFAULT 1, checked TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(provider_id,source,code))""",
        """CREATE TABLE IF NOT EXISTS game_packages(
            id INTEGER PRIMARY KEY, game_id INTEGER NOT NULL REFERENCES game_products(id),
            external_id TEXT NOT NULL, name TEXT NOT NULL, cost TEXT NOT NULL,
            retail INTEGER CHECK(retail>0), available INTEGER NOT NULL DEFAULT 1,
            published INTEGER NOT NULL DEFAULT 0, review_note TEXT, reviewed_by INTEGER REFERENCES users(id),
            checked TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(game_id,external_id))""",
        """CREATE TABLE IF NOT EXISTS game_price_history(
            id INTEGER PRIMARY KEY, package_id INTEGER NOT NULL REFERENCES game_packages(id),
            cost TEXT NOT NULL, retail INTEGER, actor INTEGER REFERENCES users(id),
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS game_sync_log(
            id INTEGER PRIMARY KEY, action TEXT NOT NULL, outcome TEXT NOT NULL,
            games INTEGER, packages INTEGER, latency_ms INTEGER, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS game_orders(
            id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), mode TEXT NOT NULL,
            package_id INTEGER NOT NULL REFERENCES game_packages(id), game_name TEXT NOT NULL, package_name TEXT NOT NULL,
            product_code TEXT NOT NULL, external_package TEXT NOT NULL, uid TEXT NOT NULL, retail INTEGER NOT NULL,
            expected_cost TEXT NOT NULL, status TEXT NOT NULL, reference TEXT NOT NULL,
            provider_order_id TEXT UNIQUE, provider_status TEXT, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id,mode,reference))""",
        """CREATE TABLE IF NOT EXISTS game_order_events(
            id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES game_orders(id), status TEXT NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS game_approvals(
            order_id INTEGER PRIMARY KEY REFERENCES game_orders(id), actor INTEGER NOT NULL REFERENCES users(id),
            cap TEXT NOT NULL, reason TEXT NOT NULL, state TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
        """CREATE TABLE IF NOT EXISTS game_provider_ledger(
            order_id INTEGER NOT NULL REFERENCES game_orders(id), kind TEXT NOT NULL, amount TEXT NOT NULL,
            currency TEXT NOT NULL CHECK(currency='THB'), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(order_id,kind))""",
        """CREATE TABLE IF NOT EXISTS game_poll_queue(
            order_id INTEGER PRIMARY KEY REFERENCES game_orders(id),actor INTEGER NOT NULL REFERENCES users(id),
            due INTEGER NOT NULL,deadline INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,
            state TEXT NOT NULL DEFAULT 'scheduled')""",
        "CREATE INDEX IF NOT EXISTS game_orders_owner ON game_orders(user_id,id)",
        "CREATE INDEX IF NOT EXISTS game_order_event_owner ON game_order_events(order_id,id)",
    )
    for statement in statements:
        c.execute(statement)
    columns={
        'game_products':{'popular':'INTEGER DEFAULT 0','min_price':'TEXT','category':'TEXT',
                         'approved_image':'TEXT','image_note':'TEXT'},
        'game_packages':{'promotion':'INTEGER','minimum_profit':'INTEGER DEFAULT 0'},
        'game_orders':{'coupon':'TEXT','provider_snapshot':'TEXT'},
        'game_approvals':{'balance':'TEXT'},
    }
    for table,fields in columns.items():
        existing={row[1] for row in c.execute(f'PRAGMA table_info({table})')}
        for name,spec in fields.items():
            if name not in existing:
                c.execute(f'ALTER TABLE {table} ADD COLUMN {name} {spec}')
    c.execute("INSERT OR IGNORE INTO providers VALUES('24term','24TERM','read_only')")


def record_sync(c, action, outcome, started, games=None, packages=None):
    c.execute('INSERT INTO game_sync_log(action,outcome,games,packages,latency_ms) VALUES(?,?,?,?,?)',
              (action,outcome,games,packages,round((monotonic()-started)*1000)))


def preserved_source_entities(c):
    """Return explicit per-row descriptive-field preservation policies on PostgreSQL.

    SQLite remains the legacy test/prototype path and keeps its historic import policy.
    """
    policies = {'game': set(), 'package': set(), 'social_service': set()}
    if not hasattr(c, 'connection'):
        return policies
    rows = c.execute("""SELECT entity_type,entity_id FROM data_source_policies
        WHERE policy='PRESERVE' AND entity_type IN ('game','package','social_service')""")
    for row in rows:
        if row['entity_type'] in policies:
            policies[row['entity_type']].add(str(row['entity_id']))
    return policies


def sync_games(c, catalog, full=True, *, preserve=None):
    if not catalog:
        raise term24.ProviderError('EMPTY_SNAPSHOT')
    c.execute('BEGIN IMMEDIATE')
    offered = {game['code'] for game in catalog if game['packages']}
    listed = {game['code'] for game in catalog}
    previously_offered = {row[0] for row in c.execute("""SELECT DISTINCT g.code FROM game_packages p
        JOIN game_products g ON g.id=p.game_id WHERE g.provider_id='24term' AND g.source='live'
          AND g.available=1 AND p.available=1""")}
    incomplete_details = (previously_offered & listed) - offered
    if not full:
        if incomplete_details:
            raise term24.ProviderError('INCOMPLETE_SNAPSHOT')
    elif (previously_offered - listed) or (previously_offered and not offered):
        raise term24.ProviderError('INCOMPLETE_SNAPSHOT')
    preserve = preserve if preserve is not None else preserved_source_entities(c)
    preserve_games = preserve.get('game', set())
    preserve_packages = preserve.get('package', set())
    seen_games=set()
    total=0
    for game in catalog:
        seen_games.add(game['code'])
        # A listed game with an empty detail has no fresh offers. Leave its last
        # verified metadata and package timestamps untouched as well as its prices.
        if game['code'] in incomplete_details:
            continue
        existing_game = c.execute("""SELECT id FROM game_products WHERE provider_id='24term'
            AND source='live' AND code=?""", (game['code'],)).fetchone()
        if existing_game and str(existing_game['id']) in preserve_games:
            c.execute("""UPDATE game_products SET image_url=?,
                approved_image=CASE WHEN image_url IS NOT DISTINCT FROM ? THEN approved_image END,
                available=1,checked=CURRENT_TIMESTAMP WHERE id=?""",
                (game['image'], game['image'], existing_game['id']))
        else:
            c.execute("""INSERT INTO game_products(provider_id,source,code,name,description,image_url,kind,popular,min_price)
                VALUES('24term','live',?,?,?,?,?,?,?) ON CONFLICT(provider_id,source,code) DO UPDATE SET
                name=excluded.name,description=excluded.description,image_url=excluded.image_url,kind=excluded.kind,
                popular=COALESCE(excluded.popular,game_products.popular),
                min_price=COALESCE(excluded.min_price,game_products.min_price),
                approved_image=CASE WHEN image_url IS excluded.image_url THEN approved_image END,
                available=1,checked=CURRENT_TIMESTAMP""",
                (game['code'],game['name'],game['description'],game['image'],game['kind'],
                 int(game['popular']) if game.get('popular') is not None else None,game.get('min_price')))
        gid=c.execute("SELECT id FROM game_products WHERE provider_id='24term' AND source='live' AND code=?",
                      (game['code'],)).fetchone()[0]
        existing={row['external_id']:row for row in c.execute('SELECT * FROM game_packages WHERE game_id=?',(gid,))}
        seen_packages=set()
        for package in game['packages']:
            ref=package['id']
            seen_packages.add(ref)
            total+=1
            prior=existing.get(ref)
            if prior is None:
                pid=c.execute('INSERT INTO game_packages(game_id,external_id,name,cost) VALUES(?,?,?,?)',
                              (gid,ref,package['name'],package['cost'])).lastrowid
                c.execute('INSERT INTO game_price_history(package_id,cost) VALUES(?,?)',(pid,package['cost']))
            else:
                keep_name = str(prior['id']) in preserve_packages
                change=(not keep_name and prior['name'] != package['name']) or Decimal(prior['cost']) != Decimal(package['cost'])
                reset=change or not prior['available']
                c.execute("""UPDATE game_packages SET name=?,cost=?,available=1,checked=CURRENT_TIMESTAMP,
                    published=CASE WHEN ? THEN 0 ELSE published END WHERE id=?""",
                    (prior['name'] if keep_name else package['name'],package['cost'],reset,prior['id']))
                if Decimal(prior['cost']) != Decimal(package['cost']):
                    c.execute('INSERT INTO game_price_history(package_id,cost,retail) VALUES(?,?,?)',
                              (prior['id'],package['cost'],prior['retail']))
        c.executemany('UPDATE game_packages SET available=0,published=0 WHERE id=?',
                      [(row['id'],) for ref,row in existing.items() if ref not in seen_packages])
    if full:
        missing=[(row['id'],) for row in c.execute("SELECT id,code FROM game_products WHERE provider_id='24term' AND source='live'")
                 if row['code'] not in seen_games]
        c.executemany('UPDATE game_products SET available=0 WHERE id=?',missing)
        c.executemany('UPDATE game_packages SET available=0,published=0 WHERE game_id=?',missing)
    summary={'games':len(catalog),'packages':total}
    if incomplete_details:
        summary['preserved_incomplete']=len(incomplete_details)
    return summary


def package_base_price(item):
    promo=item['promotion'] if item['promotion'] is not None else item['retail']
    return min(item['retail'],promo)


def discounted_total(c,user,item,coupon=0):
    member=c.execute('SELECT discount FROM memberships WHERE id=?',(user.get('membership',''),)).fetchone()
    base=package_base_price(item)
    discount=max(member[0] if member else 0,coupon or 0)
    floor=Decimal(item['cost'])*100+item['minimum_profit']
    return max(1,int(floor.to_integral_value(rounding=ROUND_CEILING)),(base*(100-discount)+50)//100)


def api_live_store(c):
    import socialone
    return socialone.live_store(c)


def published(c,user,exercise_game=None):
    records={}
    covers = None
    package_covers = {}
    verified_receipt = None
    qa_preview = False
    if hasattr(c, 'connection'):
        from app.publication import local_storefront, native_preview

        qa_preview = native_preview()
        if qa_preview:
            verified_receipt = """SELECT created FROM game_sync_log
                WHERE action='qa-host-read' AND outcome='ok' ORDER BY id DESC LIMIT 1"""
        elif local_storefront():
            verified_receipt = """SELECT created FROM game_sync_log
                WHERE action IN ('sync','scheduled-sync') AND outcome='ok'
                ORDER BY id DESC LIMIT 1"""
    if hasattr(c, 'connection'):
        # V4 publication uses the existing Asset Library, including expiring rights.
        from app.source_media import COMMERCIAL_MEDIA_PREDICATE

        covers = {int(r['reference']): r for r in c.execute(f"""SELECT DISTINCT ON (a.reference) a.reference,a.url,a.alt,a.owner_name
            FROM media_assets a WHERE a.entity='game' AND a.role='cover' AND {COMMERCIAL_MEDIA_PREDICATE}
            ORDER BY a.reference,a.id DESC""") if str(r['reference']).isdigit()}
        package_covers = {int(r['reference']): r for r in c.execute(f"""SELECT DISTINCT ON (a.reference) a.reference,a.url,a.alt,a.owner_name
            FROM media_assets a WHERE a.entity='package' AND a.role IN ('cover','package') AND {COMMERCIAL_MEDIA_PREDICATE}
            ORDER BY a.reference,a.id DESC""") if str(r['reference']).isdigit()}
    receipt_filter = ""
    if verified_receipt:
        live_match = ("(g.provider_id='24term' AND g.checked=(" + verified_receipt
                     + ") AND p.checked=(" + verified_receipt + "))")
        if qa_preview and isinstance(exercise_game, str) and re.fullmatch(r"QA-[0-9a-f]{24}", exercise_game):
            live_match = ("(" + live_match + " OR (g.provider_id='24term' AND g.source='live' "
                          "AND g.category='QA' AND g.code='" + exercise_game + "'))")
        receipt_filter = (" AND (g.source<>'live' OR " + live_match + ")" if qa_preview
                          else " AND g.source='live' AND " + live_match)
    for row in c.execute("""SELECT g.id,g.name,g.description,g.source,g.popular,g.category,g.approved_image,
        p.id AS package_id,p.name AS package_name,p.retail,p.promotion,p.minimum_profit,p.cost
        FROM game_products g JOIN game_packages p ON p.game_id=g.id
        WHERE g.available=1 AND p.available=1 AND p.published=1 AND p.retail>0
        """ + receipt_filter + " ORDER BY g.popular DESC,g.name,p.retail,p.id"):
        if api_live_store(c) and row['source'] != 'live':
            continue
        game=records.setdefault(row['id'],{k:row[k] for k in ('id','name','description','source','popular','category')})
        game['image']=covers.get(row['id'],{}).get('url') if covers is not None else term24.image_url(row['approved_image'])
        if covers is not None:
            game['image_alt']=covers.get(row['id'],{}).get('alt')
            game['image_credit']=covers.get(row['id'],{}).get('owner_name')
        package = {'id':row['package_id'],'name':row['package_name'],'retail':discounted_total(c,user,row)}
        if row['package_id'] in package_covers:
            picture=package_covers[row['package_id']]
            package.update(image=picture['url'],image_alt=picture['alt'],image_credit=picture['owner_name'])
        game.setdefault('packages',[]).append(package)
    return list(records.values())


def coupon_code(value,api):
    if not isinstance(value,str) or (value and not re.fullmatch(r'[A-Za-z0-9_-]{1,40}',value)):
        raise api.ApiError(400,'รหัสคูปองไม่ถูกต้อง')
    return value.upper()


def quote(c,u,data,api):
    pid=api.integer(data.get('package_id'),1,2**31-1,'แพ็กเกจ')
    if 'uid' in data:
        player(data['uid'], api)
    item=offer(c,pid,api)
    code=coupon_code(data.get('coupon',''),api)
    return {'total':package_coupon_price(c,u,item,code,api),'coupon':code}


def package_coupon_price(c, u, item, code, api, *, lock=False):
    from socialone import purchase_coupon_discount

    # sqlite3.Row membership checks values, so inspect its column names explicitly.
    game_id = item['game_id'] if 'game_id' in item.keys() else None  # noqa: SIM118
    discount = purchase_coupon_discount(c, u, code, package_base_price(item), game_id=game_id, lock=lock)
    if discount is None:
        raise api.ApiError(400,'คูปองใช้ไม่ได้')
    return discounted_total(c,u,item,discount)


def player(value, api):
    if not isinstance(value,str) or not re.fullmatch(r'[!-~]{1,50}',value):
        raise api.ApiError(400,'UID ต้องเป็น ASCII 1–50 ตัวอักษรโดยไม่มีช่องว่าง')
    return value


def offer(c, pid, api):
    row=c.execute("""SELECT p.*,g.name AS game_name,g.code,g.source,g.available AS game_available
        FROM game_packages p JOIN game_products g ON g.id=p.game_id WHERE p.id=?""",(pid,)).fetchone()
    if not row or not row['available'] or not row['game_available'] or not row['published'] or (api_live_store(c) and row['source'] != 'live'):
        raise api.ApiError(409,'แพ็กเกจยังไม่เปิดให้บริการ')
    return row


def history(c, user, api):
    query="""SELECT id,mode,game_name,package_name,uid,retail,status,created,provider_order_id,
            (SELECT state FROM game_poll_queue WHERE order_id=game_orders.id) poll_state FROM game_orders"""
    params=()
    if user['role']=='customer':
        query+=' WHERE user_id=?'
        params=(user['id'],)
    rows = api.rows(c,query+' ORDER BY id DESC LIMIT 250',params)
    if user['role']=='customer':
        for row in rows:
            row.pop('provider_order_id', None)
            row.pop('poll_state', None)
    return rows


def order_detail(c, u, query, api):
    value=query.get('id',[''])[0]
    if not re.fullmatch(r'[0-9]{1,10}',value):
        raise api.ApiError(400,'เลขรายการไม่ถูกต้อง')
    oid=api.integer(int(value),1,2**31-1,'รายการ')
    row=c.execute("SELECT * FROM game_orders WHERE id=? AND (user_id=? OR ?)",
                  (oid,u['id'],u['role']=='admin' and 'orders' in u['permissions'])).fetchone()
    if not row:
        raise api.ApiError(404,'ไม่พบรายการเติมเกม')
    fields=('id','mode','game_name','package_name','uid','retail','status','created','provider_order_id','reference','coupon')
    extras={}
    if u['role']=='customer':
        fields=('id','mode','game_name','package_name','uid','retail','status','created','coupon')
    if u['role']=='admin' and 'finance' in u['permissions']:
        extras['provider']=json.loads(row['provider_snapshot']) if row['provider_snapshot'] else None
        extras['approval']=api.rows(c,'SELECT cap,balance,state FROM game_approvals WHERE order_id=?',(oid,))
    return {'order':{name:row[name] for name in fields},**extras,
            'events':api.rows(c,'SELECT status,created FROM game_order_events WHERE order_id=? ORDER BY id',(oid,))}


def set_state(c, oid, status):
    if c.execute('UPDATE game_orders SET status=? WHERE id=? AND status<>?',(status,oid,status)).rowcount:
        event(c,oid,status)


def event(c, oid, status):
    c.execute('INSERT INTO game_order_events(order_id,status) VALUES(?,?)',(oid,status))


def mock_buy(c, u, data, api):
    if u['role']!='customer' or data.get('mode','MOCK')!='MOCK':
        raise api.ApiError(403,'เฉพาะการเติมเกมจำลองจากบัญชีลูกค้า')
    pid=api.integer(data.get('package_id'),1,2**31-1,'แพ็กเกจ')
    uid=player(data.get('uid'),api)
    ref=api.string(data.get('reference'),16,100,'เลขอ้างอิง')
    if not re.fullmatch(r'[A-Za-z0-9_.:-]+',ref):
        raise api.ApiError(400,'เลขอ้างอิงไม่ถูกต้อง')
    total=api.integer(data.get('expected_total'),1,2**53-1,'ยอดที่ยืนยัน')
    coupon=coupon_code(data.get('coupon',''),api)
    previous=c.execute("SELECT * FROM game_orders WHERE user_id=? AND mode='MOCK' AND reference=?",
                       (u['id'],ref)).fetchone()
    if previous:
        if (previous['package_id'],previous['uid'],previous['retail'],previous['coupon'] or '')!=(pid,uid,total,coupon):
            raise api.ApiError(409,'เลขอ้างอิงนี้ใช้กับรายการอื่นแล้ว')
        return {'id':previous['id'],'duplicate':True}
    item=offer(c,pid,api)
    if package_coupon_price(c,u,item,coupon,api,lock=True)!=total:
        raise api.ApiError(409,'ราคาเปลี่ยนแล้ว กรุณาตรวจสอบใหม่')
    if not c.execute('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',
                     (total,u['id'],total)).rowcount:
        raise api.ApiError(400,'เครดิตทดสอบไม่พอ')
    oid=create_order(c,u['id'],item,uid,total,'MOCK','pending',ref)
    if coupon:
        c.execute('UPDATE game_orders SET coupon=? WHERE id=?',(coupon,oid))
    c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'game_order',?,?)",
              (u['id'],-total,f'game:{oid}'))
    return {'id':oid,'duplicate':False}


def create_order(c, actor, item, uid, total, mode, state, ref):
    oid=c.execute("""INSERT INTO game_orders(user_id,mode,package_id,game_name,package_name,product_code,
        external_package,uid,retail,expected_cost,status,reference) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
        (actor,mode,item['id'],item['game_name'],item['name'],item['code'],item['external_id'],uid,total,item['cost'],state,ref)).lastrowid
    event(c,oid,state)
    return oid


def finish_mock(c, u, data, api):
    oid=api.integer(data.get('id'),1,2**31-1,'รายการ')
    state=data.get('status')
    if state not in ('success','canceled'):
        raise api.ApiError(400,'เลือกผลจำลอง')
    row=c.execute("SELECT * FROM game_orders WHERE id=? AND mode='MOCK'",(oid,)).fetchone()
    if not row:
        raise api.ApiError(404,'ไม่พบรายการจำลอง')
    if row['status']==state:
        return {'ok':True}
    if row['status']!='pending':
        raise api.ApiError(409,'รายการสิ้นสุดแล้ว')
    if state=='canceled':
        c.execute("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(?,'game_refund',?,?)",
                  (row['user_id'],row['retail'],f'game:{oid}'))
        c.execute('UPDATE users SET balance=balance+? WHERE id=?',(row['retail'],row['user_id']))
    set_state(c,oid,state)
    api.socialone.audit(c,u['id'],'game_mock_'+state,oid)
    return {'ok':True}


def create_mock_package(c, u, data, api):
    code=term24.identifier(data.get('code'))
    package_id=term24.identifier(data.get('external_id'),True)
    game=api.string(data.get('game_name'),2,150,'ชื่อเกมจำลอง')
    name=api.string(data.get('name'),2,150,'ชื่อแพ็กเกจจำลอง')
    cost=term24.decimal_text(data.get('cost'))
    c.execute("""INSERT INTO game_products(provider_id,source,code,name,description,kind)
        VALUES('24term','mock',?,?,?,'gtopup') ON CONFLICT(provider_id,source,code) DO NOTHING""",
        (code,game,api.string(data.get('description'),1,1500,'รายละเอียด')))
    gid=c.execute("SELECT id FROM game_products WHERE provider_id='24term' AND source='mock' AND code=?",(code,)).fetchone()[0]
    if c.execute('SELECT 1 FROM game_packages WHERE game_id=? AND external_id=?',(gid,package_id)).fetchone():
        raise api.ApiError(409,'มีแพ็กเกจจำลองนี้แล้ว')
    pid=c.execute('INSERT INTO game_packages(game_id,external_id,name,cost) VALUES(?,?,?,?)',(gid,package_id,name,cost)).lastrowid
    api.socialone.audit(c,u['id'],'game_fixture_created',pid)
    return {'id':pid}


def valid_package_prices(retail, promotion, cost_in_satang, minimum_profit):
    floor = max(1, cost_in_satang + minimum_profit)
    return (
        retail is not None and floor <= retail <= 10000000
        and (promotion is None or floor <= promotion < retail)
    )


def price_package(c, u, data, api):
    pid=api.integer(data.get('id'),1,2**31-1,'แพ็กเกจ')
    current=c.execute('SELECT * FROM game_packages WHERE id=?',(pid,)).fetchone()
    if not current:
        raise api.ApiError(404,'ไม่พบแพ็กเกจ')
    mode=data.get('mode','fixed')
    allowed=api.integer(data.get('amount'),0,10000000,'ราคาหรือส่วนต่าง')
    cost=Decimal(current['cost'])*100
    price=allowed if mode=='fixed' else cost+allowed if mode=='fixed_markup' else cost*(10000+allowed)/10000
    if mode not in ('fixed','fixed_markup','percentage') or (mode=='percentage' and allowed>100000):
        raise api.ApiError(400,'วิธีคิดราคาไม่ถูกต้อง')
    retail=int(Decimal(price).quantize(Decimal(1),rounding=ROUND_HALF_UP))
    minimum=api.integer(data.get('minimum_profit',current['minimum_profit']),0,10000000,'กำไรขั้นต่ำ')
    promotion=data.get('promotion',current['promotion'])
    if promotion in ('',None):
        promotion=None
    else:
        promotion=api.integer(promotion,1,10000000,'ราคาโปรโมชัน')
    if not valid_package_prices(retail, promotion, cost, minimum):
        raise api.ApiError(400,'ราคาขายต้องครอบคลุมต้นทุน')
    c.execute('UPDATE game_packages SET retail=?,promotion=?,minimum_profit=? WHERE id=?',(retail,promotion,minimum,pid))
    c.execute('INSERT INTO game_price_history(package_id,cost,retail,actor) VALUES(?,?,?,?)',
              (pid,current['cost'],retail,u['id']))
    api.socialone.audit(c,u['id'],'game_price',pid)
    return {'ok':True}


def publish(c, u, data, api):
    pid=api.integer(data.get('id'),1,2**31-1,'แพ็กเกจ')
    active=api.integer(data.get('publish'),0,1,'สถานะ')
    note=api.string(data.get('note'),10,500,'หลักฐานตรวจสิทธิ์')
    if active:
        current = c.execute(
            'SELECT retail,promotion,cost,minimum_profit FROM game_packages WHERE id=? AND available=1',
            (pid,),
        ).fetchone()
        if not current or not valid_package_prices(
            current['retail'], current['promotion'], Decimal(current['cost']) * 100, current['minimum_profit'],
        ):
            raise api.ApiError(409, 'กำหนดราคาและตรวจความพร้อมก่อนเผยแพร่')
    if not c.execute("""UPDATE game_packages SET published=?,review_note=?,reviewed_by=? WHERE id=?
            AND (?=0 OR (available=1 AND retail>0))""",
            (active,note,u['id'],pid,active)).rowcount:
        raise api.ApiError(409,'กำหนดราคาและตรวจความพร้อมก่อนเผยแพร่')
    api.socialone.audit(c,u['id'],'game_review',pid)
    return {'ok':True}


def game_metadata(c,u,data,api):
    gid=api.integer(data.get('id'),1,2**31-1,'เกม')
    category=api.string(data.get('category',''),0,80,'หมวดหมู่').strip()
    if not c.execute("UPDATE game_products SET category=? WHERE id=?",(category or None,gid)).rowcount:
        raise api.ApiError(404,'ไม่พบเกม')
    api.socialone.audit(c,u['id'],'game_category',gid)
    return {'ok':True}


def review_image(c,u,data,api):
    gid=api.integer(data.get('id'),1,2**31-1,'เกม')
    approve=api.integer(data.get('approve'),0,1,'สถานะ')
    note=api.string(data.get('note'),10,500,'หลักฐานสิทธิ์ใช้รูป')
    candidate=c.execute('SELECT image_url FROM game_products WHERE id=?',(gid,)).fetchone()
    if not candidate or (approve and not term24.image_url(candidate['image_url'])):
        raise api.ApiError(409,'ไม่มีรูปจาก Provider ที่สามารถอนุมัติได้')
    if hasattr(c, 'connection'):
        if approve:
            c.execute("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,license_note,provenance)
                SELECT 'game',id::text,'cover',image_url,name,'https://24term.in.th/developer',?,'official'
                FROM game_products WHERE id=? ON CONFLICT(entity,reference,role,url) DO NOTHING""", (note,gid))
        else:
            c.execute("UPDATE media_assets SET status='disabled',updated=CURRENT_TIMESTAMP WHERE entity='game' AND reference=?", (str(gid),))
        c.execute('UPDATE game_products SET approved_image=NULL,image_note=? WHERE id=?',(note,gid))
        api.socialone.audit(c,u['id'],'game_image_review_requested' if approve else 'game_image_disabled',gid)
        return {'ok':True,'status':'pending' if approve else 'disabled'}
    c.execute('UPDATE game_products SET approved_image=?,image_note=? WHERE id=?',(candidate['image_url'] if approve else None,note,gid))
    api.socialone.audit(c,u['id'],'game_image_review',gid)
    return {'ok':True}


def live_preflight(item,adapter):
    # A retained database snapshot is useful for storefront history, but is not
    # evidence that a game/package remains orderable. Check the root listing,
    # then fetch only this product's detail before reading balance or holding.
    listed=adapter.listed_product(item['code'])
    game=adapter.detail(listed['code'])
    if game['kind']!='gtopup':
        raise term24.ProviderError('PRODUCT_NOT_ORDERABLE',409)
    pkg=next((p for p in game['packages'] if p['id']==item['external_id']),None)
    if not pkg or Decimal(pkg['cost'])!=Decimal(item['cost']):
        raise term24.ProviderError('PRICE_REVIEW_REQUIRED',409)
    balance=adapter.balance()
    return {'cost':pkg['cost'],'balance':balance['balance']}


def hold_live(c,u,data,api):
    pid=api.integer(data.get('package_id'),1,2**31-1,'แพ็กเกจ')
    item=offer(c,pid,api)
    uid=player(data.get('uid'),api)
    cap=term24.decimal_text(data.get('cap'))
    reason=api.string(data.get('reason'),10,500,'หลักฐานอนุมัติรายรายการ')
    if item['source']!='live' or Decimal(cap)<Decimal(item['cost']):
        raise api.ApiError(409,'ต้องใช้แพ็กเกจจริงที่ตรวจแล้วและวงเงินครอบคลุมต้นทุน')
    ref=hashlib.sha256(json.dumps([u['id'],pid,uid,cap,item['cost'],reason]).encode()).hexdigest()
    prior=c.execute("SELECT id FROM game_orders WHERE user_id=? AND mode='LIVE' AND reference=?",(u['id'],ref)).fetchone()
    if prior:
        return {'id':prior['id'],'status':'held_no_spend_guarantee','dispatched':False}
    preflight=live_preflight(item,term24.Term24ReadOnly())
    if Decimal(preflight['balance'])<Decimal(preflight['cost']):
        raise api.ApiError(409,'เครดิต Provider ต่ำกว่าต้นทุนล่าสุด')
    c.execute('BEGIN IMMEDIATE')
    fresh=offer(c,pid,api)
    if (fresh['cost'],fresh['retail'])!=(item['cost'],item['retail']):
        raise api.ApiError(409,'ราคาเปลี่ยนแล้ว กรุณาตรวจสอบใหม่')
    prior=c.execute("SELECT id FROM game_orders WHERE user_id=? AND mode='LIVE' AND reference=?",(u['id'],ref)).fetchone()
    if prior:
        return {'id':prior['id'],'status':'held_no_spend_guarantee','dispatched':False}
    oid=create_order(c,u['id'],item,uid,item['retail'],'LIVE','held_no_spend_guarantee',ref)
    c.execute('INSERT INTO game_approvals(order_id,actor,cap,reason,state,balance) VALUES(?,?,?,?,?,?)',
              (oid,u['id'],cap,reason,'approved_but_held',preflight['balance']))
    api.socialone.audit(c,u['id'],'game_live_hold',oid)
    return {'id':oid,'status':'held_no_spend_guarantee','dispatched':False,'reference':ref,
            'uid':uid,'game':item['game_name'],'package':item['name'],'cap':cap,**preflight}


def inspect_existing(c,u,data,api):
    order_id=term24.identifier(data.get('provider_order_id'),True)
    api.string(data.get('reason'),10,500,'หลักฐานอนุญาตตรวจรายการ')
    result=term24.Term24ReadOnly().status(order_id)
    c.execute('BEGIN IMMEDIATE')
    row=record_observation(c,u,data,result,api)
    if row and data.get('follow') is True and result['status'] in ('pending','paid'):
        now=int(time())
        c.execute('''INSERT INTO game_poll_queue(order_id,actor,due,deadline) VALUES(?,?,?,?)
            ON CONFLICT(order_id) DO UPDATE SET actor=excluded.actor,due=excluded.due,
            deadline=excluded.deadline,attempts=0,state='scheduled' ''',(row['id'],u['id'],now+20,now+600))
    return {**{key:result[key] for key in ('id','status','provider_status','price','refunded')},'tracked':bool(row)}


def inspect_v2(c,u,data,api):
    raw=api.string(data.get('orders'),1,4099,'เลขรายการ')
    ids=[order_id.strip() for order_id in raw.split(',')]
    api.string(data.get('reason'),10,500,'หลักฐานอนุญาตตรวจรายการ')
    result=term24.Term24ReadOnly().compatibility('status',ids)
    api.socialone.audit(c,u['id'],'game_existing_status_v2',len(ids))
    return {'result':result}


def record_observation(c,u,data,result,api):
    order_id=result['id']
    row=c.execute('SELECT * FROM game_orders WHERE provider_order_id=?',(order_id,)).fetchone()
    if row and row['mode']!='OBSERVED':
        raise api.ApiError(409,'พบเลขอ้างอิงซ้ำกับรายการที่ระบบจัดการอยู่')
    if row and any(field in result and result[field]!=row[column] for field,column in (
            ('uid','uid'),('product_code','product_code'),('package_id','external_package'))):
        raise api.ApiError(409,'ข้อมูลออเดอร์ขัดกับข้อมูลเดิม ต้องตรวจสอบด้วยเจ้าหน้าที่')
    if row and row['status'] in ('success','canceled') and result['status']!=row['status']:
        raise api.ApiError(409,'สถานะขัดกับผลเดิม ต้องตรวจสอบด้วยเจ้าหน้าที่')
    if not row and result.get('product_code') and result.get('package_id') and result.get('uid'):
        item=c.execute("""SELECT p.*,g.name AS game_name,g.code FROM game_packages p JOIN game_products g ON g.id=p.game_id
            WHERE g.source='live' AND g.provider_id='24term' AND g.code=? AND p.external_id=?""",
            (result['product_code'],result['package_id'])).fetchone()
        if item:
            oid=create_order(c,u['id'],item,player(result['uid'],api),0,'OBSERVED',result['status'],'provider:'+order_id)
            c.execute('UPDATE game_orders SET provider_order_id=? WHERE id=?',(order_id,oid))
            row=c.execute('SELECT * FROM game_orders WHERE id=?',(oid,)).fetchone()
    if row:
        oid=row['id']
        set_state(c,oid,result['status'])
        c.execute('UPDATE game_orders SET provider_status=?,provider_snapshot=? WHERE id=?',
                  (result['provider_status'],json.dumps(result,ensure_ascii=False),oid))
        # A first observation may already be terminal. 24term cancels by
        # refunding the charged amount, so keep both sides of that settlement
        # even when we never observed the intermediate paid/pending state.
        if result['status'] in ('paid','pending','success','canceled') and result['price'] is not None:
            c.execute("INSERT OR IGNORE INTO game_provider_ledger VALUES(?,'debit',?,'THB',CURRENT_TIMESTAMP)",(oid,result['price']))
        debit=c.execute("SELECT amount FROM game_provider_ledger WHERE order_id=? AND kind='debit'",(oid,)).fetchone()
        if result['status']=='canceled' and result['refunded'] and debit and result['price'] is not None and Decimal(debit[0])==Decimal(result['price']):
            c.execute("INSERT OR IGNORE INTO game_provider_ledger VALUES(?,'refund',?,'THB',CURRENT_TIMESTAMP)",(oid,result['price']))
    api.socialone.audit(c,u['id'],'game_existing_status',order_id)
    return row



def poll_once(api, now):
    if not term24.enabled():
        return False
    with api.db() as c:
        c.execute('BEGIN IMMEDIATE')
        c.execute("UPDATE game_poll_queue SET state='pending_review' WHERE state='scheduled' AND deadline<=?",(now,))
        job=c.execute('''SELECT q.*,o.provider_order_id FROM game_poll_queue q
            JOIN game_orders o ON o.id=q.order_id JOIN users u ON u.id=q.actor
            WHERE q.state='scheduled' AND q.due<=? AND q.deadline>? AND o.mode='OBSERVED'
                AND o.provider_order_id IS NOT NULL AND u.role='admin' AND u.suspended=0
                AND o.status IN ('paid','pending')
            ORDER BY q.due LIMIT 1''',(now,now)).fetchone()
        if not job:return False
        c.execute('UPDATE game_poll_queue SET due=?,attempts=attempts+1 WHERE order_id=?',(now+60,job['order_id']))
    try:
        result=term24.Term24ReadOnly().status(job['provider_order_id'])
        with api.db() as c:
            c.execute('BEGIN IMMEDIATE')
            record_observation(c,{'id':job['actor']},{},result,api)
            c.execute('UPDATE game_poll_queue SET due=?,attempts=0,state=? WHERE order_id=?',
                      (now+20,'finished' if result['status'] in ('success','canceled') else 'scheduled',job['order_id']))
    except term24.ProviderError as error:
        with api.db() as c:
            if error.status==401 or error.code=='UNAUTHORIZED':
                c.execute("UPDATE game_poll_queue SET state='paused_auth' WHERE state='scheduled'")
            elif error.status==429 or error.code in ('UPSTREAM_TIMEOUT','UPSTREAM_UNAVAILABLE','CIRCUIT_OPEN'):
                c.execute('UPDATE game_poll_queue SET due=? WHERE order_id=?',
                          (now+min(180,20*(2**min(job['attempts']+1,4))),job['order_id']))
            else:
                c.execute("UPDATE game_poll_queue SET state='pending_review' WHERE order_id=?",(job['order_id'],))
            api.socialone.audit(c,job['actor'],'game_poll_'+error.code,job['order_id'])
    except api.ApiError:
        with api.db() as c:
            c.execute("UPDATE game_poll_queue SET state='pending_review' WHERE order_id=?",(job['order_id'],))
    return True


def poll_loop(api, stopped):
    while not stopped.wait(5):
        try:
            poll_once(api,int(time()))
        except api.sqlite3.Error:
            # A locked or temporarily unavailable store is retried on the next tick.
            continue


def sync_interval():
    value=os.environ.get('SOCIALONE_24TERM_SYNC_MINUTES','0')
    try:
        requested=int(value)
    except ValueError:
        return 0
    return max(10,requested) if requested>0 else 0


def scheduled_sync(api):
    interval=sync_interval()
    if not interval or not term24.enabled():
        return
    with api.db() as c:
        recent=c.execute("""SELECT 1 FROM game_sync_log WHERE action IN ('sync','scheduled-sync')
            AND created>datetime('now',?) LIMIT 1""",(f'-{interval} minutes',)).fetchone()
        if recent or not sync_lock.acquire(blocking=False):
            return
        try:
            process_provider(c,'scheduled-sync')
        except term24.ProviderError:
            return
        finally:
            sync_lock.release()


def sync_loop(api, stopped):
    while not stopped.wait(30):
        try:
            scheduled_sync(api)
        except api.sqlite3.Error:
            continue


@contextmanager
def provider_read_lock(c, lock, *, blocking=True):
    """Yield whether the HTTP caller owns the commit, or None if the lock is busy."""
    if not lock.acquire(blocking=blocking):
        yield None
        return
    transaction_locks = getattr(c, 'provider_read_locks', None)
    if transaction_locks is not None:
        transaction_locks.callback(lock.release)
        yield True
    else:
        try:
            yield False
        finally:
            lock.release()


def process_provider(c, action, code=None, *, commit_success=True):
    if action in ('sync', 'scheduled-sync', 'incremental') and not provider_sync.catalog_sync_available(c, '24term'):
        raise term24.ProviderError('SYNC_IN_PROGRESS', 409)
    start=monotonic()
    adapter=term24.Term24ReadOnly()
    try:
        if action in ('sync','scheduled-sync'):
            result=sync_games(c,adapter.catalog())
        elif action=='incremental':
            result=sync_games(c,[adapter.detail(code)],full=False)
        elif action=='legacy':
            games=adapter.catalog(legacy=True)
            result={'games':len(games),'packages':sum(len(game['packages']) for game in games)}
        elif action.startswith('v2-'):
            result=adapter.compatibility(action[3:])
        else:
            result=adapter.balance()
        if action in ('balance','v2-balance'):
            c.execute("""INSERT INTO provider_balance_snapshots(provider_id,balance,currency) VALUES('24term',?,?)
                ON CONFLICT(provider_id) DO UPDATE SET balance=excluded.balance,
                currency=excluded.currency,checked=CURRENT_TIMESTAMP""",(result['balance'],result['currency']))
        counts=result if isinstance(result,dict) else {'packages':len(result)}
        record_sync(c,action,'ok',start,counts.get('games'),counts.get('packages'))
        if commit_success:
            c.commit()
        return result
    except term24.ProviderError as error:
        c.rollback()
        record_sync(c,action,error.code,start)
        c.commit()
        raise


def provider_read(c,u,data,api):
    action=data.get('action')
    if action not in ('sync','incremental','legacy','balance','v2-services','v2-balance'):
        raise api.ApiError(400,'เลือกการอ่านข้อมูลที่รองรับ')
    code=term24.identifier(data.get('code')) if action=='incremental' else None
    with provider_read_lock(c, sync_lock, blocking=False) as defer_commit:
        if defer_commit is None:
            raise api.ApiError(409,'กำลังอ่านข้อมูล Provider')
        result=process_provider(c,action,code,commit_success=not defer_commit)
        api.socialone.audit(c,u['id'],'game_provider_'+action,code or '24term')
        return {'result':result}


def discrepancies(c, api):
    observations=api.rows(c,"""SELECT o.id,o.status,o.expected_cost,o.provider_snapshot,
        d.amount AS debit,r.amount AS refund
        FROM game_orders o LEFT JOIN game_provider_ledger d ON d.order_id=o.id AND d.kind='debit'
        LEFT JOIN game_provider_ledger r ON r.order_id=o.id AND r.kind='refund'
        WHERE o.mode='OBSERVED' ORDER BY o.id DESC LIMIT 100""")
    findings=[]
    for row in observations:
        if row['debit'] is not None and Decimal(row['debit'])!=Decimal(row['expected_cost']):
            findings.append({'id':row['id'],'reason':'cost_changed','expected':row['expected_cost'],'actual':row['debit']})
        if row['status']=='canceled':
            snapshot=json.loads(row['provider_snapshot']) if row['provider_snapshot'] else {}
            reported_price=snapshot.get('price') if snapshot.get('refunded') else None
            if reported_price is not None and row['debit'] is not None and Decimal(reported_price)!=Decimal(row['debit']):
                findings.append({'id':row['id'],'reason':'refund_amount_mismatch',
                                 'expected':row['debit'],'actual':reported_price})
            elif row['refund'] is None:
                findings.append({'id':row['id'],'reason':'refund_unconfirmed','expected':row['debit'],'actual':None})
    return findings


def finance_totals(c):
    sales=c.execute("SELECT retail,expected_cost FROM game_orders WHERE mode='MOCK' AND status='success'")
    gross=0
    mock_cost=Decimal(0)
    for row in sales:
        gross+=row['retail']
        mock_cost+=Decimal(row['expected_cost'])
    earned=Decimal(gross)/100
    actual={'debit':Decimal(0),'refund':Decimal(0)}
    for row in c.execute("""SELECT l.kind,l.amount FROM game_provider_ledger l
        JOIN game_orders o ON o.id=l.order_id WHERE o.mode='OBSERVED'"""):
        actual[row['kind']]+=Decimal(row['amount'])
    demo_refunds=c.execute("SELECT COALESCE(sum(amount),0) FROM ledger WHERE kind='game_refund'").fetchone()[0]
    return {'demo_revenue':gross,'demo_profit_thb':format(earned-mock_cost,'f'),'demo_refunds':demo_refunds,
            'provider_debit_thb':format(actual['debit'],'f'),'provider_refund_thb':format(actual['refund'],'f'),
            'provider_ledger_scope':'OBSERVED_QA_TEST_ONLY'}


def provider_warnings(c):
    balance=c.execute("SELECT balance FROM provider_balance_snapshots WHERE provider_id='24term'").fetchone()
    threshold=os.environ.get('SOCIALONE_24TERM_LOW_BALANCE_THB','').strip()
    low=False
    if threshold:
        threshold=term24.decimal_text(threshold)
        low=bool(balance and Decimal(balance[0])<Decimal(threshold))
    latest=c.execute("SELECT max(created) FROM game_sync_log WHERE action IN ('sync','scheduled-sync') AND outcome='ok'").fetchone()[0]
    stale=not latest or c.execute("SELECT ? < datetime('now','-1 day')",(latest,)).fetchone()[0]==1
    return {'low_funds':low,'threshold':threshold or None,'last_catalog_sync':latest,'catalog_stale':stale}


POSTS={
    'game-order':mock_buy, 'game-quote':quote, 'admin/game-metadata':game_metadata, 'admin/game-image':review_image, 'admin/game-fixture':create_mock_package, 'admin/game-price':price_package,
    'admin/game-publish':publish, 'admin/game-finalize':finish_mock, 'admin/game-live-intent':hold_live,
    'admin/game-provider':provider_read, 'admin/game-existing-status':inspect_existing,
    'admin/game-v2-status':inspect_v2,
}
READS={'game-store','game-history','game-order-detail','admin/game-catalog','admin/game-orders','admin/game-provider'}

def route(c,u,method,resource,data,api):
    try:
        if method=='POST' and resource in POSTS:
            return POSTS[resource](c,u,data,api)
        if resource=='game-store':
            return {'games':published(c,u,data.get('_qa_exercise_game'))}
        if resource in ('game-history','admin/game-orders'):
            if resource=='game-history' and u['role']!='customer':
                raise api.ApiError(403,'ใช้ประวัติลูกค้าจากบัญชีลูกค้า')
            return {'orders':history(c,u,api),
                    'discrepancies':discrepancies(c,api) if resource=='admin/game-orders' and 'finance' in u['permissions'] else [],
                    'finance_totals':finance_totals(c) if resource=='admin/game-orders' and 'finance' in u['permissions'] else None,
                    'review_queue':api.rows(c,"SELECT o.id AS order_id,COALESCE(q.state,o.status) AS state,\n                        q.attempts,q.deadline FROM game_orders o LEFT JOIN game_poll_queue q ON q.order_id=o.id\n                        WHERE q.state IN ('pending_review','paused_auth') OR o.status IN ('held_no_spend_guarantee','paid')\n                        ORDER BY o.id DESC LIMIT 100") if resource=='admin/game-orders' else [],
                    'provider_ledger':api.rows(c,'SELECT order_id,kind,amount,currency,created FROM game_provider_ledger ORDER BY created DESC LIMIT 100') if resource=='admin/game-orders' and 'finance' in u['permissions'] else []}
        if resource=='game-order-detail':
            return order_detail(c,u,data,api)
        if resource=='admin/game-catalog':
            return {'packages':api.rows(c,"""SELECT p.*,g.name AS game_name,g.source,g.code,g.image_url,g.kind
                FROM game_packages p JOIN game_products g ON g.id=p.game_id ORDER BY g.source,g.name,p.id"""),
                'games':api.rows(c,'SELECT id,name,category,popular,approved_image,image_url,min_price FROM game_products ORDER BY name,id'),
                'prices':api.rows(c,'SELECT * FROM game_price_history ORDER BY id DESC LIMIT 100')}
        if resource=='admin/game-provider':
            return {'read_enabled':term24.enabled(),'legacy_enabled':term24.read_opted_in(),
                    'key_configured':term24.has_key(),'live_dispatch':False,
                    'read_limit':term24.request_rate(),'sync_interval':sync_interval(),
                    'capabilities':term24.CAPABILITIES,'warnings':provider_warnings(c),
                    'balance':api.rows(c,"SELECT balance,currency,checked FROM provider_balance_snapshots WHERE provider_id='24term'"),
                    'sync':api.rows(c,'SELECT * FROM game_sync_log ORDER BY id DESC LIMIT 30'),
                    'audit':api.rows(c,"SELECT actor_id,action,subject,created FROM audit_log WHERE action GLOB 'game_*' ORDER BY id DESC LIMIT 30") if 'roles' in u['permissions'] else [],
                    'counts':api.rows(c,"""SELECT g.source,count(DISTINCT g.id) games,count(p.id) packages
                         FROM game_products g LEFT JOIN game_packages p ON p.game_id=g.id AND p.available=1
                         WHERE g.available=1 GROUP BY g.source""")}
        raise api.ApiError(404,'ไม่พบ API เติมเกม')
    except term24.ProviderError as error:
        raise api.ApiError(error.status if error.status in (400,409,429) else 502,'24TERM: '+error.code) from None
