"""Playwright acceptance for the Data Management Sources control, QA 18015 only."""

import argparse
import hashlib
import json
import os
import re
import traceback
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import sync_playwright
from sqlalchemy import text

import server
from app.database.connection import build_engine
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

API = ORIGIN + "/api/v1/"
ADMIN = ORIGIN + "/v4/th/admin?section=sources"


@contextmanager
def qa_identities(engine):
    """Create temporary staff/customer identities; always suspend and remove sessions."""
    previous_scheme = os.environ.get("SOCIALONE_PASSWORD_SCHEME")
    os.environ["SOCIALONE_PASSWORD_SCHEME"] = "argon2id"
    actors = {}
    with engine.begin() as conn:
        for role in ("admin", "customer"):
            password = uuid4().hex + "Aa1!"
            email = f"qa-source-{uuid4().hex}@example.test"
            user_id = conn.scalar(
                text("INSERT INTO users(email,name,password,role) VALUES(:e,:n,:p,:r) RETURNING id"),
                {"e": email, "n": "QA source " + role, "p": server.password_hash(password), "r": role},
            )
            actors[role] = (user_id, email, password)
    try:
        yield actors
    finally:
        with engine.begin() as conn:
            for user_id, email, _ in actors.values():
                conn.execute(text("UPDATE users SET suspended=1 WHERE id=:id AND email=:email"),
                             {"id": user_id, "email": email})
                conn.execute(text("DELETE FROM sessions WHERE user_id=:id"), {"id": user_id})
        if previous_scheme is None:
            os.environ.pop("SOCIALONE_PASSWORD_SCHEME", None)
        else:
            os.environ["SOCIALONE_PASSWORD_SCHEME"] = previous_scheme


def login(browser, actor):
    _, email, password = actor
    context = browser.new_context(service_workers="block", viewport={"width": 1440, "height": 1000})
    result = context.request.post(API + "login", headers={"Origin": ORIGIN},
                                  data={"email": email, "password": password}, max_redirects=0)
    assert result.ok and result.headers.get("x-socialone-fixtures") == "1"
    user = result.json()["user"]
    csrf = user["csrf"]

    def guard(route):
        req = route.request
        parsed_ok = req.url.startswith(ORIGIN + "/")
        allowed_write = req.method == "POST" and req.url.startswith((
            API + "admin-center/sources/samples", API + "admin-center/sources/policy",
        ))
        if parsed_ok and (req.method == "GET" or allowed_write):
            route.continue_()
        else:
            route.abort()

    context.route("**/*", guard)
    return context, csrf


def post(context, path, csrf, payload, expected):
    result = context.request.post(API + path, headers={"Origin": ORIGIN, "X-CSRF-Token": csrf},
                                  data=payload, max_redirects=0)
    assert result.status == expected, ("unexpected_status", path, result.status, expected)
    return result


def api_list(context, **query):
    result = context.request.get(API + "admin-center/sources", params=query, max_redirects=0)
    assert result.status == 200
    return result.json()


def record_result(results, name, outcome, **evidence):
    results[name] = {"status": "PASS", **evidence}
    print(name, "PASS")
    return outcome


def source_flow(browser, actors, evidence_path):
    admin, csrf = login(browser, actors["admin"])
    customer, customer_csrf = login(browser, actors["customer"])
    guest = browser.new_context(service_workers="block")
    guest.route("**/*", lambda route: route.continue_()
                if route.request.method == "GET" and route.request.url.startswith(ORIGIN + "/")
                else route.abort())
    page = None
    results = {}
    created_id = None
    created_version = 0
    recovery = None
    marker = "A21 Source QA " + uuid4().hex[:10]
    reason = "Local isolated source management functional verification."
    try:
        # Permission and bootstrap API checks
        menus = admin.request.get(API + "admin-center/menus", max_redirects=0)
        assert menus.status == 200 and "sources" in menus.json().get("controls", [])
        permission = customer.request.get(API + "admin-center/sources", max_redirects=0)
        assert permission.status in (401, 403)
        denied = post(customer, "admin-center/sources/samples", customer_csrf, {
            "entity_type": "news", "entity_id": None, "action": "save", "title": marker,
            "description": "Synthetic unauthorized sample record for permission verification.",
            "expected_version": 0, "confirm": True, "reason": reason,
        }, permission.status)
        assert denied.status in (401, 403)
        record_result(results, "permissions", True, menu_sources=True, customer_get=permission.status,
                      customer_post=denied.status)

        data = api_list(admin, entity_type="news", source_type="SIMULATED", page=1, page_size=25)
        assert all(k in data for k in ("items", "total", "summary", "sync", "imports"))
        environment = str(data["summary"].get("environment", "")).lower()
        assert environment and not any(word in environment for word in ("production", "live"))
        record_result(results, "counts", True, total=data["total"], summary=data["summary"],
                      sync_count=len(data["sync"]), import_count=len(data["imports"]))

        page = admin.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on("pageerror", lambda _: errors.append("js"))
        page.goto(ADMIN, wait_until="domcontentloaded")
        page.get_by_test_id("source-new").wait_for(state="visible")
        page.locator(".source-summary strong").first.wait_for()
        summary_ui = [int(value) for value in page.locator(".source-summary strong").all_text_contents()]
        assert summary_ui == [data["summary"][key] for key in ("total", "real", "simulated", "unverified", "incomplete")]
        record_result(results, "summary_ui", True, values=summary_ui)
        page.get_by_test_id("source-kind").select_option("news")
        query = page.get_by_test_id("source-query")
        query.fill(marker)
        with page.expect_response(lambda response: "/admin-center/sources" in response.url and response.request.method == "GET") as listing:
            page.get_by_test_id("source-search").click()
        assert listing.value.status == 200
        assert page.locator("tr[data-source-id]").count() == 0
        record_result(results, "search_empty", True, query_marker=True, rows=0)

        finance_before = admin.request.get(API + "finance/report", max_redirects=0)
        assert finance_before.status == 200 and finance_before.json()["actuals_included"] is False
        # Create synthetic management sample using the rendered form.
        page.get_by_test_id("source-new").click()
        page.get_by_test_id("sample-kind").select_option("news")
        page.get_by_test_id("sample-title").fill(marker)
        page.get_by_test_id("sample-description").fill("Synthetic local-only editorial source QA record.")
        page.get_by_test_id("sample-reason").fill(reason)
        page.get_by_test_id("sample-confirm").check()
        with page.expect_response(lambda response: response.url == API + "admin-center/sources/samples"
                                  and response.request.method == "POST") as created:
            page.get_by_test_id("sample-submit").click()
        assert created.value.status == 200
        receipt = created.value.json()
        created_id, created_version = receipt["entity_id"], receipt["version"]
        assert receipt.get("state") == "active"
        row = page.locator(f'tr[data-source-id="{created_id}"]')
        row.wait_for(state="visible")
        record_result(results, "create_sample", True, id=created_id, version=created_version,
                      state=receipt["state"], title_visible=marker in row.inner_text())
        created_listing = api_list(admin, entity_type="news", q=marker)
        assert created_listing["total"] == 1 and created_listing["items"][0]["entity_id"] == created_id
        assert str(created_listing["total"]) in page.locator(".source-pages").inner_text()
        record_result(results, "sample_count", True, api_total=created_listing["total"], ui_pager=True)

        # Explicit invalid payload and stale-version conflict must leave the row unchanged.
        invalid = post(admin, "admin-center/sources/samples", csrf, {
            "entity_type": "news", "entity_id": None, "action": "save", "title": "x",
            "description": "bad", "expected_version": 0, "confirm": True, "reason": reason,
        }, 422)
        duplicate = post(admin, "admin-center/sources/samples", csrf, {
            "entity_type":"news", "action":"save", "title":marker, "description":"Duplicate title for QA",
            "expected_version":0, "confirm":True, "reason":reason}, 409)
        no_match = post(admin, "admin-center/sources/samples", csrf, {
            "entity_type":"news", "action":"convert", "entity_id":created_id, "converted_id":"9999999999999",
            "expected_version":created_version, "confirm":True, "reason":reason}, 422)
        record_result(results,"unverified_conversion",True,duplicate=duplicate.status,unverified_target=no_match.status)
        stale_payload = {"entity_type": "news", "entity_id": created_id, "action": "archive",
                         "expected_version": created_version - 1, "confirm": True, "reason": reason}
        conflict = post(admin, "admin-center/sources/samples", csrf, stale_payload, 409)
        current = next(item for item in api_list(admin, entity_type="news", q=marker)["items"]
                       if item["entity_id"] == created_id)
        assert current["version"] == created_version and current["status"] == "active"
        record_result(results, "invalid_conflict", True, invalid=invalid.status, conflict=conflict.status,
                      unchanged_version=current["version"], unchanged_status=current["status"])

        # Search the new sample through the UI, edit it, and verify API/list counts and history.
        page.get_by_test_id("source-query").fill(marker)
        with page.expect_response(lambda response: "/admin-center/sources" in response.url) as searched:
            page.get_by_test_id("source-search").click()
        assert searched.value.status == 200
        row = page.locator(f'tr[data-source-id="{created_id}"]')
        assert row.count() == 1 and marker in row.inner_text()
        page.get_by_test_id("source-edit").click()
        page.get_by_test_id("sample-title").fill(marker + " edited")
        page.get_by_test_id("sample-description").fill("Updated synthetic local-only editorial source QA record.")
        page.get_by_test_id("sample-reason").fill(reason)
        page.get_by_test_id("sample-confirm").check()
        with page.expect_response(lambda response: response.url == API + "admin-center/sources/samples"
                                  and response.request.method == "POST") as edited:
            page.get_by_test_id("sample-submit").click()
        assert edited.value.status == 200
        created_version = edited.value.json()["version"]
        assert edited.value.json()["entity_id"] == created_id
        row = page.locator(f'tr[data-source-id="{created_id}"]')
        row.wait_for()
        row.get_by_text(marker + " edited", exact=True).wait_for()
        assert marker + " edited" in row.inner_text()
        history_response = admin.request.get(API + "admin-center/sources/history",
                                             params={"entity_type": "news", "entity_id": created_id}, max_redirects=0)
        assert history_response.status == 200
        history = history_response.json()["items"]
        assert len(history) >= 2 and all("details" in entry and "actor_id" in entry for entry in history)
        page.get_by_test_id("source-history").click()
        history_panel = page.locator('section[aria-labelledby="source-history-title"]')
        history_panel.wait_for(state="visible")
        assert f'v{history[0]["version"]}' in history_panel.inner_text()
        record_result(results, "edit_search_history", True, version=created_version,
                      history_events=len(history), searched=True, history_visible=True)

        # Verify the synthetic editorial is visible as a clearly marked sample and the
        # actual public UI, detail, search, and no-store refresh agree with that API.
        guest_page = guest.new_page()
        frontend = guest_page.goto(ORIGIN + "/v4/th/news", wait_until="domcontentloaded")
        assert frontend and frontend.status == 200
        publication = guest.request.get(API + "market/articles", headers={"Cache-Control": "no-cache"}, max_redirects=0)
        assert publication.status == 200
        public_items = publication.json().get("articles", [])
        public_item = next((item for item in public_items if item.get("title") == marker + " edited"), None)
        assert public_item and public_item.get("is_sample") is True
        slug = public_item["slug"]
        detail = guest.request.get(API + "market/articles/" + slug, max_redirects=0)
        assert detail.status == 200 and detail.json().get("is_sample") is True
        search_result = guest.request.get(API + "market/search", params={"q": marker + " edited", "locale": "th"},
                                          max_redirects=0)
        assert search_result.status == 200
        matches = [item for item in search_result.json().get("items", []) if item.get("is_sample") is True]
        assert matches and any(item.get("ref") == slug for item in matches)
        assert publication.headers.get("cache-control", "").lower().find("no-store") >= 0
        guest_page.reload(wait_until="domcontentloaded")
        card = guest_page.get_by_role("link", name=re.compile(re.escape(marker + " edited"))).first
        card.wait_for(state="visible")
        card.click()
        guest_page.wait_for_url(re.compile(r"/v4/th/news/" + re.escape(slug) + r"(?:\?source_ref=1)?$"))
        guest_page.locator("main").get_by_text(marker + " edited", exact=True).first.wait_for()
        refreshed = guest_page.reload(wait_until="domcontentloaded")
        assert refreshed and refreshed.status == 200
        guest_page.locator("main").get_by_text(marker + " edited", exact=True).first.wait_for()
        record_result(results, "public_refresh", True, endpoint="market/articles",
                      detail_slug=slug, search_match=True, sample_flag=True,
                      cache_control=publication.headers.get("cache-control", ""), reload_status=refreshed.status)
        # Archive -> restore -> archive using the visible controls, preserving an archived QA sample.
        for action, expected_state in (("archive", "archived"), ("restore", "active"), ("archive", "archived")):
            row = page.locator(f'tr[data-source-id="{created_id}"]')
            page.get_by_test_id("source-" + action).click()
            page.get_by_test_id("sample-reason").fill(reason)
            page.get_by_test_id("sample-confirm").check()
            with page.expect_response(lambda response: response.url == API + "admin-center/sources/samples"
                                      and response.request.method == "POST") as changed:
                page.get_by_test_id("sample-submit").click()
            assert changed.value.status == 200
            state = changed.value.json()["state"]
            assert state == expected_state and changed.value.json()["entity_id"] == created_id
            created_version = changed.value.json()["version"]
            row.wait_for()
            current = next(item for item in api_list(admin, entity_type="news", q=marker)["items"]
                           if item["entity_id"] == created_id)
            assert current["status"] == expected_state
        record_result(results, "lifecycle", True, final_state="archived", version=created_version,
                      transitions=["archived", "active", "archived"])
        active_public = guest.request.get(API + "market/articles", max_redirects=0)
        assert active_public.status == 200 and not any(
            item.get("title") == marker + " edited" for item in active_public.json().get("articles", [])
        )
        gone_detail = guest.request.get(API + "market/articles/" + slug, max_redirects=0)
        assert gone_detail.status == 404
        gone_search = guest.request.get(API + "market/search", params={"q": marker + " edited", "locale": "th"},
                                        max_redirects=0)
        assert gone_search.status == 200 and not any(item.get("ref") == slug
                                                      for item in gone_search.json().get("items", []))
        guest_page.goto(ORIGIN + "/v4/th/news", wait_until="domcontentloaded")
        assert marker not in guest_page.locator("main").inner_text()
        record_result(results, "archive_publication", True, list_removed=True, detail_status=gone_detail.status,
                      search_removed=True, frontend_refreshed=True)
        guest_page.close()

        finance_after = admin.request.get(API + "finance/report", max_redirects=0)
        assert finance_after.status == 200 and finance_after.json()["actuals_included"] is False
        assert finance_before.json()["test_revenue"] == finance_after.json()["test_revenue"]
        csv_response = admin.request.get(API + "admin-center/reports/export", max_redirects=0)
        assert csv_response.status == 200 and csv_response.headers["x-socialone-data-class"] == "QA_FIXTURE"
        record_result(results, "analytics", True, actuals_included=False, test_revenue_unchanged=True, csv="QA_FIXTURE")
        response = guest.request.get(API + "market/catalog", max_redirects=0)
        assert response.status == 200
        catalog = response.json()
        games = catalog["games"]
        assert all(item["source"] == "live" for item in games)
        assert len(games) == catalog["term_sync"]["games"] and catalog["term_sync"]["at"]
        assert all(item["source"] == "24social" for item in catalog["services"])
        assert catalog["social_sync"]["services"] >= len(catalog["services"]) and catalog["social_sync"]["at"]
        covers = [item["image"] for item in games if item.get("image_preview")]
        assert all(url.startswith("/v4/assets/game-media/") for url in covers)
        for cover in set(covers):
            asset = guest.request.get(ORIGIN+cover, max_redirects=0)
            assert asset.status == 200 and asset.headers["content-type"].startswith("image/") and len(asset.body()) > 100
            asset.dispose()
        record_result(results, "live_catalog", True, games=len(games), social=len(catalog["services"]),
                      term_sync=catalog["term_sync"], social_sync=catalog["social_sync"],
                      preview_covers=len(covers), preview_files_http_200=len(set(covers)))
        # If a real, identified provider game exists, exercise PRESERVE and restore its prior/default policy.
        first_games = api_list(admin, entity_type="game", source_type="LIVE_API", page=1, page_size=25)
        games = list(first_games["items"])
        real_game = next((item for item in games if item.get("source_type") == "LIVE_API"
                          and item.get("origin") == "24term"), None)
        if real_game:
            original = real_game["policy"] or "PROVIDER"
            target_policy = "PRESERVE" if original != "PRESERVE" else "PROVIDER"
            game_row = page.locator(f'tr[data-source-id="{real_game["entity_id"]}"]')
            page.get_by_test_id("source-kind").select_option("game")
            page.locator(".source-filters select").nth(1).select_option("LIVE_API")
            page.get_by_test_id("source-query").fill("")
            with page.expect_response(lambda response: "/admin-center/sources" in response.url) as filtered:
                page.get_by_test_id("source-search").click()
            assert filtered.value.status == 200
            game_row = page.locator(f'tr[data-source-id="{real_game["entity_id"]}"]')
            game_row.wait_for(state="visible")
            game_row.get_by_test_id("source-policy").click()
            page.get_by_test_id("source-policy-value").select_option(target_policy)
            page.get_by_test_id("sample-reason").fill(reason)
            page.get_by_test_id("sample-confirm").check()
            with page.expect_response(lambda response: response.url == API + "admin-center/sources/policy"
                                      and response.request.method == "POST") as policy_change:
                page.get_by_test_id("sample-submit").click()
            assert policy_change.value.status == 200
            changed = policy_change.value.json()
            assert changed["version"] == real_game["version"] + 1
            recovery = (real_game["entity_id"], original, changed["version"])
            observed = next(item for item in api_list(admin, entity_type="game", source_type="LIVE_API",
                                                       q=real_game["entity_id"])["items"]
                            if item["entity_id"] == real_game["entity_id"])
            assert observed["policy"] == target_policy and observed["version"] == changed["version"]
            game_row.get_by_text(target_policy, exact=True).wait_for(state="visible")
            # Restore the original policy immediately through the same visible control.
            game_row.get_by_test_id("source-policy").click()
            page.get_by_test_id("source-policy-value").select_option(original)
            page.get_by_test_id("sample-reason").fill(reason)
            page.get_by_test_id("sample-confirm").check()
            with page.expect_response(lambda response: response.url == API + "admin-center/sources/policy"
                                      and response.request.method == "POST") as policy_restore:
                page.get_by_test_id("sample-submit").click()
            assert policy_restore.value.status == 200
            restored = policy_restore.value.json()
            recovery = None
            assert restored["version"] == changed["version"] + 1
            record_result(results, "real_game_policy", True, game_id=real_game["entity_id"],
                          before=original, intermediate=target_policy, restored=original,
                          versions=[changed["version"], restored["version"]])
        else:
            results["real_game_policy"] = {"status": "NOT_VERIFIED", "reason": "No eligible real provider game row in QA source listing"}

        assert not errors, ("page_errors", errors)
        record_result(results, "browser", True, route="/v4/th/admin?section=sources", page_errors=0)
    except Exception as exc:  # keep a sanitized receipt even when a functional assertion fails
        results["failure"] = {"status": "FAIL", "error": type(exc).__name__,"line":next((r.lineno for r in reversed(traceback.extract_tb(exc.__traceback__)) if r.name=="source_flow"),None)}
    finally:
        # Any interruption before normal lifecycle completion must not leave an active sample.
        if created_id is not None:
            try:
                record = next((item for item in api_list(admin, entity_type="news", q=marker)["items"]
                               if item["entity_id"] == created_id), None)
                if record and record["status"] != "archived":
                    post(admin, "admin-center/sources/samples", csrf,
                         {"entity_type": "news", "entity_id": created_id, "action": "archive",
                          "expected_version": record["version"], "confirm": True, "reason": reason}, 200)
            except Exception:
                results["cleanup"] = {"status": "FAIL", "error": "sample_archive_cleanup_failed"}
        if recovery:
            game_id, original, changed_version = recovery
            post(admin, "admin-center/sources/policy", csrf,
                 dict(entity_type="game", entity_id=game_id, policy=original, expected_version=changed_version,
                      confirm=True, reason=reason), 200)
        if page:
            page.close()
        guest.close()
        customer.close()
        admin.close()
    evidence_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    assert all(result["status"] == "PASS" for result in results.values())
    assert results.get("lifecycle", {}).get("status") == "PASS"
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()
    if (not __debug__ or ORIGIN != "http://127.0.0.1:18015"
            or not re.fullmatch(r"source-flow[1-9][0-9]?", args.run_id)):
        raise RuntimeError("QA only")
    out = Path("reports/private") / args.run_id
    out.mkdir(exist_ok=False)
    output = out / "actions.json"
    proof = verify_launcher()
    engine = build_engine()
    assert all(proof[key] == value for key, value in inspect_database(engine).items())
    assert proof["fixtures"] and not proof["provider_enabled"] and not proof["payment_enabled"]
    os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(Path(".local-tools/parallel-playwright-browsers").resolve())
    index = hashlib.sha256(Path("frontend/dist/index.html").read_bytes()).hexdigest()
    try:
        with sync_playwright() as play, qa_identities(engine) as actors:
            browser = play.chromium.launch()
            try:
                results = source_flow(browser, actors, output)
            finally:
                browser.close()
        assert proof == verify_launcher()
        assert index == hashlib.sha256(Path("frontend/dist/index.html").read_bytes()).hexdigest()
        (out / "verified.json").write_text(json.dumps({"qa": proof, "index": index,
                                                        "results": results}, ensure_ascii=False, indent=2) + "\n",
                                                   encoding="utf8")
        print(json.dumps({"status": "PASS", "qa": {"instance": proof["instance"], "revision": proof["revision"],
                                                        "port": proof["http_port"]},
                          "output": str(out), "cases": {key: value["status"] for key, value in results.items()}},
                         ensure_ascii=False))
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
