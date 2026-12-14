"""Exercise the notification contract against the isolated V4 database."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import checkout_quote, post
from test_marketplace_runtime import admin_login, login_customer, product_fixture
from test_postgres_runtime import create_customer

from app.main import app
from app.workers.celery_app import market_notifications
from app.workers.marketplace import deliver_notifications


def inbox(client):
    response = client.get('/api/v1/market/notifications')
    assert response.status_code == 200
    return response.json()


def deliver_notifications_in_test_transaction():
    """Run delivery against the isolated_catalog_client savepoint, not a second engine."""
    with app.state.engine.begin() as db:
        deliver_notifications(db)


def test_isolated_notification_delivery_uses_the_test_engine(monkeypatch):
    marker = object()
    received = []

    class Engine:
        @contextmanager
        def begin(self):
            yield marker

    monkeypatch.setattr(app.state, 'engine', Engine(), raising=False)
    monkeypatch.setattr(__import__(__name__), 'deliver_notifications', received.append)
    deliver_notifications_in_test_transaction()
    assert received == [marker]


def test_transactional_events_and_customer_isolation(client):
    customer = create_customer(client)
    csrf = customer['csrf']
    ref = str(uuid4())
    payment = {'amount': 2000, 'channel': 'demo-wallet', 'request_id': ref}
    post(client, 'payment', payment, csrf)
    post(client, 'payment', payment, csrf)
    assert inbox(client)['unread'] == 0
    market_notifications()
    market_notifications()
    result = inbox(client)
    assert result['unread'] == 2
    assert {item['kind'] for item in result['items']} == {'PAYMENT', 'WALLET'}
    notice = result['items'][0]['event_id']
    other = create_customer(client)
    # A different signed-in customer cannot mark someone else's notice read.
    post(client, 'market/notifications/read', {'event_id': notice}, other['csrf'])
    assert inbox(client)['items'] == []
    customer = login_customer(client, customer)
    csrf = customer['csrf']
    assert inbox(client)['unread'] == 2
    post(client, 'market/notifications/read', {'event_id': notice}, csrf)
    assert inbox(client)['unread'] == 1
    assert len(inbox(client)['items']) == 2
    assert client.get('/api/v1/admin-center/lists/notifications').status_code == 403
    create_customer(client)
    assert inbox(client)['items'] == []


def test_catalog_audience_and_preferences(isolated_catalog_client):
    client = isolated_catalog_client
    customer = create_customer(client)
    game = 'Local-' + uuid4().hex[:12]
    post(client, 'market/follows', {'game': game, 'enabled': True}, customer['csrf'])
    owner = admin_login(client)
    product_id, product = product_fixture(client, owner, game=game, reviewed=True)
    customer = login_customer(client, customer)
    post(client, f'shop/products/{product_id}/wishlist', {'enabled': True}, customer['csrf'])
    owner = admin_login(client)
    changed = {**product, 'price': product['price'] + 100}
    post(client, 'shop/staff/products', changed, owner['csrf'])
    post(client, 'shop/staff/products', changed, owner['csrf'])
    deliver_notifications_in_test_transaction()
    customer = login_customer(client, customer)
    assert sorted(item['kind'] for item in inbox(client)['items']) == ['NEW_PRODUCT', 'PRICE_CHANGE']
    post(client, 'market/preferences', {'price_changes': False}, customer['csrf'])
    owner = admin_login(client)
    post(client, 'shop/staff/products', {**changed, 'price': 1800}, owner['csrf'])
    deliver_notifications_in_test_transaction()
    login_customer(client, customer)
    assert len(inbox(client)['items']) == 2


def test_worker_rolls_back_delivery_and_resumes(client):
    from app.workers.marketplace import deliver_notifications

    customer = create_customer(client)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, customer['csrf'])
    with app.state.engine.connect() as db:
        deliver_notifications(db)
        db.rollback()
    assert inbox(client)['unread'] == 0
    with ThreadPoolExecutor(2) as workers:
        assert list(workers.map(lambda _: market_notifications(), range(2))) == [None, None]
    assert inbox(client)['unread'] == 2
    admin_login(client)
    status = client.get('/api/v1/admin-center/lists/notifications?status=delivered').json()
    assert any(event['status'] == 'delivered' and event['recipients'] for event in status['rows'])
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM market_notifications WHERE user_id=:id'), {'id': customer['id']}) == 2


def test_celery_worker_restart_processes_events_created_while_offline(client):
    from time import monotonic, sleep

    from celery import Celery
    from celery.contrib.testing.worker import start_worker

    probe = Celery('notification-rehearsal', broker='memory://')
    task = probe.task(name=market_notifications.name, ignore_result=True, acks_late=True)(market_notifications.run)
    customer = create_customer(client)
    with start_worker(probe, perform_ping_check=False, pool='solo'):
        task.delay()
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, customer['csrf'])
    assert inbox(client)['unread'] == 0
    with start_worker(probe, perform_ping_check=False, pool='solo'):
        task.delay()
        task.delay()
        deadline = monotonic()+10
        while inbox(client)['unread'] == 0 and monotonic()<deadline:
            sleep(0.05)
    assert inbox(client)['unread'] == 2


def test_checkout_restock_orders_support_and_security_events(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'local-fixture-shop-key-unused-outside-test')
    customer = create_customer(client)
    post(client, 'payment', {'amount': 50000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, customer['csrf'])
    ticket = post(client, 'market/support/tickets', {'subject': 'Delivery status', 'message': 'Can you check?'}, customer['csrf'])['id']
    social_order = post(client, 'order', {'service_id': 101, 'target': 'https://example.invalid/local',
                                        'quantity': 1, 'request_id': uuid4().hex}, customer['csrf'])['order']
    owner = admin_login(client)
    product_id, product = product_fixture(client, owner, reviewed=True)
    stock = f'shop/staff/products/{product_id}/stock'
    code = 'LOCAL-FIXTURE-' + uuid4().hex
    post(client, stock, {'codes': [code]}, owner['csrf'])
    mock = post(client, 'admin/game-fixture', {'code': uuid4().hex[:12], 'external_id': '001',
                'game_name': 'Fixture game', 'name': 'Fixture package', 'cost': '2',
                'description': 'Local game fixture'}, owner['csrf'])
    package_id = mock['id']
    post(client, 'admin/game-price', {'id': package_id, 'amount': 950, 'confirmed': True}, owner['csrf'])
    post(client, 'admin/game-publish', {'id': package_id, 'publish': 1, 'note': 'Local test data reviewed'}, owner['csrf'])
    post(client, f'market/support/tickets/{ticket}/messages', {'message': 'A private support reply.'}, owner['csrf'])
    customer = login_customer(client, customer)
    post(client, f'shop/products/{product_id}/wishlist', {'enabled': True}, customer['csrf'])
    request = {'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, product_id)['quote_hash']}
    order = post(client, f'shop/products/{product_id}/checkout', request, customer['csrf'])
    assert post(client, f'shop/products/{product_id}/checkout', request, customer['csrf']) == order
    game_order = post(client, 'game-order', {'package_id': package_id, 'uid': '000012',
                      'reference': uuid4().hex, 'expected_total': 950}, customer['csrf'])['id']
    owner = admin_login(client)
    post(client, 'admin/advance', {'order_id': social_order, 'expected_status': 'pending'}, owner['csrf'])
    post(client, 'admin/game-finalize', {'id': game_order, 'status': 'canceled'}, owner['csrf'])
    post(client, stock, {'codes': ['NEXT-' + uuid4().hex]}, owner['csrf'])
    post(client, f"shop/staff/orders/{order['id']}/refund", {'reason': 'Local verification refund'}, owner['csrf'])
    customer = login_customer(client, customer)
    new_password = 'RotatedLocalTest123!'
    post(client, 'password', {'current': 'OnlyForLocalTest123!', 'password': new_password}, customer['csrf'])
    post(client, 'login', {'email': customer['email'], 'password': new_password}, '')
    deliver_notifications_in_test_transaction()
    deliver_notifications_in_test_transaction()
    notices = inbox(client)['items']
    kinds = Counter(notice['kind'] for notice in notices)
    assert kinds['ORDER_STATUS'] == 4 and kinds['GAME_TOPUP'] == 2
    assert kinds['REFUND'] == 2 and kinds['ORDER_COMPLETED'] == 1
    assert kinds['PRODUCT_RESTOCKED'] == kinds['SUPPORT_REPLY'] == kinds['SECURITY_ALERT'] == 1
    assert any(notice['title'].startswith(product['name']) for notice in notices if notice['kind'] == 'PRODUCT_RESTOCKED')
    assert all(code not in notice['title'] and '000012' not in notice['title']
               and 'private support reply' not in notice['title'] for notice in notices)


def test_scheduled_game_content_and_promotion_preference(client):
    first = create_customer(client)
    second = create_customer(client)
    game = 'Local-' + uuid4().hex[:10]
    for customer in (first, second):
        signed_in = login_customer(client, customer)
        post(client, 'market/follows', {'game': game, 'enabled': True}, signed_in['csrf'])
    post(client, 'market/preferences', {'game_reminders': False, 'game_updates': False,
                                        'promotions': True}, signed_in['csrf'])
    owner = admin_login(client)
    now = datetime.now(UTC)
    slugs = {}
    for category, start, publish in (('event', 2, 0), ('skin', -1, 0), ('promotion', -1, 0), ('future', 30, 25)):
        slugs[category] = 'local-' + uuid4().hex[:14]
        post(client, 'market/staff/articles', {
            'slug': slugs[category], 'title': category.capitalize(), 'category': 'event' if category == 'future' else category,
            'game': '' if category == 'promotion' else game, 'summary': 'Fixture', 'body': 'Fixture',
            'verified': True, 'source_url': 'https://example.test/official', 'state': 'scheduled',
            'publish_at': (now+timedelta(hours=publish)).isoformat(), 'starts_at': (now+timedelta(hours=start)).isoformat(),
        }, owner['csrf'])
    market_notifications()
    market_notifications()
    login_customer(client, first)
    assert {n['kind'] for n in inbox(client)['items']} == {'GAME_REMINDER', 'NEW_SKIN'}
    login_customer(client, second)
    assert [n['kind'] for n in inbox(client)['items']] == ['PROMOTION']
    # Advance the scheduled article via the domain's persisted schedule, without sleeps.
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE market_articles SET starts_at=now()-interval '1 second' WHERE slug=:slug"),
                   {'slug': slugs['event']})
    market_notifications()
    login_customer(client, first)
    newest = client.get('/api/v1/market/notifications?limit=1').json()
    assert newest['items'][0]['kind'] == 'GAME_EVENT'
    older = client.get(f"/api/v1/market/notifications?before={newest['next_before']}").json()
    assert {n['kind'] for n in older['items']} == {'GAME_REMINDER', 'NEW_SKIN'}
    assert client.get('/api/v1/market/notifications/unread').json() == {'unread': 3}


def test_archived_editorial_outbox_resumes_after_same_slug_is_republished(client):
    from app.workers import marketplace as notification_worker

    follower = create_customer(client)
    reviewer = create_customer(client)
    owner = admin_login(client)

    game = 'mkt08-fixture-' + uuid4().hex[:10]
    slug = 'mkt08-archive-republish-' + uuid4().hex[:12]
    article = {
        'slug': slug, 'title': 'Fixture event', 'summary': 'Fixture summary', 'body': 'Fixture body',
        'category': 'event', 'game': game, 'region': 'Test',
        'source_url': 'https://example.test/event', 'verified': True,
        'starts_at': (datetime.now(UTC) + timedelta(hours=20)).isoformat(),
        'publication_verified': True, 'state': 'draft',
    }
    event_id = None
    role = None
    try:
        role = post(client, 'admin/role', {
            'name': 'MKT-08 publication reviewer ' + uuid4().hex,
            'permissions': ['publish'],
        }, owner['csrf'])
        post(client, 'admin/role-assignment', {
            'id': reviewer['id'], 'role_id': role['id'],
        }, owner['csrf'])
        follower = login_customer(client, follower)
        post(client, 'market/follows', {'game': game, 'enabled': True}, follower['csrf'])

        owner = admin_login(client)
        post(client, 'market/staff/articles', article, owner['csrf'])
        review = post(client, 'admin-center/reviews', {
            'entity': 'content', 'reference': slug,
        }, owner['csrf'])
        reviewer = login_customer(client, reviewer)
        post(client, f"admin-center/reviews/{review['id']}/decision", {'decision': 'approve'}, reviewer['csrf'])

        # Queue the scheduled reminder without running delivery, so the archive
        # transition occurs while this event is reproducibly pending.
        with app.state.engine.begin() as db:
            db.execute(notification_worker.SCHEDULED, {
                'fixtures': True, 'batch': notification_worker.BATCH_SIZE,
            })
            event_id = db.scalar(text("""SELECT id FROM market_outbox
                WHERE reference=:slug AND kind='GAME_REMINDER'"""), {'slug': slug})
            assert event_id is not None

        owner = admin_login(client)
        post(client, 'admin-center/bulk/content', {'ids': [slug]}, owner['csrf'])
        market_notifications()
        with app.state.engine.connect() as db:
            assert db.scalar(text('SELECT processed_at FROM market_outbox WHERE id=:id'), {'id': event_id}) is None
            assert db.scalar(text('SELECT count(*) FROM market_notifications WHERE event_id=:id'), {'id': event_id}) == 0

        # The same archived slug can return to a reviewed draft. Its pending
        # outbox identity is refreshed and reused after independent approval.
        owner = admin_login(client)
        article['title'] = 'Republished fixture event'
        post(client, 'market/staff/articles', article, owner['csrf'])
        review = post(client, 'admin-center/reviews', {
            'entity': 'content', 'reference': slug,
        }, owner['csrf'])
        reviewer = login_customer(client, reviewer)
        post(client, f"admin-center/reviews/{review['id']}/decision", {'decision': 'approve'}, reviewer['csrf'])

        market_notifications()
        with app.state.engine.connect() as db:
            row = db.execute(text('SELECT id,processed_at FROM market_outbox WHERE reference=:slug AND kind=:kind'),
                             {'slug': slug, 'kind': 'GAME_REMINDER'}).one()
            assert row.id == event_id and row.processed_at is not None
            assert db.scalar(text('SELECT count(*) FROM market_notifications WHERE event_id=:id AND user_id=:user'),
                             {'id': event_id, 'user': follower['id']}) == 1

        market_notifications()
        with app.state.engine.connect() as db:
            assert db.scalar(text('SELECT count(*) FROM market_notifications WHERE event_id=:id'),
                             {'id': event_id}) == 1
    finally:
        # Preserve the CMS review trail but archive the test article, revoke its
        # temporary reviewer role, and remove only this test's outbox delivery.
        owner = admin_login(client)
        with app.state.engine.connect() as db:
            article_exists = db.scalar(text('SELECT 1 FROM market_articles WHERE slug=:slug'), {'slug': slug})
        if article_exists:
            post(client, 'admin-center/bulk/content', {'ids': [slug]}, owner['csrf'])
        if role is not None:
            post(client, 'admin/role-assignment', {
                'id': reviewer['id'], 'role_id': None,
            }, owner['csrf'])
            post(client, 'admin/role', {'id': role['id'], 'delete': True}, owner['csrf'])
        with app.state.engine.begin() as db:
            db.execute(text("""DELETE FROM market_notifications n USING market_outbox e
                WHERE n.event_id=e.id AND e.reference=:slug"""), {'slug': slug})
            db.execute(text('DELETE FROM market_outbox WHERE reference=:slug'), {'slug': slug})
            db.execute(text('DELETE FROM market_game_follows WHERE user_id=:user AND game=:game'),
                       {'user': follower['id'], 'game': game})


def test_failed_delivery_backoff_and_staff_recovery(client, monkeypatch):
    from app.workers import marketplace as worker

    customer = create_customer(client)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, customer['csrf'])
    params = {'uid': customer['id']}
    with monkeypatch.context() as patch:
        patch.setattr(worker, 'RECIPIENTS', text('SELECT :id, CAST(:fixtures AS boolean), 1/0'))
        market_notifications()
        market_notifications()  # Before next_attempt_at the same delivery is untouched.
        with app.state.engine.begin() as db:
            assert set(db.scalars(text('SELECT attempts FROM market_outbox WHERE user_id=:uid'), params)) == {1}
        for _ in range(worker.MAX_ATTEMPTS - 1):
            with app.state.engine.begin() as db:
                db.execute(text('UPDATE market_outbox SET next_attempt_at=now() WHERE user_id=:uid'), params)
            market_notifications()
    assert not inbox(client)['items']
    owner = admin_login(client)
    with app.state.engine.connect() as db:
        owned_ids = {str(event_id) for event_id in db.scalars(text('SELECT id FROM market_outbox WHERE user_id=:uid'), params)}
    failed = client.get('/api/v1/admin-center/lists/notifications?status=failed&size=100').json()['rows']
    targets = [item for item in failed if item['id'] in owned_ids]
    assert {item['label'] for item in targets} == {'PAYMENT', 'WALLET'}
    assert all(item['last_error'] == 'in_app_write_failed' for item in targets)
    for item in targets:
        endpoint = f"market/staff/notifications/{item['id']}/retry"
        post(client, endpoint, {}, owner['csrf'])
        post(client, endpoint, {}, owner['csrf'], 409)
    market_notifications()
    login_customer(client, customer)
    assert inbox(client)['unread'] == 2


def test_support_and_security_preferences_default_enabled_and_strict():
    from pydantic import ValidationError

    from app.api.v1.care import Preferences

    defaults = Preferences.model_validate({}).model_dump()
    assert defaults['support'] is True and defaults['security'] is True
    with pytest.raises(ValidationError):
        Preferences.model_validate({'support': 'false'})
    with pytest.raises(ValidationError):
        Preferences.model_validate({'security': False})


def test_support_security_preferences_gate_inbox_and_remain_account_owned(client):
    first = create_customer(client)
    second = create_customer(client)
    outsider = create_customer(client)
    first = login_customer(client, first)
    saved = post(client, 'market/preferences', {'support': False, 'security': True}, first['csrf'])
    assert saved['support'] is False and saved['security'] is True
    second = login_customer(client, second)
    post(client, 'market/preferences', {'security': False}, second['csrf'], 422)
    saved = client.get('/api/v1/market/preferences').json()
    assert saved['support'] is True and saved['security'] is True
    assert client.get('/api/v1/market/preferences').json()['support'] is True
    assert client.get('/api/v1/market/preferences').json()['security'] is True

    tickets = {}
    for account in (first, second):
        account = login_customer(client, account)
        tickets[account['id']] = post(client, 'market/support/tickets', {
            'subject': 'Notification preference check', 'message': 'Please confirm the update.',
        }, account['csrf'])['id']
        owner = admin_login(client)
        post(client, f"market/support/tickets/{tickets[account['id']]}/messages", {
            'message': 'The support update is ready.',
        }, owner['csrf'])

    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO audit_log(actor_id,action,subject)
            VALUES(:user,'password_change',CAST(:user AS text))"""), {'user': first['id']})
        db.execute(text("""INSERT INTO audit_log(actor_id,action,subject)
            VALUES(:user,'password_change',CAST(:user AS text))"""), {'user': second['id']})
    market_notifications()

    first = login_customer(client, first)
    first_kinds = {item['kind'] for item in inbox(client)['items']}
    assert first_kinds == {'SECURITY_ALERT'}
    second = login_customer(client, second)
    second_items = inbox(client)['items']
    assert {item['kind'] for item in second_items} == {'SUPPORT_REPLY', 'SECURITY_ALERT'}
    assert all(item['title'] in {'ทีมช่วยเหลือตอบคำร้องแล้ว', 'รหัสผ่านบัญชีของคุณถูกเปลี่ยน'}
               for item in second_items)
    outsider = login_customer(client, outsider)
    assert inbox(client)['items'] == []

    first = login_customer(client, first)
    # Re-enable support to prove subsequent replies are delivered; security stays mandatory.
    post(client, 'market/preferences', {'support': True}, first['csrf'])
    ticket = post(client, 'market/support/tickets', {
        'subject': 'Notification opt-in check', 'message': 'Please confirm another update.',
    }, first['csrf'])['id']
    owner = admin_login(client)
    post(client, f'market/support/tickets/{ticket}/messages', {
        'message': 'The second support update is ready.',
    }, owner['csrf'])
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO audit_log(actor_id,action,subject)
            VALUES(:user,'password_change',CAST(:user AS text))"""), {'user': first['id']})
    market_notifications()
    first = login_customer(client, first)
    assert {item['kind'] for item in inbox(client)['items']} == {'SUPPORT_REPLY', 'SECURITY_ALERT'}


@pytest.mark.parametrize('channel', ['email', 'line', 'discord', 'web_push'])
def test_external_delivery_requires_explicit_authority_configuration_and_consent(channel):
    from dataclasses import replace
    from unittest.mock import Mock

    from app.notifications import ExternalDelivery, ExternalRecipient

    adapter = Mock()
    recipient = ExternalRecipient(1, channel, 'verified-destination', verified=True, consented=True)
    configured = {channel: adapter}
    enabled = frozenset({channel})
    assert not ExternalDelivery(configured_adapters=configured).send_inbox_alert(1, 2, recipient)
    assert not ExternalDelivery(enabled).send_inbox_alert(1, 2, recipient)
    prepared = ExternalDelivery(enabled, configured)
    for invalid in (
        replace(recipient, consented=False), replace(recipient, verified=False),
        replace(recipient, user_id=3), replace(recipient, destination=''),
        replace(recipient, destination='   '), replace(recipient, destination='\t\n'),
        replace(recipient, destination=None), replace(recipient, destination=123),
    ):
        assert not prepared.send_inbox_alert(1, 2, invalid)
    adapter.send.assert_not_called()
    assert prepared.send_inbox_alert(1, 2, recipient)
    assert adapter.send.call_args.kwargs['idempotency_key'] == f'socialone:{channel}:1:2'


def test_external_delivery_rejects_unsupported_runtime_channel():
    from unittest.mock import Mock

    from app.notifications import ExternalDelivery, ExternalRecipient

    adapter = Mock()
    recipient = ExternalRecipient(1, 'sms', 'verified-destination', verified=True, consented=True)
    delivery = ExternalDelivery(frozenset({'sms'}), {'sms': adapter})

    assert not delivery.send_inbox_alert(1, 2, recipient)
    adapter.send.assert_not_called()
