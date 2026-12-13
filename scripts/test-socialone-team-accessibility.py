"""Run targeted Chrome accessibility checks against isolated SocialOne QA only."""

import argparse
import base64
import hashlib
import json
import re
import tempfile
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import Error, expect, sync_playwright

BASE = 'http://127.0.0.1:18015'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'frontend' / 'dist'
OUT = ROOT / 'reports' / 'private' / 'agents' / 'a11y'
AXE = ROOT / 'frontend' / 'node_modules' / 'axe-core' / 'axe.min.js'
DESKTOP = {'width': 1440, 'height': 900}
PHONE = {'width': 390, 'height': 844}
FOCUS = """() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
        tag: el.tagName, id: el.id, slot: el.dataset.slot || '',
        focus_visible: el.matches(':focus-visible'),
        outline: style.outline, shadow: style.boxShadow, visible_center: !!hit && el.contains(hit),
        inside_dialog: !!el.closest('[role=dialog]')
    };
}"""


def guard(route):
    """Limit intercepted HTTP traffic to the read-only QA origin."""
    url = urlsplit(route.request.url)
    if f'{url.scheme}://{url.netloc}' == BASE and route.request.method in {'GET', 'HEAD'}:
        route.continue_()
    else:
        route.abort()


def open_page(page, route, ready='main h1'):
    response = page.goto(f'{BASE}/v4/{route}', wait_until='domcontentloaded')
    assert response and response.ok, f'Unexpected QA document status for {route}: {response and response.status}'
    expect(page.locator(ready).first).to_be_visible(timeout=8000)
    expect(page.locator('.fixture-banner')).to_be_visible(timeout=5000)
    page.evaluate('document.fonts.ready')


def login(context, role):
    ready = context.request.get(f'{BASE}/api/v1/ready')
    assert ready.ok and ready.json().get('fixtures') is True, 'Expected isolated QA readiness marker'
    identity = 'demo' if role == 'customer' else 'admin'
    password = 'LocalDemo123!' if role == 'customer' else 'LocalAdmin123!'
    response = context.request.post(
        f'{BASE}/api/v1/login', data={'email': f'{identity}@local.test', 'password': password},
        headers={'Origin': BASE}, max_redirects=0,
    )
    assert response.ok and response.json().get('user', {}).get('role') == role, (
        f'Fixture login did not establish the {role} role (HTTP {response.status})'
    )


def setup_context(context, theme='light'):
    context.route(re.compile(r'^https?://'), guard)
    context.add_init_script(f"""if (location.origin === '{BASE}') {{
        localStorage.setItem('socialone-display-preferences', 'allow');
        if (!localStorage.getItem('socialone-theme')) localStorage.setItem('socialone-theme', '{theme}');
    }}""")
    context.set_default_timeout(6000)
    return context


def tab_to(page, target, limit=50):
    handle = target.element_handle()
    for step in range(limit + 1):
        if handle.evaluate('(element) => element === document.activeElement'):
            return step
        page.keyboard.press('Tab')
    raise AssertionError('The target was unreachable in the tested Tab sequence')


def keyboard_navigation(page, output):
    open_page(page, 'th/')
    skip_link = page.locator('.skip-link')
    page.keyboard.press('Tab')
    expect(skip_link).to_be_focused()
    skip_focus = page.evaluate(FOCUS)
    assert skip_focus['focus_visible'] and skip_focus['visible_center'], skip_focus
    page.screenshot(path=output / 'keyboard-skip-focus-390.png')
    page.keyboard.press('Enter')
    expect(page.locator('#main-content')).to_be_focused()

    open_page(page, 'th/?a11y=menu')
    menu = page.locator('.mobile-menu-toggle')
    toc = page.locator('#site-navigation')
    tab_to(page, menu)
    menu_focus = page.evaluate(FOCUS)
    assert menu_focus['focus_visible'] and menu_focus['visible_center'], menu_focus
    page.keyboard.press('Enter')
    expect(menu).to_have_attribute('aria-expanded', 'true')
    expect(toc).to_be_visible()
    game_link = toc.locator('a[href="/v4/th/games"]')
    open_tab_count = tab_to(page, game_link)
    page.keyboard.press('Escape')
    expect(menu).to_be_focused()
    expect(menu).to_have_attribute('aria-expanded', 'false')
    expect(toc).to_be_hidden()
    page.keyboard.press('Enter')
    tab_to(page, game_link)
    page.keyboard.press('Enter')
    expect(page).to_have_url(f'{BASE}/v4/th/games')
    expect(page.locator('#main-content')).to_be_focused()
    return {'skip_and_menu_focus': [skip_focus, menu_focus], 'menu_to_games_tabs': open_tab_count}


def form_validation(page):
    form = '.login-panel form'
    open_page(page, 'zh-hans/login', ready=f'{form} [type=submit]:enabled')
    submit = page.locator(f'{form} [type=submit]')
    email = page.locator(f'{form} input[type=email]')
    tab_to(page, submit)
    page.keyboard.press('Enter')
    expect(email).to_be_focused()
    required = email.evaluate('(element) => element.validationMessage')
    page.keyboard.type('invalid-email')
    tab_to(page, submit)
    page.keyboard.press('Enter')
    expect(email).to_be_focused()
    invalid = email.evaluate('(element) => element.validationMessage')
    assert required != invalid and all(re.search(r'[\u3400-\u9fff]', text) for text in (required, invalid))
    assert email.evaluate('(element) => element.labels.length === 1 && !element.validity.valid')
    return {'locale': 'zh-Hans', 'empty_message': required, 'invalid_email_message': invalid}


def axe_run(page):
    page.evaluate(AXE.read_text(encoding='utf-8'))
    return page.evaluate("""async () => {
        const report = await axe.run({runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']});
        return {
            version: report.testEngine.version,
            violations: report.violations.map(({id, impact, nodes}) => ({
                id, impact, targets: nodes.map(node => node.target)
            })),
            manual_review_rule_ids: report.incomplete.map(rule => rule.id),
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
    }""")


def check_dialog(page, route, selector):
    if route == 'services':
        open_page(page, 'th/services', '.social-offer-grid, main .empty-panel')
        if not page.locator(selector).count():
            return {
                'status': 'NOT_AVAILABLE',
                'pass': None,
                'reason': 'QA shows the empty service catalog and there is no Details trigger.',
            }
    else:
        open_page(page, f'th/{route}', selector)
    opener = page.locator(selector).first
    tab_to(page, opener)
    page.keyboard.press('Enter')
    dialog = page.get_by_role('dialog')
    expect(dialog).to_be_visible()
    initial = page.evaluate(FOCUS)
    snapshot = dialog.aria_snapshot().splitlines()[0]
    described = dialog.evaluate("""dialog => {
        const id = dialog.getAttribute('aria-describedby');
        return !!document.getElementById(id)?.textContent.trim();
    }""")
    close = dialog.locator('[data-slot=dialog-close]')
    close_label = close.aria_snapshot().splitlines()[0]
    close_lang = close.evaluate("element => element.closest('[lang]')?.lang")
    close_translated = dialog.get_by_role('button', name='ปิด', exact=True).count() == 1
    axe = axe_run(page)
    focus_samples = []
    for key in ('Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab'):
        page.keyboard.press(key)
        focus_samples.append(page.evaluate(FOCUS))
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    try:
        expect(opener).to_be_focused(timeout=1000)
        restored = True
    except AssertionError:
        restored = False
    after_escape = page.evaluate(FOCUS)

    if not restored:
        open_page(page, f'th/{route}', selector)
        tab_to(page, opener)
    page.keyboard.press('Enter')
    expect(dialog).to_be_visible()
    tab_to(page, close, limit=8)
    page.keyboard.press('Enter')
    expect(dialog).to_be_hidden()
    try:
        expect(opener).to_be_focused(timeout=1000)
        restored_after_close = True
    except AssertionError:
        restored_after_close = False

    passed = (
        initial['inside_dialog'] and all(sample['inside_dialog'] for sample in focus_samples)
        and described and snapshot != '- dialog' and close_translated and restored and restored_after_close
        and not axe['violations'] and not axe['overflow']
    )
    return {
        'pass': bool(passed), 'accessible_name': snapshot, 'has_description': described,
        'close_button_snapshot': close_label, 'close_button_lang': close_lang, 'close_translated': close_translated,
        'initial_focus': initial, 'tab_trace': focus_samples,
        'focus_restored_after_escape': restored, 'after_escape': after_escape,
        'focus_restored_after_keyboard_close': restored_after_close, 'axe': axe,
    }


def inspect_layout(page):
    return page.evaluate("""() => ({
        lang: document.documentElement.lang, dir: document.documentElement.dir,
        computed_dir: getComputedStyle(document.querySelector('main')).direction,
        width: document.documentElement.clientWidth, scroll_width: document.documentElement.scrollWidth,
        h1: document.querySelector('main h1').textContent.trim(),
        viewport_height: innerHeight, device_pixel_ratio: devicePixelRatio,
        entry_assets: Array.from(document.querySelectorAll('script[src],link[rel=stylesheet]'), el => el.src || el.href)
            .filter(url => url.startsWith(location.origin + '/v4/assets/index-'))
            .map(url => url.split('/').at(-1)).sort()
    })""")


def placeholder_geometry(page, selector='.cover-placeholder[data-image-status=pending]'):
    layout = inspect_layout(page)
    preview = page.locator(selector)
    expect(preview.first).to_be_visible()
    measurements = preview.evaluate_all("""items => items.map(cover => {
        const initials = cover.querySelector('span');
        const text = initials.firstChild;
        const caption = cover.querySelector('small');
        const badge = cover.parentElement.querySelector('.cover-kind');
        const captionText = new Range();
        captionText.selectNodeContents(caption);
        const captionRects = Array.from(captionText.getClientRects());
        const badgeRect = badge?.getBoundingClientRect();
        const intersects = (a, b) =>
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        const rects = Array.from(text.textContent, (_, index) => {
            const range = new Range();
            range.setStart(text, index);
            range.setEnd(text, index + 1);
            const rect = range.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
        });
        const actual = cover.getBoundingClientRect();
        const card = cover.closest('.visual-card, .product-tile')?.getBoundingClientRect() ?? actual;
        const box = {
            left: Math.max(actual.left, card.left), right: Math.min(actual.right, card.right),
            top: Math.max(actual.top, card.top), bottom: Math.min(actual.bottom, card.bottom)
        };
        return {
            initials: initials.textContent, hidden: initials.getAttribute('aria-hidden') === 'true',
            caption: caption.textContent.trim(),
            badge_overlaps_caption: !!badgeRect && captionRects.some(rect => intersects(rect, badgeRect)),
            badge_overlaps_initials: !!badgeRect && rects.some(rect => intersects(rect, badgeRect)),
            initials_overlap_caption: captionRects.some(captionRect => rects.some(rect => intersects(rect, captionRect))),
            single_line: rects.every(rect => Math.abs(rect.top - rects[0].top) < 1),
            contained: rects.every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1),
            caption_contained: captionRects.length > 0 && captionRects.every(rect =>
                rect.left >= box.left - 1 && rect.right <= box.right + 1 &&
                rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1
            ),
            cover_width: actual.width, card_width: card.width,
            cover_contained: actual.left >= card.left - 1 && actual.right <= card.right + 1,
            font_size: getComputedStyle(initials).fontSize,
        };
    })""")
    horizontal = layout['width'] == layout['scroll_width'] and all(
        item['single_line'] and item['contained'] and item['caption'] and item['hidden'] for item in measurements
    )
    badge_overlaps = sum(item['badge_overlaps_caption'] for item in measurements)
    badge_initials_overlap = sum(item['badge_overlaps_initials'] for item in measurements)
    initials_overlap = sum(item['initials_overlap_caption'] for item in measurements)
    clipped_captions = sum(not item['caption_contained'] for item in measurements)
    overflow_covers = sum(not item['cover_contained'] for item in measurements)
    return {
        'pass': horizontal and not any((
            badge_overlaps, badge_initials_overlap, initials_overlap, clipped_captions, overflow_covers,
        )),
        'horizontal_initials_pass': horizontal, 'badge_overlaps_caption': badge_overlaps,
        'badge_overlaps_initials': badge_initials_overlap, 'initials_overlap_caption': initials_overlap,
        'clipped_captions': clipped_captions, 'overflow_covers': overflow_covers,
        'layout': layout, 'samples': measurements,
    }


def placeholder_evidence(page, output, locale, route, width, theme):
    open_page(page, f'{locale}/{route}', '.cover-placeholder')
    expect(page.locator('html')).to_have_attribute('data-theme', theme)
    geometry = placeholder_geometry(page)
    file = f'placeholder-{locale}-{route or "home"}-{theme}-{width}.png'
    game = 'EOS RED'
    card = page.locator('.game-card-grid .visual-card').filter(has=page.get_by_text(game, exact=True)).first
    card.screenshot(path=output / file)
    return {'screenshot': file, 'screenshot_card': game, **geometry}


def mobile_placeholder_locales(page):
    manifest = ROOT / 'frontend' / 'src' / 'locales' / 'manifest.json'
    locales = json.loads(manifest.read_text(encoding='utf-8'))
    page.set_viewport_size({'width': 360, 'height': 800})
    results = []
    for locale in locales:
        code = locale['code']
        open_page(page, f'{code}/games', '.cover-placeholder')
        geometry = placeholder_geometry(page)
        samples = geometry.pop('samples')
        failures = [
            row for row in samples
            if not (row['single_line'] and row['contained'] and row['caption_contained'] and row['cover_contained'])
            or row['badge_overlaps_caption'] or row['badge_overlaps_initials'] or row['initials_overlap_caption']
        ]
        results.append({'locale': code, 'covers': len(samples), 'failed_samples': failures[:3], **geometry})
    return {'pass': all(row['pass'] for row in results), 'locales': results}


def shop_placeholder_geometry(page):
    selector = '.product-tile .cover-placeholder[data-image-status=pending]'
    results = []
    for size in ({'width': 360, 'height': 800}, DESKTOP):
        for locale in ('th', 'ar'):
            page.set_viewport_size(size)
            open_page(page, f'{locale}/shop', '.product-tile, main > [role=status]')
            if not page.locator(selector).count():
                results.append({'locale': locale, 'width': size['width'], 'status': 'NOT_AVAILABLE',
                                'product_count': page.locator('.product-tile').count()})
                continue
            results.append({'locale': locale, 'width': size['width'], **placeholder_geometry(page, selector)})
    measured = [row for row in results if 'pass' in row]
    return {'pass': all(row['pass'] for row in measured) if measured else None, 'viewports': results}


def reduced_motion(page):
    open_page(page, 'th/')
    footer = page.locator('.brand-footer a').first
    footer.scroll_into_view_if_needed()
    footer.hover()
    script = """el => ({
        preferred: matchMedia('(prefers-reduced-motion: reduce)').matches,
        transition: getComputedStyle(el).transitionDuration,
        animation: getComputedStyle(el).animationName,
        scroll: getComputedStyle(document.documentElement).scrollBehavior
    })"""
    default = footer.evaluate(script)
    page.emulate_media(reduced_motion='reduce')
    reduced = footer.evaluate(script)
    page.emulate_media(reduced_motion='no-preference')
    assert not default['preferred'] and any(float(n) > 0 for n in re.findall(r'[\d.]+', default['transition']))
    assert reduced == {'preferred': True, 'transition': '0s', 'animation': 'none', 'scroll': 'auto'}
    return {'normal': default, 'reduce': reduced}


def browser_zoom(pw, output):
    # Use the native page-zoom setting in a fresh Chrome profile, with no emulated viewport.
    with tempfile.TemporaryDirectory(prefix='socialone-chrome-zoom-') as profile:
        context = setup_context(pw.chromium.launch_persistent_context(
            profile, executable_path=CHROME, no_viewport=True,
            args=['--window-size=1280,900', '--lang=en-US'],
        ))
        try:
            page = context.pages[0]
            open_page(page, 'th/login')
            normal = inspect_layout(page)
            settings = context.new_page()
            settings.goto('chrome://settings/appearance', wait_until='domcontentloaded')
            # Chromium's WebUI uses a native select inside settings-dropdown-menu shadow DOM.
            zoom = settings.locator('#defaultZoom select').or_(settings.get_by_role('combobox', name='Page zoom'))
            zoom = zoom.first
            zoom.select_option(label='200%')
            page.bring_to_front()
            page.wait_for_function(
                '(previous) => Math.abs(devicePixelRatio / previous - 2) < 0.05',
                arg=normal['device_pixel_ratio'],
                timeout=5000,
            )
            enlarged = inspect_layout(page)
            ratio = normal['width'] / enlarged['width']
            assert 1.95 <= ratio <= 2.05, (normal, enlarged)
            metrics = []
            for route in ('login', 'games', 'help'):
                open_page(page, f'th/{route}')
                layout = inspect_layout(page)
                metrics.append({'route': route, **layout})
                assert layout['scroll_width'] == layout['width'], metrics
            open_page(page, 'th/login')
            form = page.locator('.login-panel form')
            expect(form.locator('[type=submit]')).to_be_visible()
            form.scroll_into_view_if_needed()
            native = context.new_cdp_session(page)
            screenshot = native.send('Page.captureScreenshot', {'format': 'png'})
            (output / 'native-browser-zoom-200-login.png').write_bytes(base64.b64decode(screenshot['data']))
            return {'normal': normal, 'zoomed': metrics, 'width_ratio': ratio}
        finally:
            context.close()


def loaded_asset_hashes(page, context):
    entries = page.evaluate(r"""() => [...new Set([
        ...Array.from(document.querySelectorAll('script[src],link[rel=stylesheet]'), el => el.src || el.href),
        ...performance.getEntriesByType('resource').map(entry => entry.name)
    ])].filter(url => url.startsWith(location.origin + '/v4/assets/') && /\.(?:css|js)$/.test(url)).sort()""")
    records = []
    for url in entries:
        name = Path(urlsplit(url).path).name
        on_disk = DIST / 'assets' / name
        disk_hash = hashlib.sha256(on_disk.read_bytes()).hexdigest() if on_disk.is_file() else None
        response = context.request.get(url, max_redirects=0)
        served_hash = hashlib.sha256(response.body()).hexdigest() if response.ok else None
        records.append({'file': name, 'sha256_served': served_hash, 'sha256_dist': disk_hash})
    assert {Path(item['file']).suffix for item in records} == {'.css', '.js'}, records
    hashes_match = all(row['sha256_dist'] and row['sha256_served'] == row['sha256_dist'] for row in records)
    return {'pass': hashes_match, 'loaded_on_home': records}


def responsive_locales(page):
    results = []
    for code, lang, direction, script in (
        ('ar', 'ar', 'rtl', r'[\u0600-\u06ff]'),
        ('zh-hans', 'zh-Hans', 'ltr', r'[\u3400-\u9fff]'),
        ('zh-hant', 'zh-Hant', 'ltr', r'[\u3400-\u9fff]'),
        ('ja', 'ja', 'ltr', r'[\u3040-\u30ff]'),
        ('ko', 'ko', 'ltr', r'[\uac00-\ud7af]'),
    ):
        for size in ({'width': 360, 'height': 800}, DESKTOP):
            page.set_viewport_size(size)
            open_page(page, f'{code}/games', '.game-card-grid .visual-card')
            layout = inspect_layout(page)
            expect(page.locator('.translation-notice')).to_be_visible()
            passed = (
                layout['lang'] == lang and layout['dir'] == layout['computed_dir'] == direction
                and layout['width'] == layout['scroll_width'] and bool(re.search(script, layout['h1']))
            )
            results.append({'locale': code, 'pass': passed, **layout})
    return {'pass': all(result['pass'] for result in results), 'viewports': results}


def authenticated_samples(browser):
    results = []
    screens = {
        'customer': [('dashboard', '.customer-metrics'), ('profile', '.customer-main form')],
        'admin': [
            ('admin?section=products', '.business-admin-filters'),
            ('admin-market?tab=products', 'main input[pattern="[A-Z0-9][A-Z0-9_-]{1,39}"]'),
        ],
    }
    for role, routes in screens.items():
        with setup_context(browser.new_context(viewport=PHONE), 'dark') as context:
            login(context, role)
            page = context.new_page()
            for theme, size in (('dark', PHONE), ('light', DESKTOP)):
                page.set_viewport_size(size)
                if theme == 'light':
                    page.evaluate("localStorage.setItem('socialone-theme', 'light')")
                for route, selector in routes:
                    open_page(page, f'th/{route}', selector)
                    expect(page.locator('html')).to_have_attribute('data-theme', theme)
                    result = axe_run(page)
                    results.append({'role': role, 'route': route, 'theme': theme, **size, **result})
    return {'pass': all(not row['violations'] and not row['overflow'] for row in results), 'screens': results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--covers-only', action='store_true', help='Check only cover geometry and candidate identity.')
    options = parser.parse_args()
    run_id = datetime.now(UTC).strftime('%Y%m%dT%H%M%S%fZ')
    output = OUT / run_id
    output.mkdir(parents=True)
    results = {}

    def record(name, operation, *args):
        try:
            details = operation(*args)
            results[name] = {'pass': True, **details}
        except (AssertionError, Error) as failure:
            results[name] = {'pass': False, 'error': str(failure).encode('unicode_escape').decode('ascii')[:900]}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME)
        version = browser.version
        with setup_context(browser.new_context(viewport=PHONE)) as context:
            ready = context.request.get(f'{BASE}/api/v1/ready')
            assert ready.ok and ready.json().get('fixtures') is True, 'Expected isolated QA readiness marker'
            page = context.new_page()
            open_page(page, 'th/')
            record('candidate_assets', loaded_asset_hashes, page, context)
            if not options.covers_only:
                record('keyboard_navigation', keyboard_navigation, page, output)
                record('localized_form_validation', form_validation, page)
                record('game_details_dialog', check_dialog, page, 'games', '.game-card-grid .visual-card button')
                record('social_details_dialog', check_dialog, page, 'services', '.social-offer-footer button')
                record('reduced_motion', reduced_motion, page)
                record('responsive_locales', responsive_locales, page)
            record('mobile_placeholder_locales', mobile_placeholder_locales, page)
            record('shop_placeholder_geometry', shop_placeholder_geometry, page)

        for theme, locale, route, size in (
            ('light', 'th', 'games', PHONE), ('light', 'th', '', DESKTOP),
            ('dark', 'ar', 'games', PHONE), ('dark', 'ar', '', DESKTOP),
        ):
            with setup_context(browser.new_context(viewport=size), theme) as context:
                page = context.new_page()
                width = size['width']
                record(f'placeholder_{locale}_{route or "home"}_{width}', placeholder_evidence,
                       page, output, locale, route, width, theme)
        if not options.covers_only:
            record('authenticated_axe', authenticated_samples, browser)
        browser.close()
        if not options.covers_only:
            record('chrome_zoom_200', browser_zoom, pw, output)

    receipt = {
        'environment': BASE, 'fixture_marker': True, 'browser': f'Google Chrome {version}',
        'run_id': run_id, 'checks': results,
        'scope': 'Targeted browser keyboard and DOM evidence. Assistive technology and full WCAG conformance unverified.',
    }
    report = output / 'result.json'
    report.write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding='utf-8')
    failed = [name for name, result in results.items() if result['pass'] is False]
    unavailable = [name for name, result in results.items() if result['pass'] is None]
    print(json.dumps({'report': str(report), 'checks': len(results), 'failed': failed, 'unavailable': unavailable}))
    raise SystemExit(bool(failed))


if __name__ == '__main__':
    main()
