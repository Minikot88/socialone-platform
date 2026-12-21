import { computed, createTextVNode, defineComponent, mergeProps, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { B as sampleLabel, G as _plugin_vue_export_helper_default, M as useRecentShopViews, Y as money, _ as EditorialSample_default, et as stripLocale, g as MediaCover_default, it as usePublicData, j as useSession } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as MediaGallery_default } from "./MediaGallery-BmDjDZTb.js";
// src/pages/DocumentDetail.vue?vue&type=script&setup=true&lang.ts
var DocumentDetail_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DocumentDetail",
	__ssrInlineRender: true,
	props: { domain: {} },
	setup(__props) {
		const props = __props;
		const snapshot = usePublicData();
		const route = useRoute();
		const session = useSession();
		useRecentShopViews();
		const detail = computed(() => snapshot.value?.detail);
		const isSampleArticle = computed(() => props.domain === "news" && detail.value?.is_sample === true);
		const isSampleProduct = computed(() => props.domain === "shop" && detail.value?.is_sample === true);
		const activeLocale = computed(() => String(route.params.locale || "th"));
		computed(() => {
			const data = snapshot.value;
			const product = detail.value;
			const routeRef = route.params.sku;
			if (props.domain !== "shop" || session.account?.role !== "customer" || !data || !product || data.page !== "shop" || data.locale !== activeLocale.value || stripLocale(route.path).split("/").filter(Boolean).length !== 2 || typeof routeRef !== "string" || !Number.isSafeInteger(product.id) || (product.id ?? 0) <= 0 || typeof product.sku !== "string" || product.stock === void 0 || product.stock <= 0) return null;
			const canonicalRef = data.canonical_path?.split("/").at(-1);
			return routeRef === product.sku || routeRef === canonicalRef ? product.id : null;
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<article${ssrRenderAttrs(mergeProps({ class: "surface detail-panel space-y-4" }, _attrs))} data-v-ba854801>`);
			if (isSampleArticle.value) _push(ssrRenderComponent(EditorialSample_default, { slug: detail.value?.slug }, null, _parent));
			else _push(`<!---->`);
			_push(`<h1 data-v-ba854801>${ssrInterpolate(detail.value?.name || detail.value?.title || _ctx.$t("common.notFound"))}</h1>`);
			if (isSampleProduct.value) _push(`<small class="product-sample-label" data-v-ba854801>${ssrInterpolate(unref(sampleLabel)(activeLocale.value))}</small>`);
			else _push(`<!---->`);
			if (!isSampleArticle.value && detail.value?.image) _push(ssrRenderComponent(MediaCover_default, {
				src: detail.value.image,
				alt: detail.value.image_alt,
				title: detail.value.name || detail.value.title || "SocialOne",
				credit: detail.value.image_credit || void 0
			}, null, _parent));
			else _push(`<!---->`);
			if (!isSampleArticle.value) _push(ssrRenderComponent(MediaGallery_default, {
				assets: detail.value?.assets,
				title: detail.value?.name || detail.value?.title || "SocialOne"
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<p data-v-ba854801>${ssrInterpolate(detail.value?.description || detail.value?.summary)}</p>`);
			if (detail.value?.body) _push(`<p class="prose-text" data-v-ba854801>${ssrInterpolate(detail.value.body)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.price) _push(`<p data-v-ba854801><bdi class="detail-price" data-v-ba854801>${ssrInterpolate(unref(money)(detail.value.price))}</bdi> · ${ssrInterpolate(_ctx.$t("common.testWallet"))}</p>`);
			else _push(`<!---->`);
			if (detail.value?.platform) _push(`<p data-v-ba854801>${ssrInterpolate(detail.value.platform)} · ${ssrInterpolate(detail.value.region)} · ${ssrInterpolate(detail.value.sku)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.stock !== void 0) _push(`<p data-v-ba854801>${ssrInterpolate(_ctx.$t("ui.stock"))} ${ssrInterpolate(detail.value.stock)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.warranty) _push(`<p data-v-ba854801>${ssrInterpolate(detail.value.warranty)}</p>`);
			else _push(`<!---->`);
			if (detail.value?.publish_at) _push(`<time${ssrRenderAttr("datetime", detail.value.publish_at)} data-v-ba854801>${ssrInterpolate(detail.value.publish_at.slice(0, 10))}</time>`);
			else _push(`<!---->`);
			if (!isSampleArticle.value && detail.value?.source_url) _push(`<p class="detail-source" data-v-ba854801><a${ssrRenderAttr("href", detail.value.source_url)} rel="noopener noreferrer" data-v-ba854801>${ssrInterpolate(detail.value.source_url)}</a></p>`);
			else _push(`<!---->`);
			if (__props.domain === "shop") _push(ssrRenderComponent(_component_LocaleLink, { to: {
				path: "/shop",
				query: {
					q: detail.value?.sku,
					exact_sku: "1"
				}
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
var DocumentDetail_default = /*#__PURE__*/ _plugin_vue_export_helper_default(DocumentDetail_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-ba854801"]]);
export { DocumentDetail_default as default };
