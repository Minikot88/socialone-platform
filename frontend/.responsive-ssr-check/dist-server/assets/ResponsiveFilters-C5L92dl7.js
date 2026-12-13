import { createTextVNode, createVNode, defineComponent, mergeProps, ref, renderSlot, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrInterpolate, ssrRenderComponent, ssrRenderSlot } from "vue/server-renderer";
import { useMediaQuery } from "@vueuse/core";
import { SlidersHorizontal } from "lucide-vue-next";
import { a as DialogContent_default, n as DialogTitle_default, o as DialogClose_default, r as DialogHeader_default, s as Dialog_default, t as DialogTrigger_default } from "./dialog-SoxxD3pG.js";
import { x as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/components/ResponsiveFilters.vue?vue&type=script&setup=true&lang.ts
var ResponsiveFilters_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ResponsiveFilters",
	__ssrInlineRender: true,
	props: { title: {} },
	setup(__props) {
		const compact = useMediaQuery("(max-width: 44rem)");
		const open = ref(false);
		function close() {
			open.value = false;
		}
		watch(compact, close);
		return (_ctx, _push, _parent, _attrs) => {
			if (unref(compact)) _push(ssrRenderComponent(unref(Dialog_default), mergeProps({
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, _attrs), {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(DialogTrigger_default), { "as-child": "" }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`<button class="filter-launcher" type="button" data-v-2d17a5c0${_scopeId}>`);
									_push(ssrRenderComponent(unref(SlidersHorizontal), {
										size: 18,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`${ssrInterpolate(__props.title)}</button>`);
								} else return [createVNode("button", {
									class: "filter-launcher",
									type: "button"
								}, [createVNode(unref(SlidersHorizontal), {
									size: 18,
									"aria-hidden": "true"
								}), createTextVNode(toDisplayString(__props.title), 1)])];
							}),
							_: 1
						}, _parent, _scopeId));
						_push(ssrRenderComponent(unref(DialogContent_default), {
							class: "filter-sheet",
							"aria-describedby": void 0
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(DialogHeader_default), null, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) _push(ssrRenderComponent(unref(DialogTitle_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(__props.title)}`);
													else return [createTextVNode(toDisplayString(__props.title), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
											else return [createVNode(unref(DialogTitle_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(__props.title), 1)]),
												_: 1
											})];
										}),
										_: 1
									}, _parent, _scopeId));
									ssrRenderSlot(_ctx.$slots, "default", { close }, null, _push, _parent, _scopeId);
									_push(ssrRenderComponent(unref(DialogClose_default), { "as-child": "" }, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) _push(`<button type="button" class="filter-dismiss" data-v-2d17a5c0${_scopeId}>${ssrInterpolate(_ctx.$t("common.close"))}</button>`);
											else return [createVNode("button", {
												type: "button",
												class: "filter-dismiss"
											}, toDisplayString(_ctx.$t("common.close")), 1)];
										}),
										_: 1
									}, _parent, _scopeId));
								} else return [
									createVNode(unref(DialogHeader_default), null, {
										default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(__props.title), 1)]),
											_: 1
										})]),
										_: 1
									}),
									renderSlot(_ctx.$slots, "default", { close }, void 0, true),
									createVNode(unref(DialogClose_default), { "as-child": "" }, {
										default: withCtx(() => [createVNode("button", {
											type: "button",
											class: "filter-dismiss"
										}, toDisplayString(_ctx.$t("common.close")), 1)]),
										_: 1
									})
								];
							}),
							_: 3
						}, _parent, _scopeId));
					} else return [createVNode(unref(DialogTrigger_default), { "as-child": "" }, {
						default: withCtx(() => [createVNode("button", {
							class: "filter-launcher",
							type: "button"
						}, [createVNode(unref(SlidersHorizontal), {
							size: 18,
							"aria-hidden": "true"
						}), createTextVNode(toDisplayString(__props.title), 1)])]),
						_: 1
					}), createVNode(unref(DialogContent_default), {
						class: "filter-sheet",
						"aria-describedby": void 0
					}, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(__props.title), 1)]),
									_: 1
								})]),
								_: 1
							}),
							renderSlot(_ctx.$slots, "default", { close }, void 0, true),
							createVNode(unref(DialogClose_default), { "as-child": "" }, {
								default: withCtx(() => [createVNode("button", {
									type: "button",
									class: "filter-dismiss"
								}, toDisplayString(_ctx.$t("common.close")), 1)]),
								_: 1
							})
						]),
						_: 3
					})];
				}),
				_: 3
			}, _parent));
			else ssrRenderSlot(_ctx.$slots, "default", { close }, null, _push, _parent);
		};
	}
});
// src/components/ResponsiveFilters.vue
var _sfc_setup = ResponsiveFilters_vue_vue_type_script_setup_true_lang_default.setup;
ResponsiveFilters_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ResponsiveFilters.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var ResponsiveFilters_default = /*#__PURE__*/ _plugin_vue_export_helper_default(ResponsiveFilters_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-2d17a5c0"]]);
export { ResponsiveFilters_default as t };
