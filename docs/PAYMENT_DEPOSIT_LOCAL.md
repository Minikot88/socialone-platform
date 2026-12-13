# SocialOne Wallet Deposit · Local TEST

ระบบใช้ V4 PostgreSQL และกระเป๋า TEST ของโปรเจกต์ หน้า **เติมเครดิต** (`/v4/deposit`) แสดงรายการ Omise Merchant TEST และแบบฟอร์มเติมเครดิต Demo เดิม รายการใช้หน่วยสตางค์ สกุล THB และช่วง 20–10,000 บาทต่อรายการ ขีดจำกัดบนเป็นกติกาของ SocialOne Local

## ผลประเมินผู้ให้บริการในประเทศไทย

| ผู้ให้บริการ | ความสามารถที่ยืนยันจากเอกสาร | ความเหมาะสมกับ SocialOne |
| --- | --- | --- |
| Omise | PromptPay QR, SCB EASY, K PLUS และ ShopeePay มีโหมด TEST และ signed webhook | เชื่อม adapter TEST ตามเอกสาร นโยบายระบุข้อห้ามสำหรับการขาย engagement และเครดิตเกมหรือโลกเสมือน รวมถึงจำกัดสินค้าดิจิทัลบางช่องทาง เปิดได้เฉพาะกรณีใช้งานและช่องทางที่ Omise อนุมัติ |
| 2C2P | มี PromptPay, ช่องทาง Mobile Banking ในไทย, Hosted Payment Page และ Sandbox ที่ใช้ signed JWT | เป็นผู้ให้บริการที่สอบถามได้ เอกสารสาธารณะยังยืนยันสิทธิ์ของธุรกิจ SocialOne, การเติมเครดิตล่วงหน้า และช่องทางคืนเงินของบัญชีนี้ไม่ได้ Demo ส่วนกลางไม่ได้ยืนยันสิทธิ์ดังกล่าว |
| Stripe Thailand | รองรับ PromptPay เป็น THB และบัตรตามประเภทที่รองรับ | นโยบายระบุข้อจำกัดสำหรับการขาย engagement และ stored value บางรูปแบบ จึงยังเลือกใช้กับแค็ตตาล็อกและ Wallet ทั้งหมดไม่ได้ |

เอกสารทางการ [Omise Merchant Acceptance](https://docs.omise.co/prohibited-businesses/thailand) · [Omise PromptPay](https://docs.omise.co/promptpay/thailand) · [SCB EASY](https://docs.omise.co/mobile-banking-scb) · [K PLUS](https://docs.omise.co/mobile-banking-kbank) · [ShopeePay](https://docs.omise.co/shopeepay-jumpapp/thailand) · [2C2P Thailand](https://2c2p.com/countries/thailand/) · [2C2P Sandbox](https://developer.2c2p.com/docs/sandbox-setup) · [2C2P Merchant Agreement](https://prod-2c2pwebsite.2c2p.com/wp-content/uploads/2026/04/08174644/TH-2C2P-MSA-Template_ENG-March-2026.pdf) · [Stripe Thailand](https://support.stripe.com/questions/supported-payment-methods-currencies-and-businesses-for-stripe-accounts-in-thailand) · [Stripe Restricted Businesses](https://stripe.com/en-th/legal/restricted-businesses)

## เปิด Merchant TEST เมื่อได้รับอนุญาต

1. ให้เจ้าของจัดเตรียมบัญชี TEST ที่ได้รับสิทธิ์สำหรับการเติม Wallet และช่องทางที่จะใช้ ยืนยันขอบเขตสินค้าดิจิทัล เกม และบริการโซเชียลกับผู้ให้บริการ ส่งเฉพาะ TEST account ID และพาธไฟล์ที่ backend อ่านได้ผ่านช่องทางที่ได้รับอนุญาต
2. ตั้งค่าตัวแปรสี่ตัวด้านล่างใน process ของ V4 backend เท่านั้น สำหรับ Compose ใช้ local override เพื่อ mount ไฟล์สองไฟล์แบบ read-only และส่งค่าพาธใน container ให้ backend ไฟล์แรกเก็บ TEST Secret Key และไฟล์ที่สองเก็บ Base64 TEST Webhook Signing Secret
3. ใช้ฐานข้อมูล V4 TEST แยก รัน Alembic ไปยัง head และรัน `database/scripts/grant_app_role.py` ผ่านขั้นตอน Local Setup/Upgrade ของโปรเจกต์ เปิดหน้าเติมเครดิตด้วยบัญชีลูกค้าทดสอบ จากนั้นสร้างรายการ เปิด Omise TEST Dashboard แล้วจำลอง Successful หรือ Failed หรือใช้ลิงก์จำลองสำหรับ Mobile Banking ที่ Omise ออกให้
4. กดตรวจสอบกับ Omise ใน Wallet เพื่อให้ backend ดึง Charge และตรวจยอด หรือใช้ finance reconcile สำหรับรายการที่ต้องติดตาม Omise ส่ง webhook โดยตรงไปที่ loopback ไม่ได้ จึงใช้การตรวจแบบดึงข้อมูลสำหรับ Local และแยกรายงานการรับ webhook จริงไว้จนกว่าจะมีสภาพแวดล้อมรับ TEST webhook ที่ได้รับอนุญาต

| ตัวแปร | ค่า |
| --- | --- |
| `SOCIALONE_OMISE_TEST_ACCOUNT_ID` | ID จาก Omise TEST Account API ที่ขึ้นต้นด้วย `account_test_` |
| `SOCIALONE_OMISE_TEST_KEY_FILE` | พาธเต็มของไฟล์ที่เก็บ `skey_test_…` |
| `SOCIALONE_OMISE_TEST_WEBHOOK_SECRET_FILE` | พาธเต็มของอีกไฟล์ที่เก็บ TEST Signing Secret |
| `SOCIALONE_OMISE_TEST_METHODS` | รายการคั่นด้วยจุลภาคจาก `promptpay,mobile_banking_scb,mobile_banking_kbank,shopeepay_jumpapp` ตามสิทธิ์จริง |

ข้อมูลอ้างอิง [Omise Account API](https://docs.omise.co/account-api) · [Charges API](https://docs.omise.co/charges-api) · [Signed Webhooks](https://docs.omise.co/api-webhooks) · [Refunds API](https://docs.omise.co/refunds-api)

## การกระทบยอดและคืนเงิน

- `GET /api/v1/admin/test-deposits` แสดงยอด Charge, ยอดเครดิตและยอดกันคืนใน Ledger, Merchant และเวลาตรวจล่าสุด รองรับการเลื่อนประวัติด้วย `before` จาก `next_before`
- `POST /api/v1/admin/test-deposits/{reference}/reconcile` ตรวจ Charge ปัจจุบัน ส่ง `{}` เมื่อมี Charge ID แล้ว หากสร้างรายการแล้ว timeout ให้หา Charge ใน TEST Dashboard จาก metadata `socialone_reference` และส่ง `{"charge_id":"chrg_test_…"}` ไปยัง endpoint นี้ ผลจาก Dashboard หรือค่าที่ส่งมาใช้ชี้ไปยัง Charge เท่านั้น เซิร์ฟเวอร์ตรวจยืนยันกับ Omise อีกครั้ง
- `POST /api/v1/admin/test-deposits/{reference}/refund` รับ `{"reason":"..."}` ต้องมีสิทธิ์ Finance, session และ CSRF เริ่มได้เฉพาะ ShopeePay ที่ Omise ระบุว่า refundable และคืนเต็มยอดเท่านั้น เงินเครดิตถูกกันก่อนขอคืน หาก timeout ให้กระทบยอดและตรวจ TEST Dashboard ส่งคืนซ้ำไม่ได้ เพื่อป้องกันการคืนซ้ำ ถ้า Omise ไม่รับคำขอและยอดกันยังค้าง ให้ Finance ตรวจหลักฐานจากผู้ให้บริการและใช้ขั้นตอนแก้บัญชีที่อนุมัติ โดยระบบไม่มีปุ่มปลดกันยอด
- PromptPay และ Mobile Banking ของ Omise ไม่รองรับการคืนผ่าน API ส่วน ShopeePay off-us ขึ้นกับข้อจำกัดของ Omise รายการคืนบางส่วนจากภายนอกและกรณียอดเครดิตไม่พออยู่ในสถานะตรวจสอบ การกระทบยอดนี้เทียบ Charge กับ Wallet Ledger รายรายการ
- ใบรับเงินเป็นหลักฐานรายการ TEST แสดงเลขอ้างอิงและเวลาบันทึก สามารถติดตามสถานะคืนเงินจากรายการเดิม

## ขอบเขตการยืนยัน

- **Mock Local — PASS** · Backend 30 tests ผ่านด้วย Omise HTTP fixture และ PostgreSQL แยก ทดสอบเว็บด้วย Edge ครบตั้งแต่สร้างรายการ ตรวจ URL ที่ได้จาก adapter ดึงสถานะชำระ แสดงใบรับเงิน และตรวจยอด Wallet ตรวจความต่างระหว่างยอดกระเป๋ากับ Ledger ได้ 0 รายการ Frontend 24 tests, lint, build และ SSR build ผ่าน
- **Official Merchant Sandbox — ยังไม่ได้รัน** · รอ Credential และสิทธิ์ของบัญชีตามที่ระบุข้างต้น
- **Live Payment — ปิดใช้งาน** · เส้นทาง Local ใช้ TEST key, TEST account ID, TEST charge ID และ Test Wallet เท่านั้น
