"""Shared public eligibility predicates for marketplace presentation overrides."""

from sqlalchemy import text

ENTITY_TYPES = frozenset({
    'game', 'package', 'social_service', 'product', 'game_account',
    'affiliate_gear', 'affiliate_membership',
})


def visibility_predicate(entity_type: str, reference_sql: str) -> str:
    """Return a safe SQL predicate. entity_type must be a source constant."""
    if entity_type not in ENTITY_TYPES:
        raise ValueError('unsupported marketplace entity')
    return f"NOT EXISTS (SELECT 1 FROM market_merchandising mm WHERE mm.entity_type='{entity_type}' AND mm.entity_id=({reference_sql})::text AND (NOT mm.visible OR (mm.visible_from IS NOT NULL AND mm.visible_from>now())))"


def is_visible(db, entity_type: str, entity_id: object) -> bool:
    if entity_type not in ENTITY_TYPES:
        raise ValueError('unsupported marketplace entity')
    return bool(db.execute(
        text("SELECT NOT EXISTS (SELECT 1 FROM market_merchandising WHERE entity_type=:kind AND entity_id=:id AND (NOT visible OR (visible_from IS NOT NULL AND visible_from>now())))"),
        {'kind': entity_type, 'id': str(entity_id)},
    ).scalar_one())


def require_visible(db, entity_type: str, entity_id: object) -> None:
    from fastapi import HTTPException
    if not is_visible(db, entity_type, entity_id):
        raise HTTPException(404, 'ไม่พบรายการที่เปิดให้บริการ')
