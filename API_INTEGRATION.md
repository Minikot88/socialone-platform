# Provider Integration

## QA บนเครื่อง 12 ธันวาคม 2569

ใช้ [SyncCatalog](scripts/qa-local.ps1) ร่วมกับ [ตัวนำเข้าฝั่งโฮสต์](scripts/qa_catalog_sync.py) เมื่อยืนยันตัวตนเว็บ 18015 และ PostgreSQL rehearsal 55433 แล้ว คำสั่ง `pwsh -NoProfile -File scripts/qa-local.ps1 -Action SyncCatalog` อ่านข้อมูลจริงและเขียนเฉพาะข้อมูลนำเข้าในฐานทดสอบ เก็บไฟล์คีย์และ Secret Mount เดิมไว้ที่โฮสต์ แยกจากเซิร์ฟเวอร์ QA ห้ามนำคีย์ไปใส่ในเว็บ รายงาน หรือบันทึกการทำงาน

[ผลซิงก์](reports/private/real-first-1212/sync3.jsonl) และ [ตาราง 24term](24TERM_API_COVERAGE_MATRIX.md) แสดงผลการอ่านจริง 24Social มี 340 บริการ 75 หมวด ไม่มีรายการที่ระบุทั้ง THB และหน่วยราคาครบชัดเจน จึงไม่อนุมานราคาขายหรืออัตราต่อพัน จำนวนที่อนุมัติให้แสดงยังเป็นศูนย์ [อ่านยอด 24Social](reports/private/real-first-1212/social-balance.json) ได้โดยไม่บันทึกจำนวนเงิน การอ่านยอดทำแยกจากการซิงก์ ไม่ลงยอดจริงเข้า Test Wallet

หากนำเข้าไม่ได้ ให้ตรวจเวลาแค็ตตาล็อกล่าสุดและหลักฐานข้อผิดพลาดของแต่ละผู้ให้บริการ การซิงก์แยกธุรกรรมตามผู้ให้บริการ ไม่มีการใช้ข้อมูลตัวอย่างแทนแค็ตตาล็อกจริง การจำลองหลังล็อกอินอยู่คนละหน้ากับหน้าบริการสาธารณะ การสั่งซื้อจริงและการตรวจสถานะที่ไม่มี ID ที่ได้รับอนุญาตยังปิดไว้

## FastAPI V4

Compatibility API รองรับ `/api/…` และ `/api/v1/…` บน PostgreSQL `/openapi.json` แสดงสัญญา typed สำหรับ health, ready, identity และ login ส่วน route ธุรกิจยังใช้สัญญาที่ระบบเดิมทดสอบไว้

V4 ใช้ HTTPX ภายใต้ allowlist สำหรับ 24term v1/v2/legacy และ 24Social `services`/`balance` TLS ตรวจ certificate, ปิด redirect และใช้ parser/opt-in ของแต่ละ Provider Compose โปรไฟล์ปัจจุบันอยู่ใน private network แบบ mock ดู [ผล fixtures, Live Read-Only และ Live Purchase](V4_EXECUTION_REPORT.md)

อ่านสถานะคำสั่งซื้อจำลองหลายรายการผ่าน GET /api/mock-status?id=…&id=… โดยคุมสิทธิ์ระดับคำสั่งซื้อ. Mock orders ใช้ provider จำลองใน `server.py` และบันทึกสถานะใน SQLite

Admin เรียก `POST /api/admin/provider` ด้วย action `services` หรือ `balance` เท่านั้น ปลายทาง `https://24social.in.th/api/v2` ต้องมี `SOCIAL_API_ENABLED=1` พร้อม `SOCIAL_API_KEY` ใน process environment ฝั่งเซิร์ฟเวอร์ ป้อนคีย์จากแหล่งที่บอสกำหนดเมื่อพร้อมทดสอบ

เปิด TLS และ hostname verification จำกัดเวลา ขนาดข้อมูล และความถี่ แอดมินระงับการอ่านได้ผ่าน Local settings. ปิด redirect ตัดคีย์ออกจากค่าที่คืนสู่ Browser รายการนำเข้าอยู่ใน provider_drafts แยกจาก catalog ขาย

รอบนี้ทดสอบผ่าน HTTP fixtures ประเภท response ปกติ/ผิดรูปและการตรวจ opt-in. การเรียก API จริงมีสถานะ NOT_VERIFIED


## Validation ในรอบต่อเนื่อง

อ่านจำนวนเงินด้วย decimal exact และเก็บราคา Draft เป็นข้อความ. สกุลเงินเป็นรหัสสามตัวอักษรที่ normalize เป็นตัวพิมพ์ใหญ่. รวมรหัสบริการซ้ำโดยเก็บข้อมูลที่ถูกต้องล่าสุดของรหัสนั้น และคืนจำนวน received, duplicates และ rejected. Draft update เฉพาะ payload ที่เปลี่ยน. ทดสอบ TLS, timeout, error handling และการปิด/เปิด opt-in ผ่าน fixtures. ยังต้องยืนยันรูปแบบ payload จริงกับผู้ให้บริการ

## เปิด LIVE READ-ONLY สำหรับ services/balance

เก็บ API key ใน Terminal ที่ใช้เปิด SocialOne. ตั้ง SOCIAL_API_ENABLED เป็น 1 และคง Provider Settings เป็นอนุญาต. ตัวอย่าง Windows PowerShell 5.1

```powershell
Set-Location 'D:\git\socialone-platform'
$secret = Read-Host '24Social API key' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $env:SOCIAL_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $env:SOCIAL_API_ENABLED = '1'
    .\start-local.bat -Restart -NoBrowser
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    Remove-Item Env:SOCIAL_API_KEY,Env:SOCIAL_API_ENABLED -ErrorAction SilentlyContinue
    $secret.Dispose()
}
```

จากหน้า Provider API ใช้คำสั่งอ่านยอดหรือ Sync เข้า Draft. จังหวะเปิดแอปอย่างเดียวจะไม่เรียก Provider. เก็บยอดและสกุลเงิน Provider แยกจาก TEST WALLET. Normalization ของราคาเก็บทศนิยมโดยไม่แปลงหน่วยอัตโนมัติ. รายการซ้ำใช้ snapshot ที่ตรวจได้ล่าสุด. การหายของรายการอนุมานได้เฉพาะชุดข้อมูลที่สมบูรณ์และไม่ว่าง. Live Order DISABLED และวงเงินจริง 0. ไม่มีหลักฐานยืนยัน Sandbox ทางการ


## Provider 24TERM

[วิธีตั้งคีย์และขอบเขต v1/v2](24TERM_API_INTEGRATION.md). Provider balance ของ 24TERM และ 24Social แยก namespace.

## Complete 24TERM

[API Reference](24TERM_API_REFERENCE.md) · [Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md) · [Error Codes](24TERM_ERROR_CODES.md) · [Lifecycle](24TERM_ORDER_LIFECYCLE.md)

ตั้งคีย์ผ่าน environment ฝั่ง Backend ตาม [คู่มือ 24TERM](24TERM_API_INTEGRATION.md). 24term อ่าน v1 จาก X-API-Key หรือ Bearer และ v2 จาก form body. เลือก Legacy Preview สำหรับตรวจ public catalog โดยเปิด read opt-in. v1 จัดการ catalog และเป็นแหล่งสถานะหลัก. v2 compatibility ใช้ดูรายการ ยอด และสถานะ. การซื้อใช้ fixtures และสถานะ held บน Local. การตรวจ authenticated Live เป็น NOT_VERIFIED.
