import { computed, createTextVNode, defineComponent, inject, mergeProps, ref, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { RouterLink, routeLocationKey } from "vue-router";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
import { t as V49UtilityMarket_default } from "./V49UtilityMarket-BrINpGWJ.js";
import { t as V49WorkflowScreen_default } from "./V49WorkflowScreen-C95CVJMC.js";
import { t as useV49MockStore } from "./mock-store-Bv52nOFm.js";
import { n as v49Screens, t as v49Screen } from "./screen-registry-hghrTgwo.js";
import { t as useV49Theme } from "./v49-BGSufqB1.js";
// src/v49/V49StatusScreen.vue?vue&type=script&setup=true&lang.ts
var V49StatusScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49StatusScreen",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const props = __props;
		const retried = ref(false);
		const detail = computed(() => ({
			10: "รายการตัวอย่างอยู่ในคิวประมวลผล",
			11: "รายการตัวอย่างดำเนินการสำเร็จ",
			12: "ตรวจข้อมูลและลองใหม่หรือติดต่อฝ่ายช่วยเหลือ",
			35: "กรุณาเข้าสู่ระบบอีกครั้ง",
			103: "รายการจะปรากฏที่นี่เมื่อมีข้อมูล",
			104: "โปรดลองอีกครั้งภายหลัง",
			105: retried.value ? "ลองเชื่อมต่อแล้ว แต่ Preview ยังอยู่ในโหมดออฟไลน์" : "ตรวจการเชื่อมต่อแล้วลองอีกครั้ง",
			106: "เข้าสู่ระบบด้วยบทบาทที่มีสิทธิ์เพื่อดำเนินการต่อ"
		})[props.screen.id] ?? "สถานะตัวอย่างสำหรับ Frontend เท่านั้น");
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-status",
				role: "status"
			}, _attrs))} data-v-19fe69ee><span aria-hidden="true" data-v-19fe69ee>${ssrInterpolate(__props.screen.id === 11 ? "✓" : __props.screen.id === 12 || __props.screen.id === 104 ? "!" : "○")}</span><h2 data-v-19fe69ee>${ssrInterpolate(__props.screen.title)}</h2><p data-v-19fe69ee>${ssrInterpolate(detail.value)}</p><div data-v-19fe69ee>`);
			if ([
				12,
				104,
				105
			].includes(__props.screen.id)) _push(`<button type="button" data-action="retry-status" data-v-19fe69ee>ลองอีกครั้ง</button>`);
			else _push(`<!---->`);
			if (__props.screen.id === 106 || __props.screen.id === 35) _push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/29" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`เข้าสู่ระบบ`);
					else return [createTextVNode("เข้าสู่ระบบ")];
				}),
				_: 1
			}, _parent));
			else _push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`กลับ UI Review`);
					else return [createTextVNode("กลับ UI Review")];
				}),
				_: 1
			}, _parent));
			_push(`</div></section>`);
		};
	}
});
// src/v49/V49StatusScreen.vue
var _sfc_setup$1 = V49StatusScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49StatusScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49StatusScreen.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var V49StatusScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49StatusScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-19fe69ee"]]);
// src/v49/V49CanonicalScreen.vue?vue&type=script&setup=true&lang.ts
var V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49CanonicalScreen",
	__ssrInlineRender: true,
	props: { screenId: {} },
	setup(__props) {
		const props = __props;
		const route = inject(routeLocationKey, null);
		const resolvedId = computed(() => props.screenId ?? Number(route?.params.screenId));
		const screen = computed(() => v49Screen(resolvedId.value));
		const previous = computed(() => screen.value && v49Screen(screen.value.id - 1));
		const next = computed(() => screen.value && v49Screen(screen.value.id + 1));
		const workflowPath = computed(() => screen.value ? `/preview/${screen.value.section}/${screen.value.page}` : "/preview/v49");
		useV49MockStore();
		const notice = ref("");
		const search = ref("");
		const rows = ref([{
			id: "V49-001",
			name: "รายการตัวอย่างสำหรับตรวจหน้าจอ",
			status: "ร่าง",
			updated: "21 ธ.ค. 2569"
		}, {
			id: "V49-002",
			name: "รายการเผยแพร่ตัวอย่าง",
			status: "เผยแพร่",
			updated: "20 ธ.ค. 2569"
		}]);
		const adminFormOpen = ref(false);
		const editingId = ref("");
		const recordName = ref("");
		const supportSubject = ref("");
		const supportDetail = ref("");
		const supportAttachment = ref();
		const { theme, toggleTheme } = useV49Theme();
		const isMarket = computed(() => !!screen.value && [
			"games",
			"social",
			"accounts",
			"gear",
			"memberships"
		].includes(screen.value.section));
		const isUtility = computed(() => screen.value?.section === "mobile" || screen.value?.section === "prepaid");
		const utilityMarket = computed(() => screen.value?.section === "prepaid" ? "prepaid" : "mobile");
		const isStatus = computed(() => !!screen.value && ["system"].includes(screen.value.section) || !!screen.value && [
			10,
			11,
			12,
			35
		].includes(screen.value.id));
		const isAdmin = computed(() => screen.value?.role === "admin");
		const filteredScreens = computed(() => {
			const needle = search.value.trim().toLocaleLowerCase("th");
			return needle ? v49Screens.filter((item) => `${item.id} ${item.title} ${item.titleEn}`.toLocaleLowerCase("th").includes(needle)).slice(0, 12) : [];
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (screen.value) {
				_push(`<main${ssrRenderAttrs(mergeProps({
					class: "v49-canonical",
					"data-canonical-screen": screen.value.id,
					"data-role": screen.value.role,
					"data-v49-theme": unref(theme)
				}, _attrs))} data-v-245d5683><nav class="v49-canonical__rail" aria-label="Canonical screen navigation" data-v-245d5683>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`110 หน้าจอ`);
						else return [createTextVNode("110 หน้าจอ")];
					}),
					_: 1
				}, _parent));
				if (previous.value) _push(ssrRenderComponent(unref(RouterLink), { to: previous.value.path }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`← ${ssrInterpolate(previous.value.id)}`);
						else return [createTextVNode("← " + toDisplayString(previous.value.id), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<span data-v-245d5683>${ssrInterpolate(screen.value.id)} / 110</span>`);
				if (next.value) _push(ssrRenderComponent(unref(RouterLink), { to: next.value.path }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(next.value.id)} →`);
						else return [createTextVNode(toDisplayString(next.value.id) + " →", 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<button type="button" data-action="toggle-theme"${ssrRenderAttr("aria-pressed", unref(theme) === "dark")} data-v-245d5683>${ssrInterpolate(unref(theme) === "dark" ? "โหมดสว่าง" : "โหมดมืด")}</button></nav><header class="v49-canonical__heading" data-v-245d5683><p data-v-245d5683>SocialOne V49 · ${ssrInterpolate(screen.value.role === "admin" ? "Admin" : "User")}</p><h1 data-v-245d5683>${ssrInterpolate(screen.value.title)}</h1><p lang="en" data-v-245d5683>${ssrInterpolate(screen.value.titleEn)}</p>`);
				_push(ssrRenderComponent(unref(RouterLink), {
					to: workflowPath.value,
					"data-action": "open-workflow"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิด workflow เต็มของหน้านี้`);
						else return [createTextVNode("เปิด workflow เต็มของหน้านี้")];
					}),
					_: 1
				}, _parent));
				_push(`</header>`);
				if (isStatus.value) _push(ssrRenderComponent(V49StatusScreen_default, { screen: screen.value }, null, _parent));
				else if (isUtility.value) _push(ssrRenderComponent(V49UtilityMarket_default, {
					market: utilityMarket.value,
					page: screen.value.page
				}, null, _parent));
				else if (isMarket.value) _push(ssrRenderComponent(V49WorkflowScreen_default, { screen: screen.value }, null, _parent));
				else if (isAdmin.value) {
					_push(`<section class="v49-admin" data-v-245d5683><div class="v49-admin__toolbar" data-v-245d5683><label data-v-245d5683>ค้นหา<input type="search" placeholder="ค้นหารายการ" data-v-245d5683></label><label data-v-245d5683>สถานะ<select data-v-245d5683><option data-v-245d5683>ทั้งหมด</option><option data-v-245d5683>ร่าง</option><option data-v-245d5683>เผยแพร่</option></select></label><button type="button" data-action="add-record" data-v-245d5683>เพิ่มรายการ</button></div>`);
					if (adminFormOpen.value) _push(`<form data-admin-form data-v-245d5683><h2 data-v-245d5683>${ssrInterpolate(editingId.value ? "แก้ไขรายการ" : "เพิ่มรายการ")}</h2><label data-v-245d5683>ชื่อรายการ<input${ssrRenderAttr("value", recordName.value)} name="record-name" required maxlength="120" data-v-245d5683></label><div data-v-245d5683><button type="submit" data-v-245d5683>บันทึก</button><button type="button" data-v-245d5683>ยกเลิก</button></div></form>`);
					else _push(`<!---->`);
					_push(`<div class="v49-admin__table-wrap" data-v-245d5683><table data-v-245d5683><thead data-v-245d5683><tr data-v-245d5683><th data-v-245d5683>รหัส</th><th data-v-245d5683>รายการ</th><th data-v-245d5683>สถานะ</th><th data-v-245d5683>อัปเดต</th><th data-v-245d5683>Action</th></tr></thead><tbody data-v-245d5683><!--[-->`);
					ssrRenderList(rows.value, (row) => {
						_push(`<tr${ssrRenderAttr("data-record", row.id)} data-v-245d5683><td data-v-245d5683>${ssrInterpolate(row.id)}</td><td data-v-245d5683>${ssrInterpolate(row.name)}</td><td data-v-245d5683>${ssrInterpolate(row.status)}</td><td data-v-245d5683>${ssrInterpolate(row.updated)}</td><td data-v-245d5683><div class="v49-admin__actions" data-v-245d5683><button type="button" data-action="edit-record" data-v-245d5683>แก้ไข</button><button type="button" data-action="publish-record" data-v-245d5683>${ssrInterpolate(row.status === "เผยแพร่" ? "พัก" : "เผยแพร่")}</button><button type="button" data-action="delete-record" data-v-245d5683>ลบ</button></div></td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
					if (screen.value.id === 77) _push(`<p class="v49-canonical__note" data-v-245d5683>Provider และ Sync เป็นสถานะจำลองแบบ read-only ไม่มี secret หรือ network action</p>`);
					else _push(`<!---->`);
					if (screen.value.id === 89 || screen.value.id === 90 || screen.value.id === 99) _push(`<p class="v49-canonical__note" data-v-245d5683>ตัวเลขทางการเงินทั้งหมดเป็น fixture และไม่ใช่ยอดเงินจริง</p>`);
					else _push(`<!---->`);
					if (notice.value) _push(`<p role="status" data-v-245d5683>${ssrInterpolate(notice.value)}</p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else if (screen.value.id === 64) {
					_push(`<section class="v49-user-panel" data-v-245d5683><form data-v-245d5683><label data-v-245d5683>หัวข้อ<input${ssrRenderAttr("value", supportSubject.value)} name="subject" required data-v-245d5683></label><label data-v-245d5683>รายละเอียด<textarea name="detail" required rows="5" data-v-245d5683>${ssrInterpolate(supportDetail.value)}</textarea></label><label data-v-245d5683>ไฟล์แนบ<input type="file" accept="image/png,image/jpeg,application/pdf,text/plain" data-v-245d5683></label>`);
					if (supportAttachment.value) _push(`<p data-v-245d5683>${ssrInterpolate(supportAttachment.value.name)} · พร้อมแนบ</p>`);
					else _push(`<!---->`);
					_push(`<button type="submit" data-v-245d5683>สร้างคำร้อง</button></form>`);
					if (notice.value) _push(`<p role="status" data-v-245d5683>${ssrInterpolate(notice.value)}</p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else if (screen.value.id === 2) {
					_push(`<section class="v49-user-panel" data-v-245d5683><label data-v-245d5683>ค้นหาทุกหน้า<input${ssrRenderAttr("value", search.value)} type="search" placeholder="เกม บริการ หรือหน้าช่วยเหลือ" data-v-245d5683></label>`);
					if (filteredScreens.value.length) {
						_push(`<ul data-v-245d5683><!--[-->`);
						ssrRenderList(filteredScreens.value, (item) => {
							_push(`<li data-v-245d5683>`);
							_push(ssrRenderComponent(unref(RouterLink), { to: item.path }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(item.id)} · ${ssrInterpolate(item.title)}`);
									else return [createTextVNode(toDisplayString(item.id) + " · " + toDisplayString(item.title), 1)];
								}),
								_: 2
							}, _parent));
							_push(`</li>`);
						});
						_push(`<!--]--></ul>`);
					} else _push(`<p data-v-245d5683>กรอกคำค้นหาเพื่อดูผลลัพธ์</p>`);
					_push(`</section>`);
				} else {
					_push(`<section class="v49-user-panel" data-v-245d5683><p data-v-245d5683>มุมมอง ${ssrInterpolate(screen.value.title)} ใช้ข้อมูลตัวอย่างร่วมกับ V49 mock store และไม่ส่งข้อมูลออกจาก Frontend</p>`);
					if (["auth", "customer"].includes(screen.value.section) || screen.value.id >= 29 && screen.value.id <= 53) {
						_push(`<form data-v-245d5683>`);
						if (screen.value.id <= 35) _push(`<label data-v-245d5683>อีเมล<input type="email" value="sample@example.test" autocomplete="off" data-v-245d5683></label>`);
						else _push(`<!---->`);
						if (screen.value.id <= 35) _push(`<label data-v-245d5683>รหัสทดสอบ<input type="password" value="sample-only" readonly autocomplete="off" data-v-245d5683></label>`);
						else _push(`<label data-v-245d5683>ข้อมูลตัวอย่าง<input${ssrRenderAttr("value", screen.value.title)} readonly data-v-245d5683></label>`);
						_push(`<button type="submit" data-v-245d5683>${ssrInterpolate(screen.value.id <= 35 ? "ดำเนินการแบบจำลอง" : "บันทึกตัวอย่าง")}</button></form>`);
					} else _push(`<div class="v49-user-panel__cards" data-v-245d5683><article data-v-245d5683><h2 data-v-245d5683>${ssrInterpolate(screen.value.title)}</h2><p data-v-245d5683>เนื้อหาและสถานะตัวอย่างตาม Canonical ID ${ssrInterpolate(screen.value.id)}</p><button type="button" data-v-245d5683>เปิดรายละเอียด</button></article></div>`);
					if (notice.value) _push(`<p role="status" data-v-245d5683>${ssrInterpolate(notice.value)}</p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				}
				_push(`</main>`);
			} else {
				_push(`<main${ssrRenderAttrs(mergeProps({ class: "v49-canonical v49-canonical--missing" }, _attrs))} data-v-245d5683><p role="alert" data-v-245d5683>ไม่พบหน้าจอ Canonical ที่ขอ</p>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`กลับรายการ 110 หน้า`);
						else return [createTextVNode("กลับรายการ 110 หน้า")];
					}),
					_: 1
				}, _parent));
				_push(`</main>`);
			}
		};
	}
});
// src/v49/V49CanonicalScreen.vue
var _sfc_setup = V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49CanonicalScreen.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49CanonicalScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-245d5683"]]);
export { V49CanonicalScreen_default as default };
