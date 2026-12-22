import { Fragment, computed, createBlock, createTextVNode, createVNode, defineComponent, onMounted, openBlock, ref, renderList, resolveComponent, toDisplayString, unref, useSSRContext, vModelSelect, withCtx, withDirectives } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { t as WalletDeposits_default } from "./WalletDeposits-CTTsdm0W.js";
import { t as ResponsiveFilters_default } from "./ResponsiveFilters-BHgXQH-9.js";
import { G as money, U as api, V as _plugin_vue_export_helper_default, j as useSession } from "../entry-server.js";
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
		const testEnvironment = ref(false);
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
		function inIsolatedFixtureEnvironment() {
			return globalThis.location?.hostname === "127.0.0.1" && globalThis.location?.port === "18015" && document.documentElement.dataset.fixtures === "true";
		}
		async function reloadWallet() {
			if (!inIsolatedFixtureEnvironment()) return;
			wallet.value = await api("wallet");
			testEnvironment.value = inIsolatedFixtureEnvironment();
			if (!testEnvironment.value) wallet.value = void 0;
		}
		const notice = ref("");
		const platforms = computed(() => [...new Set(services.value.map((item) => item.platform))].sort());
		const matches = computed(() => services.value.filter((item) => (!platform.value || item.platform === platform.value) && (!category.value || item.category === category.value) && (String(item.id) + " " + item.name).toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
		onMounted(async () => {
			testEnvironment.value = inIsolatedFixtureEnvironment();
			try {
				if ((props.page === "home" || props.page === "admin") && session.account?.role === "admin") stats.value = (await api("admin/dashboard")).stats;
				else if (props.page === "services" && testEnvironment.value) {
					const result = await api("services");
					testEnvironment.value = inIsolatedFixtureEnvironment();
					services.value = testEnvironment.value ? result.services.filter((item) => item.active !== false && item.published !== false) : [];
				} else if (props.page === "orders") serviceOrders.value = (await api("orders")).orders;
				else if (props.page === "wallet") {
					if (testEnvironment.value) await reloadWallet();
				} else if (props.page === "history") orders.value = (await api("game-history")).orders;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading portal-heading" data-v-d5ff09b0><p class="eyebrow" data-v-d5ff09b0>${ssrInterpolate(__props.page === "admin" ? "SOCIALONE OPERATIONS" : __props.page === "wallet" ? testEnvironment.value ? "ACCOUNT · TEST WALLET" : "ACCOUNT" : __props.page === "services" ? "SOCIAL MEDIA CATALOG" : "YOUR SOCIALONE SPACE")}</p><h1 data-v-d5ff09b0>${ssrInterpolate(titles[__props.page])}</h1>`);
			if (__props.page === "wallet" && testEnvironment.value) _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.001"))}</p>`);
			else if (__props.page === "admin") _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.002"))}</p>`);
			else if (__props.page === "services" && testEnvironment.value) _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.003"))}</p>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (loading.value) _push(`<p role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("content.009"))}</p>`);
			else if (error.value && !selected.value && !wallet.value) _push(`<p role="alert" data-v-d5ff09b0>${ssrInterpolate(error.value)}</p>`);
			else if (__props.page === "home" && stats.value) {
				_push(`<section class="admin-metrics grid gap-4 sm:grid-cols-2" data-v-d5ff09b0>`);
				if (stats.value.total_users !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.004"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.total_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.active_users !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.005"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.active_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.orders !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.006"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.orders)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.test_revenue !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.007"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(unref(money)(stats.value.test_revenue))}</p></div>`);
				else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/admin" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.008"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("portal.008")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/admin-market" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.manageStore"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("ui.manageStore")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else if (__props.page === "home") {
				_push(`<section class="customer-welcome surface accent" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.010"))} ${ssrInterpolate(unref(session).account?.name)}</h2><p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.011"))} ${ssrInterpolate(unref(session).account?.membership)}</p>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.012"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("portal.012")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else if (__props.page === "services" && testEnvironment.value) {
				_push(`<!--[--><div class="portal-service-filters surface" data-v-d5ff09b0><label data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.013"))}<input${ssrRenderAttr("value", query.value)} type="search" data-v-d5ff09b0></label>`);
				_push(ssrRenderComponent(ResponsiveFilters_default, { title: _ctx.$t("socialCatalog.003") }, {
					default: withCtx(({ close }, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="portal-service-filter-fields" data-v-d5ff09b0${_scopeId}><label data-v-d5ff09b0${_scopeId}>${ssrInterpolate(_ctx.$t("ui.platform"))}<select data-v-d5ff09b0${_scopeId}><option value="" data-v-d5ff09b0${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, "") : ssrLooseEqual(platform.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
							ssrRenderList(platforms.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-d5ff09b0${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, item) : ssrLooseEqual(platform.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label><label data-v-d5ff09b0${_scopeId}>${ssrInterpolate(_ctx.$t("portal.014"))}<select data-v-d5ff09b0${_scopeId}><option value="" data-v-d5ff09b0${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
							ssrRenderList(categories.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-d5ff09b0${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, item) : ssrLooseEqual(category.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label><button class="portal-filter-apply" type="button" data-v-d5ff09b0${_scopeId}>${ssrInterpolate(_ctx.$t("common.close"))}</button></div>`);
						} else return [createVNode("div", { class: "portal-service-filter-fields" }, [
							createVNode("label", null, [createTextVNode(toDisplayString(_ctx.$t("ui.platform")), 1), withDirectives(createVNode("select", {
								"onUpdate:modelValue": ($event) => platform.value = $event,
								onChange: ($event) => category.value = ""
							}, [createVNode("option", { value: "" }, toDisplayString(_ctx.$t("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(platforms.value, (item) => {
								return openBlock(), createBlock("option", {
									key: item,
									value: item
								}, toDisplayString(item), 9, ["value"]);
							}), 128))], 40, ["onUpdate:modelValue", "onChange"]), [[vModelSelect, platform.value]])]),
							createVNode("label", null, [createTextVNode(toDisplayString(_ctx.$t("portal.014")), 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => category.value = $event }, [createVNode("option", { value: "" }, toDisplayString(_ctx.$t("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(categories.value, (item) => {
								return openBlock(), createBlock("option", {
									key: item,
									value: item
								}, toDisplayString(item), 9, ["value"]);
							}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, category.value]])]),
							createVNode("button", {
								class: "portal-filter-apply",
								type: "button",
								onClick: ($event) => close()
							}, toDisplayString(_ctx.$t("common.close")), 9, ["onClick"])
						])];
					}),
					_: 1
				}, _parent));
				_push(`</div>`);
				if (!matches.value.length) _push(`<p role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.015"))}</p>`);
				else {
					_push(`<div class="grid gap-4 sm:grid-cols-2" data-v-d5ff09b0><!--[-->`);
					ssrRenderList(matches.value, (item) => {
						_push(`<article class="surface service-product-card" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(item.name)}</h2>`);
						if (testEnvironment.value) _push(`<p class="eyebrow" data-v-d5ff09b0>${ssrInterpolate(item.source === "24social" ? _ctx.$t("portal.016") : _ctx.$t("portal.017"))}</p>`);
						else _push(`<!---->`);
						_push(`<p data-v-d5ff09b0>${ssrInterpolate(item.description)}</p><p data-v-d5ff09b0>${ssrInterpolate(unref(money)(item.price))} / ${ssrInterpolate(item.unit)}</p>`);
						if (testEnvironment.value) _push(`<button class="primary" type="button" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.018"))}</button>`);
						else _push(`<!---->`);
						_push(`</article>`);
					});
					_push(`<!--]--></div>`);
				}
				if (selected.value && testEnvironment.value) {
					_push(`<article class="surface checkout-panel space-y-4" aria-labelledby="service-checkout-title" data-v-d5ff09b0><h2 id="service-checkout-title" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.019"))} · ${ssrInterpolate(selected.value.name)}</h2><label data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("ui.quantity"))}<input${ssrRenderAttr("value", quantity.value)} type="number"${ssrRenderAttr("min", selected.value.minimum ?? 1)}${ssrRenderAttr("max", selected.value.maximum ?? 1e6)} data-v-d5ff09b0></label><button type="button"${ssrIncludeBooleanAttr(!Number.isSafeInteger(quantity.value) || quantity.value < 1) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.020"))}</button><label data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.021"))}<input${ssrRenderAttr("value", target.value)} type="url" inputmode="url" maxlength="500" autocomplete="url" placeholder="https://example.test/local" data-v-d5ff09b0></label><!--[-->`);
					ssrRenderList(additionalTargets.value, (_, index) => {
						_push(`<div class="button-row customer-follow-form" data-v-d5ff09b0><label data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.021"))} ${ssrInterpolate(index + 2)}<input${ssrRenderAttr("value", additionalTargets.value[index])} type="url" maxlength="500" placeholder="https://example.test/local" data-v-d5ff09b0></label><button type="button"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("customer.remove"))}</button></div>`);
					});
					_push(`<!--]--><button type="button"${ssrIncludeBooleanAttr(submitting.value || additionalTargets.value.length >= 24) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("customer.addTarget"))}</button>`);
					if (quote.value) _push(`<p aria-live="polite" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.022"))} ${ssrInterpolate(unref(money)(quote.value.subtotal))} · ${ssrInterpolate(_ctx.$t("shopCart.010"))} ${ssrInterpolate(quote.value.discount)}${ssrInterpolate(_ctx.$t("portal.023"))} ${ssrInterpolate(unref(money)(quote.value.total))} · MOCK</p>`);
					else _push(`<!---->`);
					_push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.024"))}</p>`);
					if (error.value) _push(`<p role="alert" data-v-d5ff09b0>${ssrInterpolate(error.value)}</p>`);
					else _push(`<!---->`);
					if (quote.value && additionalTargets.value.length) _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("customer.batchTotal"))} · ${ssrInterpolate(unref(money)(batchTotal.value))}</p>`);
					else _push(`<!---->`);
					_push(`<button class="primary" type="button"${ssrIncludeBooleanAttr(submitting.value || !quote.value || !target.value.trim() || additionalTargets.value.some((url) => !url.trim()) || batchTotal.value > (unref(session).account?.balance ?? 0)) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.025"))}</button><button type="button"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("common.close"))}</button>`);
					if (quote.value && batchTotal.value > (unref(session).account?.balance ?? 0)) _push(`<p role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("shopCart.016"))}</p>`);
					else _push(`<!---->`);
					_push(`</article>`);
				} else _push(`<!---->`);
				if (notice.value) {
					_push(`<p role="status" data-v-d5ff09b0>${ssrInterpolate(notice.value)} `);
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
			} else if (__props.page === "services") _push(`<section class="surface" role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("socialCatalog.010"))}</section>`);
			else if (__props.page === "orders") {
				_push(`<section class="space-y-4" data-v-d5ff09b0>`);
				if (!serviceOrders.value.length) _push(`<p class="surface" role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.027"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(serviceOrders.value, (order) => {
					_push(`<article class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>#${ssrInterpolate(order.id)} · ${ssrInterpolate(order.service_name)}</h2><p data-v-d5ff09b0>${ssrInterpolate(order.quantity)} ${ssrInterpolate(_ctx.$t("socialCatalogAdmin.038"))} · ${ssrInterpolate(unref(money)(order.total))} · ${ssrInterpolate(order.status)}</p><p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.028"))} ${ssrInterpolate(order.target)} · ${ssrInterpolate(order.created)} UTC</p></article>`);
				});
				_push(`<!--]-->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/orders" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("ui.socialHistory"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("ui.socialHistory")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else if (__props.page === "admin" && unref(session).account?.role === "admin" && stats.value) {
				_push(`<section class="admin-metrics grid gap-4 sm:grid-cols-2" data-v-d5ff09b0>`);
				if (stats.value.total_users !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.004"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.total_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.active_users !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.005"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.active_users)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.orders !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.030"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(stats.value.orders)}</p></div>`);
				else _push(`<!---->`);
				if (stats.value.test_revenue !== void 0) _push(`<div class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.007"))}</h2><p data-v-d5ff09b0>${ssrInterpolate(unref(money)(stats.value.test_revenue))}</p></div>`);
				else _push(`<!---->`);
				if (unref(session).account.permissions.includes("roles")) _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/admin",
					query: { section: "roles" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("adminCenter.menu.roles"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("adminCenter.menu.roles")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (__props.page === "admin") _push(`<section class="surface" data-v-d5ff09b0><p role="alert" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.032"))}</p></section>`);
			else if (__props.page === "wallet" && !testEnvironment.value) _push(`<section class="surface" role="status" data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("customer.depositUnavailable"))}</section>`);
			else if (__props.page === "wallet" && wallet.value && testEnvironment.value) {
				_push(`<section class="wallet-dashboard" data-v-d5ff09b0><header class="wallet-hero" data-v-d5ff09b0><p class="eyebrow" data-v-d5ff09b0>SOCIALONE TEST WALLET</p><span data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.033"))}</span><strong data-v-d5ff09b0>${ssrInterpolate(unref(money)(wallet.value.balance))}</strong><small data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.034"))}</small></header><div class="wallet-content surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.035"))}</h2>`);
				if (!wallet.value.ledger.length) _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.036"))}</p>`);
				else {
					_push(`<ul class="divide-y divide-slate-200" data-v-d5ff09b0><!--[-->`);
					ssrRenderList(wallet.value.ledger, (entry) => {
						_push(`<li class="py-3" data-v-d5ff09b0>${ssrInterpolate(unref(money)(entry.amount))} · ${ssrInterpolate(entry.kind)} · ${ssrInterpolate(entry.created)} UTC </li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`</div><form class="wallet-topup surface space-y-3" data-v-d5ff09b0><label data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.037"))}<input${ssrRenderAttr("value", credit.value)} required type="number" min="1" max="10000" step="0.01"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""} data-v-d5ff09b0></label><button class="primary" type="submit"${ssrIncludeBooleanAttr(submitting.value) ? " disabled" : ""} data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.038"))}</button>`);
				if (notice.value) _push(`<p role="status" data-v-d5ff09b0>${ssrInterpolate(notice.value)}</p>`);
				else _push(`<!---->`);
				if (error.value) _push(`<p role="alert" data-v-d5ff09b0>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`</form>`);
				if (unref(session).account?.role === "customer") _push(ssrRenderComponent(WalletDeposits_default, { onBalanceChanged: reloadWallet }, null, _parent));
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (__props.page === "history") {
				_push(`<section class="space-y-4" data-v-d5ff09b0>`);
				if (!orders.value.length) _push(`<p data-v-d5ff09b0>${ssrInterpolate(_ctx.$t("portal.039"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(orders.value, (order) => {
					_push(`<article class="surface" data-v-d5ff09b0><h2 data-v-d5ff09b0>#${ssrInterpolate(order.id)} · ${ssrInterpolate(order.game_name)}</h2><p data-v-d5ff09b0>${ssrInterpolate(order.package_name)} · UID ${ssrInterpolate(order.uid)} · ${ssrInterpolate(unref(money)(order.retail))}</p><p data-v-d5ff09b0>${ssrInterpolate(order.status)} · ${ssrInterpolate(order.created)} UTC</p></article>`);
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
var Portal_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Portal_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d5ff09b0"]]);
export { Portal_default as default };
