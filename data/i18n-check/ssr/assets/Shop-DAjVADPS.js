import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money, o as MediaCover_default, u as usePublicData } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as productCategories } from "./market-BGX387dg.js";
import { t as ShopCart_default } from "./ShopCart-BHRtl-tR.js";
// src/pages/Shop.vue?vue&type=script&setup=true&lang.ts
var Shop_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Shop",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const session = useSession();
		const snapshot = usePublicData();
		const catalog = ref(snapshot.value?.shop);
		const selected = ref();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const category = ref("");
		const savedOnly = ref(false);
		const saved = ref([]);
		ref("");
		const selectedPrice = ref();
		const busy = ref(false);
		const error = ref("");
		const purchased = ref();
		const cartVersion = ref(0);
		const items = computed(() => catalog.value?.products.filter((item) => (!category.value || item.category === category.value) && (!savedOnly.value || saved.value.includes(item.id)) && [
			item.sku,
			item.name,
			item.game,
			item.platform
		].join(" ").toLowerCase().includes(query.value.trim().toLowerCase())) ?? []);
		async function load() {
			catalog.value = (await api("market/render-snapshot?locale=" + String(route.params.locale || "th") + "&path=shop")).shop;
			if (session.account?.role === "customer") saved.value = (await api("shop/wishlist")).ids;
		}
		onMounted(async () => {
			try {
				await load();
			} catch (failure) {
				error.value = failure.message;
			}
		});
		watch(snapshot, (data) => {
			if (data) catalog.value = data.shop;
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common.shop"))}</h1><p>${ssrInterpolate(unref(snapshot)?.translation?.description || _ctx.$t("common.testWallet"))}</p></div><div class="commerce-toolbar surface grid gap-4 sm:grid-cols-2"><label>${ssrInterpolate(_ctx.$t("ui.searchProducts"))}<input${ssrRenderAttr("value", query.value)} type="search"></label><label>${ssrInterpolate(_ctx.$t("ui.category"))}<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("ui.allCategories"))}</option><!--[-->`);
			ssrRenderList(unref(productCategories), (label, key) => {
				_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, key) : ssrLooseEqual(category.value, key)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t(label))}</option>`);
			});
			_push(`<!--]--></select></label>`);
			if (unref(session).account?.role === "customer") _push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", savedOnly.value, void 0)} type="checkbox"> ${ssrInterpolate(_ctx.$t("shop.001"))}</label>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (unref(session).account?.role === "customer") _push(ssrRenderComponent(ShopCart_default, {
				key: cartVersion.value,
				onPurchased: load
			}, null, _parent));
			else _push(`<!---->`);
			if (purchased.value) {
				_push(`<p role="status">${ssrInterpolate(_ctx.$t("shop.002"))} #${ssrInterpolate(purchased.value)} `);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("shop.003"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("shop.003")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</p>`);
			} else _push(`<!---->`);
			if (selected.value) {
				_push(`<section class="surface checkout-panel accent space-y-3"><h2>${ssrInterpolate(_ctx.$t("shop.004"))} · ${ssrInterpolate(selected.value.name)}</h2><p>${ssrInterpolate(_ctx.$t("ui.region"))} ${ssrInterpolate(selected.value.region)} · ${ssrInterpolate(selected.value.platform)} · ${ssrInterpolate(unref(money)(selected.value.price))}</p><p>${ssrInterpolate(selected.value.warranty)}</p>`);
				if (selectedPrice.value !== void 0) _push(`<p>${ssrInterpolate(_ctx.$t("shop.005"))} ${ssrInterpolate(unref(money)(selectedPrice.value))} · ${ssrInterpolate(_ctx.$t("shop.006"))}</p>`);
				else _push(`<!---->`);
				_push(`<div class="button-row"><button class="primary" type="button"${ssrIncludeBooleanAttr(busy.value || selected.value.price > (unref(session).account?.balance ?? 0)) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shop.007"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("common.close"))}</button></div>`);
				if (selected.value.price > (unref(session).account?.balance ?? 0)) {
					_push(`<p role="status">${ssrInterpolate(_ctx.$t("shopCart.016"))} `);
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
			if (!catalog.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("ui.loadingProducts"))}</p>`);
			else if (catalog.value && !items.value.length) _push(`<p role="status">${ssrInterpolate(_ctx.$t("shop.008"))}</p>`);
			else {
				_push(`<section class="tile-grid"><!--[-->`);
				ssrRenderList(items.value, (item) => {
					_push(`<article class="surface product-tile">`);
					_push(ssrRenderComponent(MediaCover_default, {
						src: item.image,
						alt: item.image_alt,
						title: item.name,
						kind: item.platform
					}, null, _parent));
					_push(`<h2>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop/" + (item.localized_slug || item.sku) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(item.name)}`);
							else return [createTextVNode(toDisplayString(item.name), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</h2><p>${ssrInterpolate(item.game)} · ${ssrInterpolate(item.platform)} · ${ssrInterpolate(item.region)}</p><p>${ssrInterpolate(item.description)}</p><details><summary>${ssrInterpolate(_ctx.$t("shop.009"))}</summary><p>${ssrInterpolate(item.warranty)}</p></details><div class="section-heading"><strong>${ssrInterpolate(unref(money)(item.price))}</strong><span>${ssrInterpolate(item.stock ? _ctx.$t("adminMarket.019") + " " + item.stock : _ctx.$t("ui.outOfStock"))}</span></div><div class="button-row product-actions">`);
					if (unref(session).account?.role === "customer") _push(`<button type="button" class="primary"${ssrIncludeBooleanAttr(busy.value || !item.stock) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shop.010"))}</button>`);
					else _push(`<!---->`);
					if (unref(session).account?.role === "customer") _push(`<button${ssrIncludeBooleanAttr(busy.value || !item.stock) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("ui.addToCart"))}</button>`);
					else if (!unref(session).account && item.stock) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("shop.011"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("shop.011")), 1)];
						}),
						_: 2
					}, _parent));
					else _push(`<!---->`);
					if (unref(session).account?.role === "customer") _push(`<button type="button"${ssrRenderAttr("aria-pressed", saved.value.includes(item.id))}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(saved.value.includes(item.id) ? _ctx.$t("shop.012") : _ctx.$t("shop.013"))}</button>`);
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
var Shop_default = Shop_vue_vue_type_script_setup_true_lang_default;
export { Shop_default as default };
