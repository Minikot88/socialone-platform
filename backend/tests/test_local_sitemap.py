"""The local API server must support the same sitemap preview links as SSR."""
from contextlib import nullcontext

import pytest
from defusedxml import ElementTree
from fastapi.testclient import TestClient

from app.api.v1 import international
from app.main import app

NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'


@pytest.fixture
def preview(monkeypatch):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '1')
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    return TestClient(app, base_url='http://127.0.0.1:18015')


def test_fixture_sitemap_preview_is_populated_but_not_indexable(preview, monkeypatch):
    monkeypatch.setattr(international, 'fixture_mode', lambda: True)
    monkeypatch.setattr(international, 'marketplace', lambda *_args, **_kwargs: nullcontext((None, None)))
    monkeypatch.setattr(international, 'published_paths', lambda *_args, **_kwargs: {
        'th': {'sitemap': ['/v4/th/', '/v4/th/knowledge']}, 'en': {'sitemap': []},
    })
    inventory = preview.get('/api/v1/market/search-inventory')
    assert inventory.status_code == 200 and inventory.json() == {'sitemaps': {}}
    index = preview.get('/sitemap.xml')
    assert index.status_code == 200
    assert index.headers['content-type'].startswith('application/xml')
    assert 'noindex' in index.headers['x-robots-tag']
    parsed = ElementTree.fromstring(index.content)
    assert parsed.tag == NS + 'sitemapindex'
    links = [node.text for node in parsed.iter(NS + 'loc')]
    assert links == ['http://127.0.0.1:18015/sitemaps/th.xml']
    child = preview.get('/sitemaps/th.xml')
    assert child.status_code == 200 and 'noindex' in child.headers['x-robots-tag']
    urls = [node.text for node in ElementTree.fromstring(child.content).iter(NS + 'loc')]
    assert urls == ['http://127.0.0.1:18015/v4/th/', 'http://127.0.0.1:18015/v4/th/knowledge']
    assert preview.get('/robots.txt').text == 'User-agent: *\nDisallow: /\n'
    assert preview.get('/sitemap.xml', headers={'Host': 'example.test'}).status_code == 403


def test_sitemap_segments_are_derived_only_from_published_inventory(preview, monkeypatch):
    paths = ['/v4/th/news/' + str(n) for n in range(5000)] + ['/v4/th/news/ข่าว & 1']
    monkeypatch.setattr(international, 'local_sitemap_inventory', lambda _: {'sitemaps': {'th': paths, 'en': []}})
    index = preview.get('/sitemap.xml')
    assert index.status_code == 200
    links = [node.text for node in ElementTree.fromstring(index.content).iter(NS + 'loc')]
    assert links == ['http://127.0.0.1:18015/sitemaps/th.xml', 'http://127.0.0.1:18015/sitemaps/th.2.xml']
    assert len(list(ElementTree.fromstring(preview.get(links[0]).content))) == 5000
    tail = ElementTree.fromstring(preview.get(links[1]).content)
    assert tail.tag == NS + 'urlset' and len(list(tail)) == 1
    assert next(tail.iter(NS + 'loc')).text == 'http://127.0.0.1:18015/v4/th/news/%E0%B8%82%E0%B9%88%E0%B8%B2%E0%B8%A7%20%26%201'
    for key in ('en', 'th.1', 'th.3', 'th.02', 'unknown'):
        assert preview.get(f'/sitemaps/{key}.xml').status_code == 404
