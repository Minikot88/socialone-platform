"""Create three synthetic demo-wallet receipts for an isolated QA buyer."""

import re
from uuid import uuid4

from playwright.sync_api import APIResponse, BrowserContext
from sqlalchemy import text
from sqlalchemy.engine import Engine

from scripts.qa_regression import RedactedFailure
from scripts.qa_runtime import ORIGIN, REVISION, verify_launcher

PAYMENT_PATH = '/api/v1/payment'
AMOUNT = 100
TIMEOUT = 12_000


def _fixture_json(response: APIResponse, url: str, status: int) -> dict:
    try:
        if (response.url != url or response.status != status
                or response.headers.get('x-socialone-fixtures') != '1'):
            raise RuntimeError('Unexpected QA response')
        return response.json()
    finally:
        response.dispose()


def _snapshot(engine: Engine, email: str, user_id: int, refs: list[str]) -> dict[str, int]:
    with engine.connect() as db:
        db.exec_driver_sql('SET TRANSACTION READ ONLY')
        peer = db.connection.driver_connection.info
        identity = db.exec_driver_sql('SELECT current_database(), current_user, session_user').one()
        if ((peer.host, peer.hostaddr, peer.port) != ('127.0.0.1', '127.0.0.1', 55433)
                or tuple(identity) != ('socialone_r2_rehearsal', 'socialone_app', 'socialone_app')):
            raise RuntimeError('Unexpected QA peer')
        row = db.execute(text('''
            SELECT u.balance AS balance_satang,
                   p.rows AS payment_rows, p.total AS payment_satang, p.matched AS matched_payments,
                   l.rows AS ledger_rows, l.total AS ledger_satang, l.matched AS matched_ledger,
                   (SELECT count(*) FROM public.financial_differences) AS financial_differences
            FROM public.users u
            CROSS JOIN LATERAL (
                SELECT count(*) AS rows, coalesce(sum(amount), 0) AS total,
                       count(*) FILTER (WHERE reference = ANY(CAST(:refs AS text[]))
                           AND channel = 'demo-wallet' AND amount = :amount) AS matched
                FROM public.demo_payments WHERE user_id = u.id
            ) p
            CROSS JOIN LATERAL (
                SELECT count(*) AS rows, coalesce(sum(amount), 0) AS total,
                       count(*) FILTER (WHERE reference = ANY(CAST(:refs AS text[]))
                           AND kind = 'demo_topup' AND amount = :amount) AS matched
                FROM public.ledger WHERE user_id = u.id
            ) l
            WHERE u.id = :user_id AND u.email = :email AND u.role = 'customer' AND u.suspended = 0
        '''), {'refs': refs, 'amount': AMOUNT, 'user_id': user_id, 'email': email}).mappings().one()
        return {key: int(value) for key, value in row.items()}


def fund(context: BrowserContext, engine: Engine, email: str, report: dict) -> list[str]:
    """Fund the signed-in QA buyer and return the references in creation order."""
    stage = 'launcher and client proof'
    with RedactedFailure() as failure:
        proof = report['proof']
        if (not __debug__ or ORIGIN != 'http://127.0.0.1:18015'
                or proof['database'] != 'socialone_r2_rehearsal' or proof['port'] != 55433
                or proof['http_port'] != 18015 or proof['fixtures'] is not True
                or proof['provider_enabled'] is not False or proof['payment_enabled'] is not False
                or proof['revision'] != REVISION or report['verified_client']['origin'] != ORIGIN
                or not re.fullmatch(r'qa-buyer-[a-f0-9]{10}@example\.test', email)
                or (engine.url.host, engine.url.port, engine.url.database, engine.url.username)
                != ('127.0.0.1', 55433, 'socialone_r2_rehearsal', 'socialone_app')
                or proof != verify_launcher()):
            raise RuntimeError('Isolated QA buyer and verified client required')

        stage = 'browser identity'
        identity_url = ORIGIN + '/api/v1/me'
        identity = _fixture_json(context.request.get(identity_url, max_redirects=0, timeout=TIMEOUT), identity_url, 200)
        user = identity['user']
        if (identity['mode'] != 'mock' or not user or user['email'] != email or user['role'] != 'customer'
                or user['is_owner'] is not False or user['permissions'] != [] or user['balance'] != 0
                or type(user['id']) is not int or user['id'] <= 0 or not user['csrf']):
            raise RuntimeError('Expected the assigned empty QA buyer')

        stage = 'empty wallet baseline'
        refs = ['qa-credit-' + uuid4().hex for _ in range(3)]
        before = _snapshot(engine, email, user['id'], refs)
        if any(before.values()) or len(set(refs)) != 3:
            raise RuntimeError('Expected an empty wallet and clean accounting')

        # Use the browser cookie jar with a fixed loopback URL and no redirects.
        payment_url = ORIGIN + PAYMENT_PATH
        headers = {'Origin': ORIGIN, 'X-CSRF-Token': user['csrf']}

        def post(ref: str, amount: int, status: int = 200) -> dict:
            response = context.request.post(payment_url, headers=headers, max_redirects=0, timeout=TIMEOUT,
                                            data={'channel': 'demo-wallet', 'amount': amount, 'request_id': ref})
            return _fixture_json(response, payment_url, status)

        stage = 'create demo receipts'
        for ref in refs:
            if post(ref, AMOUNT) != {'ok': True}:
                raise RuntimeError('Expected the demo receipt acknowledgement')

        stage = 'unchanged replay'
        if post(refs[0], AMOUNT) != {'ok': True}:
            raise RuntimeError('Expected the original demo receipt acknowledgement')

        stage = 'conflicting replay'
        if set(post(refs[0], AMOUNT + 1, 409)) != {'error'}:
            raise RuntimeError('Expected a demo receipt conflict')

        stage = 'read-only reconciliation'
        after = _snapshot(engine, email, user['id'], refs)
        total = 3 * AMOUNT
        if after != {'balance_satang': total, 'payment_rows': 3, 'payment_satang': total, 'matched_payments': 3,
                     'ledger_rows': 3, 'ledger_satang': total, 'matched_ledger': 3, 'financial_differences': 0}:
            raise RuntimeError('Expected one receipt and one ledger entry per reference')
        report['fund'] = {**after, 'replay_status': 200, 'conflict_status': 409, 'status': 'PASS'}
        return refs

    raise RuntimeError(f'QA demo credit verification failed during {stage} ({failure.error_type})') from None
