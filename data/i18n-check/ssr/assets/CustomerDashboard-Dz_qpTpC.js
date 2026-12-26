import { createTextVNode, createVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { f as api, m as money, v as useI18n } from "../entry-server.js";
import { Bell, CreditCard, ReceiptText, ShieldCheck, UserRound, Wallet } from "lucide-vue-next";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/CustomerDashboard.vue?vue&type=script&setup=true&lang.ts
var CustomerDashboard_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerDashboard",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, te } = useI18n();
		const data = ref();
		const error = ref("");
		async function load() {
			error.value = "";
			try {
				data.value = await api("customer/dashboard");
			} catch (failure) {
				error.value = failure.message;
			}
		}
		onMounted(load);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(t)("customer.dashboard"))}</h1></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)} <button>${ssrInterpolate(unref(t)("customer.retry"))}</button></p>`);
			else if (!data.value) _push(`<p role="status">${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else _push(`<!---->`);
			if (data.value) {
				_push(`<!--[--><section class="customer-metrics">`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/profile"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("customer.profile"))}</span><strong${_scopeId}>${ssrInterpolate(data.value.metrics.name)}</strong>`);
						} else return [
							createVNode(unref(UserRound), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.profile")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.name), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/membership"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(ShieldCheck), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("customer.membership"))}</span><strong${_scopeId}>${ssrInterpolate(data.value.metrics.membership)}</strong>`);
						} else return [
							createVNode(unref(ShieldCheck), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.membership")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.membership), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/wallet"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Wallet), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>TEST WALLET</span><strong${_scopeId}>${ssrInterpolate(unref(money)(data.value.metrics.balance))}</strong>`);
						} else return [
							createVNode(unref(Wallet), { "aria-hidden": "true" }),
							createVNode("span", null, "TEST WALLET"),
							createVNode("strong", null, toDisplayString(unref(money)(data.value.metrics.balance)), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/history"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(ReceiptText), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("customer.orders"))}</span><strong${_scopeId}>${ssrInterpolate(data.value.metrics.orders)}</strong>`);
						} else return [
							createVNode(unref(ReceiptText), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.orders")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.orders), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/payments"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(CreditCard), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("customer.spent"))}</span><strong${_scopeId}>${ssrInterpolate(unref(money)(data.value.metrics.spent))}</strong>`);
						} else return [
							createVNode(unref(CreditCard), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.spent")), 1),
							createVNode("strong", null, toDisplayString(unref(money)(data.value.metrics.spent)), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "surface",
					to: "/notifications"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Bell), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span${_scopeId}>${ssrInterpolate(unref(t)("customer.unread"))}</span><strong${_scopeId}>${ssrInterpolate(data.value.metrics.unread)}</strong>`);
						} else return [
							createVNode(unref(Bell), { "aria-hidden": "true" }),
							createVNode("span", null, toDisplayString(unref(t)("customer.unread")), 1),
							createVNode("strong", null, toDisplayString(data.value.metrics.unread), 1)
						];
					}),
					_: 1
				}, _parent));
				_push(`</section><div class="button-row">`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.game"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.game")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/services" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.social"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.social")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.browseShop"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.browseShop")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div><section class="surface space-y-3"><div class="section-heading"><h2>${ssrInterpolate(unref(t)("customer.activity"))}</h2>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/wallet" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.wallet"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.wallet")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div>`);
				if (!data.value.recent.length) _push(`<p>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
				else {
					_push(`<ul class="customer-list"><!--[-->`);
					ssrRenderList(data.value.recent, (item) => {
						_push(`<li><span>${ssrInterpolate(unref(te)("customer." + item.kind) ? unref(t)("customer." + item.kind) : item.kind)} · ${ssrInterpolate(unref(thaiDate)(item.created))}</span><strong>${ssrInterpolate(unref(money)(item.amount))}</strong></li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`</section><section class="surface space-y-3"><h2>${ssrInterpolate(unref(t)("customer.announcements"))}</h2>`);
				if (!data.value.announcements.length) _push(`<p>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(data.value.announcements, (item, index) => {
					_push(`<article><h3>${ssrInterpolate(item.title)}</h3><p>${ssrInterpolate(item.message)}</p></article>`);
				});
				_push(`<!--]--></section><!--]-->`);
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
var CustomerDashboard_default = CustomerDashboard_vue_vue_type_script_setup_true_lang_default;
export { CustomerDashboard_default as default };
