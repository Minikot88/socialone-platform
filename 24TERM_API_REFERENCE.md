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
