"""Verify individual customer session revocation on the isolated QA storefront."""

import re

from playwright.sync_api import BrowserContext, Page, Route, expect
from sqlalchemy import text
from sqlalchemy.engine import Engine

from scripts.qa_runtime import ORIGIN

PATH = '/v4/th/sessions'
SESSIONS = ORIGIN + '/api/v1/customer/sessions'
REVOKE = SESSIONS + '/revoke'
TIMEOUT = 12_000


def _assert_actor(context: BrowserContext, actor: tuple[str, int]) -> None:
    response = context.request.get(ORIGIN + '/api/v1/me', max_redirects=0, timeout=TIMEOUT)
    assert response.status == 200, 'Failed to confirm the QA browser identity'
    assert response.headers.get('x-socialone-fixtures') == '1', 'Expected the QA fixture server'
    user = response.json().get('user')
    assert user and (user['email'], user['id']) == actor and user['role'] == 'customer', (
        'Expected the assigned temporary customer'
    )


def _session_count(engine: Engine, actor: tuple[str, int]) -> int:
    email, user_id = actor
    with engine.connect() as connection:
        return connection.execute(text('''
            SELECT count(*) FROM sessions JOIN users ON users.id = sessions.user_id
            WHERE users.id = :user_id AND users.email = :email AND users.role = 'customer'
        '''), {'user_id': user_id, 'email': email}).scalar_one()


def _fail_refresh(route: Route) -> None:
    if route.request.method != 'GET':
        route.fallback()
        return
    route.fulfill(status=503, json={}, headers={'X-SocialOne-Fixtures': '1', 'Cache-Control': 'no-store'})


def run(page: Page, engine: Engine, actor: tuple[str, int], second: BrowserContext, folder) -> dict:
    """Use two signed-in QA contexts and return counts only. No files are written to folder."""
    email, user_id = actor
    assert re.fullmatch(r'qa-buyer-[0-9a-f]{10}@example\.test', email), 'Expected a synthetic QA address'
    assert isinstance(user_id, int) and user_id > 0, 'Expected an assigned QA customer'
    assert (engine.url.host, engine.url.port, engine.url.database) == ('127.0.0.1', 55433, 'socialone_r2_rehearsal'), (
        'Expected the isolated QA database'
    )
    assert page.context is not second, 'Expected separate signed-in browser contexts'
    _assert_actor(page.context, actor)
    _assert_actor(second, actor)
    before = _session_count(engine, actor)
    assert before == 2, 'Expected two session rows for the temporary customer'

    response = page.goto(ORIGIN + PATH, wait_until='domcontentloaded', timeout=TIMEOUT)
    assert response and response.status == 200, 'The Thai sessions page did not load'
    main = page.locator('.customer-main')
    panel = main.locator('.customer-account-panel')
    current = panel.get_by_text('เซสชันปัจจุบัน', exact=True)
    other = panel.get_by_text('เซสชันอื่น', exact=True)
    other_row = panel.locator('li').filter(has=page.get_by_text('เซสชันอื่น', exact=True))
    revoke = other_row.get_by_role('button', name='ออกจากเซสชัน', exact=True)
    expect(main.get_by_role('heading', name='เซสชันที่ใช้งาน', level=1, exact=True)).to_be_visible(timeout=TIMEOUT)
    expect(current).to_be_visible(timeout=TIMEOUT)
    expect(revoke).to_be_enabled(timeout=TIMEOUT)

    revoke_requests = 0

    def count_revoke(request):
        nonlocal revoke_requests
        if request.url == REVOKE and request.method == 'POST':
            revoke_requests += 1

    page.on('request', count_revoke)
    try:
        page.route(SESSIONS, _fail_refresh, times=1)
        try:
            with page.expect_response(REVOKE, timeout=TIMEOUT) as revoked, page.expect_response(
                SESSIONS, timeout=TIMEOUT,
            ) as failed_refresh:
                revoke.click(timeout=TIMEOUT)
        finally:
            page.unroute(SESSIONS, _fail_refresh)
        assert revoked.value.status == 200, 'The revoke action did not succeed'
        assert revoked.value.json().get('revoked') == 1, 'Expected one revoked session'
        assert failed_refresh.value.status == 503, 'Expected the simulated post-revoke refresh failure'
        saved = main.get_by_role('status').filter(has_text='บันทึกแล้ว')
        alert = main.get_by_role('alert')
        retry = main.get_by_role('button', name='ลองอีกครั้ง', exact=True)
        expect(saved).to_be_visible(timeout=TIMEOUT)
        expect(alert).to_have_text('ยังโหลดรายการเซสชันล่าสุดไม่ได้ กรุณาโหลดรายการอีกครั้ง', timeout=TIMEOUT)
        expect(panel).to_have_count(0, timeout=TIMEOUT)
        expect(retry).to_be_enabled(timeout=TIMEOUT)

        with page.expect_response(SESSIONS, timeout=TIMEOUT) as retried:
            retry.click(timeout=TIMEOUT)
        assert retried.value.status == 200 and retried.value.request.method == 'GET', 'Expected a successful read retry'
        expect(saved).to_be_visible(timeout=TIMEOUT)
        expect(alert).to_have_count(0, timeout=TIMEOUT)
        expect(retry).to_have_count(0, timeout=TIMEOUT)
        expect(current).to_be_visible(timeout=TIMEOUT)
        expect(other).to_have_count(0, timeout=TIMEOUT)
        assert revoke_requests == 1, 'Retry should only reload the session list'

        denied = second.request.get(SESSIONS, max_redirects=0, timeout=TIMEOUT)
        assert denied.status == 401, 'The revoked browser retained access'
        stale_page = second.new_page()
        try:
            stale_page.goto(ORIGIN + PATH, wait_until='domcontentloaded', timeout=TIMEOUT)
            expect(stale_page.locator('.login-panel button[type=submit]')).to_be_enabled(timeout=TIMEOUT)
        finally:
            stale_page.close()

        with page.expect_response(SESSIONS, timeout=TIMEOUT) as recovered:
            page.reload(wait_until='domcontentloaded', timeout=TIMEOUT)
        assert recovered.value.status == 200, 'The current browser could not refresh sessions'
        expect(current).to_be_visible(timeout=TIMEOUT)
        expect(other).to_have_count(0, timeout=TIMEOUT)
        expect(panel.get_by_role('button', name='ออกจากเซสชันอื่นทั้งหมด', exact=True)).to_be_disabled(timeout=TIMEOUT)
        assert revoke_requests == 1, 'Reload should not submit a second revoke request'
        after = _session_count(engine, actor)
        assert after == 1, 'Expected the revoked session row to be removed'
    finally:
        page.remove_listener('request', count_revoke)

    return {
        'route': PATH,
        'status': 'PASS',
        'revoke_http': revoked.value.status,
        'revoked': 1,
        'refresh_http': failed_refresh.value.status,
        'refresh_simulated': True,
        'saved_and_refresh_alert_visible': True,
        'stale_session_controls_hidden': True,
        'inline_retry_http': retried.value.status,
        'revoked_context_http': denied.status,
        'revoked_context_sign_in_visible': True,
        'current_context_http_after_reload': recovered.value.status,
        'revoke_requests': revoke_requests,
        'session_rows_before': before,
        'session_rows_after': after,
    }
