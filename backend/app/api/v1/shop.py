"""First-party digital code shop backed by PostgreSQL and the shared Test Wallet."""
import os
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import String, case, column, exists, func, or_, select, table, text

from app.api.v1.business_settings import read_values
from app.api.v1.market_access import marketplace
from app.checkout_quotes import quote_digest
from app.merchandising import require_visible
from app.publication import (
    active_exercise_shop_sku,
    fixture_mode,
    native_preview,
    synthetic,
    test_wallet_writes_enabled,
)

router = APIRouter(prefix="/api/v1/shop", tags=["Game Shop"])
Price = Annotated[int, Field(strict=True, ge=1, le=10_000_000)]
ProductName = Annotated[str, Field(min_length=1, max_length=120)]
PUBLIC_PRODUCT_FIELDS = ('id','sku','name','game','category','description','platform','region','warranty','price','featured','created')
PRODUCT_TABLE = table('shop_products', *(column(name) for name in (
    *PUBLIC_PRODUCT_FIELDS, 'state', 'content_origin', 'publication_verified', 'cost', 'resale_record',
)))
INVENTORY_TABLE = table('shop_inventory', column('id'), column('product_id'), column('order_id'), column('withdrawn'))
RESERVATION_TABLE = table('shop_reservations', column('inventory_id'), column('expires_at'))
CATALOG_LIMIT = 200
RECOMMENDATION_LIMIT = 6
SKU_PATTERN = r"^[A-Z0-9][A-Z0-9_-]{1,39}$"


def _published(query):
    query = query.where(PRODUCT_TABLE.c.state == 'published', PRODUCT_TABLE.c.price >= PRODUCT_TABLE.c.cost)
    # These exact markers are reserved for synthetic QA samples. They remain
    # usable by guarded rehearsal flows, but never enter the Main storefront
    # catalog or direct checkout (including native QA preview).
    if not fixture_mode() or native_preview():
        query = query.where(or_(
            PRODUCT_TABLE.c.resale_record.is_(None),
            ~PRODUCT_TABLE.c.resale_record.in_(('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')),
        ))
    if not fixture_mode() or native_preview():
        query = query.where(PRODUCT_TABLE.c.content_origin == 'admin', PRODUCT_TABLE.c.publication_verified.is_(True))
    if native_preview():
        query = query.where(~PRODUCT_TABLE.c.sku.regexp_match('^LOCAL-[0-9A-F]{10}$'))
    return query


def public_product_query(*, in_stock_only: bool = False, customer_visible_only: bool = False):
    reserved = exists(select(1).select_from(RESERVATION_TABLE).where(
        RESERVATION_TABLE.c.inventory_id == INVENTORY_TABLE.c.id,
        RESERVATION_TABLE.c.expires_at > func.now(),
    ).correlate(INVENTORY_TABLE))
    available = select(INVENTORY_TABLE.c.id).where(
        INVENTORY_TABLE.c.product_id == PRODUCT_TABLE.c.id,
        INVENTORY_TABLE.c.order_id.is_(None), INVENTORY_TABLE.c.withdrawn.is_(False), ~reserved,
    ).correlate(PRODUCT_TABLE)
    stock = available.with_only_columns(func.count(), maintain_column_froms=True).scalar_subquery().label('stock')
    cover = """FROM media_assets a WHERE a.entity='product' AND a.reference=shop_products.id::text
        AND a.status='approved' AND a.role='cover' AND (a.rights_expires_at IS NULL OR a.rights_expires_at>now())
        ORDER BY a.id DESC LIMIT 1"""
    merchandising = table('market_merchandising', column('entity_type'), column('entity_id'), column('visible'),
                          column('visible_from'), column('category'), column('sort_order'), column('featured'))
    join = PRODUCT_TABLE.outerjoin(merchandising, (merchandising.c.entity_type == 'product') &
                                   (merchandising.c.entity_id == PRODUCT_TABLE.c.id.cast(String)))
    selected = [PRODUCT_TABLE.c[name] for name in PUBLIC_PRODUCT_FIELDS if name not in ('category', 'featured')]
    selected += [func.coalesce(merchandising.c.category, PRODUCT_TABLE.c.category).label('category'),
                 func.coalesce(merchandising.c.featured, PRODUCT_TABLE.c.featured).label('featured')]
    # This exact reserved metadata value is written only by the isolated QA
    # regression fixture. Keep the product eligible only through the existing
    # reviewed-catalog guard, while making its sample status explicit to clients.
    is_sample = case(
        (PRODUCT_TABLE.c.resale_record.in_(('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')), True),
        else_=False,
    ).label('is_sample')
    query = _published(select(*selected, stock, is_sample,
                              text(f'(SELECT a.url {cover}) AS image'),
                              text(f'(SELECT a.owner_name {cover}) AS image_credit'),
                              text(f'(SELECT a.alt {cover}) AS image_alt')).select_from(join))
    # Customer-facing catalog projections always require completed content
    # review, including in fixture mode. QA checkout exercises resolve through
    # their direct, isolated paths and must not appear as ordinary products.
    if customer_visible_only:
        query = query.where(
            PRODUCT_TABLE.c.content_origin == 'admin',
            PRODUCT_TABLE.c.publication_verified.is_(True),
            ~PRODUCT_TABLE.c.sku.regexp_match(r'(?i)^QA-'),
        )
    # Use the joined visibility flags directly, including scheduled visibility.
    query = query.where((merchandising.c.visible.is_(None)) | (merchandising.c.visible.is_(True)))
    query = query.where((merchandising.c.visible_from.is_(None)) | (merchandising.c.visible_from <= func.now()))
    # Keep featured recommendations independent from the newest listing window.
    if in_stock_only:
        query = query.where(available.exists()).order_by(
            func.coalesce(merchandising.c.featured, PRODUCT_TABLE.c.featured).desc())
    return query.order_by(merchandising.c.sort_order.asc().nullsfirst(), PRODUCT_TABLE.c.id.desc())


def public_product_id_query(product_id: int):
    """Check checkout requests against the exact published catalog rules."""
    column_id = PRODUCT_TABLE.c.id
    return public_product_query().with_only_columns(column_id).where(column_id == product_id).order_by(None)


def customer_wishlist_products_query(product_ids):
    """Return only products eligible for customer-facing catalog surfaces."""
    return public_product_query(customer_visible_only=True).where(
        PRODUCT_TABLE.c.id.in_(product_ids),
    )


def customer_wishlist_product_id_query(product_id: int):
    """Apply customer visibility rules when saving an item to a wishlist."""
    return public_product_query(customer_visible_only=True).with_only_columns(
        PRODUCT_TABLE.c.id,
    ).where(PRODUCT_TABLE.c.id == product_id).order_by(None)


class Product(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    sku: str = Field(pattern=SKU_PATTERN)
    name: ProductName
    game: ProductName
    category: Literal["redeem", "license", "gift"]
    description: str = Field(min_length=1, max_length=2000)
    platform: ProductName
    region: ProductName
    warranty: str = Field(min_length=1, max_length=1000)
    resale_record: str = Field(min_length=1, max_length=500)
    price: Price
    cost: int = Field(strict=True, ge=0, le=10_000_000)
    state: Literal["draft", "published", "archived"] = "draft"
    featured: bool = False
    publication_verified: bool = False
    markup_bps: int | None = Field(default=None, strict=True, ge=0, le=100_000)


class Stock(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codes: list[Annotated[SecretStr, Field(min_length=4, max_length=160)]] = Field(min_length=1, max_length=50)


class Checkout(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: UUID
    # An omitted digest can only match an existing request in the replay lookup.
    quote_hash: str = Field(default_factory=str, pattern=r"^[a-f0-9]{64}$")


class CheckoutQuote(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_id: int
    name: str
    price: Price = Field(description="Selling price in satang.")
    warranty: str
    quote_hash: str = Field(pattern=r"^[a-f0-9]{64}$")


class Wishlist(BaseModel):
    enabled: bool


def _encryption_key() -> str:
    key = os.getenv("SOCIALONE_SHOP_KEY", "")
    if len(key) < 32:
        raise HTTPException(503, "ยังไม่ได้ตั้งค่ากุญแจสำหรับส่งมอบรหัส")
    return key


def _audit(db, user_id, action, reference):
    db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES (:user,:action,:subject)"),
               {"user": user_id, "action": action, "subject": str(reference)})


def _exercise_product(db, sku: str):
    product = PRODUCT_TABLE.c
    inventory = exists(select(1).where(INVENTORY_TABLE.c.product_id == product.id))
    row = db.execute(select(*(product[name] for name in PUBLIC_PRODUCT_FIELDS)).where(
        product.sku == sku, product.state == 'draft', product.content_origin == 'test',
        product.publication_verified.is_(False), product.price >= product.cost, ~inventory,
    )).mappings().one_or_none()
    if row is None:
        return None
    return {**row, 'stock': 0, 'image': None, 'image_credit': None, 'image_alt': None, 'is_sample': True}


def product_catalog(request: Request, *, include_exercise: bool = False):
    exercise_sku = active_exercise_shop_sku(request) if include_exercise else None
    with marketplace(request, public=True) as (db, _):
        rows = db.execute(public_product_query(customer_visible_only=True).limit(CATALOG_LIMIT)).mappings()
        catalog = [dict(row) for row in rows]
        if len(catalog) < CATALOG_LIMIT:
            recommended = sorted(
                (item for item in catalog if item["stock"] > 0),
                key=lambda item: item["featured"], reverse=True,
            )[:RECOMMENDATION_LIMIT]
        else:
            recommendation_query = public_product_query(
                in_stock_only=True, customer_visible_only=True,
            ).limit(RECOMMENDATION_LIMIT)
            recommended = [dict(row) for row in db.execute(recommendation_query).mappings()]
        exercise = _exercise_product(db, exercise_sku) if exercise_sku else None
        if exercise is not None:
            catalog = [exercise, *catalog[:CATALOG_LIMIT - 1]]
    return {"products": catalog, "recommended": recommended}


@router.get("/products")
def products(request: Request):
    return product_catalog(request, include_exercise=True)


def find_catalog_product(request: Request, reference: str, *, localized_ref: bool = False):
    product = PRODUCT_TABLE.c
    exercise_sku = None if localized_ref else active_exercise_shop_sku(request)
    with marketplace(request, public=True) as (db, _):
        if exercise_sku and reference == exercise_sku:
            exercise = _exercise_product(db, exercise_sku)
            if exercise is not None:
                return exercise
        match = product.id == int(reference) if localized_ref else product.sku == reference
        row = db.execute(public_product_query(customer_visible_only=True).where(match)).mappings().one_or_none()
        return dict(row) if row else None


def exact_product_catalog(request: Request, sku: str):
    product = find_catalog_product(request, sku)
    return {"products": [product] if product else [], "recommended": []}


@router.get("/products/{sku}")
def product_detail(request: Request, sku: str):
    product = find_catalog_product(request, sku)
    if product is None:
        raise HTTPException(404, 'Product not found')
    return product


@router.get("/staff/products")
def staff_products(request: Request, product_id: int = 0):
    with marketplace(request, permission="catalog") as (db, _):
        rows = db.execute(text("""
            SELECT p.*,(SELECT count(*) FROM shop_inventory i
                        WHERE i.product_id=p.id AND i.order_id IS NULL AND NOT i.withdrawn
                          AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now())) AS stock
            FROM shop_products p WHERE (:id=0 OR p.id=:id) ORDER BY p.id DESC LIMIT 200
        """), {'id': product_id}).mappings()
        return {"products": [dict(row) for row in rows]}


@router.post("/staff/products")
def save_product(request: Request, product: Product):
    with marketplace(request, permission="catalog") as (db, user):
        test = fixture_mode()
        if product.markup_bps is not None and product.markup_bps < read_values(db)['minimum_markup_bps']:
            raise HTTPException(422, 'ราคาที่คำนวณด้วย Markup ต่ำกว่าค่าขั้นต่ำของร้าน')
        if product.state == 'published' and not (test and user['is_owner']):
            raise HTTPException(409, 'บันทึกฉบับร่างและส่งตรวจจาก Admin Center ก่อนเผยแพร่')
        price = product.price if product.markup_bps is None else (product.cost * (10000 + product.markup_bps) + 5000) // 10000
        if not 1 <= price <= 10_000_000:
            raise HTTPException(422, 'ราคาขายเกินช่วงที่รองรับ')
        origin = 'test' if test or synthetic(product.name, product.sku, product.resale_record) else 'admin'
        params = {**product.model_dump(), 'price': price, 'origin': origin}
        result = db.scalar(text("""
            INSERT INTO shop_products(sku,name,game,category,description,platform,region,
                                      warranty,resale_record,price,cost,state,featured,publication_verified,content_origin)
            VALUES (:sku,:name,:game,:category,:description,:platform,:region,
                    :warranty,:resale_record,:price,:cost,:state,:featured,:publication_verified,:origin)
            ON CONFLICT (sku) DO UPDATE SET name=excluded.name,game=excluded.game,
                category=excluded.category,description=excluded.description,platform=excluded.platform,
                region=excluded.region,warranty=excluded.warranty,resale_record=excluded.resale_record,
                price=excluded.price,cost=excluded.cost,state=excluded.state,featured=excluded.featured,
                publication_verified=excluded.publication_verified,
                content_origin=CASE WHEN shop_products.content_origin='test' THEN 'test' ELSE excluded.content_origin END,updated=now()
            RETURNING id
        """), params)
        _audit(db, user["id"], "shop_product_saved", result)
        return {"id": result}


@router.post("/staff/products/{product_id}/stock")
def add_stock(request: Request, product_id: int, stock: Stock):
    with marketplace(request, permission="catalog") as (db, user):
        key = _encryption_key()
        product = db.execute(text("""
            SELECT name,state FROM shop_products WHERE id=:id FOR UPDATE
        """), {"id": product_id}).mappings().first()
        if product is None or product["state"] == "archived":
            raise HTTPException(404, "ไม่พบสินค้าที่เติมสต็อกได้")
        counts = db.execute(text("""
            SELECT count(*) AS prior, count(*) FILTER (WHERE order_id IS NULL AND NOT withdrawn) AS available
            FROM shop_inventory WHERE product_id=:id
        """), {"id": product_id}).mappings().one()
        added = None
        for secret in stock.codes:
            code = secret.get_secret_value().strip()
            if len(code) < 4 or not code.isprintable():
                raise HTTPException(422, "รูปแบบรหัสสินค้าไม่ถูกต้อง")
            added = db.execute(text("""
                INSERT INTO shop_inventory(product_id,fingerprint,ciphertext)
                VALUES (:id,hmac(:code,:key,'sha256'),pgp_sym_encrypt(:code,:key,:cipher))
                ON CONFLICT (fingerprint) DO NOTHING RETURNING id
            """), {"id": product_id, "code": code, "key": key, "cipher": "cipher-algo=aes256"}).scalar()
            if added is None:
                raise HTTPException(409, "พบรหัสซ้ำ ยกเลิกทั้งชุด")
        if product["state"] == "published" and counts["prior"] > 0 and counts["available"] == 0:
            db.execute(text("""
                INSERT INTO market_outbox(kind,reference,title,product_id)
                VALUES ('PRODUCT_RESTOCKED',:reference,:title,:product)
                ON CONFLICT(kind,reference) DO NOTHING
            """), {"product": product_id, "reference": f"restock:{product_id}:{added}",
                   "title": f"{product['name']} กลับเข้าสต็อกแล้ว"})
        _audit(db, user["id"], "shop_stock_added", product_id)
        return {"added": len(stock.codes)}


def _checkout_product(db, product_id, *, lock=False):
    require_visible(db, 'product', product_id)
    p = PRODUCT_TABLE.c
    query = _published(select(p.id.label('product_id'), p.name, p.price, p.warranty)).where(p.id == product_id)
    if lock:
        query = query.add_columns(p.cost).with_for_update()
    product = db.execute(query).mappings().first()
    if product is None:
        raise HTTPException(404, "ไม่พบสินค้าที่เปิดขาย")
    return product


def _checkout_quote(product):
    terms = {field: product[field] for field in ('product_id', 'name', 'price', 'warranty')}
    return {**terms, 'quote_hash': quote_digest({'namespace': 'shop-single-v1', **terms})}


@router.get("/products/{product_id}/checkout-quote")
def checkout_quote(request: Request, response: Response, product_id: int) -> CheckoutQuote:
    with marketplace(request) as (db, _):
        response.headers["Cache-Control"] = "no-store"
        return CheckoutQuote(**_checkout_quote(_checkout_product(db, product_id)))


@router.post("/products/{product_id}/checkout")
def checkout(request: Request, product_id: int, order: Checkout):
    with marketplace(request) as (db, user):
        if not test_wallet_writes_enabled():
            raise HTTPException(403, "เปิดรับเฉพาะคำสั่งซื้อในระบบทดสอบ")
        uid = user["id"]
        balance = db.scalar(text("SELECT balance FROM users WHERE id=:user FOR UPDATE"), {"user": uid})
        existing = db.execute(text("""
            SELECT id,product_id,total FROM shop_orders WHERE user_id=:user AND request_id=:request
        """), {"user": uid, "request": order.request_id}).mappings().first()
        if existing:
            if existing["product_id"] != product_id:
                raise HTTPException(409, "หมายเลขคำขอถูกใช้กับรายการอื่นแล้ว")
            return {"id": existing["id"], "total": existing["total"]}
        product = _checkout_product(db, product_id, lock=True)
        if order.quote_hash != _checkout_quote(product)['quote_hash']:
            raise HTTPException(409, "SHOP_QUOTE_CHANGED")
        key = _encryption_key()
        if balance < product["price"]:
            raise HTTPException(409, "เครดิตทดลองไม่เพียงพอ")
        inventory = db.scalar(text("""
            SELECT i.id FROM shop_inventory i WHERE product_id=:id AND order_id IS NULL AND NOT withdrawn
              AND NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now() AND r.user_id<>:user)
            ORDER BY i.id LIMIT 1 FOR UPDATE
        """), {"id": product_id, "user": uid})
        if inventory is None:
            raise HTTPException(409, "สินค้าหมด")
        # Check decryptability before charging, without putting the code in the checkout response.
        db.execute(text("SELECT length(pgp_sym_decrypt(ciphertext,:key)) FROM shop_inventory WHERE id=:id"),
                   {"key": key, "id": inventory}).scalar_one()
        order_id = db.scalar(text("""
            INSERT INTO shop_orders(user_id,product_id,product_name,total,cost,request_id,warranty)
            VALUES (:user,:product,:name,:total,:cost,:request,:warranty) RETURNING id
        """), {"user": uid, "product": product_id, "name": product["name"], "total": product["price"],
               "cost": product["cost"], "request": order.request_id, "warranty": product["warranty"]})
        db.execute(text("UPDATE shop_inventory SET order_id=:order WHERE id=:id"), {"order": order_id, "id": inventory})
        db.execute(text('DELETE FROM shop_reservations WHERE inventory_id=:id'), {'id': inventory})
        debited = db.execute(text("UPDATE users SET balance=balance-:total WHERE id=:user AND balance>=:total RETURNING id"),
                   {"total": product["price"], "user": uid})
        if debited.scalar() is None:
            raise HTTPException(409, "เครดิตทดลองไม่เพียงพอ")
        db.execute(text("INSERT INTO ledger(user_id,kind,amount,reference) VALUES (:user,'shop_order',-:total,:ref)"),
                   {"user": uid, "total": product["price"], "ref": f"shop:{order_id}"})
        _audit(db, uid, "shop_order_delivered", order_id)
        return {"id": order_id, "total": product["price"]}


@router.get("/orders")
def orders(request: Request):
    with marketplace(request) as (db, user):
        rows = db.execute(text("""
            SELECT o.id,o.product_name,o.total,o.created,o.state,o.warranty,o.checkout_id,
                EXISTS(SELECT 1 FROM shop_refund_requests r WHERE r.order_id=o.id) AS refund_requested
            FROM shop_orders o WHERE user_id=:user ORDER BY id DESC LIMIT 100
        """), {"user": user["id"]}).mappings()
        return {"orders": [dict(row) for row in rows]}


@router.get("/orders/{order_id}/delivery")
def delivery(request: Request, order_id: int):
    with marketplace(request) as (db, user):
        code = db.scalar(text("""
            SELECT pgp_sym_decrypt(i.ciphertext,:key) FROM shop_inventory i
            JOIN shop_orders o ON o.id=i.order_id WHERE o.id=:id AND o.user_id=:user AND o.state='delivered'
        """), {"key": _encryption_key(), "id": order_id, "user": user["id"]})
        if code is None:
            raise HTTPException(404, "ไม่พบรหัสที่ซื้อ")
        return {"code": code}


@router.get("/wishlist")
def wishlist(request: Request):
    with marketplace(request) as (db, user):
        saved = text("SELECT product_id FROM market_wishlist WHERE user_id=:user")
        params = {"user": user["id"]}
        ids = db.scalars(saved, params).all()
        products = db.execute(customer_wishlist_products_query(ids)
                              .order_by(PRODUCT_TABLE.c.id.desc())).mappings() if ids else ()
        return {"ids": list(ids), "products": [dict(row) for row in products]}


@router.post("/products/{product_id}/wishlist")
def update_wishlist(request: Request, product_id: int, body: Wishlist):
    with marketplace(request) as (db, user):
        params = {"id": product_id, "user": user["id"]}
        if body.enabled:
            if db.scalar(customer_wishlist_product_id_query(product_id)) is None:
                raise HTTPException(404, "ไม่พบสินค้า")
            db.execute(text("""
                INSERT INTO market_wishlist(user_id,product_id) VALUES (:user,:id) ON CONFLICT DO NOTHING
            """), params)
        else:
            db.execute(text("DELETE FROM market_wishlist WHERE user_id=:user AND product_id=:id"), params)
        return {"enabled": body.enabled}

