"""Import owner-authorized preview art locally. Never mark it approved or change live product data."""
import hashlib
import json
from pathlib import Path

from app.database.connection import build_engine
from app.qa_game_media import NOTE, PREFIX, ROOT, source_for, variant_names
from sqlalchemy import text

from scripts.qa_runtime import inspect_database, verify_launcher

REPORTS = Path(__file__).resolve().parents[1] / "reports/private/game-images"


def prepare():
    catalog = json.loads((REPORTS / "a02-v1-live-catalog.json").read_text("utf8"))["games"]
    assets = json.loads((REPORTS / "resized.json").read_text("utf8"))
    by_code = {}
    for asset in assets:
        variants = asset["variants"]
        name = variants[-1]["name"]
        if (not name.startswith(asset["original_sha256"] + "-")
                or variant_names(name) != [v["name"] for v in variants]
                or not source_for(asset["api_url"]) or source_for(asset["api_url"]) != asset["source_url"]):
            raise ValueError("Invalid provider mapping")
        for v in variants:
            file = ROOT / v["name"]
            if file.is_symlink() or hashlib.sha256(file.read_bytes()).hexdigest() != v["sha256"]:
                raise ValueError("Variant does not match recorded hash")
        for code in asset["product_codes"]:
            if code in by_code:
                raise ValueError("Ambiguous artwork")
            by_code[code] = asset
    engine = build_engine()
    verify_launcher()
    inspect_database(engine)
    receipt = []
    with engine.begin() as db:
        rows = db.execute(text("""SELECT id,code,name,image_url FROM game_products WHERE provider_id='24term'
            AND source='live' AND available=1 AND checked=(SELECT created FROM game_sync_log
            WHERE action='qa-host-read' AND outcome='ok' ORDER BY id DESC LIMIT 1)""")).mappings()
        products = {row["code"]: row for row in rows}
        # Withdraw only this importer's known mismatched FC Online M image.
        db.execute(text("""UPDATE media_assets a SET status='disabled',updated=now()
            FROM game_products g WHERE a.reference=g.id::text AND g.provider_id='24term' AND g.code='FIFA-M'
            AND a.entity='game' AND a.role='cover' AND a.status='pending' AND a.license_note=:note
            AND a.url=:url"""), {"note": NOTE, "url": PREFIX + "0632f116f998e05feec7b1047a933d4bfd92f7af5a683ac41b5662e7db4e1d50-180.webp"})
        for game in catalog:
            code = game["product_code"]
            if code == "FIFA-M":
                print("FIFA-M held for identity review")
                continue
            product = products.get(code)
            asset = by_code.get(code)
            if (not product or not asset or product["name"] != game["title"]
                    or product["image_url"] != game["image_source"] or game["image_source"] != asset["api_url"]):
                print("Unmatched", code, bool(product), bool(asset), product and product["name"] == game["title"],
                      product and product["image_url"] == game["image_source"])
                continue
            params = {"reference": str(product["id"]), "alt": product["name"], "source": asset["source_url"],
                      "url": PREFIX + asset["variants"][-1]["name"], "note": NOTE}
            db.execute(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,license_note,
                status,owner_name,provenance,usage_scope)
                VALUES ('game',:reference,'cover',:url,:alt,:source,:note,'pending','24term','official','unverified')
                ON CONFLICT (entity,reference,role,url) DO NOTHING"""), params)
            recorded = db.execute(text("""SELECT id FROM media_assets WHERE entity='game' AND reference=:reference
                AND role='cover' AND url=:url AND source_url=:source AND license_note=:note
                AND status='pending' AND usage_scope='unverified'"""), params).scalar_one()
            receipt.append({**params, "asset_id": recorded, "game_id": product["id"], "product_code": code,
                            "image_type": "cover", "sha256": asset["original_sha256"], "status": "pending"})
    (REPORTS / "preview-db.json").write_text(json.dumps(receipt, ensure_ascii=False, indent=2), "utf8")
    print("QA-only pending media linked:", len(receipt), "of", len(catalog))


if __name__ == "__main__":
    prepare()
