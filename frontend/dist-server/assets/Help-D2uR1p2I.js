import { computed, createTextVNode, defineComponent, mergeProps, nextTick, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { G as _plugin_vue_export_helper_default, _ as EditorialSample_default, it as usePublicData, j as useSession, q as api } from "../entry-server.js";
import { t as SupportDesk_default } from "./SupportDesk-CuGdEqNG.js";
// src/pages/Help.vue?vue&type=script&setup=true&lang.ts
var Help_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Help",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const snapshot = usePublicData();
		const route = useRoute();
		const studioHelp = ref([]);
		const studioFaq = ref([]);
		const page = computed(() => snapshot.value?.page || "help");
		const guide = computed(() => snapshot.value?.guide);
		const search = ref("");
		const matches = (...fields) => fields.join(" ").toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase());
		const articles = computed(() => [...(snapshot.value?.articles.filter((item) => ["guide", "help"].includes(item.category)) || []).map((item) => ({
			...item,
			studio: false
		})), ...studioHelp.value.map((item) => ({
			...item,
			category: "help",
			localized_slug: item.slug,
			studio: true
		}))].filter((item) => matches(item.title, item.summary, item.body)));
		const guides = computed(() => snapshot.value?.guides?.filter((entry) => matches(entry.title, entry.summary)) || []);
		const faq = computed(() => {
			const studioEntries = studioFaq.value.map(({ slug, title, body }) => ({
				id: slug,
				question: title,
				answer: body
			}));
			return [...snapshot.value?.faq || [], ...studioEntries].filter((entry) => matches(entry.question, entry.answer, entry.translation?.title, entry.translation?.body));
		});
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
		let contentLocaleRun = 0;
		watch(() => String(route.params.locale || "th"), async (activeLocale) => {
			const run = ++contentLocaleRun;
			studioHelp.value = [];
			studioFaq.value = [];
			try {
				const locale = encodeURIComponent(activeLocale);
				const [help, faqItems] = await Promise.all([api(`studio/public/items?kind=help&locale=${locale}`), api(`studio/public/items?kind=faq&locale=${locale}`)]);
				if (run !== contentLocaleRun) return;
				studioHelp.value = help.items;
				studioFaq.value = faqItems.items;
			} catch {
				if (run === contentLocaleRun) {
					studioHelp.value = [];
					studioFaq.value = [];
				}
			}
		}, { immediate: true });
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
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "space-y-6" }, _attrs))} data-v-cf71e2a8><header class="page-heading" data-v-cf71e2a8><h1${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || (guide.value ? "th" : void 0))} data-v-cf71e2a8>${ssrInterpolate(guide.value?.title || unref(snapshot)?.translation?.title || _ctx.$t(sections.find((section) => section.path === "/" + page.value)?.key || "common.help"))}</h1><p${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || "th")} data-v-cf71e2a8>${ssrInterpolate(guide.value?.summary || unref(snapshot)?.translation?.description || unref(snapshot)?.summary)}</p></header><nav${ssrRenderAttr("aria-label", _ctx.$t("help.002"))} class="help-sections" data-v-cf71e2a8><!--[-->`);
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
			if (!guide.value && unref(snapshot)) _push(`<label data-v-cf71e2a8>${ssrInterpolate(_ctx.$t("help.search"))}<input${ssrRenderAttr("value", search.value)} type="search" maxlength="120" data-v-cf71e2a8></label>`);
			else _push(`<!---->`);
			if (search.value.trim() && !guides.value.length && !faq.value.length && !articles.value.length) _push(`<p role="status" data-v-cf71e2a8>${ssrInterpolate(_ctx.$t("help.noResults"))}</p>`);
			else _push(`<!---->`);
			if (guide.value) {
				_push(`<section class="surface space-y-4" data-v-cf71e2a8><h2 data-v-cf71e2a8>${ssrInterpolate(_ctx.$t("help.003"))}</h2><ol class="list-decimal space-y-2 ps-6"${ssrRenderAttr("lang", unref(snapshot)?.translation?.locale || "th")} data-v-cf71e2a8><!--[-->`);
				ssrRenderList(guide.value.steps, (step) => {
					_push(`<li data-v-cf71e2a8>${ssrInterpolate(step)}</li>`);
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
				_push(`<section class="tile-grid help-guides" data-v-cf71e2a8><!--[-->`);
				ssrRenderList(guides.value, (entry) => {
					_push(`<article class="surface" data-v-cf71e2a8><h2 data-v-cf71e2a8>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/guides/" + entry.slug }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(entry.title)}`);
							else return [createTextVNode(toDisplayString(entry.title), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h2><p data-v-cf71e2a8>${ssrInterpolate(entry.summary)}</p></article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			if (faq.value.length) {
				_push(`<section id="help-faq-list" class="surface help-faq space-y-3"${ssrRenderAttr("aria-label", _ctx.$t("common.faq"))} data-v-cf71e2a8><!--[-->`);
				ssrRenderList(faq.value, (item) => {
					_push(`<article${ssrRenderAttr("id", faqAnchor(item.id) || void 0)} class="space-y-2" tabindex="-1" data-v-cf71e2a8>`);
					if (studioFaq.value.some((entry) => entry.slug === item.id && entry.data_source === "SIMULATED")) _push(ssrRenderComponent(EditorialSample_default, null, null, _parent));
					else _push(`<!---->`);
					_push(`<h2${ssrRenderAttr("lang", item.translation?.locale || "th")} data-v-cf71e2a8>${ssrInterpolate(item.translation?.title || item.question)}</h2><p${ssrRenderAttr("lang", item.translation?.locale || "th")} data-v-cf71e2a8>${ssrInterpolate(item.translation?.body || item.answer)}</p>`);
					if (studioFaq.value.some((entry) => entry.slug === item.id)) _push(ssrRenderComponent(_component_LocaleLink, { to: "/pages/" + item.id }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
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
				_push(`<section class="surface help-articles space-y-3" data-v-cf71e2a8><h2 data-v-cf71e2a8>${ssrInterpolate(_ctx.$t("help.006"))}</h2><ul data-v-cf71e2a8><!--[-->`);
				ssrRenderList(articles.value, (article) => {
					_push(`<li data-v-cf71e2a8>`);
					if (article.studio && "data_source" in article && article.data_source === "SIMULATED") _push(ssrRenderComponent(EditorialSample_default, null, null, _parent));
					else _push(`<!---->`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: article.studio ? "/pages/" + article.slug : "/news/" + (article.localized_slug || article.slug) }, {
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
					_push(`<section class="surface space-y-3" data-v-cf71e2a8><h2 data-v-cf71e2a8>${ssrInterpolate(_ctx.$t("help.007"))}</h2>`);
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
var Help_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Help_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-cf71e2a8"]]);
export { Help_default as default };
