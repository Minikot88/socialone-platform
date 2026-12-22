import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, defineComponent, mergeProps, ref, unref, useSSRContext } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderList } from "vue/server-renderer";
import { t as useV49MockStore } from "./mock-store-BL0Tqzv0.js";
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
		const network = ref("AIS");
		const selectedId = ref(props.market === "mobile" ? "mobile-100" : "prepaid-300");
		const error = ref("");
		const notice = ref("");
		ref("");
		const items = computed(() => store.repositories.catalog.listPublished(props.market));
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
			}, _attrs))} data-v-39388d28><header class="v49-utility__hero" data-v-39388d28><div data-v-39388d28><p data-v-39388d28>SocialOne · Frontend Preview</p><h1 data-v-39388d28>${ssrInterpolate(__props.market === "mobile" ? "เติมเงินมือถือ" : "บัตรเติมเงิน")}</h1><p data-v-39388d28>${ssrInterpolate(__props.market === "mobile" ? "เลือกบริการ กรอกเบอร์ และตรวจยอดก่อนสร้างรายการจำลอง" : "เลือกแบรนด์และมูลค่า รหัสที่แสดงในภายหลังเป็นตัวอย่างที่ใช้ไม่ได้จริง")}</p></div><img${ssrRenderAttr("src", unref(utility_brand_sketches_default))} alt="ชุดภาพลายเส้นแบรนด์บริการสำหรับต้นแบบ" data-v-39388d28></header><form class="v49-utility__layout" data-v-39388d28><fieldset data-v-39388d28><legend data-v-39388d28>${ssrInterpolate(__props.market === "mobile" ? "เลือกบริการและมูลค่า" : "เลือกแบรนด์และมูลค่าบัตร")}</legend><!--[-->`);
			ssrRenderList(items.value, (item) => {
				_push(`<label class="v49-utility__option" data-v-39388d28><input${ssrIncludeBooleanAttr(ssrLooseEqual(selectedId.value, item.id)) ? " checked" : ""} type="radio" name="v49-utility-product"${ssrRenderAttr("value", item.id)} data-v-39388d28><span data-v-39388d28><strong data-v-39388d28>${ssrInterpolate(item.title)}</strong><small data-v-39388d28>${ssrInterpolate(item.description)}</small></span><b data-v-39388d28>${ssrInterpolate(money(item.priceMinor))}</b></label>`);
			});
			_push(`<!--]--></fieldset><aside class="v49-utility__summary" data-v-39388d28>`);
			if (__props.market === "mobile") _push(`<label data-v-39388d28>เครือข่าย <select data-v-39388d28><option value="AIS" data-v-39388d28${ssrIncludeBooleanAttr(Array.isArray(network.value) ? ssrLooseContain(network.value, "AIS") : ssrLooseEqual(network.value, "AIS")) ? " selected" : ""}>AIS (ตัวอย่าง)</option><option value="TRUE" data-v-39388d28${ssrIncludeBooleanAttr(Array.isArray(network.value) ? ssrLooseContain(network.value, "TRUE") : ssrLooseEqual(network.value, "TRUE")) ? " selected" : ""}>TRUE (ตัวอย่าง)</option><option value="DTAC" data-v-39388d28${ssrIncludeBooleanAttr(Array.isArray(network.value) ? ssrLooseContain(network.value, "DTAC") : ssrLooseEqual(network.value, "DTAC")) ? " selected" : ""}>DTAC (ตัวอย่าง)</option></select></label>`);
			else _push(`<!---->`);
			if (__props.market === "mobile") _push(`<label data-v-39388d28>เบอร์มือถือ <input${ssrRenderAttr("value", phone.value)} type="tel" inputmode="numeric" autocomplete="tel" maxlength="12" placeholder="0812345678" data-v-39388d28></label>`);
			else _push(`<!---->`);
			_push(`<dl data-v-39388d28><div data-v-39388d28><dt data-v-39388d28>รายการ</dt><dd data-v-39388d28>${ssrInterpolate(selected.value?.title || "—")}</dd></div><div data-v-39388d28><dt data-v-39388d28>ยอดรวม</dt><dd data-v-39388d28>${ssrInterpolate(selected.value ? money(selected.value.priceMinor) : "—")}</dd></div></dl><p class="v49-utility__disclaimer" data-v-39388d28>ข้อมูลและธุรกรรมในหน้านี้เป็น Mock Frontend ไม่มีการเรียก Provider หรือรับเงินจริง</p>`);
			if (error.value) _push(`<p role="alert" data-v-39388d28>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-39388d28>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`<div class="v49-utility__actions" data-v-39388d28><button type="submit" data-v-39388d28>เพิ่มลงตะกร้า</button><button type="button" data-action="buy-now" data-v-39388d28>ซื้อทันทีแบบจำลอง</button></div></aside></form></section>`);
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
var V49UtilityMarket_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49UtilityMarket_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-39388d28"]]);
export { V49UtilityMarket_exports as n, utility_brand_sketches_default as r, V49UtilityMarket_default as t };
