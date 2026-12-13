"""Editorial examples and managed overrides. Never a checkout source."""

from datetime import UTC, datetime
from hashlib import sha256

from sqlalchemy import text

from app.sample_content import SAMPLE_ARTICLE_PREFIX, editorial_examples

EDITORIAL = ("news", "skin", "event", "promotion")


def editorial_id(slug):
    # A stable identifier below the site-managed identity range and JS integer limit.
    return 7_000_000_000_000_000 + int(sha256(slug.encode("utf8")).hexdigest()[:12], 16)


def editorial_samples(db, include_inactive=False):
    now = datetime.now(UTC)
    seeded = {editorial_id(row["slug"]): row for row in editorial_examples(now)}
    managed = {}
    if getattr(getattr(db, "dialect", None), "name", None) == "postgresql":
        managed = {
            row["id"]: dict(row)
            for row in db.execute(
                text("""SELECT id,entity_type,title,description,
            state,version,converted_id,updated_at FROM data_samples WHERE entity_type=ANY(:kinds)
            ORDER BY updated_at DESC,id DESC"""),
                {"kinds": list(EDITORIAL)},
            ).mappings()
        }
    output = []
    for key in dict.fromkeys([*managed, *seeded]):
        original = seeded.get(key)
        patch = managed.get(key)
        if patch and not include_inactive and patch["state"] != "active":
            continue
        if original is None:
            original = dict(
                slug=SAMPLE_ARTICLE_PREFIX + "managed-" + str(key),
                category=patch["entity_type"],
                game="",
                region="TH",
                source_url=None,
                verified=False,
                is_sample=True,
                starts_at=None,
                ends_at=None,
                image=None,
                image_alt=None,
                image_credit=None,
                release_date=None,
                sale_end_date=None,
                game_id=None,
                character_name=None,
                skin_name=None,
                assets=[],
                availability="unverified",
            )
        item = dict(original)
        if patch:
            item.update(
                _managed=True,
                title=patch["title"],
                body=patch["description"],
                summary=patch["description"][:500],
                publish_at=patch["updated_at"],
            )
        if include_inactive:
            item.update(
                id=key,
                entity_type=item["category"],
                description=item["body"],
                state="active",
                version=0,
                converted_id=None,
                updated_at=None,
                price_minor=None,
            )
            if patch:
                item.update(patch)
        output.append(item)
    return output
