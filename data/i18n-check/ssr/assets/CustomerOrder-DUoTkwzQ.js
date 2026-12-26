import { createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money, v as useI18n } from "../entry-server.js";
import { useRoute } from "vue-router";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/CustomerOrder.vue?vue&type=script&setup=true&lang.ts
var CustomerOrder_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerOrder",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const session = useSession();
		const { t, te } = useI18n();
		const tracking = ref();
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		const confirmCancel = ref(false);
		const kind = String(route.params.kind);
		const reference = String(route.params.id);
		const label = (value) => te("customer." + value, "th") ? t("customer." + value) : value;
		async function load(action) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			status.value = "";
			try {
				if (action) {
					await api("order-action", {
						body: {
							order_id: Number(reference),
							action
						},
						csrf: session.account?.csrf
					});
					await session.refresh();
					status.value = t("customer.saved");
				}
				tracking.value = await api("customer/orders/" + kind + "/" + reference);
				confirmCancel.value = false;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => load());
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading">`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/history" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(t)("customer.history"))}`);
					else return [createTextVNode(toDisplayString(unref(t)("customer.history")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`<h1>${ssrInterpolate(tracking.value?.order.name || unref(t)("customer.details"))}</h1></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (!tracking.value) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.checkStatus"))}</button>`);
			else _push(`<!---->`);
			if (tracking.value) {
				_push(`<!--[--><section class="surface space-y-3"><div class="section-heading"><h2>#${ssrInterpolate(unref(reference))} · ${ssrInterpolate(unref(money)(tracking.value.order.amount))}</h2><p class="customer-status">${ssrInterpolate(label(tracking.value.order.status))}</p></div><p>${ssrInterpolate(unref(thaiDate)(tracking.value.order.created))}</p>`);
				if (tracking.value.details.uid) _push(`<p>UID ${ssrInterpolate(tracking.value.details.uid)}</p>`);
				else _push(`<!---->`);
				if (tracking.value.details.target) _push(`<p class="customer-reference">${ssrInterpolate(tracking.value.details.target)}</p>`);
				else _push(`<!---->`);
				if (tracking.value.details.refill_status) _push(`<p>${ssrInterpolate(unref(t)("customer.refillStatus"))} · ${ssrInterpolate(label(tracking.value.details.refill_status))}</p>`);
				else _push(`<!---->`);
				_push(`<div class="button-row"><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.checkStatus"))}</button><a${ssrRenderAttr("href", "/api/v1/customer/history/orders/statement?kind=" + unref(kind) + "&reference=" + unref(reference))}>${ssrInterpolate(unref(t)("customer.csv"))}</a>`);
				if (tracking.value.order.status === "pending" && tracking.value.details.cancel && !confirmCancel.value) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.cancelOrder"))}</button>`);
				else _push(`<!---->`);
				if (tracking.value.order.status === "completed" && tracking.value.details.refill && !tracking.value.details.refill_status) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.refill"))}</button>`);
				else _push(`<!---->`);
				if (unref(kind) === "shop") _push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.purchases"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.purchases")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/support",
					query: {
						kind: unref(kind),
						order: unref(reference)
					}
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.supportOrder"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.supportOrder")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div>`);
				if (confirmCancel.value) _push(`<div class="space-y-3"><p>${ssrInterpolate(unref(t)("customer.cancelledConfirm"))}</p><div class="button-row"><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.cancelOrder"))}</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.previous"))}</button></div></div>`);
				else _push(`<!---->`);
				_push(`</section><section class="surface space-y-3"><h2>${ssrInterpolate(unref(t)("customer.timeline"))}</h2>`);
				if (!tracking.value.events.length) _push(`<p>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
				else {
					_push(`<ol class="customer-list"><!--[-->`);
					ssrRenderList(tracking.value.events, (event, index) => {
						_push(`<li><strong>${ssrInterpolate(label(event.status))}</strong><time${ssrRenderAttr("datetime", event.created)}>${ssrInterpolate(unref(thaiDate)(event.created))}</time></li>`);
					});
					_push(`<!--]--></ol>`);
				}
				_push(`</section><!--]-->`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerOrder.vue
var _sfc_setup = CustomerOrder_vue_vue_type_script_setup_true_lang_default.setup;
CustomerOrder_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerOrder.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerOrder_default = CustomerOrder_vue_vue_type_script_setup_true_lang_default;
export { CustomerOrder_default as default };
