"""Authorization and audit checks for Control Center on rolled-back PostgreSQL fixtures."""
from uuid import uuid4

from sqlalchemy import text
from test_admin_center import grant
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1 import provider_operations
from app.main import app

API = '/api/v1/'
STUDIO = 'studio/items'
WEBSITE = 'admin-center/website'
BUSINESS = 'admin-center/business-settings'
PROVIDERS = 'admin-center/provider-operations'


def _staff(client, *permissions):
    account = create_customer(client)
    grant(client, account, list(permissions))
    return account


def _draft(kind):
    return {'slug': f'qa-{kind}-{uuid4().hex}', 'kind': kind, 'title': 'Synthetic editorial item',
            'body': 'Synthetic fixture copy', 'source_url': 'https://24term.in.th/terms',
            'source_owner': 'QA author', 'license_note': 'QA fixture license note'}


def _transition(client, item_id, action, actor, status=200):
    return post(client, f'{STUDIO}/{item_id}/transition', {'action': action}, actor['csrf'], status)


def test_studio_cleanup_action_state_mapping():
    import sys
    from pathlib import Path

    project_root = Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(project_root))
    from scripts.qa.control_center import studio_cleanup_action

    for status in ('draft', 'review', 'published', 'scheduled'):
        assert studio_cleanup_action(status) == 'archive'
    assert studio_cleanup_action('archived') is None
    try:
        studio_cleanup_action('unknown')
    except RuntimeError as exc:
        assert 'cleanup_unavailable' in str(exc)
    else:
        raise AssertionError('unknown studio state must fail closed')


def test_studio_list_and_preview_respect_content_permissions(isolated_catalog_client):
    client = isolated_catalog_client
    assert client.get(API + STUDIO).status_code == 401
    create_customer(client)
    assert client.get(API + STUDIO).status_code == 403
    support_account = _staff(client, 'support')
    catalog_account = _staff(client, 'catalog')
    support = login_customer(client, support_account)
    faq = post(client, STUDIO, _draft('faq'), support['csrf'])['id']
    catalog = login_customer(client, catalog_account)
    news = post(client, STUDIO, _draft('news'), catalog['csrf'])['id']

    for account, visible, hidden in ((catalog_account, news, faq), (support_account, faq, news)):
        login_customer(client, account)
        response = client.get(API + STUDIO)
        assert response.status_code == 200
        visible_ids = {item['id'] for item in response.json()['items']}
        assert visible in visible_ids
        assert hidden not in visible_ids
        assert client.get(f'{API}{STUDIO}/{visible}/preview').status_code == 200
        assert client.get(f'{API}{STUDIO}/{hidden}/preview').status_code == 403


def test_studio_revision_history_is_permission_scoped_and_captures_saved_draft(isolated_catalog_client):
    client = isolated_catalog_client
    support_account = _staff(client, 'support')
    catalog_account = _staff(client, 'catalog')
    support = login_customer(client, support_account)
    draft = _draft('faq')
    item_id = post(client, STUDIO, draft, support['csrf'])['id']
    updated = post(client, STUDIO, {**draft, 'id': item_id, 'title': 'Revised FAQ'}, support['csrf'])
    assert updated['id'] == item_id
    history = client.get(f'{API}{STUDIO}/{item_id}/revisions')
    assert history.status_code == 200
    revision = history.json()['revisions'][0]
    assert revision['action'] == 'save'
    assert revision['actor_id'] == support['id']
    assert revision['snapshot']['title'] == draft['title']
    login_customer(client, catalog_account)
    assert client.get(f'{API}{STUDIO}/{item_id}/revisions').status_code == 403
    login_customer(client, support_account)
    assert client.get(f'{API}{STUDIO}/999999/revisions').status_code == 404


def test_studio_duplicate_slug_returns_conflict_without_changing_the_draft(isolated_catalog_client):
    client = isolated_catalog_client
    account = _staff(client, 'catalog')
    actor = login_customer(client, account)
    reserved = _draft('page')
    post(client, STUDIO, reserved, actor['csrf'])
    post(client, STUDIO, reserved, actor['csrf'], 409)
    unchanged = _draft('page')
    item_id = post(client, STUDIO, unchanged, actor['csrf'])['id']
    post(client, STUDIO, {**unchanged, 'id': item_id, 'slug': reserved['slug']}, actor['csrf'], 409)
    saved = client.get(f'{API}{STUDIO}/{item_id}/preview').json()['item']
    assert saved['slug'] == unchanged['slug']
    with app.state.engine.connect() as db:
        assert db.scalar(text("""SELECT count(*) FROM audit_log WHERE action='studio_saved'
            AND subject=:item"""), {'item': str(item_id)}) == 1


def test_studio_independent_review_archive_and_rollback_are_audited(isolated_catalog_client):
    client = isolated_catalog_client
    author_account = _staff(client, 'catalog', 'publish')
    editor_account = _staff(client, 'catalog', 'publish')
    reviewer_account = _staff(client, 'catalog', 'publish')
    author = login_customer(client, author_account)
    draft = {**_draft('banner'), 'translations': {'en': {'title': 'Translated title', 'body': 'Translated body'}}}
    item_id = post(client, STUDIO, draft, author['csrf'])['id']
    public = f'{API}studio/public/{draft["slug"]}'
    assert client.get(public).status_code == 404

    editor = login_customer(client, editor_account)
    post(client, STUDIO, {**draft, 'id': item_id, 'title': 'Revised fixture title'}, editor['csrf'])
    post(client, f'{STUDIO}/{item_id}/transition', {'action': 'review'}, '', 403)
    _transition(client, item_id, 'review', editor)
    _transition(client, item_id, 'approve_rights', editor, 409)
    author = login_customer(client, author_account)
    _transition(client, item_id, 'approve_rights', author, 409)
    reviewer = login_customer(client, reviewer_account)
    _transition(client, item_id, 'approve_rights', reviewer)
    editor = login_customer(client, editor_account)
    _transition(client, item_id, 'publish', editor, 409)
    reviewer = login_customer(client, reviewer_account)
    _transition(client, item_id, 'publish', reviewer)
    page = client.get(public)
    assert page.status_code == 200
    assert page.json()['item']['title'] == 'Revised fixture title'
    assert {'author_id', 'license_note', 'rights_reviewer_id'}.isdisjoint(page.json()['item'])
    banners = client.get(API + 'studio/public/banners?locale=en').json()['items']
    banner = next(item for item in banners if item['slug'] == draft['slug'])
    assert banner['title'] == 'Translated title' and 'body' not in banner
    _transition(client, item_id, 'archive', reviewer)
    _transition(client, item_id, 'archive', reviewer, 409)
    assert client.get(public).status_code == 404
    _transition(client, item_id, 'rollback', reviewer)
    assert client.get(public).json() == page.json()
    _transition(client, item_id, 'rollback', reviewer, 409)

    with app.state.engine.connect() as db:
        rows = db.execute(text("""SELECT actor_id,action FROM audit_log WHERE subject=:item
            AND left(action,7)='studio_' ORDER BY id"""), {'item': str(item_id)}).all()
        revisions = db.execute(text("""SELECT actor_id,action FROM studio_item_revisions
            WHERE item_id=:item ORDER BY id"""), {'item': item_id}).all()
    expected_revisions = [(editor['id'], 'save'), (editor['id'], 'review')] + [(reviewer['id'], action) for action in
                                                         ('approve_rights', 'publish', 'archive', 'rollback')]
    expected_audit = [(author['id'], 'studio_saved'), (editor['id'], 'studio_saved')]
    expected_audit += [(actor_id, f'studio_{action}') for actor_id, action in expected_revisions[1:]]
    assert revisions == expected_revisions
    assert rows == expected_audit


def test_website_publish_and_rollback_require_owner_and_csrf(isolated_catalog_client):
    client = isolated_catalog_client
    initial = client.get(API + 'website').json()
    assert set(initial) == {'value', 'version'}
    staff_account = _staff(client, 'catalog', 'support', 'publish')
    staff = login_customer(client, staff_account)
    request = {'action': 'publish', 'confirm': True, 'version': initial['version'],
               'value': {'brand': {'name': 'QA website brand'}}}
    assert client.get(API + WEBSITE).status_code == 403
    post(client, WEBSITE, request, staff['csrf'], 403)
    owner = admin_login(client)
    post(client, WEBSITE, request, '', 403)
    assert client.get(API + 'website').json() == initial
    published = post(client, WEBSITE, request, owner['csrf'])
    rollback = {'action': 'rollback', 'confirm': True, 'version': published['version'],
                'target_version': initial['version']}
    post(client, WEBSITE, rollback, '', 403)
    assert client.get(API + 'website').json()['version'] == published['version']
    reverted = post(client, WEBSITE, rollback, owner['csrf'])
    assert reverted['value'] == initial['value']
    log_keys = {'publish': str(published['version']), 'rollback': str(reverted['version'])}
    with app.state.engine.connect() as db:
        for action, subject in log_keys.items():
            assert db.execute(text('SELECT actor_id FROM audit_log WHERE action=:action AND subject=:subject'),
                              {'action': f'website_{action}', 'subject': subject}).scalars().all() == [owner['id']]


def test_business_preview_binding_and_rollback_audit(isolated_catalog_client):
    client = isolated_catalog_client
    assert client.get(API + BUSINESS).status_code == 401
    editor_account = _staff(client, 'finance')
    peer_account = _staff(client, 'finance')
    support_account = _staff(client, 'support')
    editor = login_customer(client, editor_account)
    initial = client.get(API + BUSINESS).json()
    settings = {**initial['settings'], 'refund_window_hours': 1 if initial['settings']['refund_window_hours'] != 1 else 2}
    preview_input = {'expected_revision': initial['revision'], 'settings': settings}
    post(client, f'{BUSINESS}/preview', preview_input, '', 403)
    preview = post(client, f'{BUSINESS}/preview', preview_input, editor['csrf'])
    apply = {'preview_id': preview['preview_id'], 'confirm': True}
    peer = login_customer(client, peer_account)
    post(client, BUSINESS, apply, peer['csrf'], 409)
    assert client.get(API + BUSINESS).json() == initial
    editor = login_customer(client, editor_account)
    post(client, BUSINESS, apply, '', 403)
    applied = post(client, BUSINESS, apply, editor['csrf'])
    assert applied['revision'] == initial['revision'] + 1
    assert applied['settings'] == settings
    post(client, BUSINESS, apply, editor['csrf'], 409)

    audit = client.get(API + BUSINESS).json()['audit'][0]
    assert audit['actor_id'] == editor['id'] and audit['action'] == 'update'
    assert audit['previous_revision'] == initial['revision'] and audit['revision'] == applied['revision']
    rollback = {'audit_id': audit['id'], 'expected_revision': applied['revision'], 'confirm': True}
    support = login_customer(client, support_account)
    assert client.get(API + BUSINESS).status_code == 403
    post(client, f'{BUSINESS}/rollback', rollback, support['csrf'], 403)
    peer = login_customer(client, peer_account)
    post(client, f'{BUSINESS}/rollback', rollback, '', 403)
    post(client, f'{BUSINESS}/rollback', {**rollback, 'expected_revision': initial['revision']}, peer['csrf'], 409)
    restored = post(client, f'{BUSINESS}/rollback', rollback, peer['csrf'])
    assert restored['settings'] == initial['settings']
    current = client.get(API + BUSINESS).json()
    assert current['revision'] == applied['revision'] + 1
    assert [(row['action'], row['actor_id'], row['rollback_of']) for row in current['audit'][:2]] == [
        ('rollback', peer['id'], audit['id']), ('update', editor['id'], None),
    ]


def test_provider_operations_redacts_configuration_and_raw_sync_details(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    assert client.get(API + PROVIDERS).status_code == 401
    support_account = _staff(client, 'support')
    provider_account = _staff(client, 'provider')
    login_customer(client, support_account)
    assert client.get(API + PROVIDERS).status_code == 403
    credential = f'qa-provider-key-{uuid4().hex}'
    summary = f'qa-provider-summary-{uuid4().hex}'
    monkeypatch.setattr(provider_operations.server, 'provider_key', lambda: credential)
    monkeypatch.setattr(provider_operations.server, 'provider_enabled', lambda: False)
    monkeypatch.setattr(provider_operations.term24, 'has_key', lambda: False)
    monkeypatch.setattr(provider_operations.term24, 'enabled', lambda: False)
    with app.state.engine.begin() as db:
        db.execute(text("INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services','read_failed',:summary)"),
                   {'summary': summary})
    login_customer(client, provider_account)
    response = client.get(API + PROVIDERS)
    assert response.status_code == 200
    assert not any(marker in response.text for marker in (credential, summary))
    detail = response.json()
    assert detail['live_calls'] is False
    policies = {provider['id']: provider for provider in detail['providers']}
    assert policies['24social']['configured'] is True
    assert policies['24social']['live_dispatch'] is False
    assert detail['sync']['24social'][0]['outcome'] == 'read_failed'
    assert set(detail['sync']['24social'][0]) == {'action', 'outcome', 'created'}
    assert all('summary' not in item for item in detail['errors'])
