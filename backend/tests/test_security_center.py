from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login
from test_postgres_runtime import create_customer

from app.main import app

PREFIX = '/api/v1/'
ADMIN = PREFIX + 'admin-center/'


def test_customer_login_history_is_private_and_contains_only_safe_fields(client):
    first = create_customer(client)
    second = create_customer(client)

    client.cookies.clear()
    assert client.get(PREFIX + 'customer/security/login-history').status_code == 401
    assert client.post(PREFIX + 'login', json={'email': first['email'], 'password': 'WrongCustomerTest123!'}).status_code == 401
    assert client.post(PREFIX + 'login', json={'email': first['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 200

    response = client.get(PREFIX + 'customer/security/login-history')
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'
    events = response.json()['events']
    assert [event['outcome'] for event in events] == ['success', 'failure']
    assert all(set(event) == {'outcome', 'created_at'} for event in events)

    client.cookies.clear()
    assert client.post(PREFIX + 'login', json={'email': second['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 200
    other_events = client.get(PREFIX + 'customer/security/login-history').json()['events']
    assert len(other_events) == 1 and other_events[0]['outcome'] == 'success'
    assert set(other_events[0]) == {'outcome', 'created_at'}

    unknown = 'missing-' + uuid4().hex + '@example.test'
    assert client.post(PREFIX + 'login', json={'email': unknown, 'password': 'WrongCustomerTest123!'}).status_code == 401
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM security_login_events WHERE user_id IN (:first,:second)'),
                         {'first': first['id'], 'second': second['id']}) == 3
        assert not db.scalar(text("SELECT has_table_privilege(current_user,'security_login_events','UPDATE')"))
        assert not db.scalar(text("SELECT has_table_privilege(current_user,'security_login_events','DELETE')"))
        assert not db.scalar(text("SELECT has_table_privilege(current_user,'security_login_events','TRUNCATE')"))


def test_admin_security_audit_requires_dedicated_backend_permission(client):
    assert client.get(ADMIN + 'security/audit').status_code == 401
    customer = create_customer(client)
    assert client.post(PREFIX + 'login', json={'email': customer['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 200
    assert client.get(ADMIN + 'security/audit').status_code == 403

    client.cookies.clear()
    owner = admin_login(client)
    assert client.get(ADMIN + 'security/audit').status_code == 200
    role = post(client, 'admin/role', {'name': 'Security ' + uuid4().hex, 'permissions': ['security']}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': customer['id'], 'role_id': role['id']}, owner['csrf'])

    client.cookies.clear()
    assigned = client.post(PREFIX + 'login', json={'email': customer['email'], 'password': 'OnlyForLocalTest123!'}).json()['user']
    permitted = client.get(ADMIN + 'security/audit?page=1&size=10')
    assert permitted.status_code == 200
    assert permitted.json()['page'] == 1 and permitted.json()['size'] == 10
    assert permitted.json()['events']
    assert all(set(event) == {'event_id', 'outcome', 'created_at'} for event in permitted.json()['events'])

    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM role_assignments WHERE user_id=:id"), {'id': assigned['id']}) == 1


def test_admin_menu_exposes_security_only_to_authorized_staff(client):
    owner = admin_login(client)
    menus = client.get(ADMIN + 'menus').json()['menus']
    assert 'security' in {entry['id'] for entry in menus}

    customer = create_customer(client)
    client.cookies.clear()
    owner = admin_login(client)
    role = post(client, 'admin/role', {'name': 'Support ' + uuid4().hex, 'permissions': ['support']}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': customer['id'], 'role_id': role['id']}, owner['csrf'])
    client.cookies.clear()
    client.post(PREFIX + 'login', json={'email': customer['email'], 'password': 'OnlyForLocalTest123!'})
    assert client.get(ADMIN + 'menus').status_code == 200
    assert 'security' not in {entry['id'] for entry in client.get(ADMIN + 'menus').json()['menus']}
    assert client.get(ADMIN + 'security/audit').status_code == 403
