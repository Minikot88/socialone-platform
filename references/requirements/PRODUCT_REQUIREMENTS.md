> Historical V3 requirements retained for traceability. Current scope and authority are defined by [Master V4](../../SOCIALONE_MASTER_V4.md) and the approved architecture.

# Requirements

[Master V4](../../SOCIALONE_MASTER_V4.md) ใช้กับงานปัจจุบัน รวม phased migration, Local Adoption และเกณฑ์ทดสอบใหม่ ข้อกำหนด V3 ด้านล่างเก็บไว้ตรวจสอบฟังก์ชันที่ต้องรักษา [สถานะเกณฑ์ V4](../../SOCIALONE_MASTER_V4.md)

V3 §4 กำหนดให้สำรวจเว็บไซต์ต้นแบบและบันทึกหลักฐาน §5 กำหนดให้สำรองและทดสอบ baseline §6–13 ครอบคลุม UI, Customer/Admin, SQLite, Provider, Payment และความปลอดภัย §14–16 ครอบคลุมการทดสอบ เอกสาร และสถานะรายงาน

SocialOne ใช้เครดิตและคำสั่งซื้อจำลองบน loopback เท่านั้น การอ่าน 24Social ใช้ opt-in แยกต่างหาก การเปลี่ยนดีไซน์อยู่ในสถานะ HOLD


## รอบต่อเนื่อง V3

ตรวจ task เดิม 28 งานพร้อมเกณฑ์ตรวจรับ. เพิ่ม RBAC, role assignment, provider payload validation, Windows restart และ Full E2E. คงขอบเขต Local, mock transactions และ Redesign HOLD


## 24TERM

เชื่อม v1 สำหรับ game catalog และ v2 อ่านอย่างเดียว. [ข้อกำหนดและ Local Acceptance](GAME_TOPUP_REQUIREMENTS.md)
