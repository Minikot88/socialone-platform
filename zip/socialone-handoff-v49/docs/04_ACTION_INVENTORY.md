# 04 — Source-derived action inventory

Static extraction from the active bundle inputs and extension modules; this includes markup tokens, literal action names, and registered handlers. Runtime-generated actions, form submit, keyboard/touch events, navigation links, delegated events and status-dependent actions must also be verified. This is an inventory, not an executed test result.

## app.js

Actions/handler prefixes: `language`, `menu`, `theme`

Data attributes: `data-action`, `data-cat`, `data-filter`, `data-form`, `data-game`, `data-name`, `data-next`, `data-package`, `data-price`, `data-screen`

## shell.js

Actions/handler prefixes: `menu`

Data attributes: `data-action`

## cyber.js

Actions/handler prefixes: `fav:`, `reset-filters`

Data attributes: `data-action`, `data-cat`, `data-facet`, `data-game`, `data-gear`, `data-gear-pick`, `data-listing`, `data-listing-filter`, `data-listing-pick`, `data-member`, `data-name`, `data-package`, `data-plan`, `data-platform`, `data-platform-pick`, `data-price`, `data-provider`, `data-social`, `data-type-filter`

## motion.js

Actions/handler prefixes: See direct listeners and navigation.

Data attributes: None matched.

## responsive.js

Actions/handler prefixes: See direct listeners and navigation.

Data attributes: None matched.

## mock-store.js

Actions/handler prefixes: See direct listeners and navigation.

Data attributes: None matched.

## mock-actions.js

Actions/handler prefixes: `checkin`, `demo`, `filter-search`, `settings:`

Data attributes: `data-action`, `data-form`, `data-gear-pick`, `data-label`, `data-name`, `data-plan-link`, `data-result-group`

## social-workspace.js

Actions/handler prefixes: `social-`, `social-clear-search`, `social-mode:multi`, `social-mode:single`, `social-platform:`

Data attributes: `data-action`

## topup-checkout.js

Actions/handler prefixes: `topup-confirm`

Data attributes: `data-action`

## order-flow.js

Actions/handler prefixes: `addcart`, `cart-coupon-clear`, `download-receipt`, `pay`

Data attributes: `data-action`, `data-order-pick`

## site-polish.js

Actions/handler prefixes: `copy:`, `member-buy`, `member-cart`

Data attributes: `data-action`, `data-gear-pick`, `data-history-status`, `data-label`, `data-listing-gallery`, `data-listing-index`, `data-listing-pick`, `data-listing-slide`, `data-listing-step`, `data-member`, `data-name`, `data-order-pick`, `data-plan`, `data-plan-link`

## search-ux.js

Actions/handler prefixes: See direct listeners and navigation.

Data attributes: `data-event-id`, `data-gear-pick`, `data-listing-pick`, `data-search-kind`, `data-search-member`, `data-search-plan`, `data-search-social`, `data-search-social-service`, `data-utility-pick`

## utility-services.js

Actions/handler prefixes: `utility-buy`, `utility-cart`

Data attributes: `data-action`, `data-utility-product`, `data-utility-service`

## admin-v15.js

Actions/handler prefixes: `add`, `admin-page-preview`, `catalog-filter`, `catalog-status`, `delete`, `event-clear`, `event-detail`, `inline-add`, `inline-current`, `inline-delete`, `inline-edit`, `inline-list`, `inline-status`, `leave-admin`, `menu`, `op-add`, `op-delete`, `op-edit`, `page-edit`, `page-edit-selected`, `page-reset-selected`, `provider-sync`, `record`, `save-pricing`, `save-site`, `theme`, `ticket-detail`, `ticket-file-download`, `ticket-file-open`

Data attributes: `data-action`, `data-col`, `data-content-id`, `data-event-row`, `data-key`, `data-label`, `data-listing`, `data-listing-pick`, `data-name`, `data-package`, `data-price`, `data-price-example`, `data-pricing`, `data-publish`, `data-screen`, `data-setting-key`

## owner-tools.js

Actions/handler prefixes: `coupon`, `owner-`

Data attributes: `data-label`

## commerce-ops.js

Actions/handler prefixes: `ops-fallback`, `ops-fulfill`

Data attributes: `data-action`, `data-label`

## activities.js

Actions/handler prefixes: See direct listeners and navigation.

Data attributes: `data-activity-filter`, `data-activity-game`, `data-activity-game-name`, `data-activity-market`, `data-activity-subject`, `data-event-id`, `data-game-subject`, `data-gear-pick`, `data-home-activity-scroll`, `data-listing-pick`, `data-poster-fallback`

## QA workflow names (extracted; not pass evidence)

### mock-qa.js

- UX-012: แนบไฟล์ → รายละเอียด → เปิดจากประวัติ
- UX-012: ไม่มีไฟล์แนบ → ไม่แสดงสถานะแนบแล้ว
- UX-012: ชื่อไฟล์ยาวและอักขระพิเศษ
- Admin #98: แสดงชื่อไฟล์ในตารางและรายละเอียด → เปิดเนื้อหา → ดาวน์โหลด
- Admin #98: สิทธิ์ Support / Admin และปฏิเสธลูกค้า
- Admin #98: คำร้องไม่มีไฟล์ และไฟล์รุ่นเดิมมีแต่ชื่อ
- Top-up: UID → แพ็กเกจ → QR → สำเร็จในหน้าเดียว
- Top-up: UID ว่าง → ตรวจสอบ → Test Wallet
- Commerce: Wallet → เติมเครดิต → ตะกร้า → คูปอง → จ่าย → ไม่คืนเครดิตเกม
- V38: ไอคอนลายเส้นทุกแพลตฟอร์มและปลายทาง
- V37: ใบเสร็จเกม → PNG → ประวัติ → ไม่คืนเครดิต
- V37: ตัวอักษรเครดิตชัดเจน และรางสไลด์ไม่แสดง scrollbar
- Commerce: QR → สำเร็จในหน้าเดียว → ประวัติ
- Commerce: สมาชิกดิจิทัล → แพ็กเกจ → เปรียบเทียบ
- Commerce: สมาชิกดิจิทัล → ซื้อทันที → QR → Admin
- Commerce: สมาชิกดิจิทัล → Wallet → กลับแก้ไข
- Commerce: สมาชิกดิจิทัล → ตะกร้ารวม → ชำระเงิน
- Commerce: สมาชิกดิจิทัล → ตรวจราคาและปิดขาย
- Commerce: สมาชิกดิจิทัล → ทุกแพลตฟอร์มและแพ็กเกจ
- Commerce: สมาชิกดิจิทัล → สั่งซื้อซ้ำ
- Commerce: สต็อก → บัญชี → ส่งมอบ → ลองใหม่ → วันหมดอายุ
- Admin: Provider สำรองประเภทเดียวกัน → เส้นทางจำลอง
- คำร้อง → แชท → ประวัติ
- Admin CRUD → รายการใหม่ → แก้ไข → ลบ
- Admin #92: CRUD กิจกรรม → โปสเตอร์หน้าเติมเกม
- บัญชีจำลอง → แก้โปรไฟล์ → ออกจากระบบ
- บริการ Social → คำขอ → ประวัติ
- Social workspace → แพลตฟอร์ม → หลายลิงก์ → คำนวณราคา
- ไม่พบผลลัพธ์จริง
- ผลค้นหาและตัวกรอง
- Admin search แยกจากลูกค้า
- คำค้นหาไม่แยกพิมพ์ใหญ่เล็กและช่องว่าง
- ค้นหาสมาชิกและเปิดแพ็กเกจ
- ค้นหาแพลตฟอร์มโซเชียล
- ตัวกรองราคา
- Offline retry กลับหน้าก่อนหน้า

### activity-audit.js

- หน้าแรก: โปสเตอร์ 16:9 และข้อมูลเผยแพร่
- หน้าแรก: Carousel ซ้ายขวา + คีย์บอร์ด
- Auto-play: ไม่มีปุ่มหยุด และพักเมื่อลากหรือชี้
- Auto-play: ตัวจับเวลาจริงและพักเมื่อชี้
- หน้าแรก: ตลาดเกม ไอดีเกม อุปกรณ์ และปุ่มทุกสไลด์
- แค็ตตาล็อกเกม: เลื่อนต่อเนื่อง ค้นหา กรอง เรียง และเปิดเกม
- แพ็กเกจเติมเกม: เครดิต ราคา และยอดสรุป
- คำสั่งซื้อเติมเกม: ไม่แสดงกล่องคืนเครดิต
- ประวัติคำสั่งซื้อ: ตาราง ค้นหา กรอง และดูรายละเอียด
- บริการโซเชียล: หักเครดิต ตรวจยอดไม่พอ บันทึกธุรกรรม
- Admin → หน้าแรก: เพิ่มภาพ/ลำดับ/ซ่อน/เผยแพร่/ลบ
- Admin layout + filter + modal
- เกม 12 เกม × เทียบ ID, ชื่อ, ภาพ, สัดส่วน และกิจกรรมรวม
- สร้าง/อัปโหลดจริง/ดู/แก้ไข/เปลี่ยนเกม/ซ่อน/เผยแพร่/ลบ
- กำหนดเวลาและสถานะ (ร่าง/หยุด/รอ/หมดอายุ)
- ข้อผิดพลาดฟอร์ม/ไฟล์ผิดชนิด/ไฟล์เสีย/ไฟล์ใหญ่/ล้างรูป/คลังสื่อ/URL
- คูปอง: ตรวจรหัสซ้ำ, ส่วนลด, หมดอายุ, ไม่ปนกิจกรรม
- ทุกแถว: ดู/แก้ไข/ซ่อน/เผยแพร่/ลบ/ยกเลิก

### ux-review.js


## Additional manual coverage

- All routes and inline admin modes, external link targets, browser back/forward, forms/validation, dialogs focus and escape, select, toggle, search, sort, filter, clipboard, upload/download, cart/wallet, modal lifecycle, theme persistence, all empty/error/denied/offline cases; retry, duplicates, reload persistence, schedule changes, and inventory states.
- 17 viewports × two themes; every available action in each state. Include carousel arrows, touch and keyboard, auto advance, swipe, pointer hover/resume and reduced motion. No visible pause button or horizontal scrollbar (respect reduced motion and focus).
