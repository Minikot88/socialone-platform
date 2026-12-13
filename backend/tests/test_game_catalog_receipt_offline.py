import game_topup
from app.api.v1 import content


class LegacyPgProjection:
    connection = object()

    def __init__(self):
        self.queries = []

    def execute(self, query, params=()):
        self.queries.append(str(query))
        return []


def test_main_uses_successful_real_catalog_receipts_for_games_and_packages(monkeypatch):
    monkeypatch.setattr(content, 'native_preview', lambda *_: False)
    monkeypatch.setattr(content, 'local_storefront', lambda: True)

    predicate, params = content._verified_game_sql(object())
    package_predicate = content._verified_package_sql(object())

    assert "action IN ('sync','scheduled-sync')" in predicate
    assert "outcome='ok'" in predicate
    assert "action IN ('sync','scheduled-sync')" in package_predicate
    assert params == {}


def test_qa_uses_only_host_verified_receipt_without_exercise_fallback(monkeypatch):
    monkeypatch.setattr(content, 'native_preview', lambda *_: True)
    monkeypatch.setattr(content, 'local_storefront', lambda: False)

    predicate, params = content._verified_game_sql(object())
    sql = str(content.public_game_search_query(object()))
    package_sql = str(content.public_game_package_search_query(object()))

    assert "action='qa-host-read'" in predicate
    assert "action IN ('sync','scheduled-sync'" not in predicate
    assert 'category=:exercise_game' not in predicate
    assert "game_products.checked = (SELECT created FROM game_sync_log" in sql
    assert "game_packages.published =" in package_sql
    assert "game_packages.checked = (SELECT created FROM game_sync_log" in package_sql
    assert params == {}


def test_ticket_exemption_is_limited_to_native_qa(monkeypatch):
    monkeypatch.setattr(content, 'active_exercise_game', lambda *_: 'QA-' + 'a' * 24)
    monkeypatch.setattr(content, 'native_preview', lambda *_: False)
    monkeypatch.setattr(content, 'local_storefront', lambda: True)

    main_predicate, _ = content._verified_game_sql(object())
    assert 'exercise_game' not in main_predicate

    monkeypatch.setattr(content, 'native_preview', lambda *_: True)
    qa_predicate, params = content._verified_game_sql(object())
    package_predicate = content._verified_package_sql(object())
    assert 'g.category=\'QA\' AND g.code=:exercise_game' in qa_predicate
    assert "g.code=:exercise_game" in package_predicate
    assert package_predicate.count('(') == package_predicate.count(')')
    assert content.game_detail_packages_query(object()).compile().params['exercise_game'] == 'QA-' + 'a' * 24
    assert params == {'exercise_game': 'QA-' + 'a' * 24}


def test_legacy_pg_game_store_binds_rows_to_the_last_successful_receipt(monkeypatch):
    import app.publication

    monkeypatch.setattr(app.publication, 'native_preview', lambda *_: True)
    monkeypatch.setattr(app.publication, 'local_storefront', lambda: False)
    db = LegacyPgProjection()

    assert game_topup.published(db, {}) == []
    public_query = next(query for query in db.queries if 'JOIN game_packages p' in query)
    assert "action='qa-host-read'" in public_query
    assert "p.checked=(SELECT created FROM game_sync_log" in public_query
