# SocialOne V3 Continuation and Gap Closure

## สถานะก่อนและหลัง

| ตัวชี้วัด | ก่อน | รอบนี้ |
|---|---|---|
| งาน DONE ในขอบเขต | 19/28 (67.9%) | 22/28 (78.6%) |
| Backend | 19/19 | 25/25 |
| Browser | Smoke และหน้า Order ที่ 7 viewport | Smoke + Full E2E ของรายการที่กำหนด และ 16 หน้าเมนูหลัก × 7 viewport |
| SQLite | schema 2 | schema 4, quick_check OK, foreign_key_check ว่าง |
| Local Acceptance | HOLD | HOLD รอบตรวจรับของบอส |
| Production Readiness | NOT READY | NOT READY |
| Redesign | HOLD | HOLD |

จำนวน 28 งานในขอบเขตคงเดิม. UAT-02 Redesign เป็น OUT_OF_SCOPE แยกจากตัวหาร. [Task Register และเกณฑ์ตรวจรับ](TASK_REGISTER.md)

## งานที่ปิด

- **ADM-02** Owner สร้าง แก้ ลบและมอบหมายบทบาทได้ตามเงื่อนไข การเปลี่ยนมีผลกับ session ที่ยังเปิดอยู่. Server จำกัด endpoint และ payload. Staff เข้าถึงเมนูตามสิทธิ์. การจัดการบทบาทและสำรองฐานข้อมูลอยู่ที่ Owner และตรวจ audit ได้
- **DB-02** เพิ่มตาราง staff roles, permissions, assignments และ Provider registry พร้อม views สำหรับข้อมูลที่ใช้ตารางเดิมร่วมกัน. ทดสอบ migration ซ้ำและตรวจผลเทียบสำเนาก่อนแก้
- **API-02** ตรวจ contract สถานะเดี่ยวและหลายรายการ รวม workflow เติมซ้ำ ยกเลิก คืนเงิน และ timeout/retry แบบจำลอง ติดตามรายการซ้ำ อัปเดต Draft และตรวจ TLS, precision, currency, error redaction ผ่าน fixtures

## ผลอ้างอิงและ Functional Parity

ยืนยัน 5 หน้าสาธารณะจากรอบเดิมและ 0 เมนูหลัง Login. แชตปัจจุบันไม่มีช่องทางควบคุม Browser session ด้านข้าง. ใช้ [รายการภาพ 11 กลุ่ม](REFERENCE_PAGE_INVENTORY.md) เพื่อสานต่อการสำรวจ. [Functional Parity](FUNCTIONAL_PARITY_REPORT.md) ระบุฟังก์ชันที่มีหลักฐานและรายการที่ยังไม่ยืนยัน

## Launcher และหลักฐานทดสอบ

ใช้ Windows PowerShell 5.1 ตรวจ path, Python, พอร์ต และ Health ของ PID ที่เริ่ม. ตรวจ BAT startup, port-in-use guard, invalid port exit 1, PowerShell restart, 127.0.0.1 binding และการส่ง URL ให้ Windows เปิด Browser. เครื่องมือยืนยันคำสั่งเปิด Browser สำเร็จโดยไม่มีข้อผิดพลาด ส่วนหน้าต่าง Browser เริ่มต้นไม่มีช่องทางตรวจภาพจากแชต. ตรวจหน้าแอปแยกผ่าน Chrome headless. Local Health ล่าสุด HTTP 200 ที่ PID 16692

- Backend 25/25 PASS และ JavaScript syntax ผ่าน. [ผลทดสอบ](TEST_REPORT.md)
- Chrome Smoke และ Full E2E PASS. ครอบคลุมสมัคร เข้าสู่ระบบ เปลี่ยนรหัสผ่าน การมอบหมายและถอนสิทธิ์ ตัวกรอง Wallet Order Refill Cancel Refund Ledger Support Provider Settings. [Browser Test Report](BROWSER_TEST_REPORT.md)
- Security checks ผ่านตามชุดทดสอบ Local ได้แก่ RBAC, data visibility, immediate revocation, CSRF/Origin, owner-only backup and roles, Demo switch, draft isolation, TLS และ secret redaction. ยังรอตรวจรับความปลอดภัยตามสถานการณ์ใช้งานของบอส
- สำเนาก่อนแก้ `backups/20261209T062002944433Z` มีทั้ง source และฐานข้อมูล. หลัง migration ยอดบัญชี คำสั่งซื้อ และ ledger ในฐานข้อมูลหลักตรงกับสำเนา. ธุรกรรม E2E ใช้ SQLite ชั่วคราว

## งานค้างและข้อมูลที่ต้องการจากบอส

| ID | สถานะ | เงื่อนไขที่เหลือ |
|---|---|---|
| REF-02 | BLOCKED | ส่งภาพเมนูหลัง Login ที่ปิดข้อมูลส่วนตัวตามรายการ |
| UI-02 | NOT_VERIFIED | ต้องมีภาพหน้าอ้างอิงเพื่อเทียบรายหน้า |
| API-03 | NOT_VERIFIED | ตั้งคีย์ใน environment ของเครื่องและเปิด opt-in เมื่อจะทดสอบ services/balance จริง |
| SEC-02 | PARTIAL | ทบทวนสิทธิ์และบัญชีสำหรับการใช้งาน Local จริงในรอบตรวจรับ |
| TST-03 | PARTIAL | ขยาย state coverage ตามผลเทียบจากหน้า Reference |
| UAT-01 | TODO | บอสตรวจรับหลังทบทวนข้อแตกต่างและผลทดสอบ |

## ไฟล์ที่เพิ่มและแก้

- เพิ่ม `access.py`, `provider_payload.py`, `tests/test_continuation.py`, `tests/browser_e2e.py`, `CONTINUATION_REPORT.md`
- แก้ `server.py`, `socialone.py`, `web/app.js`, `web/portal.js`, `web/style.css`, `start-local.bat`, `start-local.ps1`, `.env.example`, `tests/test_socialone.py`
- อัปเดต `TASK_REGISTER.md`, `PROJECT_STATUS.md`, `REQUIREMENTS.md`, `FEATURE_PARITY_MATRIX.md`, `FUNCTIONAL_PARITY_REPORT.md`, `UI_COMPARISON_REPORT.md`, `REFERENCE_PAGE_INVENTORY.md`, `TEST_REPORT.md`, `BROWSER_TEST_REPORT.md`, `LOCAL_SETUP.md`, `DATABASE_SCHEMA.md`, `API_INTEGRATION.md`, `SECURITY.md`, `CHANGELOG.md`

เปิด [SocialOne Local](http://127.0.0.1:8000/) หรือรัน [start-local.bat](start-local.bat). มีปุ่ม Demo ลูกค้าและ Demo Admin สำหรับทดลอง. [วิธีเปิดใช้งานและสร้าง Local Owner](LOCAL_SETUP.md)
