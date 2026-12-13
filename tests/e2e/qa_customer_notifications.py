"""Browser checks for matrix 510–512 on the isolated Thai QA notification inbox."""

import re
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import Locator, Page, Route, expect
from sqlalchemy import text
from sqlalchemy.engine import Connection, Engine
from sqlalchemy.exc import SQLAlchemyError

from scripts.qa_runtime import DB, HOST, ORIGIN, ROLE

PAGE_URL = f'{ORIGIN}/v4/th/notifications'
INBOX = f'{ORIGIN}/api/v1/market/notifications'
UNREAD = f'{INBOX}/unread'
READ = f'{INBOX}/read'
PREFERENCES = f'{ORIGIN}/api/v1/market/preferences'
INBOX_WITH_QUERY = re.compile(rf'^{re.escape(INBOX)}(?:\?.*)?$')
NOTICE_DATA = (
    ('ORDER_STATUS', 'คำสั่งซื้อตัวอย่างอัปเดตแล้ว · QA'),
    ('SUPPORT_REPLY', 'ทีมช่วยเหลือตอบคำร้องตัวอย่างแล้ว · QA'),
)
ERROR_LABEL = 'ดำเนินการนี้ไม่สำเร็จ โปรดลองอีกครั้ง'
RETRY_LABEL = 'ลองอีกครั้ง'
MARK_LABEL = 'ทำเครื่องหมายว่าอ่านแล้ว'
TIMEOUT = 8_000


def _require(condition: bool) -> None:
    if not condition:
        raise AssertionError('Notification QA check failed')


def _verify_target(db: Connection) -> None:
    info = db.connection.driver_connection.info
    _require((info.host, info.hostaddr, info.port) == (HOST, HOST, 55433))
    identity = db.exec_driver_sql('SELECT current_database(), current_user, session_user, current_schema()').one()
    _require(tuple(identity) == (DB, ROLE, ROLE, 'public'))


def _verify_actor(page: Page, engine: Engine, actor: tuple[str, int]) -> None:
    email, user_id = actor
    _require(bool(re.fullmatch(r'qa-buyer-[0-9a-f]{10}@example\.test', email)))
    _require(type(user_id) is int and user_id > 0)
    url = engine.url
    _require(url.drivername == 'postgresql+psycopg' and (url.host, url.port, url.database) == (HOST, 55433, DB))
    response = page.context.request.get(f'{ORIGIN}/api/v1/me', max_redirects=0, timeout=TIMEOUT)
    _require(response.ok and response.headers.get('x-socialone-fixtures') == '1')
    user = response.json().get('user')
    _require(bool(user and (user.get('id'), user.get('role')) == (user_id, 'customer')))


def _seed(engine: Engine, actor: tuple[str, int], reference: str) -> list[int]:
    email, user_id = actor
    events = []
    with engine.begin() as db:
        _verify_target(db)
        # Mark-all is safe only on the fresh, dedicated buyer supplied by the runner.
        baseline = db.scalar(text('''SELECT id FROM public.users
            WHERE id=:uid AND email=:email AND role='customer' AND suspended=0
              AND NOT EXISTS (SELECT 1 FROM public.market_notifications WHERE user_id=:uid)
              AND NOT EXISTS (SELECT 1 FROM public.market_outbox WHERE user_id=:uid)
              AND NOT EXISTS (SELECT 1 FROM public.market_preferences WHERE user_id=:uid)
              AND NOT EXISTS (SELECT 1 FROM public.audit_log
                  WHERE actor_id=:uid AND action='notification_preferences' AND subject=CAST(:uid AS text))'''),
            {'uid': user_id, 'email': email})
        _require(baseline == user_id)
        for kind, title in NOTICE_DATA:
            # Already-processed events supply inbox examples without involving any worker or delivery channel.
            event_id = db.execute(text('''INSERT INTO public.market_outbox (kind, reference, title, user_id, processed_at)
                VALUES (:kind, :reference, :title, :uid, now()) RETURNING id'''),
                {'kind': kind, 'reference': reference, 'title': title, 'uid': user_id}).scalar_one()
            db.execute(text('INSERT INTO public.market_notifications (user_id, event_id) VALUES (:uid, :event)'),
                       {'uid': user_id, 'event': event_id})
            events.append(event_id)
    return events


def _remove_fixtures(engine: Engine, user_id: int, reference: str, events: list[int]) -> None:
    with engine.begin() as db:
        _verify_target(db)
        scope = {'uid': user_id, 'reference': reference, 'events': events}
        removed_items = db.execute(text('''DELETE FROM public.market_notifications
            WHERE user_id=:uid AND event_id=ANY(:events)'''), scope)
        removed_events = db.execute(text('''DELETE FROM public.market_outbox
            WHERE user_id=:uid AND reference=:reference AND id=ANY(:events)'''), scope)
        _require(removed_items.rowcount == removed_events.rowcount == len(events))
        db.execute(text('DELETE FROM public.market_preferences WHERE user_id=:uid'), scope)
        # Preserve the audit trail for the retired QA identity.


def _preferences_in_db(engine: Engine, user_id: int) -> tuple[bool | None, int]:
    with engine.connect() as db:
        _verify_target(db)
        row = db.execute(text('''SELECT
            (SELECT game_updates FROM public.market_preferences WHERE user_id=:uid),
            (SELECT count(*) FROM public.audit_log
               WHERE actor_id=:uid AND action='notification_preferences' AND subject=CAST(:uid AS text))'''),
            {'uid': user_id}).one()
        return row[0], row[1]


def _unread_in_db(engine: Engine, user_id: int, events: list[int]) -> set[int]:
    with engine.connect() as db:
        _verify_target(db)
        return set(db.scalars(text('''SELECT event_id FROM public.market_notifications
            WHERE user_id=:uid AND event_id=ANY(:events) AND read_at IS NULL'''),
            {'uid': user_id, 'events': events}))


def _reject_test_request(route: Route, status: int = 503) -> None:
    route.fulfill(status=status, headers={'X-SocialOne-Fixtures': '1'}, json={'error': 'QA injected response'})


def _click_for_response(page: Page, button: Locator, url: str, method: str):
    with page.expect_response(lambda reply: reply.url == url and reply.request.method == method,
                              timeout=TIMEOUT) as event:
        button.click(timeout=TIMEOUT)
    return event.value


def _expect_unread(page: Page, count: int) -> None:
    unread_label = f'ยังไม่อ่าน {count} รายการ'
    expect(page.locator('main .section-heading').get_by_text(unread_label, exact=True)).to_be_visible(timeout=TIMEOUT)
    bell = page.locator('.store-header').get_by_role('link', name='การแจ้งเตือน ' + unread_label, exact=True)
    expect(bell).to_be_visible(timeout=TIMEOUT)
    badge = bell.locator('.notification-count')
    if count:
        expect(badge).to_have_text(str(count), timeout=TIMEOUT)
    else:
        expect(badge).to_have_count(0, timeout=TIMEOUT)


def _read_success(page: Page, button: Locator, expected_unread: int) -> None:
    with page.expect_response(lambda reply: reply.url == UNREAD and reply.request.method == 'GET',
                              timeout=TIMEOUT) as refreshed:
        _require(_click_for_response(page, button, READ, 'POST').ok)
    _require(refreshed.value.ok and refreshed.value.json() == {'unread': expected_unread})
    _expect_unread(page, expected_unread)


def run(page: Page, engine: Engine, actor: tuple[str, int], folder: Path) -> dict:
    """Run against a signed-in buyer on the frozen QA client and return redacted evidence."""
    cases = {number: {'status': 'NOT_RUN'} for number in ('510', '511', '512')}
    result = {'cases': cases, 'cleanup': 'NOT_RUN'}
    stage = 'target and actor'
    reference = 'qa-inbox-' + uuid4().hex
    user_id = actor[1]
    event_ids = []
    routes = []
    requests = dict.fromkeys(('inbox', 'preference_load', 'preference_save', 'read'), 0)

    def inbox_route(route: Route) -> None:
        requests['inbox'] += 1
        route.fallback()

    def preferences_route(route: Route) -> None:
        request = route.request
        if request.method == 'GET':
            requests['preference_load'] += 1
            if requests['preference_load'] == 1:
                return _reject_test_request(route)
        elif request.method == 'POST':
            requests['preference_save'] += 1
            count = requests['preference_save']
            if request.post_data_json != {'game_updates': False} or not request.headers.get('x-csrf-token') or count > 2:
                return _reject_test_request(route, 400)
            if count == 1:
                return _reject_test_request(route)
        else:
            return _reject_test_request(route, 400)
        route.fallback()

    def read_route(route: Route) -> None:
        request = route.request
        requests['read'] += 1
        count = requests['read']
        expected = {'event_id': event_ids[0]} if count < 3 else {}
        if (request.method != 'POST' or request.post_data_json != expected
                or not request.headers.get('x-csrf-token') or count > 3):
            return _reject_test_request(route, 400)
        if count == 1:
            return _reject_test_request(route)
        route.fallback()

    try:
        _verify_actor(page, engine, actor)
        stage = 'fixture seed'
        event_ids = _seed(engine, actor, reference)
        for pattern, handler in ((INBOX_WITH_QUERY, inbox_route), (PREFERENCES, preferences_route), (READ, read_route)):
            page.route(pattern, handler)
            routes.append((pattern, handler))

        stage = '510'
        with page.expect_response(lambda reply: reply.url == PREFERENCES and reply.request.method == 'GET',
                                  timeout=TIMEOUT) as failed_load:
            landing = page.goto(PAGE_URL, wait_until='domcontentloaded', timeout=TIMEOUT)
        _require(bool(landing and landing.ok and page.url == PAGE_URL and failed_load.value.status == 503))
        main = page.locator('main')
        form = main.locator('form').filter(has=page.get_by_role('heading', name='ตั้งค่าการแจ้งเตือน', exact=True))
        retry = form.get_by_role('button', name=RETRY_LABEL, exact=True)
        choice = form.get_by_role('checkbox', name='สกินใหม่และกิจกรรมของเกมที่ติดตาม', exact=True)
        alert = form.get_by_role('alert')
        cards = main.locator('.notification-record')
        first, second = (cards.filter(has=page.get_by_role('heading', name=title, exact=True))
                         for _, title in NOTICE_DATA)
        first_read = first.get_by_role('button', name=MARK_LABEL, exact=True)
        second_read = second.get_by_role('button', name=MARK_LABEL, exact=True)
        mark_all = main.get_by_role('button', name='อ่านทั้งหมด', exact=True)
        expect(alert).to_have_text(ERROR_LABEL, timeout=TIMEOUT)
        expect(choice).to_have_count(0, timeout=TIMEOUT)
        expect(first_read).to_be_enabled(timeout=TIMEOUT)
        expect(second_read).to_be_enabled(timeout=TIMEOUT)
        _expect_unread(page, 2)
        _require(_click_for_response(page, retry, PREFERENCES, 'GET').ok)
        expect(choice).to_be_checked(timeout=TIMEOUT)
        expect(alert).to_have_count(0, timeout=TIMEOUT)
        _require(requests['preference_load'] == 2 and requests['inbox'] == 1)
        cases['510'].update(status='PASS', inbox_requests=1, preference_load_statuses=[503, 200])

        stage = '511'
        choice.uncheck(timeout=TIMEOUT)
        save = form.get_by_role('button', name='บันทึก', exact=True)
        with page.expect_response(lambda reply: reply.url == PREFERENCES and reply.request.method == 'POST',
                                  timeout=TIMEOUT) as failed_save:
            # Run the repeat click after Vue renders the pending state, before the response arrives.
            pending_disabled = save.evaluate('''async button => {
                button.click();
                await Promise.resolve();
                const disabled = button.disabled;
                button.click();
                return disabled;
            }''')
        _require(pending_disabled and failed_save.value.status == 503 and requests['preference_save'] == 1)
        expect(alert).to_have_text(ERROR_LABEL, timeout=TIMEOUT)
        expect(choice).not_to_be_checked(timeout=TIMEOUT)
        _require(_preferences_in_db(engine, user_id) == (None, 0))
        _require(_click_for_response(page, retry, PREFERENCES, 'POST').ok)
        expect(form.get_by_role('status')).to_have_text('บันทึกการตั้งค่าแล้ว', timeout=TIMEOUT)
        _require(_preferences_in_db(engine, user_id) == (False, 1))
        reloaded = page.reload(wait_until='domcontentloaded', timeout=TIMEOUT)
        _require(bool(reloaded and reloaded.ok and page.url == PAGE_URL))
        expect(choice).not_to_be_checked(timeout=TIMEOUT)
        expect(choice).to_be_visible(timeout=TIMEOUT)
        _require(requests['preference_save'] == 2)
        cases['511'].update(status='PASS', preference_save_statuses=[503, 200],
                            duplicate_blocked=True, single_changed_field=True, persisted_after_reload=True)

        stage = '512'
        _expect_unread(page, 2)
        _require(_click_for_response(page, first_read, READ, 'POST').status == 503)
        expect(main.get_by_role('alert')).to_have_text(ERROR_LABEL, timeout=TIMEOUT)
        expect(first_read).to_be_enabled(timeout=TIMEOUT)
        _expect_unread(page, 2)
        _require(_unread_in_db(engine, user_id, event_ids) == set(event_ids))
        _read_success(page, first_read, 1)
        expect(first_read).to_have_count(0, timeout=TIMEOUT)
        expect(second_read).to_be_enabled(timeout=TIMEOUT)
        _require(_unread_in_db(engine, user_id, event_ids) == {event_ids[1]})
        _read_success(page, mark_all, 0)
        expect(second_read).to_have_count(0, timeout=TIMEOUT)
        expect(mark_all).to_be_disabled(timeout=TIMEOUT)
        expect(main.get_by_role('alert')).to_have_count(0, timeout=TIMEOUT)
        _require(not _unread_in_db(engine, user_id, event_ids) and requests['read'] == 3)
        cases['512'].update(status='PASS', read_statuses=[503, 200, 200], unread_counts=[2, 2, 1, 0])

        stage = 'screenshot'
        expect(cards).to_have_count(len(NOTICE_DATA), timeout=TIMEOUT)
        expect(first).to_be_visible(timeout=TIMEOUT)
        expect(second).to_be_visible(timeout=TIMEOUT)
        shot = 'customer-notifications.png'
        main.screenshot(path=folder / shot, animations='disabled', timeout=TIMEOUT)
        result['screenshot'] = shot
    except (AssertionError, OSError, PlaywrightError, SQLAlchemyError, TypeError, ValueError) as error:
        if stage in cases:
            cases[stage]['status'] = 'FAIL'
        result['failure'] = {'stage': stage, 'type': type(error).__name__}
    finally:
        for pattern, handler in reversed(routes):
            try:
                page.unroute(pattern, handler)
            except PlaywrightError:
                result['route_cleanup'] = 'FAIL'
        if event_ids:
            try:
                _remove_fixtures(engine, user_id, reference, event_ids)
            except (AssertionError, SQLAlchemyError):
                result['cleanup'] = 'FAIL'
            else:
                result['cleanup'] = 'PASS'
    return result
