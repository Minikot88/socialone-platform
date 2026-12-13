"""Opted-in documented read modes only; no order submission or ID discovery."""
import json
import os

import term24


def main():
    adapter = term24.Term24ReadOnly()
    os.environ['SOCIALONE_V4_HTTPX'] = '1'
    results = {}
    for name, operation in [('v2_services', lambda: len(adapter.compatibility('services'))),
                            ('v2_balance', lambda: adapter.balance(v2=True)['currency']),
                            ('legacy_catalog', lambda: adapter.catalog(legacy=True))]:
        try:
            value = operation()
            if name == 'legacy_catalog':
                value = {'games': len(value), 'packages': sum(len(g['packages']) for g in value)}
            results[name] = {'result': 'PASS', 'value': value}
        except term24.ProviderError as error:
            results[name] = {'result': 'FAILED', 'code': error.code}
    print(json.dumps({'provider': '24term', 'mode': 'LIVE_READ_ONLY', 'checks': results, 'orders_submitted': 0}))
    raise SystemExit(any(r['result'] != 'PASS' for r in results.values()))


if __name__ == '__main__':
    main()
