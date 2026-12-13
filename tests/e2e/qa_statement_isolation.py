"""Check receipt isolation with an authenticated buyer on the managed QA server."""

import json
import re
from urllib.parse import urlencode

from playwright.sync_api import BrowserContext, Error

from scripts.qa_runtime import ORIGIN, verify_launcher

TIMEOUT = 12_000
HISTORY = '/api/v1/customer/history'
STATEMENT_HEADER = b'\xef\xbb\xbfReference,Type,Item,Status,Amount (satang),Created (UTC)\r\n'


def _read(context: BrowserContext, path: str, reference: str = '') -> tuple[dict[str, str], bytes]:
    target = ORIGIN + path
    if reference:
        target += '?' + urlencode({'reference': reference})
    try:
        response = context.request.get(target, max_redirects=0, timeout=TIMEOUT)
        try:
            headers = response.headers
            assert response.status == 200 and response.url == target, 'Expected a direct successful QA read'
            assert headers.get('x-socialone-fixtures') == '1', 'Expected an isolated QA response'
            return headers, response.body()
        finally:
            response.dispose()
    except Error:
        raise AssertionError('QA read failed') from None


def _json(headers: dict[str, str], body: bytes) -> dict:
    assert headers.get('content-type', '').split(';', 1)[0] == 'application/json', 'Expected JSON from QA'
    try:
        payload = json.loads(body)
    except ValueError:
        raise AssertionError('Invalid QA JSON response') from None
    assert isinstance(payload, dict), 'Expected a QA JSON object'
    return payload


def _check_empty_history(context: BrowserContext, path: str, reference: str = '') -> None:
    payload = _json(*_read(context, path, reference))
    assert set(payload) == {'items', 'more'} and payload['items'] == [] and payload['more'] is False, (
        'Expected zero history rows and no next page for the second buyer'
    )


def check_other(context: BrowserContext, refs: list[str]) -> dict:
    """Use the second buyer's session to check payment and wallet history and CSVs."""
    if not __debug__ or ORIGIN != 'http://127.0.0.1:18015':
        raise RuntimeError('Expected the managed QA origin and enabled assertions')
    assert (len(refs) == 3 and all(re.fullmatch(r'qa-credit-[A-Za-z0-9_-]{1,110}', ref) for ref in refs)
            and len(set(refs)) == 3), 'Expected three distinct synthetic receipt references'

    proof = verify_launcher()
    user = _json(*_read(context, '/api/v1/me')).get('user')
    assert (isinstance(user, dict) and user.get('role') == 'customer'
            and re.fullmatch(r'qa-buyer-[0-9a-f]{10}@example\.test', user.get('email') or '')), (
        'Expected an authenticated synthetic QA buyer'
    )

    baseline_reads = 0
    history_reads = 0
    statement_reads = 0
    for category in ('payments', 'wallet'):
        path = f'{HISTORY}/{category}'
        _check_empty_history(context, path)
        baseline_reads += 1
        for reference in refs:
            _check_empty_history(context, path, reference)
            history_reads += 1
            headers, body = _read(context, f'{path}/statement', reference)
            assert headers.get('content-type', '').split(';', 1)[0] == 'text/csv', 'Expected a CSV statement'
            assert headers.get('content-disposition') == f'attachment; filename="socialone-{category}.csv"', (
                'Unexpected statement attachment'
            )
            assert body == STATEMENT_HEADER, 'Expected the exact CSV header with zero statement rows'
            statement_reads += 1

    assert verify_launcher() == proof, 'The QA launcher changed during the reads'
    return {
        'references_checked': len(refs),
        'baseline_history_reads': baseline_reads,
        'filtered_history_reads': history_reads,
        'filtered_statement_reads': statement_reads,
        'history_rows': 0,
        'statement_rows': 0,
    }
