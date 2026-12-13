"""Coupon eligibility shared by shop checkout and the compatibility simulators."""

from sqlalchemy import bindparam, text

COUPON_FIELDS = '''code,discount,active,starts_at,expires_at,usage_limit,per_customer_limit,
    minimum_subtotal,eligible_membership,eligible_product_id,eligible_game_id'''

# Each successful purchase counts once. Reservations and refunds leave the receipts intact.
REDEMPTIONS = """SELECT user_id FROM shop_checkouts WHERE coupon=coupons.code AND coupon IS NOT NULL AND coupon<>''
    UNION ALL SELECT user_id FROM game_orders WHERE coupon=coupons.code AND coupon IS NOT NULL AND coupon<>''
    UNION ALL SELECT user_id FROM batches WHERE coupon=coupons.code AND coupon IS NOT NULL AND coupon<>''
    UNION ALL SELECT user_id FROM orders WHERE coupon=coupons.code AND coupon IS NOT NULL AND coupon<>''"""

ADMIN_COUPON_FIELDS = f'{COUPON_FIELDS},(SELECT count(*) FROM ({REDEMPTIONS}) AS uses) AS redemptions'

COUPON_STATUS = """CASE WHEN active=0 THEN 'disabled'
    WHEN starts_at>statement_timestamp() THEN 'scheduled'
    WHEN expires_at<=statement_timestamp() THEN 'expired' ELSE 'active' END"""

AVAILABLE_TO_CUSTOMER = f'''active=1
    AND (starts_at IS NULL OR starts_at<=statement_timestamp())
    AND (expires_at IS NULL OR expires_at>statement_timestamp())
    AND (eligible_membership IS NULL OR eligible_membership=(SELECT membership FROM users WHERE id=:uid))
    AND (usage_limit IS NULL OR usage_limit>(SELECT count(*) FROM ({REDEMPTIONS}) AS uses))
    AND (per_customer_limit IS NULL OR per_customer_limit>(SELECT count(*) FROM ({REDEMPTIONS}) AS uses
        WHERE user_id=:uid))'''

AVAILABLE_FOR_SUBTOTAL = f'''{AVAILABLE_TO_CUSTOMER}
    AND (minimum_subtotal IS NULL OR minimum_subtotal<=:subtotal)'''

COUPON_DISCOUNT = text(f'''SELECT discount FROM coupons WHERE code=:code AND {AVAILABLE_FOR_SUBTOTAL}
    AND (eligible_product_id IS NULL OR eligible_product_id=:product_id)
    AND (eligible_game_id IS NULL OR eligible_game_id=:game_id)''')

CART_COUPON = text(f'''SELECT discount,eligible_product_id FROM coupons WHERE code=:code AND {AVAILABLE_FOR_SUBTOTAL}
    AND (eligible_product_id IS NULL OR eligible_product_id IN :product_ids)
    AND eligible_game_id IS NULL''').bindparams(bindparam('product_ids', expanding=True))

CUSTOMER_COUPONS = text(f'''SELECT code,discount,expires_at,minimum_subtotal,eligible_product_id,eligible_game_id
    FROM coupons WHERE {AVAILABLE_TO_CUSTOMER} ORDER BY code''')


def _lock_coupon(db, code):
    # Callers acquire the buyer's wallet lock first. Read counts in a fresh
    # statement after waiting so concurrent purchases see the committed use.
    return db.scalar(text('SELECT code FROM coupons WHERE code=:code FOR NO KEY UPDATE'), {'code': code})


def coupon_discount(db, code, uid, subtotal, *, product_id=None, game_id=None, lock=False):
    params = {'code': code, 'uid': uid, 'subtotal': subtotal, 'product_id': product_id, 'game_id': game_id}
    if lock and _lock_coupon(db, code) is None:
        return None
    return db.scalar(COUPON_DISCOUNT, params)


def cart_coupon(db, code, uid, subtotal, *, product_ids, lock=False):
    if lock and _lock_coupon(db, code) is None:
        return None
    params = {'code': code, 'uid': uid, 'subtotal': subtotal, 'product_ids': product_ids}
    return db.execute(CART_COUPON, params).mappings().first()
