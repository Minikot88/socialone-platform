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
