import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, onMounted, openBlock, ref, renderList, resolveComponent, toDisplayString, unref, useSSRContext, vModelSelect, vModelText, withCtx, withDirectives, withModifiers } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { G as _plugin_vue_export_helper_default, X as requestError, Y as money, at as useI18n, j as useSession, q as api } from "../entry-server.js";
import { t as ResponsiveFilters_default } from "./ResponsiveFilters-jWvAcWeI.js";
import { Download } from "lucide-vue-next";
// src/pages/CustomerHistory.vue?vue&type=script&setup=true&lang.ts
var CustomerHistory_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerHistory",
	__ssrInlineRender: true,
	props: {
		category: {},
		only: {}
	},
	setup(__props) {
		const props = __props;
		const title = computed(() => props.only === "game" ? "ui.topupHistory" : props.only === "social" ? "ui.socialHistory" : "customer." + (props.category === "orders" ? "history" : props.category));
		const { t, te, locale } = useI18n();
		const session = useSession();
		const testEnvironment = ref(false);
		const defaults = () => ({
			q: "",
			kind: props.only ?? "",
			status: "",
			start: "",
			end: ""
		});
		const fields = ref(defaults());
		const applied = ref(defaults());
		const page = ref(1);
		const rows = ref([]);
		const more = ref(false);
		const loaded = ref(false);
		const loading = ref(false);
		const exporting = ref(false);
		const busy = computed(() => loading.value || exporting.value);
		const error = ref("");
		const exportError = ref("");
		const failedRead = ref();
		const orderStatuses = {
			game: [
				"pending",
				"success",
				"canceled"
			],
			social: [
				"pending",
				"processing",
				"completed",
				"cancelled",
				"refunded"
			],
			shop: ["delivered", "refunded"]
		};
		const statuses = {
			orders: [
				"pending",
				"processing",
				"completed,success",
				"cancelled,canceled",
				"delivered",
				"refunded"
			],
			payments: [
				"creating",
				"pending",
				"paid",
				"failed",
				"expired",
				"review",
				"refunded"
			],
			refunds: ["pending", "refunded"],
			wallet: []
		};
		const kinds = {
			orders: [
				"game",
				"social",
				"shop"
			],
			payments: [
				"demo-wallet",
				"demo-transfer",
				"demo_topup",
				"test_deposit",
				"order",
				"game_order",
				"shop_order"
			],
			refunds: [
				"refund",
				"game_refund",
				"shop_refund",
				"test_deposit_refund"
			],
			wallet: []
		};
		const isTestKind = (kind) => /^(?:demo|test)(?:[-_]|$)/i.test(kind);
		const visibleKinds = computed(() => testEnvironment.value ? kinds[props.category] : kinds[props.category].filter((kind) => !isTestKind(kind)));
		const visibleRows = computed(() => testEnvironment.value ? rows.value : rows.value.filter((item) => !isTestKind(item.kind)));
		function inIsolatedFixtureEnvironment() {
			return globalThis.location?.hostname === "127.0.0.1" && globalThis.location?.port === "18015" && document.documentElement.dataset.fixtures === "true";
		}
		const label = (value) => {
			const key = "customer." + value.replaceAll("-", "_");
			return te(key) || te(key, "th") ? t(key) : value;
		};
		const statusLabel = (value) => label(value.split(",")[0] ?? value);
		const visibleStatuses = computed(() => props.category === "orders" ? orderStatuses[fields.value.kind] ?? statuses.orders : statuses[props.category]);
		function changeKind() {
			const current = fields.value.status;
			if (!current || visibleStatuses.value.includes(current)) return;
			const selected = current.split(",");
			fields.value.status = visibleStatuses.value.find((status) => status.split(",").some((value) => selected.includes(value))) ?? "";
		}
		function filterDate(value) {
			return (/* @__PURE__ */ new Date(`${value}T00:00:00Z`)).toLocaleDateString(locale.value, {
				dateStyle: "medium",
				timeZone: "UTC"
			});
		}
		function historyDate(value) {
			return new Date(value).toLocaleString(locale.value, {
				dateStyle: "medium",
				timeStyle: "short",
				timeZone: "Asia/Bangkok"
			});
		}
		const summary = computed(() => {
			const { q, kind, status, start, end } = applied.value;
			return [
				{
					key: "search",
					value: q
				},
				{
					key: "type",
					value: kind && !props.only ? label(kind) : ""
				},
				{
					key: "status",
					value: status ? statusLabel(status) : ""
				},
				{
					key: "start",
					value: start ? filterDate(start) : ""
				},
				{
					key: "end",
					value: end ? filterDate(end) : ""
				}
			].filter((item) => item.value);
		});
		const endpoint = "customer/history/" + props.category;
		function query(filters, number) {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
			if (number !== void 0) params.set("page", String(number));
			return params.toString();
		}
		async function load(filters = applied.value, number = page.value) {
			if (props.category === "wallet" && !inIsolatedFixtureEnvironment()) return;
			if (busy.value) return;
			const requested = {
				...filters,
				q: filters.q.trim()
			};
			loading.value = true;
			error.value = "";
			exportError.value = "";
			failedRead.value = void 0;
			try {
				const result = await api(endpoint + "?" + query(requested, number));
				testEnvironment.value = inIsolatedFixtureEnvironment();
				rows.value = props.category === "wallet" && !testEnvironment.value ? [] : result.items;
				more.value = result.more;
				page.value = number;
				applied.value = requested;
				loaded.value = true;
			} catch (failure) {
				error.value = failure.message;
				failedRead.value = {
					filters: requested,
					page: number
				};
			} finally {
				loading.value = false;
			}
		}
		function clearFilters() {
			fields.value = defaults();
			load(fields.value, 1);
		}
		async function download() {
			if (["payments", "refunds"].includes(props.category) && !testEnvironment.value) return;
			if (busy.value || !loaded.value) return;
			exporting.value = true;
			exportError.value = "";
			try {
				const response = await fetch("/api/v1/" + endpoint + "/statement?" + query(applied.value), {
					credentials: "same-origin",
					redirect: "error",
					signal: AbortSignal.timeout(15e3)
				});
				if (!response.ok) {
					const data = await response.json().catch(() => ({}));
					exportError.value = await requestError(response.status, typeof data.error === "string" ? data.error : void 0) || t("common.loadError");
					return;
				}
				const address = URL.createObjectURL(await response.blob());
				const link = document.createElement("a");
				link.href = address;
				link.download = "socialone-" + props.category + ".csv";
				link.click();
				window.setTimeout(() => URL.revokeObjectURL(address), 1e3);
			} catch {
				exportError.value = await requestError() || t("common.loadError");
			} finally {
				exporting.value = false;
			}
		}
		onMounted(() => {
			testEnvironment.value = inIsolatedFixtureEnvironment();
			if (props.category !== "wallet" || testEnvironment.value) load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading customer-history-heading" data-v-de7ad84e><h1 data-v-de7ad84e>${ssrInterpolate(unref(t)(title.value))}</h1>`);
			if (__props.category === "wallet" && testEnvironment.value) _push(`<p data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.testOnly"))}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (__props.category === "wallet" && !testEnvironment.value) _push(`<section class="surface" role="status" data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.depositUnavailable"))}</section>`);
			else _push(`<!---->`);
			if (__props.category === "wallet" && testEnvironment.value) {
				_push(`<section class="surface section-heading customer-wallet-summary" data-v-de7ad84e><div data-v-de7ad84e><h2 data-v-de7ad84e>TEST WALLET</h2><strong class="customer-balance" data-v-de7ad84e>${ssrInterpolate(unref(money)(unref(session).account?.balance ?? 0))}</strong></div>`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "primary",
					to: "/deposit"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.deposit"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.deposit")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else _push(`<!---->`);
			if (__props.category !== "wallet" || testEnvironment.value) _push(ssrRenderComponent(ResponsiveFilters_default, { title: unref(t)("customer.filter") }, {
				default: withCtx(({ close }, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<form class="surface customer-filters customer-history-filters" data-v-de7ad84e${_scopeId}><label data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.search"))}<input${ssrRenderAttr("value", fields.value.q)} type="search" maxlength="120"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}></label>`);
						if (!__props.only && visibleKinds.value.length) {
							_push(`<label data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.type"))}<select${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}><option value="" data-v-de7ad84e${ssrIncludeBooleanAttr(Array.isArray(fields.value.kind) ? ssrLooseContain(fields.value.kind, "") : ssrLooseEqual(fields.value.kind, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("customer.all"))}</option><!--[-->`);
							ssrRenderList(visibleKinds.value, (kind) => {
								_push(`<option${ssrRenderAttr("value", kind)} data-v-de7ad84e${ssrIncludeBooleanAttr(Array.isArray(fields.value.kind) ? ssrLooseContain(fields.value.kind, kind) : ssrLooseEqual(fields.value.kind, kind)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(label(kind))}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (visibleStatuses.value.length) {
							_push(`<label data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.status"))}<select${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}><option value="" data-v-de7ad84e${ssrIncludeBooleanAttr(Array.isArray(fields.value.status) ? ssrLooseContain(fields.value.status, "") : ssrLooseEqual(fields.value.status, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("customer.all"))}</option><!--[-->`);
							ssrRenderList(visibleStatuses.value, (status) => {
								_push(`<option${ssrRenderAttr("value", status)} data-v-de7ad84e${ssrIncludeBooleanAttr(Array.isArray(fields.value.status) ? ssrLooseContain(fields.value.status, status) : ssrLooseEqual(fields.value.status, status)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(statusLabel(status))}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						_push(`<label data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.start"))}<input${ssrRenderAttr("value", fields.value.start)} type="date"${ssrRenderAttr("max", fields.value.end || void 0)}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}></label><label data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.end"))}<input${ssrRenderAttr("value", fields.value.end)} type="date"${ssrRenderAttr("min", fields.value.start || void 0)}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}></label><div class="button-row customer-filter-actions" data-v-de7ad84e${_scopeId}><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.filter"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}>${ssrInterpolate(unref(t)("customer.clear"))}</button>`);
						if (testEnvironment.value || !["payments", "refunds"].includes(__props.category)) {
							_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !loaded.value) ? " disabled" : ""} data-v-de7ad84e${_scopeId}>`);
							_push(ssrRenderComponent(unref(Download), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(unref(t)("customer.csv"))}</button>`);
						} else _push(`<!---->`);
						_push(`</div></form>`);
					} else return [createVNode("form", {
						class: "surface customer-filters customer-history-filters",
						onSubmit: withModifiers(($event) => {
							load(fields.value, 1);
							close();
						}, ["prevent"])
					}, [
						createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("customer.search")), 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => fields.value.q = $event,
							type: "search",
							maxlength: "120",
							disabled: busy.value
						}, null, 8, ["onUpdate:modelValue", "disabled"]), [[vModelText, fields.value.q]])]),
						!__props.only && visibleKinds.value.length ? (openBlock(), createBlock("label", { key: 0 }, [createTextVNode(toDisplayString(unref(t)("customer.type")), 1), withDirectives(createVNode("select", {
							"onUpdate:modelValue": ($event) => fields.value.kind = $event,
							disabled: busy.value,
							onChange: changeKind
						}, [createVNode("option", { value: "" }, toDisplayString(unref(t)("customer.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(visibleKinds.value, (kind) => {
							return openBlock(), createBlock("option", {
								key: kind,
								value: kind
							}, toDisplayString(label(kind)), 9, ["value"]);
						}), 128))], 40, ["onUpdate:modelValue", "disabled"]), [[vModelSelect, fields.value.kind]])])) : createCommentVNode("", true),
						visibleStatuses.value.length ? (openBlock(), createBlock("label", { key: 1 }, [createTextVNode(toDisplayString(unref(t)("customer.status")), 1), withDirectives(createVNode("select", {
							"onUpdate:modelValue": ($event) => fields.value.status = $event,
							disabled: busy.value
						}, [createVNode("option", { value: "" }, toDisplayString(unref(t)("customer.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(visibleStatuses.value, (status) => {
							return openBlock(), createBlock("option", {
								key: status,
								value: status
							}, toDisplayString(statusLabel(status)), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue", "disabled"]), [[vModelSelect, fields.value.status]])])) : createCommentVNode("", true),
						createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("customer.start")), 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => fields.value.start = $event,
							type: "date",
							max: fields.value.end || void 0,
							disabled: busy.value
						}, null, 8, [
							"onUpdate:modelValue",
							"max",
							"disabled"
						]), [[vModelText, fields.value.start]])]),
						createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("customer.end")), 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => fields.value.end = $event,
							type: "date",
							min: fields.value.start || void 0,
							disabled: busy.value
						}, null, 8, [
							"onUpdate:modelValue",
							"min",
							"disabled"
						]), [[vModelText, fields.value.end]])]),
						createVNode("div", { class: "button-row customer-filter-actions" }, [
							createVNode("button", {
								class: "primary",
								disabled: busy.value
							}, toDisplayString(unref(t)("customer.filter")), 9, ["disabled"]),
							createVNode("button", {
								type: "button",
								disabled: busy.value,
								onClick: ($event) => {
									clearFilters();
									close();
								}
							}, toDisplayString(unref(t)("customer.clear")), 9, ["disabled", "onClick"]),
							testEnvironment.value || !["payments", "refunds"].includes(__props.category) ? (openBlock(), createBlock("button", {
								key: 0,
								type: "button",
								disabled: busy.value || !loaded.value,
								onClick: download
							}, [createVNode(unref(Download), {
								size: 16,
								"aria-hidden": "true"
							}), createTextVNode(" " + toDisplayString(unref(t)("customer.csv")), 1)], 8, ["disabled"])) : createCommentVNode("", true)
						])
					], 40, ["onSubmit"])];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-de7ad84e>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (exportError.value) _push(`<p role="alert" data-v-de7ad84e>${ssrInterpolate(exportError.value)}</p>`);
			else _push(`<!---->`);
			if (failedRead.value) _push(`<div class="button-row" data-v-de7ad84e><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.retry"))}</button></div>`);
			else _push(`<!---->`);
			if (summary.value.length) {
				_push(`<ul class="customer-filter-summary"${ssrRenderAttr("aria-label", unref(t)("customer.filter"))} data-v-de7ad84e><!--[-->`);
				ssrRenderList(summary.value, (item) => {
					_push(`<li data-v-de7ad84e>${ssrInterpolate(unref(t)("customer." + item.key))} · ${ssrInterpolate(item.value)}</li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<!---->`);
			if (busy.value && (__props.category !== "wallet" || testEnvironment.value)) _push(`<p role="status" data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else if (loaded.value && !visibleRows.value.length && !failedRead.value && (__props.category !== "wallet" || testEnvironment.value)) {
				_push(`<div class="surface customer-history-empty" data-v-de7ad84e><p role="status" data-v-de7ad84e>${ssrInterpolate(unref(t)(summary.value.length ? "ui.noResults" : "customer.empty"))}</p>`);
				if (summary.value.length) _push(`<button type="button" data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.clear"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(visibleRows.value, (item) => {
				_push(`<article class="surface customer-transaction customer-history-row" data-v-de7ad84e><div data-v-de7ad84e><h2 data-v-de7ad84e>${ssrInterpolate(item.name || label(item.kind))}</h2><p class="customer-reference" data-v-de7ad84e>#${ssrInterpolate(item.reference)} · ${ssrInterpolate(historyDate(item.created))}</p></div><div data-v-de7ad84e><strong data-v-de7ad84e>${ssrInterpolate(unref(money)(item.amount))}</strong><p class="customer-status" data-v-de7ad84e>${ssrInterpolate(label(item.status))}</p></div>`);
				if (__props.category === "orders") _push(ssrRenderComponent(_component_LocaleLink, { to: "/history/" + item.kind + "/" + item.reference }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.details"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.details")), 1)];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				if (testEnvironment.value && item.kind.startsWith("test_deposit")) _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/deposit",
					query: { reference: item.reference }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.details"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.details")), 1)];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]-->`);
			if ((__props.category !== "wallet" || testEnvironment.value) && (page.value > 1 || more.value)) _push(`<nav class="button-row"${ssrRenderAttr("aria-label", unref(t)(title.value))} data-v-de7ad84e><button${ssrIncludeBooleanAttr(busy.value || page.value === 1) ? " disabled" : ""} data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.previous"))}</button><span data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.resultsPage", { number: page.value }))}</span><button${ssrIncludeBooleanAttr(busy.value || !more.value) ? " disabled" : ""} data-v-de7ad84e>${ssrInterpolate(unref(t)("customer.next"))}</button></nav>`);
			else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerHistory.vue
var _sfc_setup = CustomerHistory_vue_vue_type_script_setup_true_lang_default.setup;
CustomerHistory_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerHistory.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerHistory_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerHistory_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-de7ad84e"]]);
export { CustomerHistory_default as default };
