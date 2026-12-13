import pytest
from pydantic import ValidationError

from app.api.v1.account_contracts import GET, POST


@pytest.mark.parametrize(
    ("contracts", "resource", "body"),
    [
        (GET, "me", {}),
        (GET, "portal", {}),
        (POST, "logout", {}),
        (POST, "checkin", {}),
        (POST, "profile", {"name": " Local customer "}),
        (POST, "password", {"current": "old value", "password": "new value"}),
        (POST, "ticket", {"subject": "Order question", "message": "Please check my order"}),
    ],
)
def test_account_request_preserves_domain_inputs(contracts, resource, body):
    model = contracts[resource][0]
    assert model.model_validate(body).model_dump(exclude_unset=True) == body
    with pytest.raises(ValidationError):
        model.model_validate(dict(body, account_id=2))


@pytest.mark.parametrize("referral", [{}, {"referral": ""}, {"referral": None}, {"referral": "DEMO-9"}])
def test_register_preserves_optional_referral_and_leaves_rules_to_domain(referral):
    body = {"email": "incorrect-email", "name": "x", "password": "x", **referral}
    model = POST["register"][0]
    assert model.model_validate(body).model_dump(exclude_unset=True) == body


@pytest.mark.parametrize(
    ("resource", "body", "password_fields"),
    [
        ("register", {"email": "qa@example.test", "name": "Tester", "password": "synthetic-abc"}, ["password"]),
        ("password", {"current": "synthetic-xyz", "password": "synthetic-abc"}, ["current", "password"]),
    ],
)
def test_password_fields_are_write_only_and_hidden_from_model_repr(resource, body, password_fields):
    model = POST[resource][0]
    request = model.model_validate(body)
    properties = model.model_json_schema()["properties"]
    for field in password_fields:
        assert properties[field]["writeOnly"] is True
        assert properties[field]["type"] == "string"
        assert body[field] not in repr(request)
        assert request.model_dump()[field] == body[field]


@pytest.mark.parametrize(
    ("resource", "body"),
    [
        ("register", {"email": "qa@example.test", "name": "Tester", "password": 12345678}),
        ("password", {"current": False, "password": "synthetic-abc"}),
        ("profile", {"name": 123}),
        ("ticket", {"subject": "Example", "message": ["wrong type"]}),
    ],
)
def test_account_request_rejects_wrong_types(resource, body):
    with pytest.raises(ValidationError):
        POST[resource][0].model_validate(body)


@pytest.mark.parametrize(("role", "is_owner", "staff_role"), [
    ("customer", False, None),
    ("admin", True, "Owner"),
    ("admin", False, "Support agent"),
])
def test_authenticated_identity_preserves_staff_fields_and_filters_private_data(role, is_owner, staff_role):
    user = {
        "id": 12, "email": "qa@example.test", "name": "Account", "role": role, "balance": 0,
        "membership": "test", "csrf": "synthetic-csrf", "is_owner": is_owner,
        "permissions": ["support"] if staff_role else [], "staff_role": staff_role,
    }
    domain_user = dict(user, password="private fixture", token="private fixture", suspended=0)
    identity = {"user": domain_user, "mode": "mock", "demo_enabled": False}
    assert GET["me"][1].model_validate(identity).model_dump() == dict(identity, user=user)
    assert POST["register"][1].model_validate({"user": domain_user}).model_dump() == {"user": user}


def test_anonymous_identity_retains_null_user():
    identity = {"user": None, "mode": "mock", "demo_enabled": False}
    assert GET["me"][1].model_validate(identity).model_dump() == identity
    with pytest.raises(ValidationError):
        POST["register"][1].model_validate({"user": None})


@pytest.mark.parametrize(
    ("resource", "result", "invalid"),
    [
        ("logout", {"ok": True}, {"ok": 1}),
        ("profile", {"ok": True}, {"ok": "true"}),
        ("password", {"ok": True}, {"ok": "true"}),
        ("checkin", {"recorded": False}, {"recorded": "false"}),
        ("ticket", {"id": 12}, {"id": "12"}),
    ],
)
def test_account_write_results_are_strict(resource, result, invalid):
    model = POST[resource][1]
    assert model.model_validate(result).model_dump() == result
    with pytest.raises(ValidationError):
        model.model_validate(invalid)


def test_portal_projection_preserves_nested_rows_and_nullable_reply():
    created = "2026-01-02 03:04:05"
    activity = {"order_id": 7, "status": "pending", "created": created}
    portal = {
        "membership": {"label": "Starter", "discount": 0},
        "referral_code": "DEMO-12",
        "referred": 0,
        "total_orders": 2,
        "game_count": 0,
        "spent": 100,
        "refills": [activity],
        "payments": [{"channel": "demo-wallet", "amount": 100, "created": created}],
        "checkins": [{"day": "2026-01-02"}],
        "tickets": [{"id": 12, "subject": "Order question", "message": "Please check my order",
                     "status": "open", "reply": None, "created": created}],
        "announcements": [{"title": "Notice", "message": "Maintenance", "created": created}],
        "faq": [{"question": "Where is my order?", "answer": "Open your order history."}],
        "game_notifications": [dict(activity, status="success", game_name="Sample game")],
        "notifications": [activity],
    }
    model = GET["portal"][1]
    assert model.model_validate(portal).model_dump() == portal
    with pytest.raises(ValidationError):
        model.model_validate(dict(portal, payments=[dict(portal["payments"][0], amount="100")]))
    with pytest.raises(ValidationError):
        model.model_validate(dict(portal, tickets=[dict(portal["tickets"][0], user_id=12)]))
