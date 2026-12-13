"""Inspect actual, prerendered storefront responses and write a report for each URL."""
import argparse
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
MANIFEST = json.loads((ROOT / 'frontend/src/locales/manifest.json').read_text(encoding='utf-8'))
LANG = {item['code']: item['htmlLang'] for item in MANIFEST}
ROOT_PAGES = ('', 'games', 'services', 'shop', 'promotions', 'news', 'skins', 'events', 'help',
              'faq', 'knowledge', 'guides', 'game-guides', 'payment-guides')
BUSINESS_PAGES = ('policies', *json.loads((ROOT / 'frontend/src/business-pages.json').read_text(encoding='utf-8')))


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.html = {}
        self.canonicals = []
        self.alternates = []
        self.metadata = {}
        self.text = []
        self.titles = []
        self.h1 = []
        self.images = []
        self.schema = []
        self.snapshot = {}
        self.capture = None
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'html':
            self.html = attrs
        if tag == 'meta':
            self.metadata[attrs.get('name') or attrs.get('property')] = attrs.get('content', '')
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonicals.append(attrs.get('href'))
        if tag == 'link' and attrs.get('hreflang'):
            self.alternates.append((attrs['hreflang'], attrs.get('href')))
        if tag == 'img':
            self.images.append(attrs)
        if tag in ('title', 'h1', 'script', 'style'):
            self.capture = (tag, attrs, [])

    def handle_data(self, data):
        if self.capture:
            self.capture[2].append(data)
        elif data.strip():
            self.text.append(data.strip())

    def handle_endtag(self, tag):
        if not self.capture or tag != self.capture[0]:
            return
        _, attrs, chunks = self.capture
        value = ''.join(chunks).strip()
        if tag == 'title':
            self.titles.append(value)
        elif tag == 'h1':
            self.h1.append(value)
        elif attrs.get('type') == 'application/ld+json':
            self.schema.append(json.loads(value))
        elif attrs.get('id') == '__PUBLIC_DATA__':
            self.snapshot = json.loads(value)
        self.capture = None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--report', required=True, type=Path)
    args = parser.parse_args()
    base = args.base.rstrip('/')
    origin = urlsplit(base)
    if (origin.scheme != 'http' or origin.hostname not in ('127.0.0.1', 'localhost')
            or not origin.port or origin.path or origin.query or origin.fragment or origin.username):
        parser.error('Select an HTTP loopback origin with a port')

    def read(url):
        if not url.startswith(base + '/'):
            raise ValueError(f'URL outside test origin: {url}')
        try:
            response = build_opener(NoRedirect()).open(url, timeout=25)
        except HTTPError as error:
            response = error
        with response:
            return response.code, response.headers, response.read().decode('utf-8')

    def xml(url, root, records):
        status, headers, body = read(url)
        if status != 200 or 'noindex' not in headers.get('X-Robots-Tag', ''):
            raise ValueError(f'Invalid local XML response: {url} ({status})')
        document = ElementTree.fromstring(body)
        if document.tag != '{' + NS['s'] + '}' + root:
            raise ValueError(f'Unexpected XML root: {url}')
        return [node.text for node in document.findall('s:' + records + '/s:loc', NS)]

    robots = read(base + '/robots.txt')
    if robots[0] != 200 or robots[2].strip().splitlines() != ['User-agent: *', 'Disallow: /']:
        raise ValueError('Local robots.txt must block all crawling and omit sitemap discovery')
    sitemaps = xml(base + '/sitemap.xml', 'sitemapindex', 'sitemap')
    listed = [url for sitemap in sitemaps for url in xml(sitemap, 'urlset', 'url')]
    if len(set(listed)) != len(listed) or not listed:
        raise ValueError('Expected a nonempty sitemap inventory with unique URLs')
    published = set(listed)
    previews = {f'{base}/v4/{code}/{path}' for code in LANG for path in (*ROOT_PAGES, *BUSINESS_PAGES)} - published
    cases = {**dict.fromkeys(previews, 'preview or excluded'), **dict.fromkeys(published, 'published'),
             base + '/v4/th/guides/unknown-guide': '404', base + '/v4/th/games/0': '404',
             base + '/v4/th/admin-market': 'private', base + '/v4/th/login': 'private',
             base + '/v4/th/games?q=search-audit': 'facet'}

    def inspect(item):
        url, kind = item
        issues = []
        try:
            status, headers, source = read(url)
            page = Page(source)
        except (ValueError, OSError) as error:
            return url, kind, 0, Page(''), [], [str(error)]
        expected = 404 if kind == '404' else 200
        if status != expected:
            issues.append(f'expected HTTP {expected}')
        if 'noindex' not in headers.get('X-Robots-Tag', '') or 'noindex' not in page.metadata.get('robots', ''):
            issues.append('missing noindex header or meta')
        nodes = page.schema[0].get('@graph', []) if len(page.schema) == 1 else []
        types = [node.get('@type') for node in nodes]
        if kind in ('private', '404'):
            if page.canonicals or page.alternates or page.schema or page.snapshot:
                issues.append('private/error route exposes public search data')
            return url, kind, status, page, types, issues
        canonical = url.split('?')[0]
        code = urlsplit(url).path.split('/')[2]
        direction = 'rtl' if code == 'ar' else 'ltr'
        if (page.html.get('lang'), page.html.get('dir')) != (LANG[code], direction):
            issues.append('incorrect html lang/dir')
        if page.canonicals != [canonical] or page.metadata.get('og:url') != canonical:
            issues.append('canonical or Open Graph URL mismatch')
        if len(page.titles) != 1 or not page.titles[0] or len(page.h1) != 1 or not page.h1[0]:
            issues.append('expected one nonempty document title and SSR h1')
        if not all(page.metadata.get(key) for key in ('description', 'og:title', 'og:description', 'twitter:card')):
            issues.append('missing description or social metadata')
        if any(not image.get('alt') for image in page.images):
            issues.append('empty image alt text')
        if kind in ('preview or excluded', 'facet') and (page.alternates or (page.schema and not page.snapshot.get('search_published'))):
            issues.append('preview or query page advertises alternates or preview schema')
        if kind == 'published':
            alternates = dict(page.alternates)
            if len(alternates) != len(page.alternates) or alternates.get(LANG[code]) != url:
                issues.append('missing self hreflang or repeated hreflang')
            if any(target not in published for target in alternates.values()):
                issues.append('hreflang points outside sitemap')
            if 'th' in alternates and alternates.get('x-default') != alternates['th']:
                issues.append('x-default mismatch')
            if page.snapshot.get('seo_policy', {}).get('emit_schema', True):
                if len(page.schema) != 1 or page.schema[0].get('@context') != 'https://schema.org' or not nodes:
                    issues.append('missing schema.org graph')
                if page.snapshot.get('canonical_path') and 'BreadcrumbList' not in types:
                    issues.append('missing breadcrumb schema')
        if kind == 'facet' and page.schema:
            issues.append('query page has duplicate schema')
        if any(node.get('aggregateRating') or node.get('review') or node.get('offers') for node in nodes):
            issues.append('unexpected review, rating or Local offer')
        for node in nodes:
            if node.get('@type') == 'FAQPage':
                for question in node['mainEntity']:
                    if question['name'] not in page.text or question['acceptedAnswer']['text'] not in page.text:
                        issues.append('FAQ question or answer missing from HTML')
            if node.get('@type') == 'BreadcrumbList':
                if node['itemListElement'][-1]['item'] != canonical:
                    issues.append('breadcrumb ends at a different URL')
        return url, kind, status, page, types, issues

    with ThreadPoolExecutor(max_workers=6) as pool:
        rows = list(pool.map(inspect, sorted(cases.items())))
    by_url = {row[0]: row[3] for row in rows}
    for url, kind, _, page, _, issues in rows:
        if kind != 'published':
            continue
        for language, target in page.alternates:
            if language != 'x-default' and target in by_url and dict(by_url[target].alternates) != dict(page.alternates):
                issues.append(f'non-reciprocal hreflang for {language}')
    failures = sum(bool(row[-1]) for row in rows)
    counts = Counter(urlsplit(url).path.split('/')[2] for url in published)
    now = datetime.now(ZoneInfo('Asia/Bangkok')).isoformat(timespec='seconds')
    lines = [
        '# SocialOne local search audit', '', f'- Run {now}', f'- Origin `{base}`',
        f'- HTTP responses {len(rows)}, passed {len(rows)-failures}, failed {failures}',
        f'- Sitemap index {len(sitemaps)} files, {len(listed)} canonical URLs',
        f'- Published URL counts by locale {dict(sorted(counts.items()))}',
        '- robots.txt blocks all paths. This audit makes loopback requests only.',
        '', '| URL | Scope | HTTP | Hreflang | Schema | Result |', '| --- | --- | --- | --- | --- | --- |',
    ]
    for url, kind, status, page, types, issues in rows:
        result = ', '.join(issues).replace('|', '\\|') if issues else 'PASS'
        languages = ', '.join(language for language, _ in page.alternates)
        lines.append(f'| `{url[len(base):]}` | {kind} | {status} | {languages} | {", ".join(types)} | {result} |')
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{len(rows)-failures}/{len(rows)} HTTP checks passed, {len(listed)} sitemap URLs. {args.report}')
    return int(bool(failures))


if __name__ == '__main__':
    raise SystemExit(main())
