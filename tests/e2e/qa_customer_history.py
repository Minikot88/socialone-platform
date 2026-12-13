"""Read-only Thai mobile history checks for an authenticated, empty QA buyer."""

from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Page, Response, Route, expect

from scripts.qa_runtime import ORIGIN

TIMEOUT = 12_000
SEARCH = 'qa-no-matching-record'
FILTER = 'ค้นหาและกรอง'
CASES = (
    ('orders', '/v4/th/history', 'ประวัติคำสั่งซื้อ', {'kind': 'game', 'status': 'success'}),
    ('wallet', '/v4/th/wallet', 'กระเป๋าเครดิต', {}),
    ('payments', '/v4/th/payments', 'ประวัติการชำระเงิน', {'kind': 'test_deposit', 'status': 'paid'}),
)
DOCUMENTS = frozenset(path for _, path, _, _ in CASES)


def _assert_empty_read(response: Response, query: dict[str, str]) -> None:
    assert response.status == 200, 'The history read did not succeed'
    assert response.headers.get('x-socialone-fixtures') == '1', 'Expected the isolated QA server'
    assert parse_qs(urlsplit(response.url).query) == {key: [value] for key, value in query.items()}, (
        'Unexpected history query parameters'
    )
    payload = response.json()
    assert payload.get('items') == [] and payload.get('more') is False, 'Expected empty buyer history'


def _check_history(page: Page, path: str, category: str, heading: str, selections: dict[str, str]) -> dict:
    endpoint = ORIGIN + '/api/v1/customer/history/' + category

    def is_history(url: str) -> bool:
        return url.partition('?')[0] == endpoint

    def is_read(response: Response) -> bool:
        return response.request.method == 'GET' and is_history(response.url)

    def fail_read(route: Route) -> None:
        if route.request.method != 'GET':
            route.fallback()
            return
        route.fulfill(status=503, json={}, headers={'X-SocialOne-Fixtures': '1', 'Cache-Control': 'no-store'})

    with page.expect_response(is_read, timeout=TIMEOUT) as initial:
        document = page.goto(ORIGIN + path, wait_until='domcontentloaded', timeout=TIMEOUT)
    assert document and document.status == 200 and page.url == ORIGIN + path, 'The Thai customer page did not load'
    _assert_empty_read(initial.value, {'page': '1'})

    main = page.locator('.customer-main')
    empty = main.locator('.customer-history-empty')
    empty_status = empty.get_by_role('status')
    summary = main.locator('.customer-filter-summary')
    launcher = main.get_by_role('button', name=FILTER, exact=True)
    alert = main.get_by_role('alert')
    retry = main.get_by_role('button', name='ลองอีกครั้ง', exact=True)
    dialog = page.get_by_role('dialog', name=FILTER, exact=True)
    search = dialog.get_by_role('searchbox', name='ค้นหาด้วยชื่อหรือเลขอ้างอิง')
    expect(main.get_by_role('heading', name=heading, level=1, exact=True)).to_be_visible(timeout=TIMEOUT)
    expect(empty_status).to_have_text('ยังไม่มีรายการ', timeout=TIMEOUT)
    expect(main.locator('.customer-history-row')).to_have_count(0, timeout=TIMEOUT)
    expect(main.get_by_role('navigation', name=heading, exact=True)).to_have_count(0, timeout=TIMEOUT)
    if category == 'wallet':
        expect(main.get_by_role('heading', name='TEST WALLET', exact=True)).to_be_visible(timeout=TIMEOUT)
        expect(main.get_by_text('เครดิตทดลองบนเครื่อง', exact=True)).to_be_visible(timeout=TIMEOUT)

    filters = {'q': SEARCH, 'start': '2026-10-01', 'end': '2026-10-31', 'page': '1', **selections}
    launcher.click(timeout=TIMEOUT)
    search.fill(f'  {SEARCH}  ', timeout=TIMEOUT)
    dialog.get_by_label('ตั้งแต่วันที่', exact=True).fill(filters['start'], timeout=TIMEOUT)
    dialog.get_by_label('ถึงวันที่', exact=True).fill(filters['end'], timeout=TIMEOUT)
    if selections:
        dialog.get_by_role('combobox', name='ประเภท', exact=True).select_option(selections['kind'], timeout=TIMEOUT)
        dialog.get_by_role('combobox', name='สถานะ', exact=True).select_option(selections['status'], timeout=TIMEOUT)

    page.route(is_history, fail_read, times=1)
    try:
        with page.expect_response(is_read, timeout=TIMEOUT) as failure:
            dialog.get_by_role('button', name=FILTER, exact=True).click(timeout=TIMEOUT)
    finally:
        page.unroute(is_history, fail_read)
    assert failure.value.status == 503, 'Expected one simulated history read failure'
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    expect(alert).to_have_text('เชื่อมต่อไม่สำเร็จ โปรดลองอีกครั้ง', timeout=TIMEOUT)
    expect(summary).to_have_count(0, timeout=TIMEOUT)
    expect(empty).to_have_count(0, timeout=TIMEOUT)

    launcher.click(timeout=TIMEOUT)
    search.fill('qa-unsaved-draft', timeout=TIMEOUT)
    dismiss = dialog.locator('.filter-dismiss')
    expect(dismiss).to_have_text('ปิด', timeout=TIMEOUT)
    dismiss.click(timeout=TIMEOUT)
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    with page.expect_response(is_read, timeout=TIMEOUT) as recovered:
        retry.click(timeout=TIMEOUT)
    _assert_empty_read(recovered.value, filters)
    expect(alert).to_have_count(0, timeout=TIMEOUT)
    expect(retry).to_have_count(0, timeout=TIMEOUT)
    expect(summary.get_by_text(f'ค้นหาด้วยชื่อหรือเลขอ้างอิง · {SEARCH}', exact=True)).to_be_visible(timeout=TIMEOUT)
    expect(empty_status).to_have_text('ไม่พบรายการ', timeout=TIMEOUT)

    with page.expect_response(is_read, timeout=TIMEOUT) as cleared:
        empty.get_by_role('button', name='ล้างตัวกรอง', exact=True).click(timeout=TIMEOUT)
    _assert_empty_read(cleared.value, {'page': '1'})
    expect(summary).to_have_count(0, timeout=TIMEOUT)
    expect(empty_status).to_have_text('ยังไม่มีรายการ', timeout=TIMEOUT)

    return {
        'route': path,
        'initial_empty_http': initial.value.status,
        'simulated_read_failure_http': failure.value.status,
        'applied_filter_retry_http': recovered.value.status,
        'clear_filters_http': cleared.value.status,
        'transaction_rows': 0,
    }


def run(page: Page, folder) -> dict:
    """Use the prepared QA buyer page and return redacted results without writing files."""
    assert page.viewport_size and page.viewport_size['width'] == 390, 'Expected a 390px QA viewport'
    blocked = 0

    def local_reads(route: Route) -> None:
        nonlocal blocked
        request = route.request
        local = request.url.startswith(ORIGIN + '/')
        allowed_navigation = not request.is_navigation_request() or urlsplit(request.url).path in DOCUMENTS
        if local and request.method == 'GET' and allowed_navigation:
            route.fallback()
        else:
            blocked += 1
            route.abort('blockedbyclient')

    page.route('**/*', local_reads)
    try:
        cases = {category: _check_history(page, path, category, heading, selections)
                 for category, path, heading, selections in CASES}
        assert blocked == 0, 'An unexpected navigation, external request, or non-GET was blocked'
    finally:
        page.unroute('**/*', local_reads)

    return {
        'status': 'PASS',
        'scope': 'Thai isolated QA empty histories on mobile',
        'histories': cases,
        'blocked_requests': blocked,
        'populated_pagination': 'NOT_VERIFIED',
        'statement_downloads': 'NOT_VERIFIED',
        'purchases': 'NOT_VERIFIED',
        'non_qa_test_wallet_isolation': 'NOT_VERIFIED',
    }
