"""End-to-end customer consent, public pricing and two-person approval on QA."""
from datetime import datetime
from uuid import uuid4

from sqlalchemy import text
from test_affiliate import offer_payload
from test_commerce_runtime import post
from test_financial_closure import fund, grant
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1.affiliate import PUBLIC_FIELDS
from app.main import app
from app.workers.marketplace import deliver_notifications


def _financial_state(user_ids):
    params = {'user_ids': user_ids}
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0
        balances = dict(db.execute(text('SELECT id,balance FROM users WHERE id=ANY(:user_ids)'), params).all())
        tables = ('ledger', 'financial_journal', 'orders', 'game_orders', 'shop_orders', 'shop_checkouts',
                  'financial_wallet_reservations', 'shop_reservations')
        state = {table: db.scalars(text(f'''SELECT to_jsonb(entry)::text FROM {table} AS entry
            WHERE user_id=ANY(:user_ids) ORDER BY 1'''), params).all() for table in tables}
    return {'balances': balances, **state}


def _collection_ids(snapshot):
    return {key: value for key, value in snapshot.items() if key != 'offers'}


def _comparable_offer(offer):
    return {**offer, 'last_updated': datetime.fromisoformat(offer['last_updated'])}


def test_approved_prices_and_private_collections(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    token = uuid4().hex
    source, destination = f'{token}.merchant.example', f'{token}.go.example'
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', source)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', destination)
    customer = create_customer(client)
    fund(client, customer, amount=10000)
    editor = create_customer(client)
    other = create_customer(client)
    owner = admin_login(client)
    grant(client, owner, editor, ['catalog', 'publish'])
    editor = login_customer(client, editor)
    user_ids = [user['id'] for user in (customer, editor, other, owner)]
    baseline = _financial_state(user_ids)
    assert baseline['balances'][customer['id']] == 10000
    assert baseline['ledger'] and baseline['financial_journal']
    draft = post(client, 'affiliate/staff/offers', offer_payload(
        provider_product_id=token, source_url=f'https://{source}/product',
        destination_url=f'https://{destination}/product', price_minor=8000,
        original_price_minor=10000, discount_percent=20.0), editor['csrf'])
    oid = draft['id']
    staff_path = f'affiliate/staff/offers/{oid}'
    public = f'/api/v1/affiliate/offers/{oid}'
    collection = 'affiliate/collection'
    saved = '/api/v1/affiliate/collection?type=gear'
    empty = {'favorite_ids': [], 'recent_ids': [], 'alert_ids': []}
    request = {'type': 'gear', 'offer_id': oid}
    save = {**request, 'action': 'save'}
    review_id = post(client, staff_path + '/review', {}, editor['csrf'])['id']
    assert client.get(saved).status_code == 403
    customer = login_customer(client, customer)
    post(client, collection, save, customer['csrf'], 404)
    owner = admin_login(client)
    post(client, f'affiliate/staff/reviews/{review_id}/decision', {'decision': 'approve'}, owner['csrf'])
    customer = login_customer(client, customer)
    assert _collection_ids(client.get(saved).json()) == empty
    assert client.post('/api/v1/' + collection, json=save).status_code == 403
    for body, error in [({**save, 'type': 'membership'}, 404), ({**save, 'offer_id': 810000000}, 404),
                        ({**save, 'user_id': owner['id']}, 422), ({**request, 'action': 'subscribe'}, 409)]:
        post(client, collection, body, customer['csrf'], error)

    def change(action):
        return _collection_ids(post(client, collection, {**request, 'action': action}, customer['csrf']))

    assert change('view') == {**empty, 'recent_ids': [oid]}
    assert change('save') == change('save') == {**empty, 'recent_ids': [oid], 'favorite_ids': [oid]}
    assert change('subscribe') == change('subscribe') == {key: [oid] for key in empty}
    assert post(client, collection, {'type': 'gear', 'action': 'clear'}, customer['csrf'])['recent_ids'] == []
    assert _collection_ids(client.get('/api/v1/affiliate/collection?type=membership').json()) == empty
    other = login_customer(client, other)
    assert _collection_ids(client.get(saved).json()) == empty
    post(client, collection, {**request, 'action': 'unsave'}, other['csrf'])
    assert _financial_state(user_ids) == baseline
    path = staff_path + '/price-review'
    proposal = {'price_minor': 7100, 'expected_price_minor': 8000, 'currency': 'THB'}
    post(client, path, proposal, other['csrf'], 403)
    editor = login_customer(client, editor)
    post(client, path, {**proposal, 'currency': 'USD'}, editor['csrf'], 409)
    post(client, path, {**proposal, 'price_minor': 8000}, editor['csrf'], 422)
    first = post(client, path, proposal, editor['csrf'])
    assert post(client, path, proposal, editor['csrf']) == first
    post(client, path, {**proposal, 'price_minor': 7300}, editor['csrf'], 409)
    details = f"affiliate/staff/reviews/{first['id']}"
    snapshot = client.get('/api/v1/' + details).json()
    assert snapshot['previous_price_minor'] == snapshot['draft']['price_minor'] == 8000
    assert snapshot['proposed_price_minor'] == 7100 and not snapshot['changed']
    assert not snapshot['can_decide']
    post(client, details + '/decision', {'decision': 'approve'}, editor['csrf'], 403)
    owner = admin_login(client)
    rejection = {'decision': 'reject', 'reason': 'Incomplete evidence for this change'}
    assert post(client, details + '/decision', rejection, owner['csrf'])['state'] == 'published'
    assert client.get(public).json()['offer']['price_minor'] == 8000
    assert _financial_state(user_ids) == baseline
    editor = login_customer(client, editor)
    review = post(client, path, proposal, editor['csrf'])['id']
    assert client.get(public).json()['offer']['price_minor'] == 8000
    owner = admin_login(client)
    decision = f'affiliate/staff/reviews/{review}/decision'
    post(client, decision, {'decision': 'approve'}, owner['csrf'])
    post(client, decision, {'decision': 'approve'}, owner['csrf'], 409)
    assert client.get(public).json()['offer']['price_minor'] == 7100
    assert client.get(public).json()['offer']['original_price_minor'] is None
    assert client.get(public).json()['offer']['discount_percent'] is None
    assert _financial_state(user_ids) == baseline
    with app.state.engine.begin() as db:
        for _ in range(3):
            deliver_notifications(db)
        assert db.execute(text("""SELECT n.user_id FROM market_notifications n
            JOIN market_outbox e ON n.event_id=e.id WHERE e.affiliate_review_id=:review"""),
            {'review': review}).scalars().all() == [customer['id']]
    customer = login_customer(client, customer)
    assert _collection_ids(client.get(saved).json()) == {**empty, 'favorite_ids': [oid], 'alert_ids': [oid]}
    assert change('unsubscribe') == {**empty, 'favorite_ids': [oid]}
    assert change('subscribe')['alert_ids'] == [oid]
    assert change('unsave') == empty
    assert change('save')['favorite_ids'] == [oid]
    monkeypatch.delenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS')
    assert _collection_ids(client.get(saved).json()) == empty
    assert change('unsave') == empty
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', destination)
    assert _collection_ids(client.get(saved).json()) == empty
    assert _financial_state(user_ids) == baseline


def test_private_collection_includes_older_offers_beyond_public_limit(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    token = uuid4().hex
    source, destination = f'{token}.merchant.example', f'{token}.go.example'
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', source)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', destination)
    owner = admin_login(client)

    def publish(first, last):
        with app.state.engine.begin() as db:
            return db.scalars(text("""INSERT INTO affiliate_offers
                (type,provider_name,provider_product_id,title,category,merchant,description,
                 price_minor,currency,availability,availability_checked_at,region,source_name,source_url,
                 last_updated,destination_url,state,created_by,updated_by,reviewed_by,published_at)
                SELECT 'gear','Synthetic collection network',:token || '-' || n,'Synthetic offer ' || n,
                    'audio','Synthetic merchant','Collection fixture',9900,'THB','available',now(),'TH',
                    'Synthetic source',:source || '/item/' || n,
                    TIMESTAMPTZ '2026-01-01 00:00:00+00' + n * INTERVAL '1 second',
                    :destination || '/item/' || n,'published',:staff,:staff,:staff,now()
                FROM generate_series(CAST(:first AS integer),CAST(:last AS integer)) AS sequence(n) RETURNING id"""),
                {'token': token, 'source': f'https://{source}', 'destination': f'https://{destination}',
                 'staff': owner['id'], 'first': first, 'last': last}).all()

    oid, = publish(0, 0)
    public_list = '/api/v1/affiliate/offers?type=gear'
    public_detail = f'/api/v1/affiliate/offers/{oid}'
    assert [row['id'] for row in client.get(public_list).json()['offers']] == [oid]
    public = client.get(public_detail)
    assert public.status_code == 200
    offer = _comparable_offer(public.json()['offer'])
    assert set(offer) == set(PUBLIC_FIELDS)
    assert {'state', 'created_by', 'reviewed_by', 'availability_checked_at'}.isdisjoint(offer)
    assert (offer['id'], offer['price_minor'], offer['destination_url']) == (oid, 9900, f'https://{destination}/item/0')

    customer = create_customer(client)
    collection = 'affiliate/collection'
    target = {'type': 'gear', 'offer_id': oid}
    empty = {'favorite_ids': [], 'recent_ids': [], 'alert_ids': [], 'offers': []}

    def comparable(snapshot):
        return {**snapshot, 'offers': [_comparable_offer(row) for row in snapshot['offers']]}

    def read():
        response = client.get('/api/v1/' + collection, params={'type': 'gear'})
        assert response.status_code == 200
        return comparable(response.json())

    def change(action, expected=200):
        response = post(client, collection, {**target, 'action': action}, customer['csrf'], expected)
        return comparable(response) if expected == 200 else response

    assert read() == empty
    recent = {**empty, 'recent_ids': [oid], 'offers': [offer]}
    saved = {**recent, 'favorite_ids': [oid]}
    subscribed = {**saved, 'alert_ids': [oid]}
    assert change('view') == recent
    assert change('save') == saved
    assert change('subscribe') == subscribed

    # Direct links and private interests must honor the same publication window.
    override = {'id': str(oid), 'actor': owner['id']}
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO market_merchandising
            (entity_type,entity_id,featured,category,updated_by)
            VALUES ('affiliate_gear',:id,true,'Headsets',:actor)"""), override)
    try:
        adjusted = {**offer, 'featured': True, 'category': 'Headsets'}
        assert _comparable_offer(client.get(public_detail).json()['offer']) == adjusted
        assert _comparable_offer(client.get(public_list).json()['offers'][0]) == adjusted
        assert read() == {**subscribed, 'offers': [adjusted]}
        with app.state.engine.begin() as db:
            db.execute(text("""UPDATE market_merchandising SET visible_from=now()+interval '1 day'
                WHERE entity_type='affiliate_gear' AND entity_id=:id"""), override)
        assert client.get(public_detail).status_code == 404
        assert client.get(public_list).json()['offers'] == []
        assert read() == empty
        change('save', 404)
        assert change('unsubscribe') == empty
    finally:
        with app.state.engine.begin() as db:
            # App grants permit updates only. The isolated fixture rolls back the entire override.
            db.execute(text("""UPDATE market_merchandising SET category=NULL, featured=false, visible_from=NULL
                WHERE entity_type='affiliate_gear' AND entity_id=:id"""), override)
    assert read() == saved
    assert change('subscribe') == subscribed

    newer = publish(1, 205)
    catalog_ids = {row['id'] for row in client.get(public_list).json()['offers']}
    assert len(catalog_ids) == 200
    assert oid not in catalog_ids and catalog_ids <= set(newer)
    assert read() == subscribed

    other = create_customer(client)
    assert read() == empty
    assert post(client, collection, {**target, 'action': 'unsave'}, other['csrf']) == empty
    customer = login_customer(client, customer)
    assert read() == subscribed
    assert change('unsubscribe') == saved
    assert change('unsave') == recent
    assert post(client, collection, {'type': 'gear', 'action': 'clear'}, customer['csrf']) == empty
    favorite = {**empty, 'favorite_ids': [oid], 'offers': [offer]}
    assert change('save') == favorite
    assert change('subscribe') == {**favorite, 'alert_ids': [oid]}

    with monkeypatch.context() as revoked:
        revoked.delenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS')
        assert client.get(public_detail).status_code == 404
        assert read() == empty
        change('save', 404)
        assert change('unsubscribe') == empty

    assert read() == favorite
    owner = admin_login(client)
    archived = post(client, f'affiliate/staff/offers/{oid}/archive', {}, owner['csrf'])
    assert archived == {'id': oid, 'state': 'archived'}
    customer = login_customer(client, customer)
    assert client.get(public_detail).status_code == 404
    assert read() == empty
    change('view', 404)
    assert change('unsave') == empty
