import { computed, createTextVNode, defineComponent, mergeProps, nextTick, onMounted, reactive, ref, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderStyle } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { d as useSession, f as api, h as locales, m as money, s as LocaleLink_default, v as useI18n } from "../entry-server.js";
import { n as thaiDate, t as productCategories } from "./market-BGX387dg.js";
import { ShieldCheck } from "lucide-vue-next";
import { t as PlatformIcon_default } from "./social-catalog-BkAbuwS3.js";
import { t as SupportDesk_default } from "./SupportDesk-DQaVkVuy.js";
// src/components/FinancialReport.vue?vue&type=script&setup=true&lang.ts
var FinancialReport_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "FinancialReport",
	__ssrInlineRender: true,
	setup(__props) {
		const period = ref("day");
		const date = ref("");
		const report = ref();
		const error = ref("");
		const busy = ref(false);
		const offset = ref(0);
		const totals = computed(() => report.value ? [
			["ยอดขายทดลอง", report.value.test_sales],
			["คืนเครดิตทดลอง", report.value.test_refunds],
			["รายได้ทดลองสุทธิ", report.value.test_revenue],
			["ต้นทุนรหัสที่ส่งมอบ", report.value.inventory_cost],
			["ต้นทุนประมาณการ Social และ Game", report.value.estimated_test_cost],
			["กำไรขั้นต้นทดลองโดยประมาณ", report.value.test_gross_profit],
			["เครดิตทดลองที่พักไว้ ณ วันปิดรอบ", report.value.reserved_test_wallet],
			["ยอดชำระเงินจริง", report.value.actual_payments],
			["ยอดคืนเงินจริง", report.value.actual_refunds],
			["ต้นทุน Provider จริงสุทธิ", report.value.actual_provider_cost]
		] : []);
		const localTime = new Intl.DateTimeFormat("th-TH", {
			timeZone: "Asia/Bangkok",
			dateStyle: "short",
			timeStyle: "short"
		});
		async function load(from = 0) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			const params = new URLSearchParams({
				period: period.value,
				offset: String(from)
			});
			if (date.value) params.set("as_of", date.value);
			try {
				report.value = await api("finance/report?" + params.toString());
				offset.value = from;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => load());
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-4",
				"aria-busy": busy.value
			}, _attrs))}><h2>สมุดบัญชีและการกระทบยอด</h2><form class="grid gap-4 sm:grid-cols-3"><label>รอบรายงาน<select><option value="day"${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "day") : ssrLooseEqual(period.value, "day")) ? " selected" : ""}>รายวัน</option><option value="month"${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "month") : ssrLooseEqual(period.value, "month")) ? " selected" : ""}>รายเดือน</option></select></label><label>วันที่ในรอบรายงาน<input${ssrRenderAttr("value", date.value)} type="date"></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>ดูรายงาน</button></form>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (report.value) {
				_push(`<!--[--><p>ตั้งแต่ ${ssrInterpolate(report.value.first_day)} ถึงก่อน ${ssrInterpolate(report.value.next_day)} เวลาไทย</p><dl class="grid gap-3 sm:grid-cols-3"><!--[-->`);
				ssrRenderList(totals.value, ([label, amount]) => {
					_push(`<div><dt>${ssrInterpolate(label)}</dt><dd>${ssrInterpolate(amount)} ${ssrInterpolate(report.value.currency)}</dd></div>`);
				});
				_push(`<!--]--></dl><div class="grid gap-3 sm:grid-cols-2"><!--[-->`);
				ssrRenderList(["24term", "24social"], (provider) => {
					_push(`<div><h3>ยอดคงเหลือ ${ssrInterpolate(provider)}</h3>`);
					if (report.value.provider_balances[provider]) _push(`<p>${ssrInterpolate(report.value.provider_balances[provider].amount)} ${ssrInterpolate(report.value.provider_balances[provider].currency)} · ${ssrInterpolate(unref(localTime).format(new Date(report.value.provider_balances[provider].checked)))}</p>`);
					else _push(`<p>ยังไม่มีข้อมูลในรอบนี้</p>`);
					_push(`</div>`);
				});
				_push(`<!--]--></div><p>พักสต็อก ${ssrInterpolate(report.value.stock_reservations.reserve ?? 0)} · ซื้อจากสต็อกที่พัก ${ssrInterpolate(report.value.stock_reservations.capture ?? 0)} · ปล่อย ${ssrInterpolate(report.value.stock_reservations.release ?? 0)} · หมดอายุ ${ssrInterpolate(report.value.stock_reservations.expire ?? 0)}</p><h3>รายการผิดปกติทั้งหมดที่ยังตรวจพบ</h3><p>Ledger Differences ${ssrInterpolate(report.value.ledger_differences)} · รอตรวจสอบ ${ssrInterpolate(report.value.review_count)}</p>`);
				if (report.value.anomalies.length) {
					_push(`<ul><!--[-->`);
					ssrRenderList(report.value.anomalies, (item, index) => {
						_push(`<li>${ssrInterpolate(item.issue)} · ${ssrInterpolate(item.reference)}`);
						if (item.user_id) _push(`<span> · บัญชี #${ssrInterpolate(item.user_id)}</span>`);
						else _push(`<!---->`);
						_push(`</li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<!---->`);
				_push(`<h3>ธุรกรรมบัญชีคู่ · ${ssrInterpolate(report.value.journal_count)} รายการ</h3>`);
				if (report.value.journal.length) {
					_push(`<div class="overflow-x-auto"><table><thead><tr><th scope="col">เวลา</th><th scope="col">บัญชีและเลขอ้างอิง</th><th scope="col">เดบิต</th><th scope="col">เครดิต</th><th scope="col">จำนวน</th></tr></thead><tbody><!--[-->`);
					ssrRenderList(report.value.journal, (entry) => {
						_push(`<tr><td>${ssrInterpolate(unref(localTime).format(new Date(entry.occurred_at)))}</td><td>${ssrInterpolate(entry.book)} · ${ssrInterpolate(entry.kind)} · ${ssrInterpolate(entry.reference)}</td><td>${ssrInterpolate(entry.debit_account)}</td><td>${ssrInterpolate(entry.credit_account)}</td><td>${ssrInterpolate(entry.amount)} ${ssrInterpolate(entry.currency)}</td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
				} else _push(`<!---->`);
				if (report.value.journal_count > 100) _push(`<div class="flex gap-3"><button${ssrIncludeBooleanAttr(busy.value || offset.value === 0) ? " disabled" : ""}>หน้าก่อนหน้า</button><button${ssrIncludeBooleanAttr(busy.value || offset.value + 100 >= report.value.journal_count) ? " disabled" : ""}>หน้าถัดไป</button></div>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/FinancialReport.vue
var _sfc_setup$8 = FinancialReport_vue_vue_type_script_setup_true_lang_default.setup;
FinancialReport_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/FinancialReport.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var FinancialReport_default = FinancialReport_vue_vue_type_script_setup_true_lang_default;
// src/components/ShopFinance.vue?vue&type=script&setup=true&lang.ts
var ShopFinance_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ShopFinance",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const report = ref();
		const selected = ref();
		const reason = ref("");
		const coupon = ref("");
		const discount = ref(5);
		const active = ref(true);
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		async function load() {
			report.value = await api("shop/staff/sales");
		}
		onMounted(() => load().catch((failure) => {
			error.value = failure.message;
		}));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[-->`);
			_push(ssrRenderComponent(FinancialReport_default, null, null, _parent));
			_push(`<section class="surface space-y-4"><h2>${ssrInterpolate(_ctx.$t("shopFinance.001"))}</h2>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (report.value) _push(`<p>${ssrInterpolate(report.value.totals.orders)} ${ssrInterpolate(_ctx.$t("shopFinance.002"))} ${ssrInterpolate(unref(money)(report.value.totals.test_sales))} · ${ssrInterpolate(_ctx.$t("shopFinance.003"))} ${ssrInterpolate(unref(money)(report.value.totals.test_refunds))} · ${ssrInterpolate(_ctx.$t("shopFinance.004"))} ${ssrInterpolate(unref(money)(report.value.totals.estimated_test_margin))}</p>`);
			else _push(`<!---->`);
			_push(`<p>${ssrInterpolate(_ctx.$t("shopFinance.005"))}</p><form class="grid gap-4 sm:grid-cols-2"><label>${ssrInterpolate(_ctx.$t("shopFinance.006"))}<input${ssrRenderAttr("value", coupon.value)} pattern="[A-Za-z0-9_-]{2,30}" required></label><label>${ssrInterpolate(_ctx.$t("shopFinance.007"))}<input${ssrRenderAttr("value", discount.value)} type="number" min="1" max="50" required></label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", active.value, void 0)} type="checkbox">${ssrInterpolate(_ctx.$t("shopFinance.008"))}</label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shopFinance.009"))}</button></form><!--[-->`);
			ssrRenderList(report.value?.orders, (sale) => {
				_push(`<article class="surface space-y-2"><h3>#${ssrInterpolate(sale.id)} · ${ssrInterpolate(sale.product_name)}</h3><p>${ssrInterpolate(_ctx.$t("shopFinance.010"))} #${ssrInterpolate(sale.user_id)} · ${ssrInterpolate(unref(money)(sale.total))} · ${ssrInterpolate(sale.state)}</p>`);
				if (sale.refund_reason) _push(`<p>${ssrInterpolate(_ctx.$t("shopFinance.011"))}: ${ssrInterpolate(sale.refund_reason)}</p>`);
				else _push(`<!---->`);
				if (sale.state === "delivered" && selected.value !== sale.id) _push(`<button>${ssrInterpolate(_ctx.$t("shopFinance.012"))}</button>`);
				else _push(`<!---->`);
				if (selected.value === sale.id) _push(`<form><label>${ssrInterpolate(_ctx.$t("shopFinance.013"))}<textarea minlength="10" maxlength="1000" required>${ssrInterpolate(reason.value)}</textarea></label><p>${ssrInterpolate(_ctx.$t("shopFinance.014"))}</p><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shopFinance.015"))}</button><button type="button">${ssrInterpolate(_ctx.$t("ui.cancel"))}</button></form>`);
				else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]--></section><!--]-->`);
		};
	}
});
// src/components/ShopFinance.vue
var _sfc_setup$7 = ShopFinance_vue_vue_type_script_setup_true_lang_default.setup;
ShopFinance_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ShopFinance.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var ShopFinance_default = ShopFinance_vue_vue_type_script_setup_true_lang_default;
// src/services/social-catalog.ts
var statusNames = [
	"Draft",
	"Approved",
	"Published",
	"Disabled",
	"Restricted"
];
var socialPlatforms = [
	"Facebook",
	"Instagram",
	"YouTube",
	"TikTok",
	"X",
	"Twitch",
	"Shopee",
	"Kick",
	"LINE",
	"Roblox",
	"Zepeto",
	"Joylada",
	"Cookie Run",
	"Web",
	"Other"
];
// src/components/SocialCatalogAdmin.vue?vue&type=script&setup=true&lang.ts
var path = "market/staff/social-catalog";
var pageSize = 20;
var SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SocialCatalogAdmin",
	__ssrInlineRender: true,
	props: {
		providerAccess: { type: Boolean },
		readEnabled: { type: Boolean },
		serviceId: {}
	},
	setup(__props) {
		const props = __props;
		const session = useSession();
		const canEdit = computed(() => session.account?.permissions.includes("catalog"));
		const canApprove = computed(() => session.account?.permissions.includes("publish"));
		const rows = ref([]);
		const summary = ref();
		const selected = ref();
		const editorHeading = ref();
		const platform = ref("");
		const category = ref("");
		const state = ref("");
		const query = ref("");
		const page = ref(0);
		const busy = ref(false);
		const message = ref("");
		const error = ref("");
		const form = ref({
			name: "",
			platform: "",
			category: "",
			description: "",
			price: null,
			rate_unit: null
		});
		const note = ref("");
		const policy = ref("");
		const useMarkup = ref(false);
		const markup = ref(0);
		const platforms = computed(() => [...new Set(rows.value.map((row) => row.suggested_platform))].sort());
		const categories = computed(() => [...new Set(rows.value.filter((row) => !platform.value || row.suggested_platform === platform.value).map((row) => row.source_category))].sort());
		const matches = computed(() => {
			const terms = query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
			return rows.value.filter((row) => (!platform.value || row.suggested_platform === platform.value) && (!category.value || row.source_category === category.value) && (!state.value || row.state === state.value) && terms.every((term) => [
				row.external_id,
				row.source_name,
				row.source_category,
				row.name,
				row.description,
				row.suggested_platform,
				row.fields.description
			].join(" ").toLocaleLowerCase().includes(term)));
		});
		const visible = computed(() => matches.value.slice(page.value * pageSize, (page.value + 1) * pageSize));
		watch(platform, () => {
			category.value = "";
		});
		watch([
			query,
			platform,
			category,
			state
		], () => {
			page.value = 0;
		});
		async function load() {
			const data = await api(path);
			rows.value = data.services;
			summary.value = data.summary;
			page.value = Math.min(page.value, Math.max(0, Math.ceil(matches.value.length / pageSize) - 1));
		}
		function hydrate(row) {
			selected.value = row;
			form.value = {
				name: row.name || "",
				platform: row.platform || row.suggested_platform,
				category: row.category || "",
				description: row.description || "",
				price: row.price === null ? null : row.price / 100,
				rate_unit: row.rate_unit
			};
			policy.value = row.policy_url || "";
			note.value = row.review_note || "";
			useMarkup.value = false;
			markup.value = 0;
		}
		async function run(f) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			message.value = "";
			try {
				await f();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		async function openService(id) {
			await run(async () => {
				hydrate(await api(path + "/" + id));
				await nextTick();
				editorHeading.value?.focus();
			});
		}
		onMounted(async () => {
			await run(load);
			if (props.serviceId && /^\d{1,20}$/.test(props.serviceId)) await openService(props.serviceId);
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "surface social-admin" }, _attrs))}><div class="section-heading"><div><h2>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.001"))}</h2><p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.002"))}</p></div><div class="button-row"><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.003"))}</button>`);
			if (props.providerAccess) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !props.readEnabled) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.004"))}</button>`);
			else _push(`<!---->`);
			_push(`</div></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (message.value) _push(`<p role="status">${ssrInterpolate(message.value)}</p>`);
			else _push(`<!---->`);
			if (summary.value) _push(`<dl class="social-summary"><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.005"))}</dt><dd>${ssrInterpolate(summary.value.imported)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.006"))}</dt><dd>${ssrInterpolate(summary.value.available)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.007"))}</dt><dd>${ssrInterpolate(summary.value.screened)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.008"))}</dt><dd>${ssrInterpolate(summary.value.reviewed)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.009"))}</dt><dd>${ssrInterpolate(summary.value.eligible)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.010"))}</dt><dd>${ssrInterpolate(summary.value.states.Published || 0)}</dd></div><div><dt>Restricted</dt><dd>${ssrInterpolate(summary.value.restricted)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.011"))}</dt><dd>${ssrInterpolate(summary.value.held)}</dd></div></dl>`);
			else _push(`<!---->`);
			if (selected.value) {
				_push(`<form class="social-admin-editor"><div class="section-heading"><h3 tabindex="-1">${ssrInterpolate(_ctx.$t("socialCatalogAdmin.012"))} #${ssrInterpolate(selected.value.external_id)}</h3><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.013"))}</button></div><p><strong>${ssrInterpolate(selected.value.source_name)}</strong></p><p>${ssrInterpolate(selected.value.source_category)} · ${ssrInterpolate(selected.value.available ? _ctx.$t("socialCatalogAdmin.014") : _ctx.$t("socialCatalogAdmin.015"))}</p><p>${ssrInterpolate(_ctx.$t("ui.status"))} ${ssrInterpolate(selected.value.state)} · Compliance ${ssrInterpolate(selected.value.compliance)}</p>`);
				if (selected.value.restriction) _push(`<p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.016"))}: ${ssrInterpolate(selected.value.restriction)}</p>`);
				else _push(`<!---->`);
				_push(`<p>${ssrInterpolate(selected.value.fields.description || _ctx.$t("socialCatalogAdmin.017"))}</p><p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.018"))} ${ssrInterpolate(selected.value.fields.rate ?? "—")} ${ssrInterpolate(selected.value.fields.currency || "")} · ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.019"))} ${ssrInterpolate(selected.value.fields.rate_unit || selected.value.fields.unit || _ctx.$t("socialCatalogAdmin.020"))} · ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.021"))} ${ssrInterpolate(selected.value.fields.min ?? "—")} · ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.022"))} ${ssrInterpolate(selected.value.fields.max ?? "—")}</p><fieldset class="social-admin-fields"${ssrIncludeBooleanAttr(!canEdit.value) ? " disabled" : ""}><label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.023"))}<input${ssrRenderAttr("value", form.value.name)} maxlength="160" required></label><label>${ssrInterpolate(_ctx.$t("ui.platform"))}<select${ssrRenderAttr("aria-label", _ctx.$t("ui.platform"))} required><!--[-->`);
				ssrRenderList(unref(socialPlatforms), (item) => {
					_push(`<option${ssrIncludeBooleanAttr(Array.isArray(form.value.platform) ? ssrLooseContain(form.value.platform, null) : ssrLooseEqual(form.value.platform, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
				});
				_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.024"))}<input${ssrRenderAttr("value", form.value.category)} maxlength="100" required></label>`);
				if (canEdit.value) _push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", useMarkup.value, void 0)} type="checkbox"> คำนวณราคาด้วย Markup</label>`);
				else _push(`<!---->`);
				if (useMarkup.value) _push(`<label>Markup (%)<input${ssrRenderAttr("value", markup.value)} type="number" min="0" max="1000" step="0.01" required></label>`);
				else _push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.025"))}<input${ssrRenderAttr("value", form.value.price)} type="number" min="0.01" max="100000" step="0.01" required></label>`);
				_push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.026"))}<input${ssrRenderAttr("value", form.value.rate_unit)} type="number" min="1" max="1000000" required></label><label class="social-wide">${ssrInterpolate(_ctx.$t("socialCatalogAdmin.027"))}<textarea maxlength="1000" required>${ssrInterpolate(form.value.description)}</textarea></label></fieldset>`);
				if (canEdit.value) _push(`<div><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.028"))}</button></div>`);
				else _push(`<!---->`);
				_push(`<div class="social-review"><h4>`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.029"))}</h4>`);
				if (!selected.value.restriction) _push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.030"))}<input${ssrRenderAttr("value", policy.value)} type="url" placeholder="https://…"></label>`);
				else _push(`<!---->`);
				_push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.031"))}<textarea maxlength="1000">${ssrInterpolate(note.value)}</textarea></label>`);
				if (selected.value.reviewed_at) _push(`<p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.032"))} ${ssrInterpolate(unref(thaiDate)(selected.value.reviewed_at))}</p>`);
				else _push(`<!---->`);
				_push(`<div class="button-row">`);
				if (canApprove.value && selected.value.state === "Draft" && selected.value.available && selected.value.price) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !policy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.033"))}</button>`);
				else _push(`<!---->`);
				if (canApprove.value && selected.value.state === "Approved") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.037"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value && !selected.value.restriction && selected.value.state !== "Draft") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.034"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value && !selected.value.restriction && selected.value.state !== "Restricted") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.035"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value && !selected.value.restriction && !["Restricted", "Disabled"].includes(selected.value.state)) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("assetManager.014"))}</button>`);
				else _push(`<!---->`);
				_push(`</div></div><h4>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.036"))}</h4>`);
				if (!selected.value.history.length) _push(`<p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.037"))}</p>`);
				else {
					_push(`<ul class="social-price-history"><!--[-->`);
					ssrRenderList(selected.value.history, (entry, index) => {
						_push(`<li>${ssrInterpolate(unref(money)(entry.price))} / ${ssrInterpolate(entry.rate_unit.toLocaleString())} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.038"))} · ${ssrInterpolate(unref(thaiDate)(entry.created))} · Admin #${ssrInterpolate(entry.actor_id)}</li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`</form>`);
			} else _push(`<!---->`);
			_push(`<div class="social-admin-fields"><label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.039"))}<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("socialCatalogAdmin.040"))}></label><label>${ssrInterpolate(_ctx.$t("ui.platform"))}<select${ssrRenderAttr("aria-label", _ctx.$t("ui.platform"))}><option value=""${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, "") : ssrLooseEqual(platform.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(platforms.value, (item) => {
				_push(`<option${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, null) : ssrLooseEqual(platform.value, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
			});
			_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.041"))}<select${ssrRenderAttr("aria-label", _ctx.$t("socialCatalogAdmin.041"))}><option value=""${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(categories.value, (item) => {
				_push(`<option${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
			});
			_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.042"))}<select${ssrRenderAttr("aria-label", _ctx.$t("socialCatalogAdmin.042"))}><option value=""${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, "") : ssrLooseEqual(state.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(unref(statusNames), (item) => {
				_push(`<option${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, null) : ssrLooseEqual(state.value, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
			});
			_push(`<!--]--></select></label></div><p role="status">${ssrInterpolate(matches.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</p><ul class="social-admin-list"><!--[-->`);
			ssrRenderList(visible.value, (row) => {
				_push(`<li>`);
				_push(ssrRenderComponent(PlatformIcon_default, { platform: row.suggested_platform }, null, _parent));
				_push(`<div><strong>#${ssrInterpolate(row.external_id)} ${ssrInterpolate(row.source_name)}</strong><p>${ssrInterpolate(row.suggested_platform)} · ${ssrInterpolate(row.source_category)}</p><small>${ssrInterpolate(row.available ? _ctx.$t("socialCatalogAdmin.043") : _ctx.$t("socialCatalogAdmin.044"))} · ${ssrInterpolate(row.price === null ? _ctx.$t("socialCatalogAdmin.045") : unref(money)(row.price) + " / " + row.rate_unit + (" " + _ctx.$t("socialCatalogAdmin.038")))}</small></div><span class="social-state"${ssrRenderAttr("data-state", row.state)}>${ssrInterpolate(row.state)}</span><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.046"))} <span class="sr-only">#${ssrInterpolate(row.external_id)}</span></button></li>`);
			});
			_push(`<!--]--></ul>`);
			if (matches.value.length > pageSize) _push(`<div class="button-row social-pagination"><button type="button"${ssrIncludeBooleanAttr(page.value === 0) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.047"))}</button><span>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.048"))} ${ssrInterpolate(page.value + 1)} / ${ssrInterpolate(Math.ceil(matches.value.length / pageSize))}</span><button type="button"${ssrIncludeBooleanAttr((page.value + 1) * pageSize >= matches.value.length) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.049"))}</button></div>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/SocialCatalogAdmin.vue
var _sfc_setup$6 = SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default.setup;
SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SocialCatalogAdmin.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
};
var SocialCatalogAdmin_default = SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default;
// src/components/ProviderCatalog.vue?vue&type=script&setup=true&lang.ts
var ProviderCatalog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ProviderCatalog",
	__ssrInlineRender: true,
	props: {
		providerAccess: { type: Boolean },
		catalogAccess: { type: Boolean }
	},
	setup(__props) {
		useSession();
		const props = __props;
		const social = ref();
		const packages = ref([]);
		const query = ref("");
		const picked = ref();
		const mode = ref("percentage");
		const amount = ref(0);
		const note = ref("");
		const providerOrderId = ref("");
		const orderAuthorized = ref(false);
		const orderStatus = ref();
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		const visible = computed(() => packages.value.filter((p) => [p.game_name, p.name].join(" ").toLowerCase().includes(query.value.toLowerCase())).slice(0, 100));
		async function load() {
			if (props.providerAccess) social.value = await api("market/staff/social-provider");
			if (props.catalogAccess) packages.value = (await api("admin/game-catalog")).packages;
		}
		onMounted(() => load().catch((failure) => {
			error.value = failure.message;
		}));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[-->`);
			if (__props.catalogAccess) _push(ssrRenderComponent(SocialCatalogAdmin_default, {
				"provider-access": __props.providerAccess,
				"read-enabled": !!social.value?.read_enabled
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<section class="surface space-y-4"><h2>${ssrInterpolate(_ctx.$t("providerCatalog.001"))}</h2>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (social.value) {
				_push(`<!--[--><h3>24Social · Live Read-Only</h3><p>${ssrInterpolate(social.value.count)} ${ssrInterpolate(_ctx.$t("providerCatalog.003"))} · ${ssrInterpolate(social.value.categories)} ${ssrInterpolate(_ctx.$t("providerCatalog.004"))} ${ssrInterpolate(social.value.read_enabled ? _ctx.$t("providerCatalog.005") : _ctx.$t("common.close"))}</p><!--[-->`);
				ssrRenderList(social.value.balance, (balance) => {
					_push(`<p>${ssrInterpolate(_ctx.$t("providerCatalog.006"))} ${ssrInterpolate(balance.balance)} ${ssrInterpolate(balance.currency)} · ${ssrInterpolate(balance.checked)}</p>`);
				});
				_push(`<!--]--><button${ssrIncludeBooleanAttr(busy.value || !social.value.read_enabled) ? " disabled" : ""}>Sync 24Social</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.007"))}</button><!--[-->`);
				ssrRenderList(social.value.sync.slice(0, 5), (run) => {
					_push(`<p>${ssrInterpolate(run.created)} · ${ssrInterpolate(run.action)} · ${ssrInterpolate(run.outcome)}</p>`);
				});
				_push(`<!--]--><form class="surface space-y-3"><h4>${ssrInterpolate(_ctx.$t("providerCatalog.008"))}</h4><label>24Social Order ID<input${ssrRenderAttr("value", providerOrderId.value)} pattern="[1-9][0-9]{0,19}" maxlength="20" required></label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", orderAuthorized.value, void 0)} type="checkbox" required>${ssrInterpolate(_ctx.$t("providerCatalog.009"))}</label><p>${ssrInterpolate(_ctx.$t("providerCatalog.010"))}</p><button${ssrIncludeBooleanAttr(busy.value || !orderAuthorized.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.011"))}</button>`);
				if (orderStatus.value) _push(`<p class="prose-text">${ssrInterpolate(orderStatus.value)}</p>`);
				else _push(`<!---->`);
				_push(`</form><!--]-->`);
			} else _push(`<!---->`);
			if (__props.catalogAccess) {
				_push(`<!--[--><h3>${ssrInterpolate(_ctx.$t("providerCatalog.026"))}</h3><p>${ssrInterpolate(_ctx.$t("providerCatalog.027"))}</p><label>${ssrInterpolate(_ctx.$t("providerCatalog.002"))}<input${ssrRenderAttr("value", query.value)} type="search"></label>`);
				if (picked.value) _push(`<form class="grid gap-4 sm:grid-cols-2"><p>${ssrInterpolate(picked.value.game_name)} · ${ssrInterpolate(picked.value.name)} · ${ssrInterpolate(_ctx.$t("providerCatalog.028"))} ${ssrInterpolate(picked.value.cost)} THB</p><label>${ssrInterpolate(_ctx.$t("providerCatalog.029"))}<select><option value="percentage"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "percentage") : ssrLooseEqual(mode.value, "percentage")) ? " selected" : ""}>Markup (%)</option><option value="fixed_markup"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "fixed_markup") : ssrLooseEqual(mode.value, "fixed_markup")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.030"))}</option><option value="fixed"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "fixed") : ssrLooseEqual(mode.value, "fixed")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.031"))}</option></select></label><label>${ssrInterpolate(mode.value === "percentage" ? "Markup (%)" : _ctx.$t("providerCatalog.032"))}<input${ssrRenderAttr("value", amount.value)} type="number" step="0.01" min="0"${ssrRenderAttr("max", mode.value === "percentage" ? 1e3 : 1e5)} required></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.033"))}</button><label>${ssrInterpolate(_ctx.$t("providerCatalog.034"))}<input${ssrRenderAttr("value", note.value)} minlength="10" maxlength="500"></label><button type="button"${ssrIncludeBooleanAttr(busy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.035"))}</button></form>`);
				else _push(`<!---->`);
				_push(`<details><summary>${ssrInterpolate(_ctx.$t("providerCatalog.036"))}</summary><div class="button-row"><!--[-->`);
				ssrRenderList(visible.value, (item) => {
					_push(`<button>${ssrInterpolate(item.game_name)} · ${ssrInterpolate(item.name)} · ${ssrInterpolate(item.source)} · ${ssrInterpolate(item.published ? _ctx.$t("providerCatalog.037") : "Draft")}</button>`);
				});
				_push(`<!--]--></div></details><!--]-->`);
			} else _push(`<!---->`);
			_push(`</section><!--]-->`);
		};
	}
});
// src/components/ProviderCatalog.vue
var _sfc_setup$5 = ProviderCatalog_vue_vue_type_script_setup_true_lang_default.setup;
ProviderCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ProviderCatalog.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
};
var ProviderCatalog_default = ProviderCatalog_vue_vue_type_script_setup_true_lang_default;
// src/components/SeoCenter.vue?vue&type=script&setup=true&lang.ts
var SeoCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SeoCenter",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const { t, locale } = useI18n();
		const rows = ref([]);
		const error = ref("");
		const status = ref("");
		const busy = ref(false);
		const draft = reactive({
			entity: "page",
			reference: "home",
			locale: "en",
			source_locale: "th",
			slug: "home",
			title: "",
			description: "",
			body: "",
			seo_title: "",
			seo_description: "",
			image_alt: "",
			state: "DRAFT",
			expected_version: 0
		});
		const redirect = reactive({
			source_path: "/v4/th/old-page",
			target_path: "/v4/th/games",
			status: 308
		});
		const redirects = ref([]);
		const coverage = ref([]);
		const policies = ref([]);
		const policy = reactive({
			path: "",
			include_in_sitemap: true,
			emit_schema: true
		});
		const inventory = ref({});
		const paths = computed(() => [.../* @__PURE__ */ new Set([...Object.values(inventory.value).flatMap((value) => value.canonical), ...policies.value.map((value) => value.path)])]);
		const english = computed(() => locale.value === "en");
		const coverageLocale = ref("en");
		const searchCoverage = computed(() => coverage.value.find((row) => row.code === coverageLocale.value));
		function choosePath() {
			const existing = policies.value.find((row) => row.path === policy.path);
			Object.assign(policy, existing || {
				include_in_sitemap: true,
				emit_schema: true
			});
		}
		async function load() {
			const data = await api("market/staff/seo");
			rows.value = data.translations;
			redirects.value = data.redirects;
			coverage.value = data.coverage;
			inventory.value = data.inventory;
			policies.value = data.policies;
			choosePath();
		}
		onMounted(() => load().catch((e) => {
			error.value = e.message;
		}));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-4",
				lang: unref(locale) === "en" ? "en" : "th"
			}, _attrs))}><div class="section-heading"><div><p class="eyebrow">${ssrInterpolate(unref(t)("admin.publishing"))}</p><h2>${ssrInterpolate(unref(t)("admin.seoCenter"))}</h2></div><button>${ssrInterpolate(unref(t)("admin.newTranslation"))}</button></div><p>${ssrInterpolate(unref(t)("admin.localNotice"))}</p>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			_push(`<div class="asset-list"><!--[-->`);
			ssrRenderList(rows.value, (row, index) => {
				_push(`<button>${ssrInterpolate(row.entity)} / ${ssrInterpolate(row.reference)} / ${ssrInterpolate(row.locale)}<small>${ssrInterpolate(row.state)} · v${ssrInterpolate(row.version)}</small></button>`);
			});
			_push(`<!--]--></div><details><summary>${ssrInterpolate(unref(t)("admin.coverage"))}</summary><p>${ssrInterpolate(unref(t)("admin.coverageScope"))}</p><div class="table-scroll"><table><thead><tr><th>${ssrInterpolate(unref(t)("admin.targetLanguage"))}</th><th>${ssrInterpolate(unref(t)("admin.started"))}</th><th>${ssrInterpolate(unref(t)("admin.published"))}</th><th>${ssrInterpolate(unref(t)("admin.expected"))}</th></tr></thead><tbody><!--[-->`);
			ssrRenderList(coverage.value, (item) => {
				_push(`<tr><td>${ssrInterpolate(item.code)}</td><td>${ssrInterpolate(item.started)}</td><td>${ssrInterpolate(item.published)}</td><td>${ssrInterpolate(item.expected)}</td></tr>`);
			});
			_push(`<!--]--></tbody></table></div></details>`);
			if (coverage.value.length) {
				_push(`<details><summary>${ssrInterpolate(english.value ? "Missing translations by page" : "คำแปลที่ค้างรายหน้า")}</summary><label>${ssrInterpolate(unref(t)("admin.targetLanguage"))}<select><!--[-->`);
				ssrRenderList(coverage.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.code)}${ssrIncludeBooleanAttr(Array.isArray(coverageLocale.value) ? ssrLooseContain(coverageLocale.value, item.code) : ssrLooseEqual(coverageLocale.value, item.code)) ? " selected" : ""}>${ssrInterpolate(item.code)}</option>`);
				});
				_push(`<!--]--></select></label><p>${ssrInterpolate(english.value ? "Published search pages" : "หน้าที่มีสิทธิ์เผยแพร่สำหรับการค้นหา")} ${ssrInterpolate(searchCoverage.value?.eligible)}</p><ul class="list-disc pl-6"><!--[-->`);
				ssrRenderList(searchCoverage.value?.pending, (item) => {
					_push(`<li>${ssrInterpolate(item.entity)} / ${ssrInterpolate(item.reference)} · ${ssrInterpolate(item.state || (english.value ? "Missing" : "ยังไม่มีคำแปล"))}</li>`);
				});
				_push(`<!--]--></ul></details>`);
			} else _push(`<!---->`);
			_push(`<form class="form-grid"><label>${ssrInterpolate(unref(t)("admin.entity"))}<select><option value="page"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "page") : ssrLooseEqual(draft.entity, "page")) ? " selected" : ""}>${ssrInterpolate(unref(t)("admin.page"))}</option><option value="game"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "game") : ssrLooseEqual(draft.entity, "game")) ? " selected" : ""}>${ssrInterpolate(unref(t)("admin.game"))}</option><option value="product"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "product") : ssrLooseEqual(draft.entity, "product")) ? " selected" : ""}>${ssrInterpolate(unref(t)("admin.product"))}</option><option value="article"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "article") : ssrLooseEqual(draft.entity, "article")) ? " selected" : ""}>${ssrInterpolate(unref(t)("admin.article"))}</option><option value="faq"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "faq") : ssrLooseEqual(draft.entity, "faq")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.faq"))}</option><option value="guide"${ssrIncludeBooleanAttr(Array.isArray(draft.entity) ? ssrLooseContain(draft.entity, "guide") : ssrLooseEqual(draft.entity, "guide")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.guides"))}</option></select></label><label>${ssrInterpolate(unref(t)("admin.reference"))}<input${ssrRenderAttr("value", draft.reference)} required maxlength="80"></label><label>${ssrInterpolate(unref(t)("admin.sourceLanguage"))}<select><!--[-->`);
			ssrRenderList(unref(locales), (l) => {
				_push(`<option${ssrRenderAttr("value", l.code)}${ssrIncludeBooleanAttr(Array.isArray(draft.source_locale) ? ssrLooseContain(draft.source_locale, l.code) : ssrLooseEqual(draft.source_locale, l.code)) ? " selected" : ""}>${ssrInterpolate(l.nativeName)}</option>`);
			});
			_push(`<!--]--></select></label><label>${ssrInterpolate(unref(t)("admin.targetLanguage"))}<select><!--[-->`);
			ssrRenderList(unref(locales), (l) => {
				_push(`<option${ssrRenderAttr("value", l.code)}${ssrIncludeBooleanAttr(Array.isArray(draft.locale) ? ssrLooseContain(draft.locale, l.code) : ssrLooseEqual(draft.locale, l.code)) ? " selected" : ""}>${ssrInterpolate(l.nativeName)}</option>`);
			});
			_push(`<!--]--></select></label><label>${ssrInterpolate(unref(t)("admin.slug"))}<input${ssrRenderAttr("value", draft.slug)} required maxlength="100"></label><label>${ssrInterpolate(unref(t)("admin.translationState"))}<select><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>DRAFT</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>TRANSLATED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>REVIEW_REQUIRED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>APPROVED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>PUBLISHED</option></select></label><label>${ssrInterpolate(unref(t)("admin.title"))}<input${ssrRenderAttr("value", draft.title)} required maxlength="160"></label><label>${ssrInterpolate(unref(t)("admin.description"))}<textarea required maxlength="500">${ssrInterpolate(draft.description)}</textarea></label><label>${ssrInterpolate(unref(t)("admin.seoTitle"))}<input${ssrRenderAttr("value", draft.seo_title)} required maxlength="160"></label><label>${ssrInterpolate(unref(t)("admin.seoDescription"))}<textarea required maxlength="320">${ssrInterpolate(draft.seo_description)}</textarea></label><label>${ssrInterpolate(unref(t)("admin.imageAlt"))}<input${ssrRenderAttr("value", draft.image_alt)} maxlength="180"></label><label>${ssrInterpolate(unref(t)("admin.body"))}<textarea maxlength="12000" rows="5">${ssrInterpolate(draft.body)}</textarea></label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.saveTranslation"))}</button></form><details><summary>${ssrInterpolate(english.value ? "Sitemap and structured data" : "Sitemap และข้อมูลที่มีโครงสร้าง")}</summary><p><a href="/sitemap.xml">${ssrInterpolate(english.value ? "Preview XML sitemap" : "ดูตัวอย่าง XML Sitemap")}</a></p><!--[-->`);
			ssrRenderList(inventory.value, (listing, code) => {
				_push(`<p>${ssrInterpolate(code)} · ${ssrInterpolate(listing.sitemap.length)} / ${ssrInterpolate(listing.canonical.length)}</p>`);
			});
			_push(`<!--]--><form class="form-grid"><label>${ssrInterpolate(english.value ? "Canonical page" : "หน้า Canonical")}<select required><option value="" disabled${ssrIncludeBooleanAttr(Array.isArray(policy.path) ? ssrLooseContain(policy.path, "") : ssrLooseEqual(policy.path, "")) ? " selected" : ""}>${ssrInterpolate(english.value ? "Select a page" : "เลือกหน้า")}</option><!--[-->`);
			ssrRenderList(paths.value, (path) => {
				_push(`<option${ssrRenderAttr("value", path)}${ssrIncludeBooleanAttr(Array.isArray(policy.path) ? ssrLooseContain(policy.path, path) : ssrLooseEqual(policy.path, path)) ? " selected" : ""}>${ssrInterpolate(path)}</option>`);
			});
			_push(`<!--]--></select></label><label><input${ssrRenderDynamicModel("checkbox", policy.include_in_sitemap, void 0)} type="checkbox">${ssrInterpolate(english.value ? "Include in sitemap and hreflang" : "รวมใน Sitemap และ hreflang")}</label><label><input${ssrRenderDynamicModel("checkbox", policy.emit_schema, void 0)} type="checkbox">${ssrInterpolate(english.value ? "Generate JSON-LD from page content" : "สร้าง JSON-LD จากเนื้อหาในหน้า")}</label><button${ssrIncludeBooleanAttr(busy.value || !policy.path) ? " disabled" : ""}>${ssrInterpolate(english.value ? "Save settings" : "บันทึกการตั้งค่า")}</button></form></details><details><summary>${ssrInterpolate(unref(t)("admin.redirects"))}</summary><form class="form-grid"><label>${ssrInterpolate(unref(t)("admin.sourcePath"))}<input${ssrRenderAttr("value", redirect.source_path)} required></label><label>${ssrInterpolate(unref(t)("admin.targetPath"))}<input${ssrRenderAttr("value", redirect.target_path)} required></label><label>${ssrInterpolate(unref(t)("admin.httpStatus"))}<select><option${ssrRenderAttr("value", 301)}${ssrIncludeBooleanAttr(Array.isArray(redirect.status) ? ssrLooseContain(redirect.status, 301) : ssrLooseEqual(redirect.status, 301)) ? " selected" : ""}>301</option><option${ssrRenderAttr("value", 308)}${ssrIncludeBooleanAttr(Array.isArray(redirect.status) ? ssrLooseContain(redirect.status, 308) : ssrLooseEqual(redirect.status, 308)) ? " selected" : ""}>308</option></select></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.saveRedirect"))}</button></form><!--[-->`);
			ssrRenderList(redirects.value, (r) => {
				_push(`<div><p>${ssrInterpolate(r.source_path)} → ${ssrInterpolate(r.target_path)} (${ssrInterpolate(r.status)})</p><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(english.value ? "Remove redirect" : "ยกเลิกการเปลี่ยนเส้นทาง")}</button></div>`);
			});
			_push(`<!--]--></details></section>`);
		};
	}
});
// src/components/SeoCenter.vue
var _sfc_setup$4 = SeoCenter_vue_vue_type_script_setup_true_lang_default.setup;
SeoCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SeoCenter.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
var SeoCenter_default = SeoCenter_vue_vue_type_script_setup_true_lang_default;
// src/components/InventoryManager.vue?vue&type=script&setup=true&lang.ts
var InventoryManager_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "InventoryManager",
	__ssrInlineRender: true,
	props: { productId: {} },
	setup(__props) {
		const props = __props;
		useSession();
		const { t, locale } = useI18n();
		const rows = ref([]);
		const reason = ref("");
		const error = ref("");
		const busy = ref(false);
		async function load() {
			rows.value = (await api("shop/staff/inventory/" + props.productId)).inventory;
		}
		watch(() => props.productId, () => load().catch((e) => {
			error.value = e.message;
		}), { immediate: true });
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-3",
				lang: unref(locale) === "en" ? "en" : "th"
			}, _attrs))}><h3>${ssrInterpolate(unref(t)("admin.stockTitle"))} #${ssrInterpolate(__props.productId)}</h3><p>${ssrInterpolate(unref(t)("admin.stockHelp"))}</p>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			_push(`<label>${ssrInterpolate(unref(t)("admin.stockReason"))}<input${ssrRenderAttr("value", reason.value)} minlength="5" maxlength="1000"></label><div class="inventory-table"><!--[-->`);
			ssrRenderList(rows.value, (row) => {
				_push(`<div class="section-heading"><span>#${ssrInterpolate(row.id)} · ${ssrInterpolate(unref(t)("admin." + (row.withdrawn ? "withdrawn" : row.order_id ? "delivered" : row.reserved ? "reserved" : "available")))}</span>`);
				if (!row.withdrawn && !row.order_id) _push(`<button${ssrIncludeBooleanAttr(busy.value || row.reserved || reason.value.trim().length < 5) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.withdraw"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			});
			_push(`<!--]--></div></section>`);
		};
	}
});
// src/components/InventoryManager.vue
var _sfc_setup$3 = InventoryManager_vue_vue_type_script_setup_true_lang_default.setup;
InventoryManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/InventoryManager.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var InventoryManager_default = InventoryManager_vue_vue_type_script_setup_true_lang_default;
// src/components/AssetManager.vue?vue&type=script&setup=true&lang.ts
var AssetManager_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AssetManager",
	__ssrInlineRender: true,
	props: { assetId: {} },
	setup(__props) {
		const rows = ref([]);
		const query = ref("");
		const error = ref("");
		const busy = ref(false);
		const session = useSession();
		const props = __props;
		const fixture = ref(false);
		const form = reactive({
			entity: "game",
			reference: "",
			role: "cover",
			url: "",
			alt: "",
			source_url: "",
			license_note: "",
			status: "pending"
		});
		async function load() {
			rows.value = (await api("market/staff/assets?asset_id=" + (props.assetId ?? 0))).assets;
			fixture.value = document.documentElement.dataset.fixtures === "true" && session.account?.permissions.includes("roles") === true;
		}
		function edit(a) {
			const { entity, reference, role, url, alt, source_url, license_note, status } = a;
			Object.assign(form, {
				entity,
				reference,
				role,
				url,
				alt,
				source_url,
				license_note,
				status: status === "approved" && !fixture.value ? "pending" : status
			});
		}
		onMounted(async () => {
			try {
				await load();
				if (props.assetId && rows.value[0]) edit(rows.value[0]);
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-4",
				"aria-labelledby": "assets-title"
			}, _attrs))}><div class="section-heading"><div><p class="eyebrow">ASSET LIBRARY</p><h2 id="assets-title">${ssrInterpolate(_ctx.$t("assetManager.001"))}</h2></div><span>${ssrInterpolate(rows.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</span></div><p>${ssrInterpolate(_ctx.$t("assetManager.003"))}</p>`);
			_push(ssrRenderComponent(LocaleLink_default, { to: {
				path: "/admin",
				query: { section: "images" }
			} }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`รายการรูปภาพและส่งตรวจ`);
					else return [createTextVNode("รายการรูปภาพและส่งตรวจ")];
				}),
				_: 1
			}, _parent));
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			_push(`<label>${ssrInterpolate(_ctx.$t("assetManager.004"))}<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("assetManager.005"))}></label><div class="asset-list"><!--[-->`);
			ssrRenderList(rows.value.filter((r) => (r.alt + r.reference).toLowerCase().includes(query.value.toLowerCase())), (a) => {
				_push(`<button type="button"><span>${ssrInterpolate(a.alt)}</span><small>${ssrInterpolate(a.entity)} #${ssrInterpolate(a.reference)} · ${ssrInterpolate(a.status)}</small></button>`);
			});
			_push(`<!--]--></div><form class="form-grid"><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><option value="game"${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "game") : ssrLooseEqual(form.entity, "game")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.006"))}</option><option value="product"${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "product") : ssrLooseEqual(form.entity, "product")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.007"))}</option><option value="article"${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "article") : ssrLooseEqual(form.entity, "article")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.008"))}</option><option value="promotion"${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "promotion") : ssrLooseEqual(form.entity, "promotion")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.promotions"))}</option></select></label><label>${ssrInterpolate(_ctx.$t("assetManager.009"))}<input${ssrRenderAttr("value", form.reference)} required maxlength="80"></label><label>${ssrInterpolate(_ctx.$t("assetManager.010"))}<select><option value="cover"${ssrIncludeBooleanAttr(Array.isArray(form.role) ? ssrLooseContain(form.role, "cover") : ssrLooseEqual(form.role, "cover")) ? " selected" : ""}>Cover</option><option value="icon"${ssrIncludeBooleanAttr(Array.isArray(form.role) ? ssrLooseContain(form.role, "icon") : ssrLooseEqual(form.role, "icon")) ? " selected" : ""}>Icon</option><option value="banner"${ssrIncludeBooleanAttr(Array.isArray(form.role) ? ssrLooseContain(form.role, "banner") : ssrLooseEqual(form.role, "banner")) ? " selected" : ""}>Banner</option><option value="gallery"${ssrIncludeBooleanAttr(Array.isArray(form.role) ? ssrLooseContain(form.role, "gallery") : ssrLooseEqual(form.role, "gallery")) ? " selected" : ""}>Gallery</option></select></label><label>${ssrInterpolate(_ctx.$t("assetManager.011"))}<select><option value="pending"${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "pending") : ssrLooseEqual(form.status, "pending")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.012"))}</option>`);
			if (fixture.value) _push(`<option value="approved"${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "approved") : ssrLooseEqual(form.status, "approved")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.013"))}</option>`);
			else _push(`<!---->`);
			_push(`<option value="disabled"${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "disabled") : ssrLooseEqual(form.status, "disabled")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.014"))}</option></select></label><label>Image URL<input${ssrRenderAttr("value", form.url)} type="url" required></label><label>${ssrInterpolate(_ctx.$t("assetManager.015"))}<input${ssrRenderAttr("value", form.alt)} required minlength="3" maxlength="180"></label><label>${ssrInterpolate(_ctx.$t("assetManager.016"))}<input${ssrRenderAttr("value", form.source_url)} type="url" required></label><label>${ssrInterpolate(_ctx.$t("assetManager.017"))}<textarea required minlength="10" maxlength="1000">${ssrInterpolate(form.license_note)}</textarea></label><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("assetManager.018"))}</button></form></section>`);
		};
	}
});
// src/components/AssetManager.vue
var _sfc_setup$2 = AssetManager_vue_vue_type_script_setup_true_lang_default.setup;
AssetManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AssetManager.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var AssetManager_default = AssetManager_vue_vue_type_script_setup_true_lang_default;
// src/components/NotificationDeliveries.vue?vue&type=script&setup=true&lang.ts
var NotificationDeliveries_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "NotificationDeliveries",
	__ssrInlineRender: true,
	setup(__props) {
		const statuses = [
			"queued",
			"retrying",
			"delivered",
			"skipped",
			"failed"
		];
		const session = useSession();
		const deliveries = ref([]);
		const status = ref("");
		const nextBefore = ref(null);
		const busy = ref(false);
		const error = ref("");
		const queued = ref(false);
		async function update(before, retry) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			queued.value = false;
			try {
				if (retry) {
					await api(`market/staff/notifications/${retry}/retry`, {
						body: {},
						csrf: session.account?.csrf
					});
					queued.value = true;
				}
				const query = new URLSearchParams();
				if (status.value) query.set("status", status.value);
				if (before) query.set("before", String(before));
				const result = await api("market/staff/notifications?" + query);
				deliveries.value = before ? [...deliveries.value, ...result.items] : result.items;
				nextBefore.value = result.next_before;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			update();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-3",
				"aria-busy": busy.value
			}, _attrs))}><h2>${ssrInterpolate(_ctx.$t("notifications.admin.title"))}</h2><label>${ssrInterpolate(_ctx.$t("notifications.admin.status"))} <select${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}><option value=""${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, "") : ssrLooseEqual(status.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(statuses, (item) => {
				_push(`<option${ssrRenderAttr("value", item)}${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, item) : ssrLooseEqual(status.value, item)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("notifications.admin." + item))}</option>`);
			});
			_push(`<!--]--></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("notifications.refresh"))}</button>`);
			if (queued.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("notifications.admin.requeued"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!busy.value && !error.value && !deliveries.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("myMarket.019"))}</p>`);
			else _push(`<!---->`);
			_push(`<div class="notification-table">`);
			if (deliveries.value.length) {
				_push(`<table><thead><tr><th scope="col">${ssrInterpolate(_ctx.$t("ui.category"))}</th><th scope="col">${ssrInterpolate(_ctx.$t("notifications.admin.status"))}</th><th scope="col">${ssrInterpolate(_ctx.$t("notifications.admin.deliveredCount"))}</th><th scope="col">${ssrInterpolate(_ctx.$t("notifications.admin.failures"))}</th><th scope="col">${ssrInterpolate(_ctx.$t("notifications.admin.created"))}</th><th scope="col">${ssrInterpolate(_ctx.$t("notifications.admin.actions"))}</th></tr></thead><tbody><!--[-->`);
				ssrRenderList(deliveries.value, (item) => {
					_push(`<tr><td>${ssrInterpolate(item.kind)} #${ssrInterpolate(item.event_id)}</td><td>${ssrInterpolate(_ctx.$t("notifications.admin." + item.status))}</td><td>${ssrInterpolate(item.delivered_count)}</td><td>${ssrInterpolate(item.attempts)}`);
					if (item.last_error && item.last_failure_at) _push(`<!--[--><br>${ssrInterpolate(_ctx.$t("notifications.admin.writeError"))} · ${ssrInterpolate(unref(thaiDate)(item.last_failure_at))}<!--]-->`);
					else _push(`<!---->`);
					_push(`</td><td>${ssrInterpolate(unref(thaiDate)(item.published_at))}</td><td>`);
					if (item.status === "failed") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("notifications.admin.retry"))}</button>`);
					else _push(`<!---->`);
					_push(`</td></tr>`);
				});
				_push(`<!--]--></tbody></table>`);
			} else _push(`<!---->`);
			_push(`</div>`);
			if (nextBefore.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("notifications.more"))}</button>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/NotificationDeliveries.vue
var _sfc_setup$1 = NotificationDeliveries_vue_vue_type_script_setup_true_lang_default.setup;
NotificationDeliveries_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/NotificationDeliveries.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var NotificationDeliveries_default = NotificationDeliveries_vue_vue_type_script_setup_true_lang_default;
// src/pages/AdminMarket.vue?vue&type=script&setup=true&lang.ts
var AdminMarket_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminMarket",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const route = useRoute();
		const allowedTabs = {
			providers: ["provider", "catalog"],
			products: ["catalog"],
			assets: ["catalog"],
			content: ["support"],
			seo: ["support"],
			support: ["support"],
			finance: ["finance"],
			"social-review": ["catalog", "publish"]
		};
		const tabs = Object.keys(allowedTabs).filter((tab) => allowedTabs[tab].some((permission) => session.account?.permissions.includes(permission)));
		const requestedTab = String(route.query.tab ?? "");
		const adminTab = ref(tabs.includes(requestedTab) ? requestedTab : tabs[0] ?? "");
		const fixture = ref(false);
		const products = ref([]);
		const articles = ref([]);
		const selected = ref();
		const codes = ref("");
		const status = ref("");
		const error = ref("");
		const busy = ref(false);
		const provider = ref();
		const providerPermission = computed(() => session.account?.permissions.includes("provider"));
		const preview = ref(false);
		const catalogPermission = computed(() => session.account?.permissions.includes("catalog"));
		const contentPermission = computed(() => session.account?.permissions.includes("support"));
		const product = reactive({
			sku: "",
			name: "",
			game: "",
			category: "redeem",
			description: "",
			platform: "",
			region: "",
			warranty: "",
			resale_record: "",
			price: 100,
			cost: 0,
			state: "draft",
			featured: false,
			publication_verified: false,
			markup_bps: null
		});
		const markupMode = ref(false);
		const markup = ref(0);
		const article = reactive({
			slug: "",
			title: "",
			summary: "",
			body: "",
			category: "news",
			game: "",
			region: "",
			source_url: "",
			verified: false,
			publication_verified: false,
			starts_at: "",
			ends_at: "",
			publish_at: "",
			state: "draft"
		});
		const categories = {
			news: "ข่าวเกม",
			announcements: "ประกาศ",
			patch: "แพตช์",
			skin: "สกิน",
			event: "กิจกรรม",
			product: "สินค้าใหม่",
			promotion: "โปรโมชั่น",
			maintenance: "ปิดปรับปรุง",
			guide: "คู่มือ",
			help: "ช่วยเหลือ"
		};
		async function load() {
			if (providerPermission.value) provider.value = await api("admin/game-provider");
			if (catalogPermission.value) products.value = (await api("shop/staff/products")).products;
			if (contentPermission.value) articles.value = (await api("market/staff/articles")).articles;
		}
		onMounted(async () => {
			try {
				await load();
				fixture.value = document.documentElement.dataset.fixtures === "true" && session.account?.permissions.includes("roles") === true;
				const record = String(route.query.record ?? "");
				if (adminTab.value === "products" && /^\d+$/.test(record)) {
					const item = products.value.find((row) => row.id === Number(record)) ?? (await api("shop/staff/products?product_id=" + record)).products[0];
					if (item) editProduct(item);
				}
				if (adminTab.value === "content" && record) {
					const item = articles.value.find((row) => row.slug === record) ?? (await api("market/staff/articles?slug=" + encodeURIComponent(record))).articles[0];
					if (item) editArticle(item);
				}
			} catch (failure) {
				error.value = failure.message;
			}
		});
		function editProduct(item) {
			product.publication_verified = false;
			markupMode.value = false;
			markup.value = 0;
			const { sku, name, game, category, description, platform, region, warranty, resale_record, price, cost, state, featured } = item;
			Object.assign(product, {
				sku,
				name,
				game,
				category,
				description,
				platform,
				region,
				warranty,
				resale_record,
				price,
				cost,
				state,
				featured
			});
			if (!fixture.value && state === "published") product.state = "draft";
			selected.value = item.id;
		}
		function localTime(value) {
			if (!value) return "";
			const date = new Date(value);
			return (/* @__PURE__ */ new Date(date.getTime() - date.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16);
		}
		function editArticle(item) {
			article.publication_verified = false;
			const { slug, title, summary, body, category, game, region, source_url, verified, starts_at, ends_at, publish_at, state } = item;
			Object.assign(article, {
				slug,
				title,
				summary,
				body,
				category,
				game,
				region,
				source_url: source_url ?? "",
				verified,
				starts_at: localTime(starts_at),
				ends_at: localTime(ends_at),
				publish_at: localTime(publish_at),
				state
			});
			if (!fixture.value && ["published", "scheduled"].includes(state)) article.state = "draft";
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[--><div class="catalog-heading"><p class="eyebrow">SOCIALONE BUSINESS WORKSPACE</p><h1>${ssrInterpolate(_ctx.$t("ui.manageStore"))}</h1><p>${ssrInterpolate(_ctx.$t("adminMarket.001"))}</p></div><nav class="admin-tabs"${ssrRenderAttr("aria-label", _ctx.$t("adminMarket.002"))}>`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "seo")}>SEO &amp; Languages</button>`);
			else _push(`<!---->`);
			if (providerPermission.value || catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "providers")}>Providers &amp; Pricing</button>`);
			else _push(`<!---->`);
			if (catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "products")}>${ssrInterpolate(_ctx.$t("adminMarket.003"))}</button>`);
			else _push(`<!---->`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "content")}>${ssrInterpolate(_ctx.$t("adminMarket.004"))}</button>`);
			else _push(`<!---->`);
			if (catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "assets")}>Asset Library</button>`);
			else _push(`<!---->`);
			if (unref(session).account?.permissions.includes("finance")) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "finance")}>${ssrInterpolate(_ctx.$t("adminMarket.005"))}</button>`);
			else _push(`<!---->`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "support")}>Support</button>`);
			else _push(`<!---->`);
			_push(`</nav><div class="admin-status-rail"><span class="status-dot" aria-hidden="true"></span><span>LOCAL ADMIN WORKSPACE</span><span>${ssrInterpolate(_ctx.$t("adminMarket.006"))}</span></div>`);
			if (adminTab.value === "social-review") _push(ssrRenderComponent(SocialCatalogAdmin_default, {
				"provider-access": false,
				"read-enabled": false,
				"service-id": String(unref(route).query.record ?? "")
			}, null, _parent));
			else _push(`<!---->`);
			if (providerPermission.value || catalogPermission.value) _push(ssrRenderComponent(ProviderCatalog_default, {
				style: adminTab.value === "providers" ? null : { display: "none" },
				"provider-access": !!providerPermission.value,
				"catalog-access": !!catalogPermission.value
			}, null, _parent));
			else _push(`<!---->`);
			if (unref(session).account?.permissions.includes("finance")) _push(ssrRenderComponent(ShopFinance_default, { style: adminTab.value === "finance" ? null : { display: "none" } }, null, _parent));
			else _push(`<!---->`);
			if (contentPermission.value && adminTab.value === "support") _push(ssrRenderComponent(SupportDesk_default, { "staff-desk": "" }, null, _parent));
			else _push(`<!---->`);
			if (contentPermission.value && adminTab.value === "support") _push(ssrRenderComponent(NotificationDeliveries_default, null, null, _parent));
			else _push(`<!---->`);
			if (providerPermission.value && provider.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "providers" ? null : { display: "none" })}"><h2>24term · Live Read-Only</h2><p>Key: ${ssrInterpolate(provider.value.key_configured ? _ctx.$t("adminMarket.007") : _ctx.$t("adminMarket.008"))} · ${ssrInterpolate(_ctx.$t("adminMarket.009"))}: ${ssrInterpolate(provider.value.read_enabled ? _ctx.$t("providerCatalog.005") : _ctx.$t("common.close"))} · ${ssrInterpolate(_ctx.$t("adminMarket.010"))} ${ssrInterpolate(provider.value.sync_interval)} ${ssrInterpolate(_ctx.$t("adminMarket.011"))}</p><p>${ssrInterpolate(_ctx.$t("adminMarket.012"))}</p><!--[-->`);
				ssrRenderList(provider.value.counts, (count) => {
					_push(`<p>${ssrInterpolate(count.source)}: ${ssrInterpolate(count.games)} ${ssrInterpolate(_ctx.$t("adminMarket.013"))} ${ssrInterpolate(count.packages)} ${ssrInterpolate(_ctx.$t("ui.package"))}</p>`);
				});
				_push(`<!--]--><!--[-->`);
				ssrRenderList(provider.value.balance, (balance) => {
					_push(`<p>${ssrInterpolate(_ctx.$t("providerCatalog.006"))}: ${ssrInterpolate(balance.balance)} ${ssrInterpolate(balance.currency)} · ${ssrInterpolate(balance.checked)}</p>`);
				});
				_push(`<!--]--><div class="button-row"><button${ssrIncludeBooleanAttr(busy.value || !provider.value.read_enabled) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.014"))}</button><button${ssrIncludeBooleanAttr(busy.value || !provider.value.read_enabled) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.015"))}</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.016"))}</button></div><!--[-->`);
				ssrRenderList(provider.value.sync.slice(0, 5), (run) => {
					_push(`<p>${ssrInterpolate(run.created)} · ${ssrInterpolate(run.action)} · ${ssrInterpolate(run.outcome)}</p>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			if (!unref(tabs).length) _push(`<p role="alert">${ssrInterpolate(_ctx.$t("adminMarket.017"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (catalogPermission.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "products" ? null : { display: "none" })}"><div class="section-heading"><h2>${ssrInterpolate(_ctx.$t("adminMarket.003"))}</h2><button type="button">${ssrInterpolate(_ctx.$t("adminMarket.018"))}</button></div>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin",
					query: { section: "products" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`รายการสินค้าและส่งตรวจ`);
						else return [createTextVNode("รายการสินค้าและส่งตรวจ")];
					}),
					_: 1
				}, _parent));
				_push(`<div class="button-row"><!--[-->`);
				ssrRenderList(products.value, (item) => {
					_push(`<button type="button">${ssrInterpolate(item.sku)} · ${ssrInterpolate(item.stock)} ${ssrInterpolate(_ctx.$t("adminMarket.019"))} · ${ssrInterpolate(unref(money)(item.price))}</button>`);
				});
				_push(`<!--]--></div><form class="grid gap-4 sm:grid-cols-2"><label>SKU<input${ssrRenderAttr("value", product.sku)} pattern="[A-Z0-9][A-Z0-9_-]{1,39}" required></label><label>${ssrInterpolate(_ctx.$t("adminMarket.020"))}<input${ssrRenderAttr("value", product.name)} required maxlength="120"></label><label>${ssrInterpolate(_ctx.$t("assetManager.006"))}<input${ssrRenderAttr("value", product.game)} required maxlength="120"></label><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><!--[-->`);
				ssrRenderList(unref(productCategories), (label, key) => {
					_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(product.category) ? ssrLooseContain(product.category, key) : ssrLooseEqual(product.category, key)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t(label))}</option>`);
				});
				_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("ui.region"))}<input${ssrRenderAttr("value", product.region)} required maxlength="120"></label><label>${ssrInterpolate(_ctx.$t("ui.platform"))}<input${ssrRenderAttr("value", product.platform)} required maxlength="120"></label><label>${ssrInterpolate(_ctx.$t("adminMarket.021"))}<textarea required maxlength="2000">${ssrInterpolate(product.description)}</textarea></label><label>${ssrInterpolate(_ctx.$t("adminMarket.022"))}<textarea required maxlength="1000">${ssrInterpolate(product.warranty)}</textarea></label><label>${ssrInterpolate(_ctx.$t("adminMarket.023"))}<input${ssrRenderAttr("value", product.resale_record)} required maxlength="500"></label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", markupMode.value, void 0)} type="checkbox"> คำนวณราคาด้วย Markup</label>`);
				if (markupMode.value) _push(`<label>Markup (%)<input${ssrRenderAttr("value", markup.value)} type="number" min="0" max="1000" step="0.01" required></label>`);
				else _push(`<label>${ssrInterpolate(_ctx.$t("adminMarket.024"))}<input${ssrRenderAttr("value", product.price)} type="number" min="1" max="10000000" required></label>`);
				_push(`<label>${ssrInterpolate(_ctx.$t("adminMarket.025"))}<input${ssrRenderAttr("value", product.cost)} type="number" min="0" max="10000000" required></label><label>${ssrInterpolate(_ctx.$t("ui.status"))}<select><option value="draft"${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "draft") : ssrLooseEqual(product.state, "draft")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.026"))}</option>`);
				if (fixture.value) _push(`<option value="published"${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "published") : ssrLooseEqual(product.state, "published")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.037"))}</option>`);
				else _push(`<!---->`);
				_push(`<option value="archived"${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "archived") : ssrLooseEqual(product.state, "archived")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.027"))}</option></select></label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", product.featured, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("adminMarket.028"))}</label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", product.publication_verified, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("adminMarket.029"))}</label><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.030"))}</button></form>`);
				if (selected.value) _push(`<form class="space-y-3"><label>${ssrInterpolate(_ctx.$t("adminMarket.031"))} #${ssrInterpolate(selected.value)} ${ssrInterpolate(_ctx.$t("adminMarket.032"))}<textarea rows="4" required maxlength="8100" autocomplete="off">${ssrInterpolate(codes.value)}</textarea></label><button type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.033"))}</button></form>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (contentPermission.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "content" ? null : { display: "none" })}"><div class="section-heading"><h2>${ssrInterpolate(_ctx.$t("adminMarket.034"))}</h2><button type="button">${ssrInterpolate(_ctx.$t("adminMarket.035"))}</button></div>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: {
					path: "/admin",
					query: { section: "content" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`รายการเนื้อหาและส่งตรวจ`);
						else return [createTextVNode("รายการเนื้อหาและส่งตรวจ")];
					}),
					_: 1
				}, _parent));
				_push(`<div class="button-row"><!--[-->`);
				ssrRenderList(articles.value, (item) => {
					_push(`<button type="button">${ssrInterpolate(item.title)} · ${ssrInterpolate(item.state)}</button>`);
				});
				_push(`<!--]--></div><form class="grid gap-4 sm:grid-cols-2"><label>Slug<input${ssrRenderAttr("value", article.slug)} pattern="[a-z0-9][a-z0-9-]{1,79}" required></label><label>${ssrInterpolate(_ctx.$t("adminMarket.036"))}<input${ssrRenderAttr("value", article.title)} maxlength="160" required></label><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><!--[-->`);
				ssrRenderList(categories, (label, key) => {
					_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(article.category) ? ssrLooseContain(article.category, key) : ssrLooseEqual(article.category, key)) ? " selected" : ""}>${ssrInterpolate(label)}</option>`);
				});
				_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("assetManager.006"))}<input${ssrRenderAttr("value", article.game)} maxlength="120"${ssrIncludeBooleanAttr(["skin", "event"].includes(article.category)) ? " required" : ""}></label><label>${ssrInterpolate(_ctx.$t("ui.region"))}<input${ssrRenderAttr("value", article.region)} maxlength="80"></label><label>${ssrInterpolate(_ctx.$t("adminMarket.037"))}<input${ssrRenderAttr("value", article.source_url)} type="url"${ssrIncludeBooleanAttr(article.verified) ? " required" : ""}></label><label>${ssrInterpolate(_ctx.$t("adminMarket.038"))}<textarea maxlength="500" required>${ssrInterpolate(article.summary)}</textarea></label><label>${ssrInterpolate(_ctx.$t("adminMarket.039"))}<textarea rows="5" maxlength="12000" required>${ssrInterpolate(article.body)}</textarea></label><label>${ssrInterpolate(_ctx.$t("adminMarket.040"))}<input${ssrRenderAttr("value", article.starts_at)} type="datetime-local"></label><label>${ssrInterpolate(_ctx.$t("adminMarket.041"))}<input${ssrRenderAttr("value", article.ends_at)} type="datetime-local"></label><label>${ssrInterpolate(_ctx.$t("ui.status"))}<select><option value="draft"${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "draft") : ssrLooseEqual(article.state, "draft")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.026"))}</option>`);
				if (fixture.value) _push(`<option value="scheduled"${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "scheduled") : ssrLooseEqual(article.state, "scheduled")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.042"))}</option>`);
				else _push(`<!---->`);
				if (fixture.value) _push(`<option value="published"${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "published") : ssrLooseEqual(article.state, "published")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.043"))}</option>`);
				else _push(`<!---->`);
				_push(`<option value="archived"${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "archived") : ssrLooseEqual(article.state, "archived")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.027"))}</option></select></label>`);
				if (article.state === "scheduled") _push(`<label>${ssrInterpolate(_ctx.$t("adminMarket.044"))}<input${ssrRenderAttr("value", article.publish_at)} type="datetime-local" required></label>`);
				else _push(`<!---->`);
				_push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", article.publication_verified, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("adminMarket.045"))}</label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", article.verified, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("adminMarket.046"))}</label><div class="button-row"><button type="button"${ssrRenderAttr("aria-pressed", preview.value)}>${ssrInterpolate(_ctx.$t("adminMarket.047"))}</button><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.048"))}</button></div></form>`);
				if (preview.value) _push(`<article class="surface"><h2>${ssrInterpolate(article.title)}</h2><p>${ssrInterpolate(article.summary)}</p><p class="prose-text">${ssrInterpolate(article.body)}</p></article>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (contentPermission.value) _push(ssrRenderComponent(SeoCenter_default, { style: adminTab.value === "seo" ? null : { display: "none" } }, null, _parent));
			else _push(`<!---->`);
			if (catalogPermission.value && selected.value && adminTab.value === "products") _push(ssrRenderComponent(InventoryManager_default, { "product-id": selected.value }, null, _parent));
			else _push(`<!---->`);
			if (catalogPermission.value && adminTab.value === "assets") _push(ssrRenderComponent(AssetManager_default, { "asset-id": Number(unref(route).query.record) || 0 }, null, _parent));
			else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/AdminMarket.vue
var _sfc_setup = AdminMarket_vue_vue_type_script_setup_true_lang_default.setup;
AdminMarket_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AdminMarket.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AdminMarket_default = AdminMarket_vue_vue_type_script_setup_true_lang_default;
export { AdminMarket_default as default };
