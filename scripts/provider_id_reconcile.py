"""Capture provider catalog fields and compare with an independent Main export."""

import argparse
import json
import os
import re
import sys
from datetime import UTC, datetime
from decimal import Decimal
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    "games": {"id", "available"},
    "packages": {"id", "parent_id", "available", "rate"},
    "social_services": {"id", "available", "rate", "currency", "rate_unit"},
}
AMOUNT = re.compile(r"[0-9]{1,18}(?:\.[0-9]{1,16})?")
GAME_ID = re.compile(r"[A-Za-z0-9_.:-]{1,80}")
ROW_LIMIT = 20000
INPUT_LIMIT = 10_000_000


def timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)", value
    ):
        raise ValueError("Snapshot requires a UTC observation timestamp")
    return datetime.fromisoformat(value)


def matches(value, pattern):
    return isinstance(value, str) and re.fullmatch(pattern, value) is not None


def amount(value):
    if not matches(value, AMOUNT):
        raise ValueError("Invalid numeric rate field")
    return Decimal(value)


def validate_row(group, row):
    if not isinstance(row, dict) or row.keys() != GROUPS[group]:
        raise ValueError(f"{group}: unexpected row fields")
    if type(row["available"]) is not bool:
        raise ValueError(f"{group}: availability must be a JSON boolean")
    pattern = {"games": GAME_ID, "packages": r"[0-9]{1,40}",
               "social_services": r"[1-9][0-9]{0,19}"}[group]
    if not matches(row["id"], pattern):
        raise ValueError(f"{group}: malformed external ID")
    if group == "games":
        return row["id"]
    if group == "packages":
        if not matches(row["parent_id"], GAME_ID):
            raise ValueError("packages: malformed parent game ID")
        amount(row["rate"])
        return row["parent_id"], row["id"]
    if row["rate"] is not None:
        amount(row["rate"])
    if row["currency"] is not None and not matches(row["currency"], r"[A-Z]{3}"):
        raise ValueError("social_services: malformed currency")
    if row["rate_unit"] is not None and not matches(row["rate_unit"], r"[0-9]{1,7}"):
        raise ValueError("social_services: malformed rate unit")
    return row["id"]


def snapshot_index(snapshot, kind):
    if (not isinstance(snapshot, dict) or
        snapshot.keys() != GROUPS.keys() | {"kind", "complete", "observed_at_utc"} or
        snapshot["kind"] != kind or snapshot["complete"] is not True):
        raise ValueError(f"Expected a complete {kind} snapshot with only approved fields")
    timestamp(snapshot["observed_at_utc"])
    result = {}
    for group in GROUPS:
        rows = snapshot[group]
        if not isinstance(rows, list) or len(rows) > ROW_LIMIT or (kind == "provider" and not rows):
            raise ValueError(f"{group}: missing, empty provider or oversized row set")
        indexed = {}
        for row in rows:
            identity = validate_row(group, row)
            if identity in indexed:
                raise ValueError(f"{group}: duplicate identity")
            indexed[identity] = row
        result[group] = indexed
    if any(parent not in result["games"] for parent, _ in result["packages"]):
        raise ValueError("Package references a game outside the snapshot")
    if kind == "provider" and any(not row["available"] for rows in result.values() for row in rows.values()):
        raise ValueError("Provider snapshot availability represents returned catalog membership")
    return result


def public_identity(key):
    return {"parent_id": key[0], "id": key[1]} if isinstance(key, tuple) else {"id": key}


def rate_changes(live, stored):
    if live["rate"] is None or stored["rate"] is None:
        return None
    if amount(live["rate"]) == amount(stored["rate"]):
        return False
    return {"provider_rate": live["rate"], "main_rate": stored["rate"]}


def compare_group(group, live, stored):
    overlap = sorted(live.keys() & stored.keys())
    only_live = sorted(live.keys() - stored.keys())
    only_stored = sorted(stored.keys() - live.keys())
    availability = [public_identity(k) for k in overlap if not stored[k]["available"]]
    comparable = 0
    unknown_terms = 0
    rate_missing = 0
    differing_units = []
    rates = []
    for k in overlap:
        if group == "games":
            continue
        if group == "social_services":
            old = (stored[k]["currency"], stored[k]["rate_unit"])
            new = (live[k]["currency"], live[k]["rate_unit"])
            if not all(old) or not all(new) or int(old[1]) == 0 or int(new[1]) == 0:
                unknown_terms += 1
            elif (old[0], int(old[1])) != (new[0], int(new[1])):
                differing_units.append({**public_identity(k), "provider_terms": new, "main_terms": old})
            else:
                comparable += 1
        delta = rate_changes(live[k], stored[k])
        if delta is None:
            rate_missing += 1
        elif delta:
            rates.append({**public_identity(k), **delta})
    return {
        "counts": {
            "provider": len(live), "main": len(stored), "matched": len(overlap),
            "provider_only": len(only_live), "main_only": len(only_stored),
            "main_only_still_available": sum(stored[k]["available"] for k in only_stored),
            "matched_marked_unavailable_on_main": len(availability),
            "raw_numeric_rate_differences": len(rates), "missing_rate_on_either_side": rate_missing,
            "social_pricing_terms_same": comparable, "social_pricing_terms_unknown": unknown_terms,
            "social_pricing_terms_differ": len(differing_units),
        },
        "provider_only": [public_identity(k) for k in only_live],
        "main_only": [{**public_identity(k), "available": stored[k]["available"]} for k in only_stored],
        "matched_marked_unavailable_on_main": availability,
        "raw_numeric_rate_differences": rates,
        "social_pricing_terms_differ": differing_units,
    }


def reconcile(provider, main):
    live, stored = snapshot_index(provider, "provider"), snapshot_index(main, "main")
    return {
        "provider_observed_at_utc": provider["observed_at_utc"],
        "main_observed_at_utc": main["observed_at_utc"],
        "rate_scope": "numeric source fields only; different or missing terms cannot establish a billing-price difference",
        "availability_scope": "provider membership during capture versus stored Main availability",
        "groups": {g: compare_group(g, live[g], stored[g]) for g in GROUPS},
    }


def capture_catalog(term, social):
    games = term.catalog()
    snapshot = social("services")
    rows = snapshot["services"]
    return {
        "kind": "provider", "complete": True,
        "observed_at_utc": datetime.now(UTC).isoformat(),
        "games": [{"id": game["code"], "available": True} for game in games],
        "packages": [{"id": package["id"], "parent_id": game["code"], "available": True, "rate": package["cost"]}
                     for game in games for package in game["packages"]],
        "social_services": [
            {"id": row["service"], "available": True, "rate": row.get("rate"),
             "currency": row.get("currency"),
             "rate_unit": row["rate_unit"] if matches(row.get("rate_unit"), r"[0-9]{1,7}") else None}
            for row in rows
        ],
    }


def capture():
    sys.path[:0] = [str(ROOT), str(ROOT / "backend")]
    import server
    import term24

    if server.PROVIDER_URL != "https://24social.in.th/api/v2" or term24.HOST != "24term.in.th":
        raise ValueError("Provider host contract changed")
    os.environ.update({
        "SOCIALONE_V4_HTTPX": "1", "SOCIALONE_24TERM_ENABLED": "1",
        "SOCIALONE_24TERM_API_KEY_FILE": str(ROOT / "apikey-24term.md"),
        "SOCIALONE_24TERM_AUTH": "x-api-key", "SOCIALONE_24TERM_REQUESTS_PER_MINUTE": "55",
        "SOCIAL_API_ENABLED": "1", "SOCIAL_API_KEY_FILE": str(ROOT / "aptkey-24Social.md"),
    })
    result = capture_catalog(term24.Term24ReadOnly(), server.provider_read)
    snapshot_index(result, "provider")
    return result


def distinct_json_keys(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Snapshot contains duplicate JSON object keys")
    return result


def read_snapshot(path):
    with path.open("rb") as handle:
        raw = handle.read(INPUT_LIMIT + 1)
    if len(raw) > INPUT_LIMIT:
        raise ValueError("Snapshot exceeds expected maximum bytes")
    return json.loads(raw, object_pairs_hook=distinct_json_keys), sha256(raw).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    capture_parser = commands.add_parser("capture", help="capture authenticated read-only provider catalogs")
    capture_parser.add_argument("--output", required=True, type=Path)
    compare = commands.add_parser("compare", help="compare frozen provider and independent Main snapshots offline")
    compare.add_argument("--provider", required=True, type=Path)
    compare.add_argument("--main", required=True, type=Path)
    compare.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.output.exists():
            parser.error("output already exists")
        if args.command == "capture":
            result = capture()
        else:
            provider, live_hash = read_snapshot(args.provider)
            stored, main_hash = read_snapshot(args.main)
            result = reconcile(provider, stored)
            result["snapshot_sha256"] = {"provider": live_hash, "main": main_hash}
        encoded = json.dumps(result, ensure_ascii=True, sort_keys=True, indent=2) + "\n"
        with args.output.open("x", encoding="utf-8", newline="\n") as handle:
            handle.write(encoded)
    # Guard the CLI boundary even on unexpected SDK errors, which can embed request data.
    except Exception as error:  # noqa: BLE001
        print(f"Provider reconciliation did not complete ({type(error).__name__}).", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
