"""The provisioning boundary must fail before touching an unknown DB."""
import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import native_rehearsal as qa


class Provisioning(unittest.TestCase):
    def test_does_not_reinitialize_existing_or_linked_data_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            with self.assertRaises(FileExistsError):
                qa.preflight(folder, qa.BASELINE)
            with self.assertRaises(ValueError):
                qa.preflight(folder / "new", Path(__file__))
            self.assertFalse((folder / 'new').exists())

    def test_occupied_loopback_port_aborts_before_creation(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(qa.socket, 'socket') as make:
            make.return_value.__enter__.return_value.bind.side_effect = OSError()
            with self.assertRaises(OSError):
                qa.preflight(Path(tmp) / 'new', qa.BASELINE)

    def test_rejects_wrong_cluster_and_uses_exact_synthetic_fingerprint(self):
        self.assertEqual(hashlib.sha256(qa.BASELINE.read_bytes()).hexdigest(), qa.DIGEST)
        for host, port, path in [('127.0.0.1', 5432, qa.DATA), ('127.0.0.1', 55433, qa.ROOT), ('10.0.0.1', 55433, qa.DATA)]:
            with self.assertRaises(RuntimeError):
                qa.match_server(host, port, str(path))
        qa.match_server('127.0.0.1', 55433, str(qa.DATA))
