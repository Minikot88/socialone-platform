"""Validate the internal consistency and pinned inputs of a local V4 recovery report."""

import json
import math
import re
import sys
from datetime import datetime, timedelta
from hashlib import sha256
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
BASELINE = "reports/private/statement-1212"
CANDIDATE = "972fd86d18acf1c74b3c3464217452c47f7c19b7ffd754b6e5e260bfe694b085"
ROLLBACK_CANDIDATE = "8e1c98045f586f69e880c3f12a463f53d6a41b60c9592586a9ffe927217c2973"
SNAPSHOT_RECEIPT = "ea46c30e9f32a013e4bfc215e2cb4bd83ab600d0392c62d610f07d92464ed177"
MIGRATION_SQL_SHA256 = "2299af78f355fae1f2e27e88b8fa0254244bafb9ac5664066943761e717fe789"
COMMON_IMAGES = {
    "postgres": "sha256:1eff563f6c868b9b433566e9f3cf6e5c79fbd3b95bf70ec7277d376cdbfc50d7",
    "redis": "sha256:a786ca7e4e23d74e01a898b52146ae125a2471d6baa9bfadba4e42d7e2bcf713",
}
SOURCE_ROLES = {"backend", "nginx", "postgres", "redis", "renderer"}
RESTORED_ROLES = SOURCE_ROLES | {"beat", "worker"}
FINGERPRINTS = {"financial", "history", "orders", "studio", "website"}
SHA256 = re.compile(r"[0-9a-f]{64}")
REVISION = "0027_studio_locales"
DATABASE = "socialone_r2_rehearsal"
ZERO_INVARIANTS = (
    "differences", "mismatches", "unvalidated_constraints", "invalid_indexes", "invalid_primary_keys",
    "invalid_foreign_keys", "missing_primary_keys", "missing_foreign_keys", "app_privilege_issues",
    "website_issues", "studio_translation_issues", "studio_revision_issues",
)
TRUE_INVARIANTS = (
    "pk_valid", "fk_valid", "app_role_safe", "app_read_ledger", "app_edit_interests", "receipt_column",
    "interest_constraints", "interest_indexes", "price_review_constraint", "review_alert_index",
    "studio_translation_constraint",
)
FALSE_INVARIANTS = ("app_edit_ledger", "app_edit_revision", "app_edit_journal")
JOURNEY_CHECKS = {"accounts", "bundles", "cleanup", "public_markets", "readiness", "ssr_home", "startup"}
JOURNEY_COUNTS = {
    "closed_sessions": 4, "customer_logins": 2, "isolated_profile_updates": 1,
    "public_markets": 5, "registered_customers": 2, "restored_profiles": 1,
}


class InvalidEvidence(Exception):
    """Only fixed validation stages are returned in the verification result."""


def require(condition: bool, stage: str) -> None:
    if not condition:
        raise InvalidEvidence(stage)


def unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate_json_key")
    return result


def invalid_json_constant(_value: str) -> None:
    raise InvalidEvidence("nonfinite_json_constant")


def decode(raw: bytes) -> dict[str, Any]:
    result = json.loads(raw, object_pairs_hook=unique_object, parse_constant=invalid_json_constant)
    require(isinstance(result, dict), "json_object")
    return result


def pinned_json(path: str, digest: str) -> dict[str, Any]:
    data = (ROOT / path).read_bytes()
    require(sha256(data).hexdigest() == digest, "pinned_input_sha256")
    return decode(data)


def matches(actual: dict[str, Any], expected: dict[str, Any]) -> bool:
    return isinstance(actual, dict) and all(
        type(actual.get(key)) is type(value) and actual[key] == value for key, value in expected.items()
    )


def digest(value: Any) -> bool:
    return isinstance(value, str) and SHA256.fullmatch(value) is not None


def positive_int(value: Any) -> bool:
    return type(value) is int and value > 0


def phase_identities(phase: dict[str, Any], roles: set[str], stage: str) -> set[str]:
    require(matches(phase, {"internal": True, "ipv4_gateway": "isolated", "published_ports": 0,
                           "host_mounts": 0, "last_stage": stage, "cleanup_verified": True}), "phase_isolation")
    require(set(phase["containers"]) == roles, "container_roles")
    for key in ("removed", "running"):
        values = phase[key]
        require(isinstance(values, list) and len(values) == len(roles) and set(values) == roles, "phase_cleanup")
    ids = [phase["network_id"], *phase["containers"].values()]
    require(all(digest(value) for value in ids) and len(set(ids)) == len(ids), "phase_identities")
    return set(ids)


def timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    require(parsed.utcoffset() == timedelta(0), "timestamp_utc")
    return parsed


def measured_duration(value: Any, start: datetime, end: datetime) -> None:
    seconds = (end - start).total_seconds()
    # Compare the monotonic measurements with the separately recorded UTC timestamps.
    require(type(value) in (int, float) and math.isfinite(value) and value > 0
            and abs(value - seconds) <= 1.0, "duration_consistency")


def verify_times(report: dict[str, Any], receipt: dict[str, Any], cross_version: bool) -> None:
    source, restored = report["source"], report["restored"]
    started = timestamp(report["started_utc"])
    source_ready = timestamp(source["ready_at"])
    cutoff = timestamp(source["cutoff_utc"])
    acknowledged = timestamp(source["acknowledged_utc"])
    outage = timestamp(report["outage_utc"])
    restored_ready = timestamp(restored["ready_at"])
    business_verified = timestamp(report["business_verified_utc"])
    finished = timestamp(report["finished_utc"])
    require(timestamp(receipt["snapshot_utc"]) < started < source_ready < cutoff < acknowledged
            < outage < restored_ready < business_verified < finished, "timestamp_order")
    measured_duration(report["tracked_write_seconds_after_cutoff"], cutoff, acknowledged)
    measured_duration(report["api_ready_seconds"], outage, restored_ready)
    measured_duration(report["recovery_seconds"], outage, business_verified)
    require(report["api_ready_seconds"] < report["recovery_seconds"], "duration_order")
    if cross_version:
        freeze = timestamp(report["freeze_utc"])
        require(acknowledged <= freeze <= outage, "freeze_timing")
        measured_duration(report["freeze_to_business_seconds"], freeze, business_verified)


def state_invariants(state: dict[str, Any], receipt: dict[str, Any]) -> None:
    expected = {key: receipt[key] for key in ("database", "revision", "tables", "ledger_rows", "interest_rows")}
    expected.update(imports=1, primary_keys=receipt["tables"])
    require(matches(state, expected) and matches(state, dict.fromkeys(ZERO_INVARIANTS, 0))
            and matches(state, dict.fromkeys(TRUE_INVARIANTS, True))
            and matches(state, dict.fromkeys(FALSE_INVARIANTS, False)), "database_invariants")
    for key in ("foreign_keys", "users", "studio_rows", "studio_revision_rows", "website_rows"):
        require(positive_int(state[key]), "database_counts")
    require(type(state["studio_translated_rows"]) is int and state["studio_translated_rows"] >= 0, "database_counts")
    for field, expected_keys in (
        ("order_counts", {"game_orders", "orders", "shop_orders"}),
        ("order_history_counts", {"game_order_events", "order_events", "refunded_orders", "shop_checkouts", "shop_refunds"}),
    ):
        values = state[field]
        require(set(values) == expected_keys and all(positive_int(value) for value in values.values()), "order_counts")
    digests = state["digests"]
    require(set(digests) == FINGERPRINTS and all(digest(value) for value in digests.values()), "fingerprints")


def only_customer_delta(before: dict[str, Any], after: dict[str, Any], count: int, cross_version: bool) -> None:
    financial = after["digests"]["financial"]
    require(financial != before["digests"]["financial"], "customer_financial_fingerprint")
    expected = {**before, "users": before["users"] + count, "digests": {**before["digests"], "financial": financial}}
    if cross_version:
        require(after["max_user_id"] >= before["max_user_id"] + count, "customer_max_id_delta")
        expected.update(max_user_id=after["max_user_id"], financial_before_journey=after["financial_before_journey"])
    require(after == expected, "customer_database_delta")


def verify_transfers(source: dict[str, Any], restored: dict[str, Any], receipt: dict[str, Any]) -> None:
    require(source["postgres_sha256"] == receipt["sha256"], "initial_postgres_receipt")
    require(digest(source["backup_sha256"]) and source["backup_sha256"] != source["postgres_sha256"]
            and source["backup_sha256"] == restored["postgres_sha256"], "postgres_transfer_sha256")
    require(digest(source["redis_sha256"]) and source["redis_sha256"] == restored["redis_sha256"], "redis_transfer_sha256")
    seed, queue = source["seed"], restored["queue"]
    require(matches(seed, {"mode": "seed", "status": "PASS", "queued": 1}) and digest(seed["seed_sha256"])
            and matches(queue, {"mode": "verify", "status": "PASS", "seed_replayed": 1, "worker_ping": True,
                                "beat_ping": True, "seed_sha256": seed["seed_sha256"]})
            and positive_int(queue["beat_tasks_completed"]), "queue_recovery")


def verify_replay(source: dict[str, Any], restored: dict[str, Any]) -> None:
    for phase, mode, before, after, writes, audit_entries in (
        (source, "prepare", True, True, 0, 0),
        (source, "commit", True, False, 1, 1),
        (restored, "replay", True, False, 1, 1),
        (restored, "retry", False, False, 0, 1),
    ):
        require(matches(phase[mode], {"mode": mode, "status": "PASS", "before": before, "after": after,
                                      "writes": writes, "audit_entries": audit_entries}), "exactly_once_replay")


def verify(report: dict[str, Any]) -> str:
    cross_version = "rollback_candidate_sha256" in report
    require(matches(report, {"status": "PASS", "candidate_sha256": CANDIDATE,
                             "snapshot_receipt_sha256": SNAPSHOT_RECEIPT, "tracked_preference_writes_lost": 0,
                             "tracked_preference_duplicates": 0}) and "error" not in report, "report_identity")
    baseline = pinned_json(f"{BASELINE}/candidate4.json", CANDIDATE)
    receipt = pinned_json(f"{BASELINE}/snapshot27.log", SNAPSHOT_RECEIPT)
    require(matches(receipt, {"port": 55433, "database": DATABASE, "revision": REVISION})
            and digest(receipt["sha256"]), "snapshot_receipt")
    require(report["images"] == {**baseline["images"], **COMMON_IMAGES}, "pinned_source_images")
    source, restored = report["source"], report["restored"]
    final_state = restored["final_state"]
    if cross_version:
        require(matches(report, {"scope": "isolated-0028-to-0027", "rollback_candidate_sha256": ROLLBACK_CANDIDATE}),
                "rollback_candidate")
        rollback = pinned_json("reports/private/buyer-1212/candidate7.json", ROLLBACK_CANDIDATE)
        require(report["rollback_images"] == {**rollback["images"], **COMMON_IMAGES}, "pinned_rollback_images")
        require(matches(source, {"write_frozen": True, "migration_sql_sha256": MIGRATION_SQL_SHA256})
                and matches(source["upgraded_state"], {"revision": "0028_source_registry", "tables": 108,
                                                       "triggers": 10, "differences": 0}), "upgraded_source")
    else:
        require(report["scope"] == "isolated-0027-only" and not {"rollback_images", "freeze_utc",
                                                                 "freeze_to_business_seconds"} & report.keys()
                and not {"write_frozen", "upgraded_state", "migration_sql_sha256"} & source.keys(),
                "single_version_scope")
    source_ids = phase_identities(source, SOURCE_ROLES, "controlled_outage")
    restore_ids = phase_identities(restored, RESTORED_ROLES, "business_verified")
    require(source_ids.isdisjoint(restore_ids), "distinct_phase_identities")
    verify_times(report, receipt, cross_version)
    verify_transfers(source, restored, receipt)
    verify_replay(source, restored)
    cutoff = source["cutoff_state"]
    prejourney = (source["state"], cutoff, source["frozen_state"], restored["state"], restored["reconciled_state"])
    for state in (*prejourney, final_state):
        state_invariants(state, receipt)
        if cross_version:
            require(positive_int(state["max_user_id"]) and state["max_user_id"] >= state["users"], "max_user_id")
        else:
            require(not {"max_user_id", "financial_before_journey"} & state.keys(), "single_version_state")
    if cross_version:
        require(all(state["financial_before_journey"] == state["digests"]["financial"] for state in prejourney),
                "prejourney_financial_fingerprint")
        require(final_state["financial_before_journey"] == cutoff["digests"]["financial"],
                "existing_wallet_financial_fingerprint")
    require(cutoff == source["frozen_state"] == restored["state"] == restored["reconciled_state"],
            "exact_prejourney_fingerprints_and_state")
    only_customer_delta(source["state"], cutoff, 1, cross_version)
    journey = restored["journey"]
    require(journey["status"] == "PASS" and journey["checks"] == dict.fromkeys(JOURNEY_CHECKS, "PASS")
            and matches(journey["counts"], JOURNEY_COUNTS) and positive_int(journey["counts"]["js_bundles"])
            and positive_int(journey["counts"]["css_bundles"]), "customer_identity_journey")
    only_customer_delta(cutoff, final_state, JOURNEY_COUNTS["registered_customers"], cross_version)
    return "cross-version" if cross_version else "single-version"


def main() -> int:
    result = {"status": "FAIL"}
    try:
        require(len(sys.argv) == 2, "one_report_path_required")
        mode = verify(decode(Path(sys.argv[1]).read_bytes()))
        result = {"status": "PASS", "mode": mode}
    except InvalidEvidence as exc:
        result["check"] = str(exc)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, OverflowError, RecursionError):
        result["check"] = "unreadable_or_incomplete_evidence"
    print(json.dumps(result, sort_keys=True))
    return 0 if result["status"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
