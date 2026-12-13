from contextlib import contextmanager
from datetime import UTC, datetime
from unittest.mock import MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import content, storefront_search
from app.sample_content import editorial_examples


def test_search_exposes_only_public_fields_and_marks_generated_editorial(monkeypatch):
    sample = next(row for row in editorial_examples(datetime.now(UTC)) if row['category'] == 'skin')
    persisted = {
        'slug': 'editorial-exercise', 'title': 'Archived reporting exercise', 'category': 'news', 'game': '',
        'is_sample': True,
    }
    db = MagicMock()

    def scalar(query, *_args):
        sql = str(query)
        if 'FROM website_revisions' in sql:
            return {}
        if 'FROM business_settings' in sql:
            return True
        assert 'FROM locale_settings' in sql
        return 1

    db.scalar.side_effect = scalar

    def execute(query, *_args):
        result = MagicMock()
        columns = getattr(query, 'selected_columns', ())
        result.mappings.return_value = [persisted] if 'slug' in columns and 'title' in columns else []
        return result

    @contextmanager
    def public_marketplace(_request, *, public):
        assert public
        yield db, None

    db.execute.side_effect = execute
    monkeypatch.setattr(storefront_search, 'marketplace', public_marketplace)
    monkeypatch.setattr(storefront_search, 'public_services', lambda _db: [])
    monkeypatch.setattr(content, 'fixture_mode', lambda: True)
    app = FastAPI()
    app.include_router(storefront_search.router)

    with TestClient(app) as client:
        response = client.get('/api/v1/market/search', params={'q': sample['title']})
        assert response.status_code == 200
        assert response.json()['items'] == [{
            'kind': 'skin', 'name': sample['title'], 'ref': sample['slug'], 'is_sample': True,
            'route': {'path': f"/news/{sample['slug']}", 'query': {'source_ref': '1'}},
        }]

        exercise = client.get('/api/v1/market/search', params={'q': persisted['slug']})
        assert exercise.status_code == 200
        assert set(exercise.json()['items'][0]) == {'kind', 'name', 'route', 'ref'}

        monkeypatch.setattr(content, 'fixture_mode', lambda: False)
        hidden = client.get('/api/v1/market/search', params={'q': sample['slug']})
        assert hidden.status_code == 200
        assert hidden.json()['total'] == 0
