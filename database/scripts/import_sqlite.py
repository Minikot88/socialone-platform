"""One-time import of a verified SocialOne schema 7 snapshot into empty PostgreSQL."""
import argparse
import hashlib
import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import MetaData, func, select, text
from sqlalchemy.dialects.postgresql import TIMESTAMP
from sqlalchemy.engine import Connection

from app.database.connection import build_engine


def identifier(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def convert_row(table, record) -> dict:
    result = dict(record)
    for column in table.columns:
        value = result[column.name]
        if value is not None and isinstance(column.type, TIMESTAMP):
            timestamp = datetime.fromisoformat(value)
            result[column.name] = (
                timestamp.replace(tzinfo=timezone.utc) if timestamp.tzinfo is None
                else timestamp.astimezone(timezone.utc)
            )
    return result


def import_snapshot(source: sqlite3.Connection, target: Connection, digest: str) -> dict:
    target.execute(text("LOCK TABLE sqlite_imports IN ACCESS EXCLUSIVE MODE"))
    recorded = target.scalar(text("SELECT snapshot_sha256 FROM sqlite_imports"))
    if recorded:
        if recorded != digest:
            raise RuntimeError("This database contains a different source snapshot")
        return {"status": "already_imported", "snapshot_sha256": digest}
    if target.scalar(text("SELECT version_num FROM alembic_version")) != "0001_sqlite7":
        raise RuntimeError("Import the legacy snapshot at 0001_sqlite7 before applying additive migrations")

    names = {name for name, in source.execute(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )}
    metadata = MetaData()
    metadata.reflect(bind=target)
    tables = [table for table in metadata.sorted_tables if table.name in names]
    expected_names = set(metadata.tables) - {"alembic_version", "sqlite_imports"}
    if names != expected_names:
        raise RuntimeError("Snapshot tables differ from the Alembic schema")
    for table in tables:
        target.execute(text(f"LOCK TABLE {identifier(table.name)} IN ACCESS EXCLUSIVE MODE"))
        if target.scalar(select(table).limit(1)) is not None:
            raise RuntimeError(f"Target table must be empty: {table.name}")

    # Existing history is imported directly. Application triggers resume before commit.
    target.execute(text("ALTER TABLE orders DISABLE TRIGGER record_order_creation"))
    counts = {}
    for table in tables:
        query = f"SELECT * FROM {identifier(table.name)}"
        source_cursor = source.execute(query)
        if {column[0] for column in source_cursor.description} != set(table.columns.keys()):
            raise RuntimeError(f"Column mismatch: {table.name}")
        counts[table.name] = 0
        while batch := source_cursor.fetchmany(1000):
            target.execute(table.insert(), [convert_row(table, row) for row in batch])
            counts[table.name] += len(batch)
        if target.scalar(select(func.count()).select_from(table)) != counts[table.name]:
            raise RuntimeError(f"Row count mismatch: {table.name}")
        keys = [column.name for column in table.primary_key]
        order = ", ".join(map(identifier, keys))
        # Compare types, values and leading zeros without logging row contents.
        imported = target.execute(select(table).order_by(*table.primary_key.columns)).mappings()
        # Collations can differ between engines. Compare each PK in its original representation.
        rows_by_key = {tuple(row[key] for key in keys): dict(row) for row in imported}
        for original in source.execute(f"{query} ORDER BY {order}"):
            expected = convert_row(table, original)
            if rows_by_key.get(tuple(expected[key] for key in keys)) != expected:
                raise RuntimeError(f"Record mismatch: {table.name}")
        for column in table.columns:
            if column.identity is not None:
                next_id = (target.scalar(select(func.max(column))) or 0) + 1
                target.execute(text(
                    f"ALTER TABLE {identifier(table.name)} ALTER COLUMN "
                    f"{identifier(column.name)} RESTART WITH {next_id:d}"
                ))

    target.execute(text("ALTER TABLE orders ENABLE TRIGGER record_order_creation"))
    differences = target.scalar(text("""
        SELECT count(*) FROM users u LEFT JOIN (
            SELECT user_id, sum(amount) AS total FROM ledger GROUP BY user_id
        ) l ON l.user_id=u.id WHERE u.balance <> coalesce(l.total,0)
    """))
    if differences:
        raise RuntimeError(f"Wallet reconciliation differences: {differences}")
    target.execute(text("INSERT INTO sqlite_imports(snapshot_sha256) VALUES(:digest)"), {"digest": digest})
    return {
        "status": "imported", "snapshot_sha256": digest, "rows": counts,
        "wallet_differences": differences,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--sha256", required=True)
    args = parser.parse_args()
    # immutable=1 only for the standalone, checkpointed and hash-verified snapshot.
    snapshot = args.snapshot.resolve(strict=True)
    if any(snapshot.with_name(snapshot.name + suffix).exists() for suffix in ("-wal", "-journal")):
        raise SystemExit("Use the standalone SQLite backup, without WAL/journal sidecars")
    with snapshot.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    if digest != args.sha256.lower():
        raise SystemExit("SQLite snapshot SHA-256 mismatch")
    engine = build_engine("SOCIALONE_MIGRATION_DATABASE_URL")
    try:
        with closing(sqlite3.connect(snapshot.as_uri() + "?mode=ro&immutable=1", uri=True)) as source:
            source.row_factory = sqlite3.Row
            if (source.execute("PRAGMA user_version").fetchone()[0] != 7
                    or [tuple(row) for row in source.execute("PRAGMA integrity_check")] != [("ok",)]
                    or source.execute("PRAGMA foreign_key_check").fetchone() is not None):
                raise SystemExit("SQLite snapshot must have schema 7 and pass integrity and FK checks")
            with engine.begin() as target:
                result = import_snapshot(source, target, digest)
        print(json.dumps(result, sort_keys=True))
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
