"""Runtime storefront gates shared by HTTP actions, search and catalog projections."""
from sqlalchemy import text

LEGACY_MARKET_ROUTES = {
    'game-store': 'games', 'game-quote': 'games', 'game-order': 'games',
    'services': 'social', 'quote': 'social', 'order': 'social', 'mock-orders': 'social',
}
LEGACY_CHECKOUT_ROUTES = frozenset(('topup', 'payment'))
MARKET_ROUTES = {
    **LEGACY_MARKET_ROUTES,
    'market/game-accounts/listings': 'accounts',
}
CHECKOUT_ROUTES = LEGACY_CHECKOUT_ROUTES | {'shop/cart-quote', 'shop/cart-reserve', 'shop/cart-checkout'}


def public_policy(db):
    return db.scalar(text('SELECT value FROM website_revisions ORDER BY version DESC LIMIT 1')) or {}


def market_enabled(db, key):
    if key in {'gear', 'membership'} and not db.scalar(text(
            "SELECT (settings->>'affiliate_enabled')::boolean FROM business_settings WHERE id=1")):
        return False
    return public_policy(db).get('markets', {}).get(key, True)


def public_guard(request):
    """Leave login, administration, order history, support and refunds accessible."""
    path = request.url.path
    if path.startswith('/api/v1/'):
        endpoint = path.removeprefix('/api/v1/').strip('/')
    elif path.startswith('/api/'):
        endpoint = path.removeprefix('/api/').removesuffix('/')
        if endpoint not in LEGACY_MARKET_ROUTES and endpoint not in LEGACY_CHECKOUT_ROUTES:
            return None
    else:
        return None
    market = MARKET_ROUTES.get(endpoint)
    if endpoint.startswith('market/games/'):
        market = 'games'
    elif endpoint.startswith('market/game-accounts/listings/'):
        market = 'accounts'
    elif endpoint == 'affiliate/offers' and request.query_params.get('type') in ('gear', 'membership'):
        market = request.query_params['type']
    elif endpoint == 'market/render-snapshot':
        page = request.query_params.get('path', '').strip('/')
        market = {'games': 'games', 'services': 'social', 'game-accounts': 'accounts',
                  'offers/gear': 'gear', 'offers/membership': 'membership'}.get(page)
        if page.startswith('games/'):
            market = 'games'
    if not market and endpoint not in CHECKOUT_ROUTES and not (
        endpoint.startswith('shop/products/') and endpoint.endswith('/checkout')
    ):
        return None
    # Reject malformed requests before database access.
    if request.method == 'GET' and len(request.query_params.multi_items()) > 20:
        return (400, 'คำขอไม่ถูกต้อง')
    if request.method == 'POST' and request.headers.get('content-type', '').split(';')[0].strip().lower() != 'application/json':
        return (415, 'ต้องส่ง JSON')
    with request.app.state.engine.connect() as db:
        policy = public_policy(db)
        if market in {'gear', 'membership'} and not market_enabled(db, market):
            return (404, 'ตลาดนี้ปิดให้บริการชั่วคราว')
    if policy.get('maintenance', {}).get('enabled'):
        return (503, policy['maintenance'].get('message') or 'ปิดปรับปรุงชั่วคราว')
    if market and not policy.get('markets', {}).get(market, True):
        return (404, 'ตลาดนี้ปิดให้บริการชั่วคราว')
    return None

