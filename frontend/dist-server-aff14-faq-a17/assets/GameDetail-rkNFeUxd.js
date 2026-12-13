import { computed, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { ChevronRight, Clock3 } from "lucide-vue-next";
import { A as api, M as money, O as _plugin_vue_export_helper_default, R as usePublicData, h as unavailableLabel, l as MediaCover_default, m as syncedPackagesLabel, p as syncLabel, r as thaiDate, w as useSession, z as useI18n } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as MediaGallery_default } from "./MediaGallery-DPy3GtXJ.js";
// src/pages/GameDetail.vue?vue&type=script&setup=true&lang.ts
var GameDetail_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameDetail",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const snapshot = usePublicData();
		const route = useRoute();
		const { locale } = useI18n();
		const termSync = computed(() => snapshot.value?.catalog.term_sync);
		const detail = computed(() => snapshot.value?.detail);
		const banner = computed(() => detail.value?.assets?.find((a) => a.role === "banner"));
		const logo = computed(() => detail.value?.assets?.find((a) => ["logo", "icon"].includes(a.role)));
		const gallery = computed(() => detail.value?.assets?.filter((a) => [
			"gallery",
			"character",
			"screenshot",
			"currency"
		].includes(a.role)));
		const follows = ref(null);
		const followPending = ref(false);
		const followError = ref("");
		const following = computed(() => follows.value?.includes(detail.value?.name.toLowerCase() ?? "") ?? false);
		async function focusPackageAnchor() {
			if (!route.hash || !detail.value) return;
			const currentHash = route.hash;
			const packageId = /^#package-(\d+)$/.exec(currentHash)?.[1];
			if (!packageId || !detail.value.packages.some((item) => String(item.id) === packageId)) return;
			await nextTick();
			if (route.hash !== currentHash || !detail.value?.packages.some((item) => String(item.id) === packageId)) return;
			const list = document.getElementById("game-package-list");
			const target = document.getElementById(`package-${packageId}`);
			if (list?.contains(target) && target instanceof HTMLElement) target.focus();
		}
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
		onMounted(() => watch([() => route.hash, detail], () => {
			focusPackageAnchor();
		}, { immediate: true }));
		watch(() => session.account?.id, loadFollows);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "game-detail-page" }, _attrs))} data-v-1d8b2d4c>`);
			if (detail.value) {
				_push(`<!--[--><header class="detail-header" data-v-1d8b2d4c>`);
				_push(ssrRenderComponent(MediaCover_default, {
					class: "detail-cover",
					src: detail.value.image,
					alt: detail.value.image_alt,
					title: detail.value.name,
					credit: detail.value.image_credit,
					variant: "game",
					sizes: "auto, 7.5rem",
					"compact-missing": ""
				}, null, _parent));
				_push(`<div data-v-1d8b2d4c><h1 data-v-1d8b2d4c>${ssrInterpolate(detail.value.name)}</h1>`);
				if (termSync.value?.at) {
					_push(`<p class="detail-sync" data-v-1d8b2d4c>`);
					_push(ssrRenderComponent(unref(Clock3), {
						size: 16,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(syncLabel)(unref(locale)))} <time${ssrRenderAttr("datetime", termSync.value.at)} data-v-1d8b2d4c>${ssrInterpolate(unref(thaiDate)(termSync.value.at))}</time></p>`);
				} else _push(`<!---->`);
				_push(`</div></header>`);
				if (banner.value) _push(ssrRenderComponent(MediaCover_default, {
					class: "detail-banner",
					src: banner.value.url,
					alt: banner.value.alt,
					title: detail.value.name,
					credit: banner.value.owner_name,
					kind: _ctx.$t("realContent.roles.banner"),
					variant: "banner",
					sizes: "auto, (max-width: 640px) 90vw, 58rem",
					"compact-missing": ""
				}, null, _parent));
				else _push(`<!---->`);
				if (logo.value) _push(ssrRenderComponent(MediaCover_default, {
					class: "detail-logo",
					src: logo.value.url,
					alt: logo.value.alt,
					title: detail.value.name,
					credit: logo.value.owner_name,
					sizes: "auto, 10rem",
					contain: "",
					"compact-missing": ""
				}, null, _parent));
				else _push(`<!---->`);
				if (detail.value.description) _push(`<p data-v-1d8b2d4c>${ssrInterpolate(detail.value.description)}</p>`);
				else _push(`<!---->`);
				if (follows.value) _push(`<button type="button"${ssrRenderAttr("aria-pressed", following.value)}${ssrIncludeBooleanAttr(followPending.value) ? " disabled" : ""} data-v-1d8b2d4c>${ssrInterpolate(_ctx.$t(following.value ? "notifications.unfollow" : "notifications.follow"))}</button>`);
				else _push(`<!---->`);
				if (followError.value) _push(`<p role="alert" data-v-1d8b2d4c>${ssrInterpolate(followError.value)}</p>`);
				else _push(`<!---->`);
				if (termSync.value && detail.value.packages.length) _push(ssrRenderComponent(_component_LocaleLink, {
					class: "detail-package-return",
					to: {
						path: "/games",
						query: { game: detail.value.id },
						hash: unref(route).hash
					}
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(_ctx.$t("storefront.014"))} `);
							_push(ssrRenderComponent(unref(ChevronRight), {
								size: 17,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(_ctx.$t("storefront.014")) + " ", 1), createVNode(unref(ChevronRight), {
							size: 17,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (detail.value.packages.length) _push(`<h2 id="game-package-heading" class="detail-packages-heading" data-v-1d8b2d4c>${ssrInterpolate(_ctx.$t("storefront.014"))}</h2>`);
				else _push(`<!---->`);
				if (detail.value.packages.length) {
					_push(`<ul id="game-package-list" class="package-list" aria-labelledby="game-package-heading" data-v-1d8b2d4c><!--[-->`);
					ssrRenderList(detail.value.packages, (item) => {
						_push(`<li${ssrRenderAttr("id", `package-${item.id}`)} tabindex="-1" data-v-1d8b2d4c>`);
						if (item.image) _push(ssrRenderComponent(MediaCover_default, {
							class: "max-w-32",
							src: item.image,
							alt: item.image_alt,
							title: item.name,
							credit: item.image_credit,
							sizes: "auto, 8rem",
							contain: "",
							"compact-missing": ""
						}, null, _parent));
						else _push(`<!---->`);
						_push(`<span data-v-1d8b2d4c>${ssrInterpolate(item.name)}</span><strong data-v-1d8b2d4c>${ssrInterpolate(unref(money)(item.retail))}</strong></li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<p role="status" class="${ssrRenderClass({ "synced-package-status": (detail.value.synced_packages ?? 0) > 0 })}" data-v-1d8b2d4c>${ssrInterpolate((detail.value.synced_packages ?? 0) > 0 ? unref(syncedPackagesLabel)(unref(locale), detail.value.synced_packages) : termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("gameDetail.001"))}</p>`);
				_push(ssrRenderComponent(MediaGallery_default, {
					assets: gallery.value,
					title: detail.value.name
				}, null, _parent));
				if (!termSync.value && detail.value.packages.length && unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/games",
					query: { game: detail.value.id },
					hash: unref(route).hash
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.cta"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.cta")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
					}),
					_: 1
				}, _parent));
				else if (!termSync.value && detail.value.packages.length && !unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/login",
					query: { game: detail.value.id },
					hash: unref(route).hash.startsWith("#package-") ? unref(route).hash : void 0
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.login"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.login")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<p role="alert" data-v-1d8b2d4c>${ssrInterpolate(_ctx.$t("common.loadError"))}</p>`);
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
var GameDetail_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameDetail_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-1d8b2d4c"]]);
export { GameDetail_default as default };
