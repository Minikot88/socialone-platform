"""Focused query and projection checks for merchandising-controlled public views."""
from datetime import datetime, timezone

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.api.v1 import content, game_accounts, merchandising


def test_game_account_public_query_filters_and_projects_merchandising_fields():
    statement, params = game_accounts._listing_filter_query(game_id=73, q='rank', limit=10, offset=20)
    compiled = text(statement).compile()
    assert {'game_id', 'q', 'limit', 'offset'} <= set(params)
    assert set(compiled.params) <= set(params)
    assert "mm.entity_type='game_account'" in statement
    assert '(mm.visible IS NULL OR mm.visible)' in statement
    assert '(mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)' in statement
    assert 'COALESCE(mm.category,g.category) AS category' in statement
    assert 'COALESCE(mm.sort_order,0) AS sort_order' in statement
    assert 'COALESCE(mm.featured,false) AS featured' in statement
    assert 'ORDER BY COALESCE(mm.sort_order,0),COALESCE(mm.featured,false) DESC' in statement
    currencies = game_accounts._available_currencies_query()
    assert 'mm.entity_type=\'game_account\'' in currencies
    assert '(mm.visible IS NULL OR mm.visible)' in currencies
    assert '(mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)' in currencies
    detail = game_accounts._public_listing_detail_query(include_qa=True)
    assert "mm.entity_type='game_account'" in detail
    assert '(mm.visible IS NULL OR mm.visible)' in detail
    assert '(mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)' in detail
    assert 'COALESCE(mm.category,g.category) AS category' in detail
    assert 'COALESCE(mm.sort_order,0) AS sort_order' in detail
    assert 'COALESCE(mm.featured,false) AS featured' in detail


def test_game_account_public_projection_includes_only_public_merchandising_values():
    public = game_accounts._public_listing({
        'id': 9, 'game_id': 73, 'game_code': 'qa-game', 'game_name': 'QA Game',
        'category': 'Featured category', 'sort_order': 7, 'featured': True,
        'title': 'Reviewed QA listing', 'description': 'Public text', 'price_minor': 100,
        'currency': 'THB', 'rank': 'Gold', 'level': 10, 'skin_count': 2,
        'seller_contact_kind': 'line', 'seller_contact_url': 'https://line.me/qa-listing',
        'seller_contact_consent_reference': 'private', 'seller_contact_consent_at': datetime.now(timezone.utc),
        'seller_contact_consent_revoked_at': None, 'state': 'published',
        'published_at': datetime.now(timezone.utc),
        'image_url': None, 'image_alt': None,
    })
    assert public['category'] == 'Featured category'
    assert public['sort_order'] == 7
    assert public['featured'] is True
    assert 'seller_contact_consent_reference' not in public


def test_package_detail_projection_hides_scheduled_rows_and_returns_presentation_fields():
    statement = str(content.game_detail_packages_query())
    for field in ('category', 'sort_order', 'featured'):
        assert f'AS {field}' in statement
    assert "mm.entity_type='package'" in statement
    assert '(mm.visible IS NULL OR mm.visible)' in statement
    assert '(mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)' in statement
    assert 'ORDER BY COALESCE(mm.sort_order,0),p.retail,p.id' in statement


def test_elapsed_schedule_can_be_preserved_but_a_new_past_schedule_is_rejected():
    now = datetime(2026, 12, 12, 12, tzinfo=timezone.utc)
    elapsed = datetime(2026, 12, 12, 11, 15, 30, 123456, tzinfo=timezone.utc)
    merchandising.validate_visible_from(elapsed, elapsed, now=now)
    with pytest.raises(HTTPException) as error:
        merchandising.validate_visible_from(elapsed, None, now=now)
    assert error.value.status_code == 422
    merchandising.validate_visible_from(datetime(2026, 12, 12, 12, 1, tzinfo=timezone.utc), None, now=now)
