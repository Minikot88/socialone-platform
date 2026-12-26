import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, onMounted, openBlock, ref, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { ArrowUpRight, Network, Search, ShieldCheck } from "lucide-vue-next";
import { useRoute } from "vue-router";
import { t as PlatformIcon_default } from "./social-catalog-BkAbuwS3.js";
import { f as api, m as money, p as displayLocale, r as Button_default, u as usePublicData } from "../entry-server.js";
import { a as Dialog_default, i as DialogContent_default, n as DialogHeader_default, r as DialogDescription_default, t as DialogTitle_default } from "./dialog-BPs2eV56.js";
// src/pages/SocialCatalog.vue?vue&type=script&setup=true&lang.ts
var SocialCatalog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SocialCatalog",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const snapshot = usePublicData();
		const fallback = ref();
		const error = ref("");
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const platform = ref("");
		const category = ref("");
		const picked = ref();
		const open = ref(false);
		const rows = computed(() => snapshot.value?.catalog.services ?? fallback.value);
		const platforms = computed(() => [...new Set(rows.value?.map((x) => x.platform))].sort());
		const platformRows = computed(() => (rows.value ?? []).filter((x) => !platform.value || x.platform === platform.value));
		const categories = computed(() => [...new Set(platformRows.value.map((x) => x.category))].sort());
		const visible = computed(() => {
			const terms = query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
			return platformRows.value.filter((x) => (!category.value || x.category === category.value) && terms.every((term) => [
				x.service_id,
				x.name,
				x.platform,
				x.category,
				x.description
			].join(" ").toLocaleLowerCase().includes(term)));
		});
		watch(platform, () => {
			category.value = "";
		});
		watch(() => route.query.q, (value) => {
			query.value = typeof value === "string" ? value : "";
		});
		const number = (value) => new Intl.NumberFormat(displayLocale()).format(value);
		function pick(item) {
			picked.value = item;
			open.value = true;
		}
		function clearFilters() {
			platform.value = "";
			category.value = "";
			query.value = "";
		}
		onMounted(async () => {
			if (snapshot.value) return;
			try {
				fallback.value = (await api("market/catalog")).services;
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[--><section class="social-catalog-hero"><div><h1>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("socialCatalog.001"))}</h1><p>${ssrInterpolate(_ctx.$t("socialCatalog.002"))}</p></div><div class="social-hero-icon" aria-hidden="true">`);
			_push(ssrRenderComponent(unref(Network), {
				size: 54,
				"stroke-width": 1.2
			}, null, _parent));
			_push(`</div></section><section class="social-filters"${ssrRenderAttr("aria-label", _ctx.$t("socialCatalog.003"))}><div class="social-search">`);
			_push(ssrRenderComponent(unref(Search), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<label><span class="sr-only">${ssrInterpolate(_ctx.$t("portal.013"))}</span><input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("socialCatalog.004"))}></label></div><label>${ssrInterpolate(_ctx.$t("portal.014"))}<select${ssrRenderAttr("aria-label", _ctx.$t("portal.014"))}><option value=""${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("socialCatalog.005"))}</option><!--[-->`);
			ssrRenderList(categories.value, (value) => {
				_push(`<option${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}>${ssrInterpolate(value)}</option>`);
			});
			_push(`<!--]--></select></label>`);
			if (platforms.value.length) {
				_push(`<div class="platform-filters" role="group"${ssrRenderAttr("aria-label", _ctx.$t("ui.platform"))}>`);
				_push(ssrRenderComponent(unref(Button_default), {
					type: "button",
					variant: "outline",
					"aria-pressed": !platform.value,
					onClick: ($event) => platform.value = ""
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("socialCatalog.006"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.006")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<!--[-->`);
				ssrRenderList(platforms.value, (value) => {
					_push(ssrRenderComponent(unref(Button_default), {
						key: value,
						type: "button",
						variant: "outline",
						"aria-pressed": platform.value === value,
						onClick: ($event) => platform.value = value
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(PlatformIcon_default, { platform: value }, null, _parent, _scopeId));
								_push(`${ssrInterpolate(value)}`);
							} else return [createVNode(PlatformIcon_default, { platform: value }, null, 8, ["platform"]), createTextVNode(toDisplayString(value), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			_push(`</section>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else if (!rows.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("socialCatalog.007"))}</p>`);
			else {
				_push(`<!--[--><div class="section-heading"><h2>${ssrInterpolate(_ctx.$t("publicCatalog.006"))}</h2><span role="status">${ssrInterpolate(number(visible.value.length))} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</span></div>`);
				if (visible.value.length) {
					_push(`<div class="social-offer-grid"><!--[-->`);
					ssrRenderList(visible.value, (item) => {
						_push(`<article class="social-offer"><div class="social-offer-top">`);
						_push(ssrRenderComponent(PlatformIcon_default, { platform: item.platform }, null, _parent));
						_push(`<div><strong>${ssrInterpolate(item.platform)}</strong><small>${ssrInterpolate(item.category)}</small></div><small>#${ssrInterpolate(item.service_id)}</small></div><h3>${ssrInterpolate(item.name)}</h3><p>${ssrInterpolate(item.description)}</p><div class="social-offer-price"><strong>${ssrInterpolate(unref(money)(item.price))}</strong><small>${ssrInterpolate(_ctx.$t("socialCatalog.008"))} ${ssrInterpolate(number(item.rate_unit))} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.038"))}</small></div><div class="social-offer-footer"><span>`);
						_push(ssrRenderComponent(unref(ShieldCheck), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent));
						_push(` ${ssrInterpolate(item.available ? _ctx.$t("socialCatalog.009") : _ctx.$t("socialCatalog.010"))}</span>`);
						_push(ssrRenderComponent(unref(Button_default), {
							variant: "outline",
							onClick: ($event) => pick(item)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(_ctx.$t("adminMarket.021"))} `);
									_push(ssrRenderComponent(unref(ArrowUpRight), { size: 16 }, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(_ctx.$t("adminMarket.021")) + " ", 1), createVNode(unref(ArrowUpRight), { size: 16 })];
							}),
							_: 2
						}, _parent));
						_push(`</div></article>`);
					});
					_push(`<!--]--></div>`);
				} else {
					_push(`<div class="empty-panel">`);
					_push(ssrRenderComponent(unref(ShieldCheck), {
						size: 35,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<div><h3>${ssrInterpolate(rows.value.length ? _ctx.$t("socialCatalog.011") : _ctx.$t("socialCatalog.012"))}</h3><p>${ssrInterpolate(rows.value.length ? _ctx.$t("socialCatalog.013") : _ctx.$t("socialCatalog.014"))}</p></div>`);
					if (rows.value.length) _push(ssrRenderComponent(unref(Button_default), {
						variant: "outline",
						onClick: clearFilters
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("socialCatalog.015"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.015")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</div>`);
				}
				_push(`<!--]-->`);
			}
			_push(ssrRenderComponent(unref(Dialog_default), {
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (picked.value) _push(ssrRenderComponent(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(DialogHeader_default), null, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) {
												_push(ssrRenderComponent(unref(DialogTitle_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) _push(`${ssrInterpolate(picked.value.name)}`);
														else return [createTextVNode(toDisplayString(picked.value.name), 1)];
													}),
													_: 1
												}, _parent, _scopeId));
												_push(ssrRenderComponent(unref(DialogDescription_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) _push(`${ssrInterpolate(picked.value.platform)} · ${ssrInterpolate(picked.value.category)} · Service ID ${ssrInterpolate(picked.value.service_id)}`);
														else return [createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category) + " · Service ID " + toDisplayString(picked.value.service_id), 1)];
													}),
													_: 1
												}, _parent, _scopeId));
											} else return [createVNode(unref(DialogTitle_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
												_: 1
											}), createVNode(unref(DialogDescription_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category) + " · Service ID " + toDisplayString(picked.value.service_id), 1)]),
												_: 1
											})];
										}),
										_: 1
									}, _parent, _scopeId));
									_push(`<p class="prose-text"${_scopeId}>${ssrInterpolate(picked.value.description)}</p><dl class="social-facts"${_scopeId}><div${_scopeId}><dt${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.016"))}</dt><dd${_scopeId}>${ssrInterpolate(unref(money)(picked.value.price))} ${ssrInterpolate(_ctx.$t("socialCatalog.008"))} ${ssrInterpolate(number(picked.value.rate_unit))} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.038"))}</dd></div><div${_scopeId}><dt${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.021"))}</dt><dd${_scopeId}>${ssrInterpolate(number(picked.value.minimum))}</dd></div><div${_scopeId}><dt${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalogAdmin.022"))}</dt><dd${_scopeId}>${ssrInterpolate(number(picked.value.maximum))}</dd></div><div${_scopeId}><dt${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.017"))}</dt><dd${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.018"))}</dd></div></dl>`);
								} else return [
									createVNode(unref(DialogHeader_default), null, {
										default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category) + " · Service ID " + toDisplayString(picked.value.service_id), 1)]),
											_: 1
										})]),
										_: 1
									}),
									createVNode("p", { class: "prose-text" }, toDisplayString(picked.value.description), 1),
									createVNode("dl", { class: "social-facts" }, [
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.016")), 1), createVNode("dd", null, toDisplayString(unref(money)(picked.value.price)) + " " + toDisplayString(_ctx.$t("socialCatalog.008")) + " " + toDisplayString(number(picked.value.rate_unit)) + " " + toDisplayString(_ctx.$t("socialCatalogAdmin.038")), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalogAdmin.021")), 1), createVNode("dd", null, toDisplayString(number(picked.value.minimum)), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalogAdmin.022")), 1), createVNode("dd", null, toDisplayString(number(picked.value.maximum)), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.017")), 1), createVNode("dd", null, toDisplayString(_ctx.$t("socialCatalog.018")), 1)])
									])
								];
							}),
							_: 1
						}, _parent, _scopeId));
						else _push(`<!---->`);
					} else return [picked.value ? (openBlock(), createBlock(unref(DialogContent_default), {
						key: 0,
						class: "max-h-[85vh] overflow-y-auto"
					}, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category) + " · Service ID " + toDisplayString(picked.value.service_id), 1)]),
									_: 1
								})]),
								_: 1
							}),
							createVNode("p", { class: "prose-text" }, toDisplayString(picked.value.description), 1),
							createVNode("dl", { class: "social-facts" }, [
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.016")), 1), createVNode("dd", null, toDisplayString(unref(money)(picked.value.price)) + " " + toDisplayString(_ctx.$t("socialCatalog.008")) + " " + toDisplayString(number(picked.value.rate_unit)) + " " + toDisplayString(_ctx.$t("socialCatalogAdmin.038")), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalogAdmin.021")), 1), createVNode("dd", null, toDisplayString(number(picked.value.minimum)), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalogAdmin.022")), 1), createVNode("dd", null, toDisplayString(number(picked.value.maximum)), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.017")), 1), createVNode("dd", null, toDisplayString(_ctx.$t("socialCatalog.018")), 1)])
							])
						]),
						_: 1
					})) : createCommentVNode("", true)];
				}),
				_: 1
			}, _parent));
			_push(`<!--]-->`);
		};
	}
});
// src/pages/SocialCatalog.vue
var _sfc_setup = SocialCatalog_vue_vue_type_script_setup_true_lang_default.setup;
SocialCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/SocialCatalog.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var SocialCatalog_default = SocialCatalog_vue_vue_type_script_setup_true_lang_default;
export { SocialCatalog_default as default };
