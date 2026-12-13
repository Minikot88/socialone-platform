"""Measure guest interactions in local Chrome against the verified 18015 QA storefront."""

import argparse
import hashlib
import json
import os
import re
import socket
import sys
from collections import Counter
from datetime import UTC, date, datetime
from pathlib import Path
from time import monotonic
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Error, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from qa_runtime import ORIGIN, verify_launcher

PRIVATE = ROOT / "reports" / "private"
PAGES = {"home": "", "games": "games", "gear": "offers/gear", "membership": "offers/membership"}
PREFIX = "/v4/th/"
DOCUMENTS = {PREFIX + path for path in PAGES.values()}
PUBLIC_API = {
    "/api/v1/me", "/api/v1/market/render-snapshot", "/api/v1/game-store", "/api/v1/market/catalog", "/api/v1/market/articles",
    "/api/v1/shop/products", "/api/v1/affiliate/offers", "/api/v1/market/search",
}
VIEWPORT = {"width": 390, "height": 844}
MIN_DURATION = 16
TARGET_MS = 200
TIMEOUT = 6000
MOBILE_CONTROLLER = re.compile(r"/v4/assets/socialone-controller-banner(?:-[\w-]+)?\.webp$")
DESKTOP_CONTROLLER = re.compile(r"/v4/assets/socialone-hero-controller(?:-[\w-]+)?\.jpg$")
MARKET_GAMES_ART = re.compile(r"/v4/assets/socialone-market-games-[A-Za-z0-9_-]+\.webp$")
DETAIL_API = re.compile(r"/api/v1/(?:affiliate/offers|market/games)/[1-9][0-9]{0,15}$")

# Count every reported interaction once by taking its longest event, including first-input
# when Chrome reports it below the ordinary event threshold. Never collect targets or keys.
OBSERVER = """() => {
  if (!globalThis.PerformanceObserver?.supportedEntryTypes?.includes('event')) return;
  const entries = [];
  function collect(records) {
    for (const event of records) {
      if (!event.interactionId) continue;
      entries.push({
        id: event.interactionId, start: event.startTime, duration_ms: event.duration,
        input_delay_ms: Math.max(0, event.processingStart - event.startTime),
        processing_ms: Math.max(0, event.processingEnd - event.processingStart),
        presentation_delay_estimate_ms: Math.max(0, event.startTime + event.duration - event.processingEnd),
      });
    }
  }
  const event = new PerformanceObserver(list => collect(list.getEntries()));
  event.observe({type: 'event', buffered: true, durationThreshold: 16});
  const first = new PerformanceObserver(list => collect(list.getEntries()));
  first.observe({type: 'first-input', buffered: true});
  window.__marketEventTiming = async () => {
    for (let frame = 0; frame < 3; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    collect(event.takeRecords());
    collect(first.takeRecords());
    return {entries, count: performance.interactionCount ?? null};
  };
}"""


class CheckFailed(RuntimeError):
    """A fixed, sanitized QA check failed."""


def require(condition, code):
    if not condition:
        raise CheckFailed(code)


def allowed_document(url):
    if not url.query:
        return url.path in DOCUMENTS
    query = parse_qs(url.query, keep_blank_values=True)
    if url.path == PREFIX:
        return set(query) == {"q"} and len(query["q"]) == 1 and 0 < len(query["q"][0]) <= 160
    if url.path in {PREFIX + PAGES["gear"], PREFIX + PAGES["membership"]}:
        return set(query) == {"offer"} and len(query["offer"]) == 1 and bool(
            re.fullmatch(r"[1-9][0-9]{0,15}", query["offer"][0]),
        )
    return False


def guest_get(route, counts):
    request = route.request
    url = urlsplit(request.url)
    same_origin = f"{url.scheme}://{url.netloc}" == ORIGIN
    if request.method != "GET":
        reason = "non_get_blocked"
    elif not same_origin:
        reason = "other_origin_blocked"
    elif request.is_navigation_request():
        reason = None if allowed_document(url) else "other_local_blocked"
    else:
        reason = None if (
            url.path in PUBLIC_API or DETAIL_API.fullmatch(url.path) or url.path.startswith("/v4/assets/")
        ) else "other_local_blocked"
    if reason:
        counts[reason] += 1
        route.abort("blockedbyclient")
        return
    # Playwright follows redirects by default. Fetch a single hop and reject redirects
    # so no follow-up escapes the method, origin or path checks.
    try:
        response = route.fetch(max_redirects=0, timeout=TIMEOUT)
    except Error:
        counts["local_get_failed"] += 1
        route.abort()
        return
    if 300 <= response.status < 400:
        counts["redirect_blocked"] += 1
        route.abort("blockedbyclient")
    else:
        counts["local_get"] += 1
        if response.status >= 400:
            counts["http_errors"] += 1
        if MOBILE_CONTROLLER.fullmatch(url.path):
            counts["mobile_controller_get"] += 1
        if DESKTOP_CONTROLLER.fullmatch(url.path):
            counts["desktop_controller_get"] += 1
        if MARKET_GAMES_ART.fullmatch(url.path):
            counts["market_games_art_get"] += 1
        route.fulfill(response=response)


def rank_events(entries):
    longest = {}
    for entry in entries:
        identifier = entry["id"]
        if identifier not in longest or entry["duration_ms"] > longest[identifier]["duration_ms"]:
            longest[identifier] = entry
    return sorted(longest.values(), key=lambda entry: entry["duration_ms"], reverse=True)


def snapshot(page):
    result = page.evaluate("() => window.__marketEventTiming?.() ?? null")
    require(result is not None, "event_timing_unsupported")
    return result


class Visit:
    def __init__(self, page, record):
        self.page = page
        self.record = record
        self.document = None

    def start(self, response, path):
        require(
            response is not None and response.status == 200 and self.page.url == ORIGIN + path,
            "unexpected_document",
        )
        self.document = {"html_sha256": hashlib.sha256(response.body()).hexdigest(), "actions": []}
        self.record["documents"].append(self.document)
        self.page.locator("#main-content h1").first.wait_for(state="visible")
        self.page.wait_for_function("() => Boolean(document.querySelector('#app')?.__vue_app__)")
        snapshot(self.page)

    def action(self, name, interact, verify):
        self.record["active_check"] = name
        result = {"action": name, "status": "FAIL"}
        self.document["actions"].append(result)
        before = snapshot(self.page)
        start = self.page.evaluate("performance.now()")
        try:
            interact()
            verify()
        finally:
            after = snapshot(self.page)
            events = rank_events(entry for entry in after["entries"] if entry["start"] >= start)
            count = None if before["count"] is None or after["count"] is None else after["count"] - before["count"]
            result.update(interaction_count=count, reported_interactions=len(events))
            if events:
                result["slowest_event"] = {
                    key: round(value, 2) for key, value in events[0].items() if key.endswith("_ms")
                }
        require(bool(events) or (count is not None and count > 0), "action_has_no_trusted_interaction")
        result["status"] = "PASS"

    def finish(self):
        observed = snapshot(self.page)
        events = rank_events(observed["entries"])
        count = observed["count"]
        rank = ((count if count is not None else len(events)) // 50)
        value = events[rank]["duration_ms"] if rank < len(events) else None
        self.document.update(
            interaction_count=count,
            reported_interactions=len(events),
            lab_inp_estimate_ms=value,
            estimate_status="measured" if value is not None else "no_reported_candidate",
            at_or_below_200ms=None if value is None else value <= TARGET_MS,
        )


def home(visit):
    page = visit.page
    menu = page.locator(".mobile-menu-toggle")
    visit.action("open_mobile_menu", menu.tap, lambda: expect(menu).to_have_attribute("aria-expanded", "true"))
    visit.action("close_mobile_menu", lambda: page.keyboard.press("Escape"),
                 lambda: expect(menu).to_have_attribute("aria-expanded", "false"))
    catalog = page.locator("details.all-games-disclosure")
    visit.action("expand_home_catalog", catalog.locator("summary").tap,
                 lambda: expect(catalog).to_have_attribute("open", ""))
    categories = catalog.locator(".category-tabs button")
    expect(categories.first).to_have_attribute("aria-pressed", "true")
    visit.record["named_categories"] = categories.count() - 1
    if categories.count() > 1:
        category = categories.nth(1)
        expect(category).to_have_attribute("aria-pressed", "false")
        visit.action("select_home_catalog_category", category.tap,
                     lambda: expect(category).to_have_attribute("aria-pressed", "true"))
    expect(catalog.locator(".storefront-game-card").first).to_be_visible()
    visit.action("close_home_catalog", catalog.locator("summary").tap,
                 lambda: expect(catalog).not_to_have_attribute("open", ""))


def use_search(visit, field, text, verify):
    visit.action("type_search", lambda: field.press_sequentially(text), verify)
    visit.action("clear_search", lambda: (field.press("ControlOrMeta+a"), field.press("Backspace")),
                 lambda: expect(field).to_have_value(""))


def query_fragment(title):
    tokens = re.findall(r"[A-Za-z0-9]{3,}", title)
    require(bool(tokens), "search_fixture_has_no_query_fragment")
    return tokens[0][:10]


def games(visit):
    page = visit.page
    expand = page.locator("button[aria-controls=game-options]")
    cards = page.locator("#game-options button")
    visit.action("expand_game_choices", expand.tap,
                 lambda: expect(expand).to_have_attribute("aria-expanded", "true"))
    selected = page.locator('#game-options button[aria-pressed="false"]:enabled').first
    title = selected.locator("strong").inner_text()
    visit.action("select_game", selected.tap,
                 lambda: expect(expand).to_have_attribute("aria-expanded", "false"))
    expect(page.locator(".topup-panel #selected-game")).to_contain_text(title)
    search = page.locator("main input[type=search]")
    token = query_fragment(cards.first.locator("strong").inner_text())
    use_search(visit, search, token, lambda: expect(cards.first).to_contain_text(re.compile(re.escape(token), re.IGNORECASE)))


def hero_artwork(page, case, counts):
    is_home = case == "home"
    selector = ".hero-visual img" if is_home else ".topup-hero .market-hero__art img"
    image = page.locator(selector)
    expect(image).to_be_visible()
    page.wait_for_load_state("load")
    details = image.evaluate("""async img => {
        await img.decode();
        const source = new URL(img.currentSrc);
        return { same_origin: source.origin === location.origin, path: source.pathname,
                 width: img.naturalWidth, height: img.naturalHeight,
                 resource_entries: performance.getEntriesByName(source.href, 'resource').length };
    }""")
    same_origin = details.pop("same_origin")
    path = details.pop("path")
    if is_home:
        require(same_origin and bool(MOBILE_CONTROLLER.fullmatch(path)), "mobile_controller_expected_local_webp")
        require(details["width"] > 0 and details["height"] > 0, "mobile_controller_image_not_loaded")
        require(counts["mobile_controller_get"] == 1 and counts["desktop_controller_get"] == 0,
                "mobile_controller_expected_one_get_without_desktop_fallback")
    else:
        require(same_origin and bool(MARKET_GAMES_ART.fullmatch(path)), "market_games_art_expected_local_webp")
        require(details["width"] > 0 and details["height"] > 0, "market_games_art_image_not_loaded")
        require(counts["market_games_art_get"] == 1, "market_games_art_expected_one_get")
        require(counts["mobile_controller_get"] == 0 and counts["desktop_controller_get"] == 0,
                "market_games_art_unexpected_controller_get")
    return details


def affiliate_response(response, market):
    return response.url == f"{ORIGIN}/api/v1/affiliate/offers?type={market}" and response.status == 200


def market_visit(visit, case, *, reload=False):
    visit.record["active_check"] = "reload_affiliate" if reload else "open_affiliate"
    page = visit.page
    path = PREFIX + PAGES[case]
    with page.expect_response(lambda response: affiliate_response(response, case)) as offers_response:
        response = (
            page.reload(wait_until="domcontentloaded") if reload
            else page.goto(ORIGIN + path, wait_until="domcontentloaded")
        )
    visit.start(response, path)
    offers = offers_response.value.json().get("offers", [])
    require(len(offers) > 12, "affiliate_requires_two_pages")
    expect(page.locator(".affiliate-card").first).to_be_visible()
    return offers


def filters(visit, offers):
    page = visit.page
    sheet = page.locator(".affiliate-filter-sheet")
    toggle = page.locator(".affiliate-filter-toggle")
    done = sheet.locator(".affiliate-filter-results")

    def field(name):
        return sheet.locator(f'[data-affiliate-filter="{name}"]')

    visit.action("open_mobile_filters", toggle.tap, lambda: expect(sheet).to_be_visible())
    category = field("category")
    option = category.locator("option").nth(1).get_attribute("value")
    visit.action("select_category", lambda: category.press("ArrowDown"),
                 lambda: expect(category).to_have_value(option))
    category_count = sum(offer.get("category") == option for offer in offers)
    expect(done).to_contain_text(re.compile(rf":\s*{category_count}\s*$"))
    visit.action("clear_category", lambda: category.press("Home"), lambda: expect(category).to_have_value(""))

    status = field("availability")
    visit.action("filter_available_only", status.tap, lambda: expect(status).to_be_checked())
    available_count = sum(offer.get("availability") in ("available", True) for offer in offers)
    expect(done).to_contain_text(re.compile(rf":\s*{available_count}\s*$"))
    visit.action("clear_availability", status.tap, lambda: expect(status).not_to_be_checked())

    # A date input's native picker syntax varies by host. Seed it by DOM fill, then
    # verify a trusted ArrowUp changes the date and exercise the resulting UTC filter.
    updated = field("updated-after")
    seed = date.today().replace(day=15).isoformat()
    updated.fill(seed)
    visit.action("change_update_date", lambda: updated.press("ArrowUp"),
                 lambda: expect(updated).not_to_have_value(seed))
    selected_date = updated.input_value()
    require(bool(selected_date), "update_date_empty")
    dated = [
        datetime.fromisoformat(offer["last_updated"]).astimezone(UTC).date()
        for offer in offers if not offer.get("is_sample") and offer.get("last_updated")
    ]
    date_count = sum(updated_date >= date.fromisoformat(selected_date) for updated_date in dated)
    expect(done).to_contain_text(re.compile(rf":\s*{date_count}\s*$"))
    visit.record["date_filter"] = {
        "dated_fixture_rows": len(dated), "matching_fixture_rows": date_count,
        "date_setup_fill_excluded_from_action_timing": True,
    }
    clear = sheet.locator(".affiliate-clear")
    visit.action("clear_filters", clear.tap, lambda: expect(updated).to_have_value(""))
    visit.action("apply_mobile_filters", done.tap, lambda: expect(sheet).to_be_hidden())


def market(visit, case):
    page = visit.page
    offers = market_visit(visit, case)
    cards = page.locator(".affiliate-card")
    results = page.locator(".affiliate-results-heading").first.get_by_role("status")
    search = page.locator(".affiliate-search input[type=search]")
    token = query_fragment(cards.first.locator("h2").inner_text())
    use_search(visit, search, token, lambda: expect(
        cards.locator("h2").filter(has_text=re.compile(re.escape(token), re.IGNORECASE)).first,
    ).to_be_visible())
    expect(results).to_contain_text(re.compile(rf":\s*{len(offers)}\s*$"))
    filters(visit, offers)
    table = page.locator(".affiliate-comparison thead th")
    compare = cards.first.locator("button[aria-pressed]:not([aria-label])")
    visit.action("compare_first_page_offer", compare.tap, lambda: expect(table).to_have_count(2))
    pager = page.locator(".affiliate-pagination")
    visit.action("next_offer_page", pager.locator("button").last.tap,
                 lambda: expect(pager.get_by_role("status")).to_contain_text(re.compile(r"^2\s*/")))
    visit.action("compare_second_page_offer", compare.tap, lambda: expect(table).to_have_count(3))
    headers = table.all_text_contents()
    require(len(set(headers[1:])) == 2, "comparison_expected_distinct_offers")
    visit.finish()
    market_visit(visit, case, reload=True)
    expect(pager.get_by_role("status")).to_contain_text(re.compile(r"^2\s*/"))
    expect(table).to_have_text(headers, use_inner_text=False)
    expect(search).to_have_value("")
    visit.record["comparison_restored_after_reload"] = True
    visit.action("previous_offer_page_after_reload", pager.locator("button").first.tap,
                 lambda: expect(pager.get_by_role("status")).to_contain_text(re.compile(r"^1\s*/")))
    return offers


def storefront_search_return(visit, case, offer):
    page = visit.page
    title = offer["title"]
    identifier = str(offer["id"])
    require(re.fullmatch(r"[1-9][0-9]{0,15}", identifier) and 0 < len(title) <= 160,
            "invalid_search_fixture")
    target = f"{PREFIX}{PAGES[case]}?offer={identifier}"
    sheet = page.locator(".affiliate-filter-sheet")
    visit.record["active_check"] = "apply_category_excluding_target_offer"
    page.locator(".affiliate-filter-toggle").tap()
    category = sheet.locator('[data-affiliate-filter="category"]')
    other_category = next((
        value for value in category.locator("option").evaluate_all("options => options.map(item => item.value)")
        if value and value != offer["category"]
    ), None)
    require(other_category is not None, "stale_filter_needs_second_category")
    category.select_option(other_category)
    sheet.locator(".affiliate-filter-results").tap()
    expect(sheet).to_be_hidden()
    expect(page.locator(".affiliate-card").get_by_role("heading", name=title, exact=True)).to_have_count(0)

    visit.record["active_check"] = "submit_storefront_search"
    page.locator(".mobile-menu-toggle").tap()
    search = page.locator("#header-search-input")
    search.fill(title)
    search.press("Enter")
    results = page.locator(".storefront-search-results")
    expect(results).to_have_attribute("aria-busy", "false")
    result = results.locator(f'a[href="{target}"]')
    expect(result).to_have_count(1)
    expect(result).to_contain_text(title)
    visit.record["active_check"] = "open_storefront_search_offer"
    result.tap()
    page.wait_for_url(ORIGIN + target)
    expect(page.locator("[data-affiliate-detail] .affiliate-card h2")).to_have_text(title)
    visit.record["storefront_search"] = {
        "sample": offer.get("is_sample") is True,
        "excluded_by_active_category_before_search": True,
        "offer_detail_matched_result": True,
    }


def run_case(browser, case, record):
    counts = Counter()
    record["network"] = counts
    context = browser.new_context(
        viewport=VIEWPORT, device_scale_factor=3, is_mobile=True, has_touch=True,
        locale="th-TH", timezone_id="UTC", service_workers="block", accept_downloads=False,
    )
    try:
        def guarded_get(route):
            counts["pending"] += 1
            try:
                guest_get(route, counts)
            finally:
                counts["pending"] -= 1

        context.route("**/*", guarded_get)
        context.route_web_socket("**/*", lambda ws: ws.close())
        context.add_init_script(f"({OBSERVER})();")
        page = context.new_page()
        page.set_default_timeout(TIMEOUT)
        page.on("pageerror", lambda _: counts.update(["uncaught_page_errors"]))
        visit = Visit(page, record)
        if case in ("gear", "membership"):
            offers = market(visit, case)
            visit.finish()
            storefront_search_return(visit, case, offers[0])
        else:
            record["active_check"] = "open_document"
            path = PREFIX + PAGES[case]
            visit.start(page.goto(ORIGIN + path, wait_until="domcontentloaded"), path)
            (home if case == "home" else games)(visit)
            visit.finish()
            artwork_key = "controller_artwork" if case == "home" else "market_artwork"
            record["active_check"] = f"mobile_{artwork_key}"
            record[artwork_key] = hero_artwork(page, case, counts)
        record["active_check"] = "browser_activity"
        # Lazy game covers can still be in flight after the last input. Drain the
        # guarded requests before closing Chrome, then check counters after teardown.
        deadline = monotonic() + TIMEOUT / 1000
        while True:
            previous = counts.copy()
            page.wait_for_timeout(100)
            if not counts["pending"] and previous == counts:
                break
            require(monotonic() < deadline, "network_not_drained")
    finally:
        context.close()
    denied = ("non_get_blocked", "redirect_blocked", "uncaught_page_errors", "pending", "http_errors",
              "other_local_blocked", "local_get_failed", "other_origin_blocked")
    require(not any(counts[key] for key in denied), "unexpected_browser_activity")
    del record["active_check"]


def run(cases, report):
    expected = verify_launcher()
    report["qa"] = {"instance": expected["instance"], "revision": expected["revision"], "port": expected["http_port"]}
    keys = ("SystemRoot", "WINDIR", "TEMP", "TMP", "PATH", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "ProgramFiles")
    clean_env = {key: os.environ[key] for key in keys if key in os.environ}
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sink:
        if os.name == "nt":
            sink.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        # A reserved, non-listening loopback port rejects Chrome background traffic.
        sink.bind(("127.0.0.1", 0))
        with patch.dict(os.environ, clean_env, clear=True), sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                channel="chrome", chromium_sandbox=True, env=clean_env,
                args=[
                    f"--proxy-server=http://127.0.0.1:{sink.getsockname()[1]}",
                    "--proxy-bypass-list=<-loopback>;http://127.0.0.1:18015",
                    "--disable-background-networking", "--disable-extensions", "--disable-quic",
                    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
                ],
            )
            try:
                report["chrome_version"] = browser.version
                for case in cases:
                    require(verify_launcher() == expected, "qa_identity_changed")
                    record = {"page": case, "status": "FAIL", "documents": []}
                    report["pages"].append(record)
                    try:
                        run_case(browser, case, record)
                        record["status"] = "PASS"
                    except (CheckFailed, Error, AssertionError) as error:
                        record["failure"] = str(error) if isinstance(error, CheckFailed) else type(error).__name__
            finally:
                browser.close()
    require(verify_launcher() == expected, "qa_identity_changed")
    return all(record["status"] == "PASS" for record in report["pages"])


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--output", type=Path, required=True, help="new JSON file under reports/private")
    args.add_argument("--pages", nargs="+", choices=tuple(PAGES), default=tuple(PAGES))
    options = args.parse_args()
    output = options.output.resolve()
    if (
        not PRIVATE.resolve().is_relative_to(ROOT)
        or not output.is_relative_to(PRIVATE.resolve())
        or output.suffix != ".json"
        or output.exists()
    ):
        args.error("--output must be a new JSON file under reports/private")
    if not output.parent.is_dir():
        args.error("--output parent directory must exist")
    report = {
        "schema_version": 1, "started_at_utc": datetime.now(UTC).isoformat(),
        "status": "FAIL", "viewport_css_pixels": VIEWPORT, "mobile_emulation": True, "device_pixel_ratio": 3,
        "locale": "th-TH", "throttling": "none", "event_timing_threshold_ms": MIN_DURATION,
        "lab_inp_target_ms": TARGET_MS, "field_inp": "NOT_MEASURED", "pages": [],
        "method": "Sampled trusted Playwright input against isolated QA with request interception. "
                  "Per-document estimate ranks the longest event per interaction and drops one outlier per "
                  "50 interactions when Chrome reports the count. Events below Chrome's threshold may be "
                  "omitted. Asynchronous application completion has separate assertions.",
    }
    with output.open("x", encoding="utf-8") as stream:
        try:
            if run(tuple(dict.fromkeys(options.pages)), report):
                report["status"] = "PASS"
        except (RuntimeError, Error, OSError) as error:
            report["failure"] = str(error) if isinstance(error, CheckFailed) else type(error).__name__
        finally:
            json.dump(report, stream, indent=2, ensure_ascii=True)
            stream.write("\n")
    print(report["status"])
    return int(report["status"] != "PASS")


if __name__ == "__main__":
    raise SystemExit(main())
