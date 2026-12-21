import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, openBlock, resolveDynamicComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList, ssrRenderSlot, ssrRenderVNode } from "vue/server-renderer";
import { ArrowRight } from "lucide-vue-next";
import { G as _plugin_vue_export_helper_default, K as LocaleLink_default, O as OfficialGameLogo_default } from "../entry-server.js";
// src/components/GameCatalogGrid.vue?vue&type=script&setup=true&lang.ts
var GameCatalogGrid_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameCatalogGrid",
	__ssrInlineRender: true,
	props: { items: {} },
	setup(__props) {
		const props = __props;
		const byArt = computed(() => [...props.items.filter((game) => game.artwork?.role === "logo"), ...props.items.filter((game) => game.artwork?.role !== "logo")]);
		return (_ctx, _push, _parent, _attrs) => {
			if (__props.items.length) {
				_push(`<section${ssrRenderAttrs(mergeProps({
					class: "catalog-game-grid",
					"aria-label": _ctx.$t("common.games")
				}, _attrs))} data-v-b7e2de3c><!--[-->`);
				ssrRenderList(byArt.value, (game) => {
					_push(`<article class="catalog-game-tile"${ssrRenderAttr("data-game-id", game.id)} data-v-b7e2de3c>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(game.to ? LocaleLink_default : "div"), {
						to: game.to,
						class: "catalog-game-tile-main",
						title: game.name
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<div class="catalog-game-tile-media" data-v-b7e2de3c${_scopeId}>`);
								_push(ssrRenderComponent(OfficialGameLogo_default, {
									logo: game.artwork,
									name: game.name,
									decorative: ""
								}, null, _parent, _scopeId));
								if (game.artwork?.owner_name) _push(`<span class="sr-only" data-v-b7e2de3c${_scopeId}>${ssrInterpolate(game.artwork.owner_name)}</span>`);
								else _push(`<!---->`);
								_push(`</div><div class="catalog-game-tile-info" data-v-b7e2de3c${_scopeId}><h3 dir="auto" data-v-b7e2de3c${_scopeId}>${ssrInterpolate(game.name)} `);
								if (game.note) _push(`<small data-v-b7e2de3c${_scopeId}>${ssrInterpolate(game.note)}</small>`);
								else _push(`<!---->`);
								_push(`</h3><p dir="auto" data-v-b7e2de3c${_scopeId}>${ssrInterpolate(game.availability)}</p></div><span class="catalog-game-tile-footer" data-v-b7e2de3c${_scopeId}>`);
								if (game.to) {
									_push(`<!--[-->${ssrInterpolate(_ctx.$t("common.details"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 14,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`<!--]-->`);
								} else _push(`<!---->`);
								_push(`</span>`);
							} else return [
								createVNode("div", { class: "catalog-game-tile-media" }, [createVNode(OfficialGameLogo_default, {
									logo: game.artwork,
									name: game.name,
									decorative: ""
								}, null, 8, ["logo", "name"]), game.artwork?.owner_name ? (openBlock(), createBlock("span", {
									key: 0,
									class: "sr-only"
								}, toDisplayString(game.artwork.owner_name), 1)) : createCommentVNode("", true)]),
								createVNode("div", { class: "catalog-game-tile-info" }, [createVNode("h3", { dir: "auto" }, [createTextVNode(toDisplayString(game.name) + " ", 1), game.note ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(game.note), 1)) : createCommentVNode("", true)]), createVNode("p", { dir: "auto" }, toDisplayString(game.availability), 1)]),
								createVNode("span", { class: "catalog-game-tile-footer" }, [game.to ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(toDisplayString(_ctx.$t("common.details")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 14,
									"aria-hidden": "true"
								})], 64)) : createCommentVNode("", true)])
							];
						}),
						_: 2
					}), _parent);
					if (_ctx.$slots.action) {
						_push(`<div class="catalog-game-tile-actions" data-v-b7e2de3c>`);
						ssrRenderSlot(_ctx.$slots, "action", { game }, null, _push, _parent);
						_push(`</div>`);
					} else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/GameCatalogGrid.vue
var _sfc_setup = GameCatalogGrid_vue_vue_type_script_setup_true_lang_default.setup;
GameCatalogGrid_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameCatalogGrid.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var GameCatalogGrid_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameCatalogGrid_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-b7e2de3c"]]);
export { GameCatalogGrid_default as t };
