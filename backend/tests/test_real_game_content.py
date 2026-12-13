"""Source, licensing and date boundaries; network examples are isolated fixtures."""
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from unittest.mock import Mock

import pytest
from fastapi import HTTPException, Request

from app.api.v1 import game_content as game_content_api
from app.game_content import (
    asset_publishable,
    asset_url,
    availability,
    manual_reference,
    parse_feed,
    registry,
    source_url,
)

NOW = datetime(2026, 12, 10, 12, tzinfo=timezone.utc)
MAGIC_CHESS_ANNOUNCEMENT = 'https://en.moonton.com/news/401.html'


def test_dates_do_not_invent_availability_or_keep_ended_event_current():
    assert availability(False, NOW, None, NOW) == 'unverified'
    assert availability(True, None, None, NOW) == 'unverified'
    assert availability(True, NOW + timedelta(days=1), None, NOW) == 'upcoming'
    assert availability(True, NOW - timedelta(days=1), NOW, NOW) == 'ended'
    assert availability(True, NOW, NOW + timedelta(days=1), NOW) == 'available'
    assert availability(True, date(2026,12,2), date(2027,1,25), NOW) == 'available'
    assert availability(True, NOW-timedelta(days=1), date(2026,12,9), NOW) == 'ended'


@pytest.mark.parametrize(('instant', 'expected'), [
    ('2026-12-30T16:59:59+00:00', 'upcoming'),
    ('2026-12-30T17:00:00+00:00', 'available'),
    ('2026-12-31T16:59:59+00:00', 'available'),
    ('2026-12-31T17:00:00+00:00', 'ended'),
])
def test_date_only_activity_uses_bangkok_midnight(instant, expected):
    day = date(2026, 12, 31)
    assert availability(True, day, day, datetime.fromisoformat(instant)) == expected


def test_activity_with_a_timed_boundary_compares_the_actual_instant():
    now = datetime.fromisoformat('2026-12-31T17:00:00+00:00')
    timed_end = datetime.fromisoformat('2027-01-01T00:00:00+07:00')
    assert availability(True, date(2026, 12, 31), timed_end, now) == 'ended'
    assert availability(True, timed_end, date(2027, 1, 1), now - timedelta(seconds=1)) == 'upcoming'
    assert availability(True, timed_end, date(2027, 1, 1), now) == 'available'


def test_asset_url_is_not_evidence_of_commercial_permission():
    asset = dict(entity='game', url='https://cdn.24term.in.th/game-image/game.webp',
                 license_note='Permission checked against an actual grant', owner_name='Publisher',
                 rights_url='https://24term.in.th/terms', usage_scope='commercial',
                 rights_checked_at=NOW, rights_expires_at=None, provenance='official')
    asset.update(http_status=200,media_type='image/webp',health_checked_at=NOW)
    assert asset_publishable(asset, NOW)
    for field, value in [('owner_name', ''), ('rights_url', ''), ('usage_scope', 'unverified'),
                         ('provenance', 'unverified'), ('rights_checked_at', NOW + timedelta(days=1)),
                         ('rights_expires_at', NOW), ('usage_scope', 'editorial'), ('http_status',404),
                         ('media_type','text/html'), ('health_checked_at',NOW-timedelta(days=8))]:
        assert not asset_publishable({**asset, field: value}, NOW), field
    assert asset_publishable({**asset, 'entity': 'article', 'usage_scope': 'editorial'}, NOW)


@pytest.mark.parametrize('url', ['http://www.leagueoflegends.com/news', 'https://127.0.0.1/a',
    'https://www.leagueoflegends.com.evil.test/a', 'https://user@www.leagueoflegends.com/a',
    'https://www.leagueoflegends.com:8443/a', 'https://www.leagueoflegends.com/a?key=secret'])
def test_source_url_requires_exact_official_host_without_credentials(url):
    assert not source_url(url, {'www.leagueoflegends.com'})


def test_pending_manual_reference_never_grants_network_access():
    assert manual_reference('https://www.ea.com/games/ea-sports-fc/fc-mobile')
    assert not manual_reference('https://127.0.0.1/private')
    assert not manual_reference('https://publisher.internal/')


@pytest.mark.parametrize(('code', 'game_name', 'source', 'accepted'), [
    ('MAGICCHESS', 'Magic Chess: Go Go', MAGIC_CHESS_ANNOUNCEMENT, True),
    ('MAGICCHESS', 'Magic Chess: Go Go', 'https://en.moonton.com/news/402.html', False),
    ('MAGICCHESS', 'Magic Chess: Go Go', 'https://en.moonton.com.evil.test/news/401.html', False),
    ('MAGICCHESS', 'Magic Chess: Go Go', MAGIC_CHESS_ANNOUNCEMENT + '?page=2', False),
    ('MLBB', 'Mobile Legends: Bang Bang', MAGIC_CHESS_ANNOUNCEMENT, False),
])
def test_magic_chess_manual_article_is_exact_and_game_specific(monkeypatch, code, game_name, source, accepted):
    db = Mock()
    article = {'state': 'draft', 'source_url': source, 'game': game_name}
    game = {'code': code, 'name': game_name}
    db.execute.side_effect = [
        Mock(mappings=Mock(return_value=Mock(first=Mock(return_value=article)))),
        Mock(mappings=Mock(return_value=Mock(first=Mock(return_value=game)))),
        Mock(),
        Mock(),
    ]

    @contextmanager
    def isolated_marketplace(_request, *, permission):
        assert permission == 'support'
        yield db, {'id': 100}

    monkeypatch.setattr(game_content_api, 'marketplace', isolated_marketplace)
    request = Request({'type': 'http'})
    details = game_content_api.Details(game_id=45, verified=True)
    if accepted:
        assert game_content_api.save_details(request, 'editorial-check', details) == {'slug': 'editorial-check'}
        assert db.execute.call_count == 4
        assert db.execute.call_args_list[2].args[1]['verified_at'] is not None
    else:
        with pytest.raises(HTTPException) as failure:
            game_content_api.save_details(request, 'editorial-check', details)
        assert failure.value.status_code == 422
        assert db.execute.call_count == 2


def test_magic_chess_manual_article_does_not_grant_feed_or_asset_access():
    known = next(source for source in registry() if 'MAGICCHESS' in source['codes'])
    hosts = set(known['allowed_hosts'])
    assert not source_url(MAGIC_CHESS_ANNOUNCEMENT, hosts)
    assert not asset_url(MAGIC_CHESS_ANNOUNCEMENT)
    xml = f'''<rss><channel><item><title>Official article</title>
    <link>{MAGIC_CHESS_ANNOUNCEMENT}</link>
    <pubDate>Mon, 23 Nov 2026 12:00:00 GMT</pubDate></item></channel></rss>'''.encode()
    assert parse_feed(xml, hosts) == []


def test_feed_import_only_extracts_metadata_and_deduplicates():
    assert source_url('https://gloplay-pc.rastargames.com/news/newsDetail?id=53', {'gloplay-pc.rastargames.com'})
    xml = b'''<rss><channel><item><guid>1</guid><title>Official patch</title>
    <link>https://www.leagueoflegends.com/en-us/news/patch</link>
    <pubDate>Thu, 10 Dec 2026 12:00:00 GMT</pubDate><description>Do not republish full body</description>
    </item><item><guid>1</guid><title>Official patch</title>
    <link>https://www.leagueoflegends.com/en-us/news/patch</link></item>
    <item><title>Unrelated</title><link>https://other.test/a</link></item></channel></rss>'''
    rows = parse_feed(xml, {'www.leagueoflegends.com'})
    assert len(rows) == 1
    assert rows[0]['title'] == 'Official patch'
    assert rows[0]['published_at'] == NOW.isoformat()
    assert 'body' not in rows[0] and 'description' not in rows[0]


def test_atom_requires_dated_official_link_and_rejects_xml_entities():
    xml = b'''<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>a</id><title>Update</title>
    <link href="https://playvalorant.com/en-us/news/update"/><published>2026-12-10T12:00:00Z</published>
    </entry></feed>'''
    assert len(parse_feed(xml, {'playvalorant.com'})) == 1
    with pytest.raises(ValueError):
        parse_feed(b'<!DOCTYPE x [<!ENTITY secret SYSTEM "file:///private">]><rss/>', set())
    with pytest.raises(ValueError):
        parse_feed(b'x' * 1_048_577, set())
    with pytest.raises(ValueError):
        parse_feed('<?xml version="1.0" encoding="UTF-16"?><!DOCTYPE rss><rss/>'.encode('utf-16'),set())
