"""Verify the middleware against synthetic configuration without opening a database."""
from asyncio import run
from contextlib import nullcontext
from types import SimpleNamespace

import pytest
from starlette.requests import Request
from starlette.responses import Response

from app import site_policy
from app.main import local_only


@pytest.mark.parametrize('prefix', ['/api/v1/', '/api/'])
@pytest.mark.parametrize(('method', 'resource', 'policy', 'status', 'expected_reads'), [
    ('GET', 'game-store', {'markets': {'games': False}}, 404, 1),
    ('GET', 'services', {'markets': {'social': False}}, 404, 1),
    ('POST', 'topup', {'maintenance': {'enabled': True}}, 503, 1),
    ('POST', 'payment', {'maintenance': {'enabled': True}}, 503, 1),
    ('GET', 'game-store', {'markets': {'games': True}}, 204, 1),
    ('POST', 'login', {'maintenance': {'enabled': True}}, 204, 0),
])
def test_market_and_maintenance_policy_matches_across_api_prefixes(
        monkeypatch, prefix, method, resource, policy, status, expected_reads):
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setattr(site_policy, 'public_policy', lambda _connection: policy)
    reads = []

    def connect():
        reads.append(True)
        return nullcontext()

    headers = [(b'host', b'127.0.0.1:18015'), (b'origin', b'http://127.0.0.1:18015'),
               (b'content-type', b'application/json')]
    request = Request({'type': 'http', 'method': method, 'path': prefix + resource, 'headers': headers, 'query_string': b'',
                       'app': SimpleNamespace(state=SimpleNamespace(engine=SimpleNamespace(connect=connect)))})

    async def downstream(_request):
        assert status == 204
        return Response(status_code=204)

    response = run(local_only(request, downstream))

    assert response.status_code == status
    assert len(reads) == expected_reads
    assert response.headers['cache-control'] == 'no-store'
