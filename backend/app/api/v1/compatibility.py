"""Reuse tested domain rules while moving the request and storage layers."""
import sqlite3
from contextlib import ExitStack
from email.message import Message
from socketserver import BaseServer
from urllib.parse import parse_qs

from argon2 import PasswordHasher
from fastapi import HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ValidationError
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

import access
import server as legacy
from app.database.legacy_contract import DomainConnection
from app.merchandising import require_visible
from app.publication import (
    active_exercise_game,
    fixture_mode,
    native_preview,
    test_financial_data_class,
)
from socialone import session_digest

MAIN_HTTP_PORT = 8000
COOKIE_NAME = "socialone_v4_session"
PASSWORD_HASHER = PasswordHasher()

SIMULATOR_MUTATIONS = frozenset({
    "payment", "topup", "admin/wallet-adjust",  # Test credit and adjustments.
    "order", "mock-orders", "cancel", "order-action", "admin/advance",  # Simulated social orders.
    "game-order", "admin/game-fixture", "admin/game-finalize",  # Simulated game orders and catalog fixtures.
})

NATIVE_SIMULATION_SERVICES = {
    101: "Social Profile Review",
    102: "Content Audit",
    103: "Campaign Planning",
    104: "Analytics Report",
}


def session_cookie_name(request: Request) -> str:
    # Cookies are shared across ports on the same host. Keep the main runtime
    # separate from the existing rollback and rehearsal cookie.
    if getattr(request.state, "http_port", None) == MAIN_HTTP_PORT:
        return f"{COOKIE_NAME}_{MAIN_HTTP_PORT}"
    return COOKIE_NAME


def request_session_token(request: Request) -> str:
    return request.cookies.get(session_cookie_name(request), "")


def native_simulation_services(rows: list[dict]) -> list[dict]:
    """Expose only the four seeded, non-provider examples in native QA browsing."""
    public_fields = (
        "id", "name", "platform", "category", "description", "price", "unit",
        "minimum", "maximum", "active", "refill", "cancel",
    )
    result = []
    for row in rows:
        sid = row.get("id")
        if (type(sid) is not int or sid not in NATIVE_SIMULATION_SERVICES
                or row.get("name") != NATIVE_SIMULATION_SERVICES[sid]
                or row.get("external_id") is not None or row.get("source") != "mock" or not row.get("active")):
            continue
        result.append({**{field: row[field] for field in public_fields if field in row}, "is_sample": True})
    return result


class RouteContext(legacy.Handler):
    def __init__(self, request: Request):
        self.request = request
        self.headers = Message()
        for name, value in request.headers.items():
            self.headers[name] = value
        # BaseServer carries legacy route metadata; it does not bind a socket.
        self.server = BaseServer(("127.0.0.1", "v4"), legacy.Handler)
        self.session_token = request_session_token(request)

    def cookie(self) -> str:
        return self.session_token

    def auth_rate_limit_peer(self) -> str:
        peer = self.request.client.host if self.request.client else None
        return legacy.socialone.limits.peer_identity(
            peer, self.request.headers.getlist(legacy.socialone.RATE_LIMIT_CLIENT_HEADER),
        )


def call_domain(
    request: Request, path: str, data: dict, response_type: type[BaseModel] | None = None,
) -> JSONResponse:
    if request.method == "POST" and path in {"game-quote", "game-order"} and native_preview():
        raise HTTPException(409, "แค็ตตาล็อกนี้เปิดให้ดูข้อมูลเท่านั้น")
    if request.method == "POST" and path in SIMULATOR_MUTATIONS and not fixture_mode():
        raise HTTPException(403, "รายการจำลองใช้ได้เฉพาะในสภาพแวดล้อมทดสอบ")
    handler = RouteContext(request)
    try:
        # Provider snapshots stay under their process locks until the response
        # is validated and committed, or the connection rolls back on failure.
        with ExitStack() as provider_read_locks, request.app.state.engine.connect() as connection:
            if request.method == "POST" and path in {"admin/provider", "admin/game-provider"}:
                db = DomainConnection(connection, provider_read_locks=provider_read_locks)
            else:
                db = DomainConnection(connection)
            if request.method == "POST" and path in {"quote", "order", "mock-orders"} and native_preview(request):
                # Keep visibility and simulation on the same seed set. Acquire
                # the normal transaction lock before checking the row for writes.
                if path != "quote":
                    db.execute("BEGIN IMMEDIATE")
                handler.session(db, csrf=True)
                sid = legacy.integer(data.get("service_id"), 1, 2**31 - 1, "บริการ")
                row = db.execute("""SELECT name FROM services
                    WHERE id=? AND active=1 AND external_id IS NULL FOR SHARE""", (sid,)).fetchone()
                if not row or NATIVE_SIMULATION_SERVICES.get(sid) != row["name"]:
                    raise HTTPException(409, "บริการนี้ไม่อยู่ในรายการจำลอง")
            if request.method == 'POST' and path in {'game-quote', 'game-order'}:
                if path == 'game-order':
                    db.execute("BEGIN IMMEDIATE")
                actor = handler.session(db, csrf=True)
                package_id = legacy.integer(data.get('package_id'), 1, 2**31 - 1, 'แพ็กเกจ')
                replay = False
                if path == 'game-order' and actor:
                    replay = connection.execute(text("SELECT 1 FROM game_orders WHERE user_id=:user AND mode=:mode AND reference=:reference"),
                        {'user': actor['id'], 'mode': str(data.get('mode', 'MOCK')), 'reference': str(data.get('reference', ''))}).scalar() is not None
                if not replay:
                    package = connection.execute(text('SELECT game_id FROM game_packages WHERE id=:id AND available=1 AND published=1'),
                                                 {'id': package_id}).mappings().first()
                    if package is None:
                        raise HTTPException(404, 'ไม่พบแพ็กเกจที่เปิดขาย')
                    require_visible(connection, 'package', package_id)
                    require_visible(connection, 'game', package['game_id'])
            if path == "admin/backup" and request.method == "POST":
                account = handler.session(db, csrf=True)
                if account is None:
                    raise HTTPException(401, 'ต้องเข้าสู่ระบบ')
                if not account["is_owner"]:
                    raise HTTPException(403, "ต้องใช้บัญชี Owner")
                raise HTTPException(501, "ใช้เครื่องมือสำรอง PostgreSQL จากเครื่อง Local")
            if request.method == "POST" and path in {"login", "register", "logout"}:
                db.execute("BEGIN IMMEDIATE")
            direct_publication = {'admin/catalog': 'active', 'admin/service': 'active', 'admin/game-image': 'approve'}
            if request.method == 'POST' and path in direct_publication and data.get(direct_publication[path]) in (1, '1'):
                actor = handler.session(db, csrf=True)
                if actor is None:
                    raise HTTPException(401, 'ต้องเข้าสู่ระบบ')
                access.authorize_admin(actor, 'POST', path, legacy)
                if not (fixture_mode() and actor['is_owner']):
                    raise HTTPException(409, 'ส่งฉบับร่างเพื่อตรวจและอนุมัติจาก Admin Center')
            if request.method == "POST" and path == "password":
                db.execute("BEGIN IMMEDIATE")
                connection.execute(text('''DELETE FROM customer_password_resets WHERE user_id=(
                    SELECT user_id FROM sessions WHERE token=:token)'''),
                    {'token': session_digest(handler.session_token)})
            if path == "game-store" and request.method == "GET" and native_preview():
                data = {**data, "_qa_exercise_game": active_exercise_game(request)}
            result, cookie = handler.route(db, request.method, "/api/" + path, data)
            if request.method == "POST" and path == "login" and result.get("user"):
                connection.execute(text("INSERT INTO security_login_events(user_id,outcome) VALUES(:user,'success')"),
                                   {"user": result["user"]["id"]})
            if path == 'admin/dashboard' and 'revenue' in result['stats']:
                stats = result['stats']
                stats['test_revenue'] = stats.pop('revenue')
                stats['test_gross_profit'] = stats.pop('gross_profit')
                stats['test_data_class'] = test_financial_data_class()
            if path == "services" and request.method == "GET" and native_preview(request):
                result["services"] = native_simulation_services(result.get("services", []))
            if path == "game-store" and request.method == "GET" and native_preview():
                # The preview reads reviewed packages only through market/catalog.
                # Even a valid exercise may not enumerate other suites' checkout records.
                code = active_exercise_game(request)
                exercise_id = connection.scalar(text("""SELECT id FROM game_products
                    WHERE provider_id='24term' AND source='live' AND category='QA' AND available=1 AND code=:code"""),
                    {"code": code}) if code else None
                result["games"] = [game for game in result["games"] if exercise_id and game["id"] == exercise_id]
            if request.method == "POST" and path in {"login", "register"}:
                account = result.get("user")
                if account:
                    stored_row = db.execute("SELECT password FROM users WHERE id=?", (account["id"],)).fetchone()
                    if stored_row is None:
                        raise HTTPException(500, 'ข้อมูลบัญชีไม่ถูกต้อง')
                    stored = stored_row[0]
                    if not isinstance(stored, str):
                        raise HTTPException(500, 'ข้อมูลบัญชีไม่ถูกต้อง')
                    if not stored.startswith("$argon2id$") or PASSWORD_HASHER.check_needs_rehash(stored):
                        db.execute(
                            "UPDATE users SET password=? WHERE id=?",
                            (PASSWORD_HASHER.hash(data["password"].strip()), account["id"]),
                        )
            if response_type is not None:
                try:
                    result = response_type.model_validate(result).model_dump(mode="json", exclude_unset=True)
                except ValidationError:
                    # Never expose response fields or private row values in errors/logs.
                    request.state.error_class = "DomainResponseValidationError"
                    raise HTTPException(500, "ข้อมูลตอบกลับไม่ถูกต้อง") from None
            headers = {"Set-Cookie": session_cookie_name(request) + cookie[len("panel_session"):]} if cookie else {}
            response = JSONResponse(jsonable_encoder(result), headers=headers)
            db.commit()
    except legacy.ApiError as error:
        if request.method == "POST" and path == "login" and error.code == 401:
            # Persist only the outcome and an internal account key when one exists.
            # Never retain the supplied email, password, client address or user agent.
            try:
                with request.app.state.engine.begin() as audit_db:
                    audit_db.execute(text("""INSERT INTO security_login_events(user_id,outcome)
                        SELECT id,'failure' FROM users WHERE lower(email)=lower(:email)
                        ON CONFLICT DO NOTHING"""), {"email": str(data.get("email", ""))})
            except SQLAlchemyError:
                request.state.error_class = "SecurityAuditWriteError"
        raise HTTPException(error.code, error.message) from None
    except ValueError:
        raise HTTPException(400, "คำขอไม่ถูกต้อง") from None
    except (SQLAlchemyError, sqlite3.Error) as error:
        request.state.error_class = type(error).__name__
        raise HTTPException(500, "เกิดข้อผิดพลาดฐานข้อมูล") from None
    return response


async def request_parameters(request: Request) -> dict:
    if request.method == "GET":
        try:
            return parse_qs(request.url.query, max_num_fields=20, keep_blank_values=True)
        except ValueError:
            raise HTTPException(400, "คำขอไม่ถูกต้อง") from None
    return await (await bounded_json_request(request)).json()


async def bounded_json_request(request: Request) -> Request:
    """Buffer at most 64 KiB and replay it through Starlette's cached JSON reader."""
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "ต้องส่ง JSON")
    payload = bytearray()
    async for chunk in request.stream():
        if len(payload) + len(chunk) > 65536:
            raise HTTPException(413, "ข้อมูลมีขนาดใหญ่เกินกำหนด")
        payload.extend(chunk)

    async def receive():
        return {"type": "http.request", "body": bytes(payload), "more_body": False}

    bounded = Request(request.scope, receive=receive)
    try:
        if isinstance(await bounded.json(), dict):
            return bounded
    except (ValueError, UnicodeError, RecursionError):
        pass
    raise HTTPException(400, "JSON ไม่ถูกต้อง")
