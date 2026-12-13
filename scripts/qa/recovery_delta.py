"""Probe a synthetic customer's preference across the isolated QA 0027 restore."""

import json
import os
import re
import sys
from contextlib import suppress

MODES = {"prepare", "commit", "replay", "retry"}
PREFERENCES = {
    "game_updates", "restock", "new_products", "price_changes", "promotions", "game_reminders",
}
ROUTE = "market/preferences"


def main() -> int:
    mode = sys.argv[1] if len(sys.argv) == 2 and sys.argv[1] in MODES else "invalid"
    result = {"status": "FAIL", "mode": mode, "writes": 0, "before": None, "after": None}
    stage = "startup"
    try:
        from recovery_journey import (
            API,
            Customer,
            api_json,
            new_client,
            require,
            require_ready,
        )

        require(mode in MODES and os.environ.get("SOCIALONE_RECOVERY_PROBE") == "isolated-0027")

        stage = "input"
        account = json.load(sys.stdin)
        require(isinstance(account, dict) and set(account) == {"email", "password", "name"})
        email, password, name = account["email"], account["password"], account["name"]
        require(isinstance(email, str) and re.fullmatch(r"qa-[0-9a-f]{32}@example\.test", email) is not None)
        require(isinstance(password, str) and 8 <= len(password) <= 128 and name == "QA Recovery")

        stage = "readiness"
        with new_client() as client:
            require_ready(client)

            def read_preferences() -> dict[str, bool]:
                preferences = api_json(client.get(f"{API}{ROUTE}"))
                require(set(preferences) == PREFERENCES
                        and all(type(value) is bool for value in preferences.values()))
                return preferences

            customer = Customer(client, email, name, password)
            counts = {"closed_sessions": 0}
            try:
                stage = "register" if mode == "prepare" else "login"
                if mode == "prepare":
                    customer.register()
                else:
                    customer.login()
                customer.user_id = customer.read_identity(name)["id"]

                stage = "preference_before"
                before = read_preferences()
                result["before"] = before["game_updates"]
                expected_before = mode != "retry"
                require(before["game_updates"] is expected_before)
                if mode in {"commit", "replay"}:
                    stage = "preference_write"
                    user = customer.read_identity(name)
                    require(os.environ.get("SOCIALONE_RECOVERY_PROBE") == "isolated-0027")
                    require_ready(client)
                    result["writes"] = 1
                    updated = api_json(client.post(
                        f"{API}{ROUTE}", json={"game_updates": False}, headers={"X-CSRF-Token": user["csrf"]},
                    ))

                    stage = "preference_after"
                    customer.read_identity(name)
                    after = read_preferences()
                    result["after"] = after["game_updates"]
                    require(after == {**before, "game_updates": False} and updated == after)
                else:
                    result["after"] = before["game_updates"]
            except (Exception, KeyboardInterrupt):
                # Preserve the primary probe stage if session cleanup also fails.
                with suppress(Exception, KeyboardInterrupt):
                    customer.logout(counts)
                raise

            stage = "logout"
            require(customer.logout(counts))
        result["status"] = "PASS"
    except (Exception, KeyboardInterrupt):  # noqa: BLE001 - emit the fixed stage without request data
        result["stage"] = stage

    print(json.dumps(result, sort_keys=True))
    return 0 if result["status"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
