"""Calendar, reminder and mobile keyboard navigation acceptance on Local Test."""
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright
from v4_marketplace import URL, notify, post, register


def main():
    suffix = uuid4().hex[:10]
    game = 'Synthetic Calendar ' + suffix
    start = datetime.now(UTC) + timedelta(hours=1)
    article = {'slug': 'calendar-' + suffix, 'title': 'Synthetic Calendar Event ' + suffix,
               'summary': 'Local acceptance fixture', 'body': 'Synthetic admin-managed event fixture',
               'category': 'event', 'game': game, 'verified': True, 'source_url': 'https://example.test/fixture',
               'starts_at': start.isoformat(), 'ends_at': (start + timedelta(hours=1)).isoformat(), 'state': 'published'}
    with (httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as admin,
          httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as buyer):
        owner = post(admin, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']
        token = register(buyer, 'calendar-' + suffix + '@example.test', 'SyntheticPassword123!')
        post(buyer, 'market/follows', {'game': game, 'enabled': True}, token)
        post(admin, 'market/staff/articles', article, owner['csrf'])
        try:
            notify(buyer, 'GAME_REMINDER', article['slug'])
            images = Path('reports/private/v4-browser') / f'calendar-{suffix}'
            images.mkdir(parents=True, exist_ok=False)
            local_start = start + timedelta(hours=7)
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
                try:
                    page = browser.new_page()
                    for width, height in [(1440, 900), (768, 1024), (360, 800)]:
                        page.set_viewport_size({'width': width, 'height': height})
                        page.goto(URL + '/v4/events')
                        year = page.get_by_role('spinbutton', name='เลือกปี ค.ศ.', exact=True)
                        month = page.get_by_role('combobox', name='เลือกเดือนกิจกรรม', exact=True)
                        year.fill(str(local_start.year))
                        year.press('Enter')
                        month.select_option(local_start.strftime('%m'))
                        expect(year).to_have_value(str(local_start.year))
                        expect(month).to_have_value(local_start.strftime('%m'))
                        expect(page.get_by_role('heading', name=article['title'], exact=True)).to_be_visible()
                        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                        if width == 360:
                            menu = page.get_by_role('button', name='เมนู', exact=True)
                            expect(menu).to_have_attribute('aria-expanded', 'false')
                            menu.click()
                            expect(menu).to_have_attribute('aria-expanded', 'true')
                            page.keyboard.press('Escape')
                            expect(menu).to_have_attribute('aria-expanded', 'false')
                            expect(menu).to_be_focused()
                        page.screenshot(path=str(images / f'phases-calendar-{width}.png'), full_page=True)
                finally:
                    browser.close()
        finally:
            post(admin, 'market/staff/articles', {**article, 'state': 'archived'}, owner['csrf'])
    print('PASS admin-managed event calendar in Bangkok month at 3 viewports, scheduled reminder delivery and mobile menu Escape/focus; fixture archived')


if __name__ == '__main__':
    main()
