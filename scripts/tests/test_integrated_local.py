"""Offline regression checks for the local cutover controller."""

import importlib.util
import os
import stat
from pathlib import Path
from tempfile import TemporaryDirectory
from traceback import TracebackException
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import DEFAULT, call, patch

SCRIPT = Path(__file__).resolve().parents[1] / "integrated_local.py"
SPEC = importlib.util.spec_from_file_location("integrated_local", SCRIPT)
integration = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(integration)


class AuthLimiterComposeTests(TestCase):
    source_variable = "SOCIALONE_RATE_LIMIT_KEY_SOURCE"
    overlay = ("-f", "compose.auth-rate-limits-local.yaml")

    def setUp(self):
        temp = self.enterContext(TemporaryDirectory())
        # Empty file for metadata checks only, with no credential contents.
        self.source = Path(temp) / "synthetic-fixture.txt"
        self.source.touch()
        self.docker = self.enterContext(patch.object(integration, "docker"))
        self.env = self.enterContext(
            patch.dict(os.environ, {self.source_variable: str(self.source)})
        )
        self.addCleanup(setattr, integration, "use_refresh", integration.use_refresh)
        for name in ("read_bytes", "read_text", "open"):
            self.enterContext(patch.object(Path, name, side_effect=AssertionError("Unexpected file read")))

    def test_backend_overlay_follows_release_and_refresh_layers(self):
        for new, refreshed in ((False, False), (True, False), (True, True)):
            with self.subTest(new=new, refreshed=refreshed):
                integration.use_refresh = refreshed
                integration.start_services(new, "backend", "renderer")
                expected = list(integration.BASE_ARGS)
                if new:
                    expected += integration.SWITCH
                if refreshed:
                    expected += integration.UPDATE
                expected += self.overlay
                actual = self.docker.call_args.args
                self.assertEqual(actual[:len(expected)], tuple(expected))
                self.assertEqual(actual[len(expected)], "up")
                self.assertEqual(actual[-2:], ("backend", "renderer"))
                self.assertNotIn(str(self.source), " ".join(actual))
                self.assertEqual(os.environ[self.source_variable], str(self.source))

    def test_no_source_leaves_only_existing_overlays(self):
        self.env.pop(self.source_variable)
        integration.use_refresh = True
        integration.start_services(True, "backend", "renderer")
        expected = (*integration.BASE_ARGS, *integration.SWITCH, *integration.UPDATE)
        actual = self.docker.call_args.args
        self.assertEqual(actual[:len(expected) + 1], (*expected, "up"))
        self.assertNotIn(self.overlay[1], actual)

    def test_config_stop_and_other_services_ignore_key_source(self):
        self.env[self.source_variable] = "relative-missing-fixture"
        integration.compose(True, "config", "--quiet")
        integration.compose(True, "stop", "backend")
        integration.start_services(True, "postgres", "nginx")
        for record in self.docker.call_args_list:
            self.assertNotIn(self.overlay[1], record.args)

    def test_malformed_and_missing_sources_are_rejected_without_path_disclosure(self):
        fixtures = (
            "private-relative-fixture",
            str(self.source.parent / "missing-private-fixture"),
            str(self.source.parent),
            str(self.source) + ":alternate-stream",
            r"\\invalid-fixture\share\key",
        )
        for source in fixtures:
            with self.subTest(source=source):
                self.env[self.source_variable] = source
                with self.assertRaisesRegex(RuntimeError, "auth rate limit key") as error:
                    integration.start_services(True, "backend")
                self.assertNotIn(source, str(error.exception))
        self.docker.assert_not_called()

    def test_symbolic_link_and_parent_reparse_point_are_rejected(self):
        lstat = Path.lstat
        fake_entries = (
            (self.source, stat.S_IFLNK, 0),
            (self.source.parent, stat.S_IFDIR, stat.FILE_ATTRIBUTE_REPARSE_POINT),
        )
        for path, mode, attrs in fake_entries:
            def inspect(candidate, target=path, kind=mode, attributes=attrs):
                if candidate == target:
                    return SimpleNamespace(st_mode=kind, st_file_attributes=attributes)
                return lstat(candidate)

            with self.subTest(mode=mode, attrs=attrs), patch.object(Path, "lstat", inspect):
                with self.assertRaisesRegex(RuntimeError, "auth rate limit key") as error:
                    integration.start_services(True, "backend")
                self.assertNotIn(str(self.source), str(error.exception))
        self.docker.assert_not_called()

    def test_filesystem_failure_redacts_path_and_cause_from_traceback(self):
        fixture_detail = "synthetic private filesystem detail"
        with (
            patch.object(Path, "lstat", side_effect=PermissionError(fixture_detail, str(self.source))),
            self.assertRaisesRegex(RuntimeError, "auth rate limit key") as error,
        ):
            integration.start_services(True, "backend")
        rendered = "".join(TracebackException.from_exception(error.exception).format())
        self.assertNotIn(str(self.source), rendered)
        self.assertNotIn(fixture_detail, rendered)
        self.docker.assert_not_called()

    def test_bad_source_stops_activation_before_release_or_storage_checks(self):
        self.env[self.source_variable] = "private-relative-fixture"
        for activate, prerequisite in ((integration.switch, "release_ready"), (integration.refresh, "verify_refresh")):
            with self.subTest(activate=activate.__name__), patch.object(integration, prerequisite) as check:
                check.side_effect = AssertionError("Unexpected prerequisite call")
                with self.assertRaisesRegex(RuntimeError, "auth rate limit key"):
                    activate(True)
                check.assert_not_called()
        self.docker.assert_not_called()


class RecoveryTests(TestCase):
    def setUp(self):
        self.proof = {
            "source": "original-fingerprint",
            "staged": "staged-fingerprint",
            "original": {"revision": integration.START},
            "after": {"revision": integration.TARGET},
        }
        boundaries = (
            "compose",
            "docker",
            "fingerprint",
            "inspect",
            "log",
            "mount",
            "release_ready",
            "select_storage",
            "sql",
            "start_services",
            "state",
            "verify_queue",
            "verify_services",
            "wait_http",
        )
        controller = patch.multiple(integration, **dict.fromkeys(boundaries, DEFAULT))
        self.mocks = self.enterContext(controller)
        self.mocks["docker"].side_effect = AssertionError("Unexpected Docker operation")
        self.mocks["inspect"].side_effect = AssertionError(
            "Unexpected service inspection"
        )
        self.mocks["release_ready"].return_value = self.proof
        self.mocks["mount"].return_value = integration.NEW
        self.mocks["state"].side_effect = lambda _, revision: {"revision": revision}
        self.mocks["fingerprint"].return_value = self.proof["staged"]
        self.mocks["sql"].return_value = "0"

    def test_recovers_when_candidate_services_are_unavailable(self):
        def verify(new):
            self.assertFalse(new, "Recovery must tolerate a stopped candidate nginx")
            return self.proof["original"]

        self.mocks["verify_services"].side_effect = verify

        integration.switch(False)

        self.mocks["select_storage"].assert_called_once_with(False, self.proof)
        self.mocks["verify_services"].assert_called_once_with(False)
        self.assertEqual(
            self.mocks["start_services"].call_args_list,
            [call(False, "worker"), call(False, "nginx"), call(False, "scheduler")],
        )

    def test_refuses_recovery_when_staged_storage_has_changed(self):
        self.mocks["fingerprint"].return_value = "new-data-fingerprint"

        with self.assertRaisesRegex(RuntimeError, "New writes: retain active data"):
            integration.switch(False)

        self.mocks["compose"].assert_not_called()
        self.mocks["select_storage"].assert_not_called()

    def test_refuses_recovery_when_write_arrives_before_boundary(self):
        self.mocks["fingerprint"].side_effect = [
            self.proof["staged"],
            "new-fingerprint",
        ]

        with self.assertRaisesRegex(RuntimeError, "New writes detected at boundary"):
            integration.switch(False)

        self.mocks["select_storage"].assert_not_called()
        self.mocks["start_services"].assert_called_once_with(
            True, *integration.SERVICES
        )

    def test_refuses_recovery_when_queue_is_nonempty_at_boundary(self):
        self.mocks["verify_queue"].side_effect = RuntimeError(
            "Queued or unacknowledged work"
        )

        with self.assertRaisesRegex(RuntimeError, "Queued or unacknowledged work"):
            integration.switch(False)

        self.mocks["select_storage"].assert_not_called()
        self.mocks["start_services"].assert_called_once_with(
            True, *integration.SERVICES
        )

    def test_listener_start_failure_preserves_selected_storage(self):
        def select(new, _):
            self.assertFalse(new)
            self.mocks["mount"].return_value = integration.OLD

        def start(new, *services):
            self.assertFalse(new)
            if services == ("nginx",):
                raise RuntimeError("Listener unavailable")

        self.mocks["select_storage"].side_effect = select
        self.mocks["start_services"].side_effect = start

        with self.assertRaisesRegex(RuntimeError, "Listener unavailable"):
            integration.switch(False)

        self.mocks["select_storage"].assert_called_once_with(False, self.proof)
        self.mocks["log"].assert_called_with(
            "inspect_before_recovery", volume=integration.OLD
        )


class QueueTests(TestCase):
    def test_only_explicit_empty_result_allows_cutover(self):
        with patch.object(integration, "docker") as docker:
            for result in ("1", "0", "-1", "unexpected"):
                with self.subTest(result=result):
                    docker.return_value = result
                    if result == "1":
                        integration.verify_queue()
                    else:
                        with self.assertRaisesRegex(
                            RuntimeError, "Queued or unacknowledged work"
                        ):
                            integration.verify_queue()

            *command, script, key_count = docker.call_args.args
            self.assertEqual(
                command, ["exec", "socialone-v4-redis-1", "redis-cli", "EVAL_RO"]
            )
            self.assertEqual(key_count, "0")
            self.assertIn("'MATCH','celery*'", script)
            self.assertIn("'LLEN',k", script)
            self.assertIn("'EXISTS','unacked','unacked_index'", script)
