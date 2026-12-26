import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money } from "../entry-server.js";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/MyMarket.vue?vue&type=script&setup=true&lang.ts
var MyMarket_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MyMarket",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const session = useSession();
		const purchases = ref([]);
		const gameOrders = ref([]);
		const serviceOrders = ref([]);
		const notifications = ref([]);
		const unread = ref(0);
		const nextBefore = ref(null);
		const visibleCode = ref();
		const filter = ref("");
		const error = ref("");
		const ready = ref(false);
		const busy = ref(false);
		const preferences = ref({
			game_updates: true,
			restock: true,
			new_products: true,
			price_changes: true,
			promotions: false,
			game_reminders: true
		});
		const preferenceStatus = ref(false);
		const refundId = ref();
		const refundReason = ref("");
		const title = {
			purchases: "ui.myPurchases",
			notifications: "ui.notifications",
			history: "ui.orderHistory"
		};
		const history = computed(() => [
			...purchases.value.map((item) => ({
				...item,
				type: "DIGITAL_PRODUCT",
				name: item.product_name,
				status: item.state === "refunded" ? "คืนเครดิตแล้ว" : "ส่งมอบแล้ว"
			})),
			...gameOrders.value.map((item) => ({
				...item,
				type: "GAME_TOPUP",
				name: item.game_name,
				total: item.retail
			})),
			...serviceOrders.value.map((item) => ({
				...item,
				type: "SOCIAL_SERVICE",
				name: item.service_name
			}))
		].filter((item) => !filter.value || filter.value === item.type).sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime()));
		async function loadNotifications(before) {
			const result = await api("market/notifications?limit=20" + (before ? "&before=" + before : ""));
			notifications.value = before ? [...notifications.value, ...result.items] : result.items;
			nextBefore.value = result.next_before;
			unread.value = result.unread;
			session.unreadNotifications = result.unread;
		}
		onMounted(async () => {
			try {
				if (props.page === "notifications") {
					await loadNotifications();
					if (session.account?.role === "customer") preferences.value = await api("market/preferences");
				} else {
					purchases.value = (await api("shop/orders")).orders;
					if (props.page === "history") {
						const [games, services] = await Promise.all([api("game-history"), api("orders")]);
						gameOrders.value = games.orders;
						serviceOrders.value = services.orders;
					}
				}
				ready.value = true;
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(_ctx.$t(title[__props.page]))}</h1></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!ready.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else _push(`<!---->`);
			if (ready.value && __props.page === "purchases") {
				_push(`<!--[-->`);
				if (!purchases.value.length) {
					_push(`<p>${ssrInterpolate(_ctx.$t("myMarket.001"))} `);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("myMarket.002"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("myMarket.002")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</p>`);
				} else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(purchases.value, (item) => {
					_push(`<article class="surface space-y-3"><h2>${ssrInterpolate(item.product_name)}</h2><p>#${ssrInterpolate(item.id)} · ${ssrInterpolate(unref(money)(item.total))} · ${ssrInterpolate(unref(thaiDate)(item.created))}</p><p>${ssrInterpolate(item.state === "refunded" ? _ctx.$t("myMarket.003") : _ctx.$t("myMarket.004"))}</p><details><summary>${ssrInterpolate(_ctx.$t("myMarket.005"))}</summary><p>${ssrInterpolate(item.warranty)}</p></details>`);
					if (item.state === "delivered") {
						_push(`<!--[-->`);
						if (visibleCode.value?.id === item.id) _push(`<button type="button">${ssrInterpolate(_ctx.$t("myMarket.006"))}</button>`);
						else _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("myMarket.007"))}</button>`);
						if (visibleCode.value?.id === item.id) _push(`<p class="delivery-code"><code>${ssrInterpolate(visibleCode.value.code)}</code></p>`);
						else _push(`<!---->`);
						if (item.refund_requested) _push(`<p>${ssrInterpolate(_ctx.$t("myMarket.008"))}</p>`);
						else if (refundId.value !== item.id) _push(`<button>${ssrInterpolate(_ctx.$t("myMarket.009"))}</button>`);
						else _push(`<!---->`);
						if (refundId.value === item.id && !item.refund_requested) _push(`<form><label>${ssrInterpolate(_ctx.$t("myMarket.010"))}<textarea minlength="10" maxlength="1000" required>${ssrInterpolate(refundReason.value)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("myMarket.011"))}</button></form>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--><!--]-->`);
			} else _push(`<!---->`);
			if (ready.value && __props.page === "notifications") {
				_push(`<!--[-->`);
				if (unref(session).account?.role === "customer") {
					_push(`<form class="surface space-y-3"><h2>${ssrInterpolate(_ctx.$t("customer.preferences"))}</h2><!--[-->`);
					ssrRenderList(preferences.value, (_, key) => {
						_push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", preferences.value[key], void 0)} type="checkbox">${ssrInterpolate(_ctx.$t("notifications.preferences." + key))}</label>`);
					});
					_push(`<!--]--><p>${ssrInterpolate(_ctx.$t("notifications.required"))}</p><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.save"))}</button>`);
					if (preferenceStatus.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("notifications.saved"))}</p>`);
					else _push(`<!---->`);
					_push(`</form>`);
				} else _push(`<!---->`);
				_push(`<div class="section-heading"><p>${ssrInterpolate(_ctx.$t("notifications.unread", { count: unread.value }))}</p><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("notifications.refresh"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !unread.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.readAll"))}</button></div>`);
				if (!notifications.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("notifications.empty"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(notifications.value, (item) => {
					_push(`<article class="surface"><h2>${ssrInterpolate(item.title)}</h2><p>${ssrInterpolate(unref(thaiDate)(item.published_at))}</p>`);
					if (!item.read_at) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.markRead"))}</button>`);
					else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]-->`);
				if (nextBefore.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("notifications.more"))}</button>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			if (ready.value && __props.page === "history") {
				_push(`<!--[--><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "") : ssrLooseEqual(filter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><option value="GAME_TOPUP"${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "GAME_TOPUP") : ssrLooseEqual(filter.value, "GAME_TOPUP")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.games"))}</option><option value="SOCIAL_SERVICE"${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "SOCIAL_SERVICE") : ssrLooseEqual(filter.value, "SOCIAL_SERVICE")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.services"))}</option><option value="DIGITAL_PRODUCT"${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "DIGITAL_PRODUCT") : ssrLooseEqual(filter.value, "DIGITAL_PRODUCT")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("myMarket.021"))}</option></select></label>`);
				if (!history.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("myMarket.022"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(history.value, (item) => {
					_push(`<article class="surface"><h2>#${ssrInterpolate(item.id)} · ${ssrInterpolate(item.name)}</h2><p>${ssrInterpolate(item.status)} · ${ssrInterpolate(unref(money)(item.total))} · ${ssrInterpolate(unref(thaiDate)(item.created))}</p></article>`);
				});
				_push(`<!--]--><!--]-->`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/MyMarket.vue
var _sfc_setup = MyMarket_vue_vue_type_script_setup_true_lang_default.setup;
MyMarket_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/MyMarket.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var MyMarket_default = MyMarket_vue_vue_type_script_setup_true_lang_default;
export { MyMarket_default as default };
