from unittest.mock import Mock

import pytest

from app import publication
from app.api.v1 import content


@pytest.fixture
def main(monkeypatch):
    monkeypatch.setenv("SOCIALONE_LOCAL_STOREFRONT", "1")
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "8000")
    monkeypatch.setenv("SOCIALONE_DATABASE_URL", "postgresql+psycopg://socialone_app:unused@postgres/socialone_db")
    monkeypatch.setenv("SOCIALONE_FIXTURES", "0")
    monkeypatch.setenv("SOCIALONE_REHEARSAL", "0")


def test_main_examples_no_fixture_writes(main):
    db = Mock()
    db.execute.return_value.mappings.return_value = []
    rows = content.sample_article_rows(db)
    assert len(rows) == 24 and all(r["is_sample"] for r in rows)
    assert not publication.fixture_mode()
    assert not publication.native_preview()


@pytest.mark.parametrize(("key", "value"), [
    ("SOCIALONE_HTTP_PORT", "18014"),
    ("SOCIALONE_HTTP_PORT", "18015"),
    ("SOCIALONE_LOCAL_STOREFRONT", "0"),
    ("SOCIALONE_DATABASE_URL", "postgresql+psycopg://socialone_app:unused@postgres/other"),
    ("SOCIALONE_FIXTURES", "1"),
    ("SOCIALONE_REHEARSAL", "1"),
])
def test_main_samples_restricted(main, monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    assert not publication.local_storefront()
    assert content.sample_article_rows(Mock()) == []
