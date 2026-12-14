"""Atomic first-party commerce with Test Wallet, locked stock and immutable receipts."""
from collections import defaultdict
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, text

from app.api.v1.business_settings import read_values
from app.api.v1.market_access import marketplace
from app.api.v1.shop import (
    PRODUCT_TABLE,
    _audit,
    _encryption_key,
    _published,
    public_product_id_query,
)
from app.checkout_quotes import private_quote_digest
from app.coupons import cart_coupon
from app.merchandising import require_visible
from app.publication import fixture_mode, native_preview, test_wallet_writes_enabled

router = APIRouter(prefix='/api/v1/shop', tags=['Cart and refunds'])


class Quantity(BaseModel):
    model_config = ConfigDict(extra='forbid')
    quantity: int = Field(strict=True, ge=0, le=20)


class Coupon(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    coupon: str = Field(default='', pattern=r'^[A-Za-z0-9_-]{0,40}$')


class Confirm(Coupon):
    request_id: UUID
    quote_hash: str = Field(pattern=r'^[a-f0-9]{64}$')
    expected_total: int = Field(strict=True, ge=1, le=200_000_000)


class Reserve(Confirm):
    reserve_wallet: bool = False


class Reason(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    reason: str = Field(min_length=10, max_length=1000)


def lock_user(db, uid):
    return db.scalar(text('SELECT balance FROM users WHERE id=:uid FOR UPDATE'), {'uid': uid})


def _cart_unit_charges(rows, subtotal, percent):
    units = [row for row in rows for _ in range(row['quantity'])]
    target = max(len(units), (subtotal * (100 - percent) + 50) // 100)
    distributable = target - len(units)
    charges = [1 + distributable * row['price'] // subtotal for row in units]
    # Preserve the existing order for rounding cents where retail permits it.
    for i in range(target - sum(charges)):
        charges[i] = min(units[i]['price'], charges[i] + 1)
    unallocated = target - sum(charges)
    for i, row in enumerate(units):
        if not unallocated:
            break
        extra = min(unallocated, row['price'] - charges[i])
        charges[i] += extra
        unallocated -= extra
    # When a cost floor limits a discount, leave the other units' discounts intact.
    return [(row, max(row['cost'], charge)) for row, charge in zip(units, charges, strict=True)]


def _cart_charges(rows):
    # Round within each discount group so coupon cents cannot cross into ineligible lines.
    groups = defaultdict(list)
    for row in rows:
        groups[row['unit_discount_percent']].append(row)
    charge_groups = {
        percent: iter(_cart_unit_charges(group, sum(row['price'] * row['quantity'] for row in group), percent))
        for percent, group in groups.items()
    }
    # Stock assignment, fee splits and refunds follow the existing product order.
    return [next(charge_groups[row['unit_discount_percent']]) for row in rows for _ in range(row['quantity'])]


def checkout_fee(total: int, fee_bps: int) -> int:
    return (total * fee_bps + 9999) // 10000 if fee_bps else 0


def apply_checkout_fee(charges, fee: int):
    if not charges:
        if fee:
            raise ValueError('Cannot allocate a checkout fee without order lines')
        return []
    per_line, remainder = divmod(fee, len(charges))
    return [(row, amount + per_line + (1 if index < remainder else 0))
            for index, (row, amount) in enumerate(charges)]


def cart_quote(db, user, coupon, *, lock=False):
    query = """
        SELECT p.id,p.name,p.price,p.cost,p.warranty,p.state,p.content_origin,p.publication_verified,p.resale_record,
            (p.resale_record IN ('SYNTHETIC','QA_SAMPLE_FIXTURE_V1')) AS is_sample,c.quantity,
            (SELECT count(*) FROM shop_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL AND NOT i.withdrawn
              AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:uid)) AS stock
        FROM shop_cart c JOIN shop_products p ON p.id=c.product_id
        WHERE c.user_id=:uid ORDER BY p.id FOR UPDATE OF p
    """ if lock else """
        SELECT p.id,p.name,p.price,p.cost,p.warranty,p.state,p.content_origin,p.publication_verified,p.resale_record,
            (p.resale_record IN ('SYNTHETIC','QA_SAMPLE_FIXTURE_V1')) AS is_sample,c.quantity,
            (SELECT count(*) FROM shop_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL AND NOT i.withdrawn
              AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:uid)) AS stock
        FROM shop_cart c JOIN shop_products p ON p.id=c.product_id
        WHERE c.user_id=:uid ORDER BY p.id
    """
    rows = db.execute(text(query), {'uid': user['id']}).mappings().all()
    if not rows:
        raise HTTPException(409, 'ตะกร้าว่าง')
    if sum(r['quantity'] for r in rows) > 20:
        raise HTTPException(409, 'ตะกร้ารองรับไม่เกิน 20 ชิ้น')
    for row in rows:
        require_visible(db, 'product', row['id'])
        if (not fixture_mode() or native_preview()) and row.get('is_sample', False):
            raise HTTPException(409, 'ตะกร้ามีสินค้าตัวอย่างที่ไม่พร้อมจำหน่าย')
        if row['state'] != 'published' or row['stock'] < row['quantity'] or (not fixture_mode() and (row['content_origin'] != 'admin' or not row['publication_verified'])):
            raise HTTPException(409, 'สินค้าปิดขายหรือสต็อกไม่เพียงพอ: ' + row['name'])
        if row['price'] < max(1, row['cost']):
            raise HTTPException(409, 'สินค้าไม่พร้อมจำหน่าย กรุณาตรวจสอบราคา: ' + row['name'])
    if native_preview():
        product_id = PRODUCT_TABLE.c.id
        ids = [row['id'] for row in rows]
        published = _published(select(product_id)).where(product_id.in_(ids))
        if set(db.scalars(published)) != set(ids):
            raise HTTPException(409, 'ตะกร้ามีสินค้าที่ไม่พร้อมจำหน่าย')
    member = db.scalar(text('''SELECT discount FROM memberships
        WHERE id=(SELECT membership FROM users WHERE id=:uid)'''), {'uid': user['id']}) or 0
    coupon = coupon.upper()
    subtotal = sum(r['price'] * r['quantity'] for r in rows)
    percent = member
    coupon_product = None
    if coupon:
        benefit = cart_coupon(db, coupon, user['id'], subtotal, product_ids=[row['id'] for row in rows], lock=lock)
        if benefit is None:
            raise HTTPException(409, 'คูปองไม่พร้อมใช้งาน')
        percent = max(member, benefit['discount'])
        coupon_product = benefit['eligible_product_id']
    rows = [dict(row, unit_discount_percent=percent if coupon_product is None or row['id'] == coupon_product else member)
            for row in rows]
    charges = _cart_charges(rows)
    discounted_total = sum(charge for _, charge in charges)
    fee_bps = read_values(db)['checkout_fee_bps']
    fee = checkout_fee(discounted_total, fee_bps)
    total = discounted_total + fee
    items = [{**{k: r[k] for k in ('id', 'name', 'price', 'quantity', 'warranty')},
              'is_sample': bool(r.get('is_sample', False))} for r in rows]
    receipt = {'items': items, 'subtotal': subtotal, 'total': total, 'discount': subtotal-discounted_total,
               'fee': fee,
               'discount_percent': percent, 'coupon': coupon}
    # Bind costs/terms and applied discounts, not volatile stock counts or
    # presentation-only disclosure metadata, to confirmation. Omitting
    # `is_sample` keeps outstanding quotes compatible with the prior receipt
    # shape when no purchase term changed.
    identity_items = [{key: value for key, value in item.items() if key != 'is_sample'} for item in items]
    identity = {**receipt, 'items': identity_items, 'costs': [r['cost'] for r in rows]}
    if len({row['unit_discount_percent'] for row in rows}) > 1:
        # Two scopes can have the same total but different per-unit refund amounts.
        identity['unit_charges'] = [charge for _, charge in charges]
    receipt['quote_hash'] = private_quote_digest(identity, secret=_encryption_key())
    return receipt, rows


@router.get('/cart')
def read_cart(request: Request):
    with marketplace(request) as (db, user):
        rows = db.execute(text("""
            SELECT p.id,p.name,p.price,p.state,
                (p.resale_record IN ('SYNTHETIC','QA_SAMPLE_FIXTURE_V1')) AS is_sample,c.quantity,
                (SELECT count(*) FROM shop_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL AND NOT i.withdrawn
                  AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:uid)) AS stock
            FROM shop_cart c JOIN shop_products p ON p.id=c.product_id
            WHERE c.user_id=:uid ORDER BY p.id
        """), {'uid': user['id']}).mappings()
        items = [dict(r) for r in rows]
        expiry = db.scalar(text('SELECT min(expires_at) FROM shop_reservations WHERE user_id=:uid AND expires_at>now()'), {'uid': user['id']})
        held = db.execute(text("""SELECT amount FROM financial_wallet_reservations
            WHERE user_id=:uid AND resolved_at IS NULL"""), {'uid': user['id']}).mappings().first()
        return {'items': items, 'reservation_expires': expiry, 'wallet_hold': dict(held) if held else None}


@router.post('/cart/{product_id}')
def change_cart(request: Request, product_id: int, body: Quantity):
    with marketplace(request) as (db, user):
        lock_user(db, user['id'])
        params = {'uid': user['id'], 'pid': product_id, 'quantity': body.quantity}
        if body.quantity == 0:
            db.execute(text('DELETE FROM shop_cart WHERE user_id=:uid AND product_id=:pid'), params)
        else:
            available = db.scalar(public_product_id_query(product_id))
            if available is None:
                raise HTTPException(404, 'ไม่พบสินค้า')
            db.execute(text("""INSERT INTO shop_cart VALUES(:uid,:pid,:quantity)
                ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=excluded.quantity"""), params)
            total = db.scalar(text('SELECT sum(quantity) FROM shop_cart WHERE user_id=:uid'), params)
            if total > 20:
                raise HTTPException(409, 'ตะกร้ารองรับไม่เกิน 20 ชิ้น')
        db.execute(text("SELECT financial_resolve_wallet(:uid,'release',NULL)"), {'uid': user['id']})
        db.execute(text('DELETE FROM shop_reservations WHERE user_id=:uid'), {'uid': user['id']})
        return {'ok': True}


@router.post('/cart-quote')
def quote(request: Request, body: Coupon):
    with marketplace(request) as (db, user):
        return cart_quote(db, user, body.coupon)[0]


@router.post('/cart-checkout')
def checkout(request: Request, body: Confirm):
    with marketplace(request) as (db, user):
        if not test_wallet_writes_enabled():
            raise HTTPException(403, 'รองรับเฉพาะ Test Wallet')
        balance = lock_user(db, user['id'])
        prior = db.execute(text('SELECT * FROM shop_checkouts WHERE user_id=:uid AND request_id=:rid'),
                           {'uid': user['id'], 'rid': body.request_id}).mappings().first()
        if prior:
            if (prior['quote_hash'], prior['total'], prior['coupon']) != (body.quote_hash, body.expected_total, body.coupon.upper()):
                raise HTTPException(409, 'หมายเลขคำขอถูกใช้กับรายการอื่นแล้ว')
            return {'id': prior['id'], 'total': prior['total']}
        receipt, rows = cart_quote(db, user, body.coupon, lock=True)
        if receipt['quote_hash'] != body.quote_hash or receipt['total'] != body.expected_total:
            raise HTTPException(409, 'ราคาหรือสิทธิ์ส่วนลดเปลี่ยน กรุณาตรวจรายการใหม่')
        balance += db.execute(text("SELECT financial_resolve_wallet(:uid,'capture',:quote)"),
                              {'uid': user['id'], 'quote': body.quote_hash}).scalar_one()
        if balance < receipt['total']:
            raise HTTPException(409, 'เครดิตทดลองไม่เพียงพอ')
        key = _encryption_key()
        checkout_id = db.scalar(text("""
            INSERT INTO shop_checkouts(user_id,request_id,quote_hash,subtotal,discount,fee,total,coupon)
            VALUES(:uid,:rid,:hash,:subtotal,:discount,:fee,:total,:coupon) RETURNING id
        """), {'uid': user['id'], 'rid': body.request_id, 'hash': body.quote_hash,
               **{k: receipt[k] for k in ('subtotal', 'discount', 'fee', 'total', 'coupon')}})
        charges = _cart_charges(rows)
        for row, amount in apply_checkout_fee(charges, receipt['fee']):
            inventory = db.scalar(text("""SELECT i.id FROM shop_inventory i
                WHERE product_id=:pid AND order_id IS NULL AND NOT withdrawn
                  AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:uid)
                ORDER BY i.id LIMIT 1 FOR UPDATE"""), {'pid': row['id'], 'uid': user['id']})
            if inventory is None:
                raise HTTPException(409, 'สต็อกเปลี่ยน กรุณาตรวจรายการใหม่')
            db.execute(text('SELECT length(pgp_sym_decrypt(ciphertext,:key)) FROM shop_inventory WHERE id=:id'),
                       {'key': key, 'id': inventory}).scalar_one()
            order_id = db.scalar(text("""INSERT INTO shop_orders
                (user_id,product_id,product_name,total,cost,request_id,checkout_id,warranty)
                VALUES(:uid,:pid,:name,:total,:cost,:rid,:checkout,:warranty) RETURNING id"""),
                {'uid': user['id'], 'pid': row['id'], 'name': row['name'], 'total': amount,
                 'cost': row['cost'], 'rid': uuid4(), 'checkout': checkout_id, 'warranty': row['warranty']})
            db.execute(text('UPDATE shop_inventory SET order_id=:order WHERE id=:id'), {'order': order_id, 'id': inventory})
            db.execute(text('DELETE FROM shop_reservations WHERE inventory_id=:id'), {'id': inventory})
            db.execute(text("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(:uid,'shop_order',:amount,:ref)"),
                       {'uid': user['id'], 'amount': -amount, 'ref': f'shop:{order_id}'})
        debited = db.execute(text('UPDATE users SET balance=balance-:total WHERE id=:uid AND balance>=:total RETURNING id'),
                             {'total': receipt['total'], 'uid': user['id']}).scalar()
        if debited is None:
            # A concurrent balance change must never create a negative wallet.
            # The transaction rolls back the checkout, orders, inventory and ledger.
            raise HTTPException(409, 'เครดิตทดลองไม่เพียงพอ')
        db.execute(text('DELETE FROM shop_cart WHERE user_id=:uid'), {'uid': user['id']})
        db.execute(text('DELETE FROM shop_reservations WHERE user_id=:uid'), {'uid': user['id']})
        _audit(db, user['id'], 'shop_cart_delivered', checkout_id)
        return {'id': checkout_id, 'total': receipt['total']}


@router.post('/cart-reserve')
def reserve(request: Request, body: Reserve):
    with marketplace(request) as (db, user):
        if not test_wallet_writes_enabled():
            raise HTTPException(403, 'รองรับเฉพาะ Test Wallet')
        lock_user(db, user['id'])
        receipt, rows = cart_quote(db, user, body.coupon, lock=True)
        if (receipt['quote_hash'], receipt['total']) != (body.quote_hash, body.expected_total):
            raise HTTPException(409, 'ราคาหรือรายการเปลี่ยน กรุณาตรวจใหม่ก่อนพักสินค้า')
        selected = []
        for row in rows:
            ids = db.scalars(text("""SELECT i.id FROM shop_inventory i
                WHERE i.product_id=:pid AND i.order_id IS NULL AND NOT i.withdrawn
                  AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:uid)
                ORDER BY i.id LIMIT :quantity FOR UPDATE"""),
                {'pid': row['id'], 'uid': user['id'], 'quantity': row['quantity']}).all()
            if len(ids) != row['quantity']:
                raise HTTPException(409, 'สต็อกเปลี่ยน ยังไม่ได้พักสินค้า')
            for inventory in ids:
                db.execute(text("""INSERT INTO shop_reservations(inventory_id,user_id,quote_hash,expires_at)
                    VALUES(:id,:uid,:hash,now()+interval '5 minutes')
                    ON CONFLICT(inventory_id) DO UPDATE SET user_id=excluded.user_id,quote_hash=excluded.quote_hash,
                      expires_at=CASE WHEN shop_reservations.user_id=excluded.user_id AND shop_reservations.expires_at>now()
                                      THEN shop_reservations.expires_at ELSE excluded.expires_at END
                """), {'id': inventory, 'uid': user['id'], 'hash': body.quote_hash})
                selected.append(inventory)
        db.execute(text('DELETE FROM shop_reservations WHERE user_id=:uid AND NOT (inventory_id=ANY(:ids))'),
                   {'uid': user['id'], 'ids': selected})
        expiry = db.scalar(text('SELECT min(expires_at) FROM shop_reservations WHERE user_id=:uid'), {'uid': user['id']})
        if body.reserve_wallet:
            held = db.scalar(text("""SELECT financial_reserve_wallet(:uid,:rid,:quote,:amount,:expiry)"""),
                             {'uid': user['id'], 'rid': body.request_id, 'quote': body.quote_hash,
                              'amount': receipt['total'], 'expiry': expiry})
            if not held:
                raise HTTPException(409, 'เครดิตทดลองไม่เพียงพอหรือเลขอ้างอิงการพักเครดิตใช้แล้ว')
        else:
            db.execute(text("SELECT financial_resolve_wallet(:uid,'release',NULL)"), {'uid': user['id']})
        _audit(db, user['id'], 'shop_inventory_reserved', body.quote_hash)
        return {'reserved': len(selected), 'expires_at': expiry}


@router.post('/orders/{order_id}/refund-request')
def refund_request(request: Request, order_id: int, body: Reason):
    with marketplace(request) as (db, user):
        order = db.execute(text("SELECT created FROM shop_orders WHERE id=:id AND user_id=:uid AND state='delivered'"),
                           {'id': order_id, 'uid': user['id']}).mappings().first()
        if not order:
            raise HTTPException(404, 'ไม่พบรายการที่ขอคืนเครดิตได้')
        db.execute(text('INSERT INTO shop_refund_requests(order_id,reason) VALUES(:id,:reason) ON CONFLICT DO NOTHING'),
                   {'id': order_id, 'reason': body.reason})
        hours = read_values(db)['refund_window_hours']
        after_window = bool(hours is not None and db.scalar(
            text("SELECT :created < now()-make_interval(hours => :hours)"),
            {'created': order['created'], 'hours': hours}))
        return {'requested': True, 'review_recommended': after_window,
                'review_window_hours': hours, 'note': 'คำขอถูกบันทึก; กรอบเวลาเป็นคำแนะนำตรวจสอบเท่านั้น'}


@router.get('/staff/sales')
def sales(request: Request):
    with marketplace(request, permission='finance') as (db, _):
        rows = db.execute(text("""SELECT o.id,o.user_id,o.product_name,o.total,o.cost,o.state,o.warranty,o.created,
            r.reason AS refund_reason FROM shop_orders o LEFT JOIN shop_refund_requests r ON r.order_id=o.id
            ORDER BY o.id DESC LIMIT 200""")).mappings().all()
        totals = db.execute(text("""SELECT count(*) AS orders,coalesce(sum(total),0) AS test_sales,
            coalesce(sum(total) FILTER(WHERE state='refunded'),0) AS test_refunds,
            coalesce(sum(total) FILTER(WHERE state='delivered'),0)-coalesce(sum(cost),0) AS estimated_test_margin,
            coalesce(sum(cost),0) AS delivered_code_cost,
            coalesce(sum(total) FILTER(WHERE state='delivered'),0) AS net_test_sales
            FROM shop_orders""")).mappings().one()
        return {'orders': [dict(r) for r in rows], 'totals': dict(totals), 'mode': 'TEST_WALLET'}


@router.post('/staff/orders/{order_id}/refund')
def refund(request: Request, order_id: int, body: Reason):
    with marketplace(request, permission='finance') as (db, actor):
        uid = db.scalar(text('SELECT user_id FROM shop_orders WHERE id=:id'), {'id': order_id})
        if uid is None:
            raise HTTPException(404, 'ไม่พบคำสั่งซื้อ')
        lock_user(db, uid)
        order = db.execute(text('SELECT * FROM shop_orders WHERE id=:id FOR UPDATE'), {'id': order_id}).mappings().one()
        if order['state'] == 'refunded':
            return {'refunded': True, 'amount': order['total']}
        db.execute(text('INSERT INTO shop_refunds(order_id,actor_id,reason,amount) VALUES(:id,:actor,:reason,:amount)'),
                   {'id': order_id, 'actor': actor['id'], 'reason': body.reason, 'amount': order['total']})
        db.execute(text("UPDATE shop_orders SET state='refunded' WHERE id=:id"), {'id': order_id})
        db.execute(text('UPDATE users SET balance=balance+:amount WHERE id=:uid'), {'uid': uid, 'amount': order['total']})
        db.execute(text("INSERT INTO ledger(user_id,kind,amount,reference) VALUES(:uid,'shop_refund',:amount,:ref)"),
                   {'uid': uid, 'amount': order['total'], 'ref': f'shop-refund:{order_id}'})
        _audit(db, actor['id'], 'shop_refunded', order_id)
        return {'refunded': True, 'amount': order['total']}


class StockAdjustment(Reason):
    request_id: UUID


@router.get('/staff/inventory/{product_id}')
def inventory(request: Request, product_id: int, include_withdrawal_audit: bool = False):
    with marketplace(request, permission='catalog') as (db, _):
        audit_fields = (",a.reason AS withdrawal_reason,a.actor_id AS withdrawal_actor_id,a.created AS withdrawn_at"
                        if include_withdrawal_audit else "")
        audit_join = "LEFT JOIN inventory_adjustments a ON a.inventory_id=i.id" if include_withdrawal_audit else ""
        rows = db.execute(text(f"""SELECT i.id,i.order_id,i.withdrawn,i.created,
            EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now()) AS reserved{audit_fields}
            FROM shop_inventory i {audit_join}
            WHERE i.product_id=:id ORDER BY i.id DESC LIMIT 200"""), {'id': product_id}).mappings()
        return {'inventory': [dict(r) for r in rows]}


@router.post('/staff/inventory/{inventory_id}/withdraw')
def withdraw_inventory(request: Request, inventory_id: int, body: StockAdjustment):
    with marketplace(request, permission='catalog') as (db, actor):
        db.execute(text('SELECT pg_advisory_xact_lock(hashtextextended(:rid,0))'), {'rid': str(body.request_id)})
        pid = db.scalar(text('SELECT product_id FROM shop_inventory WHERE id=:id'), {'id': inventory_id})
        if pid is None:
            raise HTTPException(404, 'ไม่พบสต็อก')
        db.execute(text('SELECT id FROM shop_products WHERE id=:id FOR UPDATE'), {'id': pid})
        row = db.execute(text('SELECT order_id,withdrawn FROM shop_inventory WHERE id=:id FOR UPDATE'), {'id': inventory_id}).mappings().one()
        prior = db.scalar(text('SELECT inventory_id FROM inventory_adjustments WHERE request_id=:rid'), {'rid': body.request_id})
        if prior is not None and prior != inventory_id:
            raise HTTPException(409, 'หมายเลขคำขอถูกใช้แล้ว')
        if row['withdrawn']:
            return {'withdrawn': True, 'inventory_id': inventory_id}
        if row['order_id'] is not None or db.scalar(text('SELECT 1 FROM shop_reservations WHERE inventory_id=:id AND expires_at>now()'), {'id': inventory_id}):
            raise HTTPException(409, 'ถอนรหัสที่ส่งมอบหรือมีการพักสต็อกไม่ได้')
        db.execute(text('INSERT INTO inventory_adjustments(inventory_id,request_id,actor_id,reason) VALUES(:id,:rid,:actor,:reason)'),
                   {'id': inventory_id, 'rid': body.request_id, 'actor': actor['id'], 'reason': body.reason})
        db.execute(text('UPDATE shop_inventory SET withdrawn=true WHERE id=:id'), {'id': inventory_id})
        _audit(db, actor['id'], 'inventory_withdrawn', inventory_id)
        return {'withdrawn': True, 'inventory_id': inventory_id}
