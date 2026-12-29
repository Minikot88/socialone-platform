-- Run only against an isolated local PostgreSQL database after migrations.
BEGIN;
DO $$
DECLARE category_type uuid; category uuid; provider uuid;
BEGIN
  INSERT INTO master.currencies(code,name,minor_unit) VALUES ('ZZZ','Fixture currency',2);
  INSERT INTO master.category_types(code,name) VALUES ('fixture-pricing','Fixture') RETURNING id INTO category_type;
  INSERT INTO master.categories(category_type_id,code,name,slug) VALUES (category_type,'fixture','Fixture','fixture') RETURNING id INTO category;
  INSERT INTO integration.providers(code,name,adapter_key) VALUES ('fixture-pricing','Fixture','fixture') RETURNING id INTO provider;
  INSERT INTO catalog.pricing_rules(global_scope,currency_code,rule_type,fixed_minor,active) VALUES (true,'ZZZ','markup_fixed',1,false);
  INSERT INTO catalog.pricing_rules(provider_id,currency_code,rule_type,fixed_minor,active) VALUES (provider,'ZZZ','markup_fixed',1,false);
  INSERT INTO catalog.pricing_rules(category_id,currency_code,rule_type,fixed_minor,active) VALUES (category,'ZZZ','markup_fixed',1,false);
  BEGIN
    INSERT INTO catalog.pricing_rules(currency_code,rule_type) VALUES ('ZZZ','markup_fixed');
    RAISE EXCEPTION 'Unscoped rule accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO catalog.pricing_rules(global_scope,provider_id,currency_code,rule_type) VALUES (true,provider,'ZZZ','markup_fixed');
    RAISE EXCEPTION 'Multiple scopes accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
ROLLBACK;
