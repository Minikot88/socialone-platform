import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, shallowRef, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { t as PublicCatalog_default } from "./PublicCatalog-BIHJKU8o.js";
import { useRoute } from "vue-router";
import { Check, CircleAlert, Gamepad2, Search, ShieldCheck, Zap } from "lucide-vue-next";
import { A as money, O as api, S as usePublicData, l as MediaCover_default, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { t as MarketHero_default } from "./MarketHero-CZkPdG3n.js";
// src/pages/Games.vue?vue&type=script&setup=true&lang.ts
var Games_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "Games",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const snapshot = usePublicData();
		const catalogFallback = shallowRef();
		const termSync = computed(() => (snapshot.value?.catalog ?? catalogFallback.value)?.term_sync);
		const games = ref([]);
		const expanded = ref(false);
		ref();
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
		const fixtureMode = ref(false);
		const review = ref();
		let selectionRevision = 0;
		const filtered = computed(() => games.value.filter((game) => game.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())));
		const isDuplicateGame = (name) => games.value.filter((game) => game.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase()).length > 1;
		const mockCheckoutAvailable = computed(() => typeof location !== "undefined" && [
			"localhost",
			"127.0.0.1",
			"[::1]"
		].includes(location.hostname) && location.port === "18015" && fixtureMode.value && !termSync.value);
		onMounted(async () => {
			try {
				if (!snapshot.value) catalogFallback.value = await api("market/catalog").catch(() => void 0);
				if (termSync.value) return;
				games.value = (await api("game-store")).games;
				fixtureMode.value = document.documentElement.dataset.fixtures === "true";
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		});
		watch([
			picked,
			packageId,
			uid,
			coupon
		], () => {
			selectionRevision++;
			review.value = void 0;
		}, { flush: "sync" });
		const requestedGame = computed(() => typeof route.query.game === "string" ? route.query.game : "");
		watch([games, requestedGame], ([catalog, id]) => {
			if (!id) {
				const first = filtered.value.find((item) => item.packages.length);
				if (first && !picked.value) pick(first);
				return;
			}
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
			_push(`<!--[-->`);
			_push(ssrRenderComponent(MarketHero_default, {
				class: "topup-hero",
				market: "games",
				title: _ctx.$t("common.games"),
				description: mockCheckoutAvailable.value ? _ctx.$t("games.001") : void 0,
				trust: mockCheckoutAvailable.value ? [{
					icon: unref(Zap),
					label: _ctx.$t("games.002")
				}, {
					icon: unref(ShieldCheck),
					label: _ctx.$t("games.003")
				}] : termSync.value ? [{
					icon: unref(CircleAlert),
					label: _ctx.$t("games.010")
				}] : void 0
			}, null, _parent));
			if (termSync.value) _push(ssrRenderComponent(PublicCatalog_default, {
				domain: "games",
				"signed-in": "",
				"catalog-fallback": catalogFallback.value
			}, null, _parent));
			else if (loading.value) _push(`<p role="status" data-v-2309103a>${ssrInterpolate(_ctx.$t("ui.loadingGames"))}</p>`);
			else if (!mockCheckoutAvailable.value) {
				_push(`<!--[--><div class="topup-unavailable" role="status" data-v-2309103a>`);
				_push(ssrRenderComponent(unref(CircleAlert), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<p data-v-2309103a>${ssrInterpolate(_ctx.$t("games.010"))}</p></div>`);
				if (!fixtureMode.value && unref(snapshot)?.fixtures === false && unref(snapshot).catalog.games.some((game) => game.source === "live")) _push(ssrRenderComponent(PublicCatalog_default, {
					domain: "games",
					"signed-in": ""
				}, null, _parent));
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else {
				_push(`<!--[-->`);
				if (error.value) _push(`<p role="alert" data-v-2309103a>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (requestedGame.value && !picked.value && !error.value) _push(`<p role="status" data-v-2309103a>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
				else _push(`<!---->`);
				if (status.value) {
					_push(`<p role="status" data-v-2309103a>${ssrInterpolate(status.value)} · `);
					_push(ssrRenderComponent(_component_LocaleLink, { to: "/game-history" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("games.005"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("games.005")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</p>`);
				} else _push(`<!---->`);
				if (games.value.length) {
					_push(`<!--[--><div class="game-tools" data-v-2309103a><h2 data-v-2309103a>`);
					_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("common.cta"))}</h2><label data-v-2309103a>`);
					_push(ssrRenderComponent(unref(Search), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span class="sr-only" data-v-2309103a>${ssrInterpolate(_ctx.$t("ui.searchGames"))}</span><input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("ui.searchGames"))} data-v-2309103a></label>`);
					if (filtered.value.length > 1) _push(`<button type="button"${ssrRenderAttr("aria-expanded", expanded.value)} aria-controls="fixture-games" data-v-2309103a>${ssrInterpolate(expanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll"))} (${ssrInterpolate(filtered.value.length)})</button>`);
					else _push(`<!---->`);
					_push(`</div>`);
					if (!filtered.value.length) _push(`<p role="status" data-v-2309103a>${ssrInterpolate(_ctx.$t("ui.noGames"))}</p>`);
					else {
						_push(`<section id="fixture-games" class="${ssrRenderClass([{ expanded: expanded.value }, "game-options"])}"${ssrRenderAttr("aria-label", _ctx.$t("common.cta"))} data-v-2309103a><!--[-->`);
						ssrRenderList(filtered.value, (game) => {
							_push(`<article class="topup-game-card" data-v-2309103a><button type="button"${ssrIncludeBooleanAttr(pending.value || !game.packages.length) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", picked.value?.id === game.id)} data-v-2309103a>`);
							_push(ssrRenderComponent(MediaCover_default, {
								class: "topup-game-cover",
								src: game.image,
								alt: game.image_alt,
								title: game.name,
								credit: game.image_credit,
								variant: "game",
								sizes: expanded.value ? "auto, (max-width: 540px) 46vw, 11rem" : "auto, (max-width: 540px) 6.7rem, 10rem",
								"compact-missing": ""
							}, null, _parent));
							if (picked.value?.id === game.id) _push(ssrRenderComponent(unref(Check), {
								class: "chosen",
								"aria-hidden": "true"
							}, null, _parent));
							else _push(`<!---->`);
							_push(`<strong data-v-2309103a>${ssrInterpolate(game.name)}</strong>`);
							if (isDuplicateGame(game.name)) {
								_push(`<small data-v-2309103a>#${ssrInterpolate(game.id)}`);
								if (game.category) _push(`<!--[--> · ${ssrInterpolate(game.category)}<!--]-->`);
								else _push(`<!---->`);
								_push(`</small>`);
							} else _push(`<!---->`);
							if (game.packages.length) _push(`<small data-v-2309103a>${ssrInterpolate(_ctx.$t("common.fromPrice"))} ${ssrInterpolate(unref(money)(Math.min(...game.packages.map((item) => item.retail))))}</small>`);
							else _push(`<small data-v-2309103a>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</small>`);
							_push(`</button></article>`);
						});
						_push(`<!--]--></section>`);
					}
					_push(`<!--]-->`);
				} else if (!error.value) _push(`<p data-v-2309103a>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</p>`);
				else _push(`<!---->`);
				if (picked.value && mockCheckoutAvailable.value) {
					_push(`<section class="surface checkout-panel" tabindex="-1" aria-labelledby="selected-game" data-v-2309103a><header data-v-2309103a>`);
					_push(ssrRenderComponent(MediaCover_default, {
						class: "mini-cover",
						src: picked.value.image,
						alt: picked.value.image_alt,
						title: picked.value.name,
						credit: picked.value.image_credit,
						variant: "game",
						sizes: "auto, 6rem",
						"compact-missing": ""
					}, null, _parent));
					_push(`<div data-v-2309103a><h2 id="selected-game" data-v-2309103a>${ssrInterpolate(picked.value.name)}</h2>`);
					if (isDuplicateGame(picked.value.name)) _push(`<small data-v-2309103a>#${ssrInterpolate(picked.value.id)} · ${ssrInterpolate(picked.value.category)}</small>`);
					else _push(`<!---->`);
					if (picked.value.description) _push(`<p data-v-2309103a>${ssrInterpolate(picked.value.description)}</p>`);
					else _push(`<!---->`);
					_push(`</div></header><form data-v-2309103a><fieldset${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} class="checkout-fields" data-v-2309103a><div class="player-fields" data-v-2309103a><label data-v-2309103a><span data-v-2309103a><b aria-hidden="true" data-v-2309103a>1</b>${ssrInterpolate(_ctx.$t("ui.playerUid"))}</span><input${ssrRenderAttr("value", uid.value)} required maxlength="50" autocomplete="off" data-v-2309103a></label><label data-v-2309103a>${ssrInterpolate(_ctx.$t("ui.coupon"))}<input${ssrRenderAttr("value", coupon.value)} maxlength="40" autocomplete="off" data-v-2309103a></label></div><fieldset data-v-2309103a><legend data-v-2309103a><b aria-hidden="true" data-v-2309103a>2</b>${ssrInterpolate(_ctx.$t("storefront.014"))}</legend><div class="package-options" data-v-2309103a><!--[-->`);
					ssrRenderList(picked.value.packages, (item) => {
						_push(`<label class="topup-package" data-v-2309103a><input${ssrIncludeBooleanAttr(ssrLooseEqual(packageId.value, item.id)) ? " checked" : ""} type="radio" name="topup-package"${ssrRenderAttr("value", item.id)} required data-v-2309103a>`);
						if (item.image) _push(ssrRenderComponent(MediaCover_default, {
							src: item.image,
							alt: item.image_alt,
							title: item.name,
							credit: item.image_credit,
							sizes: "auto, (max-width: 540px) 50vw, 12rem",
							contain: "",
							"compact-missing": ""
						}, null, _parent));
						else _push(`<!---->`);
						_push(`<span data-v-2309103a>${ssrInterpolate(item.name)}</span><strong data-v-2309103a>${ssrInterpolate(unref(money)(item.retail))}</strong></label>`);
					});
					_push(`<!--]--></div></fieldset><label class="package-summary" data-v-2309103a>${ssrInterpolate(_ctx.$t("ui.package"))} <select required data-v-2309103a><!--[-->`);
					ssrRenderList(picked.value.packages, (item) => {
						_push(`<option${ssrRenderAttr("value", item.id)} data-v-2309103a${ssrIncludeBooleanAttr(Array.isArray(packageId.value) ? ssrLooseContain(packageId.value, item.id) : ssrLooseEqual(packageId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(item.name)} · ${ssrInterpolate(unref(money)(item.retail))}</option>`);
					});
					_push(`<!--]--></select></label><button class="primary" type="submit" data-v-2309103a>`);
					_push(ssrRenderComponent(unref(Zap), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("games.007"))}</button></fieldset></form>`);
					if (review.value) _push(`<div class="mt-4" aria-live="polite" data-v-2309103a><h3 data-v-2309103a>${ssrInterpolate(_ctx.$t("games.008"))}</h3><p data-v-2309103a>${ssrInterpolate(picked.value.packages.find((item) => item.id === review.value?.package_id)?.name)} · UID ${ssrInterpolate(review.value.uid)} · ${ssrInterpolate(unref(money)(review.value.total))}</p><button type="button" class="primary"${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} data-v-2309103a>${ssrInterpolate(_ctx.$t("games.009"))}</button></div>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			}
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
var Games_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Games_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-2309103a"]]);
export { Games_default as default };
