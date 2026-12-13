"""Offline checks for the main loopback storefront and its session boundary."""

from http.cookies import SimpleCookie
from unittest.mock import MagicMock, Mock

import pytest
from fastapi import Request
from fastapi.testclient import TestClient

from app import main
from app.api.v1 import compatibility, customer_security
from socialone import session_digest

MAIN = 'http://localhost:8000'
ROLLBACK = 'http://localhost:18014'
QA = 'http://localhost:18015'
DATA = {'email': 'loopback@example.invalid', 'password': 'synthetic-password'}
MAIN_COOKIE = 'socialone_v4_session_8000'
OLDER_COOKIE = 'socialone_v4_session'


def test_default_port_redirects_to_vue_and_serves_direct_routes(monkeypatch, tmp_path):
    monkeypatch.delenv('SOCIALONE_HTTP_PORT', raising=False)
    monkeypatch.setattr(main, 'DIST', tmp_path)
    shell = '<main>Vue fixture</main>'
    (tmp_path / 'index.html').write_text(shell, encoding='utf-8')
    engine = MagicMock()
    engine.connect.return_value.__enter__.return_value.scalar.return_value = 1
    monkeypatch.setattr(main.app.state, 'engine', engine, raising=False)
    browser = TestClient(main.app, base_url=MAIN)

    for entry in ('/', '/legacy/'):
        response = browser.get(entry + '?ref=header', follow_redirects=False)
        assert response.status_code == 302
        assert response.headers['location'] == '/v4/?ref=header'
        assert browser.get(response.headers['location']).text == shell
    assert browser.get('/').text == shell
    assert browser.get('/v4/th/games/localized-title').text == shell
    assert browser.get('/v4/th/not-a-vue-route').status_code == 404
    for old_asset in ('/index.html', '/app.js', '/games.js', '/portal.js', '/style.css'):
        assert browser.get(old_asset).status_code == 404
    health = browser.get('http://127.0.0.1:8000/api/v1/health')
    assert health.status_code == 200
    assert health.headers['x-robots-tag'] == 'noindex, nofollow, noarchive'
    assert "frame-ancestors 'none'" in health.headers['content-security-policy']
    assert browser.get(ROLLBACK + '/api/v1/health').status_code == 403


def test_unknown_v4_route_serves_html_404_only_for_browser_navigation(monkeypatch, tmp_path):
    monkeypatch.delenv('SOCIALONE_HTTP_PORT', raising=False)
    monkeypatch.setattr(main, 'DIST', tmp_path)
    shell = '<main>Vue localized 404 fixture</main>'
    (tmp_path / 'index.html').write_text(shell, encoding='utf-8')
    engine = MagicMock()
    engine.connect.return_value.__enter__.return_value.scalar.return_value = 1
    monkeypatch.setattr(main.app.state, 'engine', engine, raising=False)
    browser = TestClient(main.app, base_url=MAIN)

    response = browser.get('/v4/th/qa-responsive-missing-page', headers={'Accept': 'text/html'})
    assert response.status_code == 404
    assert response.text == shell
    assert response.headers['content-type'].startswith('text/html')
    assert response.headers['x-robots-tag'] == 'noindex, nofollow, noarchive'

    for accept in ('application/json', '*/*'):
        response = browser.get('/v4/th/qa-responsive-missing-page', headers={'Accept': accept})
        assert response.status_code == 404
        assert response.json() == {'error': 'ไม่พบหน้า'}


@pytest.mark.parametrize('origin', [ROLLBACK, QA, 'http://example.invalid:8000', 'http://127.0.0.1:8000', None])
def test_main_rejects_mutations_from_other_origins(monkeypatch, origin):
    monkeypatch.delenv('SOCIALONE_HTTP_PORT', raising=False)
    browser = TestClient(main.app, base_url=MAIN, headers={'Origin': origin} if origin else {})
    response = browser.post('/api/v1/login', json=DATA)
    assert response.status_code == 403
    assert 'set-cookie' not in response.headers
    assert 'access-control-allow-origin' not in response.headers


def test_main_login_and_logout_leave_existing_port_cookie_intact(monkeypatch):
    monkeypatch.delenv('SOCIALONE_HTTP_PORT', raising=False)
    record = dict(id=1, email=DATA['email'], name='Loopback test', role='customer', balance=0, membership='test')
    stored_password = compatibility.PASSWORD_HASHER.hash(DATA['password'])
    sessions = {session_digest('older-session'): 'older-csrf'}

    def execute(sql, params=()):
        if sql.startswith('SELECT * FROM users WHERE email='):
            return Mock(fetchone=lambda: dict(record, password=stored_password, suspended=0))
        if sql.startswith('SELECT password FROM users'):
            return Mock(fetchone=lambda: (stored_password,))
        if 'FROM sessions s JOIN users' in sql:
            csrf = sessions.get(params[0])
            return Mock(fetchone=lambda: dict(record, csrf=csrf) if csrf else None)
        if 'FROM role_assignments' in sql:
            return Mock(fetchone=lambda: None)
        if sql.startswith('INSERT INTO sessions'):
            sessions[params[0]] = params[2]
        elif sql.startswith('DELETE FROM sessions'):
            sessions.pop(params[-1], None)
        elif sql != 'BEGIN IMMEDIATE':
            pytest.fail('Unexpected query during offline authentication')

    db = Mock(execute=execute)
    monkeypatch.setattr(main.app.state, 'engine', MagicMock(), raising=False)
    monkeypatch.setattr(compatibility, 'DomainConnection', lambda _connection: db)
    browser = TestClient(main.app, base_url=MAIN, headers={'Origin': MAIN})
    browser.cookies.set(OLDER_COOKIE, 'older-session')
    assert browser.get('/api/v1/me').json()['user'] is None

    login = browser.post('/api/v1/login', json=DATA)
    assert login.status_code == 200
    issued = SimpleCookie(login.headers['set-cookie'])
    assert list(issued) == [MAIN_COOKIE]
    assert issued[MAIN_COOKIE]['path'] == '/'
    assert issued[MAIN_COOKIE]['httponly'] is True
    assert issued[MAIN_COOKIE]['samesite'] == 'Strict'
    assert browser.get('/api/v1/me').json()['user']['email'] == DATA['email']

    request = Request({'type': 'http', 'state': {'http_port': 8000}, 'headers': [
        (b'cookie', f'{OLDER_COOKIE}=older-session; {MAIN_COOKIE}={issued[MAIN_COOKIE].value}'.encode()),
    ]})
    assert customer_security.current_digest(request) == session_digest(issued[MAIN_COOKIE].value)

    assert browser.post('/api/v1/logout', json={}).status_code == 403
    csrf = login.json()['user']['csrf']
    logout = browser.post('/api/v1/logout', json={}, headers={'X-CSRF-Token': csrf})
    assert logout.status_code == 200
    cleared = SimpleCookie(logout.headers['set-cookie'])
    assert list(cleared) == [MAIN_COOKIE]
    assert cleared[MAIN_COOKIE]['max-age'] == '0'
    assert browser.get('/api/v1/me').json()['user'] is None
    assert browser.cookies.get(OLDER_COOKIE) == 'older-session'
    assert sessions == {session_digest('older-session'): 'older-csrf'}

    for origin in (ROLLBACK, QA):
        monkeypatch.setenv('SOCIALONE_HTTP_PORT', origin.rsplit(':', 1)[-1])
        assert browser.get(origin + '/api/v1/me').json()['user']['csrf'] == 'older-csrf'
        assert browser.get('/api/v1/health').status_code == 403
