"""Bounded, fixed-host read-only traffic for the V4 provider adapters."""
import json
import re
from time import monotonic
from urllib.parse import parse_qsl, urlsplit

import httpx

MAX_RESPONSE_BYTES = 5_000_000
TERM_PATH = re.compile(r"/(?:api/v1/(?:products|order/[0-9]{1,40}|balance)|products)")
TERM_DETAIL_PATHS = {"/api/v1/products/detail", "/products/detail"}
READ_FIELDS = {"action", "key"}


def read_fields(encoded: str) -> dict[str, str]:
    try:
        pairs = parse_qsl(encoded, keep_blank_values=True, strict_parsing=True, max_num_fields=3)
    except ValueError:
        raise ValueError("Invalid provider read-only parameters") from None
    fields = dict(pairs)
    if len(pairs) != len(fields) or any(not value.strip() for value in fields.values()):
        raise ValueError("Invalid provider read-only parameters")
    return fields


def validate_request(method: str, url: str, body: str | None) -> None:
    destination = urlsplit(url)
    if destination.scheme != "https" or destination.netloc not in {
        "24social.in.th", "24term.in.th",
    } or destination.fragment:
        raise ValueError("Provider destination is not allowed")
    if method == "GET" and destination.netloc == "24term.in.th" and body is None:
        if TERM_PATH.fullmatch(destination.path) and not destination.query:
            return
        if destination.path in TERM_DETAIL_PATHS:
            fields = read_fields(destination.query)
            if fields.keys() == {"product_code"} and re.fullmatch(r"[A-Za-z0-9_.:-]{1,80}", fields["product_code"]):
                return
    if method == "POST" and destination.path == "/api/v2" and not destination.query:
        fields = read_fields(body or "")
        action = fields.get("action")
        if action in {"services", "balance"} and fields.keys() == READ_FIELDS:
            return
        if action == "status":
            single_order = r"[0-9]{1,40}" if destination.netloc == "24term.in.th" else r"[1-9][0-9]{0,19}"
            if fields.keys() == READ_FIELDS | {"order"} and re.fullmatch(single_order, fields["order"]):
                return
            if destination.netloc == "24term.in.th" and fields.keys() == READ_FIELDS | {"orders"}:
                if re.fullmatch(r"[0-9]{1,40}(?:,[0-9]{1,40}){0,99}", fields["orders"]):
                    return
    raise ValueError("Provider operation is outside the read-only contract")


def read_json(
    method: str,
    url: str,
    headers: dict,
    body: str | None,
    *,
    parse_float,
    transport: httpx.BaseTransport | None = None,
) -> tuple[int, object]:
    validate_request(method, url, body)
    deadline = monotonic() + 40
    timeout = httpx.Timeout(connect=8, read=30, write=10, pool=3)
    with httpx.Client(timeout=timeout, verify=True, trust_env=False, follow_redirects=False, transport=transport) as client:
        with client.stream(method, url, headers=headers, content=body) as response:
            status = response.status_code
            if status == 429 or 300 <= status < 400:
                return status, None
            data = bytearray()
            for chunk in response.iter_bytes(chunk_size=65536):
                if len(data) + len(chunk) > MAX_RESPONSE_BYTES:
                    raise ValueError("Provider response exceeds size limit")
                if monotonic() > deadline:
                    raise TimeoutError("Provider response exceeded time limit")
                data.extend(chunk)
            return status, json.loads(data, parse_float=parse_float)
