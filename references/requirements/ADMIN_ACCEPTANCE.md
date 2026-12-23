> Historical acceptance record for the retired implementation. All PASS claims below refer only to that old runtime and are not evidence about the approved Nuxt/Nest foundation. Do not use this document to reintroduce Python, SQLite, Alembic, Celery or legacy backend implementation.

# SocialOne Admin Center

หน้า Admin อยู่ที่ `/v4/th/admin` ใน V4 และอ่านข้อมูลจาก PostgreSQL ผ่าน API ตามสิทธิ์ของบัญชี หน้าจัดการเฉพาะทาง เช่น สต็อก เนื้อหา SEO และ Support เปิดได้จากเมนูที่เกี่ยวข้อง

## ผลรายเมนู

| เมนู | PostgreSQL | ผลเปิดเมนูและอ่าน API | การจัดการที่รองรับ |
| --- | --- | --- | --- |
| Business Dashboard | `users`, `orders`, `game_orders`, `shop_orders`, `shop_products`, `test_deposits`, `tickets`, `audit_log` | ผ่าน | สรุปตามสิทธิ์ รวมยอดขาย Digital Shop ใน Test Wallet |
| Customer Management | `users`, `memberships`, `role_assignments`, `sessions` | ผ่าน | เปลี่ยนระดับสมาชิก ระงับและเปิดบัญชี ระงับหลายบัญชีพร้อมยกเลิกเซสชัน |
| Roles and Permissions | `staff_roles`, `role_permissions`, `permissions`, `role_assignments` | ผ่าน | Owner สร้าง แก้ ลบบทบาทที่ไม่มีผู้ใช้ มอบและถอนบทบาท |
| Providers | `providers`, `admin_provider_schedules`, ตาราง snapshot และ sync log เดิม | ผ่าน | เปิด พัก และปรับรอบ Scheduled Sync ของ 24term และ 24Social ตั้งแต่ 5 ถึง 1,440 นาที |
| Games | `game_products` | ผ่าน | แก้หมวดหมู่เกม เกมจาก Provider มาจาก snapshot |
| Packages | `game_packages`, `game_price_history` | ผ่าน | กำหนดราคาคงที่ Markup บาทหรือเปอร์เซ็นต์ เผยแพร่โดย Owner และหยุดเผยแพร่หลายรายการ |
| Services | `services`, `provider_drafts`, `social_catalog`, `admin_publication_reviews` | ผ่าน | สร้างและแก้ฉบับร่าง ตั้งราคาและ Markup ส่งตรวจ อนุมัติ และหยุดเผยแพร่หลายรายการ |
| Products | `shop_products`, `shop_inventory`, `admin_publication_reviews` | ผ่าน | บันทึกสินค้า ตั้งราคาและ Markup ส่งตรวจ อนุมัติ และเก็บถาวรหลายรายการ |
| Inventory | `shop_inventory`, `shop_reservations`, `inventory_adjustments` | ผ่าน | เพิ่มรหัสเข้าสต็อกและถอนรายการที่ยังว่าง แสดงจำนวนพร้อมขายจากสต็อกจริง |
| Orders | `orders`, `game_orders`, `shop_orders`, `refunded_orders` | ผ่าน | ดูสถานะรวมและดำเนินรายการ Social TEST ตามสถานะเดิม |
| Payments | `demo_payments`, `test_deposits` | ผ่าน | ดู Test Payments และตรวจสอบรายการ Sandbox ผ่านเครื่องมือเดิม |
| Wallets | `users`, `ledger`, `test_wallet_adjustments` | ผ่าน | ปรับ Test Wallet พร้อมเหตุผลและรหัสป้องกันการทำซ้ำ |
| Refunds | `shop_refund_requests`, `shop_refunds`, `ledger`, `test_deposit_refunds` | ผ่าน | ตรวจรายการและอนุมัติคืน Test Wallet ของ Digital Shop จากคำขอ |
| Pricing | `price_history`, `game_price_history`, `social_catalog_prices`, ตารางแค็ตตาล็อก | ผ่าน | ดูราคาปัจจุบันและประวัติราคา เจ้าหน้าที่การเงินแก้ราคาแพ็กเกจได้ |
| Promotions | `coupons` | ผ่าน | สร้างและแก้คูปอง เปิด ปิด และปิดหลายรายการ |
| Membership | `memberships`, `users` | ผ่าน | สร้าง แก้ และลบระดับที่ไม่ได้ใช้งาน ระดับเริ่มต้นยังคงใช้ได้ |
| Content | `market_articles`, `media_assets`, `admin_publication_reviews` | ผ่าน | แก้ฉบับร่างข่าวและรูป ส่งตรวจ อนุมัติ ตั้งเวลาเผยแพร่ข่าว เก็บถาวรข่าวหรือปิดรูปหลายรายการ |
| SEO | `localized_content`, `seo_redirects`, `search_page_policy` | ผ่าน | จัดการฉบับแปล Redirect และนโยบาย Sitemap ผ่านเครื่องมือ SEO |
| Notifications | `market_outbox`, `market_notifications` | ผ่าน | ดูผลส่งในแอปและส่งรายการที่ล้มเหลวเข้าคิวใหม่ |
| Support | `tickets`, `ticket_details`, `ticket_messages` | ผ่าน | เปิดคิวงาน ตอบ มอบหมาย และเปลี่ยนสถานะผ่าน Support Desk |
| Reports | ตาราง Orders, Payments, Refunds และ Support | ผ่าน | ค้นหาและดาวน์โหลด CSV สรุปตามหมวดธุรกิจ |
| System Administration | `audit_log`, `alembic_version`, `sqlite_imports` | ผ่าน | Owner ตรวจสถานะฐานและ Audit Log เครื่องมือสำรอง PostgreSQL ใช้คำสั่ง Local เดิม |

## สิทธิ์ การอนุมัติ และข้อมูลส่วนบุคคล

- ตรวจสิทธิ์ฝั่ง API จากเซสชันปัจจุบันทุกคำขอ การเขียนต้องมี CSRF token ทดสอบ Owner และบัญชีเฉพาะสิทธิ์ Catalog, Finance, Support, Reports, Publish, Users รวมทั้งลูกค้าและผู้ที่ยังไม่เข้าสู่ระบบ
- ผู้ส่งตรวจและผู้อนุมัติเป็นคนละบัญชี การอนุมัติใช้ฉบับที่ส่งตรวจและขอให้ส่งใหม่เมื่อแก้ไขฉบับร่างหลังส่ง Queue รองรับสินค้า ข่าว รูป และบริการในฐาน V4 ส่วน 24Social ใช้ขั้นอนุมัติของแค็ตตาล็อกเฉพาะทางภายใต้สิทธิ์ Publish
- ชุดทดสอบเดิมที่ทำงานกับฐาน Fixture แยกยังใช้การเผยแพร่โดย Owner เพื่อประกอบการทดสอบได้ โหมดใช้งาน Local ปกติต้องผ่านขั้นอนุมัติ
- CSV ใช้หมวดและตัวชี้วัดที่กำหนดไว้ มีจำนวนและยอดรวม ยอดเงินในกลุ่มที่มีรายการต่ำกว่า 5 รายการถูกเว้นไว้ CSV ไม่มีชื่อ อีเมล รหัสบัญชี ลิงก์เป้าหมาย เลขอ้างอิงรายธุรกรรม หรือรหัสส่งมอบสินค้า
- Audit ใช้ประเภทเหตุการณ์ รหัสอ้างอิงภายใน ผู้ดำเนินการ และเวลา หน้าตรวจ Audit แสดงเฉพาะช่องที่จำเป็น การเปลี่ยนราคา สถานะ สต็อก การอนุมัติ สิทธิ์ และกำหนดซิงก์มี Audit หรือประวัติธุรกรรมกำกับ

## ขอบเขตการตรวจ

- Backend regression ผ่าน 166 รายการ ชุด Customer Care ที่ต้องใช้ PostgreSQL แยกผ่านอีก 5 รายการ ตรวจซ้ำเฉพาะ Admin, Publication, 24Social Catalog และ International ผ่าน 22 รายการ
- Frontend ผ่าน TypeScript, ESLint, client build, SSR build และ Vitest 26 รายการ ส่วน Backend ที่แก้ผ่าน Ruff และ Pyright
- ผ่านการเปิดครบ 22 เมนูใน Chrome และตรวจว่าแต่ละเมนูอ่าน API ของตนสำเร็จด้วย Owner ทดสอบ Catalog Editor สร้างบริการพร้อม Markup ผู้อนุมัติอีกบัญชีเผยแพร่ และลูกค้าถูกปฏิเสธที่หน้า Admin ทดสอบหน้าจอมือถือและดาวน์โหลด CSV จากหน้า Reports
- API ตรวจการค้นหา ตัวกรอง การเรียง การแบ่งหน้า การระงับสิทธิ์ และการจัดการแบบกลุ่ม ตรวจรหัสสต็อกไม่ปรากฏในรายการ Inventory หรือ Audit และตรวจการอนุมัติทั้ง 4 ชนิด
- Scheduled Sync ทดสอบการบันทึกรอบ งานถึงกำหนด การป้องกันรันซ้ำในรอบ และการพัก โดยจำลองการอ่าน Provider การรัน Celery ผ่าน Redis และการซิงก์จริงกับ Provider ยังไม่ยืนยันในรอบนี้
- เงินฝากและคืนเงินที่ผูกกับ Merchant จริง การเปิดใช้กับข้อมูลธุรกิจจริง และ Production ยังอยู่นอกผลรับรองชุดนี้
- รายการการเงินและ Audit ใช้คำสั่งตามวงจรธุรกิจพร้อมเก็บประวัติ เมนูรายงานและ Dashboard ใช้อ่านและส่งออก การสมัครบัญชียังใช้ขั้นตอนลูกค้า ส่วน Catalog ที่มาจาก Provider ใช้การซิงก์และเปลี่ยนสถานะ

## จุดตรวจซ้ำ

- `backend/tests/test_admin_center.py` มีการทดสอบสิทธิ์ ตาราง เมนู และการเปลี่ยนสถานะแบบเจาะจง
- `tests/e2e/admin_center.py` ใช้ Chrome บน API แบบ loopback และฐาน PostgreSQL แยกชื่อ `socialone_restore_v4`
- FastAPI OpenAPI แสดง API ที่ขึ้นต้นด้วย `/api/v1/admin-center` รายการใช้ `q`, `status`, `sort`, `direction`, `page`, `size` และคำสั่งแบบกลุ่มจำกัด 50 รายการต่อชุด
- ไฟล์ SQLite schema 7 นำเข้าที่ revision `0001_sqlite7` ก่อนอัปเกรดไปยัง Alembic head การอัปเกรดเพิ่มตาราง Admin และสิทธิ์ `publish` กับ `reports` โดยใช้ข้อมูลธุรกิจเดิม
