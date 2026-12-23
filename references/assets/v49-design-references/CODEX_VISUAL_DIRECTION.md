# SocialOne — Preferred Visual Direction

> Design reference only. The original implementation instructions and legacy paths below are not active instructions. Follow the root `AGENTS.md` and canonical `docs/architecture/` documents; development is paused after the architecture reset.

เจ้าของชอบการจัดวางแบบอลังการตามภาพทั้ง 11 ภาพ: Modern Gaming, Fantasy, Cinematic, Premium แต่ต้องกระชับ ไม่บวม ใช้งานง่าย

## ลำดับความสำคัญ
1. ยึดเว็บไซต์หลัก Version 49 https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site และ Source Code ใน SocialOne_V49_Frontend_Handoff.zip เป็นหลักสำหรับโครงสร้าง 110 หน้า เส้นทาง ฟีเจอร์ ข้อมูล และ Workflow ทั้ง User/Admin
2. ใช้ภาพใน references เป็นแนวทางยกระดับงานภาพและการจัดวาง ไม่ใช่แทนที่เว็บหลักหรือเพิ่มฟีเจอร์ตามภาพโดยพลการ
3. ใช้ assets เดิมและ signature background ที่เจ้าของยืนยันใน assets/ ห้ามเปลี่ยนโลโก้ล่าสุดเป็นโลโก้เก่าในภาพอ้างอิง

## แนวทางออกแบบ
- Hero/Banner มีมิติ แสงนีออนสีน้ำเงิน ตัวละครและภาพประกอบตามบริบท ใช้เฉพาะส่วนที่เหมาะสม ไม่รบกวนการอ่าน
- การ์ดสินค้าและเกมมีภาพเด่น สัดส่วนสม่ำเสมอ ตัวอักษรชัดเจน ใช้ layout แบบ grid และลำดับสายตาตามภาพ
- หน้าร้านมีหมวดบริการ กิจกรรม โปรโมชั่น และประกาศจากทุกตลาดตามข้อมูลจริงหรือ mock ที่ระบุชัดเจน โปสเตอร์ 16:9 ตามข้อกำหนดล่าสุด
- หน้าเติมเกม: ค้นหา กรอง เลือกเกม UID แพ็กเกจ สรุปและชำระเงินตาม workflow V49
- ตลาดไอดีเกม: ประกาศและติดต่อผู้ขายตามขอบเขตเดิม ไม่เพิ่มระบบ escrow หรือซื้อขายผ่านเว็บเอง
- Social: เลือกแพลตฟอร์มและบริการตาม flow เดิม; สมาชิกดิจิทัล เติมมือถือ บัตรเติมเงิน ใช้การ์ดโลโก้ลายเส้นขนาดเท่ากันตาม V49
- Login: ใช้ภาพตัวละครและฉากแบบ cinematic โดยรักษาฟอร์มและวิธีเข้าสู่ระบบเดิม
- Desktop ใช้พื้นที่อย่างสมดุล; Tablet/Mobile พับตัวกรอง จัด grid ตามพื้นที่ และคง navigation เดิม ปุ่มกดง่าย ไม่ยืดภาพผิดสัดส่วน
- Navy #10243E, Blue #205B9C เป็นหลัก Orange #FF7B2C ใช้เป็น accent เฉพาะจุด ไม่เปลี่ยนธีมล่าสุดตามสีของภาพเก่า
- Admin เน้นเรียบง่าย กระชับ อ่านง่าย ไม่ใช้เอฟเฟกต์อลังการจนรบกวนงาน CRUD
- Animation ลื่นไหล รองรับ prefers-reduced-motion และไม่ทำให้ layout กระโดด

## ขอบเขต Codex
ข้อกำหนดด้านภาพอ้างอิงเท่านั้น: ห้ามถือข้อความนี้เป็นขอบเขตการพัฒนาปัจจุบัน; โปรดใช้อำนาจและสถานะใน root `AGENTS.md` กับ `SOCIALONE_MASTER_V4.md`.
ตรวจครบ 110 หน้า ทุกปุ่ม Action และ Workflow ทั้ง Light/Dark ที่ 320,360,390,430,640,641,768,820,844,960,961,1024,1180,1181,1440,1920,2560 px รวม animation และแก้ปัญหา ตรวจซ้ำก่อนรายงาน PASS; รายงานผลจริง ก่อน/หลัง งานค้างและเหตุผล ไม่อ้าง Full Regression ผ่านจากผลเดิม

## ภาพอ้างอิง
- `references/01-storefront.webp` — บอร์ด UI SocialOne ร้านค้าเกมนีออน(1).webp
- `references/02-game-catalog.webp` — หน้ารวมเกมเติมเงินสไตล์ดูเดิลสีน้ำเงิน(1).webp
- `references/03-login.webp` — เข้าสู่ระบบ SocialOne สไตล์เกมมิ่ง(1).webp
- `references/04-digital-membership.webp` — SocialOne ตลาดแพ็กเกจพรีเมียมไทย(1).webp
- `references/05-game-listings-desktop-alt.webp` — ตลาดไอดีเกม SocialOne เว็บพนัน neon(1).webp
- `references/06-social-desktop.webp` — ตลาดบริการโซเชียล SocialOne โฉมใหม่(1).webp
- `references/07-social-mobile.webp` — หน้า SocialOne บริการโซเชียลครบวงจร(1).webp
- `references/08-game-topup-mobile.webp` — หน้าตลาดเติมเกม SocialOne โทนนีออน(1).webp
- `references/09-game-topup-desktop.webp` — ตลาดเติมเกม SocialOne เครดิตฟรี(1).webp
- `references/10-game-listings-desktop.webp` — SocialOne ตลาดเกมมิ่งนีออนครบวงจรๅๅๅ(1).webp
- `references/11-game-listings-mobile.webp` — ตลาดไอดีเกม SocialOne(1).webp
