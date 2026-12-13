CREATE DOMAIN financial_amount AS numeric CHECK (VALUE >= 0 AND VALUE < 'Infinity'::numeric);

-- Each immutable journal record stores both sides. They cannot be persisted separately.
CREATE TABLE financial_journal (
    book text NOT NULL CHECK (book IN ('test_wallet','inventory_cost','actual_provider_cost','actual_payment')),
    source_table text NOT NULL,
    source_id text NOT NULL,
    kind text NOT NULL,
    reference text NOT NULL,
    user_id bigint REFERENCES users(id),
    currency text NOT NULL CHECK (currency = 'THB'),
    amount financial_amount NOT NULL CHECK (amount > 0),
    debit_account text NOT NULL,
    credit_account text NOT NULL,
    occurred_at timestamptz NOT NULL,
    PRIMARY KEY (source_table,source_id),
    CHECK (debit_account <> credit_account)
);
CREATE INDEX financial_journal_period ON financial_journal(occurred_at,book);
CREATE VIEW financial_postings AS
SELECT j.*, side.direction, side.account, side.signed_amount
FROM financial_journal j CROSS JOIN LATERAL (VALUES
    ('debit', j.debit_account, j.amount::numeric),
    ('credit', j.credit_account, -j.amount::numeric)
) side(direction,account,signed_amount);

CREATE TABLE financial_actual_payments (
    merchant text NOT NULL CHECK (length(merchant) BETWEEN 1 AND 200),
    reference text NOT NULL CHECK (length(reference) BETWEEN 1 AND 200),
    currency text NOT NULL CHECK (currency = 'THB'),
    amount financial_amount NOT NULL CHECK (amount > 0 AND scale(trim_scale(amount)) <= 2),
    occurred_at timestamptz NOT NULL,
    PRIMARY KEY (merchant,reference)
);
CREATE TABLE financial_actual_refunds (
    merchant text NOT NULL,
    reference text NOT NULL CHECK (length(reference) BETWEEN 1 AND 200),
    payment_reference text NOT NULL,
    amount financial_amount NOT NULL CHECK (amount > 0 AND scale(trim_scale(amount)) <= 2),
    occurred_at timestamptz NOT NULL,
    PRIMARY KEY (merchant,reference),
    FOREIGN KEY (merchant,payment_reference) REFERENCES financial_actual_payments(merchant,reference)
);
CREATE INDEX financial_actual_refunds_payment ON financial_actual_refunds(merchant,payment_reference);
CREATE TABLE financial_actual_remaining (
    merchant text NOT NULL,
    reference text NOT NULL,
    amount financial_amount NOT NULL,
    PRIMARY KEY (merchant,reference),
    FOREIGN KEY (merchant,reference) REFERENCES financial_actual_payments(merchant,reference)
);

CREATE TABLE financial_balance_observations (
    provider_id text NOT NULL REFERENCES providers(id),
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    amount financial_amount NOT NULL,
    checked timestamptz NOT NULL,
    PRIMARY KEY (provider_id,checked,currency,amount)
);
CREATE TABLE financial_stock_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    inventory_id bigint NOT NULL REFERENCES shop_inventory(id),
    user_id bigint NOT NULL REFERENCES users(id),
    quote_hash text NOT NULL,
    order_id bigint REFERENCES shop_orders(id),
    event text NOT NULL CHECK(event IN ('opening','reserve','release','expire','capture')),
    expires_at timestamptz NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE financial_wallet_reservations (
    user_id bigint NOT NULL REFERENCES users(id),
    request_id uuid NOT NULL,
    quote_hash text NOT NULL,
    amount bigint NOT NULL CHECK (amount > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
    resolved_at timestamptz,
    resolution text CHECK (resolution IN ('release','capture','expire')),
    PRIMARY KEY (user_id,request_id),
    CHECK ((resolved_at IS NULL)=(resolution IS NULL))
);
CREATE UNIQUE INDEX financial_one_wallet_hold ON financial_wallet_reservations(user_id) WHERE resolved_at IS NULL;
CREATE INDEX financial_wallet_hold_expiry ON financial_wallet_reservations(expires_at) WHERE resolved_at IS NULL;

CREATE FUNCTION financial_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Financial history is append-only' USING ERRCODE = '23000';
END
$$;

CREATE FUNCTION financial_wallet_entry(l ledger) RETURNS SETOF financial_journal
LANGUAGE sql STABLE SET search_path = pg_catalog,public,pg_temp AS $$
    SELECT 'test_wallet', 'ledger', l.id::text, l.kind, l.reference, l.user_id, 'THB',
           (abs(l.amount::numeric)/100)::financial_amount,
           CASE WHEN l.amount < 0 THEN 'wallet_liability' ELSE counterparty.account END,
           CASE WHEN l.amount > 0 THEN 'wallet_liability' ELSE counterparty.account END, l.created
    FROM (VALUES (CASE
        WHEN l.kind IN ('order','game_order','shop_order') THEN 'test_sales'
        WHEN l.kind IN ('refund','game_refund','shop_refund') THEN 'test_sales_returns'
        WHEN l.kind IN ('test_deposit','test_deposit_credit','test_deposit_refund') THEN 'sandbox_clearing'
        WHEN l.kind = 'test_adjustment' THEN 'test_adjustments'
        WHEN l.kind IN ('test_reserve','test_reserve_release') THEN 'wallet_reserved'
        ELSE 'test_funding' END)) counterparty(account)
    WHERE l.amount <> 0
$$;
CREATE FUNCTION financial_inventory_entry(o shop_orders) RETURNS SETOF financial_journal
LANGUAGE sql STABLE SET search_path = pg_catalog,public,pg_temp AS $$
    SELECT 'inventory_cost','shop_orders',o.id::text,'delivered_cost','shop:'||o.id,o.user_id,'THB',
           (o.cost::numeric/100)::financial_amount,'inventory_cogs','inventory_asset',o.created
    WHERE o.cost > 0
$$;
CREATE FUNCTION financial_provider_entry(p game_provider_ledger) RETURNS SETOF financial_journal
LANGUAGE sql STABLE SET search_path = pg_catalog,public,pg_temp AS $$
    SELECT 'actual_provider_cost','game_provider_ledger',p.order_id||':'||p.kind,p.kind,
           '24term:'||o.provider_order_id,o.user_id,p.currency,p.amount::financial_amount,
           CASE WHEN p.kind = 'debit' THEN 'provider_expense' ELSE 'provider_funds' END,
           CASE WHEN p.kind = 'debit' THEN 'provider_funds' ELSE 'provider_expense' END,p.created
    FROM game_orders o WHERE o.id=p.order_id AND p.amount::numeric > 0
$$;
CREATE FUNCTION financial_payment_entry(p financial_actual_payments) RETURNS financial_journal
LANGUAGE sql STABLE SET search_path = pg_catalog,public,pg_temp AS $$
    SELECT 'actual_payment','financial_actual_payments',jsonb_build_array(p.merchant,p.reference)::text,
           'payment',p.reference,NULL::bigint,p.currency,p.amount,'payment_clearing','actual_sales',p.occurred_at
$$;
CREATE FUNCTION financial_refund_entry(r financial_actual_refunds) RETURNS financial_journal
LANGUAGE sql STABLE SET search_path = pg_catalog,public,pg_temp AS $$
    SELECT 'actual_payment','financial_actual_refunds',jsonb_build_array(r.merchant,r.reference)::text,
           'payment_refund',r.reference,NULL::bigint,'THB',r.amount,'actual_sales_returns','payment_clearing',r.occurred_at
$$;

CREATE VIEW financial_expected_entries AS
SELECT e.* FROM ledger l CROSS JOIN LATERAL financial_wallet_entry(l) e
UNION ALL SELECT e.* FROM shop_orders o CROSS JOIN LATERAL financial_inventory_entry(o) e
UNION ALL SELECT e.* FROM game_provider_ledger p CROSS JOIN LATERAL financial_provider_entry(p) e
UNION ALL SELECT e.* FROM financial_actual_payments p CROSS JOIN LATERAL financial_payment_entry(p) e
UNION ALL SELECT e.* FROM financial_actual_refunds r CROSS JOIN LATERAL financial_refund_entry(r) e;

INSERT INTO financial_journal SELECT * FROM financial_expected_entries ORDER BY occurred_at,source_table,source_id;

CREATE FUNCTION financial_mirror_entry() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,public,pg_temp AS $$
BEGIN
    CASE TG_TABLE_NAME
    WHEN 'ledger' THEN
        INSERT INTO financial_journal SELECT * FROM financial_wallet_entry(NEW);
    WHEN 'shop_orders' THEN
        INSERT INTO financial_journal SELECT * FROM financial_inventory_entry(NEW);
    WHEN 'game_provider_ledger' THEN
        INSERT INTO financial_journal SELECT * FROM financial_provider_entry(NEW);
    WHEN 'financial_actual_payments' THEN
        INSERT INTO financial_actual_remaining VALUES(NEW.merchant,NEW.reference,NEW.amount);
        INSERT INTO financial_journal SELECT * FROM financial_payment_entry(NEW);
    WHEN 'financial_actual_refunds' THEN
        INSERT INTO financial_journal SELECT * FROM financial_refund_entry(NEW);
    END CASE;
    RETURN NEW;
END
$$;

-- Guarded updates serialize partial refunds. Duplicate events never run this AFTER trigger.
CREATE FUNCTION financial_check_actual_refund() RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog,public,pg_temp AS $$
BEGIN
    UPDATE financial_actual_remaining r SET amount=r.amount-NEW.amount
    FROM financial_actual_payments p
    WHERE r.merchant=NEW.merchant AND r.reference=NEW.payment_reference
      AND p.merchant=r.merchant AND p.reference=r.reference
      AND p.occurred_at<=NEW.occurred_at AND r.amount>=NEW.amount;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Refund exceeds or predates the matching actual payment' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END
$$;
CREATE TRIGGER financial_actual_refund_limit AFTER INSERT ON financial_actual_refunds
FOR EACH ROW EXECUTE FUNCTION financial_check_actual_refund();

-- Explicit ingress functions are restricted to the migration identity until a verified gateway is authorized.
CREATE FUNCTION financial_record_payment(p_merchant text, p_reference text, p_amount numeric, p_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SET search_path = pg_catalog,public,pg_temp AS $$
BEGIN
    INSERT INTO financial_actual_payments VALUES(p_merchant,p_reference,'THB',p_amount,p_at)
    ON CONFLICT (merchant,reference) DO NOTHING;
    IF FOUND THEN RETURN true; END IF;
    IF EXISTS (SELECT 1 FROM financial_actual_payments WHERE merchant=p_merchant AND reference=p_reference
               AND amount=p_amount AND occurred_at=p_at) THEN RETURN false; END IF;
    RAISE EXCEPTION 'Payment reference already has different facts' USING ERRCODE='23505';
END
$$;
CREATE FUNCTION financial_record_refund(p_merchant text, p_reference text, p_parent text, p_amount numeric, p_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SET search_path = pg_catalog,public,pg_temp AS $$
BEGIN
    INSERT INTO financial_actual_refunds VALUES(p_merchant,p_reference,p_parent,p_amount,p_at)
    ON CONFLICT (merchant,reference) DO NOTHING;
    IF FOUND THEN RETURN true; END IF;
    IF EXISTS (SELECT 1 FROM financial_actual_refunds WHERE merchant=p_merchant AND reference=p_reference
               AND payment_reference=p_parent AND amount=p_amount AND occurred_at=p_at) THEN RETURN false; END IF;
    RAISE EXCEPTION 'Refund reference already has different facts' USING ERRCODE='23505';
END
$$;
REVOKE EXECUTE ON FUNCTION financial_record_payment(text,text,numeric,timestamptz),
    financial_record_refund(text,text,text,numeric,timestamptz) FROM PUBLIC;

INSERT INTO financial_balance_observations SELECT provider_id,currency,balance::financial_amount,checked
    FROM provider_balance_snapshots;
CREATE FUNCTION financial_record_balance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,public,pg_temp AS $$
BEGIN
    INSERT INTO financial_balance_observations VALUES(NEW.provider_id,NEW.currency,NEW.balance::financial_amount,NEW.checked)
    ON CONFLICT DO NOTHING;
    RETURN NEW;
END
$$;
CREATE TRIGGER financial_balance_history AFTER INSERT OR UPDATE ON provider_balance_snapshots
FOR EACH ROW EXECUTE FUNCTION financial_record_balance();

INSERT INTO financial_stock_events(inventory_id,user_id,quote_hash,event,expires_at)
SELECT inventory_id,user_id,quote_hash,'opening',expires_at FROM shop_reservations WHERE expires_at>now();
CREATE FUNCTION financial_record_stock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,public,pg_temp AS $$
DECLARE
    delivered_id bigint;
    disposition text;
BEGIN
    IF TG_OP <> 'INSERT' THEN
        IF TG_OP = 'UPDATE' AND NEW IS NOT DISTINCT FROM OLD THEN RETURN NEW; END IF;
        SELECT order_id INTO delivered_id FROM shop_inventory WHERE id=OLD.inventory_id;
        disposition := CASE
            WHEN OLD.expires_at <= now() THEN 'expire'
            WHEN delivered_id IS NOT NULL THEN 'capture'
            ELSE 'release' END;
        INSERT INTO financial_stock_events(inventory_id,user_id,quote_hash,order_id,event,expires_at)
        VALUES(OLD.inventory_id,OLD.user_id,OLD.quote_hash,delivered_id,disposition,OLD.expires_at);
    END IF;
    IF TG_OP <> 'DELETE' THEN
        INSERT INTO financial_stock_events(inventory_id,user_id,quote_hash,event,expires_at)
        VALUES(NEW.inventory_id,NEW.user_id,NEW.quote_hash,'reserve',NEW.expires_at);
    END IF;
    RETURN NULL;
END
$$;
CREATE TRIGGER financial_stock_history AFTER INSERT OR UPDATE OR DELETE ON shop_reservations
FOR EACH ROW EXECUTE FUNCTION financial_record_stock();

CREATE FUNCTION financial_resolve_wallet(p_user bigint,p_action text,p_quote text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog,public,pg_temp AS $$
DECLARE held financial_wallet_reservations;
BEGIN
    PERFORM id FROM users WHERE id=p_user FOR UPDATE;
    UPDATE financial_wallet_reservations SET resolved_at=now(), resolution=CASE
        WHEN expires_at<=now() THEN 'expire'
        WHEN p_action='capture' AND quote_hash=p_quote THEN 'capture'
        ELSE 'release' END
    WHERE user_id=p_user AND resolved_at IS NULL AND (p_action<>'expire' OR expires_at<=now())
    RETURNING * INTO held;
    IF NOT FOUND THEN RETURN 0; END IF;
    UPDATE users SET balance=balance+held.amount WHERE id=p_user;
    INSERT INTO ledger(user_id,kind,amount,reference)
    VALUES(p_user,'test_reserve_release',held.amount,held.request_id::text);
    RETURN held.amount;
END
$$;
CREATE FUNCTION financial_reserve_wallet(p_user bigint,p_request uuid,p_quote text,p_amount bigint,p_expiry timestamptz)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog,public,pg_temp AS $$
DECLARE held financial_wallet_reservations;
BEGIN
    PERFORM id FROM users WHERE id=p_user FOR UPDATE;
    SELECT * INTO held FROM financial_wallet_reservations WHERE user_id=p_user AND request_id=p_request;
    IF FOUND THEN
        RETURN held.resolved_at IS NULL AND held.expires_at>now() AND held.quote_hash=p_quote AND held.amount=p_amount;
    END IF;
    IF p_amount<=0 OR p_expiry<=now() OR p_expiry>now()+interval '5 minutes' THEN RETURN false; END IF;
    PERFORM financial_resolve_wallet(p_user,'release',NULL);
    UPDATE users SET balance=balance-p_amount WHERE id=p_user AND role='customer' AND balance>=p_amount;
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO financial_wallet_reservations(user_id,request_id,quote_hash,amount,expires_at)
    VALUES(p_user,p_request,p_quote,p_amount,p_expiry);
    INSERT INTO ledger(user_id,kind,amount,reference) VALUES(p_user,'test_reserve',-p_amount,p_request::text);
    RETURN true;
END
$$;
REVOKE EXECUTE ON FUNCTION financial_resolve_wallet(bigint,text,text),
    financial_reserve_wallet(bigint,uuid,text,bigint,timestamptz) FROM PUBLIC;

DO $$
DECLARE relation text;
BEGIN
    FOREACH relation IN ARRAY ARRAY['ledger','shop_orders','game_provider_ledger','financial_actual_payments','financial_actual_refunds']
    LOOP
        EXECUTE format('CREATE TRIGGER financial_entry AFTER INSERT ON %I FOR EACH ROW EXECUTE FUNCTION financial_mirror_entry()',relation);
    END LOOP;
    FOREACH relation IN ARRAY ARRAY['ledger','game_provider_ledger','financial_journal','financial_actual_payments',
                                    'financial_actual_refunds','financial_balance_observations','financial_stock_events']
    LOOP
        EXECUTE format('CREATE TRIGGER financial_history_guard BEFORE UPDATE OR DELETE OR TRUNCATE ON %I
                        FOR EACH STATEMENT EXECUTE FUNCTION financial_immutable()',relation);
    END LOOP;
END
$$;

CREATE VIEW financial_wallet_receipts AS
SELECT user_id,'order'::text AS kind,id::text AS reference,-total::numeric AS amount FROM orders
UNION ALL SELECT o.user_id,'refund',o.id::text,o.total FROM orders o
    WHERE o.status='cancelled' OR EXISTS (SELECT 1 FROM refunded_orders r WHERE r.order_id=o.id)
UNION ALL SELECT user_id,'shop_order','shop:'||id,-total FROM shop_orders
UNION ALL SELECT o.user_id,'shop_refund','shop-refund:'||o.id,r.amount
    FROM shop_refunds r JOIN shop_orders o ON o.id=r.order_id
UNION ALL SELECT user_id,'game_order','game:'||id,-retail FROM game_orders WHERE mode='MOCK'
UNION ALL SELECT user_id,'game_refund','game:'||id,retail FROM game_orders WHERE mode='MOCK' AND status='canceled'
UNION ALL SELECT customer_id,'test_adjustment',reference,amount FROM test_wallet_adjustments
UNION ALL SELECT user_id,'test_deposit',reference::text,amount FROM test_deposits WHERE credited_at IS NOT NULL
UNION ALL SELECT d.user_id,'test_deposit_refund',d.reference::text,-d.amount
    FROM test_deposits d LEFT JOIN test_deposit_refunds r USING (reference)
    WHERE d.credited_at IS NOT NULL AND (r.reference IS NOT NULL OR d.status='refunded')
UNION ALL SELECT user_id,'test_reserve',request_id::text,-amount FROM financial_wallet_reservations
UNION ALL SELECT user_id,'test_reserve_release',request_id::text,amount
    FROM financial_wallet_reservations WHERE resolved_at IS NOT NULL;

CREATE VIEW financial_differences AS
WITH liability AS (
    SELECT user_id,-sum(signed_amount) AS total FROM financial_postings
    WHERE book='test_wallet' AND account='wallet_liability' GROUP BY user_id
), journal_diff AS (
    (SELECT * FROM financial_expected_entries EXCEPT SELECT * FROM financial_journal)
    UNION
    (SELECT * FROM financial_journal EXCEPT SELECT * FROM financial_expected_entries)
), receipt_diff AS (
    SELECT coalesce(r.user_id,l.user_id) AS user_id,coalesce(r.kind,l.kind) AS kind,
           coalesce(r.reference,l.reference) AS reference
    FROM financial_wallet_receipts r FULL JOIN (
        SELECT user_id,kind,reference,amount FROM ledger WHERE kind IN
          ('order','refund','shop_order','shop_refund','game_order','game_refund','test_adjustment',
           'test_deposit','test_deposit_refund','test_reserve','test_reserve_release')
    ) l USING (user_id,kind,reference)
    WHERE r.amount IS DISTINCT FROM l.amount
)
SELECT 'wallet_balance'::text AS issue,u.id::text AS reference,u.id AS user_id
FROM users u LEFT JOIN liability l ON l.user_id=u.id WHERE u.balance::numeric/100<>coalesce(l.total,0)
UNION ALL SELECT 'journal_mismatch',source_table||':'||source_id,user_id FROM journal_diff
UNION ALL SELECT 'wallet_receipt_mismatch',kind||':'||reference,user_id FROM receipt_diff
UNION ALL SELECT 'demo_payment_mismatch',d.reference,d.user_id FROM demo_payments d
    LEFT JOIN ledger l ON l.user_id=d.user_id AND l.reference=d.reference AND l.kind='demo_topup'
    WHERE d.amount IS DISTINCT FROM l.amount
UNION ALL SELECT 'shop_refund_mismatch','shop:'||o.id,o.user_id FROM shop_orders o
    LEFT JOIN shop_refunds r ON r.order_id=o.id
    WHERE (o.state='refunded')<>(r.order_id IS NOT NULL)
       OR (r.order_id IS NOT NULL AND r.amount<>o.total)
UNION ALL SELECT 'checkout_total_mismatch',c.id::text,c.user_id FROM shop_checkouts c
    LEFT JOIN shop_orders o ON o.checkout_id=c.id
    GROUP BY c.id HAVING c.total<>coalesce(sum(o.total),0) OR bool_or(c.user_id<>o.user_id)
UNION ALL SELECT 'provider_refund_mismatch','24term:'||r.order_id,o.user_id
    FROM game_provider_ledger r JOIN game_orders o ON o.id=r.order_id
    LEFT JOIN game_provider_ledger d ON d.order_id=r.order_id AND d.kind='debit'
    WHERE r.kind='refund' AND (r.amount::numeric IS DISTINCT FROM d.amount::numeric OR o.status<>'canceled')
UNION ALL SELECT 'provider_ledger_invalid','24term:'||p.order_id,o.user_id
    FROM game_provider_ledger p JOIN game_orders o ON o.id=p.order_id
    WHERE p.kind NOT IN ('debit','refund') OR o.mode<>'OBSERVED' OR o.provider_order_id IS NULL
UNION ALL SELECT 'actual_payment_remaining',p.reference,NULL
    FROM financial_actual_payments p LEFT JOIN financial_actual_remaining b USING (merchant,reference)
    LEFT JOIN financial_actual_refunds r ON r.merchant=p.merchant AND r.payment_reference=p.reference
    GROUP BY p.merchant,p.reference,p.amount,b.amount
    HAVING p.amount-coalesce(sum(r.amount),0) IS DISTINCT FROM b.amount
UNION ALL SELECT 'provider_balance_mismatch',s.provider_id,NULL FROM provider_balance_snapshots s
    WHERE NOT EXISTS (SELECT 1 FROM financial_balance_observations h WHERE
        h.provider_id=s.provider_id AND h.checked=s.checked AND h.currency=s.currency AND h.amount=s.balance::numeric)
UNION ALL SELECT 'unbalanced_journal',book||':'||currency,NULL FROM financial_postings
    GROUP BY book,currency HAVING sum(signed_amount)<>0;

CREATE VIEW financial_review_items AS
SELECT 'provider_refund_unconfirmed'::text AS issue,'24term:'||o.provider_order_id AS reference,o.user_id
FROM game_orders o JOIN game_provider_ledger d ON d.order_id=o.id AND d.kind='debit'
WHERE o.mode='OBSERVED' AND o.status='canceled'
  AND NOT EXISTS (SELECT 1 FROM game_provider_ledger r WHERE r.order_id=o.id AND r.kind='refund')
UNION ALL SELECT 'provider_cost_changed','24term:'||o.provider_order_id,o.user_id
    FROM game_orders o JOIN game_provider_ledger d ON d.order_id=o.id AND d.kind='debit'
    WHERE o.mode='OBSERVED' AND d.amount::numeric<>o.expected_cost::numeric
UNION ALL SELECT 'sandbox_payment_review',reference::text,user_id
    FROM test_deposits WHERE status='review'
UNION ALL SELECT 'sandbox_refund_pending',r.reference::text,d.user_id
    FROM test_deposit_refunds r JOIN test_deposits d USING (reference) WHERE r.confirmed_at IS NULL;
