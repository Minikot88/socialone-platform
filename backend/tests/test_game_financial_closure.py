"""Mock-only game outcomes and fixture status observations; never a provider purchase."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_financial_closure import fund, wallet
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

import game_topup
import term24
from app.database.legacy_contract import DomainConnection
from app.main import app
from app.workers.celery_app import domain


def game(client, owner, live=False):
    pid = post(client, 'admin/game-fixture', {'code': 'CLOSURE-' + uuid4().hex[:12], 'external_id': '1',
               'game_name': 'Synthetic financial game', 'name': 'Synthetic package', 'cost': '1.00',
               'description': 'Isolated rehearsal fixture'}, owner['csrf'])['id']
    post(client, 'admin/game-price', {'id': pid, 'amount': 200, 'confirmed': True}, owner['csrf'])
    post(client, 'admin/game-publish', {'id': pid, 'publish': 1, 'note': 'Synthetic isolated package approval'}, owner['csrf'])
    if live:
        with app.state.engine.begin() as db:
            db.execute(text("UPDATE game_products SET source='live' WHERE id=(SELECT game_id FROM game_packages WHERE id=:id)"), {'id': pid})
    return pid


def test_mock_game_cancellation_and_terminal_results_never_double_credit(client):
    customer = create_customer(client)
    owner = admin_login(client)
    pid = game(client, owner)
    post(client, 'admin/game-price', {'id': 999999999, 'amount': 200, 'confirmed': True}, owner['csrf'], 404)
    post(client, 'admin/game-price', {'id': pid, 'amount': 200, 'mode': 'unsupported', 'confirmed': True}, owner['csrf'], 400)
    post(client, 'admin/game-price', {'id': pid, 'amount': 200, 'promotion': 200, 'confirmed': True}, owner['csrf'], 400)
    # DomainRoute maps malformed non-login payloads to HTTP 400 before dispatch.
    post(client, 'admin/game-price', {'id': pid, 'amount': 300}, owner['csrf'], 400)
    post(client, 'admin/game-price', {'id': pid, 'amount': 300, 'confirmed': False}, owner['csrf'], 400)
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT retail FROM game_packages WHERE id=:pid'), {'pid': pid}) == 200
    post(client, 'admin/game-finalize', {'id': 999999999, 'status': 'success'}, owner['csrf'], 404)
    post(client, 'admin/game-finalize', {'id': 999999999, 'status': 'unsupported'}, owner['csrf'], 400)
    user = login_customer(client, customer)
    fund(client, user)
    body = {'package_id': pid, 'uid': 'isolated-player', 'expected_total': 200, 'reference': uuid4().hex}
    post(client, 'game-order', {**body, 'reference': 'invalid reference ' + uuid4().hex}, user['csrf'], 400)
    order = post(client, 'game-order', body, user['csrf'])
    post(client, 'game-order', {**body, 'uid': 'changed-player'}, user['csrf'], 409)
    assert wallet(client)['balance'] == 9800
    owner = admin_login(client)
    cancel = {'id': order['id'], 'status': 'canceled'}
    post(client, 'admin/game-finalize', cancel, owner['csrf'])
    post(client, 'admin/game-finalize', cancel, owner['csrf'])
    post(client, 'admin/game-finalize', {**cancel, 'status': 'success'}, owner['csrf'], 409)
    login_customer(client, customer)
    assert wallet(client)['balance'] == 10000
    assert sum(r['amount'] for r in wallet(client)['ledger'] if r['kind'] == 'game_refund') == 200


@pytest.mark.parametrize('code,status,state', [('UNAUTHORIZED',401,'paused_auth'), ('RATE_LIMITED',429,'scheduled'),
    ('UPSTREAM_TIMEOUT',504,'scheduled'), ('INVALID_RESPONSE',502,'pending_review'), ('identity',409,'pending_review')])
def test_observed_status_errors_never_guess_a_refund_or_charge(client, monkeypatch, code, status, state):
    owner = admin_login(client)
    pid = game(client, owner, live=True)
    provider_id = str(uuid4().int % 10**15 + 1)
    with app.state.engine.begin() as connection:
        db = DomainConnection(connection)
        item = game_topup.offer(db, pid, __import__('server'))
        oid = game_topup.create_order(db, owner['id'], item, 'fixture-player', 0, 'OBSERVED', 'pending', 'fixture:' + uuid4().hex)
        db.execute('UPDATE game_orders SET provider_order_id=? WHERE id=?', (provider_id, oid))
        db.execute('INSERT INTO game_poll_queue(order_id,actor,due,deadline) VALUES(?,?,?,?)', (oid, owner['id'],1000,2000))
    monkeypatch.setattr(term24, 'enabled', lambda: True)
    def response(self, identifier):
        assert identifier == provider_id
        if code == 'identity':
            return {'id': provider_id, 'status': 'paid', 'provider_status': 'paid', 'price': '1.00', 'refunded': False, 'uid': 'different-player'}
        raise term24.ProviderError(code, status)
    monkeypatch.setattr(term24.Term24ReadOnly, 'status', response)
    with domain() as api:
        assert game_topup.poll_once(api, 1001)
    with app.state.engine.connect() as db:
        row = db.execute(text('SELECT state,due,attempts FROM game_poll_queue WHERE order_id=:id'), {'id': oid}).one()
        assert row.state == state and row.attempts == 1
        if state == 'scheduled':
            assert row.due > 1001
        assert db.scalar(text('SELECT count(*) FROM game_provider_ledger WHERE order_id=:id'), {'id': oid}) == 0


def test_live_intent_fixture_is_held_once_and_preserves_balance_without_dispatch(client, monkeypatch):
    owner = admin_login(client)
    pid = game(client, owner, live=True)
    body = {'package_id': pid, 'uid': 'fixture-player', 'cap': '2.00', 'reason': 'Synthetic no-dispatch test approval'}
    with monkeypatch.context() as patch:
        patch.setattr(game_topup, 'live_preflight', lambda *args: {'cost': '1.00', 'balance': '0.00'})
        post(client, 'admin/game-live-intent', body, owner['csrf'], 409)
    barrier = Barrier(2)
    calls = []
    def preflight(*args):
        calls.append(1)
        barrier.wait(timeout=10)
        return {'cost': '1.00', 'balance': '10.00'}
    monkeypatch.setattr(game_topup, 'live_preflight', preflight)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(client, 'admin/game-live-intent', body, owner['csrf']), range(2)))
    assert results[0]['id'] == results[1]['id'] and all(r['dispatched'] is False for r in results)
    assert len(calls) == 2
    assert post(client, 'admin/game-live-intent', body, owner['csrf'])['id'] == results[0]['id']
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM game_orders WHERE id=:id'), {'id': results[0]['id']}) == 1
        assert db.scalar(text('SELECT count(*) FROM game_provider_ledger WHERE order_id=:id'), {'id': results[0]['id']}) == 0


def test_live_intent_repricing_during_read_preflight_requires_new_review(client, monkeypatch):
    owner = admin_login(client)
    pid = game(client, owner, live=True)
    def preflight(*args):
        with app.state.engine.begin() as db:
            db.execute(text('UPDATE game_packages SET retail=201 WHERE id=:id'), {'id': pid})
        return {'cost': '1.00', 'balance': '10.00'}
    monkeypatch.setattr(game_topup, 'live_preflight', preflight)
    post(client, 'admin/game-live-intent', {'package_id': pid, 'uid': 'fixture-player', 'cap': '2.00',
         'reason': 'Synthetic no-dispatch price race'}, owner['csrf'], 409)
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM game_orders WHERE package_id=:id'), {'id': pid}) == 0
