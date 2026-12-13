from collections import Counter
from contextlib import contextmanager
from datetime import datetime

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import content

ARTICLES = '/api/v1/market/articles'
PROMOTION_SLUG = 'sample-weekend-savings'


class Rows(list):
    def mappings(self):
        return self

    def first(self):
        return next(iter(self), None)


@pytest.fixture
def editorial(monkeypatch):
    rows = []

    class Reader:
        def execute(self, statement):
            fields = statement.selected_columns.keys()
            matching = rows[:]
            slug = statement.compile().params.get('slug_1')
            if isinstance(slug, str):
                matching = [row for row in matching if row['slug'] == slug]
            return Rows({key: row.get(key) for key in fields} for row in matching)

    @contextmanager
    def marketplace(request, *, public):
        assert public
        yield Reader(), None

    monkeypatch.setattr(content, 'marketplace', marketplace)
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '1')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setenv('SOCIALONE_DATABASE_URL',
                       'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal')
    app = FastAPI()
    app.include_router(content.router)
    with TestClient(app) as browser:
        yield browser, rows, Reader()


def test_editorial_samples_cover_sections_and_simulated_windows(editorial):
    browser, _, reader = editorial
    response = browser.get(ARTICLES)
    assert response.status_code == 200
    samples = response.json()['articles']
    assert Counter(a['category'] for a in samples) == {'news': 6, 'event': 6, 'skin': 6, 'promotion': 6}
    assert len({a['slug'] for a in samples}) == len(samples)
    assert all(a['is_sample'] and not a['verified'] and not a['source_url'] and not a['image'] and not a['assets']
               for a in samples)
    assert all(not a['game_id'] for a in samples)
    for category in ('event', 'skin', 'promotion'):
        dated = [a for a in samples if a['category'] == category]
        assert {a['availability'] for a in dated} == {'available', 'upcoming', 'ended'}
        assert all(datetime.fromisoformat(a['starts_at']) < datetime.fromisoformat(a['ends_at']) for a in dated)
    in_list = next(a for a in samples if a['slug'] == PROMOTION_SLUG)
    assert browser.get(f'{ARTICLES}/{PROMOTION_SLUG}').json() == in_list
    assert {a['slug'] for a in content.sample_article_rows(reader)} == {a['slug'] for a in samples}


def test_editorial_samples_fill_gaps_and_yield_to_published_rows(editorial):
    browser, rows, reader = editorial
    rows.append({'slug': PROMOTION_SLUG, 'title': 'Published offer', 'category': 'promotion', 'is_sample': False})
    rows.append({'slug': 'qa-exercise-skin', 'title': 'Exercise record', 'category': 'skin', 'is_sample': True})
    articles = browser.get(ARTICLES).json()['articles']
    assert articles[0]['title'] == 'Published offer' and articles[0]['is_sample'] is False
    assert articles[1]['title'] == 'Exercise record' and articles[1]['is_sample'] is True
    assert Counter(a['category'] for a in articles)['promotion'] == 6
    assert [a['slug'] for a in articles].count(PROMOTION_SLUG) == 1
    assert browser.get(f'{ARTICLES}/{PROMOTION_SLUG}').json()['title'] == 'Published offer'
    omitted = next(a['slug'] for a in articles if a['category'] == 'promotion' and a['is_sample'])
    rows.extend({'slug': f'published-offer-{index}', 'category': 'promotion', 'is_sample': False} for index in range(5))
    assert all(a['category'] != 'promotion' for a in content.sample_article_rows(reader))
    assert browser.get(f'{ARTICLES}/{omitted}').status_code == 404


@pytest.mark.parametrize(('variable', 'value'), [
    ('SOCIALONE_FIXTURES', '0'),
    ('SOCIALONE_HTTP_PORT', '18014'),
])
def test_editorial_samples_fail_closed_outside_rehearsal(editorial, monkeypatch, variable, value):
    browser, _, reader = editorial
    monkeypatch.setenv(variable, value)
    assert browser.get(ARTICLES).json() == {'articles': []}
    assert browser.get(f'{ARTICLES}/{PROMOTION_SLUG}').status_code == 404
    assert content.sample_article_rows(reader) == []
