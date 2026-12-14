import { createBlock, createTextVNode, createVNode, defineComponent, onMounted, openBlock, ref, resolveComponent, resolveDynamicComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { B as useI18n, N as money, j as api, k as _plugin_vue_export_helper_default, r as thaiDate } from "../entry-server.js";
import { ArrowUpRight, Bell, CreditCard, Gamepad2, Headset, KeyRound, ReceiptText, ShieldCheck, Smartphone, Sparkles, UserRound, UsersRound, Wallet } from "lucide-vue-next";
// src/pages/CustomerDashboard.vue?vue&type=script&setup=true&lang.ts
var CustomerDashboard_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerDashboard",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, te } = useI18n();
		const data = ref();
		const error = ref("");
		const testEnvironment = ref(false);
		const marketLinks = [
			{
				to: "/games",
				label: "common.marketTopup",
				icon: Gamepad2
			},
			{
				to: "/services",
				label: "common.marketSocial",
				icon: Smartphone
			},
			{
				to: "/shop",
				label: "common.shop",
				icon: KeyRound
			},
			{
				to: "/game-accounts",
				label: "common.marketGameAccounts",
				icon: UsersRound
			},
			{
				to: "/offers/gear",
				label: "common.marketGear",
				icon: Headset
			},
			{
				to: "/offers/membership",
				label: "common.marketMembership",
				icon: Sparkles
			}
		];
		async function load() {
			error.value = "";
			try {
				data.value = await api("customer/dashboard");
				testEnvironment.value = globalThis.location?.hostname === "127.0.0.1" && globalThis.location?.port === "18015" && document.documentElement.dataset.fixtures === "true";
			} catch {
				error.value = t("customer.requestFailed");
			}
		}
		onMounted(load);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (!data.value) _push(`<div class="page-heading" data-v-318a8303><h1 data-v-318a8303>${ssrInterpolate(unref(t)("customer.dashboard"))}</h1></div>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-318a8303>${ssrInterpolate(error.value)} <button data-v-318a8303>${ssrInterpolate(unref(t)("customer.retry"))}</button></p>`);
			else if (!data.value) _push(`<p role="status" data-v-318a8303>${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else _push(`<!---->`);
			if (data.value) {
				_push(`<div class="customer-dashboard" data-v-318a8303><section class="customer-welcome surface" data-v-318a8303><div class="customer-welcome-copy" data-v-318a8303><h1 data-v-318a8303>${ssrInterpolate(unref(t)("customer.dashboard"))}</h1><p class="customer-welcome-name" data-v-318a8303>${ssrInterpolate(data.value.metrics.name)}</p><p data-v-318a8303>${ssrInterpolate(unref(t)("customer.membership"))} · ${ssrInterpolate(data.value.metrics.membership)}</p></div><div class="customer-welcome-actions" data-v-318a8303>`);
				if (testEnvironment.value) _push(ssrRenderComponent(_component_LocaleLink, {
					class: "primary",
					to: "/deposit"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.deposit"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.deposit")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/cart" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.cart"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.cart")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></section><section class="customer-metrics" data-v-318a8303>`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card",
					to: "/profile"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.profile"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(data.value.metrics.name)}</strong>`);
						} else return [
							createVNode(unref(UserRound), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.profile")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.name), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card",
					to: "/membership"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(ShieldCheck), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.membership"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(data.value.metrics.membership)}</strong>`);
						} else return [
							createVNode(unref(ShieldCheck), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.membership")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.membership), 1)
						];
					}),
					_: 1
				}, _parent));
				if (testEnvironment.value) _push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card customer-wallet-metric",
					to: "/wallet"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Wallet), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.testOnly"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(unref(money)(data.value.metrics.balance))}</strong>`);
						} else return [
							createVNode(unref(Wallet), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.testOnly")), 1),
							createVNode("strong", null, toDisplayString(unref(money)(data.value.metrics.balance)), 1)
						];
					}),
					_: 1
				}, _parent));
				else {
					_push(`<section class="surface customer-metric-card customer-wallet-metric" role="status" data-v-318a8303>`);
					_push(ssrRenderComponent(unref(Wallet), { "aria-hidden": "true" }, null, _parent));
					_push(`<span data-v-318a8303>${ssrInterpolate(unref(t)("customer.wallet"))}</span><strong data-v-318a8303>${ssrInterpolate(unref(t)("customer.depositUnavailable"))}</strong></section>`);
				}
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card",
					to: "/history"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(ReceiptText), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.orders"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(data.value.metrics.orders)}</strong>`);
						} else return [
							createVNode(unref(ReceiptText), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.orders")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.orders), 1)
						];
					}),
					_: 1
				}, _parent));
				if (testEnvironment.value) _push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card",
					to: "/payments"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(CreditCard), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.spent"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(unref(money)(data.value.metrics.spent))}</strong>`);
						} else return [
							createVNode(unref(CreditCard), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.spent")), 1),
							createVNode("strong", null, toDisplayString(unref(money)(data.value.metrics.spent)), 1)
						];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface customer-metric-card",
					to: "/notifications"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Bell), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)("customer.unread"))}</span><strong data-v-318a8303${_scopeId}>${ssrInterpolate(data.value.metrics.unread)}</strong>`);
						} else return [
							createVNode(unref(Bell), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.unread")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.unread), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(`</section><nav class="customer-discover"${ssrRenderAttr("aria-label", unref(t)("common.menu"))} data-v-318a8303><!--[-->`);
				ssrRenderList(marketLinks, (link) => {
					_push(ssrRenderComponent(_component_LocaleLink, {
						key: link.to,
						class: "surface customer-discover-link",
						to: link.to
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								ssrRenderVNode(_push, createVNode(resolveDynamicComponent(link.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
								_push(`<span data-v-318a8303${_scopeId}>${ssrInterpolate(unref(t)(link.label))}</span>`);
								_push(ssrRenderComponent(unref(ArrowUpRight), { "aria-hidden": "true" }, null, _parent, _scopeId));
							} else return [
								(openBlock(), createBlock(resolveDynamicComponent(link.icon), { "aria-hidden": "true" })),
								createVNode("span", null, toDisplayString(unref(t)(link.label)), 1),
								createVNode(unref(ArrowUpRight), { "aria-hidden": "true" })
							];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></nav>`);
				if (testEnvironment.value) {
					_push(`<section class="surface customer-section-card customer-wallet-activity" data-v-318a8303><div class="section-heading" data-v-318a8303><h2 data-v-318a8303>${ssrInterpolate(unref(t)("customer.activity"))} · ${ssrInterpolate(unref(t)("customer.testOnly"))}</h2>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/wallet" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("customer.wallet"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("customer.wallet")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
					if (!data.value.recent.length) _push(`<p data-v-318a8303>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
					else {
						_push(`<ul class="customer-list" data-v-318a8303><!--[-->`);
						ssrRenderList(data.value.recent, (item) => {
							_push(`<li data-v-318a8303><span data-v-318a8303>${ssrInterpolate(unref(te)("customer." + item.kind) ? unref(t)("customer." + item.kind) : item.kind)} · ${ssrInterpolate(unref(thaiDate)(item.created))}</span><strong data-v-318a8303>${ssrInterpolate(unref(money)(item.amount))}</strong></li>`);
						});
						_push(`<!--]--></ul>`);
					}
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<section class="surface customer-section-card" data-v-318a8303><h2 data-v-318a8303>${ssrInterpolate(unref(t)("customer.announcements"))}</h2>`);
				if (!data.value.announcements.length) _push(`<p data-v-318a8303>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(data.value.announcements, (item, index) => {
					_push(`<article data-v-318a8303><h3 data-v-318a8303>${ssrInterpolate(item.title)}</h3><p data-v-318a8303>${ssrInterpolate(item.message)}</p></article>`);
				});
				_push(`<!--]--></section></div>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerDashboard.vue
var _sfc_setup = CustomerDashboard_vue_vue_type_script_setup_true_lang_default.setup;
CustomerDashboard_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerDashboard.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerDashboard_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerDashboard_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-318a8303"]]);
export { CustomerDashboard_default as default };
