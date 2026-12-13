"""Explicit, single-provider read-only verification from the Windows host."""
import argparse
import json
import os

import server
import term24


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider", choices=["24term", "24social"])
    args = parser.parse_args()
    os.environ["SOCIALONE_V4_HTTPX"] = "1"
    try:
        if args.provider == "24term":
            if not term24.enabled():
                print("NOT_VERIFIED: configure the 24term key and explicit read opt-in.")
                return 2
            games = term24.Term24ReadOnly().catalog()
            balance = term24.Term24ReadOnly().balance()
            report = {"games": len(games), "packages": sum(len(game["packages"]) for game in games)}
        else:
            if not server.provider_enabled():
                print("NOT_VERIFIED: configure the 24Social key and explicit read opt-in.")
                return 2
            catalog = server.provider_read("services")
            balance = server.provider_read("balance")
            report = {"services": len(catalog["services"]),
                      "categories": len({row["category"] for row in catalog["services"]}),
                      "rejected": catalog["rejected"], "truncated": catalog["truncated"]}
    except (term24.ProviderError, server.ApiError):
        print("NOT_VERIFIED: provider could not complete read-only verification.")
        return 1
    print(json.dumps({"provider": args.provider, "mode": "LIVE_READ_ONLY",
                      "balance_read": True, "currency": balance["currency"], **report}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

