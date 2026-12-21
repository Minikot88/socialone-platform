import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { KeepAlive, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineAsyncComponent, defineComponent, mergeProps, nextTick, onMounted, onUnmounted, openBlock, ref, resolveComponent, resolveDynamicComponent, shallowRef, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderSlot, ssrRenderVNode } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { B as myAccountCopy, H as LocaleLink_default, J as locales, O as GameTypographyCover_default, Q as readDisplayTheme, V as _plugin_vue_export_helper_default, a as HomepageMarketsShowcase_default, d as HomepageMarketCards_default, g as selectFeaturedGames, q as localeCode, tt as useI18n, u as HomepageHero_default } from "../entry-server.js";
import { ArrowRight, Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, ExternalLink, Gamepad2, Gift, Globe2, Headphones, Heart, HelpCircle, Home, Layers, LayoutDashboard, Menu, MessageSquare, Moon, Newspaper, Search, ShieldCheck, ShoppingBag, ShoppingCart, Sparkles, Star, Sun, Tag, Ticket, UserRound, Wallet, X } from "lucide-vue-next";
import { t as usePreviewCopy } from "./preview-i18n-DsUbOcLE.js";
import { n as v49Screens } from "./screen-registry-hghrTgwo.js";
// src/preview/admin-data.ts
var adminSections = [{
	id: "admin",
	label: "ศูนย์จัดการ",
	pages: [
		{
			id: "overview",
			label: "ภาพรวมและ KPI"
		},
		{
			id: "orders",
			label: "คำสั่งซื้อ"
		},
		{
			id: "refunds",
			label: "คืนเงิน"
		},
		{
			id: "customers",
			label: "ลูกค้า"
		},
		{
			id: "roles",
			label: "บทบาทและสิทธิ์"
		},
		{
			id: "providers",
			label: "ผู้ให้บริการ 24term / 24Social"
		},
		{
			id: "sync-pricing",
			label: "ซิงก์และตั้งราคา"
		},
		{
			id: "catalog",
			label: "แคตตาล็อก 5 ตลาด"
		},
		{
			id: "affiliate",
			label: "Affiliate / ร้านค้า / Feed / ลิงก์"
		},
		{
			id: "wallet",
			label: "กระเป๋าเงิน"
		},
		{
			id: "payments",
			label: "การชำระเงิน"
		},
		{
			id: "ledger",
			label: "บัญชีแยกประเภท"
		},
		{
			id: "promotions",
			label: "โปรโมชัน"
		},
		{
			id: "vip",
			label: "สมาชิก VIP / Loyalty"
		},
		{
			id: "cms",
			label: "CMS"
		},
		{
			id: "media",
			label: "สื่อและไฟล์"
		},
		{
			id: "translation-seo",
			label: "คำแปลและ SEO"
		},
		{
			id: "support",
			label: "บริการช่วยเหลือ"
		},
		{
			id: "notifications",
			label: "การแจ้งเตือน"
		},
		{
			id: "analytics",
			label: "รายงาน"
		},
		{
			id: "audit",
			label: "บันทึกตรวจสอบ"
		},
		{
			id: "system",
			label: "สถานะระบบและสำรองข้อมูล"
		}
	]
}];
var makeRows = (rows) => rows.map(([id, name, detail, amount, status, updated]) => ({
	id,
	name,
	detail,
	amount,
	status,
	updated
}));
var adminDemoRows = {
	overview: makeRows([
		[
			"SO-48192",
			"คำสั่งซื้อเกม",
			"Mobile Legends · แพ็ก 86 Diamonds",
			"฿79",
			"กำลังดำเนินการ",
			"10:42"
		],
		[
			"SO-48191",
			"สินค้าดิจิทัล",
			"เติมเงินเกม · ตรวจสอบสถานะแล้ว",
			"฿149",
			"สำเร็จ",
			"10:38"
		],
		[
			"CS-2084",
			"คำขอช่วยเหลือ",
			"ติดตามสถานะรายการ",
			"—",
			"รอตอบกลับ",
			"10:31"
		]
	]),
	orders: makeRows([
		[
			"SO-48192",
			"Narin S.",
			"Mobile Legends · 86 Diamonds",
			"฿79",
			"กำลังดำเนินการ",
			"10:42"
		],
		[
			"SO-48191",
			"Mali K.",
			"Free Fire · 100 Diamonds",
			"฿149",
			"สำเร็จ",
			"10:38"
		],
		[
			"SO-48184",
			"Pim W.",
			"ROV · 100 คูปอง",
			"฿35",
			"รอตรวจสอบ",
			"09:56"
		]
	]),
	refunds: makeRows([[
		"RF-1028",
		"คำขอคืนเงิน",
		"SO-48130 · อยู่ระหว่างตรวจสอบ",
		"฿149",
		"รอตรวจสอบ",
		"10:12"
	], [
		"RF-1026",
		"คำขอคืนเงิน",
		"SO-48091 · ยังไม่ส่งมอบ",
		"฿79",
		"อนุมัติแล้ว",
		"เมื่อวาน"
	]]),
	customers: makeRows([
		[
			"CU-2048",
			"Narin S.",
			"narin@example.test · สมัคร 18 มิ.ย.",
			"12 รายการ",
			"ใช้งาน",
			"10:42"
		],
		[
			"CU-2031",
			"Mali K.",
			"mali@example.test · สมัคร 02 มิ.ย.",
			"8 รายการ",
			"ใช้งาน",
			"10:38"
		],
		[
			"CU-1910",
			"Pim W.",
			"pim@example.test · สมัคร 24 พ.ค.",
			"3 รายการ",
			"จำกัดชั่วคราว",
			"เมื่อวาน"
		]
	]),
	roles: makeRows([
		[
			"RL-01",
			"ผู้ดูแลระบบ",
			"จัดการระบบทั้งหมด · 2 บัญชี",
			"18 สิทธิ์",
			"เปิดใช้งาน",
			"15 ธ.ค."
		],
		[
			"RL-02",
			"ฝ่ายบริการลูกค้า",
			"เคสและข้อมูลคำสั่งซื้อ",
			"5 สิทธิ์",
			"เปิดใช้งาน",
			"15 ธ.ค."
		],
		[
			"RL-03",
			"ผู้ตรวจแคตตาล็อก",
			"ตรวจและส่งรายการเข้าคิวเผยแพร่",
			"4 สิทธิ์",
			"เปิดใช้งาน",
			"14 ธ.ค."
		]
	]),
	providers: makeRows([[
		"24term",
		"24term",
		"บัญชีทดสอบ · อ่านแคตตาล็อกเท่านั้น",
		"62 เกม",
		"เชื่อมต่อจำลอง",
		"09:30"
	], [
		"24social",
		"24Social",
		"บัญชีทดสอบ · อ่านแคตตาล็อกเท่านั้น",
		"350 บริการ",
		"เชื่อมต่อจำลอง",
		"09:28"
	]]),
	"sync-pricing": makeRows([
		[
			"SYNC-140",
			"ซิงก์แคตตาล็อกเกม",
			"24term · ซิงก์ตามเวลา · ตัวอย่าง",
			"62 เกม",
			"สำเร็จ",
			"09:30"
		],
		[
			"SYNC-139",
			"ซิงก์แคตตาล็อกโซเชียล",
			"24Social · ซิงก์ด้วยตนเอง · ตัวอย่าง",
			"350 บริการ",
			"สำเร็จ",
			"09:28"
		],
		[
			"PRICE-22",
			"ส่วนเพิ่มราคาเกม",
			"THB · คำนวณจากต้นทุนต่อแพ็กเกจ",
			"8%",
			"ฉบับร่าง",
			"15 ธ.ค."
		],
		[
			"PRICE-21",
			"ส่วนเพิ่มราคาโซเชียล",
			"THB · คำนวณจากอัตราต่อหน่วยที่ตรวจแล้ว",
			"12%",
			"รอตรวจสอบ",
			"14 ธ.ค."
		]
	]),
	catalog: makeRows([
		[
			"M01",
			"เติมเกม",
			"24term · เกมและแพ็กเกจ",
			"28",
			"เผยแพร่ 18",
			"10:20"
		],
		[
			"M02",
			"บริการโซเชียล",
			"24Social · บริการตัวอย่างสำหรับตรวจเผยแพร่",
			"16",
			"เผยแพร่ 12",
			"10:18"
		],
		[
			"M03",
			"ตลาดไอดีเกม",
			"ประกาศและหมวดหมู่ · ติดต่อผู้ลงประกาศ",
			"11",
			"เผยแพร่ 8",
			"10:14"
		],
		[
			"M04",
			"Gaming Gear",
			"สินค้า แบรนด์ และข้อเสนอร้านค้า Affiliate",
			"14",
			"เผยแพร่ 9",
			"10:10"
		],
		[
			"M05",
			"สมาชิกดิจิทัล",
			"แพ็กเกจและข้อเสนอ Affiliate ตามระยะเวลา",
			"9",
			"เผยแพร่ 6",
			"10:05"
		]
	]),
	affiliate: makeRows([
		[
			"AF-081",
			"ร้าน PixelPlay",
			"พาร์ตเนอร์อุปกรณ์เกมมิ่ง · ค่าคอมมิชชันตัวอย่าง",
			"4.5%",
			"ใช้งาน",
			"10:18"
		],
		[
			"AF-077",
			"ร้าน GameHub",
			"พาร์ตเนอร์สมาชิกดิจิทัล · รอตรวจเอกสาร",
			"—",
			"รอตรวจสอบ",
			"เมื่อวาน"
		],
		[
			"FEED-028",
			"Feed · PixelPlay",
			"อัปเดตข้อเสนอและราคาล่าสุด · ตัวอย่าง",
			"12 ข้อเสนอ",
			"สำเร็จ",
			"10:14"
		],
		[
			"LINK-192",
			"ลิงก์แนะนำ · Gaming Gear",
			"ตรวจ Link Health ในข้อมูลตัวอย่าง",
			"12 คลิก",
			"พร้อมใช้งาน",
			"10:09"
		],
		[
			"REPORT-12",
			"รายงานค่าคอมมิชชัน",
			"ค่าคอมมิชชันทดสอบ · รอบเดือนปัจจุบัน",
			"฿1,480",
			"ตัวอย่าง",
			"10:05"
		]
	]),
	wallet: makeRows([[
		"WL-2048",
		"Narin S.",
		"ยอดคงเหลือในบัญชีทดสอบ",
		"฿240.00",
		"TEST",
		"10:42"
	], [
		"WL-2031",
		"Mali K.",
		"ยอดคงเหลือในบัญชีทดสอบ",
		"฿85.00",
		"TEST",
		"10:38"
	]]),
	payments: makeRows([[
		"PM-9182",
		"QR จำลอง",
		"SO-48192 · ไม่ได้ส่งไปยังผู้ให้บริการ",
		"฿79",
		"รอชำระ",
		"10:42"
	], [
		"PM-9181",
		"ช่องทางทดสอบ",
		"SO-48191 · ข้อมูลตัวอย่าง",
		"฿149",
		"สำเร็จ",
		"10:38"
	]]),
	ledger: makeRows([[
		"LG-7781",
		"รายการบัญชี",
		"เครดิตจำลอง · WL-2048",
		"+฿20.00",
		"TEST",
		"10:32"
	], [
		"LG-7780",
		"รายการบัญชี",
		"เดบิตคำสั่งซื้อ · SO-48191",
		"-฿149.00",
		"TEST",
		"10:20"
	]]),
	promotions: makeRows([[
		"PR-042",
		"ต้อนรับสมาชิกใหม่",
		"ลด ฿10 · ขั้นต่ำ ฿100",
		"ใช้แล้ว 28 ครั้ง",
		"เปิดใช้งาน",
		"15 ธ.ค."
	], [
		"PR-039",
		"สุดสัปดาห์เกม",
		"ลด 5% · จำกัด 1 ครั้ง/คน",
		"ใช้แล้ว 64 ครั้ง",
		"ตั้งเวลา",
		"14 ธ.ค."
	]]),
	vip: makeRows([[
		"VIP-03",
		"Gold",
		"ยอดซื้อสะสม ฿5,000",
		"คืนแต้ม 3%",
		"เปิดใช้งาน",
		"15 ธ.ค."
	], [
		"VIP-02",
		"Silver",
		"ยอดซื้อสะสม ฿1,000",
		"คืนแต้ม 2%",
		"เปิดใช้งาน",
		"15 ธ.ค."
	]]),
	cms: makeRows([[
		"PAGE-TH-01",
		"หน้าแรก · ไทย",
		"หน้าแคมเปญหน้าร้าน",
		"แก้ไข 15 ธ.ค.",
		"เผยแพร่",
		"10:20"
	], [
		"NEWS-TH-08",
		"ประกาศบำรุงระบบ",
		"ฉบับร่าง · ยังไม่เผยแพร่",
		"แก้ไข 14 ธ.ค.",
		"ฉบับร่าง",
		"เมื่อวาน"
	]]),
	media: makeRows([[
		"AS-104",
		"ภาพปก Mobile Legends",
		"ตรวจสอบสิทธิ์ภาพก่อนเผยแพร่",
		"1.8 MB",
		"รอตรวจสอบ",
		"15 ธ.ค."
	], [
		"AS-101",
		"โลโก้ SocialOne",
		"ไฟล์แบรนด์",
		"240 KB",
		"อนุมัติแล้ว",
		"12 ธ.ค."
	]]),
	"translation-seo": makeRows([
		[
			"th-TH",
			"ภาษาไทย",
			"หน้าเกมและ FAQ",
			"98%",
			"พร้อมตรวจ",
			"10:20"
		],
		[
			"en-US",
			"English",
			"Storefront and FAQs",
			"94%",
			"พร้อมตรวจ",
			"10:18"
		],
		[
			"SEO-14",
			"คำอธิบายตลาดเกม",
			"ข้อมูลตัวอย่าง · canonical และ meta",
			"1 ภาษา",
			"ฉบับร่าง",
			"เมื่อวาน"
		]
	]),
	support: makeRows([[
		"CS-2084",
		"Narin S.",
		"ติดตามคำสั่งซื้อ SO-48192",
		"ปกติ",
		"รอตอบกลับ",
		"10:31"
	], [
		"CS-2079",
		"Mali K.",
		"สอบถามการชำระเงิน",
		"ปกติ",
		"กำลังดำเนินการ",
		"09:58"
	]]),
	notifications: makeRows([[
		"NT-882",
		"สถานะคำสั่งซื้อ",
		"แจ้งในระบบ · ผู้รับ 1 คน",
		"—",
		"ส่งแล้ว",
		"10:42"
	], [
		"NT-879",
		"ประกาศโปรโมชัน",
		"อีเมล · ตัวอย่างข้อความ",
		"—",
		"ฉบับร่าง",
		"09:20"
	]]),
	analytics: makeRows([[
		"RPT-15",
		"คำสั่งซื้อรายวัน",
		"ข้อมูลตัวอย่างจำลอง",
		"126 รายการ",
		"ตัวอย่าง",
		"15 ธ.ค."
	], [
		"RPT-14",
		"สรุปคืนเงิน",
		"ข้อมูลตัวอย่างจำลอง",
		"4 รายการ",
		"ตัวอย่าง",
		"14 ธ.ค."
	]]),
	audit: makeRows([[
		"AU-518",
		"ผู้ดูแลระบบ",
		"เปิดหน้าตั้งค่าราคา · ตัวอย่าง",
		"—",
		"บันทึกแล้ว",
		"10:18"
	], [
		"AU-516",
		"ฝ่ายบริการลูกค้า",
		"ดูคำสั่งซื้อ SO-48192 · ตัวอย่าง",
		"—",
		"บันทึกแล้ว",
		"10:11"
	]]),
	system: makeRows([
		[
			"WEB",
			"เว็บแอป",
			"สถานะตัวอย่างสำหรับหน้าพรีวิว",
			"—",
			"พร้อมใช้งาน",
			"10:30"
		],
		[
			"DB",
			"ฐานข้อมูล",
			"ไม่เชื่อมต่อในพรีวิว",
			"—",
			"ไม่ได้ตรวจสอบ",
			"—"
		],
		[
			"BACKUP",
			"สำรองข้อมูล",
			"ตั้งเวลาสำรองทุกวัน · ตัวอย่าง",
			"—",
			"กำหนดไว้",
			"15 ธ.ค."
		]
	])
};
var adminPageNotes = {
	providers: "ตัวอย่าง 24term และ 24Social แสดงข้อมูลจำลองเท่านั้น ไม่มีการเชื่อมต่อหรือส่งคำสั่งไปยังผู้ให้บริการ",
	"sync-pricing": "ราคาสาธิตปรับได้ในแบบฟอร์มนี้ และมีผลเฉพาะพรีวิวจนกว่าจะออกจากหน้านี้",
	wallet: "ยอดเงินเป็น TEST และเป็นข้อมูลสมมติ ไม่มีการฝาก ถอน หรือเคลื่อนย้ายเงินจริง",
	payments: "ช่องทางชำระเงินเป็นตัวอย่าง ไม่มีการสร้างรายการชำระเงินจริง",
	ledger: "บันทึกบัญชีและยอดเงินทั้งหมดเป็นข้อมูลจำลองสำหรับหน้าพรีวิว",
	media: "โปรดตรวจสอบสิทธิ์และแหล่งที่มาของไฟล์ก่อนเผยแพร่ทุกครั้ง",
	analytics: "รายงานนี้ใช้ข้อมูลตัวอย่างจำลอง ไม่ได้เชื่อมต่อข้อมูลลูกค้าหรือ analytics จริง",
	audit: "กิจกรรมและผู้ใช้ในรายการเป็นข้อมูลตัวอย่างสำหรับอ้างอิงหน้าจอเท่านั้น",
	system: "สถานะระบบและเวลาสำรองข้อมูลเป็นตัวอย่าง ไม่ได้ตรวจสอบโครงสร้างพื้นฐานจริง"
};
// src/preview/customer-data.ts
var customerSections = [{
	id: "customer",
	label: "บัญชีลูกค้า",
	pages: [
		{
			id: "entry",
			label: "เข้าสู่ระบบ"
		},
		{
			id: "register",
			label: "สมัครสมาชิก"
		},
		{
			id: "recovery",
			label: "กู้คืนบัญชี"
		},
		{
			id: "verification",
			label: "ทดลองหน้าการยืนยันบัญชี"
		},
		{
			id: "dashboard",
			label: "ภาพรวม"
		},
		{
			id: "profile",
			label: "โปรไฟล์"
		},
		{
			id: "security",
			label: "ความปลอดภัย"
		},
		{
			id: "preferences",
			label: "การตั้งค่า"
		},
		{
			id: "wallet",
			label: "กระเป๋า TEST"
		},
		{
			id: "deposit",
			label: "เติมเครดิต TEST"
		},
		{
			id: "cart",
			label: "ตะกร้า"
		},
		{
			id: "checkout",
			label: "ชำระเงิน"
		},
		{
			id: "orders",
			label: "คำสั่งซื้อ"
		},
		{
			id: "tracking",
			label: "ติดตามรายการ"
		},
		{
			id: "history",
			label: "ประวัติและคืนเงิน"
		},
		{
			id: "favorites",
			label: "รายการโปรด"
		},
		{
			id: "recent",
			label: "ดูล่าสุด"
		},
		{
			id: "membership",
			label: "สมาชิก VIP"
		},
		{
			id: "loyalty",
			label: "แต้มสะสม"
		},
		{
			id: "coupons",
			label: "คูปอง"
		},
		{
			id: "referral",
			label: "แนะนำเพื่อน"
		},
		{
			id: "notifications",
			label: "การแจ้งเตือน"
		},
		{
			id: "support",
			label: "ศูนย์ช่วยเหลือ"
		},
		{
			id: "privacy",
			label: "ข้อมูลและความเป็นส่วนตัว"
		}
	]
}];
var customerSample = {
	displayName: "ผู้เล่นตัวอย่าง",
	email: "sample@example.test",
	balance: 250,
	currency: "฿",
	cartPrice: 120,
	orders: [{
		id: "SO-DEMO-2048",
		item: "แพ็กเกจเกม · ตัวอย่าง",
		status: "กำลังดำเนินการ",
		date: "2026-12-15T05:00:00Z",
		amount: 120
	}, {
		id: "SO-DEMO-1982",
		item: "บัตรดิจิทัล · ตัวอย่าง",
		status: "สำเร็จ",
		date: "2026-12-12T05:00:00Z",
		amount: 80
	}],
	favorites: [
		{
			id: "magic-chess",
			title: "Magic Chess: Go Go",
			description: "เติมเกม",
			to: "/preview/games/details?game=45"
		},
		{
			id: "blood-strike",
			title: "Blood Strike",
			description: "เติมเกม",
			to: "/preview/games/details?game=43"
		},
		{
			id: "keyboard",
			title: "คีย์บอร์ดเกมมิ่ง",
			description: "อุปกรณ์เกมมิ่ง",
			to: "/preview/gear/catalog"
		}
	],
	recent: [{
		id: "valorant",
		title: "VALORANT",
		description: "วันนี้",
		to: "/preview/games/details?game=30"
	}, {
		id: "free-fire",
		title: "Free Fire",
		description: "เมื่อวาน",
		to: "/preview/games/details?game=29"
	}],
	notifications: [
		{
			id: "order",
			title: "คำสั่งซื้อ SO-DEMO-2048 กำลังดำเนินการ",
			category: "คำสั่งซื้อ · วันนี้",
			detail: "ตรวจความคืบหน้าล่าสุดของแพ็กเกจในหน้าติดตามรายการ",
			read: false
		},
		{
			id: "coupon",
			title: "คูปองต้อนรับ WELCOME-DEMO พร้อมใช้",
			category: "สิทธิประโยชน์ · วันนี้",
			detail: "ส่วนลดตัวอย่าง ฿20 สำหรับรายการที่มียอดตั้งแต่ ฿200",
			read: false
		},
		{
			id: "security",
			title: "ตั้งค่าการแจ้งเตือนความปลอดภัยได้แล้ว",
			category: "บัญชี · เมื่อวาน",
			detail: "ตรวจการแจ้งเตือนเข้าใช้งานใหม่ในเมนูความปลอดภัย",
			read: true
		}
	],
	tickets: [{
		id: "SUP-DEMO-52",
		topic: "payment",
		detail: "ขอตรวจสอบยอดเครดิตของรายการ SO-DEMO-2048"
	}]
};
// src/preview/PreviewShell.vue?vue&type=script&setup=true&lang.ts
var mobileQuery = "(max-width: 680px)";
var PreviewShell_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewShell",
	__ssrInlineRender: true,
	props: {
		section: {},
		page: {},
		sections: {},
		unifiedAccount: { type: Boolean }
	},
	setup(__props) {
		const props = __props;
		const storefrontSections = /* @__PURE__ */ new Set([
			"home",
			"games",
			"social",
			"accounts",
			"gear",
			"memberships"
		]);
		const marketDockIcons = {
			accounts: ShoppingBag,
			social: Layers,
			gear: Headphones,
			memberships: Tag
		};
		const drawerOpen = ref(false);
		const drawer = ref();
		const content = ref();
		ref();
		ref();
		const searchTerm = ref("");
		const dark = ref(false);
		let displayMode = "light";
		let systemTheme;
		const route = useRoute();
		useRouter();
		const { t } = useI18n();
		const { copy, sectionLabel, pageLabel } = usePreviewCopy();
		const activeLocale = computed(() => locales.find((item) => item.code === route.params.locale) || locales[0]);
		const shortLocale = computed(() => {
			const code = activeLocale.value?.code ?? "th";
			return code === "zh-hans" ? "简" : code === "zh-hant" ? "繁" : code.toUpperCase();
		});
		const currentSection = computed(() => props.sections.find((item) => item.id === props.section));
		const currentPage = computed(() => currentSection.value?.pages.find((item) => item.id === props.page));
		const pageIndex = computed(() => currentSection.value?.pages.findIndex((item) => item.id === props.page) ?? -1);
		const prevPage = computed(() => currentSection.value?.pages[pageIndex.value - 1]);
		const nextPage = computed(() => pageIndex.value >= 0 ? currentSection.value?.pages[pageIndex.value + 1] : void 0);
		const storefrontLayout = computed(() => storefrontSections.has(props.section));
		const portalDock = computed(() => props.section === "customer" || props.section === "admin");
		const footerSections = computed(() => props.sections.filter((item) => storefrontSections.has(item.id) && item.id !== "home"));
		const mobileMarket = computed(() => {
			const id = Object.hasOwn(marketDockIcons, props.section) ? props.section : "accounts";
			const item = props.sections.find((section) => section.id === id);
			return item ? {
				item,
				icon: marketDockIcons[id]
			} : void 0;
		});
		const footerHelp = [
			{
				to: "/preview/help/faq",
				label: "faq"
			},
			{
				to: "/preview/help/support",
				label: "support"
			},
			{
				to: "/preview/help/terms",
				label: "terms"
			},
			{
				to: "/preview/help/privacy",
				label: "privacy"
			}
		];
		const quickLinks = [
			{
				to: "/preview/customer/favorites",
				icon: Heart,
				name: "favorites"
			},
			{
				to: "/preview/customer/cart",
				icon: ShoppingCart,
				name: "cart"
			},
			{
				to: "/preview/customer/wallet",
				icon: Wallet,
				name: "testWallet"
			},
			{
				to: "/preview/customer/profile",
				icon: UserRound,
				name: "account"
			}
		];
		function quickLabel(name) {
			return name === "cart" ? t("ui.cart") : copy(name);
		}
		let drawerTrigger;
		function sectionUrl(item) {
			return item.id === "home" ? "/preview" : `/preview/${item.id}/${item.pages[0]?.id || "overview"}`;
		}
		function pageUrl(page) {
			const path = `/preview/${props.section}/${page.id}`;
			const game = route.query.game;
			if (props.section === "games" && ["details", "checkout"].includes(page.id) && typeof game === "string" && /^\d+$/.test(game)) return {
				path,
				query: { game }
			};
			const item = route.query.item;
			if ([
				"accounts",
				"social",
				"gear",
				"memberships"
			].includes(props.section) && [
				"details",
				"order",
				"contact",
				"compare"
			].includes(page.id) && typeof item === "string") return {
				path,
				query: { item }
			};
			return path;
		}
		function labelFor(page) {
			if (props.section === "customer" && page.id === "profile") return myAccountCopy(String(route.params.locale)).title;
			return pageLabel(props.section, page.id, page.label);
		}
		function closeDrawer(restoreFocus = true) {
			if (!drawerOpen.value) return;
			drawerOpen.value = false;
			const trigger = drawerTrigger;
			drawerTrigger = void 0;
			if (restoreFocus) nextTick(() => trigger?.focus({ preventScroll: true }));
		}
		function onDrawerPick() {
			if (!drawerOpen.value) return;
			closeDrawer(false);
			nextTick(() => content.value?.focus({ preventScroll: true }));
		}
		function onKeydown(event) {
			if (!drawerOpen.value) return;
			if (event.key === "Escape") {
				event.preventDefault();
				closeDrawer();
			} else if (event.key === "Tab") {
				const links = drawer.value?.querySelectorAll("a[href], button:not([disabled])");
				const first = links?.item(0);
				const last = links?.item(links.length - 1);
				if (!first || !last) return;
				if (!drawer.value?.contains(document.activeElement)) {
					event.preventDefault();
					(event.shiftKey ? last : first).focus();
				} else if (event.shiftKey && document.activeElement === first) {
					event.preventDefault();
					last.focus();
				} else if (!event.shiftKey && document.activeElement === last) {
					event.preventDefault();
					first.focus();
				}
			}
		}
		function onResize() {
			if (drawerOpen.value && !window.matchMedia(mobileQuery).matches) closeDrawer(false);
		}
		onMounted(() => {
			displayMode = readDisplayTheme(true) ?? "light";
			systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)");
			syncTheme();
			systemTheme?.addEventListener?.("change", syncTheme);
			window.addEventListener("socialone:display-theme", onDisplayTheme);
			window.addEventListener("keydown", onKeydown);
			window.addEventListener("resize", onResize);
		});
		onUnmounted(() => {
			systemTheme?.removeEventListener?.("change", syncTheme);
			window.removeEventListener("socialone:display-theme", onDisplayTheme);
			window.removeEventListener("keydown", onKeydown);
			window.removeEventListener("resize", onResize);
		});
		watch(() => route.fullPath, () => closeDrawer(false));
		function syncTheme() {
			dark.value = displayMode === "system" ? !!systemTheme?.matches : displayMode === "dark";
		}
		function onDisplayTheme(event) {
			const { mode, preview } = event.detail;
			if (!preview) return;
			displayMode = mode;
			syncTheme();
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({
				class: ["preview-shell", {
					"preview-shell--dark": dark.value,
					"preview-shell--storefront": storefrontLayout.value,
					"preview-shell--game": __props.section === "games"
				}],
				dir: activeLocale.value?.dir || "ltr"
			}, _attrs))}><a class="preview-skip" href="#preview-content"${ssrIncludeBooleanAttr(drawerOpen.value) ? " inert" : ""}>${ssrInterpolate(unref(copy)("skipContent"))}</a><header class="preview-topbar"${ssrIncludeBooleanAttr(drawerOpen.value) ? " inert" : ""}><div class="preview-topbar-inner"><div class="preview-brandline"><button class="preview-icon-button preview-menu-button" type="button"${ssrRenderAttr("aria-expanded", drawerOpen.value)} aria-controls="preview-route-drawer"${ssrRenderAttr("aria-label", unref(copy)("openMenu"))}>`);
			_push(ssrRenderComponent(unref(Menu), { "aria-hidden": "true" }, null, _parent));
			_push(`</button>`);
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "preview-brand",
				to: "/preview"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<span class="preview-brand-mark"${_scopeId}>`);
						_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(`</span><span class="preview-wordmark"${_scopeId}>Social<b${_scopeId}>One</b></span>`);
					} else return [createVNode("span", { class: "preview-brand-mark" }, [createVNode(unref(Gamepad2), { "aria-hidden": "true" })]), createVNode("span", { class: "preview-wordmark" }, [createTextVNode("Social"), createVNode("b", null, "One")])];
				}),
				_: 1
			}, _parent));
			_push(`</div><nav class="preview-section-tabs"${ssrRenderAttr("aria-label", unref(copy)("mainNavigation"))}><!--[-->`);
			ssrRenderList(__props.sections, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.id,
					to: sectionUrl(item),
					class: { active: item.id === __props.section },
					"aria-current": item.id === __props.section ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(sectionLabel)(item.id, item.label))}`);
						else return [createTextVNode(toDisplayString(unref(sectionLabel)(item.id, item.label)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav><div class="preview-top-actions"><button class="preview-icon-button preview-search-link" type="button" aria-haspopup="dialog"${ssrRenderAttr("title", unref(t)("ui.searchGames"))}${ssrRenderAttr("aria-label", unref(t)("ui.searchGames"))}>`);
			_push(ssrRenderComponent(unref(Search), { "aria-hidden": "true" }, null, _parent));
			_push(`</button>`);
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "preview-icon-button preview-notification-link",
				to: "/preview/customer/notifications",
				title: unref(t)("ui.notifications"),
				"aria-label": unref(t)("ui.notifications")
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(Bell), { "aria-hidden": "true" }, null, _parent, _scopeId));
					else return [createVNode(unref(Bell), { "aria-hidden": "true" })];
				}),
				_: 1
			}, _parent));
			_push(`<label class="preview-language-control">`);
			_push(ssrRenderComponent(unref(Globe2), { "aria-hidden": "true" }, null, _parent));
			_push(`<span class="preview-language-short" aria-hidden="true"><b>${ssrInterpolate(shortLocale.value)}</b>`);
			_push(ssrRenderComponent(unref(ChevronDown), null, null, _parent));
			_push(`</span><select class="preview-language"${ssrRenderAttr("value", activeLocale.value?.code)}${ssrRenderAttr("aria-label", unref(copy)("chooseLanguage"))}><!--[-->`);
			ssrRenderList(unref(locales), (item) => {
				_push(`<option${ssrRenderAttr("value", item.code)}${ssrRenderAttr("lang", item.htmlLang)}${ssrRenderAttr("dir", item.dir)}>${ssrInterpolate(item.code === activeLocale.value?.code ? "✓ " : "")}${ssrInterpolate(item.nativeName)}</option>`);
			});
			_push(`<!--]--></select></label><button class="preview-icon-button preview-theme-button" type="button"${ssrRenderAttr("aria-pressed", dark.value)}${ssrRenderAttr("aria-label", dark.value ? unref(copy)("switchToLight") : unref(copy)("switchToDark"))}${ssrRenderAttr("title", dark.value ? unref(copy)("lightMode") : unref(copy)("darkMode"))}>`);
			if (dark.value) _push(ssrRenderComponent(unref(Sun), { "aria-hidden": "true" }, null, _parent));
			else _push(ssrRenderComponent(unref(Moon), { "aria-hidden": "true" }, null, _parent));
			_push(`</button><!--[-->`);
			ssrRenderList(quickLinks, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.to,
					to: item.to,
					class: ["preview-icon-button preview-utility-link", { "preview-cart-link": item.name === "cart" }],
					title: quickLabel(item.name),
					"aria-label": quickLabel(item.name)
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
						else return [(openBlock(), createBlock(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }))];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></div></div></header><dialog class="preview-search-dialog" aria-labelledby="preview-search-title"><form><div class="preview-search-title"><h2 id="preview-search-title">${ssrInterpolate(unref(t)("ui.searchGames"))}</h2><button class="preview-icon-button" type="button"${ssrRenderAttr("aria-label", unref(copy)("closeMenu"))}>`);
			_push(ssrRenderComponent(unref(X), { "aria-hidden": "true" }, null, _parent));
			_push(`</button></div><div class="preview-fields"><input${ssrRenderAttr("value", searchTerm.value)} type="search"${ssrRenderAttr("aria-label", unref(t)("ui.searchGames"))} maxlength="90" autofocus required></div><div class="preview-actions"><button type="submit" class="primary">`);
			_push(ssrRenderComponent(unref(Search), {
				"aria-hidden": "true",
				size: 15
			}, null, _parent));
			_push(`${ssrInterpolate(unref(t)("common.search"))}</button></div></form></dialog><div class="${ssrRenderClass([{
				"preview-layout--storefront": storefrontLayout.value,
				"preview-layout--home": __props.section === "home",
				"preview-layout--account": __props.unifiedAccount,
				"preview-layout--membership": __props.section === "memberships"
			}, "preview-layout"])}">`);
			if (drawerOpen.value) _push(`<button class="preview-scrim"${ssrRenderAttr("aria-label", unref(copy)("closeMenu"))} tabindex="-1" type="button"></button>`);
			else _push(`<!---->`);
			_push(`<aside id="preview-route-drawer" class="${ssrRenderClass([{ "preview-sidebar--open": drawerOpen.value }, "preview-sidebar"])}"${ssrRenderAttr("role", drawerOpen.value ? "dialog" : void 0)}${ssrRenderAttr("aria-modal", drawerOpen.value ? true : void 0)}${ssrRenderAttr("aria-label", unref(copy)("sectionNavigation"))}><div class="preview-drawer-heading"><span class="preview-brand"><span class="preview-brand-mark">`);
			_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
			_push(`</span><span class="preview-wordmark">Social<b>One</b></span></span><button class="preview-icon-button" type="button"${ssrRenderAttr("aria-label", unref(copy)("closeMenu"))}>`);
			_push(ssrRenderComponent(unref(X), { "aria-hidden": "true" }, null, _parent));
			_push(`</button></div><nav class="preview-drawer-sections"${ssrRenderAttr("aria-label", unref(copy)("mainNavigation"))}><!--[-->`);
			ssrRenderList(__props.sections, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.id,
					to: sectionUrl(item),
					"aria-current": item.id === __props.section ? "page" : void 0,
					onClick: onDrawerPick
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(sectionLabel)(item.id, item.label))}`);
						else return [createTextVNode(toDisplayString(unref(sectionLabel)(item.id, item.label)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav>`);
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "preview-drawer-notifications",
				to: "/preview/customer/notifications",
				onClick: onDrawerPick
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Bell), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(` ${ssrInterpolate(unref(copy)("notices"))}`);
					} else return [createVNode(unref(Bell), { "aria-hidden": "true" }), createTextVNode(" " + toDisplayString(unref(copy)("notices")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`<div class="preview-drawer-utility"><!--[-->`);
			ssrRenderList(quickLinks, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.to,
					to: item.to,
					onClick: onDrawerPick
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
							_push(` ${ssrInterpolate(quickLabel(item.name))}`);
						} else return [(openBlock(), createBlock(resolveDynamicComponent(item.icon), { "aria-hidden": "true" })), createTextVNode(" " + toDisplayString(quickLabel(item.name)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></div><div class="preview-side-heading"><strong>${ssrInterpolate(unref(sectionLabel)(__props.section, currentSection.value?.label || unref(copy)("preview")))}</strong></div><nav class="preview-page-list"${ssrRenderAttr("aria-label", unref(copy)("pageNavigation"))}><!--[-->`);
			ssrRenderList(currentSection.value?.pages || [], (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.id,
					to: pageUrl(item),
					class: { active: item.id === __props.page },
					"aria-current": item.id === __props.page ? "page" : void 0,
					onClick: onDrawerPick
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span${_scopeId}>${ssrInterpolate(labelFor(item))}</span>`);
							if (item.id === __props.page) _push(ssrRenderComponent(unref(ChevronRight), {
								class: "preview-current-mark",
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							else _push(`<!---->`);
						} else return [createVNode("span", null, toDisplayString(labelFor(item)), 1), item.id === __props.page ? (openBlock(), createBlock(unref(ChevronRight), {
							key: 0,
							class: "preview-current-mark",
							"aria-hidden": "true"
						})) : createCommentVNode("", true)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav></aside><main class="preview-main"${ssrIncludeBooleanAttr(drawerOpen.value) ? " inert" : ""}><div class="preview-context">`);
			_push(ssrRenderComponent(unref(ShieldCheck), {
				class: "preview-context-icon",
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<strong>${ssrInterpolate(unref(copy)("previewContext"))}</strong><p>${ssrInterpolate(unref(copy)("previewDisclaimer"))}</p></div>`);
			if (__props.section !== "home" && !__props.unifiedAccount) {
				_push(`<nav class="preview-breadcrumb"${ssrRenderAttr("aria-label", unref(copy)("breadcrumbs"))}>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: "/preview" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("home"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("home")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(unref(ChevronRight), { "aria-hidden": "true" }, null, _parent));
				_push(`<span>${ssrInterpolate(unref(sectionLabel)(__props.section, currentSection.value?.label || unref(copy)("preview")))}</span>`);
				_push(ssrRenderComponent(unref(ChevronRight), { "aria-hidden": "true" }, null, _parent));
				_push(`<strong>${ssrInterpolate(currentPage.value ? labelFor(currentPage.value) : unref(copy)("overview"))}</strong></nav>`);
			} else _push(`<!---->`);
			_push(`<div id="preview-content" class="preview-content" tabindex="-1">`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent);
			_push(`</div>`);
			if (!__props.unifiedAccount) {
				_push(`<nav class="preview-footer-nav"${ssrRenderAttr("aria-label", `${unref(copy)("previous")} / ${unref(copy)("next")}`)}>`);
				if (prevPage.value) _push(ssrRenderComponent(LocaleLink_default, {
					to: pageUrl(prevPage.value),
					class: "preview-footer-link"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="preview-footer-arrow"${_scopeId}>`);
							_push(ssrRenderComponent(unref(ChevronLeft), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`</span><span class="preview-footer-label"${_scopeId}><small${_scopeId}>${ssrInterpolate(unref(copy)("previous"))}</small><b${_scopeId}>${ssrInterpolate(labelFor(prevPage.value))}</b></span>`);
						} else return [createVNode("span", { class: "preview-footer-arrow" }, [createVNode(unref(ChevronLeft), { "aria-hidden": "true" })]), createVNode("span", { class: "preview-footer-label" }, [createVNode("small", null, toDisplayString(unref(copy)("previous")), 1), createVNode("b", null, toDisplayString(labelFor(prevPage.value)), 1)])];
					}),
					_: 1
				}, _parent));
				else _push(`<span></span>`);
				if (nextPage.value) _push(ssrRenderComponent(LocaleLink_default, {
					to: pageUrl(nextPage.value),
					class: "preview-footer-link preview-footer-link--next"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="preview-footer-label"${_scopeId}><small${_scopeId}>${ssrInterpolate(unref(copy)("next"))}</small><b${_scopeId}>${ssrInterpolate(labelFor(nextPage.value))}</b></span><span class="preview-footer-arrow"${_scopeId}>`);
							_push(ssrRenderComponent(unref(ChevronRight), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`</span>`);
						} else return [createVNode("span", { class: "preview-footer-label" }, [createVNode("small", null, toDisplayString(unref(copy)("next")), 1), createVNode("b", null, toDisplayString(labelFor(nextPage.value)), 1)]), createVNode("span", { class: "preview-footer-arrow" }, [createVNode(unref(ChevronRight), { "aria-hidden": "true" })])];
					}),
					_: 1
				}, _parent));
				else _push(ssrRenderComponent(LocaleLink_default, {
					to: "/",
					class: "preview-footer-link preview-footer-link--next"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="preview-footer-label"${_scopeId}><small${_scopeId}>${ssrInterpolate(unref(copy)("backHome"))}</small><b${_scopeId}>${ssrInterpolate(unref(copy)("store"))}</b></span><span class="preview-footer-arrow"${_scopeId}>`);
							_push(ssrRenderComponent(unref(ExternalLink), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`</span>`);
						} else return [createVNode("span", { class: "preview-footer-label" }, [createVNode("small", null, toDisplayString(unref(copy)("backHome")), 1), createVNode("b", null, toDisplayString(unref(copy)("store")), 1)]), createVNode("span", { class: "preview-footer-arrow" }, [createVNode(unref(ExternalLink), { "aria-hidden": "true" })])];
					}),
					_: 1
				}, _parent));
				_push(`</nav>`);
			} else _push(`<!---->`);
			_push(`</main></div><footer class="preview-bottomline"${ssrIncludeBooleanAttr(drawerOpen.value) ? " inert" : ""}><div class="preview-bottomline-inner"><div class="preview-footer-brand">`);
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "preview-brand",
				to: "/preview"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<span class="preview-brand-mark"${_scopeId}>`);
						_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(`</span><span class="preview-wordmark"${_scopeId}>Social<b${_scopeId}>One</b></span>`);
					} else return [createVNode("span", { class: "preview-brand-mark" }, [createVNode(unref(Gamepad2), { "aria-hidden": "true" })]), createVNode("span", { class: "preview-wordmark" }, [createTextVNode("Social"), createVNode("b", null, "One")])];
				}),
				_: 1
			}, _parent));
			_push(`<small>© SocialOne</small></div><nav${ssrRenderAttr("aria-label", unref(copy)("store"))}><!--[-->`);
			ssrRenderList(footerSections.value, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.id,
					to: sectionUrl(item)
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(sectionLabel)(item.id, item.label))}`);
						else return [createTextVNode(toDisplayString(unref(sectionLabel)(item.id, item.label)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav><nav${ssrRenderAttr("aria-label", unref(copy)("help"))}><!--[-->`);
			ssrRenderList(footerHelp, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.to,
					to: item.to
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)(item.label))}`);
						else return [createTextVNode(toDisplayString(unref(copy)(item.label)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]-->`);
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/stories/promotions" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(copy)("promotions"))}`);
					else return [createTextVNode(toDisplayString(unref(copy)("promotions")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/stories/news" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(t)("common.news"))}`);
					else return [createTextVNode(toDisplayString(unref(t)("common.news")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/stories/events" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(t)("common.events"))}`);
					else return [createTextVNode(toDisplayString(unref(t)("common.events")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</nav></div></footer><nav class="preview-mobile-nav"${ssrRenderAttr("aria-label", unref(copy)("quickNavigation"))}${ssrIncludeBooleanAttr(drawerOpen.value) ? " inert" : ""}>`);
			_push(ssrRenderComponent(LocaleLink_default, {
				to: "/preview",
				"aria-current": __props.section === "home" ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Home), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("home"))}</span>`);
					} else return [createVNode(unref(Home), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("home")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: "/preview/games/catalog",
				"aria-current": __props.section === "games" ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("games"))}</span>`);
					} else return [createVNode(unref(Gamepad2), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("games")), 1)];
				}),
				_: 1
			}, _parent));
			if (portalDock.value) {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(LocaleLink_default, {
					to: "/preview/customer/profile",
					"aria-current": __props.section === "customer" ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("account"))}</span>`);
						} else return [createVNode(unref(UserRound), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("account")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, {
					to: "/preview/admin/overview",
					"aria-current": __props.section === "admin" ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(LayoutDashboard), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("admin"))}</span>`);
						} else return [createVNode(unref(LayoutDashboard), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("admin")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<button type="button"${ssrRenderAttr("aria-expanded", drawerOpen.value)} aria-controls="preview-route-drawer">`);
				_push(ssrRenderComponent(unref(Menu), { "aria-hidden": "true" }, null, _parent));
				_push(`<span>${ssrInterpolate(unref(copy)("menu"))}</span></button><!--]-->`);
			} else {
				_push(`<!--[-->`);
				if (mobileMarket.value) _push(ssrRenderComponent(LocaleLink_default, {
					to: sectionUrl(mobileMarket.value.item),
					"aria-current": __props.section === mobileMarket.value.item.id ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(mobileMarket.value.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
							_push(`<span${_scopeId}>${ssrInterpolate(unref(sectionLabel)(mobileMarket.value.item.id, mobileMarket.value.item.label))}</span>`);
						} else return [(openBlock(), createBlock(resolveDynamicComponent(mobileMarket.value.icon), { "aria-hidden": "true" })), createVNode("span", null, toDisplayString(unref(sectionLabel)(mobileMarket.value.item.id, mobileMarket.value.item.label)), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(ssrRenderComponent(LocaleLink_default, {
					to: "/preview/stories/promotions",
					"aria-current": __props.section === "stories" && __props.page === "promotions" ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Tag), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("promotions"))}</span>`);
						} else return [createVNode(unref(Tag), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("promotions")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, {
					to: "/preview/help/support",
					"aria-current": __props.section === "help" ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Headphones), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(copy)("help"))}</span>`);
						} else return [createVNode(unref(Headphones), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("help")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<!--]-->`);
			}
			_push(`</nav></div>`);
		};
	}
});
// src/preview/PreviewShell.vue
var _sfc_setup$2 = PreviewShell_vue_vue_type_script_setup_true_lang_default.setup;
PreviewShell_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewShell.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var PreviewShell_default = PreviewShell_vue_vue_type_script_setup_true_lang_default;
// src/assets/editorial/sample-reviewing-a-close-match.webp
var sample_reviewing_a_close_match_default = "/v4/assets/sample-reviewing-a-close-match-CeGcradi.webp";
// src/assets/editorial/sample-controller-comfort.webp
var sample_controller_comfort_default = "/v4/assets/sample-controller-comfort-CUt-7RyD.webp";
// src/assets/editorial/sample-rainy-day-arcade.webp
var sample_rainy_day_arcade_default = "/v4/assets/sample-rainy-day-arcade-b_leuXNT.webp";
// src/assets/editorial/sample-team-voice-etiquette.webp
var sample_team_voice_etiquette_default = "/v4/assets/sample-team-voice-etiquette-CyZosu_P.webp";
// src/assets/editorial/sample-friends-game-night.webp
var sample_friends_game_night_default = "/v4/assets/sample-friends-game-night-BrJpWwT-.webp";
// src/assets/editorial/sample-weekend-savings.webp
var sample_weekend_savings_default = "/v4/assets/sample-weekend-savings-DieAGgIz.webp";
// src/assets/editorial/sample-new-season-budget.webp
var sample_new_season_budget_default = "/v4/assets/sample-new-season-budget-BT9896T8.webp";
// src/assets/editorial/sample-skin-lantern-patrol.webp
var sample_skin_lantern_patrol_default = "/v4/assets/sample-skin-lantern-patrol-KVxL-EuB.webp";
// src/assets/editorial/sample-skin-rain-kite.webp
var sample_skin_rain_kite_default = "/v4/assets/sample-skin-rain-kite-DR04EYIY.webp";
// src/assets/editorial/sample-community-map-workshop.webp
var sample_community_map_workshop_default = "/v4/assets/sample-community-map-workshop-D-qNuYqy.webp";
// src/preview/content-data.ts
var contentSections = [{
	id: "stories",
	label: "ข่าวและกิจกรรม",
	pages: [
		{
			id: "promotions",
			label: "โปรโมชั่น"
		},
		{
			id: "news",
			label: "ข่าวเกม"
		},
		{
			id: "skins",
			label: "สกินใหม่"
		},
		{
			id: "events",
			label: "กิจกรรม"
		},
		{
			id: "calendar",
			label: "ปฏิทิน"
		},
		{
			id: "articles",
			label: "บทความ"
		}
	]
}, {
	id: "help",
	label: "ช่วยเหลือ",
	pages: [
		{
			id: "faq",
			label: "คำถามที่พบบ่อย"
		},
		{
			id: "contact",
			label: "ติดต่อเรา"
		},
		{
			id: "support",
			label: "ศูนย์ช่วยเหลือ"
		},
		{
			id: "terms",
			label: "เงื่อนไขการใช้บริการ"
		},
		{
			id: "privacy",
			label: "ความเป็นส่วนตัว"
		},
		{
			id: "refunds",
			label: "แนวทางคืนเงิน"
		},
		{
			id: "affiliate",
			label: "การเปิดเผย Affiliate"
		}
	]
}];
var editorialStories = [
	{
		id: "weekend-budget",
		type: "promotions",
		title: "สุดสัปดาห์เล่นเกมงบสบาย",
		readingTime: 3,
		image: sample_weekend_savings_default,
		summary: "ใช้รายการโปรดเทียบแพ็กเกจ และตั้งงบที่เหมาะกับเกมที่เล่นประจำ",
		body: ["เริ่มจากดูจำนวนหน่วยที่ต้องการใช้จริง แล้วเทียบยอดจ่ายของแต่ละแพ็กเกจในหน้ารายละเอียด แพ็กเกจราคาต่ำที่สุดอาจมีจำนวนหน่วยไม่พอกับที่ตั้งใจไว้", "บันทึกเกมที่กำลังเปรียบเทียบไว้ แล้วกลับไปตรวจราคาและสถานะของแพ็กเกจจากหน้าเกมก่อนตัดสินใจ"]
	},
	{
		id: "season-spend",
		type: "promotions",
		title: "วางงบสำหรับซีซันใหม่",
		readingTime: 4,
		image: sample_new_season_budget_default,
		summary: "แยกสิ่งที่อยากได้ทันทีจากรายการที่ค่อยกลับมาพิจารณาได้",
		body: ["จดราคาของไอเทมที่สนใจทั้งหมดไว้ก่อน แล้วเลือกซื้อทีละอย่างตามความถี่ที่เล่นและงบที่กำหนดไว้"]
	},
	{
		id: "team-night",
		type: "news",
		title: "เตรียมทีมสำหรับค่ำคืนเล่นเกม",
		readingTime: 4,
		image: sample_friends_game_night_default,
		summary: "ไอเดียจัดตารางกับเพื่อนและตั้งค่าห้องเสียงให้คุยกันได้ชัด",
		body: ["ตกลงรอบเริ่มและรอบพักก่อนเปิดห้อง หากทีมมีเวลาไม่ตรงกันให้เริ่มจากโหมดสั้น แล้วค่อยเปลี่ยนเป็นโหมดที่ใช้เวลานานเมื่อสมาชิกมาครบ", "ทดสอบไมค์ก่อนเริ่มแมตช์และตั้งคำเรียกตำแหน่งให้ตรงกัน ใช้ข้อความสั้นที่บอกทั้งตำแหน่งและสิ่งที่อยากให้เพื่อนช่วย"]
	},
	{
		id: "match-review",
		type: "news",
		title: "ย้อนดูแมตช์สูสีให้ได้บทเรียน",
		readingTime: 6,
		image: sample_reviewing_a_close_match_default,
		summary: "เลือกดูช่วงตัดสินใจสำคัญ แล้วจดว่าทีมเห็นข้อมูลอะไรในตอนนั้น",
		body: ["เลือกช่วงสั้นก่อนผลของการตัดสินใจปรากฏ เปรียบเทียบทางเลือกที่ทำได้จริงในจังหวะนั้น และหยิบหนึ่งข้อไปลองในแมตช์ถัดไป"]
	},
	{
		id: "lantern-patrol",
		type: "skins",
		title: "Lantern Patrol",
		readingTime: 3,
		image: sample_skin_lantern_patrol_default,
		summary: "คอนเซปต์ชุดนักสำรวจยามค่ำคืน ใช้สีอำพันตัดกับน้ำเงินเข้ม",
		body: ["คอนเซปต์สมมติเน้นโทนเย็นของเมืองหลังพระอาทิตย์ตก และใช้แสงอุ่นที่ตะเกียงเป็นจุดเด่น ภาพถ่ายตะเกียงประกอบเรื่องเป็นภาพสร้างบรรยากาศ"]
	},
	{
		id: "rain-kite",
		type: "skins",
		title: "Rain Kite",
		readingTime: 3,
		image: sample_skin_rain_kite_default,
		summary: "คอนเซปต์สีและลายผ้าสำหรับนักเดินทางในช่วงลมทะเล",
		body: ["คอนเซปต์สมมติใช้ริ้วผ้าที่พริ้วตามลมเพื่อสื่อถึงการเคลื่อนไหว ภาพว่าวประกอบเรื่องเป็นภาพสร้างบรรยากาศ"]
	},
	{
		id: "arcade-night",
		type: "events",
		title: "คืนอาร์เคดกับเพื่อน",
		readingTime: 2,
		image: sample_rainy_day_arcade_default,
		day: "2026-12-19",
		hour: "19:00",
		summary: "รอบตัวอย่างสำหรับกลุ่มเพื่อนที่อยากสลับลองหลายโหมดในคืนเดียว",
		body: ["ตัวอย่างรอบ 90 นาทีสำหรับกลุ่มเล็ก เริ่มด้วยโหมดสั้นสามรอบ แล้วเลือกรอบสุดท้ายด้วยการโหวตของกลุ่ม"]
	},
	{
		id: "map-night",
		type: "events",
		title: "ฝึกอ่านแผนที่เป็นทีม",
		readingTime: 2,
		image: sample_community_map_workshop_default,
		day: "2026-12-20",
		hour: "18:30",
		summary: "รอบตัวอย่างสำหรับซ้อมสื่อสารเส้นทางและวางจุดนัดหมาย",
		body: ["แบ่งบทบาทเป็นผู้บอกทางและผู้สรุปตำแหน่ง ให้แต่ละคนอธิบายเส้นทางของตัวเอง แล้วเทียบกับภาพรวมในตอนท้าย"]
	},
	{
		id: "comfort",
		type: "articles",
		title: "จัดมุมเล่นเกมให้สบายมือ",
		readingTime: 5,
		image: sample_controller_comfort_default,
		summary: "ลองปรับความสูงของโต๊ะและตำแหน่งวางมือก่อนเลือกอุปกรณ์ใหม่",
		body: ["ขยับอุปกรณ์ให้อยู่ในระยะหยิบโดยไม่ต้องยื่นไหล่ ลองขยับตำแหน่งทีละอย่างเพื่อหาตำแหน่งที่ใช้ได้ทั้งการเล่นและงานอื่นบนโต๊ะ"]
	},
	{
		id: "voice-chat",
		type: "articles",
		title: "ตั้งเสียงคุยทีมให้ฟังชัด",
		readingTime: 5,
		image: sample_team_voice_etiquette_default,
		summary: "ทดสอบระดับเสียงก่อนเล่นจริง และแยกปุ่มเปิดไมค์จากปุ่มที่ใช้บ่อย",
		body: ["ให้เพื่อนช่วยฟังระดับเสียงในห้องส่วนตัวก่อนเริ่ม ลดเสียงแจ้งเตือนที่ไม่จำเป็น และวางปุ่มเปิดไมค์ในจุดที่มือกดถึงง่าย"]
	}
];
var helpQuestions = [
	{
		id: "packages",
		category: "orders",
		title: "ทดลองเลือกแพ็กเกจได้อย่างไร?",
		answer: "เปิดตลาดเติมเกม เลือกเกมและแพ็กเกจ จากนั้นเปิดสรุปรายการเพื่อตรวจเกม จำนวน และยอดรวมก่อนดำเนินการ"
	},
	{
		id: "identifier",
		category: "orders",
		title: "ควรทำอย่างไรเมื่อไม่แน่ใจว่า UID ถูกต้อง?",
		answer: "เทียบชื่อเกมและ UID กับหน้าโปรไฟล์ในเกมอีกครั้ง หากเกมแยกเซิร์ฟเวอร์ ให้เลือกเซิร์ฟเวอร์ตามคำแนะนำบนหน้ารายละเอียดเกม"
	},
	{
		id: "credits",
		category: "payments",
		title: "ยอดเงินใน Preview เป็นยอดเงินจริงหรือไม่?",
		answer: "Wallet และประวัติใน Preview ใช้เครดิตตัวอย่างเพื่อทดลองขั้นตอน ตัวเลขเหล่านี้ไม่ถูกบันทึกในบัญชีจริง"
	},
	{
		id: "refunds",
		category: "payments",
		title: "ตรวจคำขอคืนเงินได้ที่ไหน?",
		answer: "เปิดประวัติคำสั่งซื้อ แล้วเลือกรายการที่ต้องการตรวจ ใช้เลขอ้างอิงของรายการเมื่อติดต่อฝ่ายช่วยเหลือ"
	},
	{
		id: "seller",
		category: "accounts",
		title: "ตลาดไอดีเกมติดต่อผู้ขายอย่างไร?",
		answer: "เปิดประกาศแล้วตรวจรายละเอียด ผู้ซื้อกับผู้ลงประกาศติดต่อกันภายนอก การซื้อขายและโอนบัญชีไม่อยู่ในขั้นตอนชำระเงินของ SocialOne"
	},
	{
		id: "password",
		category: "accounts",
		title: "ควรให้รหัสผ่านกับฝ่ายช่วยเหลือหรือไม่?",
		answer: "ใช้เลขอ้างอิงและคำอธิบายปัญหาในการติดต่อฝ่ายช่วยเหลือ เก็บรหัสผ่านและรหัสยืนยันไว้กับตัวเอง"
	}
];
var previewPolicies = {
	terms: {
		title: "เงื่อนไขการใช้บริการ",
		intro: "ข้อควรตรวจสอบก่อนเลือกแพ็กเกจ ประกาศ หรือข้อเสนอจากผู้ขายภายนอก",
		sections: [
			{
				title: "ก่อนยืนยันรายการ",
				text: "ตรวจเกม แพ็กเกจ ภูมิภาค และข้อมูลผู้เล่นตามที่หน้ารายละเอียดแสดง รายการใน Preview มีไว้สำหรับทดลองขั้นตอน"
			},
			{
				title: "ประกาศและข้อเสนอภายนอก",
				text: "ตรวจเงื่อนไขผู้ให้บริการ เกม และผู้ลงประกาศจากต้นทางก่อนติดต่อ ไม่มีขั้นตอนชำระเงินผ่าน SocialOne ในตลาดประกาศไอดีเกม"
			},
			{
				title: "เมื่อพบข้อมูลที่คลาดเคลื่อน",
				text: "เปิดคำร้องช่วยเหลือพร้อมชื่อหน้าที่พบปัญหา รายละเอียดผู้ให้บริการ และเลขอ้างอิงถ้ามี"
			}
		]
	},
	privacy: {
		title: "ความเป็นส่วนตัว",
		intro: "แนวทางใช้ข้อมูลตัวอย่างและช่องทางขอความช่วยเหลือด้านข้อมูลส่วนบุคคล",
		sections: [
			{
				title: "ข้อมูลระหว่างทดลอง",
				text: "ใช้ UID และรายละเอียดที่สร้างขึ้นสำหรับทดสอบ ฟอร์มใน Preview แสดงผลในหน้าปัจจุบันโดยไม่มีการส่งคำร้องหรือบันทึกข้อมูลบัญชี"
			},
			{
				title: "การแชร์ข้อมูล",
				text: "เลือกให้เฉพาะข้อมูลที่ช่วยตรวจสอบปัญหา หลีกเลี่ยงการส่งรหัสผ่าน รหัสยืนยัน หรือรายละเอียดการชำระเงิน"
			},
			{
				title: "เมื่อเปิดเว็บไซต์ภายนอก",
				text: "ตรวจนโยบายความเป็นส่วนตัวของปลายทางก่อนลงชื่อเข้าใช้หรือกรอกข้อมูล"
			}
		]
	},
	refunds: {
		title: "แนวทางคืนเงิน",
		intro: "ขั้นตอนตรวจสถานะและเตรียมข้อมูลสำหรับขอความช่วยเหลือเรื่องรายการ",
		sections: [
			{
				title: "ตรวจสถานะรายการ",
				text: "ดูสถานะล่าสุดและเลขอ้างอิงจากหน้าประวัติ รายการที่อยู่ระหว่างดำเนินการอาจต้องรอการยืนยันจากผู้ให้บริการ"
			},
			{
				title: "เพิ่มรายละเอียดในคำร้อง",
				text: "ระบุชื่อเกมหรือบริการ เลขอ้างอิง และอาการที่พบ หากมีภาพหน้าจอให้ปิดข้อมูลที่ไม่เกี่ยวข้องก่อนแนบ"
			},
			{
				title: "รายการใน Preview",
				text: "การทดลองใช้เครดิตตัวอย่างไม่มีการชำระเงินหรือคืนยอดเงินจริง"
			}
		]
	},
	affiliate: {
		title: "การเปิดเผย Affiliate",
		intro: "วิธีอ่านและตรวจสอบข้อเสนอที่พาไปยังเว็บไซต์ของร้านค้าภายนอก",
		sections: [
			{
				title: "ข้อเสนอและค่าตอบแทน",
				text: "เมื่อเปิดใช้งานลิงก์ Affiliate ในอนาคต SocialOne อาจได้รับค่าตอบแทนจากร้านค้าบางรายเมื่อมีการซื้อผ่านลิงก์นั้น"
			},
			{
				title: "เปรียบเทียบก่อนเปิดร้านค้า",
				text: "ตรวจราคา สต็อก การรับประกัน และเงื่อนไขการต่ออายุจากร้านค้าปลายทางในวันซื้อ"
			},
			{
				title: "ตัวอย่างข้อเสนอ",
				text: "รายละเอียดสินค้า สมาชิก และราคาใน Preview มีไว้ทดลองเปรียบเทียบหน้าจอ"
			}
		]
	}
};
var previewReviews = [
	{
		id: "example-1",
		game: "Garena RoV",
		rating: 5,
		date: "2026-12-14",
		body: "ดูยอดรวมกับชื่อแพ็กเกจในหน้าสรุปได้ง่าย ก่อนกดยืนยันก็ยังย้อนกลับมาเลือกใหม่ได้",
		language: "th"
	},
	{
		id: "example-2",
		game: "Garena Free Fire",
		rating: 4,
		date: "2026-12-12",
		body: "คู่มือหาไอดีอยู่ใกล้ช่องกรอกดี อยากให้บอกวิธีแก้เมื่อกรอกผิดไว้ในหน้าสรุปด้วย",
		language: "th"
	},
	{
		id: "example-3",
		game: "Valorant",
		rating: 4,
		date: "2026-12-09",
		body: "ลองเทียบแพ็กเกจบนมือถือได้สะดวก และเห็นราคาอยู่กับแพ็กเกจที่เลือก",
		language: "th"
	}
];
// src/preview/preview-contents-copy.ts
var keys = [
	"socialGuide",
	"accountsGuide",
	"gearGuide",
	"membershipGuide",
	"promotionsIntro",
	"newsIntro",
	"skinsIntro",
	"eventsIntro",
	"calendarIntro",
	"articlesIntro",
	"termsIntro",
	"privacyIntro",
	"refundsIntro",
	"affiliateIntro",
	"subjectPlaceholder",
	"detailsPlaceholder",
	"submit",
	"submitted",
	"subjectLength"
];
var localizedContents = Object.fromEntries(Object.entries({
	"th": "เตรียมข้อมูลก่อนเลือกบริการโซเชียล|ข้อควรตรวจสอบก่อนติดต่อผู้ลงประกาศ|จับคู่สเปกอุปกรณ์กับเกมที่เล่น|เช็กวันต่ออายุก่อนเลือกแพ็กเกจ|วางงบและเปรียบเทียบตัวเลือกก่อนเลือกแพ็กเกจ|อ่านเรื่องราวและแนวทางที่คนเล่นเกมนำไปลองได้|สำรวจแนวคิดงานภาพและสีของคอลเลกชันสมมติ|สำรวจรอบกิจกรรมตัวอย่างสำหรับกลุ่มเพื่อนและชุมชน|เลือกวันที่และดูกำหนดการตัวอย่างของชุมชน|คู่มือเลือกอุปกรณ์ จัดมุมเล่นเกม และสื่อสารในทีม|ข้อควรตรวจสอบก่อนเลือกแพ็กเกจ ประกาศ หรือข้อเสนอจากผู้ขายภายนอก|แนวทางใช้ข้อมูลตัวอย่างและช่องทางขอความช่วยเหลือด้านข้อมูลส่วนบุคคล|ขั้นตอนตรวจสถานะและเตรียมข้อมูลสำหรับขอความช่วยเหลือเรื่องรายการ|วิธีอ่านและตรวจสอบข้อเสนอที่พาไปยังเว็บไซต์ของร้านค้าภายนอก|เช่น อยากตรวจสถานะเติมเกม|อธิบายสิ่งที่พบ โดยไม่ใส่รหัสผ่านหรือข้อมูลการเงิน|ทดลองส่งคำร้อง|ตัวอย่างคำร้องถูกสร้างแล้ว|กรอกหัวข้อคำร้อง 4–80 ตัวอักษร",
	"en": "What to prepare before choosing a social service|What to check before contacting a seller|Match gear specifications to the games you play|Check renewal dates before choosing a plan|Set a budget and compare options before choosing a package.|Read stories and practical tips for players.|Explore artwork and palettes from fictional collections.|Browse sample events for friends and communities.|Pick a date to see the sample community schedule.|Guides to selecting gear, setting up and communicating as a team.|What to review before choosing a package, listing or third-party offer.|How to use sample data and get help with privacy.|How to check your order and prepare a request for help.|How to read and verify offers that link to external stores.|For example, check top-up status|Describe the issue. Keep passwords and payment details private.|Submit a sample request|Sample request created|Enter a subject of 4–80 characters.",
	"zh-hans": "选择社交服务前需准备的信息|联系发布者前应核实的事项|根据所玩的游戏选择设备配置|选择方案前检查续订日期|选择套餐前先设定预算并比较选项。|阅读玩家故事和实用建议。|探索虚构系列的画面设计与配色。|浏览面向好友和社区的示例活动。|选择日期查看社区示例日程。|了解设备选择、游戏空间布置和团队沟通。|选择套餐、发布信息或第三方优惠前应核实的事项。|了解如何使用示例数据并获取隐私方面的帮助。|了解如何查询订单并准备求助信息。|了解如何阅读和核实通往外部商店的优惠。|例如，查询充值状态|请描述问题，勿填写密码或付款信息。|提交示例请求|已创建示例请求|请输入 4–80 个字符的主题。",
	"zh-hant": "選擇社群服務前應準備的資訊|聯絡刊登者前應查證的事項|依所玩的遊戲選擇裝備規格|選擇方案前先確認續約日期|選擇方案前先訂預算並比較選項。|閱讀玩家故事和實用建議。|探索虛構系列的美術風格與配色。|瀏覽適合好友和社群的示範活動。|選擇日期查看社群範例行程。|了解如何選擇裝備、布置遊戲空間及與團隊溝通。|選擇方案、刊登項目或第三方優惠前應確認的事項。|了解如何使用範例資料並取得隱私相關協助。|了解如何查詢訂單並準備求助資訊。|了解如何閱讀和查證連至外部商店的優惠。|例如，查詢儲值狀態|請說明問題，切勿填寫密碼或付款資料。|送出範例請求|已建立範例請求|請輸入 4–80 個字元的主旨。",
	"ja": "ソーシャルサービスを選ぶ前の準備|出品者に連絡する前の確認事項|遊ぶゲームに合った機器の選び方|プランを選ぶ前に更新日を確認|予算を決め、候補を比較してからパッケージを選びましょう。|プレイヤーの話題や実践的なヒントを紹介します。|架空のコレクションのアートと配色を紹介します。|友達やコミュニティ向けのイベント例を確認できます。|日付を選んでコミュニティのサンプル予定を確認できます。|機器選び、環境づくり、チームでの連携に役立つガイドです。|パッケージ、出品、外部サービスの特典を選ぶ前の確認事項です。|サンプルデータの使い方とプライバシーに関する相談先を案内します。|注文状況を確認し、問い合わせに必要な情報を準備できます。|外部ショップへのリンクがある特典を確認する方法です。|例 チャージ状況を確認したい|状況を説明してください。パスワードや支払い情報は記載しないでください。|サンプルの相談を送信|サンプルの相談を作成しました|件名は4〜80文字で入力してください。",
	"ko": "소셜 서비스를 선택하기 전에 준비할 정보|판매자에게 연락하기 전 확인할 사항|즐겨 하는 게임에 맞는 장비 사양 고르기|요금제 선택 전 갱신일 확인하기|예산을 정하고 옵션을 비교한 뒤 패키지를 선택하세요.|플레이어 이야기와 실용적인 팁을 읽어 보세요.|가상 컬렉션의 아트워크와 색 구성을 살펴보세요.|친구와 커뮤니티를 위한 예시 이벤트를 살펴보세요.|날짜를 선택하여 커뮤니티 예시 일정을 확인하세요.|장비 선택, 게임 환경 설정 및 팀 소통을 위한 가이드입니다.|패키지, 판매 게시물 또는 외부 혜택을 선택하기 전 확인할 사항입니다.|예시 데이터 사용 방법과 개인정보 관련 도움말을 확인하세요.|주문 상태를 확인하고 도움을 요청하는 데 필요한 정보를 준비하세요.|외부 스토어로 연결되는 혜택을 확인하는 방법입니다.|예: 충전 상태 확인|문제를 설명하세요. 비밀번호나 결제 정보는 입력하지 마세요.|예시 문의 보내기|예시 문의를 만들었습니다|문의 제목을 4~80자로 입력하세요.",
	"id": "Persiapan sebelum memilih layanan sosial|Hal yang perlu diperiksa sebelum menghubungi penjual|Sesuaikan spesifikasi perangkat dengan gim yang dimainkan|Periksa tanggal perpanjangan sebelum memilih paket|Tentukan anggaran dan bandingkan pilihan sebelum memilih paket.|Baca kisah dan kiat praktis untuk pemain.|Jelajahi ilustrasi dan palet dari koleksi fiktif.|Lihat contoh acara untuk teman dan komunitas.|Pilih tanggal untuk melihat contoh jadwal komunitas.|Panduan memilih perangkat, menyiapkan ruang bermain, dan berkomunikasi dalam tim.|Hal yang perlu diperiksa sebelum memilih paket, iklan, atau penawaran pihak ketiga.|Cara menggunakan data contoh dan mendapatkan bantuan privasi.|Cara memeriksa pesanan dan menyiapkan permintaan bantuan.|Cara membaca dan memeriksa penawaran dengan tautan ke toko eksternal.|Contoh: periksa status top-up|Jelaskan masalahnya. Jangan sertakan sandi atau detail pembayaran.|Kirim permintaan contoh|Permintaan contoh dibuat|Masukkan subjek sepanjang 4–80 karakter.",
	"ms": "Persediaan sebelum memilih perkhidmatan sosial|Perkara yang perlu disemak sebelum menghubungi penjual|Padankan spesifikasi peralatan dengan permainan anda|Semak tarikh pembaharuan sebelum memilih pelan|Tetapkan belanjawan dan bandingkan pilihan sebelum memilih pakej.|Baca cerita dan petua praktikal untuk pemain.|Terokai ilustrasi dan palet warna koleksi rekaan.|Lihat contoh acara untuk rakan dan komuniti.|Pilih tarikh untuk melihat contoh jadual komuniti.|Panduan memilih peralatan, menyediakan ruang bermain dan berkomunikasi dalam pasukan.|Perkara yang perlu disemak sebelum memilih pakej, iklan atau tawaran pihak ketiga.|Cara menggunakan data contoh dan mendapatkan bantuan privasi.|Cara menyemak pesanan dan menyediakan permintaan bantuan.|Cara membaca dan menyemak tawaran yang membawa ke kedai luar.|Contohnya, semak status tambah nilai|Terangkan masalahnya. Jangan sertakan kata laluan atau maklumat pembayaran.|Hantar permintaan contoh|Permintaan contoh telah dicipta|Masukkan tajuk sepanjang 4–80 aksara.",
	"vi": "Chuẩn bị trước khi chọn dịch vụ mạng xã hội|Những điều cần kiểm tra trước khi liên hệ người bán|Chọn cấu hình thiết bị phù hợp với trò chơi của bạn|Kiểm tra ngày gia hạn trước khi chọn gói|Đặt ngân sách và so sánh các lựa chọn trước khi chọn gói.|Đọc các câu chuyện và mẹo thực tế cho người chơi.|Khám phá hình ảnh và bảng màu của các bộ sưu tập hư cấu.|Xem các sự kiện mẫu dành cho bạn bè và cộng đồng.|Chọn ngày để xem lịch mẫu của cộng đồng.|Hướng dẫn chọn thiết bị, bố trí góc chơi và giao tiếp nhóm.|Những điều cần kiểm tra trước khi chọn gói, tin đăng hoặc ưu đãi từ bên thứ ba.|Cách sử dụng dữ liệu mẫu và nhận trợ giúp về quyền riêng tư.|Cách kiểm tra đơn hàng và chuẩn bị yêu cầu trợ giúp.|Cách đọc và xác minh ưu đãi dẫn đến cửa hàng bên ngoài.|Ví dụ: kiểm tra trạng thái nạp tiền|Mô tả vấn đề. Không nhập mật khẩu hoặc thông tin thanh toán.|Gửi yêu cầu mẫu|Đã tạo yêu cầu mẫu|Nhập chủ đề dài 4–80 ký tự.",
	"es": "Qué preparar antes de elegir un servicio social|Qué comprobar antes de contactar con un vendedor|Adecúa las especificaciones del equipo a tus juegos|Comprueba la fecha de renovación antes de elegir un plan|Fija un presupuesto y compara opciones antes de elegir un paquete.|Lee historias y consejos prácticos para jugadores.|Explora el arte y las paletas de colecciones ficticias.|Explora eventos de ejemplo para amigos y comunidades.|Elige una fecha para ver el calendario de ejemplo de la comunidad.|Guías para elegir equipo, preparar tu espacio y comunicarte con el equipo.|Qué revisar antes de elegir un paquete, un anuncio o una oferta externa.|Cómo usar datos de ejemplo y conseguir ayuda sobre privacidad.|Cómo consultar tu pedido y preparar una solicitud de ayuda.|Cómo leer y verificar ofertas que enlazan con tiendas externas.|Por ejemplo, consultar el estado de una recarga|Describe el problema. No incluyas contraseñas ni datos de pago.|Enviar solicitud de ejemplo|Solicitud de ejemplo creada|Introduce un asunto de 4 a 80 caracteres.",
	"pt": "O que preparar antes de escolher um serviço social|O que conferir antes de contatar o vendedor|Combine as especificações do equipamento com seus jogos|Confira a data de renovação antes de escolher um plano|Defina um orçamento e compare as opções antes de escolher um pacote.|Leia histórias e dicas práticas para jogadores.|Explore a arte e as paletas de coleções fictícias.|Veja eventos de exemplo para amigos e comunidades.|Escolha uma data para ver a programação de exemplo da comunidade.|Guias para escolher equipamentos, montar seu espaço e se comunicar em equipe.|O que revisar antes de escolher um pacote, anúncio ou oferta de terceiros.|Como usar dados de exemplo e conseguir ajuda sobre privacidade.|Como verificar seu pedido e preparar uma solicitação de ajuda.|Como ler e verificar ofertas que levam a lojas externas.|Por exemplo, consultar o status da recarga|Descreva o problema. Não inclua senhas nem dados de pagamento.|Enviar solicitação de exemplo|Solicitação de exemplo criada|Insira um assunto de 4 a 80 caracteres.",
	"fr": "Informations à préparer avant de choisir un service pour les réseaux sociaux|Points à vérifier avant de contacter un vendeur|Choisir du matériel adapté à vos jeux|Vérifier le renouvellement avant de choisir une formule|Fixez un budget et comparez les options avant de choisir un forfait.|Lisez des histoires et des conseils pratiques pour les joueurs.|Découvrez les illustrations et palettes de collections fictives.|Découvrez des exemples d’événements pour amis et communautés.|Choisissez une date pour consulter le programme fictif de la communauté.|Des guides pour choisir votre matériel, aménager votre espace et communiquer en équipe.|Points à vérifier avant de choisir un forfait, une annonce ou une offre externe.|Comment utiliser les données fictives et obtenir de l’aide sur la confidentialité.|Comment vérifier votre commande et préparer une demande d’aide.|Comment lire et vérifier les offres qui renvoient vers des boutiques externes.|Par exemple, vérifier le statut d’une recharge|Décrivez le problème. N’indiquez ni mot de passe ni coordonnées de paiement.|Envoyer une demande fictive|Demande fictive créée|Saisissez un objet de 4 à 80 caractères.",
	"de": "Vorbereitung für die Auswahl eines Social-Media-Dienstes|Was du vor dem Kontakt mit dem Verkäufer prüfen solltest|Passende Gerätespezifikationen für deine Spiele finden|Vor der Auswahl eines Tarifs das Verlängerungsdatum prüfen|Lege ein Budget fest und vergleiche die Optionen, bevor du ein Paket auswählst.|Lies Geschichten und praktische Tipps für Spieler.|Entdecke Illustrationen und Farbpaletten fiktiver Kollektionen.|Entdecke Beispielveranstaltungen für Freunde und Communitys.|Wähle ein Datum, um den Beispielterminplan der Community anzusehen.|Ratgeber zur Gerätewahl, zum Spielbereich und zur Kommunikation im Team.|Was du vor der Auswahl eines Pakets, Inserats oder Drittangebots prüfen solltest.|So nutzt du Beispieldaten und findest Hilfe zum Datenschutz.|So prüfst du deine Bestellung und bereitest eine Supportanfrage vor.|So liest und prüfst du Angebote mit Links zu externen Shops.|Zum Beispiel den Status einer Aufladung prüfen|Beschreibe das Problem. Gib keine Passwörter oder Zahlungsdaten an.|Beispielanfrage senden|Beispielanfrage erstellt|Gib einen Betreff mit 4 bis 80 Zeichen ein.",
	"ar": "معلومات تحضّرها قبل اختيار خدمة للتواصل الاجتماعي|ما ينبغي التحقق منه قبل التواصل مع البائع|اختر مواصفات المعدات المناسبة لألعابك|تحقق من موعد التجديد قبل اختيار الباقة|حدد ميزانيتك وقارن الخيارات قبل اختيار الباقة.|اقرأ القصص والنصائح العملية للاعبين.|استكشف الرسوم والألوان في مجموعات خيالية.|تصفّح أمثلة لفعاليات الأصدقاء والمجتمعات.|اختر تاريخًا للاطلاع على جدول المجتمع التجريبي.|أدلة لاختيار المعدات وإعداد مساحة اللعب والتواصل مع الفريق.|ما ينبغي مراجعته قبل اختيار باقة أو إعلان أو عرض خارجي.|كيفية استخدام البيانات التجريبية والحصول على المساعدة بشأن الخصوصية.|كيفية التحقق من طلبك وتجهيز طلب المساعدة.|كيفية قراءة العروض التي تقود إلى متاجر خارجية والتحقق منها.|مثلًا، التحقق من حالة الشحن|صِف المشكلة دون إدخال كلمات المرور أو بيانات الدفع.|إرسال طلب تجريبي|تم إنشاء الطلب التجريبي|أدخل موضوعًا من ٤ إلى ٨٠ حرفًا."
}).map(([language, row]) => [language, Object.fromEntries(row.split("|").map((value, index) => [keys[index], value]))]));
function previewContentsCopy(locale) {
	return localizedContents[localeCode(locale)] ?? localizedContents.th;
}
var reviewKeys = [
	"heroTitle",
	"heroDescription",
	"explore",
	"platforms",
	"reviews",
	"write",
	"rating",
	"since",
	"reviewText",
	"reviewError",
	"reviewSaved",
	"empty",
	"examples",
	"newsAndPerks"
];
var homeReviewCopy = Object.fromEntries(Object.entries({
	th: "ทุกเรื่องเกมและดิจิทัล ในที่เดียว|เติมเกม ค้นหาสินค้า และเลือกบริการดิจิทัลที่เหมาะกับคุณ|สำรวจตลาด|บริการดิจิทัล|รีวิวจากผู้เล่น|เขียนรีวิวตัวอย่าง|คะแนน|ตั้งแต่วันที่|ข้อความรีวิว|กรอกข้อความรีวิว 10–300 ตัวอักษร|เพิ่มรีวิวในหน้าทดลองแล้ว|ไม่พบรีวิวตามตัวกรอง|รีวิวสมมติสำหรับทดลองหน้าตาเว็บไซต์|ข่าวสารและสิทธิพิเศษ",
	en: "Gaming and digital services in one place|Top up games, shop for gear, and find digital services that fit.|Explore markets|Digital services|Player reviews|Write a sample review|Rating|Since|Review text|Enter a review of 10–300 characters.|Review added to this preview.|No reviews match the filters.|Fictional reviews for this interactive preview|News and perks",
	"zh-hans": "游戏与数字服务，一站体验|充值游戏、选购设备，查找适合你的数字服务。|浏览市场|数字服务|玩家评价|撰写示例评价|评分|起始日期|评价内容|请输入 10–300 个字符。|评价已加入此预览。|没有符合筛选条件的评价。|交互预览中的虚构评价|资讯与福利",
	"zh-hant": "遊戲與數位服務，一站體驗|儲值遊戲、選購裝備，尋找適合你的數位服務。|瀏覽市集|數位服務|玩家評價|撰寫範例評價|評分|起始日期|評價內容|請輸入 10–300 個字元。|評價已加入此預覽。|沒有符合篩選條件的評價。|互動預覽中的虛構評價|消息與優惠",
	ja: "ゲームとデジタルサービスを一か所に|ゲームのチャージ、機器の購入、自分に合うデジタルサービスを探しましょう。|マーケットを見る|デジタルサービス|プレイヤーレビュー|サンプルレビューを書く|評価|開始日|レビュー本文|10〜300文字で入力してください。|プレビューにレビューを追加しました。|条件に一致するレビューはありません。|操作確認用の架空のレビュー|ニュースと特典",
	ko: "게임과 디지털 서비스를 한곳에서|게임을 충전하고 장비를 쇼핑하며 나에게 맞는 디지털 서비스를 찾아보세요.|마켓 둘러보기|디지털 서비스|플레이어 리뷰|예시 리뷰 작성|평점|시작 날짜|리뷰 내용|리뷰를 10~300자로 입력하세요.|미리보기에 리뷰를 추가했습니다.|조건에 맞는 리뷰가 없습니다.|인터랙티브 미리보기용 가상 리뷰|소식과 혜택",
	id: "Gim dan layanan digital di satu tempat|Isi ulang gim, cari perangkat, dan pilih layanan digital yang sesuai.|Jelajahi pasar|Layanan digital|Ulasan pemain|Tulis contoh ulasan|Penilaian|Sejak tanggal|Isi ulasan|Masukkan ulasan 10–300 karakter.|Ulasan ditambahkan ke pratinjau ini.|Tidak ada ulasan yang sesuai dengan filter.|Ulasan rekaan untuk pratinjau interaktif|Berita dan manfaat",
	ms: "Permainan dan perkhidmatan digital di satu tempat|Tambah nilai permainan, pilih peralatan dan cari perkhidmatan digital yang sesuai.|Terokai pasaran|Perkhidmatan digital|Ulasan pemain|Tulis contoh ulasan|Penilaian|Sejak tarikh|Teks ulasan|Masukkan ulasan sepanjang 10–300 aksara.|Ulasan ditambah pada pratonton ini.|Tiada ulasan yang sepadan dengan penapis.|Ulasan rekaan untuk pratonton interaktif|Berita dan manfaat",
	vi: "Trò chơi và dịch vụ số tại một nơi|Nạp game, mua thiết bị và tìm dịch vụ số phù hợp với bạn.|Khám phá các chợ|Dịch vụ số|Đánh giá của người chơi|Viết đánh giá mẫu|Điểm đánh giá|Từ ngày|Nội dung đánh giá|Nhập đánh giá từ 10–300 ký tự.|Đã thêm đánh giá vào bản xem trước.|Không có đánh giá phù hợp với bộ lọc.|Đánh giá giả lập cho bản xem trước tương tác|Tin tức và ưu đãi",
	es: "Juegos y servicios digitales en un solo lugar|Recarga tus juegos, elige equipamiento y encuentra servicios digitales para ti.|Explorar mercados|Servicios digitales|Opiniones de jugadores|Escribir una opinión de ejemplo|Valoración|Desde|Texto de la opinión|Escribe entre 10 y 300 caracteres.|Opinión añadida a esta vista previa.|Ninguna opinión coincide con los filtros.|Opiniones ficticias para esta vista previa interactiva|Noticias y ventajas",
	pt: "Jogos e serviços digitais em um só lugar|Recarregue jogos, encontre equipamentos e escolha serviços digitais para você.|Explorar mercados|Serviços digitais|Avaliações de jogadores|Escrever uma avaliação de exemplo|Nota|Desde|Texto da avaliação|Escreva entre 10 e 300 caracteres.|Avaliação adicionada a esta prévia.|Nenhuma avaliação corresponde aos filtros.|Avaliações fictícias para esta prévia interativa|Notícias e benefícios",
	fr: "Jeux et services numériques au même endroit|Rechargez vos jeux, choisissez votre matériel et trouvez les services numériques qui vous conviennent.|Explorer les marchés|Services numériques|Avis de joueurs|Rédiger un avis fictif|Note|Depuis le|Texte de l’avis|Saisissez entre 10 et 300 caractères.|Avis ajouté à cet aperçu.|Aucun avis ne correspond aux filtres.|Avis fictifs pour cet aperçu interactif|Actualités et avantages",
	de: "Gaming und digitale Dienste an einem Ort|Lade Spiele auf, kaufe Gaming-Zubehör und finde passende digitale Dienste.|Märkte entdecken|Digitale Dienste|Spielerbewertungen|Beispielbewertung schreiben|Bewertung|Seit|Bewertungstext|Schreibe zwischen 10 und 300 Zeichen.|Bewertung zur Vorschau hinzugefügt.|Keine Bewertungen entsprechen den Filtern.|Fiktive Bewertungen für diese interaktive Vorschau|News und Vorteile",
	ar: "الألعاب والخدمات الرقمية في مكان واحد|اشحن ألعابك واختر معداتك واعثر على الخدمات الرقمية المناسبة لك.|استكشف الأسواق|الخدمات الرقمية|تقييمات اللاعبين|اكتب تقييمًا تجريبيًا|التقييم|من تاريخ|نص التقييم|أدخل نصًا من ١٠ إلى ٣٠٠ حرف.|أُضيف التقييم إلى هذه المعاينة.|لا توجد تقييمات مطابقة للتصفية.|تقييمات خيالية لهذه المعاينة التفاعلية|الأخبار والمزايا"
}).map(([locale, row]) => [locale, Object.fromEntries(row.split("|").map((value, index) => [reviewKeys[index], value]))]));
function previewHomeReviewCopy(locale) {
	return homeReviewCopy[localeCode(locale)] ?? homeReviewCopy.en;
}
// src/preview/PreviewContents.vue?vue&type=script&setup=true&lang.ts
var PreviewContents_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewContents",
	__ssrInlineRender: true,
	props: {
		section: {},
		page: {},
		games: {},
		catalogState: {}
	},
	emits: ["retryCatalog"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const { t, locale } = useI18n();
		const route = useRoute();
		const { copy, pageLabel } = usePreviewCopy();
		const contents = computed(() => previewContentsCopy(locale.value));
		const homeCopy = computed(() => previewHomeReviewCopy(locale.value));
		function localized(key, thai) {
			return locale.value === "th" ? thai : t(key);
		}
		const editorialShortcuts = [
			{
				to: "promotions",
				icon: Gift
			},
			{
				to: "news",
				icon: Newspaper
			},
			{
				to: "skins",
				icon: Sparkles
			},
			{
				to: "events",
				icon: CalendarDays
			}
		];
		const storyTypes = {
			promotions: {
				key: "common.promotions",
				title: "โปรโมชั่น",
				intro: "promotionsIntro"
			},
			news: {
				key: "common.news",
				title: "ข่าวเกม",
				intro: "newsIntro"
			},
			skins: {
				key: "content.005",
				title: "สกินใหม่",
				intro: "skinsIntro"
			},
			events: {
				key: "content.006",
				title: "กิจกรรม",
				intro: "eventsIntro"
			},
			calendar: {
				key: "common.events",
				title: "ปฏิทินกิจกรรม",
				intro: "calendarIntro"
			},
			articles: {
				key: "common.guides",
				title: "บทความ",
				intro: "articlesIntro"
			}
		};
		const policyIntroKeys = {
			terms: "termsIntro",
			privacy: "privacyIntro",
			refunds: "refundsIntro",
			affiliate: "affiliateIntro"
		};
		const supportCategories = [
			{
				id: "all",
				key: "common.all",
				label: "ทั้งหมด"
			},
			{
				id: "orders",
				key: "help.gameGuides",
				label: "การเติมเกม"
			},
			{
				id: "payments",
				key: "help.paymentGuides",
				label: "การชำระเงิน"
			},
			{
				id: "accounts",
				key: "common.account",
				label: "บัญชีและประกาศ"
			}
		];
		const featureTitles = [
			"Garena RoV",
			"Garena Free Fire",
			"Valorant",
			"Magic Chess: Go Go",
			"Blood Strike",
			"Mobile Legends: Bang Bang",
			"Genshin Impact"
		];
		const days = [{
			date: "2026-12-19",
			number: "19",
			label: "เสาร์ 19 ธ.ค."
		}, {
			date: "2026-12-20",
			number: "20",
			label: "อาทิตย์ 20 ธ.ค."
		}];
		const query = ref("");
		const dialog = ref();
		const selected = ref();
		const category = ref("all");
		const issueType = ref("packages");
		const subject = ref("");
		const description = ref("");
		const submitted = ref("");
		const subjectError = ref(false);
		const day = ref(days[0].date);
		const policy = computed(() => previewPolicies[props.page]);
		const policyIntro = computed(() => contents.value[policyIntroKeys[props.page]]);
		const storyView = computed(() => storyTypes[props.page] ?? storyTypes.articles);
		const name = computed(() => pageLabel("stories", props.page, storyView.value.title));
		const assetLabel = computed(() => locale.value === "th" ? "Preview Asset" : copy("previewAsset"));
		const searchTerm = computed(() => query.value.trim().toLocaleLowerCase());
		const visibleStories = computed(() => editorialStories.filter((story) => {
			return (props.page === "calendar" ? story.type === "events" && story.day === day.value : story.type === props.page) && matchSearch(story.title, story.summary);
		}));
		const visibleQuestions = computed(() => helpQuestions.filter((question) => (category.value === "all" || category.value === question.category) && matchSearch(question.title, question.answer)));
		const homeGames = computed(() => {
			const preferred = featureTitles.flatMap((feature) => {
				const game = props.games.find((row) => row.name.toLowerCase() === feature.toLowerCase());
				return game ? [game] : [];
			});
			return selectFeaturedGames(preferred, props.games);
		});
		const price = computed(() => new Intl.NumberFormat(locale.value, {
			style: "currency",
			currency: "THB"
		}));
		const ratingNumber = computed(() => new Intl.NumberFormat(locale.value, {
			maximumFractionDigits: 1,
			minimumFractionDigits: 1
		}));
		const date = computed(() => new Intl.DateTimeFormat(locale.value, {
			weekday: "short",
			month: "short",
			day: "numeric",
			timeZone: "UTC"
		}));
		const reviews = ref([...previewReviews]);
		const reviewGame = ref("");
		const reviewRating = ref(0);
		const reviewSince = ref("");
		const reviewNotice = ref(false);
		const reviewsSection = ref();
		ref();
		const activeReview = ref();
		const draftGame = ref("");
		const draftRating = ref(5);
		const draftBody = ref("");
		const draftError = ref(false);
		const reviewGameOptions = computed(() => [.../* @__PURE__ */ new Set([...props.games.map((game) => game.name), ...reviews.value.map((review) => review.game)])].sort((left, right) => left.localeCompare(right, locale.value)));
		const ratingLevels = [
			5,
			4,
			3,
			2,
			1
		];
		const ratingSummary = computed(() => ({
			count: reviews.value.length,
			average: ratingNumber.value.format(reviews.value.reduce((total, review) => total + review.rating, 0) / reviews.value.length),
			distribution: ratingLevels.map((level) => ({
				level,
				count: reviews.value.filter((review) => review.rating === level).length
			}))
		}));
		const visibleReviews = computed(() => reviews.value.filter((review) => (!reviewGame.value || review.game === reviewGame.value) && (!reviewRating.value || review.rating === reviewRating.value) && (!reviewSince.value || review.date >= reviewSince.value)));
		const linkedReviewGame = computed(() => props.games.find((game) => String(game.id) === route.query.reviewGame)?.name);
		watch(linkedReviewGame, (game) => {
			reviewGame.value = game ?? "";
		}, { immediate: true });
		watch([() => route.hash, reviewsSection], ([hash, section]) => {
			if (hash === "#preview-reviews") section?.scrollIntoView();
		}, { flush: "post" });
		watch(() => [props.section, props.page], () => {
			query.value = "";
			category.value = "all";
			issueType.value = "packages";
			subject.value = "";
			description.value = "";
			submitted.value = "";
			subjectError.value = false;
			day.value = days[0].date;
			dialog.value?.close();
		});
		function matchSearch(...texts) {
			return texts.some((text) => text.toLocaleLowerCase().includes(searchTerm.value));
		}
		function formatDate(value) {
			return date.value.format(new Date(value));
		}
		function formatReadingTime(minutes) {
			return new Intl.NumberFormat(locale.value, {
				style: "unit",
				unit: "minute",
				unitDisplay: "short"
			}).format(minutes);
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			if (__props.section === "home") {
				_push(`<div${ssrRenderAttrs(mergeProps({ class: "preview-overview" }, _attrs))} data-v-dad3f7af>`);
				_push(ssrRenderComponent(HomepageHero_default, { subtitle: homeCopy.value.heroDescription }, {
					actions: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<a href="#preview-markets" data-v-dad3f7af${_scopeId}>${ssrInterpolate(homeCopy.value.explore)} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`</a>`);
						} else return [createVNode("a", { href: "#preview-markets" }, [createTextVNode(toDisplayString(homeCopy.value.explore) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(homeCopy.value.heroTitle)} `);
						else return [createTextVNode(toDisplayString(homeCopy.value.heroTitle) + " ", 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(HomepageMarketCards_default, {
					id: "preview-markets",
					preview: ""
				}, null, _parent));
				_push(`<section class="preview-home-band" aria-labelledby="featured-games-label" data-v-dad3f7af><header class="home-band-header" data-v-dad3f7af><div data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(Gamepad2), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 id="featured-games-label" data-v-dad3f7af>${ssrInterpolate(localized("storefront.featuredGamesTitle", "เกมยอดนิยม"))}</h2></div>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(localized("storefront.allGamesTitle", "ดูแค็ตตาล็อก"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(localized("storefront.allGamesTitle", "ดูแค็ตตาล็อก")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 15,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</header>`);
				if (homeGames.value.length) {
					_push(`<div class="home-popular-row" data-v-dad3f7af><!--[-->`);
					ssrRenderList(homeGames.value, (game) => {
						_push(ssrRenderComponent(_component_LocaleLink, {
							key: game.id,
							to: {
								path: "/preview/games/details",
								query: { game: String(game.id) }
							},
							class: "featured-game-tile"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(GameTypographyCover_default, { name: game.name }, null, _parent, _scopeId));
									_push(`<div class="home-popular-copy" data-v-dad3f7af${_scopeId}><strong data-v-dad3f7af${_scopeId}>${ssrInterpolate(game.name)}</strong><small data-v-dad3f7af${_scopeId}>${ssrInterpolate(game.price == null ? localized("common.details", "ดูรายละเอียด") : localized("common.fromPrice", "เริ่มต้น") + " " + price.value.format(game.price / 100))}</small>`);
									_push(ssrRenderComponent(unref(ArrowRight), {
										class: "home-popular-arrow",
										size: 17,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`</div>`);
								} else return [createVNode(GameTypographyCover_default, { name: game.name }, null, 8, ["name"]), createVNode("div", { class: "home-popular-copy" }, [
									createVNode("strong", null, toDisplayString(game.name), 1),
									createVNode("small", null, toDisplayString(game.price == null ? localized("common.details", "ดูรายละเอียด") : localized("common.fromPrice", "เริ่มต้น") + " " + price.value.format(game.price / 100)), 1),
									createVNode(unref(ArrowRight), {
										class: "home-popular-arrow",
										size: 17,
										"aria-hidden": "true"
									})
								])];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div>`);
				} else if (__props.catalogState === "loading") _push(`<p role="status" data-v-dad3f7af>${ssrInterpolate(localized("common.loadingPage", "กำลังโหลดเกมแนะนำ"))}</p>`);
				else if (__props.catalogState === "error") _push(`<div class="preview-actions" data-v-dad3f7af><p role="alert" data-v-dad3f7af>${ssrInterpolate(localized("storefront.catalogUnavailable", "ขณะนี้โหลดเกมแนะนำไม่ได้"))}</p><button type="button" data-v-dad3f7af>${ssrInterpolate(unref(locale) === "th" ? "ลองโหลดใหม่" : unref(copy)("retry"))}</button></div>`);
				else _push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(localized("storefront.allGamesTitle", "เปิดแค็ตตาล็อกเพื่อดูรายการเกมที่มีอยู่"))}`);
						else return [createTextVNode(toDisplayString(localized("storefront.allGamesTitle", "เปิดแค็ตตาล็อกเพื่อดูรายการเกมที่มีอยู่")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
				_push(ssrRenderComponent(HomepageMarketsShowcase_default, { preview: "" }, null, _parent));
				_push(`<section class="preview-home-band" aria-labelledby="home-stories-label" data-v-dad3f7af><header class="home-band-header" data-v-dad3f7af><div data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(CalendarDays), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 id="home-stories-label" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.newsAndPerks)}</h2></div></header><nav class="home-editorial-shortcuts"${ssrRenderAttr("aria-label", homeCopy.value.newsAndPerks)} data-v-dad3f7af><!--[-->`);
				ssrRenderList(editorialShortcuts, (entry) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: entry.to,
						to: "/preview/stories/" + entry.to,
						class: "preview-card"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								ssrRenderVNode(_push, createVNode(resolveDynamicComponent(entry.icon), {
									size: 20,
									"aria-hidden": "true"
								}, null), _parent, _scopeId);
								_push(`${ssrInterpolate(localized(storyTypes[entry.to].key, storyTypes[entry.to].title))}`);
							} else return [(openBlock(), createBlock(resolveDynamicComponent(entry.icon), {
								size: 20,
								"aria-hidden": "true"
							})), createTextVNode(toDisplayString(localized(storyTypes[entry.to].key, storyTypes[entry.to].title)), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></nav></section><section id="preview-reviews" class="preview-home-band home-review-section" aria-labelledby="home-reviews-label" data-v-dad3f7af><header class="home-band-header" data-v-dad3f7af><div data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(Star), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 id="home-reviews-label" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.reviews)}</h2></div><button type="button" class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.write)}</button></header><div class="home-reviews-layout" data-v-dad3f7af><section class="preview-card home-rating-summary"${ssrRenderAttr("aria-label", homeCopy.value.rating)} data-v-dad3f7af><p data-v-dad3f7af>${ssrInterpolate(homeCopy.value.examples)}</p><strong class="home-rating-average" data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(Star), {
					size: 24,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(ratingSummary.value.average)} / 5</strong><small data-v-dad3f7af>${ssrInterpolate(homeCopy.value.reviews)} (${ssrInterpolate(ratingSummary.value.count)})</small><!--[-->`);
				ssrRenderList(ratingSummary.value.distribution, (row) => {
					_push(`<div class="home-rating-row" data-v-dad3f7af><span data-v-dad3f7af>${ssrInterpolate(row.level)}</span><meter${ssrRenderAttr("value", row.count)}${ssrRenderAttr("max", ratingSummary.value.count)}${ssrRenderAttr("aria-label", `${homeCopy.value.rating} ${row.level}`)} data-v-dad3f7af></meter><span data-v-dad3f7af>${ssrInterpolate(row.count)}</span></div>`);
				});
				_push(`<!--]--></section><div class="home-review-results" data-v-dad3f7af><div class="content-search home-review-filters" data-v-dad3f7af><label data-v-dad3f7af>${ssrInterpolate(unref(copy)("games"))}<select data-v-dad3f7af><option value="" data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(reviewGame.value) ? ssrLooseContain(reviewGame.value, "") : ssrLooseEqual(reviewGame.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
				ssrRenderList(reviewGameOptions.value, (game) => {
					_push(`<option data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(reviewGame.value) ? ssrLooseContain(reviewGame.value, null) : ssrLooseEqual(reviewGame.value, null)) ? " selected" : ""}>${ssrInterpolate(game)}</option>`);
				});
				_push(`<!--]--></select></label><label data-v-dad3f7af>${ssrInterpolate(homeCopy.value.rating)}<select data-v-dad3f7af><option${ssrRenderAttr("value", 0)} data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(reviewRating.value) ? ssrLooseContain(reviewRating.value, 0) : ssrLooseEqual(reviewRating.value, 0)) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
				ssrRenderList(ratingLevels, (level) => {
					_push(`<option${ssrRenderAttr("value", level)} data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(reviewRating.value) ? ssrLooseContain(reviewRating.value, level) : ssrLooseEqual(reviewRating.value, level)) ? " selected" : ""}>${ssrInterpolate(level)} / 5</option>`);
				});
				_push(`<!--]--></select></label><label data-v-dad3f7af>${ssrInterpolate(homeCopy.value.since)}<input${ssrRenderAttr("value", reviewSince.value)} type="date" data-v-dad3f7af></label></div>`);
				if (reviewNotice.value) _push(`<p class="ticket-receipt" role="status" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.reviewSaved)}</p>`);
				else _push(`<!---->`);
				if (visibleReviews.value.length) {
					_push(`<div class="home-review-grid" data-v-dad3f7af><!--[-->`);
					ssrRenderList(visibleReviews.value, (review) => {
						_push(`<article class="preview-card home-review-card" data-v-dad3f7af><div class="home-review-meta" data-v-dad3f7af><span${ssrRenderAttr("aria-label", `${homeCopy.value.rating} ${review.rating} / 5`)} data-v-dad3f7af>`);
						_push(ssrRenderComponent(unref(Star), {
							size: 15,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`${ssrInterpolate(review.rating)} / 5</span><time${ssrRenderAttr("datetime", review.date)} data-v-dad3f7af>${ssrInterpolate(formatDate(review.date))}</time></div><h3 data-v-dad3f7af>${ssrInterpolate(review.game)}</h3><p${ssrRenderAttr("lang", review.language)} data-v-dad3f7af>${ssrInterpolate(review.body)}</p><button type="button" class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(unref(copy)("details"))}</button></article>`);
					});
					_push(`<!--]--></div>`);
				} else _push(`<p class="preview-card content-empty" role="status" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.empty)}</p>`);
				_push(`</div></div><dialog class="preview-story-dialog" aria-labelledby="preview-review-title" data-v-dad3f7af>`);
				if (activeReview.value) _push(`<section class="story-dialog-copy" data-v-dad3f7af><h2 id="preview-review-title" data-v-dad3f7af>${ssrInterpolate(activeReview.value.game)}</h2><p data-v-dad3f7af>${ssrInterpolate(homeCopy.value.examples)}</p><div class="home-review-meta" data-v-dad3f7af><span data-v-dad3f7af>${ssrInterpolate(homeCopy.value.rating)} ${ssrInterpolate(activeReview.value.rating)} / 5</span><time${ssrRenderAttr("datetime", activeReview.value.date)} data-v-dad3f7af>${ssrInterpolate(formatDate(activeReview.value.date))}</time></div><p${ssrRenderAttr("lang", activeReview.value.language)} data-v-dad3f7af>${ssrInterpolate(activeReview.value.body)}</p><form method="dialog" data-v-dad3f7af><button class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(unref(copy)("close"))}</button></form></section>`);
				else {
					_push(`<form class="story-dialog-copy home-review-form content-search" novalidate data-v-dad3f7af><h2 id="preview-review-title" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.write)}</h2><p data-v-dad3f7af>${ssrInterpolate(homeCopy.value.examples)}</p><label data-v-dad3f7af>${ssrInterpolate(unref(copy)("games"))}<select data-v-dad3f7af><!--[-->`);
					ssrRenderList(reviewGameOptions.value, (game) => {
						_push(`<option data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(draftGame.value) ? ssrLooseContain(draftGame.value, null) : ssrLooseEqual(draftGame.value, null)) ? " selected" : ""}>${ssrInterpolate(game)}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-dad3f7af>${ssrInterpolate(homeCopy.value.rating)}<select data-v-dad3f7af><!--[-->`);
					ssrRenderList(ratingLevels, (level) => {
						_push(`<option${ssrRenderAttr("value", level)} data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(draftRating.value) ? ssrLooseContain(draftRating.value, level) : ssrLooseEqual(draftRating.value, level)) ? " selected" : ""}>${ssrInterpolate(level)} / 5</option>`);
					});
					_push(`<!--]--></select></label><label data-v-dad3f7af>${ssrInterpolate(homeCopy.value.reviewText)}<textarea maxlength="300" rows="4"${ssrRenderAttr("aria-invalid", draftError.value)}${ssrRenderAttr("aria-describedby", draftError.value ? "preview-review-error" : void 0)} data-v-dad3f7af>${ssrInterpolate(draftBody.value)}</textarea></label>`);
					if (draftError.value) _push(`<p id="preview-review-error" role="alert" data-v-dad3f7af>${ssrInterpolate(homeCopy.value.reviewError)}</p>`);
					else _push(`<!---->`);
					_push(`<div class="preview-actions" data-v-dad3f7af><button type="submit" class="content-button" data-v-dad3f7af>${ssrInterpolate(unref(copy)("save"))}</button><button type="button" class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(unref(copy)("close"))}</button></div></form>`);
				}
				_push(`</dialog></section><section class="preview-home-band" aria-labelledby="home-faq-label" data-v-dad3f7af><header class="home-band-header" data-v-dad3f7af><div data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(HelpCircle), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 id="home-faq-label" data-v-dad3f7af>${ssrInterpolate(localized("common.faq", "คำถามที่พบบ่อย"))}</h2></div>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/help/faq" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(localized("common.faq", "ดู FAQ"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(localized("common.faq", "ดู FAQ")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 15,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</header><div class="faq-list" data-v-dad3f7af><!--[-->`);
				ssrRenderList(unref(helpQuestions).slice(0, 3), (question) => {
					_push(`<details class="preview-card preview-faq" lang="th" data-v-dad3f7af><summary data-v-dad3f7af>${ssrInterpolate(question.title)}</summary><p data-v-dad3f7af>${ssrInterpolate(question.answer)}</p></details>`);
				});
				_push(`<!--]--></div></section></div>`);
			} else if (__props.section === "stories") {
				_push(`<div${ssrRenderAttrs(mergeProps({ class: "content-view" }, _attrs))} data-v-dad3f7af><header class="content-hero" data-v-dad3f7af><div data-v-dad3f7af><span class="content-hero-icon" data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(CalendarDays), {
					"aria-hidden": "true",
					size: 22
				}, null, _parent));
				_push(`</span><h1 data-v-dad3f7af>${ssrInterpolate(name.value)}</h1><p data-v-dad3f7af>${ssrInterpolate(contents.value[storyView.value.intro])}</p></div><span class="content-badge" data-v-dad3f7af>${ssrInterpolate(unref(locale) === "th" ? "เนื้อหาตัวอย่าง" : unref(copy)("sample"))}</span></header><div class="content-search" data-v-dad3f7af><label data-v-dad3f7af><span data-v-dad3f7af>${ssrInterpolate(localized("common.search", "ค้นหาใน" + name.value))}</span><span class="content-search-field" data-v-dad3f7af>`);
				_push(ssrRenderComponent(unref(Search), {
					"aria-hidden": "true",
					size: 17
				}, null, _parent));
				_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", localized("common.search", "ค้นตามชื่อหรือหัวข้อ"))} data-v-dad3f7af></span></label>`);
				if (__props.page === "calendar") {
					_push(`<label data-v-dad3f7af><span data-v-dad3f7af>${ssrInterpolate(localized("common.events", "รอบกิจกรรม"))}</span><select data-v-dad3f7af><!--[-->`);
					ssrRenderList(days, (entry) => {
						_push(`<option${ssrRenderAttr("value", entry.date)} data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(day.value) ? ssrLooseContain(day.value, entry.date) : ssrLooseEqual(day.value, entry.date)) ? " selected" : ""}>${ssrInterpolate(unref(locale) === "th" ? entry.label : formatDate(entry.date))}</option>`);
					});
					_push(`<!--]--></select></label>`);
				} else _push(`<!---->`);
				_push(`</div>`);
				if (__props.page === "calendar") {
					_push(`<div class="calendar-strip"${ssrRenderAttr("aria-label", name.value)} data-v-dad3f7af><!--[-->`);
					ssrRenderList(days, (entry) => {
						_push(`<button type="button"${ssrRenderAttr("aria-pressed", day.value === entry.date)} data-v-dad3f7af><strong data-v-dad3f7af>${ssrInterpolate(entry.number)}</strong><span data-v-dad3f7af>${ssrInterpolate(unref(locale) === "th" ? entry.label : formatDate(entry.date))}</span></button>`);
					});
					_push(`<!--]--></div>`);
				} else _push(`<!---->`);
				if (visibleStories.value.length) {
					_push(`<div class="story-grid" data-v-dad3f7af><!--[-->`);
					ssrRenderList(visibleStories.value, (story, index) => {
						_push(`<article class="preview-card preview-tile story-card" data-v-dad3f7af><div class="tile-media" data-v-dad3f7af><img${ssrRenderAttr("src", story.image)} alt="" width="640" height="360" loading="lazy" data-v-dad3f7af><small class="tile-asset-label" data-v-dad3f7af>${ssrInterpolate(assetLabel.value)}</small></div><div class="preview-tile-copy" data-v-dad3f7af><div class="story-meta" data-v-dad3f7af>`);
						if (story.day) {
							_push(`<!--[-->`);
							_push(ssrRenderComponent(unref(CalendarDays), {
								"aria-hidden": "true",
								size: 15
							}, null, _parent));
							_push(`<time${ssrRenderAttr("datetime", story.day)} data-v-dad3f7af>${ssrInterpolate(formatDate(story.day))} · ${ssrInterpolate(story.hour)}</time><!--]-->`);
						} else {
							_push(`<!--[-->`);
							_push(ssrRenderComponent(unref(Clock3), {
								"aria-hidden": "true",
								size: 15
							}, null, _parent));
							_push(`<span data-v-dad3f7af>${ssrInterpolate(formatReadingTime(story.readingTime))}</span><!--]-->`);
						}
						_push(`</div><h2 lang="th" data-v-dad3f7af>${ssrInterpolate(story.title)}</h2><p lang="th" data-v-dad3f7af>${ssrInterpolate(story.summary)}</p><button type="button" class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(index === 0 ? localized("content.014", "อ่านรายละเอียด") : localized("common.details", "ดูรายละเอียด"))} `);
						_push(ssrRenderComponent(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</button></div></article>`);
					});
					_push(`<!--]--></div>`);
				} else _push(`<p role="status" class="preview-card content-empty" data-v-dad3f7af>${ssrInterpolate(localized("help.noResults", "ไม่พบรายการจากคำค้นนี้"))} <button type="button" class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(localized("common.gameAccountResetFilters", "ล้างคำค้น"))}</button></p>`);
				_push(`<dialog class="preview-story-dialog" aria-labelledby="preview-story-title" data-v-dad3f7af>`);
				if (selected.value) {
					_push(`<!--[--><div class="tile-media" data-v-dad3f7af><img${ssrRenderAttr("src", selected.value.image)} alt="" width="640" height="360" data-v-dad3f7af><small class="tile-asset-label" data-v-dad3f7af>${ssrInterpolate(assetLabel.value)}</small></div><div class="story-dialog-copy" data-v-dad3f7af><h2 id="preview-story-title" lang="th" data-v-dad3f7af>${ssrInterpolate(selected.value.title)}</h2><!--[-->`);
					ssrRenderList(selected.value.body, (paragraph) => {
						_push(`<p lang="th" data-v-dad3f7af>${ssrInterpolate(paragraph)}</p>`);
					});
					_push(`<!--]--><form method="dialog" data-v-dad3f7af><button class="content-button content-button-secondary" data-v-dad3f7af>${ssrInterpolate(localized("common.close", "ปิดรายละเอียด"))}</button></form></div><!--]-->`);
				} else _push(`<!---->`);
				_push(`</dialog></div>`);
			} else {
				_push(`<div${ssrRenderAttrs(mergeProps({ class: "content-view" }, _attrs))} data-v-dad3f7af><header class="content-hero" data-v-dad3f7af><div data-v-dad3f7af><span class="content-hero-icon" data-v-dad3f7af>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(policy.value ? unref(ShieldCheck) : unref(HelpCircle)), {
					"aria-hidden": "true",
					size: 22
				}, null), _parent);
				_push(`</span><h1 data-v-dad3f7af>${ssrInterpolate(policy.value ? unref(pageLabel)("help", __props.page, policy.value.title) : __props.page === "contact" ? unref(pageLabel)("help", "contact", "ติดต่อเรา") : localized("help.001", "ศูนย์ช่วยเหลือและคำถามที่พบบ่อย"))}</h1><p data-v-dad3f7af>${ssrInterpolate(policyIntro.value ?? localized("storefront.032", "ค้นคู่มือเติมเกม ตรวจรายการ หรือทดลองติดต่อฝ่ายช่วยเหลือ"))}</p></div>`);
				if (policy.value) _push(`<span class="content-badge" data-v-dad3f7af>${ssrInterpolate(unref(locale) === "th" ? "ข้อมูลตัวอย่าง" : unref(copy)("sample"))}</span>`);
				else _push(`<!---->`);
				_push(`</header>`);
				if (policy.value) {
					_push(`<div class="help-grid" data-v-dad3f7af><article class="preview-card policy-body" lang="th" data-v-dad3f7af><!--[-->`);
					ssrRenderList(policy.value.sections, (segment) => {
						_push(`<section data-v-dad3f7af><h2 data-v-dad3f7af>${ssrInterpolate(segment.title)}</h2><p data-v-dad3f7af>${ssrInterpolate(segment.text)}</p></section>`);
					});
					_push(`<!--]--></article><aside class="preview-card help-shortcuts" data-v-dad3f7af><h2 data-v-dad3f7af>${ssrInterpolate(localized("common.pages", "อ่านเพิ่มเติม"))}</h2><!--[-->`);
					ssrRenderList(Object.entries(unref(previewPolicies)).filter(([slug]) => slug !== __props.page), (item) => {
						_push(ssrRenderComponent(_component_LocaleLink, {
							key: item[0],
							to: "/preview/help/" + item[0]
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(pageLabel)("help", item[0], item[1].title))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(unref(pageLabel)("help", item[0], item[1].title)) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]-->`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/help/support" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`${ssrInterpolate(localized("help.002", "เปิดศูนย์ช่วยเหลือ"))} `);
								_push(ssrRenderComponent(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
							} else return [createTextVNode(toDisplayString(localized("help.002", "เปิดศูนย์ช่วยเหลือ")) + " ", 1), createVNode(unref(ArrowRight), {
								size: 15,
								"aria-hidden": "true"
							})];
						}),
						_: 1
					}, _parent));
					_push(`</aside></div>`);
				} else {
					_push(`<div class="help-grid" data-v-dad3f7af><section class="help-results" data-v-dad3f7af><div class="content-search" data-v-dad3f7af><label data-v-dad3f7af><span data-v-dad3f7af>${ssrInterpolate(localized("help.search", "ค้นหาคำถามหรือคู่มือ"))}</span><span class="content-search-field" data-v-dad3f7af>`);
					_push(ssrRenderComponent(unref(Search), {
						"aria-hidden": "true",
						size: 17
					}, null, _parent));
					_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", localized("help.search", "เช่น UID หรือคืนเงิน"))} data-v-dad3f7af></span></label></div><div class="topic-filters" data-v-dad3f7af><!--[-->`);
					ssrRenderList(supportCategories, (item) => {
						_push(`<button type="button"${ssrRenderAttr("aria-pressed", category.value === item.id)} data-v-dad3f7af>${ssrInterpolate(localized(item.key, item.label))}</button>`);
					});
					_push(`<!--]--></div>`);
					if (visibleQuestions.value.length) {
						_push(`<div class="faq-list" data-v-dad3f7af><!--[-->`);
						ssrRenderList(visibleQuestions.value, (question) => {
							_push(`<details class="preview-card preview-faq" lang="th" data-v-dad3f7af><summary data-v-dad3f7af>${ssrInterpolate(question.title)}</summary><p data-v-dad3f7af>${ssrInterpolate(question.answer)}</p></details>`);
						});
						_push(`<!--]--></div>`);
					} else _push(`<p class="preview-card content-empty" role="status" data-v-dad3f7af>${ssrInterpolate(localized("help.noResults", "ไม่พบคำตอบที่ตรงกับคำค้น"))}</p>`);
					_push(`</section>`);
					if (__props.page === "faq") {
						_push(`<aside class="preview-card help-shortcuts" data-v-dad3f7af><span class="content-hero-icon content-hero-icon--light" data-v-dad3f7af>`);
						_push(ssrRenderComponent(unref(MessageSquare), {
							size: 22,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</span><h2 data-v-dad3f7af>${ssrInterpolate(localized("help.007", "ยังหาคำตอบไม่เจอ?"))}</h2><p data-v-dad3f7af>${ssrInterpolate(localized("supportDesk.001", "ส่งหัวข้อและอาการที่พบเพื่อทดลองขั้นตอนขอความช่วยเหลือ"))}</p>`);
						_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/help/contact" }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(localized("help.007", "ติดต่อฝ่ายช่วยเหลือ"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(localized("help.007", "ติดต่อฝ่ายช่วยเหลือ")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})];
							}),
							_: 1
						}, _parent));
						_push(ssrRenderComponent(_component_LocaleLink, { to: "/preview/customer/orders" }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(localized("common.account", "ตรวจรายการของฉัน"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(localized("common.account", "ตรวจรายการของฉัน")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})];
							}),
							_: 1
						}, _parent));
						_push(`</aside>`);
					} else {
						_push(`<form class="preview-card help-ticket" novalidate data-v-dad3f7af><span class="content-hero-icon content-hero-icon--light" data-v-dad3f7af>`);
						_push(ssrRenderComponent(unref(Ticket), {
							size: 22,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</span><h2 data-v-dad3f7af>${ssrInterpolate(localized("supportDesk.008", "เปิดคำร้องตัวอย่าง"))}</h2><label data-v-dad3f7af>${ssrInterpolate(localized("ui.category", "ประเภทคำถาม"))} <select data-v-dad3f7af><option value="packages" data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(issueType.value) ? ssrLooseContain(issueType.value, "packages") : ssrLooseEqual(issueType.value, "packages")) ? " selected" : ""}>${ssrInterpolate(localized("storefront.014", "การเลือกแพ็กเกจ"))}</option><option value="orders" data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(issueType.value) ? ssrLooseContain(issueType.value, "orders") : ssrLooseEqual(issueType.value, "orders")) ? " selected" : ""}>${ssrInterpolate(localized("supportDesk.019", "สถานะออเดอร์"))}</option><option value="accounts" data-v-dad3f7af${ssrIncludeBooleanAttr(Array.isArray(issueType.value) ? ssrLooseContain(issueType.value, "accounts") : ssrLooseEqual(issueType.value, "accounts")) ? " selected" : ""}>${ssrInterpolate(localized("common.account", "บัญชีผู้ใช้"))}</option></select></label><label data-v-dad3f7af>${ssrInterpolate(localized("supportDesk.002", "หัวข้อคำร้องจำลอง"))} <input${ssrRenderAttr("value", subject.value)} minlength="4" maxlength="80" required${ssrRenderAttr("placeholder", contents.value.subjectPlaceholder)}${ssrRenderAttr("aria-invalid", subjectError.value || void 0)}${ssrRenderAttr("aria-describedby", subjectError.value ? "preview-support-subject-error" : void 0)} data-v-dad3f7af></label>`);
						if (subjectError.value) _push(`<p id="preview-support-subject-error" role="alert" data-v-dad3f7af>${ssrInterpolate(contents.value.subjectLength)}</p>`);
						else _push(`<!---->`);
						_push(`<label data-v-dad3f7af>${ssrInterpolate(localized("supportDesk.007", "รายละเอียด"))} <textarea maxlength="500" rows="3"${ssrRenderAttr("placeholder", contents.value.detailsPlaceholder)} data-v-dad3f7af>${ssrInterpolate(description.value)}</textarea></label><button class="content-button" type="submit" data-v-dad3f7af>${ssrInterpolate(contents.value.submit)}</button>`);
						if (submitted.value) _push(`<p class="ticket-receipt" role="status" data-v-dad3f7af>${ssrInterpolate(contents.value.submitted)} · ${ssrInterpolate(submitted.value)}</p>`);
						else _push(`<!---->`);
						_push(`</form>`);
					}
					_push(`</div>`);
				}
				_push(`</div>`);
			}
		};
	}
});
// src/preview/PreviewContents.vue
var _sfc_setup$1 = PreviewContents_vue_vue_type_script_setup_true_lang_default.setup;
PreviewContents_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewContents.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var PreviewContents_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewContents_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-dad3f7af"]]);
// src/preview/market-data.ts
var marketSections = [
	{
		id: "games",
		label: "เติมเกม",
		pages: [
			{
				id: "catalog",
				label: "เลือกเกม"
			},
			{
				id: "details",
				label: "รายละเอียด"
			},
			{
				id: "uid-guide",
				label: "คู่มือ UID"
			},
			{
				id: "review",
				label: "ตรวจสอบรายการ"
			},
			{
				id: "checkout",
				label: "สรุปรายการ"
			},
			{
				id: "processing",
				label: "กำลังดำเนินการ"
			},
			{
				id: "success",
				label: "สำเร็จ"
			},
			{
				id: "failed",
				label: "ไม่สำเร็จ"
			}
		]
	},
	{
		id: "social",
		label: "โซเชียล",
		pages: [
			{
				id: "hub",
				label: "ศูนย์บริการ"
			},
			{
				id: "catalog",
				label: "บริการ"
			},
			{
				id: "details",
				label: "รายละเอียด"
			},
			{
				id: "order",
				label: "สร้างรายการ"
			},
			{
				id: "history",
				label: "ประวัติ"
			}
		]
	},
	{
		id: "accounts",
		label: "ไอดีเกม",
		pages: [
			{
				id: "listings",
				label: "รายการ"
			},
			{
				id: "details",
				label: "รายละเอียด"
			},
			{
				id: "favorites",
				label: "รายการโปรด"
			},
			{
				id: "contact",
				label: "ติดต่อผู้ขาย"
			},
			{
				id: "report",
				label: "รายงานประกาศ"
			}
		]
	},
	{
		id: "gear",
		label: "อุปกรณ์",
		pages: [
			{
				id: "catalog",
				label: "สินค้า"
			},
			{
				id: "details",
				label: "รายละเอียด"
			},
			{
				id: "compare",
				label: "เปรียบเทียบ"
			},
			{
				id: "offers",
				label: "ข้อเสนอร้านค้า"
			},
			{
				id: "wishlist",
				label: "สิ่งที่อยากได้"
			}
		]
	},
	{
		id: "memberships",
		label: "สมาชิก",
		pages: [
			{
				id: "catalog",
				label: "แพ็กเกจ"
			},
			{
				id: "details",
				label: "รายละเอียด"
			},
			{
				id: "compare",
				label: "เปรียบเทียบ"
			}
		]
	},
	{
		id: "mobile",
		label: "เติมเงินมือถือ",
		pages: [
			{
				id: "catalog",
				label: "บริการ"
			},
			{
				id: "checkout",
				label: "สรุปรายการ"
			},
			{
				id: "status",
				label: "สถานะ"
			}
		]
	},
	{
		id: "prepaid",
		label: "บัตรเติมเงิน",
		pages: [
			{
				id: "catalog",
				label: "บัตรและมูลค่า"
			},
			{
				id: "checkout",
				label: "สรุปรายการ"
			},
			{
				id: "status",
				label: "การส่งมอบ"
			}
		]
	}
];
var previewMarketItems = {
	social: [
		{
			id: "social-sample-1",
			title: "วางแผนคอนเทนต์ประจำสัปดาห์",
			category: "คอนเทนต์",
			description: "ชุดไอเดียโพสต์ 7 วันและตัวอย่างปฏิทินเผยแพร่",
			price: 199,
			badge: "ตัวอย่าง",
			icon: "✦"
		},
		{
			id: "social-sample-2",
			title: "ตรวจความพร้อมของช่องทาง",
			category: "ช่องทาง",
			description: "ตรวจข้อมูลโปรไฟล์และความสม่ำเสมอของหน้าเพจ",
			price: 349,
			badge: "ตัวอย่าง",
			icon: "◎"
		},
		{
			id: "social-sample-3",
			title: "รายงานสถิติแคมเปญ",
			category: "เครื่องมือ",
			description: "สรุปแนวโน้มการเข้าถึงจากข้อมูลที่เจ้าของช่องทางมีสิทธิ์ใช้",
			price: 499,
			badge: "ตัวอย่าง",
			icon: "▤"
		}
	],
	accounts: [
		{
			id: "account-sample-1",
			title: "ไอดี RPG · เซิร์ฟเวอร์เอเชีย",
			category: "RPG",
			description: "เลเวล 48 · ตัวละคร 12 ตัว · ชุดสะสม 9 ชุด",
			price: 950,
			badge: "ประกาศตัวอย่าง",
			icon: "◈"
		},
		{
			id: "account-sample-2",
			title: "ไอดี MOBA · แรงก์ Diamond",
			category: "MOBA",
			description: "เลเวล 61 · ฮีโร่ 42 ตัว · สกินสะสม 18 ชุด",
			price: 1450,
			badge: "ประกาศตัวอย่าง",
			icon: "◇"
		},
		{
			id: "account-sample-3",
			title: "ไอดี Adventure · พร้อมเล่นร่วมทีม",
			category: "Adventure",
			description: "เลเวล 32 · แผนที่ปลดล็อก 6 โซน · ชุดสะสม 5 ชุด",
			price: 650,
			badge: "ประกาศตัวอย่าง",
			icon: "△"
		}
	],
	gear: [
		{
			id: "gear-sample-1",
			title: "คีย์บอร์ดแมคคานิคอล 75%",
			category: "คีย์บอร์ด",
			description: "สวิตช์ Linear · ถอดเปลี่ยนสวิตช์ได้ · USB-C",
			price: 2290,
			badge: "ตัวอย่าง",
			icon: "⌨"
		},
		{
			id: "gear-sample-2",
			title: "เมาส์เกมมิ่งไร้สาย 59 กรัม",
			category: "เมาส์",
			description: "เซ็นเซอร์ 26,000 DPI · โหมดไร้สาย 2.4 GHz",
			price: 1790,
			badge: "ตัวอย่าง",
			icon: "⌁"
		},
		{
			id: "gear-sample-3",
			title: "หูฟังเกมมิ่งพร้อมไมค์ถอดได้",
			category: "เสียง",
			description: "ไดรเวอร์ 50 มม. · รองรับ PC และคอนโซลผ่าน 3.5 มม.",
			price: 1490,
			badge: "ตัวอย่าง",
			icon: "◖"
		}
	],
	memberships: [
		{
			id: "member-sample-1",
			title: "สมาชิกคลังเกม · Starter",
			category: "รายเดือน",
			description: "เล่นบน PC · โปรไฟล์ 1 บัญชี · ต่ออายุทุกเดือน",
			price: 129,
			badge: "ตัวอย่าง",
			icon: "✧"
		},
		{
			id: "member-sample-2",
			title: "สมาชิกคลังเกม · Plus",
			category: "รายเดือน",
			description: "รองรับ PC และมือถือ · บันทึกเกมบนคลาวด์",
			price: 249,
			badge: "ตัวอย่าง",
			icon: "✦"
		},
		{
			id: "member-sample-3",
			title: "สมาชิกคลังเกม · Family",
			category: "รายปี",
			description: "โปรไฟล์สูงสุด 4 บัญชี · จัดการสมาชิกจากอุปกรณ์หลัก",
			price: 1790,
			badge: "ตัวอย่าง",
			icon: "✺"
		}
	],
	mobile: [{
		id: "mobile-100",
		title: "เติมเงินมือถือ 100 บาท",
		category: "เติมเงิน",
		description: "รายการจำลองสำหรับทดสอบ Frontend",
		price: 100,
		badge: "ตัวอย่าง",
		icon: "▣"
	}],
	prepaid: [{
		id: "prepaid-300",
		title: "บัตรเติมเงิน 300 บาท",
		category: "บัตรดิจิทัล",
		description: "รหัสจำลองไม่สามารถนำไปใช้จริง",
		price: 300,
		badge: "ตัวอย่าง",
		icon: "▤"
	}]
};
// src/preview/PreviewExperience.vue?vue&type=script&setup=true&lang.ts
var PreviewExperience_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewExperience",
	__ssrInlineRender: true,
	setup(__props) {
		const Marketplace = defineAsyncComponent(() => import("./PreviewMarkets-CxrW3hl4.js"));
		const MembershipWorkspace = defineAsyncComponent(() => import("./MembershipWorkspace-CqRp5jnm.js").then((n) => n.n));
		const Classifieds = defineAsyncComponent(() => import("./GameAccountClassifieds-C3pTlNfv.js").then((n) => n.n));
		const Social = defineAsyncComponent(() => import("./PreviewSocial-BX2PcQCS.js"));
		const UtilityMarket = defineAsyncComponent(() => import("./V49UtilityMarket-BrINpGWJ.js").then((n) => n.n));
		const V49WorkflowScreen = defineAsyncComponent(() => import("./V49WorkflowScreen-C95CVJMC.js").then((n) => n.n));
		const AuthSecurity = defineAsyncComponent(() => import("./PreviewAuthSecurity-DNcyL-Pq.js"));
		const Customer = defineAsyncComponent(() => import("./PreviewCustomer-CUhFSqrC.js"));
		const MyAccount = defineAsyncComponent(() => import("./MyAccount-lOlmEkok.js"));
		const Admin = defineAsyncComponent(() => import("./PreviewAdmin-DzrxQrQr.js"));
		const route = useRoute();
		const home = {
			id: "home",
			label: "หน้าหลัก",
			pages: [{
				id: "overview",
				label: "ภาพรวม"
			}]
		};
		const sections = [
			home,
			...marketSections,
			...customerSections,
			...adminSections,
			...contentSections
		];
		const selected = computed(() => sections.find((item) => item.id === route.params.section) || home);
		const page = computed(() => selected.value.pages.find((item) => item.id === route.params.page)?.id || selected.value.pages[0]?.id || "");
		const membershipMode = computed(() => page.value === "details" || page.value === "compare" ? page.value : "catalog");
		const membershipPlan = computed(() => {
			if (typeof route.query.plan === "string") return route.query.plan;
			if (route.query.item === "member-sample-2") return "hbo-hd";
			if (route.query.item === "member-sample-3") return "hbo-monthly";
		});
		const workflowScreen = computed(() => {
			const missingPages = /* @__PURE__ */ new Set([
				"games/uid-guide",
				"games/review",
				"games/processing",
				"games/success",
				"games/failed",
				"social/hub",
				"accounts/report",
				"gear/offers"
			]);
			const key = `${selected.value.id}/${page.value}`;
			return missingPages.has(key) ? v49Screens.find((screen) => screen.section === selected.value.id && screen.page === page.value) : void 0;
		});
		const unifiedAccount = computed(() => selected.value.id === "customer" && [
			"dashboard",
			"profile",
			"security",
			"preferences",
			"privacy"
		].includes(page.value));
		const games = shallowRef([]);
		const catalogState = shallowRef("loading");
		let catalogRequestActive = false;
		async function loadPublicGames() {
			if (catalogRequestActive || catalogState.value === "ready") return;
			catalogRequestActive = true;
			catalogState.value = "loading";
			try {
				const response = await fetch("/api/v1/market/catalog", {
					credentials: "omit",
					cache: "no-store"
				});
				if (!response.ok) throw new Error("Catalog unavailable");
				const payload = await response.json();
				if (!Array.isArray(payload.games)) throw new Error("Catalog payload unavailable");
				games.value = payload.games;
				catalogState.value = "ready";
			} catch {
				catalogState.value = "error";
			} finally {
				catalogRequestActive = false;
			}
		}
		watch(selected, ({ id }) => {
			if (typeof window !== "undefined" && ["home", "games"].includes(id)) loadPublicGames();
		}, { immediate: true });
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(PreviewShell_default, mergeProps({
				section: selected.value.id,
				page: page.value,
				sections,
				"unified-account": unifiedAccount.value
			}, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(``);
						if (workflowScreen.value) _push(ssrRenderComponent(unref(V49WorkflowScreen), { screen: workflowScreen.value }, null, _parent, _scopeId));
						else if (selected.value.id === "social") _push(ssrRenderComponent(unref(Social), { page: page.value }, null, _parent, _scopeId));
						else if (selected.value.id === "mobile" || selected.value.id === "prepaid") _push(ssrRenderComponent(unref(UtilityMarket), {
							market: selected.value.id,
							page: page.value
						}, null, _parent, _scopeId));
						else if (selected.value.id === "accounts") _push(ssrRenderComponent(unref(Classifieds), { "preview-page": page.value }, null, _parent, _scopeId));
						else if (selected.value.id === "memberships") _push(ssrRenderComponent(unref(MembershipWorkspace), {
							preview: "",
							mode: membershipMode.value,
							"initial-plan": membershipPlan.value
						}, null, _parent, _scopeId));
						else if (unref(marketSections).some((item) => item.id === selected.value.id)) _push(ssrRenderComponent(unref(Marketplace), {
							section: selected.value.id,
							page: page.value,
							games: games.value,
							"catalog-state": catalogState.value,
							onRetryCatalog: loadPublicGames
						}, null, _parent, _scopeId));
						else if (selected.value.id === "customer" && page.value === "verification") _push(ssrRenderComponent(unref(AuthSecurity), null, null, _parent, _scopeId));
						else if (unifiedAccount.value) _push(ssrRenderComponent(unref(MyAccount), { preview: "" }, null, _parent, _scopeId));
						else if (selected.value.id === "customer") _push(ssrRenderComponent(unref(Customer), { page: page.value }, null, _parent, _scopeId));
						else if (selected.value.id === "admin") _push(ssrRenderComponent(unref(Admin), { page: page.value }, null, _parent, _scopeId));
						else _push(ssrRenderComponent(PreviewContents_default, {
							section: selected.value.id,
							page: page.value,
							games: games.value,
							"catalog-state": catalogState.value,
							onRetryCatalog: loadPublicGames
						}, null, _parent, _scopeId));
					} else return [(openBlock(), createBlock(KeepAlive, null, [workflowScreen.value ? (openBlock(), createBlock(unref(V49WorkflowScreen), {
						key: 0,
						screen: workflowScreen.value
					}, null, 8, ["screen"])) : selected.value.id === "social" ? (openBlock(), createBlock(unref(Social), {
						key: 1,
						page: page.value
					}, null, 8, ["page"])) : selected.value.id === "mobile" || selected.value.id === "prepaid" ? (openBlock(), createBlock(unref(UtilityMarket), {
						key: 2,
						market: selected.value.id,
						page: page.value
					}, null, 8, ["market", "page"])) : selected.value.id === "accounts" ? (openBlock(), createBlock(unref(Classifieds), {
						key: 3,
						"preview-page": page.value
					}, null, 8, ["preview-page"])) : selected.value.id === "memberships" ? (openBlock(), createBlock(unref(MembershipWorkspace), {
						key: 4,
						preview: "",
						mode: membershipMode.value,
						"initial-plan": membershipPlan.value
					}, null, 8, ["mode", "initial-plan"])) : unref(marketSections).some((item) => item.id === selected.value.id) ? (openBlock(), createBlock(unref(Marketplace), {
						key: 5,
						section: selected.value.id,
						page: page.value,
						games: games.value,
						"catalog-state": catalogState.value,
						onRetryCatalog: loadPublicGames
					}, null, 8, [
						"section",
						"page",
						"games",
						"catalog-state"
					])) : selected.value.id === "customer" && page.value === "verification" ? (openBlock(), createBlock(unref(AuthSecurity), { key: 6 })) : unifiedAccount.value ? (openBlock(), createBlock(unref(MyAccount), {
						key: 7,
						preview: ""
					})) : selected.value.id === "customer" ? (openBlock(), createBlock(unref(Customer), {
						key: 8,
						page: page.value
					}, null, 8, ["page"])) : selected.value.id === "admin" ? (openBlock(), createBlock(unref(Admin), {
						key: 9,
						page: page.value
					}, null, 8, ["page"])) : (openBlock(), createBlock(PreviewContents_default, {
						key: 10,
						section: selected.value.id,
						page: page.value,
						games: games.value,
						"catalog-state": catalogState.value,
						onRetryCatalog: loadPublicGames
					}, null, 8, [
						"section",
						"page",
						"games",
						"catalog-state"
					]))], 1024))];
				}),
				_: 1
			}, _parent));
		};
	}
});
// src/preview/PreviewExperience.vue
var PreviewExperience_exports = /* @__PURE__ */ __exportAll({ default: () => PreviewExperience_default });
var _sfc_setup = PreviewExperience_vue_vue_type_script_setup_true_lang_default.setup;
PreviewExperience_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewExperience.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewExperience_default = PreviewExperience_vue_vue_type_script_setup_true_lang_default;
export { customerSample as a, adminPageNotes as c, PreviewExperience_default as default, sample_controller_comfort_default as i, adminSections as l, marketSections as n, customerSections as o, previewMarketItems as r, adminDemoRows as s, PreviewExperience_exports as t };
