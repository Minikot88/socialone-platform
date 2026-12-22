#
## Frontend acceptance — 2026-12-22

ดำเนินการตรวจ state ที่ขาด ตรวจ action และ visual รายหน้าต่อจาก [ผลล่าสุด](frontend/FRONTEND_COMPLETE_ACCEPTANCE_20261222.md) ก่อนเปลี่ยนสถานะเป็น PASS
 Roadmap

## ลำดับงานต่อจาก V4

1. ย้ายหน้าที่ยังพึ่ง compatibility UI ไป Vue และกำหนด OpenAPI ให้ครอบคลุมเส้นทางธุรกิจ
2. ปิดช่องว่าง financial recovery, coverage และ ASVS/WCAG ตาม [Task Register](TASK_REGISTER.md)
3. ยืนยันหน้าหลังเข้าสู่ระบบและ Live Read-Only เมื่อเข้าถึง session/คีย์ที่ได้รับอนุญาต
4. ซ้อม freeze, import, reconciliation และ rollback จาก snapshot ใหม่ก่อนพิจารณา cutover ที่พอร์ต 8000

1. เปิดการสำรวจ Browser ด้านข้างแบบอ่านอย่างเดียวและยืนยันรายการทุกหน้าหลัง Login
2. ปิด gap ใน Admin pricing, provider mapping, permissions, settings และ mock fault scenarios
3. ขยาย browser coverage ทุกหน้า แล้วเปิดรอบ Local Acceptance ของบอส
4. Redesign อยู่ในสถานะ HOLD ตาม V3



## 24TERM งานค้าง

ทดสอบ read-only เมื่อได้รับคีย์, ตรวจสิทธิ์ภาพ, ยืนยัน discrepancy/low funds จากข้อมูลจริง และทดสอบ recovery บางกรณี. Live Purchase รอ spend guarantee และอนุมัติรายรายการ.
# Target architecture transition — 2026-12-22

1. Migrate the primary frontend to Nuxt 4 and retain the existing REST contract. Validate SSR, hydration, responsive layouts and user/admin workflows locally.
2. Close the canonical screen and action gaps listed in [Nuxt acceptance](frontend/NUXT_STRUCTURE_ACCEPTANCE.md).
3. Obtain separate authorization for NestJS/Prisma and BullMQ migration. Rehearse contract compatibility and financial reconciliation before cutover.
4. Plan Kubernetes, observability and recovery after application acceptance. See [architecture and rollback](ARCHITECTURE.md).
# Approved architecture execution queue — 2026-12-22

1. Complete Nuxt file-route, feature and adapter migration and verify local regressions.
2. Close the remaining V49 visual and action gaps using the canonical inventory and 11,220-case matrix.
3. After separate scope approval, map shared contracts, NestJS modules, Prisma migrations and BullMQ workers against existing API and data.
4. After separate scope approval, implement infrastructure, recovery and security verification. No push or deployment in this phase.
