import { computed, createVNode, defineComponent, mergeProps, resolveDynamicComponent, useSSRContext } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { Gamepad2, Layers3, UsersRound } from "lucide-vue-next";
import { x as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/assets/socialone-controller-banner.webp
var socialone_controller_banner_default = "/v4/assets/socialone-controller-banner-AN7WQNUU.webp";
// src/assets/socialone-service-social-media.jpg
var socialone_service_social_media_default = "/v4/assets/socialone-service-social-media-OsDuOnw2.jpg";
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
				src: socialone_controller_banner_default,
				width: 960,
				height: 540,
				icon: Gamepad2
			},
			social: {
				src: socialone_service_social_media_default,
				width: 1200,
				height: 675,
				icon: Layers3
			},
			accounts: {
				src: socialone_controller_banner_default,
				width: 960,
				height: 540,
				icon: UsersRound
			}
		};
		const props = __props;
		const banner = computed(() => artwork[props.market]);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<header${ssrRenderAttrs(mergeProps({
				class: "market-hero",
				"data-market": __props.market
			}, _attrs))} data-v-f5cd7542><div class="market-hero__art" aria-hidden="true" data-v-f5cd7542><img${ssrRenderAttr("src", banner.value.src)}${ssrRenderAttr("width", banner.value.width)}${ssrRenderAttr("height", banner.value.height)} alt="" fetchpriority="high" data-v-f5cd7542></div><div class="market-hero__copy" data-v-f5cd7542><div class="market-hero__brand" data-v-f5cd7542>`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(banner.value.icon), {
				size: 20,
				"aria-hidden": "true"
			}, null), _parent);
			_push(`<bdi data-v-f5cd7542>Social<span data-v-f5cd7542>One</span></bdi></div><h1${ssrRenderAttr("id", __props.headingId)} data-v-f5cd7542>${ssrInterpolate(__props.title)}</h1>`);
			if (__props.description) _push(`<p data-v-f5cd7542>${ssrInterpolate(__props.description)}</p>`);
			else _push(`<!---->`);
			if (__props.trust?.length) {
				_push(`<ul class="${ssrRenderClass([__props.trustClass, "market-hero__trust"])}" role="list" data-v-f5cd7542><!--[-->`);
				ssrRenderList(__props.trust, (item) => {
					_push(`<li data-v-f5cd7542>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
						size: 17,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`<span data-v-f5cd7542>${ssrInterpolate(item.label)}</span></li>`);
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
var MarketHero_default = /*#__PURE__*/ _plugin_vue_export_helper_default(MarketHero_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-f5cd7542"]]);
export { MarketHero_default as t };
