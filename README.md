# SocialOne

เปิด [SocialOne บนเครื่อง](http://localhost:8000/) จากหน้าแรกด้วย `start-local.bat` ใช้ Vue SSR, FastAPI และ PostgreSQL ใน Docker Desktop ส่วน [18014](http://127.0.0.1:18014/v4/) เก็บไว้ย้อนกลับเท่านั้น การทดสอบที่เขียนข้อมูลต้องใช้ [QA 18015](http://127.0.0.1:18015/v4/) ที่ตรวจตัวตนฐานแล้ว

- [วิธีเปิด สำรองและย้อนกลับ](LOCAL_SETUP.md) และ [สถานะปัจจุบัน](PROJECT_STATUS.md)
- [Master V4](SOCIALONE_MASTER_V4.md), [ทะเบียนเดิม](TASK_REGISTER.md) และ [ผลการทดสอบ](V4_EXECUTION_REPORT.md)

## บันทึกระบบก่อนหน้า

คำแนะนำ Demo และการเปิดระบบด้านล่างเป็นข้อมูลย้อนหลัง ใช้คู่มือปัจจุบันด้านบนสำหรับการตั้งค่าและทดสอบ

## Reference UI และ Provider

เปิด Dashboard ได้ที่ http://localhost:8000/ โดยใช้ TEST WALLET. การอ่าน 24Social เป็น opt-in และควบคุมจาก Provider API ในหน้าแอดมิน. [รายงานล่าสุด](REFERENCE_LIVE_REPORT.md) · [วิธีเปิดการอ่านจริง](API_INTEGRATION.md)


## ทดลองเติมเกม

เปิด Demo Admin → จัดการเกม → สร้าง Draft จำลอง ตั้งราคา และตรวจสิทธิ์เพื่อเผยแพร่ TEST MODE. จาก Demo ลูกค้าเลือก เติมเกม. [คู่มือ](GAME_TOPUP_REQUIREMENTS.md)

## 24term API และราคาเกม

ดู [API Reference](24TERM_API_REFERENCE.md), [Read-Only Setup](24TERM_API_INTEGRATION.md) และ [ผลทดสอบรอบล่าสุด](24TERM_TEST_REPORT.md). Admin มี Catalog, คูปอง, กำไรขั้นต่ำ, Provider Sync, รายการตรวจสอบ และบัญชี Provider แยกจาก Test Wallet. Live Order แสดงวงเงินส่งจริง 0 THB ใน Local.
