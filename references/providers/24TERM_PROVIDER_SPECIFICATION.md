# 24Term Provider Specification

Status: preserved requirements and provider API reference. Runtime reports and prior acceptance are historical evidence only; they do not authorize provider calls or claim the new implementation is complete.


---

# Source: `24TERM_API_REFERENCE.md`

# 24term API Reference

ตรวจหน้า [Developer](https://24term.in.th/developer#quickstart) ที่เรนเดอร์ JavaScript, [หน้ารวมเกม](https://24term.in.th/games) และ Postman Collection ทางการเมื่อ 9 ธ.ค. 2569. อ่าน Getting Started, Authentication, response, catalog, top-up, status, balance, v2/SMM, Legacy, error, refund, limits, usage และตัวอย่าง cURL/Node.js/PHP. Collection ที่ตรวจในโครงการมี 10 requests. ข้อมูลในตารางเป็นโครงสัญญาและหลักฐานจากเอกสารแสดงต่อสาธารณะ.

## Base URL และ authentication

เรียกผ่าน HTTPS ที่ `https://24term.in.th` จาก Backend. v1 ใช้ `X-API-Key` เป็นค่าเริ่มต้น หรือ `Authorization: Bearer` ผ่าน `SOCIALONE_24TERM_AUTH=bearer`. เอกสารกำหนดคีย์ `24t_` + hex 60 ตัว. คีย์ของบัญชีเดียวกันเห็นออเดอร์และใช้กระเป๋าเดียวกัน. v2 ใช้คีย์ใน form body. Legacy เป็น public GET. SocialOne ต้องเปิด opt-in สำหรับการอ่านทุกแบบ.

## v1

| Method / path | Request | Response data |
|---|---|---|
| GET /api/v1/products | auth | รายการ `product_code, name, description, image, product_type, min_price, popular` |
| GET /api/v1/products/detail | auth, query `product_code` | `product` และ `product_detail[]` แต่ละแถว `package_id, name, price` |
| POST /api/v1/topup | auth, JSON `product_code, package_id, uid, reference` | `data.order` หรือโครง error; 402 ตัวอย่างมี `order, required, balance` |
| GET /api/v1/order/{id} | auth, ID ของบัญชี | `data.order` |
| GET /api/v1/balance | auth | `balance, currency` (THB) |

Envelope ระบุ `success, code, message, statusCode, data`. ตรวจชนิดและความสอดคล้องของ HTTP กับ statusCode, ความสำเร็จ และ code OK. ตัวอย่าง catalog/balance ของผู้ให้บริการละ `message` จึงยอมให้ละได้และตรวจชนิดเมื่อส่งมา. เมื่อ error เก็บ code ที่ตรงตารางและใช้ข้อมูลประกอบที่ผ่าน validation เท่านั้น.

`data.order` มี `id, order_id, status, product_code, package_id, uid, price, game_name, package_name, reference, failure_reason, refunded, created_at`. Alias ID ต้องตรงกันเมื่อได้รับทั้งสองฟิลด์. `refunded` เป็น true, false หรือ null. Catalog รองรับรหัสอักษรผสมตัวเลข. ตาราง Top-up กำหนด numeric string สำหรับรหัสเกมและแพ็กเกจ. Fixture การส่งใช้ numeric string และเก็บเลขศูนย์นำหน้า. UID เป็น ASCII 1–50 ตัวแบบไม่มีช่องว่างใน SocialOne. ใช้ reference 1–100 ตัวจาก A–Z, a–z, 0–9, underscore, dot, colon, hyphen. SocialOne บังคับใช้ reference ทุกออเดอร์.

## v2

`POST /api/v2` รับ `key` และ `action` เป็น form-urlencoded.

| Action | ฟิลด์เพิ่ม | Response |
|---|---|---|
| services | — | รายการ `service,name,type,category,rate,min,max,dripfeed,refill,cancel`; Package หน่วยเดียว |
| add | `service,link` (UID) | `order` |
| status | `order` | `charge,start_count,status,remains,currency` |
| status หลายรายการ | `orders` คั่นด้วยจุลภาค สูงสุด 100 | map จาก order ID ไปยังผลหรือ per-order error |
| balance | — | `balance,currency` |

Error มี `error` แม้บางกรณี HTTP สำเร็จ. สถานะมี Pending, In progress, Processing, Completed, Canceled. Provider ระบุ refill, refill_status, cancel เป็น unsupported. เอกสารไม่ระบุ idempotency สำหรับ add. SocialOne มีตัวตรวจ request/response สำหรับ add ใน Local contract test.

## Legacy

`GET /products` และ `GET /products/detail?product_code=…` ใช้ envelope `statusCode,message,data,timestamp`. Adapter ตรวจ envelope และ normalize catalog รูปแบบที่พบในเอกสาร v1 เพื่อใช้ใน preview. ยังไม่มี payload จาก Legacy จริงสำหรับตรวจความเข้ากันได้ และเส้นทาง Legacy ไม่เขียนทับแค็ตตาล็อก v1.

## ข้อจำกัดและความแตกต่างจาก Requirement เดิม

- เอกสารเต็มให้ 1,200/min ต่อคีย์และต่อ IP ใน v1 และแสดง 1,200/min สำหรับ v2. Quickstart แบบย่อระบุ 60/min ต่อคีย์. SocialOne ใช้เพดานร่วมฝั่ง Local 60/min โดยเริ่มต้น ค่าที่ปรับได้สูงสุด 1,200. Legacy ใช้เพดาน Local แยก 50/min/IP ตามตัวเลขที่เอกสารให้สำหรับรายการสินค้า.
- ราคาของ Provider อาจ cache ราว 10 นาที. เอกสารแนะนำซิงก์อย่างน้อยวันละครั้ง ใช้ actual price จาก order response และ poll 10–30 วินาทีไม่เกิน 10 นาที. SocialOne ใช้ 20 วินาที, exponential backoff เมื่อการอ่านสะดุด และ 30 วินาทีสำหรับ read timeout.
- v1 ไม่มีฟิลด์ max charge หรือ quote lock ในเอกสาร. v2 ไม่มี reference ที่ระบุสัญญา idempotency. ราคาที่เพิ่งอ่านจึงใช้ประกอบการตรวจวงเงินของ Owner และเก็บรายการพักสำหรับทบทวน.
- เว็บไซต์ลูกค้าระบุฟังก์ชันตรวจชื่อผู้เล่น ส่วน Developer ไม่มี endpoint ยืนยันชื่อหรือ Server ID. Cashcard reseller, refill, refill status และ cancel ระบุว่าไม่รองรับ. Webhook/เพิ่ม rate limit ให้ติดต่อทีมงาน. Sandbox, reference lookup และ webhook contract ยัง NOT_VERIFIED.
- ชื่อเกมและภาพในเว็บมีสิทธิ์ของเจ้าของที่เกี่ยวข้อง. ระบบเผยแพร่เฉพาะ URL HTTPS host ที่อนุญาตและภาพที่ Owner บันทึกหลักฐานสิทธิ์ทีละเกม.

[API Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md) · [Error Codes](24TERM_ERROR_CODES.md) · [Lifecycle](24TERM_ORDER_LIFECYCLE.md)

---

# Source: `24TERM_API_INTEGRATION.md`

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
# Historical Windows runtime command omitted; no provider runtime is active in this foundation.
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

---

# Source: `24TERM_ERROR_CODES.md`

# 24term Error Codes

อิง [Developer 24term](https://24term.in.th/developer#quickstart) ตรวจ 9 ธ.ค. 2569. ตรวจ code ประกบ HTTP status ทั้ง 16 รายการด้วย fixtures. Local ไม่มีการ retry ส่งซื้อ. ข้อปฏิบัติด้านการคืน Provider ต้องมีหลักฐานจาก order เดิมและยอดที่ตรวจได้.

| Code | HTTP | ข้อความที่แจ้งผู้ใช้ | Diagnostic สำหรับ Admin | ผลทางการเงินและ retry | คืนเงิน/คิวตรวจ |
|---|---:|---|---|---|---|
| VALIDATION_ERROR | 400 | ตรวจข้อมูลในรายการ | ตรวจ numeric รหัส, UID, reference | ไม่มีการหักใหม่; แก้ข้อมูล | ไม่มีคืนอัตโนมัติ |
| PROVIDER_NOT_SUPPORTED | 400 | ประเภทนี้ยังเติมผ่าน API ไม่ได้ | ตรวจ product_type เช่น cashcard | ไม่มีการหักใหม่ | ไม่เข้าคิว |
| UNAUTHORIZED | 401 | Provider ใช้งานไม่ได้ชั่วคราว | ตรวจคีย์, รูปแบบ header, revoke | พัก polling และรอ Owner ตรวจ | ไม่คืนโดยอาศัย code |
| INSUFFICIENT_BALANCE | 402 | เครดิตของ Provider ไม่เพียงพอ | ดู required, balance จาก envelope ที่ตรวจแล้ว | ไม่มีการหักใหม่; ตรวจยอด | ไม่เข้าคิวเมื่อยืนยันว่าไม่ถูกหัก |
| DEBIT_FAILED | 402 | Provider ยังตัดเครดิตไม่ได้ | ตรวจยอดและธุรกรรมพร้อมกัน | ไม่มีการหักสำเร็จตามเอกสาร; ตรวจยอด | ตรวจ ledger หากข้อมูลขัดกัน |
| PRODUCT_NOT_FOUND | 404 | เกมนี้ยังไม่เปิดให้บริการ | ตรวจเกมถูกถอดและซิงก์ใหม่ | ไม่มีการหักใหม่ | ไม่เข้าคิว |
| PACKAGE_NOT_FOUND | 404 | แพ็กเกจนี้ยังไม่เปิดให้บริการ | ตรวจเกมและ ID แพ็กเกจ | ไม่มีการหักใหม่ | ไม่เข้าคิว |
| ORDER_NOT_FOUND | 404 | ไม่พบรายการ | ตรวจ ID และสิทธิ์บัญชี | สถานะเงินเดิมยังต้องตรวจ | ส่งเข้าตรวจหากเป็นรายการที่ติดตาม |
| NOT_FOUND | 404 | Provider ไม่พบเส้นทาง | ตรวจ path และ method | ไม่มีการหักใหม่ตามเอกสาร | ตรวจเวอร์ชัน |
| DUPLICATE_REFERENCE | 409 | ตรวจพบรายการเดิม | จับคู่ data.order, UID และ reference | ไม่มีการหักซ้ำ | ตรวจรายการเดิมก่อนเปลี่ยนสถานะ |
| TOPUP_REJECTED | 422 | Provider ปฏิเสธรายการ | ตรวจเหตุผลและสถานะ canceled | เอกสารระบุคืนอัตโนมัติ | ใช้ refunded ที่ตรวจได้ |
| RATE_LIMITED | 429 | กรุณารอก่อนลองอีกครั้ง | ตรวจ budget ต่อคีย์และ IP | อ่านซ้ำแบบ backoff | ไม่ใช้ code ยืนยันคืน |
| PAYLOAD_TOO_LARGE | 413 | ข้อมูลมีขนาดเกินกำหนด | เอกสารจำกัด body 10MB | แก้ request ก่อนส่ง | ไม่เข้าคิว |
| TOPUP_ERROR | 502 | รายการอยู่ระหว่างตรวจสอบ | ตัวอย่างสถานะ paid; ตรวจ ID เดิม | อาจตัดแล้ว; อ่านสถานะ | ส่งเข้าคิวเมื่อเกินเวลา |
| INTERNAL_ERROR | 500 | ยังยืนยันผลรายการไม่ได้ | ตรวจ reference และสถานะเดิม | ผลอาจกำกวม; ห้ามเริ่มรายการซ้ำ | ตรวจ Provider ledger |
| PROVIDER_UNAVAILABLE | 503 | Provider หยุดให้บริการชั่วคราว | ตรวจสถานะ Provider และ circuit breaker | ตามเอกสารยังไม่ได้สร้างออเดอร์; รอระบบกลับ | ตรวจเพิ่มเมื่อไม่มี envelope ที่ยืนยันได้ |

`UNKNOWN_UPSTREAM_ERROR` ใช้เมื่อ code ใหม่หรือ HTTP ไม่ตรงตาราง. Malformed response, timeout, circuit open และ unknown status มี code Local ที่คงที่. Admin เห็น code ที่ผ่านชุดตัวกรองและประวัติ Sync. v2 คืน `V2_ERROR` โดยไม่ส่งข้อความดิบของ Provider ไปยังเบราว์เซอร์. ชุดคำแนะนำการแจ้งผู้ใช้และการกระทบยอดในตารางเป็น runbook สำหรับกรณีที่ Provider รองรับการจัดส่ง Live ในภายหลัง.

---

# Source: `24TERM_ORDER_LIFECYCLE.md`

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

---

# Source: `24TERM_API_COVERAGE_MATRIX.md`

# 24term API Coverage Matrix

## หลักฐานการอ่านจริง 14 ธันวาคม 2569

- v1 อ่าน `products` และ `products/detail` ได้ 62 เกม 660 แพ็กเกจ มีแพ็กเกจใน 55 เกม และพบข้อมูลอ้างอิงภาพ 62 เกม ตัวนำเข้า QA ปฏิเสธ snapshot นี้เพราะเกมที่เคยมีแพ็กเกจขาดไปจากชุดที่มีแพ็กเกจ Source ที่ตรวจแล้วให้ Main และ manual sync รักษาชุดเดิมเมื่อพบกรณีดังกล่าวเช่นกัน [หลักฐานอ่านจริง](reports/private/provider-api-continuation-20261214/live-24term.json) [หลักฐาน QA](reports/private/provider-api-continuation-20261214/qa-live-catalog.log)
- เอกสาร v1 ระบุว่าใช้ `reference` เดิมแล้วได้รับรายการเดิมใน `DUPLICATE_REFERENCE` และระบุว่าการตอบ `TOPUP_ERROR` อาจมีรายการที่ตัดยอดแล้วและต้องติดตามด้วย ID คำขอ `topup` ไม่มีฟิลด์จำกัดราคาสูงสุด ราคาที่ใช้ตัดเงินจริงอยู่ในผล Order จึงคงสถานะพักรายการจริงไว้ ระบุรายการและวงเงินก่อนทดสอบเมื่อมีกลไกคุมวงเงินที่ยืนยันได้ [24term Developer](https://24term.in.th/en/developer/)
- การทดสอบ fixture ครอบคลุม checkout แบบจำลอง คำขอซ้ำ การอ่านสถานะออเดอร์ที่รู้ ID การกระทบยอด debit/refund การตอบกลับกำกวม และการรักษา catalog เมื่อเกมเดิมหายหรือไม่มีแพ็กเกจ สิทธิ์ตรวจออเดอร์จริงยังไม่มี และไม่มีการสร้างออเดอร์จริงรอบนี้ [ผลทดสอบ](reports/private/provider-api-continuation-20261214/provider-focused-retry.log)

## หลักฐานการอ่านจริง 12 ธันวาคม 2569

ยืนยันการอ่าน 5 จาก 12 กรณีในตารางเดิม รอบนี้อ่านจากโฮสต์แล้วนำเฉพาะแค็ตตาล็อกเข้า QA 18015 ผ่าน [ตัวนำเข้า](scripts/qa_catalog_sync.py) ระบบเว็บแยกอยู่บน loopback และปิดการเรียกผู้ให้บริการ การสั่งซื้อและรับเงินจริงยังปิดอยู่

- [v1](reports/private/real-first-1212/sync3.jsonl) พบ 62 เกม แพ็กเกจ 662 รายการใน 56 เกม โดย 6 เกมไม่มีแพ็กเกจ ยังไม่อนุมัติราคาขาย
- [v2](reports/private/real-first-1212/term-v2.json) อ่าน 662 บริการ 49 หมวด รหัสแพ็กเกจ v1 ต้องจับคู่กับเกม [ตรวจรหัส](reports/private/real-first-1212/term-crosscheck.json) แล้วไม่รวมราคาข้ามรุ่นโดยอาศัยเลขรหัสอย่างเดียว
- [ผลการอ่านยอดทั้งสองรุ่นและ Legacy](reports/private/real-first-1212/term-api-check.json) ตรวจเฉพาะความสำเร็จและสกุลเงิน ไม่มีมูลค่ายอดเหลือหรือคีย์ในรายงาน Legacy คืน ProviderError จึงไม่เลือกเกมไปอ่านรายละเอียด การตอบ HTTP 403 เป็นหลักฐานเก่า
- ไม่มีเลขคำสั่งซื้อเดิมที่ระบุสิทธิ์ให้ตรวจ จึงไม่มีการเรียก status หรือสร้างคำสั่งซื้อเพื่อทดสอบ

แหล่งข้อมูล [Developer 24term](https://24term.in.th/developer#quickstart) ตรวจ 9 ธ.ค. 2569. ฟิลด์และขีดจำกัดรายกรณีอยู่ใน [API Reference](24TERM_API_REFERENCE.md) และสถานะทุก error อยู่ใน [Error Codes](24TERM_ERROR_CODES.md).

| API | กรณี | โค้ดที่ใช้ได้ใน SocialOne | หลักฐาน Local | Live |
|---|---|---|---|---|
| v1 | GET /api/v1/products | Full sync | fixture + Admin E2E | LIVE_READ · 62 |
| v1 | GET /api/v1/products/detail | Sync รายเกมและ preflight วงเงิน | checksum ราคา, ID และ metadata fixtures | LIVE_READ · 662 packages |
| v1 | POST /api/v1/topup | ตัวตรวจ payload/result และรายการพัก | fixture สี่ผลลัพธ์และ network write guard | DISABLED |
| v1 | GET /api/v1/order/{id} | Owner ระบุ ID และติดตามเมื่อ opt-in | status, refund และ identity fixtures | NOT_VERIFIED |
| v1 | GET /api/v1/balance | อ่านและ cache SQLite | fixture + Admin E2E | LIVE_READ · THB |
| v2 | services | ตรวจ Package และแสดงผลใน Admin | fixture | LIVE_READ · 662 |
| v2 | add | ตัวตรวจ payload/result | fixture + network write guard | DISABLED |
| v2 | status / order | Owner ระบุ ID | fixture | NOT_VERIFIED |
| v2 | status / orders | Owner ระบุ ID สูงสุด 100 | fixture เดี่ยว/หลายรายการ/ขอบเขต | NOT_VERIFIED |
| v2 | balance | อ่านและ cache SQLite | fixture | LIVE_READ · THB |
| Legacy | GET /products | Preview จาก Provider panel | envelope + shape fixture | ProviderError · เคยได้ HTTP 403 |
| Legacy | GET /products/detail | อ่านผ่าน Legacy preview | fixture | NOT_VERIFIED |

พบ **8 เส้นทาง HTTP** (v1 5, v2 1, Legacy 2) และ **12 กรณีที่รองรับในเอกสาร** เมื่อนับ v2 เป็น 5 กรณีรวม single/multi status. ผล Local รอบนี้ **10/12 กรณีมีเส้นทางใช้งานอ่านเต็ม (83.3%)** และ **12/12 กรณีมี contract fixture หรือ validation (100%)**. ครั้งก่อนยังไม่ยืนยันการอ่านจริงในรอบ V4 รอบนี้ยืนยันได้ **5/12**. v2 มีอีก 3 action ที่จัดเป็น UNSUPPORTED ได้แก่ refill, refill_status และ cancel. พฤติกรรม POST v1/v2 ฝั่ง Provider ยังรอตรวจด้วยรายการที่ Owner อนุมัติและกลไกที่คุมวงเงินจริงได้.

| หัวข้อ Developer | จุดตรวจ |
|---|---|
| Getting Started, Authentication, Response Formats | API Reference, opt-in, X-API-Key, Bearer, form, legacy public GET |
| Games and Prices, v1 | field mapping, draft, full/incremental/scheduled sync, popularity และ min_price |
| Top-up, Order Status and Refund | lifecycle, numeric write guard, reference, polling, wallet isolation, actual ledger |
| Wallet Balance | v1/v2 balances แยกจาก Customer Test Wallet |
| v2 SMM Panel, Legacy | compatibility, single/multi status, read preview |
| Error Codes, Usage, Rate Limits | error matrix, circuit breaker, limits และ no retry on purchase |
| cURL, Node.js, PHP, Postman | ตรวจตัวอย่าง v1 และ v2 และ inventory Collection 10 requests; ใช้ fixture ใน Local |

---

# Source: `SOCIALONE_24TERM_INTEGRATION.md`

# SocialOne — 24term Game Top-up Integration Addendum

Revision: 1.0 | Date: 2026-12-09

## 1. Instruction and scope

เอกสารนี้เป็นข้อกำหนดเพิ่มเติมจาก SOCIALONE_MASTER_V3.md สำหรับเพิ่มระบบเติมเกมลงใน SocialOne เดิม ไม่ใช่โครงการใหม่ ให้ดำเนินงานจริงในโหมดปกติและรายงานผลเมื่อสิ้นสุดรอบ

- Workspace: `/Users/alongkot/git/socialone-platform` (current canonical root)
- Legacy master reference removed because it points outside this repository and is not authoritative.
- Local: `http://127.0.0.1:8000/`
- Reference: https://24term.in.th/developer#quickstart
- Full reference: https://24term.in.th/developer และ https://24term.in.th/en/developer/
- Game provider: 24term, base URL `https://24term.in.th`
- Existing social provider: 24Social (คงไว้เฉพาะบริการที่ได้รับอนุญาต; ไม่เปิดหรือเพิ่มการสร้าง engagement เทียมจริง)
- Design: Electric Blue + Cyber Gaming Accent ตามแนวทางที่เจ้าของเลือก
- Environment: Windows, PowerShell 5.1, Python/SQLite และ stack เดิม; ไม่ deploy ไม่ซื้อ domain ไม่แตะระบบงานอื่น
- ใช้ skill `$engineer-server` เฉพาะส่วนที่เกี่ยวข้องหากมีอยู่จริง

รักษาโครงสร้างและฟังก์ชันเดิม ไม่ rewrite หรือย้ายข้อมูลโดยไม่มีเหตุผล ตรวจสถานะปัจจุบันก่อน เพราะ 19/28 เป็นรายงานเก่าไม่ใช่สถานะสด ห้ามสมมติว่าความคืบหน้าปัจจุบันยังเท่าเดิม

## 2. Reference verification and preflight

1. อ่าน Master V3, PROJECT_STATUS.md, TASK_REGISTER.md, API_INTEGRATION.md, TEST_REPORT.md และ UI/theme documentation ปัจจุบัน
2. ตรวจ Git status, architecture, existing provider interfaces, routes, wallet ledger, database schema, scheduler และ tests
3. สำรอง SQLite อย่างสอดคล้องกันด้วย SQLite backup API หรือหยุดการเขียนที่เกี่ยวข้องอย่างปลอดภัย; เก็บต้นฉบับและตรวจ integrity
4. รัน baseline tests และบันทึกผลจริงก่อนแก้ไข
5. เปิดหน้า developer ของ 24term และตรวจเอกสารฉบับเต็มที่แสดงด้วย JavaScript ผ่าน browser ที่รองรับและได้รับอนุญาต; ตรวจ Postman collection หากผู้ให้บริการเผยแพร่และเข้าถึงได้
6. เก็บ API contract inventory, source URL, section, วันที่ตรวจ, endpoint, schema, error และข้อจำกัด โดยสรุปด้วยข้อความของเราเอง ไม่คัดลอกทั้งหน้า
7. ตรวจข้อมูลที่ไม่ตรงกันและถามผู้ให้บริการผ่านช่องทางทางการเมื่อจำเป็น; อย่าคาดเดา field, endpoint, rate limit หรือความสามารถที่ไม่ได้รับการยืนยัน
8. ศึกษา UX การเลือกเกมและแพ็กเกจบนเว็บจริงแบบ read-only โดยใช้เฉพาะหน้าและข้อมูลที่มีสิทธิ์เข้าถึง ไม่ส่งธุรกรรม ไม่ดึง session หรือ credential ไม่คัดลอก source code/asset ที่ไม่มีสิทธิ์

## 3. API contract checklist

ตารางนี้เป็นรายการอ้างอิงเชิงเทคนิคจากเอกสาร Developer; ตรวจเวอร์ชันล่าสุดก่อนเขียน adapter และใช้ fixtures ของเราเองในการทดสอบ

| Method | Path | Use |
|---|---|---|
| GET | `/api/v1/products` | Catalog |
| GET | `/api/v1/products/detail?product_code=...` | Packages |
| POST | `/api/v1/topup` | Authorized game purchase |
| GET | `/api/v1/order/{id}` | Order state |
| GET | `/api/v1/balance` | Provider funds |
| POST | `/api/v2` | Optional compatibility |
| GET | `/products` | Legacy, not primary |
| GET | `/products/detail` | Legacy, verify query separately |

v1 auth: `X-API-Key` (preferred) or `Authorization: Bearer ...`; server-only. v2 form body: `key`, `action`. v1 envelope keys: `success`, `code`, `message`, `statusCode`, `data`. v2 errors expose `error`. Legacy envelope differs. Do not log keys or raw headers. Verify status and JSON schema together; never trust message alone.

### 3.1 Data mapping

Catalog identity: `product_code` (string, preserve leading zero/alphanumeric). Product details: `product`, `product_detail`; observed product fields `name`, `description`, `image`, `product_type`; package fields `package_id`, `name`, `price`. Do not assume all products or package fields have identical types. `price` is THB provider cost, not retail price. Balance: `balance`, `currency`.

Top-up fields: `product_code`, `package_id`, `uid`, `reference`. Documented UID limit 50 ASCII characters; reference limit 100 with allowed pattern `[A-Za-z0-9_.:-]`. Package identifier numeric per documentation; product identifiers may be alphanumeric in catalog despite numeric wording in topup table — verify actual support without spending on probes. Preserve IDs as strings internally. Never strip leading zeros from UID. Verify per-game requirements, do not invent server/zone fields or player name verification. Use synthetic IDs in automated tests only.

Order fields to map when present: `id`, `order_id`, `status`, `product_code`, `package_id`, `uid`, `price`, `game_name`, `package_name`, `reference`, `failure_reason`, `refunded`, `created_at`. Verify type/nullability and treat absent/unknown fields safely. Keep both local and provider IDs with provider namespace.

### 3.2 v2 compatibility

Documented actions: `services`, `add`, `status` (single and multiple), `balance`. Multi status up to 100 IDs. Confirm exact request/response shape from live documentation before tests. Each package maps to one `service` ID with `type=Package`, `min=max=1`; `link` represents a player UID, not a URL. Status vocabulary: Pending, In progress, Processing, Completed, Canceled. No Partial fulfillment. Refill/refill_status/cancel are unsupported; do not expose them for real game orders. Use v1 for live game checkout; v2 optional read-only compatibility and fixture-based tests, do not fall back to v2 to resubmit a v1 purchase. No evidence of v2 idempotency equivalent.

### 3.3 Known provider errors and fixture cases

| Code | HTTP |
|---|---:|
| VALIDATION_ERROR | 400 |
| PROVIDER_NOT_SUPPORTED | 400 |
| UNAUTHORIZED | 401 |
| INSUFFICIENT_BALANCE | 402 |
| DEBIT_FAILED | 402 |
| PRODUCT_NOT_FOUND | 404 |
| PACKAGE_NOT_FOUND | 404 |
| ORDER_NOT_FOUND | 404 |
| NOT_FOUND | 404 |
| DUPLICATE_REFERENCE | 409 |
| TOPUP_REJECTED | 422 |
| PAYLOAD_TOO_LARGE | 413 |
| RATE_LIMITED | 429 |
| INTERNAL_ERROR | 500 |
| TOPUP_ERROR | 502 |
| PROVIDER_UNAVAILABLE | 503 |

Validate these against official documentation. Treat unknown errors/transport ambiguity as reconciliation cases rather than creating new orders. `TOPUP_ERROR` can leave an order charged (`paid`); hold and poll existing ID, do not submit again. `DUPLICATE_REFERENCE` returns prior order; reconcile rather than charge twice. `TOPUP_REJECTED`/confirmed `canceled` may indicate provider refund, verify before local ledger settlement. Keep provider errors distinct from application errors. Do not expose sensitive upstream payloads to customers.

### 3.4 Known constraints and unresolved documentation

- Detailed docs: 1200 requests/minute per key and IP; overview: 60/minute per key. Use conservative configurable 60/minute total initially, lower if appropriate; no live rate-limit stress tests. Legacy `/products`: 50/minute per IP in detailed docs. All keys of one account share provider funds.
- Catalog prices cached by upstream around 10 minutes; plan daily sync plus price freshness check before authorization; do not assume a quote locks provider price.
- Recommended status checks 10–30 sec for 10 minutes (upstream sync ~5 min); implement bounded polling/backoff, then mark pending review rather than failure/refund.
- Documented request timeout recommendation >=30 sec; separate connection timeout; bounded overall retry policy. No blind retries of ambiguous financial requests; preserve the same reference when permitted by confirmed contract.
- Cashcard not supported by reseller API. No assumed UID lookup, server list, arbitrary order listing, reference lookup endpoint, refund/cancel endpoint, public webhook, or sandbox. Mark these as NOT_DOCUMENTED/NOT_VERIFIED and do not build live integrations for them without documentation.
- Actual catalog, funds, supported games, prices and responses require owner's API key; no example price is an actual quote.

## 4. Provider architecture and configuration

Extend existing provider abstraction; add `24term` v1 adapter and optional v2 compatibility adapter, plus a mock game adapter. Do not unify game package IDs with 24Social service IDs without provider namespaces. Capability flags for list, detail, balance, submit, status, refund reconciliation, cancel, refill, multi-status, and supported input fields. Disable unsupported operations in backend as well as UI.

Suggested configuration (adapt names to conventions already in project):
- `SOCIALONE_24TERM_API_KEY` (secret, only environment/approved local secret store; blank in .env.example)
- `SOCIALONE_24TERM_ENABLED=false` by default until owner configures
- `SOCIALONE_24TERM_LIVE_ORDER_ENABLED=false`
- `SOCIALONE_24TERM_REQUESTS_PER_MINUTE=60`
- `SOCIALONE_24TERM_ORDER_TIMEOUT_SECONDS=30` (or longer)
- Per-order owner approval and bounded spending policy; no spending allowance implied by this file.

TLS and hostname verification mandatory; only approved HTTPS provider host, no uncontrolled redirects. Parse JSON robustly, redact secrets/UID in logs, set bounded retries and rate limit, fail closed on auth error. Add health/status, last success, last error, currency, latency and sync counters. Read-only network integration may be enabled explicitly by owner after key is provided. Never extract key from browser or ask for it in chat. Use secure PowerShell prompt if documenting setup; do not echo key, store in command history, or commit.

## 5. Catalog and data synchronization

Build game catalog from authenticated real provider API, not hardcoded popular games. Import all available authorized games and packages, preserving provider identity, names, descriptions, image URL, cost, currency, product type, package availability, source timestamp, last checked and validation status. Catalog images from approved provider/CDN only when permitted; otherwise own placeholder. No fetching arbitrary user URLs. Escape/sanitize descriptions and never execute provider HTML. Stage imports, validate schema, upsert atomically, record sync history and errors, avoid duplicates. Missing items become unavailable only after confirmed complete successful sync; never delete historic order mappings. Handle pagination only if documented. Preserve a last-known-good catalog on sync failure and mark stale. Imported services initially unpublished until reviewed; do not publish unsupported products. Support search, filters, status and manual refresh; optional bounded scheduled sync daily with stale data indications. No mass external requests on every customer page load.

## 6. Customer game portal — functional requirements

Create new Thai menu group `เติมเกม` without breaking existing menu/routes. Integrate with common sidebar, top bar, account, wallet and support. Pages:
- Game catalog: all available approved games, search, category if actual metadata permits, cards with image/name and availability, optional owner-managed featured games (not fabricated popularity), loading/error/empty states.
- Game detail: title, image, description, approved package list and retail price, instructions, supported inputs; no invented provider fields.
- Checkout: select game/package, enter player UID, review exact UID/game/package/retail total, display Test Wallet and explicit mode; validate server-side, prevent duplicate submission, show clear result and internal order number.
- History: all own game orders, filter by date/status/game, detail, status timeline, provider reference where appropriate, failure/refund messages; no other customers' data.
- Support: link ticket to order, show help for pending review or incorrect UID. Do not present game order cancellation/refill as available.
- Keep existing social service catalog and orders distinct. Add dashboard service groups and counts from actual local records. Do not claim real traffic, real sales, user count or guaranteed game delivery.

## 7. Theme and UI

Retain latest approved Electric Blue base + restrained Cyber Gaming accents. Reference mockup tokens: sidebar #142C50, primary #2563EB, deep #1565C0, background #F0F5FC, cards #FFFFFF, accents #7C3AED and #22D3EE. Reuse actual project tokens if already approved; consolidate rather than override. Approximately 60% neutral/light, 30% blue, 7% purple, 3% cyan as visual guidance. Use accent on game banners and featured sections only; clear price, accessible contrast, visible focus, responsive game grid, package selection, no fake urgency or promotional claims. Add game menu to existing layout; avoid full redesign or changes to existing core flows. Use original brand/art assets or properly licensed images.

## 8. Admin portal

Extend existing Admin RBAC with explicit permissions for game catalog import, service review/publish, pricing, order view, wallet adjustments, provider config, live order approval and reconciliation. Create provider page for 24term including masked key status, mode, balance, connection test, sync log and available products/packages count. Manage games, categories if supported, package mapping, active/draft/retired, cost, retail price, fixed/percentage markup, membership discounts, effective time and price history. Provide audit log, order search and review queue, discrepancy report, provider debit/refund reconciliation, low funds warning and stale price status. Sensitive provider balance/cost available only to authorized admins. No real key returned by API. Reuse support and backup modules.

## 9. Data model and accounting

Adapt existing SQLite schema via transactional migrations (no destructive rewrite). Suggested entities or equivalent existing tables:
- providers / provider_capabilities / provider_sync_runs
- game_products / game_packages / provider_product_mapping / price_history
- orders (service kind GAME or SOCIAL, provider namespace, mode, user, local ID, reference, provider order ID, status, timestamps)
- game_order_details (immutable package/game and price snapshot, UID, currency)
- order_events / provider_reconciliation / live_approval_records
- wallet_transactions / provider_cost_ledger / audit_logs

Unique constraints on provider + product/package mapping, provider/account + reference, and ledger idempotency keys. Use Decimal or integer minor units for money. Separate retail test credits, estimated provider cost, actual provider debit/refund and demo revenue. Never report demo revenue as real revenue/profit. Keep historic snapshots even when prices change. Use reserve/capture/release or equivalent atomic ledger semantics; duplicate submission, callbacks, retries and restarts must not double debit/refund. Verify migration integrity and foreign keys.

## 10. Operation modes and real game purchase boundary

- MOCK: synthetic catalog or approved real catalog snapshot; test wallet, no external mutation.
- LIVE_READ_ONLY: real catalog, packages, balance and authorized existing order status; test wallet stays simulated.
- CONTROLLED_LIVE_GAME_TEST: implement legitimate game purchase integration for a player UID explicitly authorized by owner. Admin-only, disabled by default, separate from customer test checkout, require per-order confirmation specifying game/package/UID, actual cost and maximum approved spend; do not send a real transaction from this instruction. No live bulk/automatic orders from test wallet. No live payment/top-up of SocialOne itself. If no sandbox or spend guarantee is available, show uncertainty and keep disabled when budget cannot be bounded. Do not auto-enable based on key presence.

Before any later separately approved purchase, revalidate availability, fresh price, currency, funds and authorization; stop if price or inputs changed or if funds insufficient. Store intent and unique reference durably before dispatch. Never create a new reference automatically after timeout/unknown result; hold for reconciliation. If status is paid/pending, do not reorder. If prior order definitely canceled/refunded, require new explicit authorization for any new purchase. Verify status and debit/refund separately; no manual fake provider status. Do not expose real order button to demo customers. For 24Social, do not activate unauthorized artificial-engagement fulfillment.

## 11. State handling and reconciliation

Map documented v1 `paid`, `pending`, `success`, `canceled` to explicit internal states without losing upstream value; distinguish draft/awaiting approval/submission unknown/pending review. Do not treat accepted/pending as delivered. A timeout after submission does not prove failure. Durable bounded scheduler polls existing provider IDs only; exponential backoff on 429/network errors, pause on 401, restart safely without resubmitting. No undocumented lookup endpoint. If no provider ID is available and outcome uncertain, hold and review with provider support using reference rather than issuing a new order. Confirm provider refund before marking actual refund; release local test reservation exactly once after authoritative terminal evidence. Preserve separate mock and real histories.

## 12. Tests and verification

Run baseline and updated suites. Test using local fixtures/sandbox if officially available and authorized; no real debit tests in this round. Include:
- contract: every documented v1 endpoint, optional v2 parser/actions, all known error codes above, missing/unknown fields, malformed JSON, incorrect type, auth failure, currency mismatch, timeout, 429 backoff, price change, unavailable service, duplicate reference, `paid` ambiguity, `pending` to `success` or `canceled`, null/missing IDs, refund reconciliation;
- catalog: import, sync twice, changed price, removed item, failed/partial sync, empty catalog, approved image handling, no unapproved publishing;
- game checkout: string IDs and leading zeros, valid/invalid UID, package mapping, stale quote, insufficient test credits, duplicate confirmation, mode segregation, blocked live order without approval, unauthorized admin, maximum spend guard;
- ledger: concurrent requests, failure after local reserve, provider success followed by process crash, restart recovery, duplicate status, single refund, test vs real funds, SQLite quick_check and FK check;
- UI/E2E: dashboard, game grid/search, game detail, package selection, UID form, review, test checkout, order history, ticket, admin sync/pricing/approval/review; customer/admin isolation, 7 viewports per V3 (1920x1080, 1440x900, 1366x768, 1024x768, 768x1024, 390x844, 360x800), accessibility and theme consistency;
- security: local-only authentication/RBAC, CSRF, output escaping, SQL parameterization, no secret in browser/log/git, provider endpoint allowlist, SSRF protections, no key extraction;
- regression: existing SocialOne customer/admin pages, wallet, 24Social read-only integration, startup, backup and previous tests.

Live verification only when key and read-only enablement are provided: products, detail, balance and status of an owner-authorized existing order if available. No real order or fake evidence. Record actual counts and response schema with redaction. API and browser untested items remain NOT_VERIFIED. Never probe vendor security or test rate limits on their live service.

## 13. Implementation sequence and task register

Use current task register; add justified new tasks without overwriting existing IDs or inflating progress. Suggested grouping (choose free IDs):
- GAME-REF: source verification and feature inventory
- GAME-API: provider adapters, credentials, contract fixtures, balance and status
- GAME-CAT: games/packages import, pricing and sync
- GAME-DB: migration and identity mapping
- GAME-UI: game catalog/detail/checkout/history, theme consistency
- GAME-ADM: provider administration, pricing, review and permissions
- GAME-FIN: test wallet/ledger and actual cost reconciliation
- GAME-ORD: mock checkout, controlled legitimate live path, approval and recovery
- GAME-SEC: secret handling, authorization and local security
- GAME-TST: unit/integration/E2E/negative/regression and read-only verification
- GAME-DOC: docs and local acceptance

Dependencies: preflight -> contract/DB -> adapter/catalog -> UI/Admin -> ledger/order flow -> integration/E2E -> documentation and acceptance. Work that is independent of missing credentials may continue. Do not repeat unchanged tests merely to simulate progress. Maintain original V3 obligations; document newly added requirements and distinguish outstanding reference parity from game integration.

## 14. Documentation and acceptance

Save this addendum in active project root, update links in current master/REQUIREMENTS.md without deleting original requirements. Create `24TERM_API_INTEGRATION.md`, `GAME_TOPUP_REQUIREMENTS.md` and fixtures/test documentation as appropriate; update ARCHITECTURE.md, DATABASE_SCHEMA.md, API_INTEGRATION.md, SECURITY.md, README.md, LOCAL_SETUP.md, PROJECT_STATUS.md, TASK_REGISTER.md, TEST_REPORT.md, BROWSER_TEST_REPORT.md, ROADMAP.md, CHANGELOG.md, .env.example and .gitignore. Record actual decisions and unresolved limitations. Provide a single PowerShell 5.1 command block for local startup/health/browser and separate safe secret-entry instructions as needed. Bind only 127.0.0.1. No OS security bypass for 0x8007000F; use supported authorization or report blocker.

Local acceptance requires actual game page navigation, catalog/price mapping, mock checkout and history, correct ledger, provider segregation, RBAC, security and regression evidence. Live read-only status remains separately reported. Real live purchase acceptance and production readiness remain HOLD until explicit later authorization, evidence and review. No full redesign or deployment. Do not fabricate result counts.

## 15. Mandatory final report

Report before/after actual task counts and progress, source sections reviewed and discrepancies, endpoints implemented/tested, real catalog counts and currency (if verified), import/sync result, files/migrations, actual game pages, mode and approval gates, test-wallet result, provider cost/refund reconciliation, security and UI/browser evidence, baseline/regression counts, actual provider spend (must be zero for this round), defects fixed/remaining, blockers and required owner actions. Report Local Acceptance, Live Read-Only Verification, Live Game Purchase Verification, and Production Readiness separately. Use DONE/PARTIAL/TODO/BLOCKED/NOT_VERIFIED/FAILED/OUT_OF_SCOPE with evidence. Do not report PASS without evidence. Start implementing in current workspace; stop at unapproved spending boundary and record checkpoint.

## Sources and evidence limitations

Official developer documentation checked 2026-12-09:
- https://24term.in.th/developer#quickstart
- https://24term.in.th/developer
- https://24term.in.th/en/developer/

The direct browser fetch exposed a shorter JavaScript fallback; indexed full developer text provided API v1/v2 and error/state documentation. Rate-limit wording differs between the two. Actual authenticated API responses, live catalog, real wallet and sandbox/webhook availability have not been tested. This addendum is an independent implementation specification, not a copy of the provider's full documentation or a claim of completed development.

## Complete 24TERM Addendum — 9 ธ.ค. 2569

ตรวจ Developer ทั้งหน้าและเทียบข้อกำหนดใหม่กับ [API Reference](24TERM_API_REFERENCE.md). ขอบเขต Local รวม v1 read, v2 compatibility read, Legacy preview, v1/v2 purchase contracts, Sync เต็มและรายเกม, Scheduled Sync, รูปที่ Owner ตรวจสิทธิ์, pricing, Test Wallet, receipt, notifications, Admin Audit, polling และกระทบยอด. Runtime อนุญาตการอ่าน 10 จาก 12 กรณี และมี Local contract fixtures ครบ 12 จาก 12 กรณีตามวิธีนับใน [Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md).

ยืนยันราคาเท่าที่ Provider เปิดเผยและตรวจยอดก่อนบันทึก held approval. Controlled Live Purchase ยังคง DISABLED. เอกสารปัจจุบันไม่ได้ระบุการล็อกต้นทุนหรือเพดานตัดจริง. Local tests ผ่าน 42/42. Live Read-Only ยัง NOT_VERIFIED และ Local Acceptance HOLD ตาม [รายงาน Complete 24TERM](24TERM_TEST_REPORT.md).
