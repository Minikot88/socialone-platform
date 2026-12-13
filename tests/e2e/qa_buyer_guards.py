"""Offline refusal checks for the adjacent demo-credit browser exercise."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests/e2e'))
sys.path.insert(0, str(ROOT / 'backend'))

import qa_buyer_receipts as runner  # noqa: E402
import qa_demo_credits as credit  # noqa: E402
import qa_statement_isolation as isolation  # noqa: E402


class BuyerBoundaries(unittest.TestCase):
    def setUp(self):
        self.proof = dict(database='socialone_r2_rehearsal', port=55433, fixtures=True,
                          http_port=18015, revision=credit.REVISION, payment_enabled=False, provider_enabled=False)
        self.email = 'qa-buyer-1234567890@example.test'
        self.ctx = MagicMock()
        self.db = MagicMock()
        self.db.url = SimpleNamespace(database=self.proof['database'], port=55433, host='127.0.0.1', username='socialone_app')

    def reject(self, *, email=None, proof=None):
        report = {'proof': proof or self.proof, 'verified_client': {'origin': credit.ORIGIN}}
        with patch.object(credit, 'verify_launcher', return_value=self.proof):
            with self.assertRaises(RuntimeError):
                credit.fund(self.ctx, self.db, email or self.email, report)
        self.ctx.request.post.assert_not_called()
        self.db.connect.assert_not_called()

    def test_wrong_port_or_live_flags(self):
        for name, wrong in [('database', 'socialone_db'), ('port', 5432), ('fixtures', False), ('http_port', 8000),
                            ('http_port', 18014), ('provider_enabled', True), ('payment_enabled', True)]:
            with self.subTest(name=name, value=wrong):
                self.reject(proof={**self.proof, name: wrong})
        self.ctx.request.get.assert_not_called()

    def test_database_identity(self):
        for key, bad in [('username', 'socialone_migrator'), ('host', 'postgres'), ('database', 'socialone_db'),
                         ('port', 5432)]:
            with self.subTest(key=key), patch.object(self.db.url, key, bad):
                self.reject()
        self.ctx.request.get.assert_not_called()

    def test_main_url_and_wrong_buyer(self):
        with patch.object(credit, 'ORIGIN', 'http://localhost:8000'):
            self.reject()
        self.reject(email='outside@example.test')
        self.ctx.request.get.assert_not_called()

    def test_identity_change(self):
        self.reject(proof={**self.proof, 'instance': 'replaced'})
        self.ctx.request.get.assert_not_called()

    def test_fixture_required_for_identity(self):
        response = self.ctx.request.get.return_value
        response.status = 200
        response.url = credit.ORIGIN + '/api/v1/me'
        response.headers = {'x-socialone-fixtures': '0'}
        self.reject()
        response.dispose.assert_called_once()
        response.json.assert_not_called()

    def test_real_http_index_requires_noindex_and_exact_bytes(self):
        fixture = {'X-SocialOne-Fixtures': '1', 'X-Robots-Tag': 'noindex, nofollow'}
        data = b'<script src="/v4/assets/a.js"></script>'
        with patch.object(runner.httpx, 'get') as get, patch.object(runner, 'DIST') as dist:
            (dist / 'index.html').read_bytes.return_value = data
            response = get.return_value
            response.status_code, response.content, response.headers = 200, data, fixture
            self.assertEqual(runner.verify_index(), runner.sha256(data).hexdigest())
            for prop, bad in [('headers', {**fixture, 'X-Robots-Tag': 'index'}),
                              ('headers', {**fixture, 'X-SocialOne-Fixtures': '0'}),
                              ('status_code', 302), ('content', b'other build')]:
                with self.subTest(prop=prop), patch.object(response, prop, bad), self.assertRaises(AssertionError):
                    runner.verify_index()
            self.assertFalse(get.call_args.kwargs['follow_redirects'])

    def test_second_customer_cannot_probe_unknown_references(self):
        with patch.object(isolation, 'verify_launcher') as launcher:
            for refs in (['other'] * 3, ['qa-credit-1'] * 3, ['qa-credit-1', 'qa-credit-2', 'unknown']):
                with self.assertRaises(AssertionError):
                    isolation.check_other(self.ctx, refs)
            launcher.assert_not_called()
        self.ctx.request.get.assert_not_called()
