"""Compare preserved financial records against a retained local restore database."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

TABLES = ('ledger','orders','game_orders','shop_orders','shop_checkouts','shop_refunds','shop_inventory')


def rows(database, table):
    order = 'order_id' if table == 'shop_refunds' else 'id'
    result = subprocess.run(['docker','exec','socialone-v4-test-postgres-1','psql','-X','-t','-A','-U',
                             'socialone_migrator','-d',database,'-v','ON_ERROR_STOP=1','-c',
                             f'SELECT to_jsonb(t) FROM {table} t ORDER BY {order}'], capture_output=True, text=True, check=True, encoding='utf-8')
    return [json.loads(line) for line in result.stdout.splitlines() if line.strip()]


def digest(values):
    return hashlib.sha256(json.dumps(values, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('baseline')
    args = parser.parse_args()
    if not re.fullmatch(r'socialone_restore_[0-9a-f]{12}', args.baseline):
        raise SystemExit('Only a registered local validation database may be used')
    proof = []
    for table in TABLES:
        old, current = rows(args.baseline, table), rows('socialone_db', table)
        fields = set(old[0]) if old else set()
        assert all(fields <= set(row) for row in current), 'Original columns must be retained'
        projected = [{k: row[k] for k in sorted(fields)} for row in current]
        proof.append({'table': table, 'before_rows': len(old), 'after_rows': len(current), 'original_sha256': digest(old),
                      'current_original_columns_sha256': digest(projected), 'unchanged': digest(old) == digest(projected),
                      'additive_columns': sorted(set(current[0]) - fields) if current else []})
    Path('reports/private/international-history.json').write_text(json.dumps(proof, indent=2) + '\n', encoding='utf-8')
    for row in proof:
        print(f"{row['table']}|{row['before_rows']}|{row['after_rows']}|{'UNCHANGED' if row['unchanged'] else 'CHANGED'}")
    assert all(r['unchanged'] for r in proof), 'Financial history changed'


if __name__ == '__main__':
    main()
