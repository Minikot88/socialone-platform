"""Explicit HTTP contracts for the remaining shared Python domain operations.

The domain still supports the standalone SQLite application. Only these named
operations are reachable from PostgreSQL, so adding a legacy handler cannot
inadvertently publish a new FastAPI endpoint.
"""

import sqlite3

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from pydantic import BaseModel, ValidationError
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

import game_topup
import server as legacy
from app.api.v1 import (
    account_contracts,
    admin_contracts,
    game_contracts,
    order_contracts,
)
from app.api.v1.compatibility import (
    RouteContext,
    bounded_json_request,
    call_domain,
    request_parameters,
)
from app.api.v1.contracts import ErrorResponse, Login
from app.database.legacy_contract import DomainConnection
from app.merchandising import require_visible
from app.publication import fixture_mode, native_preview


class LegacyHealth(BaseModel):
    application: str
    status: str
    mode: str
    instance_pid: int


class DomainRoute(APIRoute):
    """Apply bounded JSON/query parsing and preserve the original error envelope."""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def handle(request: Request):
            if request.method == "POST":
                request = await bounded_json_request(request)
            else:
                params = await request_parameters(request)
                if not self.path.endswith("/mock-status") and any(len(v) > 1 for v in params.values()):
                    raise HTTPException(400, "คำขอไม่ถูกต้อง")
            try:
                return await handler(request)
            except RequestValidationError:
                status = 422 if self.path.endswith("/login") else 400
                raise HTTPException(status, "ข้อมูลคำขอไม่ถูกต้อง") from None

        return handle


router = APIRouter(
    route_class=DomainRoute,
    responses={code: {"model": ErrorResponse} for code in (413, 415, 501, 504)},
)


def _read(resource, query_type, result_type):
    def read(request: Request, query: BaseModel = Query()):
        params = query.model_dump(exclude_unset=True)
        values = {k: v if isinstance(v, list) else [v] for k, v in params.items() if v is not None}
        return call_domain(request, resource, values, result_type)

    # FastAPI inspects the concrete DTO at registration, before dependency analysis.
    read.__annotations__["query"] = query_type
    return read


def _write(resource, body_type, result_type):
    def write(request: Request, body: BaseModel):
        values = body.model_dump(exclude_unset=True)
        if isinstance(body, Login):
            values["password"] = body.password.get_secret_value()
        return call_domain(request, resource, values, result_type)

    write.__annotations__["body"] = body_type
    return write


def game_order(request: Request, body: game_contracts.GameOrderRequest) -> game_contracts.GameOrderResponse:
    # Preview remains read-only even with a browser exercise ticket.
    if native_preview():
        raise HTTPException(409, "แค็ตตาล็อกนี้เปิดให้ดูข้อมูลเท่านั้น")
    if not fixture_mode():
        raise HTTPException(403, "รายการจำลองใช้ได้เฉพาะในสภาพแวดล้อมทดสอบ")

    try:
        with request.app.state.engine.begin() as connection:
            db = DomainConnection(connection)
            db.execute("BEGIN IMMEDIATE")
            actor = RouteContext(request).session(db, csrf=True)
            package_id = legacy.integer(body.package_id, 1, 2**31 - 1, "แพ็กเกจ")
            replay = connection.scalar(text("""
                SELECT 1 FROM game_orders WHERE user_id=:user AND mode=:mode AND reference=:reference
            """), {"user": actor["id"], "mode": body.mode, "reference": body.reference})
            # Previously accepted requests can be replayed after publication changes.
            if replay is None:
                package = connection.execute(text("""
                    SELECT game_id FROM game_packages WHERE id=:id AND available=1 AND published=1
                """), {"id": package_id}).mappings().first()
                if package is None:
                    raise HTTPException(404, "ไม่พบแพ็กเกจที่เปิดขาย")
                require_visible(connection, "package", package_id)
                require_visible(connection, "game", package["game_id"])
            result = game_topup.mock_buy(db, actor, body.model_dump(exclude_unset=True), legacy)
            try:
                return game_contracts.GameOrderResponse.model_validate(result)
            except ValidationError:
                request.state.error_class = "DomainResponseValidationError"
                raise HTTPException(500, "ข้อมูลตอบกลับไม่ถูกต้อง") from None
    except legacy.ApiError as error:
        raise HTTPException(error.code, error.message) from None
    except ValueError:
        raise HTTPException(400, "คำขอไม่ถูกต้อง") from None
    except (SQLAlchemyError, sqlite3.Error) as error:
        request.state.error_class = type(error).__name__
        raise HTTPException(500, "เกิดข้อผิดพลาดฐานข้อมูล") from None


def _register(method, resource, models, tag):
    input_type, result_type = models
    if method == "POST" and resource == "game-order":
        endpoint = game_order
    else:
        endpoint = (_read if method == "GET" else _write)(resource, input_type, result_type)
    name = method.lower() + "_" + resource.replace("/", "_").replace("-", "_")
    # Keep the existing native versioned health and typed quote handlers.
    for prefix in ("/api/v1/", "/api/"):
        versioned = prefix == "/api/v1/"
        if versioned and resource in {"health", "game-quote"}:
            continue
        router.add_api_route(
            prefix + resource, endpoint, methods=[method], tags=[tag],
            response_model=result_type, response_model_exclude_unset=True,
            name=name if versioned else "legacy_" + name, include_in_schema=versioned,
        )


_register("GET", "health", (account_contracts.EmptyAccountInput, LegacyHealth), "Health")
_register("POST", "login", (Login, account_contracts.RegisteredAccount), "Account")
for _tag, _contracts in (
    ("Account", account_contracts),
    ("Orders and wallet", order_contracts),
    ("Game top-up", game_contracts),
    ("Administration", admin_contracts),
):
    for _method, _models in (("GET", _contracts.GET), ("POST", _contracts.POST)):
        for _resource, _pair in _models.items():
            _register(_method, _resource, _pair, _tag)
