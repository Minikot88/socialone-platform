"""Run write E2E only against the physically separate native PostgreSQL rehearsal."""
import argparse
import os
import runpy
import sys
import threading
import time
from pathlib import Path

import httpx
import uvicorn

from app.publication import fixture_mode
from app.workers.celery_app import market_notifications


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('suite', choices=[
        'v4_commerce', 'v4_customer_care', 'v4_customer_portal', 'v4_marketplace', 'v4_calendar', 'international_flow',
    ])
    parser.add_argument('--port', type=int, choices=[18015], default=18015,
                        help='The isolated fixture guard requires loopback port 18015.')
    args = parser.parse_args()
    if not fixture_mode():
        raise SystemExit('Set fixture/rehearsal flags and the fresh isolated 127.0.0.1:55433 socialone_r2_rehearsal DB before write E2E')
    origin = f'http://127.0.0.1:{args.port}'
    os.environ['SOCIALONE_HTTP_PORT'] = str(args.port)
    os.environ['SOCIALONE_E2E_URL'] = origin
    os.environ['SOCIALONE_CONFIRM_MARKETPLACE_TEST'] = '1'
    os.environ['SOCIAL_API_ENABLED'] = '0'
    os.environ['SOCIALONE_24TERM_ENABLED'] = '0'
    server = uvicorn.Server(uvicorn.Config('app.main:app', host='127.0.0.1', port=args.port, log_level='warning'))
    thread = threading.Thread(target=server.run, daemon=True)
    stopped = threading.Event()
    errors = []

    def worker():
        while not stopped.wait(1):
            try:
                market_notifications()
            except Exception as error:
                errors.append(type(error).__name__)
                return

    thread.start()
    worker_thread = threading.Thread(target=worker, daemon=True)
    try:
        for _ in range(50):
            if not thread.is_alive():
                raise RuntimeError('Isolated browser server stopped before startup')
            try:
                if server.started and httpx.get(origin + '/api/v1/ready').json().get('fixtures'):
                    break
            except httpx.HTTPError:
                pass
            time.sleep(.1)
        else:
            raise RuntimeError('Isolated browser server not ready')
        worker_thread.start()
        folder = Path('tests/e2e').resolve()
        sys.path.insert(0, str(folder))
        runpy.run_path(str(folder / (args.suite + '.py')), run_name='__main__')
        if errors:
            raise RuntimeError('Rehearsal worker failed: ' + errors[0])
    finally:
        stopped.set()
        server.should_exit = True
        thread.join(timeout=10)
        if worker_thread.is_alive():
            worker_thread.join(timeout=5)


if __name__ == '__main__':
    main()
