import { computed, createTextVNode, defineComponent, mergeProps, nextTick, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { S as usePublicData, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { t as SupportDesk_default } from "./SupportDesk-CpZ8rGyi.js";
// src/pages/Help.vue?vue&type=script&setup=true&lang.ts
var Help_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Help",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const snapshot = usePublicData();
		const route = useRoute();
		const page = computed(() => snapshot.value?.page || "help");
		const guide = computed(() => snapshot.value?.guide);
		const search = ref("");
		const matches = (...fields) => fields.join(" ").toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase());
		const articles = computed(() => snapshot.value?.articles.filter((item) => ["guide", "help"].includes(item.category) && matches(item.title, item.summary, item.body)) || []);
		const guides = computed(() => snapshot.value?.guides?.filter((entry) => matches(entry.title, entry.summary)) || []);
		const faq = computed(() => snapshot.value?.faq.filter((entry) => matches(entry.question, entry.answer, entry.translation?.title, entry.translation?.body)) || []);
		function faqAnchor(id) {
			return id === void 0 || id === null ? "" : `faq-${String(id)}`;
		}
		async function focusFaqAnchor() {
			if (page.value !== "faq" || !route.hash) return;
			const currentHash = route.hash;
			const targetId = route.hash.slice(1);
			if (!(snapshot.value?.faq || []).find((item) => faqAnchor(item.id) === targetId)) return;
			if (!faq.value.some((item) => faqAnchor(item.id) === targetId)) search.value = "";
			await nextTick();
			if (route.hash !== currentHash || page.value !== "faq") return;
			const section = document.getElementById("help-faq-list");
			const target = document.getElementById(targetId);
			if (section?.contains(target) && target instanceof HTMLElement) target.focus();
		}
		onMounted(() => watch([
			() => route.hash,
			() => snapshot.value?.faq,
			page
		], () => {
			focusFaqAnchor();
		}, { immediate: true }));
		const sections = [
			{
				path: "/faq",
				key: "common.faq"
			},
			{
				path: "/knowledge",
				key: "help.knowledge"
			},
			{
				path: "/guides",
				key: "common.guides"
			},
			{
				path: "/game-guides",
				key: "help.gameGuides"
			},
			{
				path: "/payment-guides",
				key: "help.paymentGuides"
			}
		];
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "space-y-6" }, _attrs))} data-v-6c5660dc><header class="page-heading" data-v-6c5660dc><h1${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || (guide.value ? "th" : void 0))} data-v-6c5660dc>${ssrInterpolate(guide.value?.title || unref(snapshot)?.translation?.title || _ctx.$t(sections.find((section) => section.path === "/" + page.value)?.key || "common.help"))}</h1><p${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || "th")} data-v-6c5660dc>${ssrInterpolate(guide.value?.summary || unref(snapshot)?.translation?.description || unref(snapshot)?.summary)}</p></header><nav${ssrRenderAttr("aria-label", _ctx.$t("help.002"))} class="help-sections" data-v-6c5660dc><!--[-->`);
			ssrRenderList(sections, (section) => {
				_push(ssrRenderComponent(_component_LocaleLink, {
					key: section.path,
					to: section.path
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t(section.key))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t(section.key)), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]-->`);
			if (unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: "/support" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("app.004"))}`);
					else return [createTextVNode(toDisplayString(_ctx.$t("app.004")), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			_push(`</nav>`);
			if (!guide.value && unref(snapshot)) _push(`<label data-v-6c5660dc>${ssrInterpolate(_ctx.$t("help.search"))}<input${ssrRenderAttr("value", search.value)} type="search" maxlength="120" data-v-6c5660dc></label>`);
			else _push(`<!---->`);
			if (search.value.trim() && !guides.value.length && !faq.value.length && !articles.value.length) _push(`<p role="status" data-v-6c5660dc>${ssrInterpolate(_ctx.$t("help.noResults"))}</p>`);
			else _push(`<!---->`);
			if (guide.value) {
				_push(`<section class="surface space-y-4" data-v-6c5660dc><h2 data-v-6c5660dc>${ssrInterpolate(_ctx.$t("help.003"))}</h2><ol class="list-decimal space-y-2 ps-6"${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || "th")} data-v-6c5660dc><!--[-->`);
				ssrRenderList(guide.value.steps, (step) => {
					_push(`<li data-v-6c5660dc>${ssrInterpolate(step)}</li>`);
				});
				_push(`<!--]--></ol>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: guide.value.related }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("help.004"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("help.004")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else _push(`<!---->`);
			if (guides.value.length && !guide.value) {
				_push(`<section class="tile-grid help-guides" data-v-6c5660dc><!--[-->`);
				ssrRenderList(guides.value, (entry) => {
					_push(`<article class="surface" data-v-6c5660dc><h2 data-v-6c5660dc>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/guides/" + entry.slug }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(entry.title)}`);
							else return [createTextVNode(toDisplayString(entry.title), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h2><p data-v-6c5660dc>${ssrInterpolate(entry.summary)}</p></article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			if (faq.value.length) {
				_push(`<section id="help-faq-list" class="surface help-faq space-y-3"${ssrRenderAttr("aria-label", _ctx.$t("common.faq"))} data-v-6c5660dc><!--[-->`);
				ssrRenderList(faq.value, (item) => {
					_push(`<article${ssrRenderAttr("id", faqAnchor(item.id) || void 0)} class="space-y-2" tabindex="-1" data-v-6c5660dc><h2${ssrRenderAttr("lang", item.translation?.locale || "th")} data-v-6c5660dc>${ssrInterpolate(item.translation?.title || item.question)}</h2><p${ssrRenderAttr("lang", item.translation?.locale || "th")} data-v-6c5660dc>${ssrInterpolate(item.translation?.body || item.answer)}</p>`);
					if (item.guide) _push(ssrRenderComponent(_component_LocaleLink, { to: "/guides/" + item.guide }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("help.005"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("help.005")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			if (articles.value.length && [
				"help",
				"knowledge",
				"guides"
			].includes(page.value) && !guide.value) {
				_push(`<section class="surface help-articles space-y-3" data-v-6c5660dc><h2 data-v-6c5660dc>${ssrInterpolate(_ctx.$t("help.006"))}</h2><ul data-v-6c5660dc><!--[-->`);
				ssrRenderList(articles.value, (article) => {
					_push(`<li data-v-6c5660dc>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/news/" + (article.localized_slug || article.slug) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(article.title)}`);
							else return [createTextVNode(toDisplayString(article.title), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</li>`);
				});
				_push(`<!--]--></ul></section>`);
			} else _push(`<!---->`);
			if (page.value === "help") {
				_push(`<!--[-->`);
				if (unref(session).account?.role === "customer") _push(ssrRenderComponent(SupportDesk_default, null, null, _parent));
				else {
					_push(`<section class="surface space-y-3" data-v-6c5660dc><h2 data-v-6c5660dc>${ssrInterpolate(_ctx.$t("help.007"))}</h2>`);
					if (!unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: {
						path: "/login",
						query: { next: "support" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("businessPages.005"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("businessPages.005")), 1)];
						}),
						_: 1
					}, _parent));
					else if (unref(session).account.permissions.includes("support")) _push(ssrRenderComponent(_component_LocaleLink, { to: {
						path: "/admin-market",
						query: { tab: "support" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("help.008"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("help.008")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</section>`);
				}
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/pages/Help.vue
var _sfc_setup = Help_vue_vue_type_script_setup_true_lang_default.setup;
Help_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Help.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Help_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Help_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-6c5660dc"]]);
export { Help_default as default };
