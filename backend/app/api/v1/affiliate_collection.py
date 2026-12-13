"""Private choices for reviewed, outbound-only offers. Reads never record views."""
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.api.v1.affiliate import (
    OfferType,
    _eligible_preview,
    _public_offer,
    allowed_destination,
    allowed_source,
)
from app.api.v1.market_access import marketplace
from app.merchandising import is_visible
from app.publication import local_storefront, native_preview
from app.sample_offers import SAMPLE_ID_RANGES
from app.site_policy import market_enabled

router = APIRouter(prefix="/api/v1/affiliate", tags=["Affiliate collection"])


class CollectionCommand(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    type: OfferType
    action: Literal["save", "unsave", "view", "clear", "subscribe", "unsubscribe"]
    offer_id: int | None = Field(default=None, gt=0, le=2**53 - 1)

    @model_validator(mode="after")
    def target(self):
        if (self.action == "clear") != (self.offer_id is None):
            raise ValueError("Only clearing history is a market-wide action")
        return self


class CollectedOffer(BaseModel):
    """Allow only the same projection as a public offer, never raw joined rows."""
    model_config = ConfigDict(extra="forbid")
    id: int
    type: OfferType
    provider_name: str
    provider_product_id: str
    title: str
    category: str
    featured: bool
    brand: str | None
    merchant: str
    description: str
    price_minor: int | None
    original_price_minor: int | None
    discount_percent: float | None
    currency: str | None
    availability: str | None
    region: str
    platforms: list[str]
    specifications: dict[str, str]
    features: list[str]
    subscription_period: str | None
    renewal_terms: str | None
    cancellation_info: str | None
    source_name: str
    source_url: str
    last_updated: datetime
    destination_url: str
    image_url: str | None


class Collection(BaseModel):
    offers: list[CollectedOffer]
    favorite_ids: list[int]
    recent_ids: list[int]
    alert_ids: list[int]


def _visible(row, preview: bool) -> bool:
    return (row["state"] == "published" and allowed_destination(row["destination_url"])
            and allowed_source(row["source_url"]) and (not preview or _eligible_preview(row)))


def _snapshot(db: Connection, uid: int, market: OfferType, preview: bool) -> Collection:
    if not market_enabled(db, market):
        return Collection(offers=[], favorite_ids=[], recent_ids=[], alert_ids=[])
    rows = db.execute(text("""SELECT o.*,i.saved_at,i.subscribed_at,i.viewed_at,
            mm.category AS merchandising_category,mm.featured AS merchandising_featured
        FROM affiliate_interests i JOIN affiliate_offers o ON o.id=i.offer_id
        LEFT JOIN market_merchandising mm ON mm.entity_type='affiliate_'||o.type AND mm.entity_id=CAST(o.id AS text)
        WHERE i.user_id=:uid AND o.type=:market AND o.state='published'
          AND (mm.visible IS NULL OR mm.visible) AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)
        ORDER BY i.saved_at DESC NULLS LAST,o.id DESC"""), {"uid": uid, "market": market}).mappings()
    visible = [row for row in rows if _visible(row, preview)]
    recent = sorted((r for r in visible if r["viewed_at"]),
                    key=lambda r: (r["viewed_at"], r["id"]), reverse=True)
    # Resolve the account's collection independently of the public list's 200-row
    # limit. Re-evaluate host and image permissions every time, including writes.
    return Collection(offers=[CollectedOffer.model_validate(_public_offer(r)) for r in visible],
                      favorite_ids=[r["id"] for r in visible if r["saved_at"]],
                      recent_ids=[r["id"] for r in recent[:20]],
                      alert_ids=[r["id"] for r in visible if r["subscribed_at"]])


@router.get("/collection")
def collection(request: Request, type: OfferType) -> Collection:
    with marketplace(request) as (db, user):
        return _snapshot(db, user["id"], type, native_preview(request) or local_storefront())


def _apply(db: Connection, uid: int, body: CollectionCommand, preview: bool):
    args = {"uid": uid, "id": body.offer_id, "market": body.type}
    # Serialize updates per customer, including trimming history across tabs.
    db.execute(text("SELECT id FROM users WHERE id=:uid FOR UPDATE"), args)
    if body.action == "clear":
        db.execute(text("""UPDATE affiliate_interests i SET viewed_at=NULL FROM affiliate_offers o
            WHERE i.user_id=:uid AND o.id=i.offer_id AND o.type=:market AND i.viewed_at IS NOT NULL"""), args)
    elif body.action in ("unsave", "unsubscribe"):
        # Revocation remains available even after the destination is removed.
        db.execute(text("""UPDATE affiliate_interests i SET subscribed_at=NULL,
            saved_at=CASE WHEN :remove THEN NULL ELSE i.saved_at END FROM affiliate_offers o
            WHERE i.user_id=:uid AND i.offer_id=:id AND o.id=i.offer_id AND o.type=:market"""),
            {**args, "remove": body.action == "unsave"})
    else:
        if any(body.offer_id in ids for ids in SAMPLE_ID_RANGES.values()):
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        row = db.execute(text("SELECT * FROM affiliate_offers WHERE id=:id AND type=:market FOR SHARE"),
                         args).mappings().first()
        if (not row or not _visible(row, preview) or not market_enabled(db, body.type)
                or not is_visible(db, 'affiliate_' + body.type, body.offer_id)):
            raise HTTPException(404, "ไม่พบข้อเสนอ")
        if body.action == "subscribe":
            found = db.scalar(text("""UPDATE affiliate_interests
                SET subscribed_at=coalesce(subscribed_at,clock_timestamp())
                WHERE user_id=:uid AND offer_id=:id AND saved_at IS NOT NULL RETURNING offer_id"""), args)
            if found is None:
                raise HTTPException(409, "บันทึกข้อเสนอก่อนเปิดการแจ้งเตือน")
        elif body.action == "save":
            db.execute(text("""INSERT INTO affiliate_interests(user_id,offer_id,saved_at)
                VALUES(:uid,:id,clock_timestamp()) ON CONFLICT(user_id,offer_id) DO UPDATE
                SET saved_at=coalesce(affiliate_interests.saved_at,excluded.saved_at)"""), args)
        else:
            db.execute(text("""INSERT INTO affiliate_interests(user_id,offer_id,viewed_at)
                VALUES(:uid,:id,clock_timestamp()) ON CONFLICT(user_id,offer_id) DO UPDATE
                SET viewed_at=excluded.viewed_at"""), args)
            db.execute(text("""UPDATE affiliate_interests SET viewed_at=NULL WHERE user_id=:uid AND offer_id IN (
                SELECT i.offer_id FROM affiliate_interests i JOIN affiliate_offers o ON i.offer_id=o.id
                WHERE i.user_id=:uid AND o.type=:market AND i.viewed_at IS NOT NULL
                ORDER BY i.viewed_at DESC,i.offer_id DESC OFFSET 20)"""), args)
    db.execute(text("""DELETE FROM affiliate_interests
        WHERE user_id=:uid AND viewed_at IS NULL AND saved_at IS NULL"""), args)


@router.post("/collection")
def update_collection(request: Request, body: CollectionCommand) -> Collection:
    preview = native_preview(request) or local_storefront()
    with marketplace(request) as (db, user):
        _apply(db, user["id"], body, preview)
        return _snapshot(db, user["id"], body.type, preview)
