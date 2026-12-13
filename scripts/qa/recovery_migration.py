"""Generate the pinned PostgreSQL 0027 to 0028 recovery SQL offline."""

import re
from hashlib import sha256
from io import StringIO
from pathlib import Path
from types import ModuleType

from alembic import __version__ as alembic_version
from alembic.operations import Operations
from alembic.runtime.migration import MigrationContext, MigrationStep
from alembic.script.base import Script
from alembic.script.revision import Revision, RevisionMap
from sqlalchemy import __version__ as sqlalchemy_version

START = "0027_studio_locales"
END = "0028_source_registry"
SOURCE_SHA256 = "4c0fb1283d891f77c73def4db6afd43d9021ca5602247e399f6a937f2f2d8bf9"
SOURCE = Path(__file__).resolve().parents[2] / "backend" / "migrations" / "versions" / f"{END}.py"


def revision_guard(expected: str) -> str:
    return f"""DO $recovery_revision$
BEGIN
    IF (SELECT array_agg(version_num::text) FROM public.alembic_version)
        IS DISTINCT FROM ARRAY['{expected}']::text[] THEN
        RAISE EXCEPTION 'Recovery migration requires revision {expected}';
    END IF;
END;
$recovery_revision$"""


def migration_sql() -> bytes:
    """Render the verified migration and Alembic's version update in memory."""
    if (alembic_version, sqlalchemy_version) != ("1.20.1", "2.0.59"):
        raise RuntimeError("Recovery SQL requires the pinned Alembic and SQLAlchemy versions")
    source = SOURCE.read_bytes()
    if sha256(source).hexdigest() != SOURCE_SHA256:
        raise RuntimeError("Recovery migration source SHA-256 mismatch")

    module = ModuleType(END)
    exec(compile(source, str(SOURCE), "exec"), module.__dict__)
    if (module.down_revision, module.revision) != (START, END):
        raise RuntimeError("Unexpected recovery migration revision pair")
    script = Script(module, END, SOURCE)
    revisions = RevisionMap(lambda: iter((Revision(START, None), script)))
    if revisions.heads != (END,):
        raise RuntimeError("Unexpected Alembic offline destination revision")

    def upgrade_steps(heads, _context):
        if heads != (START,):
            raise RuntimeError("Unexpected Alembic offline starting revision")
        return (MigrationStep.upgrade_from_script(revisions, script),)

    buffer = StringIO()
    context = MigrationContext.configure(
        dialect_name="postgresql",
        opts={
            "as_sql": True,
            "transactional_ddl": True,
            "starting_rev": START,
            "destination_rev": END,
            "version_table_schema": "public",
            "output_buffer": buffer,
            "fn": upgrade_steps,
        },
    )
    module.op = Operations(context)
    with context.begin_transaction():
        context.execute("SET LOCAL search_path TO public")
        context.execute("LOCK TABLE public.alembic_version IN SHARE ROW EXCLUSIVE MODE")
        context.execute(revision_guard(START))
        context.run_migrations()
        context.execute(revision_guard(END))

    sql = buffer.getvalue()
    trigger_tables = set(re.findall(r"^CREATE TRIGGER record_source_change .* ON ([a-z_]+)$", sql, re.MULTILINE))
    bump = f"UPDATE public.alembic_version SET version_num='{END}' WHERE public.alembic_version.version_num = '{START}';"
    if (
        not sql.startswith("BEGIN;\n")
        or not sql.rstrip().endswith("COMMIT;")
        or len(trigger_tables) != 10
        or sql.count("CREATE TRIGGER record_source_change ") != 10
        or sql.count(bump) != 1
    ):
        raise RuntimeError("Generated recovery SQL failed structural validation")
    return sql.encode("utf-8")
