import { createTextVNode, defineComponent, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent } from "vue/server-renderer";
import { d as useSession, m as money, v as useI18n } from "../entry-server.js";
import { t as WalletDeposits_default } from "./WalletDeposits-7d35BBVC.js";
// src/pages/CustomerDeposit.vue?vue&type=script&setup=true&lang.ts
var CustomerDeposit_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerDeposit",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const { t } = useI18n();
		const amount = ref(100);
		ref("");
		const busy = ref(false);
		const status = ref("");
		const error = ref("");
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(t)("customer.deposit"))}</h1><p>${ssrInterpolate(unref(t)("customer.testOnly"))}</p></div><form class="surface customer-form"><h2>TEST WALLET · ${ssrInterpolate(unref(money)(unref(session).account?.balance ?? 0))}</h2><label>${ssrInterpolate(unref(t)("customer.amount"))}<input${ssrRenderAttr("value", amount.value)} required type="number" min="1" max="10000" step="0.01"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></label>`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="primary">${ssrInterpolate(unref(t)("customer.confirmDeposit"))}</button>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/payments" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(t)("customer.payments"))}`);
					else return [createTextVNode(toDisplayString(unref(t)("customer.payments")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</form>`);
			_push(ssrRenderComponent(WalletDeposits_default, { onBalanceChanged: unref(session).refresh }, null, _parent));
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
var CustomerDeposit_default = CustomerDeposit_vue_vue_type_script_setup_true_lang_default;
export { CustomerDeposit_default as default };
