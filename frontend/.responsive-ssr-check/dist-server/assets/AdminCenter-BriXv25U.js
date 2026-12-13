import { computed, createTextVNode, defineComponent, mergeProps, onMounted, reactive, ref, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { A as money, C as LocaleLink_default, F as useI18n, O as api, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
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
			clearPromotion: false,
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
				_push(`<section${ssrRenderAttrs(mergeProps({ class: "admin-record surface" }, _attrs))} data-v-61dc5af4><h3 data-v-61dc5af4>${ssrInterpolate(unref(row) ? "จัดการ " + unref(row).label : "สร้างรายการ")}</h3>`);
				if (error.value) _push(`<p role="alert" data-v-61dc5af4>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<form class="form-grid" data-v-61dc5af4>`);
				if (__props.menu === "customers") {
					_push(`<!--[--><label data-v-61dc5af4>ระดับสมาชิก<select required data-v-61dc5af4><!--[-->`);
					ssrRenderList(memberships.value, (item) => {
						_push(`<option data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.membership) ? ssrLooseContain(form.membership, null) : ssrLooseEqual(form.membership, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-61dc5af4>สถานะบัญชี<select data-v-61dc5af4><option value="active" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "active") : ssrLooseEqual(form.status, "active")) ? " selected" : ""}>เปิดใช้งาน</option><option value="suspended" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "suspended") : ssrLooseEqual(form.status, "suspended")) ? " selected" : ""}>ระงับ</option></select></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "roles") {
					_push(`<!--[--><label data-v-61dc5af4>ชื่อบทบาท<input${ssrRenderAttr("value", form.name)} minlength="2" maxlength="60" required data-v-61dc5af4></label><fieldset data-v-61dc5af4><legend data-v-61dc5af4>สิทธิ์ของบทบาท</legend><!--[-->`);
					ssrRenderList(permissions.value, (permission) => {
						_push(`<label class="inline-choice" data-v-61dc5af4><input${ssrRenderDynamicModel("checkbox", form.permissions, permission.code)} type="checkbox"${ssrRenderAttr("value", permission.code)} data-v-61dc5af4> ${ssrInterpolate(permission.label)}</label>`);
					});
					_push(`<!--]--></fieldset><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "providers") _push(`<!--[--><label data-v-61dc5af4>ความถี่ (นาที)<input${ssrRenderAttr("value", form.interval)} type="number" min="5" max="1440" required data-v-61dc5af4></label><label class="inline-choice" data-v-61dc5af4><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-61dc5af4> เปิด Scheduled Sync แบบอ่านอย่างเดียว</label><!--]-->`);
				else _push(`<!---->`);
				if (__props.menu === "games") _push(`<label data-v-61dc5af4>หมวดหมู่เกม<input${ssrRenderAttr("value", form.category)} maxlength="80" data-v-61dc5af4></label>`);
				else _push(`<!---->`);
				if (["packages", "pricing"].includes(__props.menu) && rights.value.includes("finance")) {
					_push(`<!--[-->`);
					if (unref(row)?.promotion != null) _push(`<p data-v-61dc5af4>${ssrInterpolate(_ctx.$t("providerCatalog.038"))} ${ssrInterpolate(Number(unref(row).promotion) / 100)} THB</p>`);
					else _push(`<!---->`);
					if (unref(row)?.promotion != null) _push(`<label class="inline-choice" data-v-61dc5af4><input${ssrRenderDynamicModel("checkbox", form.clearPromotion, void 0)} type="checkbox" data-v-61dc5af4> ${ssrInterpolate(_ctx.$t("providerCatalog.039"))}</label>`);
					else _push(`<!---->`);
					_push(`<label data-v-61dc5af4>วิธีราคา<select data-v-61dc5af4><option value="fixed" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขาย (บาท)</option><option value="percentage" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option><option value="fixed_markup" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed_markup") : ssrLooseEqual(form.mode, "fixed_markup")) ? " selected" : ""}>Markup (บาท)</option></select></label><label data-v-61dc5af4>ราคา / ส่วนต่าง<input${ssrRenderAttr("value", form.amount)} type="number" step="0.01" min="0" required data-v-61dc5af4></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "services") {
					_push(`<!--[--><label data-v-61dc5af4>ชื่อบริการ<input${ssrRenderAttr("value", form.name)} maxlength="120" required data-v-61dc5af4></label><label data-v-61dc5af4>หมวดหมู่<input${ssrRenderAttr("value", form.category)} maxlength="80" required data-v-61dc5af4></label><label data-v-61dc5af4>แพลตฟอร์ม<input${ssrRenderAttr("value", form.platform)} maxlength="50" required data-v-61dc5af4></label><label data-v-61dc5af4>รายละเอียด<textarea maxlength="1000" required data-v-61dc5af4>${ssrInterpolate(form.description)}</textarea></label><label data-v-61dc5af4>หน่วย<input${ssrRenderAttr("value", form.unit)} maxlength="40" required data-v-61dc5af4></label><label data-v-61dc5af4>จำนวนขั้นต่ำ<input${ssrRenderAttr("value", form.minimum)} type="number" min="1" max="1000000" required data-v-61dc5af4></label><label data-v-61dc5af4>จำนวนสูงสุด<input${ssrRenderAttr("value", form.maximum)} type="number"${ssrRenderAttr("min", form.minimum)} max="1000000" required data-v-61dc5af4></label><label data-v-61dc5af4>ต้นทุน (สตางค์)<input${ssrRenderAttr("value", form.cost)} type="number" min="0" max="10000000" required data-v-61dc5af4></label><label data-v-61dc5af4>วิธีราคา<select data-v-61dc5af4><option value="fixed" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขายคงที่</option><option value="percentage" data-v-61dc5af4${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option></select></label>`);
					if (form.mode === "percentage") _push(`<label data-v-61dc5af4>Markup (%)<input${ssrRenderAttr("value", form.markup)} type="number" step="0.01" min="0" max="1000" required data-v-61dc5af4></label>`);
					else _push(`<label data-v-61dc5af4>ราคาขาย (สตางค์)<input${ssrRenderAttr("value", form.price)} type="number" min="1" max="10000000" required data-v-61dc5af4></label>`);
					_push(`<label data-v-61dc5af4>ราคาขั้นต่ำ (สตางค์)<input${ssrRenderAttr("value", form.floor)} type="number" min="0" max="10000000" required data-v-61dc5af4></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "wallets") _push(`<label data-v-61dc5af4>ยอดปรับ Test Wallet (สตางค์)<input${ssrRenderAttr("value", form.amount)} type="number" min="-1000000" max="1000000" required data-v-61dc5af4></label>`);
				else _push(`<!---->`);
				if (__props.menu === "wallets" || __props.menu === "inventory" && unref(row)?.status === "available") _push(`<label data-v-61dc5af4>เหตุผล<input${ssrRenderAttr("value", form.reason)} required minlength="3" maxlength="240" data-v-61dc5af4></label>`);
				else _push(`<!---->`);
				if (__props.menu === "refunds") _push(`<label data-v-61dc5af4>เหตุผลคืนเงิน<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-61dc5af4></label>`);
				else _push(`<!---->`);
				if (__props.menu === "promotions" || __props.menu === "membership") {
					_push(`<!--[--><label data-v-61dc5af4>รหัส<input${ssrRenderAttr("value", form.id)}${ssrIncludeBooleanAttr(!!unref(row)) ? " readonly" : ""} required maxlength="30" data-v-61dc5af4></label>`);
					if (__props.menu === "membership") _push(`<label data-v-61dc5af4>ชื่อระดับสมาชิก<input${ssrRenderAttr("value", form.name)} maxlength="80" required data-v-61dc5af4></label>`);
					else _push(`<!---->`);
					_push(`<label data-v-61dc5af4>ส่วนลด (%)<input${ssrRenderAttr("value", form.discount)} type="number"${ssrRenderAttr("min", __props.menu === "membership" ? 0 : 1)} max="50" required data-v-61dc5af4></label>`);
					if (__props.menu === "promotions") _push(`<label class="inline-choice" data-v-61dc5af4><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-61dc5af4> เปิดใช้งาน</label>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if ((__props.menu !== "inventory" || unref(row)?.status === "available") && (__props.menu !== "packages" || rights.value.includes("finance"))) _push(`<button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-61dc5af4>${ssrInterpolate(__props.menu === "orders" ? "ดำเนินการขั้นถัดไป" : __props.menu === "inventory" ? "ถอนสต็อก" : __props.menu === "payments" ? "ตรวจสอบ Sandbox Payment" : __props.menu === "services" ? "บันทึกฉบับร่าง" : __props.menu === "refunds" ? "คืน Test Wallet" : "บันทึก")}</button>`);
				else _push(`<!---->`);
				if (unref(row) && ["roles", "membership"].includes(__props.menu)) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} type="button" data-v-61dc5af4>ลบรายการ</button>`);
				else _push(`<!---->`);
				_push(`</form>`);
				if (__props.menu === "roles" && unref(row)) _push(`<form class="form-grid" data-v-61dc5af4><label data-v-61dc5af4>รหัสบัญชีเจ้าหน้าที่<input${ssrRenderAttr("value", form.account)} type="number" min="1" required data-v-61dc5af4></label><div class="button-row" data-v-61dc5af4><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-61dc5af4>มอบหมายบทบาท</button><button type="button"${ssrIncludeBooleanAttr(busy.value || Number(form.account) < 1) ? " disabled" : ""} data-v-61dc5af4>ถอนบทบาท</button></div></form>`);
				else _push(`<!---->`);
				if (__props.menu === "packages" && rights.value.includes("roles")) _push(`<form class="form-grid" data-v-61dc5af4><label data-v-61dc5af4>หลักฐานตรวจสิทธิ์<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-61dc5af4></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-61dc5af4>${ssrInterpolate(unref(row)?.status === "published" ? "หยุดเผยแพร่" : "เผยแพร่แพ็กเกจ")}</button></form>`);
				else _push(`<!---->`);
				if (__props.menu === "inventory" && unref(row)) _push(`<form class="form-grid" data-v-61dc5af4><label data-v-61dc5af4>เพิ่มรหัสสินค้า #${ssrInterpolate(unref(row).product_id)} (หนึ่งรหัสต่อบรรทัด)<textarea rows="3" maxlength="8100" autocomplete="off" required data-v-61dc5af4>${ssrInterpolate(form.codes)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-61dc5af4>เพิ่มสต็อก</button></form>`);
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
var AdminRecordForm_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminRecordForm_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-61dc5af4"]]);
// src/pages/AdminCenter.vue?vue&type=script&setup=true&lang.ts
var AdminCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminCenter",
	__ssrInlineRender: true,
	setup(__props) {
		const groups = [
			{
				label: "group.business",
				menus: {
					dashboard: "menu.dashboard",
					reports: "menu.reports"
				}
			},
			{
				label: "group.customers",
				menus: {
					customers: "menu.customers",
					roles: "menu.roles",
					membership: "menu.membership",
					support: "menu.support"
				}
			},
			{
				label: "group.catalog",
				menus: {
					providers: "menu.providers",
					games: "menu.games",
					packages: "menu.packages",
					services: "menu.services",
					products: "menu.products",
					inventory: "menu.inventory"
				}
			},
			{
				label: "group.orders",
				menus: {
					orders: "menu.orders",
					payments: "menu.payments",
					wallets: "menu.wallets",
					refunds: "menu.refunds",
					pricing: "menu.pricing",
					promotions: "menu.promotions"
				}
			},
			{
				label: "group.content",
				menus: {
					content: "menu.content",
					seo: "menu.seo",
					notifications: "menu.notifications",
					system: "menu.system"
				}
			}
		];
		const nameKeys = Object.assign({}, ...groups.map((group) => group.menus), {
			reviews: "menu.reviews",
			images: "menu.images"
		});
		const metricKeys = /* @__PURE__ */ new Map([
			["audit", "metrics.audit"],
			["customers", "metrics.customers"],
			["catalog", "metrics.catalog"],
			["orders", "menu.orders"],
			["payments", "metrics.payments"],
			["sales", "metrics.sales"],
			["support", "metrics.support"]
		]);
		const fieldKeys = {
			id: "field.id",
			label: "field.label",
			status: "field.status",
			price: "field.price",
			cost: "field.cost",
			previous_price: "field.previousPrice",
			total: "field.total",
			amount: "field.amount",
			balance: "field.balance",
			stock: "field.stock",
			updated: "field.updated",
			markup_bps: "field.markup",
			interval_minutes: "field.interval",
			next_run_at: "field.nextRun",
			last_attempt_at: "field.lastAttempt",
			last_outcome: "field.lastOutcome",
			product_id: "field.productId",
			actor_id: "field.actorId",
			submitted_at: "field.submitted",
			decided_at: "field.decided",
			publish_at: "field.publishAt",
			channel: "field.channel",
			recipients: "field.recipients",
			attempts: "field.attempts",
			last_error: "field.lastError",
			last_failure_at: "field.lastFailure"
		};
		const statusKeys = {
			active: "status.active",
			suspended: "status.suspended",
			published: "status.published",
			draft: "status.draft",
			scheduled: "status.scheduled",
			pending: "status.pending",
			approved: "status.approved",
			rejected: "status.rejected",
			superseded: "status.superseded",
			disabled: "status.disabled",
			archived: "status.archived",
			ok: "status.ok"
		};
		const bulkKeys = {
			customers: "bulk.suspend",
			packages: "bulk.unpublish",
			services: "bulk.unpublish",
			products: "bulk.archive",
			promotions: "bulk.disablePromotion",
			content: "bulk.archive",
			images: "bulk.disableImages"
		};
		const { t } = useI18n();
		const label = (key) => t("adminCenter." + key);
		const metricLabel = (row) => {
			const key = metricKeys.get(row.id);
			return key ? label(key) : row.label;
		};
		const name = (key) => label(nameKeys[key] ?? key);
		const field = (key) => fieldKeys[key] ? label(fieldKeys[key]) : key;
		const statusLabel = (key) => statusKeys[key] ? label(statusKeys[key]) : key;
		const bulkLabel = (key) => label(bulkKeys[key] ?? key);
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
		const refreshFailure = ref(false);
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
			if (key === "status" || key === "last_outcome") return statusLabel(String(value));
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
			if (key === "label" && active.value === "reviews") return name(String(value));
			if (key === "label" && !value) return row?.id ?? "—";
			return Array.isArray(value) ? value.join(", ") : String(value);
		}
		async function load(isRefreshRetry = false) {
			const seq = ++lastRequest;
			if (!isRefreshRetry) refreshFailure.value = false;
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
					refreshFailure.value = false;
				}
				return seq === lastRequest;
			} catch (failure) {
				if (seq === lastRequest) {
					error.value = failure.message;
					listing.value = void 0;
				}
				return false;
			} finally {
				if (seq === lastRequest) busy.value = false;
			}
		}
		async function formSaved() {
			const actionMenu = active.value;
			const actionRequest = lastRequest;
			status.value = "";
			const refreshed = await load();
			if (active.value === actionMenu && lastRequest === actionRequest + 1) {
				if (refreshed) status.value = label("saved");
				else refreshFailure.value = true;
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
			_push(`<!--[--><header class="catalog-heading admin-title" data-v-1675623f><h1 data-v-1675623f>${ssrInterpolate(label("title"))}</h1><p data-v-1675623f>${ssrInterpolate(label("subtitle"))}</p></header>`);
			if (error.value && refreshFailure.value) _push(`<div class="admin-refresh-alert button-row" role="alert" data-v-1675623f><span data-v-1675623f>${ssrInterpolate(label("refreshPartial"))} ${ssrInterpolate(error.value)}</span><button type="button" data-test="retry-refresh"${ssrIncludeBooleanAttr(busy.value || saving.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("retryRefresh"))}</button></div>`);
			else if (error.value) _push(`<p role="alert" data-v-1675623f>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (available.value.length) {
				_push(`<div class="business-admin" data-v-1675623f><nav class="surface business-admin-picker"${ssrRenderAttr("aria-label", label("navigation"))} data-v-1675623f><label data-v-1675623f>${ssrInterpolate(label("navigation"))} <select${ssrRenderAttr("value", active.value)} data-v-1675623f><!--[-->`);
				ssrRenderList(available.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.id)} data-v-1675623f>${ssrInterpolate(name(item.id))}</option>`);
				});
				_push(`<!--]-->`);
				if (info.value.review && !available.value.some((item) => item.id === "reviews")) _push(`<option value="reviews" data-v-1675623f>${ssrInterpolate(name("reviews"))}</option>`);
				else _push(`<!---->`);
				if (rights.value.includes("catalog") && !available.value.some((item) => item.id === "images")) _push(`<option value="images" data-v-1675623f>${ssrInterpolate(name("images"))}</option>`);
				else _push(`<!---->`);
				_push(`</select></label>`);
				if (rights.value.includes("catalog") || rights.value.includes("publish")) _push(ssrRenderComponent(LocaleLink_default, {
					class: "admin-affiliate-link",
					to: "/admin/affiliate"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("affiliateAdmin.title"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("affiliateAdmin.title")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</nav><nav class="surface business-admin-nav"${ssrRenderAttr("aria-label", label("navigation"))} data-v-1675623f><!--[-->`);
				ssrRenderList(groups, (group) => {
					_push(`<div data-v-1675623f>`);
					if (Object.keys(group.menus).some((key) => available.value.some((item) => item.id === key))) _push(`<h2 data-v-1675623f>${ssrInterpolate(label(group.label))}</h2>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(group.menus, (label, key) => {
						_push(`<!--[-->`);
						if (available.value.some((item) => item.id === key)) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === key ? "page" : void 0)} data-v-1675623f>${ssrInterpolate(name(key))}</button>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					});
					_push(`<!--]--></div>`);
				});
				_push(`<!--]-->`);
				if (info.value.review) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === "reviews" ? "page" : void 0)} data-v-1675623f>${ssrInterpolate(name("reviews"))}</button>`);
				else _push(`<!---->`);
				if (rights.value.includes("catalog") || rights.value.includes("publish")) _push(ssrRenderComponent(LocaleLink_default, {
					class: "admin-affiliate-link",
					to: "/admin/affiliate"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("affiliateAdmin.title"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("affiliateAdmin.title")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</nav><section class="surface business-admin-panel"${ssrRenderAttr("aria-busy", busy.value)} data-v-1675623f><div class="section-heading" data-v-1675623f><h2 data-v-1675623f>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin.title") : name(active.value))}</h2><div class="button-row" data-v-1675623f>`);
				if (active.value === "content" && rights.value.includes("catalog")) _push(`<button type="button" data-v-1675623f>${ssrInterpolate(name("images"))}</button>`);
				else _push(`<!---->`);
				if (active.value === "products") _push(`<button type="button" data-v-1675623f>${ssrInterpolate(name("images"))}</button>`);
				else _push(`<!---->`);
				if (menu.value?.editor) _push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin-market",
					query: { tab: menu.value.editor }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(label("openManager"))}`);
						else return [createTextVNode(toDisplayString(label("openManager")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (active.value === "services" && rights.value.includes("catalog") || active.value === "reviews" && info.value.approve) _push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin-market",
					query: { tab: "social-review" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(label("review24Social"))}`);
						else return [createTextVNode(toDisplayString(label("review24Social")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (canCreate.value) _push(`<button type="button" data-v-1675623f>${ssrInterpolate(label("create"))}</button>`);
				else _push(`<!---->`);
				if (active.value === "reports") _push(`<a${ssrRenderAttr("href", "/api/v1/admin-center/reports/export?" + params.value)} data-v-1675623f>${ssrInterpolate(label("exportCsv"))}</a>`);
				else _push(`<!---->`);
				_push(`</div></div>`);
				if (status.value) _push(`<p role="status" data-v-1675623f>${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (system.value) _push(`<p data-v-1675623f>${ssrInterpolate(system.value.database)} · ${ssrInterpolate(system.value.revision)} · ${ssrInterpolate(system.value.mode)} · ${ssrInterpolate(system.value.imported ? label("imported") : label("notImported"))}</p>`);
				else _push(`<!---->`);
				if (active.value === "dashboard") {
					_push(`<!--[--><div class="admin-metrics" data-v-1675623f><!--[-->`);
					ssrRenderList(listing.value?.rows, (row) => {
						_push(`<article class="admin-metric" data-v-1675623f><span data-v-1675623f>${ssrInterpolate(metricLabel(row))}</span><strong data-v-1675623f>${ssrInterpolate(row.unit === "satang" ? unref(money)(Number(row.total)) : row.total)}</strong></article>`);
					});
					_push(`<!--]--></div>`);
					if (!busy.value && !listing.value?.rows.length) _push(`<p data-v-1675623f>${ssrInterpolate(label("chooseAuthorizedMenu"))}</p>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else {
					_push(`<!--[--><form class="business-admin-filters" data-v-1675623f><label data-v-1675623f>${ssrInterpolate(label("search"))}<input${ssrRenderAttr("value", q.value)} type="search" maxlength="120" data-v-1675623f></label><label data-v-1675623f>${ssrInterpolate(field("status"))}<select data-v-1675623f><option value="" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, "") : ssrLooseEqual(state.value, "")) ? " selected" : ""}>${ssrInterpolate(label("all"))}</option><!--[-->`);
					ssrRenderList(filterOptions[active.value] ?? [], (option) => {
						_push(`<option${ssrRenderAttr("value", option)} data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, option) : ssrLooseEqual(state.value, option)) ? " selected" : ""}>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin." + option) : statusLabel(option))}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-1675623f>${ssrInterpolate(label("sortBy"))}<select data-v-1675623f><option value="id" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "id") : ssrLooseEqual(sort.value, "id")) ? " selected" : ""}>${ssrInterpolate(field("id"))}</option><option value="label" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "label") : ssrLooseEqual(sort.value, "label")) ? " selected" : ""}>${ssrInterpolate(field("label"))}</option><option value="status" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "status") : ssrLooseEqual(sort.value, "status")) ? " selected" : ""}>${ssrInterpolate(field("status"))}</option></select></label><label data-v-1675623f>${ssrInterpolate(label("order"))}<select data-v-1675623f><option value="asc" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "asc") : ssrLooseEqual(direction.value, "asc")) ? " selected" : ""}>${ssrInterpolate(label("ascending"))}</option><option value="desc" data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "desc") : ssrLooseEqual(direction.value, "desc")) ? " selected" : ""}>${ssrInterpolate(label("descending"))}</option></select></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("search"))}</button></form>`);
					if (busy.value) _push(`<p role="status" data-v-1675623f>${ssrInterpolate(label("loading"))}</p>`);
					else if (listing.value && !listing.value.rows.length) _push(`<p data-v-1675623f>${ssrInterpolate(label("empty"))}</p>`);
					else if (listing.value) {
						_push(`<!--[-->`);
						if (menu.value?.bulk && selected.value.length) _push(`<button${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} type="button" data-v-1675623f>${ssrInterpolate(bulkLabel(active.value))} (${ssrInterpolate(selected.value.length)})</button>`);
						else _push(`<!---->`);
						_push(`<div class="business-admin-table" tabindex="0" role="region"${ssrRenderAttr("aria-label", name(active.value))} data-v-1675623f><table data-v-1675623f><thead data-v-1675623f><tr data-v-1675623f>`);
						if (menu.value?.bulk) _push(`<th scope="col" data-v-1675623f>${ssrInterpolate(label("select"))}</th>`);
						else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(columns.value, (column) => {
							_push(`<th scope="col" data-v-1675623f>${ssrInterpolate(field(column))}</th>`);
						});
						_push(`<!--]-->`);
						if (hasRowAction.value) _push(`<th scope="col" data-v-1675623f>${ssrInterpolate(label("actions"))}</th>`);
						else _push(`<!---->`);
						_push(`</tr></thead><tbody data-v-1675623f><!--[-->`);
						ssrRenderList(listing.value.rows, (row) => {
							_push(`<tr data-v-1675623f>`);
							if (menu.value?.bulk) _push(`<td data-v-1675623f><label class="row-selection" data-v-1675623f><input${ssrRenderDynamicModel("checkbox", selected.value, row.id)} type="checkbox"${ssrRenderAttr("value", row.id)}${ssrRenderAttr("aria-label", label("select") + " " + row.id)}${ssrIncludeBooleanAttr(row.id.startsWith("social:") && ![
								"approved",
								"published",
								"disabled"
							].includes(row.status)) ? " disabled" : ""} data-v-1675623f></label></td>`);
							else _push(`<!---->`);
							_push(`<!--[-->`);
							ssrRenderList(columns.value, (column) => {
								_push(`<td data-v-1675623f>`);
								if (active.value === "notifications" && column === "status") _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin." + row.status))}<!--]-->`);
								else if (active.value === "notifications" && column === "last_error" && row.last_error) _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin.writeError"))}<!--]-->`);
								else _push(`<!--[-->${ssrInterpolate(format(column, row[column] ?? null, row))}<!--]-->`);
								_push(`</td>`);
							});
							_push(`<!--]-->`);
							if (hasRowAction.value) {
								_push(`<td data-v-1675623f>`);
								if (active.value === "notifications") {
									_push(`<!--[-->`);
									if (row.status === "failed") _push(`<button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(_ctx.$t("notifications.admin.retry"))}</button>`);
									else _push(`<!---->`);
									_push(`<!--]-->`);
								} else _push(`<button type="button"${ssrRenderAttr("aria-pressed", record.value?.id === row.id)} data-v-1675623f>${ssrInterpolate(label("open"))} ${ssrInterpolate(row.id)}</button>`);
								_push(`</td>`);
							} else _push(`<!---->`);
							_push(`</tr>`);
						});
						_push(`<!--]--></tbody></table></div><!--]-->`);
					} else _push(`<!---->`);
					if (listing.value) _push(`<div class="business-admin-pages" data-v-1675623f><span data-v-1675623f>${ssrInterpolate(listing.value.total)} ${ssrInterpolate(label("itemCount"))} · ${ssrInterpolate(label("page"))} ${ssrInterpolate(page.value)} / ${ssrInterpolate(Math.max(1, Math.ceil(listing.value.total / size.value)))}</span><label data-v-1675623f>${ssrInterpolate(label("itemsPerPage"))}<select data-v-1675623f><option${ssrRenderAttr("value", 10)} data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 10) : ssrLooseEqual(size.value, 10)) ? " selected" : ""}>10</option><option${ssrRenderAttr("value", 25)} data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 25) : ssrLooseEqual(size.value, 25)) ? " selected" : ""}>25</option><option${ssrRenderAttr("value", 50)} data-v-1675623f${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 50) : ssrLooseEqual(size.value, 50)) ? " selected" : ""}>50</option></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value <= 1) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("previous"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value * size.value >= listing.value.total) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("next"))}</button></div>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				}
				if (showForm.value) _push(ssrRenderComponent(AdminRecordForm_default, {
					key: active.value + (record.value?.id ?? ""),
					menu: active.value,
					row: record.value,
					onSaved: formSaved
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
						if (_push) _push(`${ssrInterpolate(label("manage"))} ${ssrInterpolate(record.value.label)}`);
						else return [createTextVNode(toDisplayString(label("manage")) + " " + toDisplayString(record.value.label), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (record.value && menu.value?.editor && !showForm.value) {
					_push(`<div class="button-row" data-v-1675623f>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/admin-market",
						query: {
							tab: menu.value.editor,
							record: record.value.id
						}
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(label("manage"))} ${ssrInterpolate(record.value.label)}`);
							else return [createTextVNode(toDisplayString(label("manage")) + " " + toDisplayString(record.value.label), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else _push(`<!---->`);
				if (canSubmit.value) {
					_push(`<form class="business-admin-review" data-v-1675623f><h3 data-v-1675623f>${ssrInterpolate(record.value?.label)}</h3>`);
					if (active.value === "content") _push(`<label data-v-1675623f>${ssrInterpolate(label("scheduleLocal"))}<input${ssrRenderAttr("value", publishAt.value)} type="datetime-local" data-v-1675623f></label>`);
					else _push(`<!---->`);
					_push(`<button class="primary"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("submitDraft"))}</button></form>`);
				} else _push(`<!---->`);
				if (review.value && record.value) {
					_push(`<section class="business-admin-review" data-v-1675623f><h3 data-v-1675623f>${ssrInterpolate(name(record.value.label))} · ${ssrInterpolate(record.value.reference)}</h3>`);
					if (review.value.changed) _push(`<p data-v-1675623f>${ssrInterpolate(label("draftChanged"))}</p>`);
					else _push(`<!---->`);
					if (record.value.label === "images" && review.value.draft.url) {
						_push(`<div data-v-1675623f><button type="button"${ssrRenderAttr("aria-pressed", imagePreview.value)} data-v-1675623f>${ssrInterpolate(label("imagePreview"))}</button>`);
						if (imagePreview.value) _push(`<img class="admin-image-review"${ssrRenderAttr("src", String(review.value.draft.url))}${ssrRenderAttr("alt", String(review.value.draft.alt))} referrerpolicy="no-referrer" data-v-1675623f>`);
						else _push(`<!---->`);
						_push(`</div>`);
					} else _push(`<!---->`);
					_push(`<dl data-v-1675623f><!--[-->`);
					ssrRenderList(review.value.draft, (value, key) => {
						_push(`<!--[--><dt data-v-1675623f>${ssrInterpolate(field(String(key)))}</dt><dd data-v-1675623f>${ssrInterpolate(format(String(key), value))}</dd><!--]-->`);
					});
					_push(`<!--]--></dl>`);
					if (review.value.can_decide) _push(`<div class="button-row" data-v-1675623f><button class="primary" type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("approvePublish"))}</button><button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-1675623f>${ssrInterpolate(label("returnDraft"))}</button></div>`);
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
var AdminCenter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminCenter_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-1675623f"]]);
export { AdminCenter_default as default };
