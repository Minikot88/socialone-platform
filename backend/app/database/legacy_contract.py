"""SQLAlchemy bridge for existing domain functions during migration."""
import re
import sqlite3
from collections.abc import Iterator, Mapping
from contextlib import ExitStack
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.engine import Connection, CursorResult, Row
from sqlalchemy.exc import IntegrityError

from app.coupons import coupon_discount

# Only identity-backed inserts whose callers read the generated ID.
RETURNS_ID = {
    "announcements", "faq", "game_orders", "game_packages", "orders",
    "services", "staff_roles", "tickets", "users",
}


class DomainRow(Mapping):
    def __init__(self, row: Row):
        self._values = tuple(self._convert(value) for value in row)
        self._data = dict(zip(row._mapping.keys(), self._values))

    @staticmethod
    def _convert(value):
        if isinstance(value, datetime):
            return value.astimezone(timezone.utc).isoformat(sep=" ", timespec="seconds").removesuffix("+00:00")
        if isinstance(value, Decimal) and value == value.to_integral_value():
            return int(value)
        return value

    def __getitem__(self, index):
        return self._data[index] if isinstance(index, str) else self._values[index]

    def __iter__(self) -> Iterator:
        return iter(self._data)

    def __len__(self) -> int:
        return len(self._values)


class DomainResult:
    def __init__(self, cursor: CursorResult | None = None, lastrowid: int | None = None):
        self.cursor = cursor
        self.lastrowid = lastrowid
        self.rowcount = cursor.rowcount if cursor is not None else 0

    def fetchone(self) -> DomainRow | None:
        if self.cursor is None:
            raise RuntimeError("This statement does not return rows")
        row = self.cursor.fetchone()
        return DomainRow(row) if row is not None else None

    def __iter__(self) -> Iterator[DomainRow]:
        if self.cursor is None:
            raise RuntimeError("This statement does not return rows")
        return (DomainRow(row) for row in self.cursor)

    def fetchall(self) -> list[DomainRow]:
        return list(self)


def postgres_sql(sql: str) -> str:
    query = sql.strip()
    ignore = query.startswith("INSERT OR IGNORE ")
    if ignore:
        query = query.replace("INSERT OR IGNORE ", "INSERT ", 1) + " ON CONFLICT DO NOTHING"
    query = query.replace("date('now','+7 hours')", "(now() AT TIME ZONE 'Asia/Bangkok')::date::text")
    query = query.replace("datetime('now',?)", "(now() + CAST(? AS interval))")
    query = query.replace("? < datetime('now','-1 day')", "CAST(? AS timestamptz) < now() - interval '1 day'")
    query = query.replace("action GLOB 'game_*'", "left(action,5) = 'game_'")
    query = query.replace("image_url IS excluded.image_url", "game_products.image_url IS NOT DISTINCT FROM excluded.image_url")
    query = query.replace("THEN approved_image END", "THEN game_products.approved_image END")
    # Escape the driver marker before introducing PostgreSQL positional parameters.
    return query.replace("%", "%%").replace("?", "%s")


class DomainConnection:
    def __init__(self, connection: Connection, *, provider_read_locks: ExitStack | None = None):
        self.connection = connection
        self.provider_read_locks = provider_read_locks

    def execute(self, sql: str, params=()) -> DomainResult:
        if sql == "BEGIN IMMEDIATE":
            # Preserve the legacy single-writer semantics across web and workers.
            self.connection.exec_driver_sql("SELECT pg_advisory_xact_lock(246271319401)")
            return DomainResult()
        query = postgres_sql(sql)
        inserted = re.match(r"INSERT INTO (\w+)\b", query, re.IGNORECASE)
        returning_id = inserted and inserted.group(1).lower() in RETURNS_ID
        if returning_id:
            query += " RETURNING id"
        try:
            cursor = self.connection.exec_driver_sql(query, tuple(params))
            if returning_id:
                return DomainResult(lastrowid=cursor.scalar())
            return DomainResult(cursor)
        except IntegrityError as error:
            # Existing route handlers convert expected constraint rejections to API errors.
            raise sqlite3.IntegrityError("PostgreSQL rejected the constraint") from error

    def try_catalog_sync(self, provider: str) -> bool:
        return self.connection.exec_driver_sql(
            "SELECT pg_try_advisory_xact_lock(246271319, hashtext(%s))", (provider,),
        ).scalar_one()

    def executemany(self, sql: str, params) -> None:
        rows = [tuple(row) for row in params]
        if rows:
            self.connection.exec_driver_sql(postgres_sql(sql), rows)

    def coupon_discount(self, code, uid, subtotal, *, game_id=None, lock=False):
        if lock:
            self.execute('SELECT id FROM users WHERE id=? FOR UPDATE', (uid,))
        return coupon_discount(self.connection, code, uid, subtotal, game_id=game_id, lock=lock)

    def commit(self) -> None:
        self.connection.commit()

    def rollback(self) -> None:
        self.connection.rollback()
