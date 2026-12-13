from app.api.v1.content import _storefront_sync_metadata


class _Rows:
    def __init__(self, row):
        self.row = row

    def mappings(self):
        return self

    def first(self):
        return self.row


class _SyncDB:
    def __init__(self, rows, pending):
        self.rows = iter(rows)
        self.pending = pending
        self.statements = []

    def execute(self, statement):
        self.statements.append(str(statement))
        return _Rows(next(self.rows))

    def scalar(self, statement):
        self.statements.append(str(statement))
        return self.pending


def test_storefront_sync_metadata_uses_only_successful_live_receipt_aggregates():
    db = _SyncDB([
        {'at': '2026-12-12T10:00:00Z', 'games': 12, 'packages': 73},
        {'at': '2026-12-12T10:05:00Z', 'services': 41, 'categories': 7},
    ], pending=6)

    result = _storefront_sync_metadata(db)

    assert result == {
        'term_sync': {'at': '2026-12-12T10:00:00Z', 'games': 12, 'packages': 73},
        'social_sync': {'at': '2026-12-12T10:05:00Z', 'services': 41, 'categories': 7},
        'pending_packages': 6,
    }
    sql = '\n'.join(db.statements)
    assert "action IN ('sync','scheduled-sync') AND outcome='ok'" in sql
    assert "action='services' AND outcome='ok'" in sql
    assert "summary::jsonb->>'origin' IN ('cli','manual','scheduled','admin_schedule')" in sql
    assert "g.source='live' AND p.available=1 AND p.published=0" in sql
    assert 'provider_id' not in sql and 'external_id' not in sql


def test_storefront_sync_metadata_does_not_invent_receipts_or_counts():
    db = _SyncDB([None, None], pending=None)

    result = _storefront_sync_metadata(db)

    assert result == {
        'term_sync': {'at': None, 'games': 0, 'packages': 0},
        'social_sync': {'at': None, 'services': 0, 'categories': 0},
        'pending_packages': 0,
    }
