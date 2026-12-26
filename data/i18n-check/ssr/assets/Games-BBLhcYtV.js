import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { d as useSession, f as api, m as money, o as MediaCover_default } from "../entry-server.js";
// src/pages/Games.vue?vue&type=script&setup=true&lang.ts
var Games_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Games",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const games = ref([]);
		const route = useRoute();
		const search = ref(typeof route.query.q === "string" ? route.query.q : "");
		const picked = ref();
		const packageId = ref();
		const uid = ref("");
		const coupon = ref("");
		const status = ref("");
		const error = ref("");
		const pending = ref(false);
		const loading = ref(true);
		const review = ref();
		const filtered = computed(() => games.value.filter((game) => game.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())));
		onMounted(async () => {
			try {
				games.value = (await api("game-store")).games;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		});
		watch([
			packageId,
			uid,
			coupon
		], () => {
			review.value = void 0;
		});
		const requestedGame = computed(() => typeof route.query.game === "string" ? route.query.game : "");
		watch([games, requestedGame], ([catalog, id]) => {
			if (!id) return;
			const game = catalog.find((item) => String(item.id) === id && item.packages.length);
			if (game) pick(game);
			else {
				picked.value = void 0;
				review.value = void 0;
			}
		});
		function pick(game) {
			if (picked.value?.id !== game.id) uid.value = "";
			picked.value = game;
			packageId.value = game.packages[0]?.id;
			review.value = void 0;
			status.value = "";
			error.value = "";
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading game-store-heading"><p class="eyebrow">GAME TOP-UP · TEST WALLET</p><h1>${ssrInterpolate(_ctx.$t("common.games"))}</h1><p>${ssrInterpolate(_ctx.$t("games.001"))}</p></div><div class="commerce-notice"><span class="commerce-step">01</span><div><strong>${ssrInterpolate(_ctx.$t("games.002"))}</strong><p>${ssrInterpolate(_ctx.$t("games.003"))}</p></div></div>`);
			if (loading.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("ui.loadingGames"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (requestedGame.value && !loading.value && !picked.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
			else _push(`<!---->`);
			if (status.value) {
				_push(`<p role="status">${ssrInterpolate(status.value)} · `);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/game-history" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("games.005"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("games.005")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</p>`);
			} else _push(`<!---->`);
			if (!loading.value && games.value.length) {
				_push(`<!--[--><label class="catalog-search">${ssrInterpolate(_ctx.$t("ui.searchGames"))}<input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("ui.searchGames"))}></label>`);
				if (!filtered.value.length) _push(`<p role="status">${ssrInterpolate(_ctx.$t("ui.noGames"))}</p>`);
				else {
					_push(`<section class="game-card-grid"><!--[-->`);
					ssrRenderList(filtered.value, (game) => {
						_push(`<article class="visual-card">`);
						_push(ssrRenderComponent(MediaCover_default, {
							src: game.image,
							title: game.name,
							kind: "24TERM"
						}, null, _parent));
						_push(`<div class="visual-card-body"><h2>${ssrInterpolate(game.name)}</h2><p>${ssrInterpolate(game.description)}</p><button type="button"${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("games.006"))} ${ssrInterpolate(game.name)}</button></div></article>`);
					});
					_push(`<!--]--></section>`);
				}
				_push(`<!--]-->`);
			} else if (!loading.value && !error.value) _push(`<p>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</p>`);
			else _push(`<!---->`);
			if (picked.value) {
				_push(`<section class="surface checkout-panel accent"><h2>${ssrInterpolate(picked.value.name)}</h2><form class="space-y-4"><fieldset${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} class="space-y-4"><label>${ssrInterpolate(_ctx.$t("ui.package"))}<select required><!--[-->`);
				ssrRenderList(picked.value.packages, (item) => {
					_push(`<option${ssrRenderAttr("value", item.id)}${ssrIncludeBooleanAttr(Array.isArray(packageId.value) ? ssrLooseContain(packageId.value, item.id) : ssrLooseEqual(packageId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(item.name)} · ${ssrInterpolate(unref(money)(item.retail))}</option>`);
				});
				_push(`<!--]--></select></label><label>${ssrInterpolate(_ctx.$t("ui.playerUid"))}<input${ssrRenderAttr("value", uid.value)} required maxlength="50" autocomplete="off"></label><label>${ssrInterpolate(_ctx.$t("ui.coupon"))}<input${ssrRenderAttr("value", coupon.value)} maxlength="40" autocomplete="off"></label><button class="primary" type="submit">${ssrInterpolate(_ctx.$t("games.007"))}</button></fieldset></form>`);
				if (review.value) _push(`<div class="mt-4" aria-live="polite"><h3>${ssrInterpolate(_ctx.$t("games.008"))}</h3><p>${ssrInterpolate(picked.value.packages.find((item) => item.id === review.value?.package_id)?.name)} · UID ${ssrInterpolate(review.value.uid)} · ${ssrInterpolate(unref(money)(review.value.total))}</p><button type="button" class="primary"${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("games.009"))}</button></div>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/Games.vue
var _sfc_setup = Games_vue_vue_type_script_setup_true_lang_default.setup;
Games_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/Games.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var Games_default = Games_vue_vue_type_script_setup_true_lang_default;
export { Games_default as default };
