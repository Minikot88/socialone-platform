import provider_sync
import pytest
from scripts.qa_catalog_sync import (
    complete_social,
    reviewed_games,
    safe_failure_receipt,
)

import server
import term24


@pytest.mark.parametrize("flag", ["duplicates", "rejected", "truncated"])
def test_partial_import_keeps_last_good_snapshot(flag):
    snapshot = dict(
        services=[{"service": "1"}],
        received=1,
        duplicates=0,
        rejected=0,
        truncated=False,
    )
    assert complete_social(snapshot)
    assert not complete_social({**snapshot, flag: 1})
    assert not complete_social({**snapshot, "received": 2})
    assert not complete_social({**snapshot, "services": [], "received": 0})


@pytest.mark.parametrize("snapshot", [
    {
        "services": [{"service": "1"}, {"service": "1"}], "received": 2,
        "duplicates": 0, "rejected": 0, "truncated": False,
    },
    {
        "services": [{"service": "0"}], "received": 1,
        "duplicates": 0, "rejected": 0, "truncated": False,
    },
    {
        "services": [{"service": "1"}], "received": True,
        "duplicates": 0, "rejected": 0, "truncated": False,
    },
    {
        "services": [{"service": "1"}], "received": 1,
        "duplicates": 0, "rejected": 0, "truncated": 0,
    },
    {
        "services": [None], "received": 1,
        "duplicates": 0, "rejected": 0, "truncated": False,
    },
])
def test_qa_catalog_import_rejects_every_snapshot_the_canonical_gate_rejects(snapshot):
    assert not provider_sync.snapshot_completeness(snapshot)[0]
    assert not complete_social(snapshot)


def test_game_import_is_all_or_nothing():
    assert not reviewed_games([])
    assert not reviewed_games([{"code": "a", "packages": []}])
    game = {"code": "a", "packages": [{"id": "3", "cost": "3.20"}]}
    assert reviewed_games([game])
    assert not reviewed_games([game, game])
    assert not reviewed_games(
        [game, {"code": "b", "packages": [{"id": "1", "cost": "0"}]}]
    )


def test_empty_detail_must_not_retire_a_previously_offered_game():
    incoming = [
        {"code": "a", "packages": [{"id": "1", "cost": "1.00"}]},
        {"code": "b", "packages": []},
    ]
    assert reviewed_games(incoming, previously_offered={"a"})
    assert not reviewed_games(incoming, previously_offered={"a", "b"})
    assert not reviewed_games(incoming, previously_offered={"a", "c"})


def test_real_review_must_match_latest_snapshot():
    from scripts.qa_catalog_sync import social_fingerprints

    from app.api.v1.social_catalog import matches_host_source

    record = {
        "service": "007",
        "name": "Design",
        "category": "Creative",
        "rate": "1.00",
    }
    hashes = social_fingerprints([record])
    assert matches_host_source(record, "007", hashes)
    assert not matches_host_source(record, "7", hashes)
    assert not matches_host_source({**record, "rate": "9.99"}, "007", hashes)
    assert not matches_host_source(record, "007", {})


def test_host_failure_receipts_keep_codes_but_never_error_messages():
    term_outcome, term_summary = safe_failure_receipt(
        "24term", term24.ProviderError("UPSTREAM_TIMEOUT")
    )
    social_outcome, social_summary = safe_failure_receipt(
        "24social", server.ApiError(502, "synthetic secret must not be recorded")
    )

    assert term_outcome == "UPSTREAM_TIMEOUT"
    assert term_summary is None
    assert social_outcome == "read_failed"
    assert '"http_status": 502' in social_summary
    assert "synthetic secret" not in social_summary


def test_host_failure_receipt_sanitizes_untrusted_codes():
    error = term24.ProviderError("bad key leaked", 502)

    assert safe_failure_receipt("24term", error) == ("SYNC_FAILED", None)
