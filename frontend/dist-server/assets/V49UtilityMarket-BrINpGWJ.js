import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, defineComponent, mergeProps, ref, unref, useSSRContext } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderList } from "vue/server-renderer";
import { t as useV49MockStore } from "./mock-store-Bv52nOFm.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/assets/v49/utility-brand-sketches.png
var utility_brand_sketches_default = "/v4/assets/utility-brand-sketches-CvCBJXlU.png";
// src/v49/V49UtilityMarket.vue?vue&type=script&setup=true&lang.ts
var V49UtilityMarket_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49UtilityMarket",
	__ssrInlineRender: true,
	props: {
		market: {},
		page: {}
	},
	setup(__props) {
		const props = __props;
		const store = useV49MockStore();
		const phone = ref("");
		const selectedId = ref(props.market === "mobile" ? "mobile-100" : "prepaid-300");
		const error = ref("");
		const notice = ref("");
		ref("");
		const items = computed(() => store.repositories.catalog.list().filter((item) => item.market === props.market));
		const selected = computed(() => items.value.find((item) => item.id === selectedId.value));
		const money = (minor) => new Intl.NumberFormat("th-TH", {
			style: "currency",
			currency: "THB"
		}).format(minor / 100);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-utility",
				"data-market": __props.market,
				"data-page": __props.page
			}, _attrs))} data-v-bd4a307c><header class="v49-utility__hero" data-v-bd4a307c><div data-v-bd4a307c><p data-v-bd4a307c>SocialOne · Frontend Preview</p><h1 data-v-bd4a307c>${ssrInterpolate(__props.market === "mobile" ? "เติมเงินมือถือ" : "บัตรเติมเงิน")}</h1><p data-v-bd4a307c>${ssrInterpolate(__props.market === "mobile" ? "เลือกบริการ กรอกเบอร์ และตรวจยอดก่อนสร้างรายการจำลอง" : "เลือกแบรนด์และมูลค่า รหัสที่แสดงในภายหลังเป็นตัวอย่างที่ใช้ไม่ได้จริง")}</p></div><img${ssrRenderAttr("src", unref(utility_brand_sketches_default))} alt="ชุดภาพลายเส้นแบรนด์บริการสำหรับต้นแบบ" data-v-bd4a307c></header><form class="v49-utility__layout" data-v-bd4a307c><fieldset data-v-bd4a307c><legend data-v-bd4a307c>${ssrInterpolate(__props.market === "mobile" ? "เลือกบริการและมูลค่า" : "เลือกแบรนด์และมูลค่าบัตร")}</legend><!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<label class="v49-utility__option" data-v-bd4a307c><input${ssrIncludeBooleanAttr(ssrLooseEqual(selectedId.value, item.id)) ? " checked" : ""} type="radio" name="v49-utility-product"${ssrRenderAttr("value", item.id)} data-v-bd4a307c><span data-v-bd4a307c><strong data-v-bd4a307c>${ssrInterpolate(item.title)}</strong><small data-v-bd4a307c>${ssrInterpolate(item.description)}</small></span><b data-v-bd4a307c>${ssrInterpolate(money(item.priceMinor))}</b></label>`);
			});
			_push(`<!--]--></fieldset><aside class="v49-utility__summary" data-v-bd4a307c>`);
			if (__props.market === "mobile") _push(`<label data-v-bd4a307c>เบอร์มือถือ <input${ssrRenderAttr("value", phone.value)} type="tel" inputmode="numeric" autocomplete="tel" maxlength="12" placeholder="0812345678" data-v-bd4a307c></label>`);
			else _push(`<!---->`);
			_push(`<dl data-v-bd4a307c><div data-v-bd4a307c><dt data-v-bd4a307c>รายการ</dt><dd data-v-bd4a307c>${ssrInterpolate(selected.value?.title || "—")}</dd></div><div data-v-bd4a307c><dt data-v-bd4a307c>ยอดรวม</dt><dd data-v-bd4a307c>${ssrInterpolate(selected.value ? money(selected.value.priceMinor) : "—")}</dd></div></dl><p class="v49-utility__disclaimer" data-v-bd4a307c>ข้อมูลและธุรกรรมในหน้านี้เป็น Mock Frontend ไม่มีการเรียก Provider หรือรับเงินจริง</p>`);
			if (error.value) _push(`<p role="alert" data-v-bd4a307c>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-bd4a307c>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`<div class="v49-utility__actions" data-v-bd4a307c><button type="submit" data-v-bd4a307c>เพิ่มลงตะกร้า</button><button type="button" data-action="buy-now" data-v-bd4a307c>ซื้อทันทีแบบจำลอง</button></div></aside></form></section>`);
		};
	}
});
// src/v49/V49UtilityMarket.vue
var V49UtilityMarket_exports = /* @__PURE__ */ __exportAll({ default: () => V49UtilityMarket_default });
var _sfc_setup = V49UtilityMarket_vue_vue_type_script_setup_true_lang_default.setup;
V49UtilityMarket_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49UtilityMarket.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49UtilityMarket_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49UtilityMarket_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-bd4a307c"]]);
export { V49UtilityMarket_exports as n, V49UtilityMarket_default as t };
