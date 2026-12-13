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
