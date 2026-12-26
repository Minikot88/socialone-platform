# SocialOne Local Test Report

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
