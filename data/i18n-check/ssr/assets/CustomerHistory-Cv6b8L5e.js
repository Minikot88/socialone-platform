import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money, v as useI18n } from "../entry-server.js";
import { Download } from "lucide-vue-next";
import { n as thaiDate } from "./market-BGX387dg.js";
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
		const title = computed(() => props.category === "orders" ? "history" : props.category);
		const { t, te } = useI18n();
		const session = useSession();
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
		const busy = ref(false);
		const error = ref("");
		const statuses = {
			orders: [
				"pending",
				"processing",
				"completed",
				"success",
				"cancelled",
				"canceled",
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
			wallet: ["posted"]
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
		const label = (value) => {
			const key = "customer." + value.replaceAll("-", "_");
			return te(key) || te(key, "th") ? t(key) : value;
		};
		const endpoint = "customer/history/" + props.category;
		function query(filters, number) {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
			if (number !== void 0) params.set("page", String(number));
			return params.toString();
		}
		async function load(filters = applied.value, number = page.value) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			try {
				const result = await api(endpoint + "?" + query(filters, number));
				rows.value = result.items;
				more.value = result.more;
				page.value = number;
				applied.value = { ...filters };
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => load());
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(t)("customer." + title.value))}`);
			if (__props.only) _push(`<!--[--> · ${ssrInterpolate(label(__props.only))}<!--]-->`);
			else _push(`<!---->`);
			_push(`</h1></div>`);
			if (__props.category === "wallet") {
				_push(`<section class="surface section-heading"><div><h2>TEST WALLET</h2><strong class="customer-balance">${ssrInterpolate(unref(money)(unref(session).account?.balance ?? 0))}</strong></div>`);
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
			_push(`<form class="surface customer-filters"><label>${ssrInterpolate(unref(t)("customer.search"))}<input${ssrRenderAttr("value", fields.value.q)} type="search" maxlength="120"></label>`);
			if (!__props.only && kinds[__props.category].length) {
				_push(`<label>${ssrInterpolate(unref(t)("customer.type"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(fields.value.kind) ? ssrLooseContain(fields.value.kind, "") : ssrLooseEqual(fields.value.kind, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("customer.all"))}</option><!--[-->`);
				ssrRenderList(kinds[__props.category], (kind) => {
					_push(`<option${ssrRenderAttr("value", kind)}${ssrIncludeBooleanAttr(Array.isArray(fields.value.kind) ? ssrLooseContain(fields.value.kind, kind) : ssrLooseEqual(fields.value.kind, kind)) ? " selected" : ""}>${ssrInterpolate(label(kind))}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			if (__props.category !== "wallet") {
				_push(`<label>${ssrInterpolate(unref(t)("customer.status"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(fields.value.status) ? ssrLooseContain(fields.value.status, "") : ssrLooseEqual(fields.value.status, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("customer.all"))}</option><!--[-->`);
				ssrRenderList(statuses[__props.category], (status) => {
					_push(`<option${ssrRenderAttr("value", status)}${ssrIncludeBooleanAttr(Array.isArray(fields.value.status) ? ssrLooseContain(fields.value.status, status) : ssrLooseEqual(fields.value.status, status)) ? " selected" : ""}>${ssrInterpolate(label(status))}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			_push(`<label>${ssrInterpolate(unref(t)("customer.start"))}<input${ssrRenderAttr("value", fields.value.start)} type="date"${ssrRenderAttr("max", fields.value.end || void 0)}></label><label>${ssrInterpolate(unref(t)("customer.end"))}<input${ssrRenderAttr("value", fields.value.end)} type="date"${ssrRenderAttr("min", fields.value.start || void 0)}></label><div class="button-row customer-filter-actions"><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.filter"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.clear"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>`);
			_push(ssrRenderComponent(unref(Download), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(t)("customer.csv"))}</button></div></form>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (busy.value) _push(`<p role="status">${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else if (!rows.value.length && !error.value) _push(`<p class="surface" role="status">${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(rows.value, (item) => {
				_push(`<article class="surface customer-transaction"><div><h2>${ssrInterpolate(item.name || label(item.kind))}</h2><p class="customer-reference">#${ssrInterpolate(item.reference)} · ${ssrInterpolate(unref(thaiDate)(item.created))}</p></div><div><strong>${ssrInterpolate(unref(money)(item.amount))}</strong><p class="customer-status">${ssrInterpolate(label(item.status))}</p></div>`);
				if (__props.category === "orders") _push(ssrRenderComponent(_component_LocaleLink, { to: "/history/" + item.kind + "/" + item.reference }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.details"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.details")), 1)];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				if (item.kind.startsWith("test_deposit")) _push(ssrRenderComponent(_component_LocaleLink, { to: "/deposit" }, {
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
			if (page.value > 1 || more.value) _push(`<nav class="button-row"${ssrRenderAttr("aria-label", unref(t)("customer." + title.value))}><button${ssrIncludeBooleanAttr(busy.value || page.value === 1) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.previous"))}</button><span>${ssrInterpolate(unref(t)("customer.resultsPage", { number: page.value }))}</span><button${ssrIncludeBooleanAttr(busy.value || !more.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.next"))}</button></nav>`);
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
var CustomerHistory_default = CustomerHistory_vue_vue_type_script_setup_true_lang_default;
export { CustomerHistory_default as default };
