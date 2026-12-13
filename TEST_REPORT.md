# SocialOne Local Test Report

ผลรอบ V4 อยู่ที่ [V4 Execution Report](V4_EXECUTION_REPORT.md) Baseline และ Legacy Regression 42/42 ส่วนชุดทดสอบ FastAPI/PostgreSQL/HTTPX 10/10 และ coverage ที่วัดเฉพาะ V4 backend 83% หลักฐานด้านล่างเป็นผลตามรอบเดิม

## V4 continuation — 9 ธ.ค. 2569

- Legacy regression: **42/42 PASS** หลังเพิ่ม Vue service checkout. [Log](data/v4-continuation-unit.log)
- `pnpm --dir frontend typecheck` และ `pnpm --dir frontend build`: **PASS**; Docker NGINX build ทำ strict typecheck ซ้ำ
- Compose test profile rebuild/restart: **PASS**; PostgreSQL readiness, `/v4/orders`, `/v4/admin` และ legacy SQLite health ตรวจได้
- `pip-audit --strict`: **PASS**, no known vulnerabilities after adding locked Playwright 1.65.3 dev dependency. [Log](data/v4-pip-audit.log)
- `uv lock --check --project backend`: **PASS**
- Full Chrome E2E: **PASS** — Legacy customer/admin/staff and Vue customer/Admin; 16 legacy pages × 7 viewports, 5 Vue customer pages × 7 viewports, service checkout/history, permission revocation and game checkout. [Log](data/v4-full-browser-e2e.log)
- Vue axe samples: **7 checks passed** for login, game review/history, service review/history, Admin summary and 360px wallet; [Vue log](data/v4-vue-e2e.log). Sampled rules only, not a full WCAG audit
- V4 PostgreSQL Test Wallet: **PASS** — balance equals sum of that user’s ledger after synthetic test top-up and Mock orders
- PostgreSQL pytest suite: **NOT_RUN this round**. Prior 10/10 remains historical evidence; current browser journeys exercised the running PostgreSQL V4 API
- Compose rebuild/restart: first health request returned 502. Restart order was changed to recreate backend before NGINX; subsequent restart health and full browser E2E passed. Auto Review rejected a request to read the complete backend/NGINX logs because logs might contain credentials or session details; suspected stale upstream DNS was inferred from Compose/NGINX configuration, not confirmed from logs.

วันที่ 9 ธันวาคม 2569 บน Windows, Python 3.12.10 และ SQLite

| การตรวจ | ผล | หลักฐาน |
|---|---|---|
| Baseline ก่อนแก้โค้ด | 12/12 ผ่าน | คำสั่ง `python -B -m unittest discover -s tests -v` กับสำเนาโปรเจกต์ |
| Backend และ regression หลังพัฒนา | 19/19 ผ่าน | [data/backend-tests.log](data/backend-tests.log) |
| Frontend syntax | ผ่านทั้ง app.js และ portal.js | `node --check` |
| Chrome Browser smoke | ผ่าน customer และ admin journeys | [data/browser-tests-final.log](data/browser-tests-final.log) |
| Responsive | ผ่านการตรวจหน้าสั่งซื้อ 7 ขนาด | [BROWSER_TEST_REPORT.md](BROWSER_TEST_REPORT.md) |
| SQLite ที่ใช้งานจริงใน Local | schema 2, quick_check ok, foreign_key_violations 0 | ตรวจจาก data/panel.sqlite3 หลังเริ่มโปรเซสใหม่ |
| Startup | HTTP 200, PID 27128, bind 127.0.0.1:8000 | /api/health และ Get-NetTCPConnection |
| Security | กรณีที่ทดสอบผ่าน | CSRF/Origin, isolation, role guard, ไม่ส่งต้นทุนถึงลูกค้า, idempotency และกรณี concurrent overspend |
| 24Social API จริงและการเปรียบเทียบหลัง Login | NOT_VERIFIED | ทดสอบ adapter ด้วย HTTP fixtures และหน้าเว็บอ้างอิงสาธารณะ |

ชุดทดสอบสร้างบัญชีและธุรกรรมใน SQLite ชั่วคราว จากนั้นปิด browser context. ฐานข้อมูลของเซิร์ฟเวอร์ยังมีคำสั่งซื้อ 0 รายการหลังการตรวจ

## V3 Continuation — ผลล่าสุด

- Backend **25/25 PASS** รวมการมอบหมาย/ถอนสิทธิ์, Demo off, Provider validation/TLS/timeout, Draft upsert และ SQLite migration. [Backend log](data/continuation-backend.log)
- Chrome **Smoke + Full E2E PASS**. [Smoke log](data/continuation-smoke.log) · [E2E log](data/continuation-e2e.log)
- JavaScript syntax ผ่านทั้ง app.js และ portal.js
- Launcher ยืนยัน BAT startup, occupied-port guard, restart ของ PID ที่ยืนยันได้, invalid-port exit 1 และ Health. คำสั่งเปิด Browser เริ่มต้นคืนสำเร็จ. ยืนยันการแสดงผลผ่าน Chrome headless แยก
- ฐานข้อมูล schema 4: quick_check OK, foreign_key_check ว่าง, ยอดบัญชี คำสั่งซื้อ และรายการ ledger ตรงกับสำเนาก่อนแก้
- API จริงและ Reference หลัง Login ยัง NOT_VERIFIED

## รอบ Reference UI และ Live API

- Backend 28/28 PASS. [Log](data/reference-live-backend-final.log)
- Reference UI, E2E และ Smoke ผ่าน Chrome headless. [Reference](data/reference-browser-reference.log) · [E2E](data/reference-browser-e2e.log) · [Smoke](data/reference-browser-smoke.log)
- Schema 5, quick_check OK, FK violations 0. ยอดลูกค้า รายการคำสั่งซื้อและ ledger ตรงกับ SQLite สำเนาก่อนแก้
- ตรวจ TEST WALLET idempotency, ราคาขั้นต่ำ, ความคงตัวของราคาย้อนหลัง, Owner review, snapshot ที่ไม่ครบ, ตรวจ Live Order gate และตรวจว่า write actions ไม่แตะ network
- Live 24Social, ข้อมูลบัญชีจริง และ UI หลัง Login ยัง NOT_VERIFIED

## Strict Reference UI

- [ก่อนแก้ Backend](data/strict-before-backend.log) และ [หลังแก้ Backend](data/strict-after-backend.log) ผ่าน 28/28 ทั้งสองรอบ
- [ก่อนแก้ Browser](data/strict-before-browser.log) และ [หลังแก้ Strict](data/strict-after-strict-final.log) ผ่าน 20 เมนู × 7 viewport. [Full E2E](data/strict-after-e2e-final.log) และ [Smoke](data/strict-after-smoke.log) ผ่าน
- เช็ก order modal cancel/confirm, exact TEST debit, range/URL errors, Pagination, Provider fixture read-only และการมอบบทบาท. ภาพ Local และผลเทียบแต่ละส่วนอยู่ใน [Strict Comparison Matrix](STRICT_COMPARISON_MATRIX.md)

## Electric Blue Theme

Backend 28/28, Chrome E2E PASS. Chrome ตรวจ 20 เมนู × 7 viewports, ภาพก่อน–หลัง 6 คู่และคู่สีข้อความตัวอย่างขั้นต่ำ 4.95:1. [Browser log](data/theme-browser.log) · [E2E log](data/theme-e2e.log) · [Backend log](data/theme-backend.log)


## 24TERM Local

Baseline 28/28 → regression 33/33; [Backend](data/24term-backend-final.log), [Browser](data/24term-browser-final.log), [E2E เดิม](data/24term-regression-final.log). ทดสอบกับ fixture แยกจาก 24TERM จริง.

## Complete 24TERM

Backend ก่อน 33/33 → หลัง 42/42, Chrome เกมและ Regression เดิมผ่าน. แยกหลักฐาน Mock, Contract, Live Read-Only และ Controlled Live Purchase ใน [24TERM_TEST_REPORT.md](24TERM_TEST_REPORT.md).
