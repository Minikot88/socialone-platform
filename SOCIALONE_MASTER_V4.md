#
## Frontend acceptance — 2026-12-22

สถานะ PARTIAL บน main ใช้ Nuxt 4 ตามโครงสร้างอนุมัติ เพิ่ม workflow และหลักฐานทดสอบใน [Frontend acceptance](frontend/FRONTEND_COMPLETE_ACCEPTANCE_20261222.md) ผล layout ผ่าน 9,690 จาก 11,220 กรณี ยังขาด 1,530 กรณี ต้องตรวจ visual และ action ต่อ ไม่มีการเปลี่ยน Backend, Database หรือ Infrastructure
 SOCIALONE — MASTER DEVELOPMENT & ARCHITECTURE MIGRATION V4

## Current backend/database decision — 2026-12-23

Owner-authorized current backend stack is **Python 3.12, FastAPI, SQLAlchemy, Alembic and PostgreSQL on Aiven**. Do not change to NestJS or Prisma in this phase. The Aiven shared-development service is `socialone-postgres` and the target database is `socialone_db`. The backend reads credentials through local environment variables, verifies TLS with Aiven's CA, and keeps its HTTP listener on `127.0.0.1`. SQLAlchemy connection pooling defaults to `pool_size=3` plus `max_overflow=2`, with no more than five connections per process. Runtime and migration identities must be distinct; runtime credentials must use least privilege.

The proposed logical database design lists 17 domain schemas and 130 candidate tables. This remains subject to physical-design review and mapping against the current Alembic history, source tables and API contracts; it does not itself authorize an Aiven schema change. Do not migrate or create objects in Aiven `socialone_db` until all of these gates pass: physical design accepted, isolated staging migration/recovery tested, backup and restore validated, and owner approval for the central database change. No reset, destructive DDL or test/demo financial data is permitted there.

The older V4 and target-architecture statements below that propose a future NestJS/Prisma backend are retained as decision history. They are superseded for this current phase by this section. Current implementation and acceptance evidence are tracked in [Architecture](ARCHITECTURE.md) and [Aiven setup](AIVEN_POSTGRESQL_SETUP.md).

## Approved application structure — 2026-12-22

[Target Architecture](SOCIALONE_TARGET_ARCHITECTURE_APPROVED.md) และ [Application Architecture](SOCIALONE_APPLICATION_ARCHITECTURE_APPROVED.md) เป็นข้อกำหนดที่ Owner อนุมัติแล้ว รอบนี้ดำเนินงานเฉพาะ Frontend และเอกสารควบคุม

Nuxt ใช้ `app/pages` สำหรับเส้นทางจริง `app/layouts` สำหรับ shell, `app/features` สำหรับ UI และบริการรายฟีเจอร์, `app/adapters/http` สำหรับ REST, `app/adapters/mock` สำหรับข้อมูลทดสอบเฉพาะ loopback และ `i18n/locales` สำหรับคำแปล รักษา Canonical ID 1–110 และสัญญา API เดิมไว้

Backend, Database, Provider และ Infrastructure รออนุมัติขอบเขตดำเนินงานแยก ดู mapping และ rollback ใน [ARCHITECTURE.md](ARCHITECTURE.md) สถานะ Visual/Action Parity ยัง PARTIAL ตาม [รายงาน](frontend/NUXT_STRUCTURE_ACCEPTANCE.md) ห้ามสร้าง Master V5

## Target Architecture Transition — 22 ธันวาคม 2569

คำสั่งรอบนี้ให้เปลี่ยน Frontend หลักเป็น Nuxt 4, Vue 3 และ TypeScript บน `main` โดยรักษา Canonical ID 1–110 และประวัติด้านล่างไว้ ใช้ Pinia, TanStack Query, Tailwind, shadcn-vue, Zod, VeeValidate, VueUse, Motion for Vue, Nuxt Image และ Nuxt i18n ร่วมกับ PWA เดิม ตรวจรับบนเครื่องเท่านั้น

- ฐานเดิมใช้ FastAPI, SQLAlchemy, Alembic, PostgreSQL, Redis และ Celery มี REST `/api/v1` และ migration ถึง 0032 ระบบ Python/SQLite ต้นทางยังเก็บไว้
- เป้าหมายระยะถัดไปคือ Node.js LTS, NestJS/Fastify, Prisma, PostgreSQL และ BullMQ แบบ modular monolith ใช้ outbox/inbox, idempotency, ledger แบบ double-entry และ reconciliation ก่อนเปลี่ยนระบบการเงิน
- Kubernetes, R2/CDN, observability, security scanners และระบบสำรองข้อมูลเป็นแผนระยะถัดไป ต้องได้รับขอบเขตดำเนินงานแยก ไม่มีการแก้ Backend, Database, Provider API หรือ Infrastructure ในรอบนี้
- ใช้ API เดิมผ่าน frontend adapter การ render ฝั่ง server ใช้ public snapshot เมื่อกำหนด `NUXT_SOCIALONE_API_ORIGIN` เท่านั้น ตั้ง `NUXT_SOCIALONE_PUBLIC_ORIGIN` สำหรับ canonical URL ที่อนุมัติไว้ ค่าเริ่มต้นเป็น noindex
- อ่านแผนย้ายและย้อนกลับใน [ARCHITECTURE.md](ARCHITECTURE.md) และผลตรวจรับตามหลักฐานใน [รายงาน Nuxt](frontend/NUXT_STRUCTURE_ACCEPTANCE.md) การจับคู่ Canonical ID ใน [รายการตรวจ](frontend/qa/canonical-targets.json) เป็นบริบทสำหรับทดสอบ สถานะ candidate ยังต้องตรวจความครบถ้วนรายหน้าและราย Action

เก็บประวัติเดิมทั้งหมดต่อจากส่วนนี้ ห้าม push หรือ deploy ในรอบนี้

**วันที่:** 9 ธันวาคม 2569 (2026-12-09)  
**สถานะ:** Owner-approved target architecture / Local implementation instruction  
**ชื่อแบรนด์:** SocialOne — Gaming & Digital Services Platform  
**ประเภทเอกสาร:** Consolidated Master Requirement สำหรับ Codex (ใช้คำสั่งนี้เป็นหลัก)

> เป้าหมาย: พัฒนาต่อจากระบบที่มีอยู่จริงให้เป็นเว็บเติมเกมและบริการดิจิทัลที่มีโครงสร้างมาตรฐาน แยก Frontend, Backend, Database, Worker และ Infrastructure ใช้ข้อมูลผู้ให้บริการจริงตามสิทธิ์ที่ได้รับ รักษาธีมที่อนุมัติแล้ว ทดสอบบน Local ก่อน และมีหลักฐานตรวจรับครบถ้วน

## 0. ลำดับความสำคัญของคำสั่งและขอบเขตที่อนุมัติ

- ส่วนหลัก V4 (หัวข้อ 0–30) เป็นคำสั่งปฏิบัติงานที่มีผลล่าสุด แทนคำสั่งเดิมเมื่อเกิดความขัดแย้ง
- ภาคผนวก A และ B เก็บ Master V3 และ 24term Addendum ต้นฉบับไว้ครบเพื่อการตรวจสอบย้อนกลับ ไม่ใช่ชุดคำสั่งให้ดำเนินการซ้ำหรือย้อนกลับไปใช้ข้อกำหนดที่ถูกแทนที่แล้ว ให้นำ Requirement ที่ยังเข้ากันได้มาใช้ทั้งหมด
- เจ้าของอนุมัติให้เปลี่ยน Framework, ภาษา Frontend, Database และโครงสร้าง Project ตาม Stack ใน V4 แล้ว ไม่ต้องขออนุมัติ Stack เดิมซ้ำ
- SQLite/Python Native/HTML-CSS-JavaScript เดิมเป็นระบบต้นทางสำหรับ Migration ไม่ใช่ Target Stack ให้รักษาต้นฉบับและย้ายข้อมูลโดยมี Backup และ Rollback
- การปรับธีม Electric Blue + Cyber Gaming Accent ได้รับอนุมัติแล้ว ใช้ได้ในรอบนี้ แต่ยังไม่อนุมัติ Full Redesign หรือเปลี่ยน User Journey โดยพลการ
- เพิ่ม 24term เป็นผู้ให้บริการเติมเกมรายที่สอง โดยรักษา 24Social เดิมในขอบเขตที่ได้รับอนุญาต; ใช้ API ทางการเท่านั้น
- Local และ Test เท่านั้น ไม่มี Production/Staging deployment, การซื้อ Domain, การเปลี่ยน DNS, Remote Server หรือ Kubernetes
- ลูกค้าใช้ Test Wallet ไม่รับเงินจริง; Mock Order เป็นค่าเริ่มต้น อนุญาต Live Read-Only เมื่อเจ้าของตั้งค่า Key และเปิดใช้งานชัดเจน; การเติมเกมจริงแบบควบคุมต้องได้รับการอนุมัติรายการและค่าใช้จ่ายแยกต่างหาก **คำสั่ง V4 ไม่อนุมัติการใช้เครดิตจริงแม้แต่หนึ่งรายการ**
- ห้ามเปิดใช้งานบริการสร้างยอด Engagement เทียมจริงหรือระบบอัตโนมัติที่ละเมิดข้อกำหนดแพลตฟอร์ม ให้ใช้ตัวอย่างทั่วไปในการทดสอบ Local เท่านั้น
- ให้ทำงานในโหมดปกติ ไม่ใช้ GOAL MODE ไม่วนทำงานโดยไม่จำกัดขอบเขต ให้ลงมือดำเนินการจริงตามลำดับและรายงานเมื่อสิ้นสุดรอบ
- หากมี Blocker ให้บันทึกสาเหตุ หลักฐาน งานที่ได้รับผลกระทบ และสิ่งที่เจ้าของต้องทำ แล้วดำเนินงานอื่นที่ไม่ติด Dependency ภายในขอบเขตที่อนุญาต ไม่ทำงานเดิมซ้ำเพื่อเพิ่มเปอร์เซ็นต์

## 1. Project Information

| รายการ | ค่า |
|---|---|
| Project / Brand | SocialOne Platform / SocialOne |
| Repository | socialone-platform |
| Active Workspace | `D:\git\socialone-platform` |
| Original Prototype | `D:\git\social-panel-local-v0.1\social-panel-local` |
| Canonical Master | `D:\git\socialone-platform\SOCIALONE_MASTER_V4.md` |
| Local URL | `http://127.0.0.1:8000/` |
| Database | `socialone_db` (PostgreSQL) |
| Operating system | Windows, รองรับ Windows PowerShell 5.1; ใช้ PowerShell 7 เพิ่มได้ |
| Game reference | https://24term.in.th/ |
| Game API documentation | https://24term.in.th/developer#quickstart และ https://24term.in.th/developer |
| Social reference | https://24social.in.th/ |
| Social API | https://24social.in.th/api/v2 |
| Design | Electric Blue + Cyber Gaming Accent (Electric Cyber) |
| Scope | Local Development / Automated Test |

ใช้ Skill `$engineer-server` เฉพาะส่วนที่เกี่ยวข้องหากติดตั้งอยู่จริง ไม่สมมติหมายเลขเวอร์ชันของ Skill หรืออ้างว่าใช้งานได้หากเข้าถึงไม่ได้ ห้ามนำ SocialOne ไปปะปนกับ research-app, research-db, PRPM หรือระบบงานอื่น

### 1.1 Last reported baseline — not live evidence

รายงานก่อนหน้า: 19/28 งาน (67.9%), Backend baseline 12/12 และหลังพัฒนา 19/19 PASS, Chrome smoke ผ่านขั้นตอนหลักและหน้าสั่งซื้อ 7 viewports, SQLite quick_check และ foreign keys ผ่าน, Health HTTP 200, สำรวจ 24Social สาธารณะ 5 หน้า / หลัง Login 0 หน้า, API จริงยังไม่ได้ยืนยัน, Admin RBAC ยังใช้บทบาทคงที่บางส่วน, Windows launcher ยังมีข้อจำกัด Process creation. ต้องอ่าน Task Register และตรวจสอบสถานะล่าสุดใหม่ก่อนทำงาน ห้ามถือว่าตัวเลขเก่ายังเป็นผลสด หรือรายงานว่าการย้าย Stack เสร็จแล้ว

## 2. Phase 01 — Preflight, audit, backup and baseline

1. ยืนยัน Workspace ที่ใช้งานจริงและ Git working tree; ตรวจสอบงานที่ยังไม่ commit ของเจ้าของ ห้ามลบทิ้งหรือ revert โดยพลการ
2. อ่าน PROJECT_STATUS, TASK_REGISTER, REQUIREMENTS, ARCHITECTURE, API_INTEGRATION, DATABASE_SCHEMA, FEATURE_PARITY_MATRIX, TEST_REPORT, BROWSER_TEST_REPORT และเอกสารที่มีจริง; ไม่สร้าง Task Register ใหม่ซ้ำ
3. ตรวจไฟล์เดิม (server.py, web/, data/, tests/, start-local.bat) และโครงสร้างใหม่หากมี; ตรวจ runtime, dependencies, Python, Node, Docker, DB, ports, provider adapters, worker และเครื่องมือที่ติดตั้งอยู่
4. ทำ Feature Inventory รายหน้า/API/Module แยก Customer, Admin, game, social, wallet, ledger, security และ provider; ทำ Gap Analysis และ ADR ก่อน Migration
5. รัน Baseline Tests ที่เกี่ยวข้อง; เก็บผล PASS/FAIL/NOT_VERIFIED และเวอร์ชันจริง
6. สำรอง Source Code, SQLite และ configuration ที่ไม่ใช่ secret; ใช้ SQLite backup API หรือ quiesce writer เพื่อให้ backup consistent; ตรวจ integrity และ hash; เก็บ backup นอก Git working tree และจำกัดสิทธิ์เข้าถึง
7. ตรวจว่าการย้าย PostgreSQL/Frontend/Backend ทำแบบ incremental ได้อย่างไร วาง dependency graph, cutover criteria และ rollback procedure; อย่าทำลายหรือเขียนทับระบบเดิม
8. หากพบ `CreateProcessSecurityEnvironment failed (HRESULT = 0x8007000F)` ให้ตรวจ path, drive, workspace และช่องทางอนุมัติที่ Codex รองรับ ตรวจว่ามีเครื่องมือที่ได้รับอนุญาตอื่นหรือไม่; ห้ามข้าม sandbox, ปิด security policy, เพิ่มสิทธิ์เอง หรือกล่าวอ้างว่า process ทำงานแล้วถ้ายังไม่ได้รัน
9. แยก historical evidence กับ current evidence; ตั้งต้นงานใหม่จากข้อมูลที่ตรวจได้จริง ไม่สมมติว่า 19/28 เป็นจำนวนปัจจุบัน

## 3. Phase 02 — Live reference and functional parity

เจ้าของเคย Login 24Social และเปิดไว้ใน Browser ด้านข้างแล้ว ให้ตรวจว่าขณะนี้ยังเข้าถึง Session นั้นด้วยเครื่องมือที่ได้รับอนุญาตได้จริงหรือไม่ สำรวจ 24Social และ 24term ผ่าน UI ปกติแบบ Read-Only เฉพาะหน้าที่บัญชีมีสิทธิ์ดู ไม่ขอรหัสผ่านซ้ำถ้า Session ใช้งานได้ ไม่กด Logout ไม่ทำธุรกรรมหรือเปลี่ยนข้อมูลต้นทาง

- สำรวจทุกหน้าที่เกี่ยวข้อง: navigation, URL/route ที่มองเห็น, menu/submenu, form, dropdown, filters, modals, tables, pagination, validation, success/error/empty/loading states, responsive behavior, account and help flows
- เปรียบเทียบ SocialOne ทีละหน้าและองค์ประกอบ: layout, spacing, typography, hierarchy, sidebar, top bar, การ์ดสรุป, ตัวกรอง, ช่องค้นหา, การเลือกหมวด/บริการ/เกม/แพ็กเกจ, form และ preview
- ใช้ต้นแบบเป็นแนวทางด้านโครงสร้างและพฤติกรรม สร้าง source code เอง ใช้ชื่อ/โลโก้ SocialOne เอง ไม่คัดลอก proprietary source, logo, copyrighted assets ที่ไม่มีสิทธิ์, ฐานข้อมูล, ประวัติการสั่งซื้อหรือข้อมูลส่วนบุคคล
- ห้ามดึง cookie, session, token, API key, password หรือเข้าถึงหน้าที่ไม่ได้รับอนุญาต; ไม่สแกน/ทดสอบช่องโหว่ระบบภายนอก
- หากเข้า Browser ด้านข้างไม่ได้ ให้ใช้ภาพที่เจ้าของให้ไว้และหน้าสาธารณะที่เข้าถึงได้ ระบุหน้าหลัง Login ที่ยังไม่ยืนยันเป็น NOT_VERIFIED; ทำรายการภาพที่ต้องการเพิ่มเติมพร้อมชื่อเมนูและส่วนที่ต้องเห็น ไม่อ้าง parity 100%
- บันทึก REFERENCE_WEBSITE_AUDIT, REFERENCE_PAGE_INVENTORY, FEATURE_PARITY_MATRIX, USER_FLOW, UI_REFERENCE_SPEC และ UI_COMPARISON_REPORT โดยใช้ Page ID, route, requirement, observed behavior, implementation, test evidence, visual/functional differences และสถานะ
- ความสามารถที่ยังไม่รองรับหรืออยู่นอกขอบเขตให้ระบุใน UI อย่างตรงไปตรงมา ไม่ทำปุ่มหลอก; อย่าคัดลอกฟังก์ชันสร้าง engagement เทียมจริง

## 4. Phase 03 — Target architecture and engineering standards

ใช้ Three-tier Architecture + Modular Monolith + Structured Monorepo. แบ่ง Presentation, Application และ Data layers. แยกแต่ละ Domain เป็น Module ที่มี dependency ชัดเจน. ใช้ Separation of Concerns, SOLID, Layered Architecture, Dependency Injection, Repository Pattern ตามความจำเป็น, REST, OpenAPI, ACID, RBAC, Idempotency, Transactional Outbox เมื่อจำเป็น, Twelve-Factor configuration, Semantic Versioning และ DevSecOps. ไม่แยก Microservices หรือใช้ Kubernetes ตอนนี้; ไม่สร้าง abstraction หรือ empty directories ที่ไม่มีประโยชน์

```
Customer / Admin Browser
          |
  NGINX (same-origin / TLS when appropriate)
     |                 |
Vue 3 / TypeScript   FastAPI / Uvicorn
     |          REST / OpenAPI
     +-----------------+
                       |
             Domain modules + RBAC
             /         |          \
    PostgreSQL      Redis       Provider adapters
    source of truth  queue/cache  24term / 24Social / Mock
                       |
               Celery worker + Beat
                (read-only sync/status; no auto live purchases)
```

Worker และ Backend ใช้ PostgreSQL และ Provider layer ตามหน้าที่; Provider ไม่ได้อยู่หลัง Database. ใช้ same-origin ผ่าน reverse proxy เพื่อลด CORS complexity. แยก Trust Boundary: browser ไม่มี DB credentials หรือ provider secrets; network ภายในสำหรับ DB/Redis; API enforce สิทธิ์ทุก request

## 5. Mandatory target technology stack

| Layer | Technology |
|---|---|
| Frontend | Vue.js 3, TypeScript (strict), Vite |
| UI | Tailwind CSS, shadcn-vue, Lucide icons |
| Routing/state | Vue Router, Pinia |
| Frontend packages | pnpm + lockfile |
| Backend | Python, FastAPI, Uvicorn |
| Schema validation | Pydantic |
| Data access | SQLAlchemy |
| Migrations | Alembic |
| Provider HTTP | HTTPX |
| Python packages | uv + pyproject.toml + uv.lock |
| Database | PostgreSQL |
| Cache/broker | Redis |
| Worker/scheduling | Celery, Celery Beat |
| API docs | OpenAPI / Swagger |
| Infrastructure | Docker Compose, NGINX |
| SCM / CI | Git, GitHub private repository (authorized only), GitHub Actions |
| Security acceptance | OWASP ASVS 5.0 Level 2 (verify applicable controls) |
| Accessibility | WCAG 2.2 AA |

เลือกเวอร์ชัน Stable ที่ยังได้รับ security support และ compatible กัน จาก official documentation ณ เวลาติดตั้ง ไม่เดา latest version ไม่ใช้ unpinned latest image tag; บันทึกเวอร์ชันจริงและ image digests เมื่อเหมาะสม. ใช้ lockfiles และ reproducible build. หากมี compatibility/security blocker ให้บันทึก ADR และทางเลือก ไม่เปลี่ยน stack โดยไม่มีเหตุผล. ไม่ติดตั้งเครื่องมือซ้ำหรือเปลี่ยน global/project อื่นโดยพลการ

## 6. Phase 04 — Standard monorepo structure

```
socialone-platform/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/{auth,customer,admin,games,services,wallet,orders}/
│   │   ├── router/
│   │   ├── stores/
│   │   ├── services/
│   │   ├── composables/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── styles/
│   │   ├── App.vue
│   │   └── main.ts
│   ├── tests/
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── vite.config.ts
│   └── tsconfig.json
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   ├── core/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/       ├── users/      ├── roles/
│   │   │   ├── games/      ├── catalog/    ├── pricing/
│   │   │   ├── orders/     ├── wallet/     ├── payments/
│   │   │   ├── refunds/    ├── promotions/ ├── notifications/
│   │   │   ├── support/    └── audit/
│   │   ├── providers/{base,mock,term24,social24}/
│   │   ├── database/
│   │   ├── workers/
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   ├── pyproject.toml
│   ├── uv.lock
│   └── alembic.ini
├── database/{seeds,scripts,schema}/
├── infrastructure/{docker,nginx,monitoring,backup}/
├── tests/{e2e,integration,contract,performance,security,fixtures}/
├── scripts/
├── docs/{architecture,requirements,api,database,security,decisions,runbooks}/
├── reports/{testing,security,performance}/
├── .github/workflows/
├── .env.example
├── .gitignore
├── .editorconfig
├── .pre-commit-config.yaml
├── compose.yaml
├── AGENTS.md
├── README.md
├── CHANGELOG.md
└── SOCIALONE_MASTER_V4.md
```

โครงสร้างตัวอย่าง `{...}` หมายถึง directory ย่อยแต่ละชื่อ ไม่ใช่ชื่อ Folder ตามตัวอักษร. ใน module อาจมี router.py, schemas.py, models.py, service.py, repository.py, permissions.py, exceptions.py ตามความเหมาะสม ไม่ต้องสร้างไฟล์เปล่าทุกชื่อ. กำหนด canonical document paths และปรับ links เดิม ไม่ duplicate docs/tests โดยไม่จำเป็น. Migration schema มี Alembic เป็นเจ้าของหลัก ไม่ maintain DDL สองชุดที่ขัดกัน

## 7. Phase 05 — FastAPI backend migration

- ย้าย business logic จาก Python Native ทีละ module; รักษา route contract ที่ยังจำเป็นหรือสร้าง versioned compatibility mapping; ใช้ `/api/v1` สำหรับ SocialOne ไม่ปะปนกับ provider API paths
- FastAPI routers, Pydantic schemas, SQLAlchemy sessions, centralized configuration and errors, dependency injection, request IDs, structured redacted logs, pagination/filters, health/readiness, OpenAPI
- Backend เป็นผู้คำนวณราคา ตรวจสอบเครดิต สิทธิ์ และสถานะคำสั่งซื้อ; ไม่เชื่อค่าราคา/role จาก browser
- Auth: password hashing Argon2id ตาม library ที่ได้รับการสนับสนุน; session rotation, revocation, expiration, CSRF, safe cookies (Secure ใน HTTPS; document loopback HTTP exception), rate limit, safe password change/reset flow; ไม่เปิด debug credentials ใน environment จริง
- RBAC: Roles, Permissions, assignments, default-deny, server-side enforcement, object ownership, separate provider-cost and live-approval permissions, audit trail; ทดสอบบัญชีที่สิทธิ์ต่างกัน
- Database transaction boundary อยู่ใน application service ที่รับผิดชอบ; ไม่ commit ย่อยใน repository จน atomicity เสีย
- รักษา backend เดิมจนกว่าระบบใหม่ผ่าน regression/migration และ cutover; อย่า rewrite ทั้งระบบโดยไม่มีการ mapping feature

## 8. Phase 06 — PostgreSQL migration and data architecture

Database `socialone_db`; PostgreSQL เป็น canonical source of truth. ใช้ Alembic migrations แบบ versioned/transactional ตามความสามารถของ DB. แยก application role, migration role, read-only role ตามความจำเป็น; least privilege; DB ไม่ exposed ต่อ internet. กำหนด UTC/timezone-aware timestamps, constraints, PK/FK, unique/check, indexes, precision, isolation และ rollback/recovery. ใช้ migration ที่ reproducible และตรวจผลซ้ำได้

Domains/entities (ปรับตาม schema เดิมได้โดยมี mapping): users, roles, permissions, user_roles, role_permissions, sessions, profiles; providers, provider_capabilities, provider_services, provider_product_mapping, provider_sync_logs; games/game_products, game_packages, game_categories; platforms, categories, services; prices, price_history, membership_prices; orders, order_items, game_order_details, order_status_history, order_events, live_approval_records, provider_reconciliation; wallets, wallet_transactions, ledger_accounts, journal_entries, ledger_entries, provider_cost_ledger; payments, demo_topups, refunds, refill_requests (mock/where supported); membership_levels, coupons, referrals, daily_checkin, notifications/preferences, support_tickets/messages, announcements; audit_logs, security_events, application_settings, outbox_events

### 8.1 Migration verification

- Inventory SQLite tables/types/IDs/defaults/constraints and anomalies; map source-to-target IDs and relationships, preserve leading zero identifiers and timestamps
- Create target DB separately; import consistent snapshot with writes quiesced for final cutover; protect source from mutation
- Verify row counts per table, PK/FK/unique, sequence next values, orphan/duplicate counts, currency precision, balance totals per user, ledger reconciliation, status history and representative records
- Rehearse migration/restore in separate test database; compare expected vs actual; retain backup and reports; verify rollback doesn't discard new writes (freeze, reconcile or export changes before reverting)
- Do not claim success from schema creation alone; require migrated data and functioning application. If no Docker/PostgreSQL available, document blocker and do independent work without silently treating SQLite as target

## 9. Phase 07 — Wallet, orders and financial integrity

- Customer Test Wallet shared across both service domains; visibly mark TEST WALLET and demo payments. Separate actual provider balances for 24term and 24Social, actual cost/debit/refund vs estimated cost, demo revenue/refunds vs real costs. Never show demo revenue as actual profit
- Use Decimal/NUMERIC or integer minor units with documented currency precision; no floating-point for money. Verify provider pricing units (not always per 1,000); record immutable order snapshots of price, currency, service/package, markup and provider mapping
- Append-only transaction ledger; double-entry journal where appropriate (balanced entries per currency/ledger); correction through reversing entry, not history edits. Reserve/capture/release or equivalent atomic semantics; separate actual-provider accounting from simulated wallet
- Atomic DB transactions, constraints, row locking or justified equivalent, idempotency keys unique by scope, prevention of negative balances/lost updates/duplicate charge/refund; use durable intent/outbox when external operations cannot be atomic with local DB
- Order identifiers namespace by provider/account; local ID separate from external ID; store status history, mode, event times, failures, approval and reconciliation evidence. Do not treat timeout as definite failure; no blind resubmission or duplicate external action
- Admin pricing: fixed selling price, percent/fixed markup, minimum selling price/profit, membership discounts, coupons/promotions, effective date and price history. No retroactive order price modification. Display price before confirmation; recalculate server-side and require confirmation if price changed
- Simulated top-up: select mock channel, amount, create pending record, admin verify, credit ledger once, history, cancellation/refund as supported; no real QR, bank, payment gateway or real customer payments
- Reconciliation: wallet balance equals valid ledger, verify debit/refund independently, handle failed/unknown provider state with review queue; do not grant demo refund twice; no manual fake success

## 10. Phase 08 — Frontend migration and design system

Vue 3 + TypeScript strict + Vite + Tailwind CSS + shadcn-vue + Lucide, Vue Router, Pinia. One frontend app with distinct customer/admin route groups and layouts initially. API client typed via OpenAPI/generated types or validated contracts, central auth/error handling and timeouts, safe error UI; no provider credentials in browser. Client route guards are UX only; server decides access.

### 10.1 Approved theme — Electric Cyber

Primary Electric Blue, restrained Cyber Gaming accents. Keep the approved reference-first layout and workflows, not a full redesign. Light default; retain/support existing dark mode if applicable with tested contrast. Professional gaming commerce, clean, modern, accessible, no full neon treatment or deceptive promotional pressure.

| Semantic token | Reference color / usage |
|---|---|
| Background | `#F0F5FC` (alternate earlier approved `#F4F8FC`) |
| Card | `#FFFFFF` |
| Section | `#EEF4F9` |
| Sidebar | `#142C50` (earlier `#203548` if current approved) |
| Sidebar hover | `#2C4A63` |
| Brand/active/CTA | `#2563EB` (earlier `#1E88FF` accent/brand) |
| Deep blue | `#1565C0` |
| Blue secondary | `#60A5FA`, `#4DB6FF` |
| Cyber purple | `#7C3AED` / `#7C4DFF` |
| Cyber cyan | `#22D3EE` / `#00E5FF` |
| Violet | `#A78BFA` / `#9C6BFF` |
| Pink accent | `#F472B6` / `#FF4FD8` (sparingly) |
| Gold | `#FACC15` (special accent only) |
| Text | `#1F2D3D` / `#172554` |
| Secondary | `#5C6B7A` / `#64748B` |
| Muted | choose accessible equivalent of `#8A97A6` |
| Sidebar text | `#EAF2F8` |
| Border | `#D9E4EE`, `#C5D3E0` |
| Disabled | `#E8EEF4`, `#9AA8B6` as appropriate |
| Success/warning/error | semantic green/amber/red with text/icon (not color only) |

Use approved current tokens if available; consolidate once rather than mixing two blue systems randomly. Reference screenshot uses #142C50/#2563EB as baseline; adjust only for contrast or existing approved style. Approximate visual balance: 60% light/neutral, 30% blues, 7% purple, 3% cyan. Guidance, not pixel quota. White text on bright cyan/light blue may fail contrast: use dark text or darker button. Aim WCAG 2.2 AA contrast (4.5:1 normal text, 3:1 large text and relevant non-text controls). Use CSS variables/tokens, not hardcoded colors across components.

Gradients for banner/selected CTA only: blue gradient `linear-gradient(135deg,#1E88FF,#4DB6FF)`; promo `linear-gradient(135deg,#1E88FF 0%,#00E5FF 50%,#7C4DFF 100%)`; dark-blue to violet `linear-gradient(135deg,#1565C0,#1E88FF,#7C4DFF)`. Prefer solid colors for forms/tables and ensure text contrast over gradient. Use Thai-friendly Prompt/Kanit for headings, Sarabun or accessible Thai sans for body where available; licensed fonts or safe system fallback. Price and UID readable, visible focus, reduced motion; no fake urgency, discount, popularity or sales metrics.

### 10.2 Layout and shared components

- Left sidebar full-height/collapsible, grouped menus, active/hover states, mobile drawer; SocialOne wordmark/favicon, white top bar, wallet/account/notifications/logout/theme toggle; light content, white cards and subtle borders/shadows
- Dashboard six cards (username, membership level, total local orders, wallet, lifetime test spend, own orders); three columns/two rows on suitable desktop, responsive; all numbers from local database and clearly demo where applicable
- Main service area with announcements, platform selector grid, search, category/service dropdown, detail, price, form, validation, right preview panel; use local-safe preview (no arbitrary server fetch of user input)
- Game catalog uses the owner's SocialOne Hand-drawn Typography Cover across Main and Interactive Preview. Render the live game name in white Kalam Bold with the shared blue brush design, yellow accents, and white controller drawing. Use `GameTypographyCover.vue` for recommendations, catalog, selector, detail, classifieds, related games, saved games and search results. Show a consistent 5:3 cover and a white card footer with the original title, catalog starting price or applicable status, and details arrow. This approved reference supersedes the earlier Official Game Logo requirement.
- Keep the dark-blue storefront header, light-blue top-up banner, category controls, filter sidebar, search and sorting above results, and pagination. Use five columns on desktop, three or four on tablet, and two on mobile. Preserve all 62 synchronized game records and the existing visibility rules. Apply one game top-up Preview template to visible games, with sourced UID guidance, sticky desktop summary and compact mobile review bar. Keep package pricing and browser-only simulated checkout behavior.
- Keep the five storefront markets and their previews within the existing navigation. Show eight published game packages initially with an option to expand and preserve the selection. Keep test deposits, simulated checkout, Social sample orders, reviews and Admin sample edits in browser memory, and keep affiliate and classified examples on-site.
- M05 uses a shared platform, plan and summary workspace on Main and Preview. Label pricing, discounts and terms in the sample comparison as illustrative. The sample action leads to an official provider information page. Keep real offers and saved offers in the existing affiliate directory and preserve its direct offer links.
- Use one M03 sample classifieds interface for the storefront and Interactive Preview. Identify every sample and its illustrative art, keep contact and report controls inside the sample interface, and retain moderation and verified seller evidence for the separate published listings flow.
- Shared components: sidebar, top bar, summary cards, form field, buttons, dialogs, tables, pagination, tooltips, dropdowns, filters, notification, loading/skeleton, empty/error states, mobile navigation, accessible keyboard interaction
- Preserve existing core menu placement and flow; add game category into same website; do not make separate site. Keep login/register/account flows and admin route protections. Do not invent menu behavior or fake stats
- Use one shared SocialOne authentication layout for sign-in, registration and password recovery. Keep email, session and recovery contracts intact. Show unconnected provider and verification flows as explicitly labeled previews with no real session or contact attempts.

## 11. Customer Portal requirements

Implement/migrate and test each applicable existing menu and flow; incorporate all compatible requirements from Appendix A and inventory actual observed pages. No fabricated reference parity.

- Authentication: register, login and logout. The customer My Account page at `/v4/{locale}/account` brings profile, password changes, session management, notification preferences and privacy links into one view. Legacy account links lead to the relevant section. Sample profile photos, contact edits, 2FA and provider connections are available in Interactive Preview.
- Dashboard: actual local metrics, announcements, recent transactions, wallet, navigation to game/digital services
- Game top-up: all approved games from real catalog, search/filter, popular/featured only if actual metadata/owner-curated, images, game details, packages and retail price, UID, supported input validation, review, mock checkout, result, status timeline, history, transaction receipt, linked support ticket
- Social service catalog: real read-only provider catalog where authorized, platform/category filter, search by ID/name, price/unit, description, min/max, supported capabilities, review/publish; synthetic/local-only test orders for approved generic services, mock single/multiple, status/refill/cancel/refund; no live fake engagement
- Wallet: balance, mock top-up, transactions, refund history and clear demo labeling
- Benefits: membership, coupon/discount, simulated daily check-in/referral/rewards; no real automated sharing or artificial engagement
- Support: FAQ, help articles, contact info verified by owner, support ticket create/detail/history, notifications. Do not reuse provider branding or pretend to be their official support
- Data isolation: customer sees own orders/wallet/tickets only; verify server-side object authorization
- Disabled/unsupported provider actions shown honestly (24term has no supported live cancellation/refill in current reference)

## 12. Admin Portal requirements

Build Admin Portal independently; do not claim access to upstream Admin interfaces. Use same design language but separate navigation and authorization.

- Dashboard: total/active users, service/game/package counts, orders by status/mode, demo revenue/cost/profit, actual provider cost separately, system/queue/health, recent activity and alerts from real records
- User/role/permission: list/detail/search, account activate/suspend, membership, user orders/transactions, permission assignment and role-specific menu visibility, audit log. Server enforcement, not just UI hiding
- Catalog: manage platforms, categories, services, games, packages, mappings, availability, licensed images, compliance review, draft/publish/unpublish, active/inactive/retired, pricing, price history and stale data. Imported services remain draft until owner review
- Orders: list/detail/filter/timeline, status, mock refund/cancel/refill, approved game live order status and reconciliation, manual review queue and failure reason; do not offer unsupported live actions
- Finance: Test Wallet, demo topups/payments/refunds, ledger, adjustments with audit/permission, separate actual provider debit/refund records, financial reports and discrepancies
- Providers: 24term and 24Social config/status/masked key presence, read-only connection test, version/capabilities, sync/import, game/package counts, balances/currency, last success/error, rate limit, enable/disable, spending/approval settings, review queue. Never return secrets to Frontend
- Content/support: announcement, FAQ/help, maintenance message, ticket assignment/respond/status/history, notifications
- System: health, logs, security events, audit, backup/restore with authorization, DB health, settings

## 13. Phase 09 — Multi-provider integration common requirements

Use typed provider interface/adapters, isolated credentials and provider namespace. Adapters: Mock, 24term v1 (primary), 24term v2 compatibility, 24term legacy catalog, 24Social v2 read-only. Capability flags for catalog/detail/balance/status/multi-status, supported inputs, submission/refund/cancel/refill. Enforce disabled/unsupported operations server-side as well as in UI.

- HTTPX, verified TLS/hostname; HTTPS official allowlisted hosts; controlled redirects or none; bounded connect/read/request timeout, request/response schema validation, provider-specific error mapping, conservative configurable rate limits, bounded retries for read-only operations, circuit breaker, auth fail-closed, cache and last-known-good response
- No API key in Frontend, logs, screenshots, traces, Git, test fixtures or CI. Blank secret placeholders in `.env.example`, secure local secret entry via PowerShell prompt/environment or approved secret store; do not read keys from browser; do not ask for key in chat or embed it in command history
- Example config names (adapt existing names): `SOCIALONE_24TERM_API_KEY`, `SOCIALONE_24SOCIAL_API_KEY`, `SOCIALONE_24TERM_ENABLED=false`, `SOCIALONE_24TERM_LIVE_ORDER_ENABLED=false`, provider rate-limit and timeout variables; separate read-only authorization from live purchase enablement. Key presence never auto-enables network mutation
- Use actual source URL/section/date, request and response schema, fields and errors from official docs. Maintain API Coverage Matrix for documented/implemented/mock-tested/live-read-tested/unsupported/not-verified. Never invent endpoint, field, example order, balance or status
- Tests run against fixtures and mock adapters by default; no live load test, deliberate upstream failure probes or unauthorized security testing

## 14. 24term — complete official API coverage

Read full https://24term.in.th/developer#quickstart, full developer page and English official docs if available; inspect sections accessible with authorized browser/JavaScript, official Postman collection if provided, cURL/Node.js/PHP examples, authentication/envelopes, v1/v2/legacy, pricing, order lifecycle/refunds, rate limits, errors. Summarize own contract, do not copy whole documentation. Appendix B provides detailed prior checklist; verify against current official docs. The following is a known checklist, not evidence of actual current live responses.

| Method/action | Path | Purpose |
|---|---|---|
| GET | `/api/v1/products` | Game catalog |
| GET | `/api/v1/products/detail` | Details/packages; verify product_code query |
| POST | `/api/v1/topup` | Legitimate game purchase integration, gated, no dispatch in this round |
| GET | `/api/v1/order/{id}` | Authorized existing order status |
| GET | `/api/v1/balance` | Actual provider balance |
| POST services | `/api/v2` | Package catalog compatibility |
| POST add | `/api/v2` | Compatibility contract tested with fixtures only |
| POST status | `/api/v2` | Single status |
| POST status + orders | `/api/v2` | Multi-status (verify documented max 100 IDs) |
| POST balance | `/api/v2` | Provider funds |
| GET | `/products` | Legacy catalog |
| GET | `/products/detail` | Legacy detail; verify parameters |

v1 `X-API-Key` default / `Authorization: Bearer` if documented, `success`, `code`, `message`, `statusCode`, `data` envelope; check HTTP + schema/application success. v2 form-urlencoded `key`, `action`; map its own error response. Legacy envelope separate. v1 is default live game path; v2/legacy compatibility implemented and tested, no automatic fallback to resubmit purchase. v2 add compatibility fixture-only unless explicitly approved in a later separate scope; no real submission via multiple versions. No public downstream SMM fulfillment API or bulk live ordering.

### 14.1 Catalog/data fields

Preserve product_code as string (including leading zeros/alphanumeric); map product/product_detail, name, description, image, product_type, min_price/popular when present, package_id, package name and price. Keep provider IDs as exact source values internally and validate request serialization; package_id numeric if docs require. Verify discrepancy of product_code numeric wording vs alphanumeric catalog. Price/currency real from API, do not assume actual quotes/availability until verified. Top-up contract documented fields product_code, package_id, uid, reference; preserve UID including zeros, verify per-game formats and documented length/pattern. Do not invent UID lookup/server/zone fields. Order response fields when present: id, order_id, status, product_code, package_id, uid, price, game_name, package_name, reference, failure_reason, refunded, created_at. Validate optional/nullability/type. Use synthetic IDs for tests only.

### 14.2 Sync and catalog publication

Import all authorized returned games/packages/metadata into admin staging/draft with provider namespace, source timestamps, cost/currency, package state and price history; review before publication. Full/incremental sync if documented, manual and bounded daily scheduled sync, new/changed/unavailable games, package/image/price updates, cache, dedupe, sync history and last error. Atomic validated upserts; retire missing only after confirmed complete sync; retain historic order mappings. Use permitted provider/CDN images or own placeholders; sanitize descriptions and never execute provider HTML. Do not fetch arbitrary customer URLs. Show stale status and keep last-known-good catalog on error; no mass provider queries on page view. Recheck fresh prices before approval; a quote is not a guaranteed price lock.

### 14.3 Order lifecycle, errors, limits and refund

- v1 statuses known: `paid`, `pending`, `success`, `canceled`; preserve raw upstream value; map paid/pending to unresolved processing, success to confirmed fulfillment, canceled to canceled with refund reconciliation. v2 documented statuses include Pending, In progress, Processing, Completed, Canceled; verify exact vocabulary. No invented Partial/cancel/refill semantics
- Error fixtures (verify official codes): VALIDATION_ERROR (400), PROVIDER_NOT_SUPPORTED (400), UNAUTHORIZED (401), INSUFFICIENT_BALANCE (402), DEBIT_FAILED (402), PRODUCT_NOT_FOUND (404), PACKAGE_NOT_FOUND (404), ORDER_NOT_FOUND (404), NOT_FOUND (404), DUPLICATE_REFERENCE (409), PAYLOAD_TOO_LARGE (413), TOPUP_REJECTED (422), RATE_LIMITED (429), INTERNAL_ERROR (500), TOPUP_ERROR (502), PROVIDER_UNAVAILABLE (503). Map HTTP/code/message/financial impact/retry/refund/review; safe customer messages and redacted admin diagnostics; handle unknown codes
- Reference idempotency: durable intent and unique reference, documented pattern/length, same reference only where verified safe. DUPLICATE_REFERENCE reconcile prior order. TOPUP_ERROR may remain charged/paid; timeout is ambiguous; never blindly create a new reference or resubmit. Poll existing known provider ID, manual review if unknown; do not invent lookup endpoint. Automatic provider refund reconciliation, customer test refund once only after verified outcome; no assumed refund API
- Known doc discrepancy 60/min vs 1200/min (key/IP); conservative configurable 60/min or lower aggregate default until confirmed, honor per-IP/key limits; legacy 50/min IP if confirmed. Upstream cache around 10 min, polling recommendation 10–30 sec for up to 10 min then pending review, upstream sync around 5 min; verify latest wording. Timeout recommendation >=30 sec; separate connect timeout; bounded backoff, pause on 401; no live stress test
- Cashcard reseller API not supported in prior docs; v2 refill, refill_status, cancel unsupported. Sandbox, Webhook, player-name verification, server list, general order listing/reference lookup, direct refund API, higher rate limit are NOT_VERIFIED/NOT_DOCUMENTED until official confirmation. No fake integrations. All keys of one provider account may share funds; verify actual account behavior

## 15. 24Social — preserve existing integration within allowed scope

Endpoint `https://24social.in.th/api/v2`, POST action/key, JSON; documented PHP client methods services, balance, add, status(single/multi orders), refill(single/multi), refill_status(single/multi refills), cancel. Live read-only: services, balance when owner configured; status only for authorized existing orders if confirmed and necessary. Other actions are mock/contract fixtures only in this project scope; do not enable real artificial engagement fulfillment. Catalog fields from actual response: provider service ID, category, type, name, rate, currency/price unit when confirmed, min/max, description if provided, refill/cancel capabilities. Draft/unpublished by default and compliance review before exposure; preserve platform/category search, price and mock UI flows. Do not turn catalog import into automatic live ordering. Keep credentials and balances separate from 24term. Do not reproduce PHP client's disabled TLS verification.

## 16. Operation modes and live spending boundary

| Mode | Catalog | Wallet | External mutation |
|---|---|---|---|
| MOCK (default) | synthetic or approved snapshot | Test | none |
| LIVE_READ_ONLY | authorized real catalog/prices/balance and existing status | Test | none |
| CONTROLLED_LIVE_GAME_TEST | real, approved game package | Test customer ledger + separate actual provider accounting | disabled by default; later per-order owner approval only |

Implement legitimate game purchase approval gate and test it with fixtures. Only separately authorized admin, actual cost/currency, valid authorized player UID, game/package, unique reference, spending limit, fresh price/funds, explicit per-order confirmation; stop if inputs/price changed or budget cannot be bounded. No customer test-credit action may directly trigger real purchase. No automatic or bulk live game purchase. No real purchase in V4 execution, no real customer payment, no provider spend. API key alone is not approval. Record actual provider spend zero, or any unexpected discrepancy honestly. If no official sandbox, do not claim zero-cost live purchase. Future approved transactions must retain durable intent and audit trail; no retry on ambiguous external mutation, no cross-adapter resubmission. See Appendix B for detailed reconciliation rules.

## 17. Phase 10 — Redis, Celery workers and scheduler

- Redis cache/broker/rate-limit/temporary state only; PostgreSQL authoritative for financial/order data; Redis private, access-controlled, memory/TTL appropriate; no persistent secret logging
- Celery Worker and single scheduled Celery Beat instance in Linux containers via Compose (avoid unsupported native Windows execution); background catalog sync, authorized existing status polling, balance refresh, reconciliation, notifications, scheduled reports and cleanup
- Bounded schedule and retries/backoff, idempotent jobs, no duplicate schedule, graceful shutdown, task timeouts, outbox/recovery where necessary, durable review of unknown outcomes. Test worker restart and broker outage; prevent replay of completed work
- Scheduler/worker must never auto-submit live purchases; tests use mock provider and isolated DB/queue. Disable provider sync until owner explicitly enables read-only connection. Monitor queue depth/failures, last successful job, stale data

## 18. Phase 11 — Local infrastructure and launcher

Docker Compose services as needed: frontend, backend, postgres, redis, worker, scheduler, nginx. Use named project/network/volumes, pinned versions, health checks, dependency readiness, restart policy, graceful shutdown, bounded resources, non-root least privilege where feasible, immutable builds and persistent data; no exposed Docker socket. Bind public-facing local web port `127.0.0.1:8000`; DB/Redis internal network only by default; no public ports or remote changes. Test profile distinct DB/cache/volumes and mock-only egress policy for provider calls.

- Scripts: setup-local.ps1, start-local.ps1, stop-local.ps1, restart-local.ps1, health-check.ps1, test-all.ps1, backup.ps1, restore.ps1; maintain start-local.bat compatibility if needed. Correct project directory detection, runtime/tool versions, config, port checks, DB init/migration, startup, health, browser launch and clear errors
- PowerShell 5.1 compatible launcher or document PS7 prerequisites; keep `http://127.0.0.1:8000/`. Provide single copy/paste command block containing exact paths and startup + health + browser check. Secret entry separate secure prompt; no key in command text
- Do not stop unrelated process/container, expose internet port, disable Windows security or bypass Codex permission. Check Docker/WSL/virtualization readiness and license/permissions; report missing prerequisites rather than silently changing machine-wide settings. Install tools only through supported approved paths and official packages; verify integrity/signature where available

## 19. Phase 12 — Modern development tools and code quality

Inventory first; choose useful non-duplicative tools, use supported stable versions, official install sources, lock configuration and document actual use. Developer productivity tools: Codex, VS Code, Git, GitHub CLI, PowerShell 7 (retain 5.1 compatibility), Windows Terminal, uv, pnpm, Bruno (local/Git API collection without secrets), DBeaver, Docker Compose. Do not install every GUI unnecessarily or change unrelated projects.

Python: Ruff (lint/format), Pyright (typing), pre-commit hooks. Frontend: TypeScript typecheck, ESLint with Vue support, Prettier; Biome only for supported non-overlapping scope. SonarQube quality analysis where available (document edition/limitations). Project-specific config, not global changes. Enforce lint/type/build checks in CI. Generate/use OpenAPI types. Review new dependencies for support/license/security; dependency lock verification. No auto-updating everything without tests.

## 20. Phase 13 — Automated testing and evidence

| Scope | Tools |
|---|---|
| Backend unit/integration | pytest, pytest-cov, Hypothesis, HTTPX test client |
| Actual isolated DB/cache | Testcontainers or Compose test profile |
| Frontend unit/component | Vitest, Vue Test Utils, MSW as appropriate |
| Provider fixture/contract | WireMock or suitable local mock server, Bruno, Schemathesis for SocialOne OpenAPI |
| Browser E2E | Playwright Chromium, Firefox/WebKit where supported; trace, screenshots, HTML report |
| Performance | k6 on SocialOne local/test only |
| Accessibility/performance | axe-core, Lighthouse, manual keyboard/focus checks |
| Optional mutation testing | mutmut/Stryker if useful and compatible |

Coverage matrix: baseline + regression of all existing features; auth, customer/admin separation, role/permission changes, cross-user data access rejection; catalog import/price updates, category/search/filter, game details/package/UID validation, mock single/multi checkout, wallet topup/charge/refund and price invariants with Hypothesis; concurrent spend, duplicate submissions, restart/timeout, provider status/unknown outcome and refund, idempotency, reconciliation; negative cases for every documented 24term error, schema mismatch, auth failure, transport failure, rate limit with mocks, provider segregation; database migration/restore/data integrity; frontend states/route/forms and browser E2E all applicable menus. Test approval gate closed by default; no purchase side effects; confirm zero external mutation.

Viewports: 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 360×800. Test mobile/sidebar, light/dark where implemented, dropdown, modal, keyboard navigation, focus, contrast, layout overflow, reduced motion. Compare before/after and authorized reference pages. Mask personal data, keys, account balances in evidence. Test isolated DB and synthetic users/UIDs; never use live API in automated suite. Separate MOCK/CONTRACT/LIVE_READ_ONLY/LIVE_GAME_PURCHASE_VERIFICATION results. If Browser/CI unavailable, NOT_VERIFIED, not PASS.

## 21. Phase 14 — DevSecOps, security and privacy

Use Semgrep SAST, Gitleaks secret scanning, pip-audit Python dependency check, Bandit targeted Python rules, frontend dependency audit, Trivy for dependencies/images/config, SonarQube quality gate when available, CycloneDX SBOM, Dependabot or Renovate (choose one), CodeQL if repository/license supports, Cosign for future published artifacts. Avoid overlapping tool noise by recording scope; no actual external scans. Check official releases, support status, advisory data freshness and scanner availability. Do not suppress findings solely to pass; document false positives/accepted risks with evidence and owner decision. Security controls: OWASP ASVS 5.0 L2 applicability checklist, least privilege/default deny, Argon2id, session security, CSRF, secure headers/CSP, CORS restrict, input/output validation, safe HTML, prevent XSS/SQL injection/SSRF, data isolation, RBAC and audit, secret redaction, safe logging, rate limiting, financial atomicity. Never store real keys or personal data in snapshots or third-party telemetry without approval. Test only SocialOne Local and mock systems; no scanning/exploitation of upstream. Security scan success is not proof that all controls are satisfied.

## 22. Phase 15 — CI/CD

GitHub Actions local config and authorized private repository workflow only: lockfile-based install, lint, typing, unit/integration, frontend build, backend checks, secret scan, dependency scan, SAST, container build/scan, SBOM, sanitized test artifacts. Minimal workflow permissions, trusted pinned action revisions when practical, no provider/production secret in CI, mock-only test environment, separate test DB, avoid untrusted code with secrets. Branch protection/required checks if owner repository permissions allow. Do not push to any repo or change settings without authorization, no auto-deploy to Production. Report local workflow validation separately from actual CI runs; CodeQL/advanced security licensing blockers remain explicit.

## 23. Phase 16 — Monitoring, logging and operational readiness

Structured logs with request IDs and safe redaction, health/readiness, request latency/error, queue depth/retries, sync age and provider status, order processing and ledger reconciliation metrics. Prepare OpenTelemetry for metrics/logs/traces; Prometheus/Grafana, Loki/Tempo, Sentry, Uptime Kuma as future operational tools when necessary. Install only lightweight needed pieces locally, avoid full observability stack if unnecessary. No external telemetry involving personal/financial data or credentials without authorization. Provide health evidence, diagnostics and runbook; distinguish liveness vs readiness and mock vs live provider state.

## 24. Phase 17 — Backup, restore, rollback and environment separation

- Back up PostgreSQL data/schema and roles required for recovery, uploaded permitted assets, non-secret configuration, migration history and source; protect backups with appropriate access/encryption; secrets handled separately in approved storage. Keep outside Git and retain source SQLite. Use consistent snapshots and hashes. No deletion before restore verified
- Restore in isolated database/Compose project; verify startup, counts, PK/FK, wallet balance, ledger reconciliation, order history, permissions and sample business flows. Document RPO/RTO measured if tested; never invent values
- Separate Development/Test now, Staging/Production future only; distinct DB/credentials/API keys/wallet/cache/queue/logs. Default mock, no real orders/payment in test. Do not create actual staging/production deployment
- Cutover only after feature parity and migration evidence; switch local URL safely; freeze writes during final reconciliation, preserve rollback and handle any new records before rollback. Keep original source/data until owner acceptance. No destructive migrations/changes outside workspace

## 25. Quality gates and acceptance criteria

These are owner-approved proposed acceptance targets, not current results. Calculate evidence from actual tests. Failed/skipped/blocked tests remain visible. Do not reduce thresholds silently or inflate coverage with assertion-free tests.

| Gate | Target |
|---|---|
| Unit / integration / critical flows / in-scope E2E | 100% PASS; report skipped separately |
| Backend coverage | ≥ 85% |
| Financial logic branch coverage | ≥ 95% |
| Lint errors / type errors | 0 |
| Unresolved Critical vulnerabilities | 0 |
| Unmanaged High vulnerabilities | 0 |
| Exposed secrets | 0 |
| Duplicate debit/refund / unauthorized data access in tests | 0 |
| Database integrity violations / migration reconciliation differences | 0 |
| Lighthouse Performance target | ≥ 90, document conditions |
| Lighthouse Accessibility target | ≥ 95, plus WCAG 2.2 AA checks (score alone insufficient) |
| ASVS 5.0 L2 | applicable control evidence and outstanding items |
| External provider spend during this round | 0 |

Local acceptance additionally requires stable startup on loopback, real PostgreSQL migration verified, Vue/FastAPI app working, customer/admin features preserved, game catalog/checkout/history with fixture or authorized real data, provider segregation and approval gates, actual UI/browser evidence, backup restore and rollback evidence, no uncontrolled real spending, documentation and task register. Live Read-Only Verification separately requires owner's Key and actual permitted calls. Live Game Purchase Verification NOT_RUN until separate authorization. Reference parity remains partial if inaccessible pages or unmatched flows exist. Production readiness remains HOLD; no full redesign beyond approved theme until owner decides. Do not mark DONE solely because framework/tool installed or a smoke test passes.

## 26. Documentation canonical inventory

Create/update existing documents in their canonical locations with links from root README and master; don't create multiple conflicting copies. Preserve historical V3/Addendum, record V4 precedence and ADR. All docs must match actual implementation and omit secrets/personal data. Suggested inventory:

- Root: README.md, CHANGELOG.md, AGENTS.md, SOCIALONE_MASTER_V4.md, .env.example, .gitignore, .editorconfig, .pre-commit-config.yaml
- Requirements/status: SOCIALONE_MASTER.md (index/link to V4 rather than another conflicting master), REQUIREMENTS.md, TASK_REGISTER.md, PROJECT_STATUS.md, ROADMAP.md, GAME_TOPUP_REQUIREMENTS.md, SOCIALONE_24TERM_INTEGRATION.md (historical link)
- Reference/UI: REFERENCE_WEBSITE_AUDIT.md, REFERENCE_PAGE_INVENTORY.md, FEATURE_PARITY_MATRIX.md, USER_FLOW.md, UI_REFERENCE_SPEC.md, UI_COMPARISON_REPORT.md, FUNCTIONAL_PARITY_REPORT.md, theme tokens/style guide
- Architecture: ARCHITECTURE.md, ARCHITECTURE_DECISIONS.md, TECHNOLOGY_STACK.md, TOOL_INVENTORY.md, PROJECT_STRUCTURE.md, DATABASE_SCHEMA.md, DATABASE_MIGRATION_PLAN.md, DATABASE_MIGRATION_REPORT.md
- API: API_INTEGRATION.md, PROVIDER_COVERAGE_MATRIX.md, 24TERM_API_REFERENCE.md, 24TERM_API_COVERAGE_MATRIX.md, 24TERM_ERROR_CODES.md, 24TERM_ORDER_LIFECYCLE.md, 24TERM_API_INTEGRATION.md (combine related docs if appropriate)
- Security: SECURITY.md, OWASP_ASVS_CHECKLIST.md, DEVSECOPS.md, SECURITY_REPORT.md, SBOM and scanner reports
- Testing/operations: TEST_PLAN.md, TEST_REPORT.md, 24TERM_TEST_REPORT.md, BROWSER_TEST_REPORT.md, PERFORMANCE_REPORT.md, BACKUP_RESTORE_REPORT.md, LOCAL_SETUP.md, cutover/rollback runbook, test reports and sanitized artifacts

Record actual versions, dates, source URLs and evidence path/command/commit; not just planned requirements. Maintain exact provider limitations and unverified items. Add AGENTS.md guidance for tests, architecture, secrets, boundaries, canonical task register and owner approvals. Preserve known fixes and avoid redundant reruns.

## 27. Task register and dependency graph

Update existing register rather than replacing it. Stable Task IDs; keep prior 28 IDs when present; create new justified IDs for V4 migration or game scope with change history, no inflated progress. Groups ENV, REF, AUD, CORE, UI, CUS, ADM, DB, API, FIN, SEC, TST, DOC, UAT plus GAME-REF/API/CAT/DB/UI/ADM/FIN/ORD/SEC/TST/DOC, MIG, INFRA, WORKER, CI, OBS, DR as appropriate. Each task: ID, requirement, scope, priority, owner/module, dependency, status, implementation evidence, test evidence, blocker, next action. Status DONE/PARTIAL/TODO/IN_PROGRESS/BLOCKED/FAILED/NOT_VERIFIED/OUT_OF_SCOPE. DONE only with real acceptance evidence. Progress = DONE / in-scope total × 100; state denominator and any scope changes; report historical baseline and current separately.

Execution order and parallelizable work:

1. Preflight, inventory, backup, baseline; reference/doc audit may run in parallel if accessible.
2. Architecture/ADR, schema and API contracts; agree module boundaries before parallel code work.
3. Target Compose/database foundation and FastAPI skeleton; PostgreSQL migration rehearsal and provider contract fixtures can be independently prepared.
4. Core backend auth/RBAC, wallet/order/ledger and provider/catalog modules; coordinate shared schemas and avoid conflicting migrations.
5. Vue/TS component/layout and customer/admin pages against agreed typed API; styling may proceed independently from provider key.
6. Integrate 24term, 24Social read-only and mock, pricing, sync, workers, queue/reconciliation; maintain approval gates.
7. Local infrastructure/launcher, testing, DevSecOps, docs and CI configuration; validate tool installation separately from actual results.
8. Full data migration verification, security and E2E, performance/accessibility, backup/restore, UI reference comparison, regression.
9. Cutover at local URL only after gates; retain rollback and prepare owner review. Blocked work remains visible. Do not run live purchases or deploy.

When a dependency is missing (API key, Browser, Docker, tool license), continue only independent tasks and clearly report blocked ones. Stop at authorized scope boundary, record checkpoint for next normal round.

## 28. Mandatory final execution report

Report in Thai, with actual commands/evidence paths (redacted), before/after comparisons, and concrete next actions. Include all items below; do not substitute a generic plan for results.

1. Executive Summary, scope and environment; actual preflight and process error resolution.
2. Architecture, stack, tool inventory and actual versions before/after; project tree and files created/changed.
3. Task Register: previous vs new counts, scope changes, DONE/PARTIAL/TODO/BLOCKED/FAILED/NOT_VERIFIED/OUT_OF_SCOPE and calculated progress.
4. Reference pages actually inspected (public/authenticated separately), observed features, unresolved reference gaps, comparison screenshots, feature parity with evidence.
5. Frontend/Backend migration and customer/admin feature results; role/permission and API contracts.
6. Database schema migration and row counts, keys, constraints, integrity, wallet/ledger reconciliation, anomalies and rollback evidence.
7. 24term v1/v2/legacy endpoint/action coverage, all error fixtures, source discrepancies, actual catalog games/packages counts if verified, status/refund reconciliation, unsupported/not documented functions.
8. 24Social real read-only verification and mock results separately; actual service/category counts only if observed, not invented.
9. Provider keys configuration status without key, balance status/currency (admin-restricted/redacted), sync history, pricing, Test Wallet, controlled live gate; actual provider spend, expected zero; no real payment.
10. Redis, Celery/Beat, Compose/NGINX, health checks and Windows launcher.
11. Unit/backend/frontend/integration/contract/DB/financial/concurrency/negative tests, actual PASS/FAIL/skip and coverage; before/after.
12. Browser E2E (all viewports, actual browsers), accessibility, performance; screenshots/traces/reports with secrets masked.
13. Security tools/versions, scan results, unresolved findings, ASVS L2 applicable control coverage and evidence, SBOM, CI results or limitations.
14. Backup/restore, RPO/RTO if measured, rollback procedure and source preservation.
15. Defects fixed/remaining, blockers, items requiring owner approval, next steps and checkpoint.
16. One PowerShell command set to start/check health/open browser, exact workspace path, local test accounts only.
17. Separate verdicts: Local Acceptance; Feature Parity; Live Read-Only Verification per provider; Live Game Purchase Verification; Security Acceptance; Production Readiness; Redesign Readiness. No PASS/DONE without actual evidence.

## 29. Non-negotiable restrictions

Local/test only; no real customer payment, no external purchase or spending in this execution, no unattended live purchases, no artificial engagement execution, no credential/session extraction or security bypass, no external scanning, no proprietary source/asset copying, no destructive migration/data loss, no remote server/Kubernetes/DNS changes, no unapproved Git push, no public deployment, no premature full redesign, no invented test results or unsupported API claims. Stop affected action if permission, financial or safety boundary is unclear and continue independent local work.

## 30. Start execution

Owner has approved target stack and architecture. Read V4 and appendices, audit active workspace, verify actual state, back up and run baseline, then implement incremental migration and all compatible requirements in scope. Use real authorized API catalog when key and read-only access configured; otherwise continue with explicit mock. Prioritize actual work and evidence, preserve data and existing functionality. Do not just write a plan, do not repeat already completed work without reason, and do not restart project from zero. Work in normal mode and issue mandatory report at end of round.

---

# Appendix A — Historical Master V3 (retained source)

**ARCHIVE / REQUIREMENT TRACEABILITY ONLY.** เนื้อหาด้านล่างเป็น V3 ต้นฉบับ เก็บไว้ครบตามไฟล์ที่มี ไม่ใช่คำสั่งรันซ้ำ. V4 หัวข้อ 0–30 มีลำดับสูงกว่า โดยเฉพาะ Stack ใหม่, PostgreSQL, ธีมที่อนุมัติแล้ว, 24term และลำดับ Migration. ใช้ข้อกำหนดเดิมที่เข้ากันได้เพื่อป้องกันฟังก์ชันตกหล่น.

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

---

# Appendix B — Historical 24term integration addendum (retained source)

**ARCHIVE / API CONTRACT TRACEABILITY ONLY.** เก็บ Addendum ต้นฉบับเพื่อรักษารายละเอียด API และข้อจำกัด. V4 มีลำดับสูงกว่าเรื่อง target PostgreSQL, full v2/legacy compatibility ในขอบเขต fixture/read-only, และ architecture migration. ตรวจเอกสาร official ล่าสุดก่อน implement; ไม่ถือว่าข้อมูลในภาคผนวกเป็นผลทดสอบสดหรืออนุมัติการใช้เงินจริง.

# SocialOne — 24term Game Top-up Integration Addendum

Revision: 1.0 | Date: 2026-12-09

## 1. Instruction and scope

เอกสารนี้เป็นข้อกำหนดเพิ่มเติมจาก SOCIALONE_MASTER_V3.md สำหรับเพิ่มระบบเติมเกมลงใน SocialOne เดิม ไม่ใช่โครงการใหม่ ให้ดำเนินงานจริงในโหมดปกติและรายงานผลเมื่อสิ้นสุดรอบ

- Workspace: `D:\git\socialone-platform`
- Existing master: `D:\git\social-panel-local-v0.1\social-panel-local\SOCIALONE_MASTER_V3.md`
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


## Frontend V49 refinement — 2026-12-22

Local frontend work on main refined the storefront, shared navigation and theme, mock workflows and admin CSV export. The 110-screen registry contains 77 user and 33 admin screens. Local Chrome layout checks covered 3,740 cases across 17 viewport sizes and two themes. See [the refinement report](frontend/V49_FRONTEND_REFINEMENT_20261222.md) and its acceptance matrices for evidence and remaining gaps. Full action parity remains unverified. Backend, database, provider and infrastructure were unchanged. No deployment or real transactions were performed.

## Real frontend implementation — 2026-12-22

Frontend Acceptance remains PARTIAL. The main Vue application now includes mobile top-up and prepaid catalog, local utility administration and checkout, a delivered fantasy hero and SocialOne wordmark, and an opt-in local game-order adapter. Existing API-backed routes remain in place. The main-application workflow suite passed 18 scenarios across three browsers; TypeScript, ESLint, both client builds and 1,141 Vitest tests passed. Full 110-screen visual and action parity remains unverified. See the current frontend acceptance report in frontend/V49_FRONTEND_REFINEMENT_20261222.md. No backend, database, provider, infrastructure or deployment configuration was changed.
