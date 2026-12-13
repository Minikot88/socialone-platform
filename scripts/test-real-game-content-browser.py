"""Real Chromium QA on18015 only. Publication identities are rehearsal simulations."""
import json
import os
import time
from pathlib import Path
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright

BASE = 'http://127.0.0.1:18015'
OUT = Path('reports/private/real-game-browser')


def request(client, path, body=None):
    response = client.get('/api/v1/' + path) if body is None else client.post('/api/v1/' + path, json=body)
    assert response.status_code == 200, (path, response.status_code, response.text[:120])
    return response.json()


def login(client, email, password):
    user = request(client, 'login', {'email':email,'password':password})['user']
    client.headers['X-CSRF-Token'] = user['csrf']
    return user


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    password = 'Rehearsal-' + uuid4().hex
    reviewer_email = 'content-review-' + uuid4().hex[:10] + '@local.test'
    customer_email = 'content-reader-' + uuid4().hex[:10] + '@local.test'
    articles = json.loads(Path('backend/app/data/real-game-editorial.json').read_text(encoding='utf-8'))
    with httpx.Client(base_url=BASE,headers={'Origin':BASE},timeout=20) as owner, httpx.Client(base_url=BASE,headers={'Origin':BASE},timeout=20) as reviewer:
        ready=request(owner,'ready')
        assert ready['fixtures'] is True, 'Write browser QA requires the isolated rehearsal marker'
        owner_email,owner_password=os.environ['SOCIALONE_EDITOR_EMAIL'],os.environ['SOCIALONE_EDITOR_PASSWORD']
        login(owner,owner_email,owner_password)
        reviewer_user=request(reviewer,'register',{'name':'Rehearsal content reviewer','email':reviewer_email,'password':password})['user']
        role=request(owner,'admin/role',{'name':'Content QA '+uuid4().hex[:8],'permissions':['publish']})
        request(owner,'admin/role-assignment',{'id':reviewer_user['id'],'role_id':role['id']})
        login(reviewer,reviewer_email,password)
        for record in articles:
            slug=record['article']['slug']
            row=request(owner,'market/staff/articles?slug='+slug)['articles'][0]
            if row['state'] in ('published','scheduled'):
                continue
            rid=request(owner,'admin-center/reviews',{'entity':'content','reference':slug})['id']
            request(reviewer,f'admin-center/reviews/{rid}/decision',{'decision':'approve'})
        published=request(owner,'market/articles')['articles']
        assert {r['article']['slug'] for r in articles} <= {r['slug'] for r in published}
        assert request(owner,'market/game-content/where-winds-meet-update-2026-12-10')['availability']=='ended'
        # A fresh customer is an account fixture only; article facts still come from official sources.
        with httpx.Client(base_url=BASE,headers={'Origin':BASE},timeout=20) as customer:
            request(customer,'register',{'name':'Rehearsal content reader','email':customer_email,'password':password})
        sources=request(owner,'market/staff/game-content/sources')['sources']
        game=next(r for r in sources if r['code']=='LOL')
        previous=request(owner,'market/staff/game-content/sources')['history'][0]['id']

    checks=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        admin_context=browser.new_context(viewport={'width':1440,'height':1000})
        admin_context.request.post(BASE+'/api/v1/login',data={'email':owner_email,'password':owner_password},headers={'Origin':BASE})
        page=admin_context.new_page()
        csp_errors=[]
        page.on('console',lambda message:csp_errors.append(message.text) if message.type=='error' and 'Content Security Policy' in message.text else None)
        page.goto(BASE+'/v4/th/admin-market')
        expect(page.locator('.fixture-banner')).to_be_visible()
        page.get_by_role('button',name='Asset Library',exact=True).click()
        for panel in ('providers','finance','seo'):
            hidden=page.locator(f'[data-admin-panel="{panel}"]')
            expect(hidden).to_have_count(1)
            expect(hidden).to_be_hidden()
        checks.append('unselected_admin_fragment_panels_hidden')
        assets=page.locator('section[aria-labelledby="assets-title"]')
        expect(assets.get_by_role('heading')).to_be_visible()
        assets.locator('.asset-list button').filter(has_text=game['name']).first.click()
        assets.get_by_role('button',name='ตรวจการเข้าถึงภาพ',exact=True).click()
        expect(assets.get_by_role('status')).to_be_visible()
        assets.get_by_label('สถานะภาพ').select_option('pending')
        assets.get_by_label('หลักฐานอนุญาตใช้ภาพ',exact=True).fill('Isolated QA metadata only; this note does not grant usage rights.')
        assets.get_by_role('button',name='บันทึกการตรวจภาพ',exact=True).click()
        expect(page.get_by_text('บันทึกสถานะและหลักฐานสิทธิ์ภาพแล้ว',exact=True)).to_be_visible()
        assert not csp_errors,csp_errors
        checks.append('pending_asset_save_and_toast_under_strict_csp')
        page.screenshot(path=str(OUT/'admin-assets-desktop.png'),full_page=True)
        # Source mode/schedule is saved through its real form; Manual never fetches a feed.
        page.get_by_role('button',name='ข่าวและเนื้อหา',exact=True).click()
        center=page.locator('section[aria-labelledby="game-sources-title"]')
        expect(center.get_by_role('heading',name='แหล่งข่าวและข้อมูลเกม')).to_be_visible()
        center.locator('.asset-list button').filter(has_text=game['name']).first.click()
        center.locator('select').select_option('manual')
        center.get_by_role('button',name='บันทึกแหล่งข้อมูล',exact=True).click()
        expect(center.get_by_role('status')).to_have_text('บันทึกแหล่งข้อมูลแล้ว')
        center.get_by_role('button',name='ตรวจอัปเดต',exact=True).click()
        expect(center.get_by_role('status')).to_contain_text('ส่งงาน')
        for _ in range(30):
            response=admin_context.request.get(BASE+'/api/v1/market/staff/game-content/sources').json()
            if any(r['id']>previous and r['kind']=='official_feed' and r['outcome'] in ('manual_review','cooldown') for r in response['history']):
                checks.append('real_celery_manual_source_receipt')
                break
            time.sleep(0.5)
        assert 'real_celery_manual_source_receipt' in checks, 'Celery task did not persist a source receipt'
        page.screenshot(path=str(OUT/'admin-sources-desktop.png'),full_page=True)
        customer_context=browser.new_context(viewport={'width':1440,'height':1000})
        customer_context.request.post(BASE+'/api/v1/login',data={'email':customer_email,'password':password},headers={'Origin':BASE})
        customer_page=customer_context.new_page()
        customer_page.goto(BASE+'/v4/th/skins')
        card=customer_page.locator('article').filter(has=customer_page.get_by_role('heading',name='Santa Yorick — วันเปิดตัวตามประกาศ',exact=True))
        follow=card.get_by_role('button',name='ติดตามตัวละคร · Yorick',exact=True)
        follow.click();expect(follow).to_have_attribute('aria-pressed','true')
        follow_item=card.get_by_role('button',name='ติดตามสกินหรือกิจกรรมนี้',exact=True)
        follow_item.click();expect(follow_item).to_have_attribute('aria-pressed','true')
        checks.append('character_and_skin_follow_ui')
        for width,height in [(1440,1000),(390,844)]:
            customer_page.set_viewport_size({'width':width,'height':height})
            for route in ('','games','news','skins','events'):
                customer_page.goto(BASE+'/v4/th/'+route)
                customer_page.wait_for_load_state('networkidle')
                assert customer_page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,route,'overflow')
                assert customer_page.locator('img').evaluate_all('(images)=>images.every(i=>i.complete && i.naturalWidth>0)'),(width,route,'broken image')
                customer_page.screenshot(path=str(OUT/f'{route or "home"}-{width}.png'),full_page=True)
                checks.append(f'route_{route or "home"}_{width}')
            customer_page.get_by_label('เลือกเดือนกิจกรรม',exact=True).fill('2027-01')
            expect(customer_page.get_by_role('heading',name='TFT: กำหนดการ Prismatic Tour Chapter I',exact=True)).to_be_visible()
            checks.append(f'cross_month_official_event_{width}')
        customer_page.goto(BASE+'/v4/ar/skins');customer_page.wait_for_load_state('networkidle')
        assert customer_page.locator('html').get_attribute('dir')=='rtl'
        checks.append('arabic_rtl')
        browser.close()
    result={'base_url':BASE,'environment':'ISOLATED REHEARSAL','official_source_articles':len(articles),
            'publication':'SIMULATED two-account QA review; not storefront approval','checks':checks,
            'provider_orders':0,'real_payments':0,'image_approval_actions_in_this_run':0}
    (OUT/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(result,ensure_ascii=False))


if __name__=='__main__':main()
