# SocialOne V49 — Image handoff

- 01_Web_Assets: ภาพที่อยู่ในชุดเว็บไซต์ V49 คงชื่อและโครงสร้าง assets เดิม (ไม่รับรองว่าทุกไฟล์ถูกเรียกใช้จริง)
- 02_Generated_Originals: ภาพต้นฉบับที่เจนไว้
- 03_Design_References: ภาพอ้างอิงและ feedback ไม่ใช่ภาพสำหรับแสดงบนเว็บทั้งหมด
- 04_QA_Images: ภาพสำหรับทดสอบ

ตรวจ checksum จาก `IMAGE_MANIFEST.csv` ก่อนใช้ asset. ต้นฉบับใน `02_Generated_Originals` เก็บไว้เสมอ; รายการที่ byte-identical กับ web asset มีเพียงสำเนาหลักใน manifest. QR เป็นตัวอย่างเท่านั้น. ตรวจสิทธิ์ภาพและแบรนด์ก่อนเผยแพร่จริง.
