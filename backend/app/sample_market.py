"""Read-only merge of explicitly labeled market samples and their admin lifecycle rows.

Samples never become fulfillment records. The real marketplace tables remain the source
of truth for purchasable and contact-enabled listings.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import text
from sqlalchemy.engine import Connection

SAMPLE_MARKETS = frozenset({'game_account', 'affiliate_gear', 'affiliate_membership'})
SAMPLE_STATES = frozenset({'active', 'archived', 'converted'})
_CODE_SAMPLE_TIMESTAMP = datetime(2026, 12, 12, tzinfo=timezone.utc)
_NO_FILTERS = {
    'game_id': None, 'currency': None, 'rank': None, 'min_price_minor': None,
    'max_price_minor': None, 'min_level': None, 'max_level': None,
    'min_skin_count': None, 'max_skin_count': None, 'q': None, 'offset': 0, 'limit': 1000,
}


def _code_samples(entity_type: str) -> list[dict[str, Any]]:
    if entity_type == 'game_account':
        from app.sample_accounts import sample_listings
        return sample_listings(_NO_FILTERS, page=1)['items']
    from app.sample_offers import sample_offers
    return sample_offers('gear' if entity_type == 'affiliate_gear' else 'membership')


def _normalized_record(row: dict[str, Any], entity_type: str, *, state: str, version: int,
                       converted_id: str | None, updated_at) -> dict[str, Any]:
    sample = dict(row)
    if updated_at is None:
        source_updated = sample.get('last_updated')
        if isinstance(source_updated, str):
            try:
                updated_at = datetime.fromisoformat(source_updated.replace('Z', '+00:00'))
            except ValueError:
                updated_at = None
        elif isinstance(source_updated, datetime):
            updated_at = source_updated
        if updated_at is None:
            updated_at = _CODE_SAMPLE_TIMESTAMP
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=timezone.utc)
    if entity_type == 'game_account':
        sample.setdefault('game_name', 'ตัวอย่างเกม')
        sample.setdefault('game_code', 'SAMPLE')
        sample.setdefault('currency', 'THB')
        sample.setdefault('category', sample.get('game_name'))
        sample.setdefault('rank', '')
        sample.setdefault('level', 0)
        sample.setdefault('skin_count', 0)
        sample.setdefault('seller_contact_kind', None)
        sample.setdefault('seller_contact_url', None)
        sample.setdefault('published_at', None)
    else:
        market = 'gear' if entity_type == 'affiliate_gear' else 'membership'
        sample.update(type=market, is_sample=True)
        sample.setdefault('category', f'{market}_sample')
        sample.setdefault('brand', None)
        sample.setdefault('merchant', 'SocialOne · ตัวอย่างจำลอง')
        sample.setdefault('currency', 'THB')
        sample.setdefault('region', 'TH')
        sample.setdefault('platforms', [])
        sample.setdefault('specifications', {})
        sample.setdefault('features', [])
        sample.setdefault('provider_name', None)
        sample.setdefault('provider_product_id', None)
        sample.setdefault('source_name', None)
        sample.setdefault('source_url', None)
        sample.setdefault('destination_url', None)
        sample.setdefault('image_url', None)
        sample.setdefault('image_rights_note', None)
        sample.setdefault('image_rights_source_url', None)
        sample.setdefault('image_rights_checked_at', None)
        sample.setdefault('image_rights_expires_at', None)
        sample.setdefault('subscription_period', None)
        sample.setdefault('renewal_terms', None)
        sample.setdefault('cancellation_info', None)
        sample.setdefault('availability', 'unknown')
        sample.setdefault('last_updated', updated_at)
    sample.update({
        'id': int(sample['id']), 'entity_type': entity_type,
        'price_minor': sample.get('price_minor', sample.get('price')),
        'game_id': sample.get('game_id'), 'state': state, 'converted_id': converted_id,
        'version': version, 'updated_at': updated_at,
        'is_sample': True, 'sample_status': 'sample',
        'sample_status_label': 'ตัวอย่างจำลอง · ไม่สามารถซื้อหรือสั่งซื้อได้',
        'can_purchase': False, 'can_contact': False, 'source_kind': 'SIMULATED_SAMPLE',
    })
    sample.pop('price', None)
    return sample


def list_samples(db: Connection, entity_type: str, include_inactive: bool = False) -> list[dict[str, Any]]:
    """Merge code examples and data_samples rows, honoring archive and merchandising overlays.

    The canonical fields are id, entity_type, title, description, price_minor, game_id,
    state, converted_id, version and updated_at. Extra fields retain the storefront
    presentation contract for existing code examples.
    """
    if entity_type not in SAMPLE_MARKETS:
        raise ValueError('unsupported sample market')
    rows = db.execute(text("""SELECT id,entity_type,title,description,price_minor,game_id,state,
            converted_id,version,updated_at
        FROM data_samples WHERE entity_type=:kind ORDER BY id"""), {'kind': entity_type}).mappings()
    managed = {int(row['id']): dict(row) for row in rows if row['state'] in SAMPLE_STATES}
    samples: dict[int, dict[str, Any]] = {}
    for code_row in _code_samples(entity_type):
        sample_id = int(code_row['id'])
        record = managed.pop(sample_id, None)
        state = record['state'] if record else 'active'
        if state != 'active' and not include_inactive:
            continue
        if record:
            code_row.update({key: record[key] for key in ('title', 'description', 'price_minor', 'game_id')})
        samples[sample_id] = _normalized_record(
            code_row, entity_type, state=state, version=int(record['version']) if record else 0,
            converted_id=str(record['converted_id']) if record and record['converted_id'] is not None else None,
            updated_at=record['updated_at'] if record else None,
        )
    for sample_id, record in managed.items():
        if record['state'] != 'active' and not include_inactive:
            continue
        samples[sample_id] = _normalized_record(
            record, entity_type, state=record['state'], version=int(record['version']),
            converted_id=str(record['converted_id']) if record['converted_id'] is not None else None,
            updated_at=record['updated_at'],
        )

    if not samples:
        return []
    ids = [str(sample_id) for sample_id in samples]
    overlays = db.execute(text("""SELECT entity_id,visible,category,sort_order,featured,visible_from
        FROM market_merchandising WHERE entity_type=:kind AND entity_id=ANY(:ids)"""),
        {'kind': entity_type, 'ids': ids}).mappings()
    overlay_by_id = {int(row['entity_id']): row for row in overlays}
    now = datetime.now(timezone.utc)
    result = []
    for sample_id, sample in samples.items():
        overlay = overlay_by_id.get(sample_id)
        visible = True if overlay is None else bool(overlay['visible'])
        visible_from = overlay['visible_from'] if overlay is not None else None
        if not include_inactive and (not visible or (visible_from is not None and visible_from > now)):
            continue
        if overlay is not None:
            sample.update(
                category=overlay['category'] or sample.get('category'),
                sort_order=int(overlay['sort_order']), featured=bool(overlay['featured']),
                visible=visible, visible_from=visible_from,
            )
        else:
            sample.update(sort_order=0, featured=False, visible=visible, visible_from=visible_from)
        result.append(sample)
    return sorted(result, key=lambda item: (item.get('sort_order', 0), not item.get('featured', False), item['id']))


def verified_target(db: Connection, entity_type: str, converted_id: str) -> bool:
    """Return true only when a converted sample points to an eligible real record."""
    if entity_type not in SAMPLE_MARKETS or not converted_id.isdecimal():
        return False
    target_id = int(converted_id)
    if target_id < 1 or target_id > 2**63 - 1:
        return False
    from app.merchandising import is_visible
    from app.site_policy import market_enabled
    if entity_type == 'game_account':
        row = db.execute(text("""SELECT l.*,g.source AS game_source,g.available AS game_available
            FROM game_account_listings l JOIN game_products g ON g.id=l.game_id
            WHERE l.id=:id"""), {'id': target_id}).mappings().first()
        if row is None or row['state'] != 'published' or row['reviewed_by'] is None or row['published_at'] is None:
            return False
        from app.api.v1.game_accounts import _publication_blockers
        return (market_enabled(db, 'accounts') and is_visible(db, entity_type, target_id)
                and row['game_source'] == 'live' and row['game_available'] > 0
                and not _publication_blockers(row))
    market = 'gear' if entity_type == 'affiliate_gear' else 'membership'
    row = db.execute(text("""SELECT * FROM affiliate_offers
        WHERE id=:id AND type=:market AND state='published' AND reviewed_by IS NOT NULL AND published_at IS NOT NULL"""),
        {'id': target_id, 'market': market}).mappings().first()
    if row is None:
        return False
    from app.api.v1.affiliate import (
        _image_rights_publishable,
        allowed_destination,
        allowed_source,
    )
    return (market_enabled(db, market) and is_visible(db, entity_type, target_id)
            and allowed_source(row['source_url']) and allowed_destination(row['destination_url'])
            and (row['image_url'] is None or _image_rights_publishable(row)))
