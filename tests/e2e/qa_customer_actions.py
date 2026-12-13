"""Scoped session and notification browser exercises on a fresh rehearsal buyer."""
import re
from collections import Counter
from urllib.parse import urlsplit

from qa_customer_history import run as run_history
from qa_customer_notifications import run as run_notifications
from qa_customer_populated import run as run_populated
from qa_customer_sessions import run as run_sessions
from qa_locale_roles import check_identity
from qa_recovery_form import run as run_recovery

from scripts.qa_runtime import ORIGIN, REVISION, verify_launcher

ALLOWED_POSTS = frozenset({
    '/api/v1/customer/sessions/revoke',
    '/api/v1/market/preferences',
    '/api/v1/market/notifications/read',
})


def verify_customer_actions(browser, engine, resources, report, actor, password, folder):
    proof = report['proof']
    if (not __debug__ or ORIGIN != 'http://127.0.0.1:18015'
            or proof['database'] != 'socialone_r2_rehearsal' or proof['port'] != 55433
            or proof['http_port'] != 18015 or not proof['fixtures'] or not report.get('verified_client')
            or proof['provider_enabled'] or proof['payment_enabled'] or proof != verify_launcher()
            or proof['revision'] != REVISION
            or not re.fullmatch(r'qa-buyer-[a-f0-9]{10}@example\.test', actor[0])):
        raise RuntimeError('Isolated QA buyer and verified client required')
    # The parent verified the DSN before removing it from the browser environment.
    # Recheck the actual peer and role, without reintroducing credentials.
    with engine.connect() as db:
        db.exec_driver_sql('SET TRANSACTION READ ONLY')
        peer = db.connection.driver_connection.info
        identity = db.exec_driver_sql('SELECT current_database(), current_user, session_user').one()
        if ((peer.host, peer.hostaddr, peer.port) != ('127.0.0.1', '127.0.0.1', 55433)
                or tuple(identity) != ('socialone_r2_rehearsal', 'socialone_app', 'socialone_app')):
            raise RuntimeError('Unexpected QA peer')
    result = {'blocked': 0, 'page_errors': 0, 'posts': Counter()}
    report['customer_actions'] = result

    def restrict(route):
        req = route.request
        url = urlsplit(req.url)
        if req.url.startswith(ORIGIN + '/'):
            if req.method in {'GET', 'HEAD'}:
                return resources(route)
            if req.method == 'POST' and url.path in ALLOWED_POSTS and not url.query:
                result['posts'][url.path] += 1
                return resources(route)
        result['blocked'] += 1
        return route.abort()

    def on_error(_):
        result['page_errors'] += 1

    def context():
        return browser.new_context(locale='th-TH', viewport={'width': 390, 'height': 844},
                                   reduced_motion='reduce', service_workers='block')

    def read_only(route):
        req = route.request
        if req.method in {'GET', 'HEAD'} and req.url.startswith(ORIGIN + '/'):
            return resources(route)
        result['blocked'] += 1
        return route.abort()

    with context() as guest:
        guest.route('**/*', read_only)
        guest_page = guest.new_page()
        guest_page.on('pageerror', on_error)
        report['stage'] = 'guest-recovery'
        result['recovery'] = recovery = run_recovery(guest_page)
        assert recovery['simulated'] and recovery['intercepted_posts'] == 4
        assert result['blocked'] == result['page_errors'] == 0

    with context() as first, context() as second:
        report['stage'] = 'buyer-identities'
        for ctx in (first, second):
            ctx.route('**/*', restrict)
            check_identity(ctx, actor, password, 'customer')
        page = first.new_page()
        page.set_default_timeout(8000)
        page.on('pageerror', on_error)
        report['stage'] = 'buyer-notifications'
        result['notifications'] = notices = run_notifications(page, engine, actor, folder)
        assert notices['cleanup'] == 'PASS' and 'failure' not in notices and 'route_cleanup' not in notices
        assert set(notices['cases']) == {'510', '511', '512'}
        assert all(case['status'] == 'PASS' for case in notices['cases'].values())
        report['stage'] = 'buyer-history'
        history = first.new_page()
        history.on('pageerror', on_error)
        history.set_default_timeout(8000)
        result['history'] = run_history(history, folder)
        assert result['history']['status'] == 'PASS'
        report['stage'] = 'buyer-populated-history-simulation'
        result['populated'] = populated = run_populated(history, folder)
        assert populated['simulated'] and populated['status'] == 'PASS' and populated['blocked_requests'] == 0
        assert populated['intercepted'] == {'history_gets': 12, 'statement_gets': 3}
        history.close()
        report['stage'] = 'buyer-revoke'
        result['sessions'] = run_sessions(page, engine, actor, second, folder)
        assert result['sessions']['status'] == 'PASS'
        assert result['blocked'] == result['page_errors'] == 0
        assert set(result['posts']) == ALLOWED_POSTS
        assert result['posts']['/api/v1/customer/sessions/revoke'] == 1
        assert result['posts']['/api/v1/market/notifications/read'] == 2
        assert result['posts']['/api/v1/market/preferences'] == 1
        result['ok'] = True
