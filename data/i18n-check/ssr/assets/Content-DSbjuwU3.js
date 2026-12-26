import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, o as MediaCover_default, u as usePublicData } from "../entry-server.js";
import { useRoute } from "vue-router";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/Content.vue?vue&type=script&setup=true&lang.ts
var Content_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Content",
	__ssrInlineRender: true,
	props: { section: {} },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		const session = useSession();
		const snapshot = usePublicData();
		const articles = ref(snapshot.value?.articles);
		const followed = ref([]);
		const error = ref("");
		const busy = ref(false);
		const filter = ref("");
		const titles = {
			news: "ข่าวสารเกม",
			skins: "สกินและกิจกรรม",
			promotions: "โปรโมชั่น"
		};
		const visible = computed(() => articles.value?.filter((article) => {
			if (props.section === "skins") return ["skin", "event"].includes(article.category) && (!filter.value || article.category === filter.value);
			if (props.section === "promotions") return article.category === "promotion";
			return ![
				"skin",
				"event",
				"promotion",
				"help"
			].includes(article.category);
		}) ?? []);
		function follows(game) {
			return followed.value.includes(game.toLowerCase());
		}
		onMounted(async () => {
			try {
				if (!snapshot.value) articles.value = (await api("market/articles")).articles;
				if (session.account?.role === "customer") followed.value = (await api("market/follows")).games;
			} catch (failure) {
				error.value = failure.message;
			}
		});
		watch(snapshot, (data) => {
			if (data) articles.value = data.articles;
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading editorial-heading"><p class="eyebrow">${ssrInterpolate(__props.section === "skins" ? "GAME LOOKS & LIVE MOMENTS" : __props.section === "promotions" ? "MEMBER OFFERS" : "THE LATEST FROM YOUR GAMES")}</p><h1>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common." + __props.section))}</h1><p>${ssrInterpolate(__props.section === "skins" ? _ctx.$t("content.001") : __props.section === "promotions" ? _ctx.$t("content.002") : _ctx.$t("content.003"))}</p></div>`);
			if (__props.section === "skins") {
				_push(`<div class="skin-gallery-tools surface space-y-3"><p>${ssrInterpolate(_ctx.$t("content.004"))}</p><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "") : ssrLooseEqual(filter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><option value="skin"${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "skin") : ssrLooseEqual(filter.value, "skin")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("content.005"))}</option><option value="event"${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "event") : ssrLooseEqual(filter.value, "event")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("content.006"))}</option></select></label>`);
				if (followed.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("content.007"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(followed.value, (game) => {
					_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("content.008"))} ${ssrInterpolate(game)}</button>`);
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!articles.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else if (articles.value && !visible.value.length) _push(`<p role="status">${ssrInterpolate(_ctx.$t("content.010"))}</p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(visible.value, (article) => {
				_push(`<article class="surface editorial-card space-y-3"><p class="eyebrow">${ssrInterpolate(article.game || titles[__props.section])} `);
				if (__props.section === "skins") _push(`<span> · ${ssrInterpolate(article.verified ? _ctx.$t("content.011") : "UNVERIFIED")}</span>`);
				else _push(`<!---->`);
				_push(`</p>`);
				if (article.image) _push(ssrRenderComponent(MediaCover_default, {
					src: article.image,
					alt: article.image_alt,
					title: article.title
				}, null, _parent));
				else _push(`<!---->`);
				_push(`<h2>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/news/" + (article.localized_slug || article.slug) }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(article.title)}`);
						else return [createTextVNode(toDisplayString(article.title), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</h2><p>${ssrInterpolate(article.summary)}</p>`);
				if (article.starts_at) {
					_push(`<p>${ssrInterpolate(_ctx.$t("content.012"))} ${ssrInterpolate(unref(thaiDate)(article.starts_at))} `);
					if (article.ends_at) _push(`<span> · ${ssrInterpolate(_ctx.$t("content.013"))} ${ssrInterpolate(unref(thaiDate)(article.ends_at))}</span>`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else _push(`<!---->`);
				if (article.region) _push(`<p>${ssrInterpolate(_ctx.$t("ui.region"))} ${ssrInterpolate(article.region)}</p>`);
				else _push(`<!---->`);
				_push(`<details${ssrIncludeBooleanAttr(unref(route).query.article === article.slug) ? " open" : ""}><summary>${ssrInterpolate(_ctx.$t("content.014"))}</summary><p class="prose-text">${ssrInterpolate(article.body)}</p></details>`);
				if (article.source_url) _push(`<a${ssrRenderAttr("href", article.source_url)} target="_blank" rel="noopener noreferrer">${ssrInterpolate(_ctx.$t("content.015"))}</a>`);
				else _push(`<!---->`);
				if (__props.section === "skins" && article.game && unref(session).account?.role === "customer") _push(`<div><button type="button"${ssrRenderAttr("aria-pressed", follows(article.game))}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(follows(article.game) ? _ctx.$t("content.008") : _ctx.$t("content.016"))} ${ssrInterpolate(article.game)}</button></div>`);
				else if (__props.section === "skins" && !unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("content.017"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("content.017")), 1)];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]--><!--]-->`);
		};
	}
});
// src/pages/Content.vue
var _sfc_setup = Content_vue_vue_type_script_setup_true_lang_default.setup;
Content_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Content.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Content_default = Content_vue_vue_type_script_setup_true_lang_default;
export { Content_default as default };
