import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onMounted, openBlock, ref, toDisplayString, unref, useSSRContext, vModelText, watch, withCtx, withDirectives, withModifiers } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent } from "vue/server-renderer";
import { ArrowLeft, LockKeyhole, Mail, ShieldCheck } from "lucide-vue-next";
import { $ as localizedPath, D as AuthPasswordInput_default, E as authExtraCopy, G as _plugin_vue_export_helper_default, K as LocaleLink_default, T as AuthLayout_default, at as useI18n, j as useSession, q as api } from "../entry-server.js";
import { useRoute, useRouter } from "vue-router";
// src/pages/CustomerRecovery.vue?vue&type=script&setup=true&lang.ts
var CustomerRecovery_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerRecovery",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		const session = useSession();
		const route = useRoute();
		const router = useRouter();
		const email = ref("");
		const token = ref("");
		const password = ref("");
		const confirmation = ref("");
		const busy = ref(false);
		const error = ref();
		const sent = ref(false);
		const result = ref();
		const reset = computed(() => Boolean(token.value));
		const copy = computed(() => authExtraCopy(locale.value));
		const errorMessage = computed(() => {
			switch (error.value) {
				case "mismatch": return t("customer.mismatch");
				case "invalid": return copy.value.invalidLink;
				case "unavailable": return t("customer.recoveryUnavailable");
				case "requestFailed": return t("common.loadError");
				default: return "";
			}
		});
		function clearPasswords() {
			password.value = "";
			confirmation.value = "";
		}
		function readFragment(hash) {
			if (!hash) return;
			clearPasswords();
			sent.value = false;
			if (/^#[\w-]{43}$/.test(hash)) {
				token.value = hash.slice(1);
				error.value = void 0;
			} else {
				token.value = "";
				error.value = "invalid";
			}
			router.replace({ path: route.path });
		}
		onMounted(() => readFragment(route.hash));
		watch(() => route.hash, readFragment);
		function requestAnother() {
			sent.value = false;
			error.value = void 0;
			nextTick(() => document.querySelector(".auth-recovery-form input[type=\"email\"]")?.focus());
		}
		async function submit() {
			if (busy.value) return;
			if (reset.value && password.value !== confirmation.value) {
				error.value = "mismatch";
				return;
			}
			const submittingReset = reset.value;
			busy.value = true;
			error.value = void 0;
			try {
				if (submittingReset) {
					await api("customer/recovery/reset", { body: {
						token: token.value,
						password: password.value
					} });
					token.value = "";
					clearPasswords();
					await session.refresh();
					await router.replace({
						path: localizedPath("/login", locale.value),
						query: { updated: "1" }
					});
				} else {
					await api("customer/recovery/request", { body: {
						email: email.value.trim(),
						language: locale.value === "en" ? "en" : "th"
					} });
					sent.value = true;
					await nextTick();
					result.value?.focus();
				}
			} catch (failure) {
				const status = failure?.status;
				if (submittingReset && status === 400) {
					token.value = "";
					clearPasswords();
					error.value = "invalid";
				} else error.value = !submittingReset && status === 503 ? "unavailable" : "requestFailed";
			} finally {
				busy.value = false;
			}
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(ssrRenderComponent(AuthLayout_default, mergeProps({
				title: unref(t)(reset.value ? "customer.setPassword" : "customer.recovery"),
				subtitle: reset.value ? copy.value.resetIntro : copy.value.recoveryIntro
			}, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (errorMessage.value) _push(`<p class="auth-status" data-state="error" role="alert" data-v-3591e687${_scopeId}>${ssrInterpolate(errorMessage.value)}</p>`);
						else _push(`<!---->`);
						if (sent.value) {
							_push(`<div class="auth-actions" data-v-3591e687${_scopeId}><p class="auth-status" data-state="success" role="status" tabindex="-1" data-v-3591e687${_scopeId}>`);
							_push(ssrRenderComponent(unref(ShieldCheck), {
								size: 19,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(unref(t)("customer.linkSent"))}</p><button type="button" class="auth-secondary" data-v-3591e687${_scopeId}>${ssrInterpolate(copy.value.anotherLink)}</button></div>`);
						} else {
							_push(`<form class="auth-form auth-recovery-form"${ssrRenderAttr("aria-busy", busy.value)} data-v-3591e687${_scopeId}><fieldset class="auth-form auth-recovery-fields"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-3591e687${_scopeId}>`);
							if (reset.value) {
								_push(`<!--[-->`);
								_push(ssrRenderComponent(AuthPasswordInput_default, {
									modelValue: password.value,
									"onUpdate:modelValue": ($event) => password.value = $event,
									label: unref(t)("customer.newPassword"),
									autocomplete: "new-password",
									minlength: 10
								}, null, _parent, _scopeId));
								_push(ssrRenderComponent(AuthPasswordInput_default, {
									modelValue: confirmation.value,
									"onUpdate:modelValue": ($event) => confirmation.value = $event,
									label: unref(t)("customer.confirmPassword"),
									autocomplete: "new-password",
									minlength: 10
								}, null, _parent, _scopeId));
								_push(`<!--]-->`);
							} else {
								_push(`<label class="auth-field" data-v-3591e687${_scopeId}><span data-v-3591e687${_scopeId}>${ssrInterpolate(unref(t)("customer.email"))}</span><span class="auth-input" data-v-3591e687${_scopeId}>`);
								_push(ssrRenderComponent(unref(Mail), {
									size: 18,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								_push(`<input${ssrRenderAttr("value", email.value)} type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="name@example.com" dir="ltr" required data-v-3591e687${_scopeId}></span></label>`);
							}
							_push(`<button class="auth-primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-3591e687${_scopeId}>`);
							if (reset.value) _push(ssrRenderComponent(unref(LockKeyhole), {
								size: 18,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							else _push(ssrRenderComponent(unref(Mail), {
								size: 18,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(unref(t)(busy.value ? "common.loadingPage" : reset.value ? "customer.setPassword" : "customer.sendLink"))}</button></fieldset></form>`);
						}
						_push(`<div class="auth-actions auth-recovery-links" data-v-3591e687${_scopeId}>`);
						_push(ssrRenderComponent(LocaleLink_default, {
							class: "auth-secondary",
							to: "/login"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(ArrowLeft), {
										size: 16,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`${ssrInterpolate(unref(t)("customer.backToLogin"))}`);
								} else return [createVNode(unref(ArrowLeft), {
									size: 16,
									"aria-hidden": "true"
								}), createTextVNode(toDisplayString(unref(t)("customer.backToLogin")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						_push(ssrRenderComponent(LocaleLink_default, {
							class: "auth-footnote",
							to: "/preview/customer/verification"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(copy.value.previewSecurity)}`);
								else return [createTextVNode(toDisplayString(copy.value.previewSecurity), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						_push(`</div>`);
					} else return [
						errorMessage.value ? (openBlock(), createBlock("p", {
							key: 0,
							class: "auth-status",
							"data-state": "error",
							role: "alert"
						}, toDisplayString(errorMessage.value), 1)) : createCommentVNode("", true),
						sent.value ? (openBlock(), createBlock("div", {
							key: 1,
							class: "auth-actions"
						}, [createVNode("p", {
							ref_key: "result",
							ref: result,
							class: "auth-status",
							"data-state": "success",
							role: "status",
							tabindex: "-1"
						}, [createVNode(unref(ShieldCheck), {
							size: 19,
							"aria-hidden": "true"
						}), createTextVNode(" " + toDisplayString(unref(t)("customer.linkSent")), 1)], 512), createVNode("button", {
							type: "button",
							class: "auth-secondary",
							onClick: requestAnother
						}, toDisplayString(copy.value.anotherLink), 1)])) : (openBlock(), createBlock("form", {
							key: 2,
							class: "auth-form auth-recovery-form",
							"aria-busy": busy.value,
							onSubmit: withModifiers(submit, ["prevent"])
						}, [createVNode("fieldset", {
							class: "auth-form auth-recovery-fields",
							disabled: busy.value
						}, [reset.value ? (openBlock(), createBlock(Fragment, { key: 0 }, [createVNode(AuthPasswordInput_default, {
							modelValue: password.value,
							"onUpdate:modelValue": ($event) => password.value = $event,
							label: unref(t)("customer.newPassword"),
							autocomplete: "new-password",
							minlength: 10
						}, null, 8, [
							"modelValue",
							"onUpdate:modelValue",
							"label"
						]), createVNode(AuthPasswordInput_default, {
							modelValue: confirmation.value,
							"onUpdate:modelValue": ($event) => confirmation.value = $event,
							label: unref(t)("customer.confirmPassword"),
							autocomplete: "new-password",
							minlength: 10
						}, null, 8, [
							"modelValue",
							"onUpdate:modelValue",
							"label"
						])], 64)) : (openBlock(), createBlock("label", {
							key: 1,
							class: "auth-field"
						}, [createVNode("span", null, toDisplayString(unref(t)("customer.email")), 1), createVNode("span", { class: "auth-input" }, [createVNode(unref(Mail), {
							size: 18,
							"aria-hidden": "true"
						}), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => email.value = $event,
							type: "email",
							maxlength: "120",
							autocomplete: "email",
							inputmode: "email",
							placeholder: "name@example.com",
							dir: "ltr",
							required: ""
						}, null, 8, ["onUpdate:modelValue"]), [[vModelText, email.value]])])])), createVNode("button", {
							class: "auth-primary",
							type: "submit",
							disabled: busy.value
						}, [reset.value ? (openBlock(), createBlock(unref(LockKeyhole), {
							key: 0,
							size: 18,
							"aria-hidden": "true"
						})) : (openBlock(), createBlock(unref(Mail), {
							key: 1,
							size: 18,
							"aria-hidden": "true"
						})), createTextVNode(" " + toDisplayString(unref(t)(busy.value ? "common.loadingPage" : reset.value ? "customer.setPassword" : "customer.sendLink")), 1)], 8, ["disabled"])], 8, ["disabled"])], 40, ["aria-busy"])),
						createVNode("div", { class: "auth-actions auth-recovery-links" }, [createVNode(LocaleLink_default, {
							class: "auth-secondary",
							to: "/login"
						}, {
							default: withCtx(() => [createVNode(unref(ArrowLeft), {
								size: 16,
								"aria-hidden": "true"
							}), createTextVNode(toDisplayString(unref(t)("customer.backToLogin")), 1)]),
							_: 1
						}), createVNode(LocaleLink_default, {
							class: "auth-footnote",
							to: "/preview/customer/verification"
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString(copy.value.previewSecurity), 1)]),
							_: 1
						})])
					];
				}),
				_: 1
			}, _parent));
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
var CustomerRecovery_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerRecovery_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-3591e687"]]);
export { CustomerRecovery_default as default };
