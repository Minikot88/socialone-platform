"""Use the established V4 session and staff permissions for marketplace routes."""
from contextlib import AbstractContextManager, contextmanager
from typing import Any, Literal, cast, overload

from fastapi import HTTPException, Request
from sqlalchemy.engine import Connection
from sqlalchemy.exc import SQLAlchemyError

import server as legacy
from app.api.v1.compatibility import RouteContext
from app.database.legacy_contract import DomainConnection


@overload
def marketplace(request: Request, *, permission: str | None = None, public: Literal[False] = False,
                staff_or_customer: str | None = None, staff: bool = False,
                signed_in: bool = False) -> AbstractContextManager[tuple[Connection, dict[str, Any]]]: ...


@overload
def marketplace(request: Request, *, public: Literal[True], permission: str | None = None,
                staff_or_customer: str | None = None, staff: bool = False) -> AbstractContextManager[tuple[Connection, None]]: ...


@contextmanager
def marketplace(request: Request, *, permission: str | None = None, public: bool = False,
                staff_or_customer: str | None = None, staff: bool = False, signed_in: bool = False):
    try:
        with request.app.state.engine.begin() as connection:
            account = None
            if not public:
                account = cast(dict[str, Any], RouteContext(request).session(
                    DomainConnection(connection), csrf=request.method != "GET",
                ))
                if (staff or permission) and (account["role"] != "admin"
                                               or (permission and permission not in account["permissions"])):
                    raise HTTPException(403, "บัญชีนี้ไม่มีสิทธิ์จัดการรายการ")
                if not (staff or permission or signed_in) and account["role"] != "customer" and not (
                    staff_or_customer and account['role'] == 'admin' and staff_or_customer in account['permissions']
                ):
                    raise HTTPException(403, "ต้องใช้บัญชีลูกค้า")
            yield connection, account
    except legacy.ApiError as error:
        raise HTTPException(error.code, error.message) from None
    except SQLAlchemyError as error:
        request.state.error_class = type(error).__name__
        raise HTTPException(500, "เกิดข้อผิดพลาดฐานข้อมูล") from None

