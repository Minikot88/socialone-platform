"""An application-only update must never switch PostgreSQL storage."""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import DEFAULT, patch

spec = spec_from_file_location(
    "integration", Path(__file__).parents[1] / "integrated_local.py"
)
app = module_from_spec(spec)
spec.loader.exec_module(app)


class ApplicationOnlyTests(TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        app.CURRENT = Path(directory.name) / "selected.json"
        app.use_application(False)
        names = [
            "verify_refresh",
            "verify_services",
            "mount",
            "state",
            "compose",
            "start_services",
            "internal_probe",
            "fingerprint",
            "verify_queue",
            "wait_http",
            "digest",
            "read",
            "log",
            "select_storage",
        ]
        self.mocks = self.enterContext(
            patch.multiple(app, **dict.fromkeys(names, DEFAULT))
        )
        self.mocks["mount"].return_value = app.NEW
        self.mocks["state"].return_value = {"differences": 0}
        self.mocks["digest"].return_value = "review"
        self.mocks["read"].return_value = {"images": {}}
        self.mocks["fingerprint"].return_value = "same"

    def test_update_and_reverse_keep_current_data(self):
        app.refresh(True)
        self.assertTrue(app.CURRENT.exists())
        with patch.object(app, "AUDIT", app.CURRENT.parent):
            app.refresh(False)
        self.assertFalse(app.CURRENT.exists())
        self.mocks["select_storage"].assert_not_called()
        self.assertFalse(app.use_refresh)

    def test_stale_review_blocks_stop(self):
        self.mocks["verify_refresh"].side_effect = RuntimeError("drift")
        with self.assertRaisesRegex(RuntimeError, "drift"):
            app.refresh(True)
        self.mocks["compose"].assert_not_called()

    def test_failed_new_listener_recovers_app_only(self):
        self.mocks["wait_http"].side_effect = [RuntimeError("listener"), 18]
        with self.assertRaisesRegex(RuntimeError, "listener"):
            app.refresh(True)
        self.assertFalse(app.use_refresh)
        self.assertFalse(app.CURRENT.exists())
        self.mocks["select_storage"].assert_not_called()
        self.assertEqual(self.mocks["internal_probe"].call_count, 2)

    def test_refuse_unexpected_database(self):
        self.mocks["mount"].return_value = app.OLD
        with self.assertRaisesRegex(RuntimeError, "Wrong Main storage"):
            app.refresh(True)
        self.mocks["compose"].assert_not_called()

    def test_interrupted_update_without_current_can_revert(self):
        pending = app.CURRENT.with_suffix(".pending")
        pending.write_text("review", encoding="ascii")
        app.refresh(False)
        self.assertFalse(app.use_refresh)
        self.assertFalse(pending.exists())
        self.mocks["select_storage"].assert_not_called()
        self.mocks["internal_probe"].assert_called_once_with(True)

    def test_app_verdict_cannot_unlock_storage(self):
        with patch.object(
            app,
            "read",
            side_effect=[
                {"candidate": app.APP, "volume": app.NEW, "old": app.OLD},
                RuntimeError("stop"),
            ],
        ) as read:
            with self.assertRaisesRegex(RuntimeError, "stop"):
                app.switch(False)
            self.assertEqual(read.call_args.args[0].name, "cutover-verdict.json")
            self.mocks["compose"].assert_not_called()

    def test_mismatched_pending_review_stops_before_shutdown(self):
        app.CURRENT.with_suffix(".pending").write_text("other", encoding="ascii")
        with self.assertRaisesRegex(RuntimeError, "Interrupted"):
            app.refresh(False)
        self.mocks["compose"].assert_not_called()
