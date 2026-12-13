"""Deterministic provenance and association checks for stored image metadata.

This deliberately does not fetch URLs. Reachability and reuse rights are separate facts.
"""
import re
from datetime import UTC, datetime

from app.game_content import asset_url, asset_usage_allowed, manual_reference

_INITIALS = re.compile(r'^[\W_]*[A-Za-z0-9]{1,4}[\W_]*$')

# Storefront game and package queries refer to media_assets as `a`.
COMMERCIAL_MEDIA_PREDICATE = """a.status='approved' AND a.usage_scope='commercial'
    AND (a.rights_expires_at IS NULL OR a.rights_expires_at>CURRENT_TIMESTAMP)"""


def image_quality(asset: dict, *, target_exists: bool, target_eligible: bool,
                  now: datetime | None = None) -> dict:
    """Return evidence-backed image classification; never count initials/placeholders as art."""
    now = now or datetime.now(UTC)
    issues = []
    if not target_exists:
        issues.append('missing_target')
    elif not target_eligible:
        issues.append('target_not_public_catalog')
    if not asset_url(asset.get('url')):
        issues.append('unapproved_image_host')
    if not manual_reference(asset.get('source_url')):
        issues.append('invalid_source_url')
    if not manual_reference(asset.get('rights_url')):
        issues.append('rights_evidence_url_missing')
    alt = (asset.get('alt') or '').strip()
    if len(alt) < 3 or _INITIALS.fullmatch(alt):
        issues.append('alt_is_not_descriptive')
    if asset.get('provenance') not in ('official', 'owner'):
        issues.append('provenance_unverified')
    if len((asset.get('owner_name') or '').strip()) < 2:
        issues.append('owner_missing')
    if len((asset.get('license_note') or '').strip()) < 10:
        issues.append('license_evidence_missing')
    scope = asset.get('usage_scope')
    if not asset_usage_allowed(asset.get('entity'), scope):
        issues.append('usage_scope_mismatch' if scope == 'editorial' else 'usage_scope_unverified')
    checked = asset.get('rights_checked_at')
    if isinstance(checked, str):
        try:
            checked = datetime.fromisoformat(checked.replace('Z', '+00:00'))
        except ValueError:
            checked = None
    if not checked:
        issues.append('rights_not_checked')
    elif checked > now:
        issues.append('rights_checked_in_future')
    expires = asset.get('rights_expires_at')
    if isinstance(expires, str):
        try:
            expires = datetime.fromisoformat(expires.replace('Z', '+00:00'))
        except ValueError:
            expires = now
    if expires and expires <= now:
        issues.append('rights_expired')
    if asset.get('status') != 'approved' or not asset.get('reviewed_by'):
        issues.append('asset_not_reviewed')
    health_at = asset.get('health_checked_at')
    if isinstance(health_at, str):
        try:
            health_at = datetime.fromisoformat(health_at.replace('Z', '+00:00'))
        except ValueError:
            health_at = None
    if not health_at or not asset.get('http_status') or not 200 <= asset['http_status'] < 300:
        issues.append('image_health_unverified')
    elif not 0 <= (now - health_at).total_seconds() <= 604800:
        issues.append('image_health_stale')
    if not (asset.get('media_type') or '').lower().startswith('image/'):
        issues.append('not_image_content_type')
    return {'is_genuine_art': not issues, 'issues': issues}


MEDIA_TARGET_SQL = """SELECT a.*,
    CASE
      WHEN a.entity='game' THEN EXISTS(SELECT 1 FROM game_products g WHERE g.id::text=a.reference)
      WHEN a.entity='package' THEN EXISTS(SELECT 1 FROM game_packages p WHERE p.id::text=a.reference)
      WHEN a.entity='product' THEN EXISTS(SELECT 1 FROM shop_products p WHERE p.id::text=a.reference)
      WHEN a.entity IN ('article','promotion') THEN EXISTS(SELECT 1 FROM market_articles m WHERE m.slug=a.reference)
      ELSE false END AS target_exists,
    CASE
      WHEN a.entity='game' THEN EXISTS(SELECT 1 FROM game_products g WHERE g.id::text=a.reference AND g.source='live' AND g.available=1)
      WHEN a.entity='package' THEN EXISTS(SELECT 1 FROM game_packages p JOIN game_products g ON g.id=p.game_id
        WHERE p.id::text=a.reference AND p.available=1 AND p.published=1 AND g.source='live' AND g.available=1)
      WHEN a.entity='product' THEN EXISTS(SELECT 1 FROM shop_products p WHERE p.id::text=a.reference AND p.state='published' AND p.content_origin='admin' AND p.publication_verified)
      WHEN a.entity IN ('article','promotion') THEN EXISTS(SELECT 1 FROM market_articles m WHERE m.slug=a.reference
        AND m.state IN ('published','scheduled') AND m.content_origin='admin' AND m.publication_verified AND m.publish_at<=now())
      ELSE false END AS target_eligible,
    CASE
      WHEN a.entity='game' THEN (SELECT g.name FROM game_products g WHERE g.id::text=a.reference)
      WHEN a.entity='package' THEN (SELECT p.name FROM game_packages p WHERE p.id::text=a.reference)
      WHEN a.entity='product' THEN (SELECT p.name FROM shop_products p WHERE p.id::text=a.reference)
      WHEN a.entity IN ('article','promotion') THEN (SELECT m.title FROM market_articles m WHERE m.slug=a.reference)
      ELSE NULL END AS target_name
    FROM media_assets a WHERE (:id=0 OR a.id=:id) ORDER BY a.id DESC LIMIT 500"""
