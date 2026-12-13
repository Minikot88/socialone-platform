from datetime import UTC, datetime

from app.game_content import asset_publishable
from app.source_media import MEDIA_TARGET_SQL, image_quality


def _asset(**overrides):
    return {
        'url': 'https://cdn.24term.in.th/game/cover.webp',
        'source_url': 'https://publisher.com/game',
        'rights_url': 'https://publisher.com/press/media-use',
        'alt': 'Official game cover artwork',
        'provenance': 'official',
        'owner_name': 'Publisher',
        'license_note': 'Publisher media kit permits storefront use',
        'usage_scope': 'commercial',
        'rights_checked_at': datetime(2026, 12, 1, tzinfo=UTC),
        'rights_expires_at': datetime(2027, 12, 1, tzinfo=UTC),
        'status': 'approved',
        'reviewed_by': 4,
        'health_checked_at': datetime(2026, 12, 1, tzinfo=UTC),
        'http_status': 200,
        'media_type': 'image/webp',
        **overrides,
    }


def test_count_only_approved_rights_cleared_art_associated_with_live_target():
    result = image_quality(_asset(health_checked_at=datetime(2026, 12, 10, tzinfo=UTC)), target_exists=True, target_eligible=True,
                           now=datetime(2026, 12, 12, tzinfo=UTC))
    assert result == {'is_genuine_art': True, 'issues': []}


def test_editorial_scope_counts_only_for_article_images():
    now = datetime(2026, 12, 12, tzinfo=UTC)
    for entity, verified in (('game', False), ('package', False), ('article', True)):
        asset = _asset(entity=entity, usage_scope='editorial',
                       health_checked_at=datetime(2026, 12, 10, tzinfo=UTC))
        result = image_quality(asset, target_exists=True, target_eligible=True, now=now)
        assert result['is_genuine_art'] is verified
        assert asset_publishable(asset, now) is verified


def test_do_not_count_initials_unreviewed_or_unassociated_records_as_art():
    initials = image_quality(_asset(alt='LOL'), target_exists=True, target_eligible=True)
    assert not initials['is_genuine_art']
    assert 'alt_is_not_descriptive' in initials['issues']
    assert not image_quality(_asset(status='pending'), target_exists=True, target_eligible=True)['is_genuine_art']
    missing = image_quality(_asset(), target_exists=False, target_eligible=False)
    assert 'missing_target' in missing['issues']
    held = image_quality(_asset(), target_exists=True, target_eligible=False)
    assert 'target_not_public_catalog' in held['issues']


def test_rejects_expired_rights_wrong_media_type_and_unapproved_asset_hosts():
    result = image_quality(_asset(
        url='https://untrusted.example/cover.png', rights_expires_at=datetime(2026, 12, 10, tzinfo=UTC),
        media_type='text/html'), target_exists=True, target_eligible=True,
        now=datetime(2026, 12, 12, tzinfo=UTC))
    assert not result['is_genuine_art']
    assert {'unapproved_image_host','rights_expired','not_image_content_type'} <= set(result['issues'])


def test_rejects_missing_or_future_rights_review():
    missing = image_quality(_asset(rights_checked_at=None), target_exists=True, target_eligible=True)
    assert 'rights_not_checked' in missing['issues']
    future = image_quality(_asset(rights_checked_at=datetime(2027, 1, 1, tzinfo=UTC)),
                           target_exists=True, target_eligible=True,
                           now=datetime(2026, 12, 12, tzinfo=UTC))
    assert 'rights_checked_in_future' in future['issues']


def test_requires_recent_health_check_for_actual_art_count():
    result = image_quality(_asset(), target_exists=True, target_eligible=True,
                           now=datetime(2026, 12, 12, tzinfo=UTC))
    assert 'image_health_stale' in result['issues']


def test_rejects_non_200_image_health_receipts():
    for status in (404, 503):
        result = image_quality(_asset(http_status=status, health_checked_at=datetime(2026, 12, 10, tzinfo=UTC)),
                               target_exists=True, target_eligible=True,
                               now=datetime(2026, 12, 12, tzinfo=UTC))
        assert not result['is_genuine_art']
        assert 'image_health_unverified' in result['issues']


def test_association_query_requires_real_games_and_published_product_links():
    assert "g.source='live' AND g.available=1" in MEDIA_TARGET_SQL
    assert "p.content_origin='admin' AND p.publication_verified" in MEDIA_TARGET_SQL
    assert 'game_packages p JOIN game_products g' in MEDIA_TARGET_SQL

