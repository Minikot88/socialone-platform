import { createTextVNode, createVNode, defineComponent, mergeModels, mergeProps, resolveComponent, toDisplayString, unref, useModel, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderComponent } from "vue/server-renderer";
import { M as money, o as Button_default } from "../entry-server.js";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default } from "./dialog-D7oEje0W.js";
// src/components/ServicePreviewDialog.vue?vue&type=script&setup=true&lang.ts
var ServicePreviewDialog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ServicePreviewDialog",
	__ssrInlineRender: true,
	props: /*@__PURE__*/ mergeModels({ picked: {} }, {
		"open": {
			type: Boolean,
			required: true
		},
		"openModifiers": {}
	}),
	emits: ["update:open"],
	setup(__props) {
		const open = useModel(__props, "open");
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(ssrRenderComponent(unref(Dialog_default), mergeProps({
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(unref(DialogHeader_default), null, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) {
											_push(ssrRenderComponent(unref(DialogTitle_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(__props.picked.name)}`);
													else return [createTextVNode(toDisplayString(__props.picked.name), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
											_push(ssrRenderComponent(unref(DialogDescription_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.015"))}`);
													else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
										} else return [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(__props.picked.name), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
											_: 1
										})];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`<p${_scopeId}>${ssrInterpolate(__props.picked.platform)} · ${ssrInterpolate(__props.picked.category)}<br${_scopeId}>${ssrInterpolate(__props.picked.price ? unref(money)(__props.picked.price) : "")} / ${ssrInterpolate(__props.picked.unit)}</p>`);
								_push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.017"))}`);
												else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)];
											}),
											_: 1
										}, _parent, _scopeId));
										else return [createVNode(_component_LocaleLink, { to: "/login" }, {
											default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
											_: 1
										})];
									}),
									_: 1
								}, _parent, _scopeId));
							} else return [
								createVNode(unref(DialogHeader_default), null, {
									default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(__props.picked.name), 1)]),
										_: 1
									}), createVNode(unref(DialogDescription_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
										_: 1
									})]),
									_: 1
								}),
								createVNode("p", null, [
									createTextVNode(toDisplayString(__props.picked.platform) + " · " + toDisplayString(__props.picked.category), 1),
									createVNode("br"),
									createTextVNode(toDisplayString(__props.picked.price ? unref(money)(__props.picked.price) : "") + " / " + toDisplayString(__props.picked.unit), 1)
								]),
								createVNode(unref(Button_default), { "as-child": "" }, {
									default: withCtx(() => [createVNode(_component_LocaleLink, { to: "/login" }, {
										default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
										_: 1
									})]),
									_: 1
								})
							];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(__props.picked.name), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
									_: 1
								})]),
								_: 1
							}),
							createVNode("p", null, [
								createTextVNode(toDisplayString(__props.picked.platform) + " · " + toDisplayString(__props.picked.category), 1),
								createVNode("br"),
								createTextVNode(toDisplayString(__props.picked.price ? unref(money)(__props.picked.price) : "") + " / " + toDisplayString(__props.picked.unit), 1)
							]),
							createVNode(unref(Button_default), { "as-child": "" }, {
								default: withCtx(() => [createVNode(_component_LocaleLink, { to: "/login" }, {
									default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
									_: 1
								})]),
								_: 1
							})
						]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
		};
	}
});
// src/components/ServicePreviewDialog.vue
var _sfc_setup = ServicePreviewDialog_vue_vue_type_script_setup_true_lang_default.setup;
ServicePreviewDialog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ServicePreviewDialog.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var ServicePreviewDialog_default = ServicePreviewDialog_vue_vue_type_script_setup_true_lang_default;
export { ServicePreviewDialog_default as default };
