"""Keep each local Chrome exercise isolated from unrelated regression records."""
from hashlib import sha256
from secrets import token_hex

from sqlalchemy import text
from test_postgres_runtime import create_customer

from app import publication
from app.main import app


def test_exercise_sees_only_its_game_and_loses_access_when_ticket_expires(
    isolated_catalog_client, monkeypatch, tmp_path,
):
    client = isolated_catalog_client
    create_customer(client)
    instance, ticket, stale = token_hex(16), token_hex(32), token_hex(32)
    monkeypatch.setenv("SOCIALONE_QA_INSTANCE", instance)
    monkeypatch.setattr(publication, "EXERCISES", tmp_path)
    marker = tmp_path / f"exercise-{instance}.sha256"
    marker.write_text(sha256(ticket.encode()).hexdigest(), encoding="ascii")
    ids = []
    with app.state.engine.begin() as db:
        for key in (ticket, stale):
            game_id = db.scalar(text("""INSERT INTO game_products
                (provider_id,source,code,name,description,kind,available,category)
                VALUES('24term','live',:code,'Arena QA','QA exercise','game',1,'QA') RETURNING id"""),
                {"code": publication.exercise_game_code(key)})
            db.execute(text("""INSERT INTO game_packages(game_id,external_id,name,cost,retail,available,published)
                VALUES (:game,:ref,'QA crystals','1.00',1500,1,1)"""), {"game": game_id, "ref": token_hex(12)})
            ids.append(game_id)

    def check(token, expected):
        headers = {"X-SocialOne-Exercise": token} if token else {}
        for route in ("market/catalog", "game-store"):
            response = client.get("/api/v1/" + route, headers=headers)
            assert response.status_code == 200
            rows = {row["id"] for row in response.json()["games"]}
            assert rows.intersection(ids) == expected
            if route == "game-store":
                assert rows == expected
        for game_id in ids:
            response = client.get(f"/api/v1/market/games/{game_id}", headers=headers)
            assert response.status_code == (200 if game_id in expected else 404)

    check(None, set())
    check(stale, set())
    check(ticket, {ids[0]})
    marker.unlink()
    check(ticket, set())
