"""Offline regressions for the V4 recovery probes' isolation guards."""

import io
import json
import os
import sys
import unittest
from contextlib import redirect_stdout
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import httpx
import recovery_journey
import recovery_queue

from backend.app import publication
from backend.app.database import connection

PROBE_ENV = {"SOCIALONE_RECOVERY_PROBE": "isolated-0027"}
BROKER_URL = "redis://127.0.0.1:6379/0"
QA_DB_URL = "postgresql+psycopg://socialone_app:synthetic@127.0.0.1:55433/socialone_r2_rehearsal"
QUEUE_ENV = {
    **PROBE_ENV,
    "SOCIALONE_HTTP_PORT": "18015",
    "SOCIALONE_REHEARSAL": "1",
    "SOCIALONE_FIXTURES": "1",
    "SOCIALONE_REDIS_URL": BROKER_URL,
    "SOCIALONE_DATABASE_URL": QA_DB_URL,
}
READY = {"application": "SocialOne", "status": "ok", "database": "postgresql", "fixtures": True}
FIXTURE_HEADER = {"X-SocialOne-Fixtures": "1"}


class JourneyGuardTests(unittest.TestCase):
    def mock_client(self, handler):
        client_class = httpx.Client
        with patch.object(
            recovery_journey.httpx,
            "Client",
            side_effect=lambda **kwargs: client_class(transport=httpx.MockTransport(handler), **kwargs),
        ):
            return recovery_journey.new_client()

    def test_main_stops_before_opening_a_client_without_probe_opt_in(self):
        for env in ({}, {"SOCIALONE_RECOVERY_PROBE": "unexpected"}):
            with self.subTest(env=env), patch.dict(os.environ, env, clear=True), patch.object(
                recovery_journey, "new_client"
            ) as new_client, redirect_stdout(io.StringIO()) as output:
                self.assertEqual(recovery_journey.main(), 1)
                self.assertEqual(json.loads(output.getvalue())["status"], "BLOCKED")
                new_client.assert_not_called()

    def test_post_stops_before_any_http_without_probe_opt_in(self):
        def unexpected_request(request):
            self.fail(f"HTTP request without opt-in: {request.method} {request.url}")

        with patch.dict(os.environ, {}, clear=True), self.mock_client(unexpected_request) as client:
            with self.assertRaises(recovery_journey.CheckFailed):
                recovery_journey.post(client, "profile", {"name": "QA synthetic"})

    def test_post_rejects_unverified_readiness_without_sending_a_write(self):
        cases = (
            ("unready status code", 503, FIXTURE_HEADER, READY),
            ("missing fixture header", 200, {}, READY),
            ("wrong fixture header", 200, {"X-SocialOne-Fixtures": "0"}, READY),
            ("malformed readiness", 200, FIXTURE_HEADER, [READY]),
            ("non-SocialOne app", 200, FIXTURE_HEADER, {**READY, "application": "other"}),
            ("degraded status", 200, FIXTURE_HEADER, {**READY, "status": "degraded"}),
            ("wrong database", 200, FIXTURE_HEADER, {**READY, "database": "sqlite"}),
            ("fixtures disabled", 200, FIXTURE_HEADER, {**READY, "fixtures": False}),
            ("nonboolean fixtures", 200, FIXTURE_HEADER, {**READY, "fixtures": 1}),
            ("storefront redirect", 307, {**FIXTURE_HEADER, "Location": "http://127.0.0.1:8000/"}, READY),
        )
        for case, status, headers, body in cases:
            requests = []

            def handle(request):
                requests.append((request.method, str(request.url), request.headers["Host"], request.headers["Origin"]))
                return httpx.Response(status, headers=headers, json=body)

            with (
                self.subTest(case=case),
                patch.dict(os.environ, PROBE_ENV, clear=True),
                self.mock_client(handle) as client,
            ):
                with self.assertRaises(recovery_journey.CheckFailed):
                    recovery_journey.post(client, "profile", {"name": "QA synthetic"})
                self.assertEqual(requests, [
                    ("GET", "http://nginx:8080/api/v1/ready", "127.0.0.1:18015", "http://127.0.0.1:18015"),
                ])

    def test_post_checks_readiness_again_before_each_write(self):
        requests = []
        responses = iter((
            httpx.Response(200, headers=FIXTURE_HEADER, json=READY),
            httpx.Response(200, headers=FIXTURE_HEADER, json={"ok": True}),
            httpx.Response(200, json={**READY, "fixtures": False}),
        ))

        def handle(request):
            requests.append((request.method, str(request.url)))
            return next(responses)

        with patch.dict(os.environ, PROBE_ENV, clear=True), self.mock_client(handle) as client:
            self.assertEqual(recovery_journey.post(client, "profile", {"name": "QA synthetic"}), {"ok": True})
            with self.assertRaises(recovery_journey.CheckFailed):
                recovery_journey.post(client, "logout", {})
        self.assertEqual(requests, [
            ("GET", "http://nginx:8080/api/v1/ready"),
            ("POST", "http://nginx:8080/api/v1/profile"),
            ("GET", "http://nginx:8080/api/v1/ready"),
        ])


class QueueGuardTests(unittest.TestCase):
    def setUp(self):
        self.celery_app = MagicMock()
        self.celery_app.conf.broker_url = BROKER_URL
        self.redis_factory = self.enterContext(patch.object(recovery_queue.Redis, "from_url"))
        self.enterContext(patch.dict(sys.modules, {
            "app.database.connection": connection,
            "app.publication": publication,
            "app.workers.celery_app": SimpleNamespace(celery_app=self.celery_app),
        }))

    def assert_queue_blocked(self, env, reason, mode="seed"):
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaisesRegex(recovery_queue.ProbeError, f"^{reason}$"):
                recovery_queue.run(mode)
        self.redis_factory.assert_not_called()
        self.assertEqual(self.celery_app.mock_calls, [])

    def test_all_modes_stop_before_redis_or_celery_without_isolation(self):
        wrong_values = {
            "SOCIALONE_RECOVERY_PROBE": "unexpected",
            "SOCIALONE_HTTP_PORT": "8000",
            "SOCIALONE_REHEARSAL": "0",
            "SOCIALONE_FIXTURES": "0",
        }
        for mode in ("seed", "worker", "beat", "verify"):
            for flag, value in wrong_values.items():
                with self.subTest(mode=mode, flag=flag, invalid_value=value):
                    self.assert_queue_blocked({**QUEUE_ENV, flag: value}, "isolation_required", mode)

    def test_wrong_brokers_are_rejected_before_redis_or_celery(self):
        for broker_url in ("redis://redis:6379/0", "redis://127.0.0.1:6380/0", "redis://127.0.0.1:6379/1"):
            with self.subTest(broker_url=broker_url):
                self.assert_queue_blocked({**QUEUE_ENV, "SOCIALONE_REDIS_URL": broker_url}, "loopback_broker_required")

    def test_missing_broker_url_is_rejected_instead_of_using_a_default(self):
        env = QUEUE_ENV.copy()
        del env["SOCIALONE_REDIS_URL"]
        self.assert_queue_blocked(env, "loopback_broker_required")

    def test_wrong_effective_celery_broker_is_rejected_even_with_valid_environment(self):
        self.celery_app.conf.broker_url = "redis://redis:6379/0"
        self.assert_queue_blocked(QUEUE_ENV, "broker_configuration_mismatch")

    def test_celery_routing_and_backend_overrides_are_rejected(self):
        for flag in ("CELERY_BROKER_URL", "CELERY_BROKER_READ_URL", "CELERY_BROKER_WRITE_URL", "CELERY_RESULT_BACKEND"):
            with self.subTest(flag=flag):
                self.assert_queue_blocked({**QUEUE_ENV, flag: BROKER_URL}, "celery_environment_override")

    def test_provider_flags_are_rejected_before_redis_or_celery(self):
        for flag in (
            "SOCIAL_API_ENABLED", "SOCIALONE_24TERM_ENABLED", "SOCIALONE_24TERM_LIVE_ORDER_ENABLED",
            "SOCIALONE_24TERM_STATUS_POLL_ENABLED",
        ):
            with self.subTest(flag=flag):
                self.assert_queue_blocked({**QUEUE_ENV, flag: "1"}, "provider_must_be_off")
        self.assert_queue_blocked({**QUEUE_ENV, "SOCIALONE_OMISE_ENABLED": "1"}, "payment_provider_must_be_off")

    def test_wrong_database_targets_are_rejected_before_redis_or_celery(self):
        for db_url in (
            "postgresql+psycopg://socialone_app:synthetic@postgres:5432/socialone_db",
            QA_DB_URL.replace(":55433/", ":5432/"),
            QA_DB_URL.replace("socialone_r2_rehearsal", "socialone_db"),
            QA_DB_URL.replace("@127.0.0.1:", "@localhost:"),
        ):
            with self.subTest(db_url=db_url):
                self.assert_queue_blocked({**QUEUE_ENV, "SOCIALONE_DATABASE_URL": db_url}, "rehearsal_database_required")

    def test_seed_uses_only_loopback_and_stops_without_writes_on_nonempty_broker(self):
        broker = self.redis_factory.return_value.__enter__.return_value
        broker.dbsize.return_value = 1
        with patch.dict(os.environ, QUEUE_ENV, clear=True):
            with self.assertRaisesRegex(recovery_queue.ProbeError, "^broker_must_be_fresh$"):
                recovery_queue.run("seed")
        self.redis_factory.assert_called_once_with(
            BROKER_URL, decode_responses=True, socket_timeout=3, socket_connect_timeout=3,
        )
        self.assertEqual(self.celery_app.conf.update.call_args.kwargs["broker_url"], BROKER_URL)
        broker.set.assert_not_called()
        self.celery_app.tasks.__getitem__.assert_not_called()


if __name__ == "__main__":
    unittest.main()
