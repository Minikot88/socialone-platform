import { computed, createTextVNode, defineComponent, mergeProps, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { m as money, o as MediaCover_default, u as usePublicData } from "../entry-server.js";
// src/pages/DocumentDetail.vue?vue&type=script&setup=true&lang.ts
var DocumentDetail_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DocumentDetail",
	__ssrInlineRender: true,
	props: { domain: {} },
	setup(__props) {
		const snapshot = usePublicData();
		const detail = computed(() => snapshot.value?.detail);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<article${ssrRenderAttrs(mergeProps({ class: "surface space-y-4" }, _attrs))}><h1>${ssrInterpolate(detail.value?.name || detail.value?.title || _ctx.$t("common.notFound"))}</h1>`);
			if (detail.value?.image) _push(ssrRenderComponent(MediaCover_default, {
				src: detail.value.image,
				alt: detail.value.image_alt,
				title: detail.value.name || detail.value.title || "SocialOne"
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<p>${ssrInterpolate(detail.value?.description || detail.value?.summary)}</p>`);
			if (detail.value?.body) _push(`<p class="prose-text">${ssrInterpolate(detail.value.body)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.price) _push(`<p>${ssrInterpolate(unref(money)(detail.value.price))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}</p>`);
			else _push(`<!---->`);
			if (detail.value?.platform) _push(`<p>${ssrInterpolate(detail.value.platform)} · ${ssrInterpolate(detail.value.region)} · ${ssrInterpolate(detail.value.sku)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.stock !== void 0) _push(`<p>${ssrInterpolate(_ctx.$t("ui.stock"))} ${ssrInterpolate(detail.value.stock)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.warranty) _push(`<p>${ssrInterpolate(detail.value.warranty)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.publish_at) _push(`<time${ssrRenderAttr("datetime", detail.value.publish_at)}>${ssrInterpolate(detail.value.publish_at.slice(0, 10))}</time>`);
			else _push(`<!---->`);
			if (detail.value?.source_url) _push(`<p><a${ssrRenderAttr("href", detail.value.source_url)} rel="noopener noreferrer">${ssrInterpolate(detail.value.source_url)}</a></p>`);
			else _push(`<!---->`);
			if (__props.domain === "shop") _push(ssrRenderComponent(_component_LocaleLink, { to: {
				path: "/shop",
				query: { q: detail.value?.sku }
			} }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}`);
					else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			_push(`</article>`);
		};
	}
});
// src/pages/DocumentDetail.vue
var _sfc_setup = DocumentDetail_vue_vue_type_script_setup_true_lang_default.setup;
DocumentDetail_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/DocumentDetail.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var DocumentDetail_default = DocumentDetail_vue_vue_type_script_setup_true_lang_default;
export { DocumentDetail_default as default };
