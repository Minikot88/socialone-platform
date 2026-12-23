> Historical security requirements and legacy-runtime notes retained for traceability. Current design must follow the approved architecture; no legacy Python/SQLite behavior described below is active.

# Local Security

## V4 candidate

FastAPI เพิ่ม request ID, กำหนด Host/Origin แบบเจาะจง, จำกัดขนาด JSON, แยกคุกกี้จากระบบ SQLite และอัปเกรดรหัสผ่านเป็น Argon2id เมื่อเข้าสู่ระบบ PostgreSQL ใช้บัญชี runtime แยกจากผู้ทำ migration และจำกัดการแก้/ลบ ledger คุกกี้ของสภาพแวดล้อมปัจจุบันใช้ข้อยกเว้น HTTP เฉพาะ loopback

หลักฐานสแกนและขอบเขตที่ยังค้างอยู่ใน [รายงาน V4](../../SOCIALONE_MASTER_V4.md) และ OWASP ASVS 5.0 L2 checklist

Bind ที่ 127.0.0.1 ตรวจ Host และ Origin, session cookie HttpOnly/SameSite, CSRF token, PBKDF2, RBAC, login rate limit, SQL parameters, output encoding, CSP และ audit log เฉพาะกิจกรรมที่รองรับ

URL ของคำสั่งซื้อถูกตรวจรูปแบบก่อนบันทึกและแสดงเป็นข้อความ Server ไม่มีการ fetch URL นี้ Adapter จริงกำหนด endpoint ตายตัว

บัญชีสาธิตเป็นข้อมูลทดสอบในเครื่อง และระบบนี้อยู่ในขอบเขต Local เท่านั้น ตรวจฐานข้อมูลสำรองและเก็บไว้ในพื้นที่ส่วนตัว


## สิทธิ์เจ้าหน้าที่ในรอบต่อเนื่อง

ตรวจสิทธิ์จาก SQLite ตาม request และกรองข้อมูลใน dashboard/operations. เจ้าหน้าที่คืนเครดิตได้เมื่อมีทั้ง Orders และ Finance. Owner เท่านั้นที่จัดการบทบาทหรือสำรองฐานข้อมูล. ตั้ง SOCIALONE_DEMO=0 เพื่อระงับรหัสผ่านและ session ของบัญชีสาธิตที่ยังใช้รหัสผ่านตั้งต้น. การสร้างบัญชี Owner เฉพาะทำผ่าน Terminal


## 24TERM

สิทธิ์ provider/catalog/orders แยกด้วย RBAC เดิม. Owner เท่านั้นที่เผยแพร่ อนุมัติ และผูกออเดอร์จริงเดิม. Public asset URL เก็บเป็นข้อมูลและยังใช้ placeholder; ไม่มี fetch URI จากผู้ใช้. Live dispatch ปิดตายที่ code path นี้.
