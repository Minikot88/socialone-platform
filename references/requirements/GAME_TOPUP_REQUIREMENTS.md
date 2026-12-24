> Historical acceptance notes are retained as requirements input. Phase 06B owner approval authorizes the Game Top-up catalog, configuration, and provider-mapping readiness described in the current Phase prompt. Provider calls, real top-up submission, wallet, and order processing remain outside this phase.

# Game Top-up Requirements and Acceptance

[ข้อกำหนดเพิ่มเติมฉบับเต็ม](../providers/24TERM_PROVIDER_SPECIFICATION.md) ใช้ร่วมกับ [Master V3](../../SOCIALONE_MASTER_V4.md)

- ลูกค้าใช้เมนู **เติมเกม** เพื่อเลือกเกมและแพ็กเกจที่เผยแพร่ กรอก UID ดูยอด และยืนยัน Mock Top-up จาก TEST WALLET. ตรวจประวัติด้วยชื่อเกม สถานะ หรือวันที่ และเปิดคำร้องที่มีเลขรายการ
- Owner ใช้ **24TERM Provider**, **จัดการเกม**, **จัดการรายการเติมเกม**. เกมจริงเริ่มจาก Draft. ราคาเปลี่ยนหรือรายการหายจาก snapshot สำเร็จให้ถอนจากการเผยแพร่. ราคาเดิมในออเดอร์คงตามเวลาที่ทำรายการ
- สำหรับทดสอบโดยไม่ใช้คีย์ ใช้ **เพิ่มแพ็กเกจจำลอง** กรอกข้อมูลสมมติ ตั้งราคาขาย แล้วอนุมัติเผยแพร่เฉพาะ TEST MODE. ระบบไม่มีรายการ/ราคาจำลองที่ hardcode ยัดเข้า SQLite หลัก
- ภาพในแค็ตตาล็อกยังใช้สัญลักษณ์ Local. ระบบเก็บ URL ของ Provider ตาม host allowlist เพื่อเข้ารอบตรวจสิทธิ์ แต่ยังไม่มีขั้นอนุมัติและแสดงรูปจริง. ชุด E2E ไม่ส่งข้อมูลบัญชีจริง
- 24TERM เป็น Provider คนละ namespace กับ 24Social. การอนุมัติจริงระบุแพ็กเกจ UID และวงเงินแยกจาก Wallet ลูกค้า. คิวติดตามสถานะเดิมรองรับรายการที่ Owner อนุญาต โดยบันทึกต้นทุนและ refund แยกจาก TEST WALLET
- ยังเหลือ Live Read-Only verification, ข้อมูลแพ็กเกจ/ภาพที่ได้รับอนุญาต, การตรวจหน้าความคลาดเคลื่อนของต้นทุน/แจ้งเตือนยอดต่ำด้วยข้อมูลจริง และการยืนยันเพดานราคาก่อนทำตัวส่ง Live Order. [รายงานปิดรอบ](../providers/24TERM_PROVIDER_SPECIFICATION.md)
