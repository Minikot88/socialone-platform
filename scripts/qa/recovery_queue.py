"""Run via stdin inside the isolated V4-09 RC3 rehearsal containers."""

import argparse
import hashlib
import json
import os
import sys
from time import monotonic, sleep
from uuid import uuid4

from celery import signals, states
from redis import Redis

BROKER = "redis://127.0.0.1:6379/0"
QUEUE = "socialone-recovery-0027"
TASK = "socialone.reconcile_wallet"
SEED = f"{QUEUE}:seed"
POSTRUN = f"{QUEUE}:postrun"
BEAT_PUBLISHED = f"{QUEUE}:beat-published"
WORKER_NODE = f"{QUEUE}@worker"
BEAT_NODE = f"{QUEUE}@beat"
WAIT_SECONDS = 45


class ProbeError(Exception):
    """A fixed, redacted probe failure reason."""


def require(condition, reason):
    if not condition:
        raise ProbeError(reason)


def check_environment():
    required = {
        "SOCIALONE_RECOVERY_PROBE": "isolated-0027",
        "SOCIALONE_HTTP_PORT": "18015",
        "SOCIALONE_REHEARSAL": "1",
        "SOCIALONE_FIXTURES": "1",
    }
    require(all(os.getenv(key) == value for key, value in required.items()), "isolation_required")
    require(os.getenv("SOCIALONE_REDIS_URL") == BROKER, "loopback_broker_required")
    disabled = (
        "SOCIAL_API_ENABLED",
        "SOCIALONE_24TERM_ENABLED",
        "SOCIALONE_24TERM_LIVE_ORDER_ENABLED",
        "SOCIALONE_24TERM_STATUS_POLL_ENABLED",
    )
    require(all(os.getenv(key, "0") in ("0", "") for key in disabled), "provider_must_be_off")
    require(not any(os.getenv(key) for key in os.environ if key.startswith("SOCIALONE_OMISE_")),
            "payment_provider_must_be_off")
    overrides = ("CELERY_BROKER_URL", "CELERY_BROKER_READ_URL", "CELERY_BROKER_WRITE_URL", "CELERY_RESULT_BACKEND")
    require(not any(os.getenv(key) for key in overrides), "celery_environment_override")

    from app.database.connection import database_url
    from app.publication import fixture_mode

    require(fixture_mode() and database_url().host == "127.0.0.1", "rehearsal_database_required")


def check_queued_seed(broker, task_id):
    queued = broker.lrange(QUEUE, 0, 1)
    require(len(queued) == 1, "expected_one_queued_task")
    headers = json.loads(queued[0])["headers"]
    require(headers.get("task") == TASK and headers.get("id") == task_id, "queued_seed_does_not_match")


def seed(app, broker):
    require(broker.dbsize() == 0, "broker_must_be_fresh")
    task_id = str(uuid4())
    require(broker.set(SEED, task_id, nx=True), "seed_already_present")
    app.tasks[TASK].apply_async(task_id=task_id, queue=QUEUE)
    check_queued_seed(broker, task_id)
    return {"seed_sha256": hashlib.sha256(task_id.encode()).hexdigest(), "queued": 1}


def worker(app, broker, task_id):
    require(not broker.exists(POSTRUN, BEAT_PUBLISHED), "pre_replay_state_required")
    check_queued_seed(broker, task_id)
    for name in tuple(app.tasks):
        if name != TASK:
            app.tasks.unregister(name)

    @signals.task_postrun.connect(weak=False, sender=app.tasks[TASK])
    def record_postrun(task_id, state, **_kwargs):
        broker.rpush(POSTRUN, json.dumps([task_id, state]))

    app.worker_main([
        "worker", "--pool=solo", "--concurrency=1", f"--queues={QUEUE}",
        f"--hostname={WORKER_NODE}", "--loglevel=INFO", "--without-gossip", "--without-mingle",
    ])


def task_outcomes(broker, seed_id):
    completions = [json.loads(item) for item in broker.lrange(POSTRUN, 0, -1)]
    require(all(state == states.SUCCESS for _, state in completions), "reconciliation_failed")
    completed_ids = [task_id for task_id, _ in completions]
    require(completed_ids.count(seed_id) <= 1, "seed_replayed_more_than_once")
    return completed_ids


def beat(app, broker, task_id):
    deadline = monotonic() + WAIT_SECONDS
    while task_outcomes(broker, task_id) != [task_id]:
        require(monotonic() < deadline, "seed_replay_not_observed_before_beat")
        sleep(0.25)
    require(not broker.exists(BEAT_PUBLISHED), "beat_publication_already_observed")

    @signals.after_task_publish.connect(weak=False, sender=TASK)
    def record_publication(headers, routing_key, **_kwargs):
        if routing_key == QUEUE:
            broker.rpush(BEAT_PUBLISHED, headers["id"])

    app.conf.beat_schedule = {
        "reconcile-isolated-qa": {"task": TASK, "schedule": 4.0, "options": {"queue": QUEUE}},
    }
    app.start([
        "beat", "--scheduler=celery.beat:Scheduler", "--loglevel=INFO", "--max-interval=1",
        "--enable-remote-control", f"--hostname={BEAT_NODE}",
    ])


def verify(app, broker, task_id):
    deadline = monotonic() + WAIT_SECONDS
    while monotonic() < deadline:
        completed_ids = task_outcomes(broker, task_id)
        if completed_ids and completed_ids[0] == task_id:
            published_ids = set(broker.lrange(BEAT_PUBLISHED, 0, -1))
            beat_ids = completed_ids[1:]
            require(len(beat_ids) == len(set(beat_ids)), "beat_task_delivered_more_than_once")
            if beat_ids and set(beat_ids) <= published_ids and task_id not in published_ids:
                replies = app.control.ping(destination=[WORKER_NODE, BEAT_NODE], timeout=2.0)
                healthy = {node for reply in replies for node, payload in reply.items() if payload == {"ok": "pong"}}
                if healthy == {WORKER_NODE, BEAT_NODE}:
                    return {
                        "seed_sha256": hashlib.sha256(task_id.encode()).hexdigest(),
                        "seed_replayed": 1,
                        "beat_tasks_completed": len(beat_ids),
                        "worker_ping": True,
                        "beat_ping": True,
                    }
        sleep(0.25)
    raise ProbeError("replay_beat_or_health_not_observed")


def run(mode):
    check_environment()

    from app.workers.celery_app import celery_app

    require(celery_app.conf.broker_url == BROKER, "broker_configuration_mismatch")
    celery_app.conf.update(
        broker_url=BROKER,
        task_default_queue=QUEUE,
        task_routes={TASK: {"queue": QUEUE}},
        task_always_eager=False,
        task_publish_retry=False,
        control_exchange=QUEUE,
        broker_connection_timeout=3,
        broker_connection_max_retries=2,
        beat_schedule={},
        result_expires=None,
    )
    with Redis.from_url(BROKER, decode_responses=True, socket_timeout=3, socket_connect_timeout=3) as broker:
        if mode == "seed":
            return seed(celery_app, broker)
        task_id = broker.get(SEED)
        require(task_id, "recovery_seed_missing")
        return {"worker": worker, "beat": beat, "verify": verify}[mode](celery_app, broker, task_id)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("seed", "worker", "beat", "verify"))
    mode = parser.parse_args().mode
    try:
        result = run(mode)
    except Exception as error:
        reason = str(error) if isinstance(error, ProbeError) else type(error).__name__
        if mode in ("seed", "verify"):
            print(json.dumps({"mode": mode, "status": "FAIL", "reason": reason}))
        else:
            print(f"{mode} probe failed ({reason})", file=sys.stderr)
        return 1
    if mode in ("seed", "verify"):
        print(json.dumps({"mode": mode, "status": "PASS", **result}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
