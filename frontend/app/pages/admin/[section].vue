<script setup lang="ts">
import AdminPricingDraft from "../../components/AdminPricingDraft.vue"
import AdminAffiliateProgramStatus from "~/components/AdminAffiliateProgramStatus.vue"
import AdminPackageStatus from "~/components/AdminPackageStatus.vue"
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from "@socialone/api-client";
import { orderStatuses } from "../../utils/order-history";
import { adminApiFieldKey } from "../../utils/admin-api-fields";
import { draftReadiness } from "../../utils/catalog-readiness";
import { asNuxtApiError } from "../../utils/nuxt-api-error";
import { listingReportReasonLabels, listingReportStatusLabels, listingStatusLabels } from "../../utils/marketplace-listing-status";

const formatCurrency = useCurrencyPrecision();

type Row = Record<string, unknown>;
type Screen = {
  title: string;
  description: string;
  endpoint?: string;
  blocked?: string;
  note?: string;
  searchable?: boolean;
  paginated?: boolean;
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
      { key: "user_id", label: "รหัสลูกค้า" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "สร้างเมื่อ" },
      { key: "total_minor", label: "ยอดหน่วยย่อย" },
      { key: "currency_code", label: "สกุลเงิน" },
    ],
  },
  catalog: {
    title: "จัดการแค็ตตาล็อก",
    description: "สินค้าและสถานะจาก Catalog API",
    endpoint: "v1/catalog/admin/products?readiness=true",
    searchable: true,
    fields: [
      { key: "name", label: "สินค้า" },
      { key: "product_type", label: "ประเภท" },
      { key: "status", label: "สถานะ" },
      { key: "readiness", label: "ความพร้อมเผยแพร่" },
      { key: "published_at", label: "เผยแพร่เมื่อ" },
    ],
  },
  games: {
    title: "จัดการเกม",
    description: "เกมจาก Game Admin API",
    endpoint: "v1/games/admin",
    searchable: true,
    fields: [
      { key: "name", label: "เกม" },
      { key: "game_code", label: "รหัสเกม" },
      { key: "region_policy", label: "นโยบายภูมิภาค" },
      { key: "status", label: "สถานะ" },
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
      { key: "retail_price", label: "ราคาขาย (หน่วยย่อย)" },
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
    searchable: true,
    fields: [
      { key: "title", label: "ประกาศ" },
      { key: "game_name", label: "เกม" },
      { key: "seller_id", label: "รหัสผู้ลงประกาศ" },
      { key: "status", label: "สถานะ" },
    ],
  },
  gear: {
    title: "จัดการสินค้าอุปกรณ์เกมมิ่ง",
    description: "สินค้าและสถานะจาก Marketplace API",
    endpoint: "v1/marketplace/admin/gear",
    fields: [
      { key: "name", label: "สินค้า" },
      { key: "category_names", label: "หมวดหมู่" },
      { key: "affiliate_program_names", label: "พันธมิตรที่เชื่อมโยง" },
      { key: "status", label: "สถานะ" },
    ],
  },
  memberships: {
    title: "จัดการสมาชิกดิจิทัล",
    description: "แพ็กเกจที่อยู่ใน catalog จริง",
    endpoint: "v1/digital/admin/membership/products",
    searchable: true,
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
    searchable: true,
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
    searchable: true,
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
      { key: "reason_code", label: "เหตุผล" },
      { key: "listing_id", label: "ประกาศ" },
      { key: "status", label: "สถานะ" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  "affiliate-report": {
    title: "รายงานพันธมิตร",
    description: "ยอดคลิกและ Conversion ที่ยืนยันแล้วของสินค้าอุปกรณ์เกมมิ่ง",
    endpoint: "v1/marketplace/admin/affiliate-report",
    fields: [
      { key: "product_name", label: "สินค้า" },
      { key: "clicks", label: "คลิก" },
      { key: "verified_conversions", label: "Conversion ที่ยืนยันแล้ว" },
    ],
  },
  partners: {
    title: "จัดการพันธมิตรและร้านค้า",
    description: "ร้านค้าและช่องทาง Affiliate ที่บันทึกไว้",
    endpoint: "v1/digital/admin/affiliate-programs",
    paginated: false,
    fields: [
      { key: "name", label: "ร้านค้า/โปรแกรม" },
      { key: "code", label: "รหัส" },
      { key: "network", label: "ช่องทาง" },
      { key: "status", label: "สถานะ" },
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
      { key: "fromMediaAssetVariantsAssetId", label: "รูปแบบไฟล์" },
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
    endpoint: "v1/reports/admin/audit",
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
    paginated: false,
    fields: [
      { key: "status", label: "สถานะ" },
      { key: "service", label: "บริการ" },
      { key: "timestamp", label: "เวลาตรวจ" },
    ],
  },
  "service-approval": {
    title: "ตรวจสอบและเผยแพร่บริการ",
    description: "ค้นหาบริการและตรวจผลการตรวจสอบก่อนพิจารณาเผยแพร่",
    endpoint: "v1/social/admin/services",
    searchable: true,
    fields: [
      { key: "name", label: "ชื่อบริการ" },
      { key: "compliance_review", label: "ผลตรวจ" },
      { key: "status", label: "สถานะ" },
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
      { key: "trust_level", label: "ระดับความน่าเชื่อถือ" },
    ],
  },
  "provider-sync": {
    title: "ประวัติการ Sync",
    description: "ประวัติที่บันทึกไว้; ไม่เรียก Provider",
    endpoint: "v1/admin/providers/rexzy/sync-runs",
    fields: [
      { key: "id", label: "รหัสงาน" },
      { key: "provider_account", label: "บัญชี Provider" },
      { key: "status", label: "ผลลัพธ์" },
      { key: "error_code", label: "รหัสข้อผิดพลาด" },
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
      { key: "external_variant", label: "รายการต้นทาง" },
      { key: "internal_variant", label: "รายการในแค็ตตาล็อก" },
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
      "ดูตัวอย่างราคา หรือยืนยันการเปิดและปิดใช้กฎราคาที่มีอยู่",
    endpoint: "v1/catalog/pricing-rules",
    fields: [
      { key: "pricing_scope", label: "ขอบเขต" },
      { key: "rule_type", label: "ประเภท" },
      { key: "pricing_value", label: "ค่ากฎราคา" },
      { key: "minimum_minor", label: "ราคาขั้นต่ำ (หน่วยย่อย)" },
      { key: "currency_code", label: "สกุลเงิน" },
      { key: "active", label: "สถานะ" },
    ],
  },
  users: {
    title: "จัดการสมาชิก",
    description: "ค้นหาบัญชีสมาชิกและตรวจสอบสถานะ",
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
      { key: "transaction_number", label: "เลขที่รายการบัญชี" },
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
      { key: "requested_by", label: "รหัสลูกค้า" },
      { key: "status", label: "สถานะ" },
      { key: "amount_minor", label: "ยอดหน่วยย่อย" },
      { key: "currency_code", label: "สกุลเงิน" },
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
    searchable: true,
    fields: [
      { key: "order_number", label: "คำสั่งซื้อ" },
      { key: "status", label: "สถานะ" },
      { key: "total_minor", label: "ยอดหน่วยย่อย" },
      { key: "created_at", label: "เวลา" },
    ],
  },
  support: {
    title: "คำร้องช่วยเหลือ",
    description: "ค้นหาคำร้องและเปิดบทสนทนา",
    endpoint: "v1/support/admin/tickets",
    searchable: true,
    fields: [
      { key: "id", label: "เลขคำร้อง" },
      { key: "subject", label: "หัวข้อ" },
      { key: "relatedAssigneeId", label: "ผู้รับผิดชอบ" },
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
    paginated: false,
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
type BalanceProvider = "rexzy" | "ads4u" | "byshop";
const balanceProviderNames = { rexzy: "Rexzy", ads4u: "ADS4U", byshop: "BYShop" } satisfies Record<BalanceProvider, string>;
const provider = computed<BalanceProvider>(() => {
  const value = String(route.query.provider ?? "rexzy");
  return value === "ads4u" || value === "byshop" ? value : "rexzy";
});
const screen = computed(() => screens[section.value]);
const responsiveTable = computed(() =>
  ['users', 'orders', 'audit', 'media', 'provider-sync', 'provider-balances', 'packages', 'service-approval', 'classifieds', 'listing-reports', 'gear', 'partners', 'product-feed', 'pricing', 'settings', 'ledger', 'refunds'].includes(section.value),
);
const namedTableRegion = computed(() => responsiveTable.value && section.value !== 'users');
const criteria = ref({ page: 1, search: "", orderStatus: "", mediaScanStatus: "", mediaRightsStatus: "", ticketStatus: "", packageStatus: "", listingStatus: "", listingReportStatus: "", auditOutcome: "", auditWindowEnd: Date.now() });
const page = computed({
  get: () => criteria.value.page,
  set: (page) => { criteria.value = { ...criteria.value, page }; },
});
const search = computed({
  get: () => criteria.value.search,
  set: (search) => { criteria.value = { ...criteria.value, search, page: 1 }; },
});
const orderStatus = computed({
  get: () => criteria.value.orderStatus,
  set: (orderStatus) => { criteria.value = { ...criteria.value, orderStatus, page: 1 }; },
});
const mediaScanStatus = computed({
  get: () => criteria.value.mediaScanStatus,
  set: (mediaScanStatus) => { criteria.value = { ...criteria.value, mediaScanStatus, page: 1 }; },
});
const mediaRightsStatus = computed({
  get: () => criteria.value.mediaRightsStatus,
  set: (mediaRightsStatus) => { criteria.value = { ...criteria.value, mediaRightsStatus, page: 1 }; },
});
const ticketStatus = computed({
  get: () => criteria.value.ticketStatus,
  set: (ticketStatus) => { criteria.value = { ...criteria.value, ticketStatus, page: 1 }; },
});
const packageStatuses = [
  { value: "active", label: "เปิดใช้งาน" },
  { value: "inactive", label: "ปิดใช้งาน" },
  { value: "retired", label: "เลิกใช้งาน" },
] as const;
const packageStatus = computed({
  get: () => criteria.value.packageStatus,
  set: (packageStatus) => { criteria.value = { ...criteria.value, packageStatus, page: 1 }; },
});
const listingStatus = computed({
  get: () => criteria.value.listingStatus,
  set: (listingStatus) => { criteria.value = { ...criteria.value, listingStatus, page: 1 }; },
});
const listingReportStatus = computed({
  get: () => criteria.value.listingReportStatus,
  set: (listingReportStatus) => { criteria.value = { ...criteria.value, listingReportStatus, page: 1 }; },
});
const auditOutcome = computed({
  get: () => criteria.value.auditOutcome,
  set: (auditOutcome) => { criteria.value = { ...criteria.value, auditOutcome, page: 1 }; },
});
const adminReady = ref(false);
onMounted(() => { adminReady.value = true; });
const pageSize = 25;
const endpoint = computed(() => {
  const base = screen.value?.endpoint?.replace("providers/rexzy/", `providers/${provider.value}/`);
  if (screen.value?.paginated === false) return base ?? "";
  if (section.value === "orders" && base) {
    const params = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize) });
    if (search.value.trim()) params.set("q", search.value.trim());
    if (orderStatus.value) params.set("status", orderStatus.value);
    return base + "?" + params.toString();
  }
  if (section.value === "media" && base) {
    const params = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize) });
    if (search.value.trim()) params.set("q", search.value.trim());
    if (mediaScanStatus.value) params.set("scanStatus", mediaScanStatus.value);
    if (mediaRightsStatus.value) params.set("rightsStatus", mediaRightsStatus.value);
    return base + "?" + params.toString();
  }
  if (section.value === "audit" && base) {
    const to = criteria.value.auditWindowEnd;
    const params = new URLSearchParams({
      from: new Date(to - 90 * 86400000).toISOString(),
      to: new Date(to).toISOString(),
      page: String(page.value),
      pageSize: String(pageSize),
    });
    if (search.value.trim()) params.set("q", search.value.trim());
    if (auditOutcome.value) params.set("status", auditOutcome.value);
    return `${base}?${params}`;
  }
  if ((section.value === "classifieds" || section.value === "listing-reports") && base) {
    const params = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize) });
    if (section.value === "classifieds" && search.value.trim()) params.set("q", search.value.trim());
    const status = section.value === "classifieds" ? listingStatus.value : listingReportStatus.value;
    if (status) params.set("status", status);
    return `${base}?${params}`;
  }
  return base
    ? `${base}${base.includes("?") ? "&" : "?"}page=${page.value}&pageSize=${pageSize}${screen.value?.searchable && search.value.trim() ? `&q=${encodeURIComponent(search.value.trim())}` : ""}${section.value === "support" && ticketStatus.value ? `&status=${ticketStatus.value}` : ""}${section.value === "packages" && packageStatus.value ? `&status=${encodeURIComponent(packageStatus.value)}` : ""}`
    : "";
});
const { $api } = useNuxtApp();
const { locale: catalogLocale } = useI18n();
const catalogPath = useLocalePath();
type BalanceHistoryResponse = { endpoint: string; history: unknown };
const { data: sourceData, status, error, refresh, clear: clearScreenData } = await useAsyncData<unknown>(
  () => `admin:${section.value}:${endpoint.value}`,
  async () => {
    const path = endpoint.value;
    if (!path) return [];
    const balanceHistory = section.value === "provider-balances";
    const response = await $api.getJson(path).catch(asNuxtApiError);
    return balanceHistory ? { endpoint: path, history: response } : response;
  },
  { server: false },
);
const balanceHistory = computed(() => {
  if (section.value !== "provider-balances") return undefined;
  const response = sourceData.value as BalanceHistoryResponse | undefined;
  if (response?.endpoint === endpoint.value) return response.history;
  return undefined;
});
const data = computed({
  get: () => section.value === "provider-balances" ? balanceHistory.value : sourceData.value,
  set: (value) => { sourceData.value = value; },
});
type BalanceReading = { amount: string; currency?: string };
type LiveBalanceState = { status: "pending" | "error" } | { status: "success"; reading: BalanceReading };
const liveBalance = ref<LiveBalanceState>();
const balanceButton = ref<HTMLButtonElement>();
const balanceNotice = ref<HTMLParagraphElement>();
const accessNotice = ref<HTMLDivElement>();
const selectingProvider = ref<symbol>();
let balanceRequest: AbortController | undefined;
const authorizedBalanceHistory = computed(() => {
  if (section.value !== "provider-balances" || !adminReady.value || selectingProvider.value ||
      status.value !== "success" || error.value) return undefined;
  const history = balanceHistory.value as { data?: unknown; live_read_enabled?: boolean } | undefined;
  return Array.isArray(history?.data) ? history : undefined;
});
const liveBalanceDisabled = computed(() => authorizedBalanceHistory.value?.live_read_enabled === false);
const canReadLiveBalance = computed(() => !!authorizedBalanceHistory.value && !liveBalanceDisabled.value);

function balanceAmount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value.length <= 128 && /^-?\d+(?:\.\d+)?$/u.test(value)) return value;
  return undefined;
}

function parseBalanceReading(response: unknown, selected: BalanceProvider): BalanceReading | undefined {
  if (!response || typeof response !== "object") return undefined;
  const { provider: resultProvider, data: result, data_written } = response as { provider?: unknown; data?: unknown; data_written?: unknown };
  if (resultProvider !== selected || data_written !== false || !result || typeof result !== "object") return undefined;
  const { money, balance, currency } = result as Record<string, unknown>;
  const amount = balanceAmount(selected === "byshop" ? money : balance);
  if (amount === undefined) return undefined;
  if (selected === "byshop") return { amount };
  if (typeof currency === "string" && /^[A-Za-z]{3}$/u.test(currency)) return { amount, currency: currency.toUpperCase() };
  return undefined;
}

function clearLiveBalance() {
  balanceRequest?.abort();
  balanceRequest = undefined;
  liveBalance.value = undefined;
}

watch([section, endpoint, status, error], clearLiveBalance, { flush: "sync" });
onBeforeUnmount(clearLiveBalance);

async function checkLiveBalance() {
  if (!canReadLiveBalance.value || balanceRequest) return;
  const selected = provider.value;
  const path = endpoint.value;
  const controller = new AbortController();
  const trigger = balanceButton.value;
  let accessDenied = false;
  balanceRequest = controller;
  liveBalance.value = { status: "pending" };
  const isCurrent = () => balanceRequest === controller && canReadLiveBalance.value && endpoint.value === path;

  try {
    const response = await $api.getJson(`v1/admin/providers/${selected}/live-balance`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!isCurrent()) return;
    const reading = parseBalanceReading(response, selected);
    liveBalance.value = reading ? { status: "success", reading } : { status: "error" };
  } catch (cause) {
    if (!isCurrent()) return;
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      accessDenied = true;
      clearScreenData();
      error.value = createError({ statusCode: cause.status });
    } else {
      liveBalance.value = { status: "error" };
    }
  } finally {
    if (balanceRequest === controller) balanceRequest = undefined;
  }

  await nextTick();
  if (endpoint.value !== path || section.value !== "provider-balances") return;
  if (document.activeElement === trigger || document.activeElement === document.body) {
    (accessDenied ? accessNotice.value : balanceNotice.value)?.focus();
  }
}

const screenHeading = ref<HTMLHeadingElement>();
const retryButton = ref<HTMLButtonElement>();
const settingsDenied = computed(() => section.value === "settings" && [401, 403].includes(error.value?.statusCode ?? 0));
watch(settingsDenied, async (denied) => {
  if (!denied || !import.meta.client) return;
  const restoreFocus = document.activeElement?.closest(".settings-editor");
  const accessError = error.value;
  clearScreenData();
  error.value = accessError;
  await nextTick();
  if (restoreFocus && settingsDenied.value && document.activeElement === document.body) accessNotice.value?.focus();
});
function reloadScreen() {
  if (section.value === 'listing-reports') resetReportDecision();
  if (section.value === 'pricing') return reloadPricingRules();
  if (section.value === "audit") {
    const previous = endpoint.value;
    criteria.value = { ...criteria.value, auditWindowEnd: Date.now(), page: 1 };
    if (endpoint.value !== previous) return;
  }
  return refresh();
}
async function reloadSettings() {
  if (section.value !== "settings") return false;
  await refresh();
  if (settingsDenied.value) {
    await nextTick();
    if (settingsDenied.value && document.activeElement === document.body) accessNotice.value?.focus();
  }
  return section.value === "settings" && status.value === "success" && !error.value;
}
async function retryScreen() {
  const restoreFocus = document.activeElement === retryButton.value;
  const request = reloadScreen();
  if (!request) return;
  await request;
  await nextTick();
  if (restoreFocus && document.activeElement === document.body) {
    (retryButton.value ?? screenHeading.value)?.focus();
  }
}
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
type ActiveListingReportStatus = 'open' | 'reviewing';
type ListingReportDecision = 'reviewing' | 'actioned' | 'dismissed';
const reportDecisionOptions: ListingReportDecision[] = ['reviewing', 'actioned', 'dismissed'];
const reportDecision = ref<{ id: string; reason: string; current: ActiveListingReportStatus; updatedAt: string; selection: ListingReportDecision | '' }>();
const reportDecisionBusy = ref(false);
const reportDecisionError = ref('');
const reportDecisionRecovery = ref<'unchecked' | 'changed'>();
const reportDecisionFeedback = ref<{ message: string; error?: boolean }>();
const reportDecisionAccessDenied = ref(false);
const reportDecisionPicker = ref<HTMLSelectElement>();
const reportDecisionConfirm = ref<HTMLButtonElement>();
const reportDecisionNotice = ref<HTMLParagraphElement>();
const reportDecisionErrorNotice = ref<HTMLParagraphElement>();
const reportDecisionCheck = ref<HTMLButtonElement>();
const listingReportFilter = ref<HTMLSelectElement>();
let reportDecisionTrigger: HTMLButtonElement | undefined;

function editableListingReport(row: Row) {
  return typeof row.id === 'string' && typeof row.updated_at === 'string' &&
    (row.status === 'open' || row.status === 'reviewing');
}

function openReportDecision(row: Row, event: MouseEvent) {
  const { id, status, updated_at, reason_code } = row;
  if (reportDecisionBusy.value || typeof id !== 'string' || typeof updated_at !== 'string' ||
    (status !== 'open' && status !== 'reviewing')) return;
  reportDecisionTrigger = event.currentTarget as HTMLButtonElement;
  resetReportDecision();
  reportDecision.value = { id, reason: listingReportReasonLabels[String(reason_code)] ?? display(reason_code), current: status, updatedAt: updated_at, selection: '' };
  void nextTick(() => reportDecisionPicker.value?.focus());
}

function resetReportDecision() {
  reportDecision.value = undefined;
  reportDecisionError.value = '';
  reportDecisionRecovery.value = undefined;
  reportDecisionFeedback.value = undefined;
  reportDecisionAccessDenied.value = false;
}

async function cancelReportDecision() {
  if (reportDecisionBusy.value) return;
  resetReportDecision();
  await nextTick();
  (reportDecisionTrigger?.isConnected ? reportDecisionTrigger : listingReportFilter.value)?.focus();
}

function reportDecisionPath(id: string) {
  return `v1/marketplace/admin/listing-reports/${encodeURIComponent(id)}`;
}

function denyReportDecision(statusCode: 401 | 403) {
  resetReportDecision();
  reportDecisionAccessDenied.value = true;
  data.value = null;
  reportDecisionFeedback.value = { error: true, message: statusCode === 401 ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'บัญชีนี้ไม่มีสิทธิ์พิจารณารายงาน' };
}

function markReportDecisionUnknown() {
  reportDecisionRecovery.value = 'unchecked';
  reportDecisionError.value = 'ยังยืนยันผลการบันทึกไม่ได้ กรุณาตรวจสอบสถานะล่าสุดก่อนส่งอีกครั้ง';
}

async function finishReportRequest(listEndpoint: string, submittedFrom: Element | null) {
  reportDecisionBusy.value = false;
  await nextTick();
  if (endpoint.value !== listEndpoint || (document.activeElement !== document.body && document.activeElement !== submittedFrom)) return;
  const recoveryFocus = reportDecisionRecovery.value === 'unchecked' ? reportDecisionCheck.value : reportDecisionErrorNotice.value;
  (reportDecisionNotice.value ?? (reportDecisionRecovery.value ? recoveryFocus : reportDecisionConfirm.value))?.focus();
}

async function checkReportDecision() {
  const draft = reportDecision.value;
  if (!draft || reportDecisionRecovery.value !== 'unchecked' || reportDecisionBusy.value) return;
  const listEndpoint = endpoint.value;
  const submittedFrom = document.activeElement;
  reportDecisionBusy.value = true;
  try {
    const latest = await $api.getJson<{ id: string; status: string; updated_at: string }>(reportDecisionPath(draft.id), { cache: 'no-store' });
    if (reportDecision.value !== draft) return;
    const statusLabel = latest && listingReportStatusLabels[latest.status];
    if (latest?.id !== draft.id || !statusLabel || !Number.isFinite(Date.parse(latest.updated_at))) {
      reportDecisionError.value = 'ตรวจสอบสถานะล่าสุดไม่ได้ กรุณาลองตรวจสอบอีกครั้ง';
    } else if (latest.status === draft.current && latest.updated_at === draft.updatedAt) {
      reportDecisionRecovery.value = undefined;
      reportDecisionError.value = 'สถานะรายงานยังเหมือนเดิม สามารถยืนยันผลอีกครั้งได้';
    } else {
      reportDecisionRecovery.value = 'changed';
      reportDecisionError.value = `สถานะล่าสุด: ${statusLabel} ยังยืนยันไม่ได้ว่าการส่งครั้งก่อนสำเร็จ`;
      await refresh();
    }
  } catch (cause) {
    if (reportDecision.value !== draft) return;
    const statusCode = cause instanceof ApiRequestError ? cause.status : undefined;
    if (statusCode === 401 || statusCode === 403) {
      denyReportDecision(statusCode);
    } else if (statusCode === 404) {
      reportDecisionRecovery.value = 'changed';
      reportDecisionError.value = 'ไม่พบรายงานล่าสุด ยังยืนยันไม่ได้ว่าการส่งครั้งก่อนสำเร็จ';
      await refresh();
    } else {
      reportDecisionError.value = 'ตรวจสอบสถานะล่าสุดไม่ได้ กรุณาลองตรวจสอบอีกครั้ง';
    }
  } finally {
    await finishReportRequest(listEndpoint, submittedFrom);
  }
}

async function saveReportDecision() {
  const draft = reportDecision.value;
  if (!draft?.selection || reportDecisionBusy.value || reportDecisionRecovery.value) return;
  const selection = draft.selection;
  const listEndpoint = endpoint.value;
  const submittedFrom = document.activeElement;
  reportDecisionBusy.value = true;
  reportDecisionError.value = '';
  try {
    const updated = await $api.patchJson<
      { status: ListingReportDecision; expected_status: ActiveListingReportStatus; expected_updated_at: string },
      { id: string; status: ListingReportDecision }
    >(
      reportDecisionPath(draft.id),
      { status: selection, expected_status: draft.current, expected_updated_at: draft.updatedAt },
    );
    if (reportDecision.value !== draft) return;
    if (updated?.id !== draft.id || updated.status !== selection) {
      markReportDecisionUnknown();
      return;
    }
    reportDecision.value = undefined;
    reportDecisionFeedback.value = { message: 'บันทึกผลพิจารณาแล้ว' };
    await refresh();
  } catch (cause) {
    if (reportDecision.value !== draft) return;
    const statusCode = cause instanceof ApiRequestError ? cause.status : undefined;
    if (statusCode === 401 || statusCode === 403) {
      denyReportDecision(statusCode);
    } else if (statusCode === 409 || statusCode === 404) {
      reportDecision.value = undefined;
      reportDecisionFeedback.value = { error: true, message: 'รายงานเปลี่ยนแปลงแล้ว กรุณาตรวจสอบสถานะล่าสุด' };
      await refresh();
    } else if (statusCode === undefined || statusCode >= 500) {
      markReportDecisionUnknown();
    } else {
      reportDecisionError.value = 'บันทึกผลพิจารณาไม่สำเร็จ กรุณาลองอีกครั้ง';
    }
  } finally {
    await finishReportRequest(listEndpoint, submittedFrom);
  }
}

watch(endpoint, resetReportDecision, { flush: 'sync' });

type PartnerStatus = 'inactive' | 'active' | 'suspended';
type PartnerProgram = { id: string; name: string; status: PartnerStatus; version: string };
const partnerEditor = ref<PartnerProgram | null>(null);
const partnerDenied = ref(false);
const partnerNotice = ref('');
let partnerTrigger: HTMLButtonElement | null = null;
const partnerReady = computed(() => section.value === 'partners' && adminReady.value && status.value === 'success' && !error.value && !partnerDenied.value);
function editablePartner(row: Row): row is Row & PartnerProgram {
  return typeof row.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id)
    && typeof row.name === 'string' && typeof row.version === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(row.version)
    && ['inactive', 'active', 'suspended'].includes(String(row.status));
}
function openPartner(row: Row, event: MouseEvent) {
  if (!partnerReady.value || partnerEditor.value || !editablePartner(row)) return;
  partnerTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
  partnerEditor.value = { id: row.id, name: row.name, status: row.status, version: row.version };
  partnerNotice.value = '';
}
async function closePartner() {
  partnerEditor.value = null;
  await nextTick();
  partnerTrigger?.focus();
  partnerTrigger = null;
}
async function changedPartner() {
  partnerEditor.value = null;
  partnerNotice.value = 'ตรวจสอบสถานะล่าสุดแล้ว';
  await refresh();
  await nextTick();
  screenHeading.value?.focus();
  partnerTrigger = null;
}
async function conflictPartner(unconfirmed = false) {
  partnerEditor.value = null;
  partnerNotice.value = unconfirmed ? 'ยังยืนยันการเปลี่ยนสถานะไม่ได้ กรุณาตรวจสอบรายการล่าสุด' : 'ข้อมูลเปลี่ยนแปลงแล้ว กรุณาตรวจสอบสถานะล่าสุด';
  await refresh();
  await nextTick();
  screenHeading.value?.focus();
  partnerTrigger = null;
}
async function deniedPartner() {
  partnerDenied.value = true;
  partnerEditor.value = null;
  partnerNotice.value = 'บัญชีนี้ไม่มีสิทธิ์เปลี่ยนสถานะพันธมิตร';
  await refresh();
  await nextTick();
  screenHeading.value?.focus();
  partnerTrigger = null;
}
watch(section, () => {
  partnerEditor.value = null; partnerDenied.value = false; partnerNotice.value = ''; partnerTrigger = null;
});
type PackageState = 'active' | 'inactive';
type PackageVariant = { id: string; product_id: string; product_version: number; name: string; status: PackageState };
const packageEditor = ref<PackageVariant | null>(null);
const packageDenied = ref(false);
const packageNotice = ref('');
let packageTrigger: HTMLButtonElement | null = null;
const packageReady = computed(() => section.value === 'packages' && adminReady.value && status.value === 'success' && !error.value && !packageDenied.value);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function packageVersion(row: Row): number | undefined {
  const product = row.relatedProductId;
  if (!product || typeof product !== 'object' || Array.isArray(product)) return undefined;
  const version = (product as Row).row_version;
  return typeof version === 'number' && Number.isSafeInteger(version) && version >= 1 && version <= 2147483646 ? version : undefined;
}
function editablePackage(row: Row): row is Row & { id: string; product_id: string; name: string; status: PackageState } {
  return typeof row.id === 'string' && uuidPattern.test(row.id) && typeof row.product_id === 'string' && uuidPattern.test(row.product_id)
    && typeof row.name === 'string' && packageVersion(row) !== undefined && (row.status === 'active' || row.status === 'inactive');
}
function openPackage(row: Row, event: MouseEvent) {
  if (!packageReady.value || packageEditor.value || !editablePackage(row)) return;
  packageTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
  const version = packageVersion(row);
  if (version === undefined) return;
  packageEditor.value = { id: row.id, product_id: row.product_id, product_version: version, name: row.name, status: row.status };
  packageNotice.value = '';
}
async function closePackage() {
  packageEditor.value = null;
  await nextTick()
  packageTrigger?.focus()
  packageTrigger = null
}
async function changedPackage(denied = false) {
  packageEditor.value = null
  if (denied) packageDenied.value = true
  packageNotice.value = denied ? 'บัญชีนี้ไม่มีสิทธิ์เปลี่ยนสถานะแพ็กเกจ' : 'อ่านสถานะแพ็กเกจล่าสุดแล้ว'
  await refresh()
  await nextTick()
  screenHeading.value?.focus()
  packageTrigger = null
}
async function unconfirmedPackage() {
  await changedPackage()
  packageNotice.value = 'ยังยืนยันการเปลี่ยนสถานะไม่ได้ กรุณาตรวจสอบรายการล่าสุดก่อนลองอีกครั้ง'
}
async function conflictPackage() {
  await changedPackage()
  packageNotice.value = 'ข้อมูลเปลี่ยนแปลงแล้ว กรุณาตรวจสอบสถานะล่าสุด'
}
watch(section, () => {
  packageEditor.value = null; packageDenied.value = false; packageNotice.value = ''; packageTrigger = null
});
type MemberStatus = "active" | "suspended";
const canUpdateStatus = computed(() => section.value === "users" &&
  Boolean((data.value as { canUpdateStatus?: boolean } | null)?.canUpdateStatus));
const memberEdit = ref<{ id: string; label: string; current: string; status: MemberStatus | ""; reason: string } | null>(null);
const statusPicker = ref<HTMLSelectElement | null>(null);
const editBusy = ref(false);
const editError = ref("");
const editNotice = ref("");
let editTrigger: HTMLButtonElement | null = null;
const statusOptions: Array<{ value: MemberStatus; label: string }> = [
  { value: "active", label: "เปิดใช้งาน" },
  { value: "suspended", label: "ระงับชั่วคราว" },
];
function editableMember(row: Row) {
  return Boolean(row.email_verified_at) && (row.status === "active" || row.status === "suspended");
}
function editMember(row: Row, event: MouseEvent) {
  if (!canUpdateStatus.value || !editableMember(row) || typeof row.id !== "string" || editBusy.value) return;
  editTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
  memberEdit.value = { id: row.id, label: display(row.username_normalized || row.email_normalized), current: String(row.status), status: "", reason: "" };
  editError.value = "";
  editNotice.value = "";
  void nextTick(() => statusPicker.value?.focus());
}
function closeMemberEdit() {
  memberEdit.value = null;
  editError.value = "";
  editTrigger?.focus();
  editTrigger = null;
}
watch(section, () => { closeMemberEdit(); editNotice.value = ""; });
async function saveMemberStatus() {
  const draft = memberEdit.value;
  if (!canUpdateStatus.value || !draft?.status || draft.status === draft.current || editBusy.value) return;
  const reason = draft.reason.trim();
  if (reason.length < 3) {
    editError.value = "ระบุเหตุผลอย่างน้อย 3 ตัวอักษร";
    return;
  }
  editBusy.value = true;
  editError.value = "";
  try {
    await $api.patchJson(`v1/admin/users/${encodeURIComponent(draft.id)}/status`, { status: draft.status, reason });
    if (memberEdit.value === draft) {
      closeMemberEdit();
      editNotice.value = "บันทึกสถานะสมาชิกแล้ว";
      await refresh();
    }
  } catch (cause) {
    if (memberEdit.value === draft) {
      editError.value = cause instanceof ApiRequestError && cause.status === 403
        ? "คุณไม่มีสิทธิ์เปลี่ยนสถานะบัญชีนี้"
        : "บันทึกสถานะไม่สำเร็จ ลองอีกครั้ง";
    }
  } finally {
    editBusy.value = false;
  }
}
const total = computed(() =>
  data.value &&
  typeof data.value === "object" &&
  typeof (data.value as { total?: unknown }).total === "number"
    ? (data.value as { total: number }).total
    : rows.value.length,
);
const metricIcons = [
  'M6 4h12v17H6z M9 4V2h6v2 M9 10h6 M9 14h6 M9 18h4',
  'M3 5h17v15H3z M20 10h-6v6h6 M16 13h1',
  'M7 7h10c3 0 4 3 5 9 0 4-3 4-6 0H8c-3 4-6 4-6 0 1-6 2-9 5-9z M7 10v5 M4.5 12.5h5 M16 11h1 M18 14h1',
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9 9a3 3 0 0 1 6 0c0 2-3 3-3 5 M12 17h.01',
  'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z',
];
const metricNotes = ['รายการในระบบ', 'เฉพาะยอดที่บันทึก', 'รายการที่เผยแพร่', 'คำร้องทั้งหมด', 'รายการผู้ให้บริการ', 'บัญชีลูกค้า'];
const dashboardMetricLabels = ['คำสั่งซื้อ', 'ยอดขาย', 'สินค้าที่เผยแพร่', 'คำร้องลูกค้า', 'ผู้ให้บริการ', 'บัญชีสมาชิก'];
const recordPanelSections = ['orders', 'users', 'roles', 'providers', 'provider-sync', 'games', 'packages', 'social', 'classifieds', 'gear', 'memberships', 'mobile', 'prepaid', 'partners', 'product-feed', 'ledger', 'refunds', 'promotions', 'notifications', 'support', 'audit'];
const recordsPanel = computed(() => recordPanelSections.includes(section.value));
const dashboardBreakdown = computed(() => {
  if (section.value !== 'dashboard' || status.value !== 'success' || error.value || !data.value || typeof data.value !== 'object') return { orders: [], providers: [] };
  const d = data.value as Record<string, unknown>;
  const records = (key: string): Record<string, unknown>[] => Array.isArray(d[key])
    ? (d[key] as unknown[]).filter((row): row is Record<string, unknown> => !!row && typeof row === 'object') : [];
  const orderRows = records('orders').filter(row => typeof row.status === 'string' && typeof row.count === 'number');
  const maximum = Math.max(1, orderRows.reduce((sum, row) => sum + Number(row.count), 0));
  return {
    orders: orderRows.map(row => ({ label: orderStatuses[String(row.status) as keyof typeof orderStatuses] || String(row.status), count: Number(row.count), width: Math.max(0, Number(row.count) / maximum * 100) })),
    providers: records('providers').filter(row => typeof row.status === 'string' && typeof row.count === 'number'),
  };
});
const dashboardOrderRows = computed(() => dashboardBreakdown.value.orders.length
  ? dashboardBreakdown.value.orders
  : ['processing', 'completed', 'failed', 'refunded'].map(status => ({
    label: orderStatuses[status] ?? status, count: null, width: 0,
  })));
const dashboardMetrics = computed(() => {
  if (section.value !== 'dashboard') return [];
  if (status.value !== 'success' || error.value || !data.value || typeof data.value !== 'object') {
    return dashboardMetricLabels.map(label => ({ label, value: '—' }));
  }
  const d = data.value as Record<string, unknown>;
  const records = (key: string): Record<string, unknown>[] => Array.isArray(d[key])
    ? (d[key] as unknown[]).filter((row): row is Record<string, unknown> => !!row && typeof row === 'object') : [];
  const count = (key: string) => records(key).reduce((sum, row) => sum + (typeof row.count === 'number' ? row.count : 0), 0);
  const sales = records('sales').flatMap(row => {
    if (typeof row.currency_code !== 'string' || typeof row.gross_minor !== 'string' || !/^\d+$/.test(row.gross_minor)) return [];
    return [moneyMinor(row.gross_minor, row.currency_code)];
  });
  const published = records('products').filter(row => row.status === 'published').reduce((sum, row) => sum + (typeof row.count === 'number' ? row.count : 0), 0);
  return [
    { label: 'คำสั่งซื้อ', value: Array.isArray(d.orders) ? String(count('orders')) : '—' },
    { label: 'ยอดขาย', value: sales.join(' · ') || '—' },
    { label: 'สินค้าที่เผยแพร่', value: Array.isArray(d.products) ? String(published) : '—' },
    { label: 'คำร้องลูกค้า', value: Array.isArray(d.support_tickets) ? String(count('support_tickets')) : '—' },
    { label: 'ผู้ให้บริการ', value: Array.isArray(d.providers) ? String(count('providers')) : '—' },
    { label: 'บัญชีสมาชิก', value: typeof d.customers === 'number' ? String(d.customers) : '—' },
  ];
});
const overviewReady = computed(() => status.value === 'success' && !error.value && !!data.value && typeof data.value === 'object');
function recordList(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((row): row is Row => !!row && typeof row === 'object') : [];
}
function moneyMinor(value: unknown, currency: unknown) {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return '—';
  return formatCurrency(value, currency, 'en-US');
}
const financialView = computed(() => {
  const d: Row = overviewReady.value ? data.value as Row : {};
  const sales = recordList(d.sales).map(row => moneyMinor(row.gross_minor, row.currency_code));
  const count = (value: unknown) => Array.isArray(value) ? String(recordList(value).reduce((sum, row) => sum + (typeof row.count === 'number' ? row.count : 0), 0)) : '—';
  return { metrics: [
    { label: 'ยอดขาย', value: sales.join(' · ') || (Array.isArray(d.sales) ? 'ไม่มีรายการ' : '—'), note: 'คำสั่งซื้อที่สำเร็จหรือคืนเงิน' },
    { label: 'รายการคืนเงิน', value: count(d.refunds), note: 'จำนวนรายการที่บันทึก' },
    { label: 'ธุรกรรมชำระเงิน', value: count(d.payments), note: 'จำนวนรายการที่บันทึก' },
  ], sales: recordList(d.sales), payments: recordList(d.payments), refunds: recordList(d.refunds), wallets: recordList(d.wallets) };
});
const pricingFields = computed(() => (screen.value?.fields ?? []).filter(field => !['pricing_scope', 'active'].includes(field.key)));
const reportView = computed(() => {
  if (section.value !== 'reports' || !overviewReady.value) return [];
  const amounts = new Map<string, bigint>();
  for (const row of rows.value) {
    if (typeof row.currency_code !== 'string' || typeof row.total_minor !== 'string' || !/^\d+$/.test(row.total_minor)) continue;
    amounts.set(row.currency_code, (amounts.get(row.currency_code) ?? BigInt(0)) + BigInt(row.total_minor));
  }
  return [
    { label: 'ยอดคำสั่งซื้อในหน้านี้', value: [...amounts].map(([currency, amount]) => moneyMinor(String(amount), currency)).join(' · ') || '—' },
    { label: 'คำสั่งซื้อในระบบ', value: String(total.value) },
    { label: 'รายการในหน้านี้', value: String(rows.value.length) },
  ];
});
const summary = computed(() => {
  if (
    !["dashboard"].includes(section.value) ||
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
                        "orders",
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
function mediaVariantSummary(value: unknown): string | undefined {
  if (!Array.isArray(value)) return undefined;
  const summaries = value.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    const dimensions = typeof row.width === "number" && typeof row.height === "number"
      ? String(row.width) + " × " + String(row.height) : undefined;
    const parts = [row.variant_key, row.mime_type, row.byte_size, dimensions]
      .filter((part): part is string => typeof part === "string" && part.length > 0);
    return parts.length ? [parts.join(" · ")] : [];
  });
  return summaries.length ? summaries.join(" / ") : undefined;
}
function rowValue(row: Row, key: string) {
  if (section.value === "games" && (key === "game_code" || key === "region_policy")) {
    const value = (row.fromGameGameDetailsProductId as Row | null | undefined)?.[key];
    if (key === "region_policy") {
      const labels: Record<string, string> = { global: "ทั่วโลก", region_locked: "จำกัดภูมิภาค", unspecified: "ยังไม่ระบุ" };
      return typeof value === "string" ? labels[value] ?? value : undefined;
    }
    return value;
  }
  if (section.value === "orders" && key === "status") return orderStatuses[String(row.status)] ?? row.status;
  if (section.value === "media" && key === "fromMediaAssetVariantsAssetId") return mediaVariantSummary(row[key]);
  if (section.value === "gear" && (key === "category_names" || key === "affiliate_program_names")) {
    const names = row[key];
    return Array.isArray(names) ? names.join(" · ") : undefined;
  }
  if (section.value === "service-approval" && key === "compliance_review") {
    const details = row.fromSocialServiceDetailsProductId as Row | null | undefined;
    switch (details?.compliance_review) {
      case "pending": return "รอตรวจสอบ";
      case "approved": return "ผ่านการตรวจสอบ";
      case "rejected": return "ไม่ผ่านการตรวจสอบ";
      default: return undefined;
    }
  }
  if (section.value === "packages") {
    if (key === "relatedProductId") return (row.relatedProductId as Row | undefined)?.name;
    if (key === "retail_price") {
      const price = (row.fromCatalogPricesVariantId as Row[] | undefined)?.[0];
      return typeof price?.retail_minor === "string" && typeof price.currency_code === "string"
        ? `${price.retail_minor} ${price.currency_code}`
        : undefined;
    }
    if (key === "status") return packageStatuses.find((status) => status.value === row.status)?.label ?? row.status;
  }
  if (section.value === "pricing") {
    if (key === "pricing_scope") {
      if (typeof row.market_id === "string") return `ตลาด · ${row.market_id}`;
      if (typeof row.product_id === "string") return `สินค้า · ${row.product_id}`;
      if (typeof row.variant_id === "string") return `ตัวเลือกสินค้า · ${row.variant_id}`;
    }
    if (key === "rule_type") {
      if (row.rule_type === "markup_rate") return "บวกตามเปอร์เซ็นต์";
      if (row.rule_type === "markup_fixed") return "บวกจำนวนคงที่";
      if (row.rule_type === "fixed_price") return "ราคาคงที่";
    }
    if (key === "pricing_value") {
      if (row.rule_type === "markup_rate" && typeof row.rate === "string") return `${row.rate}%`;
      if ((row.rule_type === "markup_fixed" || row.rule_type === "fixed_price") && typeof row.fixed_minor === "string") return `${row.fixed_minor} หน่วยย่อย`;
    }
  }
  if (key === "provider_account") {
    const account = row.relatedProviderAccountId as Row | undefined;
    return [account?.account_code, account?.environment].filter(Boolean).join(" · ");
  }
  if (key === "external_variant") {
    const variant = row.relatedProviderVariantId as Row | undefined;
    const product = variant?.relatedProviderProductId as Row | undefined;
    return [product?.external_product_id, variant?.external_variant_id, variant?.name].filter(Boolean).join(" · ");
  }
  if (key === "internal_variant") {
    const variant = row.relatedInternalVariantId as Row | undefined;
    const product = variant?.relatedProductId as Row | undefined;
    return [variant?.name, product?.status].filter(Boolean).join(" · ");
  }
  return row[key];
}
type PricingPreviewDraft = {
  id: string;
  scope: string;
  currency: string;
  baseMinor: string;
  retailMinor: string | null;
  busy: boolean;
  invalid: boolean;
  error: string;
};
const pricingPreview = ref<PricingPreviewDraft | null>(null);
const pricingPreviewInput = ref<HTMLInputElement | null>(null);
let pricingPreviewTrigger: HTMLButtonElement | null = null;
function openPricingPreview(row: Row, event: MouseEvent) {
  if (section.value !== "pricing" || pricingStatus.value || row.active !== true || typeof row.id !== "string") return;
  pricingPreviewTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
  pricingPreview.value = {
    id: row.id, scope: display(rowValue(row, "pricing_scope")), currency: display(row.currency_code),
    baseMinor: "", retailMinor: null, busy: false, invalid: false, error: "",
  };
  void nextTick(() => pricingPreviewInput.value?.focus());
}
function closePricingPreview(restoreFocus = true) {
  pricingPreview.value = null;
  if (restoreFocus) pricingPreviewTrigger?.focus();
  pricingPreviewTrigger = null;
}
async function denyPricingAccess(statusCode: 401 | 403) {
  const restoreFocus = pricingPreviewInput.value?.form?.contains(document.activeElement) || pricingStatusForm.value?.contains(document.activeElement);
  closePricingPreview(false);
  clearPricingStatus();
  clearScreenData();
  error.value = createError({ statusCode });
  await nextTick();
  if (restoreFocus && section.value === "pricing" && error.value?.statusCode === statusCode && document.activeElement === document.body) {
    accessNotice.value?.focus();
  }
}
async function reloadPricingRules() {
  if (pricingStatusMutationBusy.value) return;
  const path = endpoint.value;
  await refresh();
  if (section.value !== "pricing" || endpoint.value !== path) return;
  const statusCode = error.value?.statusCode;
  if (statusCode === 401 || statusCode === 403) await denyPricingAccess(statusCode);
}
function clearPricingPreviewFeedback() {
  const draft = pricingPreview.value;
  if (!draft) return;
  draft.error = "";
  draft.invalid = false;
  draft.retailMinor = null;
}
async function calculatePricingPreview() {
  const draft = pricingPreview.value;
  if (!draft || draft.busy) return;
  clearPricingPreviewFeedback();
  if (!/^\d{1,18}$/u.test(draft.baseMinor)) {
    draft.invalid = true;
    draft.error = "กรอกต้นทุนเป็นตัวเลข 1–18 หลัก";
    pricingPreviewInput.value?.focus();
    return;
  }
  draft.busy = true;
  try {
    const result = await $api.postJson<{ base_minor: string }, { retail_minor: string }>(
      `v1/catalog/pricing-rules/${encodeURIComponent(draft.id)}/preview`, { base_minor: draft.baseMinor },
    );
    if (typeof result?.retail_minor !== "string" || !/^\d{1,32}$/u.test(result.retail_minor)) {
      throw new Error("Invalid pricing preview");
    }
    if (pricingPreview.value === draft) draft.retailMinor = result.retail_minor;
  } catch (cause) {
    if (pricingPreview.value !== draft) return;
    const statusCode = cause instanceof ApiRequestError ? cause.status : undefined;
    if (statusCode === 401 || statusCode === 403) {
      await denyPricingAccess(statusCode);
      return;
    }
    draft.error = statusCode === 404 ? "ไม่พบกฎราคาที่เปิดใช้งาน" : "คำนวณราคาตัวอย่างไม่สำเร็จ";
  } finally {
    if (pricingPreview.value === draft) draft.busy = false;
  }
}
watch([section, page], () => closePricingPreview(false));

type PricingStatusDraft = {
  id: string;
  active: boolean;
  scope: string;
  path: string;
  step: "confirm" | "saving" | "uncertain" | "checking";
  message?: string;
};
type PricingRulePage = { data: Row[]; page: number; pageSize: number; total: number };
const pricingStatusAttempts = ref(new Map<string, PricingStatusAttempt>());
const pricingStatusApp = useNuxtApp();
const pricingStatus = ref<PricingStatusDraft>();
const pricingStatusForm = ref<HTMLFormElement>();
const pricingStatusCancel = ref<HTMLButtonElement>();
const pricingStatusCheck = ref<HTMLButtonElement>();
const pricingStatusFeedback = ref("");
const pricingDraftBusy = ref(false);
const pricingStatusMutationBusy = computed(() => pricingStatus.value?.step === "saving" || pricingStatus.value?.step === "checking");
const pricingStatusBusy = computed(() => pricingDraftBusy.value || pricingStatusMutationBusy.value);
const pricingAccessRevoked = computed(() => section.value === "pricing" && (error.value?.statusCode === 401 || error.value?.statusCode === 403));
const pricingScopeV2Enabled = computed(() => section.value === "pricing" && status.value === "success" && !error.value
  && !!data.value && typeof data.value === "object" && (data.value as { scope_v2_enabled?: unknown }).scope_v2_enabled === true);
const pricingRulesReady = computed(() => section.value === "pricing" && adminReady.value && status.value === "success" && !error.value);
const pricingPagersLocked = computed(() => section.value === "pricing" && (!!pricingStatus.value || rows.value.some(row => !!pricingStatusAttempt(row))));
let pricingStatusTrigger: HTMLButtonElement | undefined;

function editablePricingRule(row: Row): row is Row & { id: string; active: boolean } {
  return typeof row.id === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(row.id) && typeof row.active === "boolean";
}
function syncPricingStatusSession() {
  if (!import.meta.client) return;
  const marker = document.cookie.split(";").map(cookie => cookie.trim()).find(cookie => cookie.startsWith("csrf_token=")) ?? "";
  const current = pricingStatusSessions.get(pricingStatusApp);
  if (current?.marker === marker) {
    pricingStatusAttempts.value = current.attempts;
    return;
  }
  const attempts = new Map<string, PricingStatusAttempt>();
  pricingStatusSessions.set(pricingStatusApp, { marker, attempts });
  pricingStatusAttempts.value = attempts;
  clearPricingStatus();
}
function pricingStatusAttempt(row: Row) {
  return typeof row.id === "string" ? pricingStatusAttempts.value.get(row.id) : undefined;
}
function pricingStatusAction(row: Row) {
  const step = pricingStatusAttempt(row)?.step;
  if (step === "saving") return "กำลังบันทึกกฎราคา";
  if (step === "checking") return "กำลังตรวจสถานะกฎราคา";
  if (step === "uncertain") return "ตรวจผลกฎราคา";
  return row.active ? "ปิดใช้กฎราคา" : "เปิดใช้กฎราคา";
}
function rememberPricingStatusAttempt(draft: PricingStatusDraft, step: PricingStatusAttempt["step"], message?: string) {
  draft.step = step;
  draft.message = message;
  pricingStatusAttempts.value.set(draft.id, { active: draft.active, step, message });
  return pricingStatusAttempts.value.get(draft.id);
}
function pricingStatusAttemptIsCurrent(draft: PricingStatusDraft, attempt: PricingStatusAttempt | undefined) {
  syncPricingStatusSession();
  return attempt !== undefined && pricingStatusAttempts.value.get(draft.id) === attempt;
}
function openPricingStatus(row: Row, event: MouseEvent) {
  syncPricingStatusSession();
  if (!pricingRulesReady.value || pricingStatus.value || !editablePricingRule(row)) return;
  const attempt = pricingStatusAttempt(row);
  if (attempt && attempt.step !== "uncertain") return;
  closePricingPreview(false);
  pricingStatusFeedback.value = "";
  pricingStatusTrigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : undefined;
  pricingStatus.value = { id: row.id, scope: display(rowValue(row, "pricing_scope")), path: endpoint.value, active: !row.active, step: "confirm", ...attempt };
  void nextTick(() => (attempt ? pricingStatusCheck.value : pricingStatusCancel.value)?.focus());
}
function clearPricingStatus() {
  pricingStatus.value = undefined;
  pricingStatusTrigger = undefined;
  pricingStatusFeedback.value = "";
}
function pricingFormHeldFocus() {
  return document.activeElement === document.body || pricingStatusForm.value?.contains(document.activeElement);
}
async function finishPricingStatus(message = "") {
  const trigger = pricingStatusTrigger;
  const restoreFocus = pricingFormHeldFocus();
  clearPricingStatus();
  pricingStatusFeedback.value = message;
  await nextTick();
  if (restoreFocus && section.value === "pricing" && document.activeElement === document.body) {
    (trigger?.isConnected ? trigger : screenHeading.value)?.focus();
  }
}
function cancelPricingStatus() {
  if (pricingStatus.value?.step === "confirm") void finishPricingStatus();
}
function pricingStatusIsCurrent(draft: PricingStatusDraft) {
  return pricingStatus.value === draft && section.value === "pricing" && endpoint.value === draft.path;
}
async function pricingStatusFailed(draft: PricingStatusDraft, cause: unknown, checking = false) {
  const code = cause instanceof ApiRequestError ? cause.status : undefined;
  const denied = code === 401 || code === 403;
  if (denied && !checking) pricingStatusAttempts.value.delete(draft.id);
  else rememberPricingStatusAttempt(draft, "uncertain", checking ? "ตรวจสถานะล่าสุดไม่สำเร็จ กรุณาลองอีกครั้ง" : "ยังยืนยันผลการบันทึกไม่ได้ กรุณาตรวจสถานะล่าสุด");
  if (!pricingStatusIsCurrent(draft)) return;
  if (denied) {
    await denyPricingAccess(code);
    return;
  }
  const restoreFocus = pricingFormHeldFocus();
  await nextTick();
  if (restoreFocus && pricingStatusIsCurrent(draft) && pricingFormHeldFocus()) pricingStatusCheck.value?.focus();
}
async function commitPricingStatus() {
  syncPricingStatusSession();
  const draft = pricingStatus.value;
  if (!draft || draft.step !== "confirm" || pricingStatusAttempts.value.has(draft.id) || !pricingRulesReady.value || !pricingStatusIsCurrent(draft)) return;
  if (rows.value.find(row => row.id === draft.id)?.active !== !draft.active) {
    await finishPricingStatus("รายการเปลี่ยนแล้ว กรุณาตรวจสอบสถานะก่อนยืนยันใหม่");
    return;
  }
  const attempt = rememberPricingStatusAttempt(draft, "saving");
  try {
    const result = await $api.patchJson<{ active: boolean }, { id: string; active: boolean }>(
      `v1/catalog/pricing-rules/${encodeURIComponent(draft.id)}/status`, { active: draft.active },
    );
    if (!pricingStatusAttemptIsCurrent(draft, attempt)) return;
    if (result?.id !== draft.id || result.active !== draft.active) throw new Error("Unexpected pricing status receipt");
    if (!pricingStatusIsCurrent(draft)) {
      rememberPricingStatusAttempt(draft, "uncertain", "กรุณาตรวจสถานะล่าสุดของกฎราคา");
      return;
    }
    const list = data.value as PricingRulePage | undefined;
    if (Array.isArray(list?.data)) data.value = { ...list, data: list.data.map(row => row.id === draft.id ? { ...row, active: result.active } : row) };
    pricingStatusAttempts.value.delete(draft.id);
    await finishPricingStatus(result.active ? "เปิดใช้กฎราคาแล้ว" : "ปิดใช้กฎราคาแล้ว");
  } catch (cause) {
    if (pricingStatusAttemptIsCurrent(draft, attempt)) await pricingStatusFailed(draft, cause);
  }
}
async function reconcilePricingStatus() {
  syncPricingStatusSession();
  const draft = pricingStatus.value;
  if (!draft || draft.step !== "uncertain" || pricingStatusAttempts.value.get(draft.id)?.step !== "uncertain" || !pricingRulesReady.value || !pricingStatusIsCurrent(draft)) return;
  const attempt = rememberPricingStatusAttempt(draft, "checking");
  try {
    const list = await $api.getJson<PricingRulePage>(draft.path, { cache: "no-store" });
    if (!pricingStatusAttemptIsCurrent(draft, attempt)) return;
    if (!pricingStatusIsCurrent(draft)) {
      rememberPricingStatusAttempt(draft, "uncertain", "กรุณาตรวจสถานะล่าสุดของกฎราคา");
      return;
    }
    if (!Array.isArray(list?.data) || list.page !== page.value || list.pageSize !== pageSize) {
      throw new Error("Unexpected pricing status list");
    }
    const rule = list.data.find(row => row.id === draft.id);
    if (rule && typeof rule.active !== "boolean") throw new Error("Unexpected pricing rule status");
    data.value = list;
    pricingStatusAttempts.value.delete(draft.id);
    await finishPricingStatus(!rule ? "ไม่พบกฎราคาในรายการล่าสุด"
      : rule.active !== draft.active ? "ยังไม่พบการเปลี่ยนสถานะ"
        : rule.active ? "สถานะล่าสุดเป็นเปิดใช้" : "สถานะล่าสุดเป็นปิดใช้");
  } catch (cause) {
    if (pricingStatusAttemptIsCurrent(draft, attempt)) await pricingStatusFailed(draft, cause, true);
  }
}
watch([section, endpoint], clearPricingStatus, { flush: "sync" });
watch(section, (current) => { if (current === "pricing") syncPricingStatusSession(); }, { immediate: true });
onBeforeUnmount(clearPricingStatus);

async function selectProvider(event: Event) {
  const selected = (event.target as HTMLSelectElement).value;
  const selection = Symbol();
  selectingProvider.value = selection;
  clearLiveBalance();
  page.value = 1;
  try {
    return await navigateTo({ path: route.path, query: { ...route.query, provider: selected } });
  } finally {
    if (selectingProvider.value === selection) selectingProvider.value = undefined;
  }
}
const errorMessage = computed(() =>
  error.value?.statusCode === 403
    ? "บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้"
    : error.value?.statusCode === 401
      ? "เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล"
      : "โหลดข้อมูลไม่ได้ กรุณาลองใหม่",
);
</script>

<script lang="ts">
type PricingStatusAttempt = { active: boolean; step: "saving" | "uncertain" | "checking"; message?: string };
// Retain attempts across client routes without persisting them in the Nuxt payload or browser storage.
const pricingStatusSessions = new WeakMap<object, { marker: string; attempts: Map<string, PricingStatusAttempt> }>();
</script>
<template>
  <AdminWorkspace>
  <section class="admin-page" :class="{ 'users-layout': section === 'users' }" :data-v49-screen-id="screenIds[section]">
    <p class="breadcrumb">
      <NuxtLink to="/">หน้าแรก</NuxtLink> /
      <NuxtLink to="/admin/dashboard">ผู้ดูแล</NuxtLink> /
      {{ screen?.title ?? "ไม่พบหน้าผู้ดูแล" }}
    </p>
    <template v-if="screen">
      <div class="admin-heading">
        <div>
          <h1 ref="screenHeading" tabindex="-1">{{ ({ dashboard: 'Dashboard', users: 'จัดการลูกค้า', roles: 'จัดการบทบาทและสิทธิ์', providers: 'จัดการ Provider API', pricing: 'ตั้งราคาขายและ Markup', promotions: 'จัดการกิจกรรมและคูปอง', reports: 'รายงานและ Business Analytics', settings: 'การตั้งค่าระบบ' } as Record<string, string>)[section] ?? screen.title }}</h1>
          <p>{{ ({ dashboard: 'Admin Overview', users: 'Customer Management', games: 'Game Management', packages: 'Package Management', social: 'Social Catalog Management', classifieds: 'Classified Management', gear: 'Gear Management', memberships: 'Membership Management', roles: 'RBAC Management', providers: 'Provider Management', 'provider-sync': 'Sync History', pricing: 'Pricing Management', 'financial-overview': 'Financial Dashboard', promotions: 'Activity & Coupon Management', reports: 'Reports & Analytics', settings: 'System Settings' } as Record<string, string>)[section] ?? screen.description }}</p>
        </div>
        <div v-if="section === 'catalog'" class="catalog-links">
          <NuxtLink class="button-secondary" :to="catalogPath('/admin/development-preview')">
            {{ catalogLocale === 'en' ? 'Development preview' : 'ตัวอย่างหน้าร้าน' }}
          </NuxtLink>
          <NuxtLink class="button-secondary" :to="catalogPath('/admin/catalog-categories')">
            {{ catalogLocale === 'en' ? 'Manage categories' : 'จัดการหมวดหมู่' }}
          </NuxtLink>
          <NuxtLink class="button-secondary" :to="catalogPath('/admin/catalog-markets')">
            {{ catalogLocale === 'en' ? 'Manage markets' : 'จัดการตลาด' }}
          </NuxtLink>
        </div>
      </div>
      <div class="admin-content">
        <section v-if="section === 'dashboard'" class="dashboard-banner">
          <div><p>SocialOne Control Center</p><h2>ภาพรวมการบริหารเว็บไซต์</h2><p>จัดการคำสั่งซื้อ แค็ตตาล็อก ราคา และการเผยแพร่จากที่เดียว</p></div>
          <NuxtLink to="/admin/catalog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h18v13H3z M8 21h8 M12 17v4" /></svg>จัดการสินค้า</NuxtLink>
        </section>
        <div v-if="section === 'dashboard' && dashboardMetrics.length" class="dashboard-metrics">
          <article v-for="(item, index) in dashboardMetrics" :key="item.label">
            <span class="metric-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="metricIcons[index]" /></svg></span>
            <h3>{{ item.label }}</h3><strong>{{ item.value }}</strong><small>{{ !error && status === 'success' ? metricNotes[index] : '—' }}</small>
          </article>
        </div>
        <div v-if="section === 'dashboard'" class="dashboard-panels">
          <section class="dashboard-panel">
            <div class="dashboard-panel-heading"><div><h3>สถานะคำสั่งซื้อ</h3><p>ข้อมูลปัจจุบัน</p></div><NuxtLink to="/admin/orders">ดูทั้งหมด</NuxtLink></div>
            <div v-for="row in dashboardOrderRows" :key="row.label" class="dashboard-status-row">
              <span>{{ row.label }}</span><span class="dashboard-status-track"><i :style="{ width: row.width + '%' }" /></span><strong>{{ row.count ?? '—' }}</strong>
            </div>
          </section>
          <section class="dashboard-panel">
            <div class="dashboard-panel-heading"><div><h3>สถานะผู้ให้บริการ</h3><p>ข้อมูลจากระบบ</p></div><NuxtLink to="/admin/providers">รายละเอียด</NuxtLink></div>
            <div v-for="row in dashboardBreakdown.providers" :key="String(row.status)" class="dashboard-provider-row"><strong>{{ row.status }}</strong><span>{{ row.count }} รายการ</span></div>
            <p v-if="!dashboardBreakdown.providers.length">ยังไม่มีข้อมูลผู้ให้บริการ</p>
          </section>
        </div>
        <div v-if="screen.blocked" class="state-panel empty-state">
          <strong>{{ screen.blocked }}</strong>
          <p>หน้านี้ไม่ถูกนับเป็น implementation complete จนกว่าจะมี API ที่รองรับ</p>
        </div>
        <p v-if="screen.note" class="admin-note">{{ screen.note }}</p>
        <section v-if="section === 'financial-overview' && overviewReady" class="finance-overview">
          <div class="overview-metrics">
            <article v-for="item in financialView.metrics" :key="item.label"><h2>{{ item.label }}</h2><strong>{{ item.value }}</strong><small>{{ item.note }}</small></article>
          </div>
          <section v-if="financialView.sales.length" class="overview-panel"><h2>ยอดขายแยกสกุลเงิน</h2>
            <div v-for="row in financialView.sales" :key="String(row.currency_code)" class="overview-line">
              <span>{{ display(row.currency_code) }} · {{ display(row.orders) }} คำสั่งซื้อ</span><strong>{{ moneyMinor(row.gross_minor, row.currency_code) }}</strong>
            </div>
          </section>
          <section class="overview-panel"><h2>สถานะธุรกรรม</h2><p>ข้อมูลปัจจุบันจากระบบ</p>
            <div v-for="row in financialView.payments" :key="String(row.status)" class="overview-line"><span>{{ display(row.status) }}</span><strong>{{ display(row.count) }} รายการ</strong></div>
            <p v-if="!financialView.payments.length">ยังไม่มีข้อมูลธุรกรรม</p>
          </section>
          <nav class="overview-links" aria-label="จัดการการเงิน"><NuxtLink to="/admin/ledger">จัดการบัญชี Ledger</NuxtLink><NuxtLink to="/admin/refunds">จัดการคืนเครดิต</NuxtLink><NuxtLink to="/admin/orders">จัดการคำสั่งซื้อ</NuxtLink></nav>
          <section class="overview-panel"><h2>ยอด Wallet</h2>
            <div v-for="row in financialView.wallets" :key="String(row.currency_code)" class="overview-line"><span>{{ display(row.currency_code) }} · {{ display(row.count) }} Wallet<br>ยอดพร้อมใช้ {{ moneyMinor(row.available_minor, row.currency_code) }}</span><strong>{{ moneyMinor(row.balance_minor, row.currency_code) }}</strong></div>
            <p v-if="!financialView.wallets.length">ยังไม่มีข้อมูล Wallet</p>
          </section>
        </section>
        <div v-if="section === 'reports' && overviewReady" class="overview-metrics report-metrics">
          <article v-for="item in reportView" :key="item.label"><h2>{{ item.label }}</h2><strong>{{ item.value }}</strong></article>
        </div>
        <div :class="{ 'admin-records-panel': recordsPanel }">
        <div v-if="recordsPanel && section !== 'audit'" class="records-panel-heading"><h2>{{ screen.title.replace(/^จัดการ/, '') }}</h2><p v-if="status === 'success' && !error">{{ total }} รายการ</p></div>
        <div v-if="!['pricing', 'settings'].includes(section)" class="admin-tools" :class="{ 'stacked-admin-tools': ['classifieds', 'listing-reports', 'media'].includes(section) }">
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
            :maxlength="['orders', 'media', 'service-approval', 'classifieds'].includes(section) ? 120 : undefined"
            :disabled="['users', 'roles', 'providers', 'provider-sync', 'games', 'packages', 'social', 'classifieds', 'gear', 'memberships'].includes(section) && [401, 403].includes(error?.statusCode ?? 0)"
            :placeholder="section === 'users' ? 'ค้นหารายการ' : 'ค้นหาจากข้อมูลจริง'"
          >
          <label v-if="section === 'orders'" for="admin-order-status">สถานะคำสั่งซื้อ</label>
          <select v-if="section === 'orders'" id="admin-order-status" v-model="orderStatus" :disabled="!adminReady">
            <option value="">ทุกสถานะ</option>
            <option v-for="(label, value) in orderStatuses" :key="value" :value="value">{{ label }}</option>
          </select>
          <label v-if="section === 'media'" for="admin-media-scan-status">สถานะการสแกน</label>
          <select v-if="section === 'media'" id="admin-media-scan-status" v-model="mediaScanStatus" :disabled="!adminReady">
            <option value="">ทุกสถานะการสแกน</option>
            <option value="pending">รอสแกน</option>
            <option value="clean">ผ่านการสแกน</option>
            <option value="rejected">ไม่ผ่านการสแกน</option>
          </select>
          <label v-if="section === 'media'" for="admin-media-rights-status">สถานะสิทธิ์สื่อ</label>
          <select v-if="section === 'media'" id="admin-media-rights-status" v-model="mediaRightsStatus" :disabled="!adminReady">
            <option value="">ทุกสถานะสิทธิ์</option>
            <option value="unknown">ยังไม่ทราบสถานะ</option>
            <option value="pending">รอตรวจสอบสิทธิ์</option>
            <option value="approved">อนุมัติสิทธิ์แล้ว</option>
            <option value="rejected">ไม่อนุมัติสิทธิ์</option>
          </select>
          <label v-if="section === 'support'" for="admin-ticket-status">สถานะ</label>
          <select v-if="section === 'support'" id="admin-ticket-status" v-model="ticketStatus">
            <option value="">ทุกสถานะ</option>
            <option value="open">เปิด</option>
            <option value="in_progress">กำลังดำเนินการ</option>
            <option value="waiting_customer">รอลูกค้าตอบ</option>
            <option value="resolved">แก้ไขแล้ว</option>
            <option value="closed">ปิดแล้ว</option>
          </select>
          <label v-if="section === 'packages'" for="admin-package-status">สถานะแพ็กเกจ</label>
          <select v-if="section === 'packages'" id="admin-package-status" v-model="packageStatus">
            <option value="">ทุกสถานะ</option>
            <option v-for="item in packageStatuses" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
          <label v-if="section === 'classifieds'" for="admin-listing-status">สถานะประกาศ</label>
          <select v-if="section === 'classifieds'" id="admin-listing-status" v-model="listingStatus">
            <option value="">ทุกสถานะ</option>
            <option v-for="(label, value) in listingStatusLabels" :key="value" :value="value">{{ label }}</option>
          </select>
          <label v-if="section === 'listing-reports'" for="admin-listing-report-status">สถานะรายงาน</label>
          <select v-if="section === 'listing-reports'" id="admin-listing-report-status" ref="listingReportFilter" v-model="listingReportStatus" :disabled="reportDecisionBusy">
            <option value="">ทุกสถานะ</option>
            <option v-for="(label, value) in listingReportStatusLabels" :key="value" :value="value">{{ label }}</option>
          </select>
          <label v-if="section === 'audit'" for="admin-audit-outcome">ผลการดำเนินการ</label>
          <select v-if="section === 'audit'" id="admin-audit-outcome" v-model="auditOutcome">
            <option value="">ทุกผลการดำเนินการ</option>
            <option value="success">สำเร็จ</option>
            <option value="denied">ปฏิเสธ</option>
            <option value="failed">ล้มเหลว</option>
          </select>
          <button
            v-if="screen.endpoint"
            class="button-secondary"
            :disabled="section === 'listing-reports' && reportDecisionBusy || section === 'pricing' && pricingStatusMutationBusy"
            @click="reloadScreen"
          >
            โหลดใหม่
          </button>
        </div>
        <AdminSettingsEditor
          v-if="section === 'settings'"
          :rows="rows"
          :available="adminReady && status === 'success' && !error"
          :denied="settingsDenied"
          :reload="reloadSettings"
        />
        <p v-if="liveBalanceDisabled" class="state-panel" role="status" aria-label="การอ่านยอดล่าสุดปิดอยู่">
          การอ่านยอดล่าสุดปิดอยู่
        </p>
        <section v-else-if="canReadLiveBalance" class="state-panel provider-live-balance" aria-labelledby="provider-live-balance-title">
          <h2 id="provider-live-balance-title">ตรวจยอด {{ balanceProviderNames[provider] }} ล่าสุด</h2>
          <p>ผลการตรวจครั้งนี้แสดงแยกจากประวัติยอด Provider</p>
          <button
            ref="balanceButton"
            type="button"
            class="button-secondary"
            :aria-disabled="liveBalance?.status === 'pending' || undefined"
            @click="checkLiveBalance"
          >ตรวจยอด Provider ตอนนี้</button>
          <p v-if="liveBalance?.status === 'pending'" role="status">กำลังตรวจยอด…</p>
          <p v-else-if="liveBalance?.status === 'success'" ref="balanceNotice" role="status" tabindex="-1">
            ยอดที่ตรวจได้: <strong>{{ liveBalance.reading.amount }}</strong>
            <span v-if="liveBalance.reading.currency">{{ ' ' + liveBalance.reading.currency }}</span>
            <span v-else> (ไม่ระบุสกุลเงิน)</span>
          </p>
          <p v-else-if="liveBalance?.status === 'error'" ref="balanceNotice" role="alert" tabindex="-1">
            ตรวจยอด Provider ไม่สำเร็จ กรุณาลองอีกครั้ง
          </p>
        </section>
        <form
          v-if="pricingPreview"
          class="pricing-preview-form"
          aria-label="ตัวอย่างราคา"
          :aria-busy="pricingPreview.busy"
          novalidate
          @submit.prevent="calculatePricingPreview"
          @keydown.esc.prevent.stop="closePricingPreview()"
        >
          <h2>ตัวอย่างราคา</h2>
          <p>{{ pricingPreview.scope }} · {{ pricingPreview.currency }}</p>
          <label class="form-field" for="pricing-preview-base">
            ต้นทุน (หน่วยย่อย)
            <input
              id="pricing-preview-base"
              ref="pricingPreviewInput"
              v-model="pricingPreview.baseMinor"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              maxlength="18"
              required
              :readonly="pricingPreview.busy"
              :aria-invalid="pricingPreview.invalid || undefined"
              :aria-describedby="pricingPreview.invalid ? 'pricing-preview-error' : undefined"
              @input="clearPricingPreviewFeedback"
            >
          </label>
          <p v-if="pricingPreview.error" id="pricing-preview-error" role="alert">{{ pricingPreview.error }}</p>
          <p v-if="pricingPreview.retailMinor !== null" class="pricing-preview-output" role="status">
            ราคาตัวอย่าง {{ pricingPreview.retailMinor }} {{ pricingPreview.currency }} (หน่วยย่อย)
          </p>
          <div class="member-status-actions">
            <button class="form-submit" type="submit" :disabled="pricingPreview.busy">
              {{ pricingPreview.busy ? "กำลังคำนวณ…" : pricingPreview.error && !pricingPreview.invalid ? "ลองคำนวณอีกครั้ง" : "คำนวณราคา" }}
            </button>
            <button class="button-secondary" type="button" @click="closePricingPreview()">ยกเลิก</button>
          </div>
        </form>
        <form
          v-if="pricingStatus"
          ref="pricingStatusForm"
          class="pricing-preview-form"
          aria-label="ยืนยันการเปลี่ยนสถานะกฎราคา"
          :aria-busy="pricingStatusBusy"
          @submit.prevent="commitPricingStatus"
          @keydown.esc.prevent.stop="cancelPricingStatus"
        >
          <h2>{{ pricingStatus.active ? "เปิดใช้กฎราคา" : "ปิดใช้กฎราคา" }}</h2>
          <p>{{ pricingStatus.scope }}</p>
          <p>รหัสกฎ {{ pricingStatus.id }}</p>
          <p v-if="pricingStatus.step === 'confirm'">การเปลี่ยนสถานะมีผลต่อการใช้กฎนี้คำนวณราคา</p>
          <p v-if="pricingStatusBusy" role="status">{{ pricingStatus.step === "saving" ? "กำลังบันทึกสถานะ…" : "กำลังตรวจสถานะล่าสุด…" }}</p>
          <p v-if="pricingStatus.message" role="alert">{{ pricingStatus.message }}</p>
          <div class="member-status-actions">
            <button
              v-if="pricingStatus.step === 'confirm' || pricingStatus.step === 'saving'"
              type="submit"
              class="form-submit"
              :aria-disabled="pricingStatusBusy || undefined"
            >
              {{ pricingStatus.active ? "ยืนยันเปิดใช้" : "ยืนยันปิดใช้" }}
            </button>
            <button
              v-else
              ref="pricingStatusCheck"
              type="button"
              class="button-secondary"
              :aria-disabled="pricingStatusBusy || undefined"
              @click="reconcilePricingStatus"
            >
              ตรวจสถานะล่าสุด
            </button>
            <button v-if="pricingStatus.step === 'confirm'" ref="pricingStatusCancel" type="button" class="button-secondary" @click="cancelPricingStatus">
              ยกเลิก
            </button>
          </div>
        </form>
        <p v-if="pricingStatusFeedback" class="state-panel" role="status">{{ pricingStatusFeedback }}</p>
        <AdminAffiliateProgramStatus v-if="section === 'partners' && partnerEditor && partnerReady" :key="partnerEditor.id" :program="partnerEditor" @close="closePartner" @changed="changedPartner" @denied="deniedPartner" @conflict="conflictPartner()" @unconfirmed="conflictPartner(true)" />
        <p v-if="section === 'partners' && partnerNotice" class="state-panel" role="status">{{ partnerNotice }}</p>
        <AdminPackageStatus v-if="section === 'packages' && packageEditor && packageReady" :key="packageEditor.id" :variant="packageEditor" @close="closePackage" @changed="changedPackage()" @denied="changedPackage(true)" @conflict="conflictPackage" @unconfirmed="unconfirmedPackage" />
        <p v-if="section === 'packages' && packageNotice" class="state-panel" role="status">{{ packageNotice }}</p>
        <form v-if="memberEdit" class="member-status-form" aria-label="เปลี่ยนสถานะสมาชิก" :aria-busy="editBusy" @submit.prevent="saveMemberStatus">
          <h2>เปลี่ยนสถานะ {{ memberEdit.label }}</h2>
          <fieldset :disabled="editBusy">
            <label for="admin-member-status">สถานะใหม่</label>
            <select id="admin-member-status" ref="statusPicker" v-model="memberEdit.status" required>
              <option value="" disabled>เลือกสถานะ</option>
              <option v-for="option in statusOptions.filter((option: { value: string }) => option.value !== memberEdit?.current)" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <label for="admin-member-reason">เหตุผล</label>
            <textarea id="admin-member-reason" v-model="memberEdit.reason" rows="3" required minlength="3" maxlength="500" />
            <div class="member-status-actions">
              <button class="form-submit" type="submit">บันทึกสถานะ</button>
              <button class="button-secondary" type="button" @click="closeMemberEdit">ยกเลิก</button>
            </div>
          </fieldset>
          <p v-if="editError" role="alert">{{ editError }}</p>
        </form>
        <p v-if="editNotice" role="status">{{ editNotice }}</p>
        <form v-if="reportDecision" class="listing-report-decision member-status-form" aria-label="บันทึกผลพิจารณารายงาน" :aria-busy="reportDecisionBusy" @submit.prevent="saveReportDecision" @keydown.esc.prevent.stop="cancelReportDecision">
          <h2>พิจารณารายงาน {{ reportDecision.id }}</h2>
          <p>{{ reportDecision.reason }} · {{ listingReportStatusLabels[reportDecision.current] }}</p>
          <fieldset :disabled="reportDecisionBusy">
            <label for="admin-listing-report-decision">ผลพิจารณา</label>
            <select id="admin-listing-report-decision" ref="reportDecisionPicker" v-model="reportDecision.selection" :disabled="Boolean(reportDecisionRecovery)" required>
              <option value="" disabled>เลือกผลพิจารณา</option>
              <option v-for="option in reportDecisionOptions.filter((option: ListingReportDecision) => option !== reportDecision?.current)" :key="option" :value="option">{{ listingReportStatusLabels[option] }}</option>
            </select>
            <div class="member-status-actions">
              <button ref="reportDecisionConfirm" class="form-submit" type="submit" :disabled="!reportDecision.selection || Boolean(reportDecisionRecovery)">ยืนยันผล</button>
              <button v-if="reportDecisionRecovery === 'unchecked'" ref="reportDecisionCheck" class="button-secondary" type="button" @click="checkReportDecision">ตรวจสอบสถานะล่าสุด</button>
              <button class="button-secondary" type="button" @click="cancelReportDecision">{{ reportDecisionRecovery ? 'ปิด' : 'ยกเลิก' }}</button>
            </div>
          </fieldset>
          <p v-if="reportDecisionError" ref="reportDecisionErrorNotice" role="alert" tabindex="-1">{{ reportDecisionError }}</p>
        </form>
        <p v-if="reportDecisionFeedback" ref="reportDecisionNotice" :role="reportDecisionFeedback.error ? 'alert' : 'status'" tabindex="-1">{{ reportDecisionFeedback.message }}</p>
        <div
          v-if="screen.endpoint && (status === 'pending' || status === 'idle' && !error)"
          class="state-panel"
          aria-live="polite"
        >
          กำลังโหลดข้อมูล…
        </div>
        <div
          v-if="screen.endpoint && status !== 'pending' && error && !(['audit', 'users', 'roles', 'providers', 'provider-sync', 'games', 'packages', 'social', 'classifieds', 'gear', 'memberships'].includes(section) && [401, 403].includes(error.statusCode ?? 0))"
          ref="accessNotice"
          class="state-panel error-panel"
          role="alert"
          :tabindex="section === 'provider-balances' || section === 'pricing' || section === 'settings' ? -1 : undefined"
        >
          <strong>{{ errorMessage }}</strong
          ><button ref="retryButton" type="button" class="button-secondary" @click="retryScreen">ลองอีกครั้ง</button>
        </div>
        <div v-if="section !== 'dashboard' && !error && summary.length" class="summary-grid">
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
            status === 'success' &&
            !error &&
            !reportDecisionAccessDenied &&
            !summary.length &&
            section !== 'financial-overview' && section !== 'pricing' && section !== 'settings' && section !== 'audit' &&
            !healthDetails &&
            rows.length === 0
          "
          class="state-panel empty-state"
        >
          <strong>ยังไม่มีข้อมูล</strong>
          <p>รายการจริงจะปรากฏเมื่อ API ส่งข้อมูลที่ได้รับอนุญาต</p>
        </div>
        <AdminPricingDraft
          v-if="section === 'pricing' && adminReady"
          :authorized="pricingRulesReady"
          :access-revoked="pricingAccessRevoked"
          :scope-v2-enabled="pricingScopeV2Enabled"
          :locked="!!pricingStatus || !!pricingPreview || pricingPagersLocked"
          @busy="pricingDraftBusy = $event"
          @refresh="reloadPricingRules"
          @access-denied="denyPricingAccess"
        />
        <section v-if="section === 'pricing' && pricingRulesReady" class="overview-panel pricing-cards">
          <header class="overview-panel-heading"><div><h2>กฎราคาขาย</h2><p>กฎราคาและราคาขั้นต่ำตามขอบเขต</p></div><button type="button" class="button-secondary" :disabled="pricingStatusMutationBusy" @click="reloadScreen">โหลดใหม่</button></header>
          <div v-if="rows.length" class="pricing-card-grid">
            <article v-for="(row, index) in rows" :key="String(row.id ?? index)">
              <header><strong>{{ display(rowValue(row, 'pricing_scope')) }}</strong><span>{{ row.active === true ? 'เปิดใช้' : row.active === false ? 'หยุดแสดง' : '—' }}</span></header>
              <dl><template v-for="field in pricingFields" :key="field.key"><dt>{{ field.label }}</dt><dd>{{ display(rowValue(row, field.key)) }}</dd></template></dl>
              <div class="pricing-card-actions">
                <button v-if="row.active === true" type="button" class="button-secondary" :disabled="pricingDraftBusy || !!pricingStatus || !!pricingStatusAttempt(row)" @click="openPricingPreview(row, $event)">ดูตัวอย่างราคา</button>
                <button v-if="editablePricingRule(row)" type="button" class="button-secondary" :disabled="pricingDraftBusy || !!pricingStatus || ['saving', 'checking'].includes(pricingStatusAttempt(row)?.step ?? '')" :aria-label="`${pricingStatusAction(row)} ${display(rowValue(row, 'pricing_scope'))} รหัสกฎ ${row.id}`" @click="openPricingStatus(row, $event)">{{ pricingStatusAction(row) }}</button>
              </div>
            </article>
          </div>
          <template v-else>
            <p role="status">ยังไม่มีกฎราคาที่ได้รับอนุญาตให้ดู</p>
            <div class="pricing-card-grid">
              <article v-for="category in ['เกม', 'แพ็กเกจเกม', 'บริการโซเชียล', 'ประกาศไอดีเกม', 'สินค้าเกมมิ่ง', 'สมาชิกดิจิทัล', 'แพ็กเกจมือถือ', 'บัตรเติมเงิน']" :key="category">
                <header><strong>{{ category }}</strong><span>ไม่มีข้อมูล</span></header>
                <fieldset disabled class="unavailable-pricing">
                  <label>Markup (%)<input placeholder="—" aria-label="Markup ไม่มีข้อมูล"></label>
                  <label>ราคาขั้นต่ำ (หน่วยย่อย)<input placeholder="—" aria-label="ราคาขั้นต่ำไม่มีข้อมูล"></label>
                  <label class="unavailable-check"><input type="checkbox"> ใช้กฎราคาขาย</label>
                  <p>ตัวอย่างราคาสุทธิ <strong>—</strong></p>
                </fieldset>
              </article>
            </div>
          </template>
        </section>
        <section v-if="section === 'settings' && overviewReady" class="overview-panel settings-overview">
          <header class="overview-panel-heading"><div><h2>หน้าร้านและข้อมูลทั่วไป</h2><p>ค่าที่ระบบอนุญาตให้อ่าน</p></div><button type="button" class="button-secondary" @click="reloadScreen">โหลดใหม่</button></header>
          <dl v-if="rows.length" class="settings-grid"><div v-for="(row, index) in rows" :key="String(row.key ?? index)"><dt>{{ display(row.key) }}</dt><dd>{{ display(row.value) }}</dd><small v-if="row.description">{{ display(row.description) }}</small></div></dl>
          <template v-else>
            <p role="status">ยังไม่มีการตั้งค่าที่ได้รับอนุญาตให้ดู</p>
            <fieldset disabled class="settings-placeholder-grid">
              <label>ชื่อเว็บไซต์<input placeholder="—"></label>
              <label>ข้อความหลักหน้าร้าน<input placeholder="—"></label>
              <label>คำอธิบายหน้าร้าน<textarea placeholder="—" rows="3"></textarea></label>
              <label>URL ภาพแบนเนอร์<input placeholder="—"></label>
              <label>ลิงก์ติดต่อทีมงาน<input placeholder="—"></label>
            </fieldset>
            <button type="button" class="button-primary" disabled>บันทึกการตั้งค่า</button>
          </template>
        </section>
        <section v-if="section === 'settings' && overviewReady" class="overview-panel">
          <h2>สื่อและแบนเนอร์</h2><p>จัดการสื่อสำหรับหน้าร้าน</p>
          <NuxtLink class="button-secondary" to="/admin/media">จัดการคลังภาพ</NuxtLink>
        </section>
        <div
          v-if="
            screen.endpoint && !['pricing', 'settings'].includes(section) && status !== 'pending' &&
            ((!error && (rows.length > 0 || section === 'audit' && status === 'success')) || (recordsPanel && [401, 403].includes(error?.statusCode ?? 0)))
          "
          class="table-frame"
          :class="{ 'member-table': section === 'users', 'responsive-table': responsiveTable }"
          :role="namedTableRegion ? 'region' : undefined"
          :aria-label="namedTableRegion ? screen.title : undefined"
          :tabindex="namedTableRegion ? 0 : undefined"
        >
          <table role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th v-for="field in screen.fields" :key="field.key" scope="col" role="columnheader">
                  {{ field.label }}
                </th>
                <th v-if="canUpdateStatus || section === 'listing-reports' || section === 'pricing' || section === 'packages' || section === 'partners'" scope="col" role="columnheader">จัดการ</th>
              </tr>
            </thead>
            <tbody v-if="['users', 'roles', 'providers', 'provider-sync', 'games', 'packages', 'social', 'classifieds', 'gear', 'memberships'].includes(section) && [401, 403].includes(error?.statusCode ?? 0)" role="rowgroup">
              <tr role="row"><td :colspan="screen.fields.length + (canUpdateStatus ? 1 : 0)" class="audit-empty-cell" role="cell">
                <div role="alert">{{ errorMessage }}
                  <NuxtLink v-if="error?.statusCode === 401" class="button-secondary" :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
                  <button v-else ref="retryButton" type="button" class="button-secondary" @click="retryScreen">ลองอีกครั้ง</button>
                </div>
              </td></tr>
            </tbody>
            <tbody v-if="section === 'audit' && (error || !rows.length)" role="rowgroup">
              <tr role="row"><td :colspan="screen.fields.length" class="audit-empty-cell" role="cell">
                <div v-if="error" role="alert">{{ errorMessage }}
                  <button type="button" class="button-secondary" @click="retryScreen">ลองอีกครั้ง</button>
                </div>
                <span v-else role="status">ยังไม่มีรายการ · เริ่มใช้งานจากเมนูที่เกี่ยวข้อง</span>
              </td></tr>
            </tbody>
            <tbody v-if="!error" role="rowgroup">
              <tr
                v-for="(row, index) in rows"
                :key="String(row.id ?? row.code ?? index)"
                role="row"
              >
                <td v-for="field in screen.fields" :key="field.key" role="cell">
                  <span v-if="responsiveTable" class="table-cell-label" aria-hidden="true">{{ field.label }}</span>
                  <template v-if="section === 'catalog' && field.key === 'readiness'">
                    <span v-if="row.status !== 'draft'">—</span>
                    <span v-else-if="!draftReadiness(row, catalogLocale)">{{ catalogLocale === 'en' ? 'Unable to verify' : 'ยังตรวจสอบไม่ได้' }}</span>
                    <span v-else-if="draftReadiness(row, catalogLocale)?.length === 0">{{ catalogLocale === 'en' ? 'Preliminary checks passed' : 'ผ่านเกณฑ์เบื้องต้น' }}</span>
                    <details v-else class="catalog-blockers">
                      <summary>{{ catalogLocale === 'en' ? 'Unmet requirements' : 'ยังขาด' }} {{ draftReadiness(row, catalogLocale)?.length }} {{ catalogLocale === 'en' ? '' : 'เงื่อนไข' }}</summary>
                      <ul><li v-for="reason in draftReadiness(row, catalogLocale)" :key="reason">{{ reason }}</li></ul>
                    </details>
                  </template>
                  <NuxtLink
                    v-else-if="
                      section === 'orders' &&
                      field.key === 'order_number' &&
                      typeof row.id === 'string'
                    "
                    :to="`/admin/orders/${row.id}`"
                    >{{ display(row[field.key]) }}</NuxtLink
                  ><NuxtLink
                    v-else-if="section === 'classifieds' && field.key === 'title' && typeof row.id === 'string'"
                    :to="`/admin/classifieds/${row.id}`"
                    >{{ display(row[field.key]) }}</NuxtLink
                ><NuxtLink
                  v-else-if="section === 'listing-reports' && field.key === 'listing_id' && typeof row.listing_id === 'string'"
                  :to="`/admin/classifieds/${encodeURIComponent(row.listing_id)}`"
                  :aria-label="`ดูประกาศที่ถูกรายงาน ${row.listing_id}`"
                  >ดูประกาศที่ถูกรายงาน</NuxtLink
                  ><NuxtLink
                    v-else-if="
                      (['catalog', 'games', 'memberships'].includes(section) || (['social', 'gear'].includes(section) && row.status === 'draft')) &&
                      field.key === 'name' &&
                      typeof row.id === 'string'
                    "
                    :to="`/admin/catalog/${row.id}`"
                    >{{ display(row[field.key]) }}</NuxtLink
                  ><NuxtLink
                    v-else-if="section === 'support' && field.key === 'subject' && typeof row.id === 'string'"
                    :to="`/admin/support/${row.id}`"
                    >{{ display(row[field.key]) }}</NuxtLink
                  ><NuxtLink
                    v-else-if="section === 'roles' && field.key === 'name' && typeof row.id === 'string'"
                    :to="`/admin/roles/${row.id}`"
                    >{{ display(row[field.key]) }}</NuxtLink
                  ><template v-else-if="section === 'support' && field.key === 'relatedAssigneeId'">{{
                    display((row.relatedAssigneeId as { username_normalized?: string } | null)?.username_normalized)
                  }}</template
                  ><template v-else-if="section === 'classifieds' && field.key === 'status'">{{
                    listingStatusLabels[String(row.status)] ?? display(row.status)
                  }}</template
                ><template v-else-if="section === 'listing-reports' && field.key === 'status'">{{
                  listingReportStatusLabels[String(row.status)] ?? display(row.status)
                }}</template
                ><template v-else-if="section === 'listing-reports' && field.key === 'reason_code'">{{
                  listingReportReasonLabels[String(row.reason_code)] ?? display(row.reason_code)
                }}</template
                  ><template v-else>{{ display(rowValue(row, field.key)) }}
                    <button v-if="section === 'pricing' && field.key === 'pricing_value' && row.active === true" type="button" class="button-secondary pricing-preview-action" :disabled="pricingDraftBusy || !!pricingStatus || !!pricingStatusAttempt(row)" @click="openPricingPreview(row, $event)">ดูตัวอย่างราคา</button>
                  </template>
                </td>
                <td v-if="section === 'partners'" role="cell">
                  <button v-if="partnerReady && editablePartner(row)" type="button" class="button-secondary" :disabled="!!partnerEditor"
                    :aria-label="'เปลี่ยนสถานะ ' + row.name" @click="openPartner(row, $event)">เปลี่ยนสถานะ</button>
                </td>
                <td v-if="section === 'packages'" role="cell">
                  <button v-if="packageReady && editablePackage(row)" type="button" class="button-secondary" :disabled="!!packageEditor"
                    :aria-label="'เปลี่ยนสถานะแพ็กเกจ ' + row.name" @click="openPackage(row, $event)">เปลี่ยนสถานะ</button>
                </td>
                <td v-if="section === 'pricing'" class="pricing-row-action" role="cell">
                  <button
                    v-if="pricingRulesReady && editablePricingRule(row)"
                    type="button"
                    class="button-secondary"
                    :disabled="pricingDraftBusy || !!pricingStatus || ['saving', 'checking'].includes(pricingStatusAttempt(row)?.step ?? '')"
                    :aria-label="`${pricingStatusAction(row)} ${display(rowValue(row, 'pricing_scope'))} รหัสกฎ ${row.id}`"
                    @click="openPricingStatus(row, $event)"
                  >
                    {{ pricingStatusAction(row) }}
                  </button>
                </td>
                <td v-if="section === 'listing-reports'" role="cell">
                  <button v-if="editableListingReport(row)" type="button" class="button-secondary" :aria-label="`พิจารณารายงาน ${row.id}`" :disabled="Boolean(reportDecision) || reportDecisionBusy" @click="openReportDecision(row, $event)">
                    พิจารณา
                  </button>
                </td>
                <td v-if="canUpdateStatus" class="member-row-action" role="cell">
                  <button v-if="editableMember(row)" class="button-secondary" :aria-label="`เปลี่ยนสถานะ ${display(row.username_normalized || row.email_normalized)}`" :disabled="editBusy" @click="editMember(row, $event)">
                    เปลี่ยนสถานะ
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <nav
          v-if="screen.endpoint && screen.paginated !== false && !summary.length && !healthDetails && !error && !reportDecisionAccessDenied"
          class="pagination"
          aria-label="แบ่งหน้า"
        >
          <button class="button-secondary" :disabled="page <= 1 || pricingPagersLocked || (section === 'listing-reports' && reportDecisionBusy)" @click="page--">
            ก่อนหน้า</button
          ><span>หน้า {{ page }} · {{ total }} รายการ</span
          ><button
            class="button-secondary"
            :disabled="rows.length < pageSize || page * pageSize >= total || pricingPagersLocked || (section === 'listing-reports' && reportDecisionBusy)"
            @click="page++"
          >
            ถัดไป
          </button>
        </nav>
        </div>
        <p v-if="!['users', 'listing-reports', 'pricing', 'financial-overview', 'reports', 'promotions', 'settings'].includes(section)" class="admin-note">
          การดำเนินการเขียน การ sync provider และธุรกรรมการเงินไม่ทำจากหน้าสรุปนี้;
          การอ่านและสิทธิ์ถูกตรวจที่ Backend
        </p>
      </div>
    </template>
    <div v-else class="state-panel">
      <h1>ไม่พบหน้าผู้ดูแล</h1>
      <NuxtLink to="/admin/dashboard">กลับภาพรวม</NuxtLink>
    </div>
  </section>
  </AdminWorkspace>
</template>
<style scoped>
.catalog-links { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
.catalog-blockers{min-width:0;max-width:26rem;white-space:normal;overflow-wrap:anywhere}
.catalog-blockers summary{cursor:pointer}
.catalog-blockers ul{padding-inline-start:1.25rem;margin-block:8px}
.audit-empty-cell { height: 76px; text-align: center; color: var(--muted); white-space: normal; }
.audit-empty-cell button { margin-inline-start: 8px; }
.admin-records-panel { padding: 20px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); }
.admin-records-panel:empty { display: none; }
.records-panel-heading h2 { margin: 0; font-size: 18px; }
.records-panel-heading p { margin: 3px 0 0; color: var(--muted); font-size: 13px; }
.admin-records-panel .admin-tools { margin: 12px 0; }
.admin-records-panel .admin-tools input { background: var(--surface); }
.admin-records-panel .table-frame { border-radius: 8px; }
.admin-records-panel th { font-size: 13px; font-weight: 700; }
.admin-records-panel td { font-size: 14px; }
.admin-records-panel .pagination { margin-bottom: 0; }
@media (max-width: 640px) { .admin-records-panel { padding: 12px; } }

.provider-live-balance { display: grid; justify-items: start; gap: 8px; overflow-wrap: anywhere; }
.provider-live-balance h2, .provider-live-balance p { margin: 0; }
.pricing-preview-form { padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); margin-block: 14px; }
.pricing-preview-output { overflow-wrap: anywhere; }
.pricing-preview-action { display: block; margin-block-start: 6px; }
.member-status-form { padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); margin-block: 14px; }
.member-status-form fieldset { min-inline-size: 0; border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
.listing-report-decision h2 { overflow-wrap: anywhere; }
.member-status-form textarea { width: 100%; min-width: 0; resize: vertical; }
.member-status-actions { display: flex; flex-wrap: wrap; gap: 8px; }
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
.table-frame:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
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
.member-table table { table-layout: fixed; }
.responsive-table td { white-space: normal; overflow-wrap: anywhere; }
.table-cell-label { display: none; }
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
  .stacked-admin-tools {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
  }
  .stacked-admin-tools input { order: 0; }
  .stacked-admin-tools select {
    min-height: 40px;
    padding: 0 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
  }
  .stacked-admin-tools button { justify-self: start; }
  .admin-heading > .button-secondary {
    white-space: nowrap;
  }
  td {
    max-width: 190px;
  }
  .responsive-table :is(table, tbody) { display: block; }
  .responsive-table thead {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .responsive-table tbody tr {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 8px;
    border-bottom: 1px solid var(--border);
  }
  .responsive-table tbody tr:last-child { border-bottom: 0; }
  .responsive-table td { padding: 6px; max-width: none; border: 0; }
  .table-cell-label { display: block; font-size: 11px; color: var(--muted); }
  .member-row-action, .pricing-row-action { grid-column: 1 / -1; }
}
.admin-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  overflow: visible;
  padding: 3px 0 9px;
  scrollbar-width: thin;
}
.admin-nav-group { display: contents; }
.admin-nav-group-label { display: none; }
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
.admin-nav-toggle {
  display: none;
}
@media (max-width: 960px) {
  .admin-nav-toggle {
    display: inline-flex;
    margin-bottom: 8px;
  }
  .admin-nav { display: none; }
  .admin-nav.admin-nav-open {
    display: grid;
    max-block-size: min(45dvh, 360px);
    overflow: auto;
    margin-block-end: 10px;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
  }
}
@media (min-width: 961px) {
  .admin-page:has(.admin-content) {
    display: grid;
    grid-template-columns: clamp(180px, 16vw, 220px) minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    column-gap: 24px;
  }
  .admin-page > .breadcrumb { grid-column: 2; grid-row: 1; }
  .admin-heading { grid-column: 2; grid-row: 2; }
  .admin-content { grid-column: 2; grid-row: 3; min-inline-size: 0; }
  .admin-nav {
    grid-column: 1;
    grid-row: 1 / 4;
    align-self: start;
    display: grid;
    gap: 12px;
    max-block-size: max(240px, calc(100dvh - 148px));
    overflow-y: auto;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
  }
  .admin-nav-group { display: grid; gap: 2px; }
  .admin-nav-group-label {
    display: block;
    margin: 0;
    padding: 4px 8px;
    color: var(--text);
    font-size: 12px;
    font-weight: 700;
  }
  .admin-nav a { padding: 6px 8px; border-color: transparent; font-size: 13px; overflow-wrap: anywhere; }
  .admin-nav a:hover:not([aria-current="page"]) { background: var(--surface-soft); }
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
.overview-metrics, .pricing-card-grid, .promotion-stats, .settings-grid { display: grid; gap: 12px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.overview-metrics article, .overview-panel, .pricing-card-grid article, .promotion-stats > div, .settings-grid > div { min-width: 0; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.overview-metrics article { padding: 16px; background: linear-gradient(135deg, var(--surface), var(--surface-soft)); }
.overview-metrics h2 { margin: 0 0 5px; color: var(--muted); font-size: 14px; }
.overview-metrics strong { display: block; font-size: 25px; overflow-wrap: anywhere; }
.overview-metrics small, .overview-panel p, .settings-grid small { color: var(--muted); }
.overview-panel { padding: 20px; margin-block: 12px; }
.overview-panel h2 { margin: 0 0 4px; font-size: 18px; }
.overview-panel p { margin: 0 0 12px; font-size: 14px; }
.overview-line, .pricing-card-grid header, .promotion-stats > div { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.overview-line { padding: 10px 0; border-bottom: 1px solid var(--border); }
.overview-links { display: flex; flex-wrap: wrap; gap: 8px; }
.overview-links a { padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); font-weight: 600; }
.pricing-card-grid article { padding: 12px; }
.pricing-card-grid header span { padding: 4px 7px; border-radius: 5px; background: var(--surface-soft); color: var(--muted); font-size: 12px; }
.pricing-card-grid dl, .settings-grid { margin: 10px 0 0; }
.pricing-card-grid dt, .settings-grid dt { color: var(--muted); font-size: 13px; }
.pricing-card-grid dd, .settings-grid dd { margin: 3px 0 10px; overflow-wrap: anywhere; }
.pricing-card-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.promotion-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-block: 12px; }
.promotion-stats > div, .settings-grid > div { padding: 12px; }
.settings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 900px) { .pricing-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .overview-metrics, .pricing-card-grid, .promotion-stats, .settings-grid { grid-template-columns: minmax(0, 1fr); } .overview-panel { padding: 12px; } }
.unavailable-pricing, .settings-placeholder-grid { min-width: 0; border: 0; padding: 0; margin: 10px 0 0; display: grid; gap: 9px; }
.unavailable-pricing label, .settings-placeholder-grid label { display: grid; gap: 5px; font-size: 14px; font-weight: 600; min-width: 0; }
.unavailable-pricing input:not([type="checkbox"]), .settings-placeholder-grid :is(input, textarea) { width: 100%; min-width: 0; padding: 9px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); color: var(--muted); opacity: 1; }
.overview-panel-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.settings-overview .button-primary:disabled { background: var(--surface-soft); color: var(--muted); border-color: var(--border); }
.unavailable-pricing .unavailable-check { display: flex; align-items: center; font-weight: 400; }
.unavailable-pricing p { display: flex; justify-content: space-between; background: var(--surface-soft); border-radius: 6px; padding: 8px; margin: 0; }
.settings-placeholder-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-bottom: 16px; }
@media (max-width: 640px) { .settings-placeholder-grid { grid-template-columns: minmax(0, 1fr); } }
</style>

<style scoped>
.users-layout .member-table { border-radius:8px; }
.users-layout .member-table th { background:var(--surface-soft); color:var(--text); }
.users-layout .audit-empty-cell .button-secondary { margin-inline-start:8px; }
.users-layout .admin-tools input { max-width:100%; }
</style>
