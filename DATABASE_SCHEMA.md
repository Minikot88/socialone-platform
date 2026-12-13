# Database Schema

## PostgreSQL V4

`backend/migrations/versions/0001_schema.sql` จับคู่ SQLite schema 7 จำนวน 37 ตารางด้วย BIGINT, identity, PK/FK, unique, indexes และ TIMESTAMPTZ ตามชนิดข้อมูลเดิม เวลาที่ SQLite บันทึกด้วย UTC ถูกนำเข้าเป็น UTC เงินลูกค้าเก็บเป็นสตางค์ ส่วนต้นทุน Provider รักษาข้อความทศนิยมแบบ exact ลำดับ ID จัดต่อจากข้อมูลนำเข้าและ trigger บันทึก order status/price history กลับมาทำงานหลัง import

ใช้ `database/scripts/import_sqlite.py` กับสำเนา standalone ที่ผ่าน SHA-256, integrity และ FK check การนำเข้ารายแถวและตรวจ wallet/ledger อยู่ใน transaction เดียว การ import ซ้ำจากสำเนาเดียวกันคืนสถานะ `already_imported` แยกบทบาท migration กับ app และจำกัดการแก้/ลบ ledger จากบัญชี runtime [ผลซ้อม Migration และ Restore](V4_EXECUTION_REPORT.md)

## SQLite ต้นทาง

ข้อมูลเดิมอยู่ใน users, sessions, services, orders และ ledger. `socialone.migrate` เพิ่ม memberships, coupons, order_events, refills, refunded_orders, demo_payments, checkins, referrals, tickets, announcements, faq, audit_log, price_history, provider_drafts, provider_sync_log, application_settings และ batches

ยอดเงินใช้ integer สตางค์ การสร้าง batch, หักยอด และบันทึก ledger อยู่ใน transaction เดียว ใช้ข้อจำกัด UNIQUE และการตรวจข้อมูลตอน retry. การคืนเครดิตคำสั่งซื้อที่สำเร็จบันทึกใน refunded_orders เพื่อรักษา CHECK ของตารางเดิม

สำเนา baseline อยู่ใน `backups/baseline/panel.sqlite3` การทดสอบตรวจ migration สองรอบ, quick_check และ foreign_key_check


## Schema 4

เพิ่ม staff_roles, permissions, role_permissions, role_assignments และ providers. Entity ที่ใช้ข้อมูลตารางเดิมมี views ได้แก่ wallets, wallet_transactions, order_items, platforms, categories, demo_topups, refunds, provider_services และ notifications. ข้อมูลยอดเงินและรายการเดิมใช้แหล่งจัดเก็บเพียงชุดเดียว. ตาราง roles ของเจ้าหน้าที่ใช้ foreign keys จำกัดการลบบทบาทที่ยังมอบหมายอยู่. Owner เดิมเก็บตาม users.role


## Schema 6: Games

game_products/game_packages ใช้ provider + source + string external IDs. game_orders เก็บ UID, ราคาและชื่อ snapshot. game_price_history, game_sync_log, game_order_events, game_approvals, game_poll_queue และ game_provider_ledger แยกตามหน้าที่. Ledger ลูกค้าใช้ game_order/game_refund ที่มี reference นำหน้าด้วย game:.

## Schema 7 — Complete 24TERM

เพิ่ม game_products.popular, min_price, category, approved_image และ image_note; แยก candidate URL ออกจาก URL ที่ตรวจสิทธิ์แล้ว. game_packages เพิ่ม promotion และ minimum_profit หน่วย satang. game_orders เพิ่ม coupon และ provider_snapshot ของผลจาก v1 ที่ตรวจแล้ว. game_approvals เพิ่ม balance snapshot หน่วย THB ที่ตรวจตอน preflight. ราคา Provider ใช้ Decimal text และยอด retail ใช้ satang. Provider ledger, demo ledger และ provider_balance_snapshots ใช้บัญชีคนละขอบเขต. game_order_events ใช้แสดงผลแจ้งเตือนแบบแยกเจ้าของ. Migration ตรวจชื่อ column ก่อนเพิ่มและรักษาข้อมูลเดิม. ตรวจบน SQLite จริงและสำเนาแล้วใน [รายงาน](24TERM_TEST_REPORT.md).
