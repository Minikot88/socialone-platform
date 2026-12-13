"""Customer recovery acceptance using the isolated PostgreSQL rehearsal."""

import re
import time
from contextlib import closing
from uuid import uuid4

import pytest
from conftest import CatalogTestEngine
from fastapi.testclient import TestClient
from sqlalchemy import text

import socialone
from app.api.v1 import customer_security


@pytest.fixture
def recovery_client(client, monkeypatch):
    state = client.app.state
    with state.engine.connect() as connection:
        transaction = connection.begin()
        try:
            with monkeypatch.context() as patch:
                patch.setattr(state, 'engine', CatalogTestEngine(connection))
                yield client
        finally:
            transaction.rollback()


def test_recovery_retries_after_delivery_failure_and_revokes_all_sessions(recovery_client, monkeypatch):
    client = recovery_client
    email = f'recovery-{uuid4().hex}@local.test'
    original_password = f'Synthetic-{uuid4().hex}'
    new_password = f'Synthetic-{uuid4().hex}'
    delivered = []
    delivery_attempts = 0

    class CaptureMail:
        def __init__(self, host, port, timeout):
            assert (host, port, timeout) == ('127.0.0.1', 2525, 3)

        def __enter__(self):
            return self

        def __exit__(self, *_error):
            return False

        def send_message(self, message):
            nonlocal delivery_attempts
            delivery_attempts += 1
            if delivery_attempts == 1:
                raise OSError('Synthetic recovery mail failure')
            if message['To'] != email:
                pytest.fail('Recovery mail addressed to the wrong recipient', pytrace=False)
            match = re.search(
                r'^http://127\.0\.0\.1:18015/v4/th/recovery#([A-Za-z0-9_-]{43})$',
                message.get_content(), re.MULTILINE,
            )
            if match is None:
                pytest.fail('Recovery mail did not contain the expected localized link', pytrace=False)
            delivered.append(match[1])

    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', '2525')
    monkeypatch.setattr(customer_security.smtplib, 'SMTP', CaptureMail)

    registration = client.post('/api/v1/register', json={
        'name': 'Recovery Rehearsal', 'email': email, 'password': original_password,
    })
    assert registration.status_code == 200
    account_params = {'id': registration.json()['user']['id']}
    credentials = {'email': email, 'password': original_password}
    request_recovery = '/api/v1/customer/recovery/request'
    reset_password = '/api/v1/customer/recovery/reset'
    sessions = '/api/v1/customer/sessions'
    origin_headers = {'Origin': client.headers['Origin']}

    with (
        closing(TestClient(client.app, base_url=client.base_url, headers=origin_headers)) as guest,
        closing(TestClient(client.app, base_url=client.base_url, headers=origin_headers)) as second_session,
    ):
        assert second_session.post('/api/v1/login', json=credentials).status_code == 200
        assert second_session.get(sessions).status_code == 200
        active_sessions = client.get(sessions)
        assert active_sessions.status_code == 200
        session_count = len(active_sessions.json()['sessions'])
        assert session_count == 2
        assert guest.get(sessions).status_code == 401

        clock = [time.monotonic()]
        with monkeypatch.context() as rate_limit_clock:
            rate_limit_clock.setattr(socialone.time, 'monotonic', lambda: clock[0])
            assert guest.post(request_recovery, json={'email': email}).status_code == 202
            assert delivery_attempts == 1
            with client.app.state.engine.connect() as db:
                assert db.scalar(text('SELECT count(*) FROM customer_password_resets WHERE user_id=:id'), account_params) == 0

            # Per-email recovery quota is intentionally consumed even when mail
            # delivery fails; the public request remains non-enumerating (202).
            assert guest.post(request_recovery, json={'email': email}).status_code == 202
            assert delivery_attempts == 1
            clock[0] += 61
            assert guest.post(request_recovery, json={'email': email}).status_code == 202
            assert delivery_attempts == 2
        assert len(delivered) == 1
        reset = {'token': delivered.pop(), 'password': new_password}
        assert guest.post(reset_password, json=reset).status_code == 200
        assert guest.post(reset_password, json=reset).status_code == 400
        assert client.get(sessions).status_code == 401
        assert second_session.get(sessions).status_code == 401
        assert guest.post('/api/v1/login', json=credentials).status_code == 401
        assert guest.post('/api/v1/login', json={'email': email, 'password': new_password}).status_code == 200

    with client.app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM audit_log WHERE actor_id=:id AND action='password_reset'"),
                         account_params) == 1
