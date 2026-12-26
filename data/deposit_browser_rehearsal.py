import os
import time
from pathlib import Path
from threading import Thread
from uuid import uuid4

import httpx
import pytest
import uvicorn
from playwright.sync_api import expect, sync_playwright

from app.main import app
from test_wallet_deposits import mark_paid, mock_omise

origin = 'http://127.0.0.1:' + os.environ['SOCIALONE_HTTP_PORT']
safe_dir = Path('data') / ('deposit-browser-' + uuid4().hex)
safe_dir.mkdir()
patch = pytest.MonkeyPatch()
charges, _, _ = mock_omise.__wrapped__(patch, safe_dir.resolve())
server = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=int(os.environ['SOCIALONE_HTTP_PORT']), access_log=False, log_level='warning'))
thread = Thread(target=server.run, daemon=True)
thread.start()
try:
    deadline = time.monotonic() + 10
    while not server.started and time.monotonic() < deadline:
        time.sleep(0.1)
    assert server.started
    assert httpx.get(origin + '/api/v1/ready').status_code == 200
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', chromium_sandbox=False)
        page = browser.new_page()
        page.route('https://api.omise.co/**', lambda route: route.abort())
        response = page.request.post(origin + '/api/v1/register', headers={'Origin': origin}, data={
            'name': 'Payment Browser Rehearsal', 'email': f'wallet-{uuid4().hex}@local.test',
            'password': 'OnlyForLocalTest123!',
        })
        assert response.ok, response.text()
        page.goto(origin + '/v4/th/deposit')
        panel = page.locator('section').filter(has=page.get_by_role('heading', name='เติมเงินผ่าน Omise Merchant TEST'))
        panel.get_by_role('button', name='สร้างรายการเติมเงิน TEST').click()
        qr = page.get_by_role('img', name='PromptPay QR จาก Omise TEST')
        expect(qr).to_have_attribute('src', __import__('re').compile(r'https://api\.omise\.co/charges/chrg_test_'))
        mark_paid(next(iter(charges.values())))
        page.get_by_role('button', name='ตรวจสอบกับ Omise').click()
        expect(page.get_by_text('ใบรับเงินทดสอบ', exact=False)).to_be_visible()
        expect(qr).to_have_count(0)
        assert page.request.get(origin + '/api/v1/wallet').json()['balance'] == 10000
        print('Browser PASS: create TEST deposit, provider QR URL, retrieve settlement, receipt and wallet balance')
        browser.close()
finally:
    server.should_exit = True
    thread.join(5)
    patch.undo()
