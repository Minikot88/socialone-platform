# SocialOne Nuxt transition — 2026-12-22

**Frontend Acceptance: PARTIAL** ข้อมูลตรวจรับเป็นผล local หลังเปลี่ยน frontend บนฐาน `346721d` ไม่มีการ deploy หรือทำธุรกรรมจริง

## Architecture และขอบเขต

Nuxt 4 เป็น application หลักที่ `/v4/` ใช้ Vue 3, TypeScript, Vite, Tailwind, Pinia, TanStack Query, Zod/VeeValidate, VueUse, Motion, Nuxt Image และ Nuxt i18n พร้อม PWA เดิม นำ route guards, components, assets และ REST adapter เดิมกลับมาใช้ Public rendering ใช้ SSR โดยเปิด public snapshot origin ได้ผ่าน runtime configuration หน้า private ใช้ session และ client navigation เดิม

Node/NestJS/Fastify/Prisma/PostgreSQL/Redis/BullMQ และ Kubernetes เป็นแผนอนาคต อ่าน compatibility, ลำดับ migration และ rollback ใน [ARCHITECTURE.md](../ARCHITECTURE.md) และ [Master V4](../SOCIALONE_MASTER_V4.md) ยังไม่เปลี่ยน backend, database, provider หรือ infrastructure

## หลักฐานหลังแก้ไข

| รายการ | ผล |
| --- | --- |
| Nuxt build ปกติและ local fixture build | ผ่านทั้งสองแบบ |
| TypeScript / ESLint | ผ่าน |
| Vitest | 1,146 ผ่าน จาก 153 files |
| Workflow | 9 scenarios × 3 engines ผ่าน รวม 27 รอบ |
| PWA | Chromium ลงทะเบียนบน loopback และ offline ตอบ 503 ผ่าน |
| Accessibility / Motion | axe และ keyboard ผ่านในหน้าที่เลือกทดสอบทั้งสาม engines รวม reduced-motion และ theme persistence; ยังไม่ครอบคลุมทุกหน้า |
| State | ตรวจ cart, profile, wishlist, notifications, mock orders, admin draft/review และ affiliate network หลัง reload ใน workflow ที่ระบุด้านล่าง |
| Visual parity | PARTIAL มีภาพเทียบจริงและตรวจตัวอย่างทั้ง light/dark, desktop/mobile พบความต่างด้าน navigation, ข้อมูลและ layout ของ Admin และหน้า generic |

หลักฐาน machine-readable อยู่ใน [qa-artifacts](qa-artifacts/nuxt-transition-20261222/) โดย `workflows.json`, `admin-workflows.json`, `pwa-smoke.json` และ `layout-summary.json` มาจาก build ล่าสุด ส่วน `before-summary.json` เก็บผลก่อนแก้ที่หยุดเมื่อพบปัญหา ไม่ใช้เป็นผลผ่าน

## Canonical และ responsive

ตรวจรายการ V49 110 IDs แบ่ง User 77 และ Admin 33 จับคู่ candidate ได้ 81 IDs (User 52, Admin 29) ยังขาด 29 IDs การจับคู่เป็นเพียงจุดเริ่มตรวจ ยังไม่มีหลักฐานว่า 81 หน้าครบทุก feature ตาม canonical

| Engine | Light ผ่าน layout | Dark ผ่าน layout | ไม่มีหน้าจอเทียบ |
| --- | ---: | ---: | ---: |
| Chromium | 1,377 | 1,377 | 986 |
| Firefox | 1,377 | 1,377 | 986 |
| WebKit | 1,377 | 1,377 | 986 |
| รวม | 4,131 | 4,131 | 2,958 |

`layout.jsonl` มี 11,220 แถว จาก 17 ขนาด × 2 ธีม × 3 engines ตรวจ layout ของ candidate 8,262 กรณี ผ่าน 8,262 ไม่ผ่าน 0 และไม่มี candidate 2,958 กรณี ผลนี้ตรวจ heading, theme, overflow, broken images และ dialog width ตาม script ไม่ใช่ผล visual parity หรือการตรวจทุก action ไม่มี console error ที่จับได้ใน matrix นี้

IDs ที่ยังไม่มี candidate คือ `4, 5, 9, 10, 11, 12, 15, 19, 20, 21, 23, 24, 27, 28, 33, 34, 43, 44, 55, 57, 59, 78, 83, 87, 100, 103, 104, 105, 106` ดู [canonical targets](qa/canonical-targets.json)

เก็บภาพ V49 440 ภาพจาก 110 IDs × 2 ธีม × 2 ขนาด ตาม `reference-captures.json` และสร้างภาพ candidate สำหรับ 81 IDs ใน Chromium ที่ 390 และ 1440 px ภาพและ contact sheets อยู่ใน `.local-tools/v49-reference-20261222`, `.local-tools/nuxt-visual-20261222` และ `.local-tools/nuxt-visual-comparison-20261222` ซึ่งไม่รวมใน Git ตรวจภาพตัวอย่างหน้าแรก ค้นหา กิจกรรม แค็ตตาล็อก และ Admin พบความต่างด้านโครงสร้างและเนื้อหา ยังไม่ได้รับรองภาพทุก ID หรือทุกขนาด

ชุด `SocialOne_Preferred_Design_References.zip` ไม่พบใน project root หรือชุดส่งมอบที่ค้นได้ ตรวจภาพจาก `SocialOne_V49_Images/03_Design_References` และ `SOCIALONE_APPROVED_VISUAL_REFERENCE` ที่มีอยู่ และใช้ signature background ที่พบใน assets

## Action และ workflow

สกัด action literals ได้ 188 candidates ใน [รายการ](qa/v49-action-candidates.json) ทั้ง 188 ยังไม่มีผลตรวจแบบผูก Canonical Screen ID และ Action ID ครบถ้วน จำนวน action ทั้งหมดจริงรวม dynamic handlers, forms และ navigation ยังไม่ทราบ จึงรายงานผ่านราย Action ได้ 0 รายการที่รับรอง และยังไม่ได้ตรวจครบทั้ง 188 candidates จำนวน modal และ workflow ทั้งหมดจริงยังไม่ทราบ

ตรวจ workflow ที่เลือก 9 แบบ ได้แก่ admin catalog create/publish, mobile validation/cart/checkout, game quote/order/history, profile/wishlist/notification, keyboard/axe, theme/reduced motion, admin service draft, admin review approval และ affiliate network persistence แต่ละแบบผ่าน Chromium, Firefox, WebKit อย่างละหนึ่งรอบ การตรวจ modal และ workflow ทั้งหมด รวม CRUD, error/offline ทุกหน้าที่ยังเหลืออยู่

## ปัญหาที่แก้และข้อจำกัด

- ก่อนแก้หน้า benefits และ Service Approval ไม่แสดงข้อมูล local ตามที่คาด หลังแก้ matrix candidate ผ่าน layout และ workflow review ผ่านทั้งสาม engines
- แก้ local search และเพิ่มการเก็บ admin drafts, review decisions และ affiliate sources แยก QA จากข้อมูล local ปกติ ตัวตรวจ affiliate จำลองไม่ติดต่อ URL หรือ provider จริง
- ปรับ hero, Admin heading, image handling และ reduced motion พร้อมรองรับ SSR public snapshots การแสดงหน้า Admin และหน้ารวมบางประเภทต้องปรับต่อให้ตรง V49
- Local fixture เปิดเฉพาะ build ด้วย `VITE_LOCAL_FRONTEND=1` ไม่มี password หรือ token จริงใน storage สัญญา REST ยังใช้ adapter เดิม การเชื่อมต่อ NestJS และการทดสอบ financial reconciliation ยังเป็นงานอนาคต
- ยังขาด full action inventory, visual sign-off รายหน้า, modal/workflow coverage, contrast และ accessibility ทุกหน้า ตลอดจน animation, touch และ layout shift เชิงลึก จึงยังให้ PASS ไม่ได้

## ทำซ้ำบนเครื่อง

จาก `frontend` ใช้ `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm exec vitest run --maxWorkers=4` และ `pnpm build` สำหรับ local fixture ตั้ง `VITE_LOCAL_FRONTEND=1` ก่อน build แล้วเปิด `.output/server/index.mjs` โดยตั้ง `HOST=127.0.0.1` และ `PORT=5176` URL [Local Frontend](http://127.0.0.1:5176/v4/)

รัน `scripts/application-workflows.mjs`, `scripts/nuxt-admin-workflow.mjs`, `scripts/nuxt-pwa-smoke.mjs` และ `scripts/nuxt-acceptance.mjs` ด้วย Node โดยตั้ง `APP_BASE_URL` เป็น URL ข้างต้นที่ไม่มี `/` ท้าย และ `PLAYWRIGHT_BROWSERS_PATH` ให้ชี้ browser engines ที่ติดตั้งไว้ `scripts/capture-v49-reference.mjs` และ `scripts/visual-contact-sheets.mjs` ใช้สร้างภาพประกอบซ้ำ

ตรวจขอบเขตด้วย `git diff --name-only 346721d -- backend database infrastructure infra .github` และตรวจรายการไฟล์ทั้งหมดด้วย `git show --stat HEAD` หลัง local commit ไม่มีการแก้ backend, database, provider หรือ deployment configuration
