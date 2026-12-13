"""Isolated byte validation tests for the local asset upload contract."""
import base64
import json
from contextlib import contextmanager
from io import BytesIO

import pytest
from fastapi import HTTPException
from PIL import Image

import app.api.v1.assets as assets
from app.api.v1.assets import _validated_image


def png_bytes():
    output = BytesIO()
    Image.new('RGB', (4, 4), 'blue').save(output, format='PNG')
    return output.getvalue()


def test_valid_png_is_normalized():
    content, mime = _validated_image(png_bytes(), 'image/png')
    assert content.startswith(b'\x89PNG\r\n\x1a\n')
    assert mime == 'image/png'


@pytest.mark.parametrize(('data', 'mime'), [(b'<svg/>', 'image/svg+xml'), (b'not-image', 'image/png'), (png_bytes(), 'image/jpeg'), (b'', 'image/png')])
def test_invalid_or_mismatched_upload_fails_closed(data, mime):
    with pytest.raises(HTTPException):
        _validated_image(data, mime)


def test_upload_bytes_are_bounded(monkeypatch):
    import app.api.v1.assets as assets
    monkeypatch.setattr(assets, 'MAX_UPLOAD_BYTES', 12)
    with pytest.raises(HTTPException) as error:
        _validated_image(png_bytes(), 'image/png')
    assert error.value.status_code == 413


def test_upload_requires_catalog_context_and_deletes_file_when_insert_fails(monkeypatch, tmp_path):
    from starlette.requests import Request

    class DB:
        calls = 0
        def scalar(self, *_args, **_kwargs):
            self.calls += 1
            if self.calls == 1:
                return 1
            raise RuntimeError('simulated database failure')

    permissions = []
    @contextmanager
    def marketplace(_request, *, permission):
        permissions.append(permission)
        assert permission == 'catalog'
        yield DB(), {'id': 9}

    body = {'entity': 'game', 'reference': '42', 'role': 'cover', 'alt': 'Owner cover',
                'source_url': 'https://publisher.com/game', 'license_note': 'Owner supplied pending review'}
    headers = [(b'content-type', b'image/png'),
               (b'x-asset-metadata', base64.b64encode(json.dumps(body).encode()))]
    content = png_bytes()
    sent = False
    async def receive():
        nonlocal sent
        if sent:
            return {'type': 'http.request', 'body': b'', 'more_body': False}
        sent = True
        return {'type': 'http.request', 'body': content, 'more_body': False}
    request = Request({'type': 'http', 'method': 'POST', 'headers': headers,
                       'path': '/api/v1/market/staff/assets/upload', 'query_string': b'', 'server': ('test', 80),
                       'client': ('test', 1), 'scheme': 'http'}, receive)
    monkeypatch.setattr(assets, 'marketplace', marketplace)
    monkeypatch.setattr(assets, '_audit', lambda *_args: None)
    monkeypatch.setattr(assets, 'MEDIA_ROOT', tmp_path)
    with pytest.raises(RuntimeError, match='simulated database failure'):
        import asyncio
        asyncio.run(assets.upload_asset(request))
    assert permissions == ['catalog']
    assert list(tmp_path.iterdir()) == []


def test_upload_urls_require_same_host_and_generated_filename():
    from starlette.requests import Request
    request = Request({'type': 'http', 'method': 'POST', 'headers': [(b'host', b'localhost:8000')],
                       'path': '/', 'query_string': b'', 'server': ('localhost', 8000),
                       'client': ('localhost', 1), 'scheme': 'http'})
    filename = '0123456789abcdef0123456789abcdef.png'
    assert assets._local_upload_url(f'http://localhost:8000/api/v1/media/{filename}', request) == f'/api/v1/media/{filename}'
    assert assets._local_upload_url(f'http://localhost:8000/api/v1/media/../{filename}', request) is None
    assert assets._local_upload_url(f'http://remote.example/api/v1/media/{filename}', request) is None


def test_public_media_does_not_serve_pending_or_unverified_asset(monkeypatch, tmp_path):
    from contextlib import contextmanager

    from starlette.requests import Request

    filename = '0123456789abcdef0123456789abcdef.png'
    (tmp_path / filename).write_bytes(png_bytes())
    @contextmanager
    def public_context(_request, *, public):
        assert public is True
        class DB:
            def scalar(self, statement, _params):
                sql = str(statement)
                assert "status='approved'" in sql and "usage_scope='commercial'" in sql
                assert 'rights_checked_at<=now()' in sql
                assert "health_checked_at>=now()-interval '7 days'" in sql
                return None
        yield DB(), None

    request = Request({'type': 'http', 'method': 'GET', 'headers': [], 'path': '/media/' + filename,
                       'query_string': b'', 'server': ('localhost', 8000), 'client': ('localhost', 1), 'scheme': 'http'})
    monkeypatch.setattr(assets, 'marketplace', public_context)
    monkeypatch.setattr(assets, 'MEDIA_ROOT', tmp_path)
    with pytest.raises(HTTPException) as error:
        assets.public_media(request, filename)
    assert error.value.status_code == 404


def test_public_media_rechecks_rights_and_prevents_caching(monkeypatch, tmp_path):
    from contextlib import contextmanager

    from starlette.requests import Request

    filename = '0123456789abcdef0123456789abcdef.png'
    (tmp_path / filename).write_bytes(png_bytes())
    rights_active = True

    @contextmanager
    def public_context(_request, *, public):
        assert public is True
        class DB:
            def scalar(self, *_args, **_kwargs): return int(rights_active)
        yield DB(), None

    request = Request({'type': 'http', 'method': 'GET', 'headers': [], 'path': '/media/' + filename,
                       'query_string': b'', 'server': ('localhost', 8000), 'client': ('localhost', 1), 'scheme': 'http'})
    monkeypatch.setattr(assets, 'marketplace', public_context)
    monkeypatch.setattr(assets, 'MEDIA_ROOT', tmp_path)
    response = assets.public_media(request, filename)
    assert response.media_type == 'image/png'
    assert response.headers['cache-control'] == 'no-store'
    rights_active = False
    with pytest.raises(HTTPException) as error:
        assets.public_media(request, filename)
    assert error.value.status_code == 404


def test_staff_preview_requires_catalog_permission_and_valid_asset_row(monkeypatch, tmp_path):
    from contextlib import contextmanager

    from starlette.requests import Request

    filename = '0123456789abcdef0123456789abcdef.png'
    (tmp_path / filename).write_bytes(png_bytes())
    @contextmanager
    def protected_context(_request, *, permission):
        assert permission == 'catalog'
        class DB:
            def scalar(self, *_args, **_kwargs): return 1
        yield DB(), {'id': 2}

    request = Request({'type': 'http', 'method': 'GET', 'headers': [], 'path': '/staff/' + filename,
                       'query_string': b'', 'server': ('localhost', 8000), 'client': ('localhost', 1), 'scheme': 'http'})
    monkeypatch.setattr(assets, 'marketplace', protected_context)
    monkeypatch.setattr(assets, 'MEDIA_ROOT', tmp_path)
    response = assets.preview_upload(request, filename)
    assert response.media_type == 'image/png'
    assert response.headers['cache-control'] == 'private, no-store'


def test_publishable_accepts_only_generated_local_media_urls_or_existing_cdn():
    from datetime import UTC, datetime, timedelta

    from app.game_content import asset_publishable

    now = datetime.now(UTC)
    row = {'owner_name': 'Image owner', 'provenance': 'owner', 'usage_scope': 'commercial',
           'rights_url': 'https://publisher.com/rights', 'license_note': 'Commercial reuse is authorized',
           'rights_checked_at': now - timedelta(hours=1), 'rights_expires_at': None, 'http_status': 200,
           'media_type': 'image/png', 'health_checked_at': now - timedelta(hours=1), 'entity': 'game'}
    assert asset_publishable({**row, 'url': '/api/v1/media/0123456789abcdef0123456789abcdef.png'}, now)
    assert asset_publishable({**row, 'url': 'https://cdn.24term.in.th/game/cover.png'}, now)
    for invalid_url in ('/api/v1/media/../0123456789abcdef0123456789abcdef.png',
                        '/api/v1/media/0123456789abcdef0123456789abcdef.svg',
                        'https://unknown.example/image.png'):
        assert not asset_publishable({**row, 'url': invalid_url}, now)
