"""One-way host import of validated catalogs. The QA server never receives keys or balances."""

import json
import os
import re
from contextlib import contextmanager
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from time import monotonic

from app.database.connection import build_engine
from app.database.legacy_contract import DomainConnection

import game_topup
import provider_sync
import server
import term24
from scripts.qa_runtime import inspect_database, verify_database, verify_launcher

ROOT = Path(__file__).resolve().parents[1]


def safe_failure_receipt(provider, error):
    """Return a bounded failure code and secret-free DB receipt fields."""
    if provider == "24term":
        if isinstance(error, term24.ProviderError):
            code = error.code
        elif isinstance(error, ValueError):
            code = "INVALID_SNAPSHOT"
        else:
            code = "SYNC_FAILED"
        return (code if re.fullmatch(r"[A-Z0-9_]{1,48}", str(code)) else "SYNC_FAILED", None)
    status = error.code if isinstance(error, server.ApiError) and isinstance(error.code, int) else None
    return "read_failed", json.dumps({
        "origin": "qa-host-read", "http_status": status,
        "error_class": type(error).__name__ if type(error).__name__.isidentifier() else "Exception",
    })


def record_host_failure(provider, error, started):
    """Store only sanitized host-read failure metadata on the isolated QA DB."""
    verify_launcher()
    verify_database()
    engine = build_engine()
    try:
        inspect_database(engine)
        with engine.begin() as connection:
            db = DomainConnection(connection)
            outcome, summary = safe_failure_receipt(provider, error)
            if provider == "24term":
                game_topup.record_sync(db, "qa-host-read", outcome, started)
            else:
                db.execute("INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services',?,?)",
                           (outcome, summary))
    finally:
        engine.dispose()


def complete_social(snapshot):
    complete, _failure_code = provider_sync.snapshot_completeness(snapshot)
    return complete


def social_fingerprints(services):
    return provider_sync.source_fingerprints(services)


def reviewed_games(games, previously_offered=()):
    offered = {g["code"] for g in games if g["packages"]}
    return (
        bool(games)
        and len({g["code"] for g in games}) == len(games)
        and bool(offered)
        and offered.issuperset(previously_offered)
        and all(Decimal(p["cost"]) > 0 for g in games for p in g["packages"])
    )


@contextmanager
def read_scope(provider):
    settings = {"SOCIALONE_V4_HTTPX": "1", "SOCIALONE_24TERM_LIVE_ORDER_ENABLED": "0"}
    if provider == "24term":
        settings.update(
            SOCIALONE_24TERM_ENABLED="1",
            SOCIALONE_24TERM_API_KEY_FILE=str(ROOT / "apikey-24term.md"),
        )
    elif provider == "24social":
        settings.update(
            SOCIAL_API_ENABLED="1", SOCIAL_API_KEY_FILE=str(ROOT / "aptkey-24Social.md")
        )
    else:
        raise ValueError("Unknown provider")
    previous = {k: os.environ.get(k) for k in settings}
    try:
        os.environ.update(settings)
        yield
    finally:
        for k, value in previous.items():
            if value is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = value


def import_catalog(provider):
    origin = verify_launcher()
    verify_database()
    start = monotonic()
    try:
        with read_scope(provider):
            if provider == "24term":
                games = term24.Term24ReadOnly().catalog()
                if not reviewed_games(games):
                    raise ValueError("Incomplete game catalog")
            else:
                social = server.provider_read("services")
                if not complete_social(social):
                    raise ValueError("Incomplete social catalog")
    except Exception as error:
        record_host_failure(provider, error, start)
        raise
    if origin != verify_launcher():
        raise RuntimeError("QA identity changed")
    verify_database()
    engine = build_engine()
    try:
        inspect_database(engine)
        with engine.begin() as connection:
            db = DomainConnection(connection)
            db.execute("BEGIN IMMEDIATE")
            if provider == "24term":
                # An empty detail for a game previously carrying packages cannot
                # retire the last verified snapshot until availability is confirmed.
                previous = {
                    row[0]
                    for row in db.execute("""SELECT DISTINCT g.code FROM game_products g
                    JOIN game_packages p ON p.game_id=g.id WHERE g.source='live' AND g.provider_id='24term'
                    AND g.available=1 AND p.available=1 AND g.checked=(SELECT created FROM game_sync_log
                    WHERE action='qa-host-read' AND outcome='ok' ORDER BY id DESC LIMIT 1)""")
                }
                if not reviewed_games(games, previous):
                    raise ValueError("Previously offered game missing or empty")
                receipt = game_topup.sync_games(db, games)
                game_topup.record_sync(
                    db,
                    "qa-host-read",
                    "ok",
                    start,
                    receipt["games"],
                    receipt["packages"],
                )
                receipt.update(
                    image_references=sum(bool(g["image"]) for g in games),
                    products_with_packages=sum(bool(g["packages"]) for g in games),
                )
            else:
                changes = {}
                receipt = provider_sync.sync_catalog(db, social, rate_changes=changes)
                receipt.update(
                    categories=len({r.get("category") for r in social["services"]}),
                    explicit_thb_units=sum(
                        r.get("currency") == "THB" and bool(r.get("rate_unit"))
                        for r in social["services"]
                    ),
                )
                db.execute(
                    "INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services','ok',?)",
                    (
                        json.dumps(
                            {
                                **receipt,
                                "origin": "qa-host-read",
                                "rate_changes": changes,
                                "source_hashes": social_fingerprints(
                                    social["services"]
                                ),
                            }
                        ),
                    ),
                )
        return receipt
    except Exception as error:
        record_host_failure(provider, error, start)
        raise
    finally:
        engine.dispose()


def main():
    ok = True
    for provider in ("24social", "24term"):
        result = {"provider": provider, "target": "18015", "mode": "LIVE_READ_ONLY"}
        try:
            result.update(import_catalog(provider), imported=True)
        except Exception as exc:  # noqa: BLE001 - record only a sanitized provider failure and continue
            ok = False
            failure_code, _ = safe_failure_receipt(provider, exc)
            result.update(imported=False, error=type(exc).__name__, failure_code=failure_code)
        print(json.dumps({**result, "at": datetime.now(UTC).isoformat()}), flush=True)
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
