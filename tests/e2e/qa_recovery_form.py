"""Exercise matrix 494 using browser-local responses on the verified QA client."""

from collections import Counter

from playwright.sync_api import Error, Locator, Page, Route, expect

ORIGIN = 'http://127.0.0.1:18015'
RECOVERY = '/v4/th/recovery'
RECOVERY_URL = ORIGIN + RECOVERY
REQUEST_URL = ORIGIN + '/api/v1/customer/recovery/request'
RESET_URL = ORIGIN + '/api/v1/customer/recovery/reset'
TIMEOUT = 8_000


def run(page: Page) -> dict:
    """Use the parent's fresh guest context with its non-GET deny rule still active."""
    if not __debug__ or page.url not in ('about:blank', RECOVERY_URL):
        raise RuntimeError('A fresh isolated QA guest page is required')

    # These values identify no account and are accepted only by the local mock.
    email = 'qa-recovery@example.test'
    fragment = 'qa-only-' + 'x' * 35
    password = 'qa-only-new-password'
    payloads = {
        REQUEST_URL: {'email': email, 'language': 'th'},
        RESET_URL: {'token': fragment, 'password': password},
    }
    counts = Counter()
    pending: list[Route] = []
    next_url = None

    def intercept(route: Route) -> None:
        request = route.request
        if request.method != 'POST':
            route.fallback()
            return
        counts[request.url] += 1
        # Never let a malformed or duplicate POST escape to the real endpoint.
        if request.url != next_url or pending:
            route.abort()
            return
        try:
            valid = request.post_data_json == payloads[request.url]
        except ValueError:
            valid = False
        if valid:
            pending.append(route)
        else:
            route.abort()

    panel = page.locator('.customer-recovery')
    form = panel.locator('form')
    alert = panel.get_by_role('alert')

    def submit(button: Locator, url: str, status: int, body: dict, *, check_busy: bool = False) -> int:
        nonlocal next_url
        next_url = url
        try:
            with page.expect_request(lambda request: request.url == url and request.method == 'POST', timeout=TIMEOUT):
                button.click(timeout=TIMEOUT)
            expect(form).to_have_attribute('aria-busy', 'true', timeout=TIMEOUT)
            expect(button).to_be_disabled(timeout=TIMEOUT)
            if check_busy:
                # Exercise the handler guard even when a disabled button cannot be activated.
                form.dispatch_event('submit', timeout=TIMEOUT)
            with page.expect_response(lambda response: response.url == url and response.request.method == 'POST',
                                      timeout=TIMEOUT) as result:
                assert len(pending) == 1, 'Expected exactly one held request with the synthetic payload'
                pending.pop().fulfill(status=status, json=body, headers={
                    'X-SocialOne-Fixtures': '1', 'Cache-Control': 'no-store',
                })
            assert result.value.status == status, 'Unexpected simulated recovery response'
            return result.value.status
        finally:
            next_url = None

    stage = 'QA guest identity'
    page.route(REQUEST_URL, intercept)
    page.route(RESET_URL, intercept)
    try:
        identity = page.context.request.get(ORIGIN + '/api/v1/me', max_redirects=0, timeout=TIMEOUT)
        assert identity.status == 200 and identity.headers.get('x-socialone-fixtures') == '1'
        assert identity.json().get('user', False) is None

        stage = 'request form'
        response = page.goto(RECOVERY_URL, wait_until='domcontentloaded', timeout=TIMEOUT)
        assert response and response.status == 200 and page.url == RECOVERY_URL
        expect(panel.get_by_role('heading', name='กู้รหัสผ่าน', exact=True)).to_be_visible(timeout=TIMEOUT)
        email_field = form.get_by_role('textbox', name='อีเมล', exact=True)
        request_button = form.get_by_role('button', name='ส่งลิงก์ตั้งรหัสผ่าน', exact=True)
        email_field.fill(email, timeout=TIMEOUT)

        stage = 'request failure and retry'
        request_error = submit(request_button, REQUEST_URL, 503, {'error': 'Password recovery mail is unavailable'},
                               check_busy=True)
        expect(alert).to_have_text('เชื่อมต่อไม่สำเร็จ โปรดลองอีกครั้ง', timeout=TIMEOUT)
        expect(form).to_have_attribute('aria-busy', 'false', timeout=TIMEOUT)
        expect(request_button).to_be_enabled(timeout=TIMEOUT)
        assert email_field.input_value(timeout=TIMEOUT) == email, 'Expected the email field to survive a retry'
        request_retry = submit(request_button, REQUEST_URL, 202, {'ok': True})
        confirmation = panel.get_by_role('status')
        expect(confirmation).to_have_text('หากมีบัญชีที่ใช้งานอยู่ ระบบจะส่งลิงก์ไปยังอีเมลที่ระบุ', timeout=TIMEOUT)
        expect(confirmation).to_be_focused(timeout=TIMEOUT)
        expect(form).to_have_count(0, timeout=TIMEOUT)

        stage = 'reset fragment and mismatch'
        page.evaluate('(fragment) => { location.hash = fragment }', fragment)
        expect(panel.get_by_role('heading', name='ตั้งรหัสผ่านใหม่', exact=True)).to_be_visible(timeout=TIMEOUT)
        page.wait_for_url(RECOVERY_URL, timeout=TIMEOUT)
        new_password = form.get_by_label('รหัสผ่านใหม่', exact=True)
        confirm_password = form.get_by_label('ยืนยันรหัสผ่านใหม่', exact=True)
        reset_button = form.get_by_role('button', name='ตั้งรหัสผ่านใหม่', exact=True)
        new_password.fill(password, timeout=TIMEOUT)
        confirm_password.fill('qa-only-mismatch', timeout=TIMEOUT)
        reset_button.click(timeout=TIMEOUT)
        expect(alert).to_have_text('รหัสผ่านที่ยืนยันไม่ตรงกัน', timeout=TIMEOUT)
        expect(reset_button).to_be_enabled(timeout=TIMEOUT)
        assert counts[RESET_URL] == 0, 'Confirmation mismatch issued a reset request'

        stage = 'reset failure and retry'
        confirm_password.fill(password, timeout=TIMEOUT)
        reset_error = submit(reset_button, RESET_URL, 429, {'error': 'กรุณารอก่อนลองอีกครั้ง'}, check_busy=True)
        expect(alert).to_have_text('มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง', timeout=TIMEOUT)
        expect(form).to_have_attribute('aria-busy', 'false', timeout=TIMEOUT)
        expect(reset_button).to_be_enabled(timeout=TIMEOUT)
        reset_retry = submit(reset_button, RESET_URL, 200, {'ok': True})
        page.wait_for_url(ORIGIN + '/v4/th/login?updated=1', timeout=TIMEOUT)
        login_feedback = page.locator('.login-panel').get_by_role('status').filter(
            has_text='ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบอีกครั้ง',
        )
        expect(login_feedback).to_be_visible(timeout=TIMEOUT)
        assert counts == {REQUEST_URL: 2, RESET_URL: 2}, 'Unexpected recovery request count'
    except (AssertionError, Error, ValueError):
        # Playwright failure details can contain field values or the temporary URL fragment.
        raise AssertionError(f'Recovery QA check failed at {stage}') from None
    finally:
        for route in pending:
            route.abort()
        page.unroute(RESET_URL, intercept)
        page.unroute(REQUEST_URL, intercept)

    return {
        'case': '494', 'route': RECOVERY, 'status': 'PASS', 'simulated': True,
        'request_http': [request_error, request_retry], 'reset_http': [reset_error, reset_retry],
        'intercepted_posts': sum(counts.values()), 'mismatch_no_post': True, 'busy_guard': True,
        'request_notice_focused': True, 'token_hash_cleared': True, 'mock_login_redirect': True,
    }
