import { computed, createTextVNode, defineComponent, mergeProps, onMounted, reactive, ref, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { d as useSession, f as api, m as money, s as LocaleLink_default } from "../entry-server.js";
import { t as _plugin_vue_export_helper_default } from "./_plugin-vue_export-helper-DjkACiAr.js";
// src/components/AdminRecordForm.vue?vue&type=script&setup=true&lang.ts
var AdminRecordForm_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminRecordForm",
	__ssrInlineRender: true,
	props: {
		menu: {},
		row: {}
	},
	emits: ["saved"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const session = useSession();
		const rights = computed(() => session.account?.permissions ?? []);
		const row = props.row;
		const form = reactive({
			id: row?.id ?? "",
			name: row?.label ?? "",
			status: row?.status ?? "",
			membership: String(row?.membership ?? "standard"),
			category: String(row?.category ?? ""),
			platform: String(row?.platform ?? ""),
			description: String(row?.description ?? ""),
			unit: String(row?.unit ?? ""),
			minimum: Number(row?.minimum ?? 1),
			maximum: Number(row?.maximum ?? 100),
			cost: Number(row?.cost ?? 0),
			price: Number(row?.price ?? 0),
			floor: Number(row?.minimum_price ?? 0),
			markup: row?.markup_bps == null ? 0 : Number(row.markup_bps) / 100,
			mode: row?.markup_bps == null ? "fixed" : "percentage",
			discount: Number(row?.discount ?? 0),
			amount: 0,
			enabled: !["paused", "disabled"].includes(row?.status ?? ""),
			interval: Number(row?.interval_minutes ?? 60),
			reason: "",
			account: "",
			codes: "",
			permissions: Array.isArray(row?.permissions) ? [...row.permissions] : []
		});
		const permissions = ref([]);
		const memberships = ref([]);
		const busy = ref(false);
		const error = ref("");
		computed(() => Number(form.id.split(":").at(-1)));
		const testDeposit = computed(() => form.id.startsWith("sandbox:"));
		const formAvailable = computed(() => {
			if (props.menu === "packages") return rights.value.includes("finance") || rights.value.includes("roles");
			if (props.menu === "services") return !row?.external_id && !row?.id.startsWith("social:");
			if (props.menu === "orders") return form.id.startsWith("social:") && ["pending", "processing"].includes(form.status);
			if (props.menu === "payments") return testDeposit.value;
			if (props.menu === "pricing") return form.id.startsWith("current-package:");
			if (props.menu === "providers") return ["24term", "24social"].includes(form.id);
			return true;
		});
		onMounted(async () => {
			try {
				if (props.menu === "roles") permissions.value = (await api("admin-center/roles/options")).permissions;
				if (props.menu === "customers") memberships.value = (await api("admin-center/lists/membership?size=100")).rows.map((item) => item.id);
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (formAvailable.value) {
				_push(`<section${ssrRenderAttrs(mergeProps({ class: "admin-record surface" }, _attrs))} data-v-0c5ec702><h3 data-v-0c5ec702>${ssrInterpolate(unref(row) ? "จัดการ " + unref(row).label : "สร้างรายการ")}</h3>`);
				if (error.value) _push(`<p role="alert" data-v-0c5ec702>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<form class="form-grid" data-v-0c5ec702>`);
				if (__props.menu === "customers") {
					_push(`<!--[--><label data-v-0c5ec702>ระดับสมาชิก<select required data-v-0c5ec702><!--[-->`);
					ssrRenderList(memberships.value, (item) => {
						_push(`<option data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.membership) ? ssrLooseContain(form.membership, null) : ssrLooseEqual(form.membership, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-0c5ec702>สถานะบัญชี<select data-v-0c5ec702><option value="active" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "active") : ssrLooseEqual(form.status, "active")) ? " selected" : ""}>เปิดใช้งาน</option><option value="suspended" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "suspended") : ssrLooseEqual(form.status, "suspended")) ? " selected" : ""}>ระงับ</option></select></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "roles") {
					_push(`<!--[--><label data-v-0c5ec702>ชื่อบทบาท<input${ssrRenderAttr("value", form.name)} minlength="2" maxlength="60" required data-v-0c5ec702></label><fieldset data-v-0c5ec702><legend data-v-0c5ec702>สิทธิ์ของบทบาท</legend><!--[-->`);
					ssrRenderList(permissions.value, (permission) => {
						_push(`<label class="inline-choice" data-v-0c5ec702><input${ssrRenderDynamicModel("checkbox", form.permissions, permission.code)} type="checkbox"${ssrRenderAttr("value", permission.code)} data-v-0c5ec702> ${ssrInterpolate(permission.label)}</label>`);
					});
					_push(`<!--]--></fieldset><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "providers") _push(`<!--[--><label data-v-0c5ec702>ความถี่ (นาที)<input${ssrRenderAttr("value", form.interval)} type="number" min="5" max="1440" required data-v-0c5ec702></label><label class="inline-choice" data-v-0c5ec702><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-0c5ec702> เปิด Scheduled Sync แบบอ่านอย่างเดียว</label><!--]-->`);
				else _push(`<!---->`);
				if (__props.menu === "games") _push(`<label data-v-0c5ec702>หมวดหมู่เกม<input${ssrRenderAttr("value", form.category)} maxlength="80" data-v-0c5ec702></label>`);
				else _push(`<!---->`);
				if (["packages", "pricing"].includes(__props.menu) && rights.value.includes("finance")) _push(`<!--[--><label data-v-0c5ec702>วิธีราคา<select data-v-0c5ec702><option value="fixed" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขาย (บาท)</option><option value="percentage" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option><option value="fixed_markup" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed_markup") : ssrLooseEqual(form.mode, "fixed_markup")) ? " selected" : ""}>Markup (บาท)</option></select></label><label data-v-0c5ec702>ราคา / ส่วนต่าง<input${ssrRenderAttr("value", form.amount)} type="number" step="0.01" min="0" required data-v-0c5ec702></label><!--]-->`);
				else _push(`<!---->`);
				if (__props.menu === "services") {
					_push(`<!--[--><label data-v-0c5ec702>ชื่อบริการ<input${ssrRenderAttr("value", form.name)} maxlength="120" required data-v-0c5ec702></label><label data-v-0c5ec702>หมวดหมู่<input${ssrRenderAttr("value", form.category)} maxlength="80" required data-v-0c5ec702></label><label data-v-0c5ec702>แพลตฟอร์ม<input${ssrRenderAttr("value", form.platform)} maxlength="50" required data-v-0c5ec702></label><label data-v-0c5ec702>รายละเอียด<textarea maxlength="1000" required data-v-0c5ec702>${ssrInterpolate(form.description)}</textarea></label><label data-v-0c5ec702>หน่วย<input${ssrRenderAttr("value", form.unit)} maxlength="40" required data-v-0c5ec702></label><label data-v-0c5ec702>จำนวนขั้นต่ำ<input${ssrRenderAttr("value", form.minimum)} type="number" min="1" max="1000000" required data-v-0c5ec702></label><label data-v-0c5ec702>จำนวนสูงสุด<input${ssrRenderAttr("value", form.maximum)} type="number"${ssrRenderAttr("min", form.minimum)} max="1000000" required data-v-0c5ec702></label><label data-v-0c5ec702>ต้นทุน (สตางค์)<input${ssrRenderAttr("value", form.cost)} type="number" min="0" max="10000000" required data-v-0c5ec702></label><label data-v-0c5ec702>วิธีราคา<select data-v-0c5ec702><option value="fixed" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขายคงที่</option><option value="percentage" data-v-0c5ec702${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option></select></label>`);
					if (form.mode === "percentage") _push(`<label data-v-0c5ec702>Markup (%)<input${ssrRenderAttr("value", form.markup)} type="number" step="0.01" min="0" max="1000" required data-v-0c5ec702></label>`);
					else _push(`<label data-v-0c5ec702>ราคาขาย (สตางค์)<input${ssrRenderAttr("value", form.price)} type="number" min="1" max="10000000" required data-v-0c5ec702></label>`);
					_push(`<label data-v-0c5ec702>ราคาขั้นต่ำ (สตางค์)<input${ssrRenderAttr("value", form.floor)} type="number" min="0" max="10000000" required data-v-0c5ec702></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "wallets") _push(`<label data-v-0c5ec702>ยอดปรับ Test Wallet (สตางค์)<input${ssrRenderAttr("value", form.amount)} type="number" min="-1000000" max="1000000" required data-v-0c5ec702></label>`);
				else _push(`<!---->`);
				if (__props.menu === "wallets" || __props.menu === "inventory" && unref(row)?.status === "available") _push(`<label data-v-0c5ec702>เหตุผล<input${ssrRenderAttr("value", form.reason)} required minlength="3" maxlength="240" data-v-0c5ec702></label>`);
				else _push(`<!---->`);
				if (__props.menu === "refunds") _push(`<label data-v-0c5ec702>เหตุผลคืนเงิน<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-0c5ec702></label>`);
				else _push(`<!---->`);
				if (__props.menu === "promotions" || __props.menu === "membership") {
					_push(`<!--[--><label data-v-0c5ec702>รหัส<input${ssrRenderAttr("value", form.id)}${ssrIncludeBooleanAttr(!!unref(row)) ? " readonly" : ""} required maxlength="30" data-v-0c5ec702></label>`);
					if (__props.menu === "membership") _push(`<label data-v-0c5ec702>ชื่อระดับสมาชิก<input${ssrRenderAttr("value", form.name)} maxlength="80" required data-v-0c5ec702></label>`);
					else _push(`<!---->`);
					_push(`<label data-v-0c5ec702>ส่วนลด (%)<input${ssrRenderAttr("value", form.discount)} type="number"${ssrRenderAttr("min", __props.menu === "membership" ? 0 : 1)} max="50" required data-v-0c5ec702></label>`);
					if (__props.menu === "promotions") _push(`<label class="inline-choice" data-v-0c5ec702><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-0c5ec702> เปิดใช้งาน</label>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if ((__props.menu !== "inventory" || unref(row)?.status === "available") && (__props.menu !== "packages" || rights.value.includes("finance"))) _push(`<button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-0c5ec702>${ssrInterpolate(__props.menu === "orders" ? "ดำเนินการขั้นถัดไป" : __props.menu === "inventory" ? "ถอนสต็อก" : __props.menu === "payments" ? "ตรวจสอบ Sandbox Payment" : __props.menu === "services" ? "บันทึกฉบับร่าง" : __props.menu === "refunds" ? "คืน Test Wallet" : "บันทึก")}</button>`);
				else _push(`<!---->`);
				if (unref(row) && ["roles", "membership"].includes(__props.menu)) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} type="button" data-v-0c5ec702>ลบรายการ</button>`);
				else _push(`<!---->`);
				_push(`</form>`);
				if (__props.menu === "roles" && unref(row)) _push(`<form class="form-grid" data-v-0c5ec702><label data-v-0c5ec702>รหัสบัญชีเจ้าหน้าที่<input${ssrRenderAttr("value", form.account)} type="number" min="1" required data-v-0c5ec702></label><div class="button-row" data-v-0c5ec702><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-0c5ec702>มอบหมายบทบาท</button><button type="button"${ssrIncludeBooleanAttr(busy.value || Number(form.account) < 1) ? " disabled" : ""} data-v-0c5ec702>ถอนบทบาท</button></div></form>`);
				else _push(`<!---->`);
				if (__props.menu === "packages" && rights.value.includes("roles")) _push(`<form class="form-grid" data-v-0c5ec702><label data-v-0c5ec702>หลักฐานตรวจสิทธิ์<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-0c5ec702></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-0c5ec702>${ssrInterpolate(unref(row)?.status === "published" ? "หยุดเผยแพร่" : "เผยแพร่แพ็กเกจ")}</button></form>`);
				else _push(`<!---->`);
				if (__props.menu === "inventory" && unref(row)) _push(`<form class="form-grid" data-v-0c5ec702><label data-v-0c5ec702>เพิ่มรหัสสินค้า #${ssrInterpolate(unref(row).product_id)} (หนึ่งรหัสต่อบรรทัด)<textarea rows="3" maxlength="8100" autocomplete="off" required data-v-0c5ec702>${ssrInterpolate(form.codes)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-0c5ec702>เพิ่มสต็อก</button></form>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/AdminRecordForm.vue
var _sfc_setup$1 = AdminRecordForm_vue_vue_type_script_setup_true_lang_default.setup;
AdminRecordForm_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AdminRecordForm.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var AdminRecordForm_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminRecordForm_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-0c5ec702"]]);
// src/pages/AdminCenter.vue?vue&type=script&setup=true&lang.ts
var AdminCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminCenter",
	__ssrInlineRender: true,
	setup(__props) {
		const groups = [
			{
				label: "ภาพรวมธุรกิจ",
				menus: {
					dashboard: "Business Dashboard",
					reports: "Reports"
				}
			},
			{
				label: "ลูกค้าและสิทธิ์",
				menus: {
					customers: "Customer Management",
					roles: "Roles and Permissions",
					membership: "Membership",
					support: "Support"
				}
			},
			{
				label: "แค็ตตาล็อก",
				menus: {
					providers: "Providers",
					games: "Games",
					packages: "Packages",
					services: "Services",
					products: "Products",
					inventory: "Inventory"
				}
			},
			{
				label: "คำสั่งซื้อและการเงิน",
				menus: {
					orders: "Orders",
					payments: "Payments",
					wallets: "Wallets",
					refunds: "Refunds",
					pricing: "Pricing",
					promotions: "Promotions"
				}
			},
			{
				label: "เนื้อหาและระบบ",
				menus: {
					content: "Content",
					seo: "SEO",
					notifications: "Notifications",
					system: "System Administration"
				}
			}
		];
		const names = Object.assign({}, ...groups.map((group) => group.menus), {
			reviews: "Draft Review & Publish Approval",
			images: "Images"
		});
		const fields = {
			id: "รหัส",
			label: "รายการ",
			status: "สถานะ",
			price: "ราคาขาย",
			cost: "ต้นทุน",
			previous_price: "ราคาเดิม",
			total: "จำนวน",
			amount: "ยอด",
			balance: "ยอดคงเหลือ",
			stock: "คงเหลือ",
			updated: "เวลา",
			markup_bps: "Markup (bps)",
			interval_minutes: "รอบ (นาที)",
			next_run_at: "รอบถัดไป",
			last_attempt_at: "รอบล่าสุด",
			last_outcome: "ผลล่าสุด",
			product_id: "รหัสสินค้า",
			actor_id: "ผู้ดำเนินการ",
			submitted_at: "ส่งตรวจ",
			decided_at: "ผลตรวจเมื่อ",
			publish_at: "กำหนดเผยแพร่",
			channel: "ช่องทาง",
			recipients: "จำนวนผู้รับ",
			attempts: "ครั้งที่ล้มเหลวในรอบนี้",
			last_error: "ข้อผิดพลาดล่าสุด",
			last_failure_at: "ล้มเหลวล่าสุด"
		};
		const statusText = {
			active: "เปิดใช้งาน",
			suspended: "ระงับ",
			published: "เผยแพร่",
			draft: "ฉบับร่าง",
			scheduled: "ตั้งเวลา",
			pending: "รอตรวจ",
			approved: "อนุมัติ",
			rejected: "ส่งกลับ",
			superseded: "มีฉบับใหม่",
			disabled: "ปิด",
			archived: "เก็บถาวร",
			ok: "สำเร็จ"
		};
		const bulkLabels = {
			customers: "ระงับบัญชี",
			packages: "หยุดเผยแพร่",
			services: "หยุดเผยแพร่",
			products: "เก็บถาวร",
			promotions: "ปิดโปรโมชัน",
			content: "เก็บถาวร",
			images: "ปิดรูปภาพ"
		};
		const filterOptions = {
			customers: ["active", "suspended"],
			providers: [
				"default",
				"scheduled",
				"paused"
			],
			games: ["available", "unavailable"],
			packages: [
				"published",
				"draft",
				"unavailable"
			],
			services: [
				"published",
				"draft",
				"approved",
				"disabled",
				"restricted",
				"unavailable"
			],
			products: [
				"draft",
				"published",
				"archived"
			],
			inventory: [
				"available",
				"reserved",
				"delivered",
				"withdrawn"
			],
			orders: [
				"pending",
				"processing",
				"completed",
				"cancelled",
				"success",
				"canceled",
				"delivered",
				"refunded"
			],
			payments: [
				"demo",
				"creating",
				"pending",
				"expired",
				"failed",
				"paid",
				"review",
				"refunded"
			],
			wallets: ["active", "suspended"],
			refunds: [
				"requested",
				"refunded",
				"review"
			],
			pricing: ["current", "changed"],
			promotions: ["active", "disabled"],
			content: [
				"draft",
				"scheduled",
				"published",
				"archived"
			],
			images: [
				"pending",
				"approved",
				"disabled"
			],
			notifications: [
				"queued",
				"retrying",
				"delivered",
				"skipped",
				"failed"
			],
			support: [
				"open",
				"closed",
				"in_progress",
				"waiting_customer"
			],
			seo: [
				"DRAFT",
				"TRANSLATED",
				"REVIEW_REQUIRED",
				"APPROVED",
				"PUBLISHED",
				"redirect:301",
				"redirect:308",
				"sitemap",
				"excluded"
			],
			reports: [
				"orders",
				"delivered",
				"refunded",
				"demo",
				"sandbox_paid",
				"open"
			],
			reviews: [
				"pending",
				"approved",
				"rejected",
				"superseded"
			]
		};
		const session = useSession();
		const route = useRoute();
		useRouter();
		const available = ref([]);
		const info = ref({
			review: false,
			approve: false
		});
		const active = ref("dashboard");
		const listing = ref();
		const q = ref("");
		const state = ref("");
		const sort = ref("id");
		const direction = ref("asc");
		const page = ref(1);
		const size = ref(25);
		const selected = ref([]);
		const record = ref();
		const showForm = ref(false);
		const publishAt = ref("");
		const review = ref();
		const imagePreview = ref(false);
		const system = ref();
		const busy = ref(false);
		const saving = ref(false);
		const error = ref("");
		const status = ref("");
		let lastRequest = 0;
		const rights = computed(() => session.account?.permissions ?? []);
		const menu = computed(() => active.value === "images" ? {
			id: "images",
			bulk: true,
			editor: "assets"
		} : available.value.find((item) => item.id === active.value));
		const columns = computed(() => Object.keys(listing.value?.rows[0] ?? {}).filter((key) => ![
			"description",
			"external_id",
			"minimum_price",
			"reference"
		].includes(key) || active.value === "reviews"));
		const canCreate = computed(() => [
			"roles",
			"services",
			"promotions",
			"membership"
		].includes(active.value));
		const canEdit = computed(() => [
			"customers",
			"roles",
			"providers",
			"games",
			"packages",
			"services",
			"inventory",
			"orders",
			"payments",
			"wallets",
			"refunds",
			"pricing",
			"promotions",
			"membership"
		].includes(active.value));
		const hasRowAction = computed(() => canEdit.value || menu.value?.editor || [
			"reviews",
			"services",
			"images",
			"content",
			"products",
			"notifications"
		].includes(active.value));
		const canSubmit = computed(() => record.value && [
			"products",
			"services",
			"content",
			"images"
		].includes(active.value) && (active.value === "images" ? record.value.status === "pending" : record.value.status === "draft") && !record.value.id.startsWith("social:"));
		const params = computed(() => new URLSearchParams({
			q: q.value,
			status: state.value,
			sort: sort.value,
			direction: direction.value,
			page: String(page.value),
			size: String(size.value)
		}).toString());
		function format(key, value, row) {
			if (value === null) return "—";
			if (key === "status" || key === "last_outcome") return statusText[String(value)] ?? String(value);
			if (typeof value === "number" && ([
				"price",
				"previous_price",
				"balance",
				"amount",
				"promotion",
				"minimum_profit"
			].includes(key) || key === "cost" && active.value !== "packages")) return money(value);
			if (key === "cost" && typeof value === "string" && active.value === "packages") return value + " THB";
			if (typeof value === "string" && (key === "updated" || key.endsWith("_at"))) return new Intl.DateTimeFormat("th-TH", {
				dateStyle: "medium",
				timeStyle: "short"
			}).format(new Date(value));
			if (key === "label" && active.value === "reviews") return names[String(value)] ?? String(value);
			if (key === "label" && !value) return row?.id ?? "—";
			return Array.isArray(value) ? value.join(", ") : String(value);
		}
		async function load() {
			const seq = ++lastRequest;
			busy.value = true;
			error.value = "";
			selected.value = [];
			record.value = void 0;
			showForm.value = false;
			review.value = void 0;
			try {
				const target = active.value === "reviews" ? "reviews" : "lists/" + active.value;
				const [result, systemStatus] = await Promise.all([api("admin-center/" + target + "?" + params.value), active.value === "system" ? api("admin-center/system/status") : void 0]);
				if (seq === lastRequest) {
					listing.value = result;
					system.value = systemStatus;
				}
			} catch (failure) {
				if (seq === lastRequest) {
					error.value = failure.message;
					listing.value = void 0;
				}
			} finally {
				if (seq === lastRequest) busy.value = false;
			}
		}
		onMounted(async () => {
			try {
				const response = await api("admin-center/menus");
				available.value = response.menus;
				info.value = response;
				const target = String(route.query.section ?? "");
				if (available.value.some((item) => item.id === target) || target === "reviews" && response.review || target === "images" && rights.value.includes("catalog")) {
					active.value = target;
					if (target === "reviews") state.value = "pending";
				}
				await load();
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[--><header class="catalog-heading admin-title" data-v-03e0c090><h1 data-v-03e0c090>SocialOne Admin Center</h1><p data-v-03e0c090>จัดการธุรกิจ · Local / Test Wallet</p></header>`);
			if (error.value) _push(`<p role="alert" data-v-03e0c090>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (available.value.length) {
				_push(`<div class="business-admin" data-v-03e0c090><nav class="surface business-admin-nav" aria-label="เมนู Admin Center" data-v-03e0c090><!--[-->`);
				ssrRenderList(groups, (group) => {
					_push(`<div data-v-03e0c090>`);
					if (Object.keys(group.menus).some((key) => available.value.some((item) => item.id === key))) _push(`<h2 data-v-03e0c090>${ssrInterpolate(group.label)}</h2>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(group.menus, (label, key) => {
						_push(`<!--[-->`);
						if (available.value.some((item) => item.id === key)) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === key ? "page" : void 0)} data-v-03e0c090>${ssrInterpolate(label)}</button>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					});
					_push(`<!--]--></div>`);
				});
				_push(`<!--]-->`);
				if (info.value.review) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === "reviews" ? "page" : void 0)} data-v-03e0c090>${ssrInterpolate(unref(names).reviews)}</button>`);
				else _push(`<!---->`);
				_push(`</nav><section class="surface business-admin-panel"${ssrRenderAttr("aria-busy", busy.value)} data-v-03e0c090><div class="section-heading" data-v-03e0c090><h2 data-v-03e0c090>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin.title") : unref(names)[active.value])}</h2><div class="button-row" data-v-03e0c090>`);
				if (active.value === "content" && rights.value.includes("catalog")) _push(`<button type="button" data-v-03e0c090>Images</button>`);
				else _push(`<!---->`);
				if (active.value === "products") _push(`<button type="button" data-v-03e0c090>Images</button>`);
				else _push(`<!---->`);
				if (menu.value?.editor) _push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin-market",
					query: { tab: menu.value.editor }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิดเครื่องมือจัดการ`);
						else return [createTextVNode("เปิดเครื่องมือจัดการ")];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (active.value === "services" && rights.value.includes("catalog") || active.value === "reviews" && info.value.approve) _push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin-market",
					query: { tab: "social-review" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`ตรวจบริการ 24Social`);
						else return [createTextVNode("ตรวจบริการ 24Social")];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (canCreate.value) _push(`<button type="button" data-v-03e0c090>สร้างรายการ</button>`);
				else _push(`<!---->`);
				if (active.value === "reports") _push(`<a${ssrRenderAttr("href", "/api/v1/admin-center/reports/export?" + params.value)} data-v-03e0c090>ส่งออก CSV</a>`);
				else _push(`<!---->`);
				_push(`</div></div>`);
				if (status.value) _push(`<p role="status" data-v-03e0c090>${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (system.value) _push(`<p data-v-03e0c090>${ssrInterpolate(system.value.database)} · ${ssrInterpolate(system.value.revision)} · ${ssrInterpolate(system.value.mode)} · ${ssrInterpolate(system.value.imported ? "นำเข้าฐานข้อมูลแล้ว" : "รอนำเข้าฐานข้อมูล")}</p>`);
				else _push(`<!---->`);
				if (active.value === "dashboard") {
					_push(`<!--[--><div class="admin-metrics" data-v-03e0c090><!--[-->`);
					ssrRenderList(listing.value?.rows, (row) => {
						_push(`<article class="admin-metric" data-v-03e0c090><span data-v-03e0c090>${ssrInterpolate(row.label)}</span><strong data-v-03e0c090>${ssrInterpolate(row.unit === "satang" ? unref(money)(Number(row.total)) : row.total)}</strong></article>`);
					});
					_push(`<!--]--></div>`);
					if (!busy.value && !listing.value?.rows.length) _push(`<p data-v-03e0c090>เลือกเมนูที่ได้รับสิทธิ์เพื่อเริ่มงาน</p>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else {
					_push(`<!--[--><form class="business-admin-filters" data-v-03e0c090><label data-v-03e0c090>ค้นหา<input${ssrRenderAttr("value", q.value)} type="search" maxlength="120" data-v-03e0c090></label><label data-v-03e0c090>สถานะ<select data-v-03e0c090><option value="" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, "") : ssrLooseEqual(state.value, "")) ? " selected" : ""}>ทั้งหมด</option><!--[-->`);
					ssrRenderList(filterOptions[active.value] ?? [], (option) => {
						_push(`<option${ssrRenderAttr("value", option)} data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, option) : ssrLooseEqual(state.value, option)) ? " selected" : ""}>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin." + option) : statusText[option] ?? option)}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-03e0c090>เรียงตาม<select data-v-03e0c090><option value="id" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "id") : ssrLooseEqual(sort.value, "id")) ? " selected" : ""}>รหัส</option><option value="label" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "label") : ssrLooseEqual(sort.value, "label")) ? " selected" : ""}>รายการ</option><option value="status" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "status") : ssrLooseEqual(sort.value, "status")) ? " selected" : ""}>สถานะ</option></select></label><label data-v-03e0c090>ลำดับ<select data-v-03e0c090><option value="asc" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "asc") : ssrLooseEqual(direction.value, "asc")) ? " selected" : ""}>น้อยไปมาก</option><option value="desc" data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "desc") : ssrLooseEqual(direction.value, "desc")) ? " selected" : ""}>มากไปน้อย</option></select></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-03e0c090>ค้นหา</button></form>`);
					if (busy.value) _push(`<p role="status" data-v-03e0c090>กำลังโหลดรายการ…</p>`);
					else if (listing.value && !listing.value.rows.length) _push(`<p data-v-03e0c090>ไม่พบรายการ</p>`);
					else if (listing.value) {
						_push(`<!--[-->`);
						if (menu.value?.bulk && selected.value.length) _push(`<button${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} type="button" data-v-03e0c090>${ssrInterpolate(bulkLabels[active.value])} (${ssrInterpolate(selected.value.length)})</button>`);
						else _push(`<!---->`);
						_push(`<div class="business-admin-table" tabindex="0" role="region"${ssrRenderAttr("aria-label", unref(names)[active.value])} data-v-03e0c090><table data-v-03e0c090><thead data-v-03e0c090><tr data-v-03e0c090>`);
						if (menu.value?.bulk) _push(`<th scope="col" data-v-03e0c090>เลือก</th>`);
						else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(columns.value, (column) => {
							_push(`<th scope="col" data-v-03e0c090>${ssrInterpolate(fields[column] ?? column)}</th>`);
						});
						_push(`<!--]-->`);
						if (hasRowAction.value) _push(`<th scope="col" data-v-03e0c090>ดำเนินการ</th>`);
						else _push(`<!---->`);
						_push(`</tr></thead><tbody data-v-03e0c090><!--[-->`);
						ssrRenderList(listing.value.rows, (row) => {
							_push(`<tr data-v-03e0c090>`);
							if (menu.value?.bulk) _push(`<td data-v-03e0c090><input${ssrRenderDynamicModel("checkbox", selected.value, row.id)} type="checkbox"${ssrRenderAttr("value", row.id)}${ssrRenderAttr("aria-label", "เลือก " + row.id)}${ssrIncludeBooleanAttr(row.id.startsWith("social:") && ![
								"approved",
								"published",
								"disabled"
							].includes(row.status)) ? " disabled" : ""} data-v-03e0c090></td>`);
							else _push(`<!---->`);
							_push(`<!--[-->`);
							ssrRenderList(columns.value, (column) => {
								_push(`<td data-v-03e0c090>`);
								if (active.value === "notifications" && column === "status") _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin." + row.status))}<!--]-->`);
								else if (active.value === "notifications" && column === "last_error" && row.last_error) _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin.writeError"))}<!--]-->`);
								else _push(`<!--[-->${ssrInterpolate(format(column, row[column] ?? null, row))}<!--]-->`);
								_push(`</td>`);
							});
							_push(`<!--]-->`);
							if (hasRowAction.value) {
								_push(`<td data-v-03e0c090>`);
								if (active.value === "notifications") {
									_push(`<!--[-->`);
									if (row.status === "failed") _push(`<button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-03e0c090>${ssrInterpolate(_ctx.$t("notifications.admin.retry"))}</button>`);
									else _push(`<!---->`);
									_push(`<!--]-->`);
								} else _push(`<button type="button"${ssrRenderAttr("aria-pressed", record.value?.id === row.id)} data-v-03e0c090>เปิด ${ssrInterpolate(row.id)}</button>`);
								_push(`</td>`);
							} else _push(`<!---->`);
							_push(`</tr>`);
						});
						_push(`<!--]--></tbody></table></div><!--]-->`);
					} else _push(`<!---->`);
					if (listing.value) _push(`<div class="business-admin-pages" data-v-03e0c090><span data-v-03e0c090>${ssrInterpolate(listing.value.total)} รายการ · หน้า ${ssrInterpolate(page.value)} / ${ssrInterpolate(Math.max(1, Math.ceil(listing.value.total / size.value)))}</span><label data-v-03e0c090>รายการต่อหน้า<select data-v-03e0c090><option${ssrRenderAttr("value", 10)} data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 10) : ssrLooseEqual(size.value, 10)) ? " selected" : ""}>10</option><option${ssrRenderAttr("value", 25)} data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 25) : ssrLooseEqual(size.value, 25)) ? " selected" : ""}>25</option><option${ssrRenderAttr("value", 50)} data-v-03e0c090${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 50) : ssrLooseEqual(size.value, 50)) ? " selected" : ""}>50</option></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value <= 1) ? " disabled" : ""} data-v-03e0c090>ก่อนหน้า</button><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value * size.value >= listing.value.total) ? " disabled" : ""} data-v-03e0c090>ถัดไป</button></div>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				}
				if (showForm.value) _push(ssrRenderComponent(AdminRecordForm_default, {
					key: active.value + (record.value?.id ?? ""),
					menu: active.value,
					row: record.value,
					onSaved: ($event) => {
						load();
						status.value = "บันทึกแล้ว";
					}
				}, null, _parent));
				else _push(`<!---->`);
				if (active.value === "services" && record.value?.id.startsWith("social:")) _push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin-market",
					query: {
						tab: "social-review",
						record: record.value.id.slice(7)
					}
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`จัดการ ${ssrInterpolate(record.value.label)}`);
						else return [createTextVNode("จัดการ " + toDisplayString(record.value.label), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (record.value && menu.value?.editor && !showForm.value) {
					_push(`<div class="button-row" data-v-03e0c090>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/admin-market",
						query: {
							tab: menu.value.editor,
							record: record.value.id
						}
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`จัดการ ${ssrInterpolate(record.value.label)}`);
							else return [createTextVNode("จัดการ " + toDisplayString(record.value.label), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else _push(`<!---->`);
				if (canSubmit.value) {
					_push(`<form class="business-admin-review" data-v-03e0c090><h3 data-v-03e0c090>${ssrInterpolate(record.value?.label)}</h3>`);
					if (active.value === "content") _push(`<label data-v-03e0c090>ตั้งเวลาเผยแพร่ตามเวลาท้องถิ่น<input${ssrRenderAttr("value", publishAt.value)} type="datetime-local" data-v-03e0c090></label>`);
					else _push(`<!---->`);
					_push(`<button class="primary"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-03e0c090>ส่งฉบับร่างเพื่อตรวจ</button></form>`);
				} else _push(`<!---->`);
				if (review.value && record.value) {
					_push(`<section class="business-admin-review" data-v-03e0c090><h3 data-v-03e0c090>${ssrInterpolate(unref(names)[record.value.label])} · ${ssrInterpolate(record.value.reference)}</h3>`);
					if (review.value.changed) _push(`<p data-v-03e0c090>ฉบับร่างปัจจุบันต่างจากฉบับที่ส่งตรวจ</p>`);
					else _push(`<!---->`);
					if (record.value.label === "images" && review.value.draft.url) {
						_push(`<div data-v-03e0c090><button type="button"${ssrRenderAttr("aria-pressed", imagePreview.value)} data-v-03e0c090>ตัวอย่างรูป</button>`);
						if (imagePreview.value) _push(`<img class="admin-image-review"${ssrRenderAttr("src", String(review.value.draft.url))}${ssrRenderAttr("alt", String(review.value.draft.alt))} referrerpolicy="no-referrer" data-v-03e0c090>`);
						else _push(`<!---->`);
						_push(`</div>`);
					} else _push(`<!---->`);
					_push(`<dl data-v-03e0c090><!--[-->`);
					ssrRenderList(review.value.draft, (value, key) => {
						_push(`<!--[--><dt data-v-03e0c090>${ssrInterpolate(fields[key] ?? key)}</dt><dd data-v-03e0c090>${ssrInterpolate(format(key, value))}</dd><!--]-->`);
					});
					_push(`<!--]--></dl>`);
					if (review.value.can_decide) _push(`<div class="button-row" data-v-03e0c090><button class="primary" type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-03e0c090>อนุมัติการเผยแพร่</button><button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-03e0c090>ส่งกลับฉบับร่าง</button></div>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`</section></div>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/AdminCenter.vue
var _sfc_setup = AdminCenter_vue_vue_type_script_setup_true_lang_default.setup;
AdminCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AdminCenter.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AdminCenter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminCenter_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-03e0c090"]]);
export { AdminCenter_default as default };
