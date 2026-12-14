from copy import deepcopy
from types import SimpleNamespace

import pytest

from scripts import provider_id_reconcile as tool


def game(identifier, available=True):
    return {"id": identifier, "available": available}


def package(identifier, parent, rate="4", available=True):
    return {"id": identifier, "parent_id": parent, "rate": rate, "available": available}


def social(identifier, rate="2.00", currency=None, rate_unit=None, available=True):
    return {"id": identifier, "rate": rate, "currency": currency,
            "rate_unit": rate_unit, "available": available}


@pytest.fixture
def provider():
    return {"kind": "provider", "complete": True, "observed_at_utc": "2026-12-13T14:00:00Z",
            "games": [game("A"), game("B")],
            "packages": [package("1", "A"), package("1", "B")],
            "social_services": [social("5"), social("6", currency="THB", rate_unit="1000"),
                                social("7", currency="THB", rate_unit="1000")]}


def test_actual_identity_diff_uses_composite_package_keys(provider):
    main = deepcopy(provider)
    main["kind"] = "main"
    main["games"] += [game("C", available=False)]
    main["packages"] = [package("1", "A", "4.00"), package("2", "A"), package("1", "C", available=False)]
    main["social_services"] = [social("5", "3.0", available=False),
                               social("6", currency="THB", rate_unit="1"),
                               social("7", "2", currency="THB", rate_unit="01000")]

    result = tool.reconcile(provider, main)["groups"]

    assert result["packages"]["provider_only"] == [{"parent_id": "B", "id": "1"}]
    assert result["packages"]["main_only"] == [
        {"parent_id": "A", "id": "2", "available": True},
        {"parent_id": "C", "id": "1", "available": False},
    ]
    assert result["packages"]["counts"]["main_only_still_available"] == 1
    assert result["packages"]["raw_numeric_rate_differences"] == []
    assert result["social_services"]["matched_marked_unavailable_on_main"] == [{"id": "5"}]
    assert result["social_services"]["raw_numeric_rate_differences"] == [
        {"id": "5", "provider_rate": "2.00", "main_rate": "3.0"},
    ]
    assert result["social_services"]["counts"]["social_pricing_terms_same"] == 1
    assert result["social_services"]["counts"]["social_pricing_terms_unknown"] == 1
    assert result["social_services"]["social_pricing_terms_differ"] == [
        {"id": "6", "provider_terms": ("THB", "1000"), "main_terms": ("THB", "1")},
    ]


@pytest.mark.parametrize("bad", ["duplicate", "orphan", "partial", "wrong_kind", "private_field",
                                  "invalid_date", "non_numeric_rate", "status_guess", "empty_provider"])
def test_invalid_snapshot_cannot_produce_differences(provider, bad):
    main = deepcopy(provider)
    main["kind"] = "main"
    if bad == "duplicate":
        main["packages"].append(main["packages"][0])
    elif bad == "orphan":
        main["packages"][0]["parent_id"] = "missing"
    elif bad == "partial":
        main["complete"] = False
    elif bad == "wrong_kind":
        main["kind"] = "qa"
    elif bad == "private_field":
        main["social_services"][0]["payload"] = "private"
    elif bad == "invalid_date":
        main["observed_at_utc"] = "2026-12-13T14:00:00+07:00"
    elif bad == "non_numeric_rate":
        main["social_services"][0]["rate"] = "NaN"
    elif bad == "status_guess":
        provider["games"][0]["available"] = False
    elif bad == "empty_provider":
        provider["games"] = []
    with pytest.raises(ValueError):
        tool.reconcile(provider, main)


def test_capture_uses_catalog_only_and_drops_unapproved_fields():
    term = SimpleNamespace(catalog=lambda: [{"code": "G", "name": "Other",
                                             "packages": [{"id": "8", "cost": "2", "name": "Other"}]}])
    actions = []

    def read(action):
        actions.append(action)
        return {"services": [{"service": "9", "rate": "1", "rate_unit": "per 1000",
                              "currency": "THB", "type": "Something", "name": "Other"}]}

    captured = tool.capture_catalog(term, read)

    assert actions == ["services"]
    assert captured["games"] == [game("G")]
    assert captured["packages"] == [package("8", "G", "2")]
    assert captured["social_services"] == [social("9", "1", "THB")]
    tool.snapshot_index(captured, "provider")


def test_read_rejects_duplicate_json_keys(tmp_path):
    path = tmp_path / "snapshot.json"
    path.write_text('{"kind":"main","kind":"provider"}', encoding="utf-8")
    with pytest.raises(ValueError, match="duplicate JSON"):
        tool.read_snapshot(path)
