import { defineComponent, mergeProps, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { _ as MediaCover_default } from "../entry-server.js";
// src/components/MediaGallery.vue?vue&type=script&setup=true&lang.ts
var MediaGallery_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MediaGallery",
	__ssrInlineRender: true,
	props: {
		assets: {},
		title: {}
	},
	setup(__props) {
		return (_ctx, _push, _parent, _attrs) => {
			if (__props.assets?.length) {
				_push(`<section${ssrRenderAttrs(mergeProps({
					class: "tile-grid",
					"aria-label": _ctx.$t("realContent.roles.gallery")
				}, _attrs))}><!--[-->`);
				ssrRenderList(__props.assets, (asset) => {
					_push(ssrRenderComponent(MediaCover_default, {
						key: asset.role + asset.url,
						src: asset.url,
						alt: asset.alt,
						title: __props.title,
						credit: asset.owner_name,
						kind: _ctx.$t("realContent.roles." + asset.role),
						contain: [
							"logo",
							"icon",
							"currency"
						].includes(asset.role)
					}, null, _parent));
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/MediaGallery.vue
var _sfc_setup = MediaGallery_vue_vue_type_script_setup_true_lang_default.setup;
MediaGallery_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MediaGallery.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var MediaGallery_default = MediaGallery_vue_vue_type_script_setup_true_lang_default;
export { MediaGallery_default as t };
