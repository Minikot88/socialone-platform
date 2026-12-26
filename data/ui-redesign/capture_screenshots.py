from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'after'
OUT.mkdir(parents=True, exist_ok=True)
BASE = 'http://127.0.0.1:5173/v4/th'
ROUTES = [
    ('storefront', '/'), ('game-catalog', '/games'), ('game-detail', '/games/1'),
    ('social-services', '/services'), ('service-simulation', '/service-simulation'),
    ('digital-store', '/shop'), ('product-detail', '/shop/demo-sku'),
    ('promotions', '/promotions'), ('news', '/news'), ('news-detail', '/news/demo-article'),
    ('skins-gallery', '/skins'), ('events-calendar', '/events'), ('help-center', '/help'),
    ('faq', '/faq'), ('knowledge-base', '/knowledge'), ('guides', '/guides'),
    ('game-guides', '/game-guides'), ('payment-guides', '/payment-guides'), ('login', '/login'),
    ('account', '/account'), ('customer-wallet', '/wallet'), ('order-history', '/history'),
    ('purchases', '/purchases'), ('notifications', '/notifications'), ('support', '/support'),
    ('social-orders', '/orders'), ('game-history', '/game-history'),
    ('admin-dashboard', '/admin'), ('admin-workspace', '/admin-market'), ('not-found', '/missing-route'),
]
business = json.loads((Path(__file__).resolve().parents[2] / 'frontend/src/business-pages.json').read_text(encoding='utf-8-sig'))
for key in ['about', 'contact', 'policies/terms', 'policies/privacy', 'policies/cookies', 'policies/refunds', 'policies/warranty', 'policies/payments', 'policies/game-code-delivery']:
    if key in business:
        ROUTES.append(('business-' + key.replace('/', '-'), '/' + key))
results = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
    page.set_default_timeout(5000)
    page_errors = []
    page.on('pageerror', lambda err: page_errors.append(str(err)))
    for name, route in ROUTES:
        try:
            response = page.goto(BASE + route, wait_until='domcontentloaded', timeout=10000)
            page.locator('#main-content').wait_for(state='visible', timeout=5000)
            try: page.locator('#main-content h1').first.wait_for(state='visible', timeout=2500)
            except Exception: pass
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT / f'{name}-1440.png'), full_page=True, animations='disabled')
            main = page.locator('#main-content')
            h1 = main.locator('h1').first
            results.append({'name': name, 'route': route, 'http_status': response.status if response else None,
                            'heading': (h1.text_content(timeout=1500) or '').strip() if h1.count() else '',
                            'error_visible': main.locator('[role="alert"]').count() > 0,
                            'session_gate': main.locator('.login-panel').count() > 0,
                            'screenshot': f'after/{name}-1440.png'})
        except Exception as exc:
            results.append({'name': name, 'route': route, 'error': str(exc)[:240]})
    page.goto(BASE + '/', wait_until='domcontentloaded', timeout=10000)
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / 'storefront-light-1440.png'), full_page=True, animations='disabled')
    toggle = page.locator('button[aria-label="โหมดมืด"],button[aria-label="Dark mode"]')
    if toggle.count(): toggle.first.click()
    page.wait_for_timeout(150)
    page.screenshot(path=str(OUT / 'storefront-dark-1440.png'), full_page=True, animations='disabled')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.goto(BASE + '/', wait_until='domcontentloaded', timeout=10000)
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / 'storefront-mobile-390.png'), full_page=True, animations='disabled')
    menu = page.locator('button.mobile-menu-toggle')
    if menu.count():
        menu.click()
        page.screenshot(path=str(OUT / 'storefront-mobile-menu-390.png'), full_page=True, animations='disabled')
    page.goto('http://127.0.0.1:5173/v4/ar/', wait_until='domcontentloaded', timeout=10000)
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / 'storefront-arabic-rtl-1440.png'), full_page=True, animations='disabled')
    results.append({'name': 'arabic-rtl', 'route': '/ar/', 'dir': page.locator('html').get_attribute('dir'),
                    'lang': page.locator('html').get_attribute('lang'), 'screenshot': 'after/storefront-arabic-rtl-1440.png'})
    browser.close()
(ROOT / 'browser-capture-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'captured': len(list(OUT.glob('*.png'))), 'routes': len(ROUTES), 'page_errors': page_errors[:20],
                  'rtl': next(item for item in results if item['name'] == 'arabic-rtl'),
                  'routes_with_errors': [item['route'] for item in results if item.get('error_visible') or item.get('error')]}, ensure_ascii=False))
