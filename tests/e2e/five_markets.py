"""Guarded Chrome journeys for all five markets on the isolated 18015 rehearsal only."""
import json
import os
import re
import secrets
import sys
import traceback
from contextlib import ExitStack
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

import httpx
from app.database.connection import build_engine
from app.publication import EXERCISES, exercise_game_code, exercise_shop_sku
from app.qa_game_media import PREFIX as MEDIA_PREFIX
from app.qa_game_media import media_path
from playwright.sync_api import expect, sync_playwright
from qa_shop_view import SHOP_DESCRIPTION, SHOP_NAME, capture_shop_views
from sqlalchemy import text

import server
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

ROOT = Path(__file__).resolve().parents[2]
API = '/api/v1/'
CA = 'market/game-accounts'
MARKETS = ['games', 'services', 'game-accounts', 'offers/gear', 'offers/membership']


# Exercise-only records have separate hosts, identifiers and expiry callbacks.
DEMO_OFFERS = {
    'gear': [
        ('หูฟังเกมมิ่ง Pulse Air', 'ไมค์ถอดได้ เชื่อมต่อไร้สาย เหมาะสำหรับเล่นเกมบนพีซี', 159000),
        ('หูฟังเกมมิ่ง Pulse Mini', 'หูฟังครอบหูน้ำหนักเบา พร้อมปุ่มปรับเสียงที่สาย', 99000),
    ],
    'membership': [
        ('สมาชิก Soundwave รายเดือน', 'ฟังเพลงแบบไม่มีโฆษณาสำหรับผู้ใช้หนึ่งคน', 12900),
        ('สมาชิก Soundwave Duo', 'แพ็กเกจฟังเพลงสำหรับสองบัญชีในครัวเรือนเดียวกัน', 19900),
        ('สมาชิก Soundwave รายปี', 'แพ็กเกจฟังเพลงหนึ่งปีสำหรับหนึ่งบัญชี', 129000),
    ],
}


def balances(engine):
    with engine.connect() as db:
        return tuple(db.exec_driver_sql("""
            SELECT (SELECT count(*) FROM orders), (SELECT count(*) FROM game_orders),
                   (SELECT count(*) FROM shop_orders), (SELECT count(*) FROM ledger),
                   (SELECT sum(balance) FROM users),
                   (SELECT count(*) FROM users u WHERE balance<>coalesce(
                       (SELECT sum(amount) FROM ledger l WHERE l.user_id=u.id),0)),
                   (SELECT count(*) FROM financial_differences)
        """).one())


def call(client, route, body, status=200):
    response = client.post(API + route, json=body)
    if response.status_code != status or response.headers.get('X-SocialOne-Fixtures') != '1':
        raise AssertionError((route, response.status_code))
    return response.json()


def seed(engine, suffix, password, game_code, shop_sku):
    with engine.begin() as db:
        actors = {}
        for name in ['editor', 'publisher', 'buyer']:
            email = f'qa-{name}-{suffix}@example.test'
            role = 'customer' if name == 'buyer' else 'admin'
            actor = db.scalar(text("""INSERT INTO users(email,name,password,role)
                VALUES(:email,:name,:password,:role) RETURNING id"""),
                {'email': email, 'name': 'QA ' + name, 'password': server.password_hash(password), 'role': role})
            actors[name] = (email, actor)
        game = db.scalar(text("""INSERT INTO game_products(provider_id,source,code,name,description,kind,available,category)
            VALUES('24term','live',:code,'Nova Arena · ตัวอย่าง','สนามแข่งขันแบบทีมสำหรับทดสอบใน QA เท่านั้น','game',1,'QA') RETURNING id"""),
            {'code': game_code})
        for n in [1, 2]:
            db.execute(text("""INSERT INTO game_packages(game_id,external_id,name,cost,retail,available,published)
                VALUES(:game,:code,:name,'1.00',:price,1,1)"""),
                {'game': game, 'code': f'QA-{suffix}-{n}', 'name': f'แพ็ก {n * 60} คริสตัล · ตัวอย่าง', 'price': n * 1500})
        db.execute(text("""INSERT INTO shop_products(sku,name,game,category,description,platform,region,
            warranty,resale_record,price,cost,state,featured,content_origin,publication_verified)
            VALUES(:sku,:name,'Nova Arena','license',:description,'PC','TH','รายละเอียดตัวอย่างใน QA',
            'Synthetic QA browse fixture',17900,0,'draft',false,'test',false)"""),
            {'sku': shop_sku, 'name': SHOP_NAME, 'description': SHOP_DESCRIPTION})
        external = []
        examples = [
            ('Facebook', 'ตรวจหน้าเพจ', 'ทบทวนรายละเอียดธุรกิจและเวลาเปิดร้าน'),
            ('YouTube', 'ออกแบบปกช่อง', 'วางกรอบภาพปกสำหรับมือถือและเดสก์ท็อป'),
            ('Instagram', 'จัดชุดสีโปรไฟล์', 'แนะนำโทนสีและลำดับภาพ'),
            ('TikTok', 'วางแผนคลิปสั้น', 'กำหนดหัวข้อและโครงเรื่องสำหรับวิดีโอ'),
            ('LINE', 'ออกแบบเมนูร้านค้า', 'จัดหมวดข้อมูลสำหรับเมนูแชต'),
            ('Discord', 'จัดหมวดห้องสนทนา', 'ออกแบบชื่อห้องและหมวดชุมชน'),
            ('Twitch', 'ออกแบบฉากสตรีม', 'เตรียมเลย์เอาต์หน้าจอถ่ายทอดสด'),
            ('X', 'ทบทวนคำแนะนำตัว', 'ปรับข้อความแนะนำช่องให้กระชับ'),
        ]
        for index, (platform, title, description) in enumerate(examples):
            ref = str(uuid4().int % 10**15 + 1)
            external.append(ref)
            payload = {'service': ref, 'type': 'Default', 'currency': 'THB', 'rate_unit': '1', 'rate': '20', 'min': '1', 'max': '10'}
            details = {'id': ref, 'name': title, 'platform': platform, 'payload': json.dumps(payload),
                           'description': 'ตัวอย่างใน QA · ' + description, 'price': 2500 + 500 * index,
                           'owner': actors['publisher'][1]}
            db.execute(text("""INSERT INTO provider_drafts(external_id,name,category,payload)
                VALUES(:id,:name,:platform,:payload)"""), details)
            db.execute(text("""INSERT INTO social_catalog(external_id,state,name,platform,category,description,
                price,rate_unit,policy_url,review_note,reviewer,reviewed_at,is_fixture)
                VALUES(:id,'Published',:name,:platform,'Consulting',:description,:price,1,
                'https://policy.qa.example/rehearsal','Synthetic local review',:owner,now(),true)"""), details)
        return actors, game, external


def withdraw(engine, actors, game, external, shop_sku):
    with engine.begin() as db:
        db.execute(text("UPDATE shop_products SET state='archived',updated=now() "
                        "WHERE sku=:sku AND state='draft' AND content_origin='test' AND NOT publication_verified"),
                   {'sku': shop_sku})
        db.execute(text("UPDATE game_products SET available=0 WHERE id=:id AND code LIKE 'QA-%'"), {'id': game})
        db.execute(text("UPDATE social_catalog SET state='Disabled' WHERE external_id=ANY(:id) AND is_fixture"), {'id': external})
        db.execute(text("UPDATE provider_drafts SET available=0 WHERE external_id=ANY(:id)"), {'id': external})
        db.execute(text("UPDATE users SET suspended=1 WHERE id=ANY(:ids)"), {'ids': [v[1] for v in actors.values()]})
        db.execute(text("DELETE FROM sessions WHERE user_id=ANY(:ids)"), {'ids': [v[1] for v in actors.values()]})


def publish(stack, editor, publisher, game, suffix):
    stamp = datetime.now(UTC).isoformat()
    listing = {'game_id': game, 'title': 'Nova Arena ระดับ Platinum · ตัวอย่าง', 'description': 'เลเวล 80 มีสกิน 20 ชุด ข้อมูลสำหรับทดสอบเท่านั้น', 'price_minor': 250000,
                   'currency': 'THB', 'rank': 'Platinum', 'level': 80, 'skin_count': 20, 'seller_contact_kind': 'line',
                   'seller_contact_url': f'https://line.me:443/qa-{suffix}', 'seller_contact_consent_reference': 'QA consent',
                   'seller_contact_consent_at': stamp, 'ownership_evidence_reference': 'QA only', 'ownership_verified_at': stamp,
                   'game_policy_evidence_reference': 'QA only', 'game_policy_verified_at': stamp}

    def reviewed(prefix, kind, body):
        path = f'{prefix}/staff/{kind}'
        entry = call(editor, path, body)['id']
        item = f'{path}/{entry}'
        revoke = 'revoke-contact-consent' if kind == 'listings' else 'archive'
        stack.callback(call, editor, item + '/' + revoke, {})
        review = call(editor, item + '/review', {})['id']
        decision = f'{prefix}/staff/reviews/{review}/decision'
        call(editor, decision, {'decision': 'approve'}, 403)
        assert call(publisher, decision, {'decision': 'approve'})['state'] == 'published'
        return entry

    listing_id = reviewed(CA, 'listings', listing)
    for market in ['gear', 'membership']:
        for index in range(1, len(DEMO_OFFERS[market]) + 1):
            sku = f'{market}-{index}-{suffix}'
            title, description, price = DEMO_OFFERS[market][index - 1]
            payload = {'type': market, 'provider_name': 'ศูนย์รวมดีลตัวอย่าง', 'provider_product_id': sku,
                           'title': title, 'category': 'หูฟัง' if market == 'gear' else 'ฟังเพลง',
                           'brand': 'Pulse' if market == 'gear' else 'Soundwave', 'merchant': 'ร้านตัวอย่าง',
                           'description': description, 'price_minor': price,
                           'currency': 'THB', 'region': 'TH', 'platforms': ['PC'], 'source_name': 'แค็ตตาล็อกตัวอย่างใน QA',
                           'source_url': 'https://source.qa.example/' + sku,
                           'destination_url': 'https://go.qa.example/' + sku,
                           'last_updated': (datetime.fromisoformat(stamp) - timedelta(days=14 * (index - 1))).isoformat()}
            if market == 'membership':
                annual = index == 3
                payload.update(subscription_period='รายปี' if annual else 'รายเดือน',
                               features=['ฟังเพลงออฟไลน์'] if annual else ['ฟังเพลงออนไลน์'],
                               renewal_terms='แจ้งเตือนก่อนครบปี' if annual else 'ต่ออายุด้วยตนเอง',
                               cancellation_info='ยกเลิกได้ตลอดเวลา')
            else:
                payload.update(specifications={'การเชื่อมต่อ': 'ไร้สาย' if index == 1 else 'มีสาย'})
            reviewed('affiliate', 'offers', payload)
    return listing_id


def exercise(page, width, folder, report, listing, actors, password, suffix):
    base = ORIGIN + '/v4/th/'
    loc = page.locator

    def visit(path):
        report['stage'] = f'{width}/{path}'
        response = page.goto(base + path)
        assert response.status == 200
        response = page.reload()
        assert response.status == 200

    def capture(name):
        page.evaluate("document.fonts.ready")
        page.evaluate("window.scrollTo(0,0)")
        overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        target = f"{width}-{name.replace('/', '-')}.png"
        page.screenshot(path=folder / target, full_page=True, animations='disabled')
        report['views'][target] = {'overflow': overflow, 'reload': 200}
        assert overflow <= 1
        return target

    def exercise_mobile_affiliate_toolbar(path, items):
        controls = loc('.affiliate-controls')
        search = controls.get_by_role('searchbox')
        toggle = controls.locator('.affiliate-filter-toggle')
        sheet = loc('.affiliate-filter-sheet[role=dialog]')
        expect(search).to_be_visible()
        expect(search).to_have_value('')
        expect(toggle).to_have_attribute('aria-expanded', 'false')
        page.evaluate('document.fonts.ready')

        # Measure the first viewport before a locator action can scroll either control into view.
        layout = controls.evaluate("""toolbar => {
            const bottomBar = document.querySelector('.mobile-market-dock')
            const inspect = (selector) => {
                const target = toolbar.querySelector(selector)
                const {left, top, right, bottom, width, height} = target.getBoundingClientRect()
                const x = left + width / 2
                const y = top + height / 2
                return {left, top, right, bottom, x, y, hit: target.contains(document.elementFromPoint(x, y))}
            }
            return {
                viewport: [innerWidth, innerHeight], scroll_y: scrollY,
                bottom_bar_top: bottomBar.getBoundingClientRect().top,
                bottom_bar_fixed: getComputedStyle(bottomBar).position === 'fixed',
                search: inspect('input[type=search]'), filter: inspect('.affiliate-filter-toggle'),
            }
        }""")
        report.setdefault('mobile_affiliate_toolbar', {})[path] = layout
        screenshot = f"{width}-{path.replace('/', '-')}-viewport.png"
        page.screenshot(path=folder / screenshot, full_page=False, animations='disabled')
        layout['viewport_screenshot'] = screenshot
        assert layout['scroll_y'] == 0
        assert layout['bottom_bar_fixed'] and 0 < layout['bottom_bar_top'] < layout['viewport'][1]
        for name in ('search', 'filter'):
            target = layout[name]
            assert target['hit'], f'Mobile Affiliate {name} center is obscured'
            assert 0 <= target['top'] < target['bottom'] <= layout['bottom_bar_top']
            assert 0 <= target['left'] < target['right'] <= layout['viewport'][0]

        page.mouse.click(layout['filter']['x'], layout['filter']['y'])
        expect(sheet).to_be_visible()
        expect(sheet).to_have_attribute('aria-modal', 'true')
        expect(sheet.locator(':focus')).to_have_count(1)
        sheet_screenshot = f"{width}-{path.replace('/', '-')}-filter-viewport.png"
        page.screenshot(path=folder / sheet_screenshot, full_page=False, animations='disabled')
        layout['filter_screenshot'] = sheet_screenshot
        page.keyboard.press('Escape')
        expect(sheet).to_be_hidden()
        expect(toggle).to_be_focused()
        expect(toggle).to_have_attribute('aria-expanded', 'false')
        layout['filter_pointer_open_escape_focus_return'] = True

        page.mouse.click(layout['search']['x'], layout['search']['y'])
        expect(search).to_be_focused()
        market = path.split('/')[-1]
        if market == 'membership':
            # Match the monthly Duo plan by its terms and exclude the annual option.
            page.keyboard.insert_text('รายเดือน')
            expect(search).to_have_value('รายเดือน')
            expect(items).to_have_count(2)
            page.keyboard.press('Control+A')
            page.keyboard.press('Backspace')
        title = DEMO_OFFERS[market][1 if market == 'membership' else 0][0]
        page.keyboard.insert_text(title)
        expect(items).to_have_count(1)
        expect(items.get_by_role('heading', name=title, exact=True)).to_be_visible()
        page.keyboard.press('Control+A')
        page.keyboard.press('Backspace')
        expect(search).to_have_value('')
        expect(items).to_have_count(len(DEMO_OFFERS[market]))
        page.keyboard.press('Tab')
        expect(toggle).to_be_focused()
        layout['search_pointer_focus_filter_and_tab'] = True

    def exercise_collection(market):
        path = f'offers/{market}'
        visit(path)
        report['stage'] = f'{width}/collection/{market}'
        endpoint = ORIGIN + API + 'affiliate/collection'
        collection = loc('.affiliate-collection')
        favorites = collection.get_by_role('button', name='รายการโปรด', exact=True)
        recent = collection.get_by_role('button', name='ดูล่าสุด', exact=True)
        clear = collection.get_by_role('button', name='ล้างประวัติการดู', exact=True)
        title = DEMO_OFFERS[market][0][0]
        cards = loc('.affiliate-card')
        card = cards.filter(has=page.get_by_role('heading', name=title, exact=True))
        expect(card).to_contain_text('ศูนย์รวมดีลตัวอย่าง')
        favorite = card.get_by_role('button', name=f'บันทึกเป็นรายการโปรด · {title}', exact=True)
        alert = card.get_by_role('button', name=f'ติดตามการแจ้งเตือน · {title}', exact=True)
        related = card.locator('.affiliate-related')
        summary = related.locator('summary')

        def tab_to(control):
            expect(control).to_be_visible()
            for _ in range(100):
                if control.evaluate("element => element.matches(':focus-visible') && element === document.activeElement"):
                    # A fixed mobile bar can cover an otherwise focused button. Test
                    # the point in the real viewport before pressing the next key.
                    page.wait_for_function("""element => {
                        const b = element.getBoundingClientRect()
                        return element.contains(document.elementFromPoint(b.x + b.width/2, b.y + b.height/2))
                    }""", arg=control.element_handle(), timeout=2500)
                    return
                page.keyboard.press('Tab')
            raise AssertionError('Collection control is unreachable with a visible keyboard focus state')

        def update(control, action, key='Enter'):
            tab_to(control)
            with page.expect_response(lambda r: r.url == endpoint and r.request.method == 'POST') as result:
                page.keyboard.press(key)
            response = result.value
            assert response.status == 200 and response.headers.get('x-socialone-fixtures') == '1'
            command = response.request.post_data_json
            assert (command['type'], command['action']) == (market, action)
            body = response.json()
            projected = body.pop('offers')
            ids = set(body['favorite_ids']) | set(body['recent_ids'])
            assert {item['id'] for item in projected} == ids
            assert all(item['type'] == market and 'submitted_by' not in item
                       and 'image_rights_note' not in item and 'user_id' not in item for item in projected)
            return body

        expect(favorite).to_have_attribute('aria-pressed', 'false')
        expect(alert).to_have_count(0)
        saved = update(favorite, 'save')
        [offer_id] = saved['favorite_ids']
        expect(favorite).to_have_attribute('aria-pressed', 'true')
        expect(favorite).to_be_focused()
        expect(alert).to_have_attribute('aria-pressed', 'false')
        assert update(alert, 'subscribe', 'Space')['alert_ids'] == [offer_id]
        expect(alert).to_have_attribute('aria-pressed', 'true')
        expect(alert).to_be_focused()
        expect(summary).to_have_accessible_name(f'ข้อเสนอที่เกี่ยวข้อง · {title}')
        expect(related).to_have_js_property('open', False)
        assert update(summary, 'view')['recent_ids'] == [offer_id]
        expect(related).to_have_js_property('open', True)
        expect(summary).to_be_focused()
        expect(related.get_by_role('link', name=DEMO_OFFERS[market][1][0], exact=True)).to_be_visible()
        screenshot = capture(path + '-collection')

        assert page.reload().status == 200
        expect(favorite).to_have_attribute('aria-pressed', 'true')
        expect(alert).to_have_attribute('aria-pressed', 'true')
        tab_to(recent)
        page.keyboard.press('Enter')
        expect(recent).to_have_attribute('aria-pressed', 'true')
        expect(recent).to_be_focused()
        expect(cards).to_have_count(1)
        expect(card).to_be_visible()
        cleared = update(clear, 'clear', 'Space')
        assert cleared == {'favorite_ids': [offer_id], 'alert_ids': [offer_id], 'recent_ids': []}
        expect(cards).to_have_count(0)
        expect(loc('.affiliate-empty')).to_contain_text('ยังไม่มีข้อเสนอที่ดูล่าสุด')
        expect(clear).to_have_attribute('aria-disabled', 'true')
        expect(clear).to_be_focused()

        tab_to(favorites)
        page.keyboard.press('Enter')
        expect(favorites).to_have_attribute('aria-pressed', 'true')
        expect(favorites).to_be_focused()
        expect(cards).to_have_count(1)
        assert update(favorite, 'unsave') == {'favorite_ids': [], 'alert_ids': [], 'recent_ids': []}
        expect(cards).to_have_count(0)
        expect(loc('.affiliate-empty')).to_contain_text('ยังไม่มีข้อเสนอในรายการโปรด')
        expect(loc('.affiliate-results-heading h2').first).to_be_focused()
        report.setdefault('collection', {}).setdefault(width, {})[market] = {
            'keyboard': ['Tab', 'Enter', 'Space'],
            'persisted_after_reload': ['favorite', 'alert_subscription', 'recent_view'],
            'related_offer_visible': True,
            'focus_centers_unobstructed': True,
            'cleared': ['recent_view', 'favorite', 'alert_subscription'],
            'focus_after_clear': 'clear history button',
            'focus_after_unsave': 'results heading',
            'overflow': report['views'][screenshot]['overflow'],
            'screenshot': screenshot,
        }

    visit('')
    cards = loc('.homepage-market-navigation .market-nav-card')
    expect(cards).to_have_count(5)
    dims = cards.evaluate_all("els=>els.map(e=>[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight])")
    assert len({v[1] for v in dims}) == (1 if width >= 1000 else 2)
    assert sum(v[1] == dims[0][1] for v in dims) == (5 if width >= 1000 else 3)
    assert max(d[2] for d in dims) - min(d[2] for d in dims) <= 1
    assert max(d[3] for d in dims) - min(d[3] for d in dims) <= 1
    assert {c.get_attribute('href').rstrip('/') for c in cards.all()} == {'/v4/th/'+p for p in MARKETS}
    report['cards'][width] = dims
    capture('home')
    for market in MARKETS:
        visit(market)
        if width == 390:
            # The current shared header owns the fixed mobile market dock.
            # The older app-level quick-links nav remains intentionally hidden.
            expect(loc('.mobile-market-dock a.market-nav-card[aria-current]')).to_be_visible()
            expect(loc('.mobile-market-dock a.market-nav-card')).to_have_count(5)
        assert not loc('.breadcrumbs a[href$="/offers"]').count()
        if market == 'games':
            button = loc('button').filter(has_text='Nova Arena · ตัวอย่าง').first
            button.click()
            expect(loc('body')).not_to_contain_text('Synthetic financial game')
            packs = loc('.topup-package')
            expect(packs).to_have_count(2)
            steps = loc('.topup-steps li')
            expect(steps).to_have_count(3)
            report.setdefault('topup_steps', {})[width] = steps.all_inner_texts()
            packs.last.click()
            expect(packs.last.locator('input')).to_be_checked()
            cta = loc('.topup-selection footer a').first
            colors = cta.evaluate("e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]")
            assert colors[0] != colors[1] and colors[0] == 'rgb(255, 255, 255)'
            capture(market)
        elif market == 'services':
            expect(loc('.social-offer')).to_have_count(8)
            capture(market)
            loc('.social-search input').fill('ตรวจหน้าเพจ')
            expect(loc('.social-offer')).to_have_count(1)
            detail = loc('.social-offer-footer button').first
            expect(detail).to_be_visible()
            detail.evaluate("element => element.scrollIntoView({block: 'center', behavior: 'instant'})")
            if width == 390:
                report['social_detail_pointer_target'] = detail.evaluate("""button => {
                  const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
                  const hit = document.elementFromPoint(x, y);
                  return {rect: {left:r.left,top:r.top,right:r.right,bottom:r.bottom}, viewport:[innerWidth,innerHeight],
                    x,y,hit: !!hit && button.contains(hit), hitTag:hit?.tagName, hitClass:hit?.getAttribute('class'),
                    dockTop:document.querySelector('.mobile-market-dock')?.getBoundingClientRect().top};
                }""")
                page.evaluate("""() => {
                  window.__socialDetailPointerEvents = [];
                  for (const type of ['pointerdown','pointerup','pointercancel','mousedown','mouseup','click']) window.addEventListener(type, event => {
                    const target = event.target instanceof Element ? event.target : null;
                    window.__socialDetailPointerEvents.push({type, target: target?.tagName ?? String(event.target),
                      className: target?.getAttribute('class'), closest: target?.closest('.social-detail-button') !== null,
                      trusted: event.isTrusted, x: event.clientX, y: event.clientY, scrollY});
                  }, true);
                }""")
            if width == 390:
                target = report['social_detail_pointer_target']
                page.mouse.click(target['x'], target['y'])
            else:
                detail.click()
            if width == 390:
                report['social_detail_dialog_state'] = page.evaluate("""() => ({
                  dialogs: [...document.querySelectorAll('[role=dialog]')].map(x => ({hidden: x.getAttribute('aria-hidden'), state: x.getAttribute('data-state')})),
                  facts: [...document.querySelectorAll('.social-facts')].map(x => ({visible: !!(x.offsetWidth || x.offsetHeight || x.getClientRects().length), parent: x.parentElement?.outerHTML.slice(0, 240)})),
                  active: document.activeElement instanceof HTMLButtonElement ? {
                    html: document.activeElement.outerHTML,
                    disabled: document.activeElement.disabled,
                    ariaLabel: document.activeElement.getAttribute('aria-label'),
                    ariaHasPopup: document.activeElement.getAttribute('aria-haspopup'),
                  } : document.activeElement?.outerHTML,
                  pointerEvents: window.__socialDetailPointerEvents,
                  pageState: {scrollY, visualOffsetTop:visualViewport?.offsetTop, visualOffsetLeft:visualViewport?.offsetLeft,
                    visualScale:visualViewport?.scale},
                  vueState: (() => {
                    let node = document.activeElement;
                    while (node) {
                      const component = node.__vueParentComponent;
                      if (component?.type?.name === 'SocialCatalog') return {open: component.setupState.open, picked: component.setupState.picked?.value?.name};
                      node = node.parentElement;
                    }
                    return null;
                  })(),
                })""")
            expect(loc('.social-facts')).to_be_visible()
            page.keyboard.press('Escape')
            expect(loc('.social-facts')).to_be_hidden()
            filters = loc('.filter-launcher:visible')
            if width == 390 and filters.count():
                filters.press('Enter')
                expect(loc('.filter-sheet[role=dialog]')).to_be_visible()
                loc('.filter-sheet .social-reset').press('Enter')
                expect(loc('.filter-sheet')).to_be_hidden()
                page.wait_for_function("document.activeElement.matches('.filter-launcher, .social-search input')")
            else:
                loc('.social-reset').press('Enter')
                expect(loc('.social-search input')).to_be_focused()
            expect(loc('.social-search input')).to_have_value('')
        elif market == 'game-accounts':
            card = loc('.game-account-card').filter(has_text='Nova Arena ระดับ Platinum · ตัวอย่าง').first
            expect(card).to_be_visible()
            expect(loc('body')).not_to_contain_text('Synthetic financial game')
            rail = loc('#game-accounts-game-options')
            games = rail.locator('button:enabled')
            expect(games.first).to_be_visible()
            assert games.count() >= 2
            games.first.press('ArrowRight')
            expect(games.nth(1)).to_be_focused()
            page.keyboard.press('End')
            expect(games.last).to_be_focused()
            page.keyboard.press('Home')
            expect(games.first).to_be_focused()
            assert rail.evaluate('e => new Set(Array.from(e.children, c => c.offsetTop)).size === 1')
            report.setdefault('account_game_rail', {})[width] = {
                'single_row': True, 'count': games.count(), 'keyboard': ['ArrowRight', 'End', 'Home']}
            if width < 600:
                loc('.game-accounts-mobile-filter-trigger').click()
            loc('.game-accounts-filters:visible input[type=number]').nth(2).fill('0')
            with page.expect_response(lambda r: '/game-accounts/listings?' in r.url and 'min_level=0' in r.url) as res:
                loc('.game-accounts-apply:visible').click()
            assert res.value.status == 200
            expect(card).to_be_visible()
            capture(market)
            card.locator('.game-account-details').click()
            page.wait_for_url('**/*listing=' + str(listing) + '*')
            contact = loc('.game-account-detail .game-account-contact')
            expect(contact).to_be_visible()
            assert contact.get_attribute('href').startswith('https://line.me')
            assert 'noopener' in contact.get_attribute('rel')
            page.keyboard.press('Escape')
        else:
            items = loc('.affiliate-card').filter(has_text='ศูนย์รวมดีลตัวอย่าง')
            family = market.split('/')[-1]
            expect(items).to_have_count(len(DEMO_OFFERS[family]))
            toggle = loc('.affiliate-filter-toggle')
            if width == 390:
                exercise_mobile_affiliate_toolbar(market, items)
                expect(toggle).to_have_attribute('aria-expanded', 'false')
                expect(loc('.affiliate-filter-panel select').first).to_be_hidden()
                toggle.press('Enter')
                field = loc('.affiliate-filter-sheet[role=dialog] select').first
                expect(field).to_be_visible()
                field.select_option(index=1)
                field.press('Escape')
                expect(toggle).to_be_focused()
                expect(toggle).to_have_attribute('aria-expanded', 'false')
                expect(toggle.locator('small')).to_be_visible()
                expect(items).to_have_count(len(DEMO_OFFERS[family]))
            else:
                expect(toggle).to_be_hidden()
                expect(loc('.affiliate-filter-panel select').first).to_be_visible()
            if width == 390:
                toggle.click()
            panel = loc('.affiliate-filter-sheet[role=dialog]' if width == 390 else '.affiliate-filter-panel')
            cutoff = (datetime.now(UTC) - timedelta(days=7)).date().isoformat()
            since = panel.locator('[data-affiliate-filter="updated-after"]')
            before = panel.locator('[data-affiliate-filter="updated-before"]')
            since.fill(cutoff)
            expect(items).to_have_count(1)
            expect(items.locator('h2')).to_have_text(DEMO_OFFERS[family][0][0])
            since.fill('')
            before.fill(cutoff)
            expect(items).to_have_count(len(DEMO_OFFERS[family]) - 1)
            expect(items.filter(has_text=DEMO_OFFERS[family][0][0])).to_have_count(0)
            before.fill('')
            expect(items).to_have_count(len(DEMO_OFFERS[family]))
            comparison = report.setdefault('offer_comparison', {}).setdefault(width, {})
            comparison[family + '_date_counts'] = [1, len(DEMO_OFFERS[family]) - 1]
            if family == 'gear':
                panel.locator('select').filter(has=loc('option[value="การเชื่อมต่อ"]')).select_option('การเชื่อมต่อ')
                connection = panel.locator('select').filter(has=loc('option[value="ไร้สาย"]'))
                for index, kind in enumerate(('ไร้สาย', 'มีสาย')):
                    connection.select_option(kind)
                    expect(items).to_have_count(1)
                    expect(items.locator('h2')).to_have_text(DEMO_OFFERS['gear'][index][0])
                panel.locator('.affiliate-clear').click()
                expect(items).to_have_count(2)
                comparison['connectivity'] = ['wireless', 'wired']
            if width == 390:
                panel.locator('.affiliate-filter-results').click()
                expect(panel).to_be_hidden()
            capture(market)
            for row in items.all():
                outbound = row.locator('.affiliate-outbound')
                assert {'sponsored', 'noopener'} <= set(outbound.get_attribute('rel').split())
                assert outbound.get_attribute('href').startswith('https://go.qa.example/')
                row.locator('button[aria-pressed]').click()
            table = loc('.affiliate-comparison-table')
            expect(table).to_be_visible()
            expect(table.locator('thead th')).to_have_count(len(DEMO_OFFERS[family]) + 1)
            if family == 'membership':
                headings = table.locator('thead th').all_text_contents()
                for i, period, price, benefit, renewal in [
                    (0, 'รายเดือน', '129.00', 'ฟังเพลงออนไลน์', 'ต่ออายุด้วยตนเอง'),
                    (2, 'รายปี', '1,290.00', 'ฟังเพลงออฟไลน์', 'แจ้งเตือนก่อนครบปี'),
                ]:
                    column, = [n for n, title in enumerate(headings, 1) if DEMO_OFFERS[family][i][0] in title]
                    cells = table.locator(f'tbody td:nth-child({column})').all_text_contents()
                    assert {'ศูนย์รวมดีลตัวอย่าง', 'Soundwave', 'THB', period, benefit, renewal} <= set(cells)
                    assert any(price in cell for cell in cells)
                report['offer_comparison'][width]['membership'] = ['monthly', 'annual', 'THB', 'features', 'renewal']
            capture(market + '-compare')
    for actor, dest in [('buyer', 'dashboard'), ('editor', 'admin')]:
        page.context.clear_cookies()
        visit('login')
        report['stage'] = f'{width}/{dest}'
        loc('.login-panel input[type=email]').fill(actors[actor][0])
        loc('.login-panel input[type=password]').fill(password)
        loc('.login-panel button[type=submit]').click()
        page.wait_for_url(base + dest)
        if actor == 'buyer':
            expect(loc('.customer-dashboard')).to_be_visible()
            denied = page.request.get(ORIGIN + API + 'affiliate/staff/offers')
            assert denied.status == 403
            report['customer_staff_denied'] = denied.status
        else:
            visit('admin/affiliate')
            expect(loc('.affiliate-admin')).to_be_visible()
            panel = loc('.source-panel')
            with page.expect_response(lambda response: '/affiliate/staff/sources' in response.url) as sources:
                panel.locator('button').first.click()
            assert sources.value.status == 200
            assert {'networks', 'partners', 'feeds', 'runs'} <= set(sources.value.json())
            expect(panel.locator('[role=group] button')).to_have_count(3)
            report.setdefault('source_panel', {})[width] = sources.value.status
            loc('#offer-search').fill(suffix)
            total_offers = sum(len(offers) for offers in DEMO_OFFERS.values())
            expect(loc('.offer-stats [data-stat=published]')).to_have_text(str(total_offers))
            for market in ('gear', 'membership'):
                expect(loc(f'.offer-stats [data-stat={market}]')).to_have_text(str(len(DEMO_OFFERS[market])))
            expect(loc('.offer-stats [data-stat=allowed]')).to_have_text(str(total_offers))
            expect(loc('.offer-row')).to_have_count(total_offers)
            expect(loc('.affiliate-admin .section-title [role=status]')).to_contain_text('รายการ')
        capture(dest)
        if actor == 'buyer':
            for market in ('gear', 'membership'):
                exercise_collection(market)
        if actor == 'editor':
            report['stage'] = f'{width}/affiliate-network'
            name = f'Soundwave Studio {suffix}-{width}'
            panel.locator('.source-controls').filter(has=panel.page.locator('input[type=search]')).locator('button').press('Enter')
            entry = panel.locator('form input[name=name]')
            expect(entry).to_be_focused()
            entry.fill(name)
            expect(panel.locator('form input[name=enabled]')).not_to_be_checked()
            with page.expect_response(lambda r: r.url.endswith('/affiliate/staff/networks')) as created:
                panel.locator('form button[type=submit]').press('Enter')
            assert created.value.status == 200 and not created.value.json()['enabled']
            panel.locator('input[type=search]').fill(name)
            expect(panel.locator('.source-list strong').filter(has_text=name)).to_be_visible()
            edit = panel.locator('.source-list li').filter(has_text=name).locator('button').first
            edit.press('Enter')
            expect(entry).to_be_focused()
            panel.locator('form button[type=button]').press('Enter')
            expect(edit).to_be_focused()
            report['stage'] = f'{width}/coupon'
            visit('admin')
            if width == 390:
                loc('.business-admin-picker select:visible').select_option('promotions')
            else:
                loc('.business-admin-nav button:visible').filter(has_text='โปรโมชัน').press('Enter')
            loc('.business-admin-panel .section-heading button').filter(has_text='สร้างรายการ').press('Enter')
            form = loc('.admin-record form').first
            code = f'REVIEW-{suffix.upper()}-{width}'
            form.locator('input').first.fill(code)
            form.locator('input[max="50"]').fill('12')
            form.locator('[name=total]').fill('5')
            form.locator('[name=perBuyer]').fill('1')
            form.locator('[name=minimum]').fill('75.25')
            form.locator('input[type=checkbox]').uncheck()
            # Only approve this run's disabled coupon on the isolated QA origin.
            assert ORIGIN == 'http://127.0.0.1:18015' and page.url.startswith(ORIGIN + '/')
            prompt = f'Promotion {code}: 12% discount, disabled. Confirm this financial change?'
            confirmation = []

            def handle_coupon_dialog(dialog, prompt=prompt, confirmation=confirmation):
                matched = dialog.type == 'confirm' and dialog.message == prompt
                confirmation.append(matched)
                if matched:
                    dialog.accept()
                else:
                    dialog.dismiss()

            page.once('dialog', handle_coupon_dialog)
            with page.expect_response(lambda r: r.url == ORIGIN + API + 'admin-center/promotions') as coupon:
                form.locator('button.primary').press('Enter')
            assert confirmation == [True] and coupon.value.status == 200
            assert coupon.value.request.post_data_json['confirmed'] is True
            report.setdefault('coupon_confirmation', {})[width] = {'matched': True, 'verified_disabled': True}
            saved = coupon.value.json()
            assert (saved['code'], saved['active'], saved['usage_limit'], saved['per_customer_limit'],
                    saved['minimum_subtotal']) == (code, 0, 5, 1, 7525)
            expect(loc('.business-admin-panel .section-heading h2').first).to_be_focused()
            report.setdefault('keyboard_focus', {})[width] = {'coupon_saved': True, 'source_cancel': True}
            report.setdefault('disabled_qa_records', {})[width] = {'network': True, 'coupon': True}
            if os.getenv('QA_CHECK_CUSTOMER_ACTIONS') == '1':
                from qa_report_export import verify_export
                verify_export(page, report, width)


def qa_resources(report):
    """Optionally exercise a frozen V4 client without replacing a shared QA server or changing its API."""
    build = os.environ.get('QA_BROWSER_CLIENT')
    files = {}
    if build:
        root = (Path(__file__).resolve().parents[2] / 'reports/private').resolve()
        base = (root / build).resolve()
        if base.parent != root:
            raise RuntimeError('Expected a local QA candidate directory')
        manifest = json.loads((base / 'web-image.json').read_text(encoding='utf8'))['nginx']
        client = (base / 'served-client').resolve()
        if client.parent != base:
            raise RuntimeError('Unexpected static asset root')
        for name, expected in manifest['payload'].items():
            if not name.startswith('dist/'):
                continue
            target = (client / name[5:]).resolve()
            if not target.is_relative_to(client):
                raise RuntimeError('Unexpected asset path')
            data = target.read_bytes()
            if sha256(data).hexdigest() != expected:
                raise RuntimeError('Candidate client digest mismatch')
            files['/v4/' + name[5:]] = data
        if '/v4/index.html' not in files:
            raise RuntimeError('Missing candidate client')
        report['verified_client'] = {'image': manifest['image'], 'files': len(files), 'origin': ORIGIN}

    def handle(route):
        import mimetypes
        from urllib.parse import urlsplit
        request = route.request
        if not request.url.startswith(ORIGIN + '/'):
            return route.abort()
        path = urlsplit(request.url).path
        if files and request.method == 'GET' and path.startswith('/v4/'):
            if path.startswith(MEDIA_PREFIX) and media_path(path[len(MEDIA_PREFIX):]) is not None:
                # Catalog covers are validated QA-only resources served by the rehearsal.
                return route.continue_()
            if path.startswith('/v4/assets/'):
                if path not in files:
                    raise RuntimeError('Missing asset in candidate')
                mime = {'.js': 'application/javascript', '.css': 'text/css'}.get(Path(path).suffix)
                return route.fulfill(body=files[path], content_type=mime or mimetypes.guess_type(path)[0] or 'application/octet-stream')
            if request.resource_type == 'document':
                response = route.fetch(max_redirects=0)
                if response.status != 200:
                    return route.fulfill(response=response)
                headers = {k: v for k, v in response.headers.items() if k not in ('content-encoding', 'content-length', 'etag', 'link')}
                return route.fulfill(response=response, headers=headers, body=files['/v4/index.html'])
        return route.continue_()
    return handle


def capture_native_preview(browser, resources, folder, report):
    """Unauthenticated QA, without the browser exercise ticket or synthetic purchases."""
    targets = {
        'games': '.topup-game-card',
        'services': '.social-offer, .social-sync-summary',
        'game-accounts': '.game-accounts-results .game-account-card',
        'offers/gear': '.affiliate-card',
        'offers/membership': '.affiliate-card',
        'news': '.editorial-card', 'events': '.event-card', 'skins': '.editorial-card',
    }
    report['native_preview'] = {}
    for width, height in ((1440, 950), (390, 844)):
        with browser.new_context(viewport={'width': width, 'height': height}, locale='th-TH',
                                 reduced_motion='reduce', service_workers='block') as context:
            context.route('**/*', resources)
            page = context.new_page()
            page.set_default_timeout(9000)
            page.on('pageerror', lambda _: report['errors'].append('js:' + report['stage']))
            page.on('response', lambda r: report['errors'].append(f'{r.status}:' + report['stage'])
                    if r.status >= 400 else None)
            for path, selector in targets.items():
                report['stage'] = f'native/{width}/{path}'
                url = ORIGIN + '/v4/th/' + path
                assert page.goto(url).status == 200
                assert page.reload().status == 200
                rows = page.locator(selector)
                expect(rows.first).to_be_visible()
                assert page.url.rstrip('/') == url
                if path == 'games':
                    rows.first.locator('button').first.click()
                if path == 'game-accounts':
                    expect(page.locator('.game-account-contact')).to_have_count(0)
                page.evaluate("document.fonts.ready")
                page.evaluate("window.scrollTo(0,0)")
                page.wait_for_load_state('networkidle')
                overflow = page.evaluate('document.documentElement.scrollWidth - innerWidth')
                broken = page.locator('img').evaluate_all(
                    "els=>els.filter(e=>e.complete && e.currentSrc && !e.naturalWidth).length")
                target = f"preview-{width}-{path.replace('/', '-')}.png"
                page.screenshot(path=folder / target, full_page=True, animations='disabled')
                report['native_preview'][target] = {'rows': rows.count(), 'overflow': overflow, 'broken': broken,
                    'reload': 200, 'offers': page.locator('.social-offer').count() if path == 'services' else None}
                assert overflow <= 1 and broken == 0


def run(folder, report):
    if not __debug__ or ORIGIN != 'http://127.0.0.1:18015':
        raise RuntimeError('QA only')
    report['stage'] = 'identity'
    engine = build_engine()
    try:
        proof = verify_launcher()
        if any(proof[k] != v for k, v in inspect_database(engine).items()):
            raise RuntimeError('guard')
        report['proof'] = proof
        resources = qa_resources(report)
        report['before'] = balances(engine)
        assert report['before'][-2:] == (0, 0)
        os.environ['SOCIALONE_PASSWORD_SCHEME'] = 'argon2id'
        password = secrets.token_urlsafe(24)
        suffix = uuid4().hex[:10]
        with ExitStack() as stack:
            report['stage'] = 'fixtures'
            ticket = secrets.token_hex(32)
            marker = EXERCISES / f"exercise-{proof['instance']}.sha256"
            # A prior interrupted QA run can leave its token verifier behind.
            # The qa-local writer lock serializes this exercise; restore the
            # previous valid marker when this run exits instead of failing on it.
            previous_marker = marker.read_bytes() if marker.exists() else None
            if previous_marker is not None and not re.fullmatch(rb"[0-9a-f]{64}", previous_marker):
                raise RuntimeError('invalid_qa_exercise_marker')
            marker.write_bytes(sha256(ticket.encode()).hexdigest().encode())
            if previous_marker is None:
                stack.callback(marker.unlink, missing_ok=True)
            else:
                stack.callback(marker.write_bytes, previous_marker)
            shop_sku = exercise_shop_sku(ticket)
            actors, game, external = seed(engine, suffix, password, exercise_game_code(ticket), shop_sku)
            stack.callback(withdraw, engine, actors, game, external, shop_sku)

            def session(name):
                client = stack.enter_context(httpx.Client(base_url=ORIGIN, headers={'Origin': ORIGIN}, trust_env=False))
                assert client.get(API+'affiliate/staff/offers').status_code in (401, 403)
                user = call(client, 'login', {'email': actors[name][0], 'password': password})['user']
                client.headers['X-CSRF-Token'] = user['csrf']
                return client

            report['stage'] = 'staff'
            editor, publisher = session('editor'), session('publisher')
            report['stage'] = 'moderation'
            listing = publish(stack, editor, publisher, game, suffix)
            report['two_person_publication'] = True
            report['stage'] = 'chrome'
            os.environ.pop('SOCIALONE_DATABASE_URL')
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(
                    executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',
                    chromium_sandbox=True, headless=True,
                    env={k: os.environ[k] for k in ('SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'PATH') if k in os.environ})
                report['chrome'] = browser.version
                try:
                    if os.environ.get('QA_CHECK_CUSTOMER_ACTIONS') == '1':
                        from qa_customer_actions import verify_customer_actions

                        verify_customer_actions(browser, engine, resources, report, actors['buyer'], password, folder)
                    if os.environ.get('QA_CHECK_LOCALE_ROLES') == '1':
                        from qa_locale_roles import verify_locale_roles

                        verify_locale_roles(browser, resources, report, actors, password)
                    capture_native_preview(browser, resources, folder, report)
                    for width, height in [(1440, 900), (390, 844)]:
                        context = browser.new_context(viewport={'width': width, 'height': height},
                                                      extra_http_headers={'X-SocialOne-Exercise': ticket},
                                                      locale='th-TH', reduced_motion='reduce', service_workers='block')
                        context.route('**/*', resources)
                        page = context.new_page()
                        page.set_default_timeout(6500)
                        page.on('pageerror', lambda _: report['errors'].append('js:' + report['stage']))
                        page.on('response', lambda r: report['errors'].append(f'{r.status}:' + report['stage'])
                                if r.status >= 400 else None)
                        try:
                            exercise(page, width, folder, report, listing, actors, password, suffix)
                        except Exception:
                            if report['stage'].split('/')[-1] in {'', 'games', 'services', 'game-accounts', 'gear', 'membership'}:
                                page.screenshot(path=folder / 'failed-view.png', animations='disabled')
                            raise
                        finally:
                            context.close()
                    report['stage'] = 'shop-detail-responsive'
                    capture_shop_views(browser, resources, folder, report, ticket, shop_sku)
                finally:
                    browser.close()
            report['stage'] = 'cleanup'
        assert verify_launcher() == proof
        assert not report['errors']
        assert report['before'] == balances(engine)
    finally:
        if 'before' in report:
            report['after'] = balances(engine)
        engine.dispose()


if __name__ == '__main__':
    import argparse
    import re

    parser = argparse.ArgumentParser()
    parser.add_argument('--run-id', required=True)
    name = parser.parse_args().run_id
    if not re.fullmatch('[a-z0-9][a-z0-9-]{1,62}', name):
        sys.exit(2)
    folder = ROOT / 'reports' / 'private' / name
    folder.mkdir(exist_ok=False)
    result = {'stage': 'init', 'views': {}, 'cards': {}, 'errors': [], 'ok': False}
    try:
        run(folder, result)
        result.update(ok=True, stage='complete')
    except Exception as error:
        result['error'] = type(error).__name__
        result['lines'] = [frame.lineno for frame in traceback.extract_tb(error.__traceback__) if frame.filename == __file__]
        # Keep only the local helper name and line number, never request inputs.
        result['helper_lines'] = [
            f'{Path(frame.filename).name}:{frame.lineno}' for frame in traceback.extract_tb(error.__traceback__)
            if Path(frame.filename).parent == Path(__file__).parent
            and re.fullmatch(r'qa_[a-z_]+\.py', Path(frame.filename).name)
        ]
        result['sqlstate'] = getattr(getattr(error, 'orig', None), 'sqlstate', None)
        if type(error) is AssertionError and error.args and type(error.args[0]) is tuple:
            result['http'] = error.args[0]
        # Keep credential-bearing browser and database exceptions out of the launcher log.
        raise SystemExit(1) from error
    finally:
        (folder / 'browser.json').write_text(json.dumps(result, indent=2, default=str), encoding='utf8')
        print(json.dumps({k: v for k, v in result.items()
                          if k not in ('views', 'cards', 'proof', 'shop_detail', 'locale_roles')}, default=str))
    sys.exit(0 if result['ok'] else 1)
