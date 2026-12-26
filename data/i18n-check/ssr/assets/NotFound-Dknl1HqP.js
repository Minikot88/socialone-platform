import { createTextVNode, mergeProps, resolveComponent, toDisplayString, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./_plugin-vue_export-helper-DjkACiAr.js";
// src/pages/NotFound.vue
var _sfc_main = {};
function _sfc_ssrRender(_ctx, _push, _parent, _attrs) {
	const _component_LocaleLink = resolveComponent("LocaleLink");
	_push(`<section${ssrRenderAttrs(mergeProps({ class: "empty-panel" }, _attrs))}><h1>${ssrInterpolate(_ctx.$t("common.notFound"))}</h1>`);
	_push(ssrRenderComponent(_component_LocaleLink, { to: "/" }, {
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
var NotFound_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { NotFound_default as default };
