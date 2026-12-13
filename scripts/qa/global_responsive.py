"""Run the SocialOne responsive acceptance matrix against the isolated QA storefront."""

import argparse
import hashlib
import json
import os
import re
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
LOCAL_TOOLS = ROOT / ".local-tools"
PRIVATE_REPORTS = ROOT / "reports" / "private" / "global-responsive"
ORIGIN = "http://localhost:18015"
ROUTER = ROOT / "frontend" / "src" / "app-factory.ts"
LOCALE_MANIFEST = ROOT / "frontend" / "src" / "locales" / "manifest.json"
DOC_CHECKS = Path(__file__).with_name("global_responsive_dom.js").read_text("utf-8")
CORE = (320, 390, 768, 1024, 1440)
REQUIRED = (320, 360, 375, 390, 393, 412, 414, 430, 480, 600, 768, 800, 820, 834, 912,
            1024, 1180, 1280, 1366, 1440, 1536, 1920, 2560, 3440, 3840)
BREAKPOINTS = (352, 360, 380, 384, 408, 430, 440, 464, 500, 540, 560, 580, 600, 620,
               640, 650, 704, 760, 768, 800, 880, 900, 1000, 1024, 1100, 1150, 1180, 1280)
ALL_WIDTHS = tuple(sorted(set(REQUIRED) | {p + delta for p in BREAKPOINTS for delta in (-1, 1)}))
HIGH_RISK = {
    "", "games", "games/:id", "services", "game-accounts", "offers/gear", "offers/membership",
    "shop", "shop/:sku", "login", "register", "cart", "deposit", "wallet", "history",
    "support", "dashboard", "admin", "admin-market", "admin/affiliate", "@search",
}
ADMIN = {"admin", "admin-market", "admin/affiliate"}
DISCOVERY = {"games/:id": "games", "news/:slug": "news", "shop/:sku": "shop", "guides/:slug": "guides"}
EXTRA_CASES = {"@search": "?q=Valorant", "@empty-search": "?q=qa-no-result-fc8b6d5a"}
ROLES = ("guest", "customer", "admin")
ENGINES = ("chromium", "chrome", "msedge", "firefox", "webkit")
SAMPLE_WIDTHS = {320, 390, 768, 1440, 3840}
ALLOW_READ = {"GET", "HEAD", "OPTIONS"}
EXPECTED_401 = {"/api/v1/me", "/api/v1/market/notifications/unread"}
CLS_SETUP = """() => {
  const supported = PerformanceObserver.supportedEntryTypes?.includes('layout-shift') || false;
  window.__a21Cls = {supported, score:0, window:0, start:undefined, last:undefined, entries:[]};
  if (!supported) return;
  const stats = window.__a21Cls;
  new PerformanceObserver(list => {
    for (const value of list.getEntries()) {
      if (value.hadRecentInput) continue;
      if (stats.start === undefined || value.startTime - stats.last >= 1000 || value.startTime - stats.start >= 5000) {
        stats.start = value.startTime;
        stats.window = 0;
      }
      stats.last = value.startTime;
      stats.window += value.value;
      stats.score = Math.max(stats.score, stats.window);
      if (value.value > .01) {
        const sources = value.sources.map(({node}) => [(node?.localName || ''), ...[...(node?.classList || [])]
          .filter(name => /^[a-z][a-z_-]+$/i.test(name)).slice(0, 3)].join('.'));
        stats.entries.push({at_ms:Math.round(value.startTime), score:value.value, sources});
        stats.entries.sort((first, second) => second.score - first.score);
        stats.entries.splice(5);
      }
    }
  }).observe({type:'layout-shift', buffered:true});
}"""
SETTLE = """async () => {
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
}"""
KEYBOARD_STATE = """() => {
  const e = document.activeElement;
  if (!e || e === document.body) return {body:true};
  const r = e.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2;
  const cover = document.elementFromPoint(x,y);
  let issue = '';
  if (r.width <= 1 || r.height <= 1) issue = 'keyboard-hidden-focus';
  else if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) issue = 'keyboard-offscreen-focus';
  else if (cover && !e.contains(cover) && !cover.contains(e)) {
    if (cover.closest('.store-header')) issue = 'fixed-header-overlap';
    else if (cover.closest('.market-quick-links,.mobile-bottom-nav')) issue = 'bottom-navigation-overlap';
    else if (cover.closest('[role=dialog],[aria-modal=true]')) issue = 'keyboard-modal-focus-escape';
  }
  return {skip:e.matches('.skip-link'), tag:e.localName, issue, box:[r.x,r.y,r.width,r.height].map(Math.round)};
}"""


def parser():
    result = argparse.ArgumentParser(description=__doc__)
    result.add_argument("--matrix", choices=("core", "high-risk", "all-widths", "locales"), default="core")
    result.add_argument("--roles", default="guest")
    result.add_argument("--routes", default=".*", help="regex applied to source route patterns")
    result.add_argument("--widths", help="comma-separated CSS viewport widths")
    result.add_argument("--engines", default="chromium", help="chromium,chrome,msedge,firefox,webkit")
    result.add_argument("--locales", help="comma-separated codes from the frontend locale manifest")
    result.add_argument("--themes", help="light,dark")
    result.add_argument("--devices", default="desktop", help="desktop,iphone,android")
    result.add_argument("--layout", choices=("portrait", "landscape", "short"), default="portrait")
    result.add_argument("--zoom", default="100", help="100,125,150,200 viewport-equivalent reflow percentages")
    result.add_argument("--text-scale", type=int, choices=(100, 125, 150, 200), default=100)
    result.add_argument("--samples", type=Path, help="private JSON map of route pattern to a verified relative path")
    result.add_argument("--screenshots", choices=("sample", "failures", "all", "none"), default="sample")
    result.add_argument("--compare", type=Path, help="prior output directory with matching screenshots")
    result.add_argument("--baseline-label", default="unlabeled", choices=("unlabeled", "before", "after"))
    result.add_argument("--output", required=True, type=Path)
    result.add_argument("--reload", action="store_true", help="also run a browser reload after each direct visit")
    result.add_argument("--skip-interactions", action="store_true", help="geometry and navigation only, for triage")
    result.add_argument("--timeout-ms", type=int, default=10000)
    result.add_argument("--settle-ms", type=int, default=150)
    result.add_argument("--list", action="store_true", help="enumerate source routes without launching browsers")
    return result


def route_inventory():
    source = ROUTER.read_text("utf-8")
    routes = {}
    for path, line in re.findall(r"^\s*\{ path: '([^']*)',([^\n]*)", source, re.M):
        if path.startswith("/:locale"):
            continue
        pattern = path.replace("\\\\", "\\")
        if pattern.lstrip("/") == ":pathMatch(.*)*":
            routes[pattern] = {"access": "public", "status": 404, "sample": "qa-responsive-missing-page"}
        else:
            access = "customer" if "meta: customer" in line else "account" if "meta: account" in line else "public"
            routes[pattern] = {"access": "admin" if path in ADMIN else access,
                               "status": 200, "sample": None if ":" in pattern else pattern}
    file = ROUTER.with_name("business-pages.json")
    for path in ["policies", *json.loads(file.read_text("utf-8"))]:
        routes[path] = {"access": "public", "status": 200, "sample": path}
    for pattern, sample in EXTRA_CASES.items():
        routes[pattern] = {"access": "public", "status": 200, "sample": sample}
    return routes


def site_url(locale, path):
    return f"{ORIGIN}/v4/{locale}/{path}"


def is_qa(url):
    target = urlsplit(url)
    return target.scheme == "http" and target.netloc in {"localhost:18015", "127.0.0.1:18015"}


def protect_request(route):
    url = route.request.url
    if route.request.method not in ALLOW_READ or not is_qa(url):
        route.abort("blockedbyclient")
    else:
        route.fallback()


def sample_matches(pattern, value):
    target = urlsplit(value)
    if target.scheme or target.netloc or target.path.startswith("/") or ".." in target.path.split("/"):
        return False
    parts = []
    for part in pattern.split("/"):
        if part.startswith(":"):
            # Custom Vue route regexes are mirrored here without evaluating source expressions.
            parts.append(r"\d+" if part.startswith(":id(") else r"(?:social|game|shop)" if part.startswith(":kind(") else "[^/]+")
        else:
            parts.append(re.escape(part))
    return bool(re.fullmatch("/".join(parts), unquote(target.path)))


def discover_samples(page, locale, routes, overrides, timeout):
    samples = dict(overrides)
    for pattern, listing in DISCOVERY.items():
        if pattern in samples or pattern not in routes:
            continue
        try:
            response = page.goto(site_url(locale, listing), wait_until="domcontentloaded", timeout=timeout)
            if response is None or response.status != 200:
                continue
            page.locator("#main-content").wait_for(state="visible", timeout=timeout)
            page.locator(f'#main-content a[href*="/{listing}/"]').first.wait_for(state="attached", timeout=min(timeout, 3000))
            links = page.locator("#main-content a[href]").evaluate_all("(links) => links.map(a => a.href)")
        except Exception:
            continue
        for link in links:
            prefix = f"/v4/{locale}/"
            target = urlsplit(link)
            if not is_qa(link) or not target.path.startswith(prefix):
                continue
            path = target.path.removeprefix(prefix)
            if sample_matches(pattern, path):
                samples[pattern] = path
                break
    return samples


def add_issue(record, check, *, state="initial", **detail):
    issue = {"check": check, "state": state, **detail}
    if issue not in record["issues"]:
        record["issues"].append(issue)


def scan(page, record, state="initial", **options):
    result = page.evaluate(DOC_CHECKS, options)
    if state == "initial":
        record["dom"] = {key: value for key, value in result.items() if key not in ("issues", "observed")}
    for entry in result["issues"]:
        add_issue(record, state=state, **entry)
    for entry in result["observed"]:
        entry["state"] = state
        if entry not in record["observations"]:
            record["observations"].append(entry)


def collect_images(page, record):
    # Request local image bytes through the same GET-only browser context with priority for
    # images already in view. Lazy images farther down the page are decoded independently.
    result = page.evaluate("""async () => {
      const local = [...document.images].filter(img => img.getClientRects().length)
        .map(img => img.currentSrc || img.src).filter(src => src && new URL(src).origin === location.origin);
      const sources = [...new Set(local)];
      const broken = await Promise.all(sources.map(async (src, index) => {
        const image = new Image();
        image.src = src;
        try {
          await Promise.race([image.decode(), new Promise((_, reject) => setTimeout(() => reject('timeout'), 1800))]);
          return null;
        } catch (error) { return {index:index + 1, timedOut:error === 'timeout'}; }
      }));
      return {distinct:sources.length, broken:broken.filter(Boolean)};
    }""")
    record["decoded_image_sources"] = result["distinct"]
    for entry in result["broken"]:
        if entry["timedOut"]:
            record["unverified"].append("local-image-decode-timeout")
        else:
            add_issue(record, "broken-image", source_index=entry["index"], state="lazy-decode")


def keyboard(page, record):
    page.evaluate("window.scrollTo(0, 0)")
    page.keyboard.press("Tab")
    first = page.evaluate(KEYBOARD_STATE)
    if first.get("skip"):
        page.keyboard.press("Enter")
        if not page.locator("#main-content").evaluate("el => el === document.activeElement"):
            add_issue(record, "keyboard-skip-target", state="keyboard")
        page.evaluate("document.activeElement.blur(); window.scrollTo(0,0)")
    else:
        add_issue(record, "keyboard-skip-link", state="keyboard")
    traversed = 0
    for index in range(12):
        page.keyboard.press("Tab")
        # Firefox and WebKit schedule scrolling a frame after keyboard focus moves.
        page.evaluate(SETTLE)
        focus = page.evaluate(KEYBOARD_STATE)
        if focus.get("body"):
            break
        traversed += 1
        if focus.get("issue"):
            add_issue(record, focus["issue"], state="keyboard", position=index + 1,
                      tag=focus["tag"], box=focus["box"])
    if traversed < 4:
        add_issue(record, "keyboard-traversal", state="keyboard", count=traversed)
    record["keyboard_steps"] = traversed
    page.evaluate("document.activeElement.blur(); window.scrollTo(0,0)")


def controls(page, record, touch, capture_state):
    cases = {
        "mobile-navigation": (".mobile-menu-toggle", "#site-navigation.mobile-open"),
        "language-menu": (".language-control > button", ".language-picker"),
        "account-menu": (".header-account > summary", ".account-nav"),
        "listing-filter-sheet": (".game-accounts-mobile-filter-trigger", "#mobile-game-account-filters"),
        "filter-sheet": (".filter-launcher", ".filter-sheet"),
        "affiliate-filters": (".affiliate-filter-toggle", ".affiliate-filter-sheet"),
    }
    record["opened_controls"] = []
    for name, (trigger, panel) in cases.items():
        button = page.locator(trigger).first
        if not button.is_visible():
            continue
        try:
            button.click(timeout=1300)
            popup = page.locator(panel).first
            popup.wait_for(state="visible", timeout=1300)
            record["opened_controls"].append(name)
            scan(page, record, name, touch=touch, quick=True)
            if name in ("mobile-navigation", "listing-filter-sheet", "affiliate-filters", "filter-sheet"):
                capture_state(name)
            page.keyboard.press("Escape")
            if name in ("language-menu", "mobile-navigation", "account-menu", "listing-filter-sheet", "affiliate-filters", "filter-sheet"):
                popup.wait_for(state="hidden", timeout=1500)
                if not button.evaluate("el => el === document.activeElement"):
                    add_issue(record, "keyboard-dismiss-or-focus-restore", state=name)
                if popup.is_visible():
                    button.click(timeout=1300)
        except Exception as err:
            add_issue(record, "unreachable-control", state=name, error_type=type(err).__name__)
    if page.locator(".login-panel input[required]").count():
        invalid = page.locator(".login-panel form").evaluate("form => !form.checkValidity()")
        record["invalid_required_fields"] = invalid
        if not invalid:
            add_issue(record, "form-required-validation", state="form-validation")


def screenshot(page, path):
    page.screenshot(path=path, animations="disabled", caret="hide", timeout=5000)


def compare_images(previous, current):
    from PIL import Image, ImageChops

    with Image.open(previous) as before, Image.open(current) as after:
        before, after = before.convert("RGB"), after.convert("RGB")
        if before.size != after.size:
            return {"status": "size-changed", "before": before.size, "after": after.size}
        delta = ImageChops.difference(before, after)
        changed = ImageChops.lighter(ImageChops.lighter(*delta.split()[:2]), delta.split()[2])
        histogram = changed.histogram()
        return {"status": "compared", "changed_pixel_fraction": round(sum(histogram[17:]) / (before.width * before.height), 6)}


def browsers(playwright, engine):
    # Keep credentials from the QA launcher out of every browser process.
    keys = ("SYSTEMROOT", "WINDIR", "TEMP", "TMP", "PATH", "HOME", "USERPROFILE", "LOCALAPPDATA",
            "DISPLAY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR", "LANG")
    browser_env = {key: os.environ[key] for key in keys if key in os.environ}
    if engine in ("chromium", "chrome", "msedge"):
        channel = None if engine == "chromium" else engine
        return playwright.chromium.launch(channel=channel, chromium_sandbox=True, env=browser_env)
    return getattr(playwright, engine).launch(env=browser_env)


def run_case(page, args, evidence, route, config, filename):
    record = {"route": route["pattern"], **config, "issues": [], "observations": [], "unverified": []}
    locale, theme, role = config["locale"], config["theme"], config["role"]
    viewport = {"width": config["css_width"], "height": config["css_height"]}
    touch = config["device"] != "desktop"
    console_events = Counter()
    failed_responses = Counter()
    cross_origin = Counter()
    blocked_methods = Counter()
    known_routes = {"/api/v1/me": "session", "/api/v1/market/render-snapshot": "snapshot"}

    def on_console(message):
        if message.type == "error":
            # Console text can contain request URLs and private values. Retain classification only.
            console_events["resource" if "Failed to load resource" in message.text else "error"] += 1

    def on_response(response):
        path = urlsplit(response.url).path
        if (response.status >= 400 and path.startswith("/api/") and
                not (role == "guest" and response.status == 401 and path in EXPECTED_401)):
            failed_responses[f'{known_routes.get(path, "api")}-{response.status}'] += 1

    def on_request(request):
        if request.method not in ALLOW_READ:
            blocked_methods[request.method] += 1
        if not is_qa(request.url):
            cross_origin[request.resource_type] += 1

    def on_pageerror(error):
        console_events["uncaught"] += 1

    def capture_state(state):
        sample = config["width"] in SAMPLE_WIDTHS and route["pattern"] in HIGH_RISK
        capture = args.screenshots == "all" or (args.screenshots == "sample" and sample)
        if role == "guest" and capture:
            state_path = evidence / (filename + "-" + state + ".png")
            screenshot(page, state_path)
            record.setdefault("screenshots", []).append(state_path.name)
            if args.compare and (args.compare / state_path.name).is_file():
                record.setdefault("visual_comparison", {})[state] = compare_images(args.compare / state_path.name, state_path)

    for event, handler in (("console", on_console), ("response", on_response), ("request", on_request), ("pageerror", on_pageerror)):
        page.on(event, handler)
    step = "direct-load"
    try:
        page.set_viewport_size(viewport)
        response = page.goto(site_url(locale, route["sample"]), wait_until="domcontentloaded", timeout=args.timeout_ms)
        record["direct_status"] = response.status if response else None
        if record["direct_status"] != route["status"]:
            add_issue(record, "direct-load-status", expected=route["status"], actual=record["direct_status"])
        if response and "text/html" not in response.headers.get("content-type", ""):
            add_issue(record, "html-route-not-served", status=response.status)
            raise RuntimeError("direct route did not serve an HTML document")
        ready_content = page.locator("#main-content > :not([role=status]):not(.translation-notice):not(nav)").first
        step = "render"
        ready_content.wait_for(state="visible", timeout=args.timeout_ms)
        if args.reload:
            step = "reload"
            reload = page.reload(wait_until="domcontentloaded", timeout=args.timeout_ms)
            record["reload_status"] = reload.status if reload else None
            if record["reload_status"] != route["status"]:
                add_issue(record, "reload-status", expected=route["status"], actual=record["reload_status"])
            ready_content.wait_for(state="visible", timeout=args.timeout_ms)
        step = "layout"
        if args.text_scale != 100:
            page.evaluate("(size) => document.documentElement.style.fontSize = size + '%'", args.text_scale)
        page.evaluate(SETTLE)
        if args.settle_ms:
            page.wait_for_timeout(args.settle_ms)
        doc = page.evaluate("""() => ({lang:document.documentElement.lang, dir:document.documentElement.dir,
          theme:document.documentElement.dataset.theme || 'light', guest:!!document.querySelector('.header-login'),
          customer:!!document.querySelector('.header-wallet,.compact-wallet'),
          staff:!!document.querySelector('.header-account a[href$="/admin"]'),
          loginPanel:!!document.querySelector('.login-panel'), cls:window.__a21Cls})""")
        if doc["theme"] != theme:
            add_issue(record, "theme-not-applied", expected=theme)
        for key in ("lang", "dir"):
            if doc[key] != route["locale_settings"][key]:
                add_issue(record, "locale-" + key, expected=route["locale_settings"][key], actual=doc[key])
        record["document_lang"] = doc["lang"]
        record["document_dir"] = doc["dir"]
        if not {"guest": doc["guest"], "customer": doc["customer"], "admin": doc["staff"]}[role]:
            add_issue(record, "expected-session-state", state="session", role=role)
        if role == "guest" and route["access"] != "public" and not doc["loginPanel"]:
            add_issue(record, "guest-private-route-gate", state="session")
        record["layout_shift"] = doc["cls"]["score"] if doc["cls"] and doc["cls"]["supported"] else None
        record["layout_shift_entries"] = doc["cls"]["entries"] if doc["cls"] else []
        if record["layout_shift"] is None:
            record["unverified"].append("layout-shift-api-unavailable")
        elif record["layout_shift"] > .1:
            add_issue(record, "layout-shift", score=record["layout_shift"], maximum=.1)
        scan(page, record, touch=touch)
        if record["dom"]["viewport"] != [viewport["width"], viewport["height"]]:
            add_issue(record, "css-viewport-mismatch", actual=record["dom"]["viewport"], expected=list(viewport.values()))
        if not record["dom"]["counts"]["headings"]:
            add_issue(record, "main-content-missing-heading")
        if args.screenshots == "all" or args.screenshots == "sample":
            step = "screenshot"
            capture_state("initial")
        if not args.skip_interactions:
            step = "image-decode"
            collect_images(page, record)
            step = "keyboard"
            keyboard(page, record)
            step = "controls"
            controls(page, record, touch, capture_state)
            step = "page-end"
            page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
            scan(page, record, "page-end", touch=touch, quick=True, atPageEnd=True)
            page.evaluate("window.scrollTo(0, 0)")
        if not is_qa(page.url):
            add_issue(record, "unexpected-origin")
        target = urlsplit(page.url)
        initial_target = urlsplit(site_url(locale, route["sample"]))
        record["same_path_after_hydration"] = unquote(target.path) == unquote(initial_target.path)
        if route["status"] == 200 and not target.path.startswith(f"/v4/{locale}"):
            add_issue(record, "unexpected-final-locale-path")
    except Exception as err:
        if not any(issue["check"] == "html-route-not-served" for issue in record["issues"]):
            add_issue(record, "runner-step-error", state=step, error_type=type(err).__name__)
    if console_events["uncaught"]:
        add_issue(record, "page-error", count=console_events["uncaught"])
    if console_events["error"]:
        add_issue(record, "browser-console-error", count=console_events["error"])
    if failed_responses:
        add_issue(record, "api-response-error", statuses=dict(failed_responses))
    if blocked_methods:
        add_issue(record, "read-only-request-blocked", methods=dict(blocked_methods))
    if cross_origin:
        record["unverified"].append("external-resources-blocked-by-qa")
    record["console_counts"] = dict(console_events)
    record["external_request_types"] = dict(cross_origin)
    if role == "guest" and record["issues"] and args.screenshots == "failures":
        try:
            screenshot(page, evidence / (filename + "-failure.png"))
            record["screenshots"] = [filename + "-failure.png"]
        except Exception:
            record["unverified"].append("failure-screenshot")
    for event, handler in (("console", on_console), ("response", on_response), ("request", on_request), ("pageerror", on_pageerror)):
        page.remove_listener(event, handler)
    record["unverified"] = list(dict.fromkeys(record["unverified"]))
    record["status"] = "FAIL" if record["issues"] else "NOT_VERIFIED" if record["unverified"] else "PASS"
    return record


def split_values(raw, allowed, key):
    result = list(dict.fromkeys(raw.split(",")))
    if any(value not in allowed for value in result):
        raise ValueError(f"{key} must use these values: {', '.join(allowed)}")
    return result


def run(args, prepare_context=None):
    """prepare_context(context, role) may initialize authorized synthetic GET session state."""
    destination = args.output.resolve()
    if not destination.is_relative_to(PRIVATE_REPORTS.resolve()):
        raise ValueError("output must be in reports/private/global-responsive")
    if args.compare and not args.compare.resolve().is_relative_to(PRIVATE_REPORTS.resolve()):
        raise ValueError("comparison must be in reports/private/global-responsive")
    if not 0 <= args.settle_ms <= 5000 or not 1000 <= args.timeout_ms <= 60000:
        raise ValueError("settle must be 0–5000 ms and timeout 1000–60000 ms")
    roles = split_values(args.roles, ROLES, "roles")
    if set(roles) != {"guest"} and prepare_context is None:
        raise ValueError("customer and admin need the authorized in-process QA prepare_context hook")
    registry = {entry["code"]: {"lang": entry["htmlLang"], "dir": entry["dir"]}
                for entry in json.loads(LOCALE_MANIFEST.read_text("utf-8"))}
    locales = split_values(args.locales or (",".join(registry) if args.matrix == "locales" else "th"), registry, "locales")
    engines = split_values(args.engines, ENGINES, "engines")
    themes = split_values(args.themes or ("light,dark" if args.matrix == "locales" else "light"), ("light", "dark"), "themes")
    devices = split_values(args.devices, ("desktop", "iphone", "android"), "devices")
    zooms = [int(item) for item in split_values(args.zoom, ("100", "125", "150", "200"), "zoom")]
    widths = (tuple(dict.fromkeys(int(value) for value in args.widths.split(","))) if args.widths
              else ALL_WIDTHS if args.matrix in ("high-risk", "all-widths") else CORE)
    if not widths or any(not 240 <= width <= 5000 for width in widths):
        raise ValueError("each viewport width must be within 240–5000 CSS px")
    inventory = route_inventory()
    high_risk_only = args.matrix in ("high-risk", "locales")
    selection = {p: route for p, route in inventory.items() if re.search(args.routes, p) and
                 (not high_risk_only or p in HIGH_RISK)}
    if not selection:
        raise ValueError("no routes matched")
    if args.list:
        print(json.dumps(selection, indent=2))
        return 0
    overrides = json.loads(args.samples.read_text("utf-8")) if args.samples else {}
    if any(p not in inventory or ":" not in p or not sample_matches(p, sample)
           for p, sample in overrides.items()):
        raise ValueError("each sample must be a relative path matching a parameterized Vue route")
    sys.path.insert(0, str(LOCAL_TOOLS))
    from playwright.sync_api import sync_playwright

    default_cache = {"chromium": "parallel-playwright-browsers", "firefox": "qa-browsers-1212", "webkit": "qa-browsers-1212"}
    device_profiles = {"iphone": "iPhone 13", "android": "Pixel 7"}
    base_browser_path = os.getenv("PLAYWRIGHT_BROWSERS_PATH")
    candidate = hashlib.sha256(ROUTER.read_bytes()).hexdigest()
    started = datetime.now(timezone.utc).isoformat()
    start_time = time.monotonic()
    destination.mkdir(parents=True, exist_ok=True)
    journal = destination / "cases.jsonl"
    # Opening before a run avoids attaching rows from a previous candidate.
    journal.write_text("", "utf-8")
    rows, unavailable = [], {}
    browser_versions = {}
    for engine in engines:
        if not base_browser_path and engine in default_cache:
            os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(LOCAL_TOOLS / default_cache[engine])
        with sync_playwright() as playwright:
            try:
                browser = browsers(playwright, engine)
            except Exception as err:
                unavailable[engine] = type(err).__name__
                continue
            browser_versions[engine] = browser.version
            for role in roles:
                for device in devices:
                    for locale in locales:
                        for theme in themes:
                            config = {"engine": engine, "role": role, "device": device, "locale": locale, "theme": theme}
                            settings = dict(playwright.devices[device_profiles[device]]) if device != "desktop" else {}
                            settings.pop("default_browser_type", None)
                            if engine == "firefox" and settings.get("is_mobile"):
                                unavailable[f"{engine}/{device}"] = "mobile viewport emulation unsupported"
                                continue
                            settings.update(color_scheme=theme, locale=registry[locale]["lang"], reduced_motion="reduce",
                                            service_workers="block")
                            context = browser.new_context(**settings)
                            if prepare_context and role != "guest":
                                prepare_context(context, role)
                            context.route("**/*", protect_request)
                            context.add_init_script("if (location.origin === '" + ORIGIN + "') {"
                                                    "localStorage.setItem('socialone-display-preferences','allow');"
                                                    "localStorage.setItem('socialone-theme'," + json.dumps(theme) + ");}")
                            context.add_init_script("(" + CLS_SETUP + ")()")
                            page = context.new_page()
                            samples = discover_samples(page, locale, selection, overrides, args.timeout_ms)
                            for pattern, meta in selection.items():
                                route = {**meta, "pattern": pattern, "locale_settings": registry[locale]}
                                route["sample"] = route["sample"] if route["sample"] is not None else samples.get(pattern)
                                for width in widths:
                                    for zoom in zooms:
                                        css_width = round(width * 100 / zoom)
                                        height = (360 if args.layout == "landscape" else 420 if args.layout == "short"
                                                  else 844 if width <= 480 else 1024 if width <= 1024 else 900 if width < 2000 else 1440)
                                        case = {**config, "width": width, "height": height, "css_width": css_width,
                                                "css_height": round(height * 100 / zoom), "layout": args.layout,
                                                "zoom_equivalent": zoom, "text_scale": args.text_scale}
                                        route_slug = re.sub(r"[^a-z0-9]+", "-", pattern.lower()).strip("-") or "home"
                                        slug = f"{engine}-{role}-{device}-{locale}-{theme}-{width}x{height}-{zoom}-{args.text_scale}-{route_slug}"
                                        if route["sample"] is None:
                                            record = {"route": pattern, **case, "status": "NOT_VERIFIED", "issues": [],
                                                      "unverified": ["live-sample-not-discovered"]}
                                        else:
                                            record = run_case(page, args, destination, route, case, slug)
                                        rows.append(record)
                                        with journal.open("a", encoding="utf-8") as stream:
                                            stream.write(json.dumps(record, ensure_ascii=False) + "\n")
                                        if len(rows) <= 5 or len(rows) % 25 == 0:
                                            print(f"{len(rows)} cases completed ({record['status']})", flush=True)
                            context.close()
            browser.close()
    if base_browser_path is None:
        os.environ.pop("PLAYWRIGHT_BROWSERS_PATH", None)
    attempted = [row for row in rows if "direct_status" in row]
    summary = {
        "label": args.baseline_label, "origin": ORIGIN, "observed_from_utc": started,
        "seconds": round(time.monotonic() - start_time, 1), "router_source_sha256": candidate,
        "playwright_version": version("playwright"), "browser_versions": browser_versions,
        "unavailable_engines_or_profiles": unavailable, "source_patterns": list(inventory),
        "selected_patterns": list(selection), "measured_patterns": sorted({row["route"] for row in attempted}),
        "measured_widths": sorted({row["width"] for row in attempted}),
        "measured_locales": sorted({row["locale"] for row in attempted}),
        "measured_themes": sorted({row["theme"] for row in attempted}),
        "measured_devices": sorted({row["device"] for row in attempted}),
        "counts": dict(Counter(row["status"] for row in rows)),
        "defects": dict(Counter(issue["check"] for row in rows for issue in row["issues"])),
        "unverified": dict(Counter(value for row in rows for value in row["unverified"])),
        "screenshots": sum(len(row.get("screenshots", [])) for row in rows),
        "interaction_checks": not args.skip_interactions, "explicit_browser_reload": args.reload,
        "total_cases": len(rows), "executed_cases": len(attempted),
    }
    (destination / "summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", "utf-8")
    print(json.dumps(summary, ensure_ascii=False), flush=True)
    return 1 if summary["counts"].get("FAIL") else 2 if unavailable or summary["counts"].get("NOT_VERIFIED") else 0


if __name__ == "__main__":
    command = parser()
    try:
        status = run(command.parse_args())
    except (ValueError, OSError) as error:
        command.error(str(error))
    sys.exit(status)
