"""Verify real buyer statements on the isolated Thai mobile QA storefront."""

import csv
import re
from datetime import datetime
from io import StringIO
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Locator, Page, Response, Route, expect
from qa_customer_history import CASES, FILTER, TIMEOUT

from scripts.qa_runtime import ORIGIN

CASES_BY_KIND = {'payments': ('demo-wallet', 'paid'), 'wallet': ('demo_topup', 'posted')}
FIELDS = ('Reference', 'Type', 'Item', 'Status', 'Amount (satang)', 'Created (UTC)')
SEARCH = 'ค้นหาด้วยชื่อหรือเลขอ้างอิง'
AMOUNT = 100


def _is_get(response: Response, url: str) -> bool:
    return response.request.method == 'GET' and response.url.partition('?')[0] == url


def _assert_qa_response(response: Response, query: dict[str, str]) -> None:
    assert response.status == 200, 'The QA read did not succeed'
    assert response.headers.get('x-socialone-fixtures') == '1', 'Expected the isolated QA response'
    assert parse_qs(urlsplit(response.url).query) == {key: [value] for key, value in query.items()}, (
        'Unexpected transaction request query'
    )


def _history_items(response: Response, query: dict[str, str], references: set[str], category: str) -> list[dict]:
    _assert_qa_response(response, query)
    payload = response.json()
    items = payload['items']
    assert payload['more'] is False and len(items) == len(references), 'Unexpected QA history count'
    assert {item['reference'] for item in items} == references, 'History differs from the seeded buyer references'
    kind, status = CASES_BY_KIND[category]
    for item in items:
        assert (item['kind'], item['name'], item['status'], item['amount']) == (kind, '', status, AMOUNT), (
            'QA credit history has unexpected metadata or satang amount'
        )
    return items


def _download_statement(
    page: Page, button: Locator, endpoint: str, category: str, query: dict[str, str], items: list[dict],
) -> int:
    with (page.expect_response(lambda reply: _is_get(reply, endpoint + '/statement'), timeout=TIMEOUT) as response,
          page.expect_download(timeout=TIMEOUT) as saved):
        button.click(timeout=TIMEOUT)
    download = saved.value
    try:
        reply = response.value
        _assert_qa_response(reply, query)
        filename = f'socialone-{category}.csv'
        assert reply.headers['content-type'].startswith('text/csv'), 'Expected a CSV response'
        assert reply.headers['content-disposition'] == f'attachment; filename="{filename}"', (
            'Unexpected statement attachment name'
        )
        assert download.suggested_filename == filename, 'Unexpected downloaded statement filename'
        content = download.path().read_bytes().decode('utf-8-sig')
        assert content == reply.body().decode('utf-8-sig'), 'Downloaded CSV differs from the real statement response'
        rows = csv.reader(StringIO(content, newline=''))
        assert next(rows, None) == list(FIELDS), 'Unexpected statement columns'
        exported = list(rows)
        assert len(exported) == len(items), 'Unexpected CSV transaction count'
        for row, item in zip(exported, items, strict=True):
            assert row[:-1] == [item['reference'], item['kind'], item['name'], item['status'], str(AMOUNT)], (
                'CSV transaction does not match the buyer history'
            )
            assert datetime.fromisoformat(row[-1]) == datetime.fromisoformat(item['created']), (
                'CSV timestamp differs from the buyer history'
            )
        return len(exported)
    finally:
        download.delete()


def _check_history(page: Page, category: str, path: str, heading: str, references: list[str], buyer_id: int) -> dict:
    endpoint = ORIGIN + '/api/v1/customer/history/' + category
    with (page.expect_response(lambda reply: _is_get(reply, ORIGIN + '/api/v1/me'), timeout=TIMEOUT) as identity,
          page.expect_response(lambda reply: _is_get(reply, endpoint), timeout=TIMEOUT) as initial):
        document = page.goto(ORIGIN + path, wait_until='domcontentloaded', timeout=TIMEOUT)
    assert document and document.status == 200 and page.url == ORIGIN + path, 'The Thai history page did not load'
    _assert_qa_response(identity.value, {})
    user = identity.value.json()['user']
    assert user and (user['id'], user['role'], user['balance']) == (buyer_id, 'customer', 3 * AMOUNT), (
        'Expected the prepared QA buyer and balance'
    )
    items = _history_items(initial.value, {'page': '1'}, set(references), category)

    main = page.locator('.customer-main')
    rows = main.locator('.customer-history-row')
    row_refs = rows.locator('.customer-reference')
    launcher = main.get_by_role('button', name=FILTER, exact=True)
    dialog = page.get_by_role('dialog', name=FILTER, exact=True)
    download = dialog.get_by_role('button', name='ดาวน์โหลดใบสรุป CSV', exact=True)
    expect(main.get_by_role('heading', name=heading, level=1, exact=True)).to_be_visible(timeout=TIMEOUT)
    expect(row_refs).to_have_text(
        [re.compile(r'^#' + re.escape(item['reference']) + r' · ') for item in items], timeout=TIMEOUT,
    )
    expect(rows.locator('strong')).to_have_text(['฿1.00'] * len(items), timeout=TIMEOUT)
    if category == 'wallet':
        expect(main.get_by_role('heading', name='TEST WALLET', exact=True)).to_be_visible(timeout=TIMEOUT)
        expect(main.get_by_text('เครดิตทดลองบนเครื่อง', exact=True)).to_be_visible(timeout=TIMEOUT)
        expect(main.locator('.customer-balance')).to_have_text('฿3.00', timeout=TIMEOUT)

    launcher.click(timeout=TIMEOUT)
    statement_rows = _download_statement(page, download, endpoint, category, {}, items)
    reference = references[0]
    dialog.get_by_role('searchbox', name=SEARCH).fill(f'  {reference}  ', timeout=TIMEOUT)
    with page.expect_response(lambda reply: _is_get(reply, endpoint), timeout=TIMEOUT) as filtered:
        dialog.get_by_role('button', name=FILTER, exact=True).click(timeout=TIMEOUT)
    selected = _history_items(filtered.value, {'q': reference, 'page': '1'}, {reference}, category)
    assert selected == [item for item in items if item['reference'] == reference], 'Filtered history changed the credit'
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    expect(main.locator('.customer-filter-summary')).to_have_text(f'{SEARCH} · {reference}', timeout=TIMEOUT)
    expect(row_refs).to_have_text([re.compile(r'^#' + re.escape(reference) + r' · ')], timeout=TIMEOUT)

    launcher.click(timeout=TIMEOUT)
    dialog.get_by_role('searchbox', name=SEARCH).fill('qa-unapplied-draft', timeout=TIMEOUT)
    filtered_statement_rows = _download_statement(page, download, endpoint, category, {'q': reference}, selected)
    dialog.locator('.filter-dismiss').click(timeout=TIMEOUT)
    expect(dialog).to_be_hidden(timeout=TIMEOUT)
    return {'history_rows': len(items), 'filtered_history_rows': len(selected), 'statement_rows': statement_rows,
            'filtered_statement_rows': filtered_statement_rows}


def run(page: Page, references: list[str], folder) -> dict:
    """Use the caller's seeded buyer and return counts. Keep CSVs in temporary browser storage."""
    if (not __debug__ or ORIGIN != 'http://127.0.0.1:18015' or not page.viewport_size
            or page.viewport_size['width'] != 390):
        raise RuntimeError('Expected the 390px isolated QA browser context')
    assert len(references) == 3 and len(set(references)) == 3, 'Expected three distinct QA credit references'
    assert all(ref.startswith('qa-credit-') for ref in references), 'Expected temporary QA credit references'
    cases = [(category, path, heading) for category, path, heading, _ in CASES if category in CASES_BY_KIND]
    documents = {path for _, path, _ in cases}
    blocked = 0

    def local_reads(route: Route) -> None:
        nonlocal blocked
        request = route.request
        url = urlsplit(request.url)
        permitted_navigation = not request.is_navigation_request() or (url.path in documents and not url.query)
        if request.method == 'GET' and request.url.startswith(ORIGIN + '/') and permitted_navigation:
            route.fallback()
        else:
            blocked += 1
            route.abort('blockedbyclient')

    identity = page.request.get(ORIGIN + '/api/v1/me', max_redirects=0, timeout=TIMEOUT)
    assert identity.status == 200 and identity.headers.get('x-socialone-fixtures') == '1', 'Expected the QA identity'
    user = identity.json().get('user')
    assert (user and user['id'] > 0 and user['role'] == 'customer' and user['balance'] == 3 * AMOUNT
            and re.fullmatch(r'qa-buyer-[0-9a-f]{10}@example\.test', user['email'])), (
        'Expected an authenticated QA buyer with three test credits'
    )
    page.route('**/*', local_reads)
    try:
        result = {category: _check_history(page, category, path, heading, references, user['id'])
                  for category, path, heading in cases}
        assert blocked == 0, 'An external request, write, or unexpected navigation was blocked'
    finally:
        page.unroute('**/*', local_reads)
    return result
