"""Summarize measured coverage without treating it as financial certification."""
import json
import sys
from pathlib import Path

DEFAULT_SOURCE = Path('reports/private/v4-phases-full-coverage.json')
FUNCTIONS = {
    'socialone.py': ['quote', 'service_cost', 'create_orders', 'order_action', 'portal_post'],
    'server.py': ['Handler.route'],
    'game_topup.py': ['discounted_total', 'quote', 'mock_buy', 'create_order', 'finish_mock',
                      'price_package', 'publish', 'hold_live', 'poll_once', 'finance_totals'],
    'backend/app/api/v1/commerce.py': ['_cart_unit_charges', 'cart_quote', 'checkout', 'refund', 'reserve', 'withdraw_inventory', 'sales'],
    'backend/app/api/v1/shop.py': ['_published', '_encryption_key', '_checkout_product', '_checkout_quote', 'checkout_quote', 'checkout'],
    'backend/app/api/v1/social_catalog.py': ['provider_cost_satang'],
    'backend/app/checkout_quotes.py': ['quote_digest', 'private_quote_digest'],
    'backend/app/workers/celery_app.py': ['reconcile_wallet', 'expire_reservations'],
    'backend/app/providers/payment_sandbox.py': ['verify_signature', 'verify_paid_charge', 'OmiseSandbox.retrieve_charge'],
}
ADDITIONAL_FILES = (
    'backend/app/api/v1/deposits.py',
    'backend/app/test_deposits.py',
    'backend/app/providers/payment_sandbox.py',
    'backend/app/api/v1/finance.py',
)


def expanded_summary(files, covered, total):
    if not all(path in files for path in ADDITIONAL_FILES):
        raise ValueError('Incomplete expanded financial scope')
    for path in ADDITIONAL_FILES:
        summary = files[path]['summary']
        covered += summary['covered_branches']
        total += summary['num_branches']
        for name in FUNCTIONS.get(path, []):
            included = files[path]['functions'][name]['summary']
            covered -= included['covered_branches']
            total -= included['num_branches']
    return {'additional_files': list(ADDITIONAL_FILES), 'covered_branches': covered,
            'total_branches': total, 'branch_percent': round(100 * covered / total, 2),
            'target': 95, 'result': 'PASS' if covered / total >= .95 else 'FAIL'}


def generate(source):
    coverage = json.loads(source.read_text(encoding='utf-8'))
    if coverage['meta'].get('branch_coverage') is not True or not coverage['totals'].get('num_branches'):
        raise ValueError('Branch coverage is required')
    root = Path(__file__).resolve().parents[1].as_posix() + '/'
    files = {}
    for key, value in coverage['files'].items():
        path = key.replace('\\', '/')
        if path.casefold().startswith(root.casefold()):
            path = path[len(root):]
        files[path.removeprefix('./')] = value
    for path, names in FUNCTIONS.items():
        if not set(names).issubset(files.get(path, {}).get('functions', {})):
            raise ValueError(f'Incomplete financial function mapping for {path}')
    rows = []
    for path, names in FUNCTIONS.items():
        for name in names:
            summary = files[path]['functions'][name]['summary']
            rows.append({'file': path, 'function': name, 'covered': summary['covered_branches'],
                         'branches': summary['num_branches']})
    covered = sum(row['covered'] for row in rows)
    total = sum(row['branches'] for row in rows)
    report = {
        'scope': 'Financial-bearing functions including whole mixed legacy handlers and stock expiry; '
                 'broad mapping, not full financial-control certification',
        'coverage_source': str(source), 'functions': rows,
        'covered_branches': covered, 'total_branches': total,
        'branch_percent': round(100 * covered / total, 2), 'target': 95,
        'result': 'PASS' if covered / total >= .95 else 'FAIL',
    }
    expanded = expanded_summary(files, covered, total)
    report['expanded_financial_scope'] = expanded
    stem = source.stem.removesuffix('full-coverage').removesuffix('coverage').rstrip('-')
    output = source.with_name((stem + '-' if stem else '') + 'financial-coverage.json')
    if output.resolve() == source.resolve():
        raise ValueError('Coverage input and output must be different')
    app = [value['summary'] for path, value in files.items() if path.startswith('backend/app/')]
    app_covered = sum(row['covered_lines'] + row['covered_branches'] for row in app)
    app_total = sum(row['num_statements'] + row['num_branches'] for row in app)
    overall = coverage['totals']['percent_covered']
    summary = {
        'backend_app_coverage': round(100 * app_covered / app_total, 2),
        'backend_app_gate': 'PASS' if app_covered * 100 >= app_total * 85 else 'FAIL',
        'full_backend_coverage': overall,
        'full_backend_gate': 'PASS' if overall >= 85 else 'FAIL',
        'financial_branch_coverage': report['branch_percent'], 'financial_gate': report['result'],
        'expanded_financial_branch_coverage': expanded['branch_percent'],
        'expanded_financial_gate': expanded['result'],
    }
    output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    return summary


if __name__ == '__main__':
    print(json.dumps(generate(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SOURCE)))
