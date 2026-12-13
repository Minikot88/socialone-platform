"""Finance report access boundaries using synthetic isolated fixtures."""
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.main import app


def grant(client, owner, account, permissions):
    role = post(client, 'admin/role', {
        'name': 'Finance report role ' + uuid4().hex,
        'permissions': permissions,
    }, owner['csrf'])
    post(client, 'admin/role-assignment', {
        'id': account['id'], 'role_id': role['id'],
    }, owner['csrf'])


def financial_state():
    with app.state.engine.connect() as db:
        return db.execute(text('''
            SELECT (SELECT count(*) FROM financial_journal) AS journal_count,
                   (SELECT count(*) FROM financial_postings) AS postings_count,
                   (SELECT count(*) FROM financial_differences) AS ledger_differences,
                   (SELECT count(*) FROM financial_review_items) AS review_count,
                   (SELECT coalesce(sum(balance), 0) FROM users) AS balance_total
        ''')).mappings().one()


def test_custom_finance_report_is_read_only_and_requires_finance_permission(client):
    customer = create_customer(client)
    unrelated_staff = create_customer(client)
    finance_delegate = create_customer(client)
    owner = admin_login(client)
    grant(client, owner, unrelated_staff, ['users'])
    grant(client, owner, finance_delegate, ['finance'])

    params = {'period': 'custom', 'start_date': '2000-02-14', 'end_date': '2000-02-14'}
    before = financial_state()

    owner_report = client.get('/api/v1/finance/report', params=params)
    assert owner_report.status_code == 200, owner_report.text
    owner_payload = owner_report.json()
    assert owner_payload['period'] == 'custom'
    assert owner_payload['first_day'] == '2000-02-14'
    assert owner_payload['next_day'] == '2000-02-15'
    assert owner_payload['journal_count'] == 0
    assert owner_payload['journal'] == []
    assert owner_payload['ledger_differences'] == before['ledger_differences'] == 0
    assert owner_payload['review_count'] == before['review_count']
    assert not ({'password', 'ciphertext', 'email', 'session_id'} & set(owner_payload))

    login_customer(client, finance_delegate)
    delegate_report = client.get('/api/v1/finance/report', params=params)
    assert delegate_report.status_code == 200, delegate_report.text
    assert delegate_report.json() == owner_payload

    login_customer(client, unrelated_staff)
    denied_staff = client.get('/api/v1/finance/report', params=params)
    assert denied_staff.status_code == 403

    login_customer(client, customer)
    denied_customer = client.get('/api/v1/finance/report', params=params)
    assert denied_customer.status_code == 403

    client.cookies.clear()
    denied_anonymous = client.get('/api/v1/finance/report', params=params)
    assert denied_anonymous.status_code == 401

    assert financial_state() == before
