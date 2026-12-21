import { computed, createVNode, defineComponent, mergeProps, resolveDynamicComponent, useSSRContext } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { Gamepad2, Layers3, UsersRound } from "lucide-vue-next";
import { G as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/assets/socialone-market-games.webp
var socialone_market_games_default = "/v4/assets/socialone-market-games-XcklR5FW.webp";
// src/assets/socialone-market-social.webp
var socialone_market_social_default = "/v4/assets/socialone-market-social-cnO4ESO4.webp";
// src/components/MarketHero.vue?vue&type=script&setup=true&lang.ts
var MarketHero_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MarketHero",
	__ssrInlineRender: true,
	props: {
		market: {},
		title: {},
		headingId: {},
		description: {},
		trust: {},
		trustClass: {}
	},
	setup(__props) {
		const artwork = {
			games: {
				src: socialone_market_games_default,
				width: 1152,
				height: 768,
				icon: Gamepad2
			},
			social: {
				src: socialone_market_social_default,
				width: 1152,
				height: 768,
				icon: Layers3
			},
			accounts: {
				src: socialone_market_games_default,
				width: 1152,
				height: 768,
				icon: UsersRound
			}
		};
		const props = __props;
		const banner = computed(() => artwork[props.market]);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<header${ssrRenderAttrs(mergeProps({
				class: "market-hero",
				"data-market": __props.market
			}, _attrs))} data-v-79ff4e2c><div class="market-hero__art" aria-hidden="true" data-v-79ff4e2c><img${ssrRenderAttr("src", banner.value.src)}${ssrRenderAttr("width", banner.value.width)}${ssrRenderAttr("height", banner.value.height)} alt="" fetchpriority="high" data-v-79ff4e2c></div><div class="market-hero__copy" data-v-79ff4e2c><div class="market-hero__brand" data-v-79ff4e2c><span class="market-hero__mark" aria-hidden="true" data-v-79ff4e2c>`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(banner.value.icon), { size: 16 }, null), _parent);
			_push(`</span><bdi data-v-79ff4e2c>Social<span data-v-79ff4e2c>One</span></bdi></div><h1${ssrRenderAttr("id", __props.headingId)} data-v-79ff4e2c>${ssrInterpolate(__props.title)}</h1>`);
			if (__props.description) _push(`<p data-v-79ff4e2c>${ssrInterpolate(__props.description)}</p>`);
			else _push(`<!---->`);
			if (__props.trust?.length) {
				_push(`<ul class="${ssrRenderClass([__props.trustClass, "market-hero__trust"])}" role="list" data-v-79ff4e2c><!--[-->`);
				ssrRenderList(__props.trust, (item) => {
					_push(`<li data-v-79ff4e2c>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
						size: 14,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`<span data-v-79ff4e2c>${ssrInterpolate(item.label)}</span></li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<!---->`);
			_push(`</div></header>`);
		};
	}
});
// src/components/MarketHero.vue
var _sfc_setup = MarketHero_vue_vue_type_script_setup_true_lang_default.setup;
MarketHero_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MarketHero.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var MarketHero_default = /*#__PURE__*/ _plugin_vue_export_helper_default(MarketHero_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-79ff4e2c"]]);
export { MarketHero_default as t };
