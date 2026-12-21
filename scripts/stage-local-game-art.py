"""Stage reviewed game images for the loopback frontend build."""

import argparse
import csv
import hashlib
import json
import re
import shutil
import unicodedata
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

ROLES = ("cover", "logo", "banner", "currency")
IMAGE_NAME = re.compile(r"[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g|avif)")


def title_key(name):
    return unicodedata.normalize("NFKC", name).strip().lower()


def region_from_title(name):
    if re.search(r"\((?:TH|ไทย)\)", name, re.IGNORECASE):
        return "TH"
    if re.search(r"\(Global\)", name, re.IGNORECASE):
        return "Global"
    return "unspecified"


def https_url(value):
    url = urlsplit(value)
    return url.scheme == "https" and bool(url.hostname) and not url.username and not url.password


def load_assets(source):
    entries = json.loads((source / "manifest.json").read_text(encoding="utf-8-sig"))["assets"]
    by_title = {}
    for entry in entries:
        file = entry["file"]
        role = entry["role"]
        if (entry["localReview"] is not True or entry["production"] is not False or
                role not in ROLES or not IMAGE_NAME.fullmatch(file) or
                not all(https_url(entry[key]) for key in ("sourceUrl", "permissionUrl")) or
                not entry["permission"].strip() or not entry["credit"].strip()):
            raise ValueError(f"Unreviewed or invalid local asset: {file}")
        if "licenseUrl" in entry and not https_url(entry["licenseUrl"]):
            raise ValueError(f"Invalid license link: {file}")
        digest = hashlib.sha256((source / file).read_bytes()).hexdigest()
        if digest != entry["sha256"]:
            raise ValueError(f"Local asset digest differs: {file}")
        current = by_title.setdefault(title_key(entry["title"]), {})
        if role in current:
            raise ValueError(f"Duplicate role {role} for {entry['title']}")
        current[role] = {key: value for key, value in entry.items() if key not in ("title", "role")}
    return by_title


def stage(source, main_csv, catalog_json, dest, coverage_csv, logos_only=False):
    by_title = load_assets(source)
    visible = {
        int(game["id"]): game["name"]
        for game in json.loads(catalog_json.read_text(encoding="utf-8-sig"))
        if game["source"] == "live"
    }
    with main_csv.open(encoding="utf-8-sig", newline="") as handle:
        offers = [row for row in csv.DictReader(handle) if row["source"] == "live" and row["available"] == "1"]
    identities = {int(row["id"]): row["name"] for row in offers}
    if any(identities.get(game_id) != title for game_id, title in visible.items()):
        raise ValueError("The public catalogue identity differs from the Main product snapshot")
    if not by_title.keys() <= {title_key(name) for name in identities.values()}:
        raise ValueError("Artwork manifest includes a title outside the live 24term snapshot")
    dest.mkdir(parents=True, exist_ok=True)
    manifest = []
    credits = {}
    coverage = []
    for offer in offers:
        name = offer["name"]
        game_id = int(offer["id"])
        assets = by_title.get(title_key(name), {})
        if logos_only:
            assets = {"logo": assets["logo"]} if "logo" in assets else {}
        region = region_from_title(name)
        if game_id in visible and assets:
            manifest.append(dict(id=game_id, name=name, productCode=offer["product_code"], region=region, assets=assets))
            for role, asset in assets.items():
                credits[asset["file"]] = (name, role, asset)
        coverage.append(dict(
            game_id=game_id, product_code=offer["product_code"], name=name, region=region,
            published_in_catalog=game_id in visible,
            provider_image=offer["image_url"], production_publication="unchanged",
            **{role: assets.get(role, {}).get("file", "") if game_id in visible else "" for role in ROLES},
        ))
    for filename in credits:
        shutil.copyfile(source / filename, dest / filename)
    (dest / "manifest.json").write_text(json.dumps({"games": manifest}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with coverage_csv.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, list(coverage[0]))
        writer.writeheader()
        writer.writerows(coverage)
    write_credits(dest / "credits.html", credits.values())
    print(f"Local art: {len(credits)} files for {len(manifest)}/{len(visible)} visible game listings; {len(offers)} live offers recorded.")


def write_credits(path, records):
    lines = [
        '<!doctype html><html lang="en"><meta charset="utf-8">',
        '<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">',
        '<title>SocialOne game art credits</title><main><h1>Game art credits · ที่มาภาพเกม</h1>',
        '<p>These assets are shown on the loopback design review. Game names and marks identify their titles.</p>',
        '<ul>',
    ]
    for name, role, asset in records:
        credit = f"{name} ({role}) · {asset['credit']}"
        if asset.get("sourceTitle"):
            credit += f" · {asset['sourceTitle']}"
        license_url = asset.get("licenseUrl", asset["permissionUrl"])
        links = f'<a href="{escape(asset["sourceUrl"], quote=True)}">Source</a> · <a href="{escape(license_url, quote=True)}">License</a>'
        if license_url != asset["permissionUrl"]:
            links += f' · <a href="{escape(asset["permissionUrl"], quote=True)}">File record</a>'
        changes = escape(asset.get("changes", ""))
        lines.append(f"<li><strong>{escape(credit)}</strong><br>{links}<br>{escape(asset['permission'])}<br>{changes}</li>")
    lines.append("</ul></main></html>")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("source", "main_csv", "catalog_json", "dest", "coverage_csv"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--logos-only", action="store_true", help="Stage only the official game logo role.")
    stage(**vars(parser.parse_args()))
