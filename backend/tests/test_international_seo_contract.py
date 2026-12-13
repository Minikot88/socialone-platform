from uuid import uuid4

from argon2 import PasswordHasher
from sqlalchemy import text

from app.api.v1 import international
from app.main import app


class Result:
    def __init__(self, rows):
        self.rows = rows

    def mappings(self):
        return self.rows


class OfferDB:
    def __init__(self, rows):
        self.rows = rows
        self.queries = []

    def scalar(self, statement):
        sql = str(statement)
        if sql == "SELECT (settings->>'affiliate_enabled')::boolean FROM business_settings WHERE id=1":
            return True
        assert sql == 'SELECT value FROM website_revisions ORDER BY version DESC LIMIT 1'
        return {'markets': {'gear': True, 'membership': True}}

    def execute(self, statement, params):
        self.queries.append((str(statement), params))
        return Result(self.rows.get(params['type'], []))


def test_affiliate_sitemap_candidates_require_published_allowlisted_offers(monkeypatch):
    monkeypatch.setattr(international.affiliate, 'allowed_source', lambda url: '.source.test/' in url)
    monkeypatch.setattr(international.affiliate, 'allowed_destination', lambda url: '.dest.test/' in url)
    db = OfferDB({
        'gear': [
            {'source_url': 'https://trusted.source.test/item', 'destination_url': 'https://trusted.dest.test/item'},
            {'source_url': 'https://untrusted.test/item', 'destination_url': 'https://trusted.dest.test/item'},
        ],
        'membership': [],
    })

    result = international.publishable_affiliate_types(db)

    assert result == {'gear'}
    assert len(db.queries) == len(international.AFFILIATE_PAGES)
    assert {params['type'] for _, params in db.queries} == set(international.AFFILIATE_PAGES.values())
    assert all("state='published'" in statement for statement, _ in db.queries)


def test_postgres_affiliate_sitemap_requires_published_allowlisted_offer(client, monkeypatch):
    token = uuid4().hex
    source_host = f'{token}.merchant.example'
    destination_host = f'{token}.go.example'
    offer_ids = []
    user_id = None
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', source_host)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', destination_host)

    def insert_offer(db, offer_type, state, source_url, destination_url):
        period, renewal, cancellation = (
            ('monthly', 'Renews monthly', 'Cancel through the merchant')
            if offer_type == 'membership' else (None, None, None)
        )
        return db.scalar(text("""INSERT INTO affiliate_offers
            (type,provider_name,provider_product_id,title,category,merchant,description,region,
             subscription_period,renewal_terms,cancellation_info,source_name,
             source_url,last_updated,destination_url,state,created_by,updated_by,reviewed_by,published_at)
            VALUES(:type,'QA source',:product,:title,'audio','QA merchant','Synthetic local candidate','TH',
                   :period,:renewal,:cancellation,'QA catalog',:source,now(),:destination,:state,:user,:user,:user,
                   CASE WHEN :state='published' THEN now() ELSE NULL END) RETURNING id"""), {
                'type': offer_type, 'product': f'{offer_type}-{token}', 'title': f'QA {offer_type} {token}',
                'period': period, 'renewal': renewal, 'cancellation': cancellation,
                'source': source_url, 'destination': destination_url, 'state': state, 'user': user_id,
            })

    try:
        with app.state.engine.begin() as db:
            user_id = db.scalar(text("""INSERT INTO users(name,email,password,role,balance)
                VALUES('Synthetic sitemap test author',:email,:password,'customer',0) RETURNING id"""), {
                    'email': f'sitemap-{token}@example.test', 'password': PasswordHasher().hash(uuid4().hex),
                })
            gear_id = insert_offer(db, 'gear', 'draft', f'https://{source_host}/gear', f'https://{destination_host}/gear')
            offer_ids.append(gear_id)
            offer_ids.append(insert_offer(db, 'membership', 'published',
                                          f'https://{source_host}/membership', 'https://unlisted.example/membership'))

        with app.state.engine.connect() as db:
            before = international.published_paths(db)
        assert all('/v4/th/offers/gear' not in item['sitemap'] for item in before.values())
        assert all('/v4/th/offers/membership' not in item['sitemap'] for item in before.values())

        with app.state.engine.begin() as db:
            db.execute(text("UPDATE affiliate_offers SET state='published',published_at=now() WHERE id=:id"),
                       {'id': gear_id})

        with app.state.engine.connect() as db:
            after = international.published_paths(db)
        assert '/v4/th/offers/gear' in after['th']['sitemap']
        assert all('/v4/th/offers/membership' not in item['sitemap'] for item in after.values())
    finally:
        with app.state.engine.begin() as db:
            if offer_ids:
                db.execute(text('DELETE FROM affiliate_offers WHERE id=ANY(:ids)'), {'ids': offer_ids})
            if user_id is not None:
                db.execute(text('DELETE FROM users WHERE id=:id'), {'id': user_id})
