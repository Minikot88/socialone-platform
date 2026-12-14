"""Run with backend/.venv/Scripts/python.exe scripts/qa_runtime.py start|health|stop.

Only start requires SOCIALONE_DATABASE_URL, SOCIALONE_REHEARSAL=1,
SOCIALONE_FIXTURES=1 and SOCIALONE_HTTP_PORT=18015. Credentials stay in the
child environment. Ownership and graceful shutdown use local, per-run markers.
"""
import argparse
import asyncio
import ctypes
import errno
import json
import os
import re
import socket
import subprocess
import sys
import time
import uuid
from contextlib import asynccontextmanager, contextmanager, suppress
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".local-tools" / "qa-runtime" / "runtime.json"
WRITER_LOCK = STATE.parent / "writer-18015-55433.lock"
WRITER_MUTEX = r"Local\SocialOne-QA-18015-55433"
HOST, HTTP_PORT = "127.0.0.1", 18015
ORIGIN = f"http://{HOST}:{HTTP_PORT}"
REVISION = "0031_social_catalog_metadata"
PREVIOUS_REVISION = "0030_notif_support_pref"
DB, ROLE = "socialone_r2_rehearsal", "socialone_app"
EXPECTED = {
    "database": DB, "role": ROLE, "schema": "public", "revision": REVISION,
    "host": HOST, "port": 55433, "fixtures": True,
    "provider_enabled": False, "payment_enabled": False,
}
DISABLED = ("SOCIAL_API_ENABLED", "SOCIALONE_24TERM_ENABLED", "SOCIALONE_24TERM_LIVE_ORDER_ENABLED")
BLOCKED = (
    "SOCIAL_API_KEY", "SOCIAL_API_KEY_FILE", "SOCIALONE_24TERM_API_KEY",
    "SOCIALONE_24TERM_API_KEY_FILE", "TERM24_API_KEY", "PGHOSTADDR", "PGSERVICE",
    "PGSERVICEFILE", "PGOPTIONS",
)

for directory in (ROOT, ROOT / "backend"):
    if str(directory) not in sys.path:
        sys.path.insert(0, str(directory))

if __package__:
    from .qa_regression import RedactedFailure
else:
    from scripts.qa_regression import RedactedFailure


def validate_environment():
    from app.database.connection import REVISION as current_revision
    from app.database.connection import database_url
    from app.publication import fixture_mode
    from sqlalchemy.exc import ArgumentError

    if (any(os.getenv(name, "0") != "0" for name in DISABLED)
            or any(os.getenv(name) for name in BLOCKED)
            or any(name.startswith("SOCIALONE_OMISE_") and value for name, value in os.environ.items())):
        raise RuntimeError("unsafe_environment")
    try:
        url = database_url()
        if current_revision == REVISION and fixture_mode() and url.host == HOST:
            return url
    except (ValueError, RuntimeError, TypeError, ArgumentError):
        pass
    raise RuntimeError("invalid_qa_target")


def child_environment(instance):
    validate_environment()
    names = (
        "PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "SOCIALONE_DATABASE_URL",
        "SOCIALONE_REHEARSAL", "SOCIALONE_HTTP_PORT", "SOCIALONE_FIXTURES",
        "SOCIALONE_SHOP_KEY", "SOCIALONE_DEMO",
    )
    return {**{key: os.environ[key] for key in names if key in os.environ},
            "SOCIALONE_AFFILIATE_ALLOWED_HOSTS": "go.qa.example",
            "SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS": "source.qa.example",
            **dict.fromkeys(DISABLED, "0"), "SOCIALONE_QA_INSTANCE": instance,
            "SOCIALONE_QA_STARTUP_DIAGNOSTIC": str(STATE.with_name(instance + ".startup.json"))}


def inspect_database(engine):
    """Use the serving engine, including its actual libpq peer and session identity."""
    with RedactedFailure():
        if engine.url != validate_environment():
            raise RuntimeError
        with engine.connect() as conn:
            info = conn.connection.driver_connection.info
            if (info.host, info.hostaddr, info.port) != (HOST, HOST, 55433):
                raise RuntimeError
            conn.exec_driver_sql("SET TRANSACTION READ ONLY")
            row = conn.exec_driver_sql("""
                SELECT current_database(), current_user, session_user, current_schema(),
                       (SELECT version_num FROM public.alembic_version),
                       (SELECT count(*) FROM public.sqlite_imports)
            """).one()
            if tuple(row) != (DB, ROLE, ROLE, "public", REVISION, 1):
                raise RuntimeError
            # Old rehearsals may carry the revision but lack newer consent columns.
            conn.exec_driver_sql("""
                SELECT l.id, l.game_id, l.state, l.seller_contact_kind, l.seller_contact_url,
                       l.seller_contact_consent_reference, l.seller_contact_consent_at,
                       l.seller_contact_consent_revoked_at, l.published_at, l.currency,
                       g.source, g.available, g.code, g.name, r.fingerprint,
                       a.type, a.state, a.destination_url, ar.fingerprint, s.code, a.feed_id,
                       c.expires_at, c.usage_limit, c.eligible_membership, b.coupon, o.coupon, o.coupon_recorded,
                       n.enabled, p.network_id, f.interval_minutes, h.outcome,
                       ai.saved_at, ai.viewed_at, ai.subscribed_at, ar.previous_price_minor,
                       ar.proposed_price_minor, mo.affiliate_review_id
                FROM public.game_account_listings l, public.game_products g,
                     public.game_account_listing_reviews r, public.affiliate_offers a,
                     public.affiliate_offer_reviews ar, public.locale_settings s,
                     public.coupons c, public.batches b, public.orders o,
                     public.affiliate_networks n, public.affiliate_partners p,
                     public.affiliate_feeds f, public.affiliate_feed_runs h,
                     public.affiliate_interests ai, public.market_outbox mo
                WHERE false
            """)
            conn.exec_driver_sql('''SELECT w.version, s.kind, s.translations, m.entity_type, b.revision, c.fee
                FROM public.website_revisions w, public.studio_items s, public.market_merchandising m,
                     public.business_settings b, public.shop_checkouts c WHERE false''')
            conn.rollback()
        return EXPECTED.copy()
    raise RuntimeError("qa_database_or_schema_mismatch") from None


def verify_database():
    """Fresh, read-only application-role proof for the local regression runner."""
    with RedactedFailure():
        from app.database.connection import build_engine

        validate_environment()
        engine = build_engine()
        try:
            return inspect_database(engine)
        finally:
            engine.dispose()
    raise RuntimeError("qa_database_verification_failed") from None


def read_owner():
    owner = json.loads(STATE.read_text(encoding="utf-8"))
    if (set(owner) != {"instance", "pid"} or type(owner["pid"]) is not int
            or owner["pid"] <= 0 or not re.fullmatch("[a-f0-9]{32}", owner["instance"])):
        raise RuntimeError("invalid_qa_owner")
    return owner


@contextmanager
def qa_writer_lock():
    """Take the same non-blocking QA mutex and exclusive lock file as qa-local.ps1."""
    if os.name == "nt":
        from ctypes import wintypes

        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        create_mutex = kernel.CreateMutexW
        create_mutex.argtypes = (wintypes.LPVOID, wintypes.BOOL, wintypes.LPCWSTR)
        create_mutex.restype = wintypes.HANDLE
        wait = kernel.WaitForSingleObject
        wait.argtypes = (wintypes.HANDLE, wintypes.DWORD)
        wait.restype = wintypes.DWORD
        release = kernel.ReleaseMutex
        release.argtypes = (wintypes.HANDLE,)
        release.restype = wintypes.BOOL
        close = kernel.CloseHandle
        close.argtypes = (wintypes.HANDLE,)
        close.restype = wintypes.BOOL
        mutex = create_mutex(None, False, WRITER_MUTEX)
        if not mutex:
            raise RuntimeError("qa_writer_lock_unavailable")
        file_handle = None
        try:
            result = wait(mutex, 0)
            if result not in (0, 0x80):  # WAIT_OBJECT_0 or WAIT_ABANDONED
                raise RuntimeError("qa_writer_busy")
            create_file = kernel.CreateFileW
            create_file.argtypes = (wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                                    wintypes.LPVOID, wintypes.DWORD, wintypes.DWORD,
                                    wintypes.HANDLE)
            create_file.restype = wintypes.HANDLE
            file_handle = create_file(str(WRITER_LOCK), 0xC0000000, 0, None, 4, 0x80, None)
            if file_handle == wintypes.HANDLE(-1).value:
                raise RuntimeError("qa_writer_lock_unavailable")
            yield
        finally:
            if file_handle is not None and file_handle != wintypes.HANDLE(-1).value:
                close(file_handle)
            # Release only if this call actually acquired the mutex.
            if 'result' in locals() and result in (0, 0x80):
                release(mutex)
            close(mutex)
        return

    import fcntl

    WRITER_LOCK.parent.mkdir(parents=True, exist_ok=True)
    with WRITER_LOCK.open("a+b") as lock_file:
        try:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as exc:
            raise RuntimeError("qa_writer_busy") from exc
        try:
            yield
        finally:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def _windows_process_query(pid):
    """Query process existence without sending a signal or changing its state."""
    from ctypes import wintypes

    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    open_process = kernel.OpenProcess
    open_process.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
    open_process.restype = wintypes.HANDLE
    handle = open_process(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
    if not handle:
        return False, ctypes.get_last_error()
    close = kernel.CloseHandle
    close.argtypes = (wintypes.HANDLE,)
    close.restype = wintypes.BOOL
    close(handle)
    return True, 0


def pid_is_absent(pid, *, platform=None):
    """Return true only for a definitive no-such-process response."""
    if (platform or os.name) == "nt":
        present, error = _windows_process_query(pid)
        # ERROR_INVALID_PARAMETER means the PID does not exist. Access denied,
        # invalid handles and every other result are ambiguous and fail closed.
        return not present and error == 87
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return True
    except PermissionError:
        return False
    except OSError as exc:
        return exc.errno == errno.ESRCH
    return False


@contextmanager
def exclusive_qa_port():
    """Reserve the QA loopback port without listening or starting a service."""
    probe = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        probe.bind((HOST, HTTP_PORT))
    except OSError as exc:
        probe.close()
        raise RuntimeError("qa_port_not_exclusive") from exc
    try:
        yield
    finally:
        probe.close()


def recover_orphan():
    """Clear only unchanged, valid QA owner state after PID and port proofs."""
    with qa_writer_lock():
        try:
            original = STATE.read_bytes()
        except FileNotFoundError:
            return {"recovered": False, "reason": "owner_marker_absent"}
        try:
            owner = json.loads(original.decode("utf-8"), object_pairs_hook=_unique_object)
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
            raise RuntimeError("invalid_qa_owner") from exc
        if (not isinstance(owner, dict) or set(owner) != {"instance", "pid"}
                or type(owner["pid"]) is not int or owner["pid"] <= 0
                or not isinstance(owner["instance"], str)
                or not re.fullmatch("[a-f0-9]{32}", owner["instance"])):
            raise RuntimeError("invalid_qa_owner")
        if not pid_is_absent(owner["pid"]):
            raise RuntimeError("qa_owner_pid_present_or_ambiguous")
        with exclusive_qa_port():
            try:
                current = STATE.read_bytes()
            except FileNotFoundError as exc:
                raise RuntimeError("qa_owner_changed") from exc
            if current != original:
                raise RuntimeError("qa_owner_changed")
            # Repeat immediately before unlink to fail closed if the PID became
            # live/reused while the port was being checked.
            if not pid_is_absent(owner["pid"]):
                raise RuntimeError("qa_owner_pid_present_or_ambiguous")
            STATE.unlink()
        return {"recovered": True, "instance": owner["instance"]}


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate_json_key")
        result[key] = value
    return result


def verify_launcher(*, allow_previous_revision=False):
    """A generic ready response from a stale server cannot satisfy this check."""
    with RedactedFailure():
        owner = read_owner()
        proof = {**EXPECTED, **owner, "http_port": HTTP_PORT}
        ready = {"application": "SocialOne", "status": "ok", "database": "postgresql",
                 "fixtures": True, "mode": "mock"}
        identity_response = httpx.get(ORIGIN + "/api/v1/qa/identity", trust_env=False,
                                      follow_redirects=False, timeout=5)
        if identity_response.status_code != 200 or identity_response.headers.get("X-SocialOne-Fixtures") != "1":
            raise RuntimeError
        identity = identity_response.json()
        if allow_previous_revision and identity.get("revision") == PREVIOUS_REVISION:
            proof["revision"] = PREVIOUS_REVISION
        if json.dumps(identity, sort_keys=True) != json.dumps(proof, sort_keys=True):
            raise RuntimeError
        response = httpx.get(ORIGIN + "/api/v1/ready", trust_env=False,
                             follow_redirects=False, timeout=5)
        if (response.status_code != 200 or response.headers.get("X-SocialOne-Fixtures") != "1"
                or json.dumps(response.json(), sort_keys=True) != json.dumps(ready, sort_keys=True)):
            raise RuntimeError
        if read_owner() != owner:
            raise RuntimeError
        return proof
    raise RuntimeError("qa_launcher_not_verified") from None


def stop_marker(instance):
    return STATE.with_name(instance + ".stop")


def install_qa(app, server, owner):
    from app.publication import native_preview
    from app.qa_game_media import PREFIX, media_path
    from starlette.responses import FileResponse, JSONResponse, Response
    from starlette.routing import Route

    def artwork(request):
        path = media_path(request.path_params["name"])
        if not native_preview(request) or not path or not path.is_file() or path.is_symlink():
            return Response(status_code=404)
        return FileResponse(path, media_type="image/webp",
                            headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"})

    def identity(request):
        try:
            return JSONResponse({**inspect_database(request.app.state.engine), **owner, "http_port": HTTP_PORT})
        except RuntimeError:
            return JSONResponse({"error": "qa_database_verification_failed"}, status_code=503)

    # Precede the compatible API catch-all. The regular application is unchanged.
    app.router.routes.insert(0, Route("/api/v1/qa/identity", identity))
    app.router.routes.insert(0, Route(PREFIX + "{name}", artwork))
    original = app.router.lifespan_context
    marker = stop_marker(owner["instance"])

    async def watch_stop():
        while not marker.exists():
            await asyncio.sleep(0.2)
        server.should_exit = True

    @asynccontextmanager
    async def lifespan(application):
        # Windows creates a private loopback socket pair while starting asyncio.
        # Install the child-only guard once the event loop exists, before app startup.
        sys.addaudithook(restrict_network)
        async with original(application) as state:
            inspect_database(application.state.engine)
            STATE.parent.mkdir(parents=True, exist_ok=True)
            pending = STATE.with_name(owner["instance"] + ".tmp")
            pending.write_text(json.dumps(owner), encoding="utf-8")
            pending.replace(STATE)
            watcher = asyncio.create_task(watch_stop())
            try:
                yield state
            finally:
                watcher.cancel()
                with suppress(asyncio.CancelledError):
                    await watcher
                if read_owner() == owner:
                    STATE.unlink()
                marker.unlink(missing_ok=True)

    app.router.lifespan_context = lifespan


def restrict_network(event, args):
    if event == "socket.connect" and args[1] != (HOST, 55433):
        raise PermissionError("qa_outbound_disabled")
    if event == "socket.getaddrinfo" and args[0] != HOST:
        raise PermissionError("qa_outbound_disabled")


def serve():
    import uvicorn

    instance = os.environ["SOCIALONE_QA_INSTANCE"]
    if not re.fullmatch("[a-f0-9]{32}", instance):
        raise RuntimeError("invalid_instance")
    validate_environment()
    from app.main import app

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        if os.name == "nt":
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        listener.bind((HOST, HTTP_PORT))
        server = uvicorn.Server(uvicorn.Config(app, host=HOST, port=HTTP_PORT, access_log=False,
                                               log_config=None, proxy_headers=False, timeout_graceful_shutdown=7))
        install_qa(app, server, {"instance": instance, "pid": os.getpid()})
        server.run(sockets=[listener])
        if not server.started:
            raise RuntimeError("qa_startup_failed")


def start():
    instance = uuid.uuid4().hex
    env = child_environment(instance)
    child = subprocess.Popen(
        [sys.executable, "-I", "-B", str(Path(__file__).resolve()), "_serve"],
        cwd=ROOT, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
        start_new_session=os.name != "nt",
    )
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        if child.poll() is not None:
            # Safe process metadata only; never capture child output, which may
            # include request data or credential-bearing diagnostics.
            diagnostic = STATE.with_name(instance + ".startup.json")
            metadata = {"startup_child": "exited", "exit_code": child.returncode}
            try:
                detail = json.loads(diagnostic.read_text(encoding="utf-8"))
                if (set(detail) <= {"error_type", "error_location", "error_code"}
                        and re.fullmatch("[A-Za-z_]{1,60}", detail.get("error_type", ""))):
                    metadata["error_type"] = detail["error_type"]
                    if type(detail.get("error_code")) is int:
                        metadata["error_code"] = detail["error_code"]
                    location = detail.get("error_location")
                    if (isinstance(location, str) and re.fullmatch(r"(?:backend|scripts)/[A-Za-z0-9_./-]{1,160}:\d{1,6}", location)):
                        metadata["error_location"] = location
            except (OSError, ValueError, json.JSONDecodeError):
                pass
            print(json.dumps(metadata), flush=True)
            raise RuntimeError("qa_startup_failed")
        try:
            proof = verify_launcher()
            if proof["instance"] == instance:
                return proof
        except RuntimeError:
            pass
        time.sleep(0.2)
    # Never signal a PID, including a Python venv redirector on Windows.
    STATE.parent.mkdir(parents=True, exist_ok=True)
    stop_marker(instance).touch()
    print(json.dumps({"startup_child": "timeout", "still_running": child.poll() is None}), flush=True)
    raise RuntimeError("qa_startup_timeout")


def stop():
    # A deployment-safe QA migration may need to stop the immediately previous
    # schema revision. Health and normal verification remain pinned to 0030.
    proof = verify_launcher(allow_previous_revision=True)
    stop_marker(proof["instance"]).touch()
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        if not STATE.exists():
            return {"stopped": True, "pid": proof["pid"], "instance": proof["instance"]}
        time.sleep(0.2)
    raise RuntimeError("qa_shutdown_timeout")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", type=str.lower,
                        choices=("start", "health", "stop", "recover-orphan", "_serve"))
    action = parser.parse_args(argv).action
    with RedactedFailure() as failure:
        result = {"start": start, "health": verify_launcher, "stop": stop,
                  "recover-orphan": recover_orphan, "_serve": serve}[action]()
        if result is not None:
            print(json.dumps(result, sort_keys=True))
        return 0
    if action == "_serve":
        destination = os.environ.get("SOCIALONE_QA_STARTUP_DIAGNOSTIC")
        if destination:
            try:
                detail = {"error_type": failure.error_type}
                if failure.error_location:
                    detail["error_location"] = failure.error_location
                if failure.error_code is not None:
                    detail["error_code"] = failure.error_code
                Path(destination).write_text(json.dumps(detail) + "\n", encoding="utf-8")
            except OSError:
                pass
    print(json.dumps({"error": "qa_" + action + "_failed"}))
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
