"""Use the locked QA launcher to test demo credits through Chrome and PostgreSQL."""
import argparse
import json
import os
import re
from contextlib import contextmanager
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from secrets import token_hex, token_urlsafe
from urllib.parse import urlsplit

import httpx
from argon2 import PasswordHasher
from playwright.sync_api import sync_playwright
from qa_demo_credits import fund
from qa_locale_roles import check_identity
from qa_statement_isolation import check_other
from qa_statement_receipts import run
from sqlalchemy import text

from app.database.connection import build_engine
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / 'frontend/dist'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'


def totals(engine):
    with engine.connect() as db:
        db.exec_driver_sql('SET TRANSACTION READ ONLY')
        row = db.exec_driver_sql("""
            SELECT (SELECT count(*) FROM public.ledger) AS ledger,
                   (SELECT count(*) FROM public.demo_payments) AS receipts,
                   (SELECT count(*) FROM public.orders) AS social,
                   (SELECT count(*) FROM public.game_orders) AS games,
                   (SELECT count(*) FROM public.shop_orders) AS shop,
                   (SELECT count(*) FROM public.test_deposits) AS deposits,
                   (SELECT count(*) FROM public.financial_differences) AS differences,
                   (SELECT count(*) FROM public.users u LEFT JOIN
                      (SELECT user_id,sum(amount) amount FROM public.ledger GROUP BY user_id) l
                      ON u.id=l.user_id WHERE u.balance IS DISTINCT FROM coalesce(l.amount,0)) AS mismatches
        """).mappings().one()
        return dict(row)


@contextmanager
def buyers(engine, report):
    accounts = []
    with engine.begin() as db:
        for _ in range(2):
            email = 'qa-buyer-' + token_hex(5) + '@example.test'
            password = token_urlsafe(32)
            uid = db.scalar(text("""INSERT INTO users(email,name,password,role)
                VALUES(:email,'QA Buyer',:password,'customer') RETURNING id"""),
                            {'email': email, 'password': PasswordHasher().hash(password)})
            accounts.append((email, uid, password))
    try:
        yield accounts
    finally:
        # Keep the append-only, simulated financial history. Disable just these two identities.
        with engine.begin() as db:
            for email, uid, _ in accounts:
                user = db.execute(text("""UPDATE users SET suspended=1
                    WHERE id=:uid AND email=:email AND role='customer' RETURNING id"""),
                                  {'uid': uid, 'email': email}).scalar_one()
                db.execute(text('DELETE FROM sessions WHERE user_id=:uid'), {'uid': user})
                assert db.scalar(text('SELECT count(*) FROM sessions WHERE user_id=:uid'), {'uid': user}) == 0
        report['disabled_accounts'] = len(accounts)
        report['sessions_remaining'] = 0


def verify_index():
    local = (DIST / 'index.html').read_bytes()
    response = httpx.get(ORIGIN + '/v4/', follow_redirects=False, trust_env=False, timeout=10)
    assert response.status_code == 200 and local == response.content
    assert b'/v4/assets/' in local and response.headers.get('X-SocialOne-Fixtures') == '1'
    assert 'noindex' in {v.strip().lower() for v in response.headers['X-Robots-Tag'].split(',')}
    return sha256(local).hexdigest()


def exercise(folder, report):
    report['stage'] = 'launcher'
    proof = report['proof'] = verify_launcher()
    engine = build_engine()
    try:
        if any(proof[k] != v for k, v in inspect_database(engine).items()):
            raise RuntimeError('QA identity mismatch')
        report['stage'] = 'verify_browser_build'
        report['verified_client'] = {'index': verify_index(), 'origin': ORIGIN}
        report['before'] = before = totals(engine)
        assert before['differences'] == before['mismatches'] == 0
        report['stage'] = 'browser_start'
        os.environ.pop('SOCIALONE_DATABASE_URL')
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=CHROME, chromium_sandbox=True, headless=True,
                env={k: os.environ[k] for k in ('SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'PATH') if k in os.environ})
            report['chrome'] = browser.version
            try:
                def new_context():
                    return browser.new_context(locale='th-TH', viewport={'width': 390, 'height': 844},
                                               service_workers='block', reduced_motion='reduce', accept_downloads=True)

                assert verify_launcher() == proof
                report['stage'] = 'create_test_buyers'
                with buyers(engine, report) as actors, new_context() as owner, new_context() as other:
                    report['stage'] = 'login'
                    for actor, context in zip(actors, (owner, other), strict=True):
                        email, uid, password = actor
                        check_identity(context, (email, uid), password, 'customer')
                    assert actors[0][1] != actors[1][1]
                    report['stage'] = 'test_credits'
                    refs = fund(owner, engine, actors[0][0], report)
                    report['stage'] = 'owner_browser'
                    page = owner.new_page()
                    errors, requests, assets = [], [], {}

                    def inspect_bundle(request):
                        path = urlsplit(request.url).path
                        if not path.startswith('/v4/assets/') or not path.endswith(('.js', '.css')):
                            return
                        try:
                            assert re.fullmatch(r'/v4/assets/[\w.-]+\.(js|css)', path)
                            reply = request.response()
                            data = (DIST / path.removeprefix('/v4/')).read_bytes()
                            assert reply and reply.status == 200 and data == reply.body()
                            assets[path] = sha256(data).hexdigest()
                        except Exception:
                            errors.append(1)

                    page.on('pageerror', lambda _error: errors.append(1))
                    page.on('requestfinished', inspect_bundle)
                    page.on('response', lambda response: requests.append(response))
                    page.set_default_timeout(12000)
                    report['owner'] = run(page, refs, folder)
                    assert not errors
                    report['stage'] = 'isolation'
                    report['other'] = check_other(other, refs)
                    report['stage'] = 'bundles'
                    assert not errors
                    for reply in requests:
                        path = urlsplit(reply.url).path
                        assert reply.url.startswith(ORIGIN + '/') and reply.request.method == 'GET'
                        if reply.request.resource_type == 'document':
                            assert 'noindex' in {v.strip().lower() for v in reply.headers['x-robots-tag'].split(',')}
                            assert reply.headers['x-socialone-fixtures'] == '1'
                        if path.startswith('/v4/assets/') and path.endswith(('.js', '.css')):
                            assert path in assets
                    assert any(v.endswith('.js') for v in assets) and any(v.endswith('.css') for v in assets)
                    report['assets'] = assets
                    report['page_errors'] = len(errors)
            finally:
                browser.close()
        report['stage'] = 'reconcile'
        report['after'] = totals(engine)
        assert report['after'] == {**before, 'ledger': before['ledger'] + 3, 'receipts': before['receipts'] + 3}
        assert verify_launcher() == proof and verify_index() == report['verified_client']['index']
        report['stage'] = 'complete'
    finally:
        engine.dispose()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--run-id', required=True)
    name = parser.parse_args().run_id
    if not __debug__ or ORIGIN != 'http://127.0.0.1:18015' or not re.fullmatch(r'[a-z0-9-]{2,63}', name):
        raise RuntimeError('Isolated QA only')
    folder = ROOT / 'reports/private' / name
    if folder.resolve() != folder:
        raise RuntimeError('Local folder only')
    folder.mkdir(exist_ok=False)
    report = {'stage': 'init', 'status': 'FAIL', 'started_utc': datetime.now(timezone.utc).isoformat(),
              'classification': 'QA demo-wallet only', 'http_substitutions': 0}
    try:
        exercise(folder, report)
        report['status'] = 'PASS'
    except (Exception, KeyboardInterrupt) as exc:
        report['error_type'] = type(exc).__name__
        frames = []
        trace = exc.__traceback__
        while trace:
            filename = Path(trace.tb_frame.f_code.co_filename)
            if filename.parent == Path(__file__).parent:
                frames.append([filename.name, trace.tb_lineno])
            trace = trace.tb_next
        report['locations'] = frames
    report['finished_utc'] = datetime.now(timezone.utc).isoformat()
    (folder / 'receipts.json').write_text(json.dumps(report, indent=2, sort_keys=True), encoding='utf8')
    print(json.dumps({k: report.get(k) for k in ('stage', 'status', 'error_type', 'locations', 'disabled_accounts')}))
    return int(report['status'] != 'PASS')


if __name__ == '__main__':
    raise SystemExit(main())
