"""Run from stdin in the disposable V4 QA recovery network."""

import json
import os
import re
from contextlib import ExitStack
from dataclasses import dataclass, field
from html.parser import HTMLParser
from secrets import token_hex, token_urlsafe
from typing import Any

import httpx

BASE_URL = "http://nginx:8080"
HOST = "127.0.0.1:18015"
API = "/api/v1/"
MARKETS = ("games", "services", "game-accounts", "offers/gear", "offers/membership")
LOCAL_BUNDLE = re.compile(r"/v4/assets/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:js|css)")
JAVASCRIPT = {"application/javascript", "text/javascript"}


class CheckFailed(Exception):
    pass


def require(condition: bool) -> None:
    if not condition:
        raise CheckFailed


def new_client() -> httpx.Client:
    return httpx.Client(
        base_url=BASE_URL,
        headers={"Host": HOST, "Origin": f"http://{HOST}"},
        trust_env=False,
        follow_redirects=False,
        timeout=15.0,
    )


def api_json(response: httpx.Response) -> dict[str, Any]:
    require(response.status_code == 200 and response.headers.get("X-SocialOne-Fixtures") == "1")
    data = response.json()
    require(isinstance(data, dict))
    return data


def require_ready(client: httpx.Client) -> None:
    data = api_json(client.get(f"{API}ready"))
    require(data.get("application") == "SocialOne" and data.get("status") == "ok"
            and data.get("database") == "postgresql" and data.get("fixtures") is True)


def post(client: httpx.Client, route: str, body: dict[str, str], csrf: str = "") -> dict[str, Any]:
    require(os.environ.get("SOCIALONE_RECOVERY_PROBE") == "isolated-0027")
    require_ready(client)
    headers = {"X-CSRF-Token": csrf} if csrf else {}
    return api_json(client.post(f"{API}{route}", json=body, headers=headers))


def noindex(value: str) -> bool:
    return "noindex" in {directive.strip().lower() for directive in value.split(",")}


class PublicDocument(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.noindex = False
        self.bundles: set[str] = set()
        self.snapshot_parts: list[str] = []
        self.reading_snapshot = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "meta" and attributes.get("name") == "robots":
            self.noindex = noindex(attributes.get("content") or "")
        if tag == "script" and attributes.get("id") == "__PUBLIC_DATA__":
            self.reading_snapshot = attributes.get("type") == "application/json"
        if tag == "script" and attributes.get("type") == "module":
            self.add_bundle(attributes.get("src"), ".js")
        if tag == "link" and attributes.get("rel") == "stylesheet":
            self.add_bundle(attributes.get("href"), ".css")

    def handle_endtag(self, tag: str) -> None:
        if tag == "script":
            self.reading_snapshot = False

    def handle_data(self, data: str) -> None:
        if self.reading_snapshot:
            self.snapshot_parts.append(data)

    def add_bundle(self, path: str | None, suffix: str) -> None:
        if path is None or not path.endswith(suffix) or LOCAL_BUNDLE.fullmatch(path) is None:
            raise CheckFailed
        self.bundles.add(path)


def media_type(response: httpx.Response) -> str:
    return response.headers.get("Content-Type", "").partition(";")[0].strip().lower()


def public_page(client: httpx.Client, path: str) -> set[str]:
    response = client.get(f"/v4/th/{path}")
    require(response.status_code == 200 and media_type(response) == "text/html"
            and noindex(response.headers.get("X-Robots-Tag", "")))
    # Vue's multi-root app begins with a fragment comment before the first element.
    require(re.search(r'<div id="app">\s*(?:<!--\[-->\s*)?<[A-Za-z]', response.text) is not None
            and '<main id="main-content"' in response.text)
    document = PublicDocument()
    document.feed(response.text)
    document.close()
    require(document.noindex)
    snapshot = json.loads("".join(document.snapshot_parts))
    page, _, affiliate_market = path.partition("/")
    require(isinstance(snapshot, dict) and snapshot.get("page") == (page or "home")
            and snapshot.get("canonical_path") == path and snapshot.get("locale") == "th"
            and snapshot.get("fixtures") is True)
    if affiliate_market:
        require(snapshot.get("affiliate_market") == affiliate_market)
    require(any(bundle.endswith(".js") for bundle in document.bundles))
    require(any(bundle.endswith(".css") for bundle in document.bundles))
    return document.bundles


def check_bundles(client: httpx.Client, bundles: set[str], counts: dict[str, int]) -> None:
    for path in sorted(bundles):
        response = client.get(path)
        allowed = {"text/css"} if path.endswith(".css") else JAVASCRIPT
        require(response.status_code == 200 and media_type(response) in allowed and bool(response.content.strip()))
        counts["css_bundles" if path.endswith(".css") else "js_bundles"] += 1


@dataclass
class Customer:
    client: httpx.Client = field(repr=False)
    email: str = field(repr=False)
    name: str = field(repr=False)
    password: str = field(repr=False)
    user_id: int | None = field(default=None, repr=False)

    @classmethod
    def synthetic(cls, client: httpx.Client) -> "Customer":
        identifier = token_hex(16)
        return cls(client, f"recovery-{identifier}@example.test", f"QA recovery {identifier}", token_urlsafe(32))

    def check_identity(self, user: Any, name: str | None = None) -> dict[str, Any]:
        require(isinstance(user, dict) and user.get("email") == self.email and user.get("role") == "customer"
                and user.get("is_owner") is False and type(user.get("id")) is int and user["id"] > 0
                and (self.user_id is None or user["id"] == self.user_id)
                and (name is None or user.get("name") == name)
                and isinstance(user.get("csrf"), str) and bool(user["csrf"]))
        return user

    def current_user(self) -> Any:
        return api_json(self.client.get(f"{API}me"))["user"]

    def read_identity(self, name: str | None = None) -> dict[str, Any]:
        return self.check_identity(self.current_user(), name)

    def register(self) -> None:
        require(self.current_user() is None)
        result = post(self.client, "register", {"name": self.name, "email": self.email, "password": self.password})
        self.user_id = self.check_identity(result.get("user"), self.name)["id"]
        self.read_identity(self.name)

    def login(self) -> None:
        result = post(self.client, "login", {"email": self.email, "password": self.password})
        self.check_identity(result.get("user"), self.name)
        self.read_identity(self.name)

    def set_name(self, name: str) -> None:
        user = self.read_identity()
        require(post(self.client, "profile", {"name": name}, user["csrf"]).get("ok") is True)

    def logout(self, counts: dict[str, int]) -> bool:
        current = self.current_user()
        if current is None:
            return False
        user = self.check_identity(current)
        require(post(self.client, "logout", {}, user["csrf"]).get("ok") is True)
        require(self.current_user() is None)
        anonymous = self.client.get(f"{API}market/preferences")
        require(anonymous.status_code == 401 and anonymous.headers.get("X-SocialOne-Fixtures") == "1")
        counts["closed_sessions"] += 1
        return True


def account_journey(stack: ExitStack, checks: dict[str, str], counts: dict[str, int]) -> None:
    first = Customer.synthetic(stack.enter_context(new_client()))
    second = Customer.synthetic(stack.enter_context(new_client()))
    restore_name = False
    try:
        for customer in (first, second):
            customer.register()
            counts["registered_customers"] += 1
            require(customer.logout(counts))
            customer.login()
            counts["customer_logins"] += 1
        require(first.user_id != second.user_id)
        first.read_identity(first.name)
        second.read_identity(second.name)
        updated = f"QA recovery update {token_hex(16)}"
        restore_name = True
        first.set_name(updated)
        first.read_identity(updated)
        second.read_identity(second.name)
        counts["isolated_profile_updates"] += 1
        first.set_name(first.name)
        first.read_identity(first.name)
        second.read_identity(second.name)
        counts["restored_profiles"] += 1
        restore_name = False
        require(first.logout(counts))
        second.read_identity(second.name)
        require(second.logout(counts))
    finally:
        cleanup_ok = True
        if restore_name:
            try:
                first.set_name(first.name)
                first.read_identity(first.name)
                counts["restored_profiles"] += 1
            except Exception:
                cleanup_ok = False
        for customer in (first, second):
            try:
                customer.logout(counts)
            except Exception:
                cleanup_ok = False
        checks["cleanup"] = "PASS" if cleanup_ok else "FAIL"


def main() -> int:
    checks = dict.fromkeys(("startup", "readiness", "ssr_home", "public_markets", "bundles", "accounts", "cleanup"),
                           "NOT_RUN")
    counts = dict.fromkeys(("public_markets", "js_bundles", "css_bundles", "registered_customers", "customer_logins",
                            "isolated_profile_updates", "restored_profiles", "closed_sessions"), 0)
    stage = "startup"
    status = "FAIL"
    try:
        if os.environ.get("SOCIALONE_RECOVERY_PROBE") != "isolated-0027":
            checks[stage] = "BLOCKED"
            status = "BLOCKED"
            return 1
        checks[stage] = "PASS"
        with ExitStack() as stack:
            visitor = stack.enter_context(new_client())
            stage = "readiness"
            require_ready(visitor)
            checks[stage] = "PASS"
            stage = "ssr_home"
            bundles = public_page(visitor, "")
            checks[stage] = "PASS"
            stage = "public_markets"
            for path in MARKETS:
                bundles.update(public_page(visitor, path))
                counts[stage] += 1
            checks[stage] = "PASS"
            stage = "bundles"
            check_bundles(visitor, bundles, counts)
            checks[stage] = "PASS"
            stage = "accounts"
            account_journey(stack, checks, counts)
            checks[stage] = "PASS"
        if all(check == "PASS" for check in checks.values()):
            status = "PASS"
    except (Exception, KeyboardInterrupt):
        checks[stage] = "FAIL"
    finally:
        print(json.dumps({"status": status, "checks": checks, "counts": counts}, sort_keys=True))
    return 0 if status == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
