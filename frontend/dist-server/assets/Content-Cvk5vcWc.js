import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { G as _plugin_vue_export_helper_default, P as publicDetailRoute, _ as EditorialSample_default, b as promotionStatus, g as MediaCover_default, it as usePublicData, j as useSession, q as api, r as thaiDate, v as contentStatus } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as MediaGallery_default } from "./MediaGallery-BmDjDZTb.js";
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
		const baseArticles = ref(snapshot.value?.articles);
		const studioArticles = ref([]);
		const articles = computed(() => baseArticles.value ? [...baseArticles.value.map((item) => ({
			...item,
			studio: false
		})), ...studioArticles.value.filter((item) => !baseArticles.value.some((existing) => existing.slug === item.slug))] : void 0);
		const followed = ref([]);
		const contentFollows = ref([]);
		const error = ref("");
		const busy = ref(false);
		const filter = ref("");
		const gameFilter = ref("");
		const regionFilter = ref("");
		const availabilityFilter = ref("");
		const sectionArticles = computed(() => (articles.value ?? []).filter(({ category }) => {
			if (props.section === "skins") return category === "skin" || category === "event";
			if (props.section === "promotions") return category === "promotion";
			return ![
				"skin",
				"event",
				"promotion",
				"help"
			].includes(category);
		}));
		const gameOptions = computed(() => [...new Set(sectionArticles.value.map((article) => article.game).filter(Boolean))]);
		const regionOptions = computed(() => [...new Set(sectionArticles.value.map((article) => article.region).filter(Boolean))]);
		const articleStatus = (article) => article.category === "promotion" ? promotionStatus(article) : contentStatus(article);
		const visible = computed(() => sectionArticles.value.filter((article) => {
			if (gameFilter.value && article.game !== gameFilter.value) return false;
			if (regionFilter.value && article.region !== regionFilter.value) return false;
			if (props.section !== "skins") return true;
			if (filter.value && article.category !== filter.value) return false;
			return !availabilityFilter.value || contentStatus(article) === availabilityFilter.value;
		}));
		function follows(game) {
			return followed.value.includes(game.toLowerCase());
		}
		let studioLoad = 0;
		async function loadStudioArticles() {
			const request = ++studioLoad;
			try {
				if (!snapshot.value) baseArticles.value = (await api("market/articles")).articles;
				const kinds = props.section === "skins" ? ["skin", "event"] : props.section === "promotions" ? ["promotion"] : ["news"];
				const locale = encodeURIComponent(String(route.params.locale || "th"));
				const published = await Promise.all(kinds.map((kind) => api(`studio/public/items?kind=${kind}&locale=${locale}`)));
				if (request !== studioLoad) return;
				studioArticles.value = published.flatMap(({ items }) => items.map((item) => ({
					...item,
					category: item.kind,
					game: "",
					source_url: item.source_url,
					verified: item.data_source !== "SIMULATED",
					image: item.image_url,
					image_credit: item.source_owner,
					is_sample: item.data_source === "SIMULATED",
					studio: true
				})));
			} catch (failure) {
				if (request === studioLoad) error.value = failure.message;
			}
		}
		onMounted(async () => {
			await loadStudioArticles();
			try {
				if (session.account?.role === "customer") {
					followed.value = (await api("market/follows")).games;
					contentFollows.value = (await api("market/game-content/follows")).follows;
				}
			} catch (failure) {
				error.value = failure.message;
			}
		});
		watch(snapshot, (data) => {
			if (data) baseArticles.value = data.articles;
		});
		watch([() => props.section, () => route.params.locale], () => {
			loadStudioArticles();
		});
		watch([gameOptions, regionOptions], ([games, regions]) => {
			if (!games.includes(gameFilter.value)) gameFilter.value = "";
			if (!regions.includes(regionFilter.value)) regionFilter.value = "";
		});
		function tracks(target) {
			return contentFollows.value.some((f) => f.game_id === target.game_id && f.kind === target.kind && f.reference === target.reference);
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading editorial-heading" data-v-a93b768d><h1 data-v-a93b768d>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common." + __props.section))}</h1><p data-v-a93b768d>${ssrInterpolate(__props.section === "skins" ? _ctx.$t("content.001") : __props.section === "promotions" ? _ctx.$t("content.002") : _ctx.$t("content.003"))}</p></div><div class="form-grid surface" data-v-a93b768d><label data-v-a93b768d>${ssrInterpolate(_ctx.$t("common.games"))}<select data-v-a93b768d><option value="" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(gameFilter.value) ? ssrLooseContain(gameFilter.value, "") : ssrLooseEqual(gameFilter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(gameOptions.value, (game) => {
				_push(`<option${ssrRenderAttr("value", game)} data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(gameFilter.value) ? ssrLooseContain(gameFilter.value, game) : ssrLooseEqual(gameFilter.value, game)) ? " selected" : ""}>${ssrInterpolate(game)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-a93b768d>${ssrInterpolate(_ctx.$t("ui.region"))}<select data-v-a93b768d><option value="" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(regionFilter.value) ? ssrLooseContain(regionFilter.value, "") : ssrLooseEqual(regionFilter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(regionOptions.value, (region) => {
				_push(`<option${ssrRenderAttr("value", region)} data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(regionFilter.value) ? ssrLooseContain(regionFilter.value, region) : ssrLooseEqual(regionFilter.value, region)) ? " selected" : ""}>${ssrInterpolate(region)}</option>`);
			});
			_push(`<!--]--></select></label>`);
			if (__props.section === "skins") {
				_push(`<label data-v-a93b768d>${ssrInterpolate(_ctx.$t("realContent.availability"))}<select data-v-a93b768d><option value="" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(availabilityFilter.value) ? ssrLooseContain(availabilityFilter.value, "") : ssrLooseEqual(availabilityFilter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
				ssrRenderList([
					"upcoming",
					"available",
					"ended",
					"unverified"
				], (state) => {
					_push(`<option${ssrRenderAttr("value", state)} data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(availabilityFilter.value) ? ssrLooseContain(availabilityFilter.value, state) : ssrLooseEqual(availabilityFilter.value, state)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("realContent." + state))}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			_push(`</div>`);
			if (__props.section === "skins") {
				_push(`<div class="skin-gallery-tools surface" data-v-a93b768d><p data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.004"))}</p><label data-v-a93b768d>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-a93b768d><option value="" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "") : ssrLooseEqual(filter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><option value="skin" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "skin") : ssrLooseEqual(filter.value, "skin")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("content.005"))}</option><option value="event" data-v-a93b768d${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "event") : ssrLooseEqual(filter.value, "event")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("content.006"))}</option></select></label>`);
				if (followed.value.length) _push(`<p data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.007"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(followed.value, (game) => {
					_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.008"))} ${ssrInterpolate(game)}</button>`);
				});
				_push(`<!--]--><!--[-->`);
				ssrRenderList(contentFollows.value, (target) => {
					_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.008"))} ${ssrInterpolate(target.reference)}</button>`);
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-a93b768d>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!articles.value && !error.value) _push(`<p role="status" data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else if (articles.value && !visible.value.length) _push(`<p role="status" data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.010"))}</p>`);
			else _push(`<!---->`);
			_push(`<section class="editorial-grid" data-v-a93b768d><!--[-->`);
			ssrRenderList(visible.value, (article) => {
				_push(`<article class="surface editorial-card space-y-3" data-v-a93b768d><p class="eyebrow" data-v-a93b768d>${ssrInterpolate(article.game || _ctx.$t("common." + __props.section))} `);
				if (__props.section === "skins" && article.is_sample !== true && article.verified) _push(`<span data-v-a93b768d> · ${ssrInterpolate(_ctx.$t("content.011"))}</span>`);
				else _push(`<!---->`);
				_push(`</p>`);
				if (article.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, {
					slug: article.slug,
					cover: ""
				}, null, _parent));
				else _push(ssrRenderComponent(MediaCover_default, {
					src: article.image,
					alt: article.image_alt,
					title: article.title,
					credit: article.image_credit || void 0
				}, null, _parent));
				_push(`<h2 data-v-a93b768d>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: article.studio ? "/pages/" + article.slug : unref(publicDetailRoute)("news", article.slug, article.localized_slug) }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(article.title)}`);
						else return [createTextVNode(toDisplayString(article.title), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</h2><p data-v-a93b768d>${ssrInterpolate(article.summary)}</p>`);
				if (article.is_sample !== true) _push(ssrRenderComponent(MediaGallery_default, {
					assets: article.assets,
					title: article.title
				}, null, _parent));
				else _push(`<!---->`);
				if ([
					"skin",
					"event",
					"promotion"
				].includes(article.category)) _push(`<p class="status-badge"${ssrRenderAttr("data-availability", articleStatus(article))} data-v-a93b768d>${ssrInterpolate(_ctx.$t("realContent." + articleStatus(article)))}</p>`);
				else _push(`<!---->`);
				if (article.release_date) {
					_push(`<p data-v-a93b768d>${ssrInterpolate(_ctx.$t("realContent.dateOnly"))}: ${ssrInterpolate(article.release_date)}`);
					if (article.sale_end_date) _push(`<!--[--> – ${ssrInterpolate(article.sale_end_date)}<!--]-->`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else _push(`<!---->`);
				if (article.starts_at) {
					_push(`<p data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.012"))} ${ssrInterpolate(unref(thaiDate)(article.starts_at))} `);
					if (article.ends_at) _push(`<span data-v-a93b768d> · ${ssrInterpolate(_ctx.$t("content.013"))} ${ssrInterpolate(unref(thaiDate)(article.ends_at))}</span>`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else _push(`<!---->`);
				if (article.region) _push(`<p data-v-a93b768d>${ssrInterpolate(_ctx.$t("ui.region"))} ${ssrInterpolate(article.region)}</p>`);
				else _push(`<!---->`);
				_push(`<details${ssrIncludeBooleanAttr(unref(route).query.article === article.slug) ? " open" : ""} data-v-a93b768d><summary data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.014"))}</summary><p class="prose-text" data-v-a93b768d>${ssrInterpolate(article.body)}</p></details>`);
				if (article.is_sample !== true) {
					_push(`<!--[-->`);
					if (article.source_url) _push(`<a${ssrRenderAttr("href", article.source_url)} target="_blank" rel="noopener noreferrer" data-v-a93b768d>${ssrInterpolate(_ctx.$t("content.015"))}</a>`);
					else _push(`<!---->`);
					if (__props.section === "skins" && article.game && unref(session).account?.role === "customer") {
						_push(`<div class="article-actions" data-v-a93b768d><button type="button"${ssrRenderAttr("aria-pressed", follows(article.game))}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-a93b768d>${ssrInterpolate(follows(article.game) ? _ctx.$t("content.008") : _ctx.$t("content.016"))} ${ssrInterpolate(article.game)}</button>`);
						if (article.game_id) {
							_push(`<!--[-->`);
							if (article.character_name) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", tracks({
								game_id: article.game_id,
								kind: "character",
								reference: article.character_name
							}))} data-v-a93b768d>${ssrInterpolate(_ctx.$t("realContent.followCharacter"))} · ${ssrInterpolate(article.character_name)}</button>`);
							else _push(`<!---->`);
							if (["skin", "event"].includes(article.category)) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", tracks({
								game_id: article.game_id,
								kind: article.category,
								reference: article.slug
							}))} data-v-a93b768d>${ssrInterpolate(_ctx.$t("realContent.followItem"))}</button>`);
							else _push(`<!---->`);
							_push(`<!--]-->`);
						} else _push(`<!---->`);
						_push(`</div>`);
					} else if (__props.section === "skins" && !unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("content.017"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("content.017")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]--></section><!--]-->`);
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
var Content_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Content_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-a93b768d"]]);
export { Content_default as default };
