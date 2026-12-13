"""Guard test-wallet entry points without opening a database connection."""
import json
from contextlib import nullcontext
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request

from app import publication
from app.api.v1 import commerce, compatibility, shop
from app.api.v1.admin_contracts import GET


@pytest.mark.parametrize(('rehearsal', 'demo', 'isolated', 'allowed'), [
    (False, False, False, False),
    (False, True, False, True),
    (True, True, False, False),
    (True, False, True, False),
    (True, True, True, True),
])
def test_demo_wallet_runtime_modes(monkeypatch, rehearsal, demo, isolated, allowed):
    monkeypatch.setenv('SOCIALONE_REHEARSAL', str(int(rehearsal)))
    monkeypatch.setenv('SOCIALONE_DEMO', str(int(demo)))
    monkeypatch.setattr(publication, 'fixture_mode', lambda: isolated)
    assert publication.test_wallet_writes_enabled() is allowed


@pytest.mark.parametrize('action', ['single', 'cart', 'reserve'])
def test_unverified_rehearsal_cannot_reserve_or_fulfill_stock(monkeypatch, action):
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_DEMO', '1')
    monkeypatch.setattr(publication, 'fixture_mode', lambda: False)
    db = Mock()

    def session(_request):
        return nullcontext((db, {'id': 1}))

    monkeypatch.setattr(commerce, 'marketplace', session)
    monkeypatch.setattr(shop, 'marketplace', session)
    confirmation = {'request_id': uuid4(), 'quote_hash': 'a' * 64}

    with pytest.raises(HTTPException) as denied:
        if action == 'single':
            shop.checkout(None, 1, shop.Checkout(**confirmation))
        elif action == 'cart':
            commerce.checkout(None, commerce.Confirm(**confirmation, expected_total=100))
        else:
            commerce.reserve(None, commerce.Reserve(**confirmation, expected_total=100, reserve_wallet=True))
    assert denied.value.status_code == 403
    assert db.mock_calls == []


@pytest.mark.parametrize(('rehearsal', 'data_class'), [('0', 'SIMULATED'), ('1', 'QA_FIXTURE')])
def test_v4_dashboard_projects_only_explicit_test_amounts(monkeypatch, rehearsal, data_class):
    monkeypatch.setenv('SOCIALONE_REHEARSAL', rehearsal)
    legacy_response = {'stats': {'revenue': 500, 'gross_profit': 100, 'orders': 2},
                       'orders': [], 'services': [], 'provider_configured': False, 'mock_provider': None}
    monkeypatch.setattr(compatibility.RouteContext, 'route', lambda *_: (legacy_response, None))
    engine = SimpleNamespace(connect=lambda: nullcontext(Mock()))
    request = Request({'type': 'http', 'method': 'GET', 'headers': [],
                       'app': SimpleNamespace(state=SimpleNamespace(engine=engine))})

    response = compatibility.call_domain(request, 'admin/dashboard', {}, GET['admin/dashboard'][1])

    assert response.status_code == 200
    assert json.loads(response.body)['stats'] == {
        'orders': 2, 'test_revenue': 500, 'test_gross_profit': 100, 'test_data_class': data_class,
    }
