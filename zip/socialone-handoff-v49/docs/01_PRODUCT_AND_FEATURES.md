# Product scope, features & business workflows
SocialOne — Digital Marketplace สำหรับเจ้าของร้านคนเดียว. เป้าหมาย: ลูกค้าหาของ/บริการเร็ว ซื้อบริการได้ กำกับราคา/สต็อก/สถานะง่าย เจ้าของดูผลกำไร ลดงาน manual. Frontend phase ใช้ mock data/adapter เท่านั้น. เอกสารนี้เป็น synthesis ของการออกแบบและคำสั่งในแชท ไม่ใช่หลักฐาน backend หรือ provider production.

## ตลาดหลัก 7 ตลาด (พร้อมกิจกรรม)
| ตลาด | User experience | Admin / ข้อมูล | ข้อควรระวัง |
|---|---|---|---|
| เติมเกม | catalog เต็มหน้า, filter/search/sort/favorites, UID guide, UID + package, ราคาเงินจริงแยกเครดิตเกม, cart / checkout / QR / wallet, tracking & receipt | 79 เกม, 80 แพ็กเกจ, ราคาทุน/ขาย/markup/status, provider / sync | เติมผ่าน OpenID ที่สำเร็จแล้วไม่มี refund button; validate UID ตามเกม, ห้ามชำระซ้ำ |
| โซเชียลมีเดีย | platform grid, category/service picker, search, URL เดียว/หลาย URL, บันทึกลิงก์, min/max units, ETA, สรุปยอด, wallet debit เมื่อ submit, history | 81 catalog, 82 publish/review, 77 provider, 73 order/reports | ใช้บริการที่อนุญาตตามแพลตฟอร์มจริง; Mockup ปัจจุบันแสดงบริการคอนเทนต์/โปรโมตจำลอง |
| ตลาดไอดีเกม | catalog/filters, gallery, listing code, ข้อมูล game/server/level/rank/skins/items/การเข้าถึง/สิ่งที่ได้รับ, ราคา/สถานะ, ติดต่อ/รายงาน, related listings | 83 CRUD, featured pin/schedule | เจ้าของคนเดียว, ไม่ทำระบบ reseller/seller onboard, ห้ามแสดง credential จริงหรือประกาศที่ขโมยมา; อย่ากล่าวอ้างประกัน/ยอดขาย/รีวิวที่ยังไม่จริง |
| อุปกรณ์เกมมิ่ง | catalog, detail, product/store compare, price/watch/favorite, affiliate referral | 84 product catalog, 86 partners, 87 feeds & links, affiliate click tracking | ใช้ข้อมูล mock; ไม่เปิดซื้อจากร้านภายนอกจนกำหนดลิงก์จริง |
| สมาชิกดิจิทัล | branded platform picker แบบเดียวกับเติมมือถือ, packages, recipient account/email, order summary, buy now/add to cart, compare, detail, expiry/renewal | 85 package CRUD, stock/cost/profit, provider fallback config, order fulfillment | Backend phase แยกสิทธิ์/นโยบายผู้ให้บริการ; ไม่ถามรหัสผ่าน, ไม่สร้างสมาชิกจริง; fulfillment mock |
| เติมเงินมือถือ | brand grid 9 services, valid phone, เลือกมูลค่า/โปรเสริม, order summary, buy now/cart/history | 109 CRUD service, amount, cost/price, provider code, published/paused | ราคาจำลอง; no provider calls, ไม่มี OTP จริง |
| บัตรเติมเงิน | brand grid 10 brands, มูลค่าบัตร/ราคาแยก, summary, cart / checkout, order detail/ตัวอย่าง code | 110 CRUD product, cost/price, provider code, status | ไม่ออก/ซื้อ/ขายรหัสจริงใน frontend |

กิจกรรม (#3/#4, #58/#59/#60) ไม่ใช่ตลาดสินค้าเพิ่ม: central announcements, ข่าวเกม, สกิน, อีเวนต์, สินค้าใหม่, ข้อมูลแพ็กเกจ, โปรโมชั่นที่ตั้งเงื่อนไขจริงใน Admin. แสดง poster ตามตลาดและ subject; หน้าแรกแสดงแบบ carousel และหน้าเติมเกมแสดงเฉพาะ game ID. ขยายเนื้อหาให้ครบ 7 ตลาดรวมมือถือและบัตรเติมเงินเป็นงานค้างของ requirement ล่าสุด (ไม่กล่าวว่าทำแล้ว). ทำ Admin #92 CRUD, search/category/status filters, วันเริ่ม/จบ, publish/pause, delete confirmation, poster upload/preview, sample promo/coupon. 
- อย่าเพิ่มตลาด Game Keys & DLC, Game Items & Skins, Creator Marketplace, Esports & Community หรือระบบตัวแทน; เนื้อหาสกินและไอเทมเป็นข่าว/กิจกรรม ไม่ใช่ตลาด. บัตรเติมเงินเพิ่มภายหลังเป็น scope ที่ยืนยันล่าสุด.
- Affiliate Management เป็น tool เจ้าของ: จัดการ partner/link/offer, tracking ที่ mock ได้, ไม่เพิ่ม referral payouts หรือ commission จริงสำหรับ reseller. Referral user page ที่มีใน inventory ยังเป็น mock screen ตามต้นแบบ.
- Multi-provider, auto pricing, auto order, auto sync, profit dashboard: UI config/status, simulated actions, queue/order states, scheduler preview. ไม่มี cron/worker/provider network ใน frontend. Backend contract future เท่านั้น.
- Features เจ้าของร้านจาก owner-tools/commerce-ops: favorite/recent, price watch, saved UID, multi UID, saved URL, renewal reminder, featured listings, coupon, batch pricing/status, scheduling, provider states/auto-hide, fallback, simulated sync, affiliate clicks, cost/profit by market/order, fulfillment transition/stocks. 

## Seed catalog
**เกม 12 รายการ** (ราคาเริ่มต้นตัวอย่างบาท ไม่ใช่ราคาจริง): Magic Chess: Go Go 3.08; Blood Strike 29.69; Valorant 141.50; Free Fire 7.33; RoV 11.06; Genshin Impact 187.54; PUBG Mobile 36.09; Mobile Legends: Bang Bang 33.35; Dragon Raja 28.99; EOS RED 53.26; Honkai: Star Rail 39.00; Call of Duty Mobile 35.00. แพ็กทดสอบ 100–600 เครดิต ราคา 49/99/199/299/499/999 บาท ตาม seed; ใช้ currency label ต่อเกมเมื่อข้อมูลจริงพร้อม (เพชร/คูปอง/VP ฯลฯ). ไม่ทะเยอทะยานสัญญาค่าเกมที่เป็นจริงโดยไม่มีข้อมูลจริง.
**Social**: TikTok, YouTube, Facebook, Instagram, LINE, X/Twitter, Twitch, Discord, Shopee, Kick, Website/Traffic, อื่น ๆ.
**Membership**: Netflix, YouTube, Disney+, HBO Max, Canva, CapCut, ChatGPT, Gemini (Bilibili เป็นตัวอย่างเป้าหมายจากผู้ใช้ ยังไม่อยู่ seed; อย่าสร้าง package จริงโดยเดา). HBO Max 4K/HD 30 วัน, รายเดือน/ครอบครัว; อื่น ๆ Standard/Premium 30 วัน, รายเดือน/รายปี. Seed ฿99/59/149/189; อย่าถือเป็นราคา/ข้อเสนอจริง.
**ไอดีเกม**: RoV, Genshin Impact, Free Fire, Valorant, Honkai: Star Rail, PUBG Mobile.
**Gear**: คีย์บอร์ด Mechanical, เมาส์ไร้สาย, หูฟัง Gaming, จอ Gaming, Game Controller, Mouse Pad.
**มือถือ 9**: ดีแทคเติมเงิน; ดีแทคเติมเงิน - เติมเงิน ไม่เติมวัน; ทรูมูฟเอช; โปรเสริมดีแทคเติมเงิน; โปรเสริมทรูมูฟเอช; โปรเสริม my by NT; เอไอเอสแพ็กเกจ; เอไอเอส วัน-ทู-คอล!; my by NT. มูลค่า 20,50,100,200,300,500 บาท; add-on demo 59,99,199 บาท (ตรวจ source).
**บัตร 10**: บัตรเงินสดทรูมันนี่; Battle.net Gift Card; @CASH; LINE PREPAID CARD; PlayStation Store; Razer Gold; Riot Prepaid Card; Roblox Gift Card; Starbucks e-Coupon; Steam Wallet Code. มูลค่า fixture 100/300/500/1000. ทุกแบรนด์ใช้ภาพลายเส้นขนาดเท่ากัน.

## Workflows และ states (mock)
1. ค้นหาจาก header/hero → ผลตรงกับ live catalog ทุกเกมและหมวด ไม่ปน admin → detail. filter + category + sort + favorite, empty state ต้องตรงจำนวนจริง.
2. เติมเกม → เลือกเกม/UID/package → เพิ่ม cart หรือ checkout ตรง → เลือก QR/mock wallet → validate → รายการสำเร็จ / pending / failed → receipt เมื่อสำเร็จ → order tracking → order history. การหักยอดและการสร้าง order ต้อง atomic ใน mock store และไม่เกิด duplicate.
3. Social → เลือก platform/category/service → URL & quantity → คำนวณราคาต่อ 1000 หน่วยและจำนวนลิงก์ → ตรวจเครดิต → สร้างคำขอและชำระจำลอง → แสดงสถานะ/ประวัติ, ยอดไม่พอให้ลิงก์เติมเครดิต.
4. Membership → platform/plan → account identifier → summary → checkout/cart → pending fulfillment → Admin จัดเตรียม → ส่งมอบ/ล้มเหลว/retry → user tracking + expiry → renew reminder. ห้าม display credentials, stock mock.
5. Mobile/prepaid → search choose brand/service/package + phone เฉพาะ mobile → summary → checkout/cart → history → code demo / recharge stage. 
6. Order/finance: deposit (mock), QR only mock, wallet balance/ledger transaction records, coupon validity, no double charge; consolidated order history table (desktop) + compact record cards mobile. Order ID, date, item, paid, status, detail, receipt. ปุ่มกลับรวมคำสั่งซื้อชัดเจน; non-refundable OpenID ไม่มี refund action.
7. Support: create ticket with subject/details/file → ticket detail displays basename + status 'แนบแล้ว' + content/chat/history; Admin #98 filename in list and detail, open/download mock file authorized support/admin only, customer denied; long/special-char file safe; no attachments state.
8. Admin UI: dashboard KPIs; CRUD/edit inline and dedicated admin lists; add/edit/remove/confirm with consistent form, validation, filters/search/sort, status and publish; preview as admin on store pages; user view consumes same data; access guard is UX only, real backend authorization deferred.
9. Auth: login/register/forgot/reset/verify/2FA/session expiry/role switch mock; real identity deferred. User: profile, favorites/recent, notification, coupon/points/check-in, referral preview.
10. System states: Empty, Error, Offline (retry/go previous), Denied; button labels screen-reader-friendly. 
