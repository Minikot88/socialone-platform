"""Offline QA boundary checks. All process, owner and connection results are synthetic."""
import io
import json
import os
import runpy
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from types import SimpleNamespace
from unittest.mock import Mock, patch

from scripts import native_rehearsal as native
from scripts import qa_regression as regression
from scripts import qa_runtime as runtime


class ResumePrivacy(unittest.TestCase):
    def test_native_runtime_only_forwards_windows_essentials(self):
        essential = dict.fromkeys(("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP"), "local")
        unrelated = dict.fromkeys(("TERM24_API_KEY", "HTTPS_PROXY", "SOCIALONE_DATABASE_URL",
                                   "PYTHONPATH", "QA_INIT_PRIVATE", "UNRELATED"), "synthetic")
        with patch.object(os, "environ", {**essential, **unrelated}):
            self.assertEqual(native.runtime_environment(), essential)

    def test_native_verify_refuses_libpq_overrides_before_connecting(self):
        base = "postgresql+psycopg://{}:synthetic@127.0.0.1:55433/socialone_r2_rehearsal"
        env = {"SOCIALONE_REHEARSAL": "1", "SOCIALONE_FIXTURES": "1", "SOCIALONE_HTTP_PORT": "18015",
               "SOCIALONE_DATABASE_URL": base.format("socialone_app"),
               "SOCIALONE_MIGRATION_DATABASE_URL": base.format("socialone_migrator")}
        for name in ("PGHOSTADDR", "PGSERVICE", "PGSERVICEFILE", "PGOPTIONS"):
            with self.subTest(name=name), patch.object(os, "environ", {**env, name: "synthetic"}), \
                    patch.object(native, "admin", side_effect=AssertionError("unexpected connection")) as admin:
                with self.assertRaises(RuntimeError):
                    native.run("verify")
                admin.assert_not_called()

    def test_native_cli_reports_error_class_only(self):
        from app.database import connection

        console = io.StringIO()
        with patch.object(os, "environ", {}), patch.object(sys, "argv", [native.__file__, "verify"]), \
                patch.object(connection, "database_url", side_effect=RuntimeError("synthetic-detail")) as resolve, \
                patch.object(native.psycopg, "connect", side_effect=AssertionError("unexpected connection")), \
                redirect_stdout(console), redirect_stderr(console), self.assertRaises(SystemExit) as exit_info:
            runpy.run_path(native.__file__, run_name="__main__")
        resolve.assert_called_once()
        message = console.getvalue() + str(exit_info.exception.code)
        self.assertNotIn("synthetic-detail", message)
        self.assertIn("RuntimeError", message)

    def test_native_failure_never_reports_child_output(self):
        result = SimpleNamespace(returncode=1, stdout=b"synthetic-output", stderr=b"synthetic-error")
        console = io.StringIO()
        with patch.object(native.subprocess, "run", return_value=result) as run, \
                redirect_stdout(console), redirect_stderr(console), self.assertRaises(RuntimeError) as error:
            native.checked(["mock-migration"])
        for channel in ("stdout", "stderr"):
            self.assertIn(run.call_args.kwargs[channel], (native.subprocess.PIPE, native.subprocess.DEVNULL))
        self.assertNotIn("synthetic", console.getvalue() + str(error.exception))

    def test_stop_refuses_owner_change_between_identity_and_ready(self):
        owner = {"instance": "a" * 32, "pid": 100}
        replacement = {"instance": "b" * 32, "pid": 101}
        proof = {**runtime.EXPECTED, **owner, "http_port": 18015}
        ready = {"application": "SocialOne", "status": "ok", "database": "postgresql",
                 "fixtures": True, "mode": "mock"}
        responses = [Mock(status_code=200, headers={"X-SocialOne-Fixtures": "1"}, json=Mock(return_value=body))
                     for body in (proof, ready)]
        console = io.StringIO()
        with patch.object(runtime, "read_owner", side_effect=[owner, replacement]) as read, \
                patch.object(runtime.httpx, "get", side_effect=responses) as get, \
                patch.object(runtime, "stop_marker") as marker, redirect_stdout(console):
            self.assertEqual(runtime.main(["stop"]), 1)
        self.assertEqual(json.loads(console.getvalue()), {"error": "qa_stop_failed"})
        self.assertEqual(read.call_count, 2)
        marker.assert_not_called()
        self.assertEqual([call.args[0] for call in get.call_args_list],
                         ["http://127.0.0.1:18015/api/v1/qa/identity", "http://127.0.0.1:18015/api/v1/ready"])
        for call in get.call_args_list:
            self.assertIs(call.kwargs["trust_env"], False)
            self.assertIs(call.kwargs["follow_redirects"], False)

    def test_migrator_requires_loopback_peer_and_matching_session_role(self):
        from app.database import connection

        migrator = "socialone_migrator"
        for address, session in [("192.0.2.1", migrator), ("127.0.0.1", "socialone_app"), ("127.0.0.1", migrator)]:
            with self.subTest(address=address, session=session), patch.object(connection, "build_engine") as build:
                engine = build.return_value
                conn = engine.connect.return_value.__enter__.return_value
                conn.connection.driver_connection.info = SimpleNamespace(
                    host="127.0.0.1", hostaddr=address, port=55433)
                conn.exec_driver_sql.return_value.one.return_value = (regression.DB, migrator, session)
                if (address, session) == ("127.0.0.1", migrator):
                    regression.verify_migrator()
                else:
                    with self.assertRaises(RuntimeError):
                        regression.verify_migrator()
                build.assert_called_once_with("SOCIALONE_MIGRATION_DATABASE_URL")
                engine.dispose.assert_called_once_with()
                if address != "127.0.0.1":
                    conn.exec_driver_sql.assert_not_called()
                else:
                    self.assertEqual(conn.exec_driver_sql.call_args_list[0].args, ("SET TRANSACTION READ ONLY",))
