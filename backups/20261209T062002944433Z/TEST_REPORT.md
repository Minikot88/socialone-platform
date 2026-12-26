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
