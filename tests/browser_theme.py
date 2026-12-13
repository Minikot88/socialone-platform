"""Check SocialOne theme contrast, states, layout and before/after evidence."""
import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from browser_e2e import session_page
from browser_reference import ReadOnlyFixture, capture, server
from browser_smoke import click, open_menu
from browser_strict import order_form, seed


def rgb(computed):
    return tuple(int(value) for value in re.findall(r'\d+', computed)[:3])


def luminance(color):
    def linear(value):
        s=value/255
        return s/12.92 if s<=0.04045 else ((s+0.055)/1.055)**2.4
    return sum(a*linear(b) for a,b in zip((0.2126,0.7152,0.0722),color))


def contrast(foreground,background):
    first,second=sorted([luminance(foreground),luminance(background)])
    return (second+0.05)/(first+0.05)


def styles(locator):
    return locator.evaluate("""element => {
        const fg=getComputedStyle(element).color;
        let node=element;
        while (node) {
          const bg=getComputedStyle(node).backgroundColor;
          if (bg!=='rgba(0, 0, 0, 0)' && bg!=='transparent') return {fg,bg};
          node=node.parentElement;
        }
        return {fg,bg:getComputedStyle(document.documentElement).backgroundColor};
    }""")


def read(locator):
    palette=styles(locator)
    return round(contrast(rgb(palette['fg']),rgb(palette['bg'])),2)


def sample(browser,url,folder,after):
    page=session_page(browser,url,[])
    page.set_viewport_size({'width':1440,'height':900})
    click(page,'Demo ลูกค้า')
    expect(page.locator('.metric')).to_have_count(6)
    groupings={}
    scores={}
    groupings['customer-menu']=page.get_by_role('navigation').get_by_role('button').all_text_contents()
    groupings['metric-columns']=len(page.locator('.metrics').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ')"))
    scores['sidebar']=read(page.locator('.sidebar'))
    scores['sidebar active']=read(page.locator('.nav button.active'))
    scores['dashboard text']=read(page.locator('.metric span').first)
    scores['wallet chip']=read(page.locator('.wallet-label'))
    page.locator('.main').screenshot(path=str(folder/'dashboard-1440.png'),animations='disabled')
    open_menu(page,'สั่งซื้อใหม่')
    tiles=page.locator('.platform-choice')
    expect(tiles).to_have_count(11)
    groupings['platform names']=tiles.locator('span:last-child').all_text_contents()
    active=page.get_by_role('button',name='ทั้งหมด',exact=True)
    scores['platform active']=read(active)
    search=page.get_by_role('searchbox')
    page.get_by_label('แพลตฟอร์ม',exact=True).select_option('Digital')
    expect(page.get_by_role('button',name='อื่น ๆ',exact=True)).to_have_attribute('aria-pressed','true')
    search.fill('101')
    expect(page.get_by_label('บริการ',exact=True).locator('option')).to_have_count(1)
    expect(page.get_by_label('บริการ',exact=True).locator('option')).to_contain_text('Social Profile Review')
    page.get_by_label('URL',exact=True).fill('https://example.test/theme-check')
    expect(page.locator('[data-order-total]')).to_contain_text('39.00')
    submit=page.get_by_role('button',name='ตรวจสอบและยืนยัน')
    expect(submit).to_be_enabled()
    scores['primary action']=read(submit)
    scores['price preview']=read(page.locator('[data-order-total]'))
    if after:
        expect(page.locator('.sidebar')).to_have_css('background-color','rgb(32, 53, 72)')
        expect(page.locator('.top')).to_have_css('background-color','rgb(255, 255, 255)')
        expect(submit).to_have_css('background-color','rgb(0, 104, 216)')
        submit.hover()
        expect(submit).to_have_css('background-color','rgb(21, 101, 192)')
        target=page.get_by_role('button',name='TikTok',exact=True)
        target.hover()
        expect(target).to_have_css('background-color','rgb(234, 244, 255)')
        search.focus()
        expect(search).to_have_css('outline-color','rgb(30, 136, 255)')
        expect(search).to_have_css('outline-style','solid')
    page.locator('.main').screenshot(path=str(folder/'new-order-1440.png'),animations='disabled')
    open_menu(page,'เติมเครดิตและประวัติ')
    cta=page.get_by_role('button',name='+ เติมเครดิตทดลอง',exact=True)
    if after:
        actual=cta.evaluate('el=>getComputedStyle(el).backgroundImage')
        assert 'linear-gradient' in actual
        ink=rgb(styles(cta)['fg'])
        for a in ((21,101,192),(30,136,255),(124,77,255)):
            base=tuple(round(x*.60+y*.40) for x,y in zip(a,(10,28,44)))
            assert contrast(ink,base)>=4.5,(ink,base,contrast(ink,base))
    page.locator('.main').screenshot(path=str(folder/'wallet-1440.png'),animations='disabled')
    click(page,'+ เติมเครดิตทดลอง')
    expect(page.get_by_role('button',name='ยืนยันการเติมเครดิต')).to_be_visible()
    expect(page.locator('.dialog-back')).to_be_visible()
    click(page,'ปิด')
    open_menu(page,'สมาชิกและกิจกรรม')
    expect(page.get_by_role('button',name='เช็กอิน',exact=True)).to_be_visible()
    scores['check-in action']=read(page.get_by_role('button',name='เช็กอิน',exact=True))
    if after:
        expect(page.locator('.theme-reward')).to_have_count(3)
    page.locator('.main').screenshot(path=str(folder/'membership-1440.png'),animations='disabled')
    page.set_viewport_size({'width':390,'height':844})
    open_menu(page,'สั่งซื้อใหม่')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    groupings['mobile-order-columns']=len(page.locator('.order-grid').evaluate("el=>getComputedStyle(el).gridTemplateColumns.split(' ')"))
    page.screenshot(path=str(folder/'new-order-390.png'),animations='disabled',full_page=True)
    if after:
        button=page.get_by_role('button',name='โหมดมืด')
        button.click()
        expect(page.locator('html')).to_have_class('dark-theme')
        scores['dark order input']=read(page.get_by_label('URL',exact=True))
        scores['dark wallet chip']=read(page.locator('.wallet-label'))
        button.click()
        expect(page.locator('html')).not_to_have_class('dark-theme')
    page.close()
    owner=session_page(browser,url,[])
    owner.set_viewport_size({'width':1440,'height':900})
    click(owner,'Demo Admin')
    expect(owner.locator('#system-health')).to_contain_text('ok')
    groupings['admin-menu']=owner.get_by_role('navigation').get_by_role('button').all_text_contents()
    scores['admin count']=read(owner.locator('.metric strong').first)
    owner.locator('.main').screenshot(path=str(folder/'admin-1440.png'),animations='disabled')
    owner.close()
    return scores,groupings


def main():
    args=argparse.ArgumentParser()
    args.add_argument('--before',type=Path,required=True,help='Snapshot root with the pre-theme web folder')
    settings=args.parse_args()
    root=Path(__file__).resolve().parents[1]
    folder=root/'data'/'theme-ui'
    with ExitStack() as stack:
        temporary=stack.enter_context(TemporaryDirectory())
        pw=stack.enter_context(sync_playwright())
        stack.enter_context(patch.dict(os.environ,{'SOCIALONE_DEMO':'1','SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'theme-fixture-key'}))
        stack.enter_context(patch('server.build_opener',return_value=ReadOnlyFixture()))
        server.DB=Path(temporary)/'theme.sqlite3'
        server.init()
        local=stack.enter_context(server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler))
        server.PORT=local.server_port
        run=Thread(target=local.serve_forever,daemon=True)
        run.start()
        chrome=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',chromium_sandbox=True)
        try:
            url=f'http://127.0.0.1:{server.PORT}/'
            (folder/'before').mkdir(parents=True,exist_ok=True)
            (folder/'after').mkdir(parents=True,exist_ok=True)
            with patch.object(server,'ROOT',settings.before.resolve()):
                before,old_layout=sample(chrome,url,folder/'before',False)
            after,new_layout=sample(chrome,url,folder/'after',True)
            assert old_layout==new_layout,(old_layout,new_layout)
            assert all(value>=4.5 for value in after.values()),after
            (folder/'contrast.json').write_text(json.dumps({'before':before,'after':after},indent=2),encoding='utf-8')
            print(f'PASS layout snapshot unchanged; contrast before {before}; after {after}',flush=True)
            capture(chrome,url,folder/'screenshots')
            server.DB=Path(temporary)/'theme-orders.sqlite3'
            server.init()
            seed()
            order_form(chrome,url,folder/'screenshots')
            history=session_page(chrome,url,[])
            click(history,'Demo ลูกค้า')
            open_menu(history,'ประวัติการสั่งซื้อ')
            pending=history.locator('.status.pending')
            expect(pending).to_have_text('รอดำเนินการ')
            assert read(pending)>=4.5
            print(f'PASS order history status contrast {read(pending)}:1',flush=True)
        finally:
            chrome.close()
            local.shutdown()
            run.join()


if __name__=='__main__':
    main()

