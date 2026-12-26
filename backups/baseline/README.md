# Social Studio — Local Prototype v0.1

เว็บต้นแบบของคุณเองสำหรับทดลองโมเดล Reseller Panel โดยใช้ Python 3.10+ (Standard Library), SQLite, HTML/CSS/JavaScript ไม่ต้องติดตั้ง package เพิ่ม ไม่ต้องใช้ Docker หรือ Server ของหน่วยงาน

## เริ่มต้น (Windows)

1. แตก ZIP ลงโฟลเดอร์ส่วนตัว เช่น `D:\git\social-panel-local`
2. ต้องมี Python 3.10 ขึ้นไป เปิด `start-local.bat` หรือเปิด PowerShell ในโฟลเดอร์แล้วใช้ `py -3 server.py`
3. เปิด http://127.0.0.1:8000/ ด้วยเบราว์เซอร์ ปิดเซิร์ฟเวอร์ด้วย Ctrl+C

บัญชีตัวอย่างสำหรับ Local เท่านั้น:

| Role | Email | Password |
| --- | --- | --- |
| Customer | demo@local.test | LocalDemo123! |
| Admin | admin@local.test | LocalAdmin123! |

ใช้ปุ่ม Demo ลูกค้า / Demo Admin เพื่อเข้าทดลองได้เลย ลูกค้าตัวอย่างมีเครดิตจำลอง 250 บาท เริ่มแรก

## ทดสอบระบบ

- Customer: สมัครสมาชิก, เติมเครดิตทดลอง, เลือกบริการ, สร้างคำสั่งซื้อจำลอง, ดูสถานะ, ยกเลิกและคืนเครดิตเมื่อยัง Pending, ประวัติธุรกรรม
- Admin: Dashboard, เปลี่ยนราคาขาย/เปิดปิดบริการ, จำลองสถานะ Pending → Processing → Completed, ทดสอบ Provider API แบบอ่านอย่างเดียว
- ข้อมูลเก็บที่ `data/panel.sqlite3` (สร้างเมื่อรันครั้งแรก) หยุด Server ก่อนลบโฟลเดอร์ `data` หากต้องการรีเซ็ตและยอมรับการสูญเสียข้อมูลทดลองทั้งหมด
- ตัวอย่างรายการบริการเป็น Mock Catalog ไม่ใช่รายการและราคาจริงของ 24Social

## เชื่อมต่อ API จริงแบบอ่านอย่างเดียว (ไม่จำเป็นสำหรับ Demo)

ตั้ง API Key ที่ Terminal ที่เปิด Server เท่านั้น ปิด Server เดิมก่อน จาก PowerShell ในโฟลเดอร์โปรเจกต์:

```powershell
$secret = Read-Host '24Social API key' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $env:SOCIAL_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    py -3 server.py
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    Remove-Item Env:SOCIAL_API_KEY -ErrorAction SilentlyContinue
}
```

หากเครื่องไม่มี `py` ให้ใช้ `python server.py` แทน ใช้บัญชี Admin เข้าเมนู Provider API แล้วกดอ่านรายการบริการ (`services`) หรือยอดเครดิต (`balance`) เป็นคำขอ HTTPS POST ไปยัง `https://24social.in.th/api/v2` มี TLS certificate verification, timeout, ไม่ตาม redirect, ไม่ส่งคีย์มาที่ Browser รายการจริงจะแสดงเพื่อรีวิวเท่านั้น ไม่เพิ่มเข้ารายการขายอัตโนมัติ (จำกัดแสดง 500 รายการ)

## Automated Tests

จากโฟลเดอร์โปรเจกต์ `py -3 -m unittest discover -s tests -v` (หรือ `python -m unittest discover -s tests -v`) การทดสอบใช้ฐานข้อมูลชั่วคราวและ mock Provider response ไม่ใช้เครดิตจริง

## ขอบเขตและข้อจำกัด

- สั่งซื้อและเติมเงินเป็น Mock เท่านั้น ไม่มีการเรียก add/refill/cancel ของ Provider จริง ไม่มี Payment Gateway หรือการโอนเงิน
- ยังไม่ได้ตรวจสอบ API Key จริง, ราคาจริง, รูปแบบข้อมูลจริง, สกุลเงินต้นทาง, หรือสิทธิ์ในการนำบริการไปขายต่อ
- ตรวจราคาและหักเครดิตจากฝั่ง Server, SQLite transactions, idempotency ต่อการใช้ request ID เดิม, RBAC แบบลูกค้า/แอดมิน, session cookie และ CSRF; มาตรการเหล่านี้เป็นต้นแบบ ไม่ได้หมายความว่าพร้อม Production
- ห้ามนำไปเปิดสู่ Internet: ใช้ `127.0.0.1` เท่านั้น มีรหัสผ่าน Demo คงที่ ยังไม่มี production HTTPS, brute-force protection, password reset, MFA, audit trail แบบเต็ม, reconciliation กับผู้ให้บริการ, queue, production backup หรือ security review
- ระยะถัดไป: ตรวจสัญญาตัวแทนจำหน่ายและเงื่อนไขแพลตฟอร์ม, เลือกบริการที่ได้รับอนุญาต, ทำ Provider adapter และทดสอบ sandbox (ถ้ามี), ยืนยันวิธีคิดราคา/สกุลเงิน/ขั้นต่ำ-สูงสุด, เพิ่มระบบชำระเงินที่ได้รับอนุมัติ, refund/reconciliation, queue, ตรวจสอบความปลอดภัยก่อนใช้งานจริง
- ชื่อ Social Studio เป็นชื่อชั่วคราว สามารถเปลี่ยนได้ใน `web/index.html`, `web/app.js` และปรับสีใน `web/style.css`
