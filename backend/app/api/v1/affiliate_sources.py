"""Staff configuration and offline policy checks for affiliate feeds."""
from datetime import datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit, urlunsplit

from fastapi import APIRouter, HTTPException, Path, Query, Request
from psycopg.errors import ForeignKeyViolation, UniqueViolation
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.engine import Connection, RowMapping
from sqlalchemy.exc import IntegrityError

from app.api.v1.affiliate import OfferType, _host, allowed_destination, allowed_source
from app.api.v1.market_access import marketplace

router = APIRouter(prefix="/api/v1/affiliate", tags=["Affiliate sources"])
MAX_ID = 2**63 - 1
RecordId = Annotated[int, Field(strict=True, gt=0, le=MAX_ID)]
SourceName = Annotated[str, Field(min_length=1, max_length=120, pattern=r"^[^\x00-\x1f\x7f]+$")]


class SourceInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    id: RecordId | None = None
    enabled: bool = Field(default=False, strict=True)


class NetworkInput(SourceInput):
    name: SourceName


class PartnerInput(SourceInput):
    network_id: RecordId
    name: SourceName
    destination_host: str = Field(min_length=1, max_length=253)


class FeedInput(SourceInput):
    partner_id: RecordId
    type: OfferType
    source_url: str = Field(min_length=1, max_length=2048)
    interval_minutes: int = Field(strict=True, ge=15, le=43200)


class SourceRecord(BaseModel):
    id: int
    enabled: bool
    updated_by: int
    updated_at: datetime


class NetworkRecord(SourceRecord):
    name: str


class PartnerRecord(SourceRecord):
    network_id: int
    name: str
    destination_host: str


class FeedRecord(SourceRecord):
    partner_id: int
    type: OfferType
    source_url: str
    interval_minutes: int


class FeedRun(BaseModel):
    id: int
    feed_id: int
    outcome: Literal["validated", "blocked", "drafted", "failed"]
    received: int
    drafted: int
    rejected: int
    actor_id: int
    created_at: datetime


class PolicyCheck(BaseModel):
    id: str
    outcome: Literal["validated", "blocked"]
    created_at: datetime


class PolicyCheckPage(BaseModel):
    checks: list[PolicyCheck]
    next_before_id: str | None


class StaffSources(BaseModel):
    networks: list[NetworkRecord]
    partners: list[PartnerRecord]
    feeds: list[FeedRecord]
    runs: list[FeedRun]
    latest_policy_checks: dict[int, PolicyCheck]


class PolicyCheckInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


def _destination_host(value: str) -> str:
    if any(character in value for character in ":/?#@\\") or any(character.isspace() for character in value):
        raise ValueError("Affiliate partner requires a DNS hostname")
    host = _host(f"https://{value}")
    if len(host) > 253:
        raise ValueError("Affiliate partner hostname exceeds length limit")
    return host


def _feed_url(value: str) -> str:
    if any(character in value for character in "?#\\") or any(
        character.isspace() or ord(character) < 32 or ord(character) == 127 for character in value
    ):
        raise ValueError("Affiliate feed requires a plain HTTPS URL without a query or fragment")
    host = _host(value)
    parsed = urlsplit(value)
    if parsed.netloc.endswith(":"):
        raise ValueError("Affiliate feed requires a valid HTTPS port")
    normalized = urlunsplit(("https", host, parsed.path or "/", "", ""))
    if len(normalized) > 2048:
        raise ValueError("Affiliate feed URL exceeds length limit")
    return normalized


def _policy_valid(row: RowMapping) -> bool:
    if not (row["feed_enabled"] and row["partner_enabled"] and row["network_enabled"]):
        return False
    try:
        source = _feed_url(row["source_url"])
        destination = _destination_host(row["destination_host"])
    except ValueError:
        return False
    return allowed_source(source) and allowed_destination(f"https://{destination}")


def _audit(db: Connection, actor_id: int, action: str, subject: str) -> None:
    db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,:action,:subject)"),
               {"actor": actor_id, "action": action, "subject": subject})


def _save(db: Connection, data: SourceInput, actor_id: int, kind: Literal["network", "partner", "feed"],
          *, insert: str, update: str, normalized: dict[str, str] | None = None) -> RowMapping:
    values = data.model_dump() | (normalized or {}) | {"actor": actor_id}
    try:
        row = db.execute(text(insert if data.id is None else update), values).mappings().one_or_none()
    except IntegrityError as error:
        if isinstance(error.orig, UniqueViolation):
            raise HTTPException(409, "มีการตั้งค่า Affiliate นี้อยู่แล้ว") from None
        if isinstance(error.orig, ForeignKeyViolation):
            raise HTTPException(404, "ไม่พบเครือข่ายหรือพันธมิตร Affiliate ที่อ้างถึง") from None
        raise
    if row is None:
        raise HTTPException(404, "ไม่พบการตั้งค่า Affiliate")
    action = "created" if data.id is None else "updated"
    _audit(db, actor_id, f"affiliate_{kind}_{action}", f"affiliate-{kind}:{row['id']}")
    return row


@router.get("/staff/sources")
def staff_sources(request: Request, include_runs: bool = True) -> StaffSources:
    with marketplace(request, permission="catalog") as (db, _):
        latest = db.execute(text("""SELECT f.id AS feed_id, CAST(r.id AS text) AS id, r.outcome, r.created_at
            FROM affiliate_feeds f JOIN affiliate_feed_runs r ON r.id=(
                SELECT checks.id FROM affiliate_feed_runs checks
                WHERE checks.feed_id=f.id AND checks.outcome IN ('validated','blocked')
                ORDER BY checks.id DESC LIMIT 1
            )""")).mappings().all()
        return StaffSources.model_validate({
            "networks": db.execute(text("SELECT * FROM affiliate_networks ORDER BY id")).mappings().all(),
            "partners": db.execute(text("SELECT * FROM affiliate_partners ORDER BY id")).mappings().all(),
            "feeds": db.execute(text("SELECT * FROM affiliate_feeds ORDER BY id")).mappings().all(),
            "runs": db.execute(text("SELECT * FROM affiliate_feed_runs ORDER BY id DESC LIMIT 200")).mappings().all()
            if include_runs else [],
            "latest_policy_checks": {row["feed_id"]: row for row in latest},
        })


@router.get("/staff/feeds/{feed_id}/policy-checks")
def policy_checks(request: Request, feed_id: Annotated[int, Path(gt=0, le=MAX_ID)],
                  before_id: Annotated[int | None, Query(gt=0, le=MAX_ID)] = None,
                  limit: Annotated[int, Query(ge=1, le=50)] = 20) -> PolicyCheckPage:
    with marketplace(request, permission="catalog") as (db, _):
        if db.scalar(text("SELECT id FROM affiliate_feeds WHERE id=:feed_id"), {"feed_id": feed_id}) is None:
            raise HTTPException(404, "ไม่พบฟีด Affiliate")
        maximum_id = MAX_ID if before_id is None else before_id - 1
        rows = db.execute(text("""SELECT CAST(r.id AS text) AS id, r.outcome, r.created_at
            FROM affiliate_feed_runs r WHERE r.feed_id=:feed_id AND r.id<=:maximum_id
            AND r.outcome IN ('validated','blocked') ORDER BY r.id DESC LIMIT :size"""),
            {"feed_id": feed_id, "maximum_id": maximum_id, "size": limit + 1}).mappings().all()
        checks = [PolicyCheck.model_validate(row) for row in rows[:limit]]
        return PolicyCheckPage(checks=checks, next_before_id=checks[-1].id if len(rows) > limit else None)


@router.post("/staff/networks")
def save_network(request: Request, data: NetworkInput) -> NetworkRecord:
    with marketplace(request, permission="catalog") as (db, actor):
        row = _save(db, data, actor["id"], "network",
                    insert="""INSERT INTO affiliate_networks(name,enabled,updated_by)
                              VALUES(:name,:enabled,:actor) RETURNING *""",
                    update="""UPDATE affiliate_networks SET name=:name,enabled=:enabled,updated_by=:actor,updated_at=now()
                              WHERE id=:id RETURNING *""")
        return NetworkRecord.model_validate(row)


@router.post("/staff/partners")
def save_partner(request: Request, data: PartnerInput) -> PartnerRecord:
    with marketplace(request, permission="catalog") as (db, actor):
        try:
            host = _destination_host(data.destination_host)
        except ValueError:
            raise HTTPException(422, "กรอกเฉพาะชื่อโดเมนปลายทาง Affiliate ที่ถูกต้อง") from None
        if not allowed_destination(f"https://{host}"):
            # A withdrawn domain can still be disabled in place.
            if data.enabled or data.id is None or not db.scalar(text("""SELECT id FROM affiliate_partners
                WHERE id=:id AND destination_host=:host FOR UPDATE"""), {"id": data.id, "host": host}):
                raise HTTPException(422, "โดเมนปลายทาง Affiliate ต้องอยู่ในรายการที่อนุญาต")
        row = _save(db, data, actor["id"], "partner", normalized={"destination_host": host},
                    insert="""INSERT INTO affiliate_partners(network_id,name,destination_host,enabled,updated_by)
                              VALUES(:network_id,:name,:destination_host,:enabled,:actor) RETURNING *""",
                    update="""UPDATE affiliate_partners SET network_id=:network_id,name=:name,
                              destination_host=:destination_host,enabled=:enabled,updated_by=:actor,updated_at=now()
                              WHERE id=:id RETURNING *""")
        return PartnerRecord.model_validate(row)


@router.post("/staff/feeds")
def save_feed(request: Request, data: FeedInput) -> FeedRecord:
    with marketplace(request, permission="catalog") as (db, actor):
        try:
            source = _feed_url(data.source_url)
        except ValueError:
            raise HTTPException(422, "URL ฟีดต้องเป็น HTTPS โดยไม่มีข้อมูลเข้าสู่ระบบ พารามิเตอร์ หรือส่วนย่อย") from None
        if not allowed_source(source):
            if data.enabled or data.id is None or not db.scalar(text("""SELECT id FROM affiliate_feeds
                WHERE id=:id AND source_url=:source FOR UPDATE"""), {"id": data.id, "source": source}):
                raise HTTPException(422, "โดเมนต้นทาง Affiliate ต้องอยู่ในรายการที่อนุญาต")
        row = _save(db, data, actor["id"], "feed", normalized={"source_url": source},
                    insert="""INSERT INTO affiliate_feeds(partner_id,type,source_url,interval_minutes,enabled,updated_by)
                              VALUES(:partner_id,:type,:source_url,:interval_minutes,:enabled,:actor) RETURNING *""",
                    update="""UPDATE affiliate_feeds SET partner_id=:partner_id,type=:type,source_url=:source_url,
                              interval_minutes=:interval_minutes,enabled=:enabled,updated_by=:actor,updated_at=now()
                              WHERE id=:id RETURNING *""")
        return FeedRecord.model_validate(row)


@router.post("/staff/feeds/{feed_id}/validate")
def validate_feed(request: Request, feed_id: Annotated[int, Path(gt=0, le=MAX_ID)],
                  _data: PolicyCheckInput | None = None) -> FeedRun:
    with marketplace(request, permission="catalog") as (db, actor):
        feed = db.execute(text("""SELECT f.source_url,f.enabled AS feed_enabled,
            p.destination_host,p.enabled AS partner_enabled,n.enabled AS network_enabled
            FROM affiliate_feeds f JOIN affiliate_partners p ON p.id=f.partner_id
            JOIN affiliate_networks n ON n.id=p.network_id WHERE f.id=:id FOR SHARE OF f,p,n"""),
            {"id": feed_id}).mappings().one_or_none()
        if feed is None:
            raise HTTPException(404, "ไม่พบฟีด Affiliate")
        outcome = "validated" if _policy_valid(feed) else "blocked"
        run = db.execute(text("""INSERT INTO affiliate_feed_runs(feed_id,outcome,actor_id)
            VALUES(:feed_id,:outcome,:actor) RETURNING *"""),
            {"feed_id": feed_id, "outcome": outcome, "actor": actor["id"]}).mappings().one()
        _audit(db, actor["id"], f"affiliate_feed_policy_{outcome}", f"affiliate-feed:{feed_id}")
        return FeedRun.model_validate(run)
