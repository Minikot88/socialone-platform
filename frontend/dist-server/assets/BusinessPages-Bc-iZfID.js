import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { G as _plugin_vue_export_helper_default, at as useI18n, businessMeta, et as stripLocale, i as business_pages_default, it as usePublicData, j as useSession, rt as remembersDisplay } from "../entry-server.js";
// src/pages/BusinessPages.vue?vue&type=script&setup=true&lang.ts
var BusinessPages_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "BusinessPages",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const session = useSession();
		const snapshot = usePublicData();
		const { t } = useI18n();
		const path = computed(() => stripLocale(route.path).replace(/^\//, ""));
		const language = computed(() => String(route.params.locale || "th"));
		const current = computed(() => businessMeta(path.value));
		const reviewed = computed(() => snapshot.value?.page === path.value ? snapshot.value.translation : void 0);
		const pageKeys = {
			about: "about",
			contact: "contact",
			"policies/terms": "terms",
			"policies/privacy": "privacy",
			"policies/cookies": "cookies",
			"policies/refunds": "refunds",
			"policies/warranty": "warranty",
			"policies/payments": "payments",
			"policies/game-code-delivery": "gameCodeDelivery"
		};
		const pageKey = computed(() => pageKeys[path.value] || "about");
		const title = computed(() => reviewed.value?.title || (current.value ? t(`businessPages.page.${pageKey.value}.title`) : t("businessPages.001")));
		const description = computed(() => reviewed.value?.description || t(`businessPages.page.${pageKey.value}.description`));
		const pending = computed(() => t(`businessPages.page.${pageKey.value}.pending`));
		const remember = ref(false);
		const resultKey = ref("");
		const result = computed(() => resultKey.value ? t(`businessPages.${resultKey.value}`) : "");
		const storageError = ref(false);
		onMounted(() => {
			remember.value = remembersDisplay();
		});
		function pageTitleKey(key) {
			return `businessPages.page.${pageKeys[key] || "about"}.title`;
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading business-heading"${ssrRenderAttr("lang", reviewed.value?.locale || language.value)} data-v-fae82619><h1 data-v-fae82619>${ssrInterpolate(title.value)}</h1>`);
			if (current.value) _push(`<p data-v-fae82619>${ssrInterpolate(description.value)}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (current.value) {
				_push(`<section class="surface business-content space-y-4"${ssrRenderAttr("lang", reviewed.value?.locale || language.value)} data-v-fae82619>`);
				if (reviewed.value?.body) _push(`<p${ssrRenderAttr("lang", reviewed.value.locale)} class="prose-text" data-v-fae82619>${ssrInterpolate(reviewed.value.body)}</p>`);
				else _push(`<!---->`);
				if (current.value.pending) {
					_push(`<div class="space-y-2" data-v-fae82619><h2 data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.002"))}</h2><p data-v-fae82619>${ssrInterpolate(pending.value)}</p>`);
					if (language.value !== "th" && reviewed.value?.locale !== language.value) _push(`<p data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.003"))}</p>`);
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
					_push(`<form class="space-y-3" data-v-fae82619><h2 data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.007"))}</h2><p data-v-fae82619><strong data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.008"))}</strong> · ${ssrInterpolate(_ctx.$t("businessPages.009"))}</p><label class="inline-choice" data-v-fae82619><input${ssrRenderDynamicModel("checkbox", remember.value, void 0)} type="checkbox" data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.010"))}</label><p data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.011"))}</p><button class="primary" type="submit" data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.012"))}</button>`);
					if (result.value) _push(`<p${ssrRenderAttr("role", storageError.value ? "alert" : "status")} data-v-fae82619>${ssrInterpolate(result.value)}</p>`);
					else _push(`<!---->`);
					_push(`</form>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`<nav class="surface business-nav space-y-3"${ssrRenderAttr("lang", language.value)}${ssrRenderAttr("aria-label", _ctx.$t("businessPages.001"))} data-v-fae82619>`);
			if (current.value) _push(`<h2 data-v-fae82619>${ssrInterpolate(_ctx.$t("businessPages.001"))}</h2>`);
			else _push(`<!---->`);
			_push(`<ul class="space-y-2" data-v-fae82619><!--[-->`);
			ssrRenderList(unref(business_pages_default), (_, key) => {
				_push(`<li data-v-fae82619>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/" + key }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t(pageTitleKey(key)))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t(pageTitleKey(key))), 1)];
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
var BusinessPages_default = /*#__PURE__*/ _plugin_vue_export_helper_default(BusinessPages_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-fae82619"]]);
export { BusinessPages_default as default };
