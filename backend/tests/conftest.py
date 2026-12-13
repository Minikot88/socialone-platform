import os
from contextlib import contextmanager
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError, SQLAlchemyError

import server
from app.database.connection import build_engine
from app.main import app
from app.publication import fixture_mode


def is_rehearsal_migrator_url(value):
    """Fail closed unless the privileged test DSN names the isolated rehearsal target."""
    try:
        url = make_url(value or '')
    except ArgumentError:
        return False
    return (
        url.drivername == 'postgresql+psycopg'
        and url.host in ('127.0.0.1', 'localhost')
        and url.port == 55433
        and url.database == 'socialone_r2_rehearsal'
        and url.username == 'socialone_migrator'
        and bool(url.password)
        and not url.query
    )


@pytest.fixture
def client(monkeypatch):
    if os.environ.get('SOCIALONE_REHEARSAL') != '1':
        pytest.skip('PostgreSQL integration writes require the isolated rehearsal')
    if os.environ.get('SOCIALONE_HTTP_PORT') != '18015':
        pytest.fail('PostgreSQL integration writes require the isolated loopback API on port 18015', pytrace=False)
    origin = 'http://127.0.0.1:' + os.environ.get('SOCIALONE_HTTP_PORT', '8014')
    monkeypatch.setenv('SOCIALONE_PASSWORD_SCHEME', 'argon2id')
    monkeypatch.setenv('SOCIALONE_V4_HTTPX', '1')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '1')
    if not fixture_mode():
        pytest.fail('PostgreSQL integration writes require loopback 18015 with the fresh socialone_r2_rehearsal DB on 55433', pytrace=False)
    # Each isolated app gets its own limiter, without weakening the limits under test.
    monkeypatch.setattr(server.socialone, 'limits', server.socialone.RateLimits())
    with TestClient(app, base_url=origin, headers={'Origin': origin}) as browser:
        yield browser


class CatalogSavepointConnection:
    """Give legacy routes transaction methods that act on the current savepoint."""

    def __init__(self, connection):
        self._connection = connection
        self._savepoint = connection.begin_nested()
        self.dialect = connection.dialect
        self.execute = connection.execute
        self.exec_driver_sql = connection.exec_driver_sql
        self.scalar = connection.scalar
        self.scalars = connection.scalars
        # Worker deliveries create their own nested retry savepoints under the test rollback.
        self.begin_nested = connection.begin_nested

    def commit(self):
        self._savepoint.commit()
        self._savepoint = self._connection.begin_nested()

    def rollback(self):
        self._savepoint.rollback()
        self._savepoint = self._connection.begin_nested()

    def finish(self, *, commit):
        if commit:
            self._savepoint.commit()
        else:
            self._savepoint.rollback()


class CatalogTestEngine:
    """Keep serial TestClient requests and direct SQL in the same outer transaction."""

    def __init__(self, connection):
        self._connection = connection

    @contextmanager
    def _scope(self, *, commit):
        connection = CatalogSavepointConnection(self._connection)
        try:
            yield connection
        except BaseException:
            connection.finish(commit=False)
            raise
        else:
            connection.finish(commit=commit)

    def begin(self):
        return self._scope(commit=True)

    def connect(self):
        return self._scope(commit=False)


def _provider_state_fingerprints(connection):
    tables = ('application_settings', 'game_products', 'game_packages', 'game_price_history', 'game_sync_log',
              'game_provider_ledger', 'provider_drafts', 'provider_balance_snapshots', 'provider_sync_log',
              'social_catalog', 'social_catalog_prices', 'social_offer_history', 'services')
    return {table: connection.scalar(text(f"""SELECT md5(COALESCE(string_agg(row_data, ',' ORDER BY row_data), ''))
        FROM (SELECT to_jsonb(entry)::text AS row_data FROM {table} AS entry) AS catalog_rows""")) for table in tables}


@pytest.fixture
def isolated_catalog_client(client, monkeypatch):
    """Roll back synthetic snapshots, balances, approvals and checkout activity after each test."""
    engine = app.state.engine
    with engine.connect() as connection:
        transaction = connection.begin()
        before = _provider_state_fingerprints(connection)
        try:
            with monkeypatch.context() as patch:
                patch.setattr(app.state, 'engine', CatalogTestEngine(connection))
                yield client
        finally:
            transaction.rollback()
            with engine.connect() as persisted:
                after = _provider_state_fingerprints(persisted)
            if before != after:
                changed = ', '.join(table for table in before if before[table] != after[table])
                pytest.fail(f'Fixture changed persistent provider tables: {changed}', pytrace=False)


@pytest.fixture
def rehearsal_migration_engine(client):
    """Authenticate the direct-SQL writer against the exact synthetic DB before tests write."""
    value = os.environ.get('SOCIALONE_MIGRATION_DATABASE_URL', '')
    if not fixture_mode() or not is_rehearsal_migrator_url(value):
        pytest.fail('Direct migration SQL requires the approved 18015/55433 rehearsal migrator target', pytrace=False)
    engine = build_engine('SOCIALONE_MIGRATION_DATABASE_URL')
    try:
        try:
            with engine.connect() as connection:
                identity = connection.execute(text('SELECT current_database(), current_user')).one()
                if identity != ('socialone_r2_rehearsal', 'socialone_migrator'):
                    pytest.fail('Direct migration SQL authenticated to an unexpected rehearsal identity', pytrace=False)
        except SQLAlchemyError:
            pytest.fail('Could not authenticate the approved rehearsal migrator identity', pytrace=False)
        yield engine
    finally:
        engine.dispose()


@contextmanager
def synthetic_game_catalog(codes, *, source):
    if not fixture_mode():
        pytest.fail('Synthetic games require the isolated rehearsal', pytrace=False)
    engine = app.state.engine
    provider = f'pytest-content-{uuid4().hex}'
    with engine.begin() as db:
        db.execute(text("INSERT INTO providers(id,name,mode) VALUES(:id,'Content fixture','MOCK')"),
                   {'id': provider})
        games = {}
        for code in codes:
            game = db.execute(text("""INSERT INTO game_products
                (provider_id,source,code,name,description,kind)
                VALUES(:provider,:source,:code,:name,'Isolated content fixture','game')
                RETURNING id,name"""), {'provider': provider, 'source': source, 'code': code,
                                        'name': f'{provider}-{code}'}).mappings().one()
            games[code] = game
    try:
        yield games
    finally:
        with engine.begin() as db:
            game_ids = [game['id'] for game in games.values()]
            game_names = [game['name'] for game in games.values()]
            params = {'ids': game_ids, 'names': game_names}
            slugs = db.scalars(text("""SELECT slug FROM market_articles WHERE game=ANY(:names)
                UNION SELECT article_slug FROM game_content_details WHERE game_id=ANY(:ids)"""), params).all()
            if slugs:
                notices = {'slugs': slugs}
                db.execute(text("""DELETE FROM market_notifications WHERE event_id IN
                    (SELECT id FROM market_outbox WHERE reference=ANY(:slugs))"""), notices)
                db.execute(text('DELETE FROM market_outbox WHERE reference=ANY(:slugs)'), notices)
                db.execute(text('DELETE FROM market_game_follows WHERE game=ANY(:names)'),
                           {'names': slugs + [name.lower() for name in game_names]})
            for table in ('game_content_queue', 'game_content_syncs', 'game_content_sources',
                          'game_content_follows', 'game_content_details'):
                db.execute(text(f'DELETE FROM {table} WHERE game_id=ANY(:ids)'), params)
            if slugs:
                db.execute(text('DELETE FROM market_articles WHERE slug=ANY(:slugs)'), notices)
            db.execute(text("""DELETE FROM media_assets WHERE (entity='game' AND reference=ANY(:refs))
                OR (entity='package' AND reference IN (SELECT id::text FROM game_packages WHERE game_id=ANY(:ids)))"""),
                {'refs': [str(game_id) for game_id in game_ids], 'ids': game_ids})
            db.execute(text('DELETE FROM game_packages WHERE game_id=ANY(:ids)'), params)
            db.execute(text('DELETE FROM game_products WHERE provider_id=:provider'), {'provider': provider})
            db.execute(text('DELETE FROM providers WHERE id=:provider'), {'provider': provider})


@pytest.fixture
def editorial_games(client):
    # Editorial endpoints and the catalog select live-classified products.
    # These rows use that discriminator solely to exercise the same paths in rehearsal.
    with synthetic_game_catalog(('LOL', 'VALORANT-D'), source='live') as games:
        yield games


@pytest.fixture
def notification_game_id(client):
    with synthetic_game_catalog(('NOTIFICATION',), source='mock') as games:
        yield games['NOTIFICATION']['id']
