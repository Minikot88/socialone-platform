"""Explicit 24term read-only import into the configured local PostgreSQL database."""
import json
import os

import game_topup
import term24
from app.workers.celery_app import domain


def main():
    if os.environ.get('SOCIALONE_24TERM_LIVE_ORDER_ENABLED', '0') != '0':
        raise SystemExit('Disable live orders before read-only verification')
    if not term24.enabled():
        raise SystemExit('24term key and read-only opt-in required')
    try:
        with domain() as api, api.db() as db:
            counts = game_topup.process_provider(db, 'sync')
            balance = game_topup.process_provider(db, 'balance')
            if not isinstance(balance, dict) or 'currency' not in balance:
                raise term24.ProviderError('INVALID_RESPONSE')
        print(json.dumps({'provider': '24term', 'mode': 'LIVE_READ_ONLY',
                          'imported': counts, 'balance_read': True,
                          'currency': balance['currency']}))
    except term24.ProviderError as error:
        print(json.dumps({'provider': '24term', 'result': 'FAILED', 'code': error.code}))
        raise SystemExit(1) from None


if __name__ == '__main__':
    main()
