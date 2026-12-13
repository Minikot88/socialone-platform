# Test Plan

ตรวจ V4 ด้วย `scripts/test-v4-local.ps1` ใน Windows และ `tests/e2e/v4_candidate.py` บน Compose test profile ใช้ synthetic transactions และเฉพาะ PostgreSQL rehearsal ทดสอบ Live Read-Only เฉพาะในรอบที่มีสิทธิ์ตาม Master V4

1. รัน `py -3 -B -m unittest discover -s tests -v` กับฐานข้อมูลแยก
2. ติดตั้ง Playwright ใน `.local-tools` ตั้ง PYTHONPATH ไปที่โฟลเดอร์นั้น แล้วรัน `py -3 -B tests/browser_smoke.py` ด้วย Chrome ที่ติดตั้งในเครื่องและโปรไฟล์ชั่วคราว
3. ตรวจ health ที่พอร์ต 8000 และ SQLite integrity
4. เปรียบเทียบทุกหน้าหลัง Login เมื่อเครื่องมือรองรับ Browser ด้านข้าง

Viewport 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 360×800

