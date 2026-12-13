"""Automated WCAG rule sweep; manual accessibility conformance remains separate."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:18015'


def main():
    axe = Path('frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            for role, credentials, routes in [
                ('guest', None, ['', 'events', 'games', 'services', 'shop', 'news', 'skins', 'help', 'login']),
                ('customer', ('demo@local.test', 'LocalDemo123!'), ['shop', 'account', 'events', 'purchases', 'notifications', 'help', 'games', 'services', 'wallet', 'history']),
                ('admin', ('admin@local.test', 'LocalAdmin123!'), ['admin', 'admin-market']),
            ]:
                context = browser.new_context()
                if credentials:
                    assert context.request.post(URL + '/api/v1/login', data={
                        'email': credentials[0], 'password': credentials[1],
                    }, headers={'Origin': URL}).ok
                page = context.new_page()
                for theme in ['light', 'dark']:
                    for width in [360, 1440]:
                        page.set_viewport_size({'width': width, 'height': 900})
                        for route in routes:
                            page.goto(URL + '/v4/' + route)
                            page.evaluate("theme => { localStorage.setItem('socialone-theme', theme); document.documentElement.dataset.theme=theme }", theme)
                            page.wait_for_timeout(250)
                            page.evaluate(axe)
                            violations = page.evaluate("""async () => (await axe.run({runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v => ({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))""")
                            results.append({'role': role, 'route': route, 'theme': theme, 'width': width,
                                            'overflow': page.evaluate('document.documentElement.scrollWidth > innerWidth'),
                                            'violations': violations})
                context.close()
        finally:
            browser.close()
    Path('reports/private/v4-commerce-accessibility.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    failures = [r for r in results if r['violations'] or r['overflow']]
    print(json.dumps({'screens': len(results), 'failed_screens': len(failures),
                      'rule_ids': sorted({v['id'] for r in failures for v in r['violations']})}))
    raise SystemExit(bool(failures))


if __name__ == '__main__':
    main()
