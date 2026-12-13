"""Reviewed outbound affiliate offers; this domain never sells or fulfills products."""
from __future__ import annotations

import hashlib
import ipaddress
import json
import os
import re
import unicodedata
from collections.abc import Iterator, Mapping
from datetime import datetime, timezone
from typing import Annotated, Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Path, Query, Request
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)
from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.affiliate_alerts import enqueue_offer_alerts
from app.api.v1.market_access import marketplace
from app.publication import fixture_mode, local_storefront, native_preview, synthetic
from app.sample_market import list_samples
from app.sample_offers import SAMPLE_ID_RANGES
from app.site_policy import market_enabled

router = APIRouter(prefix="/api/v1/affiliate", tags=["Affiliate offers"])
OfferType = Literal["gear", "membership"]
PUBLIC_OFFER_PAGE_SIZE = 200
MANAGED_SAMPLE_ID_RANGE = range(8_800_000_000_000_000, 9_000_000_000_000_000)


class AffiliateOfferInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    type: OfferType
    provider_name: str = Field(min_length=1, max_length=120)
    provider_product_id: str = Field(min_length=1, max_length=160)
    title: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    brand: str | None = Field(default=None, max_length=120)
    merchant: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=4000)
    price_minor: int | None = Field(default=None, strict=True, ge=0, le=10**12)
    currency: str | None = Field(default=None, pattern=r"^[A-Z]{3}$")
    original_price_minor: int | None = Field(default=None, strict=True, ge=0, le=10**12)
    discount_percent: float | None = Field(default=None, strict=True, ge=0, le=100)
    availability: Literal["available", "limited", "unavailable", "unknown"] | None = None
    availability_checked_at: AwareDatetime | None = None
    region: str = Field(min_length=1, max_length=80)
    platforms: list[str] = Field(default_factory=list, max_length=30)
    specifications: dict[str, str] = Field(default_factory=dict, max_length=50)
    features: list[str] = Field(default_factory=list, max_length=50)
    subscription_period: str | None = Field(default=None, max_length=80)
    renewal_terms: str | None = Field(default=None, max_length=1000)
    cancellation_info: str | None = Field(default=None, max_length=1000)
    source_name: str = Field(min_length=1, max_length=160)
    source_url: str = Field(min_length=1, max_length=2048)
    last_updated: AwareDatetime
    destination_url: str = Field(min_length=1, max_length=2048)
    image_url: str | None = Field(default=None, max_length=2048)
    image_rights_note: str | None = Field(default=None, max_length=1000)
    image_rights_source_url: str | None = Field(default=None, max_length=2048)
    image_rights_checked_at: AwareDatetime | None = None
    image_rights_expires_at: AwareDatetime | None = None

    @field_validator("source_url", "destination_url")
    @classmethod
    def validate_https_url(cls, value: str) -> str:
        _host(value)
        return value

    @model_validator(mode="after")
    def validate_offer_terms(self):
        if (self.price_minor is None) != (self.currency is None):
            raise ValueError("price_minor and currency must be supplied together")
        if (self.original_price_minor is None) != (self.discount_percent is None):
            raise ValueError("original price and discount must be supplied together")
        if self.discount_percent is not None:
            current_price = self.price_minor
            original_price = self.original_price_minor
            discount_percent = self.discount_percent
            if current_price is None or original_price is None or original_price < current_price:
                raise ValueError("discount requires current and non-discounted prices")
            expected = round((original_price - current_price) * 100 / original_price, 2) if original_price else 0.0
            if abs(expected - discount_percent) > 0.01:
                raise ValueError("discount_percent must match the supplied prices")
        if self.availability in {"available", "limited", "unavailable"} and self.availability_checked_at is None:
            raise ValueError("verified availability requires a source check time")
        if self.image_url is not None:
            rights_source_url = self.image_rights_source_url
            if not all((self.image_rights_note, rights_source_url, self.image_rights_checked_at)):
                raise ValueError("images require documented usage rights and check time")
            _host(self.image_url)
            if rights_source_url is not None:
                _host(rights_source_url)
        elif any((self.image_rights_note, self.image_rights_source_url, self.image_rights_checked_at,
                  self.image_rights_expires_at)):
            raise ValueError("image usage rights require an image URL")
        if self.type == "membership" and not all((self.subscription_period, self.renewal_terms, self.cancellation_info)):
            raise ValueError("membership offers require period, renewal and cancellation terms")
        if self.type == "gear" and any((self.subscription_period, self.renewal_terms, self.cancellation_info)):
            raise ValueError("gear offers cannot contain membership terms")
        return self


class ReviewDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    decision: Literal["approve", "reject"]
    reason: str = Field(default="", max_length=1000)


PUBLIC_OFFER_COLUMNS = (
    "id", "type", "provider_name", "provider_product_id", "title", "category", "brand", "merchant", "description",
    "price_minor", "original_price_minor", "discount_percent", "currency", "availability", "region",
    "platforms", "specifications", "features", "subscription_period", "renewal_terms",
    "cancellation_info", "source_name", "source_url", "last_updated", "destination_url",
    "image_url",
)
PUBLIC_FIELDS = (*PUBLIC_OFFER_COLUMNS, 'featured')
ADMIN_FIELDS = (*PUBLIC_OFFER_COLUMNS, "provider_name", "provider_product_id", "original_price_minor", "discount_percent", "availability",
                "availability_checked_at", "image_url", "image_rights_note", "image_rights_source_url",
                "image_rights_checked_at", "image_rights_expires_at", "state", "created", "updated")
PRIVATE_SPECIFICATION_KEY = re.compile(r"private|secret|password|credential|token|commission|internal|margin|cost", re.I)


def _host(url: str) -> str:
    try:
        parsed = urlsplit(url)
        hostname = parsed.hostname
        port = parsed.port
    except ValueError as error:
        raise ValueError("Invalid affiliate URL") from error
    if (parsed.scheme.lower() != "https" or not hostname or parsed.username is not None or
            parsed.password is not None or (port is not None and port != 443)):
        raise ValueError("Affiliate URLs must use HTTPS on an allowed host")
    try:
        normalized = hostname.rstrip(".").encode("idna").decode("ascii").lower()
    except UnicodeError as error:
        raise ValueError("Invalid affiliate host") from error
    try:
        ipaddress.ip_address(normalized)
    except ValueError:
        pass
    else:
        raise ValueError("Affiliate URLs cannot use IP address hosts")
    labels = normalized.split(".")
    if (len(labels) < 2 or any(not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
                              for label in labels)
            or re.fullmatch(r"(?:[0-9]+|0[xX][0-9a-fA-F]+|0[0-7]+)", labels[-1])):
        raise ValueError("Affiliate URLs require a public DNS host, not an address literal")
    if not normalized or normalized == "localhost" or normalized.endswith((".localhost", ".local", ".internal")):
        raise ValueError("Affiliate URLs cannot use local hosts")
    return normalized


def _allowed_url(url: str, setting: str) -> bool:
    try:
        host = _host(url)
    except ValueError:
        return False
    try:
        configured = {item.strip().rstrip(".").encode("idna").decode("ascii").lower()
                      for item in os.getenv(setting, "").split(",") if item.strip()}
    except UnicodeError:
        return False
    return bool(configured) and host in configured


def allowed_destination(url: str) -> bool:
    return _allowed_url(url, "SOCIALONE_AFFILIATE_ALLOWED_HOSTS")


def allowed_source(url: str) -> bool:
    return _allowed_url(url, "SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS")


def _validate_allowed_offer(offer: AffiliateOfferInput) -> None:
    if not allowed_destination(offer.destination_url) or not allowed_source(offer.source_url):
        raise HTTPException(422, "แหล่งข้อมูลและลิงก์ปลายทางต้องเป็น HTTPS และอยู่ในรายการโดเมนที่เกี่ยวข้อง")
    if offer.image_url and (not _allowed_url(offer.image_url, "SOCIALONE_AFFILIATE_IMAGE_ALLOWED_HOSTS")
                            or not _allowed_url(offer.image_rights_source_url or "", "SOCIALONE_AFFILIATE_IMAGE_ALLOWED_HOSTS")):
        raise HTTPException(422, "โดเมนภาพและหลักฐานสิทธิ์ภาพต้องอยู่ในรายการโดเมนภาพที่อนุญาต")
    if not fixture_mode() and synthetic(offer.title, offer.merchant, offer.source_name, offer.provider_name,
                                        offer.provider_product_id, offer.source_url, offer.destination_url,
                                        offer.image_url or "", offer.image_rights_note or "",
                                        offer.image_rights_source_url or ""):
        raise HTTPException(422, "ไม่อนุญาตข้อมูลตัวอย่างในข้อเสนอ Affiliate จริง")


def _image_rights_publishable(row) -> bool:
    if row["image_url"] is None:
        return True
    now = datetime.now(timezone.utc)
    return (len((row["image_rights_note"] or "").strip()) >= 10
            and row["image_rights_source_url"] is not None
            and _allowed_url(row["image_url"], "SOCIALONE_AFFILIATE_IMAGE_ALLOWED_HOSTS")
            and _allowed_url(row["image_rights_source_url"], "SOCIALONE_AFFILIATE_IMAGE_ALLOWED_HOSTS")
            and row["image_rights_checked_at"] is not None
            and row["image_rights_checked_at"] <= now
            and (row["image_rights_expires_at"] is None or row["image_rights_expires_at"] > now))


def _audit(db, actor_id: int, action: str, offer_id: int) -> None:
    db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,:action,:subject)"),
               {"actor": actor_id, "action": action, "subject": f"affiliate-offer:{offer_id}"})


def _offer_snapshot(row) -> str:
    return hashlib.sha256(json.dumps(dict(row), sort_keys=True, default=str, separators=(",", ":")).encode()).hexdigest()


def _admin_offer(row) -> dict:
    return {
        **{field: row[field] for field in ADMIN_FIELDS},
        "source_allowed": allowed_source(row["source_url"]),
        "destination_allowed": allowed_destination(row["destination_url"]),
    }


def _public_specifications(values: object) -> dict[str, str]:
    if not isinstance(values, Mapping):
        return {}
    # The offer contract is a flat string map. Never serialize nested metadata.
    return {key: value for key, value in values.items()
            if isinstance(key, str) and isinstance(value, str) and value.strip()
            and not PRIVATE_SPECIFICATION_KEY.search(unicodedata.normalize("NFKC", key))}


def _public_offer(row) -> dict:
    return {**{field: row[field] for field in PUBLIC_OFFER_COLUMNS if field not in {"image_url", "specifications", "category"}},
            "category": row.get("merchandising_category") or row["category"],
            "featured": bool(row.get("merchandising_featured")),
            "specifications": _public_specifications(row["specifications"]),
            "image_url": row["image_url"] if _image_rights_publishable(row) else None}


def _published_offer(db, offer_id: int):
    row = db.execute(text("""SELECT o.*,COALESCE(mm.sort_order,0) AS merchandising_order,
            mm.featured AS merchandising_featured,mm.category AS merchandising_category
        FROM affiliate_offers o LEFT JOIN market_merchandising mm
          ON mm.entity_type='affiliate_'||o.type AND mm.entity_id=CAST(o.id AS text)
        WHERE o.id=:id AND o.state='published' AND (mm.visible IS NULL OR mm.visible)
          AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)"""),
                     {"id": offer_id}).mappings().first()
    if (row is None or row["id"] != offer_id
            or not allowed_destination(row["destination_url"])
            or not allowed_source(row["source_url"])):
        raise HTTPException(404, "ไม่พบข้อเสนอ")
    return row


@router.get("/offers")
def public_offers(request: Request, offer_type: Annotated[OfferType | None, Query(alias="type")] = None,
                  after: Annotated[str | None, Query(pattern=r"^[1-9][0-9]{0,15}$")] = None):
    cursor = int(after) if after is not None else None
    if cursor is not None and (offer_type is None or cursor > 2**53 - 1
                               or len(request.query_params.getlist("after")) != 1
                               or len(request.query_params.getlist("type")) != 1):
        raise HTTPException(422, "ต้องระบุประเภทข้อเสนอและรหัสหน้าถัดไปที่ถูกต้อง")
    return {"offers": public_offers_for_request(request, offer_type, after=cursor)}


def _eligible_preview(row) -> bool:
    return (not synthetic(row["title"], row["merchant"], row["source_name"],
                          row["provider_name"], row["provider_product_id"])
            and not any(_host(row[key]).endswith(".example") for key in ("source_url", "destination_url")))


def public_offers_for_request(request: Request, offer_type: OfferType | None = None, *,
                              after: int | None = None) -> list[dict]:
    with marketplace(request, public=True) as (db, _):
        return list(public_offers_from_connection(db, request, offer_type, after=after))


def public_offers_from_connection(db: Connection, request: Request, offer_type: OfferType | None = None, *,
                                  after: int | None = None,
                                  limit: int | None = PUBLIC_OFFER_PAGE_SIZE) -> Iterator[dict]:
    """Share the public listing policy with callers that already have a connection."""
    show_samples = native_preview(request) or local_storefront()
    enabled_markets = {kind: market_enabled(db, kind) for kind in ('gear', 'membership')}
    anchor = None
    if after is not None:
        if (offer_type is None or after in MANAGED_SAMPLE_ID_RANGE
                or any(after in ids for ids in SAMPLE_ID_RANGES.values())):
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        anchor = _published_offer(db, after)
        if anchor["type"] != offer_type or (show_samples and not _eligible_preview(anchor)):
            raise HTTPException(404, "ไม่พบข้อเสนอ")

    # Stream in recency order. Apply the cap to eligible offers, so that
    # withdrawn domains and test data cannot force a false sample fallback.
    markets = [offer_type] if offer_type else (["gear", "membership"] if show_samples else [None])
    for market in markets:
        if market is not None and not enabled_markets[market]:
            continue
        if anchor is None:
            statement = text("""SELECT o.*,mm.sort_order AS merchandising_order,mm.featured AS merchandising_featured,
                    mm.category AS merchandising_category FROM affiliate_offers o
                LEFT JOIN market_merchandising mm ON mm.entity_type='affiliate_'||o.type AND mm.entity_id=CAST(o.id AS text)
                WHERE o.state='published' AND o.type=COALESCE(:type,o.type)
                  AND (mm.visible IS NULL OR mm.visible) AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)
                ORDER BY COALESCE(mm.sort_order,0),o.last_updated DESC,o.id DESC""")
            params = {"type": market}
        else:
            statement = text("""SELECT o.*,mm.sort_order AS merchandising_order,mm.featured AS merchandising_featured,
                    mm.category AS merchandising_category FROM affiliate_offers o
                LEFT JOIN market_merchandising mm ON mm.entity_type='affiliate_'||o.type AND mm.entity_id=CAST(o.id AS text)
                WHERE o.state='published' AND o.type=:type
                  AND (COALESCE(mm.sort_order,0)>:after_order OR
                    (COALESCE(mm.sort_order,0)=:after_order AND (o.last_updated,o.id)<(:after_updated,:after_id)))
                  AND (mm.visible IS NULL OR mm.visible) AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)
                ORDER BY COALESCE(mm.sort_order,0),o.last_updated DESC,o.id DESC""")
            params = {"type": market, "after_order": anchor.get('merchandising_order', 0),
                      "after_updated": anchor["last_updated"], "after_id": anchor["id"]}
        rows = db.execute(statement.execution_options(yield_per=PUBLIC_OFFER_PAGE_SIZE), params).mappings()
        count = 0
        for row in rows:
            if not enabled_markets[row['type']]:
                continue
            if not allowed_destination(row["destination_url"]) or not allowed_source(row["source_url"]):
                continue
            if show_samples and not _eligible_preview(row):
                continue
            yield _public_offer(row)
            count += 1
            if count == limit:
                break
        if after is None and show_samples and not count and market:
            yield from list_samples(db, 'affiliate_' + market)


@router.get("/offers/{offer_id}")
def public_offer(request: Request, offer_id: int):
    preview = native_preview(request)
    sample_market = next((market for market, ids in SAMPLE_ID_RANGES.items() if offer_id in ids), None)
    managed_sample_id = offer_id in MANAGED_SAMPLE_ID_RANGE
    if (preview or local_storefront()) and managed_sample_id:
        # Resolve the persisted sample's exact market, then reuse the public list policy
        # so disabled markets, real-offer precedence, schedule and merchandising apply.
        with marketplace(request, public=True) as (db, _):
            managed = db.execute(text("""SELECT entity_type FROM data_samples
                WHERE id=:id AND state='active'"""), {'id': offer_id}).mappings().first()
            managed_type = managed['entity_type'] if managed else None
            if managed_type in {'affiliate_gear', 'affiliate_membership'}:
                market = 'gear' if managed_type == 'affiliate_gear' else 'membership'
                for offer in public_offers_from_connection(db, request, market):
                    if offer['id'] == offer_id and offer.get('is_sample'):
                        return {'offer': offer}
    if (preview or local_storefront()) and sample_market:
        # Use the same per-market eligibility and fallback as the list.
        offers = public_offers_for_request(request, sample_market)
        for offer in offers:
            if offer["id"] == offer_id and offer.get('is_sample'):
                return {"offer": offer}
    with marketplace(request, public=True) as (db, _):
        row = _published_offer(db, offer_id)
        enabled_markets = {kind: market_enabled(db, kind) for kind in ('gear', 'membership')}
        if not enabled_markets[row['type']] or ((preview or local_storefront()) and not _eligible_preview(row)):
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        return {"offer": _public_offer(row)}


@router.get("/staff/offers")
def staff_offers(request: Request):
    with marketplace(request, permission="catalog") as (db, _):
        rows = db.execute(text("SELECT * FROM affiliate_offers ORDER BY updated DESC,id DESC LIMIT 200")).mappings()
        return {"offers": [_admin_offer(row) for row in rows]}


@router.post("/staff/offers")
def create_offer(request: Request, offer: AffiliateOfferInput):
    with marketplace(request, permission="catalog") as (db, actor):
        _validate_allowed_offer(offer)
        fields = offer.model_dump()
        result = db.execute(text("""INSERT INTO affiliate_offers(
            type,provider_name,provider_product_id,title,category,brand,merchant,description,price_minor,currency,
            original_price_minor,discount_percent,availability,availability_checked_at,region,platforms,
            specifications,features,subscription_period,renewal_terms,cancellation_info,source_name,source_url,
            last_updated,destination_url,image_url,image_rights_note,image_rights_source_url,image_rights_checked_at,
            image_rights_expires_at,state,created_by,updated_by)
            VALUES(:type,:provider_name,:provider_product_id,:title,:category,:brand,:merchant,:description,:price_minor,:currency,
                :original_price_minor,:discount_percent,:availability,:availability_checked_at,:region,
                CAST(:platforms AS jsonb),CAST(:specifications AS jsonb),CAST(:features AS jsonb),
                :subscription_period,:renewal_terms,:cancellation_info,:source_name,:source_url,:last_updated,
                :destination_url,:image_url,:image_rights_note,:image_rights_source_url,:image_rights_checked_at,
                :image_rights_expires_at,'draft',:actor,:actor) RETURNING id"""), {
                    **fields, "platforms": json.dumps(fields["platforms"]),
                    "specifications": json.dumps(fields["specifications"]),
                    "features": json.dumps(fields["features"]), "actor": actor["id"],
                }).scalar_one()
        _audit(db, actor["id"], "affiliate_offer_created", result)
        return {"id": result, "state": "draft"}


@router.put("/staff/offers/{offer_id}")
@router.post("/staff/offers/{offer_id}")
def update_offer(request: Request, offer_id: int, offer: AffiliateOfferInput):
    with marketplace(request, permission="catalog") as (db, actor):
        _validate_allowed_offer(offer)
        current = db.execute(text("SELECT state FROM affiliate_offers WHERE id=:id FOR UPDATE"), {"id": offer_id}).mappings().first()
        if current is None:
            raise HTTPException(404, "ไม่พบฉบับร่าง")
        if current["state"] != "draft":
            raise HTTPException(409, "แก้ไขได้เฉพาะฉบับร่าง")
        fields = offer.model_dump()
        db.execute(text("""UPDATE affiliate_offers SET
            type=:type,provider_name=:provider_name,provider_product_id=:provider_product_id,title=:title,category=:category,brand=:brand,
            merchant=:merchant,description=:description,price_minor=:price_minor,currency=:currency,
            original_price_minor=:original_price_minor,discount_percent=:discount_percent,
            availability=:availability,availability_checked_at=:availability_checked_at,
            region=:region,platforms=CAST(:platforms AS jsonb),
            specifications=CAST(:specifications AS jsonb),features=CAST(:features AS jsonb),
            subscription_period=:subscription_period,renewal_terms=:renewal_terms,cancellation_info=:cancellation_info,
            source_name=:source_name,source_url=:source_url,last_updated=:last_updated,destination_url=:destination_url,
            image_url=:image_url,image_rights_note=:image_rights_note,image_rights_source_url=:image_rights_source_url,
            image_rights_checked_at=:image_rights_checked_at,image_rights_expires_at=:image_rights_expires_at,
            updated_by=:actor,updated=now() WHERE id=:id"""), {
                **fields, "platforms": json.dumps(fields["platforms"]),
                "specifications": json.dumps(fields["specifications"]), "features": json.dumps(fields["features"]),
                "actor": actor["id"], "id": offer_id,
            })
        db.execute(text("UPDATE affiliate_offer_reviews SET state='superseded' WHERE offer_id=:id AND state='pending'"),
                   {"id": offer_id})
        _audit(db, actor["id"], "affiliate_offer_updated", offer_id)
        return {"id": offer_id, "state": "draft"}


@router.post("/staff/offers/{offer_id}/review")
def submit_offer_review(request: Request, offer_id: int):
    with marketplace(request, permission="catalog") as (db, actor):
        row = db.execute(text("SELECT * FROM affiliate_offers WHERE id=:id FOR UPDATE"), {"id": offer_id}).mappings().first()
        if row is None:
            raise HTTPException(404, "ไม่พบฉบับร่าง")
        if row["state"] != "draft":
            raise HTTPException(409, "ส่งตรวจได้เฉพาะฉบับร่าง")
        if not allowed_destination(row["destination_url"]) or not allowed_source(row["source_url"]):
            raise HTTPException(409, "โดเมนต้นทางหรือปลายทางไม่อยู่ในรายการที่อนุญาตแล้ว")
        digest = _offer_snapshot(row)
        prior = db.execute(text("""SELECT id,fingerprint,submitted_by FROM affiliate_offer_reviews
            WHERE offer_id=:id AND state='pending' FOR UPDATE"""), {"id": offer_id}).mappings().first()
        if prior:
            if prior["fingerprint"] == digest and prior["submitted_by"] == actor["id"]:
                return {"id": prior["id"], "state": "pending"}
            db.execute(text("UPDATE affiliate_offer_reviews SET state='superseded' WHERE id=:id"), {"id": prior["id"]})
        review_id = db.execute(text("""INSERT INTO affiliate_offer_reviews(offer_id,fingerprint,submitted_by)
            VALUES(:offer,:fingerprint,:actor) RETURNING id"""),
            {"offer": offer_id, "fingerprint": digest, "actor": actor["id"]}).scalar_one()
        _audit(db, actor["id"], "affiliate_offer_review_submitted", offer_id)
        return {"id": review_id, "state": "pending"}


class PriceProposal(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    price_minor: int = Field(gt=0, le=10**12)
    expected_price_minor: int = Field(ge=0, le=10**12)
    currency: str = Field(pattern=r"^[A-Z]{3}$")


class PendingPrice(BaseModel):
    id: int
    state: Literal["pending"] = "pending"


def _review_digest(row, proposed: int | None) -> str:
    # Bind the proposal as well as the complete published snapshot. Old
    # draft reviews keep their original digest and carry no price proposal.
    return _offer_snapshot(row if proposed is None else {**row, "proposed_price_minor": proposed})


@router.post("/staff/offers/{offer_id}/price-review")
def submit_price_review(request: Request, offer_id: Annotated[int, Path(gt=0, le=2**53 - 1)],
                        proposal: PriceProposal) -> PendingPrice:
    with marketplace(request, permission="catalog") as (db, actor):
        row = db.execute(text("SELECT * FROM affiliate_offers WHERE id=:id FOR UPDATE"),
                         {"id": offer_id}).mappings().first()
        if row is None or row["state"] != "published":
            raise HTTPException(404, "ไม่พบข้อเสนอที่เผยแพร่")
        if row["currency"] != proposal.currency or row["price_minor"] != proposal.expected_price_minor:
            raise HTTPException(409, "ราคาปัจจุบันเปลี่ยนแล้ว กรุณาโหลดข้อมูลอีกครั้ง")
        if proposal.price_minor == proposal.expected_price_minor:
            raise HTTPException(422, "กรุณาระบุราคาใหม่")
        if not allowed_destination(row["destination_url"]) or not allowed_source(row["source_url"]):
            raise HTTPException(409, "โดเมนต้นทางหรือปลายทางไม่อยู่ในรายการที่อนุญาตแล้ว")
        digest = _review_digest(row, proposal.price_minor)
        prior = db.execute(text("""SELECT id,fingerprint,submitted_by FROM affiliate_offer_reviews
            WHERE offer_id=:id AND state='pending' FOR UPDATE"""), {"id": offer_id}).mappings().first()
        if prior:
            if prior["fingerprint"] == digest and prior["submitted_by"] == actor["id"]:
                return PendingPrice(id=prior["id"])
            raise HTTPException(409, "มีคำขอเปลี่ยนราคาที่รอตรวจอยู่แล้ว")
        review_id = db.execute(text("""INSERT INTO affiliate_offer_reviews
            (offer_id,fingerprint,submitted_by,previous_price_minor,proposed_price_minor)
            VALUES(:id,:digest,:actor,:old,:new) RETURNING id"""),
            {"id": offer_id, "actor": actor["id"], "digest": digest,
             "old": row["price_minor"], "new": proposal.price_minor}).scalar_one()
        _audit(db, actor["id"], "affiliate_price_submitted", offer_id)
        return PendingPrice(id=review_id)


@router.get("/staff/reviews/{review_id}")
def offer_review_details(request: Request, review_id: int):
    with marketplace(request, permission="publish") as (db, actor):
        review = db.execute(text("SELECT * FROM affiliate_offer_reviews WHERE id=:id"), {"id": review_id}).mappings().first()
        if review is None:
            raise HTTPException(404, "ไม่พบงานตรวจ")
        row = db.execute(text("SELECT * FROM affiliate_offers WHERE id=:id"), {"id": review["offer_id"]}).mappings().first()
        if row is None:
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        price = review["proposed_price_minor"]
        changes = {"proposed_price_minor": price, "previous_price_minor": review["previous_price_minor"]}
        return {"draft": _admin_offer(row), "state": review["state"], **(changes if price is not None else {}),
                "can_decide": review["state"] == "pending" and review["submitted_by"] != actor["id"],
                "changed": _review_digest(row, price) != review["fingerprint"]}


@router.get("/staff/reviews")
def offer_review_queue(request: Request, state: Literal["pending", "approved", "rejected", "superseded"] = "pending"):
    with marketplace(request, permission="publish") as (db, _):
        rows = db.execute(text("""SELECT id,offer_id,submitted_by,submitted_at,state FROM affiliate_offer_reviews
            WHERE state=:state ORDER BY submitted_at,id LIMIT 100"""), {"state": state}).mappings()
        return {"reviews": [dict(row) for row in rows]}


@router.post("/staff/reviews/{review_id}/decision")
def decide_offer_review(request: Request, review_id: int, body: ReviewDecision):
    if body.decision == "reject" and len(body.reason) < 10:
        raise HTTPException(422, "ระบุเหตุผลการปฏิเสธอย่างน้อย 10 ตัวอักษร")
    with marketplace(request, permission="publish") as (db, actor):
        candidate = db.execute(text("SELECT offer_id FROM affiliate_offer_reviews WHERE id=:id"),
                               {"id": review_id}).mappings().first()
        if candidate is None:
            raise HTTPException(404, "ไม่พบงานตรวจ")
        row = db.execute(text("SELECT * FROM affiliate_offers WHERE id=:id FOR UPDATE"),
                         {"id": candidate["offer_id"]}).mappings().first()
        if row is None:
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        review = db.execute(text("SELECT * FROM affiliate_offer_reviews WHERE id=:id FOR UPDATE"),
                            {"id": review_id}).mappings().first()
        if review is None:
            raise HTTPException(404, "ไม่พบงานตรวจ")
        if review["submitted_by"] == actor["id"]:
            raise HTTPException(403, "ผู้ส่งตรวจและผู้อนุมัติต้องเป็นคนละบัญชี")
        price = review["proposed_price_minor"]
        if (review["state"] != "pending" or _review_digest(row, price) != review["fingerprint"]
                or row["state"] != ("published" if price is not None else "draft")
                or (price is not None and review["previous_price_minor"] != row["price_minor"])):
            raise HTTPException(409, "ฉบับร่างเปลี่ยนแล้ว กรุณาส่งตรวจใหม่")
        decided_at = db.execute(text("SELECT clock_timestamp()")).scalar_one()
        if body.decision == "approve":
            if not allowed_destination(row["destination_url"]) or not allowed_source(row["source_url"]):
                raise HTTPException(409, "โดเมนต้นทางหรือปลายทางไม่อยู่ในรายการที่อนุญาตแล้ว")
            if not fixture_mode() and synthetic(row["title"], row["merchant"], row["source_name"],
                                                row["provider_name"], row["provider_product_id"],
                                                row["source_url"], row["destination_url"], row["image_url"] or "",
                                                row["image_rights_note"] or "", row["image_rights_source_url"] or ""):
                raise HTTPException(409, "ข้อเสนอ Affiliate ต้องมีข้อมูลจริงที่ตรวจสอบแล้ว")
            if not _image_rights_publishable(row):
                raise HTTPException(409, "ตรวจสอบสิทธิ์ใช้งานภาพและวันหมดอายุก่อนเผยแพร่")
            if price is not None:
                # Old comparison prices and discount percentages lose their meaning
                # when a reviewer accepts a new selling price.
                db.execute(text("""UPDATE affiliate_offers SET price_minor=:price,
                    original_price_minor=NULL,discount_percent=NULL,last_updated=now() WHERE id=:id"""),
                    {"price": price, "id": row["id"]})
            db.execute(text("""UPDATE affiliate_offers SET state='published',reviewed_by=:actor,
                published_at=:stamp,updated_by=:actor,updated=:stamp WHERE id=:id"""),
                {"actor": actor["id"], "id": row["id"], "stamp": decided_at})
            next_state = "approved"
        else:
            db.execute(text("UPDATE affiliate_offers SET updated_by=:actor,updated=now() WHERE id=:id"),
                       {"actor": actor["id"], "id": row["id"]})
            next_state = "rejected"
        db.execute(text("""UPDATE affiliate_offer_reviews SET state=:state,decided_by=:actor,
            decision_reason=:reason,decided_at=:stamp WHERE id=:id"""),
            {"stamp": decided_at, "state": next_state, "actor": actor["id"], "reason": body.reason, "id": review_id})
        if next_state == "approved":
            enqueue_offer_alerts(db, row["id"], review_id, price_change=price is not None)
        scope = "price" if price is not None else "offer"
        _audit(db, actor["id"], f"affiliate_{scope}_{next_state}", row["id"])
        return {"id": row["id"], "state": "published" if next_state == "approved" else row["state"]}


@router.post("/staff/offers/{offer_id}/archive")
def archive_offer(request: Request, offer_id: int):
    with marketplace(request, permission="catalog") as (db, actor):
        updated = db.execute(text("""UPDATE affiliate_offers SET state='archived',updated_by=:actor,updated=now()
            WHERE id=:id AND state IN ('draft','published') RETURNING id"""),
            {"actor": actor["id"], "id": offer_id}).scalar_one_or_none()
        if updated is None:
            raise HTTPException(404, "ไม่พบข้อเสนอที่ถอนรายการได้")
        db.execute(text("UPDATE affiliate_offer_reviews SET state='superseded' WHERE offer_id=:id AND state='pending'"),
                   {"id": offer_id})
        _audit(db, actor["id"], "affiliate_offer_archived", offer_id)
        return {"id": offer_id, "state": "archived"}
