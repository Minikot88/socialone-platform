import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { G as money, I as sampleLabel, U as api, V as _plugin_vue_export_helper_default, j as useSession, r as thaiDate, tt as useI18n } from "../entry-server.js";
// src/components/ShopCart.vue?vue&type=script&setup=true&lang.ts
var ShopCart_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ShopCart",
	__ssrInlineRender: true,
	props: {
		standalone: { type: Boolean },
		externalBusy: {
			type: Boolean,
			default: false
		}
	},
	emits: [
		"purchased",
		"quantity-changed",
		"cart-mutated",
		"mutation-busy"
	],
	setup(__props, { emit: __emit }) {
		const session = useSession();
		const { locale, t } = useI18n();
		const props = __props;
		const emit = __emit;
		const feeLabels = {
			ar: "رسوم الدفع",
			de: "Gebühr",
			en: "Checkout fee",
			es: "Cargo de pago",
			fr: "Frais de paiement",
			id: "Biaya pembayaran",
			ja: "決済手数料",
			ko: "결제 수수료",
			ms: "Yuran pembayaran",
			pt: "Taxa de pagamento",
			th: "ค่าธรรมเนียมชำระเงิน",
			vi: "Phí thanh toán",
			"zh-hans": "结账费用",
			"zh-hant": "結帳費用"
		};
		const feeLabel = computed(() => feeLabels[locale.value] ?? feeLabels.th);
		const items = ref([]);
		const initialLoading = ref(true);
		const coupon = ref("");
		const quote = ref();
		const busy = ref(false);
		const error = ref();
		const status = ref();
		crypto.randomUUID();
		crypto.randomUUID();
		const reservationExpires = ref(null);
		const stockHoldExpired = ref(false);
		const reserveWallet = ref(false);
		const heldCredit = ref(0);
		const errorMessage = computed(() => {
			const failure = error.value;
			if (!failure) return "";
			return "key" in failure ? t(`shopCart.${failure.key}`) : failure.message;
		});
		const statusMessage = computed(() => {
			const outcome = status.value;
			if (!outcome) return "";
			if ("orderId" in outcome) return t("shopCart.paymentSuccess", { id: outcome.orderId });
			if (!reservationExpires.value) return "";
			return t(outcome.heldWallet ? "shopCart.walletAndStockReserved" : "shopCart.stockReserved");
		});
		const checkoutBalance = computed(() => (session.account?.balance ?? 0) + heldCredit.value);
		const cartQuantity = computed(() => items.value.reduce((total, item) => total + item.quantity, 0));
		const controlsBusy = computed(() => busy.value || props.externalBusy);
		const changedCartQuantity = ref(null);
		const formattedChangedCartQuantity = computed(() => changedCartQuantity.value === null ? "" : new Intl.NumberFormat(locale.value).format(changedCartQuantity.value));
		const reviewedPrices = ref(/* @__PURE__ */ new Map());
		watch(reservationExpires, (deadline, _previous, onCleanup) => {
			if (!deadline) return;
			const delay = Date.parse(deadline) - Date.now();
			if (!Number.isFinite(delay)) {
				reservationExpires.value = null;
				return;
			}
			const expire = () => {
				reservationExpires.value = null;
				stockHoldExpired.value = true;
			};
			if (delay <= 0) {
				expire();
				return;
			}
			stockHoldExpired.value = false;
			const timer = window.setTimeout(expire, delay);
			onCleanup(() => window.clearTimeout(timer));
		});
		async function load() {
			const cart = await api("shop/cart");
			if (quote.value) for (const item of cart.items) {
				if (reviewedPrices.value.get(item.id) !== void 0 && reviewedPrices.value.get(item.id) !== item.price) {
					error.value = { key: "priceChanged" };
					quote.value = void 0;
					break;
				}
				if (item.stock < item.quantity || item.state === "archived") {
					error.value = { key: "stockChanged" };
					quote.value = void 0;
					break;
				}
			}
			items.value = cart.items;
			emit("quantity-changed", cartQuantity.value);
			reservationExpires.value = cart.reservation_expires ?? null;
			heldCredit.value = cart.wallet_hold?.amount ?? 0;
		}
		onMounted(() => load().catch((failure) => {
			error.value = { message: failure.message };
		}).finally(() => {
			initialLoading.value = false;
		}));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (__props.standalone) _push(`<div class="page-heading" data-v-c1e50624><h1 data-v-c1e50624>${ssrInterpolate(_ctx.$t("customer.cart"))}</h1></div>`);
			else _push(`<!---->`);
			_push(`<section class="surface cart-panel space-y-4" aria-labelledby="cart-title" data-v-c1e50624><h2 id="cart-title" data-v-c1e50624>${ssrInterpolate(_ctx.$t("ui.cart"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}</h2>`);
			if (__props.standalone) {
				_push(`<p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-test="cart-count-status" data-v-c1e50624>`);
				if (changedCartQuantity.value !== null) _push(`<!--[-->${ssrInterpolate(_ctx.$t("ui.cart"))} ${ssrInterpolate(formattedChangedCartQuantity.value)}<!--]-->`);
				else _push(`<!---->`);
				_push(`</p>`);
			} else _push(`<!---->`);
			if (errorMessage.value) _push(`<p role="alert" data-v-c1e50624>${ssrInterpolate(errorMessage.value)}</p>`);
			else _push(`<!---->`);
			if (statusMessage.value) {
				_push(`<p role="status" data-v-c1e50624>${ssrInterpolate(statusMessage.value)} `);
				if (status.value && "orderId" in status.value) _push(ssrRenderComponent(_component_LocaleLink, { to: "/purchases" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("shopCart.002"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("shopCart.002")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</p>`);
			} else _push(`<!---->`);
			if (initialLoading.value) _push(`<p role="status" aria-live="polite" data-test="cart-load-status" data-v-c1e50624>${ssrInterpolate(_ctx.$t("customer.loading"))}</p>`);
			else if (!items.value.length && !errorMessage.value) _push(`<p data-v-c1e50624>${ssrInterpolate(_ctx.$t("ui.emptyCart"))}</p>`);
			else _push(`<!---->`);
			if (reservationExpires.value || stockHoldExpired.value) {
				_push(`<p role="status" aria-atomic="true" data-test="cart-stock-hold-status" data-v-c1e50624>`);
				if (reservationExpires.value) _push(`<!--[-->${ssrInterpolate(_ctx.$t("shopCart.003"))} ${ssrInterpolate(unref(thaiDate)(reservationExpires.value))} ${ssrInterpolate(_ctx.$t("shopCart.004"))}<!--]-->`);
				else if (stockHoldExpired.value) _push(`<!--[-->${ssrInterpolate(_ctx.$t("shopCart.stockHoldExpired"))}<!--]-->`);
				else _push(`<!---->`);
				_push(`</p>`);
			} else _push(`<!---->`);
			if (heldCredit.value) _push(`<p data-test="cart-held-test-credit" data-v-c1e50624>${ssrInterpolate(_ctx.$t(reservationExpires.value ? "shopCart.heldTestCredit" : "shopCart.lastReportedHeldTestCredit", { amount: unref(money)(heldCredit.value) }))}</p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<article class="cart-item" data-v-c1e50624><div class="cart-item-info" data-v-c1e50624><h3 data-v-c1e50624>${ssrInterpolate(item.name)}</h3>`);
				if (item.is_sample) _push(`<span class="sample-label" data-v-c1e50624>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</span>`);
				else _push(`<!---->`);
				_push(`<p data-v-c1e50624><bdi class="cart-price" data-v-c1e50624>${ssrInterpolate(unref(money)(item.price))}</bdi> × <bdi data-v-c1e50624>${ssrInterpolate(item.quantity)}</bdi> · ${ssrInterpolate(_ctx.$t("ui.stock"))} <bdi data-v-c1e50624>${ssrInterpolate(item.stock)}</bdi> `);
				if (item.state && item.state !== "published") _push(`<span data-v-c1e50624>· ${ssrInterpolate(_ctx.$t("assetManager.007"))} ${ssrInterpolate(item.state)}</span>`);
				else _push(`<!---->`);
				_push(`</p></div><div class="cart-actions" data-v-c1e50624><button${ssrIncludeBooleanAttr(controlsBusy.value || item.quantity <= 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("shopCart.005") + " " + item.name)} data-v-c1e50624>−</button><button${ssrIncludeBooleanAttr(controlsBusy.value || cartQuantity.value >= 20) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("shopCart.006") + " " + item.name)} data-v-c1e50624>+</button><button${ssrIncludeBooleanAttr(controlsBusy.value) ? " disabled" : ""} data-v-c1e50624>${ssrInterpolate(_ctx.$t("ui.remove"))}</button></div></article>`);
			});
			_push(`<!--]-->`);
			if (items.value.length) {
				_push(`<!--[--><label data-v-c1e50624>${ssrInterpolate(_ctx.$t("ui.coupon"))}<input${ssrRenderAttr("value", coupon.value)} maxlength="40" data-v-c1e50624></label><p data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.007"))}</p><button${ssrIncludeBooleanAttr(controlsBusy.value) ? " disabled" : ""} data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.008"))}</button>`);
				if (quote.value) {
					_push(`<div class="surface cart-quote space-y-3" data-v-c1e50624><p class="quote-prices" data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.009"))} <bdi data-v-c1e50624>${ssrInterpolate(unref(money)(quote.value.subtotal))}</bdi> · ${ssrInterpolate(_ctx.$t("shopCart.010"))} <bdi data-v-c1e50624>${ssrInterpolate(unref(money)(quote.value.discount))}</bdi>`);
					if (quote.value.fee) _push(`<!--[--> · ${ssrInterpolate(feeLabel.value)} <bdi data-v-c1e50624>${ssrInterpolate(unref(money)(quote.value.fee))}</bdi><!--]-->`);
					else _push(`<!---->`);
					_push(` · ${ssrInterpolate(_ctx.$t("shopCart.011"))} <bdi data-v-c1e50624>${ssrInterpolate(unref(money)(quote.value.total))}</bdi></p>`);
					if (items.value.some((item) => item.stock < item.quantity)) _push(`<p role="alert" data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.012"))}</p>`);
					else _push(`<!---->`);
					_push(`<p data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.013"))}</p><label class="inline-choice" data-v-c1e50624><input${ssrRenderDynamicModel("checkbox", reserveWallet.value, void 0)} type="checkbox"${ssrIncludeBooleanAttr(controlsBusy.value) ? " disabled" : ""} data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.reserveTestCredit"))}</label><button${ssrIncludeBooleanAttr(controlsBusy.value) ? " disabled" : ""} data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.014"))}</button><button class="primary"${ssrIncludeBooleanAttr(controlsBusy.value || quote.value.total > checkoutBalance.value) ? " disabled" : ""} data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.015"))}</button>`);
					if (quote.value.total > checkoutBalance.value) _push(`<p data-v-c1e50624>${ssrInterpolate(_ctx.$t("shopCart.016"))}</p>`);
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
var ShopCart_default = /*#__PURE__*/ _plugin_vue_export_helper_default(ShopCart_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-c1e50624"]]);
export { ShopCart_exports as n, ShopCart_default as t };
