"""Public storefront search ranking and guarded PostgreSQL integration cases."""
import os
from unittest.mock import Mock
from urllib.parse import quote
from uuid import uuid4

import pytest
from argon2 import PasswordHasher
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.dialects import postgresql
from test_marketplace_runtime import admin_login, product_fixture

from app.api.v1 import storefront_search as search_module
from app.api.v1.compatibility import MAIN_HTTP_PORT
from app.api.v1.content import FAQ_REFERENCES, public_storefront_faq
from app.api.v1.storefront_search import (
    _article_candidate,
    _faq_candidates,
    _guide_candidates,
    _package_candidates,
    _product_candidate,
    _social_candidate,
    paginate_ranked,
    rank_public_candidates,
    rank_public_page,
)
from app.main import app
from app.search_knowledge import FAQ, KNOWLEDGE


def test_exact_identifiers_and_unicode_titles_rank_before_partial_matches():
    candidates = [
        {"kind": "game", "name": f"GIFT-CODE edition {i}", "search": f"GIFT-CODE edition {i}",
         "exact": [str(i)], "ref": str(i)}
        for i in range(25)
    ]
    candidates.extend([
        {"kind": "product", "name": "Gift code", "search": "Gift code GIFT-CODE",
         "exact": ["GIFT-CODE"], "ref": "GIFT-CODE"},
        {"kind": "news", "name": "Ｇｉｆｔ－Ｃｏｄｅ", "search": "Ｇｉｆｔ－Ｃｏｄｅ launch",
         "exact": ["Ｇｉｆｔ－Ｃｏｄｅ"], "ref": "localized"},
    ])

    ranked = rank_public_candidates(candidates, "GIFT-CODE")
    page, total = paginate_ranked(ranked, page=1, size=20)
    assert total == 27
    assert [item["ref"] for item in page[:2]] == ["localized", "GIFT-CODE"]
    assert all(item["kind"] != "game" for item in page[:2])


def test_search_page_windows_are_bounded_and_stable():
    items = [{"ref": str(i)} for i in range(205)]
    page, total = paginate_ranked(items, page=11, size=20)
    assert total == 205
    assert [item["ref"] for item in page] == [str(i) for i in range(200, 205)]


@pytest.mark.parametrize("query", ["เติมเกม", "240 wired", "夏祭り", "no match"])
@pytest.mark.parametrize("page,size", [(1, 1), (1, 20), (3, 20), (26, 20)])
def test_streaming_page_matches_full_rank_with_multilingual_rows_and_stable_ties(query, page, size):
    candidates = [
        {"kind": "game", "name": "เติมเกมฟรี", "search": "เติมเกมฟรี 夏祭り", "exact": [], "ref": str(index)}
        for index in range(480, 0, -1)
    ]
    candidates.extend([
        {"kind": "affiliate_gear", "name": "Wired monitor", "search": "wired refresh rate ２４０",
         "exact": [], "ref": "monitor"},
        {"kind": "news", "name": "夏祭り", "search": "夏祭り", "exact": ["夏祭り"], "ref": "event",
         "route": {"path": "/news:first"}},
        {"kind": "news", "name": "夏祭り", "search": "夏祭り", "exact": ["夏祭り"], "ref": "event",
         "route": {"path": "/news:second"}},
    ])

    expected = paginate_ranked(rank_public_candidates(candidates, query), page, size)
    assert rank_public_page(iter(candidates), query, page, size) == expected


def test_search_product_query_requires_customer_publication_even_in_fixture_mode(monkeypatch):
    db = Mock()
    db.execute.return_value.mappings.return_value = []
    monkeypatch.setattr(search_module.shop, "fixture_mode", lambda: True)
    monkeypatch.setattr(search_module.shop, "native_preview", lambda: False)
    monkeypatch.setattr(search_module, "public_services", lambda _db: [])
    monkeypatch.setattr(search_module, "_affiliate_candidates", lambda *_args: ())
    monkeypatch.setattr(search_module.content, "sample_article_rows", lambda _db: [])
    monkeypatch.setattr(search_module.content, "public_storefront_faq", lambda _db: [])

    list(search_module._public_candidates(db, "th", None))
    queries = [call.args[0] for call in db.execute.call_args_list]
    product_query, = (query for query in queries if "FROM shop_products" in str(query))
    sql = str(product_query.compile(dialect=postgresql.dialect(), compile_kwargs={"literal_binds": True}))
    assert "shop_products.content_origin = 'admin'" in sql
    assert "shop_products.publication_verified IS true" in sql
    assert "^QA-" in sql
    assert "shop_products.resale_record IN ('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')" in sql
    assert product_query.get_execution_options()["yield_per"] == search_module.ROW_BATCH_SIZE


def test_public_product_search_uses_category_description_and_region_only():
    row = {
        "id": 81, "sku": "MEMBER-ANNUAL", "name": "Digital membership", "game": "Game One",
        "platform": "PC", "category": "license", "description": "Annual access for Japan region",
        "region": "JP", "cost": "PRIVATE-COST-MUST-NOT-BE-SEARCHED",
    }
    candidate = _product_candidate(row, {}, {})

    assert rank_public_candidates([candidate], "license")[0]["ref"] == "MEMBER-ANNUAL"
    assert rank_public_candidates([candidate], "Annual access")[0]["ref"] == "MEMBER-ANNUAL"
    assert rank_public_candidates([candidate], "JP")[0]["ref"] == "MEMBER-ANNUAL"
    assert "PRIVATE-COST-MUST-NOT-BE-SEARCHED" not in candidate["search"]
    assert set(candidate) == {"kind", "name", "route", "ref", "search", "exact"}

    sample = _product_candidate({**row, "is_sample": True}, {}, {})
    assert sample["is_sample"] is True


def test_non_affiliate_search_matches_whitespace_terms_in_any_order():
    row = {
        "id": 81, "sku": "MEMBER-ANNUAL", "name": "Digital membership", "game": "Game One",
        "platform": "PC", "category": "license", "description": "Annual access for Japan region",
        "region": "JP", "cost": "PRIVATE-COST-MUST-NOT-BE-SEARCHED",
    }
    candidate = _product_candidate(row, {}, {})

    assert rank_public_candidates([candidate], "Japan Annual")[0]["ref"] == "MEMBER-ANNUAL"
    assert rank_public_candidates([candidate], "JP license")[0]["ref"] == "MEMBER-ANNUAL"


@pytest.mark.parametrize("kind", [
    "game", "package", "social", "product", "news", "skin", "event", "promotion", "help", "faq",
    "affiliate_gear", "affiliate_membership",
])
def test_shared_search_matcher_accepts_reversed_terms_for_every_kind(kind):
    candidate = {
        "kind": kind, "name": "Wired monitor", "search": "wired monitor 240", "exact": [], "ref": kind,
    }

    assert [item["ref"] for item in rank_public_candidates([candidate], "240 wired")] == [kind]


def test_single_token_thai_and_cjk_search_remains_substring_based():
    candidates = [
        {"kind": "game", "name": "เติมเกมฟรี", "search": "เติมเกมฟรี", "exact": [], "ref": "thai"},
        {"kind": "news", "name": "夏祭り", "search": "夏祭りイベント", "exact": [], "ref": "cjk"},
    ]

    assert rank_public_candidates(candidates, "เติมเกม")[0]["ref"] == "thai"
    assert rank_public_candidates(candidates, "夏祭り")[0]["ref"] == "cjk"


def test_public_social_search_includes_only_public_description_and_category():
    row = {
        "service_id": "social-71", "name": "Public profile support", "category": "profile",
        "platform": "ExampleNet", "description": "Supports verified public profiles",
        "payload": {"provider_secret": "MUST-NOT-BE-SEARCHED"},
    }
    candidate = _social_candidate(row)

    assert rank_public_candidates([candidate], "profile")[0]["ref"] == "social-71"
    assert rank_public_candidates([candidate], "verified public profiles")[0]["ref"] == "social-71"
    assert "MUST-NOT-BE-SEARCHED" not in candidate["search"]
    assert candidate["route"] == {"path": "/services", "query": {"q": "social-71", "exact_id": "true"}}


def test_skin_search_matches_published_localized_copy_without_changing_source_name():
    row = {"slug": "summer-skin", "title": "Summer outfit", "summary": "Limited annual costume",
           "category": "skin", "game": "Game One", "region": "Japan"}
    current = {("article", "summer-skin"): {
        "slug": "natsumatsuri-isho", "title": "夏祭り衣装", "description": "夏祭りイベント限定スキン",
    }}

    candidate = _article_candidate(row, current, {})

    assert candidate["name"] == "Summer outfit"
    assert candidate["route"] == {"path": "/news/natsumatsuri-isho"}
    assert rank_public_candidates([candidate], "夏祭り衣装")[0]["ref"] == "summer-skin"
    assert rank_public_candidates([candidate], "夏祭りイベント限定スキン")[0]["ref"] == "summer-skin"
    assert rank_public_candidates([candidate], "natsumatsuri-isho")[0]["ref"] == "summer-skin"
    assert rank_public_candidates([candidate], "Limited annual")[0]["ref"] == "summer-skin"
    assert rank_public_candidates([candidate], "Japan")[0]["ref"] == "summer-skin"

    # Draft translations are excluded by _translations and therefore cannot enter the maps.
    unpublished = _article_candidate(row, {}, {})
    assert rank_public_candidates([unpublished], "夏祭り衣装") == []


def test_postgres_skin_search_finds_only_published_translation(client):
    token = uuid4().hex
    source_slug = f"qa-skin-{token}"
    translated_slug = f"localized-skin-{token}"
    draft_slug = f"qa-skin-draft-{token}"
    draft_translation_source = f"qa-skin-untranslated-{token}"
    translated_title = f"Reviewed skin {token}"
    translated_description = f"Published skin description {token}"
    user_id = None
    try:
        with app.state.engine.begin() as db:
            user_id = db.scalar(text("""INSERT INTO users(name,email,password,role,balance)
                VALUES(:name,:email,:password,'customer',0) RETURNING id"""), {
                    "name": "Synthetic search test author",
                    "email": f"skin-search-{token}@example.test",
                    "password": PasswordHasher().hash(uuid4().hex),
                })
            for slug, title, state in (
                (source_slug, "Summer outfit", "published"),
                (draft_slug, "Draft summer outfit", "draft"),
                (draft_translation_source, "Untranslated summer outfit", "published"),
            ):
                db.execute(text("""INSERT INTO market_articles
                    (slug,title,summary,body,category,game,region,verified,author_id,state,publish_at,content_origin,publication_verified)
                    VALUES(:slug,:title,'summary','body','skin','Game One','TH',false,:author,:state,now(),'test',false)"""), {
                        "slug": slug, "title": title, "author": user_id, "state": state,
                    })
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
                VALUES ('article',:reference,'en','th',:slug,:title,:description,'','seo title','seo description','','PUBLISHED',:author)"""), {
                    "reference": source_slug, "slug": translated_slug, "title": translated_title,
                    "description": translated_description, "author": user_id,
                })
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
                VALUES ('article',:reference,'en','th',:slug,:title,:description,'','seo title','seo description','','DRAFT',:author)"""), {
                    "reference": draft_translation_source, "slug": f"draft-localized-{token}",
                    "title": f"Draft localized skin {token}", "description": "Draft description", "author": user_id,
                })

        found = client.get('/api/v1/market/search', params={"q": translated_title, "locale": "en"})
        assert found.status_code == 200, found.text
        item, = [candidate for candidate in found.json()["items"] if candidate["ref"] == source_slug]
        assert item["name"] == "Summer outfit"
        assert item["kind"] == "skin"
        assert item["route"] == {"path": f"/news/{translated_slug}"}

        hidden_title = client.get('/api/v1/market/search', params={"q": f"Draft localized skin {token}", "locale": "en"})
        assert hidden_title.status_code == 200, hidden_title.text
        assert all(candidate["ref"] != draft_translation_source for candidate in hidden_title.json()["items"])
    finally:
        with app.state.engine.begin() as db:
            db.execute(text("DELETE FROM localized_content WHERE entity='article' AND reference IN (:source,:draft,:untranslated)"), {
                "source": source_slug, "draft": draft_slug, "untranslated": draft_translation_source,
            })
            db.execute(text("DELETE FROM market_articles WHERE slug IN (:source,:draft,:untranslated)"), {
                "source": source_slug, "draft": draft_slug, "untranslated": draft_translation_source,
            })
            if user_id is not None:
                db.execute(text("DELETE FROM users WHERE id=:id"), {"id": user_id})


def test_static_guides_use_stable_refs_reviewed_aliases_and_thai_fallback():
    reviewed = {("guide", "game-topup"): {
        "title": "Reviewed UID guide", "description": "Reviewed UID steps", "slug": "uid-guide-reviewed",
    }}
    thai = {("guide", "test-wallet"): {
        "title": "Published Thai wallet guide", "description": "Thai wallet instructions", "slug": "กระเป๋าทดสอบ",
    }}
    candidates = _guide_candidates(reviewed, thai)
    exact_alias = rank_public_candidates(candidates, "uid-guide-reviewed")
    assert exact_alias[0]["kind"] == "help"
    assert exact_alias[0]["ref"] == "game-topup"
    assert exact_alias[0]["route"] == {"path": "/guides/uid-guide-reviewed"}
    assert exact_alias[0]["name"] == "Reviewed UID guide"
    fallback = next(item for item in candidates if item["ref"] == "test-wallet")
    assert fallback["name"] == "Published Thai wallet guide"
    assert fallback["route"] == {"path": "/guides/test-wallet"}
    assert "Thai wallet instructions" in fallback["search"]
    assert "Draft UID title" not in " ".join(item["search"] for item in candidates)
    assert set(item["ref"] for item in candidates) == set(KNOWLEDGE)


def test_public_faq_projection_deduplicates_curated_entries_and_keeps_db_ids():
    curated = FAQ[0]
    db_rows = [
        {"id": 13, "question": curated["question"], "answer": "Database duplicate answer"},
        {"id": 29, "question": "Database-only FAQ", "answer": "Database-only answer"},
    ]

    class FakeResult:
        def mappings(self):
            return db_rows

    class FakeConnection:
        def execute(self, _statement):
            return FakeResult()

    merged = public_storefront_faq(FakeConnection())
    by_question = {item["question"]: item for item in merged}
    assert by_question[curated["question"]]["id"] == f"help-{curated['guide']}"
    assert by_question[curated["question"]]["answer"] == curated["answer"]
    assert by_question["Database-only FAQ"] == db_rows[1]
    assert len(merged) == 1 + len(FAQ_REFERENCES)


def test_faq_candidates_search_published_translation_body_and_link_stable_anchors():
    faq = [
        {"id": "help-test-wallet", "question": "Test wallet question", "answer": "Source answer"},
        {"id": 29, "question": "Database FAQ question", "answer": "Database source answer"},
    ]
    current = {("faq", "help-test-wallet"): {
        "title": "Localized wallet title", "body": "Localized wallet answer", "slug": "unused-faq-slug",
    }}
    thai = {("faq", "29"): {
        "title": "Thai database question", "body": "Thai database answer", "slug": "unused-db-faq-slug",
    }}
    candidates = _faq_candidates(faq, current, thai)
    localized = next(item for item in candidates if item["ref"] == "help-test-wallet")
    assert localized["name"] == "Localized wallet title"
    assert localized["route"] == {"path": "/faq", "hash": "#faq-help-test-wallet"}
    assert rank_public_candidates(candidates, "Localized wallet answer")[0]["ref"] == "help-test-wallet"
    db_item = next(item for item in candidates if item["ref"] == "29")
    assert db_item["name"] == "Thai database question"
    assert db_item["route"] == {"path": "/faq", "hash": "#faq-29"}
    assert rank_public_candidates(candidates, "Thai database answer")[0]["ref"] == "29"
    assert set(candidates[0]) == {"kind", "name", "route", "ref", "search", "exact"}


def test_package_candidates_use_package_id_and_safe_locale_detail_routes():
    rows = [
        {"game_id": 41, "game_name": "Published game", "category": "RPG",
         "package_id": 92, "package_name": "Exact package name"},
        {"game_id": 42, "game_name": "Source game", "category": "Action",
         "package_id": 93, "package_name": "Source package"},
    ]

    class FakeResult:
        def mappings(self):
            return rows

    class FakeConnection:
        def execute(self, query):
            self.query = query
            return FakeResult()

    db = FakeConnection()
    translations = {("game", "41"): {"slug": "reviewed-game-slug", "title": "Localized game"}}
    candidates = list(_package_candidates(db, translations))
    exact_name = rank_public_candidates(candidates, "Exact package name")
    assert exact_name[0]["kind"] == "package"
    assert exact_name[0]["ref"] == "92"
    assert exact_name[0]["name"] == "Exact package name · Published game"
    assert exact_name[0]["route"] == {"path": "/games/reviewed-game-slug", "hash": "#package-92"}
    assert rank_public_candidates(candidates, "93")[0]["route"] == {
        "path": "/games/42", "query": {"source_ref": "1"}, "hash": "#package-93"}
    assert set(exact_name[0]) == {"kind", "name", "route", "ref", "search", "exact"}


def test_public_faq_search_uses_ids_translations_and_restores_fixtures(client):
    token = uuid4().hex[:12]
    locale = "en"
    curated_reference = "help-test-wallet"
    curated_question = FAQ_REFERENCES[curated_reference]["question"]
    curated_title = f"Draft curated FAQ {token}"
    db_title = f"Localized database FAQ {token}"
    db_body = f"Localized database answer {token}"
    db_slug = f"localized-faq-{token}"
    author_id = admin_login(client)["id"]
    raw_faq = client.get("/api/v1/market/help").json()["faq"]
    source_faq = next((item for item in raw_faq if item["question"] not in {
        entry["question"] for entry in FAQ_REFERENCES.values()}), None)
    created_faq_id = None
    if source_faq is None and len(raw_faq) < 100:
        with app.state.engine.begin() as db:
            created_faq_id = db.scalar(text("""INSERT INTO faq(question,answer) VALUES(:question,:answer)
                RETURNING id"""), {"question": f"Database FAQ question {token}",
                                    "answer": f"Database source answer {token}"})
        source_faq = {"id": created_faq_id, "question": f"Database FAQ question {token}",
                      "answer": f"Database source answer {token}"}
        if created_faq_id > 100:
            with app.state.engine.begin() as db:
                db.execute(text("DELETE FROM faq WHERE id=:id"), {"id": created_faq_id})
            created_faq_id = None
            source_faq = None
    if source_faq is None:
        pytest.skip("No unique public FAQ row can be isolated within the first 100 rows")

    refs = (str(source_faq["id"]), curated_reference)
    previous = {}
    with app.state.engine.connect() as db:
        for reference in refs:
            row = db.execute(text("""SELECT entity,reference,locale,source_locale,slug,title,description,body,
                seo_title,seo_description,image_alt,state,version,updated_by,updated
                FROM localized_content WHERE entity='faq' AND reference=:reference AND locale=:locale"""),
                {"reference": reference, "locale": locale}).mappings().first()
            previous[reference] = dict(row) if row else None

    try:
        with app.state.engine.begin() as db:
            translations = [
                {"reference": refs[0], "slug": db_slug, "title": db_title,
                 "description": f"Database description {token}", "body": db_body, "state": "PUBLISHED"},
                {"reference": curated_reference, "slug": f"draft-curated-{token}", "title": curated_title,
                 "description": f"Draft curated description {token}", "body": f"Draft curated answer {token}",
                 "state": "DRAFT"},
            ]
            for translation in translations:
                values = {**translation, "locale": locale, "author": author_id}
                if previous[translation["reference"]]:
                    db.execute(text("""UPDATE localized_content SET source_locale='th',slug=:slug,title=:title,
                        description=:description,body=:body,seo_title=:title,seo_description=:description,image_alt='',
                        state=:state,version=version+1,updated_by=:author,updated=now()
                        WHERE entity='faq' AND reference=:reference AND locale=:locale"""), values)
                else:
                    db.execute(text("""INSERT INTO localized_content
                        (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,
                         image_alt,state,updated_by)
                        VALUES ('faq',:reference,:locale,'th',:slug,:title,:description,:body,:title,:description,
                                '',:state,:author)"""), values)

        thai = client.get("/api/v1/market/search", params={"q": source_faq["question"], "locale": "th"})
        assert thai.status_code == 200, thai.text
        db_hit = next(item for item in thai.json()["items"] if item["kind"] == "faq" and item["ref"] == refs[0])
        assert db_hit["route"] == {"path": "/faq", "hash": f"#faq-{refs[0]}"}
        assert set(db_hit) == {"kind", "name", "route", "ref"}
        source_answer = client.get("/api/v1/market/search", params={"q": source_faq["answer"], "locale": "th"})
        assert any(item["ref"] == refs[0] for item in source_answer.json()["items"])

        localized = client.get("/api/v1/market/search", params={"q": db_title, "locale": locale})
        assert localized.status_code == 200, localized.text
        localized_hit = next(item for item in localized.json()["items"] if item["ref"] == refs[0])
        assert localized_hit["kind"] == "faq" and localized_hit["name"] == db_title
        assert localized_hit["route"] == {"path": "/faq", "hash": f"#faq-{refs[0]}"}
        answer_hit = client.get("/api/v1/market/search", params={"q": db_body, "locale": locale}).json()
        assert any(item["ref"] == refs[0] for item in answer_hit["items"])

        draft = client.get("/api/v1/market/search", params={"q": curated_title, "locale": locale})
        assert draft.status_code == 200, draft.text
        assert all(item["ref"] != curated_reference for item in draft.json()["items"])
        curated = client.get("/api/v1/market/search", params={"q": curated_question, "locale": locale}).json()
        curated_hit = next(item for item in curated["items"] if item["ref"] == curated_reference)
        assert curated_hit["name"] == curated_question
        assert curated_hit["route"] == {"path": "/faq", "hash": f"#faq-{curated_reference}"}

        snapshot = client.get("/api/v1/market/render-snapshot", params={"locale": locale, "path": "faq"})
        assert snapshot.status_code == 200, snapshot.text
        displayed = next(item for item in snapshot.json()["faq"] if str(item["id"]) == refs[0])
        assert displayed["translation"]["title"] == db_title
        assert displayed["translation"]["body"] == db_body
        raw = client.get("/api/v1/market/help").json()["faq"]
        assert all(isinstance(item["id"], int) for item in raw)
        assert any(item["id"] == source_faq["id"] for item in raw)
    finally:
        with app.state.engine.begin() as db:
            for reference in refs:
                original = previous[reference]
                if original:
                    db.execute(text("""UPDATE localized_content SET source_locale=:source_locale,slug=:slug,title=:title,
                        description=:description,body=:body,seo_title=:seo_title,seo_description=:seo_description,
                        image_alt=:image_alt,state=:state,version=:version,updated_by=:updated_by,updated=:updated
                        WHERE entity='faq' AND reference=:reference AND locale=:locale"""), original)
                else:
                    db.execute(text("DELETE FROM localized_content WHERE entity='faq' AND reference=:reference AND locale=:locale"),
                               {"reference": reference, "locale": locale})
            if created_faq_id is not None:
                db.execute(text("DELETE FROM faq WHERE id=:id"), {"id": created_faq_id})
        with app.state.engine.connect() as db:
            for reference in refs:
                restored = db.execute(text("""SELECT entity,reference,locale,source_locale,slug,title,description,body,
                    seo_title,seo_description,image_alt,state,version,updated_by,updated
                    FROM localized_content WHERE entity='faq' AND reference=:reference AND locale=:locale"""),
                    {"reference": reference, "locale": locale}).mappings().first()
                assert (dict(restored) if restored else None) == previous[reference]
            if created_faq_id is not None:
                assert db.scalar(text("SELECT count(*) FROM faq WHERE id=:id"), {"id": created_faq_id}) == 0


def test_package_search_matches_public_game_detail_and_excludes_ineligible_rows(client):
    token = uuid4().hex[:12].upper()
    locale = "en"
    game_ids = []
    package_ids = []
    game_slug = f"reviewed-game-{token.lower()}"
    valid_package_name = f"Gold bundle {token}"
    hidden_package_names = [f"Unavailable package {token}", f"Draft package {token}", f"Unpriced package {token}",
                            f"Unavailable game package {token}", f"Mock game package {token}"]
    valid_game_name = f"Live game {token}"
    try:
        with app.state.engine.begin() as db:
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            assert author_id

            def add_game(code, name, source="live", available=1):
                game_id = db.scalar(text("""INSERT INTO game_products
                    (provider_id,source,code,name,description,kind,available,category)
                    VALUES('24term',:source,:code,:name,'Public package search fixture','game',:available,'Search')
                    RETURNING id"""), {"source": source, "code": code, "name": name, "available": available})
                game_ids.append(game_id)
                return game_id

            def add_package(game_id, external_id, name, *, available=1, published=1, retail=1200):
                package_id = db.scalar(text("""INSERT INTO game_packages
                    (game_id,external_id,name,cost,retail,available,published)
                    VALUES(:game_id,:external_id,:name,'1.00',:retail,:available,:published) RETURNING id"""),
                    {"game_id": game_id, "external_id": external_id, "name": name, "retail": retail,
                     "available": available, "published": published})
                package_ids.append(package_id)
                return package_id

            live_game = add_game(f"PKG-LIVE-{token}", valid_game_name)
            valid_package_id = add_package(live_game, f"EXT-LIVE-{token}", valid_package_name)
            add_package(live_game, f"EXT-OFF-{token}", hidden_package_names[0], available=0)
            add_package(live_game, f"EXT-DRAFT-{token}", hidden_package_names[1], published=0)
            add_package(live_game, f"EXT-UNPRICED-{token}", hidden_package_names[2], retail=None)
            unavailable_game = add_game(f"PKG-UNAVAILABLE-{token}", f"Unavailable game {token}", available=0)
            add_package(unavailable_game, f"EXT-UNAVAILABLE-GAME-{token}", hidden_package_names[3])
            mock_game = add_game(f"PKG-MOCK-{token}", f"Mock game {token}", source="mock")
            add_package(mock_game, f"EXT-MOCK-{token}", hidden_package_names[4])
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,
                 image_alt,state,updated_by)
                VALUES ('game',:reference,:locale,'th',:slug,:title,'Reviewed game description','',:title,
                        'Reviewed game description','','PUBLISHED',:author)"""),
                {"reference": str(live_game), "locale": locale, "slug": game_slug,
                 "title": f"Reviewed game {token}", "author": author_id})

        package_name_search = client.get("/api/v1/market/search", params={
            "q": valid_package_name, "locale": locale,
        })
        assert package_name_search.status_code == 200, package_name_search.text
        hit = next(item for item in package_name_search.json()["items"]
                   if item["kind"] == "package" and item["ref"] == str(valid_package_id))
        assert hit["name"] == f"{valid_package_name} · {valid_game_name}"
        assert hit["route"] == {"path": f"/games/{game_slug}", "hash": f"#package-{valid_package_id}"}
        assert set(hit) == {"kind", "name", "route", "ref"}

        package_id_search = client.get("/api/v1/market/search", params={
            "q": str(valid_package_id), "locale": locale,
        })
        assert any(item["kind"] == "package" and item["ref"] == str(valid_package_id)
                   for item in package_id_search.json()["items"])
        for name in hidden_package_names:
            response = client.get("/api/v1/market/search", params={"q": name, "locale": locale})
            assert response.status_code == 200, response.text
            assert all(item["kind"] != "package" for item in response.json()["items"])

        target = client.get("/api/v1/market/render-snapshot", params={
            "locale": locale, "path": f"games/{game_slug}",
        })
        assert target.status_code == 200, target.text
        assert target.json()["detail"]["id"] == live_game
        assert [item["id"] for item in target.json()["detail"]["packages"]] == [valid_package_id]
        assert "cost" not in target.json()["detail"]["packages"][0]
        assert "external_id" not in target.json()["detail"]["packages"][0]
    finally:
        with app.state.engine.begin() as db:
            if game_ids:
                db.execute(text("DELETE FROM localized_content WHERE entity='game' AND reference=ANY(:refs) AND locale=:locale"),
                           {"refs": [str(game_id) for game_id in game_ids], "locale": locale})
            if package_ids:
                db.execute(text("DELETE FROM game_packages WHERE id=ANY(:ids)"), {"ids": package_ids})
            if game_ids:
                db.execute(text("DELETE FROM game_products WHERE id=ANY(:ids)"), {"ids": game_ids})
        with app.state.engine.connect() as db:
            assert db.scalar(text("SELECT count(*) FROM game_packages WHERE id=ANY(:ids)"),
                             {"ids": package_ids or [-1]}) == 0
            assert db.scalar(text("SELECT count(*) FROM game_products WHERE id=ANY(:ids)"),
                             {"ids": game_ids or [-1]}) == 0


def test_search_query_and_window_guards_do_not_require_database():
    port = os.environ.get("SOCIALONE_HTTP_PORT", str(MAIN_HTTP_PORT))
    browser = TestClient(app, base_url=f"http://127.0.0.1:{port}")
    invalid = [
        {"q": "   "}, {"q": "x" * 121}, {"q": "ok", "size": 101},
        {"q": "ok", "page": 10001}, {"q": "ok", "locale": "pt--BR"},
    ]
    for params in invalid:
        assert browser.get("/api/v1/market/search", params=params).status_code == 422


def test_search_reads_all_public_editorial_rows_and_uses_reviewed_locale_routes(client, monkeypatch):
    token = "search-" + uuid4().hex
    prefix = f"{token}-"
    slugs = [f"{prefix}{index:03d}" for index in range(205)]
    draft_slug = f"{prefix}draft"
    localized_slug = f"localized-{uuid4().hex}"
    try:
        with app.state.engine.begin() as db:
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            assert author_id
            db.execute(text("""INSERT INTO market_articles
                (slug,title,summary,body,category,game,region,verified,author_id,state,publish_at,content_origin,publication_verified)
                VALUES (:slug,:title,'summary','body','news','','TH',false,:author,'published',now(),'test',false)"""),
                [{"slug": slug, "title": token if index == 0 else f"{token} partial {index}", "author": author_id}
                 for index, slug in enumerate(slugs)])
            db.execute(text("""INSERT INTO market_articles
                (slug,title,summary,body,category,game,region,verified,author_id,state,publish_at,content_origin,publication_verified)
                VALUES (:slug,:title,'summary','body','news','','TH',false,:author,'draft',now(),'test',false)"""),
                {"slug": draft_slug, "title": token + " draft", "author": author_id})
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
                VALUES ('article',:reference,'en','th',:slug,:title,'description','','seo title','seo description','','PUBLISHED',:author)"""),
                {"reference": slugs[0], "slug": localized_slug, "title": f"localized-{token}", "author": author_id})

        response = client.get("/api/v1/market/search", params={"q": token, "page": 11, "size": 20, "locale": "th"})
        assert response.status_code == 200, response.text
        payload = response.json()
        assert (payload["page"], payload["size"], payload["total"]) == (11, 20, 205)
        assert len(payload["items"]) == 5
        first = client.get("/api/v1/market/search", params={"q": token, "locale": "th"}).json()
        assert first["items"][0]["ref"] == slugs[0]
        assert first["items"][0]["route"]["path"] == f"/news/{slugs[0]}"
        assert first["items"][0]["route"]["query"] == {"source_ref": "1"}
        assert set(first["items"][0]) == {"kind", "name", "route", "ref"}

        translated = client.get("/api/v1/market/search", params={"q": f"localized-{token}", "locale": "en"})
        assert translated.status_code == 200
        assert translated.json()["items"][0]["route"]["path"] == f"/news/{localized_slug}"
        assert "query" not in translated.json()["items"][0]["route"]

        with monkeypatch.context() as environment:
            environment.setenv("SOCIALONE_FIXTURES", "0")
            hidden = client.get("/api/v1/market/search", params={"q": token, "locale": "th"})
            assert hidden.status_code == 200
            assert hidden.json()["total"] == 0
    finally:
        with app.state.engine.begin() as db:
            db.execute(text("DELETE FROM localized_content WHERE entity='article' AND reference=:ref AND locale='en'"),
                       {"ref": slugs[0]})
            db.execute(text("DELETE FROM market_articles WHERE slug LIKE :prefix"), {"prefix": prefix + "%"})
            db.execute(text("DELETE FROM market_articles WHERE slug=:slug"), {"slug": draft_slug})


def test_search_includes_public_guides_and_only_published_locale_aliases(client):
    token = uuid4().hex[:12]
    locale = "en"
    reviewed_reference = "game-topup"
    draft_reference = "redeem-game-code"
    reviewed_slug = f"คู่มือ-{token}"
    draft_slug = f"draft-guide-{token}"
    reviewed_title = f"Reviewed guide {token}"
    reviewed_description = f"Reviewed guide steps {token}"
    draft_title = f"Draft guide {token}"
    refs = (reviewed_reference, draft_reference)
    previous = {}

    with app.state.engine.connect() as db:
        for reference in refs:
            row = db.execute(text("""SELECT entity,reference,locale,source_locale,slug,title,description,body,
                seo_title,seo_description,image_alt,state,version,updated_by,updated
                FROM localized_content WHERE entity='guide' AND reference=:reference AND locale=:locale"""),
                {"reference": reference, "locale": locale}).mappings().first()
            previous[reference] = dict(row) if row else None

    try:
        with app.state.engine.begin() as db:
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            assert author_id
            translations = [
                {"reference": reviewed_reference, "slug": reviewed_slug, "title": reviewed_title,
                 "description": reviewed_description, "body": f"Reviewed step {token}", "state": "PUBLISHED"},
                {"reference": draft_reference, "slug": draft_slug, "title": draft_title,
                 "description": f"Draft description {token}", "body": f"Draft step {token}", "state": "DRAFT"},
            ]
            for translation in translations:
                values = {**translation, "locale": locale, "author": author_id}
                if previous[translation["reference"]]:
                    db.execute(text("""UPDATE localized_content SET source_locale='th',slug=:slug,title=:title,
                        description=:description,body=:body,seo_title=:title,seo_description=:description,image_alt='',
                        state=:state,version=version+1,updated_by=:author,updated=now()
                        WHERE entity='guide' AND reference=:reference AND locale=:locale"""), values)
                else:
                    db.execute(text("""INSERT INTO localized_content
                        (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,
                         image_alt,state,updated_by)
                        VALUES ('guide',:reference,:locale,'th',:slug,:title,:description,:body,:title,:description,
                                '',:state,:author)"""), values)

        thai_title = KNOWLEDGE[reviewed_reference]["title"]
        thai = client.get("/api/v1/market/search", params={"q": thai_title, "locale": "th"})
        assert thai.status_code == 200, thai.text
        thai_hit = next(item for item in thai.json()["items"] if item["kind"] == "help" and item["ref"] == reviewed_reference)
        assert thai_hit["route"] == {"path": f"/guides/{reviewed_reference}"}
        slug_hit = client.get("/api/v1/market/search", params={"q": reviewed_reference, "locale": "th"}).json()
        assert next(item for item in slug_hit["items"] if item["ref"] == reviewed_reference)["route"] == {
            "path": f"/guides/{reviewed_reference}"}

        localized = client.get("/api/v1/market/search", params={"q": reviewed_title, "locale": locale})
        assert localized.status_code == 200, localized.text
        hit = next(item for item in localized.json()["items"] if item["ref"] == reviewed_reference)
        assert hit["kind"] == "help" and hit["name"] == reviewed_title
        assert hit["route"] == {"path": f"/guides/{quote(reviewed_slug)}"}
        translated_summary = client.get("/api/v1/market/search", params={"q": reviewed_description, "locale": locale})
        assert any(item["ref"] == reviewed_reference for item in translated_summary.json()["items"])

        draft = client.get("/api/v1/market/search", params={"q": draft_title, "locale": locale})
        assert draft.status_code == 200, draft.text
        assert all(item["ref"] != draft_reference for item in draft.json()["items"])
        assert client.get("/api/v1/market/render-snapshot", params={
            "locale": locale, "path": f"guides/{draft_slug}"}).status_code == 404

        guide_page = client.get("/api/v1/market/render-snapshot", params={
            "locale": locale, "path": f"guides/{reviewed_slug}"})
        assert guide_page.status_code == 200, guide_page.text
        assert guide_page.json()["guide"]["slug"] == reviewed_reference
        assert guide_page.json()["guide"]["title"] == reviewed_title
        assert guide_page.json()["guide"]["summary"] == reviewed_description
        for malformed in ("guides/unwanted/segment", "guides/..", "guides/has space"):
            assert client.get("/api/v1/market/render-snapshot", params={
                "locale": locale, "path": malformed}).status_code == 404
    finally:
        with app.state.engine.begin() as db:
            for reference in refs:
                original = previous[reference]
                if original:
                    db.execute(text("""UPDATE localized_content SET source_locale=:source_locale,slug=:slug,title=:title,
                        description=:description,body=:body,seo_title=:seo_title,seo_description=:seo_description,
                        image_alt=:image_alt,state=:state,version=:version,updated_by=:updated_by,updated=:updated
                        WHERE entity='guide' AND reference=:reference AND locale=:locale"""), original)
                else:
                    db.execute(text("DELETE FROM localized_content WHERE entity='guide' AND reference=:reference AND locale=:locale"),
                               {"reference": reference, "locale": locale})
        with app.state.engine.connect() as db:
            for reference in refs:
                restored = db.execute(text("""SELECT entity,reference,locale,source_locale,slug,title,description,body,
                    seo_title,seo_description,image_alt,state,version,updated_by,updated
                    FROM localized_content WHERE entity='guide' AND reference=:reference AND locale=:locale"""),
                    {"reference": reference, "locale": locale}).mappings().first()
                assert (dict(restored) if restored else None) == previous[reference]


def test_source_ref_bypasses_competing_product_alias_and_seo_redirect(isolated_catalog_client):
    client = isolated_catalog_client
    token = uuid4().hex[:10].upper()
    source_sku = f"SRC-{token}"
    competitor_sku = f"ALIAS-{token}"
    competitor_name = f"Alias target {token}"
    own_slug = f"own-source-{token.lower()}"
    admin = admin_login(client)
    source_id = competitor_id = None
    redirect_path = f"/v4/en/shop/{source_sku}"
    try:
        source_id, _ = product_fixture(client, admin, sku=source_sku, name=f"Source product {token}", reviewed=True)
        competitor_id, _ = product_fixture(client, admin, sku=competitor_sku, name=competitor_name, reviewed=True)
        with app.state.engine.begin() as db:
            # This test exercises customer-facing search and canonical routes,
            # so use transient reviewed products rather than hidden test-origin
            # products created by the generic QA fixture helper.
            db.execute(text("""UPDATE shop_products
                SET content_origin='admin', publication_verified=true
                WHERE id = ANY(:ids)"""), {'ids': [source_id, competitor_id]})
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            assert author_id
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
                VALUES ('product',:ref,'en','th',:slug,:title,'description','','seo title','seo description','','PUBLISHED',:author)"""),
                {"ref": str(competitor_id), "slug": source_sku, "title": "Competing alias", "author": author_id})

        search = client.get("/api/v1/market/search", params={"q": source_sku, "locale": "en"})
        assert search.status_code == 200, search.text
        hit = next(item for item in search.json()["items"] if item["ref"] == source_sku)
        assert hit["route"] == {"path": f"/shop/{source_sku}", "query": {"source_ref": "1"}}
        competing_hit = next(item for item in search.json()["items"] if item["ref"] == competitor_sku)
        assert competing_hit["route"] == {"path": f"/shop/{source_sku}"}

        ordinary = client.get("/api/v1/market/render-snapshot", params={"locale": "en", "path": f"shop/{source_sku}"})
        assert ordinary.status_code == 200, ordinary.text
        assert ordinary.json()["detail"]["sku"] == competitor_sku

        with app.state.engine.begin() as db:
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            db.execute(text("""INSERT INTO seo_redirects(source_path,target_path,status,updated_by)
                VALUES (:source,:target,308,:author)"""),
                {"source": redirect_path, "target": f"/v4/en/shop/{competitor_sku}", "author": author_id})
        qualified = client.get("/api/v1/market/render-snapshot", params={
            "locale": "en", "path": f"shop/{source_sku}", "source_ref": "1",
        })
        assert qualified.status_code == 200, qualified.text
        qualified_snapshot = qualified.json()
        assert qualified_snapshot["detail"]["sku"] == source_sku
        assert qualified_snapshot["canonical_path"] == f"shop/{source_sku}"
        assert qualified_snapshot["redirect"] is None
        assert qualified_snapshot["search_published"] is False
        assert qualified_snapshot["alternates"] == []

        with app.state.engine.begin() as db:
            db.execute(text("DELETE FROM seo_redirects WHERE source_path=:path"), {"path": redirect_path})
            author_id = db.scalar(text("SELECT id FROM users WHERE email='admin@local.test'"))
            db.execute(text("""INSERT INTO localized_content
                (entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
                VALUES ('product',:ref,'en','th',:slug,:title,'description','','seo title','seo description','','PUBLISHED',:author)"""),
                {"ref": str(source_id), "slug": own_slug, "title": "Own source translation", "author": author_id})

        qualified = client.get("/api/v1/market/render-snapshot", params={
            "locale": "en", "path": f"shop/{source_sku}", "source_ref": "1",
        })
        assert qualified.status_code == 200, qualified.text
        qualified_snapshot = qualified.json()
        assert qualified_snapshot["detail"]["sku"] == source_sku
        assert qualified_snapshot["canonical_path"] == f"shop/{own_slug}"
        ordinary = client.get("/api/v1/market/render-snapshot", params={"locale": "en", "path": f"shop/{source_sku}"})
        assert ordinary.status_code == 200, ordinary.text
        assert ordinary.json()["detail"]["sku"] == competitor_sku
    finally:
        with app.state.engine.begin() as db:
            db.execute(text("DELETE FROM seo_redirects WHERE source_path=:path"), {"path": redirect_path})
            product_ids = [product_id for product_id in (source_id, competitor_id) if product_id is not None]
            if product_ids:
                # Published test products create synthetic NEW_PRODUCT outbox rows via the normal trigger.
                db.execute(text("""DELETE FROM market_notifications WHERE event_id IN (
                    SELECT id FROM market_outbox WHERE product_id=ANY(:ids))"""), {"ids": product_ids})
                db.execute(text("DELETE FROM market_outbox WHERE product_id=ANY(:ids)"), {"ids": product_ids})
            if source_id is not None:
                db.execute(text("DELETE FROM localized_content WHERE entity='product' AND reference=:ref AND locale='en'"),
                           {"ref": str(source_id)})
                db.execute(text("DELETE FROM shop_products WHERE id=:id"), {"id": source_id})
            if competitor_id is not None:
                db.execute(text("DELETE FROM localized_content WHERE entity='product' AND reference=:ref AND locale='en'"),
                           {"ref": str(competitor_id)})
                db.execute(text("DELETE FROM shop_products WHERE id=:id"), {"id": competitor_id})
