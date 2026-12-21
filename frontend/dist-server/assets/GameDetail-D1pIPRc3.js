import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onMounted, openBlock, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent } from "vue/server-renderer";
import { ChevronRight, Clock3 } from "lucide-vue-next";
import { G as _plugin_vue_export_helper_default, H as syncedPackagesLabel, L as resolveGameArt, U as unavailableLabel, V as syncLabel, at as useI18n, it as usePublicData, j as useSession, q as api, r as thaiDate } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as PreviewGameDetail_default } from "./PreviewGameDetail-WuRJ7DoO.js";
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
		const officialLogo = computed(() => detail.value ? resolveGameArt({
			...detail.value,
			source: "live"
		}).logo : void 0);
		const relatedOffers = computed(() => snapshot.value?.catalog.games ?? []);
		const selection = ref(null);
		const packageFromHash = computed(() => {
			const packageId = /^#package-(\d+)$/.exec(route.hash)?.[1];
			return detail.value?.packages.find((item) => String(item.id) === packageId)?.id;
		});
		watch([detail, packageFromHash], ([current, anchored]) => {
			selection.value = anchored ?? current?.packages[0]?.id ?? null;
		}, { immediate: true });
		const follows = ref(null);
		const followPending = ref(false);
		const followError = ref("");
		const following = computed(() => follows.value?.includes(detail.value?.name.toLowerCase() ?? "") ?? false);
		async function focusPackageAnchor() {
			if (!route.hash || !detail.value) return;
			const currentHash = route.hash;
			const packageId = packageFromHash.value;
			if (packageId === void 0) return;
			await nextTick();
			if (route.hash !== currentHash || packageFromHash.value !== packageId) return;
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
		async function toggleFollow() {
			const account = session.account;
			if (!detail.value || !account || followPending.value) return;
			followPending.value = true;
			followError.value = "";
			try {
				await api("market/follows", {
					body: {
						game: detail.value.name,
						enabled: !following.value
					},
					csrf: account.csrf
				});
				if (session.account === account) await loadFollows();
			} catch (failure) {
				followError.value = failure.message;
			} finally {
				followPending.value = false;
			}
		}
		onMounted(loadFollows);
		onMounted(() => watch([() => route.hash, detail], () => {
			focusPackageAnchor();
		}, { immediate: true }));
		watch(() => session.account?.id, loadFollows);
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "game-detail-page",
				"data-game-id": detail.value?.id
			}, _attrs))} data-v-f581b84d>`);
			if (detail.value) _push(ssrRenderComponent(PreviewGameDetail_default, {
				storefront: "",
				"show-preview-link": !!termSync.value && !!detail.value.packages.length,
				game: {
					id: detail.value.id,
					name: detail.value.name,
					price: null
				},
				detail: detail.value,
				games: relatedOffers.value,
				"packages-state": "ready",
				"approved-logo": officialLogo.value,
				uid: "",
				payment: "test-wallet",
				"package-id": selection.value,
				"onUpdate:packageId": ($event) => selection.value = $event
			}, {
				"banner-actions": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (follows.value) _push(`<button type="button" class="detail-follow"${ssrRenderAttr("aria-pressed", following.value)}${ssrIncludeBooleanAttr(followPending.value) ? " disabled" : ""} data-v-f581b84d${_scopeId}>${ssrInterpolate(_ctx.$t(following.value ? "notifications.unfollow" : "notifications.follow"))}</button>`);
						else _push(`<!---->`);
					} else return [follows.value ? (openBlock(), createBlock("button", {
						key: 0,
						type: "button",
						class: "detail-follow",
						"aria-pressed": following.value,
						disabled: followPending.value,
						onClick: toggleFollow
					}, toDisplayString(_ctx.$t(following.value ? "notifications.unfollow" : "notifications.follow")), 9, ["aria-pressed", "disabled"])) : createCommentVNode("", true)];
				}),
				"game-metadata": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (termSync.value?.at) {
							_push(`<p class="detail-sync" data-v-f581b84d${_scopeId}>`);
							_push(ssrRenderComponent(unref(Clock3), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(unref(syncLabel)(unref(locale)))} <time${ssrRenderAttr("datetime", termSync.value.at)} data-v-f581b84d${_scopeId}>${ssrInterpolate(unref(thaiDate)(termSync.value.at))}</time></p>`);
						} else _push(`<!---->`);
						if (followError.value) _push(`<p role="alert" data-v-f581b84d${_scopeId}>${ssrInterpolate(followError.value)}</p>`);
						else _push(`<!---->`);
					} else return [termSync.value?.at ? (openBlock(), createBlock("p", {
						key: 0,
						class: "detail-sync"
					}, [
						createVNode(unref(Clock3), {
							size: 15,
							"aria-hidden": "true"
						}),
						createTextVNode(" " + toDisplayString(unref(syncLabel)(unref(locale))) + " ", 1),
						createVNode("time", { datetime: termSync.value.at }, toDisplayString(unref(thaiDate)(termSync.value.at)), 9, ["datetime"])
					])) : createCommentVNode("", true), followError.value ? (openBlock(), createBlock("p", {
						key: 1,
						role: "alert"
					}, toDisplayString(followError.value), 1)) : createCommentVNode("", true)];
				}),
				"no-packages": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`<p role="status" class="${ssrRenderClass({ "synced-package-status": (detail.value.synced_packages ?? 0) > 0 })}" data-v-f581b84d${_scopeId}>${ssrInterpolate((detail.value.synced_packages ?? 0) > 0 ? unref(syncedPackagesLabel)(unref(locale), detail.value.synced_packages) : termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("gameDetail.001"))}</p>`);
					else return [createVNode("p", {
						role: "status",
						class: { "synced-package-status": (detail.value.synced_packages ?? 0) > 0 }
					}, toDisplayString((detail.value.synced_packages ?? 0) > 0 ? unref(syncedPackagesLabel)(unref(locale), detail.value.synced_packages) : termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("gameDetail.001")), 3)];
				}),
				"summary-actions": withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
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
						}, _parent, _scopeId));
						else _push(`<!---->`);
						if (!termSync.value && detail.value.packages.length && unref(session).account?.role === "customer") _push(ssrRenderComponent(_component_LocaleLink, {
							class: "detail-package-return",
							to: {
								path: "/games",
								query: { game: detail.value.id },
								hash: unref(route).hash
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("common.cta"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
								else return [createTextVNode(toDisplayString(_ctx.$t("common.cta")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						else if (!termSync.value && detail.value.packages.length && !unref(session).account) _push(ssrRenderComponent(_component_LocaleLink, {
							class: "detail-package-return",
							to: {
								path: "/login",
								query: { game: detail.value.id },
								hash: unref(route).hash.startsWith("#package-") ? unref(route).hash : void 0
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("common.login"))} · ${ssrInterpolate(_ctx.$t("common.testWallet"))}`);
								else return [createTextVNode(toDisplayString(_ctx.$t("common.login")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						else _push(`<!---->`);
					} else return [termSync.value && detail.value.packages.length ? (openBlock(), createBlock(_component_LocaleLink, {
						key: 0,
						class: "detail-package-return",
						to: {
							path: "/games",
							query: { game: detail.value.id },
							hash: unref(route).hash
						}
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("storefront.014")) + " ", 1), createVNode(unref(ChevronRight), {
							size: 17,
							"aria-hidden": "true"
						})]),
						_: 1
					}, 8, ["to"])) : createCommentVNode("", true), !termSync.value && detail.value.packages.length && unref(session).account?.role === "customer" ? (openBlock(), createBlock(_component_LocaleLink, {
						key: 1,
						class: "detail-package-return",
						to: {
							path: "/games",
							query: { game: detail.value.id },
							hash: unref(route).hash
						}
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("common.cta")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)]),
						_: 1
					}, 8, ["to"])) : !termSync.value && detail.value.packages.length && !unref(session).account ? (openBlock(), createBlock(_component_LocaleLink, {
						key: 2,
						class: "detail-package-return",
						to: {
							path: "/login",
							query: { game: detail.value.id },
							hash: unref(route).hash.startsWith("#package-") ? unref(route).hash : void 0
						}
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("common.login")) + " · " + toDisplayString(_ctx.$t("common.testWallet")), 1)]),
						_: 1
					}, 8, ["to"])) : createCommentVNode("", true)];
				}),
				_: 1
			}, _parent));
			else _push(`<p role="alert" data-v-f581b84d>${ssrInterpolate(_ctx.$t("common.loadError"))}</p>`);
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
var GameDetail_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameDetail_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-f581b84d"]]);
export { GameDetail_default as default };
