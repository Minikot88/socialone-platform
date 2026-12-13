"""Affiliate outbox contracts and isolated in-app delivery regression tests."""
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import login_customer
from test_postgres_runtime import create_customer

from app.affiliate_alerts import (
    NEW_OFFER,
    PRICE_CHANGE,
    _eligible,
    enqueue_offer_alerts,
)
from app.main import app
from app.workers.marketplace import deliver_notifications

SOURCE = 'affiliate-alerts.merchant.example'
DESTINATION = 'affiliate-alerts.go.example'


@pytest.fixture
def allowed_hosts(monkeypatch):
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', SOURCE)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', DESTINATION)


def _user(db, *, suspended=False):
    return db.scalar(text("""INSERT INTO users(email,name,password,role,suspended)
        VALUES(:email,'Affiliate alerts test','unused-local-placeholder','customer',:suspended) RETURNING id"""),
        {'email': f'qa-affiliate-{uuid4().hex}@local.test', 'suspended': int(suspended)})


def _offer(db, creator, category, *, offer_type='gear', destination=DESTINATION):
    return db.scalar(text("""INSERT INTO affiliate_offers(type,provider_name,provider_product_id,title,category,
        merchant,description,price_minor,currency,region,subscription_period,renewal_terms,cancellation_info,
        source_name,source_url,last_updated,destination_url,created_by,updated_by)
        VALUES (:type,'Synthetic merchant',:key,'Synthetic alert item',:category,'Synthetic merchant',
        'Isolated QA record',1000,'THB','TH',:terms,:terms,:terms,'Synthetic source',:source,now(),:url,:actor,:actor)
        RETURNING id"""), {'key': uuid4().hex, 'category': category, 'actor': creator, 'type': offer_type,
                            'terms': 'Monthly' if offer_type == 'membership' else None,
                            'source': f'https://{SOURCE}/test', 'url': f'https://{destination}/test'})


def _approve(db, offer, creator, reviewer, *, price=None):
    review = db.execute(text("""INSERT INTO affiliate_offer_reviews(offer_id,fingerprint,submitted_by,decided_by,
        state,decided_at,previous_price_minor,proposed_price_minor)
        SELECT id,repeat('a',64),:creator,:reviewer,'approved',clock_timestamp(),
            CASE WHEN CAST(:price AS bigint) IS NOT NULL THEN price_minor END,:price
        FROM affiliate_offers WHERE id=:offer RETURNING id,decided_at"""),
        {'offer': offer, 'creator': creator, 'reviewer': reviewer, 'price': price}).one()
    db.execute(text("""UPDATE affiliate_offers SET state='published',published_at=:published,
        reviewed_by=:reviewer,price_minor=coalesce(:price,price_minor) WHERE id=:offer"""),
        {'offer': offer, 'published': review.decided_at, 'reviewer': reviewer, 'price': price})
    return review.id


def _interest(db, user_id, offer_id, *, saved=True, subscribed=True):
    db.execute(text("""INSERT INTO affiliate_interests(user_id,offer_id,saved_at,viewed_at,subscribed_at)
        VALUES(:user,:offer,CASE WHEN :saved THEN now()-interval '1 minute' END,now(),
            CASE WHEN :subscribed THEN now()-interval '1 minute' END)"""),
        {'user': user_id, 'offer': offer_id, 'saved': saved, 'subscribed': subscribed})


def _preferences(db, user_id, *, promotions=True, new_products=True, price_changes=True):
    db.execute(text("""INSERT INTO market_preferences(user_id,promotions,new_products,price_changes)
        VALUES(:user,:promotions,:new_products,:price_changes)"""),
        {'user': user_id, 'promotions': promotions, 'new_products': new_products, 'price_changes': price_changes})


def _outbox(db, review):
    return db.execute(text('SELECT * FROM market_outbox WHERE affiliate_review_id=:review'),
                      {'review': review}).mappings().one()


def _deliver(engine):
    with engine.begin() as db:
        deliver_notifications(db)


def _recipients(db, event):
    return db.scalars(text('SELECT user_id FROM market_notifications WHERE event_id=:event'),
                      {'event': event}).all()


def test_affiliate_alert_policy_blocks_preview_and_revoked_domain(allowed_hosts, monkeypatch):
    offer = {'title': 'Synthetic headset', 'merchant': 'Local fixture', 'source_name': 'Fixture source',
             'provider_name': 'Fixture seller', 'provider_product_id': 'test',
             'source_url': f'https://{SOURCE}/test', 'destination_url': f'https://{DESTINATION}/test'}
    assert _eligible(offer, fixtures=True)
    assert not _eligible(offer, fixtures=False)
    monkeypatch.delenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS')
    assert not _eligible(offer, fixtures=True)


def test_new_affiliate_offer_needs_related_subscription_and_promotion_consent(client, allowed_hosts):
    engine = app.state.engine
    opted_in = create_customer(client)
    saved_only = create_customer(client)
    category = uuid4().hex
    with engine.begin() as db:
        creator, reviewer = _user(db), _user(db)
        related = [_offer(db, creator, category), _offer(db, creator, category.upper())]
        wrong_type = _offer(db, creator, category, offer_type='membership')
        wrong_category = _offer(db, creator, uuid4().hex)
        revoked_anchor = _offer(db, creator, category, destination='revoked.go.example')
        for offer in [*related, wrong_type, wrong_category, revoked_anchor]:
            _approve(db, offer, creator, reviewer)
        for offer in related:
            _interest(db, opted_in['id'], offer)
        _preferences(db, opted_in['id'])
        _interest(db, saved_only['id'], related[0], subscribed=False)
        _preferences(db, saved_only['id'])
        viewed_only = _user(db)
        _interest(db, viewed_only, related[0], saved=False, subscribed=False)
        _preferences(db, viewed_only)
        for offer in [wrong_type, wrong_category, revoked_anchor]:
            user = _user(db)
            _interest(db, user, offer)
            _preferences(db, user)
        for preferences in [{'promotions': False}, {'new_products': False}]:
            user = _user(db)
            _interest(db, user, related[0])
            _preferences(db, user, **preferences)

        target = _offer(db, creator, category)
        exact = _user(db)
        _interest(db, exact, target)
        _preferences(db, exact)
        review = _approve(db, target, creator, reviewer)
        enqueue_offer_alerts(db, target, review, price_change=True)  # Ignore the wrong event type.
        enqueue_offer_alerts(db, related[0], review, price_change=False)  # Never reuse another offer's review.
        assert db.scalar(text('SELECT count(*) FROM market_outbox WHERE affiliate_review_id=:review'),
                         {'review': review}) == 0
        enqueue_offer_alerts(db, target, review, price_change=False)
        enqueue_offer_alerts(db, target, review, price_change=False)
        event = _outbox(db, review)
        assert event['kind'] == NEW_OFFER
        assert event['reference'] == f'affiliate-offer:{target}:{review}'
        assert event['user_id'] is event['game'] is event['product_id'] is None

    with engine.connect() as db:
        deliver_notifications(db)
        assert _recipients(db, event['id']) == [opted_in['id']]
        db.rollback()
    with engine.connect() as db:
        assert _recipients(db, event['id']) == []
    _deliver(engine)
    _deliver(engine)
    with engine.connect() as db:
        assert _recipients(db, event['id']) == [opted_in['id']]

    other_inbox = client.get('/api/v1/market/notifications').json()
    assert all(item['event_id'] != event['id'] for item in other_inbox['items'])
    account = login_customer(client, opted_in)
    inbox = client.get('/api/v1/market/notifications').json()
    notice, = (item for item in inbox['items'] if item['event_id'] == event['id'])
    assert notice['read_at'] is None
    post(client, 'market/notifications/read', {'event_id': event['id']}, account['csrf'])
    inbox = client.get('/api/v1/market/notifications').json()
    notice, = (item for item in inbox['items'] if item['event_id'] == event['id'])
    assert notice['read_at'] is not None


def test_affiliate_price_alert_requires_continuous_exact_offer_subscription(client, allowed_hosts):
    engine = app.state.engine
    with engine.begin() as db:
        creator, reviewer = _user(db), _user(db)
        category = uuid4().hex
        target = _offer(db, creator, category)
        _approve(db, target, creator, reviewer)
        neighbor = _offer(db, creator, category)
        _approve(db, neighbor, creator, reviewer)
        recipient, repriced_optout, canceled, restarted, late = [_user(db) for _ in range(5)]
        for user in [recipient, repriced_optout, canceled, restarted]:
            _interest(db, user, target)
        _preferences(db, repriced_optout, price_changes=False)
        _interest(db, late, target, subscribed=False)
        unrelated = _user(db)
        _interest(db, unrelated, neighbor)
        _preferences(db, unrelated)
        suspended = _user(db, suspended=True)
        _interest(db, suspended, target)

        review = _approve(db, target, creator, reviewer, price=900)
        enqueue_offer_alerts(db, target, review, price_change=False)
        enqueue_offer_alerts(db, target, review, price_change=True)
        enqueue_offer_alerts(db, target, review, price_change=True)
        event = _outbox(db, review)
        assert event['kind'] == PRICE_CHANGE
        assert event['reference'] == f'affiliate-offer:{target}:{review}'

    with engine.begin() as db:
        db.execute(text('UPDATE affiliate_interests SET subscribed_at=NULL WHERE user_id IN (:canceled,:restarted)'),
                   {'canceled': canceled, 'restarted': restarted})
        db.execute(text('''UPDATE affiliate_interests SET subscribed_at=clock_timestamp()
            WHERE user_id IN (:restarted,:late)'''), {'restarted': restarted, 'late': late})
    _deliver(engine)
    _deliver(engine)
    with engine.connect() as db:
        assert _recipients(db, event['id']) == [recipient]


@pytest.mark.parametrize('withdrawal', ['archived', 'revoked_domain', 'superseded'])
def test_affiliate_alert_skips_unavailable_or_stale_price(client, allowed_hosts, monkeypatch, withdrawal):
    engine = app.state.engine
    with engine.begin() as db:
        creator, reviewer, recipient = _user(db), _user(db), _user(db)
        target = _offer(db, creator, uuid4().hex)
        _approve(db, target, creator, reviewer)
        _interest(db, recipient, target)
        review = _approve(db, target, creator, reviewer, price=900)
        enqueue_offer_alerts(db, target, review, price_change=True)
        event = _outbox(db, review)
        if withdrawal == 'archived':
            db.execute(text("UPDATE affiliate_offers SET state='archived' WHERE id=:id"), {'id': target})
        if withdrawal == 'superseded':
            later = _approve(db, target, creator, reviewer, price=850)
            enqueue_offer_alerts(db, target, later, price_change=True)
            current_event = _outbox(db, later)
    if withdrawal == 'revoked_domain':
        monkeypatch.delenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS')

    _deliver(engine)
    with engine.connect() as db:
        assert _recipients(db, event['id']) == []
        assert _outbox(db, review)['processed_at'] is not None
        if withdrawal == 'superseded':
            assert _recipients(db, current_event['id']) == [recipient]
