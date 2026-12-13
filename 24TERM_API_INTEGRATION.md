# 24TERM API Integration

ตรวจหน้า Developer ที่ render ด้วย JavaScript ครบ 10 หัวข้อรวม v2 และ Postman Collection ทางการ 10 requests วันที่ 9 ธ.ค. 2569. ตรวจหน้าแรกและหน้ารวมเกมสาธารณะโดยไม่ส่งรายการ. หน้ารายละเอียดเกมเปลี่ยนเส้นทางและยังไม่ยืนยันฟิลด์เฉพาะเกมนอก Developer contract. [Developer](https://24term.in.th/developer#quickstart) · [Games](https://24term.in.th/games)

## สัญญาและข้อจำกัด

| กลุ่ม | Endpoint | SocialOne |
|---|---|---|
| v1 | GET /api/v1/products | Catalog แยก namespace 24TERM |
| v1 | GET /api/v1/products/detail?product_code=… | อ่านแพ็กเกจ ราคา และอนุญาตเฉพาะ image URL ที่เป็น HTTPS host ที่กำหนด |
| v1 | GET /api/v1/balance | เก็บยอดและสกุลเงิน Provider แยกจาก TEST WALLET |
| v1 | GET /api/v1/order/{id} | Owner ระบุออเดอร์เดิมที่ได้รับอนุญาต จึงอ่านสถานะหรือกำหนดให้ติดตามได้ |
| v1 | POST /api/v1/topup | ตรวจ contract จากเอกสาร. Dispatch DISABLED เนื่องจาก API ไม่ระบุกลไกส่งวงเงินหรือยืนยันราคาจ่ายสูงสุด |
| v2 | POST /api/v2 | อ่าน services, balance และ status ใน adapter; single/multiple status ใช้ fixture. ตรวจสัญญา add ด้วย fixture; transport ปฏิเสธการส่ง add |
| Legacy | GET /products, GET /products/detail | มีในเอกสารเพื่อรองรับระบบเก่า. อ่านได้ใน Legacy Preview ด้วย opt-in และใช้ fixture ตรวจ envelope; catalog หลักใช้ v1 |

v1 ใช้ X-API-Key และ envelope `success/code/message/statusCode/data`. v2 ใช้ form body และตรวจ `error`. URL host ตายตัว, TLS เปิดตรวจ certificate/hostname, ปิด redirect, จำกัด response และระงับ payload ที่สะท้อนคีย์. คีย์อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น. เอกสารเต็มระบุ 1,200/min/key และ IP แต่ข้อความย่อระบุ 60/min/key จึงตั้งเพดาน Local 60/min รวม. ไม่ทดสอบ rate limit กับระบบจริง

เอกสารสินค้าอนุญาต `product_code` แบบมีตัวอักษร แต่หน้า Top-up ระบุ numeric. เก็บรหัสเกม/แพ็กเกจและ UID เป็น string โดยรักษาเลขศูนย์นำหน้า. ใช้ Decimal สำหรับต้นทุนและเงิน THB, integer satang สำหรับ TEST WALLET. เก็บ image URL ที่ผ่าน host allowlist ไว้ใน Draft สำหรับการตรวจสิทธิ์. Customer ใช้สัญลักษณ์ Local จนกว่า Owner จะบันทึกสิทธิ์เผยแพร่ภาพจาก URL ที่อนุญาต. URL ที่เปลี่ยนต้องตรวจสิทธิ์อีกครั้ง

แผนที่สถานะ v1: paid, pending, success, canceled. v2: Pending, In progress, Processing, Completed, Canceled. ไม่รองรับ cancel/refill จริงหรือ Partial. ไม่พบ sandbox หรือ endpoint ค้นด้วย reference ที่ยืนยันได้. กรณี timeout, 502 paid และ 409 duplicate ต้องติดตามหรือประสาน Provider โดยไม่สร้างเลขอ้างอิงใหม่เอง. SocialOne อ่านเฉพาะ ID ที่ Owner ระบุและ opt-in. คิว SQLite ตั้งเวลาใหม่ได้หลัง restart, สิ้นสุดใน 10 นาที, backoff สำหรับ 429/timeout และพักเมื่อ 401

## ตั้งคีย์สำหรับ Live Read-Only

ป้อนคีย์ที่ PowerShell ของเครื่อง Local และใช้ Demo Admin เปิด 24TERM Provider เพื่อสั่งอ่านหรือ Sync. Scheduled Sync ปิดเป็นค่าเริ่มต้น. ตั้ง SOCIALONE_24TERM_SYNC_MINUTES ตั้งแต่ 10 นาทีขึ้นไปเมื่อได้รับอนุญาตให้ซิงก์ตามเวลา

```powershell
Set-Location 'D:\git\socialone-platform'
$secret = Read-Host '24TERM API Key' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $env:SOCIALONE_24TERM_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $env:SOCIALONE_24TERM_ENABLED = '1'
    $env:SOCIALONE_24TERM_LIVE_ORDER_ENABLED = '0'
    .\start-local.bat -Restart -NoBrowser
    Invoke-RestMethod http://127.0.0.1:8000/api/health
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    Remove-Item Env:SOCIALONE_24TERM_API_KEY,Env:SOCIALONE_24TERM_ENABLED,Env:SOCIALONE_24TERM_LIVE_ORDER_ENABLED -ErrorAction SilentlyContinue
    $secret.Dispose()
}
```

ตัวแปร Live Order แสดงเจตนาปิดเท่านั้นและไม่มีผลเปิด dispatch. แม้มีคีย์หรือมีการอนุมัติใน Local คำสั่งซื้อจริงยังถูกพัก. ต้องได้กลไกจำกัดราคาจาก Provider และการอนุมัติใหม่ก่อนทดสอบต้นทุนจริง

ตั้ง SOCIALONE_24TERM_LOW_BALANCE_THB เมื่อทราบระดับยอดที่ต้องการให้แจ้งเตือน. หน้า Provider แสดง Sync ล่าสุดและแจ้งเมื่อเกิน 24 ชั่วโมง. หน้า Admin Orders แยกต้นทุนที่ต่างจาก snapshot และรายการที่ยังยืนยันคืนเงินไม่ได้.

## ตั้งค่าที่เพิ่มใน Complete 24TERM

- SOCIALONE_24TERM_AUTH เลือก x-api-key (ค่าเริ่มต้น) หรือ bearer
- SOCIALONE_24TERM_SYNC_MINUTES ค่าเริ่มต้น 0. ตั้ง 1440 เพื่อพยายามซิงก์วันละครั้งหลัง opt-in. Manual Sync หรือ Scheduled Sync ล่าสุดคุมช่วงรอครั้งถัดไป
- SOCIALONE_24TERM_REQUESTS_PER_MINUTE ค่าเริ่มต้น 60 และเพดาน 1,200 ต่อ process สำหรับ authenticated traffic ทั้งหมด
- SOCIALONE_24TERM_LEGACY_REQUESTS_PER_MINUTE ค่าเริ่มต้นและเพดาน 50 ต่อ process
- Legacy Preview เปิดจาก Admin หลังตั้ง read opt-in. ข้อมูล Legacy ใช้ตรวจการเชื่อมต่อโดยไม่ import ต้นทุนทับ v1

ดู [Reference](24TERM_API_REFERENCE.md), [Coverage](24TERM_API_COVERAGE_MATRIX.md) และ [ผลทดสอบ](24TERM_TEST_REPORT.md).
