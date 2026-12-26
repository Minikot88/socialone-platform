<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { adminApiFieldKey } from "../../utils/admin-api-fields";

type Row = Record<string, unknown>;
type Screen = {
  title: string;
  description: string;
  endpoint?: string;
  blocked?: string;
  note?: string;
  searchable?: boolean;
  fields: Array<{ key: string; label: string }>;
};
const screens: Record<string, Screen> = {
  dashboard: {
    title: "ภาพรวมผู้ดูแล",
    description: "สรุปสถานะจากข้อมูลจริงของระบบ",
    endpoint: "v1/commerce/admin/dashboard",
    fields: [
      { key: "orders_today", label: "คำสั่งซื้อวันนี้" },
      { key: "pending_orders", label: "รอดำเนินการ" },
      { key: "gross_minor", label: "ยอดรวมหน่วยย่อย" },
    ],
  },
  orders: {
    title: "จัดการคำสั่งซื้อ",
    description: "คำสั่งซื้อจริงที่ backend อนุญาตให้ดู",
    endpoint: "v1/commerce/admin/orders",
    searchable: true,
    fields: [
      { key: "order_number", label: "เลขคำสั่งซื้อ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
      { key: "total_minor", label: "ยอดหน่วยย่อย" },
    ],
  },
  catalog: {
    title: "จัดการแค็ตตาล็อก",
    description: "สินค้าและสถานะจาก Catalog API",
    endpoint: "v1/catalog/admin/products",
    searchable: true,
    fields: [
      { key: "name", label: "สินค้า" },
      { key: "product_type", label: "ประเภท" },
      { key: "status", label: "สถานะ" },
      { key: "published_at", label: "เผยแพร่เมื่อ" },
    ],
  },
  games: {
    title: "จัดการเกม",
    description: "สินค้าเกมจาก Catalog API",
    endpoint: "v1/catalog/admin/products?productType=game",
    searchable: true,
    fields: [
      { key: "name", label: "เกม" },
      { key: "product_type", label: "ประเภท" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  packages: {
    title: "จัดการแพ็กเกจเกม",
    description: "แพ็กเกจจาก canonical game variants และราคาขายที่มีผลปัจจุบัน",
    endpoint: "v1/catalog/admin/variants?productType=game",
    searchable: true,
    fields: [
      { key: "relatedProductId", label: "เกม" },
      { key: "sku", label: "SKU" },
      { key: "name", label: "แพ็กเกจ" },
      { key: "quantity", label: "จำนวน" },
      { key: "status", label: "สถานะ" },
    ],
  },
  social: {
    title: "แค็ตตาล็อก Social",
    description: "บริการและสถานะจาก Social API",
    endpoint: "v1/social/admin/services",
    fields: [
      { key: "name", label: "บริการ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  classifieds: {
    title: "จัดการประกาศไอดีเกม",
    description: "ประกาศจาก Marketplace API",
    endpoint: "v1/marketplace/admin/listings",
    fields: [
      { key: "title", label: "ประกาศ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  gear: {
    title: "จัดการอุปกรณ์เกมมิ่ง",
    description: "สินค้าและสถานะจาก Marketplace API",
    endpoint: "v1/marketplace/admin/gear",
    fields: [
      { key: "name", label: "สินค้า" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  memberships: {
    title: "จัดการสมาชิกดิจิทัล",
    description: "แพ็กเกจที่อยู่ใน catalog จริง",
    endpoint: "v1/digital/admin/membership/products",
    fields: [
      { key: "name", label: "แพ็กเกจ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  mobile: {
    title: "จัดการเติมเงินมือถือ",
    description: "สินค้าเติมเงินจาก Digital API; ไม่ทำรายการซื้อ",
    endpoint: "v1/digital/admin/mobile/products",
    fields: [
      { key: "name", label: "สินค้า" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  prepaid: {
    title: "จัดการบัตรเติมเงิน",
    description: "บัตรเติมเงินจาก Digital API; ไม่เปิดขายหรือซื้อ",
    endpoint: "v1/digital/admin/prepaid/products",
    fields: [
      { key: "name", label: "บัตร" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  promotions: {
    title: "กิจกรรมและโปรโมชั่น",
    description: "กิจกรรมและโปรโมชั่นที่บันทึกไว้",
    endpoint: "v1/content/admin/promotions",
    fields: [
      { key: "name", label: "ชื่อ" },
      { key: "code", label: "รหัส" },
      { key: "status", label: "สถานะ" },
      { key: adminApiFieldKey("promotions", "expires_at"), label: "หมดอายุ" },
    ],
  },
  "listing-reports": {
    title: "รายงานประกาศ",
    description: "รายการแจ้งปัญหาจาก marketplace",
    endpoint: "v1/marketplace/admin/listing-reports",
    fields: [
      { key: "id", label: "รายงาน" },
      { key: "reason", label: "เหตุผล" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  "affiliate-report": {
    title: "รายงานพันธมิตร",
    description: "รายงานจาก API พันธมิตร",
    endpoint: "v1/marketplace/admin/affiliate-report",
    fields: [
      { key: "offer_name", label: "ข้อเสนอ" },
      { key: "clicks", label: "คลิก" },
      { key: "conversions", label: "Conversion" },
    ],
  },
  partners: {
    title: "จัดการพันธมิตรและร้านค้า",
    description: "โปรแกรม Affiliate ที่บันทึกไว้; ยังไม่มีการแก้ไขหรือเปิดข้อเสนอจากหน้านี้",
    endpoint: "v1/digital/admin/affiliate-programs",
    fields: [
      { key: "name", label: "โปรแกรม" },
      { key: "code", label: "รหัส" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  "product-feed": {
    title: "Product Feed และลิงก์",
    description: "รายการ Affiliate product links ที่มีอยู่จริงในระบบ",
    endpoint: "v1/digital/admin/affiliate-offers",
    searchable: true,
    note: "Backend ไม่มีการนำเข้าหรือ sync Product Feed; หน้านี้แสดงเฉพาะลิงก์ Affiliate ที่เก็บใน schema ปัจจุบัน",
    fields: [
      { key: "program_name", label: "ร้าน/โปรแกรม" },
      { key: "product_name", label: "สินค้า" },
      { key: "destination_url", label: "ปลายทาง" },
      { key: "status", label: "สถานะ" },
      { key: "commission_rate", label: "Commission" },
      { key: "valid_from", label: "เริ่มใช้" },
      { key: "valid_until", label: "สิ้นสุด" },
    ],
  },
  notifications: {
    title: "การแจ้งเตือน",
    description: "Delivery records; ไม่มีการส่ง broadcast จากหน้านี้",
    endpoint: "v1/notifications/admin/deliveries",
    fields: [
      { key: "notification_type", label: "ประเภท" },
      { key: "channel", label: "ช่องทาง" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  "notification-templates": {
    title: "แม่แบบการแจ้งเตือน",
    description: "อ่านแม่แบบที่ backend อนุญาต",
    endpoint: "v1/notifications/admin/templates",
    fields: [
      { key: adminApiFieldKey("notification-templates", "key"), label: "รหัส" },
      { key: "channel", label: "ช่องทาง" },
      { key: "status", label: "สถานะ" },
      { key: "updated_at", label: "แก้ไขเมื่อ" },
    ],
  },
  permissions: {
    title: "สิทธิ์ระบบ",
    description: "รายการ permissions ที่กำหนดจาก backend",
    endpoint: "v1/admin/permissions",
    fields: [
      { key: "key", label: "Permission" },
      { key: "description", label: "รายละเอียด" },
    ],
  },
  "cms-activities": {
    title: "จัดการ CMS กิจกรรม",
    description: "เนื้อหากิจกรรมที่มีอยู่จริง",
    endpoint: "v1/content/admin/activities",
    fields: [
      { key: "title", label: "ชื่อ" },
      { key: "status", label: "สถานะ" },
      { key: "starts_at", label: "เริ่ม" },
      { key: "ends_at", label: "สิ้นสุด" },
    ],
  },
  "provider-products": {
    title: "ข้อมูล Provider ที่นำเข้า",
    description: "ข้อมูลภายในสำหรับตรวจสอบเท่านั้น; ไม่มีการแสดง credential",
    endpoint: "v1/admin/providers/rexzy/products",
    fields: [
      { key: "name", label: "รายการ" },
      { key: "external_product_id", label: "รหัส Provider" },
      { key: "sync_state", label: "สถานะ Sync" },
      { key: "updated_at", label: "แก้ไขเมื่อ" },
    ],
  },
  media: {
    title: "คลังภาพและสื่อ",
    description: "รายการ media assets และสิทธิ์การเผยแพร่จากระบบ",
    endpoint: "v1/admin/media-assets",
    searchable: true,
    fields: [
      { key: "id", label: "Asset ID" },
      { key: "mime_type", label: "ชนิดไฟล์" },
      { key: "byte_size", label: "ขนาด bytes" },
      { key: "visibility", label: "การมองเห็น" },
      { key: "scan_status", label: "สแกน" },
      { key: "rights_status", label: "สิทธิ์" },
      { key: "alt_text", label: "Alt text" },
      { key: "created_at", label: "เพิ่มเมื่อ" },
    ],
  },
  seo: {
    title: "ภาษาและ SEO",
    description: "ภาษาที่ตั้งค่าไว้จริงในระบบ",
    endpoint: "v1/system/languages",
    note: "SEO title, description และ slug ไม่มีข้อมูล/API เฉพาะให้จัดการ จึงไม่แสดง editor ที่สร้างขึ้นเอง",
    fields: [
      { key: "locale", label: "Locale" },
      { key: "name", label: "ภาษา" },
      { key: "native_name", label: "ชื่อท้องถิ่น" },
      { key: "active", label: "เปิดใช้" },
      { key: "updated_at", label: "แก้ไขเมื่อ" },
    ],
  },
  audit: {
    title: "ประวัติ Audit Log",
    description: "เหตุการณ์ที่ผ่านการ redact จาก Reports API",
    endpoint: `v1/reports/admin/audit?from=${new Date(Date.now() - 90 * 86400000).toISOString()}&to=${new Date().toISOString()}`,
    searchable: true,
    fields: [
      { key: "actor_type", label: "ผู้กระทำ" },
      { key: "action", label: "การกระทำ" },
      { key: "entity_schema", label: "Schema" },
      { key: "entity_type", label: "ประเภท" },
      { key: "outcome", label: "ผล" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  health: {
    title: "สถานะระบบ",
    description: "ตรวจสถานะ API และการเชื่อมต่อฐานข้อมูลผ่าน health endpoint",
    endpoint: "v1/health/database",
    fields: [
      { key: "status", label: "สถานะ" },
      { key: "service", label: "บริการ" },
      { key: "timestamp", label: "เวลาตรวจ" },
    ],
  },
  "service-approval": {
    title: "ตรวจสอบและเผยแพร่บริการ",
    description: "รายการบริการจริงเพื่อ review; การเปลี่ยนสถานะไม่ทำจากหน้านี้",
    endpoint: "v1/social/admin/services",
    fields: [
      { key: "name", label: "บริการ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
    ],
  },
  "financial-overview": {
    title: "ภาพรวมการเงินและ Wallet",
    description: "ข้อมูลสรุปจริงจาก Commerce/Finance; ไม่มี mutation ทางการเงิน",
    endpoint: "v1/commerce/admin/dashboard",
    fields: [],
  },
  providers: {
    title: "ผู้ให้บริการ",
    description: "Registry และสถานะ Provider; หน้านี้ไม่สั่ง sync",
    endpoint: "v1/admin/providers",
    fields: [
      { key: "code", label: "รหัส" },
      { key: "name", label: "ชื่อ" },
      { key: "status", label: "สถานะ" },
      { key: "last_sync_at", label: "Sync ล่าสุด" },
    ],
  },
  "provider-sync": {
    title: "ประวัติการ Sync",
    description: "ประวัติที่บันทึกไว้; ไม่เรียก Provider",
    endpoint: "v1/admin/providers/rexzy/sync-runs",
    fields: [
      { key: "id", label: "รหัสงาน" },
      { key: "status", label: "ผลลัพธ์" },
      { key: "started_at", label: "เริ่มเมื่อ" },
      { key: "completed_at", label: "จบเมื่อ" },
    ],
  },
  "provider-mappings": {
    title: "การจับคู่ Provider",
    description: "Mapping state จากข้อมูลที่นำเข้า; ไม่มีการ publish",
    endpoint: "v1/admin/providers/rexzy/mappings",
    fields: [
      { key: "id", label: "Mapping" },
      { key: "verification_state", label: "ตรวจสอบ" },
      { key: "region_match", label: "Region" },
      { key: "input_match", label: "Input" },
      { key: "active", label: "เปิดใช้งาน" },
    ],
  },
  "provider-balances": {
    title: "ยอด Provider",
    description: "แสดงยอดที่ API อนุญาต; ไม่เติมเครดิตหรือทำธุรกรรม",
    endpoint: "v1/admin/providers/rexzy/balances",
    fields: [
      { key: "currency_code", label: "สกุลเงิน" },
      { key: "balance_numeric", label: "ยอด" },
      { key: "observed_at", label: "ตรวจเมื่อ" },
    ],
  },
  pricing: {
    title: "ราคาและ Markup",
    description:
      "อ่าน Pricing Rules; การกำหนดราคา/เผยแพร่ต้องทำผ่าน flow ที่ได้รับอนุญาต",
    endpoint: "v1/catalog/pricing-rules",
    fields: [
      { key: "name", label: "กฎราคา" },
      { key: "markup_type", label: "ประเภท" },
      { key: "markup_value", label: "Markup" },
      { key: "status", label: "สถานะ" },
    ],
  },
  users: {
    title: "จัดการสมาชิก",
    description: "ข้อมูลบัญชีที่ได้รับอนุญาต; การเปลี่ยนสถานะต้องใช้ flow พร้อมเหตุผล",
    endpoint: "v1/admin/users",
    searchable: true,
    fields: [
      { key: "username_normalized", label: "ชื่อผู้ใช้" },
      { key: "email_normalized", label: "อีเมล" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สมัครเมื่อ" },
    ],
  },
  roles: {
    title: "บทบาทและสิทธิ์",
    description: "Role definitions ที่จัดการโดย backend",
    endpoint: "v1/admin/roles",
    fields: [
      { key: "code", label: "รหัสบทบาท" },
      { key: "name", label: "บทบาท" },
      { key: "status", label: "สถานะ" },
    ],
  },
  wallets: {
    title: "Wallet",
    description: "ยอดและสถานะ wallet; ไม่มีการแก้ยอด",
    endpoint: "v1/finance/admin/wallets",
    searchable: true,
    fields: [
      { key: "id", label: "Wallet" },
      { key: "currency_code", label: "สกุลเงิน" },
      { key: "balance_minor", label: "ยอดหน่วยย่อย" },
      { key: "status", label: "สถานะ" },
    ],
  },
  payments: {
    title: "รายการชำระเงิน",
    description: "ข้อมูลจาก payment ledger; ไม่สร้างการชำระเงินจริง",
    endpoint: "v1/finance/admin/payments",
    searchable: true,
    fields: [
      { key: "id", label: "รายการ" },
      { key: "status", label: "สถานะ" },
      { key: "currency_code", label: "สกุลเงิน" },
      { key: "amount_minor", label: "ยอดหน่วยย่อย" },
    ],
  },
  ledger: {
    title: "Ledger",
    description: "อ่าน double-entry ledger เท่านั้น; ไม่มี reversal action",
    endpoint: "v1/finance/admin/ledger",
    searchable: true,
    fields: [
      { key: "id", label: "รายการ" },
      { key: "status", label: "สถานะ" },
      { key: "idempotency_key", label: "Idempotency" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  refunds: {
    title: "คำขอคืนเงิน",
    description: "อ่านคำขอเท่านั้น; การอนุมัติ/คืนเงินจริงไม่ทำจากหน้านี้",
    endpoint: "v1/finance/admin/refunds",
    searchable: true,
    fields: [
      { key: "id", label: "คำขอ" },
      { key: "status", label: "สถานะ" },
      { key: "amount_minor", label: "ยอดหน่วยย่อย" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  reconciliation: {
    title: "Reconciliation",
    description: "ผลตรวจภายในที่บันทึกไว้; ไม่เริ่ม reconciliation ใหม่",
    endpoint: "v1/finance/admin/reconciliation-runs",
    searchable: true,
    fields: [
      { key: "id", label: "รอบตรวจ" },
      { key: "scope", label: "ขอบเขต" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  reports: {
    title: "รายงาน",
    description: "รายงานคำสั่งซื้อจากระบบในช่วง 30 วันที่ผ่านมา",
    endpoint: `v1/reports/admin/orders?from=${new Date(Date.now() - 30 * 86400000).toISOString()}&to=${new Date().toISOString()}`,
    fields: [
      { key: "order_number", label: "คำสั่งซื้อ" },
      { key: "status", label: "สถานะ" },
      { key: "total_minor", label: "ยอดหน่วยย่อย" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  support: {
    title: "คำร้องช่วยเหลือ",
    description: "คำร้องจริง; การตอบกลับต้องใช้หน้ารายละเอียดที่ผ่าน permission",
    endpoint: "v1/support/admin/tickets",
    searchable: true,
    fields: [
      { key: "ticket_number", label: "เลขคำร้อง" },
      { key: "subject", label: "หัวข้อ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  reviews: {
    title: "รีวิว",
    description: "รายการที่มีสิทธิ์ดูและกลั่นกรอง",
    endpoint: "v1/support/admin/reviews",
    searchable: true,
    fields: [
      { key: "id", label: "รีวิว" },
      { key: "rating", label: "คะแนน" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  "review-reports": {
    title: "รายงานรีวิว",
    description: "รายงานจริงที่รอตรวจสอบ",
    endpoint: "v1/support/admin/review-reports",
    searchable: true,
    fields: [
      { key: "id", label: "รายงาน" },
      { key: "reason_code", label: "เหตุผล" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  loyalty: {
    title: "VIP และคะแนนสะสม",
    description: "ยังไม่มี API สำหรับระดับสมาชิกหรือคะแนนสะสม",
    blocked: "Backend ไม่มี Loyalty API ในขอบเขตปัจจุบัน",
    fields: [],
  },
  activities: {
    title: "กิจกรรม",
    description: "กิจกรรมที่จัดเก็บในระบบ",
    endpoint: "v1/content/admin/activities",
    fields: [
      { key: "title", label: "ชื่อกิจกรรม" },
      { key: "status", label: "สถานะ" },
      { key: "starts_at", label: "เริ่ม" },
      { key: "ends_at", label: "สิ้นสุด" },
    ],
  },
  settings: {
    title: "ตั้งค่าระบบ",
    description: "ค่าที่ไม่ใช่ความลับ; การแก้ไขถูกสงวนไว้สำหรับ role ที่ได้รับสิทธิ์",
    endpoint: "v1/system/settings",
    fields: [
      { key: "key", label: "รายการ" },
      { key: "value", label: "ค่า" },
      { key: "description", label: "คำอธิบาย" },
      { key: "updated_at", label: "แก้ไขเมื่อ" },
    ],
  },
  "feature-flags": {
    title: "Feature flags",
    description: "สถานะ feature flags; ไม่มีการเปลี่ยนค่าจากหน้าสรุป",
    endpoint: "v1/system/feature-flags",
    fields: [
      { key: "key", label: "Flag" },
      { key: "enabled", label: "เปิดใช้" },
      { key: "environment", label: "Environment" },
      { key: "rollout_percent", label: "Rollout %" },
    ],
  },
};
const adminLinks = [
  ["dashboard", "ภาพรวม"],
  ["orders", "คำสั่งซื้อ"],
  ["users", "สมาชิก"],
  ["roles", "บทบาท"],
  ["permissions", "สิทธิ์"],
  ["catalog", "Catalog"],
  ["games", "เกม"],
  ["packages", "แพ็กเกจ"],
  ["social", "Social"],
  ["service-approval", "อนุมัติบริการ"],
  ["memberships", "Digital"],
  ["mobile", "มือถือ"],
  ["prepaid", "บัตรเติมเงิน"],
  ["providers", "Provider"],
  ["provider-products", "Provider data"],
  ["provider-sync", "Sync history"],
  ["provider-mappings", "Mappings"],
  ["provider-balances", "Balances"],
  ["pricing", "Pricing"],
  ["classifieds", "ไอดีเกม"],
  ["listing-reports", "รายงานประกาศ"],
  ["gear", "Gear"],
  ["partners", "Partners"],
  ["affiliate-report", "Affiliate report"],
  ["product-feed", "Feed"],
  ["promotions", "กิจกรรม/โปร"],
  ["loyalty", "VIP/Points"],
  ["cms-activities", "CMS"],
  ["media", "Media"],
  ["seo", "ภาษา/SEO"],
  ["financial-overview", "การเงิน"],
  ["wallets", "Wallet"],
  ["payments", "Payments"],
  ["ledger", "Ledger"],
  ["refunds", "Refunds"],
  ["reconciliation", "Reconciliation"],
  ["reports", "Reports"],
  ["support", "Support"],
  ["reviews", "Reviews"],
  ["review-reports", "Review reports"],
  ["notifications", "Notifications"],
  ["notification-templates", "Templates"],
  ["audit", "Audit"],
  ["health", "Health"],
  ["settings", "Settings"],
  ["feature-flags", "Flags"],
] as const;
const screenIds: Record<string, number> = {
  dashboard: 72,
  orders: 73,
  "order-detail": 74,
  users: 75,
  roles: 76,
  providers: 77,
  "provider-sync": 78,
  games: 79,
  packages: 80,
  social: 81,
  "service-approval": 82,
  classifieds: 83,
  gear: 84,
  memberships: 85,
  partners: 86,
  "product-feed": 87,
  pricing: 88,
  "financial-overview": 89,
  ledger: 90,
  refunds: 91,
  promotions: 92,
  loyalty: 93,
  "cms-activities": 94,
  media: 95,
  seo: 96,
  notifications: 97,
  support: 98,
  reports: 99,
  audit: 100,
  health: 101,
  settings: 102,
  mobile: 109,
  prepaid: 110,
};
const route = useRoute();
const section = computed(() => String(route.params.section ?? ""));
const provider = computed(() => {
  const value = String(route.query.provider ?? "rexzy");
  return ["rexzy", "ads4u", "byshop"].includes(value) ? value : "rexzy";
});
const screen = computed(() => screens[section.value]);
const search = ref("");
const page = ref(1);
const pageSize = 25;
const endpoint = computed(() => {
  const base = screen.value?.endpoint?.replace("providers/rexzy/", `providers/${provider.value}/`);
  return base
    ? `${base}${base.includes("?") ? "&" : "?"}page=${page.value}&pageSize=${pageSize}${screen.value?.searchable && search.value.trim() ? `&q=${encodeURIComponent(search.value.trim())}` : ""}`
    : "";
});
const { $api } = useNuxtApp();
const { data, status, error, refresh } = await useAsyncData<unknown>(
  () => `admin:${section.value}:${endpoint.value}`,
  () => (endpoint.value ? $api.getJson(endpoint.value) : Promise.resolve([])),
  { watch: [endpoint] },
);
const rows = computed<Row[]>(() =>
  Array.isArray(data.value)
    ? (data.value as Row[])
    : data.value &&
        typeof data.value === "object" &&
        Array.isArray((data.value as { data?: unknown }).data)
      ? (data.value as { data: Row[] }).data
      : data.value &&
          typeof data.value === "object" &&
          Array.isArray((data.value as { providers?: unknown }).providers)
        ? (data.value as { providers: Row[] }).providers
        : [],
);
const total = computed(() =>
  data.value &&
  typeof data.value === "object" &&
  typeof (data.value as { total?: unknown }).total === "number"
    ? (data.value as { total: number }).total
    : rows.value.length,
);
const summary = computed(() => {
  if (
    !["dashboard", "financial-overview"].includes(section.value) ||
    !data.value ||
    typeof data.value !== "object"
  )
    return [];
  const d = data.value as Record<string, unknown>;
  const values: Array<{ label: string; value: string }> = [];
  if (typeof d.customers === "number")
    values.push({ label: "บัญชีสมาชิก", value: String(d.customers) });
  for (const [key, label] of [
    ["orders", "Orders"],
    ["sales", "Sales"],
    ["wallets", "Wallets"],
    ["payments", "Payments"],
    ["refunds", "Refunds"],
    ["products", "Products"],
    ["providers", "Providers"],
    ["support_tickets", "Support"],
  ] as const) {
    const rowsForKey = d[key];
    if (Array.isArray(rowsForKey))
      values.push({
        label,
        value:
          rowsForKey
            .map((item) =>
              item && typeof item === "object"
                ? Object.entries(item as Record<string, unknown>)
                    .filter(([itemKey]) =>
                      [
                        "status",
                        "count",
                        "currency_code",
                        "gross_minor",
                        "balance_minor",
                        "available_minor",
                      ].includes(itemKey),
                    )
                    .map(([itemKey, value]) => `${itemKey}: ${String(value)}`)
                    .join(" · ")
                : String(item),
            )
            .join(" / ") || "ไม่มีรายการ",
      });
  }
  return values;
});
const healthDetails = computed(() =>
  section.value === "health" && data.value && typeof data.value === "object"
    ? (data.value as Record<string, unknown>)
    : undefined,
);
function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "เปิด" : "ปิด";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function selectProvider(event: Event) {
  const selected = (event.target as HTMLSelectElement).value;
  page.value = 1;
  return navigateTo({ path: route.path, query: { ...route.query, provider: selected } });
}
const errorMessage = computed(() =>
  error.value instanceof ApiRequestError && error.value.status === 403
    ? "บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้"
    : error.value instanceof ApiRequestError && error.value.status === 401
      ? "เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล"
      : "โหลดข้อมูลไม่ได้ กรุณาลองใหม่",
);
</script>
<template>
  <section class="admin-page" :data-v49-screen-id="screenIds[section]">
    <p class="breadcrumb">
      <NuxtLink to="/">หน้าแรก</NuxtLink> /
      <NuxtLink to="/admin/dashboard">ผู้ดูแล</NuxtLink> /
      {{ screen?.title ?? "ไม่พบหน้าผู้ดูแล" }}
    </p>
    <template v-if="screen">
      <div class="admin-heading">
        <div>
          <span class="eyebrow"
            >ADMIN · V49 · SCREEN #{{ screenIds[section] }}</span
          >
          <h1>{{ screen.title }}</h1>
          <p>{{ screen.description }}</p>
        </div>
        <NuxtLink class="button-secondary" to="/admin/dashboard"
          >ภาพรวม</NuxtLink
        >
      </div>
      <nav class="admin-nav" aria-label="เมนูผู้ดูแล">
        <NuxtLink
          v-for="[key, label] in adminLinks"
          :key="key"
          :to="`/admin/${key}`"
          :aria-current="section === key ? 'page' : undefined"
          >{{ label }}</NuxtLink
        >
      </nav>
      <div v-if="screen.blocked" class="state-panel empty-state">
        <strong>{{ screen.blocked }}</strong>
        <p>หน้านี้ไม่ถูกนับเป็น implementation complete จนกว่าจะมี API ที่รองรับ</p>
      </div>
      <p v-if="screen.note" class="admin-note">{{ screen.note }}</p>
      <div class="admin-tools">
        <label v-if="section.startsWith('provider-')" for="provider-select">Provider</label>
        <select v-if="section.startsWith('provider-')" id="provider-select" :value="provider" @change="selectProvider">
          <option value="rexzy">Rexzy</option><option value="ads4u">ADS4U</option><option value="byshop">BYShop</option>
        </select>
        <label v-if="screen.searchable" for="admin-search">ค้นหา</label
        ><input
          v-if="screen.searchable"
          id="admin-search"
          v-model="search"
          type="search"
          placeholder="ค้นหาจากข้อมูลจริง"
          @input="page = 1"
        /><button
          v-if="screen.endpoint"
          class="button-secondary"
          @click="refresh()"
        >
          โหลดใหม่
        </button>
      </div>
      <div
        v-if="screen.endpoint && status === 'pending'"
        class="state-panel"
        aria-live="polite"
      >
        กำลังโหลดข้อมูล…
      </div>
      <div
        v-if="screen.endpoint && status !== 'pending' && error"
        class="state-panel error-panel"
        role="alert"
      >
        <strong>{{ errorMessage }}</strong
        ><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
      </div>
      <div v-if="!error && summary.length" class="summary-grid">
        <article v-for="item in summary" :key="item.label">
          <h2>{{ item.label }}</h2>
          <p>{{ item.value }}</p>
        </article>
      </div>
      <dl v-if="!error && healthDetails" class="health-card">
        <template v-for="field in screen.fields" :key="field.key"
          ><dt>{{ field.label }}</dt>
          <dd>{{ display(healthDetails[field.key]) }}</dd></template
        >
      </dl>
      <div
        v-if="
          screen.endpoint &&
          status !== 'pending' &&
          !error &&
          !summary.length &&
          !healthDetails &&
          rows.length === 0
        "
        class="state-panel empty-state"
      >
        <strong>ยังไม่มีข้อมูล</strong>
        <p>รายการจริงจะปรากฏเมื่อ API ส่งข้อมูลที่ได้รับอนุญาต</p>
      </div>
      <div
        v-if="
          screen.endpoint && status !== 'pending' && !error && rows.length > 0
        "
        class="table-frame"
      >
        <table>
          <thead>
            <tr>
              <th v-for="field in screen.fields" :key="field.key">
                {{ field.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in rows"
              :key="String(row.id ?? row.code ?? index)"
            >
              <td v-for="field in screen.fields" :key="field.key">
                <NuxtLink
                  v-if="
                    section === 'orders' &&
                    field.key === 'order_number' &&
                    typeof row.id === 'string'
                  "
                  :to="`/admin/orders/${row.id}`"
                  >{{ display(row[field.key]) }}</NuxtLink
                ><NuxtLink
                  v-else-if="
                    ['catalog', 'games'].includes(section) &&
                    field.key === 'name' &&
                    typeof row.id === 'string'
                  "
                  :to="`/admin/catalog/${row.id}`"
                  >{{ display(row[field.key]) }}</NuxtLink
                ><template v-else>{{ display(row[field.key]) }}</template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav
        v-if="screen.endpoint && !summary.length && !healthDetails && !error"
        class="pagination"
        aria-label="แบ่งหน้า"
      >
        <button class="button-secondary" :disabled="page <= 1" @click="page--">
          ก่อนหน้า</button
        ><span>หน้า {{ page }} · {{ total }} รายการ</span
        ><button
          class="button-secondary"
          :disabled="rows.length < pageSize || page * pageSize >= total"
          @click="page++"
        >
          ถัดไป
        </button>
      </nav>
      <p class="admin-note">
        การดำเนินการเขียน การ sync provider และธุรกรรมการเงินไม่ทำจากหน้าสรุปนี้;
        การอ่านและสิทธิ์ถูกตรวจที่ Backend
      </p>
    </template>
    <div v-else class="state-panel">
      <h1>ไม่พบหน้าผู้ดูแล</h1>
      <NuxtLink to="/admin/dashboard">กลับภาพรวม</NuxtLink>
    </div>
  </section>
</template>
<style scoped>
.admin-page {
  max-width: 1240px;
  margin: auto;
}
.admin-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 20px 0;
}
.admin-heading h1 {
  margin: 4px 0;
  font-size: 27px;
}
.admin-heading p {
  margin: 0;
  color: var(--muted);
}
.admin-tools {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 18px 0;
}
.admin-tools label {
  font-size: 13px;
}
.admin-tools input {
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.table-frame {
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
th,
td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
th {
  font-size: 11px;
  color: var(--muted);
  background: var(--surface-soft);
}
td {
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  margin: 16px 0;
}
.admin-note {
  font-size: 12px;
  color: var(--muted);
}
.error-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
@media (max-width: 640px) {
  .admin-heading {
    align-items: flex-start;
  }
  .admin-heading h1 {
    font-size: 23px;
  }
  .admin-tools {
    flex-wrap: wrap;
  }
  .admin-tools input {
    flex-basis: 100%;
    order: 1;
  }
  .admin-heading > .button-secondary {
    white-space: nowrap;
  }
  td {
    max-width: 190px;
  }
}
.admin-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  overflow: visible;
  padding: 3px 0 9px;
  scrollbar-width: thin;
}
.admin-nav a {
  flex: 0 0 auto;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  color: var(--muted);
  background: var(--surface);
  font-size: 11px;
  text-decoration: none;
}
.admin-nav a[aria-current="page"] {
  color: #fff;
  background: var(--primary);
  border-color: var(--primary);
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.summary-grid article,
.health-card {
  margin: 0;
  padding: 15px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
}
.summary-grid h2 {
  margin: 0 0 8px;
  font-size: 14px;
}
.summary-grid p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.health-card {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 8px 14px;
}
.health-card dt {
  color: var(--muted);
}
.health-card dd {
  margin: 0;
}
@media (max-width: 640px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
  .health-card {
    grid-template-columns: 100px 1fr;
  }
}
</style>
