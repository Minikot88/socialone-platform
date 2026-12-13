from decimal import Decimal

import httpx
import pytest

from app.providers.http_transport import read_json, validate_request


@pytest.mark.parametrize(("method", "url", "body"), [
    ("POST", "https://24term.in.th/api/v1/topup", "reference=sample"),
    ("POST", "https://24term.in.th/api/v2", "action=add"),
    ("POST", "https://24social.in.th/api/v2", "action=cancel"),
    ("POST", "https://24social.in.th/api/v2", "action=status"),
    ("GET", "https://24term.in.th.example.invalid/api/v1/products", None),
    ("GET", "https://24term.in.th/api/v1/products?unexpected=1", None),
    ("GET", "https://24term.in.th/api/v1/products", "unexpected=1"),
    ("GET", "https://24term.in.th/api/v1/products/detail", None),
    ("GET", "https://24term.in.th/products/detail?product_code=COD-M&product_code=2", None),
    ("GET", "https://24term.in.th/products/detail?product_code=", None),
    ("POST", "https://24term.in.th/api/v2", "action=status&key=fixture"),
    ("POST", "https://24term.in.th/api/v2", "action=status&order=1&orders=2&key=fixture"),
    ("POST", "https://24term.in.th/api/v2", "action=status&orders=1,,2&key=fixture"),
    ("POST", "https://24term.in.th/api/v2", "action=services&action=&key=fixture"),
    ("POST", "https://24social.in.th/api/v2", "action=services&key=fixture&unexpected=1"),
    ("POST", "https://24social.in.th/api/v2", "action=balance&key=fixture&key=another-fixture"),
    ("POST", "https://24social.in.th/api/v2", "action=balance&key="),
    ("POST", "https://24social.in.th/api/v2", "action=balance&key=fixture&unexpected"),
])
def test_allowlist_never_calls_transport(method, url, body):
    def contacted(_request):
        pytest.fail("A request outside the allowlist reached the transport")

    with pytest.raises(ValueError, match="allowed|read-only"):
        read_json(method, url, {}, body, parse_float=Decimal, transport=httpx.MockTransport(contacted))


@pytest.mark.parametrize(("method", "url", "body"), [
    ("GET", "https://24term.in.th/products", None),
    ("GET", "https://24term.in.th/products/detail?product_code=COD-M", None),
    ("GET", "https://24term.in.th/api/v1/products/detail?product_code=GAME%3A1", None),
    ("GET", "https://24term.in.th/api/v1/order/123", None),
    ("POST", "https://24term.in.th/api/v2", "key=fixture&action=services"),
    ("POST", "https://24term.in.th/api/v2", "key=fixture&action=status&order=123"),
    ("POST", "https://24term.in.th/api/v2", "key=fixture&action=status&orders=123%2C456"),
    ("POST", "https://24social.in.th/api/v2", "key=fixture&action=balance"),
])
def test_transport_accepts_documented_read_request(method, url, body):
    validate_request(method, url, body)


def test_fixed_host_exact_money_and_redirect_policy():
    requests = []

    def handler(request):
        requests.append(request.url.host)
        if request.url.path.endswith("balance"):
            return httpx.Response(200, content=b'{"balance":50.250}')
        return httpx.Response(302, headers={"Location": "https://example.invalid/"})

    fixture = httpx.MockTransport(handler)
    assert read_json(
        "GET", "https://24term.in.th/api/v1/balance", {}, None,
        parse_float=Decimal, transport=fixture,
    ) == (200, {"balance": Decimal("50.250")})
    assert read_json(
        "GET", "https://24term.in.th/api/v1/products", {}, None,
        parse_float=Decimal, transport=fixture,
    ) == (302, None)
    assert requests == ["24term.in.th", "24term.in.th"]


def test_authorized_social_status_is_read_only_with_one_explicit_id():
    validate_request('POST', 'https://24social.in.th/api/v2', 'action=status&order=123&key=fixture')
    for body in ['action=status', 'action=status&order=0', 'action=status&order=123&order=124', 'action=add&order=123']:
        with pytest.raises(ValueError):
            validate_request('POST', 'https://24social.in.th/api/v2', body)
