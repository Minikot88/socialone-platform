"""Reflow after viewport changes, browser landscape, and enlarged root text in the isolated QA app."""
import json, os, sys, hashlib
import global_responsive as qa
sys.path.insert(0, str(qa.LOCAL_TOOLS))
from playwright.sync_api import sync_playwright

def run():
    os.environ['PLAYWRIGHT_BROWSERS_PATH'] = str(qa.LOCAL_TOOLS / 'parallel-playwright-browsers')
    index = hashlib.sha256((qa.ROOT/'frontend/dist/index.html').read_bytes()).hexdigest()
    out = qa.PRIVATE_REPORTS / ('reflow-' + index[:10])
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, (out/'cases.jsonl').open('w', encoding='utf8') as log:
        browser = pw.chromium.launch()
        page = browser.new_page()
        page.route('**/*', qa.protect_request)
        samples = qa.discover_samples(page, 'th', qa.route_inventory(), {}, 9000)
        routes = ['', 'games', 'games/:id', 'services', 'game-accounts', 'offers/gear',
                  'offers/membership', 'shop', 'shop/:sku', 'login', 'register', '@search', 'support']
        sizes = [(w,844 if w<700 else 960,100) for w in qa.ALL_WIDTHS]
        sizes += [(640,360,100),(844,390,100),(1024,420,100)]
        sizes += [(w,844,s) for s in [125,150,200] for w in qa.CORE]
        for path in routes:
            slug = samples.get(path,qa.EXTRA_CASES.get(path,path))
            if ':' in slug:
                print('Missing fixture',path,flush=True)
                continue
            res = page.goto(qa.site_url('th',slug),wait_until='domcontentloaded')
            if res.status != 200 or hashlib.sha256(res.body()).hexdigest()!=index:
                raise RuntimeError('QA build changed')
            page.locator('main h1,main h2').first.wait_for(state='attached',timeout=7000)
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(300)
            for w,h,s in sizes:
                page.set_viewport_size(dict(width=w,height=h))
                page.evaluate("(s) => document.documentElement.style.fontSize=s+'%'",s)
                page.wait_for_timeout(38)
                rec=dict(route=path,width=w,height=h,text_scale=s,index=index,observations=[],issues=[])
                qa.scan(page,rec,touch=w<=704)
                rec['status']='FAIL' if rec['issues'] else 'PASS'
                print(json.dumps(rec),file=log,flush=True)
            print(path,'measured',flush=True)
        browser.close()

if __name__ == '__main__':
    run()
