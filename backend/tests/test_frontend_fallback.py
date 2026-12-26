"""Public Vue route fallback allowlist contract."""

from fastapi.testclient import TestClient

from app.main import FrontendAssets, app


def test_supported_locale_market_deep_links_serve_the_vue_shell(monkeypatch):
    """Locale-backed market routes survive direct navigation and browser reload."""
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    for path in (
        '/v4/th/pages',
        '/v4/en/pages/socialone-info',
        '/v4/th/game-accounts',
        '/v4/th/offers/gear',
        '/v4/th/offers/membership',
        '/v4/th/admin/affiliate',
        '/v4/th/games/12',
        '/v4/th/games/localized-title',
        '/v4/th/history/social/12',
    ):
        response = client.get(path)
        assert response.status_code == 200
        assert 'text/html' in response.headers['content-type']


def test_unknown_frontend_deep_link_stays_not_found(monkeypatch):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    for path in ('unrecognized-market', 'pages/example/extra', 'pages/bad_slug', 'games/extra/999', 'history/bad/1', 'history/social/bad'):
        assert client.get('/v4/th/' + path).status_code == 404, path


def test_static_assets_compress_scripts_without_changing_range_or_api(monkeypatch):
    from app.main import DIST

    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    asset = max((DIST / 'assets').glob('*.js'), key=lambda entry: entry.stat().st_size)
    url = '/v4/assets/' + asset.name
    original = asset.read_bytes()
    compressed = client.get(url, headers={'Accept-Encoding': 'gzip'})
    assert compressed.status_code == 200
    assert compressed.headers.get('content-encoding') == 'gzip'
    assert 'accept-encoding' in compressed.headers['vary'].lower()
    assert compressed.content == original
    plain = client.get(url, headers={'Accept-Encoding': 'identity'})
    assert plain.status_code == 200 and 'content-encoding' not in plain.headers
    assert plain.content == original
    disabled = client.get(url, headers={'Accept-Encoding': 'gzip;q=0, identity'})
    assert 'content-encoding' not in disabled.headers and disabled.content == original
    sliced = client.get(url, headers={'Range': 'bytes=0-2620', 'Accept-Encoding': 'gzip'})
    assert sliced.status_code == 206 and 'content-encoding' not in sliced.headers
    assert sliced.content == original[:2621]
    schema = client.get('/openapi.json', headers={'Accept-Encoding': 'gzip'})
    assert schema.status_code == 200 and 'content-encoding' not in schema.headers


def test_pwa_public_files_are_served_from_allowlisted_build_paths(monkeypatch):
    from app.main import DIST

    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    expected = {
        '/v4/manifest.webmanifest': ('manifest.webmanifest', 'application/manifest+json'),
        '/v4/sw.js': ('sw.js', 'text/javascript'),
        '/v4/offline.html': ('offline.html', 'text/html'),
        '/v4/icons/icon-192.png': ('icons/icon-192.png', 'image/png'),
        '/v4/icons/icon-512.png': ('icons/icon-512.png', 'image/png'),
        '/v4/icons/icon-maskable-512.png': ('icons/icon-maskable-512.png', 'image/png'),
        '/v4/icons/apple-touch-icon.png': ('icons/apple-touch-icon.png', 'image/png'),
    }
    for url, (relative, content_type) in expected.items():
        asset = DIST / relative
        if not asset.is_file():
            continue
        response = client.get(url)
        assert response.status_code == 200, url
        assert response.content == asset.read_bytes(), url
        assert response.headers['content-type'].startswith(content_type), url
        if url.endswith('/sw.js'):
            assert response.headers['service-worker-allowed'] == '/v4/'
        assert client.head(url).status_code == 200, url


def test_pwa_assets_are_included_in_renderer_and_nginx_build_contexts():
    from pathlib import Path

    root = Path(__file__).resolve().parents[2]
    for name in ('renderer.Dockerfile', 'nginx.Dockerfile'):
        dockerfile = (root / 'infrastructure/docker' / name).read_text(encoding='utf-8')
        assert 'COPY frontend/public ./public' in dockerfile
    for name in ('manifest.webmanifest', 'sw.js', 'offline.html', 'icons/icon-192.png',
                 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'):
        assert (root / 'frontend/public' / name).is_file()


def test_static_webp_is_served_as_an_image_without_platform_mime_support(monkeypatch, tmp_path):
    monkeypatch.setattr('starlette.responses.guess_type', lambda _path: (None, None))
    name = 'socialone-market-games-Ab12_cd-.webp'
    content = b'fixture WebP response'
    (tmp_path / name).write_bytes(content)
    client = TestClient(FrontendAssets(directory=tmp_path))

    response = client.get('/' + name)
    assert response.status_code == 200 and response.content == content
    assert response.headers['content-type'] == 'image/webp'
    assert 'content-encoding' not in response.headers
    assert client.head('/' + name).headers['content-type'] == 'image/webp'
    sliced = client.get('/' + name, headers={'Range': 'bytes=0-6'})
    assert sliced.status_code == 206 and sliced.content == content[:7]
    assert sliced.headers['content-type'] == 'image/webp'
    unchanged = client.get('/' + name, headers={'If-None-Match': response.headers['etag']})
    assert unchanged.status_code == 304 and 'content-type' not in unchanged.headers


def test_preload_matches_responsive_home_covers(monkeypatch, tmp_path):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    monkeypatch.setattr('app.main.DIST', tmp_path)
    (tmp_path / 'index.html').write_text('<main>SocialOne</main>', encoding='utf-8')
    assets = tmp_path / 'assets'
    assets.mkdir()
    cover = assets / 'socialone-hero-controller-Ab12_cd-.jpg'
    compact = assets / 'socialone-controller-banner-Bc34_ef-.webp'
    cover.touch()
    compact.touch()
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    home = client.get('/v4/th/')
    assert home.status_code == 200
    small = f'</v4/assets/{compact.name}>; rel=preload; as=image; fetchpriority=high'
    large = f'</v4/assets/{cover.name}>; rel=preload; as=image; fetchpriority=high'
    assert home.headers.get('link') == f'{small}; media="(max-width: 767px)", {large}; media="(min-width: 768px)"'


def test_market_preloads_match_top_level_artwork_and_keep_games_chunks(monkeypatch, tmp_path):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    monkeypatch.setattr('app.main.DIST', tmp_path)
    assets = tmp_path / 'assets'
    assets.mkdir()
    script, style = 'Games-12345678.js', 'Games-abcdefgh.css'
    (tmp_path / 'index.html').write_text(
        f'<meta name="socialone-game-preloads" content="assets/{script} assets/{style}">', encoding='utf8',
    )
    games, social = 'socialone-market-games-Ab12_cd-.webp', 'socialone-market-social-Hg98fe76.webp'
    for name in (games, social, script, style, 'socialone-controller-banner-12345678.webp',
                 'socialone-service-social-media-12345678.jpg'):
        (assets / name).touch()
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    games_hint = f'</v4/assets/{games}>; rel=preload; as=image; fetchpriority=high'
    social_hint = f'</v4/assets/{social}>; rel=preload; as=image; fetchpriority=high'
    games_links = (f'{games_hint}, </v4/assets/{script}>; rel=modulepreload; crossorigin, '
                   f'</v4/assets/{style}>; rel=preload; as=style; crossorigin')
    for page, expected in (('games', games_links), ('game-accounts', games_hint), ('services', social_hint),
                           ('games/17', None), ('games/localized-title', None), ('login', None)):
        response = client.get('/v4/th/' + page)
        assert response.status_code == 200
        assert response.headers.get('link') == expected


def test_market_preloads_skip_legacy_missing_malformed_and_ambiguous_artwork(monkeypatch, tmp_path):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    monkeypatch.setattr('app.main.DIST', tmp_path)
    (tmp_path / 'index.html').write_text('<html></html>', encoding='utf8')
    assets = tmp_path / 'assets'
    assets.mkdir()
    for name in ('socialone-controller-banner-12345678.webp', 'socialone-service-social-media-12345678.jpg',
                 'socialone-market-social-unhashed-name.webp'):
        (assets / name).touch()
    client = TestClient(app, base_url='http://127.0.0.1:18015')
    for page in ('games', 'game-accounts', 'services'):
        response = client.get('/v4/th/' + page)
        assert response.status_code == 200 and 'link' not in response.headers

    for stem in ('games', 'social'):
        for asset_hash in ('12345678', '87654321'):
            (assets / f'socialone-market-{stem}-{asset_hash}.webp').touch()
    (assets / 'socialone-controller-banner-87654321.webp').touch()
    for page in ('', 'games', 'game-accounts', 'services'):
        response = client.get('/v4/th/' + page)
        assert response.status_code == 200 and 'link' not in response.headers


def test_game_preloads_are_scoped_to_the_current_locale_selector_build(monkeypatch, tmp_path):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(app.state, 'engine', type('LocaleEngine', (), {
        'connect': lambda self: _LocaleConnection()
    })(), raising=False)
    monkeypatch.setattr('app.main.DIST', tmp_path)
    index = tmp_path / 'index.html'
    assets = tmp_path / 'assets'
    assets.mkdir()
    for name in ('Games-12345678.js', 'Games-abcdefgh.css', 'Games-obsolete.js'):
        (assets / name).touch()

    def build(files):
        index.write_text(f'<meta name="socialone-game-preloads" content="{files}">', encoding='utf8')

    client = TestClient(app, base_url='http://127.0.0.1:18015')
    script, style = 'assets/Games-12345678.js', 'assets/Games-abcdefgh.css'
    build(f'{script} {style} {script}')
    response = client.get('/v4/en/games')
    assert response.headers['link'] == (f'</v4/{script}>; rel=modulepreload; crossorigin, '
                                        f'</v4/{style}>; rel=preload; as=style; crossorigin')
    assert response.content == index.read_bytes()
    for path in ('', 'games/1', 'game-accounts', 'services'):
        assert 'link' not in client.get('/v4/en/' + path).headers
    for value in ('/outside.js', 'assets/../Games-12345678.js', 'https://untrusted.test/a.js',
                  'assets/absent-12345678.js', 'assets/not-hashed.js'):
        build(f'{script} {value}')
        assert 'link' not in client.get('/v4/en/games').headers


class _LocaleConnection:
    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def scalar(self, *_args, **_kwargs):
        return 1
