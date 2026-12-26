import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, onMounted, openBlock, ref, renderList, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { Search } from "lucide-vue-next";
import { useRoute } from "vue-router";
import { f as api, m as money, n as EmptyPanel_default, o as MediaCover_default, r as Button_default, u as usePublicData } from "../entry-server.js";
import { a as Dialog_default, i as DialogContent_default, n as DialogHeader_default, r as DialogDescription_default, t as DialogTitle_default } from "./dialog-BPs2eV56.js";
// src/pages/PublicCatalog.vue?vue&type=script&setup=true&lang.ts
var PublicCatalog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PublicCatalog",
	__ssrInlineRender: true,
	props: { domain: {} },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const category = ref("");
		const snapshot = usePublicData();
		const rows = ref(snapshot.value?.catalog[props.domain]);
		const error = ref("");
		const picked = ref();
		const detail = ref();
		const open = ref(false);
		const visible = computed(() => rows.value?.filter((x) => (!category.value || (x.category || x.platform) === category.value) && [
			x.name,
			x.category,
			x.platform
		].join(" ").toLowerCase().includes(query.value.toLowerCase())) || []);
		const categories = computed(() => [...new Set(rows.value?.map((x) => x.category || x.platform).filter((x) => !!x) || [])]);
		async function pick(item) {
			picked.value = item;
			detail.value = void 0;
			open.value = true;
			error.value = "";
			if (props.domain === "games") try {
				detail.value = await api("market/games/" + item.id);
			} catch (e) {
				error.value = e.message;
			}
		}
		onMounted(async () => {
			if (snapshot.value) return;
			try {
				rows.value = (await api("market/catalog"))[props.domain];
			} catch (e) {
				error.value = e.message;
			}
		});
		watch(snapshot, (data) => {
			if (data) rows.value = data.catalog[props.domain];
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="catalog-heading"><p class="eyebrow">${ssrInterpolate(__props.domain === "games" ? "SOCIALONE GAME STORE" : "CONNECT YOUR DIGITAL WORLD")}</p><h1>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common." + __props.domain))}</h1><p>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("publicCatalog.001") : _ctx.$t("publicCatalog.002"))}</p></div><div class="catalog-tools"><label><span class="sr-only">${ssrInterpolate(_ctx.$t("common.search"))}${ssrInterpolate(__props.domain === "games" ? _ctx.$t("assetManager.006") : _ctx.$t("providerCatalog.003"))}</span>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("publicCatalog.003"))}></label><label>${ssrInterpolate(_ctx.$t("portal.014"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
			ssrRenderList(categories.value, (c) => {
				_push(`<option${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}>${ssrInterpolate(c)}</option>`);
			});
			_push(`<!--]--></select></label></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!rows.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("publicCatalog.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<div class="section-heading"><h2>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("publicCatalog.005") : _ctx.$t("publicCatalog.006"))}</h2><span>${ssrInterpolate(visible.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</span></div><section class="game-card-grid"><!--[-->`);
			ssrRenderList(visible.value, (item) => {
				_push(`<article class="visual-card">`);
				_push(ssrRenderComponent(MediaCover_default, {
					src: item.image,
					alt: item.image_alt,
					title: item.name,
					kind: __props.domain === "games" ? "24TERM" : item.platform
				}, null, _parent));
				_push(`<div class="visual-card-body"><h2>`);
				if (__props.domain === "games") _push(ssrRenderComponent(_component_LocaleLink, { to: "/games/" + (item.localized_slug || item.id) }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(item.name)}`);
						else return [createTextVNode(toDisplayString(item.name), 1)];
					}),
					_: 2
				}, _parent));
				else _push(`<span>${ssrInterpolate(item.name)}</span>`);
				_push(`</h2><p>${ssrInterpolate(item.category)}</p>`);
				if (item.price !== null) _push(`<p>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("common.fromPrice") : _ctx.$t("publicCatalog.007"))} ${ssrInterpolate(unref(money)(item.price))} ${ssrInterpolate(item.unit ? "/ " + item.unit : "")}</p>`);
				else _push(`<p>${ssrInterpolate(_ctx.$t("publicCatalog.008"))}</p>`);
				_push(ssrRenderComponent(unref(Button_default), {
					class: "mt-3 w-full",
					variant: "outline",
					onClick: ($event) => pick(item)
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(__props.domain === "games" ? _ctx.$t("publicCatalog.009") : _ctx.$t("publicCatalog.010"))}`);
						else return [createTextVNode(toDisplayString(__props.domain === "games" ? _ctx.$t("publicCatalog.009") : _ctx.$t("publicCatalog.010")), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</div></article>`);
			});
			_push(`<!--]--></section>`);
			if (rows.value && !visible.value.length) _push(ssrRenderComponent(EmptyPanel_default, {
				title: _ctx.$t("publicCatalog.011"),
				description: _ctx.$t("publicCatalog.012"),
				to: "/games",
				action: _ctx.$t("publicCatalog.013")
			}, null, _parent));
			else _push(`<!---->`);
			_push(ssrRenderComponent(unref(Dialog_default), {
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(unref(DialogHeader_default), null, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) {
											_push(ssrRenderComponent(unref(DialogTitle_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(picked.value?.name)}`);
													else return [createTextVNode(toDisplayString(picked.value?.name), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
											_push(ssrRenderComponent(unref(DialogDescription_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(__props.domain === "games" ? _ctx.$t("publicCatalog.014") : _ctx.$t("publicCatalog.015"))}`);
													else return [createTextVNode(toDisplayString(__props.domain === "games" ? _ctx.$t("publicCatalog.014") : _ctx.$t("publicCatalog.015")), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
										} else return [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(__props.domain === "games" ? _ctx.$t("publicCatalog.014") : _ctx.$t("publicCatalog.015")), 1)]),
											_: 1
										})];
									}),
									_: 1
								}, _parent, _scopeId));
								if (error.value) _push(`<p role="alert"${_scopeId}>${ssrInterpolate(error.value)}</p>`);
								else _push(`<!---->`);
								if (__props.domain === "games" && !detail.value && !error.value) _push(`<p role="status"${_scopeId}>${ssrInterpolate(_ctx.$t("publicCatalog.016"))}</p>`);
								else _push(`<!---->`);
								if (detail.value && !detail.value.packages.length) _push(`<p role="status"${_scopeId}>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</p>`);
								else _push(`<!---->`);
								_push(`<p${_scopeId}>${ssrInterpolate(detail.value?.description)}</p>`);
								if (detail.value?.packages.length) {
									_push(`<ul class="package-list"${_scopeId}><!--[-->`);
									ssrRenderList(detail.value.packages, (p) => {
										_push(`<li${_scopeId}><span${_scopeId}>${ssrInterpolate(p.name)}</span><strong${_scopeId}>${ssrInterpolate(unref(money)(p.retail))}</strong></li>`);
									});
									_push(`<!--]--></ul>`);
								} else _push(`<!---->`);
								if (__props.domain === "services") _push(`<p${_scopeId}>${ssrInterpolate(picked.value?.platform)} · ${ssrInterpolate(picked.value?.category)}<br${_scopeId}>${ssrInterpolate(picked.value?.price ? unref(money)(picked.value.price) : "")} / ${ssrInterpolate(picked.value?.unit)}</p>`);
								else _push(`<!---->`);
								if (__props.domain === "services" || detail.value?.packages.length) _push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: {
											path: "/login",
											query: __props.domain === "games" ? { game: picked.value?.id } : {}
										} }, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.017"))}`);
												else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)];
											}),
											_: 1
										}, _parent, _scopeId));
										else return [createVNode(_component_LocaleLink, { to: {
											path: "/login",
											query: __props.domain === "games" ? { game: picked.value?.id } : {}
										} }, {
											default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
											_: 1
										}, 8, ["to"])];
									}),
									_: 1
								}, _parent, _scopeId));
								else _push(`<!---->`);
							} else return [
								createVNode(unref(DialogHeader_default), null, {
									default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
										_: 1
									}), createVNode(unref(DialogDescription_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(__props.domain === "games" ? _ctx.$t("publicCatalog.014") : _ctx.$t("publicCatalog.015")), 1)]),
										_: 1
									})]),
									_: 1
								}),
								error.value ? (openBlock(), createBlock("p", {
									key: 0,
									role: "alert"
								}, toDisplayString(error.value), 1)) : createCommentVNode("", true),
								__props.domain === "games" && !detail.value && !error.value ? (openBlock(), createBlock("p", {
									key: 1,
									role: "status"
								}, toDisplayString(_ctx.$t("publicCatalog.016")), 1)) : createCommentVNode("", true),
								detail.value && !detail.value.packages.length ? (openBlock(), createBlock("p", {
									key: 2,
									role: "status"
								}, toDisplayString(_ctx.$t("gameDetail.001")), 1)) : createCommentVNode("", true),
								createVNode("p", null, toDisplayString(detail.value?.description), 1),
								detail.value?.packages.length ? (openBlock(), createBlock("ul", {
									key: 3,
									class: "package-list"
								}, [(openBlock(true), createBlock(Fragment, null, renderList(detail.value.packages, (p) => {
									return openBlock(), createBlock("li", { key: p.id }, [createVNode("span", null, toDisplayString(p.name), 1), createVNode("strong", null, toDisplayString(unref(money)(p.retail)), 1)]);
								}), 128))])) : createCommentVNode("", true),
								__props.domain === "services" ? (openBlock(), createBlock("p", { key: 4 }, [
									createTextVNode(toDisplayString(picked.value?.platform) + " · " + toDisplayString(picked.value?.category), 1),
									createVNode("br"),
									createTextVNode(toDisplayString(picked.value?.price ? unref(money)(picked.value.price) : "") + " / " + toDisplayString(picked.value?.unit), 1)
								])) : createCommentVNode("", true),
								__props.domain === "services" || detail.value?.packages.length ? (openBlock(), createBlock(unref(Button_default), {
									key: 5,
									"as-child": ""
								}, {
									default: withCtx(() => [createVNode(_component_LocaleLink, { to: {
										path: "/login",
										query: __props.domain === "games" ? { game: picked.value?.id } : {}
									} }, {
										default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
										_: 1
									}, 8, ["to"])]),
									_: 1
								})) : createCommentVNode("", true)
							];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(__props.domain === "games" ? _ctx.$t("publicCatalog.014") : _ctx.$t("publicCatalog.015")), 1)]),
									_: 1
								})]),
								_: 1
							}),
							error.value ? (openBlock(), createBlock("p", {
								key: 0,
								role: "alert"
							}, toDisplayString(error.value), 1)) : createCommentVNode("", true),
							__props.domain === "games" && !detail.value && !error.value ? (openBlock(), createBlock("p", {
								key: 1,
								role: "status"
							}, toDisplayString(_ctx.$t("publicCatalog.016")), 1)) : createCommentVNode("", true),
							detail.value && !detail.value.packages.length ? (openBlock(), createBlock("p", {
								key: 2,
								role: "status"
							}, toDisplayString(_ctx.$t("gameDetail.001")), 1)) : createCommentVNode("", true),
							createVNode("p", null, toDisplayString(detail.value?.description), 1),
							detail.value?.packages.length ? (openBlock(), createBlock("ul", {
								key: 3,
								class: "package-list"
							}, [(openBlock(true), createBlock(Fragment, null, renderList(detail.value.packages, (p) => {
								return openBlock(), createBlock("li", { key: p.id }, [createVNode("span", null, toDisplayString(p.name), 1), createVNode("strong", null, toDisplayString(unref(money)(p.retail)), 1)]);
							}), 128))])) : createCommentVNode("", true),
							__props.domain === "services" ? (openBlock(), createBlock("p", { key: 4 }, [
								createTextVNode(toDisplayString(picked.value?.platform) + " · " + toDisplayString(picked.value?.category), 1),
								createVNode("br"),
								createTextVNode(toDisplayString(picked.value?.price ? unref(money)(picked.value.price) : "") + " / " + toDisplayString(picked.value?.unit), 1)
							])) : createCommentVNode("", true),
							__props.domain === "services" || detail.value?.packages.length ? (openBlock(), createBlock(unref(Button_default), {
								key: 5,
								"as-child": ""
							}, {
								default: withCtx(() => [createVNode(_component_LocaleLink, { to: {
									path: "/login",
									query: __props.domain === "games" ? { game: picked.value?.id } : {}
								} }, {
									default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
									_: 1
								}, 8, ["to"])]),
								_: 1
							})) : createCommentVNode("", true)
						]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(`<!--]-->`);
		};
	}
});
// src/pages/PublicCatalog.vue
var _sfc_setup = PublicCatalog_vue_vue_type_script_setup_true_lang_default.setup;
PublicCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/PublicCatalog.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PublicCatalog_default = PublicCatalog_vue_vue_type_script_setup_true_lang_default;
export { PublicCatalog_default as default };
