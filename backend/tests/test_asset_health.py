"""Licensing cannot substitute for transport checks, and health never approves rights."""
from types import SimpleNamespace
from uuid import uuid4

from sqlalchemy import text

from app.main import app
from app.workers.game_content import check_asset_health


def test_broken_approved_asset_is_disabled_and_recovery_needs_review(client, monkeypatch):
    url = 'https://cdn.24term.in.th/health-' + uuid4().hex + '.webp'
    with app.state.engine.begin() as db:
        aid = db.scalar(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,status)
            VALUES('game','20','gallery',:url,'Isolated fixture','https://24term.in.th/developer','approved') RETURNING id"""), {'url': url})
    status = 404
    class Client:
        def __init__(self, **_): pass
        def __enter__(self): return self
        def __exit__(self, *_): pass
        def head(self, candidate):
            assert candidate == url
            return SimpleNamespace(status_code=status,headers={'content-type':'image/webp' if status==200 else 'text/html'})
    monkeypatch.setattr('app.workers.game_content.httpx.Client', Client)
    with app.state.engine.begin() as db:
        assert check_asset_health(db, aid) == 1
        assert db.scalar(text('SELECT status FROM media_assets WHERE id=:id'), {'id': aid}) == 'disabled'
        db.execute(text("UPDATE media_assets SET status='pending',health_checked_at=now()-interval '2 minutes' WHERE id=:id"), {'id': aid})
    status = 200
    with app.state.engine.begin() as db:
        assert check_asset_health(db, aid) == 1
        row = db.execute(text('SELECT status,http_status FROM media_assets WHERE id=:id'), {'id': aid}).one()
        assert row == ('pending',200)
