"""Mirror the renderer's local, non-indexable preview on the standalone API."""
from collections.abc import Iterable
from urllib.parse import quote
from xml.sax.saxutils import escape

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import PlainTextResponse, Response

from app.api.v1 import international

router = APIRouter(include_in_schema=False)
PAGE_SIZE = 5000


def _xml(request: Request, root: str, row: str, paths: Iterable[str]) -> Response:
    # Use the host checked by local_only, never a forwarded host or external origin.
    base = 'http://' + request.headers['host']
    entries = ''.join(f'<{row}><loc>{escape(base + quote(path, safe="/"))}</loc></{row}>' for path in paths)
    body = (f'<?xml version="1.0" encoding="UTF-8"?><{root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            f'{entries}</{root}>')
    return Response(body, media_type='application/xml')


@router.get('/robots.txt')
def robots():
    return PlainTextResponse('User-agent: *\nDisallow: /\n')


def _segments(request: Request):
    for code, paths in international.local_sitemap_inventory(request)['sitemaps'].items():
        for offset in range(0, len(paths), PAGE_SIZE):
            suffix = '' if not offset else f'.{offset // PAGE_SIZE + 1}'
            yield f'{code}{suffix}', paths, offset


@router.get('/sitemap.xml')
def sitemap_index(request: Request):
    names = (f'/sitemaps/{key}.xml' for key, _, _ in _segments(request))
    return _xml(request, 'sitemapindex', 'sitemap', names)


@router.get('/sitemaps/{name}.xml')
def sitemap_section(request: Request, name: str):
    for key, paths, offset in _segments(request):
        if key == name:
            return _xml(request, 'urlset', 'url', paths[offset:offset + PAGE_SIZE])
    raise HTTPException(404, 'Sitemap not found')
