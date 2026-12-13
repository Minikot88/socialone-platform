"""Mobile QA history checks using browser-only transaction and statement fixtures."""

import csv
import re
from collections import Counter, deque
from io import StringIO
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Page, Route, expect
from qa_customer_history import CASES, DOCUMENTS, FILTER, TIMEOUT

from scripts.qa_runtime import ORIGIN

HISTORY = '/api/v1/customer/history/'
SHELL_READS = frozenset({'/api/v1/me', '/api/v1/website', '/api/v1/market/notifications/unread'})
HEADERS = {
    'X-SocialOne-Fixtures': '1',
    'X-SocialOne-QA-Simulation': 'populated-history',
    'Cache-Control': 'no-store',
}
FILTERS = {
    'orders': {'q': 'qa-history', 'status': 'completed,success'},
    'wallet': {'q': 'qa-history'},
    'payments': {'q': '0000-4000-8000', 'kind': 'test_deposit', 'status': 'paid'},
}
DRAFT = 'qa-unsaved-draft'
PAGE_SIZE = 25


def _entry(category, index):
    amount = 2500 + index
    created = f'2026-10-15T12:{26 - index:02}:00+00:00'
    if category == 'orders':
        kind, status = ('game', 'success') if index % 2 else ('social', 'completed')
        reference = str(900000 + index)
        name = f'qa-history {index}' if index else 'qa-excluded'
        status = status if index else 'pending'
    elif category == 'wallet':
        reference = f'qa-history-{index}' if index else 'qa-excluded'
        kind, name, status = 'order', '', 'posted'
        amount = -amount
    else:
        chunk = '4000' if index else '4001'
        reference = f'00000000-0000-{chunk}-8000-{index:012x}'
        kind, name, status = 'test_deposit', '', 'paid' if index else 'pending'
    return {'reference': reference, 'kind': kind, 'name': name, 'status': status, 'amount': amount, 'created': created}


def _csv(rows):
    output = StringIO(newline='')
    writer = csv.writer(output)
    writer.writerow(('Reference', 'Type', 'Item', 'Status', 'Amount (satang)', 'Created (UTC)'))
    writer.writerows(row.values() for row in rows)
    return ('\ufeff' + output.getvalue()).encode('utf-8')


def _check_history(page, pending, category, path, heading):
    filters = {**FILTERS[category], 'start': '2026-10-01', 'end': '2026-10-31'}
    entries = [_entry(category, index) for index in range(PAGE_SIZE + 2)]
    initial_rows = entries[:PAGE_SIZE]
    first_rows = entries[1:PAGE_SIZE + 1]
    last_rows = entries[PAGE_SIZE + 1:]
    statement = _csv(entries[1:])
    endpoint = HISTORY + category
    statement_path = endpoint + '/statement'
    pending.extend((
        (endpoint, {'page': '1'}, {'items': initial_rows, 'more': True}),
        (endpoint, {**filters, 'page': '1'}, {'items': first_rows, 'more': True}),
        (endpoint, {**filters, 'page': '2'}, {'items': last_rows, 'more': False}),
        (statement_path, filters, statement),
        (endpoint, {**filters, 'page': '1'}, {'items': first_rows, 'more': True}),
    ))

    def simulated(response, resource):
        return (response.request.method == 'GET' and response.url.partition('?')[0] == ORIGIN + resource
                and response.headers.get('x-socialone-qa-simulation') == 'populated-history')

    main = page.locator('.customer-main')
    references = main.locator('.customer-history-row .customer-reference')
    summary = main.locator('.customer-filter-summary')
    launcher = main.get_by_role('button', name=FILTER, exact=True)
    dialog = page.get_by_role('dialog', name=FILTER, exact=True)
    search = dialog.get_by_role('searchbox', name='ค้นหาด้วยชื่อหรือเลขอ้างอิง')
    pager = main.get_by_role('navigation', name=heading, exact=True)
    previous = pager.get_by_role('button', name='ก่อนหน้า', exact=True)
    next_page = pager.get_by_role('button', name='ถัดไป', exact=True)

    def read(action, rows, number, more):
        with page.expect_response(lambda reply: simulated(reply, endpoint), timeout=TIMEOUT) as result:
            action()
        assert result.value.status == 200, 'Expected a simulated history success'
        expect(references).to_have_text(
            [re.compile(r'^#' + re.escape(row['reference']) + r' · ') for row in rows], timeout=TIMEOUT,
        )
        expect(pager.get_by_text(f'หน้า {number}', exact=True)).to_be_visible(timeout=TIMEOUT)
        if number == 1:
            expect(previous).to_be_disabled(timeout=TIMEOUT)
        else:
            expect(previous).to_be_enabled(timeout=TIMEOUT)
        if more:
            expect(next_page).to_be_enabled(timeout=TIMEOUT)
        else:
            expect(next_page).to_be_disabled(timeout=TIMEOUT)

    def open_document():
        with page.expect_response(
            lambda reply: reply.url == ORIGIN + '/api/v1/me' and reply.request.method == 'GET', timeout=TIMEOUT,
        ) as identity:
            document = page.goto(ORIGIN + path, wait_until='domcontentloaded', timeout=TIMEOUT)
        assert document and document.status == 200 and page.url == ORIGIN + path, 'QA customer route unavailable'
        assert identity.value.status == 200 and identity.value.headers.get('x-socialone-fixtures') == '1', (
            'Expected the isolated QA identity endpoint'
        )

    read(open_document, initial_rows, 1, True)
    expect(main.get_by_role('heading', name=heading, level=1, exact=True)).to_be_visible(timeout=TIMEOUT)
    if category == 'wallet':
        expect(main.get_by_role('heading', name='TEST WALLET', exact=True)).to_be_visible(timeout=TIMEOUT)
        expect(main.get_by_text('เครดิตทดลองบนเครื่อง', exact=True)).to_be_visible(timeout=TIMEOUT)
    expect(summary).to_have_count(0, timeout=TIMEOUT)

    launcher.click(timeout=TIMEOUT)
    search.fill(f"  {filters['q']}  ", timeout=TIMEOUT)
    dialog.get_by_label('ตั้งแต่วันที่', exact=True).fill(filters['start'], timeout=TIMEOUT)
    dialog.get_by_label('ถึงวันที่', exact=True).fill(filters['end'], timeout=TIMEOUT)
    if 'kind' in filters:
        dialog.get_by_role('combobox', name='ประเภท', exact=True).select_option(filters['kind'], timeout=TIMEOUT)
    if 'status' in filters:
        dialog.get_by_role('combobox', name='สถานะ', exact=True).select_option(filters['status'], timeout=TIMEOUT)
    apply = dialog.get_by_role('button', name=FILTER, exact=True)
    read(lambda: apply.click(timeout=TIMEOUT), first_rows, 1, True)
    applied_search = f"ค้นหาด้วยชื่อหรือเลขอ้างอิง · {filters['q']}"
    expect(summary.get_by_text(applied_search, exact=True)).to_be_visible(timeout=TIMEOUT)

    dismiss = dialog.locator('.filter-dismiss')
    launcher.click(timeout=TIMEOUT)
    search.fill(DRAFT, timeout=TIMEOUT)
    dismiss.click(timeout=TIMEOUT)
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    read(lambda: next_page.click(timeout=TIMEOUT), last_rows, 2, False)

    launcher.click(timeout=TIMEOUT)
    search.fill(DRAFT, timeout=TIMEOUT)
    export = dialog.get_by_role('button', name='ดาวน์โหลดใบสรุป CSV', exact=True)
    with (page.expect_response(lambda reply: simulated(reply, statement_path), timeout=TIMEOUT) as response,
          page.expect_download(timeout=TIMEOUT) as saved):
        export.click(timeout=TIMEOUT)
    download = saved.value
    try:
        assert response.value.status == 200, 'Expected a simulated statement success'
        assert download.suggested_filename == f'socialone-{category}.csv', 'Unexpected statement filename'
        assert download.path().read_bytes() == statement, 'Downloaded statement did not match the fixture'
    finally:
        download.delete()
    dismiss.click(timeout=TIMEOUT)
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    expect(pager.get_by_text('หน้า 2', exact=True)).to_be_visible(timeout=TIMEOUT)
    read(lambda: previous.click(timeout=TIMEOUT), first_rows, 1, True)
    expect(summary.get_by_text(applied_search, exact=True)).to_be_visible(timeout=TIMEOUT)
    assert not pending, 'A planned simulated history request was missed'

    return {'rows_per_page': [len(first_rows), len(last_rows)], 'statement_rows': len(entries) - 1,
            'applied_filters_used_for_paging_and_csv': True}


def run(page: Page, folder) -> dict:
    """Use the caller's authenticated QA context and return only aggregate evidence."""
    if (not __debug__ or ORIGIN != 'http://127.0.0.1:18015' or not page.viewport_size
            or page.viewport_size['width'] != 390):
        raise RuntimeError('Expected the 390px isolated QA browser context')
    pending = deque()
    intercepted = Counter()
    blocked = 0

    def handle(route: Route):
        nonlocal blocked
        request = route.request
        url = urlsplit(request.url)
        if request.method == 'GET' and request.url.startswith(ORIGIN + '/'):
            if request.is_navigation_request():
                if url.path in DOCUMENTS and not url.query:
                    return route.fallback()
            elif url.path.startswith(HISTORY) and pending:
                path, query, body = pending[0]
                if url.path == path and parse_qs(url.query, keep_blank_values=True) == {
                    key: [value] for key, value in query.items()
                }:
                    pending.popleft()
                    if isinstance(body, bytes):
                        intercepted['statement_gets'] += 1
                        category = path.split('/')[-2]
                        return route.fulfill(status=200, body=body, content_type='text/csv; charset=utf-8', headers={
                            **HEADERS, 'Content-Disposition': f'attachment; filename="socialone-{category}.csv"',
                        })
                    intercepted['history_gets'] += 1
                    return route.fulfill(status=200, json=body, headers=HEADERS)
            elif (not url.path.startswith('/api/') or url.path.startswith('/api/v1/media/')
                  or (url.path in SHELL_READS and not url.query)):
                return route.fallback()
        blocked += 1
        return route.abort('blockedbyclient')

    page.route('**/*', handle)
    try:
        histories = {category: _check_history(page, pending, category, path, heading)
                     for category, path, heading, _ in CASES}
        assert blocked == 0, 'An unhandled request was blocked during the simulated history checks'
        assert intercepted == {'history_gets': 12, 'statement_gets': 3}, 'Unexpected simulation counts'
    finally:
        page.unroute('**/*', handle)

    return {'status': 'PASS', 'simulated': True, 'histories': histories,
            'intercepted': dict(intercepted), 'blocked_requests': blocked}
