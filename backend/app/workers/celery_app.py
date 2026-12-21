"""Periodic read-only provider work and wallet reconciliation."""
import os
import time
from collections.abc import Iterator
from contextlib import contextmanager
from types import SimpleNamespace

import provider_sync
from celery import Celery
from sqlalchemy import text

import game_topup
import server as legacy
import term24
from app.database.connection import build_engine
from app.database.legacy_contract import DomainConnection
from app.providers import social_sync
from app.workers.game_content import register_tasks
from app.workers.marketplace import deliver_notifications

broker = os.environ.get("SOCIALONE_REDIS_URL", "redis://redis:6379/0")
social_sync_seconds = social_sync.sync_interval_seconds()
celery_app = Celery("socialone", broker=broker)
celery_app.conf.update(
    accept_content=["json"],
    task_serializer="json",
    task_ignore_result=True,
    task_soft_time_limit=45,
    task_time_limit=55,
    worker_prefetch_multiplier=1,
    broker_connection_retry_on_startup=True,
    beat_schedule={
        "sync-read-only-catalog": {"task": "socialone.sync_catalog", "schedule": 300},
        "sync-social-read-only": {"task": "socialone.sync_social", "schedule": social_sync_seconds,
                                  "kwargs": {"origin": "scheduled"}},
        "admin-24term-schedule": {"task": "socialone.admin_provider_schedules", "schedule": 60, "args": ("24term",)},
        "admin-24social-schedule": {"task": "socialone.admin_provider_schedules", "schedule": 60, "args": ("24social",)},
        "market-notifications": {"task": "socialone.market_notifications", "schedule": 15},
        "expire-local-stock-holds": {"task": "socialone.expire_reservations", "schedule": 30},
        "expire-auth-records": {"task": "socialone.expire_auth_records", "schedule": 300},
        "reconcile-test-wallet": {"task": "socialone.reconcile_wallet", "schedule": 300},
    },
)
if term24.status_poll_opted_in():
    celery_app.conf.beat_schedule['poll-authorized-existing-orders'] = {
        'task': 'socialone.poll_existing', 'schedule': 30,
    }


@contextmanager
def domain() -> Iterator[SimpleNamespace]:
    os.environ["SOCIALONE_V4_HTTPX"] = "1"
    engine = build_engine()

    @contextmanager
    def connect():
        with engine.connect() as connection:
            yield DomainConnection(connection)
            connection.commit()

    try:
        yield SimpleNamespace(
            db=connect, socialone=legacy.socialone, ApiError=legacy.ApiError,
            integer=legacy.integer, string=legacy.string, rows=legacy.rows,
        )
    finally:
        engine.dispose()


@celery_app.task(name="socialone.poll_existing")
def poll_existing() -> None:
    if not term24.status_poll_opted_in():
        return
    with domain() as api:
        game_topup.poll_once(api, int(time.time()))


@celery_app.task(name="socialone.sync_catalog", bind=True, max_retries=12, soft_time_limit=600, time_limit=660)
def sync_catalog(task, force: bool = False) -> None:
    interval = game_topup.sync_interval()
    if not force and (not interval or not term24.enabled()):
        return
    with domain() as api, api.db() as db:
        if not provider_sync.catalog_sync_available(db, '24term'):
            if force:
                if task.request.retries < task.max_retries:
                    raise task.retry(countdown=60)
                game_topup.record_sync(db, 'sync', 'SYNC_IN_PROGRESS', time.monotonic())
                db.commit()
                raise RuntimeError('24term manual sync remained busy')
            return
        if force:
            game_topup.process_provider(db, 'sync')
            return
        if db.execute("SELECT 1 FROM admin_provider_schedules WHERE provider='24term'").fetchone():
            return
        if db.execute("""SELECT 1 FROM game_sync_log WHERE action IN ('sync','scheduled-sync')
            AND created>datetime('now',?) LIMIT 1""", (f'-{interval} minutes',)).fetchone():
            return
        run_term_snapshot(db)


def run_term_snapshot(db):
    try:
        game_topup.process_provider(db, 'scheduled-sync')
    except term24.ProviderError as error:
        if error.code == 'SYNC_IN_PROGRESS':
            return 'busy'
        return 'read_failed'
    try:
        game_topup.process_provider(db, 'balance')
    except term24.ProviderError:
        # Balance has its own durable receipt. An unavailable balance does not
        # invalidate an already committed catalog snapshot.
        pass
    return 'ok'


@celery_app.task(name="socialone.reconcile_wallet")
def reconcile_wallet() -> None:
    engine = build_engine()
    try:
        with engine.connect() as connection:
            differences, wallets = connection.execute(text("""
                SELECT count(*),count(*) FILTER (WHERE issue='wallet_balance') FROM financial_differences
            """)).one()
        if differences:
            raise RuntimeError(f"{differences} financial ledger differences ({wallets} inconsistent test wallets)")
    finally:
        engine.dispose()


@celery_app.task(name='socialone.sync_social', bind=True, max_retries=4, soft_time_limit=90, time_limit=100)
def sync_social_catalog(task, origin='manual'):
    configured = legacy.provider_enabled()
    if not configured and origin == 'scheduled':
        return
    with domain() as api, api.db() as db:
        if not configured:
            social_sync.record_failure(db, origin, 503)
            raise RuntimeError('24Social read-only worker is unconfigured')
        if origin == 'scheduled':
            if not legacy.socialone.provider_allowed(db) or not provider_sync.catalog_sync_available(db, '24social'):
                return
            if db.execute("SELECT 1 FROM admin_provider_schedules WHERE provider='24social'").fetchone():
                return
            # The durable receipt also spaces attempts after an upstream failure.
            if db.execute("""SELECT 1 FROM provider_sync_log WHERE action='services'
                AND created>to_timestamp(?) LIMIT 1""", (time.time() - social_sync_seconds,)).fetchone():
                return
        try:
            return run_social_snapshot(db, origin)
        except legacy.ApiError as error:
            if error.code == 409:
                if origin == 'scheduled':
                    return None
                if task.request.retries < task.max_retries:
                    raise task.retry(countdown=30) from None
                social_sync.record_failure(db, origin, 409)
            raise RuntimeError('24Social read-only sync failed') from None


def run_social_snapshot(db, origin):
    try:
        return social_sync.sync_social(db, origin=origin)
    except legacy.ApiError as error:
        db.rollback()
        if error.code != 409:
            social_sync.record_failure(db, origin, error.code)
        raise


def read_provider_snapshot(provider):
    with domain() as api, api.db() as db:
        if provider == '24term':
            if not term24.enabled():
                return 'unconfigured'
            return run_term_snapshot(db)
        else:
            if not legacy.provider_enabled() or not legacy.socialone.provider_allowed(db):
                return 'unconfigured'
            try:
                run_social_snapshot(db, 'admin_schedule')
            except legacy.ApiError as error:
                return 'busy' if error.code == 409 else 'read_failed'
    return 'ok'


@celery_app.task(name='socialone.admin_provider_schedules', soft_time_limit=650, time_limit=700)
def admin_provider_schedules(provider):
    if provider not in ('24term', '24social'):
        return
    engine = build_engine()
    try:
        with engine.begin() as db:
            due = db.scalar(text("""SELECT 1 FROM admin_provider_schedules
                WHERE provider=:provider AND enabled AND next_run_at<=now() FOR UPDATE SKIP LOCKED"""),
                {'provider': provider})
            if not due:
                return
            try:
                outcome = read_provider_snapshot(provider)
            except (legacy.ApiError, term24.ProviderError):
                outcome = 'read_failed'
            db.execute(text("""UPDATE admin_provider_schedules SET last_attempt_at=clock_timestamp(),
                next_run_at=clock_timestamp()+make_interval(mins=>CASE WHEN :outcome='busy'
                    THEN 1 ELSE interval_minutes END),last_outcome=:outcome
                WHERE provider=:provider"""), {'provider': provider, 'outcome': outcome})
    finally:
        engine.dispose()


@celery_app.task(name="socialone.market_notifications", acks_late=True, reject_on_worker_lost=True)
def market_notifications() -> None:
    engine = build_engine()
    try:
        with engine.begin() as connection:
            deliver_notifications(connection)
    finally:
        engine.dispose()


@celery_app.task(name='socialone.expire_reservations')
def expire_reservations():
    engine = build_engine()
    try:
        with engine.begin() as db:
            expired = db.scalars(text("""SELECT user_id FROM financial_wallet_reservations
                WHERE resolved_at IS NULL AND expires_at<=now() ORDER BY user_id""")).all()
            for uid in expired:
                db.execute(text("SELECT financial_resolve_wallet(:uid,'expire',NULL)"), {'uid': uid})
            db.execute(text('DELETE FROM shop_reservations WHERE expires_at<=now()'))
    finally:
        engine.dispose()


@celery_app.task(name="socialone.expire_auth_records", acks_late=True, reject_on_worker_lost=True)
def expire_auth_records():
    """Boundedly remove expired authentication sessions and password reset tokens."""
    engine = build_engine()
    try:
        with engine.begin() as db:
            sessions = db.execute(text("""WITH expired AS (
                SELECT token FROM sessions
                WHERE expires <= extract(epoch FROM clock_timestamp())::bigint
                ORDER BY expires, token
                LIMIT 500 FOR UPDATE SKIP LOCKED
            )
            DELETE FROM sessions AS s USING expired
            WHERE s.token=expired.token""")).rowcount
            recovery = db.execute(text("""WITH expired AS (
                SELECT user_id FROM customer_password_resets
                WHERE expires_at <= clock_timestamp()
                ORDER BY expires_at, user_id
                LIMIT 500 FOR UPDATE SKIP LOCKED
            )
            DELETE FROM customer_password_resets AS resets USING expired
            WHERE resets.user_id=expired.user_id""")).rowcount
        return {"sessions": sessions, "password_resets": recovery}
    finally:
        engine.dispose()


register_tasks(celery_app)
