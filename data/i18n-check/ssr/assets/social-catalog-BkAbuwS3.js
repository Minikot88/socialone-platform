import { computed, createVNode, defineComponent, mergeProps, resolveDynamicComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderVNode } from "vue/server-renderer";
import { AtSign, Camera, Facebook, Gamepad2, Globe2, MessageCircle, Music2, Network, ShoppingBag, Twitch, Youtube } from "lucide-vue-next";
// src/components/PlatformIcon.vue?vue&type=script&setup=true&lang.ts
var PlatformIcon_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PlatformIcon",
	__ssrInlineRender: true,
	props: { platform: {} },
	setup(__props) {
		const props = __props;
		const icons = {
			Facebook,
			Instagram: Camera,
			YouTube: Youtube,
			TikTok: Music2,
			X: AtSign,
			Twitch,
			LINE: MessageCircle,
			Shopee: ShoppingBag,
			Roblox: Gamepad2,
			Kick: Gamepad2,
			Web: Globe2
		};
		const icon = computed(() => icons[props.platform] || Network);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<span${ssrRenderAttrs(mergeProps({
				class: "platform-icon",
				"data-platform": __props.platform,
				"aria-hidden": "true"
			}, _attrs))}>`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(icon.value), { size: 22 }, null), _parent);
			_push(`</span>`);
		};
	}
});
// src/components/PlatformIcon.vue
var _sfc_setup = PlatformIcon_vue_vue_type_script_setup_true_lang_default.setup;
PlatformIcon_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/PlatformIcon.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PlatformIcon_default = PlatformIcon_vue_vue_type_script_setup_true_lang_default;
export { PlatformIcon_default as t };
