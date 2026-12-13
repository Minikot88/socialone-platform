# SocialOne — Electric Blue Theme

## ขอบเขต

งานรอบนี้เป็น **Reference-first styling pass** บน SocialOne ปัจจุบัน. Full Redesign ยังอยู่ในสถานะ HOLD. คงลำดับและกลุ่มเมนู โครงหน้า Dashboard/Order breakpoint เดิม และขั้นตอนสมัคร หาและเลือกบริการ สั่งซื้อ และเติม Test Wallet

ปรับผ่าน stylesheet ร่วมของ 20 เมนูหลักทั้ง Customer และ Admin. จากหน้า Dashboard และ New Order ครอบคลุม Catalog, Wallet/Top-up, ประวัติคำสั่งซื้อและธุรกรรม, Membership/Benefits, Support, หน้าจัดการของ Admin, Login และโปรไฟล์. ไล่ตรวจเมนูหลัก 20 เมนูใน 7 ขนาดจอ

## Tokens และองค์ประกอบที่ปรับ

| พื้นที่ | การนำไปใช้ |
|---|---|
| Brand, Sidebar และ Platform | Electric Blue `#1E88FF` เป็นสีหลักของ Brand, active menu, active platform และ focus. Sidebar ใช้ `#203548` กับ hover `#2C4A63` |
| Top Bar, Dashboard และ Wallet | ผิว Light ใช้ `#F4F8FC`, ส่วนรอง `#EEF4F9`, การ์ดขาวและขอบเบา. Wallet chip ยอดเงิน ราคา และเลขสรุปใช้ Deep Blue และ tabular numerals |
| Buttons และ Links | ปุ่มข้อความขาวใช้ `#0068D8` และ Hover `#1565C0`. Secondary ใช้ตัวอักษร Deep Blue และขอบ Electric Blue |
| Forms และ Dropdown | พื้นหลังและสีตัวอักษรตามโหมด, ขอบที่มองเห็นได้, placeholder อ่านได้ และ focus ring Electric Blue |
| Status และ feedback | ฟ้า/ไซแอนเข้มสำหรับสถานะสำเร็จ แอมเบอร์สำหรับรอดำเนินการ และเทากลางสำหรับยกเลิก/คืนแล้ว. ใช้ badge เดิมใน Order History |
| Cyber accents | ขอบ Cyber Cyan ในประกาศ. Neon Purple/Electric Violet ใช้กับกรอบ Check-in, Membership, Referral และไล่สีฟ้า–ม่วงบนปุ่มเติมเครดิตทดสอบ |
| Typography | เก็บชุดตัวอักษรระบบเดิมที่รองรับภาษาไทย และเพิ่มการเน้นตัวเลขโดยไม่เปลี่ยนโครงตัวอักษรหรือดาวน์โหลดฟอนต์ |

**การเลือกเพื่อความอ่านง่าย** ตัวอักษรขาวบน `#1E88FF` วัด 3.49:1 จึงใช้สีฟ้ากลุ่มเดียวกันที่เข้มขึ้นบนปุ่มตัวอักษรขาว. เมนูและ Platform ที่เลือกคงพื้น `#1E88FF` โดยใช้ตัวอักษรน้ำเงินเข้ม. ข้อความรองใช้โทนเทาที่อ่านได้. ใช้ gradient เฉพาะตราแบรนด์ แผงเข้าสู่ระบบ และ CTA เติมเครดิต

## หลักฐานก่อนและหลัง

| หน้า | ก่อน | หลัง |
|---|---|---|
| Customer Dashboard | [ก่อน](data/theme-ui/before/dashboard-1440.png) | [หลัง](data/theme-ui/after/dashboard-1440.png) |
| New Order | [ก่อน](data/theme-ui/before/new-order-1440.png) | [หลัง](data/theme-ui/after/new-order-1440.png) |
| Wallet | [ก่อน](data/theme-ui/before/wallet-1440.png) | [หลัง](data/theme-ui/after/wallet-1440.png) |
| Membership | [ก่อน](data/theme-ui/before/membership-1440.png) | [หลัง](data/theme-ui/after/membership-1440.png) |
| Admin Dashboard | [ก่อน](data/theme-ui/before/admin-1440.png) | [หลัง](data/theme-ui/after/admin-1440.png) |
| New Order มือถือ | [ก่อน](data/theme-ui/before/new-order-390.png) | [หลัง](data/theme-ui/after/new-order-390.png) |

ภาพเปรียบเทียบใช้ Chrome, SQLite ชั่วคราว และบัญชี Demo. [ภาพเต็ม Dashboard ที่เห็น Sidebar](data/theme-ui/screenshots/customer-dashboard-1440x900.png)

## ผลตรวจจริง

- Chrome เก็บภาพก่อน–หลัง 6 คู่ และตรวจว่าเมนู Customer/Admin, Platform ทั้ง 11 ปุ่มรวม “ทั้งหมด”, คอลัมน์การ์ด และคอลัมน์ฟอร์มมือถือเท่ากันทั้งสองรอบ
- Hover, Active, Focus ผ่าน. Light และ Dark ที่มีอยู่เปิดสลับได้. Order History สถานะรอดำเนินการวัด 6.48:1
- ตัวอย่าง 11 คู่หลังเปลี่ยนธีมทุกคู่ผ่านเป้าหมาย 4.5:1. ตัวอย่าง Active 4.95:1, ปุ่มหลัก 5.29:1, Wallet chip 6.66:1 และ Check-in 9.01:1. [ค่าที่วัดก่อน–หลัง](data/theme-ui/contrast.json)
- Chrome ตรวจ 20 เมนู × 7 ขนาด, ฟอร์ม Quote และ Mock Order, กรองและแบ่งหน้า Catalog, Wallet, Check-in และ Admin. [Theme browser log](data/theme-browser.log) · [E2E log](data/theme-e2e.log)
- Backend regression **28/28 PASS**. เปรียบเทียบ SHA ของ `server.py` และ `socialone.py` กับค่าก่อนเริ่ม. เซิร์ฟเวอร์เดิมส่ง CSS ล่าสุดบน loopback. [Backend log](data/theme-backend.log)

## ไฟล์และสถานะต่อเนื่อง

แก้ `web/style.css`, `web/app.js`, `web/portal.js` และเพิ่ม `tests/browser_theme.py` กับเอกสารนี้. Template เปลี่ยนเฉพาะคลาสสำหรับตกแต่งและการใช้ badge ที่มีอยู่. [Project Status](PROJECT_STATUS.md) · [Task Register](TASK_REGISTER.md)

Light เป็นธีมหลัก. Dark ใช้ tokens ร่วมและผ่านการสลับกับตรวจคู่สีตัวอย่าง ส่วนการตรวจทุกรายละเอียด Dark ทุกหน้ายังเป็นงานต่อเนื่อง. การเปรียบเทียบสีและเลย์เอาต์กับ 24Social หลัง Login ยังรอภาพอ้างอิงตามรอบก่อน. Local Acceptance ยัง HOLD
