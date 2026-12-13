"""PostgreSQL regression for catalog predicates used by SSR and the QA preview."""
from uuid import uuid4

from sqlalchemy import text

from app.api.v1 import content, shop
from app.main import app


def test_preview_and_exercise_keep_game_override_and_receipt_filters(client, monkeypatch):
    code = 'QA-' + uuid4().hex[:24]
    with app.state.engine.connect() as db:
        transaction = db.begin()
        try:
            actor = db.scalar(text('SELECT min(id) FROM users'))
            assert actor is not None
            game_id = db.scalar(text("""INSERT INTO game_products
                (provider_id,source,code,name,description,kind,available,category,checked,popular)
                VALUES('24term','live',:code,'Orion QA','QA only','game',1,'QA',now(),0)
                RETURNING id"""), {'code': code})
            db.execute(text("""INSERT INTO market_merchandising
                (entity_type,entity_id,featured,updated_by) VALUES ('game',:id,true,:actor)"""),
                {'id': str(game_id), 'actor': actor})

            def result():
                return {r.id: r.popular for r in db.execute(content.public_game_query(limit=None))}

            monkeypatch.setattr(content, 'native_preview', lambda *_: False)
            assert result()[game_id] == 1
            package_id = db.scalar(text("""INSERT INTO game_packages
                (game_id,external_id,name,cost,retail,available,published)
                VALUES (:game,:code,'Orion 10','1.00',200,1,1) RETURNING id"""),
                {'game': game_id, 'code': code})
            db.execute(text("""UPDATE market_merchandising SET category='Puzzle'
                WHERE entity_type='game' AND entity_id=:id"""), {'id': str(game_id)})

            def search_game():
                return {r.id: r.category for r in db.execute(content.public_game_search_query())}

            def search_package():
                return {r.package_id: r.category for r in db.execute(content.public_game_package_search_query())}

            assert search_game()[game_id] == search_package()[package_id] == 'Puzzle'
            db.execute(text("""INSERT INTO market_merchandising
                (entity_type,entity_id,visible_from,updated_by)
                VALUES ('package',:id,now()+interval '1 day',:actor)"""),
                {'id': str(package_id), 'actor': actor})
            assert package_id not in search_package()
            assert game_id in search_game()
            db.execute(text("""UPDATE market_merchandising SET visible_from=NULL
                WHERE entity_type='package' AND entity_id=:id"""), {'id': str(package_id)})
            assert package_id in search_package()
            monkeypatch.setattr(content, 'native_preview', lambda *_: True)
            assert game_id not in result()
            assert game_id not in search_game()
            assert package_id not in search_package()
            monkeypatch.setattr(content, 'active_exercise_game', lambda _: code)
            assert result()[game_id] == 1
            assert game_id in search_game()
            assert package_id in search_package()
            db.execute(text("""UPDATE market_merchandising SET visible=false
                WHERE entity_type='game' AND entity_id=:id"""), {'id': str(game_id)})
            assert game_id not in result()
            monkeypatch.setattr(content, 'native_preview', lambda *_: False)
            assert game_id not in search_game()
            assert package_id not in search_package()
        finally:
            transaction.rollback()


def test_hidden_or_scheduled_product_is_not_in_public_catalog(client):
    with app.state.engine.connect() as db:
        transaction = db.begin()
        try:
            actor = db.scalar(text('SELECT min(id) FROM users'))
            assert actor is not None
            product_id = db.scalar(text("""INSERT INTO shop_products
                (sku,name,game,category,description,platform,region,warranty,resale_record,
                 price,cost,state,featured,content_origin)
                VALUES (:sku,'Orion','Orion','license','Local preview','Local','Test',
                        'Test only','Test only',200,100,'published',false,'test') RETURNING id"""),
                {'sku': 'PREVIEW-' + uuid4().hex[:14].upper()})
            query = shop.public_product_query().where(shop.PRODUCT_TABLE.c.id == product_id)
            by_id = shop.public_product_id_query(product_id)
            assert db.execute(query).one().featured is False
            assert db.scalar(by_id) == product_id
            params = {'id': str(product_id), 'actor': actor}
            db.execute(text("""INSERT INTO market_merchandising
                (entity_type,entity_id,visible_from,featured,updated_by)
                VALUES ('product',:id,now()+interval '1 day',true,:actor)"""), params)
            assert db.execute(query).first() is None
            assert db.scalar(by_id) is None
            db.execute(text("""UPDATE market_merchandising SET visible_from=NULL,visible=false
                WHERE entity_type='product' AND entity_id=:id"""), params)
            assert db.execute(query).first() is None
            assert db.scalar(by_id) is None
            db.execute(text("""UPDATE market_merchandising SET visible=true
                WHERE entity_type='product' AND entity_id=:id"""), params)
            assert db.execute(query).one().featured is True
            assert db.scalar(by_id) == product_id
        finally:
            transaction.rollback()
