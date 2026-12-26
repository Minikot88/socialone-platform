import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { t as WalletDeposits_default } from "./WalletDeposits-7d35BBVC.js";
import { d as useSession, f as api, m as money } from "../entry-server.js";
// src/pages/Portal.vue?vue&type=script&setup=true&lang.ts
var Portal_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Portal",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const session = useSession();
		const titles = {
			home: "ภาพรวม",
			services: "บริการดิจิทัล",
			wallet: "กระเป๋าเครดิต",
			history: "ประวัติเติมเกม",
			orders: "ประวัติบริการ",
			admin: "จัดการระบบ"
		};
		const loading = ref(true);
		const error = ref("");
		const route = useRoute();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const platform = ref("");
		const category = ref("");
		const categories = computed(() => [...new Set(services.value.filter((item) => !platform.value || item.platform === platform.value).map((item) => item.category))].sort());
		const services = ref([]);
		const orders = ref([]);
		const wallet = ref();
		const stats = ref();
		const quantity = ref(1);
		const target = ref("");
		const additionalTargets = ref([]);
		const batchTotal = computed(() => (quote.value?.total ?? 0) * (additionalTargets.value.length + 1));
		ref("");
		const quote = ref();
		const selected = ref();
		const serviceOrders = ref([]);
		const submitting = ref(false);
		const credit = ref(100);
		ref("");
		async function reloadWallet() {
			wallet.value = await api("wallet");
		}
		const notice = ref("");
		const platforms = computed(() => [...new Set(services.value.map((item) => item.platform))].sort());
		const matches = computed(() => services.value.filter((item) => (!platform.value || item.platform === platform.value) && (!category.value || item.category === category.value) && (String(item.id) + " " + item.name).toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
		onMounted(async () => {
			try {
				if ((props.page === "home" || props.page === "admin") && session.account?.role === "admin") stats.value = (await api("admin/dashboard")).stats;
				else if (props.page === "services") services.value = (await api("services")).services.filter((item) => item.active !== false && item.published !== false);
				else if (props.page === "orders") serviceOrders.value = (await api("orders")).orders;
				else if (props.page === "wallet") await reloadWallet();
				else if (props.page === "history") orders.value = (await api("game-history")).orders;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading portal-heading"><p class="eyebrow">${ssrInterpolate(__props.page === "admin" ? "SOCIALONE OPERATIONS" : __props.page === "wallet" ? "ACCOUNT · TEST WALLET" : __props.page === "services" ? "SOCIAL MEDIA CATALOG" : "YOUR SOCIALONE SPACE")}</p><h1>${ssrInterpolate(titles[__props.page])}</h1>`);
			if (__props.page === "wallet") _push(`<p>${ssrInterpolate(_ctx.$t("portal.001"))}</p>`);
			else if (__props.page === "admin") _push(`<p>${ssrInterpolate(_ctx.$t("portal.002"))}</p>`);
			else if (__props.page === "services") _push(`<p>${ssrInterpolate(_ctx.$t("portal.003"))}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (loading.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else if (error.value && !selected.value && !wallet.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else if (__props.page === "home" && stats.value) {
				_push(`<section class="admin-metrics grid gap-4 sm:grid-cols-2">`);
				if (stats.value.total_users !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.004"))}</h2><p>${ssrInterpolate(stats.value.total_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.active_users !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.005"))}</h2><p>${ssrInterpolate(stats.value.active_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.orders !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.006"))}</h2><p>${ssrInterpolate(stats.value.orders)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.revenue !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.007"))}</h2><p>${ssrInterpolate(unref(money)(stats.value.revenue))}</p></div>`);
				else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/admin" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.008"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("portal.008")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<a href="/legacy/">${ssrInterpolate(_ctx.$t("portal.009"))}</a></section>`);
			} else if (__props.page === "home") {
				_push(`<section class="customer-welcome surface accent"><h2>${ssrInterpolate(_ctx.$t("portal.010"))} ${ssrInterpolate(unref(session).account?.name)}</h2><p>${ssrInterpolate(_ctx.$t("portal.011"))} ${ssrInterpolate(unref(session).account?.membership)}</p>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.012"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("portal.012")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else if (__props.page === "services") {
				_push(`<!--[--><div class="catalog-filters surface grid gap-4 sm:grid-cols-2"><label>${ssrInterpolate(_ctx.$t("portal.013"))}<input${ssrRenderAttr("value", query.value)} type="search"></label><label>${ssrInterpolate(_ctx.$t("ui.platform"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, "") : ssrLooseEqual(platform.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
				ssrRenderList(platforms.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item)}${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, item) : ssrLooseEqual(platform.value, item)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
				});
				_push(`<!--]--></select></label></div><label class="surface">${ssrInterpolate(_ctx.$t("portal.014"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
				ssrRenderList(categories.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item)}${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, item) : ssrLooseEqual(category.value, item)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
				});
				_push(`<!--]--></select></label>`);
				if (!matches.value.length) _push(`<p role="status">${ssrInterpolate(_ctx.$t("portal.015"))}</p>`);
				else {
					_push(`<div class="grid gap-4 sm:grid-cols-2"><!--[-->`);
					ssrRenderList(matches.value, (item) => {
						_push(`<article class="surface service-product-card"><h2>${ssrInterpolate(item.name)}</h2><p class="eyebrow">${ssrInterpolate(item.source === "24social" ? _ctx.$t("portal.016") : _ctx.$t("portal.017"))}</p><p>${ssrInterpolate(item.description)}</p><p>${ssrInterpolate(unref(money)(item.price))} / ${ssrInterpolate(item.unit)}</p><button class="primary" type="button">${ssrInterpolate(_ctx.$t("portal.018"))}</button></article>`);
					});
					_push(`<!--]--></div>`);
				}
				if (selected.value) {
					_push(`<article class="surface checkout-panel space-y-4" aria-labelledby="service-checkout-title"><h2 id="service-checkout-title">${ssrInterpolate(_ctx.$t("portal.019"))} · ${ssrInterpolate(selected.value.name)}</h2><label>${ssrInterpolate(_ctx.$t("ui.quantity"))}<input${ssrRenderAttr("value", quantity.value)} type="number"${ssrRenderAttr("min", selected.value.minimum ?? 1)}${ssrRenderAttr("max", selected.value.maximum ?? 1e6)}></label><button type="button"${ssrIncludeBooleanAttr(!Number.isSafeInteger(quantity.value) || quantity.value < 1) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("portal.020"))}</button><label>${ssrInterpolate(_ctx.$t("portal.021"))}<input${ssrRenderAttr("value", target.value)} type="url" inputmode="url" maxlength="500" autocomplete="url" placeholder="https://example.test/local"></label><!--[-->`);
					ssrRenderList(additionalTargets.value, (_, index) => {
						_push(`<div class="button-row customer-follow-form"><label>${ssrInterpolate(_ctx.$t("portal.021"))} ${ssrInterpolate(index + 2)}<input${ssrRenderAttr("value", additionalTargets.value[index])} type="url" maxlength="500" placeholder="https://example.test/local"></label><button type="button"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.remove"))}</button></div>`);
					});
					_push(`<!--]--><button type="button"${ssrIncludeBooleanAttr(submitting.value || additionalTargets.value.length >= 24) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.addTarget"))}</button>`);
					if (quote.value) _push(`<p aria-live="polite">${ssrInterpolate(_ctx.$t("portal.022"))} ${ssrInterpolate(unref(money)(quote.value.subtotal))} · ${ssrInterpolate(_ctx.$t("shopCart.010"))} ${ssrInterpolate(quote.value.discount)}${ssrInterpolate(_ctx.$t("portal.023"))} ${ssrInterpolate(unref(money)(quote.value.total))} · MOCK</p>`);
					else _push(`<!---->`);
					_push(`<p>${ssrInterpolate(_ctx.$t("portal.024"))}</p>`);
					if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
					else _push(`<!---->`);
					if (quote.value && additionalTargets.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("customer.batchTotal"))} · ${ssrInterpolate(unref(money)(batchTotal.value))}</p>`);
					else _push(`<!---->`);
					_push(`<button class="primary" type="button"${ssrIncludeBooleanAttr(submitting.value || !quote.value || !target.value.trim() || additionalTargets.value.some((url) => !url.trim()) || batchTotal.value > (unref(session).account?.balance ?? 0)) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("portal.025"))}</button><button type="button"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("common.close"))}</button>`);
					if (quote.value && batchTotal.value > (unref(session).account?.balance ?? 0)) _push(`<p role="status">${ssrInterpolate(_ctx.$t("shopCart.016"))}</p>`);
					else _push(`<!---->`);
					_push(`</article>`);
				} else _push(`<!---->`);
				if (notice.value) {
					_push(`<p role="status">${ssrInterpolate(notice.value)} `);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/orders" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.026"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("portal.026")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</p>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else if (__props.page === "orders") {
				_push(`<section class="space-y-4">`);
				if (!serviceOrders.value.length) _push(`<p class="surface" role="status">${ssrInterpolate(_ctx.$t("portal.027"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(serviceOrders.value, (order) => {
					_push(`<article class="surface"><h2>#${ssrInterpolate(order.id)} · ${ssrInterpolate(order.service_name)}</h2><p>${ssrInterpolate(order.quantity)} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.038"))} · ${ssrInterpolate(unref(money)(order.total))} · ${ssrInterpolate(order.status)}</p><p>${ssrInterpolate(_ctx.$t("portal.028"))} ${ssrInterpolate(order.target)} · ${ssrInterpolate(order.created)} UTC</p></article>`);
				});
				_push(`<!--]--><a href="/legacy/">${ssrInterpolate(_ctx.$t("portal.029"))}</a></section>`);
			} else if (__props.page === "admin" && unref(session).account?.role === "admin" && stats.value) {
				_push(`<section class="admin-metrics grid gap-4 sm:grid-cols-2">`);
				if (stats.value.total_users !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.004"))}</h2><p>${ssrInterpolate(stats.value.total_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.active_users !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.005"))}</h2><p>${ssrInterpolate(stats.value.active_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.orders !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.030"))}</h2><p>${ssrInterpolate(stats.value.orders)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.revenue !== void 0) _push(`<div class="surface"><h2>${ssrInterpolate(_ctx.$t("portal.007"))}</h2><p>${ssrInterpolate(unref(money)(stats.value.revenue))}</p></div>`);
				else _push(`<!---->`);
				_push(`<a href="/legacy/">${ssrInterpolate(_ctx.$t("portal.031"))}</a></section>`);
			} else if (__props.page === "admin") _push(`<section class="surface"><p role="alert">${ssrInterpolate(_ctx.$t("portal.032"))}</p></section>`);
			else if (wallet.value) {
				_push(`<section class="wallet-dashboard"><header class="wallet-hero"><p class="eyebrow">SOCIALONE TEST WALLET</p><span>${ssrInterpolate(_ctx.$t("portal.033"))}</span><strong>${ssrInterpolate(unref(money)(wallet.value.balance))}</strong><small>${ssrInterpolate(_ctx.$t("portal.034"))}</small></header><div class="wallet-content surface"><h2>${ssrInterpolate(_ctx.$t("portal.035"))}</h2>`);
				if (!wallet.value.ledger.length) _push(`<p>${ssrInterpolate(_ctx.$t("portal.036"))}</p>`);
				else {
					_push(`<ul class="divide-y divide-slate-200"><!--[-->`);
					ssrRenderList(wallet.value.ledger, (entry) => {
						_push(`<li class="py-3">${ssrInterpolate(unref(money)(entry.amount))} · ${ssrInterpolate(entry.kind)} · ${ssrInterpolate(entry.created)} UTC </li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`</div><form class="wallet-topup surface space-y-3"><label>${ssrInterpolate(_ctx.$t("portal.037"))}<input${ssrRenderAttr("value", credit.value)} required type="number" min="1" max="10000" step="0.01"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""}></label><button class="primary" type="submit"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("portal.038"))}</button>`);
				if (notice.value) _push(`<p role="status">${ssrInterpolate(notice.value)}</p>`);
				else _push(`<!---->`);
				if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`</form>`);
				if (unref(session).account?.role === "customer") _push(ssrRenderComponent(WalletDeposits_default, { onBalanceChanged: reloadWallet }, null, _parent));
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (__props.page === "history") {
				_push(`<section class="space-y-4">`);
				if (!orders.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("portal.039"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(orders.value, (order) => {
					_push(`<article class="surface"><h2>#${ssrInterpolate(order.id)} · ${ssrInterpolate(order.game_name)}</h2><p>${ssrInterpolate(order.package_name)} · UID ${ssrInterpolate(order.uid)} · ${ssrInterpolate(unref(money)(order.retail))}</p><p>${ssrInterpolate(order.status)} · ${ssrInterpolate(order.created)} UTC</p></article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/Portal.vue
var _sfc_setup = Portal_vue_vue_type_script_setup_true_lang_default.setup;
Portal_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Portal.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Portal_default = Portal_vue_vue_type_script_setup_true_lang_default;
export { Portal_default as default };
