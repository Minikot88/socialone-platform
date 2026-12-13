# Architecture

## V4 candidate

NGINX บน loopback เป็นทางเข้าเดียวของ Compose โดยให้บริการ Vue และส่ง `/api` ไป FastAPI ใน private network เดียวกับ PostgreSQL และ Redis Celery Worker และ Beat ใช้ Redis เป็น broker และใช้ PostgreSQL เก็บข้อมูลคำสั่งซื้อกับบัญชี

## การแจ้งเตือน V4

ธุรกรรมคำสั่งซื้อ การเงิน คลังสินค้า และบัญชีบันทึกเหตุการณ์ลง `market_outbox` ใน PostgreSQL เดียวกัน Celery Beat ส่งงานผ่าน Redis ทุก 15 วินาที Worker สร้างเหตุการณ์จากบทความที่ถึงกำหนดและอ่าน outbox ด้วย `FOR UPDATE SKIP LOCKED` การสร้างรายการ In-App และการปิดเหตุการณ์อยู่ในธุรกรรมเดียวกัน โดยกำหนดให้ `(kind, reference)` และ `(user_id, event_id)` ไม่ซ้ำ เมื่อ Worker เริ่มใหม่ งานรอบถัดไปจะอ่านเหตุการณ์ที่ยังค้างจาก PostgreSQL

การแจ้งเตือนตามเกมหรือสินค้าใช้รายการติดตามและ Preferences ของผู้รับ การแจ้งเตือนโปรโมชั่นเปิดเมื่อผู้รับเลือกสมัครรับ การเตือนกิจกรรมและสกินเริ่มได้ในช่วง 24 ชั่วโมงก่อนเวลาเริ่มและหลังเวลาเผยแพร่ ส่วน inbox เก็บทั้งรายการอ่านแล้วและยังไม่อ่าน พร้อมโหลดประวัติตามลำดับเหตุการณ์

Admin Center → Notifications แสดงสถานะรอส่ง รอส่งใหม่ ส่งแล้ว ไม่มีผู้รับที่เข้าเงื่อนไข และล้มเหลว พร้อมจำนวนผู้รับและข้อผิดพลาดล่าสุด ผู้มีสิทธิ์ `support` เพิ่มรายการที่ล้มเหลวหลังครบ 5 ครั้งกลับเข้าคิว In-App ได้ การสั่งส่งใหม่ถูกบันทึกใน `audit_log`

Email, LINE, Discord และ Web Push ใช้สัญญา `ExternalAdapter` เดียวกันใน `backend/app/notifications.py` การเปิดช่องทางจริงต้องมีตัวเชื่อมต่อที่กำหนดค่า ปลายทางที่ยืนยันแล้ว ความยินยอมรายช่องทาง และการอนุญาตเปิดใช้งานช่องทางนั้น Worker ในรุ่นนี้ส่งเฉพาะ In-App

FastAPI ให้บริการ route `/api/v1` พร้อม OpenAPI และใช้ SQLAlchemy ต่อ PostgreSQL ระหว่างย้ายทีละหน้า `/legacy/` เรียก backend เดียวกับ Vue ผ่าน compatibility routes ซึ่งใช้กฎราคา สิทธิ์ และธุรกรรมเดิม ระบบ Python/SQLite เดิมยังแยกอยู่ที่พอร์ต 8000 ดู [ADR](docs/decisions/0001-incremental-v4.md) และ [ผลการทดสอบ V4](V4_EXECUTION_REPORT.md)

## ระบบต้นทาง

Browser → stdlib HTTP server บน 127.0.0.1 → route/role/CSRF → services ใน `socialone.py` → SQLite

`web/app.js` รักษา shell เดิม `web/portal.js` เพิ่มหน้าฟังก์ชัน `server.py` แยก Mock Provider ออกจาก 24Social Read-Only HTTP adapter



## Provider เพิ่มเติม

term24.py จัดการ read-only transport และ parser. game_topup.py จัดการ catalog, checkout, accounting และ polling. web/games.js ใช้ login, theme, api และ layout เดิม.

## Complete 24TERM

term24.py แยก v1 JSON, v2 form compatibility และ Legacy catalog parser. ใช้ transport อ่านที่ล็อก host และปิด write, TLS, shared request budget และ circuit breaker. game_topup.py จัดการ catalog หลัก v1, draft/image review, pricing floor, snapshot และ reconciliation. SQLite คง cache catalog/balance และคิวติดตาม order ที่ Owner อนุญาต. Scheduler ทำงานแยกจากการ poll สถานะและปิดเป็นค่าเริ่มต้น. หน้า Customer และ Admin อยู่บน shell และ RBAC เดิม; ผู้มีสิทธิ์ Catalog จัดหมวดหมู่, Finance ตั้งราคา, Owner ตรวจสิทธิ์ภาพและอนุมัติวงเงิน. สัญญา purchase ทั้งสองแบบทดสอบแยกจาก network. [Lifecycle](24TERM_ORDER_LIFECYCLE.md)
