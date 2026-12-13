"""Inspect each real Admin workspace panel without modifying catalog or stock."""
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = 'http://127.0.0.1:18015'
OUT = Path('reports/private/redesign-browser')


def main():
    from httpx import get
    if URL != 'http://127.0.0.1:18015' or get(URL + '/api/v1/ready', trust_env=False).json().get('fixtures') is not True:
        raise SystemExit('Session and write tests require the isolated QA fixture runtime.')
    axe = Path('frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    rows = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            context = browser.new_context()
            assert context.request.post(URL + '/api/v1/login', data={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}, headers={'Origin': URL}).ok
            page = context.new_page()
            for theme in ['light', 'dark']:
                context.add_init_script(f"localStorage.setItem('socialone-theme', '{theme}')")
                for width in [1440, 768, 360]:
                    page.set_viewport_size({'width': width, 'height': 1000})
                    page.goto(URL + '/v4/admin-market')
                    page.wait_for_load_state('networkidle')
                    for i, label in enumerate(['Providers & Pricing', 'สินค้าและสต็อก', 'ข่าวและเนื้อหา', 'Asset Library', 'การเงินทดสอบ', 'Support', 'SEO & Languages']):
                        page.get_by_role('navigation', name='หมวดงานผู้ดูแล').get_by_role('button', name=label, exact=True).click()
                        if label == 'Asset Library':
                            expect(page.get_by_role('heading', name='จัดการภาพและสิทธิ์ใช้งาน')).to_be_visible()
                        page.evaluate(axe)
                        violations = page.evaluate("async () => (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))")
                        name = f'admin-panel-{i}-{theme}-{width}.png'
                        page.screenshot(path=str(OUT / name), full_page=True)
                        rows.append({'panel': label, 'theme': theme, 'width': width, 'violations': violations,
                                     'overflow': page.evaluate('document.documentElement.scrollWidth>innerWidth'), 'screenshot': name})
        finally:
            browser.close()
    (OUT / 'admin-panels.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding='utf-8')
    failures = [r for r in rows if r['violations'] or r['overflow']]
    print(json.dumps({'admin_panels_screens': len(rows), 'failed_screens': len(failures)}))
    raise SystemExit(bool(failures))


if __name__ == '__main__':
    main()
