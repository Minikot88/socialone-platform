# SocialOne — Strict Reference UI & Functional Parity

## สถานะและขอบเขต

SocialOne เปิดที่ http://127.0.0.1:8000/ ใช้ source, SQLite และ Task Register เดิม. **26/32 งาน (81.3%)** คงเดิม เพราะรอบนี้เพิ่มความครบถ้วนของ UI-03 และหลักฐาน Local ใน TST-03 โดยผลเทียบต้นแบบยังค้างอยู่. Local Acceptance **HOLD**

## การสำรวจและเทียบรายหน้า

- รอบนี้ทวน 5 หน้าสาธารณะจาก 24Social ได้แก่ Login, Signup, Reset Password, Services และ Contact. พบฟอร์มบัญชี แถบค้นหา หมวดหมู่ ตาราง Catalog และช่องทางช่วยเหลือ
- สำรวจ **0 เมนูหลัง Login** และยังไม่มีภาพคู่ของต้นแบบกับ SocialOne. เครื่องมือในแชตไม่เปิดให้ควบคุม tab ที่ล็อกอิน และไฟล์แนบมีเฉพาะข้อความ
- SocialOne ทดสอบ 20 เมนูหลัก และเก็บภาพ Local 31 ไฟล์ที่ปิดข้อมูลบัญชีจริงโดยใช้ข้อมูลสาธิต. ทดสอบ 7 viewport รวม 140 กรณีตรวจเมนู/ความกว้างหน้า. [Comparison Matrix รายหน้าและองค์ประกอบ](STRICT_COMPARISON_MATRIX.md)
- ยังต้องตรวจสี ขนาดไอคอน ฟอนต์ spacing รูปแบบ Dropdown, Modal และ responsive จากหน้าหลัง Login จริง. [รายการภาพที่ขอ](REFERENCE_PAGE_INVENTORY.md)

## สิ่งที่แก้

1. Platform Selector เรียงครบ 10 รายการตามคำขอ พร้อมไอคอนตัวอักษร Active State และ keyboard focus. ใช้ grid 5 ช่องบน desktop และ 3 ช่องในขนาดแคบเป็นค่า Local ระหว่างรอภาพอ้างอิง
2. ค้นหาและกรองตาม platform/category จากข้อมูลบริการที่มีอยู่. Service Dropdown แสดง ID ชื่อ ราคา และหน่วย. รายละเอียดแสดงขั้นต่ำ สูงสุด ยกเลิก และเติมซ้ำ. Catalog มี Pagination 20 รายการต่อหน้า
3. Preview แยกสถานะกำลังคำนวณ ไม่มีรายการ และข้อมูลผิดเงื่อนไข. เช็ก URL ใน Browser และส่งไปเก็บเป็นข้อมูลคำสั่งซื้อ. การคำนวณราคาและการตัดเครดิตยังเป็นหน้าที่ของ Backend
4. Confirmation Modal แสดงบริการ URL จำนวน และยอด TEST WALLET. ทดสอบกลับไปแก้ไขแล้วไม่มีธุรกรรม จากนั้นยืนยันเพื่อตัด 2,500 สตางค์จากบัญชีทดสอบได้ตามใบเสนอราคา. [Modal](data/strict-ui-screenshots/order-confirm-1280x720.png)
5. หน้า Register มีช่องยืนยันรหัสผ่านตามหน้าสาธารณะที่ตรวจพบ. ทดสอบข้อมูลไม่ตรงกันและแก้ให้ถูกก่อนสมัคร

## ผลทดสอบก่อนและหลัง

| การตรวจ | ก่อน | หลัง |
|---|---|---|
| Backend | 28/28 PASS | 28/28 PASS |
| Browser | 20 เมนู × 7 viewport PASS | 20 เมนู × 7 viewport, Strict Order, Full E2E และ Smoke PASS |
| Provider | Contract/fixture PASS | Fixture Sync/Balance PASS; LIVE NOT_VERIFIED |
| Local ข้อมูลจริง | สำรองก่อนแก้ | Schema 5, quick_check OK, ยอดเงิน ออเดอร์ และ ledger ตรงกับสำเนาก่อนแก้ |

ระหว่างทดสอบปรับ E2E ให้รอ Provider settings บันทึกและ render เสร็จก่อนเปลี่ยนเมนู. เก็บ baseline ไว้แยกจากผลหลังแก้. [รายงานทดสอบ](TEST_REPORT.md)

## API และงานค้าง

ใช้ Adapter เดิมสำหรับ `services` และ `balance` แบบ opt-in. ไม่พบคีย์และ opt-in ใน environment ที่ตรวจสอบ จึงยังไม่ได้เรียก API จริง. Controlled Live Test **DISABLED**. เครดิตทดสอบและข้อมูล Provider แยกกันตาม schema เดิม

งานค้างคือ REF-02, UI-02, API-03, SEC-02, TST-03 และ UAT-01. ภาพแรกที่ต้องการคือหน้าสั่งซื้อเต็มหน้าก่อนเลือก, หลังเลือก TikTok, Category Dropdown และ Service Dropdown โดยปิดข้อมูลบัญชีและยอดจริง. เมื่อบอสตั้งคีย์ผ่าน Terminal จะตรวจอ่าน services/balance ได้ในขอบเขตเดิม. [Task Register](TASK_REGISTER.md) · [ขั้นตอนตั้งค่า Local](API_INTEGRATION.md)

## ไฟล์ที่เปลี่ยน

- UI: `web/app.js`, `web/portal.js`, `web/style.css`
- Tests: `tests/browser_smoke.py`, `tests/browser_e2e.py`, `tests/browser_reference.py`, `tests/browser_strict.py`
- รายงาน: `STRICT_COMPARISON_MATRIX.md`, `STRICT_REFERENCE_REPORT.md`, `REFERENCE_PAGE_INVENTORY.md`, `PROJECT_STATUS.md`, `TASK_REGISTER.md`, `TEST_REPORT.md`
- หลักฐาน: `data/strict-ui-screenshots/` และ `data/strict-*.log`. สำเนาก่อนแก้อยู่ที่ `backups/20261209T064551752402Z`
