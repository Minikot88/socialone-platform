# SocialOne Frontend Acceptance — 2026-12-22

## ตรวจซ้ำบน Windows — 2026-12-26

ใช้ checkout `D:\git\socialone-platform` บน `main` ที่เริ่มจาก `3d0bed7ad75b6162a8dd22829af319f9a5d4b7af` งานรอบนี้เพิ่ม Nuxt routes ของหน้าข้อมูลธุรกิจและนโยบาย ใช้เนื้อหาที่ผ่านการเผยแพร่จาก public snapshot เดิม แสดงข้อความรอตรวจเมื่อยังไม่มีเนื้อหา และให้ URL ที่ไม่มีอยู่ตอบ HTTP 404 พร้อมหัวข้อหน้าและลิงก์กลับหน้าหลัก หน้า fixture ใช้ `noindex` และไม่ส่ง canonical URL

แก้ canonical candidates 68–71 ให้เข้าหน้าข้อกำหนด ความเป็นส่วนตัว คืนเงิน และส่วนเปิดเผยข้อมูล Affiliate ตามลำดับ เพิ่ม candidate 103 จาก wishlist ที่ว่างจริง รวมเป็น 96 จาก 110 IDs ตรวจพบความต่างของ hierarchy และการนำทางกับ V49 ในการเปรียบเทียบหน้าข้อกำหนดที่ 390 พิกเซล ผลตรวจ layout จึงยังไม่ครอบคลุม Visual Parity หรือ Action Parity ทั้งระบบ

ใช้ Windows PowerShell และ fixture ที่ bind `127.0.0.1` กำหนด `VITE_LOCAL_FRONTEND=1` ตอน `pnpm.cmd build` และ `HOST=127.0.0.1` ตอนรัน `node .output/server/index.mjs` ชุดตรวจ `scripts/nuxt-complete-workflows.mjs` เลือก browser ด้วย `APP_ENGINE` และเก็บผลในตำแหน่งที่กำหนดด้วย `APP_QA_OUTPUT`

Workflow ผ่าน 15 กรณีต่อ browser บน Chromium, Firefox และ WebKit รวม 45 กรณี ครอบคลุมสมาชิก เช็กอิน คัดลอก Referral code นโยบาย SEO หน้า 404 และการตรวจ accessibility เฉพาะส่วนเนื้อหานโยบาย Chromium ผ่าน PWA offline fallback HTTP 503 ชุดตรวจ layout รอบ Phase 09 ผ่าน 9,792 กรณีจาก 11,220 กรณีใน 17 ขนาด สองธีม สาม browser โดย 1,428 กรณียังไม่มีการจับคู่หน้าจอ เก็บผลทดสอบไว้ใน `.local-tools/windows-continuation`

Nuxt build, typecheck และ ESLint ผ่าน Vitest ผ่าน 1,150 กรณีใน 154 ไฟล์โดยใช้ `--maxWorkers 4` ชุด `backend/tests` ผ่าน 1,010 กรณีและข้าม 238 กรณี รวมถึงชุด integration ที่ต้องใช้ฐาน rehearsal แยก

ตรวจ handoff V49 บน loopback แบบอ่าน DOM ครบ 110 IDs ที่ความกว้าง 390 และ 1,440 พิกเซล พบ 3,405 control instances จาก 220 screen views และ 746 ค่า `data-action` ที่แตกต่างกัน ผลใน `v49-visible-action-inventory.json` ครอบคลุมเฉพาะ control ที่ปรากฏก่อนทำ action ยังต้องตรวจเมนูและ modal ที่เปิดภายหลัง รวมถึง action แบบ keyboard, touch และ delegated event

สถานะ **PARTIAL** บน main ต่อจาก d1bd792848b1c8395362e56f2c078fec9fdb67a8 ใช้ Nuxt 4 และโครงสร้าง feature-based เดิม ไม่มีการเปลี่ยน Backend, Database, Provider หรือ Infrastructure และไม่มีธุรกรรมจริง

## Source และผลที่ทำ

- เพิ่มหน้าสมาชิก Referral และ Daily Check-in เชื่อม benefits และ check-in เดิม พร้อมสถานะหลังบันทึก
- เพิ่มหน้าจัดการประกาศไอดีเกมพร้อมตรวจข้อมูลหลักฐาน คิวตรวจ การอนุมัติ เก็บถาวร และถอนความยินยอม ผ่าน API เดิม
- เพิ่มหน้าประวัติซิงก์และทางเข้าจัดการ product feeds ใช้สิทธิ์เดิม
- เพิ่มรายละเอียดบริการจาก URL และการคืน focus เพิ่มทางรายงานประกาศผ่าน support สำหรับลูกค้า
- เพิ่มสรุปยืนยันเติมเกมและผลรายการจำลอง เพิ่มหน้าตารางเปรียบเทียบข้อเสนอที่เลือก และปรับรายละเอียดบทความ กิจกรรม สกิน
- เพิ่มข้อมูลจำลองที่แยกจากข้อมูลปกติสำหรับทดสอบประกาศและข้อเสนอ ไม่มีลิงก์ไปทำธุรกรรมจริง
- ปรับ test harness ให้ติดตั้ง Pinia และจำลอง router ตามการใช้งานจริง แก้การซ้อน template ที่ทำให้หน้าเปรียบเทียบว่าง

## Screen และ Action

[Canonical targets](qa/canonical-targets.json) จับคู่ได้ 95/110 IDs สำหรับตรวจ layout รวม 77 User และ 33 Admin ในขอบเขตเป้าหมาย ตัวเลขนี้คือ candidate mapping ไม่ใช่จำนวนหน้าที่ผ่านครบทุกข้อ บาง ID ใช้ route เดียวกันและยังต้องตรวจสถานะของ workflow แยก

ยังไม่มี mapping ที่ตรวจรับครบสำหรับ 5, 9, 10, 11, 12, 19, 20, 21, 33, 34, 100, 103, 104, 105, 106 โดย 9 และ 10 มีหน้าสรุปและผล pending ใน workflow ที่ทดสอบแล้ว แต่ยังไม่มี state setup ของ matrix ราย ID ส่วน 19–21 มีรายละเอียดและช่องทางติดต่อ/ส่งรายงานบางส่วน ต้องทดสอบครบกับประกาศจริงที่ได้รับอนุญาตและตรวจขั้นตอนติดต่อเพิ่มเติม

ยังขาดสัญญา API สำหรับ customer reviews, email verification, MFA และ audit log แบบครบรายการ ส่วน empty/error/offline/denied มีพฤติกรรมในบางบริบทแต่ยังไม่ได้ตรวจเป็น canonical state ทุกเงื่อนไข

[Action candidates](qa/v49-action-candidates.json) มี literal candidates 188 รายการ ยังไม่ครอบคลุม dynamic actions ทั้งหมด [รายการที่ผูกกับผลทดสอบ](qa/verified-actions.json) มี 14 รายการ ผ่าน 13 และบางส่วน 1 รายการ การกรอง sync ยังไม่ทดสอบข้อมูลที่มีรายการจริง จึงยังไม่สามารถสรุปจำนวน Action ทั้งหมดหรืออัตราผ่านทั้งระบบได้

## ผลทดสอบหลังแก้ไข

| รายการ | ผล |
| --- | --- |
| Nuxt typecheck / ESLint | PASS |
| Vitest | 1,149/1,149 ผ่าน 154 ไฟล์ |
| Nuxt build ปกติและ fixture | PASS บน Windows |
| Chromium | layout 3,230 ผ่าน / 510 ไม่มี mapping |
| Firefox | layout 3,230 ผ่าน / 510 ไม่มี mapping |
| WebKit | layout 3,230 ผ่าน / 510 ไม่มี mapping |
| รวม 17 ขนาด สองธีม | 9,690 ผ่าน / 1,530 ไม่มี mapping จาก 11,220 |
| Workflow | 30 กรณีใหม่, 18 application, 9 admin และ 3 editorial ผ่าน รวม 60 กรณี |
| PWA | Chromium offline fallback 503 ผ่าน |
| Accessibility และ motion | ผ่าน axe เกณฑ์ serious/critical และ keyboard/reduced motion ในหน้าที่ทดสอบ ยังไม่ครบทุกหน้า |

หลักฐานอยู่ใน [layout summary](qa-artifacts/complete-20261222/layout-summary.json), [layout cases](qa-artifacts/complete-20261222/layout.jsonl), [new workflows](qa-artifacts/complete-20261222/new-workflows.json), [application workflows](qa-artifacts/complete-20261222/workflows.json), [admin workflows](qa-artifacts/complete-20261222/admin-workflows.json), [editorial](qa-artifacts/complete-20261222/editorial-workflows.json) และ [PWA](qa-artifacts/complete-20261222/pwa-smoke.json)

Layout ตรวจ heading, overflow, ภาพเสีย, modal bounds และ console เฉพาะหน้าที่จับคู่ได้ ผลนี้ยังไม่รับรอง Visual หรือ Functional Parity จำนวน modal และ workflow ทั้งระบบยังไม่ทราบ มีการทดสอบ social detail dialog และ workflow ที่ระบุในไฟล์หลักฐาน

## Visual และข้อจำกัด

เปิดเว็บไซต์ V49 แบบอ่านอย่างเดียวผ่าน Chromium จับภาพ 440/440 ในสองธีมสองขนาด [รายการ capture](qa-artifacts/complete-20261222/reference-captures.json) ใช้ QA session เพื่อกันโหมด Admin ค้างจากหน้าก่อน ภาพอ้างอิงและภาพแอปอยู่ใน `.local-tools/v49-reference-qa-20261222` และ `.local-tools/nuxt-visual-20261222` ตามลำดับ

ตรวจภาพคู่ desktop ทั้งสองธีมของ 95 IDs ที่มี mapping ผ่านภาพรวมและตรวจภาพเต็มบางหน้า พบความต่างด้าน navigation, hero, ภาพ editorial, ความหนาแน่นของ Admin และข้อมูลในตาราง จึงยังไม่ผ่าน Visual Parity ภาพย่อสำหรับเทียบอยู่ใน `.local-tools/visual-review-complete-20261222` ยังไม่ได้ตรวจภาพเต็มและ workflow ทุกขนาดครบชุด

ไม่พบ `SocialOne_Preferred_Design_References.zip` ใน Project Root และโฟลเดอร์ย่อยที่ค้นหา ใช้ภาพและโลโก้ที่มีอยู่ในโครงการตามเดิม

## Security และ Performance

ตรวจการใช้ CSRF ในการแก้ข้อมูล การตรวจ schema ของประกาศ การจำกัด URL ติดต่อ การแยก fixture บน loopback และ permission-aware UI โดย API ยังคงบังคับสิทธิ์จริง ไม่มีการเพิ่มการเก็บรหัสผ่านหรือ token ใน LocalStorage

Build ผ่านทั้งสองโหมด มีคำเตือน sharp บน Windows และการ trace ของ Nitro ถูกปิดเฉพาะ Windows การวัด Core Web Vitals, memory leak ระยะยาว, link audit, contrast และการตรวจ security ทุกหน้าที่ยังไม่ครบต้องดำเนินต่อ

## ปัญหาที่แก้และงานถัดไป

ก่อนแก้ หน้าเปรียบเทียบว่างในทั้งสาม browser หลังแก้ตรวจจำนวนคอลัมน์และชื่อข้อเสนอผ่านครบสาม browser ชุด unit เดิมพบปัญหา Pinia/router และผลค้นหา fixture หลังปรับ harness และ expectations ให้ตรงกับข้อมูลใหม่ผ่าน 1,149 รายการ

ขั้นถัดไปให้ทำ state setup สำหรับ IDs ที่ยังขาด ตรวจ action และ modal จาก V49 ทุกตัว ยืนยันสัญญา API ที่ขาด และตรวจ visual รายหน้าพร้อมขนาดจริง ก่อนพิจารณา PASS

Local test URL `http://127.0.0.1:5178/v4/` เป็น fixture build สำหรับเครื่องนี้เท่านั้น สามารถรันด้วย `VITE_LOCAL_FRONTEND=1` ตอน build และกำหนด HOST เป็น `127.0.0.1` ตอนรัน
