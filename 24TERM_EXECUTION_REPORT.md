# SocialOne + 24TERM — Execution Report

## ก่อนและหลัง

| เกณฑ์ | ก่อน | หลัง |
|---|---|---|
| Task Register | 27/33 (81.8%) | 35/44 (79.5%) |
| Backend | 28/28 | 33/33 |
| Schema | 5 | 6 พร้อมตรวจ quick_check และ foreign keys |
| Browser | SocialOne เดิมผ่าน | Chrome เติมเกมผ่าน 5 เมนู × 7 ขนาด และ SocialOne เดิมผ่าน Full E2E |
| Local Acceptance | HOLD | HOLD รอ Owner ตรวจรับ |
| Live Read-Only | ไม่มีตัวเชื่อม 24TERM | NOT_VERIFIED กับ Provider จริง |
| Live Game Purchase | ไม่มี | DISABLED และยังไม่ได้ทดสอบ |
| Production | NOT READY | NOT READY |

เพิ่ม 11 งานตามขอบเขต Addendum ปิด 8 งานที่มีหลักฐาน Local. งานค้างที่เพิ่มคือ GAME-03, GAME-08, GAME-10. งานเดิมยังอยู่ครบใน [Task Register](TASK_REGISTER.md)

## ผลแยกตามโหมด

- **Mock** ทดสอบ catalog fixture 1 เกม/1 แพ็กเกจใน SQLite ชั่วคราว และทดสอบ Owner สร้างแพ็กเกจจำลองอีก 1 เกม/1 แพ็กเกจผ่าน UI. ทดสอบ Draft, ตั้งราคา, เผยแพร่, กรอง, รักษา UID นำหน้าด้วยศูนย์, Checkout, idempotency, ไม่พอเครดิต, สิทธิ์ข้ามบัญชี, ประวัติ, คำร้องและคืนเครดิตครั้งเดียว
- **Live Read-Only** ไม่มีคีย์และ opt-in จริงใน environment ที่ตรวจ จึงมีการนำเข้าจริง **0 เกม/0 แพ็กเกจ** และไม่มี balance snapshot จริง. v1 catalog/detail/balance/status และ v2 services/balance/status ผ่าน fixtures. ต้นทุน THB แบบ Decimal. คิวอ่านสถานะเดิมทดสอบการเปลี่ยน paid→pending→canceled และกระทบยอด debit/refund แบบไม่ซ้ำ โดยไม่แก้ TEST WALLET
- **Live Game Purchase** มีการบันทึกเจตนาอนุมัติแยก Owner พร้อม UID/แพ็กเกจ/ต้นทุน/วงเงิน และปฏิเสธวงเงินต่ำกว่าต้นทุนที่มี. รายการคงสถานะ held_no_spend_guarantee เพราะ v1 ไม่มีตัวรับเพดานจ่ายที่ตรวจยืนยันได้. การส่งซื้อจริงยังไม่เปิดใช้งาน. **ค่าใช้จ่าย Provider จริง 0** และไม่มี Provider ledger row จริงใน SQLite Local

## Source, การทดสอบ และความปลอดภัย

อ่าน Master V3 ที่ SHA ตรงกับสำเนาและ Addendum ครบ 15 หัวข้อ. อ่าน Developer หน้าเต็ม รวมตัวอย่าง 3 ภาษา และตรวจรายการ 10 คำขอใน Postman Collection ทางการโดยไม่รัน request. ทวนหน้าแรกกับหน้ารวมเกม. พบความต่างลิมิต 60 กับ 1,200 และรูปแบบ product_code ใน catalog เทียบตาราง Top-up. ไม่มีหลักฐาน sandbox หรือเพดานราคาที่ Provider ใช้บังคับได้. [Contract inventory](24TERM_API_INTEGRATION.md)

- Backend: [baseline 28/28](data/24term-baseline.log) · [ล่าสุด 33/33](data/24term-backend-final.log)
- Browser: [เกม 5 เมนู × 7 ขนาด](data/24term-browser-final.log) · [E2E เดิม](data/24term-regression-final.log) · [ภาพแค็ตตาล็อกจำลอง](data/24term-browser/game-catalog.png)
- Security: tests ตรวจ RBAC, CSRF จากกลไกเดิม, ฉนวนข้อมูล, TLS, redirect, timeout, HTTP/error envelope, การไม่ส่งคีย์ไป v1 body หรือ v2 header และการปฏิเสธ write action. ยังไม่ทดสอบโจทย์ recovery/timeout และ rollback ทุกแบบกับ Provider จริง
- Local restart ผ่าน Health และ binding ที่ 127.0.0.1. ตรวจก่อนและหลัง migration ว่ายอดลูกค้า ออเดอร์ 24Social และ ledger เดิมตรงกับสำเนา `backups/20261209T071316345402Z`

## ไฟล์และขั้นถัดไป

เพิ่ม `term24.py`, `game_topup.py`, `web/games.js`, `tests/test_game_topup.py`, `tests/browser_game.py`, สำเนา `SOCIALONE_24TERM_INTEGRATION.md`, เอกสาร API, requirements และรายงานนี้. แก้ server, socialone, access, index, app, portal, style, test migration และเอกสารงาน/การตั้งค่าตาม Addendum

เปิด http://127.0.0.1:8000/ และเลือก Demo Admin เพื่อสร้างแพ็กเกจจำลองหรือดูเมนู Provider. เมื่อบอสตั้งคีย์และอนุญาต Live Read-Only ให้ตรวจ products/detail/balance และ status เฉพาะออเดอร์เดิมที่อนุญาต จากนั้นตรวจสิทธิ์ใช้รูป, ตรวจรายงานความคลาดเคลื่อนและสัญญาณยอดต่ำด้วยข้อมูลที่อนุญาต แล้วตรวจรับ Local. การส่งเติมจริงรอเพดานราคาแบบยืนยันได้ และการอนุมัติ UID แพ็กเกจ ค่าใช้จ่ายเป็นรายรายการ

## ส่วนอัปเดตรอบ Complete 24TERM

ผลทดสอบและสถานะปัจจุบันอยู่ใน [24TERM_TEST_REPORT.md](24TERM_TEST_REPORT.md), [Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md) และ [Task Register](TASK_REGISTER.md). ตัวเลขด้านบนเป็นผลรอบก่อน.
