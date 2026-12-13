"""Keep direct HTML navigation aligned with the Vue storefront routes."""
import json
from contextlib import nullcontext
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

from fastapi.testclient import TestClient

from app import main
from app.search_knowledge import KNOWLEDGE, KNOWLEDGE_PAGES


def test_local_spa_entry_serves_new_storefront_routes(monkeypatch, tmp_path):
    monkeypatch.setattr(main, 'DIST', tmp_path)
    (tmp_path / 'index.html').write_text('<main>SocialOne</main>', encoding='utf-8')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '8014')
    connection = SimpleNamespace(scalar=lambda *_: 1)
    monkeypatch.setattr(main.app.state, 'engine', SimpleNamespace(connect=lambda: nullcontext(connection)), raising=False)
    business_pages = json.loads((main.ROOT / 'frontend/src/business-pages.json').read_text(encoding='utf-8'))
    paths = [*KNOWLEDGE_PAGES, *('guides/' + slug for slug in KNOWLEDGE), 'policies', *business_pages, 'service-simulation']
    client = TestClient(main.app, base_url='http://127.0.0.1:8014')

    failures = {path: response.status_code for path in paths
                if (response := client.get('/v4/th/' + path)).status_code != 200}
    assert failures == {}
    assert client.get('/v4/th/policies/not-a-page').status_code == 404
    assert client.get('/v4/th/guides/payment-support/extra').status_code == 404


def test_local_root_redirects_to_v4_and_preserves_query(monkeypatch, tmp_path):
    monkeypatch.setattr(main, 'DIST', tmp_path)
    (tmp_path / 'index.html').write_text('<main>SocialOne</main>', encoding='utf-8')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '8014')
    client = TestClient(main.app, base_url='http://127.0.0.1:8014')

    response = client.get('/?q=game%20pass&ref=header', follow_redirects=False)

    assert response.status_code == 302
    target = urlsplit(response.headers['location'])
    # An explicit Thai prefix would override the saved preference and the site default.
    assert target.path == '/v4/'
    assert target.netloc == ''
    assert parse_qs(target.query) == {'q': ['game pass'], 'ref': ['header']}


def test_legacy_entry_and_static_files_remain_available(monkeypatch, tmp_path):
    monkeypatch.setattr(main, 'DIST', tmp_path)
    (tmp_path / 'index.html').write_text('<main>SocialOne</main>', encoding='utf-8')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '8014')
    client = TestClient(main.app, base_url='http://127.0.0.1:8014')
    index = (main.ROOT / 'web' / 'index.html').read_bytes()
    app_js = (main.ROOT / 'web' / 'app.js').read_bytes()

    assert client.get('/legacy/').content == index
    assert client.get('/app.js').content == app_js
