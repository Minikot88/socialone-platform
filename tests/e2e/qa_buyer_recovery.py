"""Exercise actual SMTP delivery and buyer recovery in the isolated 0027 container."""

import json
import os
import re
from contextlib import ExitStack
from hashlib import sha256
from secrets import token_hex, token_urlsafe
from time import monotonic, sleep

MODE = 'isolated-0027'
DATABASE = 'socialone_r2_rehearsal'
ROLE = 'socialone_app'
DB_HOST = '127.0.0.1'
DB_PORT = 55433
REVISION = '0027_studio_locales'
RECOVERY_LINK = re.compile(r'http://127\.0\.0\.1:18015/v4/th/recovery#([A-Za-z0-9_-]{43})')
METRICS = (
    'initial_sessions', 'smtp_rejections', 'smtp_attempts', 'smtp_accepted', 'failed_delivery_reset_rows',
    'accepted_delivery_reset_rows', 'reset_successes', 'replay_refusals', 'revoked_sessions',
    'old_password_refusals', 'new_password_logins', 'closed_sessions', 'password_reset_audits', 'final_reset_rows',
)


def main() -> int:
    stage, status = 'startup', 'FAIL'
    counts = dict.fromkeys(METRICS, None)
    try:
        if os.environ.get('SOCIALONE_RECOVERY_PROBE') != MODE:
            status = 'BLOCKED'
            return 1

        from qa_buyer_smtp import Inbox
        from recovery_journey import (
            API,
            Customer,
            api_json,
            new_client,
            require,
            require_ready,
        )
        from sqlalchemy import text

        from app.database.connection import build_engine, database_url
        from app.publication import fixture_mode

        def require_status(response, expected):
            require(response.status_code == expected and response.headers.get('X-SocialOne-Fixtures') == '1')

        def guarded_post(client, path, payload, expected):
            require(os.environ.get('SOCIALONE_RECOVERY_PROBE') == MODE and fixture_mode())
            require_ready(client)
            response = client.post(f'{API}{path}', json=payload)
            require_status(response, expected)
            if expected in (200, 202):
                require(response.json() == {'ok': True})

        with ExitStack() as stack:
            stage = 'smtp_guard'
            require(os.environ.get('SOCIALONE_RECOVERY_SMTP_PORT') == '2525')

            stage = 'database_guard'
            require(fixture_mode())
            target = database_url()
            require((target.host, target.port, target.database, target.username) == (DB_HOST, DB_PORT, DATABASE, ROLE))
            engine = build_engine()
            stack.callback(engine.dispose)
            require(engine.url == target)
            with engine.connect() as db:
                db.exec_driver_sql('SET TRANSACTION READ ONLY')
                peer = db.connection.driver_connection.info
                require((peer.hostaddr, peer.port) == (DB_HOST, DB_PORT))
                actual = db.execute(text('''SELECT current_database(), current_user, session_user, current_schema(),
                    (SELECT version_num FROM public.alembic_version), (SELECT count(*) FROM public.sqlite_imports)
                ''')).one()
                require(tuple(actual) == (DATABASE, ROLE, ROLE, 'public', REVISION, 1))

            stage = 'readiness'
            guest = stack.enter_context(new_client())
            require_ready(guest)
            require(api_json(guest.get(f'{API}me'))['user'] is None)
            sessions = f'{API}customer/sessions'
            require_status(guest.get(sessions), 401)

            stage = 'two_sessions'
            email = f'qa-recovery-{token_hex(16)}@example.test'
            password = token_urlsafe(32)
            name = 'Synthetic QA buyer recovery'
            first = Customer(stack.enter_context(new_client()), email, name, password)
            first.register()
            second = Customer(stack.enter_context(new_client()), email, name, password, first.user_id)
            second.login()

            active_sessions = [api_json(customer.client.get(sessions))['sessions'] for customer in (first, second)]
            require(all(len(rows) == 2 and sum(row['current'] is True for row in rows) == 1
                        for rows in active_sessions))
            require(len({row['public_id'] for rows in active_sessions for row in rows if row['current']}) == 2)
            counts['initial_sessions'] = 2

            def account_state(digest=''):
                with engine.connect() as db:
                    db.exec_driver_sql('SET TRANSACTION READ ONLY')
                    row = db.execute(text('''SELECT u.id,
                        (SELECT count(*) FROM public.customer_password_resets r WHERE r.user_id=u.id),
                        EXISTS (SELECT 1 FROM public.customer_password_resets r
                            WHERE r.user_id=u.id AND r.digest=:digest AND r.expires_at>now()),
                        (SELECT count(*) FROM public.audit_log a
                            WHERE a.actor_id=u.id AND a.subject=u.id::text AND a.action='password_reset'),
                        (SELECT count(*) FROM public.sessions s WHERE s.user_id=u.id)
                        FROM public.users u WHERE u.email=:email AND u.role='customer'
                    '''), {'email': email, 'digest': digest}).one()
                require(row[0] == first.user_id)
                return tuple(row[1:])

            require(account_state() == (0, False, 0, 2))
            stage = 'first_delivery'
            request_payload = {'email': email, 'language': 'th'}
            with Inbox(email) as box:
                guarded_post(guest, 'customer/recovery/request', request_payload, 202)
                require(box.wait_rejected() is True)
                require(box.attempts == 1 and box.accepted == 0)
                counts['smtp_rejections'] = 1

                stage = 'failed_delivery_cleanup'
                # The HTTP 202 and SMTP 451 arrive before the background task finishes cleanup.
                deadline = monotonic() + 8
                state = account_state()
                while state[0] and monotonic() < deadline:
                    sleep(0.05)
                    state = account_state()
                require(state == (0, False, 0, 2))
                counts['failed_delivery_reset_rows'] = state[0]

                stage = 'retry_delivery'
                guarded_post(guest, 'customer/recovery/request', request_payload, 202)
                message = box.take()
                require(box.attempts == 2 and box.accepted == 1)
                counts['smtp_attempts'], counts['smtp_accepted'] = box.attempts, box.accepted

            stage = 'localized_link'
            require(message['To'] == email and message.get_content_type() == 'text/plain')
            require(str(message['Subject']) == 'ตั้งรหัสผ่าน SocialOne ใหม่')
            matches = [match for line in message.get_content().splitlines() if (match := RECOVERY_LINK.fullmatch(line))]
            require(len(matches) == 1)
            token = matches[0][1]
            pending = account_state(sha256(token.encode('ascii')).hexdigest())
            require(pending == (1, True, 0, 2))
            counts['accepted_delivery_reset_rows'] = pending[0]

            stage = 'password_reset'
            new_password = token_urlsafe(32)
            reset_payload = {'token': token, 'password': new_password}
            guarded_post(guest, 'customer/recovery/reset', reset_payload, 200)
            counts['reset_successes'] = 1
            guarded_post(guest, 'customer/recovery/reset', reset_payload, 400)
            counts['replay_refusals'] = 1

            stage = 'session_revocation'
            for customer in (first, second):
                require_status(customer.client.get(sessions), 401)
                require(customer.current_user() is None)
            counts['revoked_sessions'] = 2

            stage = 'new_credentials'
            guarded_post(guest, 'login', {'email': email, 'password': password}, 401)
            counts['old_password_refusals'] = 1
            recovered = Customer(guest, email, name, new_password, first.user_id)
            recovered.login()
            counts['new_password_logins'] = 1
            counts['closed_sessions'] = 0
            require(recovered.logout(counts))

            stage = 'audit'
            final = account_state()
            require(final == (0, False, 1, 0))
            counts['final_reset_rows'], _, counts['password_reset_audits'], _ = final
        stage, status = 'complete', 'PASS'
    except (Exception, KeyboardInterrupt):
        # Exception messages can contain account, SMTP, HTTP, or database details.
        pass
    finally:
        print(json.dumps({'status': status, 'stage': stage, 'counts': counts}, sort_keys=True))
    return 0 if status == 'PASS' else 1


if __name__ == '__main__':
    raise SystemExit(main())
