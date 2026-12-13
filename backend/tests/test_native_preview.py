from hashlib import sha256
from types import SimpleNamespace

import pytest

from app import publication
from app.sample_offers import sample_offers


def test_preview_gate_cannot_select_other_runtime(monkeypatch, tmp_path):
    for key, value in dict(
        SOCIALONE_QA_INSTANCE="e" * 32,
        SOCIALONE_REHEARSAL="1",
        SOCIALONE_FIXTURES="1",
        SOCIALONE_HTTP_PORT="18015",
        SOCIALONE_DATABASE_URL="postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal",
    ).items():
        monkeypatch.setenv(key, value)
    assert publication.native_preview()
    assert publication.native_preview(
        SimpleNamespace(headers={"X-SocialOne-Exercise": "automation"})
    )
    monkeypatch.setattr(publication, "EXERCISES", tmp_path)
    token = "f" * 64
    request = SimpleNamespace(headers={"X-SocialOne-Exercise": token})
    assert publication.native_preview(request)
    marker = tmp_path / ("exercise-" + "e" * 32 + ".sha256")
    marker.write_text(sha256(token.encode()).hexdigest(), encoding="ascii")
    assert not publication.native_preview(request)
    monkeypatch.setenv("SOCIALONE_QA_INSTANCE", "c" * 32)
    assert publication.native_preview(request)
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18014")
    assert not publication.native_preview()
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18015")
    monkeypatch.delenv("SOCIALONE_QA_INSTANCE")
    assert not publication.native_preview()


@pytest.mark.parametrize("path", ["game-quote", "game-order"])
def test_catalog_import_is_never_a_checkout_exercise(monkeypatch, path):
    from fastapi import HTTPException

    from app.api.v1 import compatibility, domain_routes, game_contracts

    owner = domain_routes if path == "game-order" else compatibility
    monkeypatch.setattr(owner, "native_preview", lambda: True)
    with pytest.raises(HTTPException) as raised:
        request = SimpleNamespace(method="POST", headers={"X-SocialOne-Exercise": "f" * 64})
        if path == "game-order":
            domain_routes.game_order(request, game_contracts.GameOrderRequest(
                package_id=12, uid="fixture-player", reference="fixture-reference", expected_total=200,
            ))
        else:
            compatibility.call_domain(request, path, {})
    assert raised.value.status_code == 409


@pytest.mark.parametrize("market", ["gear", "membership"])
def test_examples_are_diverse_disclosed_and_never_redirect(market):
    rows = sample_offers(market)
    assert (
        len(rows)
        == len({r["title"] for r in rows})
        == len({r["id"] for r in rows})
        >= 16
    )
    assert len({r["category"] for r in rows}) >= 5
    assert all(
        r["type"] == market
        and r["is_sample"]
        and r["currency"] == "THB"
        and r["price_minor"] > 0
        and not r["destination_url"]
        and not r["source_url"]
        and not r["image_url"]
        and not r["provider_name"]
        for r in rows
    )
    assert not set(r["id"] for r in sample_offers("gear")) & set(
        r["id"] for r in sample_offers("membership")
    )
