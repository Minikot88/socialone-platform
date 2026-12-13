# Browser Test Report

รอบ V4 ใช้ Chrome กับ compatibility UI ผ่าน FastAPI/PostgreSQL 16 เมนู × 7 viewports และ Vue 5 หน้า × 7 viewports ทดสอบเติมเกมจำลองพร้อมตรวจ leading-zero UID และอ่านประวัติ ผล axe 4 สถานะและ Lighthouse หน้า login อยู่ใน [V4 Execution Report](V4_EXECUTION_REPORT.md)

Chrome headless ผ่าน Playwright กับโปรไฟล์และฐานข้อมูล SQLite ชั่วคราว วันที่ 9 ธันวาคม 2569 คำขอของหน้าทดสอบอนุญาตเฉพาะ origin บน loopback

| หน้าจอสั่งซื้อ | ผลตรวจตัวอย่างคำสั่งซื้อและ horizontal overflow |
|---|---|
| 1920 × 1080 | PASS |
| 1440 × 900 | PASS |
| 1366 × 768 | PASS |
| 1024 × 768 | PASS |
| 768 × 1024 | PASS |
| 390 × 844 | PASS |
| 360 × 800 | PASS |

- ลูกค้า PASS สำหรับ Login แบบ Demo, สรุปหกการ์ด, ค้นหา ID บริการ, คูปอง, ส่งคำสั่งซื้อจำลอง, เปิดรายละเอียด, ยกเลิก, สั่งหลายลิงก์, เติมเครดิต, เช็กอิน และส่ง Ticket
- Admin PASS สำหรับ Dashboard/Health, สร้างบริการแบบ Markup, เปิดเมนูบริการ/คำสั่งซื้อ/ผู้ใช้/การเงิน/Provider/ระบบ และตอบ Ticket
- การตรวจทุกหน้าที่ทุกขนาดและหน้าหลังเข้าสู่ระบบของ 24Social เป็น NOT_VERIFIED

รอบแรกพบชื่อเมนูที่มีไอคอนรวมอยู่ใน accessible name จึงเพิ่ม aria-hidden ให้ไอคอน รอบถัดมาปรับ smoke test ให้รอข้อมูลเช็กอินและคำตอบ Ticket หลัง UI render เพื่อป้องกันการกดต่อระหว่าง refresh

## V3 Continuation — Full E2E

ผ่าน Smoke เดิมและ Full E2E บน Chrome โปรไฟล์ชั่วคราว. E2E เปิดมุมมองลูกค้า 8 เมนูและ Owner 8 เมนูที่ทุก viewport ทั้ง 7 ขนาด รวม 112 กรณีตรวจความกว้างหน้า. ตรวจ Owner, staff, สิทธิ์จาก backend และ mock lifecycle แบบใช้งานจาก UI. ตรวจก่อนทดสอบไม่มี order และหลังทดสอบเครดิต 10,000 สตางค์เท่ากับยอด ledger (10,000 - 3,705 + 3,705) พร้อม order 1, refund 1 และ refill สำเร็จ 1 ใน SQLite ชั่วคราว. [E2E log](data/continuation-e2e.log)

## Reference UI รอบล่าสุด

ผ่าน 140 กรณีตรวจ responsive (20 เมนู × 7 viewport) และเก็บ PNG รวม 26 ภาพจาก SQLite ชั่วคราว. ภาพหน้าจอ Provider เป็น fixture และไม่ใช่ยอดจริง. ตรวจ Platform Grid, theme, Sync, Provider Balance และ Live Disabled. แก้ overflow ของ white top bar ที่ 768px. [ภาพ Dashboard](data/reference-ui-screenshots/customer-dashboard-1440x900.png) · [Chrome log](data/reference-browser-reference.log)


## 24TERM Game Top-up

Chrome ตรวจ 5 เมนู × 7 viewports, search, package, UID, confirmation, history, ticket, admin pricing/publishing และคืนเครดิต. [หลักฐาน](data/24term-browser-final.log)
