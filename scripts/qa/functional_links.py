"""Same-origin GET-only verification of storefront links captured in QA pages.json.

Never follows redirects or contacts off-origin hosts. Intended for isolated QA on
127.0.0.1:18015; does not interact with forms or mutate application state.
"""
from __future__ import annotations

import argparse
import json
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def same_origin_target(value: str, origin: str) -> str | None:
    parsed = urllib.parse.urlsplit(urllib.parse.urljoin(origin, value))
    root = urllib.parse.urlsplit(origin)
    if (parsed.scheme, parsed.netloc) != (root.scheme, root.netloc):
        return None
    if not parsed.path.startswith("/v4/th/"):
        return None
    return urllib.parse.urlunsplit(("", "", parsed.path, parsed.query, parsed.fragment))


def get_status(opener, url: str) -> dict:
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "SocialOne-local-link-qa/1.0"})
    try:
        with opener.open(req, timeout=8) as response:
            body = response.read(4096).decode("utf-8", "replace")
            return {"status": response.status, "location": response.headers.get("Location"),
                    "content_type": response.headers.get("Content-Type", ""),
                    "looks_like_spa_fallback": "<div id=\"app\"></div>" in body or "<div id='app'></div>" in body}
    except urllib.error.HTTPError as exc:
        # Redirects are observed, never followed. Other HTTP errors are real results.
        return {"status": exc.code, "location": exc.headers.get("Location"),
                "content_type": exc.headers.get("Content-Type", ""), "looks_like_spa_fallback": False}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:18015")
    parser.add_argument("--pages", type=Path, default=Path("reports/private/functional-1212-check1/pages.json"))
    args = parser.parse_args()
    base = args.base.rstrip("/")
    if base not in {"http://127.0.0.1:18015", "http://localhost:18015"}:
        parser.error("base must be loopback HTTP on isolated QA port 18015")
    records = json.loads(args.pages.read_text(encoding="utf-8"))
    targets: set[str] = set()
    source_count = 0
    for page in records:
        for control in page.get("controls", []):
            href = control.get("target")
            if isinstance(href, str):
                source_count += 1
                target = same_origin_target(href, base)
                if target:
                    targets.add(target)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    results = [{"target": target, **get_status(opener, base + target)} for target in sorted(targets)]

    sitemap_url = base + "/sitemap.xml"
    try:
        with opener.open(urllib.request.Request(sitemap_url, method="GET"), timeout=8) as response:
            sitemap_status = response.status
            sitemap_data = response.read(2_000_000)
        sitemap_entries = []
        for loc in ET.fromstring(sitemap_data).iter():
            if loc.tag.rsplit("}", 1)[-1] == "loc" and loc.text:
                target = same_origin_target(loc.text.strip(), base)
                if target:
                    sitemap_entries.append(target)
    except (urllib.error.URLError, ET.ParseError, OSError) as exc:
        sitemap_status, sitemap_entries = None, []
        sitemap_error = type(exc).__name__
    else:
        sitemap_error = None
    missing = sorted(set(sitemap_entries) - targets)
    # Sitemap entries are included in the check even if not represented by a captured anchor.
    known = {item["target"] for item in results}
    results.extend({"target": target, **get_status(opener, base + target)} for target in missing if target not in known)
    # /v4/ is served as a Vue shell. DOM rendering is independently asserted by functional.py.
    errors = [item for item in results if item["status"] != (404 if item["target"] == "/v4/th/qa-responsive-missing-page" else 200)]
    print(json.dumps({"base": base, "method": "GET", "external_requests": 0,
                      "captured_anchor_targets": source_count, "unique_targets": len(targets),
                      "checked_targets": len(results), "sitemap_status": sitemap_status,
                      "sitemap_entries_checked": len(missing), "sitemap_error": sitemap_error,
                      "results": results, "failures": errors}, ensure_ascii=False, indent=2))
    return 1 if sitemap_status != 200 or errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
