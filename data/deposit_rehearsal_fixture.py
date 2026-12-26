"""Run the payment cases on the disposable deposit-specific rehearsal."""
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

import server
from app.database.connection import build_engine
from app.main import app

@pytest.fixture
def client(monkeypatch):
    engine = build_engine()
    try:
        with engine.connect() as db:
            assert db.scalar(text("SELECT inet_server_port()")) == 59097
            assert db.scalar(text("SELECT current_database()")) == "socialone_restore_v4"
    finally:
        engine.dispose()
    monkeypatch.setattr(server.socialone, 'limits', server.socialone.RateLimits())
    origin = 'http://127.0.0.1:' + os.environ['SOCIALONE_HTTP_PORT']
    with TestClient(app, base_url=origin, headers={'Origin': origin}) as browser:
        yield browser
