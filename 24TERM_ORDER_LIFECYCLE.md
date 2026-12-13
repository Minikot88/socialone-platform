# 24term Order Lifecycle

## Local Test Wallet

ลูกค้าเลือกแพ็กเกจที่เผยแพร่แล้ว กรอก UID และคูปอง ขอราคา และยืนยันยอด Test Wallet. Server คำนวณราคาซ้ำภายใต้ transaction และเก็บ snapshot. ใช้ unique `user_id,mode,reference` จึงตอบ ID เดิมเมื่อข้อมูลตรงกัน และปฏิเสธ reference เดิมที่เปลี่ยน UID, แพ็กเกจ, ยอด หรือคูปอง. เก็บ ledger `game_order` สำหรับตัดเครดิต และ `game_refund` สำหรับคืนเมื่อ Admin จบเป็น canceled. Refund และสถานะ commit พร้อมกัน. ประวัติและใบสรุปเข้าถึงได้ตามเจ้าของหรือ Admin ที่มีสิทธิ์.

## Live preflight

Owner ระบุแพ็กเกจและ UID พร้อมหลักฐานอนุมัติและวงเงินเป็นรายรายการ. ระบบอ่านราคาล่าสุดเท่าที่ Provider เปิดเผยและยอด THB จาก v1 ตรวจราคาเทียบต้นทุนที่อนุมัติและยอดเงินพอ แล้วทวนราคาในฐานข้อมูลก่อน commit. หน้าสรุปแสดงเกม, UID, แพ็กเกจ, ต้นทุน, ยอด Provider, reference และวงเงิน. สถานะ `held_no_spend_guarantee` ไม่มีการหัก Test Wallet หรือ Provider. เอกสารไม่มีฟิลด์ล็อกต้นทุนที่ Provider จะตัด. v2 add ไม่มี idempotency ที่ระบุชัด. การเปิด Environment Flag เพียงอย่างเดียวจึงไม่มีเส้นทางส่งซื้อ.

## สถานะของออเดอร์จริงเดิม

Owner สามารถอ่าน ID ของบัญชีที่ได้รับอนุญาต. v1 authoritative ต่อบัญชี Provider. v2 ใช้ดู compatibility และไม่บันทึก refund จากสถานะ Canceled เพียงฟิลด์เดียว. v1 เก็บ snapshot response ที่ normalize แล้วและบันทึกต้นทุนจริงจาก paid/pending/success เมื่อระบุตัวตนออเดอร์ได้.

| Provider | กระบวนการ |
|---|---|
| paid | กรณีตัดแล้วและผลยังไม่ชัด; ติดตาม ID เดิม |
| pending | ติดตามได้ทุก 20 วินาทีไม่เกิน 10 นาทีตามกรอบระบบ |
| success | Terminal. ความขัดแย้งจากผลภายหลังต้องตรวจสอบ |
| canceled | Terminal. ลง refund ledger เมื่อมี refunded=true และยอดตรงกับ debit เดิม |
| ไม่รู้จักหรือไม่ตรง identity | ส่งเข้าคิวทบทวน และรักษาหลักฐานเดิม |

เมื่อได้ 429, timeout หรือ circuit open ให้ถอยเวลา. เมื่อได้ 401 ให้พักการติดตามและให้ Owner เปิดใหม่หลังแก้การตั้งค่า. คิว SQLite เก็บการติดตามข้าม restart. `DUPLICATE_REFERENCE` หรือ `TOPUP_ERROR` ที่มี data.order สามารถจับคู่เอกสาร Local contract กับ UID/reference จากคำขอได้. รายการที่ไม่มี ID ในผลกำกวมต้องตรวจ Provider ก่อนสร้างธุรกรรมใหม่.

Provider ledger, Test Wallet, balance cache ของแต่ละ Provider และต้นทุนคาดการณ์เก็บแยกกัน. ยอดเงินใช้ satang ใน Local Wallet และ Decimal ในข้อมูล Provider. กำไรขั้นต่ำคิดจากต้นทุนล่าสุดและหน่วย satang ปัดขึ้นเพื่อคงส่วนต่างหลังใช้คูปองหรือส่วนลดสมาชิก.
