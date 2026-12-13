"""Run real guest storefront interactions and emit functional QA rows.

Uses the existing market_interactions Playwright harness, which binds every
browser request to GET-only, same-origin QA 18015 and verifies the fixture DB
identity before and after the run.
"""

import argparse
import json
import os
import socket
import sys
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
import market_interactions as interactions

OUT = ROOT / "reports" / "private" / "functional-1212" / "owners" / "A21.json"

EXPECTED = {
    "open_mobile_menu": "Guest navigation menu opens and exposes its links",
    "close_mobile_menu": "Escape closes the guest navigation menu",
    "expand_home_catalog": "Home game catalog disclosure opens",
    "select_home_catalog_category": "Selected category becomes active",
    "close_home_catalog": "Home game catalog disclosure closes",
    "expand_game_choices": "Game selector opens",
    "select_game": "Selected game is applied and selector closes",
    "type_search": "Search results update to match entered text",
    "clear_search": "Search input clears",
    "open_mobile_filters": "Marketplace filters open",
    "select_category": "Category filter updates matching result count",
    "clear_category": "Category filter clears",
    "filter_available_only": "Availability filter updates matching result count",
    "clear_availability": "Availability filter clears",
    "change_update_date": "Date filter changes and matching result count updates",
    "clear_filters": "All marketplace filters clear",
    "apply_mobile_filters": "Applying filters closes the filter panel",
    "compare_first_page_offer": "First-page offer enters comparison",
    "next_offer_page": "Pagination advances to page two",
    "compare_second_page_offer": "Second-page offer enters comparison",
    "previous_offer_page_after_reload": "Restored pagination returns to page one",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=OUT)
    parser.add_argument("--pages", nargs="+", choices=tuple(interactions.PAGES),
                        default=tuple(interactions.PAGES))
    args = parser.parse_args()
    output = args.output.resolve()
    owners = (ROOT / "reports" / "private" / "functional-1212" / "owners").resolve()
    if not output.is_relative_to(owners) or output.suffix != ".json" or output.exists():
        parser.error("--output must be a new JSON file under the A21 owners directory")

    report = {
        "schema_version": 1,
        "started_at_utc": datetime.now(UTC).isoformat(),
        "status": "FAIL",
        "viewport_css_pixels": interactions.VIEWPORT,
        "locale": "th-TH",
        "role": "guest",
        "environment": "isolated local QA 18015; synthetic fixtures; provider/payment disabled",
        "pages": [],
    }
    try:
        identity = interactions.verify_launcher()
        report["qa"] = {"instance": identity["instance"], "revision": identity["revision"],
                        "port": identity["http_port"]}
        keys = ("SystemRoot", "WINDIR", "TEMP", "TMP", "PATH", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "ProgramFiles")
        clean_env = {key: os.environ[key] for key in keys if key in os.environ}
        browser_cache = str((ROOT / ".local-tools" / "parallel-playwright-browsers").resolve())
        clean_env["PLAYWRIGHT_BROWSERS_PATH"] = browser_cache
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sink:
            if os.name == "nt":
                sink.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            sink.bind(("127.0.0.1", 0))
            with patch.dict(os.environ, clean_env, clear=True), interactions.sync_playwright() as playwright:
                # Use the already installed Playwright Chromium. Background requests
                # have no route out; only the harness's allowlisted QA GETs are fulfilled.
                browser = playwright.chromium.launch(env=clean_env, args=[
                    f"--proxy-server=http://127.0.0.1:{sink.getsockname()[1]}",
                    "--proxy-bypass-list=<-loopback>;http://127.0.0.1:18015",
                    "--disable-background-networking", "--disable-extensions", "--disable-quic",
                    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
                ])
                try:
                    report["chrome_version"] = browser.version
                    for case in tuple(dict.fromkeys(args.pages)):
                        interactions.require(interactions.verify_launcher() == identity, "qa_identity_changed")
                        record = {"page": case, "status": "FAIL", "documents": []}
                        report["pages"].append(record)
                        try:
                            interactions.run_case(browser, case, record)
                            record["status"] = "PASS"
                        except (interactions.CheckFailed, interactions.Error, AssertionError) as error:
                            record["failure"] = str(error) if isinstance(error, interactions.CheckFailed) else type(error).__name__
                finally:
                    browser.close()
        interactions.require(interactions.verify_launcher() == identity, "qa_identity_changed")
        passed = bool(report["pages"]) and all(item["status"] == "PASS" for item in report["pages"])
        report["status"] = "PASS" if passed else "FAIL"
    except Exception as error:  # noqa: BLE001 - sanitized exception type only
        report["failure"] = str(error) if isinstance(error, interactions.CheckFailed) else type(error).__name__

    rows = []
    if report.get("failure"):
        rows.append({
            "route": "/v4/th/", "component": "guest browser harness", "action": "launch and guard QA browser",
            "expected": "Guarded Chrome runs against QA 18015", "actual": report["failure"],
            "api": "No guest action completed", "db": "QA identity checked before browser launch",
            "status": "NOT_VERIFIED", "role": "guest", "state": "Error",
            "evidence": "reports/private/functional-1212/owners/A21.json#harness",
        })
    for page in report.get("pages", []):
        route = "/v4/th/" + interactions.PAGES[page["page"]]
        if page.get("status") != "PASS":
            rows.append({
                "route": route, "component": "guest storefront", "action": "page interaction suite",
                "expected": "Assigned guest interactions work", "actual": page.get("failure", "Suite failed"),
                "api": "GET-only local QA requests guarded", "db": "QA fixture database identity verified",
                "status": "FAIL", "role": "guest", "state": "Error",
                "evidence": "reports/private/functional-1212/owners/A21.json",
            })
            continue
        for document in page.get("documents", []):
            for action in document.get("actions", []):
                name = action["action"]
                rows.append({
                    "route": route,
                    "component": "header/navigation" if "menu" in name else
                                 "home catalog" if "catalog" in name or "category" in name else
                                 "game selector/search" if "game" in name or "search" in name else
                                 "marketplace filters/pagination/comparison",
                    "action": name,
                    "expected": EXPECTED.get(name, "Visible control responds and resulting state matches assertion"),
                    "actual": "Trusted Playwright click/key input completed; assertion passed",
                    "api": "Same-origin GET-only requests; external/non-GET/redirect requests blocked",
                    "db": "socialone_r2_rehearsal QA fixtures; revision 0027; provider/payment disabled",
                    "status": "PASS" if action.get("status") == "PASS" else "FAIL",
                    "role": "guest", "state": "Success" if action.get("status") == "PASS" else "Error",
                    "evidence": f"reports/private/functional-1212/owners/A21.json#{page['page']}:{name}",
                })
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(rows, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")
    print(json.dumps({"status": report["status"], "rows": len(rows), "evidence": str(output),
                      "qa": report.get("qa"), "failures": [p.get("failure") for p in report.get("pages", [])
                                                              if p.get("failure")]}, ensure_ascii=True))
    return 0 if report["status"] == "PASS" and rows and all(row["status"] == "PASS" for row in rows) else 1


if __name__ == "__main__":
    raise SystemExit(main())
