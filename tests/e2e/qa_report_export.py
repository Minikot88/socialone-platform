"""Authenticated, read-only operations-analytics filter and CSV acceptance in QA."""
import csv
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect

from scripts.qa_runtime import ORIGIN


def verify_export(page, report, width):
    assert ORIGIN == 'http://127.0.0.1:18015' and page.url.startswith(ORIGIN + '/')
    assert report['verified_client']['origin'] == ORIGIN
    assert report['proof']['fixtures'] and not report['proof']['payment_enabled']
    assert not report['proof']['provider_enabled'] and report['proof']['port'] == 55433

    report['stage'] = f'{width}/analytics-filters'
    endpoint = ORIGIN + '/api/v1/analytics/operations?'
    with page.expect_response(lambda r: r.url.startswith(endpoint) and r.request.method == 'GET') as initial:
        page.goto(ORIGIN + '/v4/th/admin?section=reports')
    response = initial.value
    assert response.status == 200 and response.headers.get('x-socialone-fixtures') == '1'
    body = response.json()
    assert body['source_class'] == 'QA_FIXTURE' and body['metrics_scope'] == 'order_counts_only'
    assert body['market_filter'] == 'all'
    expect(page.locator('[data-testid="source-class"]')).to_contain_text('QA_FIXTURE')

    form = page.locator('[data-testid="date-range-form"]')
    market = form.locator('[data-testid="market-filter"]')
    compare = form.locator('[data-testid="compare-enabled"]')
    with page.expect_response(lambda r: r.url.startswith(endpoint) and r.request.method == 'GET') as filtered:
        market.select_option('game')
        compare.check()
        form.locator('button[type="submit"]').click()
    filtered_response = filtered.value
    assert filtered_response.status == 200 and filtered_response.headers.get('x-socialone-fixtures') == '1'
    query = parse_qs(urlsplit(filtered_response.url).query, keep_blank_values=True)
    assert query['market'] == ['game']
    assert {'start_date', 'end_date', 'compare_start_date', 'compare_end_date'} <= set(query)
    data = filtered_response.json()
    assert data['source_class'] == 'QA_FIXTURE' and data['market_filter'] == 'game'
    assert data['comparison'] is not None
    expect(page.locator('[data-testid="comparison-total"]')).to_be_visible()
    expect(page.locator('[data-testid="source-class"]')).to_contain_text('QA_FIXTURE')

    report['stage'] = f'{width}/analytics-csv'
    with page.expect_response(lambda r: r.url.startswith(endpoint) and r.request.method == 'GET') as csv_response:
        with page.expect_download() as download_event:
            page.locator('[data-testid="export-csv"]').click()
    csv_res = csv_response.value
    download = download_event.value
    assert csv_res.status == 200
    assert csv_res.headers.get('x-socialone-fixtures') == '1'
    assert csv_res.headers.get('x-socialone-data-class') == 'QA_FIXTURE'
    csv_query = parse_qs(urlsplit(csv_res.url).query, keep_blank_values=True)
    assert csv_query['market'] == ['game'] and csv_query['format'] == ['csv']
    assert csv_query['start_date'] == query['start_date'] and csv_query['end_date'] == query['end_date']
    assert csv_query['compare_start_date'] == query['compare_start_date']
    assert csv_query['compare_end_date'] == query['compare_end_date']
    assert download.suggested_filename == 'socialone-operations-analytics.csv'
    with download.path().open(encoding='utf-8-sig', newline='') as fp:
        reader = csv.DictReader(fp)
        assert reader.fieldnames == ['period', 'start_date', 'end_date', 'market', 'metric', 'value', 'item']
        rows = list(reader)
    assert rows and all(row['market'] == 'game' for row in rows if row['period'] in {'current', 'comparison'})
    periods = {row['period'] for row in rows}
    expected_periods = {'all'}
    if data['markets']:
        expected_periods.add('current')
    if data['comparison']['markets']:
        expected_periods.add('comparison')
    assert periods >= expected_periods
    assert ('current' in periods) == bool(data['markets'])
    assert ('comparison' in periods) == bool(data['comparison']['markets'])
    assert any(row['metric'] == 'source_class' and row['value'] == 'QA_FIXTURE' for row in rows)
    download.delete()
    report.setdefault('admin_operations_analytics', {})[width] = {
        'initial_source_class': body['source_class'],
        'market': data['market_filter'],
        'comparison': True,
        'csv_rows': len(rows),
        'csv_classification': csv_res.headers['x-socialone-data-class'],
        'download': download.suggested_filename,
        'status': 'PASS',
    }
