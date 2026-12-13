from app.api.v1.compatibility import native_simulation_services


def test_native_simulation_keeps_only_the_four_natural_seeded_examples():
    rows = [
        {"id": 101, "name": "Social Profile Review", "source": "mock", "active": True,
         "platform": "Digital", "category": "Consulting", "description": "Review package", "price": 3900,
         "unit": "แพ็กเกจ", "minimum": 1, "maximum": 100, "refill": 1, "cancel": 1},
        {"id": 102, "name": "Content Audit", "source": "mock", "active": True},
        {"id": 103, "name": "Campaign Planning", "source": "mock", "active": True},
        {"id": 104, "name": "Analytics Report", "source": "mock", "active": True},
        {"id": 105, "name": "Regression service", "source": "mock", "active": True},
        {"id": 101, "name": "Social Profile Review", "source": "24social", "active": True},
        {"id": 101, "name": "Social Profile Review", "source": "mock", "active": True, "external_id": "987"},
        {"id": 102, "name": "Financial fixture 03", "source": "mock", "active": True},
        {"id": 103, "name": "Campaign Planning", "source": "mock", "active": False},
    ]

    result = native_simulation_services(rows)

    assert [row["id"] for row in result] == [101, 102, 103, 104]
    assert all(row["is_sample"] for row in result)
    assert all("cost" not in row and "external_id" not in row and "source" not in row for row in result)
    assert result[0]["name"] == "Social Profile Review"


def test_native_simulation_does_not_mutate_legacy_rows():
    row = {"id": 101, "name": "Social Profile Review", "source": "mock", "active": True}
    original = row.copy()

    native_simulation_services([row])

    assert row == original
