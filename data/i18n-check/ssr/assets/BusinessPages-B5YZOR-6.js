import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { _ as remembersDisplay, businessMeta, d as useSession, g as stripLocale, t as business_pages_default, u as usePublicData } from "../entry-server.js";
// src/pages/BusinessPages.vue?vue&type=script&setup=true&lang.ts
var BusinessPages_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "BusinessPages",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const session = useSession();
		const snapshot = usePublicData();
		const path = computed(() => stripLocale(route.path).replace(/^\//, ""));
		const language = computed(() => String(route.params.locale || "th"));
		const current = computed(() => businessMeta(path.value, language.value));
		const reviewed = computed(() => snapshot.value?.page === path.value ? snapshot.value.translation : void 0);
		const remember = ref(false);
		const result = ref("");
		const storageError = ref(false);
		onMounted(() => {
			remember.value = remembersDisplay();
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"${ssrRenderAttr("lang", reviewed.value?.locale || current.value?.language || "th")}><h1>${ssrInterpolate(reviewed.value?.title || current.value?.title || _ctx.$t("businessPages.001"))}</h1>`);
			if (current.value) _push(`<p>${ssrInterpolate(reviewed.value?.description || current.value.description)}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (current.value) {
				_push(`<section class="surface space-y-4" lang="th">`);
				if (reviewed.value?.body) _push(`<p${ssrRenderAttr("lang", reviewed.value.locale)} class="prose-text">${ssrInterpolate(reviewed.value.body)}</p>`);
				else _push(`<!---->`);
				if (current.value.pending) {
					_push(`<div class="space-y-2"><h2>${ssrInterpolate(_ctx.$t("businessPages.002"))}</h2><p${ssrRenderAttr("lang", current.value.language)}>${ssrInterpolate(current.value.pending)}</p>`);
					if (current.value.language !== language.value) _push(`<p>${ssrInterpolate(_ctx.$t("businessPages.003"))}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
				} else _push(`<!---->`);
				if (path.value === "contact") {
					_push(`<!--[-->`);
					if (unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: "/support" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("businessPages.004"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("businessPages.004")), 1)];
						}),
						_: 1
					}, _parent));
					else if (!unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: {
						path: "/login",
						query: { next: "support" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("businessPages.005"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("businessPages.005")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (unref(session).account?.permissions.includes("support")) _push(ssrRenderComponent(_component_LocaleLink, { to: {
						path: "/admin-market",
						query: { tab: "support" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("businessPages.006"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("businessPages.006")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if (path.value === "policies/cookies") {
					_push(`<form class="space-y-3"><h2>${ssrInterpolate(_ctx.$t("businessPages.007"))}</h2><p><strong>${ssrInterpolate(_ctx.$t("businessPages.008"))}</strong> · ${ssrInterpolate(_ctx.$t("businessPages.009"))}</p><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", remember.value, void 0)} type="checkbox">${ssrInterpolate(_ctx.$t("businessPages.010"))}</label><p>${ssrInterpolate(_ctx.$t("businessPages.011"))}</p><button class="primary" type="submit">${ssrInterpolate(_ctx.$t("businessPages.012"))}</button>`);
					if (result.value) _push(`<p${ssrRenderAttr("role", storageError.value ? "alert" : "status")}>${ssrInterpolate(result.value)}</p>`);
					else _push(`<!---->`);
					_push(`</form>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`<nav class="surface space-y-3" lang="th"${ssrRenderAttr("aria-label", _ctx.$t("businessPages.001"))}>`);
			if (current.value) _push(`<h2>${ssrInterpolate(_ctx.$t("businessPages.001"))}</h2>`);
			else _push(`<!---->`);
			_push(`<ul class="space-y-2"><!--[-->`);
			ssrRenderList(unref(business_pages_default), (_, key) => {
				_push(`<li>`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					to: "/" + key,
					lang: unref(businessMeta)(key, language.value)?.language
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(businessMeta)(key, language.value)?.title)}`);
						else return [createTextVNode(toDisplayString(unref(businessMeta)(key, language.value)?.title), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</li>`);
			});
			_push(`<!--]--></ul></nav><!--]-->`);
		};
	}
});
// src/pages/BusinessPages.vue
var _sfc_setup = BusinessPages_vue_vue_type_script_setup_true_lang_default.setup;
BusinessPages_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/BusinessPages.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var BusinessPages_default = BusinessPages_vue_vue_type_script_setup_true_lang_default;
export { BusinessPages_default as default };
