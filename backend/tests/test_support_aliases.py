"""Exercise the typed support aliases against isolated PostgreSQL."""

from datetime import timezone

import pytest
from sqlalchemy import text
from test_admin_center import grant
from test_marketplace_runtime import login_customer
from test_postgres_runtime import create_customer

from app.main import app


def portal_tickets(client, prefix):
    response = client.get(f"{prefix}/portal")
    assert response.status_code == 200
    return response.json()["tickets"]


@pytest.mark.parametrize(("submit_prefix", "portal_prefix"), [("/api", "/api/v1"), ("/api/v1", "/api")])
def test_ticket_aliases_preserve_storage_permissions_and_privacy(isolated_catalog_client, submit_prefix, portal_prefix):
    client = isolated_catalog_client
    staff = create_customer(client)
    grant(client, staff, ["support"])
    owner = create_customer(client)
    ticket = {"subject": "คำถามเกี่ยวกับคำสั่งซื้อ", "message": "ช่วยตรวจสอบสถานะคำสั่งซื้อ"}
    response = client.post(f"{submit_prefix}/ticket", json=ticket, headers={"X-CSRF-Token": owner["csrf"]})
    assert response.status_code == 200
    ticket_id = response.json()["id"]
    assert type(ticket_id) is int
    assert response.json() == {"id": ticket_id}

    with app.state.engine.connect() as db:
        saved = db.execute(text("""SELECT user_id, subject, message, status, reply, created
            FROM tickets WHERE id=:id"""), {"id": ticket_id}).mappings().one()
    assert saved["user_id"] == owner["id"]
    assert {field: saved[field] for field in ticket} == ticket
    assert saved["status"] == "open"
    assert saved["reply"] is None
    created = saved["created"].astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    expected = {"id": ticket_id, **ticket, "status": "open", "reply": None, "created": created}
    assert portal_tickets(client, portal_prefix) == [expected]

    other = create_customer(client)
    assert other["id"] != owner["id"]
    assert portal_tickets(client, portal_prefix) == []
    reply_path = f"{portal_prefix}/admin/ticket"
    reply = {"id": ticket_id, "reply": "ตรวจสอบคำสั่งซื้อแล้ว"}
    forbidden = client.post(reply_path, json=reply, headers={"X-CSRF-Token": other["csrf"]})
    assert forbidden.status_code == 403

    staff = login_customer(client, staff)
    assert staff["permissions"] == ["support"]
    assert client.post(reply_path, json=reply).status_code == 403
    response = client.post(reply_path, json=reply, headers={"X-CSRF-Token": staff["csrf"]})
    assert response.status_code == 200
    assert response.json() == {"ok": True}

    with app.state.engine.connect() as db:
        updated = db.execute(text("SELECT user_id, status, reply FROM tickets WHERE id=:id"), {"id": ticket_id}).one()
    assert updated == (owner["id"], "closed", reply["reply"])

    login_customer(client, other)
    assert portal_tickets(client, submit_prefix) == []
    login_customer(client, owner)
    assert portal_tickets(client, submit_prefix) == [{**expected, "status": "closed", "reply": reply["reply"]}]
