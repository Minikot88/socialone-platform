import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, defineComponent, mergeProps, ref, useSSRContext } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderList } from "vue/server-renderer";
import { t as useV49MockStore } from "./mock-store-Bv52nOFm.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/v49/V49WorkflowScreen.vue?vue&type=script&setup=true&lang.ts
var V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49WorkflowScreen",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const props = __props;
		const store = useV49MockStore();
		const uid = ref("");
		const recipient = ref("");
		const links = ref("");
		const quantity = ref(1e3);
		const error = ref("");
		const notice = ref("");
		const completedRequest = ref("");
		const marketItems = computed(() => store.repositories.catalog.list().filter((item) => item.market === props.screen.section));
		const money = (minor) => new Intl.NumberFormat("th-TH", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		}).format(minor / 100);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-workflow",
				"data-screen-id": __props.screen.id,
				"data-section": __props.screen.section,
				"data-page": __props.screen.page
			}, _attrs))} data-v-4244082f><header data-v-4244082f><p data-v-4244082f>Screen ${ssrInterpolate(__props.screen.id)} · Frontend mock</p><h1 data-v-4244082f>${ssrInterpolate(__props.screen.title)}</h1><p lang="en" data-v-4244082f>${ssrInterpolate(__props.screen.titleEn)}</p></header>`);
			if (__props.screen.section === "games" && ["details", "review"].includes(__props.screen.page)) _push(`<form data-v-4244082f><label data-v-4244082f>UID / รหัสผู้เล่น<input${ssrRenderAttr("value", uid.value)} name="uid" autocomplete="off" placeholder="PLAYER-1024" data-v-4244082f></label><label data-v-4244082f>แพ็กเกจ<select data-v-4244082f><option data-v-4244082f>100 เครดิต · ฿49.00</option></select></label><button type="submit" data-v-4244082f>เพิ่มลงตะกร้า</button></form>`);
			else if (__props.screen.section === "social" && __props.screen.page === "order") _push(`<form data-v-4244082f><label data-v-4244082f>URL คอนเทนต์ (หนึ่ง URL ต่อบรรทัด)<textarea rows="4" placeholder="https://example.test/content" data-v-4244082f>${ssrInterpolate(links.value)}</textarea></label><label data-v-4244082f>จำนวนต่อ URL<input${ssrRenderAttr("value", quantity.value)} type="number" min="100" max="100000" step="100" data-v-4244082f></label><p data-v-4244082f>ราคาอ้างอิงตัวอย่าง 199 บาท / 1,000 หน่วย / URL</p><button type="submit"${ssrIncludeBooleanAttr(!!completedRequest.value) ? " disabled" : ""} data-v-4244082f>สร้างคำขอและชำระด้วยเครดิต TEST</button></form>`);
			else if (__props.screen.section === "memberships" && ["details", "catalog"].includes(__props.screen.page)) _push(`<form data-v-4244082f><label data-v-4244082f>อีเมลผู้รับ<input${ssrRenderAttr("value", recipient.value)} name="recipient" type="email" autocomplete="off" placeholder="member@example.test" data-v-4244082f></label><label data-v-4244082f>แพ็กเกจ<select data-v-4244082f><option data-v-4244082f>Standard 30 วัน · ฿99.00</option></select></label><button type="submit" data-v-4244082f>เพิ่มแพ็กเกจลงตะกร้า</button></form>`);
			else {
				_push(`<div class="v49-workflow__catalog" data-v-4244082f><!--[-->`);
				ssrRenderList(marketItems.value, (item) => {
					_push(`<article data-v-4244082f><h2 data-v-4244082f>${ssrInterpolate(item.title)}</h2><p data-v-4244082f>${ssrInterpolate(item.description)}</p><strong data-v-4244082f>฿${ssrInterpolate(money(item.priceMinor))}</strong></article>`);
				});
				_push(`<!--]-->`);
				if (!marketItems.value.length) _push(`<article data-v-4244082f><h2 data-v-4244082f>${ssrInterpolate(__props.screen.title)}</h2><p data-v-4244082f>มุมมองนี้ใช้ข้อมูลตัวอย่างร่วมกับ workflow ของตลาด และไม่มีการส่งข้อมูลออกจาก Frontend</p></article>`);
				else _push(`<!---->`);
				_push(`</div>`);
			}
			if (error.value) _push(`<p role="alert" data-v-4244082f>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-4244082f>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/v49/V49WorkflowScreen.vue
var V49WorkflowScreen_exports = /* @__PURE__ */ __exportAll({ default: () => V49WorkflowScreen_default });
var _sfc_setup = V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49WorkflowScreen.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49WorkflowScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-4244082f"]]);
export { V49WorkflowScreen_exports as n, V49WorkflowScreen_default as t };
