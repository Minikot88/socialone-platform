import { computed, createTextVNode, defineComponent, onBeforeUnmount, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { G as money, U as api, V as _plugin_vue_export_helper_default, j as useSession, r as thaiDate, tt as useI18n } from "../entry-server.js";
// src/services/notification-link.ts
function contentNotificationLink(item) {
	return [
		"GAME_UPDATE",
		"GAME_EVENT",
		"NEW_SKIN",
		"GAME_REMINDER",
		"GAME_END_REMINDER",
		"PROMOTION"
	].includes(item.kind) && /^[a-z0-9][a-z0-9-]{1,79}$/.test(item.reference) ? "/news/" + item.reference : void 0;
}
// src/pages/MyMarket.vue?vue&type=script&setup=true&lang.ts
var MyMarket_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MyMarket",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const session = useSession();
		const { t } = useI18n();
		const purchases = ref([]);
		const gameOrders = ref([]);
		const serviceOrders = ref([]);
		const notifications = ref([]);
		const unread = computed(() => session.unreadNotifications);
		const nextBefore = ref(null);
		const visibleCode = ref();
		const filter = ref("");
		const error = ref("");
		const ready = ref(false);
		const busy = ref(false);
		const preferences = ref();
		let savedPreferences;
		const preferenceBusy = ref(false);
		const preferenceStatus = ref();
		let notificationGeneration = 0;
		async function syncPreferences(action) {
			const account = session.account;
			if (account?.role !== "customer" || preferenceBusy.value) return;
			const generation = notificationGeneration;
			const draft = preferences.value;
			if (action === "save" && !draft) return;
			preferenceBusy.value = true;
			preferenceStatus.value = void 0;
			try {
				const changes = {};
				if (action === "save" && draft) {
					for (const key of Object.keys(draft)) if (draft[key] !== savedPreferences?.[key]) changes[key] = draft[key];
				}
				const result = action === "save" ? await api("market/preferences", {
					body: changes,
					csrf: account.csrf
				}) : await api("market/preferences");
				if (generation !== notificationGeneration) return;
				savedPreferences = result;
				preferences.value = { ...result };
				if (action === "save") preferenceStatus.value = "saved";
			} catch {
				if (generation === notificationGeneration) preferenceStatus.value = "error";
			} finally {
				if (generation === notificationGeneration) preferenceBusy.value = false;
			}
		}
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
		async function refreshNotifications(before) {
			if (!session.account || busy.value) return;
			const generation = notificationGeneration;
			busy.value = true;
			error.value = "";
			try {
				const result = await api("market/notifications?limit=20" + (before ? "&before=" + before : ""));
				if (generation !== notificationGeneration) return;
				notifications.value = before ? [...notifications.value, ...result.items] : result.items;
				nextBefore.value = result.next_before;
				session.unreadNotifications = result.unread;
				ready.value = true;
			} catch {
				if (generation === notificationGeneration) error.value = t("customer.requestFailed");
			} finally {
				if (generation === notificationGeneration) busy.value = false;
			}
		}
		async function load() {
			if (props.page === "notifications") return refreshNotifications();
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			try {
				purchases.value = (await api("shop/orders")).orders;
				if (props.page === "history") {
					const [games, services] = await Promise.all([api("game-history"), api("orders")]);
					gameOrders.value = games.orders;
					serviceOrders.value = services.orders;
				}
				ready.value = true;
			} catch {
				error.value = t("customer.requestFailed");
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			if (props.page !== "notifications") return void load();
			watch([() => session.account?.id, () => session.account?.role], () => {
				notificationGeneration++;
				notifications.value = [];
				nextBefore.value = null;
				ready.value = false;
				busy.value = false;
				error.value = "";
				preferenceBusy.value = false;
				preferences.value = void 0;
				savedPreferences = void 0;
				preferenceStatus.value = void 0;
				if (session.account) {
					refreshNotifications();
					syncPreferences("load");
				}
			}, {
				immediate: true,
				flush: "sync"
			});
		});
		onBeforeUnmount(() => {
			notificationGeneration++;
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading" data-v-bcda5e8f><h1 data-v-bcda5e8f>${ssrInterpolate(_ctx.$t(title[__props.page]))}</h1></div>`);
			if (error.value) _push(`<p role="alert" data-v-bcda5e8f>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!ready.value && error.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.retry"))}</button>`);
			else _push(`<!---->`);
			if (!ready.value && !error.value) _push(`<p role="status" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else _push(`<!---->`);
			if (ready.value && __props.page === "purchases") {
				_push(`<!--[-->`);
				if (!purchases.value.length) {
					_push(`<p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.001"))} `);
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
					_push(`<article class="surface space-y-3 market-record purchase-record" data-v-bcda5e8f><h2 data-v-bcda5e8f>${ssrInterpolate(item.product_name)}</h2><p data-v-bcda5e8f>#${ssrInterpolate(item.id)} · ${ssrInterpolate(unref(money)(item.total))} · ${ssrInterpolate(unref(thaiDate)(item.created))}</p><p data-v-bcda5e8f>${ssrInterpolate(item.state === "refunded" ? _ctx.$t("myMarket.003") : _ctx.$t("myMarket.004"))}</p><details data-v-bcda5e8f><summary data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.005"))}</summary><p data-v-bcda5e8f>${ssrInterpolate(item.warranty)}</p></details>`);
					if (item.state === "delivered") {
						_push(`<!--[-->`);
						if (visibleCode.value?.id === item.id) _push(`<button type="button" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.006"))}</button>`);
						else _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.007"))}</button>`);
						if (visibleCode.value?.id === item.id) _push(`<p class="delivery-code" data-v-bcda5e8f><code data-v-bcda5e8f>${ssrInterpolate(visibleCode.value.code)}</code></p>`);
						else _push(`<!---->`);
						if (item.refund_requested) _push(`<p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.008"))}</p>`);
						else if (refundId.value !== item.id) _push(`<button data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.009"))}</button>`);
						else _push(`<!---->`);
						if (refundId.value === item.id && !item.refund_requested) _push(`<form data-v-bcda5e8f><label data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.010"))}<textarea minlength="10" maxlength="1000" required data-v-bcda5e8f>${ssrInterpolate(refundReason.value)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.011"))}</button></form>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--><!--]-->`);
			} else _push(`<!---->`);
			if (__props.page === "notifications" && unref(session).account?.role === "customer") {
				_push(`<form class="surface space-y-3" data-v-bcda5e8f><h2 data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.preferences"))}</h2>`);
				if (preferenceStatus.value === "error") _push(`<p role="alert" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.requestFailed"))}</p>`);
				else _push(`<!---->`);
				if (preferences.value) {
					_push(`<!--[--><!--[-->`);
					ssrRenderList(preferences.value, (_, key) => {
						_push(`<!--[-->`);
						if (key !== "security") _push(`<label class="inline-choice" data-v-bcda5e8f><input${ssrRenderDynamicModel("checkbox", preferences.value[key], void 0)} type="checkbox"${ssrIncludeBooleanAttr(preferenceBusy.value) ? " disabled" : ""} data-v-bcda5e8f> ${ssrInterpolate(_ctx.$t("notifications.preferences." + key))}</label>`);
						else _push(`<p class="notification-security-status" data-v-bcda5e8f><strong data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.preferences.security"))}</strong> · ${ssrInterpolate(_ctx.$t("notifications.securityAlwaysOn"))}</p>`);
						_push(`<!--]-->`);
					});
					_push(`<!--]--><p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.required"))}</p><button${ssrIncludeBooleanAttr(preferenceBusy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t(preferenceStatus.value === "error" ? "customer.retry" : "customer.save"))}</button>`);
					if (preferenceStatus.value === "saved") _push(`<p role="status" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.saved"))}</p>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else if (preferenceBusy.value) _push(`<p role="status" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
				else _push(`<button type="button" data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.retry"))}</button>`);
				_push(`</form>`);
			} else _push(`<!---->`);
			if (ready.value && __props.page === "notifications") {
				_push(`<!--[--><div class="section-heading" data-v-bcda5e8f><p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.unread", { count: unread.value }))}</p><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.refresh"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !unread.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.readAll"))}</button></div>`);
				if (!notifications.value.length) _push(`<p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.empty"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(notifications.value, (item) => {
					_push(`<article class="surface market-record notification-record" data-v-bcda5e8f><h2 data-v-bcda5e8f>${ssrInterpolate(item.title)}</h2><p data-v-bcda5e8f>${ssrInterpolate(unref(thaiDate)(item.published_at))}</p>`);
					if (unref(contentNotificationLink)(item)) _push(ssrRenderComponent(_component_LocaleLink, { to: unref(contentNotificationLink)(item) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
					if (!item.read_at) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("customer.markRead"))}</button>`);
					else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]-->`);
				if (nextBefore.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("notifications.more"))}</button>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			if (ready.value && __props.page === "history") {
				_push(`<!--[--><label data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-bcda5e8f><option value="" data-v-bcda5e8f${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "") : ssrLooseEqual(filter.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><option value="GAME_TOPUP" data-v-bcda5e8f${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "GAME_TOPUP") : ssrLooseEqual(filter.value, "GAME_TOPUP")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.games"))}</option><option value="SOCIAL_SERVICE" data-v-bcda5e8f${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "SOCIAL_SERVICE") : ssrLooseEqual(filter.value, "SOCIAL_SERVICE")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.services"))}</option><option value="DIGITAL_PRODUCT" data-v-bcda5e8f${ssrIncludeBooleanAttr(Array.isArray(filter.value) ? ssrLooseContain(filter.value, "DIGITAL_PRODUCT") : ssrLooseEqual(filter.value, "DIGITAL_PRODUCT")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("myMarket.021"))}</option></select></label>`);
				if (!history.value.length) _push(`<p data-v-bcda5e8f>${ssrInterpolate(_ctx.$t("myMarket.022"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(history.value, (item) => {
					_push(`<article class="surface market-record history-record" data-v-bcda5e8f><h2 data-v-bcda5e8f>#${ssrInterpolate(item.id)} · ${ssrInterpolate(item.name)}</h2><p data-v-bcda5e8f>${ssrInterpolate(item.status)} · ${ssrInterpolate(unref(money)(item.total))} · ${ssrInterpolate(unref(thaiDate)(item.created))}</p></article>`);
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
var MyMarket_default = /*#__PURE__*/ _plugin_vue_export_helper_default(MyMarket_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-bcda5e8f"]]);
export { MyMarket_default as default };
