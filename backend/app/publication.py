"""Publication and fixture boundaries. Tests cannot opt the development DB into fixtures."""
import os
import re
from hashlib import sha256
from pathlib import Path
from secrets import compare_digest
from typing import Literal

from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

EXERCISES = Path(__file__).resolve().parents[2] / ".local-tools" / "qa-runtime"


def local_storefront() -> bool:
    """Allow labeled read-only examples on the main local profile, never QA privileges."""
    if (os.getenv("SOCIALONE_LOCAL_STOREFRONT") != "1"
            or os.getenv("SOCIALONE_HTTP_PORT") != "8000"
            or os.getenv("SOCIALONE_FIXTURES", "0") != "0"
            or os.getenv("SOCIALONE_REHEARSAL", "0") != "0"):
        return False
    try:
        url = make_url(os.getenv("SOCIALONE_DATABASE_URL", ""))
    except (ArgumentError, ValueError):
        return False
    return (url.drivername == "postgresql+psycopg" and url.username == "socialone_app"
            and bool(url.password) and url.host == "postgres" and url.port in (None, 5432)
            and url.database == "socialone_db" and not url.query)


def fixture_mode():
    if (os.getenv('SOCIALONE_REHEARSAL') != '1'
            or os.getenv('SOCIALONE_FIXTURES') != '1'
            or os.getenv('SOCIALONE_HTTP_PORT') != '18015'):
        return False
    try:
        url = make_url(os.getenv('SOCIALONE_DATABASE_URL', ''))
    except ArgumentError:
        return False
    return (
        url.drivername == 'postgresql+psycopg'
        and url.host in ('127.0.0.1', 'localhost')
        and url.port == 55433
        and url.database == 'socialone_r2_rehearsal'
        and url.username == 'socialone_app'
        and bool(url.password)
        and not url.query
    )


def rehearsal_requested() -> bool:
    return os.getenv('SOCIALONE_REHEARSAL') == '1'


def test_financial_data_class() -> Literal['QA_FIXTURE', 'SIMULATED']:
    return 'QA_FIXTURE' if rehearsal_requested() else 'SIMULATED'


def test_wallet_writes_enabled() -> bool:
    # The demo switch remains usable with reviewed catalog items, but a rehearsal
    # must pass the isolated database guard before it can reserve or deliver stock.
    return os.getenv('SOCIALONE_DEMO') == '1' and (not rehearsal_requested() or fixture_mode())


def native_preview(request=None):
    """Separate native QA browsing from the opt-in isolated automation scenarios."""
    instance = os.getenv("SOCIALONE_QA_INSTANCE", "")
    if not fixture_mode() or not re.fullmatch("[0-9a-f]{32}", instance):
        return False
    token = request.headers.get("X-SocialOne-Exercise", "") if request is not None else ""
    if not re.fullmatch("[0-9a-f]{64}", token):
        return True
    try:
        expected = (EXERCISES / f"exercise-{instance}.sha256").read_bytes()
    except OSError:
        return True
    return not compare_digest(expected, sha256(token.encode()).hexdigest().encode())


def exercise_game_code(ticket: str) -> str:
    """A deterministic game key for this rehearsal, distinct from the ticket verifier."""
    return "QA-" + sha256(b"catalog-game:" + ticket.encode()).hexdigest()[:24]


def exercise_shop_sku(ticket: str) -> str:
    """A deterministic shop SKU for this exercise, distinct from its game key and verifier."""
    return "QA-SHOP-" + sha256(b"catalog-shop:" + ticket.encode()).hexdigest()[:24].upper()


def _active_exercise_ticket(request) -> str | None:
    if request is None or not native_preview() or native_preview(request):
        return None
    return request.headers["X-SocialOne-Exercise"]


def active_exercise_game(request) -> str | None:
    """Only a verified, currently running native browser exercise can select its game."""
    ticket = _active_exercise_ticket(request)
    return exercise_game_code(ticket) if ticket else None


def active_exercise_shop_sku(request) -> str | None:
    """Select the draft SKU belonging to the current isolated browser exercise."""
    ticket = _active_exercise_ticket(request)
    return exercise_shop_sku(ticket) if ticket else None


def synthetic(*values):
    return bool(re.search(r'synthetic|fixture|example\.(?:test|com)|(?:^|\W)(?:pytest|browser|rehearsal|qa-)',
                          ' '.join(str(v) for v in values), re.I))
