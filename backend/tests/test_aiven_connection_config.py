import pytest
from sqlalchemy import Engine, event

from app.database.connection import build_engine, database_url


AIVEN_RUNTIME_URL = (
    "postgresql+psycopg://socialone_app:synthetic-password@"
    "socialone-postgres-socialone.e.aivencloud.com:25289/socialone_db"
)
AIVEN_MIGRATION_URL = AIVEN_RUNTIME_URL.replace("socialone_app", "socialone_migrator")


def enable_aiven(monkeypatch, tmp_path, variable="SOCIALONE_DATABASE_URL"):
    ca_file = tmp_path / "aiven-ca.pem"
    ca_file.write_text("synthetic CA certificate placeholder", encoding="utf-8")
    monkeypatch.setenv(variable, AIVEN_MIGRATION_URL if variable == "SOCIALONE_MIGRATION_DATABASE_URL" else AIVEN_RUNTIME_URL)
    monkeypatch.setenv("SOCIALONE_AIVEN_CA_FILE", str(ca_file))
    monkeypatch.setenv("SOCIALONE_DB_POOL_SIZE", "3")
    return ca_file


def test_aiven_runtime_requires_explicit_opt_in_and_readable_ca(monkeypatch, tmp_path):
    enable_aiven(monkeypatch, tmp_path)
    with pytest.raises(RuntimeError, match="explicitly enabled"):
        database_url()

    monkeypatch.setenv("SOCIALONE_AIVEN_SHARED_DEV", "1")
    assert database_url().host == "socialone-postgres-socialone.e.aivencloud.com"

    monkeypatch.setenv("SOCIALONE_AIVEN_CA_FILE", str(tmp_path / "missing.pem"))
    with pytest.raises(RuntimeError, match="readable Aiven CA"):
        database_url()


def test_aiven_runtime_engine_enforces_verified_tls_and_pool_cap(monkeypatch, tmp_path):
    ca_file = enable_aiven(monkeypatch, tmp_path)
    monkeypatch.setenv("SOCIALONE_AIVEN_SHARED_DEV", "1")

    engine = build_engine()
    try:
        assert isinstance(engine, Engine)
        assert engine.pool.size() == 3
        assert engine.pool._max_overflow == 2
        assert engine.pool.size() + engine.pool._max_overflow == 5
        seen = {}

        @event.listens_for(engine, "do_connect")
        def inspect_connect_args(_dialect, _connection_record, _cargs, cparams):
            seen.update(cparams)
            raise RuntimeError("stop before opening network")

        with pytest.raises(RuntimeError, match="stop before opening network"):
            engine.connect()
        assert seen["sslmode"] == "verify-full"
        assert seen["sslrootcert"] == str(ca_file)
    finally:
        engine.dispose()


@pytest.mark.parametrize("pool_size", ["0", "4", "not-a-number"])
def test_pool_size_cannot_exceed_three_with_two_overflow(monkeypatch, tmp_path, pool_size):
    enable_aiven(monkeypatch, tmp_path)
    monkeypatch.setenv("SOCIALONE_AIVEN_SHARED_DEV", "1")
    monkeypatch.setenv("SOCIALONE_DB_POOL_SIZE", pool_size)
    with pytest.raises((RuntimeError, ValueError)):
        build_engine()


@pytest.mark.parametrize(
    "url",
    [
        "postgresql+psycopg://masteradmin:synthetic@other-host:25289/socialone_db",
        "postgresql+psycopg://masteradmin:synthetic@socialone-postgres-socialone.e.aivencloud.com:25289/defaultdb",
        "postgresql+psycopg://masteradmin:synthetic@socialone-postgres-socialone.e.aivencloud.com:25289/socialone_db?sslmode=disable",
    ],
)
def test_aiven_runtime_rejects_other_targets_or_url_tls_overrides(monkeypatch, tmp_path, url):
    enable_aiven(monkeypatch, tmp_path)
    monkeypatch.setenv("SOCIALONE_AIVEN_SHARED_DEV", "1")
    monkeypatch.setenv("SOCIALONE_DATABASE_URL", url)
    with pytest.raises(RuntimeError):
        database_url()


def test_aiven_migration_url_requires_separate_deploy_flag(monkeypatch, tmp_path):
    enable_aiven(monkeypatch, tmp_path, "SOCIALONE_MIGRATION_DATABASE_URL")
    with pytest.raises(RuntimeError, match="explicitly enabled"):
        database_url("SOCIALONE_MIGRATION_DATABASE_URL")

    monkeypatch.setenv("SOCIALONE_AIVEN_MIGRATION_DEPLOY", "1")
    assert database_url("SOCIALONE_MIGRATION_DATABASE_URL").username == "socialone_migrator"
