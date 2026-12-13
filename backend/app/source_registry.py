"""Derive catalog provenance from stored receipts, never from storefront badges alone."""

import json
from collections import Counter, defaultdict
from datetime import UTC, datetime, timedelta
from decimal import Decimal, InvalidOperation
from hashlib import sha256

from sqlalchemy import text

from app.game_content import manual_reference
from app.publication import fixture_mode, synthetic
from app.sample_market import SAMPLE_MARKETS, list_samples
from app.source_media import MEDIA_TARGET_SQL, image_quality
from app.source_samples import editorial_samples

SOURCES = ("LIVE_API", "VERIFIED_IMPORT", "MANUAL", "SIMULATED", "QA_FIXTURE")
ISSUES = (
    "MISSING_FIELD",
    "INVALID_PRICE",
    "DUPLICATE",
    "STALE",
    "MISSING_IMAGE",
    "BROKEN_IMAGE",
    "UNVERIFIED_IMAGE",
    "BROKEN_LINK",
    "UNVERIFIED_LINK",
    "SOURCE_UNVERIFIED",
)


def _rows(db, sql):
    return db.execute(text(sql)).mappings()


def _object(value):
    try:
        result = json.loads(value) if isinstance(value, str) else value
        return result if isinstance(result, dict) else {}
    except ValueError:
        return {}


def social_hash(payload):
    return sha256(
        json.dumps(_object(payload), sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()


def valid_price(value):
    try:
        amount = Decimal(str(value))
        return amount.is_finite() and amount > 0
    except InvalidOperation:
        return False


def link_issue(url, check, now):
    # Only previously approved feed jobs do I/O. Catalog reads cannot initiate arbitrary HTTP.
    if not manual_reference(url):
        return "BROKEN_LINK"
    if check and now - timedelta(days=7) <= check["last_attempt_at"] <= now:
        if check["health"] in ("http_404", "http_410"):
            return "BROKEN_LINK"
        if check["health"] in ("ok", "not_modified"):
            return None
    return "UNVERIFIED_LINK"


def sync_status(provider, logs):
    last = next((row["created"] for row in logs if row["outcome"] == "ok"), None)
    return dict(
        provider=provider,
        last_success=last,
        last_attempt=logs[0]["created"] if logs else None,
        outcome=logs[0]["outcome"] if logs else "never",
    )


def _receipts(db, qa):
    games = [
        row
        for row in _rows(
            db,
            """SELECT created,action,outcome FROM game_sync_log
        WHERE action IN ('qa-host-read','sync','scheduled-sync') ORDER BY created DESC,id DESC""",
        )
        if (row["action"] == "qa-host-read") == qa
    ]
    services = []
    hashes = {}
    for row in _rows(
        db,
        """SELECT created,outcome,summary FROM provider_sync_log
            WHERE action='services' ORDER BY created DESC,id DESC""",
    ):
        summary = _object(row["summary"])
        allowed = (
            ("qa-host-read",)
            if qa
            else ("cli", "manual", "scheduled", "admin_schedule")
        )
        if summary.get("origin") not in allowed or (
            row["outcome"] == "ok" and summary.get("complete") is not True
        ):
            continue
        services.append(row)
        if row["outcome"] == "ok":
            for key, fingerprint in (summary.get("source_hashes") or {}).items():
                hashes.setdefault((str(key), fingerprint), row["created"])
    return (
        {r["created"] for r in games if r["outcome"] == "ok"},
        hashes,
        [sync_status("24term", games), sync_status("24social", services)],
    )


def group_samples(db, kind):
    if kind in SAMPLE_MARKETS:
        return list_samples(db, kind, include_inactive=True)
    return [
        r
        for r in editorial_samples(db, include_inactive=True)
        if r["entity_type"] == kind
    ]


def _image_coverage(db, add, now):
    certified = set()
    submitted = set()
    broken = set()
    for row in db.execute(
        text(MEDIA_TARGET_SQL.removesuffix(" LIMIT 500")), {"id": 0}
    ).mappings():
        target = (row["entity"], str(row["reference"]))
        submitted.add(target)
        quality = image_quality(
            dict(row),
            target_exists=row["target_exists"],
            target_eligible=row["target_eligible"],
            now=now,
        )
        errors = []
        if quality["is_genuine_art"]:
            certified.add(target)
        elif row["http_status"] and (
            row["http_status"] >= 400
            or (
                row["media_type"] and not row["media_type"].lower().startswith("image/")
            )
        ):
            errors.append("BROKEN_IMAGE")
            broken.add(target)
        else:
            errors.append("UNVERIFIED_IMAGE")
        if not row["target_exists"]:
            errors.append("MISSING_FIELD")
        add(
            "asset",
            row["id"],
            row["alt"],
            "MANUAL",
            ":".join(target),
            row["status"],
            row["updated"],
            verified=quality["is_genuine_art"],
            errors=errors,
            duplicate_key=(target, row["role"], row["url"]),
            links=[row["source_url"], row["rights_url"]],
        )
    return certified, submitted, broken


def collect(db):
    """One bounded set of bulk reads. Never send row URLs, raw payloads or contact details to the client."""
    now = datetime.now(UTC)
    qa = fixture_mode()
    stamps, social, sync = _receipts(db, qa)
    checks = {
        r["news_url"]: r
        for r in _rows(
            db,
            """SELECT news_url,last_attempt_at,health
        FROM game_content_sources WHERE last_attempt_at IS NOT NULL ORDER BY last_attempt_at""",
        )
    }
    policies = {
        (r["entity_type"], r["entity_id"]): r
        for r in _rows(db, "SELECT * FROM data_source_policies")
    }
    records = []
    duplicates = defaultdict(list)

    def add(
        kind,
        uid,
        title,
        source,
        origin,
        status,
        updated,
        *,
        verified=False,
        errors=(),
        duplicate_key=None,
        required=(),
        prices=(),
        links=(),
        **extra,
    ):
        issues = set(errors)
        if source is None or source not in ("QA_FIXTURE", "SIMULATED") and not verified:
            issues.add("SOURCE_UNVERIFIED")
        if (
            not title
            or not str(title).strip()
            or any(v is None or not str(v).strip() for v in required)
        ):
            issues.add("MISSING_FIELD")
        if any(not valid_price(value) for value in prices):
            issues.add("INVALID_PRICE")
        if updated is None:
            issues.add("MISSING_FIELD")
        elif updated < now - timedelta(
            days=1 if origin in ("24term", "24social") else 30
        ):
            issues.add("STALE")
        for url in links:
            if url:
                if issue := link_issue(url, checks.get(url), now):
                    issues.add(issue)
        rule = policies.get((kind, str(uid)), {})
        row = dict(
            entity_type=kind,
            entity_id=str(uid),
            title=title or "",
            source_type=source,
            origin=origin,
            status=status,
            updated_at=updated,
            verified=bool(verified),
            issues=sorted(issues),
            policy=rule.get("policy", "PROVIDER")
            if kind in ("game", "package") and source == "LIVE_API"
            else None,
            version=rule.get("version", 0),
        )
        row.update(extra)
        if title and status not in ("archived", "converted", "unavailable", "disabled"):
            key = duplicate_key or " ".join(title.split()).casefold()
            duplicates[kind, key].append(row)
        records.append(row)

    certified, submitted, broken = _image_coverage(db, add, now)

    def imagery(kind, uid, url=None):
        key = kind, str(uid)
        if key in certified:
            return []
        if key in broken:
            return ["BROKEN_IMAGE"]
        if key in submitted or url:
            return ["UNVERIFIED_IMAGE"]
        return ["MISSING_IMAGE"]

    games = {}
    for r in _rows(
        db,
        "SELECT id,name,source,provider_id,checked,available,code,image_url FROM game_products ORDER BY id",
    ):
        ok = (
            r["source"] == "live"
            and r["provider_id"] == "24term"
            and r["checked"] in stamps
            and (not r["available"] or r["checked"] == sync[0]["last_success"])
        )
        source = (
            "LIVE_API"
            if ok
            else (
                "QA_FIXTURE" if r["source"] == "mock" or synthetic(r["code"]) else None
            )
        )
        games[r["id"]] = source
        add(
            "game",
            r["id"],
            r["name"],
            source,
            "24term" if r["source"] == "live" else "fixture",
            "available" if r["available"] else "unavailable",
            r["checked"],
            verified=ok,
            required=[r["code"]],
            errors=imagery("game", r["id"], r["image_url"]),
        )
    for r in _rows(
        db,
        "SELECT id,name,game_id,external_id,cost,retail,published,available,checked FROM game_packages ORDER BY id",
    ):
        source = games.get(r["game_id"])
        if source == "LIVE_API" and (
            r["checked"] not in stamps
            or (r["available"] and r["checked"] != sync[0]["last_success"])
        ):
            source = None
        add(
            "package",
            r["id"],
            r["name"],
            source,
            "fixture" if source == "QA_FIXTURE" else "24term",
            "unavailable"
            if not r["available"]
            else ("published" if r["published"] else "draft"),
            r["checked"],
            verified=source == "LIVE_API",
            required=[r["external_id"]],
            prices=[r["cost"], r["retail"]],
            game_id=r["game_id"],
            duplicate_key=(r["game_id"], r["name"].casefold()),
        )
    for r in _rows(
        db,
        """SELECT external_id, d.name,d.payload,d.imported,d.available,d.category,d.review_status,
            c.is_fixture,c.price,c.state FROM provider_drafts d FULL JOIN social_catalog c USING(external_id)
            ORDER BY external_id""",
    ):
        stamp = (
            social.get((r["external_id"], social_hash(r["payload"])))
            if r["payload"]
            else None
        )
        if r["available"] and (
            stamp != sync[1]["last_success"]
            or _object(r["payload"]).get("service") != r["external_id"]
        ):
            stamp = None
        src = (
            "LIVE_API"
            if stamp
            else (
                "QA_FIXTURE" if r["is_fixture"] or synthetic(r["external_id"]) else None
            )
        )
        add(
            "social_service",
            r["external_id"],
            r["name"],
            src,
            "24social",
            "unavailable" if not r["available"] else r["state"] or r["review_status"],
            stamp or r["imported"],
            verified=bool(stamp),
            required=[r["category"], r["payload"]],
            prices=[_object(r["payload"]).get("rate")]
            + ([r["price"]] if r["state"] else []),
        )
    for kind, query in (
        (
            "article",
            """SELECT slug AS id,title,state,content_origin,publication_verified,source_url,
                      publish_at AS updated,body AS required FROM market_articles""",
        ),
        (
            "product",
            """SELECT id,name AS title,state,content_origin,publication_verified,price,
                      updated,sku AS required FROM shop_products""",
        ),
        (
            "studio",
            """SELECT id,title,status AS state,content_origin,rights_verified AS publication_verified,
                     source_url,updated_at AS updated,source_owner AS required,data_source,source_evidence
                     FROM studio_items""",
        ),
    ):
        for r in _rows(db, query + " ORDER BY id"):
            source = r.get("data_source") or (
                "MANUAL" if r["content_origin"] == "admin" else None
            )
            if source != "SIMULATED" and (
                r["content_origin"] == "test"
                or synthetic(r["title"], r["id"], r["required"])
            ):
                source = "QA_FIXTURE"
            checked = (
                source in ("MANUAL", "VERIFIED_IMPORT") and r["publication_verified"]
            )
            if source == "VERIFIED_IMPORT":
                checked = checked and manual_reference(r["source_evidence"] or "")
            add(
                kind,
                r["id"],
                r["title"],
                source,
                "studio" if kind == "studio" else r["content_origin"],
                r["state"],
                r["updated"],
                verified=checked,
                required=[r["required"]],
                links=[r.get("source_url")],
                prices=[r["price"]] if kind == "product" else [],
                errors=imagery(kind, r["id"]) if kind != "studio" else [],
            )
    for kind, query in (
        (
            "game_account",
            """SELECT id,title,price_minor,state,reviewed_by,updated,image_url,ownership_verified_at,
                                game_policy_verified_at FROM game_account_listings""",
        ),
        (
            "affiliate",
            """SELECT id,type,title,price_minor,state,reviewed_by,updated,image_url,source_url,destination_url,
                      feed_id,provider_product_id FROM affiliate_offers""",
        ),
    ):
        for r in _rows(db, query + " ORDER BY id"):
            category = "affiliate_" + r["type"] if kind == "affiliate" else kind
            reviewed = r["reviewed_by"] is not None and r["state"] == "published"
            if kind == "affiliate":
                reviewed = reviewed and all(
                    manual_reference(r[k] or "")
                    for k in ("source_url", "destination_url")
                )
            else:
                reviewed = reviewed and bool(
                    r["ownership_verified_at"] and r["game_policy_verified_at"]
                )
            src = "MANUAL"
            if r.get("feed_id"):
                src = (
                    "VERIFIED_IMPORT"
                    if reviewed and r.get("provider_product_id")
                    else None
                )
            if synthetic(r["title"], r.get("source_url"), r.get("provider_product_id")):
                src = "QA_FIXTURE"
            add(
                category,
                r["id"],
                r["title"],
                src,
                "feed" if r.get("feed_id") else "admin",
                r["state"],
                r["updated"],
                verified=reviewed and src in ("MANUAL", "VERIFIED_IMPORT"),
                prices=[r["price_minor"]],
                links=[r.get("source_url"), r.get("destination_url")],
                errors=imagery(category, r["id"], r["image_url"]),
            )
    samples = editorial_samples(db, include_inactive=True)
    for kind in sorted(SAMPLE_MARKETS):
        samples.extend(group_samples(db, kind))
    for r in samples:
        market = r["entity_type"] in SAMPLE_MARKETS
        add(
            r["entity_type"],
            r["id"],
            r["title"],
            "SIMULATED",
            "admin" if r["version"] else "examples",
            r["state"],
            r["updated_at"] if r["version"] else None,
            required=[r.get("description")],
            prices=[r.get("price_minor")] if market else [],
            version=r["version"],
            game_id=r.get("game_id"),
            price_minor=r.get("price_minor"),
            description=r.get("description"),
            converted_id=r.get("converted_id"),
        )
    for group in duplicates.values():
        if len(group) > 1:
            for row in group:
                row["issues"].append("DUPLICATE")
    counts = Counter(r["source_type"] for r in records)
    by_issue = Counter(k for r in records for k in r["issues"])
    summary = dict(
        total=len(records),
        real=sum(
            r["verified"] and (not qa or r["source_type"] == "LIVE_API")
            for r in records
        ),
        simulated=counts["SIMULATED"],
        unverified=by_issue["SOURCE_UNVERIFIED"],
        incomplete=sum(bool(r["issues"]) for r in records),
        by_source={s: counts[s] for s in SOURCES},
        unresolved=counts[None],
        by_entity=dict(Counter(r["entity_type"] for r in records)),
        by_issue=dict(by_issue),
        environment="QA" if qa else "storefront",
        active_live=sum(
            r["source_type"] == "LIVE_API" and r["status"] != "unavailable"
            for r in records
        ),
        verified_art_targets=dict(Counter(k for k, _ in certified)),
    )
    imports = [
        dict(
            origin="sqlite",
            outcome="imported",
            created_at=r["imported_at"],
            received=None,
        )
        for r in _rows(
            db,
            "SELECT imported_at FROM sqlite_imports ORDER BY imported_at DESC LIMIT 20",
        )
    ]
    imports.extend(
        dict(r)
        for r in _rows(
            db,
            """SELECT 'affiliate' AS origin,outcome,created_at,received
        FROM affiliate_feed_runs ORDER BY created_at DESC LIMIT 20""",
        )
    )
    return dict(
        items=records,
        summary=summary,
        sync=sync,
        imports=imports,
        entity_types=sorted(summary["by_entity"]),
        issue_types=list(ISSUES),
        statuses=sorted({r["status"] for r in records if r["status"]}),
    )
