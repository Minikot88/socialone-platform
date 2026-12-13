"""Recovery migration must reject all unpinned input before accessing a database."""

import unittest
from unittest.mock import patch

import recovery_migration as migration


class RecoveryUpgrade(unittest.TestCase):
    def test_offline_transaction(self):
        with patch("sqlalchemy.create_engine", side_effect=AssertionError):
            script = migration.migration_sql()
            self.assertEqual(script, migration.migration_sql())
        self.assertTrue(script.startswith(b"BEGIN;"))
        self.assertTrue(script.rstrip().endswith(b"COMMIT;"))
        self.assertEqual(script.count(b"CREATE TRIGGER record_source_change "), 10)
        self.assertEqual(script.count(b"UPDATE public.alembic_version"), 1)
        self.assertLess(script.index(b"LOCK TABLE public.alembic_version"), script.index(b"ALTER TABLE studio_items"))
        self.assertIn(b"ARRAY['0027_studio_locales']", script)
        self.assertIn(b"ARRAY['0028_source_registry']", script)

    def test_unknown_revisions_refused_before_execution(self):
        with patch.object(migration, "SOURCE") as source:
            source.read_bytes.return_value = b'raise AssertionError("untrusted input executed")'
            with self.assertRaisesRegex(RuntimeError, "SHA-256"):
                migration.migration_sql()

    def test_unpinned_tools_refused_before_reading(self):
        for name in ("sqlalchemy_version", "alembic_version"):
            with self.subTest(name=name), patch.object(migration, name, "0"), patch.object(migration, "SOURCE") as source:
                with self.assertRaisesRegex(RuntimeError, "pinned"):
                    migration.migration_sql()
                source.read_bytes.assert_not_called()
