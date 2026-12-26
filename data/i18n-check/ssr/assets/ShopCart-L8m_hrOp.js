import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money } from "../entry-server.js";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/components/ShopCart.vue?vue&type=script&setup=true&lang.ts
var ShopCart_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ShopCart",
	__ssrInlineRender: true,
	props: { standalone: { type: Boolean } },
	emits: ["purchased"],
	setup(__props, { emit: __emit }) {
		const session = useSession();
		const items = ref([]);
		const coupon = ref("");
		const quote = ref();
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		const completed = ref(false);
		ref(crypto.randomUUID());
		const reservationExpires = ref(null);
		const reserveWallet = ref(false);
		const heldCredit = ref(0);
		const checkoutBalance = computed(() => (session.account?.balance ?? 0) + heldCredit.value);
		const reviewedPrices = ref(/* @__PURE__ */ new Map());
		async function load() {
			const cart = await api("shop/cart");
			if (quote.value) for (const item of cart.items) {
				if (reviewedPrices.value.get(item.id) !== void 0 && reviewedPrices.value.get(item.id) !== item.price) {
					error.value = "ราคาสินค้าเปลี่ยน กรุณาตรวจราคาตะกร้าใหม่";
					quote.value = void 0;
					break;
				}
				if (item.stock < item.quantity || item.state === "archived") {
					error.value = "สต็อกหรือสถานะสินค้าเปลี่ยน กรุณาตรวจสอบรายการอีกครั้ง";
					quote.value = void 0;
					break;
				}
			}
			items.value = cart.items;
			reservationExpires.value = cart.reservation_expires ?? null;
			heldCredit.value = cart.wallet_hold?.amount ?? 0;
		}
		onMounted(() => load().catch((failure) => {
			error.value = failure.message;
		}));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (__props.standalone) _push(`<div class="page-heading"><h1>${ssrInterpolate(_ctx.$t("customer.cart"))}</h1></div>`);
			else _push(`<!---->`);
			_push(`<section class="surface space-y-4" aria-labelledby="cart-title"><h2 id="cart-title">${ssrInterpolate(_ctx.$t("ui.cart"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}</h2>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) {
				_push(`<p role="status">${ssrInterpolate(status.value)} `);
				if (completed.value) _push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("shopCart.002"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("shopCart.002")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</p>`);
			} else _push(`<!---->`);
			if (!items.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("ui.emptyCart"))}</p>`);
			else _push(`<!---->`);
			if (reservationExpires.value) _push(`<p>${ssrInterpolate(_ctx.$t("shopCart.003"))} ${ssrInterpolate(unref(thaiDate)(reservationExpires.value))} ${ssrInterpolate(_ctx.$t("shopCart.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<article class="space-y-2"><h3>${ssrInterpolate(item.name)}</h3><p>${ssrInterpolate(unref(money)(item.price))} × ${ssrInterpolate(item.quantity)} · ${ssrInterpolate(_ctx.$t("ui.stock"))} ${ssrInterpolate(item.stock)} `);
				if (item.state && item.state !== "published") _push(`<span>· ${ssrInterpolate(_ctx.$t("assetManager.007"))} ${ssrInterpolate(item.state)}</span>`);
				else _push(`<!---->`);
				_push(`</p><div class="button-row"><button${ssrIncludeBooleanAttr(busy.value || item.quantity <= 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("shopCart.005") + " " + item.name)}>−</button><button${ssrIncludeBooleanAttr(busy.value || item.quantity >= 20) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("shopCart.006") + " " + item.name)}>+</button><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("ui.remove"))}</button></div></article>`);
			});
			_push(`<!--]-->`);
			if (items.value.length) {
				_push(`<!--[--><label>${ssrInterpolate(_ctx.$t("ui.coupon"))}<input${ssrRenderAttr("value", coupon.value)} maxlength="40"></label><p>${ssrInterpolate(_ctx.$t("shopCart.007"))}</p><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shopCart.008"))}</button>`);
				if (quote.value) {
					_push(`<div class="surface space-y-3"><p>${ssrInterpolate(_ctx.$t("shopCart.009"))} ${ssrInterpolate(unref(money)(quote.value.subtotal))} · ${ssrInterpolate(_ctx.$t("shopCart.010"))} ${ssrInterpolate(unref(money)(quote.value.discount))} · ${ssrInterpolate(_ctx.$t("shopCart.011"))} ${ssrInterpolate(unref(money)(quote.value.total))}</p>`);
					if (items.value.some((item) => item.stock < item.quantity)) _push(`<p role="alert">${ssrInterpolate(_ctx.$t("shopCart.012"))}</p>`);
					else _push(`<!---->`);
					_push(`<p>${ssrInterpolate(_ctx.$t("shopCart.013"))}</p><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", reserveWallet.value, void 0)} type="checkbox">พักเครดิตทดลองพร้อมสินค้า</label>`);
					if (heldCredit.value) _push(`<p>เครดิตทดลองที่พักไว้ ${ssrInterpolate(unref(money)(heldCredit.value))}</p>`);
					else _push(`<!---->`);
					_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shopCart.014"))}</button><button class="primary"${ssrIncludeBooleanAttr(busy.value || quote.value.total > checkoutBalance.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("shopCart.015"))}</button>`);
					if (quote.value.total > checkoutBalance.value) _push(`<p>${ssrInterpolate(_ctx.$t("shopCart.016"))}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section><!--]-->`);
		};
	}
});
// src/components/ShopCart.vue
var ShopCart_exports = /* @__PURE__ */ __exportAll({ default: () => ShopCart_default });
var _sfc_setup = ShopCart_vue_vue_type_script_setup_true_lang_default.setup;
ShopCart_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ShopCart.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var ShopCart_default = ShopCart_vue_vue_type_script_setup_true_lang_default;
export { ShopCart_exports as n, ShopCart_default as t };
