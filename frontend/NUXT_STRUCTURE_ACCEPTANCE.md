# SocialOne Nuxt Structure Acceptance

## สถานะ

Frontend Acceptance: **PARTIAL** ณ 22 ธันวาคม 2569 บน Windows Local ไม่มีการทำธุรกรรมจริง ไม่มีการเปลี่ยน Backend, Database, Provider หรือ Infrastructure

## โครงสร้างและการทำงาน

ก่อนเปลี่ยน source อยู่ใน `frontend/src` และ Nuxt ใช้ router แบบประกอบ route เดิม หลังเปลี่ยน Nuxt 4 ใช้ `app/pages` ประกอบหน้า, `app/features` เก็บ UI และบริการรายฟีเจอร์, `app/components` เก็บส่วนใช้ร่วม, `app/layouts` ดูแล shell, `app/adapters/http` และ `app/adapters/mock` แยก API จริงกับข้อมูลจำลอง, `app/stores` เก็บสถานะฝั่งผู้ใช้ และ `i18n/locales` เก็บคำแปล

มี route composition 54 ไฟล์ ไม่เท่ากับหน้าที่ผ่านตรวจรับ 54 หรือ 110 หน้า ระบบยังรักษา business URL เดิมและเส้นทาง compatibility สำหรับ V49 การค้นหาแสดงหน้าผลค้นหาโดยเฉพาะ การเปลี่ยนธีมรองรับ hydration และข้อมูลจำลองจำกัด loopback เท่านั้น

## หลักฐานการทดสอบ

- TypeScript และ ESLint ผ่าน
- Vitest 1,149 tests ผ่านจาก 154 ไฟล์ มีคำเตือนจาก jsdom เรื่อง canvas และ router injection ในชุดทดสอบเก่า
- Nuxt build และ local fixture build ผ่านบน Windows การ trace dependencies ของ Nitro ถูกปิดเฉพาะ Windows เพราะเครื่องทดสอบสร้าง symlink ไม่ได้ จึงต้องมี dependencies ที่ติดตั้งแล้วตอนรัน Linux ยังคงใช้ tracing ตามปกติ ไม่ได้ตรวจ Linux production artifact
- Playwright ผ่าน 18 user/admin workflow cases, 9 admin persistence cases และ 3 editorial cases รวม 30 cases บน Chromium, Firefox และ WebKit
- PWA registration และ offline smoke ผ่านบน Chromium
- ภาพอ้างอิง 440/440 ภาพจากเว็บไซต์ V49 ในสองธีมและสองขนาด ส่วน candidate มี 324 ภาพสำหรับ 81 routes ที่จับคู่ได้ ภาพถูกเก็บใน `.local-tools` บนเครื่องทดสอบ และผล capture อยู่ใน `qa-artifacts/nuxt-structure-20261222/`
- การเทียบภาพพบความต่างใน search, hero, editorial cards และ admin header/navigation โดยแก้ search ให้ไม่แสดงหน้าแรกต่อท้ายแล้ว ยังไม่มีหลักฐาน Visual Parity ครบ 110 หน้า

## Responsive และ Action

เป้าหมาย 110 × 17 × 2 × 3 = 11,220 กรณี รายละเอียดอยู่ใน [layout summary](qa-artifacts/nuxt-structure-20261222/layout-summary.json) และ [layout results](qa-artifacts/nuxt-structure-20261222/layout.jsonl)

| Browser | Light | Dark | ยังไม่มี route |
| --- | ---: | ---: | ---: |
| Chromium | 1,377 | 1,377 | 986 |
| Firefox | 1,377 | 1,377 | 986 |
| WebKit | 1,377 | 1,377 | 986 |

รวม layout ผ่าน 8,262 ล้มเหลว 0 และยังไม่มี route 2,958 กรณี การตรวจ layout ตรวจ heading, theme, overflow, broken images และ dialog bounds จึงไม่ใช้แทนการตรวจภาพหรือ workflow

[Canonical targets](qa/canonical-targets.json) มี candidate 81/110 และ missing 29/110 ส่วน [Action inventory](qa/v49-action-candidates.json) มี 188 static candidates สถานะ NOT_VERIFIED จำนวน Action ทั้งหมดรวม dynamic, modal และ workflow ยังไม่ทราบ จึงยังสรุป pass/fail ราย Action ทั้งหมดไม่ได้ ชุด workflow ข้างต้นตรวจเฉพาะกรณีที่ระบุในไฟล์ JSON ไม่ครอบคลุมทุก Action

## งานค้าง

1. จับคู่และพัฒนาหน้า canonical ที่ขาด 29 หน้า พร้อมตรวจผล Action, modal, form, validation, CRUD, error และ offline รายรายการ
2. ตรวจภาพเทียบ V49 รายหน้าทั้ง user/admin และแก้ความต่างที่พบ รวมถึง accessibility, animation และ touch ในทุก workflow
3. ยืนยัน API contract และ SSR บน backend ที่ได้รับอนุญาตในอนาคต งาน migration และ rollback อยู่ใน [ARCHITECTURE](../ARCHITECTURE.md)
4. ตรวจ Linux production build ในรอบที่ได้รับอนุญาต ไม่มีการ deploy ในรอบนี้

## ทดสอบในเครื่อง

เปิดจากโฟลเดอร์ `frontend` ด้วย `pnpm dev` ที่ `http://127.0.0.1:5175/v4/` หรือใช้ local fixture build ตามคำสั่งใน README ของ frontend หากต้องการ workflow จำลองโดยไม่เชื่อม API การทดสอบรอบนี้ใช้ `http://127.0.0.1:5176/v4/` พร้อม `VITE_LOCAL_FRONTEND=1` และ dependencies บนเครื่อง

หลักฐาน JSON ของ workflow และ PWA อยู่ใน `qa-artifacts/nuxt-structure-20261222/` ผลการทดสอบจำลองไม่ยืนยันความถูกต้องของการเงินหรือ provider จริง
