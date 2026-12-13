"""PostgreSQL rehearsal of actual content boundaries; no external network or purchases."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login

from app.main import app
from app.workers.game_content import sync_due_source, sync_image_metadata


@pytest.fixture
def editorial_source_id(editorial_games):
    game_id = editorial_games['LOL']['id']
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO game_content_sources(game_id,official_url,news_url)
            VALUES(:id,'https://www.leagueoflegends.com/en-us/','https://www.leagueoflegends.com/en-us/news/')"""),
            {'id': game_id})
    return game_id


def test_catalog_image_metadata_is_pending_and_repeatable(client, editorial_games):
    with app.state.engine.begin() as db:
        live_count = db.scalar(text("SELECT count(*) FROM game_products WHERE source='live' AND available=1"))
        first = sync_image_metadata(db)
        count = db.scalar(text('SELECT count(*) FROM media_assets'))
        second = sync_image_metadata(db)
        assert db.scalar(text('SELECT count(*) FROM media_assets')) == count
        assert first['live_games'] == second['live_games'] == live_count
        assert first['assets_auto_approved'] == 0
        assert db.scalar(text("SELECT count(*) FROM game_content_sources s JOIN game_products g ON g.id=s.game_id WHERE g.source='live' AND g.available=1")) == live_count
        assert db.scalar(text('SELECT count(*) FROM game_content_sources WHERE game_id=ANY(:ids)'),
                         {'ids': [game['id'] for game in editorial_games.values()]}) == len(editorial_games)
    assert client.get('/api/v1/market/catalog').status_code == 200


def test_source_schedule_requires_permission_and_never_scrapes_manual(client, editorial_source_id):
    admin = admin_login(client)
    data = client.get('/api/v1/market/staff/game-content/sources').json()
    source = next(s for s in data['sources'] if s['game_id'] == editorial_source_id)
    assert source['code'] == 'LOL'
    path = f"market/staff/game-content/sources/{source['game_id']}"
    body = dict(news_url='https://www.leagueoflegends.com/en-us/news/', mode='manual',
                interval_minutes=360, enabled=False, access_note='', access_verified=False)
    post(client, path, {**body, 'enabled': True}, admin['csrf'], 422)
    post(client, path, {**body, 'news_url': 'https://127.0.0.1/private'}, admin['csrf'], 422)
    post(client, path, body, admin['csrf'])
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE game_content_sources SET last_attempt_at=NULL WHERE game_id=:id"), {'id':source['game_id']})
        def must_not_fetch(*args):
            raise AssertionError('Manual sources must not scrape')
        assert sync_due_source(db, source['game_id'], must_not_fetch)['outcome'] == 'manual_review'


def test_approved_feed_queues_metadata_without_publication_or_duplicate_notice(client, editorial_source_id):
    admin_login(client)
    with app.state.engine.begin() as db:
        gid = editorial_source_id
        db.execute(text("""UPDATE game_content_sources SET mode='rss',enabled=true,checked_at=now(),
            last_attempt_at=NULL,access_note='Isolated feed fixture permission; never a real feed grant' WHERE game_id=:id"""), {'id': gid})
        before = db.scalar(text('SELECT count(*) FROM market_outbox'))
        url = 'https://www.leagueoflegends.com/en-us/news/' + uuid4().hex
        def fetch(_url, _headers):
            return 200, {'etag': 'test'}, f'''<rss><channel><item><title>Isolated metadata fixture</title>
                <link>{url}</link><pubDate>Thu, 10 Dec 2026 12:00:00 GMT</pubDate>
                <description>Must never become an article body</description></item></channel></rss>'''.encode()
        assert sync_due_source(db, gid, fetch) == {'outcome': 'ok', 'items': 1}
        assert sync_due_source(db, gid, fetch) == {'outcome':'cooldown','items':0}
        db.execute(text("UPDATE game_content_sources SET last_attempt_at=now()-interval '2 minutes' WHERE game_id=:id"), {'id':gid})
        assert sync_due_source(db, gid, fetch) == {'outcome': 'ok', 'items': 1}
        assert db.scalar(text('SELECT count(*) FROM game_content_queue WHERE url=:url'), {'url': url}) == 1
        assert db.scalar(text('SELECT count(*) FROM market_outbox')) == before
        assert db.scalar(text('SELECT count(*) FROM market_articles WHERE source_url=:url'), {'url': url}) == 0
        db.execute(text("UPDATE game_content_sources SET last_attempt_at=now()-interval '2 minutes' WHERE game_id=:id"), {'id':gid})
        result = sync_due_source(db, gid, lambda *_: (429, {'retry-after': '86400'}, b''))
        assert result == {'outcome': 'rate_limited', 'items': 0}
        due = db.scalar(text('SELECT next_run_at FROM game_content_sources WHERE game_id=:id'), {'id': gid})
        assert due > datetime.now(timezone.utc) + timedelta(hours=23)
        db.execute(text("UPDATE game_content_sources SET enabled=false,mode='manual' WHERE game_id=:id"), {'id': gid})


def test_skin_details_keep_missing_price_unknown_and_reject_wrong_game(client, editorial_games):
    admin = admin_login(client)
    game = editorial_games['LOL']
    other = editorial_games['VALORANT-D']['id']
    slug = 'facts-' + uuid4().hex[:10]
    article = dict(slug=slug, title='Fixture facts', summary='Fixture only', body='Fixture only', category='skin',
                   game=game['name'], region='GLOBAL', source_url='https://www.leagueoflegends.com/en-us/news/',
                   state='draft', verified=True)
    post(client, 'market/staff/articles', article, admin['csrf'])
    details = dict(game_id=game['id'], character_name='Yorick', skin_name='Santa Yorick',
                   release_date='2026-12-09', verified=True)
    path = 'market/staff/game-content/details/' + slug
    post(client, path, {**details, 'game_id': other}, admin['csrf'], 422)
    post(client, path, {**details, 'official_price': 1350}, admin['csrf'], 422)
    post(client, path, details, admin['csrf'])
    with app.state.engine.connect() as db:
        row = db.execute(text('SELECT * FROM game_content_details WHERE article_slug=:slug'), {'slug': slug}).mappings().one()
        assert row['official_price'] is None and row['rarity'] is None
    assert client.get('/api/v1/market/game-content/' + slug).status_code == 404
    saved = client.get('/api/v1/market/staff/game-content/details/' + slug).json()['details']
    assert saved['skin_name'] == 'Santa Yorick'


def test_editorial_queue_requires_matching_cms_draft_and_records_rejection(client, editorial_source_id):
    admin = admin_login(client)
    with app.state.engine.begin() as db:
        gid = editorial_source_id
        key = uuid4().hex
        item = db.scalar(text("""INSERT INTO game_content_queue(game_id,external_key,title,url,published_at,fingerprint)
            VALUES(:game,:key,'Isolated review fixture',:url,now(),:key) RETURNING id"""),
            {'game': gid, 'key': key, 'url': 'https://www.leagueoflegends.com/en-us/news/' + key})
    path = f'market/staff/game-content/queue/{item}/review'
    post(client, path, {'state': 'reviewed', 'article_slug': 'missing'}, admin['csrf'], 409)
    post(client, path, {'state': 'rejected'}, admin['csrf'])
    assert item not in [r['id'] for r in client.get('/api/v1/market/staff/game-content/queue').json()['items']]


def test_expired_image_rights_hidden_at_query_time_and_disabled_by_job(client, editorial_games):
    admin = admin_login(client)
    expired_url = 'https://cdn.24term.in.th/expired-' + uuid4().hex + '.webp'
    with app.state.engine.begin() as db:
        gid = editorial_games['LOL']['id']
        aid = db.scalar(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,status,usage_scope,rights_expires_at)
            VALUES('game',:ref,'cover',:url,'Expired test image',
                'https://24term.in.th/developer','approved','commercial',now()-interval '1 minute') RETURNING id"""), {'ref': str(gid), 'url': expired_url})
    game = next(g for g in client.get('/api/v1/market/catalog').json()['games'] if g['id'] == gid)
    assert game['image'] != expired_url
    with app.state.engine.begin() as db:
        sync_image_metadata(db)
        assert db.scalar(text('SELECT status FROM media_assets WHERE id=:id'), {'id': aid}) == 'disabled'
    # Normal publication must not accept a ten-character licence note as proof.
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE media_assets SET status='pending',rights_expires_at=NULL WHERE id=:id"), {'id': aid})
    from unittest.mock import patch
    with patch('app.api.v1.admin_center.fixture_mode', return_value=False):
        post(client, 'admin-center/reviews', {'entity': 'images', 'reference': str(aid)}, admin['csrf'], 409)


def test_public_game_media_excludes_editorial_and_unverified_scope(isolated_catalog_client, editorial_games):
    client = isolated_catalog_client
    game = editorial_games['LOL']
    token = uuid4().hex
    slug = 'media-scope-' + token[:10]
    owner = admin_login(client)
    post(client, 'market/staff/articles', {
        'slug': slug, 'title': 'Rehearsal artwork article', 'summary': 'Local editorial test',
        'body': 'Local editorial test', 'category': 'news', 'game': game['name'],
        'source_url': 'https://24term.in.th/developer', 'verified': True, 'state': 'published',
    }, owner['csrf'])

    with app.state.engine.begin() as db:
        package = db.scalar(text("""INSERT INTO game_packages(game_id,external_id,name,cost,retail,published)
            VALUES(:game_id,:code,'Rehearsal package','1.00',1200,1) RETURNING id"""),
            {'game_id': game['id'], 'code': token})
        covers = {}
        for entity, reference, role, scopes in (
            ('game', game['id'], 'cover', ('commercial', 'editorial', 'unverified')),
            ('game', game['id'], 'banner', ('commercial', 'editorial', 'unverified')),
            ('package', package, 'package', ('commercial', 'editorial', 'unverified')),
            ('article', slug, 'cover', ('editorial',)),
        ):
            for scope in scopes:
                url = f'https://cdn.24term.in.th/{token}-{entity}-{role}-{scope}.webp'
                db.execute(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,status,usage_scope)
                    VALUES(:entity,:reference,:role,:url,'Isolated artwork sample','https://24term.in.th/developer',
                    'approved',:scope)"""), {'entity': entity, 'reference': str(reference), 'role': role,
                                               'url': url, 'scope': scope})
                covers[entity, role, scope] = url

    catalog = client.get('/api/v1/market/catalog')
    detail = client.get(f"/api/v1/market/games/{game['id']}")
    console = client.get('/api/v1/game-store')
    article = client.get(f'/api/v1/market/articles/{slug}')
    assert {catalog.status_code, detail.status_code, console.status_code, article.status_code} == {200}
    catalog_game = next(row for row in catalog.json()['games'] if row['id'] == game['id'])
    detail_game = detail.json()
    game_cover = covers['game', 'cover', 'commercial']
    game_banner = covers['game', 'banner', 'commercial']
    package_cover = covers['package', 'package', 'commercial']
    for row in (catalog_game, detail_game):
        assert row['image'] == game_cover
        assert {asset['url'] for asset in row['assets']} == {game_cover, game_banner}
    assert next(row for row in detail_game['packages'] if row['id'] == package)['image'] == package_cover
    console_game = next(row for row in console.json()['games'] if row['id'] == game['id'])
    assert console_game['image'] == game_cover
    assert next(row for row in console_game['packages'] if row['id'] == package)['image'] == package_cover
    assert article.json()['image'] == covers['article', 'cover', 'editorial']


def test_package_artwork_stays_pending_and_cannot_change_the_package_price(client, monkeypatch, editorial_games):
    admin=admin_login(client)
    with app.state.engine.begin() as db:
        package = db.execute(text("""INSERT INTO game_packages(game_id,external_id,name,cost,retail)
            VALUES(:game_id,'fixture','Isolated package fixture','1.00',1200)
            RETURNING id,cost,retail"""), {'game_id': editorial_games['LOL']['id']}).mappings().one()
    body=dict(entity='package',reference=str(package['id']),role='package',url='https://cdn.24term.in.th/isolated-package.webp',
              alt='Isolated package metadata',source_url='https://24term.in.th/developer',license_note='Pending rights in isolated QA',status='pending')
    saved=post(client,'market/staff/assets',body,admin['csrf'])
    post(client,'market/staff/assets',{**body,'reference':'9223372036854775806'},admin['csrf'],404)
    monkeypatch.setenv('SOCIALONE_FIXTURES','0')
    post(client,'market/staff/assets',{**body,'status':'approved'},admin['csrf'],409)
    with app.state.engine.connect() as db:
        assert dict(db.execute(text('SELECT id,cost,retail FROM game_packages WHERE id=:id'),{'id':package['id']}).mappings().one())==dict(package)
        assert db.scalar(text('SELECT status FROM media_assets WHERE id=:id'),{'id':saved['id']})=='pending'
