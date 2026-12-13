"""Staff data catalog and optimistic, audited example and sync-policy management."""

import json
from contextlib import contextmanager
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.api.v1.studio import _public_clause
from app.game_content import manual_reference
from app.publication import synthetic
from app.sample_market import SAMPLE_MARKETS, verified_target
from app.source_registry import collect, group_samples

router = APIRouter(prefix="/api/v1/admin-center/sources", tags=["Data sources"])
RecordID = Annotated[str, Field(pattern=r"^[1-9][0-9]{0,15}$")]
ShortFilter = Annotated[str, Query(max_length=60)]


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    confirm: StrictBool
    reason: str = Field(min_length=10, max_length=300)
    expected_version: int = Field(strict=True, ge=0, le=2**53 - 1)


class SyncPolicy(Change):
    entity_type: Literal["game", "package"]
    entity_id: RecordID
    policy: Literal["PRESERVE", "PROVIDER"]


class Example(Change):
    entity_type: Literal[
        "game_account",
        "affiliate_gear",
        "affiliate_membership",
        "news",
        "event",
        "skin",
        "promotion",
    ]
    entity_id: RecordID | None = None
    action: Literal["save", "restore", "archive", "convert"]
    title: str | None = Field(default=None, min_length=3, max_length=150)
    description: str | None = Field(default=None, min_length=10, max_length=1500)
    price_minor: int | None = Field(default=None, strict=True, ge=1, le=100_000_000_000)
    game_id: int | None = Field(default=None, strict=True, ge=1, le=2**53 - 1)
    converted_id: RecordID | None = None


@contextmanager
def access(request, change=None):
    with marketplace(request, staff=True) as (db, actor):
        if not {"publish", "catalog"} <= set(actor["permissions"]):
            raise HTTPException(403, "ต้องมีสิทธิ์จัดการแค็ตตาล็อกและเผยแพร่")
        if change:
            if not change.confirm:
                raise HTTPException(422, "กรุณายืนยันการเปลี่ยนแปลง")
            # Serializes first edits of seeded examples (which have no database row yet).
            db.execute(
                text("SELECT pg_advisory_xact_lock(hashtextextended(:scope,0))"),
                {"scope": "sources:" + change.entity_type},
            )
        try:
            yield db, actor["id"]
        except IntegrityError as err:
            if getattr(err.orig, "sqlstate", "") == "23505":
                raise HTTPException(409, "มีรายการหรือเป้าหมายซ้ำแล้ว") from None
            raise


def record(db, actor, change, event, version, uid, source, **details):
    key = change.entity_type
    db.execute(
        text("""INSERT INTO data_source_events
        (entity_type,entity_id,event,source_type,actor_id,version,details)
        VALUES(:kind,:uid,:event,:source,:actor,:version,CAST(:details AS jsonb))"""),
        dict(
            kind=key,
            uid=str(uid),
            event=event,
            source=source,
            actor=actor,
            version=version,
            details=json.dumps(
                dict(reason=change.reason, **details), ensure_ascii=False
            ),
        ),
    )
    _audit(db, actor, "source_" + event, key + ":" + str(uid))


@router.get("")
def sources(
    request: Request,
    entity_type: ShortFilter = "",
    source_type: ShortFilter = "",
    status: ShortFilter = "",
    issue: ShortFilter = "",
    q: Annotated[str, Query(max_length=150)] = "",
    page: Annotated[int, Query(ge=1, le=1000000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
):
    with access(request) as (db, _):
        data = collect(db)
    query = q.strip().casefold()
    matches = [
        r
        for r in data["items"]
        if (not entity_type or entity_type == r["entity_type"])
        and (not source_type or source_type == (r["source_type"] or "UNRESOLVED"))
        and (not status or status == r["status"])
        and (not issue or issue in r["issues"])
        and (
            not query
            or query in r["title"].casefold()
            or query in r["entity_id"].casefold()
        )
    ]
    if query:
        matches.sort(key=lambda row: row["entity_id"].casefold() != query)
    offset = (page - 1) * page_size
    return {
        **data,
        "total": len(matches),
        "page": page,
        "page_size": page_size,
        "items": matches[offset : offset + page_size],
    }


@router.get("/history")
def history(
    request: Request,
    entity_type: ShortFilter,
    entity_id: Annotated[str, Query(min_length=1, max_length=180)],
):
    with access(request) as (db, _):
        items = [
            dict(r)
            for r in db.execute(
                text("""SELECT event,created_at,source_type,actor_id,version,details
            FROM data_source_events WHERE entity_type=:kind AND entity_id=:uid ORDER BY id DESC LIMIT 100"""),
                dict(kind=entity_type, uid=entity_id),
            ).mappings()
        ]
        if entity_type in ("game", "package", "social_service"):
            current = next(
                (
                    row
                    for row in collect(db)["items"]
                    if row["entity_type"] == entity_type
                    and row["entity_id"] == entity_id
                    and row["source_type"] == "LIVE_API"
                ),
                None,
            )
            if current:
                items.append(
                    dict(
                        event=current["origin"] + ".verified_receipt",
                        created_at=current["updated_at"],
                        source_type="LIVE_API",
                        actor_id=None,
                        version=None,
                        details={"status": current["status"]},
                    )
                )
                items.sort(key=lambda row: row["created_at"], reverse=True)
        return {"items": items}


def check_version(change, current):
    if change.expected_version != current:
        raise HTTPException(409, "ข้อมูลถูกเปลี่ยน กรุณาโหลดใหม่ก่อนบันทึก")


@router.post("/policy")
def change_policy(request: Request, body: SyncPolicy):
    with access(request, body) as (db, actor):
        live = next(
            (
                r
                for r in collect(db)["items"]
                if r["entity_type"] == body.entity_type
                and r["entity_id"] == body.entity_id
                and r["source_type"] == "LIVE_API"
            ),
            None,
        )
        if live is None:
            raise HTTPException(404, "ไม่พบข้อมูลที่ยืนยันจากผู้ให้บริการ")
        check_version(body, live["version"])
        version = db.scalar(
            text("""INSERT INTO data_source_policies AS p(entity_type,entity_id,policy,actor_id,version)
            VALUES(:kind,:uid,:policy,:actor,1) ON CONFLICT(entity_type,entity_id) DO UPDATE SET
            policy=excluded.policy,actor_id=excluded.actor_id,updated_at=now(),version=p.version+1
            RETURNING version"""),
            dict(
                kind=body.entity_type,
                uid=body.entity_id,
                policy=body.policy,
                actor=actor,
            ),
        )
        record(
            db,
            actor,
            body,
            "policy",
            version,
            body.entity_id,
            "LIVE_API",
            before=live["policy"],
            after=body.policy,
        )
        return {"version": version, "policy": body.policy}


def eligible(db, kind, uid):
    if not uid:
        return False
    if kind in SAMPLE_MARKETS:
        return verified_target(db, kind, uid)
    row = (
        db.execute(
            text(f"""SELECT title,source_url,source_owner FROM studio_items
            WHERE id=:uid AND kind=:kind AND data_source IN ('VERIFIED_IMPORT','MANUAL')
              AND {_public_clause()} FOR SHARE"""),
            dict(uid=int(uid), kind=kind),
        )
        .mappings()
        .first()
    )
    return bool(
        row and manual_reference(row["source_url"]) and not synthetic(*row.values())
    )


def validate_fields(body, old):
    if body.action != "save":
        if any(
            getattr(body, k) is not None
            for k in ("title", "description", "price_minor", "game_id")
        ):
            raise HTTPException(422, "แก้ไขเนื้อหาแยกจากคำสั่งเปลี่ยนสถานะ")
        if (body.action == "convert") != bool(body.converted_id):
            raise HTTPException(422, "ระบุรหัสข้อมูลที่ตรวจสอบแล้วเฉพาะเมื่อเปลี่ยนเป็นรายการจริง")
        return {
            k: old.get(k) for k in ("title", "description", "price_minor", "game_id")
        }
    if (
        not body.title
        or not body.description
        or body.converted_id
        or (body.price_minor is not None) != (body.entity_type in SAMPLE_MARKETS)
        or (body.game_id and body.entity_type != "game_account")
    ):
        raise HTTPException(422, "กรอกข้อมูลและราคาให้ตรงกับประเภทตัวอย่าง")
    return body.model_dump(include={"title", "description", "price_minor", "game_id"})


@router.post("/samples")
def manage_sample(request: Request, body: Example):
    with access(request, body) as (db, actor):
        kind = body.entity_type
        pool = group_samples(db, kind)
        old = next((r for r in pool if str(r["id"]) == body.entity_id), None)
        if not old and (body.entity_id or body.action != "save"):
            raise HTTPException(404, "ไม่พบรายการตัวอย่าง")
        check_version(body, old["version"] if old else 0)
        previous = old["state"] if old else None
        if (
            previous == "converted"
            or (body.action == "restore" and previous != "archived")
            or (body.action in ("convert", "archive") and previous != "active")
        ):
            raise HTTPException(409, "สถานะนี้ไม่รองรับคำสั่งที่เลือก")
        fields = validate_fields(body, old)
        if body.action == "convert" and not eligible(db, kind, body.converted_id):
            raise HTTPException(
                422, "ปลายทางต้องเป็นรายการที่เผยแพร่ ผ่านการตรวจสอบ และตรงประเภท"
            )
        if (
            body.action == "save"
            and fields["game_id"]
            and (not old or fields["game_id"] != old.get("game_id"))
        ):
            if not db.scalar(
                text("SELECT 1 FROM game_products WHERE id=:id AND available=1"),
                dict(id=fields["game_id"]),
            ):
                raise HTTPException(422, "ไม่พบรหัสเกมที่ระบุ")
        state = {
            "restore": "active",
            "archive": "archived",
            "convert": "converted",
        }.get(body.action, previous or "active")
        if state == "active" and any(
            str(r["id"]) != body.entity_id
            and r["state"] == "active"
            and r["title"].strip().casefold() == fields["title"].strip().casefold()
            for r in pool
        ):
            raise HTTPException(409, "มีรายการตัวอย่างชื่อนี้แล้ว")
        params = dict(
            **fields, kind=kind, state=state, actor=actor, target=body.converted_id
        )
        if old:
            params["uid"] = old["id"]
        # Only an existing, allowlisted example can supply an explicit id. Never update a different kind.
        value = ":uid" if old else "DEFAULT"
        saved = db.execute(
            text(f"""INSERT INTO data_samples AS s(id,entity_type,title,description,price_minor,
            game_id,state,converted_id,version,actor_id)
            VALUES({value},:kind,:title,:description,:price_minor,:game_id,:state,:target,1,:actor)
            ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,
            price_minor=excluded.price_minor,game_id=excluded.game_id,state=excluded.state,
            converted_id=excluded.converted_id,version=s.version+1,updated_at=now(),actor_id=excluded.actor_id
            WHERE s.entity_type=excluded.entity_type RETURNING id,version"""),
            params,
        ).one_or_none()
        if saved is None:
            raise HTTPException(409, "รหัสข้อมูลซ้ำ")
        record(
            db,
            actor,
            body,
            body.action,
            saved.version,
            saved.id,
            "SIMULATED",
            previous=previous,
            state=state,
            converted_id=body.converted_id,
        )
        return {"entity_id": str(saved.id), "version": saved.version, "state": state}
