import { createTextVNode, mergeProps, resolveComponent, toDisplayString, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { G as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/pages/NotFound.vue
var _sfc_main = {};
function _sfc_ssrRender(_ctx, _push, _parent, _attrs) {
	const _component_LocaleLink = resolveComponent("LocaleLink");
	_push(`<section${ssrRenderAttrs(mergeProps({
		class: "empty-panel not-found",
		"aria-labelledby": "not-found-title"
	}, _attrs))} data-v-e176d99e><div class="not-found__copy" data-v-e176d99e><p class="not-found__code" aria-hidden="true" data-v-e176d99e>404</p><h1 id="not-found-title" data-v-e176d99e>${ssrInterpolate(_ctx.$t("common.notFound"))}</h1></div>`);
	_push(ssrRenderComponent(_component_LocaleLink, {
		class: "not-found__home",
		to: "/"
	}, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`${ssrInterpolate(_ctx.$t("common.backHome"))}`);
			else return [createTextVNode(toDisplayString(_ctx.$t("common.backHome")), 1)];
		}),
		_: 1
	}, _parent));
	_push(`</section>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/NotFound.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var NotFound_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender], ["__scopeId", "data-v-e176d99e"]]);
export { NotFound_default as default };
