# SocialOne — Frontend implementation handoff (Version 49)
วันที่ส่งมอบ: 21 ธันวาคม 2569 (Asia/Bangkok)

## คำสั่งเจ้าของโครงการ
**หยุดพัฒนา Mockup ใน ChatGPT Sites แล้วส่งต่อทั้งหมดให้ Codex พัฒนาเป็นเว็บจริงในส่วน Frontend ก่อนเท่านั้น ไม่แก้หรือสร้าง Backend ไม่เปิดธุรกรรมจริง ไม่เรียก Provider จริงจาก Frontend**  
สร้าง Frontend ที่สมบูรณ์จากงานออกแบบนี้ รักษาความเรียบง่าย ใช้งานได้จริง ดูแลรักษาง่าย (Simple, Practical, Maintainable) และเป็นธีมเดียวกันทั้ง User/Admin Light/Dark ทุกขนาดจอ

## อ่านตามลำดับ
1. `CODEX_FRONTEND_INSTRUCTIONS.md` — คำสั่งให้ Codex เริ่มงานและเกณฑ์ตรวจรับ
2. `docs/01_PRODUCT_AND_FEATURES.md` — ขอบเขตตลาดทั้งหมด ฟีเจอร์ และ workflow
3. `docs/02_UX_UI_DESIGN_SYSTEM.md` — แนวออกแบบล่าสุด Version 49
4. `docs/03_SCREEN_INVENTORY.md` — รายชื่อหน้าจอครบ 110 พร้อม Canonical ID, route, หน้าที่, fields และ next
5. `docs/04_ACTION_INVENTORY.md` — จุดเชื่อม event/action ที่สกัดจาก source + รายการ scenario
6. `docs/05_ASSETS_AND_REFERENCES.md` — แหล่งไฟล์รูป ภาพต้นฉบับ ภาพตัวอย่าง โลโก้ ฟอนต์
7. `docs/06_QA_AND_OPEN_ISSUES.md` — สถานะจริง งานค้าง และเกณฑ์ตรวจรับ
8. `docs/07_SOURCE_MAP.md` — โครงสร้าง source และวิธีเปิดต้นแบบ
9. `docs/08_DATA_AND_STATE_CONTRACT.md` — แบบจำลอง state/adapter สำหรับ Frontend เท่านั้น

## ต้นแบบที่เปิดได้จริง
สำเนา exact source ที่เผยแพร่ **Version 49**: `mockup-v49/` (commit `b935b810d0b84697acc1374c58a6103874d5f6eb`).
เปิดด้วย HTTP static server ภายในเครื่อง ไม่ควรใช้ file:// เมื่อทดสอบ iframe, file/blob และ local state
```powershell
cd mockup-v49\dist
python -m http.server 4173 --bind 127.0.0.1
```
- http://127.0.0.1:4173/ — หน้าร้าน
- http://127.0.0.1:4173/ui-review.html — เลือก 110 หน้าจอ / 17 ขนาด / ธีม และ QA
- http://127.0.0.1:4173/#72 — Admin Dashboard (mock)
- http://127.0.0.1:4173/full-regression.html — QA เดิม (มีปัญหาเลข version เก่า โปรดอ่านรายงาน QA ก่อนเชื่อผล)
- http://127.0.0.1:4173/activity-review.html — QA กิจกรรม
- เว็บไซต์ต้นแบบเดิม: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/ui-review

## การเลือก source ที่ถูกต้อง
- โฟลเดอร์ mockup-v49 เป็น reference ที่ยืนยันจาก Git ไม่ใช่ frontend production code ที่สั่งให้คัดลอก monolith ไปทั้งก้อน
- `history/socialone-v1-v49.bundle` เป็น Git bundle เก็บ complete history 49 commit รวมไฟล์ภาพ/ตระกูล CSS/JS และการเปลี่ยนแปลงทั้งหมดที่ track ใน repo. ดู `history/commit-history.txt`.
- หากเปิด Git bundle ให้ clone แล้ว checkout commit ล่าสุดโดยตรง (branch main ใน bundle อาจเป็น reference เก่า):
```sh
git clone history/socialone-v1-v49.bundle socialone-design-history
cd socialone-design-history
git checkout b935b810d0b84697acc1374c58a6103874d5f6eb
git log --oneline
```
- ไฟล์ภาพจริงที่ deploy อยู่ใน `mockup-v49/dist/assets/`; ต้นฉบับ ImageGen ทุกภาพที่พบใน workspace อยู่ใน `assets/generated-originals/`; ภาพอ้างอิงและภาพหน้าจอที่มีสำเนาอยู่ใน `assets/reference-images/`.
- `qa/` มี fixture ไฟล์ทดสอบ และ patch เฉพาะรายงาน QA ที่ยังไม่ได้เผยแพร่ (ไม่ใช่ bug fix product)
- ไม่ได้แนบ credentials, tokens, localStorage ของผู้ใช้จริง, Git config หรือ session/profile. ไฟล์ hosting manifest เดิมเป็น reference เท่านั้น ห้ามนำ project ID ไป deploy ทับโดยไม่อนุญาต.
- ข้อมูลราคา/เกม/รายการ/กิจกรรม/บัญชีใน mockup เป็นข้อมูลตัวอย่าง ไม่ยืนยันว่ามีบริการจริงหรือเป็นประกาศทางการ.

## ขอบเขตไฟล์ที่ตรวจยืนยัน
ชุดนี้บรรจุไฟล์ source จาก published commit ครบ 99 ไฟล์ ตรวจ hash ของ Git blob ตรงกันทุกไฟล์, complete Git history 49 commits, ภาพ ImageGen ต้นฉบับ 11 ภาพที่พบ, ภาพอ้างอิง 21 ภาพ, และ assets/font/license ที่ bundle ใช้จริงทั้งหมด. ภาพประกอบที่อยู่ใน CSS/JS รวมอยู่ใน source ด้วย. ไม่ได้เก็บ snapshot ทุกหน้าใหม่หลังคำสั่งหยุด แต่ทุกหน้าของ Version 49 เปิดได้ผ่าน mockup ที่แนบมา. รายงานตรวจใน Windows และไฟล์แนบเก่าที่ไม่สามารถเข้าถึง bytes ไม่ได้แนบเป็นต้นฉบับ; รายละเอียดที่มีอยู่ในประวัติการสนทนาถูกรวมในเอกสาร. Full Regression V49 ยังไม่จบและมีปัญหาค้าง (docs/06). 
