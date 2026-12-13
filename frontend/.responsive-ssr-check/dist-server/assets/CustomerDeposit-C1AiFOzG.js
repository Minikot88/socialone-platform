import { createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent } from "vue/server-renderer";
import { A as money, F as useI18n, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as WalletDeposits_default } from "./WalletDeposits-LVsLgTYV.js";
// src/pages/CustomerDeposit.vue?vue&type=script&setup=true&lang.ts
var CustomerDeposit_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerDeposit",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const { t } = useI18n();
		const route = useRoute();
		const testEnvironment = ref(false);
		const amount = ref(100);
		const requestId = ref("");
		ref();
		ref(false);
		const busy = ref(false);
		const status = ref("");
		const error = ref("");
		onMounted(() => {
			const host = globalThis.location?.hostname;
			const port = globalThis.location?.port;
			testEnvironment.value = port === "18015" && host === "127.0.0.1" && document.documentElement.dataset.fixtures === "true";
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading" data-v-935b6eb8><h1 data-v-935b6eb8>${ssrInterpolate(unref(t)("customer.deposit"))}</h1>`);
			if (testEnvironment.value) _push(`<p data-v-935b6eb8>${ssrInterpolate(unref(t)("customer.testOnly"))}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (!testEnvironment.value) _push(`<section class="surface customer-form customer-deposit-form" role="status" data-v-935b6eb8><p data-v-935b6eb8>${ssrInterpolate(unref(t)("customer.depositUnavailable"))}</p></section>`);
			else {
				_push(`<!--[--><form class="surface customer-form customer-deposit-form" data-v-935b6eb8><div class="customer-deposit-balance" data-v-935b6eb8><span data-v-935b6eb8>TEST WALLET</span><strong data-v-935b6eb8>${ssrInterpolate(unref(money)(unref(session).account?.balance ?? 0))}</strong></div><label data-v-935b6eb8>${ssrInterpolate(unref(t)("customer.amount"))}<input${ssrRenderAttr("value", amount.value)} required type="number" min="1" max="10000" step="0.01"${ssrIncludeBooleanAttr(busy.value || Boolean(requestId.value)) ? " disabled" : ""} data-v-935b6eb8></label>`);
				if (status.value) _push(`<p role="status" data-v-935b6eb8>${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (error.value) _push(`<p role="alert" data-v-935b6eb8>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="primary" data-v-935b6eb8>${ssrInterpolate(unref(t)(requestId.value ? "customer.retry" : "customer.confirmDeposit"))}</button>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/payments" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.payments"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.payments")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</form>`);
				_push(ssrRenderComponent(WalletDeposits_default, {
					key: String(unref(route).query.reference ?? ""),
					reference: typeof unref(route).query.reference === "string" ? unref(route).query.reference : void 0
				}, null, _parent));
				_push(`<!--]-->`);
			}
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerDeposit.vue
var _sfc_setup = CustomerDeposit_vue_vue_type_script_setup_true_lang_default.setup;
CustomerDeposit_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerDeposit.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerDeposit_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerDeposit_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-935b6eb8"]]);
export { CustomerDeposit_default as default };
