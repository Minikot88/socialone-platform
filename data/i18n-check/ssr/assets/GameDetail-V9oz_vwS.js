import { computed, createTextVNode, defineComponent, mergeProps, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money, o as MediaCover_default, u as usePublicData } from "../entry-server.js";
// src/pages/GameDetail.vue?vue&type=script&setup=true&lang.ts
var GameDetail_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameDetail",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const snapshot = usePublicData();
		const detail = computed(() => snapshot.value?.detail);
		const follows = ref(null);
		const followPending = ref(false);
		const followError = ref("");
		const following = computed(() => follows.value?.includes(detail.value?.name.toLowerCase() ?? "") ?? false);
		async function loadFollows() {
			const account = session.account;
			follows.value = null;
			followError.value = "";
			if (account?.role !== "customer") return;
			try {
				const result = await api("market/follows");
				if (session.account === account) follows.value = result.games;
			} catch (failure) {
				if (session.account === account) followError.value = failure.message;
			}
		}
		onMounted(loadFollows);
		watch(() => session.account?.id, loadFollows);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "space-y-4" }, _attrs))}>`);
			if (detail.value) {
				_push(`<!--[--><h1>${ssrInterpolate(detail.value.name)}</h1>`);
				if (detail.value.image) _push(ssrRenderComponent(MediaCover_default, {
					src: detail.value.image,
					alt: detail.value.image_alt,
					title: detail.value.name
				}, null, _parent));
				else _push(`<!---->`);
				_push(`<p>${ssrInterpolate(detail.value.description)}</p>`);
				if (follows.value) _push(`<button type="button"${ssrRenderAttr("aria-pressed", following.value)}${ssrIncludeBooleanAttr(followPending.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t(following.value ? "notifications.unfollow" : "notifications.follow"))}</button>`);
				else _push(`<!---->`);
				if (followError.value) _push(`<p role="alert">${ssrInterpolate(followError.value)}</p>`);
				else _push(`<!---->`);
				if (detail.value.packages.length) {
					_push(`<ul class="package-list"><!--[-->`);
					ssrRenderList(detail.value.packages, (item) => {
						_push(`<li><span>${ssrInterpolate(item.name)}</span><strong>${ssrInterpolate(unref(money)(item.retail))}</strong></li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<p role="status">${ssrInterpolate(_ctx.$t("gameDetail.001"))}</p>`);
				if (detail.value.packages.length && unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/games",
					query: { game: detail.value.id }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.cta"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.cta")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
					}),
					_: 1
				}, _parent));
				else if (detail.value.packages.length && !unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/login",
					query: { game: detail.value.id }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.login"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.login")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<p role="alert">${ssrInterpolate(_ctx.$t("common.loadError"))}</p>`);
			_push(`</section>`);
		};
	}
});
// src/pages/GameDetail.vue
var _sfc_setup = GameDetail_vue_vue_type_script_setup_true_lang_default.setup;
GameDetail_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/GameDetail.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var GameDetail_default = GameDetail_vue_vue_type_script_setup_true_lang_default;
export { GameDetail_default as default };
