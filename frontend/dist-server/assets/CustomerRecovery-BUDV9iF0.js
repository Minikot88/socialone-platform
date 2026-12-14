import { createTextVNode, defineComponent, mergeProps, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { B as useI18n, k as _plugin_vue_export_helper_default, y as useSession } from "../entry-server.js";
import { useRoute, useRouter } from "vue-router";
// src/pages/CustomerRecovery.vue?vue&type=script&setup=true&lang.ts
var CustomerRecovery_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerRecovery",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		useSession();
		const route = useRoute();
		const router = useRouter();
		const email = ref("");
		const token = ref("");
		const password = ref("");
		const confirmation = ref("");
		const busy = ref(false);
		const error = ref("");
		const sent = ref(false);
		ref();
		watch(() => route.hash, (hash) => {
			if (/^#[\w-]{43}$/.test(hash)) {
				token.value = hash.slice(1);
				sent.value = false;
				error.value = "";
				router.replace({ path: route.path });
			}
		}, { immediate: true });
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "login-panel surface customer-form customer-recovery" }, _attrs))} data-v-d017c572><h1 data-v-d017c572>${ssrInterpolate(unref(t)(token.value ? "customer.setPassword" : "customer.recovery"))}</h1>`);
			if (error.value) _push(`<p role="alert" data-v-d017c572>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (sent.value) _push(`<p role="status" tabindex="-1" data-v-d017c572>${ssrInterpolate(unref(t)("customer.linkSent"))}</p>`);
			else {
				_push(`<form class="customer-form"${ssrRenderAttr("aria-busy", busy.value)} data-v-d017c572>`);
				if (token.value) _push(`<!--[--><label data-v-d017c572>${ssrInterpolate(unref(t)("customer.newPassword"))}<input${ssrRenderAttr("value", password.value)} type="password" minlength="10" maxlength="128" autocomplete="new-password" required data-v-d017c572></label><label data-v-d017c572>${ssrInterpolate(unref(t)("customer.confirmPassword"))}<input${ssrRenderAttr("value", confirmation.value)} type="password" minlength="10" maxlength="128" autocomplete="new-password" required data-v-d017c572></label><!--]-->`);
				else _push(`<label data-v-d017c572>${ssrInterpolate(unref(t)("customer.email"))}<input${ssrRenderAttr("value", email.value)} type="email" maxlength="120" autocomplete="email" required data-v-d017c572></label>`);
				_push(`<button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-d017c572>${ssrInterpolate(unref(t)(token.value ? "customer.setPassword" : "customer.sendLink"))}</button></form>`);
			}
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(t)("customer.backToLogin"))}`);
					else return [createTextVNode(toDisplayString(unref(t)("customer.backToLogin")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</section>`);
		};
	}
});
// src/pages/CustomerRecovery.vue
var _sfc_setup = CustomerRecovery_vue_vue_type_script_setup_true_lang_default.setup;
CustomerRecovery_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerRecovery.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerRecovery_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerRecovery_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d017c572"]]);
export { CustomerRecovery_default as default };
