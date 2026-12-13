"""Isolated PostgreSQL tests for sample authority and immutable evidence."""

from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login

import provider_sync
from app.main import app
from app.source_registry import social_hash, sync_status, valid_price

BASE = "admin-center/sources"


def test_receipts_do_not_replace_last_success_or_accept_bad_price():
    assert sync_status(
        "24term",
        [{"created": 2, "outcome": "timeout"}, {"created": 1, "outcome": "ok"}],
    ) == {
        "provider": "24term",
        "last_success": 1,
        "last_attempt": 2,
        "outcome": "timeout",
    }
    payload = {"service": "a", "name": "บริการ", "rate": "15.03"}
    assert provider_sync.source_fingerprints([payload])["a"] == social_hash(payload)
    assert social_hash(payload) != social_hash(dict(payload, rate="1"))
    assert valid_price("0.001")
    assert not any(map(valid_price, ["NaN", "Infinity", 0, -1, "", None, True]))


def test_registry_negative_and_lifecycle(isolated_catalog_client):
    client = isolated_catalog_client
    owner = admin_login(client)
    csrf = owner["csrf"]
    path = BASE + "/samples"
    title = "Local news " + uuid4().hex[:10]
    common = dict(
        reason="Isolated regression in rollback transaction",
        confirm=True,
        entity_type="news",
    )
    create = dict(
        common,
        action="save",
        expected_version=0,
        title=title,
        description="Sample editorial description",
    )
    for change in (
        dict(confirm=False),
        dict(price_minor=55),
        dict(action="convert", converted_id="0"),
        dict(title="   "),
        dict(description=""),
        dict(source_type="LIVE_API"),
    ):
        post(client, path, {**create, **change}, csrf, 422)
    first = post(client, path, create, csrf)
    uid = first["entity_id"]
    post(client, path, create, csrf, 409)
    update = dict(common, entity_id=uid, expected_version=1)
    post(
        client,
        path,
        dict(update, action="convert", converted_id="999999999999"),
        csrf,
        422,
    )
    post(client, path, dict(update, action="archive", expected_version=0), csrf, 409)
    hit = client.get("/api/v1/market/search", params={"q": title}).json()["items"]
    assert (
        len(hit) == 1
        and hit[0]["is_sample"]
        and hit[0]["route"]["path"].endswith("sample-managed-" + uid)
    )
    assert (
        client.get("/api/v1/market/articles/sample-managed-" + uid).status_code == 200
    )
    assert post(client, path, dict(update, action="archive"), csrf)["version"] == 2
    assert (
        client.get("/api/v1/market/articles/sample-managed-" + uid).status_code == 404
    )
    assert not client.get("/api/v1/market/search", params={"q": title}).json()["items"]
    events = client.get(
        "/api/v1/" + BASE + "/history", params=dict(entity_type="news", entity_id=uid)
    ).json()["items"]
    assert [r["event"] for r in events] == ["archive", "save"]
    assert all(
        r["source_type"] == "SIMULATED" and r["actor_id"] == owner["id"] for r in events
    )
    with app.state.engine.begin() as db:
        assert (
            db.scalar(
                text("""SELECT count(*) FROM audit_log WHERE subject=:name
           AND action IN ('source_archive','source_save')"""),
                dict(name="news:" + uid),
            )
            == 2
        )


def test_examples_cannot_receive_price_or_convert_without_published_match(
    isolated_catalog_client,
):
    client = isolated_catalog_client
    csrf = admin_login(client)["csrf"]
    path = BASE + "/samples"
    for kind in (
        "game_account",
        "affiliate_gear",
        "affiliate_membership",
        "event",
        "skin",
        "promotion",
    ):
        market = kind.startswith(("game", "affiliate"))
        common = dict(
            entity_type=kind, reason="Isolated example management", confirm=True
        )
        create = dict(
            common,
            action="save",
            expected_version=0,
            title="Sample " + uuid4().hex[:12],
            description="Illustrative example description",
        )
        if market:
            post(client, path, dict(create, price_minor=0), csrf, 422)
            create["price_minor"] = 100
        item = post(client, path, create, csrf)
        key = dict(common, entity_id=item["entity_id"], expected_version=1)
        post(
            client,
            path,
            dict(key, action="convert", converted_id=item["entity_id"]),
            csrf,
            422,
        )
        post(client, path, dict(key, action="archive"), csrf)
        post(client, path, dict(key, action="restore", expected_version=2), csrf)


def test_studio_source_promotion_and_search_isolation(isolated_catalog_client):
    client = isolated_catalog_client
    owner = admin_login(client)
    token = owner["csrf"]
    slug = "catalog-check-" + uuid4().hex[:12]
    creation = dict(
        slug=slug,
        kind="news",
        data_source="SIMULATED",
        title=slug,
        body="Local sample article body",
        source_url="https://socialone.co.th/editorial",
        source_owner="Editorial review",
        license_note="Source registry integration test",
    )
    item = post(client, "studio/items", creation, token)["id"]
    post(
        client,
        "studio/items",
        dict(creation, id=item, data_source="MANUAL"),
        token,
        409,
    )
    assert not client.get("/api/v1/market/search", params={"q": slug}).json()["items"]
    with app.state.engine.begin() as db:
        db.execute(
            text("""UPDATE studio_items SET status='published',rights_verified=true,
           rights_reviewer_id=:reviewer,publish_at=now() WHERE id=:id"""),
            dict(reviewer=owner["id"], id=item),
        )
    result = client.get("/api/v1/market/search", params={"q": slug}).json()["items"]
    assert (
        len(result) == 1
        and result[0]["is_sample"]
        and result[0]["route"]["path"] == "/pages/" + slug
    )
    path = BASE + "/samples"
    common = dict(
        entity_type="news", reason="Local transition with reviewed result", confirm=True
    )
    draft = post(
        client,
        path,
        dict(
            common,
            title=slug,
            action="save",
            description="Locally managed example",
            expected_version=0,
        ),
        token,
    )
    promote = dict(
        common,
        entity_id=draft["entity_id"],
        expected_version=1,
        action="convert",
        converted_id=str(item),
    )
    post(client, path, promote, token, 422)
    with app.state.engine.begin() as db:
        db.execute(
            text("UPDATE studio_items SET data_source='MANUAL' WHERE id=:id"),
            dict(id=item),
        )
    assert post(client, path, promote, token)["state"] == "converted"
    post(
        client,
        path,
        dict(
            common, entity_id=draft["entity_id"], expected_version=2, action="restore"
        ),
        token,
        409,
    )
    assert (
        not client.get("/api/v1/market/search", params={"q": slug})
        .json()["items"][0]
        .get("is_sample")
    )


def test_link_evidence_distinguishes_missing_broken_and_stale():
    from datetime import UTC, datetime, timedelta

    from app.source_registry import link_issue

    now = datetime.now(UTC)
    url = "https://editorial.socialone.co.th/story"
    assert link_issue(url, None, now) == "UNVERIFIED_LINK"
    assert link_issue("http://127.0.0.1/", None, now) == "BROKEN_LINK"
    for status in ["http_410", "http_404"]:
        assert (
            link_issue(url, dict(health=status, last_attempt_at=now), now)
            == "BROKEN_LINK"
        )
    assert not link_issue(url, dict(health="not_modified", last_attempt_at=now), now)
    assert (
        link_issue(url, dict(health="read_failed", last_attempt_at=now), now)
        == "UNVERIFIED_LINK"
    )
    assert (
        link_issue(url, dict(health="ok", last_attempt_at=now - timedelta(days=8)), now)
        == "UNVERIFIED_LINK"
    )


def test_authenticated_census_and_sync_policy(isolated_catalog_client):
    import game_topup
    from app.database.legacy_contract import DomainConnection

    client = isolated_catalog_client
    owner = admin_login(client)
    token = owner["csrf"]
    url = "/api/v1/" + BASE
    data = client.get(
        url, params=dict(entity_type="game", source_type="LIVE_API", page_size=100)
    )
    assert data.status_code == 200
    result = data.json()
    summary = result["summary"]
    assert summary["environment"] == "QA"
    assert (
        sum(summary["by_source"].values()) + summary["unresolved"] == summary["total"]
    )
    assert summary["real"] == summary["by_source"]["LIVE_API"]
    assert all(
        "payload" not in row and row["verified"] and row["policy"]
        for row in result["items"]
    )
    assert client.get(url, params={"page_size": 120}).status_code == 422
    stale = dict(
        reason="Isolated policy verification",
        confirm=True,
        entity_type="game",
        expected_version=0,
        entity_id="999999999999",
        policy="PRESERVE",
    )
    post(client, BASE + "/policy", stale, token, 404)
    with app.state.engine.begin() as db:
        # Rollback-only proof, no new provider receipts or real charges.
        if not result["items"]:
            return
        candidate = next(r for r in result["items"] if r["status"] == "available")
        game_id = int(candidate["entity_id"])
        selected = (
            db.execute(
                text("""SELECT code,name,kind,description,image_url FROM game_products
            WHERE id=:game"""),
                {"game": game_id},
            )
            .mappings()
            .one()
        )
        if candidate["policy"] == "PROVIDER":
            change = dict(
                stale, entity_id=str(game_id), expected_version=candidate["version"]
            )
            changed = post(client, BASE + "/policy", change, token)
            post(client, BASE + "/policy", change, token, 409)
            assert changed["version"] == candidate["version"] + 1
        game_topup.sync_games(
            DomainConnection(db),
            [
                dict(
                    code=selected["code"],
                    name="Synthetic overwritten",
                    description="Synthetic overwritten",
                    kind=selected["kind"],
                    image=selected["image_url"],
                    packages=[],
                )
            ],
            full=False,
        )
        assert (
            db.scalar(
                text("SELECT name FROM game_products WHERE id=:game"), {"game": game_id}
            )
            == selected["name"]
        )
    again = client.get(url, params={"q": str(game_id), "entity_type": "game"}).json()[
        "items"
    ][0]
    assert again["entity_id"] == str(game_id)
    history = client.get(
        url + "/history", params=dict(entity_type="game", entity_id=str(game_id))
    )
    assert history.status_code == 200 and history.json()["items"]
