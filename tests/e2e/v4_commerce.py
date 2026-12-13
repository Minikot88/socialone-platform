"""Local PostgreSQL cart, coupon, retry and refund acceptance. No provider orders."""
import argparse
import hashlib
import json
import os
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

import httpx
from app.database.connection import build_engine
from app.publication import EXERCISES
from sqlalchemy import text
from v4_marketplace import API, URL, get, post, register

from scripts.qa_runtime import inspect_database, verify_launcher


def exercise(engine, suffix, ticket):
    headers = {'Origin': URL, 'X-SocialOne-Exercise': ticket}
    with (httpx.Client(base_url=URL, headers=headers, timeout=30, trust_env=False) as admin,
          httpx.Client(base_url=URL, headers=headers, timeout=30, trust_env=False) as buyer,
          httpx.Client(base_url=URL, headers=headers, timeout=30, trust_env=False) as other):
        csrf = post(admin, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']['csrf']
        own = register(buyer, f'cart-{suffix}@example.test', 'SyntheticPassword123!')
        theirs = register(other, f'other-{suffix}@example.test', 'SyntheticPassword123!')
        product = {'sku': 'CART-' + suffix.upper(), 'name': 'Review Cart Product ' + suffix, 'game': 'Test',
                   'category': 'license', 'description': 'Isolated QA checkout fixture', 'platform': 'Local', 'region': 'Test',
                   'warranty': 'Original immutable warranty', 'resale_record': 'QA review record',
                   'price': 1499, 'cost': 600, 'state': 'published', 'publication_verified': True,
                   'featured': False}

        def approve_qa_product(product_id):
            # Publication is independently tested elsewhere. Model its approved
            # QA result narrowly so this journey exercises the public cart gate.
            with engine.begin() as db:
                approved = db.execute(text("""UPDATE shop_products
                    SET content_origin='admin', publication_verified=true
                    WHERE id=:id AND sku=:sku AND state='published'
                      AND content_origin='test' AND publication_verified=true"""),
                    {'id': product_id, 'sku': product['sku']})
                if approved.rowcount != 1:
                    raise RuntimeError('QA publication fixture did not match the guarded test product')

        pid = post(admin, 'shop/staff/products', product, csrf)['id']
        approve_qa_product(pid)
        post(admin, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex for _ in range(2)]}, csrf)
        post(buyer, f'shop/cart/{pid}', {'quantity': 2}, expected=403)
        post(buyer, f'shop/cart/{pid}', {'quantity': 21}, own, expected=422)
        post(buyer, f'shop/cart/{pid}', {'quantity': 2}, own)
        assert get(other, 'shop/cart')['items'] == []
        coupon = 'C' + suffix.upper()
        post(admin, 'admin/coupon', {'code': coupon, 'discount': 20, 'active': 1}, csrf)
        quoted = post(buyer, 'shop/cart-quote', {'coupon': coupon}, own)
        assert quoted['subtotal'] == 2998 and quoted['total'] == 2398
        request = {'request_id': str(uuid4()), 'quote_hash': quoted['quote_hash'],
                   'expected_total': quoted['total'], 'coupon': coupon}
        # Price change invalidates a previously confirmed receipt and leaves stock/wallet intact.
        post(admin, 'shop/staff/products', {**product, 'price': 1500}, csrf)
        approve_qa_product(pid)
        post(buyer, 'shop/cart-checkout', request, own, expected=409)
        assert get(buyer, 'wallet')['balance'] == 5000
        assert len(get(buyer, 'shop/cart')['items']) == 1
        post(admin, 'shop/staff/products', product, csrf)
        approve_qa_product(pid)
        post(other, f'shop/cart/{pid}', {'quantity': 1}, theirs)
        other_quote = post(other, 'shop/cart-quote', {}, theirs)

        def buy(_):
            return buyer.post(API + 'shop/cart-checkout', json=request, headers={'X-CSRF-Token': own})

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(buy, range(2)))
        assert all(r.status_code == 200 for r in results), [r.status_code for r in results]
        assert results[0].json() == results[1].json()
        assert get(buyer, 'wallet')['balance'] == 2602
        assert get(buyer, 'shop/cart')['items'] == []
        post(other, 'shop/cart-checkout', {'request_id': str(uuid4()), 'quote_hash': other_quote['quote_hash'],
                                          'expected_total': other_quote['total']}, theirs, expected=409)
        assert get(other, 'wallet')['balance'] == 5000
        orders = get(buyer, 'shop/orders')['orders']
        assert len(orders) == 2 and sum(o['total'] for o in orders) == 2398
        assert all(o['warranty'] == product['warranty'] for o in orders)
        oid = orders[0]['id']
        get(other, f'shop/orders/{oid}/delivery', expected=404)
        post(other, f'shop/orders/{oid}/refund-request', {'reason': 'Unauthorized refund attempt'}, theirs, expected=404)
        post(buyer, f'shop/orders/{oid}/refund-request', {'reason': 'Synthetic warranty claim'}, own)
        post(buyer, f'shop/staff/orders/{oid}/refund', {'reason': 'Forbidden customer refund'}, own, expected=403)

        def refund(_):
            return admin.post(API + f'shop/staff/orders/{oid}/refund', json={'reason': 'Verified synthetic warranty claim'},
                              headers={'X-CSRF-Token': csrf})

        with ThreadPoolExecutor(max_workers=2) as pool:
            refunds = list(pool.map(refund, range(2)))
        assert all(r.status_code == 200 for r in refunds)
        wallet = get(buyer, 'wallet')
        assert wallet['balance'] == 2602 + orders[0]['total'] == sum(row['amount'] for row in wallet['ledger'])
        get(buyer, f'shop/orders/{oid}/delivery', expected=404)
        stock = next(p for p in get(admin, 'shop/staff/products')['products'] if p['id'] == pid)['stock']
        assert stock == 0, 'Delivered codes must never return to sellable stock'
        sales = get(admin, 'shop/staff/sales')
        assert sales['mode'] == 'TEST_WALLET' and sales['totals']['test_refunds'] >= orders[0]['total']
        post(buyer, 'shop/cart-checkout', {**request, 'expected_total': 2399}, own, expected=409)
        print('PASS PostgreSQL persistent cart, coupon, stale receipt rollback, atomic two-item checkout, concurrent retry, ownership, immutable warranty, concurrent one-time refund and Test Wallet report', flush=True)


def summary(engine):
    with engine.connect() as db:
        db.exec_driver_sql('SET TRANSACTION READ ONLY')
        return {
            'ledger_rows': db.scalar(text('SELECT count(*) FROM ledger')),
            'shop_orders': db.scalar(text('SELECT count(*) FROM shop_orders')),
            'financial_differences': db.scalar(text('SELECT count(*) FROM financial_differences')),
            'wallet_mismatches': db.scalar(text("""SELECT count(*) FROM users u WHERE u.balance <>
                coalesce((SELECT sum(l.amount) FROM ledger l WHERE l.user_id=u.id),0)""")),
        }


def cleanup(engine, suffix):
    buyer_email = f'cart-{suffix}@example.test'
    other_email = f'other-{suffix}@example.test'
    sku = 'CART-' + suffix.upper()
    coupon = 'C' + suffix.upper()
    with engine.begin() as db:
        actor_predicate = "user_id IN (SELECT id FROM users WHERE email IN (:buyer,:other))"
        params = {'buyer': buyer_email, 'other': other_email, 'sku': sku, 'coupon': coupon}
        db.execute(text(f'DELETE FROM shop_cart WHERE {actor_predicate}'), params)
        db.execute(text(f'DELETE FROM shop_reservations WHERE {actor_predicate}'), params)
        db.execute(text(f'DELETE FROM sessions WHERE {actor_predicate}'), params)
        db.execute(text("UPDATE users SET suspended=1 WHERE email IN (:buyer,:other)"), params)
        db.execute(text("UPDATE shop_products SET state='archived',featured=false WHERE sku=:sku"), params)
        db.execute(text('UPDATE coupons SET active=0 WHERE code=:coupon'), params)
    with engine.connect() as db:
        db.exec_driver_sql('SET TRANSACTION READ ONLY')
        params = {'buyer': buyer_email, 'other': other_email, 'sku': sku, 'coupon': coupon}
        residuals = {
            'active_test_users': db.scalar(text("SELECT count(*) FROM users WHERE email IN (:buyer,:other) AND suspended=0"), params),
            'test_sessions': db.scalar(text("SELECT count(*) FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email IN (:buyer,:other))"), params),
            'test_carts': db.scalar(text("SELECT count(*) FROM shop_cart WHERE user_id IN (SELECT id FROM users WHERE email IN (:buyer,:other))"), params),
            'test_reservations': db.scalar(text("SELECT count(*) FROM shop_reservations WHERE user_id IN (SELECT id FROM users WHERE email IN (:buyer,:other))"), params),
            'published_test_products': db.scalar(text("SELECT count(*) FROM shop_products WHERE sku=:sku AND state='published'"), params),
            'active_test_coupons': db.scalar(text("SELECT count(*) FROM coupons WHERE code=:coupon AND active=1"), params),
        }
        if any(residuals.values()):
            raise RuntimeError('QA commerce cleanup verification failed')
    return residuals


def main():
    parser = argparse.ArgumentParser(description='Guarded checkout/refund E2E on QA 18015 only.')
    parser.add_argument('--run-id', required=True)
    run_id = parser.parse_args().run_id
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,62}', run_id):
        raise SystemExit('Invalid QA commerce run id')
    if (URL != 'http://127.0.0.1:18015' or os.environ.get('SOCIALONE_HTTP_PORT') != '18015'
            or os.environ.get('SOCIALONE_CONFIRM_MARKETPLACE_TEST') != '1'):
        raise SystemExit('Commerce writes require the guarded 18015 QA runner')

    proof = verify_launcher()
    engine = build_engine()
    actual_identity = inspect_database(engine)
    if actual_identity != {key: proof[key] for key in actual_identity}:
        engine.dispose()
        raise SystemExit('QA database identity mismatch')
    suffix = hashlib.sha256(run_id.encode()).hexdigest()[:10]
    before = summary(engine)
    if before['financial_differences'] or before['wallet_mismatches']:
        engine.dispose()
        raise SystemExit('QA finance baseline is not reconciled')
    marker = EXERCISES / f"exercise-{proof['instance']}.sha256"
    if EXERCISES.is_symlink() or marker.is_symlink():
        engine.dispose()
        raise SystemExit('QA exercise marker path is redirected')
    previous_marker = marker.read_bytes() if marker.exists() else None
    if previous_marker is not None and not re.fullmatch(rb'[0-9a-f]{64}', previous_marker):
        engine.dispose()
        raise SystemExit('QA exercise marker is invalid')
    ticket = os.urandom(32).hex()
    started_at = datetime.now(UTC).isoformat()
    failure = None
    marker_written = False
    try:
        marker.write_bytes(hashlib.sha256(ticket.encode()).hexdigest().encode())
        marker_written = True
        exercise(engine, suffix, ticket)
    except BaseException as error:
        failure = type(error).__name__
        raise
    finally:
        try:
            residuals = cleanup(engine, suffix)
            after = summary(engine)
            if after['financial_differences'] != before['financial_differences'] or after['wallet_mismatches'] != before['wallet_mismatches']:
                raise RuntimeError('QA commerce finance reconciliation changed')
            artifact = {
                'run_id': run_id, 'started_at': started_at,
                'database': proof['database'], 'revision': proof['revision'],
                'http_port': proof['http_port'], 'payment_enabled': proof['payment_enabled'],
                'provider_enabled': proof['provider_enabled'], 'result': 'PASS' if failure is None else 'FAILED',
                'before': before, 'after': after, 'cleanup': residuals,
                'shop_order_delta': after['shop_orders'] - before['shop_orders'],
                'retention': ('synthetic Test Wallet ledger and completed Test Wallet order/refund retained for audit; '
                              'actor suspended and product archived'
                              if after['shop_orders'] > before['shop_orders'] else
                              'synthetic Test Wallet ledger rows retained for audit; no shop order completed; '
                              'actor suspended and product archived'),
            }
            folder = Path('reports/private/commerce-qa')
            folder.mkdir(parents=True, exist_ok=True)
            (folder / f'{run_id}.json').write_text(json.dumps(artifact, indent=2) + '\n', encoding='utf-8')
        finally:
            try:
                if marker_written:
                    if previous_marker is None:
                        marker.unlink(missing_ok=True)
                    else:
                        marker.write_bytes(previous_marker)
            finally:
                engine.dispose()


if __name__ == '__main__':
    main()
