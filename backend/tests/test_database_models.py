from app.models import DEFERRED_FOREIGN_KEYS, metadata, schemas


EXPECTED_SCHEMAS = {
    "master", "media", "identity", "access", "catalog", "game", "social",
    "digital", "marketplace", "content", "commerce", "finance", "integration",
    "support", "notification", "audit", "system",
}


def test_metadata_registers_all_target_schemas_and_initial_foundation_tables():
    assert set(schemas) == EXPECTED_SCHEMAS
    assert len(metadata.tables) == 51
    assert {table.schema for table in metadata.tables.values()} == {
        "master", "media", "identity", "access", "catalog", "system",
    }


def test_every_model_table_has_primary_key_and_foreign_keys_resolve():
    for table in metadata.tables.values():
        assert table.primary_key.columns, table.fullname
        for foreign_key in table.foreign_keys:
            try:
                assert foreign_key.column.table in metadata.tables.values()
            except Exception:
                assert f"{table.fullname}.{foreign_key.parent.name}->{foreign_key.target_fullname}" in DEFERRED_FOREIGN_KEYS


def test_identity_and_admin_access_share_one_user_table():
    assert "identity.users" in metadata.tables
    assert "access.admin_users" not in metadata.tables
    assert "identity.admin_users" not in metadata.tables


def test_user_identity_has_normalized_unique_email_and_rbac_links():
    users = metadata.tables["identity.users"]
    assert {"email_normalized", "username_normalized"}.issubset(users.columns.keys())
    assert any(tuple(column.name for column in constraint.columns) == ("email_normalized",)
               for constraint in users.constraints if constraint.__class__.__name__ == "UniqueConstraint")
    user_roles = metadata.tables["access.user_roles"]
    assert any(fk.target_fullname == "identity.users.id" for fk in user_roles.foreign_keys)
