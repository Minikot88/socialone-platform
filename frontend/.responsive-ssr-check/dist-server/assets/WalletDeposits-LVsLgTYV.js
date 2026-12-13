import { defineComponent, mergeProps, onMounted, onUnmounted, ref, unref, useSSRContext } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderList } from "vue/server-renderer";
import { A as money, O as api, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/components/WalletDeposits.vue?vue&type=script&setup=true&lang.ts
var WalletDeposits_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "WalletDeposits",
	__ssrInlineRender: true,
	props: { reference: {} },
	emits: ["balance-changed"],
	setup(__props, { emit: __emit }) {
		const labels = {
			creating: "กำลังสร้างรายการ",
			pending: "รอชำระ",
			expired: "หมดอายุ",
			failed: "ชำระไม่สำเร็จ",
			paid: "เพิ่มเครดิต TEST แล้ว",
			review: "รอตรวจสอบโดยเจ้าหน้าที่",
			refunded: "คืนเงิน TEST แล้ว"
		};
		useSession();
		const props = __props;
		const methods = ref([]);
		const items = ref([]);
		const next = ref(null);
		const amount = ref(100);
		const method = ref("");
		const busy = ref(true);
		const loaded = ref(false);
		const error = ref("");
		const now = ref(Date.now());
		let timer;
		function status(item) {
			return item.status === "pending" && item.expires_at && Date.parse(item.expires_at) <= now.value ? "expired" : item.status;
		}
		async function load(older = false) {
			const page = older && next.value ? "?before=" + encodeURIComponent(next.value) : "";
			const result = await api("wallet/deposits" + page);
			items.value = older ? [...items.value, ...result.items.filter((item) => !items.value.some((existing) => existing.reference === item.reference))] : result.items;
			next.value = result.next_before;
			methods.value = result.methods;
			if (!result.methods.some((option) => option.id === method.value)) method.value = result.methods[0]?.id ?? "";
			loaded.value = true;
			if (!older && props.reference) {
				const selected = await api("wallet/deposits/" + encodeURIComponent(props.reference));
				items.value = [selected, ...items.value.filter((item) => item.reference !== selected.reference)];
			}
		}
		async function run(action) {
			busy.value = true;
			error.value = "";
			try {
				await action();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			timer = window.setInterval(() => {
				now.value = Date.now();
			}, 1e3);
			run(() => load());
		});
		onUnmounted(() => window.clearInterval(timer));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "wallet-deposits space-y-4 border-t pt-4" }, _attrs))} data-v-11e9cf5b><h3 data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.001"))}</h3><p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.002"))}</p>`);
			if (loaded.value && !methods.value.length) _push(`<p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.003"))}</p>`);
			else _push(`<!---->`);
			if (methods.value.length) {
				_push(`<form class="wallet-deposit-form" data-v-11e9cf5b><label data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("providerCatalog.032"))}<input${ssrRenderAttr("value", amount.value)} type="number" min="20" max="10000" step="0.01" required${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b></label><label data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.004"))} <select${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b><!--[-->`);
				ssrRenderList(methods.value, (option) => {
					_push(`<option${ssrRenderAttr("value", option.id)} data-v-11e9cf5b${ssrIncludeBooleanAttr(Array.isArray(method.value) ? ssrLooseContain(method.value, option.id) : ssrLooseEqual(method.value, option.id)) ? " selected" : ""}>${ssrInterpolate(option.label)}</option>`);
				});
				_push(`<!--]--></select></label><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.005"))}</button></form>`);
			} else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-11e9cf5b>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!loaded.value && busy.value) _push(`<p role="status" data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.006"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.007"))}</button>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<article class="wallet-deposit-item space-y-2 border-t py-3" data-v-11e9cf5b><h4 data-v-11e9cf5b><span class="wallet-deposit-amount" data-v-11e9cf5b>${ssrInterpolate(unref(money)(item.amount))}</span><span aria-hidden="true" data-v-11e9cf5b> · </span>${ssrInterpolate(labels[status(item)])}</h4><p class="break-all" data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.008"))} ${ssrInterpolate(item.reference)}</p>`);
				if (item.expires_at) _push(`<p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.009"))} ${ssrInterpolate(new Date(item.expires_at).toLocaleString("th-TH"))}</p>`);
				else _push(`<!---->`);
				if (status(item) === "pending" && item.qr_url) _push(`<img${ssrRenderAttr("src", item.qr_url)}${ssrRenderAttr("alt", _ctx.$t("walletDeposits.010"))} class="h-44 w-44" referrerpolicy="no-referrer" data-v-11e9cf5b>`);
				else _push(`<!---->`);
				if (status(item) === "pending" && item.authorize_url) _push(`<a${ssrRenderAttr("href", item.authorize_url)} target="_blank" rel="noopener noreferrer" data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.011"))}</a>`);
				else _push(`<!---->`);
				if (item.receipt) _push(`<p class="break-all" data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.012"))} ${ssrInterpolate(item.receipt.number)} · ${ssrInterpolate(new Date(item.receipt.issued_at).toLocaleString("th-TH"))}</p>`);
				else _push(`<!---->`);
				if (item.receipt?.late) _push(`<p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.013"))}</p>`);
				else _push(`<!---->`);
				if (item.refund_status === "pending") _push(`<p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.014"))}</p>`);
				else _push(`<!---->`);
				if (item.refund_status === "review") _push(`<p data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.015"))}</p>`);
				else _push(`<!---->`);
				if (item.can_verify) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.016"))}</button>`);
				else _push(`<!---->`);
				_push(`</article>`);
			});
			_push(`<!--]-->`);
			if (next.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-11e9cf5b>${ssrInterpolate(_ctx.$t("walletDeposits.017"))}</button>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/WalletDeposits.vue
var _sfc_setup = WalletDeposits_vue_vue_type_script_setup_true_lang_default.setup;
WalletDeposits_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/WalletDeposits.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var WalletDeposits_default = /*#__PURE__*/ _plugin_vue_export_helper_default(WalletDeposits_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-11e9cf5b"]]);
export { WalletDeposits_default as t };
