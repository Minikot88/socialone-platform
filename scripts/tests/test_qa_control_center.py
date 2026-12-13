import unittest

from scripts.qa.control_center import sanitized_diagnostic_code, studio_cleanup_action


class SanitizedDiagnosticCodeTests(unittest.TestCase):
    def test_preserves_known_cleanup_phase_and_status(self):
        self.assertEqual(
            sanitized_diagnostic_code(RuntimeError("studio_fixture_cleanup_unavailable:review")),
            "studio_fixture_cleanup_unavailable:review",
        )
        self.assertEqual(
            sanitized_diagnostic_code(RuntimeError("studio_fixture_cleanup_failed:published")),
            "studio_fixture_cleanup_failed:published",
        )

    def test_does_not_persist_unknown_error_text_or_fixture_slugs(self):
        self.assertIsNone(
            sanitized_diagnostic_code(
                RuntimeError("studio_fixture_cleanup_unavailable:review-private-slug")
            )
        )
        self.assertIsNone(sanitized_diagnostic_code(RuntimeError("database password")))
        self.assertIsNone(sanitized_diagnostic_code(ValueError("untrusted detail")))


class StudioCleanupActionTests(unittest.TestCase):
    def test_every_non_archived_publication_state_uses_audited_archive(self):
        for state in ("draft", "review", "published", "scheduled"):
            with self.subTest(state=state):
                self.assertEqual(studio_cleanup_action(state), "archive")
        self.assertIsNone(studio_cleanup_action("archived"))

    def test_unknown_state_fails_closed(self):
        with self.assertRaisesRegex(RuntimeError, "studio_fixture_cleanup_unavailable:unknown"):
            studio_cleanup_action("unknown")


if __name__ == "__main__":
    unittest.main()
