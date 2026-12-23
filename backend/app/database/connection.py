"""PostgreSQL is the data store for the V4 runtime."""
import os

from sqlalchemy import create_engine, make_url
from sqlalchemy.engine import URL, Engine

REVISION = "0031_social_catalog_metadata"
SOCIAL_REJECTION_REVISION = "0032_social_catalog_rejected"
RUNTIME_REVISIONS = frozenset({REVISION, SOCIAL_REJECTION_REVISION})


def database_url(variable: str = "SOCIALONE_DATABASE_URL") -> URL:
    value = os.environ.get(variable)
    if not value:
        raise RuntimeError(f"{variable} must identify the isolated SocialOne PostgreSQL database")
    url = make_url(value)
    if url.drivername != "postgresql+psycopg" or url.query or not url.password:
        raise RuntimeError(f"{variable} must use a credentialed PostgreSQL URL without query parameters")

    compose_target = (
        url.host == "postgres"
        and url.port in (None, 5432)
        and url.database == "socialone_db"
        and url.username in {"socialone_app", "socialone_migrator"}
    )
    rehearsal_target = (
        os.environ.get("SOCIALONE_REHEARSAL") == "1"
        and os.environ.get("SOCIALONE_HTTP_PORT") == "18015"
        and url.host in {"127.0.0.1", "localhost"}
        and url.port == 55433
        and url.database == "socialone_r2_rehearsal"
        and url.username in {"socialone_app", "socialone_migrator"}
    )
    aiven_runtime_target = (
        os.environ.get("SOCIALONE_AIVEN_SHARED_DEV") == "1"
        and variable == "SOCIALONE_DATABASE_URL"
        and url.host == "socialone-postgres-socialone.e.aivencloud.com"
        and url.port == 25289
        and url.database == "socialone_db"
        and url.username == "socialone_app"
    )
    aiven_migration_target = (
        os.environ.get("SOCIALONE_AIVEN_MIGRATION_DEPLOY") == "1"
        and variable == "SOCIALONE_MIGRATION_DATABASE_URL"
        and url.host == "socialone-postgres-socialone.e.aivencloud.com"
        and url.port == 25289
        and url.database == "socialone_db"
        and url.username == "socialone_migrator"
    )
    if not (compose_target or rehearsal_target or aiven_runtime_target or aiven_migration_target):
        raise RuntimeError(f"{variable} must target the private Compose database, isolated rehearsal database, or explicitly enabled SocialOne Aiven database")
    if aiven_runtime_target or aiven_migration_target:
        ca_file = os.environ.get("SOCIALONE_AIVEN_CA_FILE")
        if not ca_file or not os.path.isfile(ca_file) or not os.access(ca_file, os.R_OK):
            raise RuntimeError("SOCIALONE_AIVEN_CA_FILE must point to a readable Aiven CA certificate")
    return url


def build_engine(variable: str = "SOCIALONE_DATABASE_URL") -> Engine:
    url = database_url(variable)
    is_aiven = url.host == "socialone-postgres-socialone.e.aivencloud.com"
    pool_size = int(os.environ.get("SOCIALONE_DB_POOL_SIZE", "3"))
    if not 1 <= pool_size <= 3:
        raise RuntimeError("SOCIALONE_DB_POOL_SIZE must be between 1 and 3; max_overflow adds at most two connections")
    connect_args = {"connect_timeout": 4, "options": "-c timezone=UTC -c statement_timeout=15000"}
    if is_aiven:
        connect_args["sslmode"] = "verify-full"
        connect_args["sslrootcert"] = os.environ["SOCIALONE_AIVEN_CA_FILE"]
    return create_engine(
        url,
        hide_parameters=True,
        pool_pre_ping=True,
        pool_size=pool_size,
        max_overflow=2,
        pool_timeout=5,
        connect_args=connect_args,
    )
