import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, shallowRef, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { N as money, j as api, k as _plugin_vue_export_helper_default, l as MediaCover_default, m as useDuplicateGameNames, y as useSession, z as usePublicData } from "../entry-server.js";
import { t as PublicCatalog_default } from "./PublicCatalog-CqaLXV7w.js";
import { useRoute } from "vue-router";
import { Check, ChevronRight, CircleAlert, Gamepad2, PackageOpen, Search, ShieldCheck, UserRound, Zap } from "lucide-vue-next";
import { t as MarketHero_default } from "./MarketHero-CSgggpOp.js";
// src/services/game-catalog-search.ts
/** Match every normalized search term against a game name. */
function matchesGameQuery(name, query) {
	const normalize = (value) => value.normalize("NFKC").toLocaleLowerCase();
	const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
	if (!terms.length) return true;
	const searchable = normalize(name);
	return terms.every((term) => searchable.includes(term));
}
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
		const packageId = ref("");
		const uid = ref("");
		const coupon = ref("");
		const status = ref("");
		const error = ref("");
		const pending = ref(false);
		const loading = ref(true);
		const fixtureMode = ref(false);
		const review = ref();
		const checkoutStep = computed(() => pending.value || review.value ? 3 : uid.value.trim() ? 2 : 1);
		const banner = computed(() => picked.value?.assets?.find((asset) => asset.role === "banner"));
		let selectionRevision = 0;
		const filtered = computed(() => games.value.filter((game) => matchesGameQuery(game.name, search.value)));
		const isDuplicateGame = useDuplicateGameNames(games);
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
		const requestedPackage = computed(() => requestedGame.value ? /^#package-(\d+)$/.exec(route.hash)?.[1] : void 0);
		watch([
			games,
			requestedGame,
			requestedPackage
		], ([catalog, id, linkedPackage]) => {
			if (!id) {
				const first = filtered.value.find((item) => item.packages.length);
				if (first && !picked.value) pick(first);
				return;
			}
			const game = catalog.find((item) => String(item.id) === id && item.packages.length);
			if (game) pick(game, linkedPackage);
			else {
				picked.value = void 0;
				packageId.value = "";
				review.value = void 0;
			}
		});
		function pick(game, linkedPackage) {
			if (picked.value?.id !== game.id) uid.value = "";
			picked.value = game;
			const selectedPackage = linkedPackage ? game.packages.find((item) => String(item.id) === linkedPackage) : game.packages[0];
			packageId.value = selectedPackage?.id ?? "";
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
			else if (loading.value) _push(`<p role="status" data-v-b2767f04>${ssrInterpolate(_ctx.$t("ui.loadingGames"))}</p>`);
			else if (!mockCheckoutAvailable.value) {
				_push(`<!--[--><div class="topup-unavailable" role="status" data-v-b2767f04>`);
				_push(ssrRenderComponent(unref(CircleAlert), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<p data-v-b2767f04>${ssrInterpolate(_ctx.$t("games.010"))}</p></div>`);
				if (!fixtureMode.value && unref(snapshot)?.fixtures === false && unref(snapshot).catalog.games.some((game) => game.source === "live")) _push(ssrRenderComponent(PublicCatalog_default, {
					domain: "games",
					"signed-in": ""
				}, null, _parent));
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else {
				_push(`<!--[-->`);
				if (error.value) _push(`<p role="alert" data-v-b2767f04>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (requestedGame.value && !picked.value && !error.value) _push(`<p role="status" data-v-b2767f04>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
				else _push(`<!---->`);
				if (status.value) {
					_push(`<p role="status" data-v-b2767f04>${ssrInterpolate(status.value)} · `);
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
					_push(`<div class="topup-chooser" data-v-b2767f04><div class="catalog-tools" data-v-b2767f04><label data-v-b2767f04>`);
					_push(ssrRenderComponent(unref(Search), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span class="sr-only" data-v-b2767f04>${ssrInterpolate(_ctx.$t("ui.searchGames"))}</span><input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("ui.searchGames"))} data-v-b2767f04></label></div><div class="section-heading topup-game-heading" data-v-b2767f04><h2 data-v-b2767f04>`);
					_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("common.cta"))}</h2>`);
					if (filtered.value.length > 1) {
						_push(`<button type="button"${ssrRenderAttr("aria-expanded", expanded.value)} aria-controls="fixture-games" data-v-b2767f04>${ssrInterpolate(expanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll"))} `);
						_push(ssrRenderComponent(unref(ChevronRight), {
							size: 17,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</button>`);
					} else _push(`<!---->`);
					_push(`</div>`);
					if (!filtered.value.length) _push(`<p role="status" data-v-b2767f04>${ssrInterpolate(_ctx.$t("ui.noGames"))}</p>`);
					else {
						_push(`<section id="fixture-games" class="${ssrRenderClass([{ expanded: expanded.value }, "game-options"])}"${ssrRenderAttr("aria-label", _ctx.$t("common.games"))} data-v-b2767f04><!--[-->`);
						ssrRenderList(filtered.value, (game) => {
							_push(`<article class="topup-game-card" data-v-b2767f04><button type="button"${ssrIncludeBooleanAttr(pending.value || !game.packages.length) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", picked.value?.id === game.id)} data-v-b2767f04><div class="topup-game-icon" data-v-b2767f04>`);
							_push(ssrRenderComponent(MediaCover_default, {
								class: "topup-game-cover",
								src: game.image,
								alt: game.image_alt,
								title: game.name,
								credit: game.image_credit,
								variant: "game",
								sizes: expanded.value ? "auto, (max-width: 540px) 46vw, 11rem" : "auto, (max-width: 680px) 4rem, 7rem",
								"compact-missing": ""
							}, null, _parent));
							_push(ssrRenderComponent(unref(Gamepad2), {
								class: "topup-cover-fallback",
								"aria-hidden": "true"
							}, null, _parent));
							if (picked.value?.id === game.id) _push(ssrRenderComponent(unref(Check), {
								class: "chosen",
								"aria-hidden": "true"
							}, null, _parent));
							else _push(`<!---->`);
							_push(`</div><strong dir="auto" data-v-b2767f04>${ssrInterpolate(game.name)}</strong>`);
							if (unref(isDuplicateGame)(game.name)) {
								_push(`<small dir="auto" data-v-b2767f04>#${ssrInterpolate(game.id)}`);
								if (game.category) _push(`<!--[--> · ${ssrInterpolate(game.category)}<!--]-->`);
								else _push(`<!---->`);
								_push(`</small>`);
							} else _push(`<!---->`);
							if (game.packages.length) _push(`<small data-v-b2767f04>${ssrInterpolate(_ctx.$t("common.fromPrice"))} ${ssrInterpolate(unref(money)(Math.min(...game.packages.map((item) => item.retail))))}</small>`);
							else _push(`<small data-v-b2767f04>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</small>`);
							_push(`</button></article>`);
						});
						_push(`<!--]--></section>`);
					}
					_push(`</div>`);
				} else if (!error.value) _push(`<p data-v-b2767f04>${ssrInterpolate(_ctx.$t("gameDetail.001"))}</p>`);
				else _push(`<!---->`);
				if (picked.value && mockCheckoutAvailable.value) {
					_push(`<div class="topup-flow" data-v-b2767f04><ol class="topup-steps" role="list"${ssrRenderAttr("aria-label", _ctx.$t("common.guides"))} data-v-b2767f04><li${ssrRenderAttr("aria-current", checkoutStep.value === 1 ? "step" : void 0)} data-v-b2767f04><span class="topup-step-number" aria-hidden="true" data-v-b2767f04>1</span>`);
					_push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("ui.playerUid"))}</li><li${ssrRenderAttr("aria-current", checkoutStep.value === 2 ? "step" : void 0)} data-v-b2767f04><span class="topup-step-number" aria-hidden="true" data-v-b2767f04>2</span>`);
					_push(ssrRenderComponent(unref(PackageOpen), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("storefront.014"))}</li><li${ssrRenderAttr("aria-current", checkoutStep.value === 3 ? "step" : void 0)} data-v-b2767f04><span class="topup-step-number" aria-hidden="true" data-v-b2767f04>3</span>`);
					_push(ssrRenderComponent(unref(Zap), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("games.007"))}</li></ol><section class="surface checkout-panel topup-panel" tabindex="-1" aria-labelledby="selected-game" data-v-b2767f04><header class="${ssrRenderClass([{ "has-summary-banner": banner.value }, "topup-game-summary"])}" data-v-b2767f04>`);
					if (picked.value.image || !banner.value) _push(ssrRenderComponent(MediaCover_default, {
						class: "mini-cover topup-summary-cover",
						src: picked.value.image,
						alt: picked.value.image_alt,
						title: picked.value.name,
						credit: picked.value.image_credit,
						variant: "game",
						sizes: "auto, 6rem",
						"compact-missing": ""
					}, null, _parent));
					else _push(`<!---->`);
					_push(`<div class="topup-summary-copy" data-v-b2767f04><h2 id="selected-game" dir="auto" data-v-b2767f04>${ssrInterpolate(picked.value.name)}</h2>`);
					if (unref(isDuplicateGame)(picked.value.name)) {
						_push(`<small dir="auto" data-v-b2767f04>#${ssrInterpolate(picked.value.id)}`);
						if (picked.value.category) _push(`<!--[--> · ${ssrInterpolate(picked.value.category)}<!--]-->`);
						else _push(`<!---->`);
						_push(`</small>`);
					} else _push(`<!---->`);
					if (picked.value.description) _push(`<p dir="auto" data-v-b2767f04>${ssrInterpolate(picked.value.description)}</p>`);
					else _push(`<!---->`);
					_push(`</div>`);
					if (banner.value) _push(ssrRenderComponent(MediaCover_default, {
						class: "topup-summary-banner",
						src: banner.value.url,
						alt: banner.value.alt,
						title: picked.value.name,
						credit: banner.value.owner_name,
						variant: "banner",
						sizes: "auto, (max-width: 680px) 85vw, 22rem",
						"compact-missing": ""
					}, null, _parent));
					else _push(`<!---->`);
					_push(`</header><form data-v-b2767f04><fieldset${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} class="checkout-fields topup-fieldset" data-v-b2767f04><div class="player-fields" data-v-b2767f04><label data-v-b2767f04><span class="topup-step-label" data-v-b2767f04><span class="topup-step-number" aria-hidden="true" data-v-b2767f04>1</span>${ssrInterpolate(_ctx.$t("ui.playerUid"))}</span><span class="player-uid-control" data-v-b2767f04>`);
					_push(ssrRenderComponent(unref(UserRound), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<input${ssrRenderAttr("value", uid.value)} required maxlength="50" autocomplete="off" data-v-b2767f04></span></label><label data-v-b2767f04>${ssrInterpolate(_ctx.$t("ui.coupon"))}<input${ssrRenderAttr("value", coupon.value)} maxlength="40" autocomplete="off" data-v-b2767f04></label></div><fieldset class="topup-fieldset" data-v-b2767f04><legend class="topup-step-label" data-v-b2767f04><span class="topup-step-number" aria-hidden="true" data-v-b2767f04>2</span>${ssrInterpolate(_ctx.$t("storefront.014"))}</legend><div id="topup-package-options" class="package-options" data-v-b2767f04><!--[-->`);
					ssrRenderList(picked.value.packages, (item) => {
						_push(`<div class="topup-package" data-v-b2767f04><input${ssrRenderAttr("id", "topup-package-" + item.id)}${ssrIncludeBooleanAttr(ssrLooseEqual(packageId.value, item.id)) ? " checked" : ""} class="sr-only" type="radio" name="topup-package"${ssrRenderAttr("value", item.id)} required data-v-b2767f04><div class="topup-package-media" data-v-b2767f04>`);
						if (item.image) _push(ssrRenderComponent(MediaCover_default, {
							src: item.image,
							alt: item.image_alt,
							title: item.name,
							credit: item.image_credit,
							sizes: "auto, (max-width: 540px) 45vw, 12rem",
							contain: "",
							"compact-missing": ""
						}, null, _parent));
						else _push(ssrRenderComponent(unref(PackageOpen), {
							size: 26,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`<span class="topup-package-mark" aria-hidden="true" data-v-b2767f04>`);
						_push(ssrRenderComponent(unref(Check), { size: 13 }, null, _parent));
						_push(`</span></div><label${ssrRenderAttr("for", "topup-package-" + item.id)} data-v-b2767f04><span dir="auto" data-v-b2767f04>${ssrInterpolate(item.name)}</span><strong dir="auto" data-v-b2767f04>${ssrInterpolate(unref(money)(item.retail))}</strong></label></div>`);
					});
					_push(`<!--]--></div></fieldset><label class="package-summary" data-v-b2767f04>${ssrInterpolate(_ctx.$t("ui.package"))} <select required data-v-b2767f04><option value="" disabled data-v-b2767f04${ssrIncludeBooleanAttr(Array.isArray(packageId.value) ? ssrLooseContain(packageId.value, "") : ssrLooseEqual(packageId.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("storefront.014"))}</option><!--[-->`);
					ssrRenderList(picked.value.packages, (item) => {
						_push(`<option${ssrRenderAttr("value", item.id)} data-v-b2767f04${ssrIncludeBooleanAttr(Array.isArray(packageId.value) ? ssrLooseContain(packageId.value, item.id) : ssrLooseEqual(packageId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(item.name)} · ${ssrInterpolate(unref(money)(item.retail))}</option>`);
					});
					_push(`<!--]--></select></label><div class="topup-actions" data-v-b2767f04><button class="primary topup-primary-action" type="submit"${ssrIncludeBooleanAttr(!packageId.value) ? " disabled" : ""} data-v-b2767f04>`);
					_push(ssrRenderComponent(unref(Zap), {
						size: 19,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`${ssrInterpolate(_ctx.$t("games.007"))}</button></div></fieldset></form>`);
					if (review.value) _push(`<div class="topup-review" aria-live="polite" data-v-b2767f04><h3 data-v-b2767f04>${ssrInterpolate(_ctx.$t("games.008"))}</h3><p data-v-b2767f04>${ssrInterpolate(picked.value.packages.find((item) => item.id === review.value?.package_id)?.name)} · UID ${ssrInterpolate(review.value.uid)} · ${ssrInterpolate(unref(money)(review.value.total))}</p><button type="button" class="primary"${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} data-v-b2767f04>${ssrInterpolate(_ctx.$t("games.009"))}</button></div>`);
					else _push(`<!---->`);
					_push(`</section></div>`);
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
var Games_default = /*#__PURE__*/ _plugin_vue_export_helper_default(Games_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-b2767f04"]]);
export { Games_default as default };
