"""Read-only Playwright visual states. The fixture overrides never leave the browser."""
import hashlib
import json
import os
import sys
from urllib.parse import urlsplit

import global_responsive as qa

sys.path.insert(0, str(qa.LOCAL_TOOLS))
from playwright.sync_api import sync_playwright

OUT = qa.PRIVATE_REPORTS / 'visual-states'
TEXT = 'QA ' + ('LangesAngebot' * 12) + ' تجربة العرض'
PRICE = 9876543210.25
STAMP = '2026-01-01T01:30:00Z'
ORDER = dict(order=dict(name=TEXT,reference='0',amount=PRICE,status='pending',created=STAMP),
             details=dict(uid=TEXT),events=[dict(status='pending',created=STAMP) for _ in range(30)])
SCENARIOS = {
    'long-product': ('shop/QA-UI-ITEM','.detail-price'),
    'large-social': ('services','.social-offer'),
    'order': ('history/game/0','.customer-order-receipt'),
    'denied': ('history/game/0','main [role=alert]'),
    'error': ('history/game/0','main [role=alert]'),
    'loading': ('games','main > [role=status]'),
    'validation': ('register','main form input'),
    'package-test': ('games','.topup-game-card button'),
    'game-selection': ('games','.topup-game-card button'),
}

def run():
    OUT.mkdir(parents=True,exist_ok=True)
    os.environ['PLAYWRIGHT_BROWSERS_PATH']=str(qa.LOCAL_TOOLS/'parallel-playwright-browsers')
    sha=hashlib.sha256((qa.ROOT/'frontend/dist/index.html').read_bytes()).hexdigest()
    with sync_playwright() as pw, (OUT/'cases.jsonl').open('w',encoding='utf8') as f:
        browser=pw.chromium.launch()
        for lang in ['th','ar']:
            for case,(path,selector) in SCENARIOS.items():
                held=[]
                def serve(route):
                    req=route.request
                    url=urlsplit(req.url)
                    if not qa.is_qa(req.url) or req.method!='GET':
                        return route.abort()
                    if case=='package-test' and url.path.startswith('/api/v1/market/games/'):
                        packages=[dict(id=i+1,name=TEXT if i==1 else f'QA {i+1}',retail=PRICE) for i in range(20)]
                        return route.fulfill(json=dict(id=url.path.split('/')[-1],packages=packages,assets=[]))
                    if case=='loading' and url.path=='/api/v1/me':
                        held.append(route)
                        return
                    if case in ('order','denied','error'):
                        if url.path=='/api/v1/me':
                            return route.fulfill(json={'user':dict(name='QA',id=0,role='customer',balance=99)})
                        if url.path=='/api/v1/market/notifications/unread':
                            return route.fulfill(json={'unread':1})
                        if url.path.startswith('/api/v1/customer/orders/'):
                            if case=='order':
                                return route.fulfill(json=ORDER)
                            return route.fulfill(status=403 if case=='denied' else 503,json={'error':'QA'})
                        if url.path.startswith('/api/'):
                            return route.abort()
                    if url.path=='/api/v1/market/render-snapshot':
                        if case=='long-product':
                            return route.fulfill(json=dict(locale=lang,page='shop',detail=dict(name=TEXT,description=TEXT,price=PRICE,sku='QA-UI-ITEM',platform='QA',region='QA',stock=100)))
                        if case=='large-social':
                            offers=[dict(id=str(i),service_id=str(i),name=TEXT,category='QA',platform='Web',description=TEXT,price=PRICE,rate_unit=1000,minimum=1,maximum=50000,available=False) for i in range(110)]
                            return route.fulfill(json=dict(locale=lang,page='services',catalog=dict(services=offers)))
                    return route.continue_()
                page=browser.new_page(viewport=dict(width=320,height=760),reduced_motion='reduce')
                page.set_default_timeout(5500)
                page.route('**/*',serve)
                errors=[]
                page.on('pageerror',lambda _:errors.append('pageerror'))
                response=page.goto(qa.site_url(lang,path),wait_until='domcontentloaded')
                if hashlib.sha256(response.body()).hexdigest()!=sha:
                    raise RuntimeError('QA build changed')
                try:
                    page.locator(selector).first.wait_for()
                    if case=='validation':
                        page.locator('main form button[type=submit]').click()
                        page.locator('main form input:invalid:focus').first.wait_for()
                    if case in ('game-selection','package-test'):
                        page.locator(selector).first.click()
                        page.locator('.topup-selection').wait_for()
                        page.wait_for_timeout(350)
                        if case=='package-test':
                            page.locator('.topup-package').nth(1).click()
                            page.locator('.topup-package input:checked').wait_for(state='attached')
                        elif page.locator('.topup-package').count():
                            page.locator('.topup-package').first.click()
                    page.evaluate(qa.SETTLE)
                    for w in qa.CORE:
                        page.set_viewport_size(dict(width=w,height=844))
                        page.wait_for_timeout(120)
                        rec=dict(route=path,state=case,locale=lang,width=w,index=sha,issues=[],observations=[],
                                 simulated=case not in ('validation','game-selection'))
                        qa.scan(page,rec,touch=w<=704)
                        if case in ('game-selection','package-test'):
                            rec['packages']=page.locator('.topup-package').count()
                        if case=='large-social' and w<=390:
                            page.locator('.filter-launcher').click()
                            page.locator('.filter-sheet').wait_for()
                            page.wait_for_timeout(240)
                            rec['anchored']=page.locator('.filter-sheet').evaluate('e=>Math.abs(e.getBoundingClientRect().bottom-innerHeight)<2')
                            qa.scan(page,rec,'filter',touch=True,quick=True)
                            if not rec['anchored']:qa.add_issue(rec,'sheet-position')
                            page.keyboard.press('Escape')
                            page.locator('.filter-sheet').wait_for(state='hidden')
                        if errors:qa.add_issue(rec,'runtime-error')
                        if w==320 or rec['issues']:
                            page.screenshot(path=OUT/f'{lang}-{case}-{w}.png')
                        rec['status']='FAIL' if rec['issues'] else 'PASS'
                        print(json.dumps(rec),file=f,flush=True)
                except Exception as exc:
                    print(case,lang,str(exc)[:120],flush=True)
                    print(json.dumps(dict(route=path,state=case,locale=lang,width=320,issues=[],status='NOT_VERIFIED')),file=f,flush=True)
                for route in held:
                    route.fulfill(json={'user':None})
                page.close()
        browser.close()

if __name__=='__main__':
    run()
