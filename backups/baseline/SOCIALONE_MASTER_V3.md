# SOCIALONE — MASTER DEVELOPMENT PROMPT V3

## 1. คำสั่งหลัก

ให้ใช้ข้อความในแชทนี้เป็น Requirement หลักทั้งหมดโดยตรง ไม่ต้องอ่านไฟล์คำขอหรือไฟล์ Bootstrap ที่แนบมาก่อนหน้านี้

ขณะนี้ฉันได้ Login เว็บไซต์ https://24social.in.th/ เรียบร้อยแล้ว และเปิดเว็บไซต์ไว้ใน Browser ด้านข้างของ Codex

ให้ศึกษาเว็บไซต์ดังกล่าวเป็นต้นแบบสำหรับพัฒนา SocialOne

สิ่งที่ต้องการเป็นอันดับแรกคือทำให้ SocialOne มีหน้าตา โครงสร้าง เมนู ฟังก์ชัน และขั้นตอนการใช้งานใกล้เคียงเว็บไซต์ 24Social ก่อน โดยใช้ Source Code และแบรนด์ของเราเอง

ยังไม่ต้อง Redesign เว็บไซต์ เมื่อพัฒนาฟังก์ชันทั้งหมดครบและผ่านการตรวจรับแล้ว ฉันจะสั่งเปลี่ยนดีไซน์ภายหลัง

ให้ลงมือพัฒนาระบบจริงบน Local ไม่ใช่เพียงจัดทำแผนงาน

## 2. Project Information

- Project: SocialOne
- Brand: SocialOne
- Repository: socialone-platform
- Environment: Local Development
- OS: Windows
- Terminal: Windows PowerShell 5.1
- Reference Website: https://24social.in.th/
- API Provider: 24Social
- API Endpoint: https://24social.in.th/api/v2
- Local URL: http://127.0.0.1:8000

Source Code ปัจจุบัน:

`D:\git\social-panel-local-v0.1\social-panel-local`

Target Project Directory:

`D:\git\socialone-platform`

Codex Project:

`SocialOne`

Source Code ปัจจุบันประกอบด้วย

- data/
- tests/
- web/
- .gitignore
- README.md
- server.py
- start-local.bat
- TEST_REPORT.md

ระบบเดิมใช้ Python, SQLite, HTML, CSS และ JavaScript

ใช้ Skill `$engineer-server` เฉพาะส่วนที่เกี่ยวข้อง หากสามารถเข้าถึงได้

## 3. แก้ไข Environment Blocker

ก่อนหน้านี้พบข้อผิดพลาด

`CreateProcessSecurityEnvironment failed (HRESULT = 0x8007000F)`

ให้ตรวจสอบความพร้อมของ Workspace และ Terminal โดยใช้เครื่องมือที่สามารถเข้าถึงได้อย่างปลอดภัย

ตรวจสอบว่า Project Workspace ชี้ไปยัง Directory ที่มีอยู่จริงหรือไม่

หาก PowerShell ไม่สามารถเริ่ม Process ได้ ให้ตรวจสอบว่ามี Terminal หรือเครื่องมือจัดการไฟล์อื่นที่รองรับและได้รับอนุญาตหรือไม่

ไม่ต้องพยายามเปิดไฟล์คำขอหรือ Bootstrap เดิม เพราะ Requirement ทั้งหมดอยู่ในข้อความนี้แล้ว

ห้ามปิดระบบรักษาความปลอดภัย ห้ามขยายสิทธิ์โดยพลการ และห้ามแก้ไข Windows Security Policy เพื่อหลีกเลี่ยงข้อผิดพลาด

หากยังไม่สามารถดำเนินงานผ่าน Terminal หรือเครื่องมืออื่นได้ ให้ระบุ Blocker ที่แท้จริงและวิธีแก้ไขที่ผู้ใช้ต้องดำเนินการ

ห้ามรายงานว่าดำเนินงานสำเร็จหาก Process ยังไม่สามารถเริ่มได้

## 4. สำรวจเว็บไซต์ต้นแบบเป็นอันดับแรก

ใช้ Browser ด้านข้างที่ Login เว็บไซต์ 24Social ไว้แล้ว หากเครื่องมือรองรับ

สำรวจทุกหน้าที่เกี่ยวข้องกับการพัฒนา SocialOne โดยศึกษาจากหน้าจอและการใช้งานปกติแบบ Read-Only

ตรวจสอบ

- Sidebar
- Top Navigation
- Dashboard
- Summary Cards
- Platform Filters
- Search
- Category Dropdown
- Service Dropdown
- Service Description
- Order Form
- Preview Panel
- Tables
- Pagination
- Modal
- Notification
- Typography
- Color
- Spacing
- Layout
- Responsive Behavior
- User Journey
- Loading State
- Empty State
- Error State

สำรวจทุกเมนูที่พบจริง รวมถึง

- เติมเงิน
- สั่งซื้อใหม่
- สั่งซื้อหลายลิงก์
- รายการบริการ
- ประวัติการสั่งซื้อ
- ประวัติการเติมเงิน
- เครดิต
- เช็กอินรายวัน
- กิจกรรม
- แนะนำเพื่อน
- ระดับสมาชิก
- API Documentation
- เครื่องมือเสริม
- บัญชีผู้ใช้
- ตั้งค่าบัญชี
- ช่องทางช่วยเหลือ

จัดทำ Page Inventory และ Feature Parity Matrix ให้ครบตามหน้าที่สำรวจจริง

ห้าม Logout เว็บไซต์ต้นแบบ

ห้ามส่งคำสั่งซื้อจริง เติมเงินจริง ขอเคลมจริง ยกเลิกรายการจริง หรือเปลี่ยนข้อมูลบัญชีต้นทาง

ห้ามดึง API Key, Session Cookie, Token, Password หรือข้อมูลส่วนบุคคลจาก Browser

ห้ามคัดลอก Source Code ที่เป็นกรรมสิทธิ์ โลโก้ หรือฐานข้อมูลของเว็บไซต์ต้นแบบ

หาก Browser ด้านข้างไม่สามารถเข้าถึงได้ ให้ใช้ข้อมูลและภาพอ้างอิงที่มี และระบุข้อจำกัดตามจริง

## 5. ตรวจสอบโปรเจกต์เดิม

ตรวจสอบ Source Code เดิมทั้งหมดที่

`D:\git\social-panel-local-v0.1\social-panel-local`

ดำเนินการ

1. ตรวจสอบ Project Structure
2. ตรวจสอบ Source Code
3. ตรวจสอบ Dependencies
4. ตรวจสอบ Python Environment
5. ตรวจสอบ Database Schema
6. ตรวจสอบ Authentication
7. ตรวจสอบ Frontend
8. ตรวจสอบ Backend
9. ตรวจสอบ Customer Portal
10. ตรวจสอบ Admin Portal
11. ตรวจสอบ Provider Integration
12. ตรวจสอบ Wallet และ Transactions
13. ตรวจสอบ Local Startup
14. ตรวจสอบ Git Status
15. รัน Baseline Tests
16. สำรองข้อมูลก่อนแก้ไข
17. จัดทำ Gap Analysis

หาก Target Directory ยังไม่มี ให้จัดเตรียมอย่างปลอดภัยโดยรักษาต้นฉบับไว้

หากมี Target Directory อยู่แล้ว ให้ตรวจสอบและใช้ Workspace ที่ถูกต้อง ไม่สร้างโปรเจกต์ซ้ำ

รักษาเทคโนโลยีเดิมก่อน ไม่ต้อง Rewrite หรือเปลี่ยน Framework โดยไม่มีเหตุผล

## 6. พัฒนา Reference UI

ทำ Layout ให้ใกล้เคียงเว็บไซต์ต้นแบบก่อน โดยใช้ HTML, CSS และ JavaScript ของเราเอง

ยังไม่ต้องสร้างดีไซน์ใหม่

### Main Layout

- Sidebar ด้านซ้าย
- SocialOne Wordmark
- Top Bar
- Wallet Balance
- Account Menu
- Main Content
- Dashboard Summary Cards
- Announcement Area
- Platform Filter
- Service Search
- Service Selection
- Service Description
- Order Form
- Preview Panel ด้านขวา
- Footer

### Dashboard Summary Cards

สร้างการ์ดจำนวน 6 ช่อง

1. ชื่อผู้ใช้งาน
2. ระดับสมาชิก
3. จำนวนคำสั่งซื้อทั้งหมดของ SocialOne
4. ยอดเครดิตคงเหลือ
5. ยอดเครดิตที่ใช้ไปแล้ว
6. จำนวนคำสั่งซื้อของผู้ใช้งาน

ข้อมูลต้องมาจากฐานข้อมูล Local จริง ไม่คัดลอกข้อมูลจากบัญชี 24Social และไม่สร้างสถิติปลอม

### Service Catalog

รองรับ

- Platform
- Category
- Service ID
- Service Name
- Description
- Pricing Unit
- Minimum Quantity
- Maximum Quantity
- Selling Price
- Availability
- Refill Availability
- Cancel Availability
- Search
- Filter

### Order Form

พัฒนาฟอร์มจำลองตามรูปแบบต้นแบบ

- เลือกแพลตฟอร์ม
- เลือกหมวดหมู่
- เลือกบริการ
- กรอก URL
- กรอกจำนวน
- แสดงราคา
- แสดงเงื่อนไข
- ตรวจสอบข้อมูล
- ตรวจสอบเครดิตจำลอง
- ยืนยันคำสั่งซื้อทดลอง
- แสดง Order ID
- ติดตามสถานะ

ใช้ Mock Provider สำหรับคำสั่งซื้อทั้งหมดในระยะนี้

### Preview Panel

- แสดงแพลตฟอร์ม
- แสดง URL
- แสดงรายละเอียดบริการ
- แสดงจำนวน
- แสดงราคาทดลอง
- แสดงข้อมูลก่อนยืนยัน

ห้ามให้ Backend ดึง URL ที่ผู้ใช้กรอกโดยอัตโนมัติ

ป้องกัน XSS และ SSRF

## 7. Customer Portal

พัฒนาฟังก์ชันตามรายการต่อไปนี้และ Feature Inventory ที่สำรวจได้

- Register
- Login
- Logout
- Dashboard
- User Profile
- Change Password
- Account Security
- Service Catalog
- Service Search
- Platform Filter
- Category Filter
- Mock Order
- Multiple Mock Orders
- Order History
- Order Detail
- Order Status
- Mock Cancellation
- Mock Refill
- Mock Refund
- Demo Wallet
- Demo Top-up
- Transaction History
- Membership Level
- Coupons
- Discounts
- Demo Daily Check-in
- Demo Referral
- Notifications
- FAQ
- Help Center
- Support Ticket

กิจกรรมที่เกี่ยวข้องกับ Social Media ให้จำลองเฉพาะหน้าจอและขั้นตอนการใช้งาน ห้ามสร้าง Engagement ปลอมบนแพลตฟอร์มจริง

ผู้ใช้งานต้องเข้าถึงได้เฉพาะข้อมูลของตนเอง

## 8. Admin Portal

พัฒนา Admin Portal ของ SocialOne ขึ้นเอง โดยไม่สมมติว่าได้เข้าถึง Admin Portal ของ 24Social

ประกอบด้วย

### Dashboard

- Total Users
- Active Users
- Total Services
- Total Orders
- Order Status Summary
- Demo Revenue
- Demo Cost
- Demo Gross Profit
- Provider Status
- Recent Activities
- System Health

### User Management

- User List
- User Detail
- User Search
- Account Status
- Membership Management
- User Orders
- User Transactions
- Suspend/Activate Account

### Service Management

- Platform Management
- Category Management
- Service Catalog
- Provider Mapping
- Provider Cost
- Selling Price
- Publish/Unpublish
- Active/Inactive
- Compliance Review Status

### Pricing Management

- Fixed Price
- Markup
- Membership Discount
- Coupon
- Price History
- Demo Profit Calculation

### Order Management

- Order List
- Search
- Filter
- Order Detail
- Order Timeline
- Order Status
- Mock Cancellation
- Mock Refill
- Mock Refund

### Financial Management

- Demo Wallet
- Demo Top-up
- Demo Payment Records
- Transaction Ledger
- Refund
- Demo Revenue
- Demo Cost
- Demo Profit/Loss
- Financial Reports

### Provider Management

- Provider List
- Provider Name
- API Endpoint
- Connection Status
- Credential Status
- Last Sync
- Last Error
- Service Import
- Provider Balance
- Provider Currency
- Enable/Disable

### System Management

- Announcement
- FAQ
- Support Ticket
- Role Management
- Permission Management
- Audit Logs
- Application Logs
- Backup
- Database Health
- System Settings

## 9. API Integration

API Provider: 24Social

Endpoint:

`https://24social.in.th/api/v2`

Method: HTTP POST

Response: JSON

Authentication: API Key

API Actions ที่ทราบจาก PHP Client:

- services
- balance
- add
- status
- refill
- refill_status
- cancel

พัฒนา Provider Interface และ Provider Adapter ให้รองรับหลาย Provider ในอนาคต

### Mock Provider

รองรับการจำลอง

- Services
- Balance
- Orders
- Order Status
- Multiple Status
- Refill
- Refill Status
- Cancellation
- Refund
- Timeout
- Error Response

### 24Social Read-Only Provider

อนุญาตให้เรียก API จริงเฉพาะ

- services
- balance

ต้องใช้ API Key ที่ฉันกำหนดผ่าน Environment Variable และเปิดใช้งานอย่างชัดเจนเท่านั้น

หากยังไม่มี API Key ให้ใช้ Mock Provider และดำเนินงานส่วนอื่นต่อได้

บริการที่นำเข้าจริงต้องอยู่ใน Draft หรือ Unpublished จนกว่าจะตรวจสอบสิทธิ์การขายต่อและข้อกำหนดของแพลตฟอร์ม

ห้ามส่งคำสั่งซื้อจริง

ห้ามใช้ Provider Credit จริง

ห้ามดึง API Key จาก Browser

ห้าม Hardcode Credential

ต้องเปิด HTTPS Certificate Verification และ Hostname Verification

รองรับ Timeout, HTTP Error Handling, JSON Validation, Rate Limiting และ Secret Redaction

## 10. Database

ใช้ SQLite เดิมสำหรับ Local Development

พัฒนาและตรวจสอบ Schema ที่เกี่ยวข้อง ได้แก่

- Users
- Roles
- Permissions
- Sessions
- Providers
- Platforms
- Categories
- Services
- Provider Services
- Price History
- Orders
- Order Items
- Order Status History
- Wallets
- Wallet Transactions
- Demo Payments
- Demo Top-ups
- Refunds
- Refill Requests
- Membership Levels
- Coupons
- Referrals
- Daily Check-in
- Notifications
- Support Tickets
- Announcements
- Audit Logs
- Application Settings
- Provider Sync Logs

รักษาข้อมูลเดิมผ่าน Database Migration ที่ปลอดภัย

ใช้ Decimal หรือ Integer Minor Units สำหรับการคำนวณราคาและเครดิต

ป้องกันการหักเครดิตซ้ำ คืนเครดิตซ้ำ เครดิตติดลบ และการเข้าถึงข้อมูลข้ามบัญชี

## 11. Payment Simulation

พัฒนาระบบเติมเงินจำลองให้ทดสอบครบทั้งกระบวนการ

- เลือกช่องทางชำระเงินจำลอง
- กรอกจำนวนเงิน
- สร้างรายการเติมเครดิตทดลอง
- ตรวจสอบรายการ
- เพิ่มเครดิตทดลอง
- บันทึก Transaction
- แสดงประวัติ
- คืนเครดิตตามเงื่อนไขจำลอง

ห้ามเชื่อมต่อบัญชีธนาคาร Payment Gateway หรือ QR Payment จริง

แยกยอด Demo Wallet ออกจากยอด Provider Balance

## 12. Security

ตรวจสอบความปลอดภัยเฉพาะระบบ Local ของ SocialOne

- Authentication
- Password Hashing
- Authorization
- RBAC
- Session Security
- CSRF Protection
- XSS Prevention
- SQL Injection Prevention
- SSRF Prevention
- Input Validation
- Output Encoding
- Rate Limiting
- Secret Management
- Audit Logging
- Transaction Integrity
- Idempotency
- Data Isolation
- Backup and Recovery

ห้ามทดสอบโจมตีเว็บไซต์ต้นแบบหรือระบบภายนอก

Bind Local Server ที่ 127.0.0.1 เท่านั้น

## 13. Local Startup

ปรับปรุง start-local.bat และระบบเปิดใช้งานให้รองรับ Windows PowerShell 5.1

ตรวจสอบ

- Project Directory
- Python
- Dependencies
- Database Initialization
- Database Migration
- Port Availability
- Server Startup
- Health Check
- Browser Launch
- Error Handling

Local URL:

`http://127.0.0.1:8000`

ตรวจสอบว่า Server สามารถทำงานต่อเนื่องได้จริง

จัดทำคำสั่ง PowerShell สำหรับเปิดระบบ ตรวจสอบ Health และเปิด Browser เป็นชุดคำสั่งเดียว

## 14. Testing

ทดสอบทุกหน้าที่พัฒนาและทุก Requirement ที่อยู่ในขอบเขต

- Unit Tests
- Backend Tests
- Frontend Tests
- Integration Tests
- Database Tests
- Wallet Tests
- Transaction Tests
- Authentication Tests
- Authorization Tests
- Security Tests
- Provider Mock Tests
- Browser Tests
- Responsive Tests
- Regression Tests

ทดสอบหน้าจอ

- 1920 × 1080
- 1440 × 900
- 1366 × 768
- 1024 × 768
- 768 × 1024
- 390 × 844
- 360 × 800

ใช้ Browser หรือ Playwright หาก Environment รองรับ

เปิด SocialOne เปรียบเทียบกับเว็บไซต์ต้นแบบเป็นรายหน้า

ตรวจสอบว่าหน้าเว็บมี Layout เมนู และขั้นตอนการใช้งานสอดคล้องกับ Reference

หากทดสอบไม่ได้ ให้ระบุ NOT_VERIFIED

ห้ามสร้างผลทดสอบปลอม

## 15. Documentation

จัดทำหรือปรับปรุงเอกสาร

- README.md
- SOCIALONE_MASTER.md
- REQUIREMENTS.md
- REFERENCE_WEBSITE_AUDIT.md
- REFERENCE_PAGE_INVENTORY.md
- FEATURE_PARITY_MATRIX.md
- USER_FLOW.md
- UI_REFERENCE_SPEC.md
- ARCHITECTURE.md
- DATABASE_SCHEMA.md
- API_INTEGRATION.md
- SECURITY.md
- LOCAL_SETUP.md
- TEST_PLAN.md
- TEST_REPORT.md
- BROWSER_TEST_REPORT.md
- UI_COMPARISON_REPORT.md
- FUNCTIONAL_PARITY_REPORT.md
- PROJECT_STATUS.md
- TASK_REGISTER.md
- ROADMAP.md
- CHANGELOG.md
- .env.example
- .gitignore

เอกสารต้องตรงกับระบบที่พัฒนาจริง และไม่มีข้อมูล Credential

## 16. Task Register

จัดกลุ่มงานเป็น

- ENV — Environment
- REF — Reference Investigation
- AUD — Existing Project Audit
- CORE — Core Application
- UI — Reference UI
- CUS — Customer Portal
- ADM — Admin Portal
- DB — Database
- API — Provider Integration
- FIN — Financial Simulation
- SEC — Security
- TST — Testing
- DOC — Documentation
- UAT — Local Acceptance

ทุก Task ต้องมี Task ID, Requirement, Dependency, Status, Evidence, Blocker และ Next Action

ใช้สถานะ DONE, PARTIAL, TODO, BLOCKED, NOT_VERIFIED, FAILED และ OUT_OF_SCOPE

คำนวณความก้าวหน้าจากจำนวน Task ที่ DONE จริง

## 17. Execution Sequence

ดำเนินงานตามลำดับดังนี้

1. ตรวจสอบ Environment Blocker
2. สำรวจเว็บไซต์ 24Social ที่เปิดไว้
3. จัดทำ Page Inventory
4. จัดทำ Feature Parity Matrix
5. ตรวจสอบ Existing Source Code
6. Backup และ Baseline Test
7. จัดโครงสร้าง SocialOne
8. พัฒนาหน้าตาตาม Reference
9. พัฒนา Customer Portal
10. พัฒนา Admin Portal
11. พัฒนา Database
12. พัฒนา Demo Wallet
13. พัฒนา Provider Integration
14. Security Hardening
15. Functional Testing
16. Browser Testing
17. เปรียบเทียบกับเว็บไซต์ต้นแบบ
18. Documentation
19. Local Acceptance

ให้ทำงานในโหมดปกติ

ให้ดำเนินงานตามขอบเขตในข้อความนี้โดยไม่ต้องขอ Requirement เดิมซ้ำ

หากบางงานติด Blocker ให้ดำเนินงานส่วนที่ไม่ติด Dependency ต่อภายในขอบเขตที่อนุญาต

## 18. Restrictions

- Local Development Only
- No Production Deployment
- No Staging Deployment
- No Remote Server Changes
- No Kubernetes Changes
- No Domain Purchase
- No DNS Changes
- No Real Payment
- No Real Order
- No Real Provider Credit Consumption
- No Artificial Engagement Execution
- No Credential Extraction
- No Session Extraction
- No Proprietary Source Code Copying
- No Destructive Database Changes
- No Fabricated Test Results
- No Premature Redesign

ห้ามนำ SocialOne ไปปะปนกับ research-app, research-db หรือโปรเจกต์อื่น

## 19. Acceptance Criteria

- Local Server เปิดใช้งานได้จริง
- มี Page Inventory จากหน้าที่สำรวจจริง
- มี Feature Parity Matrix
- Layout ใกล้เคียง Reference Website
- Customer Portal ทำงานตามขอบเขต
- Admin Portal ทำงานตามขอบเขต
- ระบบสมาชิกและสิทธิ์ทำงานถูกต้อง
- ระบบค้นหาและเลือกบริการทำงานได้
- Mock Orders ทำงานได้
- Demo Wallet ทำงานได้
- Transaction Ledger ถูกต้อง
- Provider Adapter ทำงานได้
- Read-Only API Integration พร้อมทดสอบ
- ไม่มี Credential รั่วไหล
- Automated Tests มีหลักฐานจริง
- Browser Tests มีหลักฐานจริง
- มีรายงานเปรียบเทียบเว็บไซต์
- มีเอกสารและ Task Register
- ไม่มีการใช้เงินจริง
- ไม่มีการเปลี่ยนแปลง Production

## 20. Redesign — HOLD

ยังไม่อนุญาตให้ดำเนินการ

- New Logo Design
- New Brand Identity
- New Color Palette
- New Design System
- Customer UI Redesign
- Admin UI Redesign
- Major Layout Changes
- UX Redesign

จะเริ่มงานส่วนนี้เมื่อฉันตรวจรับฟังก์ชันและระบบทั้งหมดแล้วเท่านั้น

## 21. Mandatory Final Execution Report

เมื่อสิ้นสุดรอบ ให้สรุปผลการดำเนินงานจริง ประกอบด้วย

1. Executive Summary
2. สถานะ Environment ก่อนและหลัง
3. ผลการแก้ไข Process Error
4. ผลสำรวจเว็บไซต์ต้นแบบ
5. จำนวนหน้าและเมนูที่สำรวจจริง
6. รายการฟังก์ชันที่พบ
7. รายการงานที่พัฒนาสำเร็จ
8. รายการไฟล์ที่สร้างและแก้ไข
9. Project Structure ล่าสุด
10. ผล Customer Portal
11. ผล Admin Portal
12. ผล Database
13. ผล Provider Integration
14. ผล Backend Tests
15. ผล Frontend Tests
16. ผล Browser Tests
17. ผล Security Tests
18. ผลเปรียบเทียบเว็บไซต์ต้นแบบ
19. Defects ที่พบและแก้ไข
20. งานที่ยังไม่เสร็จพร้อมเหตุผล
21. Blockers
22. Task Register ล่าสุด
23. เปอร์เซ็นต์ความก้าวหน้าจริง
24. วิธีเปิดใช้งาน Local
25. บัญชีสำหรับทดสอบ
26. ขั้นตอนที่ต้องดำเนินการต่อ
27. Local Acceptance Status
28. Production Readiness Status
29. Redesign Readiness Status

ห้ามรายงาน PASS หรือ DONE โดยไม่มีหลักฐาน

ห้ามรายงาน Functional Parity 100% หากยังมีหน้าที่ไม่ได้สำรวจหรือฟังก์ชันที่ยังไม่ได้ทดสอบ

## 22. Start Execution

ให้เริ่มตรวจสอบ Environment และศึกษาเว็บไซต์ 24Social ที่เปิดอยู่ด้านข้าง จากนั้นดำเนินการพัฒนา SocialOne ตามลำดับที่กำหนด

Requirement ทั้งหมดอยู่ในข้อความนี้แล้ว ไม่จำเป็นต้องเปิดไฟล์คำขอหรือ Bootstrap เดิม

ให้เน้นการลงมือพัฒนาและทดสอบระบบจริงบน Local ก่อน ยังไม่ต้องเปลี่ยนดีไซน์ใหม่
