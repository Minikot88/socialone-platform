import { computed, createVNode, defineComponent, mergeProps, ref, resolveDynamicComponent, unref, useId, useSSRContext } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { BellRing, KeyRound, LockKeyhole, LogOut, Mail, ShieldCheck, Smartphone } from "lucide-vue-next";
import { V as _plugin_vue_export_helper_default, tt as useI18n } from "../entry-server.js";
import { t as getPreviewAuthSecurityCopy } from "./preview-auth-security-copy-BBBVSghA.js";
// src/preview/PreviewAuthSecurity.vue?vue&type=script&setup=true&lang.ts
var PreviewAuthSecurity_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewAuthSecurity",
	__ssrInlineRender: true,
	setup(__props) {
		const verificationMethods = [
			{
				id: "email",
				icon: Mail,
				example: "demo@example.invalid"
			},
			{
				id: "phone",
				icon: Smartphone,
				example: "+0 (000) 000-0000"
			},
			{
				id: "twoFactor",
				icon: KeyRound,
				example: void 0
			}
		];
		const accountScenarios = [
			"locked",
			"sessionExpired",
			"signInFailed",
			"signInSucceeded",
			"verificationRequired",
			"notification",
			"resetExpired",
			"resetSucceeded"
		];
		const id = useId();
		const { t, locale } = useI18n({ useScope: "global" });
		const copy = computed(() => getPreviewAuthSecurityCopy(locale.value));
		const method = ref("email");
		const scenario = ref("verificationRequired");
		const verification = ref();
		const attempt = ref("");
		const codeNumber = ref(482731);
		const exampleCode = computed(() => String(codeNumber.value));
		ref(Date.now() + 12e4);
		ref();
		ref();
		ref();
		const exampleContact = computed(() => verificationMethods.find((option) => option.id === method.value)?.example);
		const error = computed(() => verification.value === "invalid" || verification.value === "expired");
		const codeDisabled = computed(() => verification.value === "expired" || verification.value === "verified");
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "auth-security-preview",
				"aria-labelledby": `${unref(id)}-title`
			}, _attrs))} data-v-0caa5d9f><header class="auth-security-intro" data-v-0caa5d9f>`);
			_push(ssrRenderComponent(unref(ShieldCheck), {
				size: 29,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div data-v-0caa5d9f><h2${ssrRenderAttr("id", `${unref(id)}-title`)} data-v-0caa5d9f>${ssrInterpolate(copy.value.title)}</h2><p data-v-0caa5d9f>${ssrInterpolate(copy.value.scope)}</p></div></header><div class="auth-security-grid" data-v-0caa5d9f><section class="preview-card auth-security-card"${ssrRenderAttr("aria-labelledby", `${unref(id)}-verification`)} data-v-0caa5d9f><h3${ssrRenderAttr("id", `${unref(id)}-verification`)} data-v-0caa5d9f>${ssrInterpolate(copy.value.verification)}</h3><div class="auth-security-options" role="group"${ssrRenderAttr("aria-labelledby", `${unref(id)}-verification`)} data-v-0caa5d9f><!--[-->`);
			ssrRenderList(verificationMethods, (option) => {
				_push(`<button type="button"${ssrRenderAttr("data-method", option.id)}${ssrRenderAttr("aria-pressed", method.value === option.id)} data-v-0caa5d9f>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(option.icon), {
					size: 17,
					"aria-hidden": "true"
				}, null), _parent);
				_push(`<span data-v-0caa5d9f>${ssrInterpolate(copy.value[option.id])}</span></button>`);
			});
			_push(`<!--]--></div><div class="auth-security-code" data-v-0caa5d9f>`);
			if (exampleContact.value) _push(`<p class="auth-security-contact" data-v-0caa5d9f><bdi data-v-0caa5d9f>${ssrInterpolate(exampleContact.value)}</bdi></p>`);
			else _push(`<!---->`);
			_push(`<p${ssrRenderAttr("id", `${unref(id)}-example`)} data-v-0caa5d9f><span data-v-0caa5d9f>${ssrInterpolate(copy.value.exampleCode)}</span> <code dir="ltr" data-v-0caa5d9f>${ssrInterpolate(exampleCode.value)}</code></p></div><form class="auth-security-form" autocomplete="off" novalidate data-v-0caa5d9f><label${ssrRenderAttr("for", `${unref(id)}-code`)} data-v-0caa5d9f>${ssrInterpolate(copy.value.codeLabel)}</label><input${ssrRenderAttr("id", `${unref(id)}-code`)}${ssrRenderAttr("value", attempt.value)} type="text" inputmode="numeric" autocomplete="off" maxlength="6" required dir="ltr"${ssrIncludeBooleanAttr(codeDisabled.value) ? " disabled" : ""}${ssrRenderAttr("aria-invalid", error.value)}${ssrRenderAttr("aria-describedby", error.value ? `${unref(id)}-example ${unref(id)}-verification-result` : `${unref(id)}-example`)} data-v-0caa5d9f><button type="submit"${ssrIncludeBooleanAttr(codeDisabled.value) ? " disabled" : ""} data-v-0caa5d9f>${ssrInterpolate(copy.value.verify)}</button></form><div class="auth-security-actions" data-v-0caa5d9f><button type="button" class="secondary" data-action="resend" data-v-0caa5d9f>${ssrInterpolate(copy.value.resend)}</button><button type="button" class="secondary" data-action="expire"${ssrIncludeBooleanAttr(codeDisabled.value) ? " disabled" : ""} data-v-0caa5d9f>${ssrInterpolate(copy.value.expire)}</button></div>`);
			if (verification.value) _push(`<p${ssrRenderAttr("id", `${unref(id)}-verification-result`)} class="auth-security-result"${ssrRenderAttr("data-state", verification.value)}${ssrRenderAttr("role", error.value ? "alert" : "status")} data-v-0caa5d9f>${ssrInterpolate(copy.value[verification.value])}</p>`);
			else _push(`<!---->`);
			_push(`</section><section class="preview-card auth-security-card"${ssrRenderAttr("aria-labelledby", `${unref(id)}-scenarios`)} data-v-0caa5d9f><h3${ssrRenderAttr("id", `${unref(id)}-scenarios`)} data-v-0caa5d9f>${ssrInterpolate(copy.value.scenarios)}</h3><div class="auth-security-options auth-security-scenarios" role="group"${ssrRenderAttr("aria-labelledby", `${unref(id)}-scenarios`)} data-v-0caa5d9f><!--[-->`);
			ssrRenderList(accountScenarios, (item) => {
				_push(`<button type="button"${ssrRenderAttr("data-scenario", item)}${ssrRenderAttr("aria-pressed", scenario.value === item)} data-v-0caa5d9f>${ssrInterpolate(copy.value[item])}</button>`);
			});
			_push(`<!--]--></div><div class="auth-security-result"${ssrRenderAttr("data-scenario-result", scenario.value)} role="status" aria-atomic="true" data-v-0caa5d9f>`);
			if (scenario.value === "notification") _push(ssrRenderComponent(unref(BellRing), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(LockKeyhole), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div data-v-0caa5d9f><strong data-v-0caa5d9f>${ssrInterpolate(copy.value[scenario.value])}</strong>`);
			if (scenario.value === "notification") _push(`<p data-v-0caa5d9f>${ssrInterpolate(copy.value.notificationBody)}</p>`);
			else _push(`<!---->`);
			_push(`</div></div><button type="button" class="secondary auth-security-logout" data-v-0caa5d9f>`);
			_push(ssrRenderComponent(unref(LogOut), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`${ssrInterpolate(unref(t)("common.logout"))}</button></section></div><dialog class="auth-security-dialog"${ssrRenderAttr("aria-labelledby", `${unref(id)}-confirm-title`)} data-v-0caa5d9f><h3${ssrRenderAttr("id", `${unref(id)}-confirm-title`)} data-v-0caa5d9f>${ssrInterpolate(copy.value.confirmSignOut)}</h3><p data-v-0caa5d9f>${ssrInterpolate(copy.value.scope)}</p><div class="auth-security-actions" data-v-0caa5d9f><button type="button" class="secondary" autofocus data-v-0caa5d9f>${ssrInterpolate(unref(t)("ui.cancel"))}</button><button type="button" data-action="confirm-logout" data-v-0caa5d9f>${ssrInterpolate(unref(t)("common.logout"))}</button></div></dialog></section>`);
		};
	}
});
// src/preview/PreviewAuthSecurity.vue
var _sfc_setup = PreviewAuthSecurity_vue_vue_type_script_setup_true_lang_default.setup;
PreviewAuthSecurity_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewAuthSecurity.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewAuthSecurity_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewAuthSecurity_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-0caa5d9f"]]);
export { PreviewAuthSecurity_default as default };
