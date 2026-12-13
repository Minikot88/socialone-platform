"""Offline source contracts for keeping private affiliate interest out of reporting."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_staff_report_aggregates_do_not_read_affiliate_interests_or_outbox_events():
    source = (ROOT / "app/api/v1/admin_data.py").read_text(encoding="utf-8")
    reports = re.search(r'REPORTS = """(.*?)"""', source, re.DOTALL)
    assert reports is not None
    sql = reports.group(1).lower()

    # Reports remain aggregates of completed/sandbox business records. A saved,
    # viewed, or subscribed offer and a queued alert are not sales evidence.
    assert "affiliate_interests" not in sql
    assert "affiliate_offers" not in sql
    assert "market_outbox" not in sql
    assert "market_notifications" not in sql
    assert set(re.findall(r"\bfrom\s+([a-z_]+)", sql)) == {
        "game_orders", "orders", "shop_orders", "shop_refunds",
        "demo_payments", "test_deposits", "tickets",
    }


def test_affiliate_interest_and_alert_contracts_cannot_be_mistaken_for_conversion():
    migration = (ROOT / "migrations/versions/0025_affiliate_interests.py").read_text(encoding="utf-8").lower()
    alerts = (ROOT / "app/affiliate_alerts.py").read_text(encoding="utf-8").lower()

    interest_table = re.search(r"create table affiliate_interests \((.*?)\)\"\"", migration, re.DOTALL)
    assert interest_table is not None
    interest_columns = interest_table.group(1)
    assert all(column in interest_columns for column in (
        "user_id", "offer_id", "saved_at", "viewed_at", "subscribed_at",
    ))
    assert not any(term in interest_columns for term in ("conversion", "commission", "purchase", "order_id"))

    queue = re.search(r"queue = text\(f\"\"\"(.*?)\"\"\"\)", alerts, re.DOTALL)
    assert queue is not None
    queue_sql = queue.group(1)
    assert "insert into market_outbox(kind,reference,title,published_at,affiliate_review_id)" in queue_sql
    assert "affiliate_interests" not in queue_sql
    assert "user_id" not in queue_sql
    assert "select :kind," in queue_sql
    assert "new_offer = 'affiliate_new_product'" in alerts
    assert "price_change = 'affiliate_price_change'" in alerts
    assert "affiliate_new_product" in migration and "affiliate_price_change" in migration
