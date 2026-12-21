import { computed, createTextVNode, defineComponent, mergeProps, nextTick, onBeforeUnmount, onMounted, reactive, ref, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderStyle } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { G as _plugin_vue_export_helper_default, K as LocaleLink_default, Q as locales, Y as money, at as useI18n, j as useSession, n as productCategories, q as api, r as thaiDate, z as priceReviewLabel } from "../entry-server.js";
import { ShieldCheck } from "lucide-vue-next";
import { t as PlatformIcon_default } from "./social-catalog-5koG5ea-.js";
import { t as SupportDesk_default } from "./SupportDesk-CuGdEqNG.js";
// src/components/FinancialReport.vue?vue&type=script&setup=true&lang.ts
var FinancialReport_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "FinancialReport",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		const period = ref("day");
		const date = ref("");
		const startDate = ref("");
		const endDate = ref("");
		const report = ref();
		const error = ref("");
		const busy = ref(false);
		const offset = ref(0);
		const appliedFilters = ref();
		const filtersChanged = computed(() => !appliedFilters.value || period.value !== appliedFilters.value.period || date.value !== appliedFilters.value.date || startDate.value !== appliedFilters.value.startDate || endDate.value !== appliedFilters.value.endDate);
		const totals = computed(() => {
			const summary = report.value;
			if (!summary) return [];
			const metrics = [
				[t("financeReport.metrics.testSales"), summary.test_sales],
				[t("financeReport.metrics.testRefunds"), summary.test_refunds],
				[t("financeReport.metrics.testRevenue"), summary.test_revenue],
				[t("financeReport.metrics.inventoryCost"), summary.inventory_cost],
				[t("financeReport.metrics.estimatedTestCost"), summary.estimated_test_cost],
				[t("financeReport.metrics.estimatedTestGrossProfit"), summary.test_gross_profit],
				[t("financeReport.metrics.reservedWallet"), summary.reserved_test_wallet]
			];
			if (summary.actuals_included === true) metrics.push([t("financeReport.metrics.actualPayments"), summary.actual_payments], [t("financeReport.metrics.actualRefunds"), summary.actual_refunds], [t("financeReport.metrics.actualProviderCost"), summary.actual_provider_cost]);
			return metrics;
		});
		const localTime = computed(() => new Intl.DateTimeFormat(locale.value, {
			timeZone: "Asia/Bangkok",
			dateStyle: "short",
			timeStyle: "short"
		}));
		const reportDate = computed(() => new Intl.DateTimeFormat(locale.value, {
			timeZone: "Asia/Bangkok",
			dateStyle: "medium"
		}));
		function formatReportDate(value) {
			return reportDate.value.format(/* @__PURE__ */ new Date(`${value}T12:00:00+07:00`));
		}
		async function load(pageOffset) {
			if (busy.value) return;
			const isNewReport = pageOffset === void 0;
			const filters = isNewReport ? {
				period: period.value,
				date: date.value,
				startDate: startDate.value,
				endDate: endDate.value
			} : appliedFilters.value;
			if (!filters || !isNewReport && filtersChanged.value) return;
			if (filters.period === "custom") {
				if (!filters.startDate || !filters.endDate || filters.startDate > filters.endDate) {
					error.value = t("financeReport.range.invalid");
					return;
				}
				if ((Date.parse(`${filters.endDate}T00:00:00Z`) - Date.parse(`${filters.startDate}T00:00:00Z`)) / 864e5 > 365) {
					error.value = t("financeReport.range.tooLong");
					return;
				}
			}
			busy.value = true;
			error.value = "";
			const from = pageOffset ?? 0;
			const params = new URLSearchParams({
				period: filters.period,
				offset: String(from)
			});
			if (filters.period === "custom") {
				params.set("start_date", filters.startDate);
				params.set("end_date", filters.endDate);
			} else {
				const asOf = filters.date || (isNewReport ? void 0 : report.value?.first_day);
				if (asOf) params.set("as_of", asOf);
			}
			try {
				report.value = await api("finance/report?" + params.toString());
				if (isNewReport) appliedFilters.value = filters;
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
				class: "surface financial-report",
				"aria-busy": busy.value
			}, _attrs))} data-v-d3e561ce><h2 class="report-heading" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.title"))}</h2><form class="report-filters" data-v-d3e561ce><label data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.period.label"))}<select data-v-d3e561ce><option value="day" data-v-d3e561ce${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "day") : ssrLooseEqual(period.value, "day")) ? " selected" : ""}>${ssrInterpolate(unref(t)("financeReport.period.day"))}</option><option value="week" data-v-d3e561ce${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "week") : ssrLooseEqual(period.value, "week")) ? " selected" : ""}>${ssrInterpolate(unref(t)("financeReport.period.week"))}</option><option value="month" data-v-d3e561ce${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "month") : ssrLooseEqual(period.value, "month")) ? " selected" : ""}>${ssrInterpolate(unref(t)("financeReport.period.month"))}</option><option value="year" data-v-d3e561ce${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "year") : ssrLooseEqual(period.value, "year")) ? " selected" : ""}>${ssrInterpolate(unref(t)("financeReport.period.year"))}</option><option value="custom" data-v-d3e561ce${ssrIncludeBooleanAttr(Array.isArray(period.value) ? ssrLooseContain(period.value, "custom") : ssrLooseEqual(period.value, "custom")) ? " selected" : ""}>${ssrInterpolate(unref(t)("financeReport.period.custom"))}</option></select></label>`);
			if (period.value === "custom") _push(`<!--[--><label data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.range.start"))}<input${ssrRenderAttr("value", startDate.value)} type="date" required data-v-d3e561ce></label><label data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.range.end"))}<input${ssrRenderAttr("value", endDate.value)} type="date" required data-v-d3e561ce></label><!--]-->`);
			else _push(`<label data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.date.label"))}<input${ssrRenderAttr("value", date.value)} type="date" data-v-d3e561ce></label>`);
			_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.submit"))}</button></form>`);
			if (error.value) _push(`<p role="alert" data-v-d3e561ce>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (report.value) {
				_push(`<!--[--><p data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.bounds", {
					first: formatReportDate(report.value.first_day),
					next: formatReportDate(report.value.next_day)
				}))}</p><dl class="report-metrics" data-v-d3e561ce><!--[-->`);
				ssrRenderList(totals.value, ([label, amount]) => {
					_push(`<div class="report-metric" data-v-d3e561ce><dt data-v-d3e561ce>${ssrInterpolate(label)}</dt><dd dir="ltr" data-v-d3e561ce>${ssrInterpolate(amount)} ${ssrInterpolate(report.value.currency)}</dd></div>`);
				});
				_push(`<!--]--></dl><div class="report-providers" data-v-d3e561ce><!--[-->`);
				ssrRenderList(["24term", "24social"], (provider) => {
					_push(`<div class="report-provider" data-v-d3e561ce><h3 data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.provider.balance", { provider }))}</h3>`);
					if (report.value.provider_balances[provider]) _push(`<p data-v-d3e561ce>${ssrInterpolate(report.value.provider_balances[provider].amount)} ${ssrInterpolate(report.value.provider_balances[provider].currency)} · ${ssrInterpolate(localTime.value.format(new Date(report.value.provider_balances[provider].checked)))}</p>`);
					else _push(`<p data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.provider.empty"))}</p>`);
					_push(`</div>`);
				});
				_push(`<!--]--></div><p class="report-summary" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.stock.reserve"))} ${ssrInterpolate(report.value.stock_reservations.reserve ?? 0)} · ${ssrInterpolate(unref(t)("financeReport.stock.capture"))} ${ssrInterpolate(report.value.stock_reservations.capture ?? 0)} · ${ssrInterpolate(unref(t)("financeReport.stock.release"))} ${ssrInterpolate(report.value.stock_reservations.release ?? 0)} · ${ssrInterpolate(unref(t)("financeReport.stock.expire"))} ${ssrInterpolate(report.value.stock_reservations.expire ?? 0)}</p><h3 data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.anomalies.title"))}</h3><p class="report-summary" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.anomalies.differences"))} ${ssrInterpolate(report.value.ledger_differences)} · ${ssrInterpolate(unref(t)("financeReport.anomalies.review"))} ${ssrInterpolate(report.value.review_count)}</p>`);
				if (report.value.anomalies.length) {
					_push(`<ul class="report-anomalies" data-v-d3e561ce><!--[-->`);
					ssrRenderList(report.value.anomalies, (item, index) => {
						_push(`<li data-v-d3e561ce>${ssrInterpolate(item.issue)} · ${ssrInterpolate(item.reference)}`);
						if (item.user_id) _push(`<span data-v-d3e561ce> · ${ssrInterpolate(unref(t)("financeReport.anomalies.account", { id: item.user_id }))}</span>`);
						else _push(`<!---->`);
						_push(`</li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<!---->`);
				_push(`<h3 data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.title", { count: report.value.journal_count }))}</h3>`);
				if (report.value.journal.length) {
					_push(`<div class="report-table-scroll" tabindex="0"${ssrRenderAttr("aria-label", unref(t)("financeReport.journal.title", { count: report.value.journal_count }))} data-v-d3e561ce><table class="report-table" data-v-d3e561ce><thead data-v-d3e561ce><tr data-v-d3e561ce><th scope="col" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.time"))}</th><th scope="col" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.accountReference"))}</th><th scope="col" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.debit"))}</th><th scope="col" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.credit"))}</th><th scope="col" data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.journal.amount"))}</th></tr></thead><tbody data-v-d3e561ce><!--[-->`);
					ssrRenderList(report.value.journal, (entry) => {
						_push(`<tr data-v-d3e561ce><td data-v-d3e561ce>${ssrInterpolate(localTime.value.format(new Date(entry.occurred_at)))}</td><td class="report-reference" data-v-d3e561ce>${ssrInterpolate(entry.book)} · ${ssrInterpolate(entry.kind)} · ${ssrInterpolate(entry.reference)}</td><td class="report-reference" data-v-d3e561ce>${ssrInterpolate(entry.debit_account)}</td><td class="report-reference" data-v-d3e561ce>${ssrInterpolate(entry.credit_account)}</td><td dir="ltr" class="report-amount" data-v-d3e561ce>${ssrInterpolate(entry.amount)} ${ssrInterpolate(entry.currency)}</td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
				} else _push(`<!---->`);
				if (report.value.journal_count > 100) _push(`<div class="report-pagination" data-v-d3e561ce><button${ssrIncludeBooleanAttr(busy.value || filtersChanged.value || offset.value === 0) ? " disabled" : ""} data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.pagination.previous"))}</button><button${ssrIncludeBooleanAttr(busy.value || filtersChanged.value || offset.value + 100 >= report.value.journal_count) ? " disabled" : ""} data-v-d3e561ce>${ssrInterpolate(unref(t)("financeReport.pagination.next"))}</button></div>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/FinancialReport.vue
var _sfc_setup$9 = FinancialReport_vue_vue_type_script_setup_true_lang_default.setup;
FinancialReport_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/FinancialReport.vue");
	return _sfc_setup$9 ? _sfc_setup$9(props, ctx) : void 0;
};
var FinancialReport_default = /*#__PURE__*/ _plugin_vue_export_helper_default(FinancialReport_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d3e561ce"]]);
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
		const status = ref(false);
		async function load() {
			report.value = await api("shop/staff/sales");
		}
		async function refresh() {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			try {
				await load();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(refresh);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[-->`);
			_push(ssrRenderComponent(FinancialReport_default, null, null, _parent));
			_push(`<section class="surface finance-panel"${ssrRenderAttr("aria-busy", busy.value)} data-v-6a247776><h2 data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.001"))}</h2>`);
			if (error.value) _push(`<p role="alert" data-v-6a247776>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status" data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.016"))}</p>`);
			else _push(`<!---->`);
			if (error.value && !report.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-6a247776>${ssrInterpolate(_ctx.$t("ui.retry"))}</button>`);
			else _push(`<!---->`);
			if (report.value) _push(`<p class="finance-summary" data-v-6a247776>${ssrInterpolate(report.value.totals.orders)} ${ssrInterpolate(_ctx.$t("shopFinance.002"))} ${ssrInterpolate(unref(money)(report.value.totals.test_sales))} · ${ssrInterpolate(_ctx.$t("shopFinance.003"))} ${ssrInterpolate(unref(money)(report.value.totals.test_refunds))} · ${ssrInterpolate(_ctx.$t("shopFinance.004"))} ${ssrInterpolate(unref(money)(report.value.totals.estimated_test_margin))}</p>`);
			else _push(`<!---->`);
			_push(`<p data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.005"))}</p><form class="finance-form grid sm:grid-cols-2" data-v-6a247776><label data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.006"))}<input${ssrRenderAttr("value", coupon.value)} pattern="[A-Za-z0-9_-]{2,30}" required data-v-6a247776></label><label data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.007"))}<input${ssrRenderAttr("value", discount.value)} type="number" min="1" max="50" required data-v-6a247776></label><label class="inline-choice" data-v-6a247776><input${ssrRenderDynamicModel("checkbox", active.value, void 0)} type="checkbox" data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.008"))}</label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.009"))}</button></form><!--[-->`);
			ssrRenderList(report.value?.orders, (sale) => {
				_push(`<article class="surface finance-sale" data-v-6a247776><h3 data-v-6a247776>#${ssrInterpolate(sale.id)} · ${ssrInterpolate(sale.product_name)}</h3><p data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.010"))} #${ssrInterpolate(sale.user_id)} · ${ssrInterpolate(unref(money)(sale.total))} · ${ssrInterpolate(sale.state)}</p>`);
				if (sale.refund_reason) _push(`<p data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.011"))}: ${ssrInterpolate(sale.refund_reason)}</p>`);
				else _push(`<!---->`);
				if (sale.state === "delivered" && selected.value !== sale.id) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.012"))}</button>`);
				else _push(`<!---->`);
				if (selected.value === sale.id) _push(`<form data-v-6a247776><label data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.013"))}<textarea minlength="10" maxlength="1000" required data-v-6a247776>${ssrInterpolate(reason.value)}</textarea></label><p data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.014"))}</p><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-6a247776>${ssrInterpolate(_ctx.$t("shopFinance.015"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-6a247776>${ssrInterpolate(_ctx.$t("ui.cancel"))}</button></form>`);
				else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]--></section><!--]-->`);
		};
	}
});
// src/components/ShopFinance.vue
var _sfc_setup$8 = ShopFinance_vue_vue_type_script_setup_true_lang_default.setup;
ShopFinance_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ShopFinance.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var ShopFinance_default = /*#__PURE__*/ _plugin_vue_export_helper_default(ShopFinance_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-6a247776"]]);
// src/services/social-catalog.ts
var statusNames = [
	"Draft",
	"Approved",
	"Published",
	"Disabled",
	"Restricted",
	"Rejected"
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
var pageSize$1 = 20;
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
		const visible = computed(() => matches.value.slice(page.value * pageSize$1, (page.value + 1) * pageSize$1));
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
			page.value = Math.min(page.value, Math.max(0, Math.ceil(matches.value.length / pageSize$1) - 1));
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
		function formatProviderPrice(price) {
			const amount = [price.rate ?? "—", price.currency].filter(Boolean).join(" ");
			const unit = price.rate_unit || price.unit;
			return unit ? `${amount} / ${unit}` : amount;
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
			if (summary.value) _push(`<dl class="social-summary"><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.005"))}</dt><dd>${ssrInterpolate(summary.value.imported)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.006"))}</dt><dd>${ssrInterpolate(summary.value.available)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.pending"))}</dt><dd>${ssrInterpolate(summary.value.pending)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.approved"))}</dt><dd>${ssrInterpolate(summary.value.approved)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.published"))}</dt><dd>${ssrInterpolate(summary.value.published)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.rejected"))}</dt><dd>${ssrInterpolate(summary.value.rejected)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.reviewed"))}</dt><dd>${ssrInterpolate(summary.value.reviewed)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.009"))}</dt><dd>${ssrInterpolate(summary.value.eligible)}</dd></div><div><dt>Restricted</dt><dd>${ssrInterpolate(summary.value.restricted)}</dd></div><div><dt>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.011"))}</dt><dd>${ssrInterpolate(summary.value.held)}</dd></div></dl>`);
			else _push(`<!---->`);
			if (selected.value) {
				_push(`<form class="social-admin-editor"><div class="section-heading"><h3 tabindex="-1">${ssrInterpolate(_ctx.$t("socialCatalogAdmin.012"))} #${ssrInterpolate(selected.value.external_id)}</h3><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.013"))}</button></div><p><strong>${ssrInterpolate(selected.value.source_name)}</strong></p><p>${ssrInterpolate(selected.value.source_category)} · ${ssrInterpolate(selected.value.available ? _ctx.$t("socialCatalogAdmin.014") : _ctx.$t("socialCatalogAdmin.015"))}</p><p>${ssrInterpolate(_ctx.$t("ui.status"))} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.state." + selected.value.state.toLowerCase()))} · Compliance ${ssrInterpolate(selected.value.compliance)}</p>`);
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
				else _push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.025"))}<input${ssrRenderAttr("value", form.value.price)} type="number" min="0.01" max="100000" step="0.01"${ssrIncludeBooleanAttr(Boolean(form.value.rate_unit)) ? " required" : ""}></label>`);
				_push(`<label>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.026"))}<input${ssrRenderAttr("value", form.value.rate_unit)} type="number" min="1" max="1000000"${ssrIncludeBooleanAttr(useMarkup.value || Boolean(form.value.price)) ? " required" : ""}></label><label class="social-wide">${ssrInterpolate(_ctx.$t("socialCatalogAdmin.027"))}<textarea maxlength="1000" required>${ssrInterpolate(form.value.description)}</textarea></label></fieldset>`);
				if (selected.value.pricing_verified === false) _push(`<p>${ssrInterpolate(unref(priceReviewLabel)(_ctx.$i18n.locale))}</p>`);
				else _push(`<!---->`);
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
				if (canApprove.value && selected.value.state === "Draft" && selected.value.available && selected.value.name && selected.value.platform && selected.value.category && selected.value.description) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !policy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.033"))}</button>`);
				else _push(`<!---->`);
				if (canApprove.value && selected.value.state === "Approved") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.037"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value && summary.value?.rejection_enabled && ["Draft", "Approved"].includes(selected.value.state)) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.rejectAction"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value && !selected.value.restriction && selected.value.state !== "Draft") _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.034"))}</button>`);
				else _push(`<!---->`);
				if (canEdit.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t(selected.value.state === "Restricted" ? "socialCatalogAdmin.050" : "socialCatalogAdmin.035"))}</button>`);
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
				_push(`<h4>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.sourcePriceHistory"))}</h4>`);
				if (!selected.value.source_price_history?.length) _push(`<p>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.037"))}</p>`);
				else {
					_push(`<ul class="social-price-history social-source-price-history"><!--[-->`);
					ssrRenderList(selected.value.source_price_history, (entry) => {
						_push(`<li><time${ssrRenderAttr("datetime", entry.created)}>${ssrInterpolate(unref(thaiDate)(entry.created))}</time> · `);
						if (entry.change.previous) _push(`<!--[--><bdi>${ssrInterpolate(formatProviderPrice(entry.change.previous))}</bdi> → <!--]-->`);
						else _push(`<!---->`);
						_push(`<bdi>${ssrInterpolate(formatProviderPrice(entry.change.current))}</bdi></li>`);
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
				_push(`<div><strong>#${ssrInterpolate(row.external_id)} ${ssrInterpolate(row.source_name)}</strong><p>${ssrInterpolate(row.suggested_platform)} · ${ssrInterpolate(row.source_category)}</p><small>${ssrInterpolate(row.available ? _ctx.$t("socialCatalogAdmin.043") : _ctx.$t("socialCatalogAdmin.044"))} · ${ssrInterpolate(row.price === null ? _ctx.$t("socialCatalogAdmin.045") : unref(money)(row.price) + " / " + row.rate_unit + (" " + _ctx.$t("socialCatalogAdmin.038")))}</small></div><span class="social-state"${ssrRenderAttr("data-state", row.state)}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.state." + row.state.toLowerCase()))}</span><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.046"))} <span class="sr-only">#${ssrInterpolate(row.external_id)}</span></button></li>`);
			});
			_push(`<!--]--></ul>`);
			if (matches.value.length > pageSize$1) _push(`<div class="button-row social-pagination"><button type="button"${ssrIncludeBooleanAttr(page.value === 0) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.047"))}</button><span>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.048"))} ${ssrInterpolate(page.value + 1)} / ${ssrInterpolate(Math.ceil(matches.value.length / pageSize$1))}</span><button type="button"${ssrIncludeBooleanAttr((page.value + 1) * pageSize$1 >= matches.value.length) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.049"))}</button></div>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/SocialCatalogAdmin.vue
var _sfc_setup$7 = SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default.setup;
SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SocialCatalogAdmin.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var SocialCatalogAdmin_default = SocialCatalogAdmin_vue_vue_type_script_setup_true_lang_default;
// src/components/ProviderCatalog.vue?vue&type=script&setup=true&lang.ts
var pageSize = 100;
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
		const catalogFresh = ref(false);
		const query = ref("");
		const page = ref(0);
		const selectedPackageId = ref();
		const picked = computed(() => catalogFresh.value ? packages.value.find((item) => item.id === selectedPackageId.value) : void 0);
		const mode = ref("percentage");
		const amount = ref(0);
		const clearPromotion = ref(false);
		const note = ref("");
		const providerOrderId = ref("");
		const orderAuthorized = ref(false);
		const orderStatus = ref();
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		const filteredPackages = computed(() => {
			const term = query.value.trim().toLocaleLowerCase();
			return packages.value.filter((p) => [p.game_name, p.name].join(" ").toLocaleLowerCase().includes(term));
		});
		const pageCount = computed(() => Math.ceil(filteredPackages.value.length / pageSize));
		const visible = computed(() => filteredPackages.value.slice(page.value * pageSize, (page.value + 1) * pageSize));
		watch(query, () => {
			page.value = 0;
		});
		async function load() {
			catalogFresh.value = false;
			const errors = [];
			const results = await Promise.allSettled([props.providerAccess ? api("market/staff/social-provider") : Promise.resolve(void 0), props.catalogAccess ? api("admin/game-catalog") : Promise.resolve(void 0)]);
			if (props.providerAccess) {
				const result = results[0];
				if (result.status === "fulfilled") social.value = result.value;
				else {
					social.value = void 0;
					errors.push(result.reason.message);
				}
			}
			if (props.catalogAccess) {
				const result = results[1];
				if (result.status === "fulfilled" && result.value) {
					packages.value = result.value.packages;
					catalogFresh.value = true;
					page.value = Math.min(page.value, Math.max(0, pageCount.value - 1));
				} else if (result.status === "rejected") {
					packages.value = [];
					errors.push(result.reason.message);
				}
			}
			error.value = errors.join(" · ");
		}
		async function refresh() {
			if (busy.value) return;
			busy.value = true;
			try {
				await load();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(refresh);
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
			if (error.value && !social.value) _push(`<button type="button" data-test="retry-catalog"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("ui.retry"))}</button>`);
			else _push(`<!---->`);
			if (social.value) {
				_push(`<!--[--><h3>24Social · Live Read-Only</h3><p>${ssrInterpolate(social.value.count)} ${ssrInterpolate(_ctx.$t("providerCatalog.003"))} · ${ssrInterpolate(social.value.categories)} ${ssrInterpolate(_ctx.$t("providerCatalog.004"))} ${ssrInterpolate(social.value.read_enabled ? _ctx.$t("providerCatalog.005") : _ctx.$t("common.close"))}</p><!--[-->`);
				ssrRenderList(social.value.balance, (balance) => {
					_push(`<p>${ssrInterpolate(_ctx.$t("providerCatalog.006"))} ${ssrInterpolate(balance.balance)} ${ssrInterpolate(balance.currency)} · ${ssrInterpolate(balance.checked)}</p>`);
				});
				_push(`<!--]--><button${ssrIncludeBooleanAttr(busy.value || !social.value.read_enabled) ? " disabled" : ""}>Sync 24Social</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !social.value.read_enabled) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.007"))} · ${ssrInterpolate(_ctx.$t("providerCatalog.006"))}</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.007"))}</button><!--[-->`);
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
				if (picked.value) {
					_push(`<form class="grid gap-4 sm:grid-cols-2"><p>${ssrInterpolate(picked.value.game_name)} · ${ssrInterpolate(picked.value.name)} · ${ssrInterpolate(_ctx.$t("providerCatalog.028"))} ${ssrInterpolate(picked.value.cost)} THB</p>`);
					if (picked.value.promotion != null) _push(`<p>${ssrInterpolate(_ctx.$t("providerCatalog.038"))} ${ssrInterpolate(picked.value.promotion / 100)} THB</p>`);
					else _push(`<!---->`);
					if (picked.value.promotion != null) _push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", clearPromotion.value, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("providerCatalog.039"))}</label>`);
					else _push(`<!---->`);
					_push(`<label>${ssrInterpolate(_ctx.$t("providerCatalog.029"))}<select><option value="percentage"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "percentage") : ssrLooseEqual(mode.value, "percentage")) ? " selected" : ""}>Markup (%)</option><option value="fixed_markup"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "fixed_markup") : ssrLooseEqual(mode.value, "fixed_markup")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.030"))}</option><option value="fixed"${ssrIncludeBooleanAttr(Array.isArray(mode.value) ? ssrLooseContain(mode.value, "fixed") : ssrLooseEqual(mode.value, "fixed")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.031"))}</option></select></label><label>${ssrInterpolate(mode.value === "percentage" ? "Markup (%)" : _ctx.$t("providerCatalog.032"))}<input${ssrRenderAttr("value", amount.value)} type="number" step="0.01" min="0"${ssrRenderAttr("max", mode.value === "percentage" ? 1e3 : 1e5)} required></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.033"))}</button><label>${ssrInterpolate(_ctx.$t("providerCatalog.034"))}<input${ssrRenderAttr("value", note.value)} minlength="10" maxlength="500"></label><button type="button"${ssrIncludeBooleanAttr(busy.value || note.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("providerCatalog.035"))}</button></form>`);
				} else _push(`<!---->`);
				_push(`<details><summary>${ssrInterpolate(_ctx.$t("providerCatalog.036").replace(/\s*\([^)]*\)/u, ""))}</summary><div class="button-row"><!--[-->`);
				ssrRenderList(visible.value, (item) => {
					_push(`<button>${ssrInterpolate(item.game_name)} · ${ssrInterpolate(item.name)} · ${ssrInterpolate(item.source)} · ${ssrInterpolate(item.published ? _ctx.$t("adminCenter.status.published") : _ctx.$t("adminCenter.status.draft"))}</button>`);
				});
				_push(`<!--]--></div>`);
				if (pageCount.value > 1) _push(`<nav${ssrRenderAttr("aria-label", _ctx.$t("providerCatalog.026"))} class="button-row" aria-live="polite"><button type="button"${ssrRenderAttr("aria-label", _ctx.$t("adminCenter.previous"))}${ssrIncludeBooleanAttr(page.value === 0) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminCenter.previous"))}</button><span>${ssrInterpolate(_ctx.$t("adminCenter.page"))} ${ssrInterpolate(page.value + 1)} / ${ssrInterpolate(pageCount.value)}</span><button type="button"${ssrRenderAttr("aria-label", _ctx.$t("adminCenter.next"))}${ssrIncludeBooleanAttr(page.value + 1 >= pageCount.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("adminCenter.next"))}</button></nav>`);
				else _push(`<!---->`);
				_push(`</details><!--]-->`);
			} else _push(`<!---->`);
			_push(`</section><!--]-->`);
		};
	}
});
// src/components/ProviderCatalog.vue
var _sfc_setup$6 = ProviderCatalog_vue_vue_type_script_setup_true_lang_default.setup;
ProviderCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ProviderCatalog.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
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
		const htmlLang = computed(() => locales.find((item) => item.code === locale.value)?.htmlLang || "th");
		const paths = computed(() => [.../* @__PURE__ */ new Set([...Object.values(inventory.value).flatMap((value) => value.canonical), ...policies.value.map((value) => value.path)])]);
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
				lang: htmlLang.value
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
				_push(`<details><summary>${ssrInterpolate(unref(t)("admin.missingByPage"))}</summary><label>${ssrInterpolate(unref(t)("admin.targetLanguage"))}<select><!--[-->`);
				ssrRenderList(coverage.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.code)}${ssrIncludeBooleanAttr(Array.isArray(coverageLocale.value) ? ssrLooseContain(coverageLocale.value, item.code) : ssrLooseEqual(coverageLocale.value, item.code)) ? " selected" : ""}>${ssrInterpolate(item.code)}</option>`);
				});
				_push(`<!--]--></select></label><p>${ssrInterpolate(unref(t)("admin.publishedSearchPages"))} ${ssrInterpolate(searchCoverage.value?.eligible)}</p><ul class="list-disc pl-6"><!--[-->`);
				ssrRenderList(searchCoverage.value?.pending, (item) => {
					_push(`<li>${ssrInterpolate(item.entity)} / ${ssrInterpolate(item.reference)} · ${ssrInterpolate(item.state || unref(t)("admin.missing"))}</li>`);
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
			_push(`<!--]--></select></label><label>${ssrInterpolate(unref(t)("admin.slug"))}<input${ssrRenderAttr("value", draft.slug)} required maxlength="100"></label><label>${ssrInterpolate(unref(t)("admin.translationState"))}<select><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>DRAFT</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>TRANSLATED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>REVIEW_REQUIRED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>APPROVED</option><option${ssrIncludeBooleanAttr(Array.isArray(draft.state) ? ssrLooseContain(draft.state, null) : ssrLooseEqual(draft.state, null)) ? " selected" : ""}>PUBLISHED</option></select></label><label>${ssrInterpolate(unref(t)("admin.title"))}<input${ssrRenderAttr("value", draft.title)} required maxlength="160"></label><label>${ssrInterpolate(unref(t)("admin.description"))}<textarea required maxlength="500">${ssrInterpolate(draft.description)}</textarea></label><label>${ssrInterpolate(unref(t)("admin.seoTitle"))}<input${ssrRenderAttr("value", draft.seo_title)} required maxlength="160"></label><label>${ssrInterpolate(unref(t)("admin.seoDescription"))}<textarea required maxlength="320">${ssrInterpolate(draft.seo_description)}</textarea></label><label>${ssrInterpolate(unref(t)("admin.imageAlt"))}<input${ssrRenderAttr("value", draft.image_alt)} maxlength="180"></label><label>${ssrInterpolate(unref(t)("admin.body"))}<textarea maxlength="12000" rows="5">${ssrInterpolate(draft.body)}</textarea></label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.saveTranslation"))}</button></form><details><summary>${ssrInterpolate(unref(t)("admin.sitemapStructuredData"))}</summary><p><a href="/sitemap.xml">${ssrInterpolate(unref(t)("admin.previewSitemap"))}</a></p><!--[-->`);
			ssrRenderList(inventory.value, (listing, code) => {
				_push(`<p>${ssrInterpolate(code)} · ${ssrInterpolate(listing.sitemap.length)} / ${ssrInterpolate(listing.canonical.length)}</p>`);
			});
			_push(`<!--]--><form class="form-grid"><label>${ssrInterpolate(unref(t)("admin.canonicalPage"))}<select required><option value="" disabled${ssrIncludeBooleanAttr(Array.isArray(policy.path) ? ssrLooseContain(policy.path, "") : ssrLooseEqual(policy.path, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("admin.selectPage"))}</option><!--[-->`);
			ssrRenderList(paths.value, (path) => {
				_push(`<option${ssrRenderAttr("value", path)}${ssrIncludeBooleanAttr(Array.isArray(policy.path) ? ssrLooseContain(policy.path, path) : ssrLooseEqual(policy.path, path)) ? " selected" : ""}>${ssrInterpolate(path)}</option>`);
			});
			_push(`<!--]--></select></label><label><input${ssrRenderDynamicModel("checkbox", policy.include_in_sitemap, void 0)} type="checkbox">${ssrInterpolate(unref(t)("admin.includeSitemapHreflang"))}</label><label><input${ssrRenderDynamicModel("checkbox", policy.emit_schema, void 0)} type="checkbox">${ssrInterpolate(unref(t)("admin.generateJsonLd"))}</label><button${ssrIncludeBooleanAttr(busy.value || !policy.path) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.saveSeoSettings"))}</button></form></details><details><summary>${ssrInterpolate(unref(t)("admin.redirects"))}</summary><form class="form-grid"><label>${ssrInterpolate(unref(t)("admin.sourcePath"))}<input${ssrRenderAttr("value", redirect.source_path)} required></label><label>${ssrInterpolate(unref(t)("admin.targetPath"))}<input${ssrRenderAttr("value", redirect.target_path)} required></label><label>${ssrInterpolate(unref(t)("admin.httpStatus"))}<select><option${ssrRenderAttr("value", 301)}${ssrIncludeBooleanAttr(Array.isArray(redirect.status) ? ssrLooseContain(redirect.status, 301) : ssrLooseEqual(redirect.status, 301)) ? " selected" : ""}>301</option><option${ssrRenderAttr("value", 308)}${ssrIncludeBooleanAttr(Array.isArray(redirect.status) ? ssrLooseContain(redirect.status, 308) : ssrLooseEqual(redirect.status, 308)) ? " selected" : ""}>308</option></select></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.saveRedirect"))}</button></form><!--[-->`);
			ssrRenderList(redirects.value, (r) => {
				_push(`<div><p>${ssrInterpolate(r.source_path)} → ${ssrInterpolate(r.target_path)} (${ssrInterpolate(r.status)})</p><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.removeRedirect"))}</button></div>`);
			});
			_push(`<!--]--></details></section>`);
		};
	}
});
// src/components/SeoCenter.vue
var _sfc_setup$5 = SeoCenter_vue_vue_type_script_setup_true_lang_default.setup;
SeoCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SeoCenter.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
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
		let selectionVersion = 0;
		async function load(productId, version) {
			try {
				const result = await api(`shop/staff/inventory/${productId}?include_withdrawal_audit=true`);
				if (version === selectionVersion) rows.value = result.inventory;
			} catch (failure) {
				if (version === selectionVersion) error.value = failure.message;
			}
		}
		watch(() => props.productId, (productId) => {
			selectionVersion += 1;
			rows.value = [];
			error.value = "";
			reason.value = "";
			busy.value = false;
			load(productId, selectionVersion);
		}, {
			immediate: true,
			flush: "sync"
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-3",
				lang: unref(locale)
			}, _attrs))}><h3>${ssrInterpolate(unref(t)("admin.stockTitle"))} #${ssrInterpolate(__props.productId)}</h3><p>${ssrInterpolate(unref(t)("admin.stockHelp"))}</p>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			_push(`<label>${ssrInterpolate(unref(t)("admin.stockReason"))}<input${ssrRenderAttr("value", reason.value)} minlength="5" maxlength="1000"></label><div class="inventory-table"><!--[-->`);
			ssrRenderList(rows.value, (row) => {
				_push(`<div class="section-heading"><div><span>#${ssrInterpolate(row.id)} · ${ssrInterpolate(unref(t)("admin." + (row.withdrawn ? "withdrawn" : row.order_id ? "delivered" : row.reserved ? "reserved" : "available")))}</span>`);
				if (row.withdrawal_reason && row.withdrawal_actor_id !== null && row.withdrawn_at) _push(`<p class="text-sm">${ssrInterpolate(unref(t)("admin.withdrawalAudit"))}: ${ssrInterpolate(row.withdrawal_reason)} · ${ssrInterpolate(unref(t)("admin.withdrawalActor"))} #${ssrInterpolate(row.withdrawal_actor_id)} · <time${ssrRenderAttr("datetime", row.withdrawn_at)}>${ssrInterpolate(unref(thaiDate)(row.withdrawn_at))}</time></p>`);
				else _push(`<!---->`);
				_push(`</div>`);
				if (!row.withdrawn && !row.order_id) _push(`<button${ssrIncludeBooleanAttr(busy.value || row.reserved || reason.value.trim().length < 5) ? " disabled" : ""}>${ssrInterpolate(unref(t)("admin.withdraw"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			});
			_push(`<!--]--></div></section>`);
		};
	}
});
// src/components/InventoryManager.vue
var _sfc_setup$4 = InventoryManager_vue_vue_type_script_setup_true_lang_default.setup;
InventoryManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/InventoryManager.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
var InventoryManager_default = InventoryManager_vue_vue_type_script_setup_true_lang_default;
// src/components/AssetManager.vue?vue&type=script&setup=true&lang.ts
var AssetManager_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AssetManager",
	__ssrInlineRender: true,
	props: { assetId: {} },
	setup(__props) {
		const rows = ref([]);
		const verifiedArtCount = ref(0);
		const query = ref("");
		const error = ref("");
		const busy = ref(false);
		const session = useSession();
		const props = __props;
		const fixture = ref(false);
		const selectedId = ref();
		const selected = computed(() => rows.value.find((r) => r.id === selectedId.value));
		const selectedPreview = computed(() => selected.value?.url.startsWith("/api/v1/media/") ? selected.value.url.replace("/api/v1/media/", "/api/v1/market/staff/assets/") + "/preview" : selected.value?.url ?? "");
		const queued = ref(false);
		const uploadFile = ref();
		const uploadPreview = ref("");
		const uploadState = ref("");
		const form = reactive({
			entity: "game",
			reference: "",
			role: "cover",
			url: "",
			alt: "",
			source_url: "",
			license_note: "",
			status: "pending",
			owner_name: "",
			rights_url: "",
			usage_scope: "unverified",
			provenance: "unverified",
			rights_checked_at: "",
			rights_expires_at: ""
		});
		function localTime(value) {
			if (!value) return "";
			const date = new Date(value);
			return (/* @__PURE__ */ new Date(date.getTime() - date.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16);
		}
		async function load() {
			const result = await api("market/staff/assets?asset_id=" + (props.assetId ?? 0));
			rows.value = result.assets;
			verifiedArtCount.value = result.verified_art_count ?? rows.value.filter((row) => row.quality?.is_genuine_art).length;
			fixture.value = document.documentElement.dataset.fixtures === "true" && session.account?.permissions.includes("roles") === true;
		}
		function edit(a) {
			selectedId.value = a.id;
			queued.value = false;
			const { entity, reference, role, url, alt, source_url, license_note, status, owner_name, rights_url, usage_scope, provenance } = a;
			Object.assign(form, {
				entity,
				reference,
				role,
				url,
				alt,
				source_url,
				license_note,
				owner_name,
				rights_url,
				usage_scope,
				provenance,
				rights_checked_at: localTime(a.rights_checked_at),
				rights_expires_at: localTime(a.rights_expires_at),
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
		onBeforeUnmount(() => {
			if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value);
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface asset-manager space-y-3",
				"aria-labelledby": "assets-title"
			}, _attrs))} data-v-068c777c><div class="section-heading" data-v-068c777c><div data-v-068c777c><p class="eyebrow" data-v-068c777c>ASSET LIBRARY</p><h2 id="assets-title" data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.001"))}</h2></div><span data-v-068c777c>${ssrInterpolate(rows.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))} · ${ssrInterpolate(verifiedArtCount.value)} verified art</span></div><p data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.003"))}</p>`);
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
			if (error.value) _push(`<p role="alert" data-v-068c777c>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (selected.value) {
				_push(`<div class="asset-quality"${ssrRenderAttr("data-genuine-art", selected.value.quality?.is_genuine_art === true)} data-v-068c777c><p data-v-068c777c>HTTP ${ssrInterpolate(selected.value.http_status ?? "—")} · ${ssrInterpolate(selected.value.media_type || "—")} · ${ssrInterpolate(selected.value.health_checked_at || _ctx.$t("realContent.unverified"))}</p><p role="status" data-v-068c777c>${ssrInterpolate(selected.value.quality?.is_genuine_art ? "Verified artwork" : "Not counted as art")}`);
				if (selected.value.quality?.issues?.length) _push(`<span data-v-068c777c> · ${ssrInterpolate(selected.value.quality.issues.join(", "))}</span>`);
				else _push(`<!---->`);
				_push(`</p>`);
				if (selected.value.target_name) _push(`<p data-v-068c777c>Target: ${ssrInterpolate(selected.value.target_name)}</p>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			if (selectedPreview.value) _push(`<img${ssrRenderAttr("src", selectedPreview.value)} alt="Selected asset preview" width="160" height="120" loading="lazy" data-v-068c777c>`);
			else _push(`<!---->`);
			_push(`<div class="asset-actions" data-v-068c777c>`);
			if (selected.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.checkImage"))}</button>`);
			else _push(`<!---->`);
			_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.refresh"))}</button></div>`);
			if (queued.value) _push(`<p role="status" data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.queued"))}</p>`);
			else _push(`<!---->`);
			_push(`<label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.004"))}<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("assetManager.005"))} data-v-068c777c></label><div class="asset-list" data-v-068c777c><!--[-->`);
			ssrRenderList(rows.value.filter((r) => (r.alt + r.reference + (r.target_name || "")).toLowerCase().includes(query.value.toLowerCase())), (a) => {
				_push(`<button type="button"${ssrRenderAttr("aria-pressed", selectedId.value === a.id)} data-v-068c777c><span dir="auto" data-v-068c777c>${ssrInterpolate(a.alt)}</span><small data-v-068c777c>${ssrInterpolate(a.target_name || a.entity + " #" + a.reference)} · ${ssrInterpolate(a.status)} · ${ssrInterpolate(a.quality?.is_genuine_art ? "Verified art" : "Not counted as art")}</small>`);
				if (a.quality?.issues.length) _push(`<small data-v-068c777c>${ssrInterpolate(a.quality.issues.join(", "))}</small>`);
				else _push(`<!---->`);
				_push(`</button>`);
			});
			_push(`<!--]--></div><form class="form-grid" data-v-068c777c><label data-v-068c777c>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-068c777c><option value="game" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "game") : ssrLooseEqual(form.entity, "game")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.006"))}</option><option value="package" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "package") : ssrLooseEqual(form.entity, "package")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("ui.package"))}</option><option value="product" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "product") : ssrLooseEqual(form.entity, "product")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.007"))}</option><option value="article" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "article") : ssrLooseEqual(form.entity, "article")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.008"))}</option><option value="promotion" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.entity) ? ssrLooseContain(form.entity, "promotion") : ssrLooseEqual(form.entity, "promotion")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.promotions"))}</option></select></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.009"))}<input${ssrRenderAttr("value", form.reference)} required maxlength="80" data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.010"))}<select data-v-068c777c><!--[-->`);
			ssrRenderList([
				"cover",
				"icon",
				"banner",
				"gallery",
				"logo",
				"character",
				"screenshot",
				"package",
				"currency"
			], (role) => {
				_push(`<option${ssrRenderAttr("value", role)} data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.role) ? ssrLooseContain(form.role, role) : ssrLooseEqual(form.role, role)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.roles." + role))}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.011"))}<select data-v-068c777c><option value="pending" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "pending") : ssrLooseEqual(form.status, "pending")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.012"))}</option>`);
			if (fixture.value) _push(`<option value="approved" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "approved") : ssrLooseEqual(form.status, "approved")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.013"))}</option>`);
			else _push(`<!---->`);
			_push(`<option value="disabled" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "disabled") : ssrLooseEqual(form.status, "disabled")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("assetManager.014"))}</option></select></label><label data-v-068c777c>Image URL<input${ssrRenderAttr("value", form.url)} type="url" required data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.015"))}<input${ssrRenderAttr("value", form.alt)} required minlength="3" maxlength="180" data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.016"))}<input${ssrRenderAttr("value", form.source_url)} type="url" required data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.017"))}<textarea required minlength="10" maxlength="1000" data-v-068c777c>${ssrInterpolate(form.license_note)}</textarea></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.019"))}<input type="file" accept="image/png,image/jpeg" data-v-068c777c></label>`);
			if (uploadPreview.value) _push(`<img${ssrRenderAttr("src", uploadPreview.value)} alt="Selected upload preview" width="160" height="120" data-v-068c777c>`);
			else _push(`<!---->`);
			_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !uploadFile.value || !form.reference || !form.alt || !form.source_url || !form.license_note) ? " disabled" : ""} data-v-068c777c>${ssrInterpolate(busy.value && uploadState.value === "uploading" ? _ctx.$t("assetManager.020") : uploadState.value === "error" ? _ctx.$t("assetManager.022") : _ctx.$t("assetManager.019"))}</button>`);
			if (uploadState.value === "success") _push(`<p role="status" data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.021"))}</p>`);
			else _push(`<!---->`);
			if (uploadState.value === "error") _push(`<p role="status" data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.022"))}</p>`);
			else _push(`<!---->`);
			_push(`<label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.owner"))}<input${ssrRenderAttr("value", form.owner_name)} maxlength="180" data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.rights"))}<input${ssrRenderAttr("value", form.rights_url)} type="url" data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.scope"))}<select data-v-068c777c><option value="unverified" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.usage_scope) ? ssrLooseContain(form.usage_scope, "unverified") : ssrLooseEqual(form.usage_scope, "unverified")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.unverified"))}</option><option value="commercial" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.usage_scope) ? ssrLooseContain(form.usage_scope, "commercial") : ssrLooseEqual(form.usage_scope, "commercial")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.commercial"))}</option><option value="editorial" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.usage_scope) ? ssrLooseContain(form.usage_scope, "editorial") : ssrLooseEqual(form.usage_scope, "editorial")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.editorial"))}</option></select></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.provenance"))}<select data-v-068c777c><option value="unverified" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.provenance) ? ssrLooseContain(form.provenance, "unverified") : ssrLooseEqual(form.provenance, "unverified")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.unverified"))}</option><option value="official" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.provenance) ? ssrLooseContain(form.provenance, "official") : ssrLooseEqual(form.provenance, "official")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.official"))}</option><option value="owner" data-v-068c777c${ssrIncludeBooleanAttr(Array.isArray(form.provenance) ? ssrLooseContain(form.provenance, "owner") : ssrLooseEqual(form.provenance, "owner")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent.ownerSupplied"))}</option></select></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.checked"))}<input${ssrRenderAttr("value", form.rights_checked_at)} type="datetime-local" data-v-068c777c></label><label data-v-068c777c>${ssrInterpolate(_ctx.$t("realContent.expires"))}<input${ssrRenderAttr("value", form.rights_expires_at)} type="datetime-local" data-v-068c777c></label><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-068c777c>${ssrInterpolate(_ctx.$t("assetManager.018"))}</button></form></section>`);
		};
	}
});
// src/components/AssetManager.vue
var _sfc_setup$3 = AssetManager_vue_vue_type_script_setup_true_lang_default.setup;
AssetManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AssetManager.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var AssetManager_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AssetManager_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-068c777c"]]);
// src/components/GameContentCenter.vue?vue&type=script&setup=true&lang.ts
var GameContentCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameContentCenter",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const rows = ref([]);
		const items = ref([]);
		const history = ref([]);
		const selected = ref();
		const error = ref("");
		const notice = ref("");
		const busy = ref(false);
		const filter = ref("");
		const draftSlugs = reactive({});
		const form = reactive({
			news_url: "",
			mode: "manual",
			enabled: false,
			interval_minutes: 360,
			access_note: "",
			access_verified: false
		});
		watch(() => form.mode, (mode) => {
			if (mode === "manual") form.enabled = false;
		});
		async function load() {
			const [sources, queue] = await Promise.all([api("market/staff/game-content/sources"), api("market/staff/game-content/queue")]);
			rows.value = sources.sources;
			history.value = sources.history;
			items.value = queue.items;
		}
		onMounted(async () => {
			try {
				await load();
			} catch (e) {
				error.value = e.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface source-center space-y-3",
				"aria-labelledby": "game-sources-title"
			}, _attrs))} data-v-e2268788><div class="section-heading" data-v-e2268788><div data-v-e2268788><p class="eyebrow" data-v-e2268788>OFFICIAL GAME SOURCES</p><h2 id="game-sources-title" data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.sources"))}</h2></div><span data-v-e2268788>${ssrInterpolate(rows.value.length)}</span></div><p data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.reviewBoundary"))}</p>`);
			if (error.value) _push(`<p role="alert" data-v-e2268788>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-e2268788>${ssrInterpolate(_ctx.$t(notice.value))}</p>`);
			else _push(`<!---->`);
			_push(`<label data-v-e2268788>${ssrInterpolate(_ctx.$t("common.search"))}<input${ssrRenderAttr("value", filter.value)} type="search" data-v-e2268788></label><div class="asset-list" data-v-e2268788><!--[-->`);
			ssrRenderList(rows.value.filter((r) => r.name.toLowerCase().includes(filter.value.toLowerCase())), (row) => {
				_push(`<button type="button"${ssrRenderAttr("aria-pressed", selected.value === row.game_id)} data-v-e2268788><span dir="auto" data-v-e2268788>${ssrInterpolate(row.name)}</span><small data-v-e2268788>${ssrInterpolate(row.source_review)} · ${ssrInterpolate(row.mode)} · ${ssrInterpolate(row.health)} · ${ssrInterpolate(row.pending)}</small></button>`);
			});
			_push(`<!--]--></div>`);
			if (selected.value) _push(`<form class="form-grid" data-v-e2268788><label data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.newsUrl"))}<input${ssrRenderAttr("value", form.news_url)} type="url" required data-v-e2268788></label><label data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.mode"))}<select data-v-e2268788><option value="manual" data-v-e2268788${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "manual") : ssrLooseEqual(form.mode, "manual")) ? " selected" : ""}>CMS / Manual</option><option value="rss" data-v-e2268788${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "rss") : ssrLooseEqual(form.mode, "rss")) ? " selected" : ""}>RSS</option><option value="atom" data-v-e2268788${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "atom") : ssrLooseEqual(form.mode, "atom")) ? " selected" : ""}>Atom</option></select></label><label data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.interval"))}<input${ssrRenderAttr("value", form.interval_minutes)} type="number" min="60" max="10080" required data-v-e2268788></label><label data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.access"))}<textarea maxlength="2000" data-v-e2268788>${ssrInterpolate(form.access_note)}</textarea></label><label data-v-e2268788><input${ssrRenderDynamicModel("checkbox", form.access_verified, void 0)} type="checkbox" data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.accessVerified"))}</label><label data-v-e2268788><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox"${ssrIncludeBooleanAttr(form.mode === "manual") ? " disabled" : ""} data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.enableSync"))}</label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.save"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.sync"))}</button></form>`);
			else _push(`<!---->`);
			_push(`<h3 data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.queue"))} · ${ssrInterpolate(items.value.length)}</h3><!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<article class="surface space-y-2" data-v-e2268788><p dir="auto" data-v-e2268788>${ssrInterpolate(item.game)}</p><h4 dir="auto" data-v-e2268788>${ssrInterpolate(item.title)}</h4><a${ssrRenderAttr("href", item.url)} target="_blank" rel="noopener noreferrer" data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.official"))}</a><p data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.ownSummary"))}</p><label data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.draftSlug"))}<input${ssrRenderAttr("value", draftSlugs[item.id])} maxlength="80" data-v-e2268788></label><div class="review-actions" data-v-e2268788><button type="button"${ssrIncludeBooleanAttr(busy.value || !draftSlugs[item.id]) ? " disabled" : ""} data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.linkDraft"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.reject"))}</button></div></article>`);
			});
			_push(`<!--]--><h3 data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.history"))}</h3><div class="table-scroll" data-v-e2268788><table data-v-e2268788><thead data-v-e2268788><tr data-v-e2268788><th data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.checked"))}</th><th data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.mode"))}</th><th data-v-e2268788>${ssrInterpolate(_ctx.$t("realContent.result"))}</th></tr></thead><tbody data-v-e2268788><!--[-->`);
			ssrRenderList(history.value, (receipt) => {
				_push(`<tr data-v-e2268788><td data-v-e2268788>${ssrInterpolate(receipt.created_at)}</td><td data-v-e2268788>${ssrInterpolate(receipt.kind)}</td><td data-v-e2268788>${ssrInterpolate(receipt.outcome)} · ${ssrInterpolate(receipt.item_count)}</td></tr>`);
			});
			_push(`<!--]--></tbody></table></div></section>`);
		};
	}
});
// src/components/GameContentCenter.vue
var _sfc_setup$2 = GameContentCenter_vue_vue_type_script_setup_true_lang_default.setup;
GameContentCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameContentCenter.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var GameContentCenter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameContentCenter_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-e2268788"]]);
// src/components/GameContentDetails.vue?vue&type=script&setup=true&lang.ts
var GameContentDetails_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameContentDetails",
	__ssrInlineRender: true,
	props: { slug: {} },
	setup(__props) {
		const props = __props;
		useSession();
		const games = ref([]);
		const error = ref("");
		const saved = ref(false);
		const busy = ref(false);
		const form = reactive({
			game_id: 0,
			character_name: "",
			skin_name: "",
			collection: "",
			rarity: "",
			official_price: null,
			price_currency: "",
			release_date: "",
			sale_end_date: "",
			availability_note: "",
			verified: false
		});
		async function load() {
			if (!props.slug) return;
			const result = await api("market/staff/game-content/details/" + encodeURIComponent(props.slug));
			for (const key of [
				"character_name",
				"skin_name",
				"collection",
				"rarity",
				"price_currency",
				"release_date",
				"sale_end_date",
				"availability_note"
			]) form[key] = String(result.details?.[key] || "");
			form.game_id = Number(result.details?.game_id || 0);
			form.official_price = result.details?.official_price == null ? null : Number(result.details.official_price);
			form.verified = Boolean(result.details?.verified_at);
		}
		watch(() => props.slug, async () => {
			saved.value = false;
			try {
				await load();
			} catch (e) {
				error.value = e.message;
			}
		});
		onMounted(async () => {
			try {
				games.value = (await api("market/staff/game-content/sources")).sources;
				await load();
			} catch (e) {
				error.value = e.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface game-facts space-y-3",
				"aria-labelledby": "game-facts-title"
			}, _attrs))} data-v-9f0744e3><h3 id="game-facts-title" data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.skinFacts"))}</h3><p data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.factsBoundary"))}</p>`);
			if (error.value) _push(`<p role="alert" data-v-9f0744e3>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (saved.value) _push(`<p role="status" data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.saved"))}</p>`);
			else _push(`<!---->`);
			_push(`<form class="form-grid" data-v-9f0744e3><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("assetManager.006"))}<select required data-v-9f0744e3><option${ssrRenderAttr("value", 0)} disabled data-v-9f0744e3${ssrIncludeBooleanAttr(Array.isArray(form.game_id) ? ssrLooseContain(form.game_id, 0) : ssrLooseEqual(form.game_id, 0)) ? " selected" : ""}>—</option><!--[-->`);
			ssrRenderList(games.value, (game) => {
				_push(`<option${ssrRenderAttr("value", game.game_id)} data-v-9f0744e3${ssrIncludeBooleanAttr(Array.isArray(form.game_id) ? ssrLooseContain(form.game_id, game.game_id) : ssrLooseEqual(form.game_id, game.game_id)) ? " selected" : ""}>${ssrInterpolate(game.name)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.character"))}<input${ssrRenderAttr("value", form.character_name)} maxlength="120" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.skin"))}<input${ssrRenderAttr("value", form.skin_name)} maxlength="160" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.collection"))}<input${ssrRenderAttr("value", form.collection)} maxlength="160" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.rarity"))}<input${ssrRenderAttr("value", form.rarity)} maxlength="80" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.price"))}<input${ssrRenderAttr("value", form.official_price)} type="number" min="0" step="0.0001" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.currency"))}<input${ssrRenderAttr("value", form.price_currency)} maxlength="40"${ssrIncludeBooleanAttr(form.official_price !== null) ? " required" : ""} data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.release"))}<input${ssrRenderAttr("value", form.release_date)} type="date" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.endDate"))}<input${ssrRenderAttr("value", form.sale_end_date)} type="date" data-v-9f0744e3></label><label data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.availabilityNote"))}<textarea maxlength="500" data-v-9f0744e3>${ssrInterpolate(form.availability_note)}</textarea></label><label data-v-9f0744e3><input${ssrRenderDynamicModel("checkbox", form.verified, void 0)} type="checkbox" data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.factsVerified"))}</label><button type="submit"${ssrIncludeBooleanAttr(busy.value || !__props.slug || !form.game_id) ? " disabled" : ""} data-v-9f0744e3>${ssrInterpolate(_ctx.$t("realContent.saveFacts"))}</button></form></section>`);
		};
	}
});
// src/components/GameContentDetails.vue
var _sfc_setup$1 = GameContentDetails_vue_vue_type_script_setup_true_lang_default.setup;
GameContentDetails_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameContentDetails.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var GameContentDetails_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameContentDetails_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-9f0744e3"]]);
// src/pages/AdminMarket.vue?vue&type=script&setup=true&lang.ts
var AdminMarket_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminMarket",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const route = useRoute();
		const providerPermission = computed(() => session.account?.permissions.includes("provider"));
		const catalogPermission = computed(() => session.account?.permissions.includes("catalog"));
		const publishPermission = computed(() => session.account?.permissions.includes("publish"));
		const socialReviewPermission = computed(() => !!catalogPermission.value || !!publishPermission.value);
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
		const tabs = computed(() => Object.keys(allowedTabs).filter((tab) => allowedTabs[tab].some((permission) => session.account?.permissions.includes(permission))));
		const requestedTab = String(route.query.tab ?? "");
		const adminTab = ref(tabs.value.includes(requestedTab) ? requestedTab : tabs.value[0] ?? "");
		const fixture = ref(false);
		const products = ref([]);
		const articles = ref([]);
		const selected = ref();
		const codes = ref("");
		const status = ref("");
		const error = ref("");
		const busy = ref(false);
		const provider = ref();
		const preview = ref(false);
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
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "admin-market" }, _attrs))} data-v-04c42e09><div class="catalog-heading" data-v-04c42e09><p class="eyebrow" data-v-04c42e09>SOCIALONE BUSINESS WORKSPACE</p><h1 data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.manageStore"))}</h1><p data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.001"))}</p></div><nav class="admin-tabs"${ssrRenderAttr("aria-label", _ctx.$t("adminMarket.002"))} data-v-04c42e09>`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "seo")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.tabSeo"))}</button>`);
			else _push(`<!---->`);
			if (providerPermission.value || catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "providers")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.tabProviders"))}</button>`);
			else _push(`<!---->`);
			if (catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "products")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.003"))}</button>`);
			else _push(`<!---->`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "content")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.004"))}</button>`);
			else _push(`<!---->`);
			if (catalogPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "assets")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.tabAssets"))}</button>`);
			else _push(`<!---->`);
			if (unref(session).account?.permissions.includes("finance")) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "finance")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.005"))}</button>`);
			else _push(`<!---->`);
			if (contentPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "support")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.tabSupport"))}</button>`);
			else _push(`<!---->`);
			if (socialReviewPermission.value) _push(`<button${ssrRenderAttr("aria-pressed", adminTab.value === "social-review")} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminCenter.review24Social"))}</button>`);
			else _push(`<!---->`);
			_push(`</nav><div class="admin-status-rail" data-v-04c42e09><span class="status-dot" aria-hidden="true" data-v-04c42e09></span><span data-v-04c42e09>LOCAL ADMIN WORKSPACE</span><span data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.006"))}</span></div>`);
			if (socialReviewPermission.value && adminTab.value === "social-review") _push(ssrRenderComponent(SocialCatalogAdmin_default, {
				"provider-access": false,
				"read-enabled": false,
				"service-id": String(unref(route).query.record ?? "")
			}, null, _parent));
			else _push(`<!---->`);
			if (providerPermission.value || catalogPermission.value) {
				_push(`<div data-admin-panel="providers" class="space-y-6" style="${ssrRenderStyle(adminTab.value === "providers" ? null : { display: "none" })}" data-v-04c42e09>`);
				_push(ssrRenderComponent(ProviderCatalog_default, {
					"provider-access": !!providerPermission.value,
					"catalog-access": !!catalogPermission.value
				}, null, _parent));
				_push(`</div>`);
			} else _push(`<!---->`);
			if (unref(session).account?.permissions.includes("finance")) {
				_push(`<div data-admin-panel="finance" class="space-y-6" style="${ssrRenderStyle(adminTab.value === "finance" ? null : { display: "none" })}" data-v-04c42e09>`);
				_push(ssrRenderComponent(ShopFinance_default, null, null, _parent));
				_push(`</div>`);
			} else _push(`<!---->`);
			if (contentPermission.value && adminTab.value === "support") _push(ssrRenderComponent(SupportDesk_default, { "staff-desk": "" }, null, _parent));
			else _push(`<!---->`);
			if (providerPermission.value && provider.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "providers" ? null : { display: "none" })}" data-v-04c42e09><h2 data-v-04c42e09>24term · Live Read-Only</h2><p data-v-04c42e09>Key: ${ssrInterpolate(provider.value.key_configured ? _ctx.$t("adminMarket.007") : _ctx.$t("adminMarket.008"))} · ${ssrInterpolate(_ctx.$t("adminMarket.009"))}: ${ssrInterpolate(provider.value.read_enabled ? _ctx.$t("providerCatalog.005") : _ctx.$t("common.close"))} · ${ssrInterpolate(_ctx.$t("adminMarket.010"))} ${ssrInterpolate(provider.value.sync_interval)} ${ssrInterpolate(_ctx.$t("adminMarket.011"))}</p><p data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.012"))}</p><!--[-->`);
				ssrRenderList(provider.value.counts, (count) => {
					_push(`<p data-v-04c42e09>${ssrInterpolate(count.source)}: ${ssrInterpolate(count.games)} ${ssrInterpolate(_ctx.$t("adminMarket.013"))} ${ssrInterpolate(count.packages)} ${ssrInterpolate(_ctx.$t("ui.package"))}</p>`);
				});
				_push(`<!--]--><!--[-->`);
				ssrRenderList(provider.value.balance, (balance) => {
					_push(`<p data-v-04c42e09>${ssrInterpolate(_ctx.$t("providerCatalog.006"))}: ${ssrInterpolate(balance.balance)} ${ssrInterpolate(balance.currency)} · ${ssrInterpolate(balance.checked)}</p>`);
				});
				_push(`<!--]--><div class="button-row" data-v-04c42e09><button${ssrIncludeBooleanAttr(busy.value || !provider.value.read_enabled) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.014"))}</button><button${ssrIncludeBooleanAttr(busy.value || !provider.value.read_enabled) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.015"))}</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.016"))}</button></div><!--[-->`);
				ssrRenderList(provider.value.sync.slice(0, 5), (run) => {
					_push(`<p data-v-04c42e09>${ssrInterpolate(run.created)} · ${ssrInterpolate(run.action)} · ${ssrInterpolate(run.outcome)}</p>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			if (!tabs.value.length) _push(`<p role="alert" data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.017"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-04c42e09>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status" data-v-04c42e09>${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (catalogPermission.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "products" ? null : { display: "none" })}" data-v-04c42e09><div class="section-heading" data-v-04c42e09><h2 data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.003"))}</h2><button type="button" data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.018"))}</button></div>`);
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
				_push(`<div class="button-row" data-v-04c42e09><!--[-->`);
				ssrRenderList(products.value, (item) => {
					_push(`<button type="button" data-v-04c42e09>${ssrInterpolate(item.sku)} · ${ssrInterpolate(item.stock)} ${ssrInterpolate(_ctx.$t("adminMarket.019"))} · ${ssrInterpolate(unref(money)(item.price))}</button>`);
				});
				_push(`<!--]--></div><form class="grid gap-4 sm:grid-cols-2" data-v-04c42e09><label data-v-04c42e09>SKU<input${ssrRenderAttr("value", product.sku)} pattern="[A-Z0-9][A-Z0-9_-]{1,39}" required data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.020"))}<input${ssrRenderAttr("value", product.name)} required maxlength="120" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("assetManager.006"))}<input${ssrRenderAttr("value", product.game)} required maxlength="120" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-04c42e09><!--[-->`);
				ssrRenderList(unref(productCategories), (label, key) => {
					_push(`<option${ssrRenderAttr("value", key)} data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(product.category) ? ssrLooseContain(product.category, key) : ssrLooseEqual(product.category, key)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t(label))}</option>`);
				});
				_push(`<!--]--></select></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.region"))}<input${ssrRenderAttr("value", product.region)} required maxlength="120" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.platform"))}<input${ssrRenderAttr("value", product.platform)} required maxlength="120" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.021"))}<textarea required maxlength="2000" data-v-04c42e09>${ssrInterpolate(product.description)}</textarea></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.022"))}<textarea required maxlength="1000" data-v-04c42e09>${ssrInterpolate(product.warranty)}</textarea></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.023"))}<input${ssrRenderAttr("value", product.resale_record)} required maxlength="500" data-v-04c42e09></label><label class="inline-choice" data-v-04c42e09><input${ssrRenderDynamicModel("checkbox", markupMode.value, void 0)} type="checkbox" data-v-04c42e09> คำนวณราคาด้วย Markup</label>`);
				if (markupMode.value) _push(`<label data-v-04c42e09>Markup (%)<input${ssrRenderAttr("value", markup.value)} type="number" min="0" max="1000" step="0.01" required data-v-04c42e09></label>`);
				else _push(`<label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.024"))}<input${ssrRenderAttr("value", product.price)} type="number" min="1" max="10000000" required data-v-04c42e09></label>`);
				_push(`<label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.025"))}<input${ssrRenderAttr("value", product.cost)} type="number" min="0" max="10000000" required data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.status"))}<select data-v-04c42e09><option value="draft" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "draft") : ssrLooseEqual(product.state, "draft")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.026"))}</option>`);
				if (fixture.value) _push(`<option value="published" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "published") : ssrLooseEqual(product.state, "published")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminCenter.status.published"))}</option>`);
				else _push(`<!---->`);
				_push(`<option value="archived" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(product.state) ? ssrLooseContain(product.state, "archived") : ssrLooseEqual(product.state, "archived")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.027"))}</option></select></label><label class="inline-choice" data-v-04c42e09><input${ssrRenderDynamicModel("checkbox", product.featured, void 0)} type="checkbox" data-v-04c42e09> ${ssrInterpolate(_ctx.$t("adminMarket.028"))}</label><label class="inline-choice" data-v-04c42e09><input${ssrRenderDynamicModel("checkbox", product.publication_verified, void 0)} type="checkbox" data-v-04c42e09> ${ssrInterpolate(_ctx.$t("adminMarket.029"))}</label><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.030"))}</button></form>`);
				if (selected.value) _push(`<form class="space-y-3" data-v-04c42e09><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.031"))} #${ssrInterpolate(selected.value)} ${ssrInterpolate(_ctx.$t("adminMarket.032"))}<textarea rows="4" required maxlength="8100" autocomplete="off" data-v-04c42e09>${ssrInterpolate(codes.value)}</textarea></label><button type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.033"))}</button></form>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (contentPermission.value) {
				_push(`<section class="surface space-y-4" style="${ssrRenderStyle(adminTab.value === "content" ? null : { display: "none" })}" data-v-04c42e09><div class="section-heading" data-v-04c42e09><h2 data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.034"))}</h2><button type="button" data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.035"))}</button></div>`);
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
				_push(`<div class="button-row" data-v-04c42e09><!--[-->`);
				ssrRenderList(articles.value, (item) => {
					_push(`<button type="button" data-v-04c42e09>${ssrInterpolate(item.title)} · ${ssrInterpolate(item.state)}</button>`);
				});
				_push(`<!--]--></div><form class="grid gap-4 sm:grid-cols-2" data-v-04c42e09><label data-v-04c42e09>Slug<input${ssrRenderAttr("value", article.slug)} pattern="[a-z0-9][a-z0-9-]{1,79}" required data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.036"))}<input${ssrRenderAttr("value", article.title)} maxlength="160" required data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-04c42e09><!--[-->`);
				ssrRenderList(categories, (label, key) => {
					_push(`<option${ssrRenderAttr("value", key)} data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(article.category) ? ssrLooseContain(article.category, key) : ssrLooseEqual(article.category, key)) ? " selected" : ""}>${ssrInterpolate(label)}</option>`);
				});
				_push(`<!--]--></select></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("assetManager.006"))}<input${ssrRenderAttr("value", article.game)} maxlength="120"${ssrIncludeBooleanAttr(["skin", "event"].includes(article.category)) ? " required" : ""} data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.region"))}<input${ssrRenderAttr("value", article.region)} maxlength="80" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.037"))}<input${ssrRenderAttr("value", article.source_url)} type="url"${ssrIncludeBooleanAttr(article.verified) ? " required" : ""} data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.038"))}<textarea maxlength="500" required data-v-04c42e09>${ssrInterpolate(article.summary)}</textarea></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.039"))}<textarea rows="5" maxlength="12000" required data-v-04c42e09>${ssrInterpolate(article.body)}</textarea></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.040"))}<input${ssrRenderAttr("value", article.starts_at)} type="datetime-local" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.041"))}<input${ssrRenderAttr("value", article.ends_at)} type="datetime-local" data-v-04c42e09></label><label data-v-04c42e09>${ssrInterpolate(_ctx.$t("ui.status"))}<select data-v-04c42e09><option value="draft" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "draft") : ssrLooseEqual(article.state, "draft")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.026"))}</option>`);
				if (fixture.value) _push(`<option value="scheduled" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "scheduled") : ssrLooseEqual(article.state, "scheduled")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.042"))}</option>`);
				else _push(`<!---->`);
				if (fixture.value) _push(`<option value="published" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "published") : ssrLooseEqual(article.state, "published")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.043"))}</option>`);
				else _push(`<!---->`);
				_push(`<option value="archived" data-v-04c42e09${ssrIncludeBooleanAttr(Array.isArray(article.state) ? ssrLooseContain(article.state, "archived") : ssrLooseEqual(article.state, "archived")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("adminMarket.027"))}</option></select></label>`);
				if (article.state === "scheduled") _push(`<label data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.044"))}<input${ssrRenderAttr("value", article.publish_at)} type="datetime-local" required data-v-04c42e09></label>`);
				else _push(`<!---->`);
				_push(`<label class="inline-choice" data-v-04c42e09><input${ssrRenderDynamicModel("checkbox", article.publication_verified, void 0)} type="checkbox" data-v-04c42e09> ${ssrInterpolate(_ctx.$t("adminMarket.045"))}</label><label class="inline-choice" data-v-04c42e09><input${ssrRenderDynamicModel("checkbox", article.verified, void 0)} type="checkbox" data-v-04c42e09> ${ssrInterpolate(_ctx.$t("adminMarket.046"))}</label><div class="button-row" data-v-04c42e09><button type="button"${ssrRenderAttr("aria-pressed", preview.value)} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.047"))}</button><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-04c42e09>${ssrInterpolate(_ctx.$t("adminMarket.048"))}</button></div></form>`);
				if (preview.value) _push(`<article class="surface" data-v-04c42e09><h2 data-v-04c42e09>${ssrInterpolate(article.title)}</h2><p data-v-04c42e09>${ssrInterpolate(article.summary)}</p><p class="prose-text" data-v-04c42e09>${ssrInterpolate(article.body)}</p></article>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (contentPermission.value) {
				_push(`<div data-admin-panel="seo" style="${ssrRenderStyle(adminTab.value === "seo" ? null : { display: "none" })}" data-v-04c42e09>`);
				_push(ssrRenderComponent(SeoCenter_default, null, null, _parent));
				_push(`</div>`);
			} else _push(`<!---->`);
			if (catalogPermission.value && selected.value && adminTab.value === "products") _push(ssrRenderComponent(InventoryManager_default, { "product-id": selected.value }, null, _parent));
			else _push(`<!---->`);
			if (catalogPermission.value && adminTab.value === "assets") _push(ssrRenderComponent(AssetManager_default, { "asset-id": Number(unref(route).query.record) || 0 }, null, _parent));
			else _push(`<!---->`);
			if (contentPermission.value && adminTab.value === "content") _push(ssrRenderComponent(GameContentCenter_default, null, null, _parent));
			else _push(`<!---->`);
			if (contentPermission.value && adminTab.value === "content") _push(ssrRenderComponent(GameContentDetails_default, { slug: article.slug }, null, _parent));
			else _push(`<!---->`);
			_push(`</div>`);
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
var AdminMarket_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminMarket_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-04c42e09"]]);
export { AdminMarket_default as default };
