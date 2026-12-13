"""Private QA artwork only. Nothing here approves assets for the storefront."""
import re
from pathlib import Path

from sqlalchemy import text

from app.publication import native_preview

ROOT = Path(__file__).resolve().parents[2] / "data" / "qa-game-media"
PREFIX = "/v4/assets/game-media/"
NOTE = "QA only | Owner confirmed storage and resizing 2026-12-12 | provider document pending"
NAME = re.compile(r"([0-9a-f]{64})-([1-9][0-9]{0,2})\.webp")
CDN = re.compile(r"https://cdn\.24term\.in\.th/(?:24term/)?game-image/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:webp|png|jpe?g))")


def source_for(url):
    match = CDN.fullmatch(url or "")
    return "https://cdn.24term.in.th/24term/game-image/" + match[1] if match else None


def media_path(name):
    match = NAME.fullmatch(name)
    return ROOT / name if match and int(match[2]) <= 960 else None


def variant_names(name):
    match = NAME.fullmatch(name)
    if not match or not media_path(name):
        return []
    return [f"{match[1]}-{size}.webp" for size in (160, 320, 640) if size < int(match[2])] + [name]


def preview_covers(db, request, games):
    """Select only the locally prepared, exact product match in the isolated browser preview."""
    if not games or not native_preview(request):
        return
    targets = {game["id"]: game for game in games if not game.get("image")}
    if not targets:
        return
    rows = db.execute(text("""
        SELECT g.id, g.image_url, a.url, a.source_url, a.alt
        FROM game_products g JOIN media_assets a ON a.reference=g.id::text
        WHERE g.id=ANY(:ids) AND g.provider_id='24term' AND g.available=1 AND g.source='live'
        AND a.entity='game' AND a.role='cover' AND a.status='pending' AND a.license_note=:note
        AND a.usage_scope='unverified' AND (a.rights_expires_at IS NULL OR a.rights_expires_at>now())
        ORDER BY a.id DESC"""), {"ids": list(targets), "note": NOTE}).mappings()
    for row in rows:
        game = targets.get(row["id"])
        if not game or not row["url"].startswith(PREFIX) or source_for(row["image_url"]) != row["source_url"]:
            continue
        names = variant_names(row["url"][len(PREFIX):])
        if names and all((ROOT / name).is_file() for name in names):
            game.update(image=row["url"], image_alt=row["alt"], image_credit="24term", image_preview=True)
            del targets[row["id"]]
