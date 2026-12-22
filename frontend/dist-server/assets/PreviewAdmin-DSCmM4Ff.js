import { computed, defineComponent, mergeProps, onDeactivated, reactive, ref, unref, useSSRContext, watch } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderStyle } from "vue/server-renderer";
import { Activity, ArrowDownToLine, BarChart3, ClipboardList, Coins, Database, Layers, Plus, UsersRound } from "lucide-vue-next";
import { c as adminPageNotes, l as adminSections, s as adminDemoRows } from "./PreviewExperience-DLKbFoiJ.js";
import { t as usePreviewCopy } from "./preview-i18n-DsUbOcLE.js";
import { t as usePreviewPortalCopy } from "./preview-portal-copy-DMESn7pm.js";
import { t as usePreviewModuleCopy } from "./preview-module-copy-CK_9F0RT.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/preview/PreviewAdmin.vue?vue&type=script&setup=true&lang.ts
var pageSize = 5;
var PreviewAdmin_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewAdmin",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const { copy, sectionLabel, pageLabel: localizedPage } = usePreviewCopy();
		const { adminChart, chartAxisLabels } = usePreviewModuleCopy();
		const { locale, portalCopy, statusCopy, timeCopy, t } = usePreviewPortalCopy();
		const number = computed(() => new Intl.NumberFormat(locale.value));
		const currency = computed(() => new Intl.NumberFormat(locale.value, {
			style: "currency",
			currency: "THB",
			maximumFractionDigits: 0
		}));
		const pageId = computed(() => adminSections[0].pages.some((item) => item.id === props.page) ? props.page : "overview");
		const pageLabel = computed(() => localizedPage("admin", pageId.value, adminSections[0].pages.find((item) => item.id === pageId.value)?.label ?? "ภาพรวมและ KPI"));
		const pageRows = reactive({});
		const rows = computed(() => pageRows[pageId.value] ?? []);
		const search = ref("");
		const statusFilter = ref("");
		const dialog = ref();
		const chartPeriod = ref("week");
		const dialogMode = ref("edit");
		const editId = ref(null);
		const activeRow = computed(() => rows.value.find((row) => row.id === editId.value));
		const tablePage = ref(1);
		const message = ref("");
		const form = ref({
			name: "",
			detail: "",
			amount: "",
			status: "ฉบับร่าง"
		});
		const statuses = computed(() => ["", ...new Set(rows.value.map((row) => row.status))]);
		const editableStatuses = computed(() => [.../* @__PURE__ */ new Set([
			"ฉบับร่าง",
			"รอตรวจสอบ",
			"เปิดใช้งาน",
			"ปิดใช้งาน",
			activeRow.value?.status || "ฉบับร่าง"
		])]);
		const statusLabel = (status) => status ? status === "ตัวอย่าง" ? copy("sample") : statusCopy(status) : copy("all");
		const visibleRows = computed(() => rows.value.filter((row) => {
			const term = search.value.trim().toLocaleLowerCase(locale.value);
			return (!statusFilter.value || row.status === statusFilter.value) && (!term || [
				row.id,
				row.name,
				row.detail,
				statusLabel(row.status)
			].join(" ").toLocaleLowerCase(locale.value).includes(term));
		}));
		const tablePages = computed(() => Math.max(1, Math.ceil(visibleRows.value.length / pageSize)));
		const pagedRows = computed(() => visibleRows.value.slice((tablePage.value - 1) * pageSize, tablePage.value * pageSize));
		const overview = computed(() => pageId.value === "overview");
		const chartValues = computed(() => chartPeriod.value === "week" ? [
			38,
			51,
			46,
			68,
			58,
			78,
			63
		] : [
			40,
			49,
			57,
			66,
			59,
			72,
			83
		]);
		const chartLabels = computed(() => chartAxisLabels(chartPeriod.value));
		const financialMetrics = computed(() => [
			{
				label: t("financeReport.metrics.testRevenue"),
				value: currency.value.format(28450)
			},
			{
				label: t("financeReport.metrics.estimatedTestCost"),
				value: currency.value.format(16900)
			},
			{
				label: t("financeReport.metrics.estimatedTestGrossProfit"),
				value: currency.value.format(11550)
			},
			{
				label: t("adminCenter.analytics.metrics.affiliateCommission"),
				value: currency.value.format(1480)
			}
		]);
		watch(pageId, (id) => {
			pageRows[id] ??= adminDemoRows[id].map((row) => ({ ...row }));
			search.value = "";
			statusFilter.value = "";
			message.value = "";
			dialog.value?.close();
		}, { immediate: true });
		watch([
			pageId,
			search,
			statusFilter
		], () => {
			tablePage.value = 1;
		});
		watch(tablePages, (count) => {
			tablePage.value = Math.min(tablePage.value, count);
		});
		watch(locale, () => {
			message.value = "";
		});
		onDeactivated(() => {
			dialog.value?.close();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "preview-admin",
				"aria-label": unref(sectionLabel)("admin", "ศูนย์จัดการ")
			}, _attrs))} data-v-803de30e><header class="preview-admin-head" data-v-803de30e>`);
			_push(ssrRenderComponent(unref(Activity), {
				size: 25,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div data-v-803de30e><p class="preview-admin-eyebrow" data-v-803de30e>${ssrInterpolate(unref(sectionLabel)("admin", "ศูนย์จัดการ"))}</p><h1 data-v-803de30e>${ssrInterpolate(pageLabel.value)}</h1></div><span class="preview-admin-badge" data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))}</span></header><div class="preview-admin-layout" data-v-803de30e><section class="preview-admin-content"${ssrRenderAttr("aria-labelledby", `preview-admin-title-${pageId.value}`)} data-v-803de30e><div class="preview-admin-title-row" data-v-803de30e><div data-v-803de30e><h2${ssrRenderAttr("id", `preview-admin-title-${pageId.value}`)} data-v-803de30e>${ssrInterpolate(overview.value ? unref(adminChart).overview : pageLabel.value)}</h2><p data-v-803de30e>${ssrInterpolate(number.value.format(rows.value.length))} · ${ssrInterpolate(unref(copy)("sample"))}</p></div><button class="preview-admin-primary" type="button" data-v-803de30e>`);
			_push(ssrRenderComponent(unref(Plus), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(portalCopy)("addRecord"))}</button></div>`);
			if (overview.value) {
				_push(`<div class="preview-admin-kpis"${ssrRenderAttr("aria-label", unref(adminChart).overview)} data-v-803de30e><article data-v-803de30e>`);
				_push(ssrRenderComponent(unref(BarChart3), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.metrics.sales"))}</span><strong data-v-803de30e>${ssrInterpolate(currency.value.format(28450))}</strong><small data-v-803de30e>${ssrInterpolate(number.value.format(126))} ${ssrInterpolate(unref(t)("adminCenter.itemCount"))}</small></article><article data-v-803de30e>`);
				_push(ssrRenderComponent(unref(ClipboardList), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-803de30e>${ssrInterpolate(unref(copy)("pending"))}</span><strong data-v-803de30e>${ssrInterpolate(number.value.format(8))}</strong><small data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))}</small></article><article data-v-803de30e>`);
				_push(ssrRenderComponent(unref(UsersRound), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.metrics.customers"))}</span><strong data-v-803de30e>${ssrInterpolate(number.value.format(326))}</strong><small data-v-803de30e>${ssrInterpolate(number.value.format(12))} · ${ssrInterpolate(unref(t)("adminCenter.metrics.support"))}</small></article><article data-v-803de30e>`);
				_push(ssrRenderComponent(unref(Layers), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.metrics.catalog"))}</span><strong data-v-803de30e>${ssrInterpolate(number.value.format(53))}</strong><small data-v-803de30e>${ssrInterpolate(unref(localizedPage)("admin", "system", "สถานะระบบ"))} · ${ssrInterpolate(unref(copy)("sample"))}</small></article></div>`);
			} else _push(`<!---->`);
			if (pageId.value === "analytics" || pageId.value === "ledger") {
				_push(`<div class="preview-admin-kpis"${ssrRenderAttr("aria-label", unref(t)("financeReport.title"))} data-v-803de30e><!--[-->`);
				ssrRenderList(financialMetrics.value, (metric) => {
					_push(`<article data-v-803de30e>`);
					_push(ssrRenderComponent(unref(Coins), {
						size: 19,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span data-v-803de30e>${ssrInterpolate(metric.label)}</span><strong data-v-803de30e>${ssrInterpolate(metric.value)}</strong><small data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))}</small></article>`);
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			if (overview.value || pageId.value === "analytics") {
				_push(`<section class="preview-admin-chart preview-admin-panel" data-v-803de30e><div class="preview-admin-panel-head" data-v-803de30e><div data-v-803de30e><h3 data-v-803de30e>${ssrInterpolate(unref(adminChart).title)}</h3><p data-v-803de30e>${ssrInterpolate(unref(adminChart).subtitle)} · ${ssrInterpolate(unref(copy)("sample"))}</p></div><div class="preview-admin-period" data-v-803de30e><button type="button"${ssrRenderAttr("aria-pressed", chartPeriod.value === "week")} data-v-803de30e>${ssrInterpolate(unref(adminChart).week)}</button><button type="button"${ssrRenderAttr("aria-pressed", chartPeriod.value === "month")} data-v-803de30e>${ssrInterpolate(unref(adminChart).month)}</button></div></div><ol class="preview-admin-bars"${ssrRenderAttr("aria-label", unref(adminChart)[chartPeriod.value])} data-v-803de30e><!--[-->`);
				ssrRenderList(chartValues.value, (value, index) => {
					_push(`<li${ssrRenderAttr("title", `${chartLabels.value[index]}: ${number.value.format(value)}`)} data-v-803de30e><span data-v-803de30e>${ssrInterpolate(number.value.format(value))}</span><i style="${ssrRenderStyle({ blockSize: value + "%" })}" aria-hidden="true" data-v-803de30e></i><small data-v-803de30e>${ssrInterpolate(chartLabels.value[index])}</small></li>`);
				});
				_push(`<!--]--></ol></section>`);
			} else _push(`<!---->`);
			if (unref(adminPageNotes)[pageId.value]) _push(`<aside class="preview-admin-note" data-v-803de30e><span aria-hidden="true" data-v-803de30e>ⓘ</span>${ssrInterpolate(pageId.value === "system" ? unref(portalCopy)("sampleSystem") : pageId.value === "analytics" ? unref(t)("adminCenter.analytics.simulatedNotice") : unref(portalCopy)("sampleMemory"))}</aside>`);
			else _push(`<!---->`);
			_push(`<section class="preview-admin-panel"${ssrRenderAttr("aria-label", pageLabel.value)} data-v-803de30e><div class="preview-admin-panel-head" data-v-803de30e><div data-v-803de30e><h3 data-v-803de30e>${ssrInterpolate(overview.value ? unref(adminChart).latest : unref(adminChart).items)}</h3><p data-v-803de30e>${ssrInterpolate(number.value.format(visibleRows.value.length))}</p></div><button type="button" class="preview-admin-export" data-v-803de30e>`);
			_push(ssrRenderComponent(unref(ArrowDownToLine), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(copy)("export"))}</button></div><form class="preview-admin-filters" data-v-803de30e><label data-v-803de30e>${ssrInterpolate(unref(copy)("search"))}<input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", unref(copy)("search"))} autocomplete="off" data-v-803de30e></label><label data-v-803de30e>${ssrInterpolate(unref(copy)("status"))}<select data-v-803de30e><!--[-->`);
			ssrRenderList(statuses.value, (status) => {
				_push(`<option${ssrRenderAttr("value", status)} data-v-803de30e${ssrIncludeBooleanAttr(Array.isArray(statusFilter.value) ? ssrLooseContain(statusFilter.value, status) : ssrLooseEqual(statusFilter.value, status)) ? " selected" : ""}>${ssrInterpolate(statusLabel(status))}</option>`);
			});
			_push(`<!--]--></select></label><button type="button" data-v-803de30e>${ssrInterpolate(unref(copy)("clear"))}</button></form><div class="preview-admin-table-wrap" data-v-803de30e><table data-v-803de30e><thead data-v-803de30e><tr data-v-803de30e><th scope="col" data-v-803de30e>${ssrInterpolate(unref(copy)("label"))}</th><th scope="col" data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.analytics.details"))}</th><th scope="col" data-v-803de30e>${ssrInterpolate(unref(copy)("amount"))}</th><th scope="col" data-v-803de30e>${ssrInterpolate(unref(copy)("status"))}</th><th scope="col" data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.field.updated"))}</th><th scope="col" data-v-803de30e><span class="preview-admin-sr" data-v-803de30e>${ssrInterpolate(unref(copy)("actions"))}</span></th></tr></thead><tbody data-v-803de30e><!--[-->`);
			ssrRenderList(pagedRows.value, (row) => {
				_push(`<tr data-v-803de30e><td data-v-803de30e><button class="preview-admin-row-name" type="button"${ssrRenderAttr("aria-label", `${unref(copy)("details")} · ${row.name}`)} data-v-803de30e><span${ssrRenderAttr("lang", /[\u0E01-\u0E5B]/u.test(row.name) ? "th" : void 0)} data-v-803de30e>${ssrInterpolate(row.name)}</span></button><small data-v-803de30e>${ssrInterpolate(row.id)}</small></td><td${ssrRenderAttr("lang", /[\u0E01-\u0E5B]/u.test(row.detail) ? "th" : void 0)} data-v-803de30e>${ssrInterpolate(row.detail)}</td><td data-v-803de30e>${ssrInterpolate(row.amount)}</td><td data-v-803de30e><span class="${ssrRenderClass([{
					"is-waiting": /รอ|ฉบับร่าง|จำกัด/.test(row.status),
					"is-off": /ปิด|ไม่ได้/.test(row.status)
				}, "preview-admin-status"])}" data-v-803de30e>${ssrInterpolate(statusLabel(row.status))}</span></td><td data-v-803de30e>${ssrInterpolate(unref(timeCopy)(row.updated))}</td><td class="preview-admin-actions" data-v-803de30e><button type="button" data-v-803de30e>${ssrInterpolate(unref(copy)("edit"))}</button><button type="button" data-v-803de30e>${ssrInterpolate(unref(portalCopy)("changeStatus"))}</button></td></tr>`);
			});
			_push(`<!--]-->`);
			if (visibleRows.value.length === 0) _push(`<tr data-v-803de30e><td colspan="6" class="preview-admin-empty" data-v-803de30e>${ssrInterpolate(unref(copy)("noResults"))}</td></tr>`);
			else _push(`<!---->`);
			_push(`</tbody></table></div><div class="preview-admin-pagination" data-v-803de30e><span data-v-803de30e>${ssrInterpolate(unref(portalCopy)("showing", {
				visible: number.value.format(pagedRows.value.length),
				total: number.value.format(visibleRows.value.length)
			}))}</span><div data-v-803de30e><button type="button"${ssrIncludeBooleanAttr(tablePage.value === 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(copy)("previous"))} data-v-803de30e>‹</button><span class="preview-admin-current-page" aria-current="page" data-v-803de30e>${ssrInterpolate(number.value.format(tablePage.value))} / ${ssrInterpolate(number.value.format(tablePages.value))}</span><button type="button"${ssrIncludeBooleanAttr(tablePage.value === tablePages.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(copy)("next"))} data-v-803de30e>›</button></div></div></section>`);
			if (message.value) _push(`<p class="preview-admin-message" role="status" data-v-803de30e>${ssrInterpolate(message.value)}</p>`);
			else _push(`<!---->`);
			if (pageId.value === "system") {
				_push(`<p class="preview-admin-footnote" data-v-803de30e>`);
				_push(ssrRenderComponent(unref(Database), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(unref(portalCopy)("sampleSystem"))}</p>`);
			} else _push(`<!---->`);
			_push(`</section></div><dialog class="preview-admin-dialog" aria-labelledby="preview-admin-dialog-title" data-v-803de30e>`);
			if (dialogMode.value === "edit") {
				_push(`<form data-v-803de30e><div class="preview-admin-dialog-head" data-v-803de30e><div data-v-803de30e><p class="preview-admin-eyebrow" data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))}</p><h2 id="preview-admin-dialog-title" data-v-803de30e>${ssrInterpolate(editId.value ? unref(portalCopy)("editRecord") : unref(portalCopy)("addRecord"))}</h2></div><button type="button"${ssrRenderAttr("aria-label", unref(copy)("close"))} data-v-803de30e>×</button></div><label data-v-803de30e>${ssrInterpolate(unref(portalCopy)("recordName"))}<input${ssrRenderAttr("value", form.value.name)} required maxlength="120" autofocus data-v-803de30e></label><label data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.analytics.details"))}<input${ssrRenderAttr("value", form.value.detail)} maxlength="180" data-v-803de30e></label><label data-v-803de30e>${ssrInterpolate(unref(copy)("amount"))}<input${ssrRenderAttr("value", form.value.amount)} maxlength="40" data-v-803de30e></label><label data-v-803de30e>${ssrInterpolate(unref(copy)("status"))}<select data-v-803de30e><!--[-->`);
				ssrRenderList(editableStatuses.value, (status) => {
					_push(`<option${ssrRenderAttr("value", status)} data-v-803de30e${ssrIncludeBooleanAttr(Array.isArray(form.value.status) ? ssrLooseContain(form.value.status, status) : ssrLooseEqual(form.value.status, status)) ? " selected" : ""}>${ssrInterpolate(unref(statusCopy)(status))}</option>`);
				});
				_push(`<!--]--></select></label><p data-v-803de30e>${ssrInterpolate(unref(portalCopy)("sampleMemory"))}</p><div class="preview-admin-dialog-actions" data-v-803de30e><button type="button" data-v-803de30e>${ssrInterpolate(unref(copy)("cancel"))}</button><button class="preview-admin-primary" type="submit" data-v-803de30e>${ssrInterpolate(unref(portalCopy)("savePreview"))}</button></div></form>`);
			} else if (activeRow.value && dialogMode.value === "detail") _push(`<section class="preview-admin-record" data-v-803de30e><div class="preview-admin-dialog-head" data-v-803de30e><div data-v-803de30e><p class="preview-admin-eyebrow" data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))} · ${ssrInterpolate(activeRow.value.id)}</p><h2 id="preview-admin-dialog-title" data-v-803de30e>${ssrInterpolate(activeRow.value.name)}</h2></div><button type="button"${ssrRenderAttr("aria-label", unref(copy)("close"))} autofocus data-v-803de30e>×</button></div><p data-v-803de30e>${ssrInterpolate(activeRow.value.detail)}</p><dl data-v-803de30e><div data-v-803de30e><dt data-v-803de30e>${ssrInterpolate(unref(copy)("status"))}</dt><dd data-v-803de30e>${ssrInterpolate(statusLabel(activeRow.value.status))}</dd></div><div data-v-803de30e><dt data-v-803de30e>${ssrInterpolate(unref(copy)("amount"))}</dt><dd data-v-803de30e>${ssrInterpolate(activeRow.value.amount || "—")}</dd></div><div data-v-803de30e><dt data-v-803de30e>${ssrInterpolate(unref(t)("adminCenter.field.updated"))}</dt><dd data-v-803de30e>${ssrInterpolate(unref(timeCopy)(activeRow.value.updated))}</dd></div></dl><div class="preview-admin-dialog-actions" data-v-803de30e><button type="button" class="preview-admin-remove" data-v-803de30e>${ssrInterpolate(unref(t)("ui.remove"))}</button><button type="button" class="preview-admin-primary" data-v-803de30e>${ssrInterpolate(unref(copy)("edit"))}</button></div></section>`);
			else if (activeRow.value) _push(`<form data-v-803de30e><div class="preview-admin-dialog-head" data-v-803de30e><div data-v-803de30e><p class="preview-admin-eyebrow" data-v-803de30e>${ssrInterpolate(unref(copy)("sample"))} · ${ssrInterpolate(activeRow.value.id)}</p><h2 id="preview-admin-dialog-title" data-v-803de30e>${ssrInterpolate(unref(t)("ui.remove"))}</h2></div></div><p data-v-803de30e>${ssrInterpolate(activeRow.value.name)} · ${ssrInterpolate(unref(portalCopy)("sampleMemory"))}</p><div class="preview-admin-dialog-actions" data-v-803de30e><button type="button" autofocus data-v-803de30e>${ssrInterpolate(unref(copy)("cancel"))}</button><button type="submit" class="preview-admin-remove" data-v-803de30e>${ssrInterpolate(unref(t)("ui.remove"))}</button></div></form>`);
			else _push(`<!---->`);
			_push(`</dialog></section>`);
		};
	}
});
// src/preview/PreviewAdmin.vue
var _sfc_setup = PreviewAdmin_vue_vue_type_script_setup_true_lang_default.setup;
PreviewAdmin_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewAdmin.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewAdmin_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewAdmin_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-803de30e"]]);
export { PreviewAdmin_default as default };
