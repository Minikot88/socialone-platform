"""Validate the redacted QA acceptance payloads without importing a runtime."""

import math
import re
from datetime import datetime
from urllib.parse import unquote

INVALID_BROWSER = 'invalid_browser_evidence'
PRIVATE_EVIDENCE = 'private_evidence'
ORIGIN = 'http://127.0.0.1:18015'
# Match the contract in scripts/qa_runtime.py without importing the launcher.
FIXTURE = {
    'database': 'socialone_r2_rehearsal', 'role': 'socialone_app', 'schema': 'public',
    'revision': '0028_source_registry', 'host': '127.0.0.1', 'port': 55433, 'http_port': 18015,
    'fixtures': True, 'provider_enabled': False, 'payment_enabled': False,
}
SUMMARY = {
    'status': 'PASS', 'stage': 'complete', 'classification': 'QA demo-wallet only',
    'http_substitutions': 0, 'page_errors': 0, 'disabled_accounts': 2, 'sessions_remaining': 0,
}
FUND = {
    'status': 'PASS', 'balance_satang': 300, 'payment_rows': 3, 'payment_satang': 300,
    'matched_payments': 3, 'ledger_rows': 3, 'ledger_satang': 300, 'matched_ledger': 3,
    'financial_differences': 0, 'replay_status': 200, 'conflict_status': 409,
}
OWNER_COUNTS = {'history_rows': 3, 'filtered_history_rows': 1, 'statement_rows': 3, 'filtered_statement_rows': 1}
OTHER_COUNTS = {
    'references_checked': 3, 'baseline_history_reads': 2, 'filtered_history_reads': 6,
    'filtered_statement_reads': 6, 'history_rows': 0, 'statement_rows': 0,
}
DELTAS = {'ledger': 3, 'receipts': 3, 'social': 0, 'games': 0, 'shop': 0, 'deposits': 0,
          'differences': 0, 'mismatches': 0}
SHA = re.compile(r'[a-f0-9]{64}')
INSTANCE = re.compile(r'[a-f0-9]{32}')
ASSET = re.compile(r'/v4/assets/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:js|css)')
ENTRY = re.compile(r'/v4/assets/index-[A-Za-z0-9_-]+\.(js|css)')
UTC = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:\+00:00|Z)')
CHROME = re.compile(r'[0-9]{1,4}(?:\.[0-9]{1,6}){3}')

PRIVATE_FIELD = re.compile(
    r'(?:^|_)(?:password|passphrase|passwd|pwd|secret|token|csrf|xsrf|cookie|session|sessions|dsn|'
    r'database_url|api_key|auth(?:orization)?|credential(?:s)?|email(?:s)?|recipient|sender|'
    r'phone|mobile_number|address|full_name|first_name|last_name|display_name|'
    r'(?:user|customer|buyer|account|request|receipt)_id|(?:reset|recovery)_(?:url|link|fragment)|'
    r'reference(?:s)?|ref(?:s)?)(?:_|$)'
)
PRIVATE_KEYS = {'account', 'buyer', 'customer', 'id', 'name', 'user', 'from', 'to', 'cc', 'bcc'}
# These named recovery metrics may remain null when the probe exits before recording them.
RECOVERY_COUNTERS = {
    'initial_sessions', 'revoked_sessions', 'old_password_refusals', 'new_password_logins',
    'closed_sessions', 'password_reset_audits',
}
METRIC_SUFFIX = re.compile(
    r'_(?:audits|changed|checked|closed|count|created|delivered|disabled|enabled|issued|present|'
    r'reads|rejected|remaining|removed|returned|revoked|rows|sent|used|verified|writes)$'
)
PRIVATE_TEXT = re.compile(
    r'''(?ix)
    [\w.!#$%&'*+/=?^`{|}~-]+@[\w.-]+\.[a-z]{2,}
    | \bqa-(?:buyer|credit)-[\w-]+
    | \b(?:postgres(?:ql)?(?:\+[\w.-]+)?|redis(?:s)?|mysql(?:\+[\w.-]+)?|smtp(?:s)?|amqp(?:s)?)://
    | \b[a-z][a-z0-9+.-]*://[^/\s]+@
    | \b(?:dbname|password|passwd|pwd|csrf(?:[_-]token)?|x-csrf-token|(?:reset[_-])?token|session(?:[_-](?:token|key|id))?|
            (?:panel|socialone_v4)_session(?:_\d+)?|set-cookie|authorization|api[_-]key|secret)\s*[:=]\s*\S
    | \b(?:bearer|basic)\s+[a-z0-9_+/=-]{8,}
    | \beyJ[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+
    | \$(?:argon2(?:id|i|d)|2[aby])\$
    | /(?:recovery(?:/reset)?|reset-password|password-reset|reset)(?:\b|[#?])
    | \#[a-z0-9_-]{16,}
    | (?<!\w)\+[0-9][0-9(). -]{7,}[0-9](?!\w)
    '''
)
BARE_CREDENTIAL = re.compile(r'[A-Za-z0-9_-]{32,}')


def _require(condition: bool) -> None:
    if not condition:
        raise ValueError(INVALID_BROWSER)


def _object(value, keys) -> dict:
    _require(type(value) is dict and value.keys() == set(keys))
    return value


def _match(pattern: re.Pattern, value) -> bool:
    return type(value) is str and pattern.fullmatch(value) is not None


def _exact(value, expected: dict) -> None:
    row = _object(value, expected)
    _require(all(type(row[key]) is type(item) and row[key] == item for key, item in expected.items()))


def _utc(value) -> datetime:
    _require(_match(UTC, value))
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        raise ValueError(INVALID_BROWSER) from None


def _private_text(value: str) -> bool:
    # Also inspect encoded URLs and fragments that may appear in JSON strings.
    decoded = unquote(value)
    return any(PRIVATE_TEXT.search(text) is not None for text in (value, decoded, unquote(decoded)))


def _normalized(name: str) -> str:
    snake_case = re.sub(r'([a-z0-9])([A-Z])|([A-Z])([A-Z][a-z])', r'\1\3_\2\4', name)
    return re.sub(r'[^a-z0-9]+', '_', snake_case.lower()).strip('_')


def _public_fingerprint(name: str, value: str) -> bool:
    if name in {'instance', 'qa_instance'}:
        return _match(INSTANCE, value)
    return (name in {'sha', 'sha256', 'index', 'digest'} or name.endswith(('_sha', '_sha256', '_digest'))
            or _match(ASSET, name)) and _match(SHA, value)


def reject_private(doc) -> None:
    """Reject private fields and recognizable private strings anywhere in JSON evidence."""
    pending = [('', doc, 0)]
    while pending:
        name, value, depth = pending.pop()
        if depth > 40:
            raise ValueError(PRIVATE_EVIDENCE)
        normalized = _normalized(unquote(name))
        is_metric = (type(value) in (bool, int) and METRIC_SUFFIX.search(normalized)) or (
            name in RECOVERY_COUNTERS and (value is None or (type(value) is int and value >= 0))
        )
        if _private_text(name) or normalized in PRIVATE_KEYS or (PRIVATE_FIELD.search(normalized) and not is_metric):
            raise ValueError(PRIVATE_EVIDENCE)
        match type(value):
            case kind if kind is dict:
                if any(type(key) is not str for key in value):
                    raise ValueError(PRIVATE_EVIDENCE)
                pending.extend((key, item, depth + 1) for key, item in value.items())
            case kind if kind is list:
                pending.extend((name, item, depth + 1) for item in value)
            case kind if kind is str:
                if _private_text(value) or (
                    BARE_CREDENTIAL.fullmatch(value.strip()) and not _public_fingerprint(name, value)
                ):
                    raise ValueError(PRIVATE_EVIDENCE)
            case kind if kind is float:
                if not math.isfinite(value):
                    raise ValueError(PRIVATE_EVIDENCE)
            case kind if kind in (bool, int, type(None)):
                pass
            case _:
                raise ValueError(PRIVATE_EVIDENCE)


def validate_browser(doc: dict) -> None:
    """Require a complete, redacted buyer result with the exact expected QA counters."""
    reject_private(doc)
    report = _object(doc, SUMMARY.keys() | {
        'started_utc', 'finished_utc', 'proof', 'verified_client', 'chrome', 'fund', 'owner', 'other',
        'before', 'after', 'assets',
    })
    _exact({key: report[key] for key in SUMMARY}, SUMMARY)
    _require(_utc(report['started_utc']) <= _utc(report['finished_utc']))
    _require(_match(CHROME, report['chrome']))

    proof = _object(report['proof'], FIXTURE.keys() | {'instance', 'pid'})
    _exact({key: proof[key] for key in FIXTURE}, FIXTURE)
    _require(_match(INSTANCE, proof['instance']) and type(proof['pid']) is int and proof['pid'] > 0)
    client = _object(report['verified_client'], {'index', 'origin'})
    _require(client['origin'] == ORIGIN and _match(SHA, client['index']))

    _exact(report['fund'], FUND)
    owner = _object(report['owner'], {'payments', 'wallet'})
    for counts in owner.values():
        _exact(counts, OWNER_COUNTS)
    _exact(report['other'], OTHER_COUNTS)

    before = _object(report['before'], DELTAS)
    _require(all(type(count) is int and count >= 0 for count in before.values()))
    _require(before['differences'] == before['mismatches'] == 0)
    _exact(report['after'], {key: before[key] + delta for key, delta in DELTAS.items()})

    assets = report['assets']
    _require(type(assets) is dict and all(_match(ASSET, path) and _match(SHA, digest) for path, digest in assets.items()))
    _require({entry[1] for path in assets if (entry := ENTRY.fullmatch(path))} == {'js', 'css'})
