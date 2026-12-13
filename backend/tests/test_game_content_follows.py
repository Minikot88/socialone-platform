"""Account-scoped character/skin/event follows and confirmed reminder deduplication."""
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login
from test_postgres_runtime import create_customer

from app.main import app
from app.workers.celery_app import market_notifications


def test_character_follow_routes_only_reviewed_facts_and_deduplicates_reminders(client, editorial_games):
    owner = admin_login(client)
    game = editorial_games['LOL']
    slug = 'follow-' + uuid4().hex[:10]
    char = 'Isolated character ' + uuid4().hex[:8]
    article = dict(slug=slug,title='Isolated skin announcement',summary='Fixture',body='Fixture',category='skin',
                   game=game['name'],region='Test',source_url='https://www.leagueoflegends.com/en-us/news/',
                   state='draft',verified=True)
    post(client,'market/staff/articles',article,owner['csrf'])
    details = dict(game_id=game['id'],character_name=char,skin_name='Isolated skin',verified=True)
    post(client,'market/staff/game-content/details/'+slug,details,owner['csrf'])
    customer = create_customer(client)
    target = dict(game_id=game['id'],kind='character',reference=char,enabled=True)
    post(client,'market/game-content/follows',target,customer['csrf'],404)
    with app.state.engine.begin() as db:
        db.execute(text("""UPDATE market_articles SET state='published',publish_at=now() WHERE slug=:slug"""),{'slug':slug})
        db.execute(text("""UPDATE game_content_details SET release_date=(now() AT TIME ZONE 'Asia/Bangkok')::date+1
            WHERE article_slug=:slug"""), {'slug': slug})
    post(client,'market/game-content/follows',target,customer['csrf'])
    post(client,'market/game-content/follows',target,customer['csrf'])
    assert len(client.get('/api/v1/market/game-content/follows').json()['follows']) == 1
    # A reused isolated database can contain more than one bounded outbox batch.
    # Assert eventual delivery through the real worker, then an additional replay.
    for _ in range(100):
        market_notifications()
        with app.state.engine.connect() as db:
            received = db.scalar(text("""SELECT count(*) FROM market_notifications n
                JOIN market_outbox e ON e.id=n.event_id
                WHERE n.user_id=:uid AND e.reference=:slug AND e.kind='GAME_REMINDER'"""),
                {'uid':customer['id'],'slug':slug})
        if received:
            break
    market_notifications()
    with app.state.engine.connect() as db:
        assert db.scalar(text("""SELECT count(*) FROM market_notifications n JOIN market_outbox e ON e.id=n.event_id
            WHERE n.user_id=:uid AND e.reference=:slug AND e.kind='GAME_REMINDER'"""),{'uid':customer['id'],'slug':slug}) == 1
    stranger = create_customer(client)
    assert client.get('/api/v1/market/game-content/follows').json()['follows'] == []
    post(client,'market/game-content/follows',{**target,'enabled':False},stranger['csrf'])
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM game_content_follows WHERE user_id=:uid'),{'uid':customer['id']}) == 1


def test_date_only_ended_content_never_sends_current_skin_notification(client, editorial_games):
    user = create_customer(client)
    slug = 'ended-' + uuid4().hex[:10]
    game = editorial_games['LOL']
    with app.state.engine.begin() as db:
        db.execute(text('INSERT INTO market_game_follows(user_id,game) VALUES(:uid,lower(:game)) ON CONFLICT DO NOTHING'),{'uid':user['id'],'game':game['name']})
        db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,
            verified,author_id,state,publish_at) VALUES(:slug,'Ended fixture','Fixture','Fixture','skin',:game,
            'Test','https://www.leagueoflegends.com/en-us/news/',true,:uid,'published',now())"""),
            {'slug':slug,'game':game['name'],'uid':user['id']})
        db.execute(text("""INSERT INTO game_content_details(article_slug,game_id,release_date,sale_end_date,verified_at)
            VALUES(:slug,:gid,(now() AT TIME ZONE 'Asia/Bangkok')::date-2,
                (now() AT TIME ZONE 'Asia/Bangkok')::date-1,now())"""), {'slug': slug, 'gid': game['id']})
    market_notifications()
    assert client.get('/api/v1/market/game-content/'+slug).json()['availability'] == 'ended'
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM market_outbox WHERE reference=:slug'),{'slug':slug}) == 0
