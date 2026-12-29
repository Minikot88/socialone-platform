-- Expand pricing scopes without changing existing rule values. Apply only after the recovery gate.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE catalog.pricing_rules
  ADD COLUMN global_scope boolean NOT NULL DEFAULT false,
  ADD COLUMN provider_id uuid,
  ADD COLUMN category_id uuid;
ALTER TABLE catalog.pricing_rules
  ADD CONSTRAINT fk_pricing_rules_provider_id FOREIGN KEY (provider_id) REFERENCES integration.providers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT fk_pricing_rules_category_id FOREIGN KEY (category_id) REFERENCES master.categories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT ck_pricing_rules_scope_v2 CHECK (num_nonnulls(market_id, product_id, variant_id, provider_id, category_id) + CASE WHEN global_scope THEN 1 ELSE 0 END = 1);
ALTER TABLE catalog.pricing_rules DROP CONSTRAINT ck_pricing_rules_1;
CREATE INDEX ix_pricing_rules_provider_id ON catalog.pricing_rules(provider_id);
CREATE INDEX ix_pricing_rules_category_id ON catalog.pricing_rules(category_id);
COMMIT;
