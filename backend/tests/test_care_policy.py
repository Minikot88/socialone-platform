"""Exercise customer care against the dedicated, synthetic loopback database."""
import os
from base64 import b64decode, b64encode
from io import BytesIO
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from PIL import Image, PngImagePlugin
from sqlalchemy import make_url, text

import server
from app.main import app

BASE = '/api/v1/market/support/tickets'
ORIGIN = 'http://127.0.0.1:18045'
PASSWORD = 'LocalCareAccount123!'


def support_image() -> str:
    output = BytesIO()
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text('Description', 'Synthetic attachment metadata')
    with Image.new('RGB', (3, 2), 'navy') as image:
        image.save(output, format='PNG', pnginfo=metadata)
    return b64encode(output.getvalue()).decode('ascii')


PNG = support_image()


@pytest.fixture
def care(request):
    if os.getenv('SOCIALONE_CARE_TEST_DB') != '1':
        pytest.skip('Set the explicit customer care test flag to use its disposable synthetic database')
    if os.getenv('SOCIALONE_REHEARSAL') == '1':
        # Share the existing app-role fixture only after proving both processes
        # point at the dedicated QA target. No fallback to development credentials.
        from scripts.qa_runtime import verify_database, verify_launcher

        expected = verify_database()
        proof = verify_launcher()
        if any(proof.get(key) != value for key, value in expected.items()):
            pytest.fail('Mismatched customer care QA identity', pytrace=False)
        yield request.getfixturevalue('client')
        return
    try:
        url = make_url(os.getenv('SOCIALONE_DATABASE_URL', ''))
    except Exception:
        pytest.fail('Customer care tests require the disposable synthetic database target', pytrace=False)
    if (url.drivername != 'postgresql+psycopg' or url.host != '127.0.0.1' or url.port != 55445
            or url.database != 'socialone_db' or url.username != 'postgres' or not url.password):
        pytest.fail('Customer care tests require the dedicated synthetic database', pytrace=False)
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv('SOCIALONE_HTTP_PORT', '18045')
        patch.setattr(server.socialone, 'limits', server.socialone.RateLimits())
        with TestClient(app, base_url=ORIGIN, headers={'Origin': ORIGIN}) as client:
            yield client


def account(client, role='customer', permission=None):
    address = f'care-{uuid4().hex}@example.test'
    with app.state.engine.begin() as db:
        uid = db.scalar(text('INSERT INTO users(email,name,password,role) VALUES(:email,:email,:password,:role) RETURNING id'),
                        {'email': address, 'password': server.password_hash(PASSWORD), 'role': role})
        if permission:
            db.execute(text('INSERT INTO permissions(code,label) VALUES(:p,:p) ON CONFLICT DO NOTHING'), {'p': permission})
            rid = db.scalar(text('INSERT INTO staff_roles(name) VALUES(:name) RETURNING id'), {'name': address})
            db.execute(text('INSERT INTO role_permissions VALUES(:rid,:p)'), {'rid': rid, 'p': permission})
            db.execute(text('INSERT INTO role_assignments VALUES(:uid,:rid)'), {'uid': uid, 'rid': rid})
    return login(client, address)


def login(client, address):
    response = client.post('/api/v1/login', json={'email': address, 'password': PASSWORD})
    assert response.status_code == 200, response.text
    return response.json()['user']


def post(client, path, account, body, status=200):
    response = client.post(path, json=body, headers={'X-CSRF-Token': account['csrf']})
    assert response.status_code == status, (path, response.status_code, response.text)
    return response.json()


def order(owner):
    with app.state.engine.begin() as db:
        service = db.scalar(text("""INSERT INTO services(name,category,description,cost,price)
            VALUES('Care fixture','Synthetic','Test only',0,0) RETURNING id"""))
        oid = db.scalar(text("""INSERT INTO orders(user_id,service_id,service_name,target,quantity,total,cost,status,request_id)
            VALUES(:uid,:service,'Care fixture','Synthetic',1,0,0,'completed',:ref) RETURNING id"""),
            {'uid': owner['id'], 'service': service, 'ref': uuid4().hex})
        # A zero-value fixture still requires the matching order receipt.
        db.execute(text("""INSERT INTO ledger(user_id,kind,amount,reference) VALUES(:uid,'order',0,:ref)"""),
                   {'uid': owner['id'], 'ref': str(oid)})
        return oid


def test_help_center_routes_and_public_boundary(care):
    for path in ('help', 'faq', 'knowledge', 'guides', 'game-guides', 'payment-guides', 'guides/game-topup'):
        response = care.get('/api/v1/market/render-snapshot', params={'path': path, 'locale': 'th'})
        assert response.status_code == 200, (path, response.text)
    assert care.get('/api/v1/market/render-snapshot?path=guides/unknown-guide').status_code == 404
    assert care.get(BASE).status_code == 401


def test_business_translation_requires_review_and_publish_permission(care):
    delegate = account(care, permission='support')
    path = '/api/v1/market/staff/translations'
    ref = 'policies/warranty'
    get = '/api/v1/market/render-snapshot'
    query = {'locale': 'en', 'path': ref}
    assert care.get(get, params=query).json()['translation'] is None
    draft = {'entity': 'page', 'reference': ref, 'locale': 'en', 'source_locale': 'th', 'slug': 'care-warranty',
             'title': 'Synthetic warranty translation', 'description': 'Local review exercise',
             'body': 'Synthetic local text.', 'seo_title': 'Synthetic warranty',
             'seo_description': 'Local review exercise'}
    version = post(care, path, delegate, {**draft, 'state': 'DRAFT', 'expected_version': 0})['version']
    post(care, path, delegate, {**draft, 'state': 'APPROVED', 'expected_version': version}, 403)
    owner = account(care, role='admin')
    post(care, path, owner, {**draft, 'state': 'PUBLISHED', 'expected_version': version}, 409)
    for state in ('TRANSLATED', 'REVIEW_REQUIRED', 'APPROVED'):
        version = post(care, path, owner, {**draft, 'state': state, 'expected_version': version})['version']
        assert care.get(get, params=query).json()['translation'] is None
    post(care, path, owner, {**draft, 'state': 'PUBLISHED', 'expected_version': version})
    assert care.get(get, params=query).json()['translation']['title'] == draft['title']
    with app.state.engine.begin() as db:
        db.execute(text("DELETE FROM localized_content WHERE entity='page' AND reference=:ref AND locale='en'"), {'ref': ref})


def test_order_ticket_lifecycle_and_private_download(care):
    owner = account(care)
    oid = order(owner)
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM financial_differences WHERE user_id=:uid'),
                         {'uid': owner['id']}) == 0
    case = {'subject': 'Verify linked Social order', 'message': 'Synthetic customer message',
            'order_kind': 'social', 'order_id': oid}
    assert care.post(BASE, json=case).status_code == 403
    for invalid in ('broken data', 'PHN2Zz4='):
        post(care, BASE, owner, {**case, 'attachment': {'name': 'evidence.png', 'data': invalid}}, 422)
    tid = post(care, BASE, owner, {**case, 'attachment': {'name': 'หลักฐาน.png', 'data': PNG}})['id']
    path = f'{BASE}/{tid}'
    data = care.get(path).json()
    assert data['ticket']['order_id'] == oid
    assert data['sla']['first_response']['status'] == 'pending'
    assert [entry['status'] for entry in data['history']] == ['open']
    file = f"{path}/attachments/{data['attachments'][0]['id']}"
    download = care.get(file)
    assert download.status_code == 200
    with Image.open(BytesIO(download.content)) as received, Image.open(BytesIO(b64decode(PNG))) as original:
        assert received.format == 'PNG'
        assert received.size == original.size
        assert received.tobytes() == original.tobytes()
        assert received.text == {}
    assert download.headers['content-type'] == 'application/octet-stream'
    assert download.headers['content-disposition'].startswith("attachment; filename*=UTF-8''")
    assert download.headers['cache-control'] == 'no-store'
    post(care, path + '/feedback', owner, {'rating': 5}, 409)
    post(care, path + '/assignment', owner, {'priority': 'high', 'status': 'closed'}, 403)

    other = account(care)
    post(care, BASE, other, case, 404)
    assert all(item['id'] != tid for item in care.get(BASE).json()['tickets'])
    for private in (path, file):
        assert care.get(private).status_code == 404
    post(care, path + '/messages', other, {'message': 'Other account'}, 404)
    post(care, path + '/feedback', other, {'rating': 3}, 404)

    outsider = account(care, permission='orders')
    assert care.get(BASE).status_code == 403
    assert care.get(file).status_code == 403
    post(care, path + '/messages', outsider, {'message': 'Other staff'}, 403)
    delegate = account(care, permission='support')
    manager = account(care, role='admin')
    roster = care.get('/api/v1/market/staff/support-assignees').json()['assignees']
    assert delegate['id'] in {person['id'] for person in roster}
    assert outsider['id'] not in {person['id'] for person in roster}
    change = {'priority': 'high', 'status': 'in_progress', 'assigned_to': delegate['id']}
    post(care, path + '/assignment', manager, {**change, 'assigned_to': outsider['id']}, 409)
    post(care, path + '/assignment', manager, change)
    delegate = login(care, delegate['email'])
    post(care, path + '/messages', delegate, {'message': 'Staff response'})
    post(care, path + '/assignment', delegate, {**change, 'status': 'waiting_customer'})
    owner = login(care, owner['email'])
    post(care, path + '/messages', owner, {'message': 'Customer follow-up', 'attachment': {'name': 'reply.png', 'data': PNG}})
    manager = login(care, manager['email'])
    post(care, path + '/assignment', manager, {**change, 'status': 'closed'})
    result = care.get(path).json()
    assert [entry['status'] for entry in result['history']] == ['open', 'in_progress', 'waiting_customer', 'open', 'closed']
    assert [m['role'] for m in result['messages']] == ['admin', 'customer']
    assert result['sla']['first_response']['status'] == result['sla']['resolution']['status'] == 'met'
    assert result['attachments'][1]['message_id'] == result['messages'][1]['id']
    post(care, path + '/feedback', manager, {'rating': 5}, 403)
    owner = login(care, owner['email'])
    post(care, path + '/feedback', owner, {'rating': 4, 'comment': 'Resolved'})
    assert care.get(path).json()['feedback']['rating'] == 4
    post(care, path + '/messages', owner, {'message': 'Follow-up after closure'})
    assert care.get(path).json()['sla']['resolution']['status'] == 'pending'


def test_attachments_are_ticket_scoped_and_quota_is_atomic(care):
    user = account(care)
    attachment = {'name': 'sample.PNG', 'data': PNG}
    tid = post(care, BASE, user, {'subject': 'Private attachment', 'message': 'Initial text', 'attachment': attachment})['id']
    path = f'{BASE}/{tid}'
    wrong = post(care, BASE, user, {'subject': 'Another ticket', 'message': 'New topic'})['id']
    file_id = care.get(path).json()['attachments'][0]['id']
    assert care.get(f'{BASE}/{wrong}/attachments/{file_id}').status_code == 404
    body = {'message': 'Attachment reply', 'attachment': attachment}
    for _ in range(4):
        post(care, path + '/messages', user, body)
    post(care, path + '/messages', user, body, 409)
    data = care.get(path).json()
    assert len(data['attachments']) == 5
    assert len(data['messages']) == 4


def test_conversation_pages_preserve_message_order(care):
    owner = account(care)
    tid = post(care, BASE, owner, {'subject': 'Long conversation', 'message': 'Synthetic message history'})['id']
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO ticket_messages(ticket_id,author_id,message)
            SELECT :tid,:uid,'Reply ' || n FROM generate_series(1,105) n ORDER BY n"""),
            {'tid': tid, 'uid': owner['id']})
    path = f'{BASE}/{tid}'
    newest = care.get(path).json()
    older = care.get(path, params={'messages_before': newest['next_messages_before']}).json()
    entries = older['messages'] + newest['messages']
    assert [entry['message'] for entry in entries] == [f'Reply {n}' for n in range(1, 106)]
    assert older['next_messages_before'] is None
