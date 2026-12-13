"""Read localized dashboards on QA using the five-market runner's temporary accounts."""

import json
import os
import re
import zipfile
from hashlib import sha256
from pathlib import Path

from qa_locale_admin import inspect_admin
from qa_locale_customer import inspect_customer

from scripts.qa_runtime import ORIGIN

ROOT = Path(__file__).resolve().parents[2]


def dictionaries(client):
    """Only compare the browser to language sources in the selected build."""
    if not re.fullmatch(r'[a-z][a-z0-9-]{2,59}', client):
        raise ValueError('Expected a frozen client')
    root = (ROOT / 'reports/private').resolve()
    folder = root / client
    if folder.resolve() != folder or folder.parent != root:
        raise ValueError('Invalid client folder')
    source = folder / 'web-source.zip'
    manifest = folder / 'web-image.json'
    if source.resolve() != source or manifest.resolve() != manifest:
        raise ValueError('Invalid frozen source')
    hashes = json.loads(manifest.read_text(encoding='utf8'))['source']
    result = {}
    with zipfile.ZipFile(source) as archive:
        for name in archive.namelist():
            if not re.fullmatch(r'frontend/src/locales/(?:manifest|[a-z-]+/[a-zA-Z0-9_-]+)\.json', name):
                continue
            content = archive.read(name)
            if sha256(content).hexdigest() != hashes.get(name):
                raise ValueError('Locale source digest mismatch')
            result[name] = json.loads(content)
    locales = result.pop('frontend/src/locales/manifest.json')
    if len(locales) != 14 or len({item['code'] for item in locales}) != len(locales):
        raise ValueError('Expected all supported languages')
    for locale in locales:
        code = locale['code']
        if not re.fullmatch(r'[a-z]{2}(?:-[a-z]{4})?', code):
            raise ValueError('Invalid locale code')
        messages = {Path(path).stem: data for path, data in result.items()
                    if path.startswith('frontend/src/locales/' + code + '/')}
        yield locale, messages


def check_identity(context, actor, password, role):
    email, uid = actor
    # The existing five-market seed creates a raw admin (Owner in access.identity),
    # not a delegated support agent. Never reuse that session as staff-role evidence.
    if role not in ('customer', 'admin'):
        raise ValueError('Unsupported QA role')
    prefix = 'editor' if role == 'admin' else 'buyer'
    if not re.fullmatch('qa-' + prefix + r'-[0-9a-f]{10}@example\.test', email):
        raise ValueError('Only temporary QA identities are allowed')
    reply = context.request.post(ORIGIN + '/api/v1/login', data={'email': email, 'password': password},
                                 headers={'Origin': ORIGIN}, max_redirects=0, timeout=10000)
    if reply.status != 200 or reply.headers.get('x-socialone-fixtures') != '1':
        raise RuntimeError('QA login failed')
    user = reply.json()['user']
    if (user['id'] != uid or user['role'] != role or user['is_owner'] is not (role == 'admin')
            or (role == 'customer' and user['permissions'] != [])):
        raise RuntimeError('QA role does not match')


def read_dashboard(page, locale, messages, row, inspect):
    url = f"{ORIGIN}/v4/{locale['code']}/{row['route']}"
    response = page.goto(url, wait_until='networkidle', timeout=18000)
    row['http'] = response.status
    row['path'] = page.url == url
    row['private'] = 'noindex' in response.headers.get('x-robots-tag', '')
    html = page.locator('html')
    row['locale'] = html.get_attribute('lang') == locale['htmlLang']
    row['direction'] = html.get_attribute('dir') == locale['dir']
    row['role_page'] = page.locator('.login-panel form').count() == 0
    row['overflow'] = page.evaluate('document.documentElement.scrollWidth - innerWidth')
    row['labels'] = inspect(page, messages)
    row['ok'] = (row['http'] == 200 and row['overflow'] <= 1 and row['labels']
                 and all(row[k] for k in ('path', 'private', 'locale', 'direction', 'role_page'))
                 and all(value is True for value in row['labels'].values()))


def verify_locale_roles(browser, resources, report, actors, password):
    proof = report['proof']
    if (ORIGIN != 'http://127.0.0.1:18015' or proof['http_port'] != 18015 or not proof['fixtures']
            or proof['database'] != 'socialone_r2_rehearsal' or proof['port'] != 55433
            or proof['provider_enabled'] or proof['payment_enabled'] or not report.get('verified_client')):
        raise RuntimeError('Requires isolated native QA with frozen client')
    packs = list(dictionaries(os.environ['QA_BROWSER_CLIENT']))
    checks = {'cases': [], 'blocked': 0, 'errors': 0, 'account_types': ['customer', 'synthetic_owner']}
    report['locale_roles'] = checks

    def guard(route):
        req = route.request
        if req.method in ('GET', 'HEAD') and req.url.startswith(ORIGIN + '/'):
            return resources(route)
        checks['blocked'] += 1
        return route.abort()

    def count_error(_):
        checks['errors'] += 1

    def status(response):
        if response.status >= 400:
            count_error(response)

    roles = [('buyer', 'customer', 'dashboard', inspect_customer), ('editor', 'admin', 'admin', inspect_admin)]
    for actor, role, path, inspect in roles:
        report['stage'] = 'locale-login-' + role
        with browser.new_context(service_workers='block', reduced_motion='reduce',
                                 viewport={'width': 390, 'height': 844}) as context:
            context.route('**/*', guard)
            check_identity(context, actors[actor], password, role)
            page = context.new_page()
            page.set_default_timeout(7000)
            page.on('pageerror', count_error)
            page.on('response', status)
            for locale, messages in packs:
                code = locale['code']
                report['stage'] = 'locale-' + role + '-' + code
                row = {'route': path, 'code': code}
                checks['cases'].append(row)
                read_dashboard(page, locale, messages, row, inspect)
    if (len(checks['cases']) != 28 or not all(row['ok'] for row in checks['cases'])
            or checks['blocked'] or checks['errors']):
        raise AssertionError('Unexpected locale role result')
