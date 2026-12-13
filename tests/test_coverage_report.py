import json
import runpy
from pathlib import Path

import pytest

REPORT = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/report-v4-coverage.py'))


def sample():
    files = {}
    for path in set(REPORT['FUNCTIONS']).union(REPORT['ADDITIONAL_FILES']):
        names = REPORT['FUNCTIONS'].get(path, [])
        files[path.replace('/', '\\')] = {
            'summary': {'covered_lines': 90, 'num_statements': 100,
                        'covered_branches': 19, 'num_branches': 20},
            'functions': {name: {'summary': {'covered_branches': 1, 'num_branches': 1}}
                          for name in names},
        }
    return {'meta': {'branch_coverage': True}, 'files': files,
            'totals': {'percent_covered': 84.999, 'num_branches': 260}}


def test_windows_paths_and_expanded_scope_do_not_double_count_payment(tmp_path):
    source = tmp_path / 'input.json'
    original = json.dumps(sample())
    source.write_text(original, encoding='utf-8')
    summary = REPORT['generate'](source)
    assert source.read_text(encoding='utf-8') == original
    report = json.loads((tmp_path / 'input-financial-coverage.json').read_text(encoding='utf-8'))
    assert report['expanded_financial_scope']['total_branches'] == report['total_branches'] + 80 - 3
    assert report['expanded_financial_scope']['covered_branches'] == report['covered_branches'] + 76 - 3
    assert summary['full_backend_gate'] == 'FAIL'
    assert summary['backend_app_gate'] == 'PASS'
    assert summary['expanded_financial_gate'] == 'PASS'


@pytest.mark.parametrize('invalid', ['statement-only', 'missing-file', 'missing-function', 'no-arcs'])
def test_missing_branch_evidence_is_never_reported_as_pass(tmp_path, invalid):
    data = sample()
    if invalid == 'statement-only':
        data['meta']['branch_coverage'] = False
    elif invalid == 'missing-file':
        del data['files']['backend\\app\\api\\v1\\finance.py']
    elif invalid == 'missing-function':
        del data['files']['socialone.py']['functions']['quote']
    else:
        data['totals']['num_branches'] = 0
    source = tmp_path / 'full-coverage.json'
    source.write_text(json.dumps(data), encoding='utf-8')
    with pytest.raises(ValueError):
        REPORT['generate'](source)
    assert not (tmp_path / 'financial-coverage.json').exists()
