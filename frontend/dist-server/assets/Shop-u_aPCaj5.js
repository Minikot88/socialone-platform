import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { B as sampleLabel, G as _plugin_vue_export_helper_default, M as useRecentShopViews, Y as money, at as useI18n, et as stripLocale, g as MediaCover_default, it as usePublicData, j as useSession, n as productCategories, q as api, t as isValidShopSku } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as ShopCart_default } from "./ShopCart-DD0j17TI.js";
// src/pages/Shop.vue?vue&type=script&setup=true&lang.ts
var Shop_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Shop",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const { locale } = useI18n();
		const session = useSession();
		const recentViews = useRecentShopViews();
		const snapshot = usePublicData();
		const catalog = ref(snapshot.value?.shop);
		const catalogLocale = ref(snapshot.value?.locale === String(route.params.locale || locale.value || "th") ? snapshot.value.locale : "");
		const activeLocale = computed(() => String(route.params.locale || locale.value || "th"));
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const requestedShopSku = computed(() => {
			const sku = route.query.q;
			return typeof route.path === "string" && stripLocale(route.path) === "/shop" && route.query.exact_sku === "1" && isValidShopSku(sku) && query.value === sku ? sku : void 0;
		});
		let catalogRequestRevision = 0;
		const catalogRequestSku = ref(snapshot.value ? requestedShopSku.value : void 0);
		const pendingShopSku = ref(null);
		const selected = ref();
		const category = ref("");
		const savedOnly = ref(false);
		const saved = ref([]);
		ref("");
		const selectedAccountId = ref();
		const quote = ref();
		const quoteChanged = ref(false);
		const retryPending = ref(false);
		const busy = ref(false);
		const cartActionBusy = ref(false);
		const error = ref("");
		const purchased = ref();
		const cartVersion = ref(0);
		const cartQuantity = ref(0);
		const cartChangeAnnouncement = ref(null);
		const formattedCartChangeAnnouncement = computed(() => cartChangeAnnouncement.value === null ? "" : new Intl.NumberFormat(locale.value).format(cartChangeAnnouncement.value));
		const insufficientCredit = computed(() => !!quote.value && quote.value.price > (session.account?.balance ?? 0));
		const canConfirm = computed(() => !!quote.value && !busy.value && session.account?.id === selectedAccountId.value && !cartActionBusy.value && (retryPending.value || !insufficientCredit.value));
		function closeCheckout() {
			selected.value = void 0;
			quote.value = void 0;
			retryPending.value = false;
		}
		const items = computed(() => catalog.value?.products.filter((item) => (!requestedShopSku.value || item.sku === requestedShopSku.value) && (!category.value || item.category === category.value) && (!savedOnly.value || saved.value.includes(item.id)) && (() => {
			const normalize = (value) => value.normalize("NFKC").toLocaleLowerCase(locale.value);
			const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
			const searchable = normalize([
				item.sku,
				item.name,
				item.game,
				item.platform
			].join(" "));
			return terms.every((term) => searchable.includes(term));
		})()) ?? []);
		const recommendedProducts = computed(() => catalog.value?.recommended ?? []);
		const recentProducts = computed(() => {
			if (catalogLocale.value !== activeLocale.value || pendingShopSku.value !== null || catalogRequestSku.value !== void 0) return [];
			const eligibleById = /* @__PURE__ */ new Map();
			for (const item of catalog.value?.products ?? []) if (item.stock > 0) eligibleById.set(item.id, item);
			for (const item of recommendedProducts.value) if (item.stock > 0 && !eligibleById.has(item.id)) eligibleById.set(item.id, item);
			return recentViews.productIds.flatMap((id) => {
				const item = eligibleById.get(id);
				return item ? [item] : [];
			});
		});
		const showRecommendations = computed(() => catalogLocale.value === activeLocale.value && recommendedProducts.value.length > 0 && !query.value.trim() && !route.query.q && !category.value && !savedOnly.value);
		const showRecentProducts = computed(() => session.account?.role === "customer" && recentViews.customerId === session.account.id && recentProducts.value.length > 0 && catalogLocale.value === activeLocale.value && pendingShopSku.value === null && catalogRequestSku.value === void 0 && !query.value.trim() && !route.query.q && !category.value && !savedOnly.value);
		const productDestination = (item) => item.localized_slug ? { path: "/shop/" + encodeURIComponent(item.localized_slug) } : {
			path: "/shop/" + encodeURIComponent(item.sku),
			query: { source_ref: "1" }
		};
		async function load() {
			const revision = ++catalogRequestRevision;
			const requestedLocale = activeLocale.value;
			const requestedSku = requestedShopSku.value;
			pendingShopSku.value = { sku: requestedSku };
			const params = new URLSearchParams({
				locale: requestedLocale,
				path: "shop"
			});
			if (requestedSku) params.set("shop_sku", requestedSku);
			try {
				const data = await api("market/render-snapshot?" + params);
				if (revision !== catalogRequestRevision || requestedLocale !== activeLocale.value || requestedSku !== requestedShopSku.value) return;
				catalog.value = data.shop;
				catalogLocale.value = data.locale === requestedLocale ? data.locale : "";
				catalogRequestSku.value = requestedSku;
				pendingShopSku.value = null;
				if (session.account?.role === "customer") saved.value = (await api("shop/wishlist")).ids;
			} catch (failure) {
				if (revision === catalogRequestRevision) {
					catalogLocale.value = "";
					pendingShopSku.value = null;
					throw failure;
				}
			}
		}
		onMounted(async () => {
			try {
				await load();
			} catch (failure) {
				error.value = failure.message;
			}
		});
		function reloadForShopProjection() {
			const wantedSku = requestedShopSku.value;
			if (pendingShopSku.value !== null) {
				if (pendingShopSku.value.sku === wantedSku) return;
			} else if (catalogRequestSku.value === wantedSku) return;
			catalogLocale.value = "";
			load().catch((failure) => {
				error.value = failure.message;
			});
		}
		watch(query, reloadForShopProjection);
		watch([() => route.query.q, () => route.query.exact_sku], ([q]) => {
			query.value = typeof q === "string" ? q : "";
			reloadForShopProjection();
		});
		watch(snapshot, (data) => {
			if (!data) return;
			catalog.value = data.shop;
			catalogLocale.value = data.locale === activeLocale.value ? data.locale : "";
			catalogRequestSku.value = requestedShopSku.value;
			pendingShopSku.value = null;
			catalogRequestRevision++;
		});
		watch(activeLocale, async () => {
			catalogLocale.value = "";
			try {
				await load();
			} catch (failure) {
				error.value = failure.message;
			}
		});
		watch(() => session.account?.id, (id) => {
			if (id !== selectedAccountId.value) closeCheckout();
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading" data-v-d7e2b874><h1 data-v-d7e2b874>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common.shop"))}</h1><p data-v-d7e2b874>${ssrInterpolate(unref(snapshot)?.translation?.description || _ctx.$t("common.testWallet"))}</p></div><div class="commerce-toolbar surface grid gap-4 sm:grid-cols-2" data-v-d7e2b874><label data-v-d7e2b874>${ssrInterpolate(_ctx.$t("ui.searchProducts"))}<input${ssrRenderAttr("value", query.value)} type="search" data-v-d7e2b874></label><label data-v-d7e2b874>${ssrInterpolate(_ctx.$t("ui.category"))}<select data-v-d7e2b874><option value="" data-v-d7e2b874${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("ui.allCategories"))}</option><!--[-->`);
			ssrRenderList(unref(productCategories), (label, key) => {
				_push(`<option${ssrRenderAttr("value", key)} data-v-d7e2b874${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, key) : ssrLooseEqual(category.value, key)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t(label))}</option>`);
			});
			_push(`<!--]--></select></label>`);
			if (unref(session).account?.role === "customer") _push(`<label class="inline-choice" data-v-d7e2b874><input${ssrRenderDynamicModel("checkbox", savedOnly.value, void 0)} type="checkbox" data-v-d7e2b874> ${ssrInterpolate(_ctx.$t("shop.001"))}</label>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (error.value) _push(`<p role="alert" data-v-d7e2b874>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (showRecommendations.value) {
				_push(`<section class="surface shop-recommendations" aria-labelledby="shop-recommended-heading" data-test="shop-recommendations" data-v-d7e2b874><h2 id="shop-recommended-heading" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.recommendedProducts"))}</h2><div class="tile-grid shop-recommended-grid" data-v-d7e2b874><!--[-->`);
				ssrRenderList(recommendedProducts.value, (item) => {
					_push(`<article class="surface product-tile" data-v-d7e2b874>`);
					if (item.is_sample) _push(`<small class="product-sample-label" data-v-d7e2b874>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(MediaCover_default, {
						src: item.image,
						alt: item.image_alt,
						title: item.name,
						kind: item.platform
					}, null, _parent));
					_push(`<h3 data-v-d7e2b874>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: productDestination(item) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(item.name)}`);
							else return [createTextVNode(toDisplayString(item.name), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h3><p data-v-d7e2b874>${ssrInterpolate(item.game)} · ${ssrInterpolate(item.platform)} · ${ssrInterpolate(item.region)}</p><strong data-v-d7e2b874>${ssrInterpolate(unref(money)(item.price))}</strong></article>`);
				});
				_push(`<!--]--></div></section>`);
			} else _push(`<!---->`);
			if (showRecentProducts.value) {
				_push(`<section class="surface shop-recommendations" aria-labelledby="shop-recently-viewed-heading" data-test="shop-recently-viewed" data-v-d7e2b874><h2 id="shop-recently-viewed-heading" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.recentlyViewed"))}</h2><div class="tile-grid shop-recommended-grid" data-v-d7e2b874><!--[-->`);
				ssrRenderList(recentProducts.value, (item) => {
					_push(`<article class="surface product-tile" data-v-d7e2b874>`);
					if (item.is_sample) _push(`<small class="product-sample-label" data-v-d7e2b874>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(MediaCover_default, {
						src: item.image,
						alt: item.image_alt,
						title: item.name,
						kind: item.platform
					}, null, _parent));
					_push(`<h3 data-v-d7e2b874>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: productDestination(item) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(item.name)}`);
							else return [createTextVNode(toDisplayString(item.name), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h3><p data-v-d7e2b874>${ssrInterpolate(item.game)} · ${ssrInterpolate(item.platform)} · ${ssrInterpolate(item.region)}</p><strong data-v-d7e2b874>${ssrInterpolate(unref(money)(item.price))}</strong></article>`);
				});
				_push(`<!--]--></div></section>`);
			} else _push(`<!---->`);
			if (unref(session).account?.role === "customer") _push(ssrRenderComponent(ShopCart_default, {
				key: cartVersion.value,
				"external-busy": busy.value,
				onPurchased: load,
				onQuantityChanged: ($event) => cartQuantity.value = $event,
				onCartMutated: ($event) => cartChangeAnnouncement.value = $event,
				onMutationBusy: ($event) => cartActionBusy.value = $event
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-test="shop-cart-count-status" data-v-d7e2b874>`);
			if (cartChangeAnnouncement.value !== null) _push(`<!--[-->${ssrInterpolate(_ctx.$t("ui.cart"))} ${ssrInterpolate(formattedCartChangeAnnouncement.value)}<!--]-->`);
			else _push(`<!---->`);
			_push(`</p>`);
			if (purchased.value) {
				_push(`<p role="status" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.002"))} #${ssrInterpolate(purchased.value)} `);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("shop.003"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("shop.003")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</p>`);
			} else _push(`<!---->`);
			if (selected.value && unref(session).account?.id === selectedAccountId.value) {
				_push(`<section class="surface checkout-panel accent space-y-3" data-v-d7e2b874><h2 data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.004"))} · ${ssrInterpolate(quote.value?.name ?? selected.value.name)}</h2>`);
				if (quoteChanged.value) _push(`<p role="alert" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.quoteChanged"))}</p>`);
				else _push(`<!---->`);
				if (quote.value) _push(`<!--[--><p data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.005"))} ${ssrInterpolate(unref(money)(quote.value.price))}</p><p data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.009"))} · ${ssrInterpolate(quote.value.warranty)}</p><!--]-->`);
				else _push(`<!---->`);
				_push(`<div class="button-row" data-v-d7e2b874><button class="primary" type="button"${ssrIncludeBooleanAttr(!canConfirm.value) ? " disabled" : ""} data-v-d7e2b874>${ssrInterpolate(_ctx.$t(retryPending.value ? "shop.retryCheckout" : "shop.007"))}</button>`);
				if (!quote.value && !busy.value) _push(`<button type="button" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.retryQuote"))}</button>`);
				else _push(`<!---->`);
				_push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-d7e2b874>${ssrInterpolate(_ctx.$t("common.close"))}</button></div>`);
				if (insufficientCredit.value && !retryPending.value) {
					_push(`<p role="status" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shopCart.016"))} `);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/wallet" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("portal.038"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("portal.038")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</p>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (!catalog.value && !error.value) _push(`<p role="status" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("ui.loadingProducts"))}</p>`);
			else if (catalog.value && !items.value.length) _push(`<p role="status" data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.008"))}</p>`);
			else {
				_push(`<section class="tile-grid shop-product-grid" data-v-d7e2b874><!--[-->`);
				ssrRenderList(items.value, (item) => {
					_push(`<article class="surface product-tile" data-v-d7e2b874>`);
					if (item.is_sample) _push(`<small class="product-sample-label" data-v-d7e2b874>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</small>`);
					else _push(`<!---->`);
					_push(ssrRenderComponent(MediaCover_default, {
						src: item.image,
						alt: item.image_alt,
						title: item.name,
						kind: item.platform
					}, null, _parent));
					_push(`<h2 data-v-d7e2b874>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: productDestination(item) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(item.name)}`);
							else return [createTextVNode(toDisplayString(item.name), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h2><p data-v-d7e2b874>${ssrInterpolate(item.game)} · ${ssrInterpolate(item.platform)} · ${ssrInterpolate(item.region)}</p><p data-v-d7e2b874>${ssrInterpolate(item.description)}</p><details data-v-d7e2b874><summary data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.009"))}</summary><p data-v-d7e2b874>${ssrInterpolate(item.warranty)}</p></details><div class="section-heading" data-v-d7e2b874><strong data-v-d7e2b874>${ssrInterpolate(unref(money)(item.price))}</strong><span data-v-d7e2b874>${ssrInterpolate(item.stock ? _ctx.$t("adminMarket.019") + " " + item.stock : _ctx.$t("ui.outOfStock"))}</span></div><div class="button-row product-actions" data-v-d7e2b874>`);
					if (unref(session).account?.role === "customer") _push(`<button type="button" class="primary"${ssrIncludeBooleanAttr(busy.value || cartActionBusy.value || retryPending.value || !item.stock) ? " disabled" : ""} data-v-d7e2b874>${ssrInterpolate(_ctx.$t("shop.010"))}</button>`);
					else _push(`<!---->`);
					if (unref(session).account?.role === "customer") _push(`<button${ssrIncludeBooleanAttr(busy.value || cartActionBusy.value || !item.stock || cartQuantity.value >= 20) ? " disabled" : ""} data-v-d7e2b874>${ssrInterpolate(_ctx.$t("ui.addToCart"))}</button>`);
					else if (!unref(session).account && item.stock) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("shop.011"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("shop.011")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
					if (unref(session).account?.role === "customer") _push(`<button type="button"${ssrRenderAttr("aria-pressed", saved.value.includes(item.id))}${ssrIncludeBooleanAttr(busy.value || cartActionBusy.value) ? " disabled" : ""} data-v-d7e2b874>${ssrInterpolate(saved.value.includes(item.id) ? _ctx.$t("shop.012") : _ctx.$t("shop.013"))}</button>`);
					else _push(`<!---->`);
					_push(`</div></article>`);
				});
				_push(`<!--]--></section>`);
			}
			_push(`<!--]-->`);
		};
	}
});
// src/pages/Shop.vue
var _sfc_setup = Shop_vue_vue_type_script_setup_true_lang_default.setup;
Shop_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Shop.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Shop_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Shop_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d7e2b874"]]);
export { Shop_default as default };
