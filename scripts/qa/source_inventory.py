"""Read only source census on the verified PostgreSQL rehearsal. No payloads or credentials."""

import argparse
import json
import re
from pathlib import Path

from sqlalchemy import text

from app.database.connection import build_engine
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

TABLES = """game_products game_packages game_price_history provider_drafts social_catalog social_offers
shop_products game_account_listings affiliate_offers affiliate_feed_runs game_sync_log provider_sync_log
media_assets market_articles studio_items promotions sqlite_imports market_merchandising import_runs
social_catalog_prices social_offer_history publication_quarantine asset_health data_samples data_source_events""".split()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-id", required=True)
    run = parser.parse_args().run_id
    if (
        not __debug__
        or not re.fullmatch("source-[a-z0-9-]{1,51}", run)
        or ORIGIN != "http://127.0.0.1:18015"
    ):
        raise RuntimeError("QA only")
    before = verify_launcher()
    engine = build_engine()
    assert (
        before["fixtures"]
        and not before["payment_enabled"]
        and not before["provider_enabled"]
    )
    assert all(before[k] == v for k, v in inspect_database(engine).items())
    d = Path("reports/private") / run
    d.mkdir(exist_ok=False)
    with engine.connect() as db:
        db.exec_driver_sql("SET TRANSACTION READ ONLY")
        rows = db.execute(
            text("""SELECT table_name,column_name,data_type FROM information_schema.columns
            WHERE table_schema='public' ORDER BY table_name,ordinal_position""")
        ).all()
        schema = {}
        for name, column, kind in rows:
            if name in TABLES:
                schema.setdefault(name, {})[column] = kind
        counts = {
            name: db.scalar(text(f"SELECT count(*) FROM {name}"))
            for name in TABLES
            if name in schema
        }
        for name in ("game_sync_log", "provider_sync_log"):
            counts[name + "_history"] = [
                dict(r)
                for r in db.execute(
                    text(f"""SELECT action,outcome,count(*) AS n,
                max(created) AS last_at FROM {name} GROUP BY action,outcome ORDER BY 1,2""")
                ).mappings()
            ]
        counts["profile"] = {}
        for name, projection in {
            "game_products": "source,provider_id,available,EXISTS(SELECT 1 FROM game_sync_log l WHERE l.created=checked AND l.action='qa-host-read' AND outcome='ok')",
            "provider_drafts": "available,review_status",
            "shop_products": "content_origin,state,publication_verified",
            "game_account_listings": "state",
            "affiliate_offers": "type,state,feed_id IS NOT NULL",
            "media_assets": "entity,status,provenance",
            "studio_items": "kind,status,content_origin",
            "market_articles": "category,state,content_origin",
        }.items():
            counts["profile"][name] = [
                list(row)
                for row in db.execute(
                    text(
                        f"SELECT {projection},count(*) FROM {name} GROUP BY {projection} ORDER BY 1,2"
                    )
                )
            ]
        if "data_samples" in schema:
            from app.source_registry import collect

            report = collect(db)
            records = report.pop("items")
            from collections import Counter

            report["breakdown"] = {
                kind: dict(
                    Counter(
                        r["source_type"] or "UNRESOLVED"
                        for r in records
                        if r["entity_type"] == kind
                    )
                )
                for kind in report["entity_types"]
            }
            report["active_confirmed"] = dict(
                Counter(
                    r["entity_type"]
                    for r in records
                    if r["source_type"] == "LIVE_API" and r["status"] != "unavailable"
                )
            )
            report["incomplete"] = dict(
                Counter(r["entity_type"] for r in records if r["issues"])
            )
            from app.qa_game_media import PREFIX, ROOT, source_for, variant_names
            from app.source_media import MEDIA_TARGET_SQL, image_quality
            assets = list(db.execute(text(MEDIA_TARGET_SQL.removesuffix(' LIMIT 500')), {'id':0}).mappings())
            report['image_blockers'] = dict(Counter(issue for r in assets for issue in image_quality(dict(r),
                    target_exists=r['target_exists'], target_eligible=r['target_eligible'])['issues']))
            games = {str(r.id):r.image_url for r in db.execute(text("""SELECT id,image_url FROM game_products
                WHERE available=1 AND source='live' AND checked=(SELECT max(created) FROM game_sync_log
                WHERE action='qa-host-read' AND outcome='ok')"""))}
            previews = set()
            for asset in assets:
                if (asset['entity']=='game' and asset['role']=='cover' and asset['status']=='pending'
                    and asset['reference'] in games and asset['url'].startswith(PREFIX)
                    and source_for(games[asset['reference']])==asset['source_url']):
                    files=variant_names(asset['url'][len(PREFIX):])
                    if files and all((ROOT/name).is_file() for name in files):
                        previews.add(asset['reference'])
            report['preview_only_game_covers'] = len(previews)
            report['game_references'] = len(games)
            report["by_status"] = dict(Counter(r["status"] for r in records))
            (d / "census.json").write_text(
                json.dumps(report, default=str, indent=2), encoding="utf8"
            )
        counts["media_constraints"] = list(
            db.scalars(
                text("""SELECT pg_get_constraintdef(oid) FROM pg_constraint
            WHERE conrelid='media_assets'::regclass AND contype='c'""")
            )
        )
        counts["relevant_tables"] = sorted(
            {
                r[0]
                for r in rows
                if re.search(
                    "import|source|asset|article|promotion|game|catalog|social|provider|sync",
                    r[0],
                )
            }
        )
    engine.dispose()
    assert verify_launcher() == before
    for name, data in [("schema", schema), ("counts", counts), ("verified", before)]:
        (d / (name + ".json")).write_text(
            json.dumps(data, default=str, indent=2), encoding="utf8"
        )
    print({k: v for k, v in counts.items() if isinstance(v, int)})


if __name__ == "__main__":
    main()
