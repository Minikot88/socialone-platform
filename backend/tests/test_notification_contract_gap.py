"""Scheduled notification contracts on the isolated PostgreSQL fixture database."""
from datetime import timedelta
from uuid import uuid4

import pytest
from sqlalchemy import text

from app.workers import marketplace as worker


def create_customer(client):
    from test_postgres_runtime import create_customer as create

    return create(client)


def database_engine():
    from app.main import app

    return app.state.engine


def bangkok_today(db):
    return db.scalar(text("SELECT (now() AT TIME ZONE 'Asia/Bangkok')::date"))


def test_pending_editorial_outbox_reconciles_reschedules_without_replaying_history():
    scheduled = worker.SCHEDULED.text
    pending = worker.PENDING_EDITORIAL.text

    # A rescheduled article must move an existing, still-pending event's
    # delivery boundary, while processed/failed/history-bearing rows stay fixed.
    assert 'ON CONFLICT(kind,reference) DO UPDATE' in scheduled
    assert 'schedule_key=EXCLUDED.schedule_key' in scheduled
    assert 'market_outbox.processed_at IS NULL' in scheduled
    assert 'market_outbox.failed_at IS NULL' in scheduled
    assert 'market_notifications n WHERE n.event_id=market_outbox.id' in scheduled
    assert "e.processed_at IS NOT NULL OR e.failed_at IS NOT NULL" in scheduled
    assert 'ORDER BY CASE WHEN EXISTS' in scheduled
    assert 'e.schedule_key IS DISTINCT FROM c.schedule_key' in scheduled
    assert 'jsonb_build_array(a.category,extract(epoch FROM a.publish_at)' in scheduled

    # A stale reminder window must not consume the outbox row. It becomes
    # eligible again when the updated source schedule re-enters its window.
    assert 'EXISTS (SELECT 1 FROM candidates c WHERE c.kind=e.kind AND c.slug=e.reference' in pending
    assert 'c.title=e.title AND c.game IS NOT DISTINCT FROM e.game' in pending
    assert 'c.schedule_key=e.schedule_key' in pending
    assert 'valid_event AS MATERIALIZED' in worker.RECIPIENTS.text
    assert 'UPDATE market_outbox e SET processed_at=now()' in worker.RECIPIENTS.text
    assert "'GAME_REMINDER','GAME_END_REMINDER'" in pending


def test_queued_reminder_survives_reschedule_out_of_and_back_into_window(client):
    owner = create_customer(client)['id']
    slug = 'notification-reschedule-' + uuid4().hex[:12]
    with database_engine().begin() as db:
        db.execute(text("""INSERT INTO market_game_follows(user_id,game,followed_at)
            VALUES(:owner,:game,now()-interval '10 days')"""), {'owner': owner, 'game': slug})
        db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,
            verified,author_id,state,publish_at,starts_at,content_origin)
            VALUES(:slug,'Rescheduled event','Fixture','Fixture','event',:game,'Test',
                'https://example.test/source',true,:owner,'published',now()-interval '3 days',
                now()+interval '12 hours','test')"""), {'slug': slug, 'game': slug, 'owner': owner})

    with database_engine().begin() as db:
        events = schedule(db, slug)
        event_id = events['GAME_REMINDER']
        original_due = db.scalar(text('SELECT published_at FROM market_outbox WHERE id=:id'), {'id': event_id})

    # Moving outside the reminder window used to let the worker consume the
    # stale row as skipped, permanently blocking a later reschedule by dedupe.
    with database_engine().begin() as db:
        db.execute(text("UPDATE market_articles SET starts_at=now()+interval '36 hours' WHERE slug=:slug"),
                   {'slug': slug})
        worker.deliver_notifications(db)
        assert db.scalar(text('SELECT processed_at FROM market_outbox WHERE id=:id'), {'id': event_id}) is None
    with database_engine().begin() as db:
        db.execute(text("UPDATE market_articles SET starts_at=now()+interval '20 hours' WHERE slug=:slug"),
                   {'slug': slug})
        assert schedule(db, slug)['GAME_REMINDER'] == event_id
        revised_due = db.scalar(text('SELECT published_at FROM market_outbox WHERE id=:id'), {'id': event_id})
        assert revised_due > original_due
        assert db.scalar(text('SELECT processed_at FROM market_outbox WHERE id=:id'), {'id': event_id}) is None


def test_delivery_revalidates_schedule_after_selection_on_another_connection(client):
    owner = create_customer(client)['id']
    slug = 'notification-race-' + uuid4().hex[:12]
    with database_engine().begin() as db:
        db.execute(text('INSERT INTO market_game_follows(user_id,game) VALUES(:owner,:game)'),
                   {'owner': owner, 'game': slug})
        db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,
            verified,author_id,state,publish_at,starts_at,content_origin)
            VALUES(:slug,'Race event','Fixture','Fixture','event',:game,'Test','https://example.test/source',
                true,:owner,'published',now()-interval '3 days',now()+interval '12 hours','test')"""),
                   {'slug': slug, 'game': slug, 'owner': owner})

    engine = database_engine()
    with engine.connect() as worker_connection:
        transaction = worker_connection.begin()
        try:
            worker_connection.execute(worker.SCHEDULED, {'fixtures': True, 'batch': worker.BATCH_SIZE})
            event_id = worker_connection.scalar(
                text("SELECT id FROM market_outbox WHERE reference=:slug AND kind='GAME_REMINDER'"),
                {'slug': slug},
            )
            assert event_id is not None
            # Exercise revalidation even when unrelated pending events fill earlier batches.
            worker_connection.execute(
                text("UPDATE market_outbox SET next_attempt_at='-infinity' WHERE id=:id"), {'id': event_id}
            )
            selected = worker_connection.scalars(
                worker.PENDING_EDITORIAL, {'fixtures': True, 'batch': worker.BATCH_SIZE}
            ).all()
            assert event_id in selected

            # This connection changes only source schedule fields, so it can
            # commit while the worker holds the outbox row lock.
            with engine.begin() as editorial_connection:
                editorial_connection.execute(
                    text("UPDATE market_articles SET starts_at=now()+interval '36 hours' WHERE slug=:slug"),
                    {'slug': slug},
                )

            completed = worker_connection.scalar(
                worker.RECIPIENTS, {'id': event_id, 'fixtures': True}
            )
            assert completed is False
            assert worker_connection.scalar(
                text('SELECT count(*) FROM market_notifications WHERE event_id=:id'), {'id': event_id}
            ) == 0
            assert worker_connection.scalar(
                text('SELECT processed_at FROM market_outbox WHERE id=:id'), {'id': event_id}
            ) is None
        finally:
            transaction.rollback()


def test_date_only_schedule_key_refreshes_observation_once(client, notification_game_id):
    owner = create_customer(client)['id']
    with database_engine().begin() as db:
        slug = seed_date_only_skin(db, owner, notification_game_id, release_days=0)

    with database_engine().begin() as db:
        event_id = schedule(db, slug)['NEW_SKIN']
        first = db.execute(text('SELECT schedule_key,published_at FROM market_outbox WHERE id=:id'),
                           {'id': event_id}).one()

    with database_engine().begin() as db:
        assert schedule(db, slug)['NEW_SKIN'] == event_id
        repeated = db.execute(text('SELECT schedule_key,published_at FROM market_outbox WHERE id=:id'),
                              {'id': event_id}).one()
        assert repeated == first

    with database_engine().begin() as db:
        db.execute(text('UPDATE game_content_details SET release_date=:release_date WHERE article_slug=:slug'),
                   {'slug': slug, 'release_date': bangkok_today(db) - timedelta(days=1)})
        assert schedule(db, slug)['NEW_SKIN'] == event_id
        shifted = db.execute(text('SELECT schedule_key,published_at FROM market_outbox WHERE id=:id'),
                             {'id': event_id}).one()
        assert shifted.schedule_key != first.schedule_key
        assert shifted.published_at > first.published_at


def test_timed_reminder_changed_to_date_only_gets_fresh_observation(client, notification_game_id):
    owner = create_customer(client)['id']
    with database_engine().begin() as db:
        slug = seed_date_only_skin(db, owner, notification_game_id, release_days=2)
        db.execute(text("UPDATE market_articles SET starts_at=now()+interval '18 hours' WHERE slug=:slug"),
                   {'slug': slug})

    with database_engine().begin() as db:
        event_id = schedule(db, slug)['GAME_REMINDER']
        timed = db.execute(text('SELECT schedule_key,published_at FROM market_outbox WHERE id=:id'),
                           {'id': event_id}).one()

    later_follower = create_customer(client)['id']
    with database_engine().begin() as db:
        followed_at = db.scalar(text("""INSERT INTO market_game_follows(user_id,game)
            VALUES(:user_id,:game) RETURNING followed_at"""), {'user_id': later_follower, 'game': slug})
        assert followed_at > timed.published_at

    with database_engine().begin() as db:
        db.execute(text('UPDATE market_articles SET starts_at=NULL WHERE slug=:slug'), {'slug': slug})
        db.execute(text('UPDATE game_content_details SET release_date=:release_date WHERE article_slug=:slug'),
                   {'slug': slug, 'release_date': bangkok_today(db) + timedelta(days=1)})
        assert schedule(db, slug)['GAME_REMINDER'] == event_id
        date_only = db.execute(text('SELECT schedule_key,published_at FROM market_outbox WHERE id=:id'),
                               {'id': event_id}).one()
        assert date_only.schedule_key != timed.schedule_key
        assert date_only.published_at > timed.published_at

    with database_engine().begin() as db:
        worker.deliver_notifications(db)
        assert db.scalar(text('SELECT processed_at FROM market_outbox WHERE id=:id'), {'id': event_id}) is not None
        recipients = set(db.scalars(text('SELECT user_id FROM market_notifications WHERE event_id=:id'),
                                    {'id': event_id}))
        assert recipients == {owner, later_follower}


def test_terminal_editorial_rows_cannot_fill_the_schedule_batch(client, notification_game_id):
    owner = create_customer(client)['id']
    # The scheduler reads this batch on the same connection, which rolls back on close.
    with database_engine().connect() as db:
        today = bangkok_today(db)
        for index in range(worker.BATCH_SIZE):
            slug = f'000-terminal-notification-{index:03d}-{uuid4().hex[:6]}'
            params = {'owner': owner, 'slug': slug, 'game': slug, 'game_id': notification_game_id,
                      'release_date': today}
            db.execute(text('INSERT INTO market_game_follows(user_id,game) VALUES(:owner,:game)'), params)
            db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,
                verified,author_id,state,publish_at,content_origin)
                VALUES(:slug,'Terminal fixture','Fixture','Fixture','skin',:game,'Test',
                    'https://example.test/source',true,:owner,'published',now(),'test')"""), params)
            db.execute(text("""INSERT INTO game_content_details(article_slug,game_id,release_date,verified_at)
                VALUES(:slug,:game_id,:release_date,now())"""), params)
            db.execute(text("""INSERT INTO market_outbox(kind,reference,title,game,processed_at)
                VALUES('NEW_SKIN',:slug,'Historical fixture',:game,now())"""), params)

        target = seed_date_only_skin(db, owner, notification_game_id, release_days=0)
        assert 'NEW_SKIN' in schedule(db, target)


def seed_date_only_skin(db, owner, game_id, release_days, sale_end_days=None):
    slug = 'notification-fixture-' + uuid4().hex[:12]
    today = bangkok_today(db)
    sale_end_date = today + timedelta(days=sale_end_days) if sale_end_days is not None else None
    params = {'slug': slug, 'game': slug, 'owner': owner, 'game_id': game_id,
              'release_date': today + timedelta(days=release_days), 'sale_end_date': sale_end_date}
    db.execute(text("""INSERT INTO market_game_follows(user_id,game) VALUES(:owner,:game)"""), params)
    db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,
        verified,author_id,state,publish_at,content_origin)
        VALUES(:slug,'Skin fixture','Fixture','Fixture','skin',:game,'Test','https://example.test/source',
            true,:owner,'published',now(),'test')"""), params)
    db.execute(text("""INSERT INTO game_content_details(article_slug,game_id,release_date,sale_end_date,verified_at)
        VALUES(:slug,:game_id,:release_date,:sale_end_date,now())"""), params)
    return slug


def schedule(db, slug):
    db.execute(worker.SCHEDULED, {'fixtures': True, 'batch': worker.BATCH_SIZE})
    return dict(db.execute(text('SELECT kind,id FROM market_outbox WHERE reference=:slug'), {'slug': slug}).tuples().all())


def recipients(db, event_id):
    db.execute(worker.RECIPIENTS, {'fixtures': True, 'id': event_id})
    return db.scalars(text('SELECT user_id FROM market_notifications WHERE event_id=:id'), {'id': event_id}).all()


def test_date_only_release_and_reminder_begin_on_their_correct_days(client, notification_game_id):
    owner = create_customer(client)['id']
    opted_out = create_customer(client)['id']
    create_customer(client)  # Unsubscribed account.
    with database_engine().connect() as db:
        slug = seed_date_only_skin(db, owner, notification_game_id, release_days=2)
        db.execute(text('INSERT INTO market_game_follows(user_id,game) VALUES(:id,:game)'),
                   {'id': opted_out, 'game': slug})
        db.execute(text('INSERT INTO market_preferences(user_id,game_reminders) VALUES(:id,false)'), {'id': opted_out})
        assert schedule(db, slug) == {}

        db.execute(text('UPDATE game_content_details SET release_date=:release_date WHERE article_slug=:slug'),
                   {'slug': slug, 'release_date': bangkok_today(db) + timedelta(days=1)})
        events = schedule(db, slug)
        assert set(events) == {'GAME_REMINDER'}
        assert recipients(db, events['GAME_REMINDER']) == [owner]
        assert schedule(db, slug) == events
        assert recipients(db, events['GAME_REMINDER']) == [owner]

        db.execute(text('UPDATE game_content_details SET release_date=:release_date WHERE article_slug=:slug'),
                   {'slug': slug, 'release_date': bangkok_today(db)})
        release_events = schedule(db, slug)
        assert set(release_events) == {'GAME_REMINDER', 'NEW_SKIN'}
        assert release_events['GAME_REMINDER'] == events['GAME_REMINDER']
        assert set(recipients(db, release_events['NEW_SKIN'])) == {owner, opted_out}
        assert schedule(db, slug) == release_events


def test_date_only_notifications_use_bangkok_instead_of_database_session_day(client, notification_game_id):
    owner = create_customer(client)['id']
    with database_engine().connect() as db:
        today = bangkok_today(db)
        # UTC-12 and UTC+14 cannot both share Bangkok's date at the same instant.
        db.execute(text("""SELECT set_config('TimeZone', CASE
            WHEN (now() AT TIME ZONE 'Etc/GMT+12')::date <> :today THEN 'Etc/GMT+12'
            ELSE 'Pacific/Kiritimati' END, true)"""), {'today': today})
        assert db.scalar(text('SELECT CURRENT_DATE')) != today

        released = seed_date_only_skin(db, owner, notification_game_id, release_days=0)
        upcoming = seed_date_only_skin(db, owner, notification_game_id, release_days=1)
        ending = seed_date_only_skin(db, owner, notification_game_id, release_days=-2, sale_end_days=1)
        expired = seed_date_only_skin(db, owner, notification_game_id, release_days=-2, sale_end_days=-1)

        assert set(schedule(db, released)) == {'NEW_SKIN'}
        starting_events = schedule(db, upcoming)
        ending_events = schedule(db, ending)
        assert set(starting_events) == {'GAME_REMINDER'}
        assert set(ending_events) == {'NEW_SKIN', 'GAME_END_REMINDER'}
        assert schedule(db, expired) == {}
        assert recipients(db, starting_events['GAME_REMINDER']) == [owner]
        assert recipients(db, ending_events['GAME_END_REMINDER']) == [owner]


@pytest.mark.parametrize('new_end_days,expected_delivery', [(None, False), (4, False), (1, True)])
def test_queued_end_reminder_rechecks_verified_end_window(client, notification_game_id, new_end_days, expected_delivery):
    owner = create_customer(client)['id']
    with database_engine().connect() as db:
        slug = seed_date_only_skin(db, owner, notification_game_id, release_days=-1, sale_end_days=1)
        end_reminder = schedule(db, slug)['GAME_END_REMINDER']
        sale_end_date = bangkok_today(db) + timedelta(days=new_end_days) if new_end_days is not None else None
        db.execute(text('UPDATE game_content_details SET sale_end_date=:sale_end_date '
                        'WHERE article_slug=:slug'), {'sale_end_date': sale_end_date, 'slug': slug})
        assert recipients(db, end_reminder) == ([owner] if expected_delivery else [])
