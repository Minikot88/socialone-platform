import { computed, createTextVNode, createVNode, defineComponent, mergeProps, ref, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { RouterLink, useRoute } from "vue-router";
import { n as v49Screens, t as v49Screen } from "./screen-registry-hghrTgwo.js";
import { t as useV49Theme } from "./v49-DXjLYeth.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/v49/V49Review.vue?vue&type=script&setup=true&lang.ts
var V49Review_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49Review",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const query = ref("");
		const role = ref("all");
		const selected = computed(() => v49Screen(Number(route.params.screenId)));
		const filtered = computed(() => {
			const needle = query.value.trim().toLocaleLowerCase("th");
			return v49Screens.filter((screen) => (role.value === "all" || screen.role === role.value) && (!needle || `${screen.id} ${screen.title} ${screen.titleEn}`.toLocaleLowerCase("th").includes(needle)));
		});
		const target = computed(() => selected.value ? `/preview/${selected.value.section}/${selected.value.page}` : "");
		const { theme, toggleTheme } = useV49Theme();
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<main${ssrRenderAttrs(mergeProps({
				class: "v49-review",
				"data-v49-theme": unref(theme)
			}, _attrs))} data-v-6ba649cb><header class="v49-review__hero" data-v-6ba649cb><p data-v-6ba649cb>SocialOne Marketplace · Version 49</p><h1 data-v-6ba649cb>UI Review · 110 หน้าจอ</h1><p data-v-6ba649cb>Canonical deep links สำหรับตรวจ User และ Admin ใน Frontend mock เท่านั้น</p><button type="button" data-action="toggle-theme"${ssrRenderAttr("aria-pressed", unref(theme) === "dark")} data-v-6ba649cb>${ssrInterpolate(unref(theme) === "dark" ? "โหมดสว่าง" : "โหมดมืด")}</button></header>`);
			if (selected.value) {
				_push(`<section class="v49-review__selected"${ssrRenderAttr("data-screen-id", selected.value.id)} data-v-6ba649cb><p data-v-6ba649cb>Screen ${ssrInterpolate(selected.value.id)} · ${ssrInterpolate(selected.value.role === "admin" ? "Admin" : "User")}</p><h2 data-v-6ba649cb>${ssrInterpolate(selected.value.title)}</h2><p lang="en" data-v-6ba649cb>${ssrInterpolate(selected.value.titleEn)}</p>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: target.value }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิดหน้าจอที่เชื่อมกับ workflow นี้`);
						else return [createTextVNode("เปิดหน้าจอที่เชื่อมกับ workflow นี้")];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`กลับรายการ 110 หน้า`);
						else return [createTextVNode("กลับรายการ 110 หน้า")];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else {
				_push(`<!--[--><form class="v49-review__filters" role="search" data-v-6ba649cb><label data-v-6ba649cb>ค้นหาหน้าจอ <input${ssrRenderAttr("value", query.value)} type="search" autocomplete="off" placeholder="เลขหน้า ชื่อไทย หรือ English name" data-v-6ba649cb></label><label data-v-6ba649cb>กลุ่ม <select data-v-6ba649cb><option value="all" data-v-6ba649cb${ssrIncludeBooleanAttr(Array.isArray(role.value) ? ssrLooseContain(role.value, "all") : ssrLooseEqual(role.value, "all")) ? " selected" : ""}>ทั้งหมด 110 หน้า</option><option value="user" data-v-6ba649cb${ssrIncludeBooleanAttr(Array.isArray(role.value) ? ssrLooseContain(role.value, "user") : ssrLooseEqual(role.value, "user")) ? " selected" : ""}>User 77 หน้า</option><option value="admin" data-v-6ba649cb${ssrIncludeBooleanAttr(Array.isArray(role.value) ? ssrLooseContain(role.value, "admin") : ssrLooseEqual(role.value, "admin")) ? " selected" : ""}>Admin 33 หน้า</option></select></label></form><p role="status" data-v-6ba649cb>แสดง ${ssrInterpolate(filtered.value.length)} จาก 110 หน้า</p><ol class="v49-review__grid" data-v-6ba649cb><!--[-->`);
				ssrRenderList(filtered.value, (screen) => {
					_push(`<li data-v-6ba649cb>`);
					_push(ssrRenderComponent(unref(RouterLink), { to: screen.path }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`<span data-v-6ba649cb${_scopeId}>${ssrInterpolate(screen.id)}</span><strong data-v-6ba649cb${_scopeId}>${ssrInterpolate(screen.title)}</strong><small data-v-6ba649cb${_scopeId}>${ssrInterpolate(screen.titleEn)} · ${ssrInterpolate(screen.role)}</small>`);
							else return [
								createVNode("span", null, toDisplayString(screen.id), 1),
								createVNode("strong", null, toDisplayString(screen.title), 1),
								createVNode("small", null, toDisplayString(screen.titleEn) + " · " + toDisplayString(screen.role), 1)
							];
						}),
						_: 2
					}, _parent));
					_push(`</li>`);
				});
				_push(`<!--]--></ol><!--]-->`);
			}
			_push(`</main>`);
		};
	}
});
// src/v49/V49Review.vue
var _sfc_setup = V49Review_vue_vue_type_script_setup_true_lang_default.setup;
V49Review_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49Review.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49Review_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49Review_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-6ba649cb"]]);
export { V49Review_default as default };
