import sqlite3
from contextlib import closing

import pytest

import game_topup
import server

OWNER = {'id': 1}
CUSTOMER = {'id': 2, 'role': 'customer'}
PUBLICATION = {'id': 1, 'publish': 1, 'note': 'Synthetic package approval'}


def sync_package(db, cost):
    game_topup.sync_games(db, [{
        'code': 'FIXTURE',
        'name': 'Fixture game',
        'description': '',
        'image': None,
        'kind': 'game',
        'packages': [{'id': '1', 'name': 'Fixture package', 'cost': cost}],
    }])
    db.commit()


@pytest.fixture
def catalog():
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.executescript("""
            CREATE TABLE providers(id TEXT PRIMARY KEY, name TEXT, mode TEXT);
            CREATE TABLE users(id INTEGER PRIMARY KEY, balance INTEGER);
            CREATE TABLE memberships(id TEXT PRIMARY KEY, discount INTEGER);
            CREATE TABLE audit_log(actor_id INTEGER, action TEXT, subject TEXT);
            CREATE TABLE ledger(user_id INTEGER, kind TEXT, amount INTEGER, reference TEXT);
            INSERT INTO users VALUES (1, 0), (2, 2000);
        """)
        game_topup.migrate(db)
        db.commit()
        sync_package(db, '1.00')
        yield db


def price_history(db):
    return [tuple(row) for row in db.execute('SELECT cost,retail FROM game_price_history ORDER BY id')]


@pytest.mark.parametrize(('retail', 'promotion'), [(120, None), (180, 120)])
def test_cost_increase_requires_compliant_repricing_before_republication(catalog, retail, promotion):
    game_topup.price_package(
        catalog, OWNER, {'id': 1, 'amount': retail, 'minimum_profit': 10, 'promotion': promotion}, server,
    )
    game_topup.publish(catalog, OWNER, PUBLICATION, server)
    uid = '000012'
    total = game_topup.quote(catalog, CUSTOMER, {'package_id': 1, 'uid': uid}, server)['total']
    order = game_topup.mock_buy(catalog, CUSTOMER, {
        'package_id': 1, 'uid': uid, 'expected_total': total, 'reference': 'synthetic-order-1',
    }, server)
    assert total == 120
    catalog.commit()

    sync_package(catalog, '1.50')
    assert catalog.execute('SELECT published FROM game_packages').fetchone()[0] == 0
    history = [('1.00', None), ('1.00', retail), ('1.50', retail)]
    assert price_history(catalog) == history

    with pytest.raises(server.ApiError) as rejected:
        game_topup.publish(catalog, OWNER, PUBLICATION, server)
    assert rejected.value.code == 409
    assert catalog.execute('SELECT published FROM game_packages').fetchone()[0] == 0
    assert price_history(catalog) == history
    assert game_topup.publish(catalog, OWNER, {**PUBLICATION, 'publish': 0}, server) == {'ok': True}

    with pytest.raises(server.ApiError) as below_floor:
        game_topup.price_package(catalog, OWNER, {'id': 1, 'amount': 180, 'promotion': 159}, server)
    assert below_floor.value.code == 400
    assert price_history(catalog) == history

    game_topup.price_package(catalog, OWNER, {'id': 1, 'amount': 180, 'promotion': 160}, server)
    assert game_topup.publish(catalog, OWNER, PUBLICATION, server) == {'ok': True}
    assert game_topup.quote(catalog, CUSTOMER, {'package_id': 1}, server) == {'total': 160, 'coupon': ''}
    assert price_history(catalog) == [*history, ('1.50', 180)]
    snapshot = catalog.execute('SELECT uid,retail,expected_cost FROM game_orders WHERE id=?', (order['id'],))
    assert tuple(snapshot.fetchone()) == ('000012', 120, '1.00')


def test_explicit_preserve_policy_keeps_admin_game_and_package_fields(catalog):
    catalog.execute("""UPDATE game_products SET name='Admin game',description='Admin description',kind='manual',
        category='Manual category',popular=1,min_price='5.00' WHERE source='live' AND code='FIXTURE'""")
    catalog.execute("""UPDATE game_packages SET name='Admin package',retail=2500,promotion=2300,
        minimum_profit=100,published=1 WHERE external_id='1'""")
    game_id = catalog.execute("SELECT id FROM game_products WHERE code='FIXTURE'").fetchone()[0]
    package_id = catalog.execute("SELECT id FROM game_packages WHERE external_id='1'").fetchone()[0]
    catalog.commit()

    game_topup.sync_games(catalog, [{
        'code': 'FIXTURE', 'name': 'Provider game', 'description': 'Provider description', 'image': 'https://example.test/new.png',
        'kind': 'provider-kind', 'packages': [{'id': '1', 'name': 'Provider package', 'cost': '1.50'}],
    }], preserve={'game': {str(game_id)}, 'package': {str(package_id)}})

    game = catalog.execute("SELECT * FROM game_products WHERE id=?", (game_id,)).fetchone()
    package = catalog.execute("SELECT * FROM game_packages WHERE id=?", (package_id,)).fetchone()
    assert (game['name'], game['description'], game['kind'], game['category']) == (
        'Admin game', 'Admin description', 'manual', 'Manual category',
    )
    assert (game['popular'], game['min_price'], game['image_url']) == (1, '5.00', 'https://example.test/new.png')
    assert (package['name'], package['cost'], package['retail'], package['promotion'],
            package['minimum_profit'], package['published']) == ('Admin package', '1.50', 2500, 2300, 100, 0)


def test_legacy_sqlite_sync_keeps_its_existing_provider_owned_name_behavior(catalog):
    catalog.execute("UPDATE game_packages SET name='Admin package' WHERE external_id='1'")
    catalog.commit()

    sync_package(catalog, '1.25')

    assert catalog.execute("SELECT name FROM game_packages WHERE external_id='1'").fetchone()[0] == 'Fixture package'


@pytest.mark.parametrize('uid', ['', None, 12, '12 3', ' 000012', '000012\n', '１２', '1' * 51])
def test_quote_rejects_invalid_uid_when_supplied(catalog, uid):
    game_topup.price_package(catalog, OWNER, {'id': 1, 'amount': 120}, server)
    game_topup.publish(catalog, OWNER, PUBLICATION, server)

    with pytest.raises(server.ApiError) as rejected:
        game_topup.quote(catalog, CUSTOMER, {'package_id': 1, 'uid': uid}, server)
    assert rejected.value.code == 400


def test_full_sync_preserves_last_verified_game_and_packages_for_empty_detail(catalog):
    fixture_game = {'code': 'FIXTURE', 'name': 'Fixture game', 'description': '', 'image': None, 'kind': 'game',
                    'packages': [{'id': '1', 'name': 'Fixture package', 'cost': '1.00'}]}
    game_topup.sync_games(catalog, [
        fixture_game,
        {'code': 'A', 'name': 'Game A', 'description': '', 'image': None, 'kind': 'game',
         'packages': [{'id': 'a1', 'name': 'Pkg A1', 'cost': '1.00'}]},
        {'code': 'B', 'name': 'Game B', 'description': '', 'image': None, 'kind': 'game',
         'packages': [{'id': 'b1', 'name': 'Pkg B1', 'cost': '2.00'}]},
    ])
    catalog.execute("UPDATE game_products SET checked='2000-01-01' WHERE code='B'")
    catalog.commit()

    # Game B is still listed but returns empty packages (incomplete detail); Game A syncs normally.
    result = game_topup.sync_games(catalog, [
        fixture_game,
        {'code': 'A', 'name': 'Game A', 'description': '', 'image': None, 'kind': 'game',
         'packages': [{'id': 'a1', 'name': 'Pkg A1', 'cost': '1.50'}]},
        {'code': 'B', 'name': 'Unverified name', 'description': '', 'image': None, 'kind': 'game',
         'packages': []},
    ])
    catalog.commit()

    assert result == {'games': 3, 'packages': 2, 'preserved_incomplete': 1}
    a_pkg = catalog.execute(
        "SELECT p.cost, p.available FROM game_packages p JOIN game_products g ON g.id=p.game_id WHERE g.code='A'"
    ).fetchone()
    b_pkg = catalog.execute(
        "SELECT p.cost, p.available FROM game_packages p JOIN game_products g ON g.id=p.game_id WHERE g.code='B'"
    ).fetchone()
    assert tuple(a_pkg) == ('1.50', 1)
    assert tuple(b_pkg) == ('2.00', 1)
    assert tuple(catalog.execute("SELECT name,checked FROM game_products WHERE code='B'").fetchone()) == (
        'Game B', '2000-01-01',
    )
