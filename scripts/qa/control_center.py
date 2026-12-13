"""Authenticated Control Center acceptance. Local QA only, transient roles and no external traffic."""

import argparse
import hashlib
import json
import os
import re
import time
from datetime import datetime, timedelta
from pathlib import Path
from uuid import uuid4

from app.database.connection import build_engine
from playwright.sync_api import sync_playwright
from sqlalchemy import text

from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher
from tests.e2e.responsive_portal import identities

API = ORIGIN + "/api/v1/"
ADMIN = ORIGIN + "/v4/en/admin"
TYPES = [
    "game",
    "package",
    "social_service",
    "product",
    "game_account",
    "affiliate_gear",
    "affiliate_membership",
]


def enter(browser, actor):
    _, email, password = actor
    ctx = browser.new_context(service_workers="block")
    result = ctx.request.post(
        API + "login",
        headers={"Origin": ORIGIN},
        data={"email": email, "password": password},
        max_redirects=0,
    )
    assert result.ok and result.headers["x-socialone-fixtures"] == "1"
    ctx.route(
        "**/*",
        lambda r: (
            r.continue_()
            if r.request.url.startswith(ORIGIN + "/")
            and (
                r.request.method == "GET"
                or (
                    r.request.method == "POST"
                    and r.request.url.startswith(
                        (
                            API + "admin-center/",
                            API + "merchandising/",
                            API + "studio/",
                            API + "market/staff/redirects",
                        )
                    )
                )
            )
            else r.abort()
        ),
    )
    return ctx


def probe(browser, actors, engine, out):
    ctx = enter(browser, actors["admin"])
    info = {"queries": {}}
    for url in [
        "admin-center/menus",
        "admin-center/website",
        "admin-center/business-settings",
        "admin-center/provider-operations",
        "studio/items",
        *["merchandising/items?entity_type=" + kind for kind in TYPES],
    ]:
        res = ctx.request.get(API + url, max_redirects=0)
        data = res.json()
        info["queries"][url] = {
            "status": res.status,
            "items": len(data.get("items", [])),
        }
        if "controls" in data:
            info["controls"] = data["controls"]
    with engine.connect() as db:
        info["tables"] = {}
        for table in [
            "studio_items",
            "social_catalog",
            "game_products",
            "game_packages",
            "affiliate_offers",
            "game_account_listings",
            "market_merchandising",
        ]:
            info["tables"][table] = list(
                db.scalars(
                    text("""SELECT column_name FROM information_schema.columns
                WHERE table_schema='public' AND table_name=:table ORDER BY ordinal_position"""),
                    {"table": table},
                )
            )
    (out / "probe.json").write_text(json.dumps(info, indent=2), encoding="utf8")
    ctx.close()
    return info


class UnexpectedStatus(Exception):
    pass


def sanitized_diagnostic_code(exc):
    """Keep only known fixture lifecycle codes; never persist slugs or payloads."""
    if not isinstance(exc, RuntimeError) or not exc.args or not isinstance(exc.args[0], str):
        return None
    match = re.fullmatch(
        r"studio_fixture_(cleanup_unavailable|cleanup_failed|cleanup_owner_mismatch|cleanup_audit_missing):([a-z_]{1,32})",
        exc.args[0],
    )
    if not match:
        return None
    return f"studio_fixture_{match.group(1)}:{match.group(2)}"


def studio_cleanup_action(status):
    """Map persisted studio states to the audited, authenticated cleanup action.

    The API permits archive from every non-archived state and records a
    revision and audit event. The UI enables its Archive button only for
    published/scheduled items, so failure cleanup must call the transition API
    for draft/review items too.
    """
    if status == "archived":
        return None
    if status in {"draft", "review", "published", "scheduled"}:
        return "archive"
    raise RuntimeError(f"studio_fixture_cleanup_unavailable:{status}")


def cleanup_studio_fixture(engine, reviewer, item_id, slug, owner_id):
    """Archive exactly one test-owned CMS row through its audited API transition."""
    if item_id is None:
        return
    with engine.connect() as db:
        created = db.execute(
            text("SELECT id,status,author_id FROM studio_items WHERE id=:id AND slug=:slug"),
            {"id": item_id, "slug": slug},
        ).one_or_none()
    if created is None:
        raise RuntimeError("studio_fixture_missing_after_create")
    created_id, current, actual_owner = created
    if actual_owner != owner_id:
        raise RuntimeError("studio_fixture_cleanup_owner_mismatch:studio_item")

    action = studio_cleanup_action(current)
    reviewer_user = reviewer.request.get(API + "me", max_redirects=0).json()["user"]
    if action:
        response = reviewer.request.post(
            API + f"studio/items/{created_id}/transition",
            headers={"Origin": ORIGIN, "X-CSRF-Token": reviewer_user["csrf"]},
            data={"action": action},
            max_redirects=0,
        )
        if response.status != 200:
            raise UnexpectedStatus(response.status)

    with engine.connect() as db:
        final_state = db.execute(
            text("SELECT status FROM studio_items WHERE id=:id AND slug=:slug AND author_id=:owner"),
            {"id": created_id, "slug": slug, "owner": owner_id},
        ).scalar_one_or_none()
        latest_revision = db.execute(
            text("SELECT action,actor_id FROM studio_item_revisions WHERE item_id=:id ORDER BY id DESC LIMIT 1"),
            {"id": created_id},
        ).one_or_none()
        audit_recorded = db.execute(
            text("SELECT EXISTS(SELECT 1 FROM audit_log WHERE actor_id=:actor AND action='studio_archive' AND subject=:subject)"),
            {"actor": reviewer_user["id"], "subject": str(created_id)},
        ).scalar_one()
    if final_state != "archived":
        raise RuntimeError(f"studio_fixture_cleanup_failed:{final_state or 'missing'}")
    if not latest_revision or latest_revision[0] != "archive" or latest_revision[1] != reviewer_user["id"] or not audit_recorded:
        raise RuntimeError("studio_fixture_cleanup_audit_missing:archive_revision")


def change(page, button, relative, status=200):
    with page.expect_response(
        lambda r: r.request.method == "POST" and r.url == API + relative
    ) as reply:
        button.click()
    response = reply.value
    if response.status != status:
        raise UnexpectedStatus(response.status)
    return response.json()


def open_panel(ctx, section, selector):
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.on("dialog", lambda d: d.accept())
    page.goto(ADMIN + "?section=" + section, wait_until="domcontentloaded")
    page.locator(selector).first.wait_for()
    assert page.locator(".business-admin-picker select").input_value() == section
    return page


def website(ctx, engine, actor, guest):
    resource = "admin-center/website"
    before = ctx.request.get(API + resource).json()
    page = open_panel(ctx, "website", ".website-form")
    form = page.locator(".website-form")
    name = "SocialOne QA " + uuid4().hex[:8]
    brand = form.locator("input").first
    brand.fill("")
    assert not brand.evaluate("el => el.checkValidity()")
    brand.fill(name)
    form.locator("fieldset").first.locator("select").last.select_option("en")
    form.locator("fieldset").nth(3).locator("input").first.fill(name + " Hero")
    form.locator("fieldset").nth(2).locator("input").last.uncheck()
    preview = change(page, page.locator("[data-test=website-preview]"), resource)
    assert (
        preview["value"]["brand"]["name"] == name
        and not preview["value"]["markets"]["membership"]
        and preview["value"]["appearance"]["default_locale"] == "en"
    )
    assert ctx.request.get(API + "website").json()["value"] == before["value"]
    page.locator("[data-test=website-preview-result]").get_by_text(
        name, exact=False
    ).first.wait_for()
    form.locator(".confirm-choice input").check()
    saved = change(page, page.locator("[data-test=website-save]"), resource)
    assert saved["version"] == before["version"] + 1
    try:
        with engine.connect() as db:
            assert (
                db.scalar(
                    text(
                        "SELECT value->'brand'->>'name' FROM website_revisions WHERE version=:v AND actor_id=:a"
                    ),
                    {"v": saved["version"], "a": actor},
                )
                == name
            )
        assert ctx.request.get(API + "affiliate/offers?type=membership").status == 404
        public = guest.new_page()
        public.set_default_timeout(12000)
        assert not guest.cookies()
        public.goto(ORIGIN + "/?ref=control#main-content", wait_until="domcontentloaded")
        public.wait_for_url(ORIGIN + "/v4/en/?ref=control#main-content")
        assert public.locator("html").get_attribute("lang").startswith("en")
        public.locator(".electric-hero h1").filter(has_text=name + " Hero").wait_for()
        assert public.locator(".brand-footer strong").first.inner_text() == name
        assert not public.locator(
            '.homepage-market-navigation a[href$="/offers/membership"]'
        ).count()
        public.goto(ORIGIN + "/v4/games?ref=control", wait_until="domcontentloaded")
        public.wait_for_url(ORIGIN + "/v4/en/games?ref=control")
        public.goto(ORIGIN + "/v4/th/", wait_until="domcontentloaded")
        public.locator(".electric-hero h1").filter(has_text=name + " Hero").wait_for()
        assert public.locator("html").get_attribute("lang").startswith("th")
        public.close()
    finally:
        previous = page.locator(".website-history-row").filter(
            has_text="v" + str(before["version"]) + " ·"
        )
        restored = change(
            page, previous.locator("[data-test=website-rollback]"), resource
        )
        assert restored["value"] == before["value"]
        assert ctx.request.get(API + "website").json()["value"] == before["value"]
    with engine.connect() as db:
        assert (
            db.scalar(
                text(
                    "SELECT count(*) FROM audit_log WHERE actor_id=:a AND action IN ('website_publish','website_rollback')"
                ),
                {"a": actor},
            )
            == 2
        )
    page.close()
    return {
        "before": before["version"],
        "published": saved["version"],
        "restored": restored["version"],
        "browser": [
            "required",
            "preview",
            "publish",
            "brand",
            "hero",
            "hidden membership",
            "fresh / to /v4/en/ preserves query and fragment",
            "unprefixed /v4/games selects en",
            "explicit /v4/th/ retains Thai",
            "rollback",
        ],
        "audit": 2,
    }


def preview_recovery(ctx):
    resource = "admin-center/website"
    before = ctx.request.get(API + resource).json()
    page = open_panel(ctx, "website", ".website-form")
    panel = page.locator(".website-manager")
    preview = page.locator("[data-test=website-preview]")
    held = []
    page.route(API + resource, lambda route: held.append(route))
    with page.expect_request(API + resource):
        preview.click()
    assert preview.is_disabled() and panel.get_attribute("aria-busy") == "true"
    assert page.locator("[data-test=website-save]").is_disabled()
    preview.evaluate("button => button.click()")
    alert = panel.locator("[role=alert]")
    alert.wait_for(timeout=22000)
    assert len(held) == 1 and held[0].request.method == "POST"
    assert preview.is_enabled() and panel.get_attribute("aria-busy") == "false"
    assert alert.inner_text().strip()
    held[0].abort("timedout")
    page.unroute(API + resource)
    change(page, preview, resource)
    panel.locator("[data-test=website-preview-result]").wait_for()
    assert not alert.is_visible()
    after = ctx.request.get(API + resource).json()
    assert after["version"] == before["version"] and after["value"] == before["value"]
    page.close()
    return {"held": len(held), "busy": True, "alert": True, "retry": 200, "revision": after["version"]}


def analytics_center(ctx):
    page = open_panel(ctx, "reports", ".analytics-center")
    source = page.locator('[data-testid="source-class"]')
    source.wait_for()
    assert "QA_FIXTURE" in source.inner_text()
    form = page.locator('[data-testid="date-range-form"]')
    end = datetime.now().date()
    form.locator('input[type="date"]').nth(0).fill((end - timedelta(days=6)).isoformat())
    form.locator('input[type="date"]').nth(1).fill(end.isoformat())
    form.locator('[data-testid="market-filter"]').select_option("game")
    with page.expect_response(lambda r: "/api/v1/analytics/operations?" in r.url) as filtered:
        form.get_by_role("button").click()
    assert filtered.value.status == 200
    current = filtered.value.json()
    assert current["market_filter"] == "game" and current["source_class"] == "QA_FIXTURE"
    page.locator('[data-testid="compare-enabled"]').check()
    with page.expect_response(lambda r: "/api/v1/analytics/operations?" in r.url) as compared:
        form.get_by_role("button").click()
    assert compared.value.status == 200 and compared.value.json()["comparison"]
    market = page.locator('[data-testid="market-game-details"]')
    if market.count():
        market.click()
        assert page.locator(".analytics-detail-row").count() == 1
    else:
        assert page.get_by_role("status").count() > 0
    with page.expect_download() as download_event:
        page.locator('[data-testid="export-csv"]').click()
    download = download_event.value
    content = download.path().read_text(encoding="utf-8-sig")
    assert "unavailable:confirmed_affiliate_conversions" in content
    assert "SIMULATED" not in content or "QA_FIXTURE" in source.inner_text()
    assert page.locator("#analytics-unavailable-heading").is_visible()
    assert page.get_by_text("Digital-shop order metrics", exact=True).is_visible()
    assert page.get_by_text("Digital-shop orders are excluded", exact=False).is_visible()
    page.close()
    return {"source": "QA_FIXTURE", "market": "game", "comparison": True,
            "popular_item_drilldown": True, "csv_download": True, "unavailable_metrics": True}


def seo_center(ctx):
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.goto(ORIGIN + "/v4/en/admin-market?tab=seo", wait_until="domcontentloaded")
    page.get_by_role("heading", name="SEO & Translation Center", exact=True).wait_for()
    page.locator("summary").filter(has_text="Sitemap and structured data").click()
    assert page.get_by_role("link", name="Preview XML sitemap", exact=True).is_visible()
    assert ctx.request.get(API + "market/staff/seo").status == 200
    page.locator("summary").filter(has_text="Redirect management").click()
    source = "/v4/th/qa-seo-" + uuid4().hex[:16]
    form = page.locator("form").last
    fields = form.locator("input")
    fields.nth(0).fill(source)
    fields.nth(1).fill("/v4/th/games")
    form.locator("select").select_option("308")
    with page.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/market/staff/redirects")) as saved:
        form.get_by_role("button").click()
    assert saved.value.status == 200
    row = page.get_by_text(source + " → /v4/th/games (308)", exact=True).locator("xpath=..")
    with page.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/market/staff/redirects/remove")) as removed:
        row.get_by_role("button").click()
    assert removed.value.status == 200
    current = ctx.request.get(API + "market/staff/seo", max_redirects=0).json()
    assert all(item["source_path"] != source for item in current["redirects"])
    sitemap = ctx.request.get(ORIGIN + "/sitemap.xml", max_redirects=0)
    assert sitemap.status == 200 and "noindex" in sitemap.headers.get("x-robots-tag", "")
    page.close()
    return {"seo_center": True, "redirect_create_remove": True, "sitemap_http": sitemap.status,
            "noindex": True}


def studio(ctx, reviewer, engine, guest, actor, kind="page", scheduled=False):
    page = open_panel(ctx, "studio", ".studio-form")
    slug = "local-acceptance-" + uuid4().hex
    item = None
    check = None
    live = None
    form = page.locator(".studio-form")
    form.locator("select").first.select_option(kind)
    # Acceptance content is a simulated fixture; make its public label truthful.
    form.locator("select").nth(1).select_option("SIMULATED")
    inputs = form.locator("input")
    for idx, val in {
        0: slug,
        1: slug,
        4: "https://24term.in.th/terms",
        5: "SocialOne QA",
    }.items():
        inputs.nth(idx).fill(val)
    form.locator("textarea").nth(1).fill("Isolated browser acceptance content.")
    form.locator("textarea").nth(2).fill("Authored locally for this isolated QA run.")
    if scheduled:
        # Use the next whole minute with enough time for both editors.
        publish_at = (datetime.now() + timedelta(seconds=75)).replace(second=0, microsecond=0)
        form.locator("[type=datetime-local]").last.fill(publish_at.isoformat(timespec="minutes"))
    actions = form.locator(".studio-actions button")
    item = change(page, actions.first, "studio/items")["id"]
    endpoint = "studio/items/" + str(item) + "/transition"
    public = API + "studio/public/" + slug
    try:
        actions.nth(1).click()
        page.locator(".studio-preview h3").filter(has_text=slug).wait_for()
        page.locator(".studio-items button").filter(has_text=slug).click()
        form.locator("textarea").first.fill("Reviewed summary")
        # The save response arrives before the UI finishes refreshing the list
        # and revision history; wait for its busy guard to clear before saving
        # the edited draft again.
        page.wait_for_function(
            """() => {
                const button = document.querySelector('.studio-actions button');
                return button && !button.disabled;
            }""",
            timeout=30000,
        )
        assert change(page, actions.first, "studio/items")["id"] == item
        assert ctx.request.get(public).status == 404
        change(page, actions.nth(2), endpoint)
        page.locator(".studio-items button").filter(has_text=slug).filter(
            has_text="review"
        ).wait_for()
        assert actions.nth(3).is_disabled()
        me = ctx.request.get(API + "me").json()["user"]
        denied = ctx.request.post(
            API + endpoint,
            headers={"Origin": ORIGIN, "X-CSRF-Token": me["csrf"]},
            data={"action": "approve_rights"},
            max_redirects=0,
        )
        assert denied.status == 409
        check = open_panel(reviewer, "studio", ".studio-form")
        check.locator(".studio-items button").filter(has_text=slug).click()
        review = check.locator(".studio-actions button")
        change(check, review.nth(3), endpoint)
        change(check, review.nth(5 if scheduled else 4), endpoint)
        if scheduled:
            assert guest.request.get(public).status == 404
            time.sleep(max(0, publish_at.timestamp() - time.time()) + 0.5)
            released = guest.request.get(public)
            assert released.status == 200
            assert released.json()["item"]["data_source"] == "SIMULATED"
        else:
            result = ctx.request.get(public)
            assert (
                result.status == 200
                and result.json()["item"]["summary"] == "Reviewed summary"
                and result.json()["item"]["data_source"] == "SIMULATED"
            )
            live = guest.new_page()
            path = {
                # Homepage banners are not rendered on the storefront home;
                # test the published banner's canonical page route directly.
                "banner": "pages/" + slug,
                "page": "pages",
                "help": "help",
                "faq": "faq",
                "skin": "skins",
                "news": "news",
                "event": "events",
                "promotion": "promotions",
            }[kind]
            document = live.goto(ORIGIN + "/v4/en/" + path, wait_until="domcontentloaded")
            assert document.status == 200
            if kind != "banner":
                live.locator('a[href$="/pages/' + slug + '"]').first.click(timeout=10000)
            live.locator(".published-page h1").filter(has_text=slug).wait_for(
                timeout=10000
            )
            live.locator(".published-page .simulated-content-label").filter(
                has_text="SIMULATED EXAMPLE"
            ).wait_for(timeout=10000)
            reloaded = live.reload(wait_until="domcontentloaded")
            assert reloaded.status == 200
            live.locator(".published-page h1").filter(has_text=slug).wait_for(timeout=10000)
            live.locator(".published-page .simulated-content-label").filter(
                has_text="SIMULATED EXAMPLE"
            ).wait_for(timeout=10000)
            assert live.locator("main").count() == 1
            thai = live.goto(ORIGIN + "/v4/th/pages/" + slug, wait_until="domcontentloaded")
            assert thai.status == 200
            live.locator(".published-page h1").filter(has_text=slug).wait_for(timeout=10000)
            assert live.locator("main").count() == 1
            assert live.locator("main [role=alert]").count() == 0

        # Verify the normal archive/rollback/archive path and its audit history.
        assert ctx.request.get(public).status == 200
        review = check.locator(".studio-actions button")
        change(check, review.nth(6), endpoint)
        assert ctx.request.get(public).status == 404
        change(check, review.nth(7), endpoint)
        try:
            assert ctx.request.get(public).status == 200
        finally:
            change(check, review.nth(6), endpoint)
        with engine.connect() as db:
            status, owner, reviewer_id = db.execute(
                text(
                    "SELECT status,author_id,rights_reviewer_id FROM studio_items WHERE id=:id"
                ),
                {"id": item},
            ).one()
            assert status == "archived" and owner == actor and owner != reviewer_id
            history = list(
                db.scalars(
                    text(
                        "SELECT action FROM studio_item_revisions WHERE item_id=:id ORDER BY id"
                    ),
                    {"id": item},
                )
            )
            assert history[-3:] == ["archive", "rollback", "archive"]
        return {
            "kind": kind,
            "id": item,
            "status": status,
            "actions": history,
            "independent": True,
            "author_approval": 409,
            "simulated_label": True,
            "scheduled": scheduled,
            "release_window": [404, 200] if scheduled else None,
            "guest_th": None if scheduled else {"route": "/v4/th/pages/" + slug, "http": thai.status,
                                                  "title_matched": True, "main": 1, "alerts": 0},
        }
    finally:
        try:
            # A failed assertion must not leave the test's own banner public.
            cleanup_studio_fixture(engine, reviewer, item, slug, actor)
        finally:
            if live is not None:
                live.close()
            if check is not None:
                check.close()
            page.close()


def market_roundtrip(ctx, engine, actor):
    """Only this run's temporary catalogue entry can be edited by the browser."""
    import secrets

    from app.publication import EXERCISES, exercise_game_code

    ticket = secrets.token_hex(32)
    code = exercise_game_code(ticket)
    marker = EXERCISES / ("exercise-" + verify_launcher()["instance"] + ".sha256")
    marker.parent.mkdir(parents=True, exist_ok=True)
    # A previous QA process may have been interrupted before its finally block.
    # qa-local serializes writers; preserve a valid orphan marker and restore it
    # after this exercise instead of treating an abandoned token as a new owner.
    previous_marker = marker.read_bytes() if marker.exists() else None
    if previous_marker is not None and not re.fullmatch(rb"[0-9a-f]{64}", previous_marker):
        raise RuntimeError("invalid_qa_exercise_marker")
    marker.write_bytes(hashlib.sha256(ticket.encode()).hexdigest().encode())
    game = None
    try:
        with engine.begin() as db:
            game = db.scalar(
                text("""INSERT INTO game_products(provider_id,source,code,name,description,kind,available,category)
                 VALUES('24term','live',:code,:code,'Temporary isolated browser exercise','game',1,'QA') RETURNING id"""),
                {"code": code},
            )

        def catalog():
            return ctx.request.get(
                API + "market/games/" + str(game),
                headers={"X-SocialOne-Exercise": ticket},
                max_redirects=0,
            )

        assert catalog().status == 200
        page = open_panel(ctx, "merchandising", "[data-item]")
        panel = page.locator("[aria-labelledby=market-manager-title]")
        query = panel.locator("input[type=search]")
        query.fill(code)
        with page.expect_response(lambda r: "merchandising/items?" in r.url) as reply:
            query.press("Enter")
        assert reply.value.json()["total"] == 1
        row = panel.locator('[data-item="' + str(game) + '"]')
        visible = row.locator("[type=checkbox]").first
        featured = row.locator("[type=checkbox]").last
        publish_at = row.locator("input[type=datetime-local]")
        sort_order = row.locator("input[type=number]")

        def save(version):
            panel.locator('input[minlength="10"]').fill(
                "Isolated visibility test " + code
            )
            saved = change(page, row.locator("button").first, "merchandising/items")
            assert saved["version"] == version and saved["entity_id"] == str(game)
            with engine.connect() as db:
                receipt = (
                    db.execute(
                        text("""SELECT version, visible, featured, sort_order,visible_from
                    FROM market_merchandising WHERE entity_type='game' AND entity_id=:id AND updated_by=:actor"""),
                        {"id": str(game), "actor": actor},
                    )
                    .mappings()
                    .one()
                )
                assert receipt["version"] == version
                return receipt

        visible.uncheck()
        assert not save(1)["visible"] and catalog().status == 404
        visible.check()
        release = (datetime.now() + timedelta(seconds=69)).replace(second=0, microsecond=0)
        publish_at.fill(release.isoformat(timespec="minutes"))
        featured.check()
        sort_order.fill("-1")
        future = save(2)
        assert (
            future["visible_from"]
            and future["featured"]
            and future["sort_order"] == -1
            and catalog().status == 404
        )
        time.sleep(max(0, release.timestamp() - time.time()) + 0.5)
        assert catalog().status == 200
        with page.expect_response(lambda r: "merchandising/items?" in r.url):
            query.press("Enter")
        assert publish_at.input_value() == release.isoformat(timespec="minutes")
        visible.uncheck()
        sort_order.fill("4")
        elapsed = save(3)
        assert elapsed["visible_from"] == future["visible_from"] and elapsed["sort_order"] == 4
        assert not elapsed["visible"] and catalog().status == 404
        visible.check()
        assert save(4)["visible"] and catalog().status == 200
        page.close()
        with engine.connect() as db:
            audit = db.scalar(
                text(
                    "SELECT count(*) FROM audit_log WHERE action='market_merchandising_updated' AND actor_id=:actor"
                ),
                {"actor": actor},
            )
            assert audit == 4
        return {
            "game_id": game,
            "detail_http": [200, 404, 404, 200, 404, 200],
            "elapsed_preserved": True,
            "versions": [1, 2, 3, 4],
            "audit": audit,
        }
    finally:
        if previous_marker is None:
            marker.unlink(missing_ok=True)
        else:
            marker.write_bytes(previous_marker)
        if game is not None:
            with engine.begin() as db:
                db.execute(
                    text(
                        "UPDATE game_products SET available=0 WHERE id=:game AND code=:code AND category='QA'"
                    ),
                    {"game": game, "code": code},
                )


def markets(ctx):
    page = open_panel(ctx, "merchandising", "[data-item]")
    panel = page.locator("[aria-labelledby=market-manager-title]")
    select = panel.locator("select")
    counts = {}
    for kind in TYPES:
        if select.input_value() != kind:
            with page.expect_response(
                lambda r, kind=kind: "merchandising/items?entity_type=" + kind in r.url
            ) as reply:
                select.select_option(kind)
            assert reply.value.status == 200
        panel.locator("[data-item]").first.wait_for()
        counts[kind] = panel.locator("[data-item]").count()
    query = panel.locator("input[type=search]")
    query.fill("no-result-" + uuid4().hex)
    with page.expect_response(lambda r: "merchandising/items?" in r.url) as reply:
        query.press("Enter")
    assert reply.value.json()["total"] == 0
    page.close()
    return {"counts": counts, "empty": True}


def exercise(browser, actors, other, engine, out, only_cases=None):
    ctx = enter(browser, actors["admin"])
    reviewer = enter(browser, other["admin"])
    actor = actors["admin"][0]
    guest = browser.new_context(service_workers="block")
    guest.route(
        "**/*",
        lambda route: (
            route.continue_()
            if route.request.method == "GET"
            and route.request.url.startswith(ORIGIN + "/")
            else route.abort()
        ),
    )
    cases = [
        ("analytics", lambda: analytics_center(ctx)),
        ("seo", lambda: seo_center(ctx)),
        ("preview_recovery", lambda: preview_recovery(ctx)),
        ("website", lambda: website(ctx, engine, actor, guest)),
        ("market", lambda: markets(ctx)),
        ("market_write", lambda: market_roundtrip(ctx, engine, actor)),
        ("page", lambda: studio(ctx, reviewer, engine, guest, actor)),
        (
            "scheduled",
            lambda: studio(ctx, reviewer, engine, guest, actor, "banner", True),
        ),
    ]
    cases.extend(
        (kind, lambda kind=kind: studio(ctx, reviewer, engine, guest, actor, kind))
        for kind in ["banner", "news", "skin", "event", "promotion", "faq", "help"]
    )
    from scripts.qa import control_business

    cases.append(("business", lambda: control_business.run(ctx, engine, actor)))
    if only_cases:
        cases = [case for case in cases if case[0] in only_cases]
        if {name for name, _ in cases} != set(only_cases):
            raise RuntimeError("Unknown Control Center case")
    results = {}
    for name, test in cases:
        try:
            evidence = test()
            ok = name != "business" or all(
                row.get("status") == "PASS" for row in evidence.values()
            )
            results[name] = {"status": "PASS" if ok else "FAIL", "proof": evidence}
        except Exception as exc:  # noqa: BLE001 - persist only sanitized evidence and continue independent cases
            import traceback

            stack = [
                (Path(f.filename).name, f.lineno)
                for f in traceback.extract_tb(exc.__traceback__)
                if Path(f.filename).name.startswith("control_")
            ]
            results[name] = {
                "status": "FAIL",
                "error": type(exc).__name__,
                "lines": stack,
                "code": exc.args[0] if isinstance(exc, UnexpectedStatus) else None,
                "diagnostic_code": sanitized_diagnostic_code(exc),
            }
        (out / "actions.json").write_text(
            json.dumps(results, ensure_ascii=False, indent=2), encoding="utf8"
        )
        print(name, results[name]["status"])
    ctx.close()
    reviewer.close()
    guest.close()
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--only", nargs="*", choices=("analytics", "seo", "page", "banner"))
    args = parser.parse_args()
    run = args.run_id
    if (
        not __debug__
        or not re.fullmatch("control-[a-z0-9-]{1,52}", run)
        or ORIGIN != "http://127.0.0.1:18015"
    ):
        raise RuntimeError("QA only")
    proof = verify_launcher()
    engine = build_engine()
    assert all(proof[k] == v for k, v in inspect_database(engine).items())
    assert (
        proof["fixtures"]
        and not proof["provider_enabled"]
        and not proof["payment_enabled"]
    )
    out = Path("reports/private") / run
    out.mkdir(exist_ok=False)
    os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(
        Path(".local-tools/parallel-playwright-browsers").resolve()
    )
    index = hashlib.sha256(Path("frontend/dist/index.html").read_bytes()).hexdigest()
    with (
        sync_playwright() as play,
        identities(engine) as actors,
        identities(engine) as other,
    ):
        browser = play.chromium.launch()
        info = probe(browser, actors, engine, out)
        print(info["queries"])
        results = exercise(browser, actors, other, engine, out, args.only)
        browser.close()
    assert proof == verify_launcher()
    engine.dispose()
    assert (
        index
        == hashlib.sha256(Path("frontend/dist/index.html").read_bytes()).hexdigest()
    )
    (out / "verified.json").write_text(
        json.dumps({"qa": proof, "index": index}), encoding="utf8"
    )
    assert all(v["status"] == "PASS" for v in results.values())
    assert all(v["status"] == 200 for v in info["queries"].values())


if __name__ == "__main__":
    main()
