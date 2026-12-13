import argparse
import collections
import json
import os
import re
from pathlib import Path

import httpx
from playwright.sync_api import expect, sync_playwright

from scripts.qa_runtime import ORIGIN, verify_launcher

parser = argparse.ArgumentParser(
    description="Read-only Chrome checks on a freshly synced native QA catalog"
)
parser.add_argument("--run-id", required=True)
run_id = parser.parse_args().run_id
if not __debug__ or not re.fullmatch(r"[a-z0-9-]{2,60}", run_id):
    raise SystemExit("Use a fresh local run ID with assertions enabled")
proof = verify_launcher()
assert (
    proof["http_port"] == 18015
    and proof["fixtures"]
    and not proof["payment_enabled"]
    and not proof["provider_enabled"]
)
out = Path("reports/private") / run_id
out.mkdir(exist_ok=False)
report = dict(identity=proof, views=[], errors=[], checks=[])
with httpx.Client(base_url=ORIGIN + "/api/v1/", trust_env=False) as client:

    def read(route):
        res = client.get(route)
        assert res.status_code == 200 and res.headers["X-SocialOne-Fixtures"] == "1"
        return res.json()

    cat = read("market/catalog")
    assert cat["term_sync"]["games"] == len(cat["games"]) > 0
    assert all(
        g["source"] == "live" and "QA Arena" not in g["name"] for g in cat["games"]
    )
    assert sum(g["synced_packages"] for g in cat["games"]) == cat["term_sync"]["packages"]
    assert not any({"cost", "external_id", "rate", "markup"} & g.keys() for g in cat["games"])
    for g in cat["games"]:
        detail = read("market/games/" + str(g["id"]))
        assert detail["synced_packages"] == g["synced_packages"]
        assert "cost" not in detail and "external_id" not in detail
        assert all(
            p["retail"] > 0 and not {"cost", "external_id", "rate"} & p.keys()
            for p in detail["packages"]
        )
    report["games_with_packages"] = sum(g["synced_packages"] > 0 for g in cat["games"])
    report["games_with_retail"] = sum(g["price"] is not None for g in cat["games"])
    assert (
        cat["social_sync"]["services"]
        and cat["social_sync"]["at"]
        and cat["term_sync"]["at"]
    )
    report.update(
        term=cat["term_sync"],
        social=cat["social_sync"],
        published_social=len(cat["services"]),
    )
    articles = read("market/articles")["articles"]
    assert all(
        a["is_sample"] and not a["verified"] and not a["source_url"] for a in articles
    )
    report["editorial"] = collections.Counter(a["category"] for a in articles)
    assert len(report["editorial"]) == 4
    for a in articles:
        assert read("market/articles/" + a["slug"])["is_sample"]
    query = read("market/search?q=" + articles[0]["title"])
    assert any(
        s["ref"] == articles[0]["slug"] and s.get("is_sample") for s in query["items"]
    )
    accounts = read("market/game-accounts/listings?page_size=100")["items"]
    assert len(accounts) > 24
    assert all(a["is_sample"] and not a["seller_contact_url"] for a in accounts)
    report["sample_accounts"] = len(accounts)
    for market in ("gear", "membership"):
        offers = read("affiliate/offers?type=" + market)["offers"]
        assert len(offers) > 12 and all(
            o["is_sample"] and not o["destination_url"] and not o["source_url"]
            for o in offers
        )
        assert read("affiliate/offers/" + str(offers[-1]["id"]))["offer"] == offers[-1]
        report[market] = len(offers)
    report["checks"].append(
        "api contracts, sample detail, search and outbound isolation"
    )

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        headless=True,
        chromium_sandbox=True,
        env={
            k: os.environ[k]
            for k in ("SYSTEMROOT", "WINDIR", "TEMP", "TMP", "PATH")
            if k in os.environ
        },
    )
    report["chrome"] = browser.version
    try:
        for width, height in [(390, 844), (1440, 960)]:
            context = browser.new_context(
                viewport=dict(width=width, height=height),
                locale="th-TH",
                service_workers="block",
                reduced_motion="reduce",
            )
            context.route(
                "**/*",
                lambda r: (
                    r.continue_()
                    if r.request.url.startswith(ORIGIN + "/")
                    and r.request.method == "GET"
                    else r.abort()
                ),
            )
            page = context.new_page()
            page.set_default_timeout(5500)
            loc = page.locator
            page.on(
                "pageerror", lambda _: report["errors"].append("pageerror:" + route)
            )
            page.on(
                "response",
                lambda r: (
                    report["errors"].append(f"{r.status}:" + route)
                    if r.status >= 400
                    else None
                ),
            )
            for route in (
                "",
                "games",
                "services",
                "game-accounts",
                "offers/gear",
                "offers/membership",
                "news",
                "promotions",
                "skins",
                "events",
                "news/sample-weekend-savings",
            ):
                tag = str(width) + "-" + (route or "home").replace("/", "-")
                report["stage"] = tag
                response = page.goto(
                    ORIGIN + "/v4/th/" + route, wait_until="networkidle"
                )
                assert response.status == 200
                page.evaluate("document.fonts.ready")
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=window.innerWidth+1"
                )
                text = loc("main").inner_text()
                assert not any(
                    bad in text
                    for bad in (
                        "QA Arena",
                        "Synthetic",
                        "Studio release",
                        "Fixture 001",
                        "QA network",
                    )
                )
                page.screenshot(path=out / (tag + ".png"), animations="disabled")
                report["views"].append(tag)
                if not route:
                    cards = loc(".market-nav-card")
                    expect(cards).to_have_count(5)
                    bounds = cards.evaluate_all(
                        "es=>es.map(e=>[e.offsetWidth,e.offsetHeight,e.offsetTop])"
                    )
                    assert len(set((w, h) for w, h, y in bounds)) == 1
                    assert list(
                        collections.Counter(y for w, h, y in bounds).values()
                    ) == ([3, 2] if width == 390 else [5])
                    report["checks"].append([width, bounds])
                elif route == "games":
                    assert "ซิงก์ล่าสุด" in text
                    expect(loc(".topup-game-card")).to_have_count(len(cat["games"]))
                    for has_packages in [False, True]:
                        index = next((i for i, g in enumerate(cat["games"])
                                      if bool(g["synced_packages"]) == has_packages and g["price"] is None), None)
                        if index is None:
                            continue
                        loc(".topup-game-card button").nth(index).click()
                        expected = (f"{cat['games'][index]['synced_packages']} แพ็กเกจ · รออนุมัติราคา"
                                    if has_packages else "ยังไม่พร้อมให้บริการ")
                        expect(loc(".topup-selection")).to_contain_text(expected)
                        assert not loc(".topup-package").count()
                elif route == "services":
                    expect(loc(".social-sync-summary")).to_contain_text(
                        str(cat["social_sync"]["services"])
                    )
                    assert not loc(".social-offer-footer").count()
                elif route == "game-accounts":
                    expect(loc(".game-account-sample-label")).to_have_count(24)
                    loc(".game-accounts-pagination button").last.click()
                    expect(loc(".game-account-sample-label")).to_have_count(
                        len(accounts) - 24
                    )
                    loc(".game-account-details").first.click()
                    expect(loc("[role=dialog]")).to_contain_text("ข้อมูลตัวอย่าง")
                    assert not loc('[role=dialog] a[href^="http"]').count()
                    page.screenshot(
                        path=out / (tag + "-detail.png"), animations="disabled"
                    )
                    page.keyboard.press("Escape")
                elif route.startswith("offers"):
                    cards = loc(".affiliate-card")
                    expect(cards).to_have_count(12)
                    expect(cards.first).to_contain_text("ข้อมูลตัวอย่าง")
                    assert not loc(".affiliate-outbound").count()
                    cards.first.locator("button[aria-pressed]").click()
                    loc(".affiliate-pagination button").last.click()
                    cards.first.locator("button[aria-pressed]").click()
                    expect(
                        loc(".affiliate-comparison-table thead .affiliate-sample-label")
                    ).to_have_count(2)
                    loc(".affiliate-controls input[type=search]").first.fill("Luma")
                    expect(cards).to_have_count(8)
                else:
                    assert "ข้อมูลตัวอย่าง" in text
            context.close()
        assert not report["errors"]
        report["result"] = "PASS"
    finally:
        browser.close()
        (out / "walk.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
        )
        print(
            report.get("result", "INCOMPLETE"),
            report.get("stage"),
            report["errors"],
            len(report["views"]),
        )
