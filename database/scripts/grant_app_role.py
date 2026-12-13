"""Provision the isolated PostgreSQL runtime identity after applying Alembic."""
from app.database.connection import build_engine, database_url
from psycopg import sql
from sqlalchemy import text


def main() -> None:
    app = database_url()
    migration = database_url("SOCIALONE_MIGRATION_DATABASE_URL")
    if app.username != "socialone_app" or not app.password:
        raise SystemExit("Use the socialone_app identity with a generated password.")
    if (app.host, app.port, app.database) != (migration.host, migration.port, migration.database):
        raise SystemExit("Migration and application configuration must target the same database.")
    engine = build_engine("SOCIALONE_MIGRATION_DATABASE_URL")
    try:
        with engine.begin() as connection:
            exists = connection.scalar(text("SELECT 1 FROM pg_roles WHERE rolname='socialone_app'"))
            if exists is None:
                with connection.connection.driver_connection.cursor() as cursor:
                    cursor.execute(sql.SQL(
                        "CREATE ROLE socialone_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD {}"
                    ).format(sql.Literal(app.password)))
            connection.execute(text("REVOKE CREATE ON SCHEMA public FROM PUBLIC"))
            connection.execute(text("GRANT USAGE ON SCHEMA public TO socialone_app"))
            connection.execute(text("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO socialone_app"))
            connection.execute(text("GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO socialone_app"))
            connection.execute(text("REVOKE INSERT,UPDATE,DELETE ON alembic_version,sqlite_imports FROM socialone_app"))
            connection.execute(text("""REVOKE INSERT,UPDATE,DELETE ON financial_journal,financial_actual_payments,
                financial_actual_refunds,financial_actual_remaining,financial_balance_observations,
                financial_stock_events,financial_wallet_reservations FROM socialone_app"""))
            connection.execute(text("""GRANT EXECUTE ON FUNCTION financial_resolve_wallet(bigint,text,text),
                financial_reserve_wallet(bigint,uuid,text,bigint,timestamptz) TO socialone_app"""))
            connection.execute(text("REVOKE UPDATE,DELETE ON ledger,order_events,game_order_events,game_provider_ledger,price_history,game_price_history,audit_log FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE,TRUNCATE ON security_login_events FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON shop_checkouts,shop_refunds,shop_refund_requests FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON ticket_messages FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON social_offer_history,social_catalog_prices FROM socialone_app"))
            connection.execute(text("REVOKE INSERT,UPDATE,DELETE ON publication_quarantine FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON inventory_adjustments,translation_history FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON test_deposit_events FROM socialone_app"))
            connection.execute(text("REVOKE DELETE ON test_deposits,test_deposit_refunds FROM socialone_app"))
            connection.execute(text('''REVOKE UPDATE,DELETE ON website_revisions,studio_item_revisions,
                business_settings_audit FROM socialone_app'''))
            connection.execute(text('''REVOKE DELETE ON business_settings,studio_items,market_merchandising
                FROM socialone_app'''))
            connection.execute(text("REVOKE DELETE ON admin_publication_reviews,admin_provider_schedules FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON data_source_events FROM socialone_app"))
            connection.execute(text("REVOKE DELETE ON data_source_policies,data_samples FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON affiliate_feed_runs FROM socialone_app"))
            connection.execute(text("REVOKE UPDATE,DELETE ON affiliate_offer_reviews FROM socialone_app"))
            connection.execute(text("""GRANT UPDATE(state,decided_at,decided_by,decision_reason)
                ON affiliate_offer_reviews TO socialone_app"""))
        print("Applied SocialOne application grants.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
