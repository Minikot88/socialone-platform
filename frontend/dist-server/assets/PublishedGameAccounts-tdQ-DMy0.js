import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeModels, mergeProps, onMounted, onUnmounted, openBlock, ref, resolveComponent, resolveDynamicComponent, toDisplayString, unref, useModel, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { createReusableTemplate, useResizeObserver } from "@vueuse/core";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ArrowRight, ChevronLeft, ChevronRight, CircleAlert, Crown, Flame, MessageCircle, MessagesSquare, RotateCcw, RotateCw, Search, ShieldCheck, Shirt, SlidersHorizontal, Star } from "lucide-vue-next";
import { B as sampleLabel, G as _plugin_vue_export_helper_default, O as OfficialGameLogo_default, at as useI18n, q as api } from "../entry-server.js";
import { a as formatGameAccountPrice, c as validateGameAccountImageUrl, d as classifiedGameIdByCode, f as classifiedSampleLogo, i as buildGameAccountListingsQuery, l as validateSellerContactUrl, o as normalizeAvailableCurrencies, p as gameClassifiedsCopy, r as LatestRequestGate, s as snapshotGameAccountFilters, u as classifiedCatalogLogo } from "./GameAccountClassifieds-fRVzeQx5.js";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default, t as DialogTrigger_default } from "./dialog-BIbcdv1M.js";
// src/components/GameAccountFilterFields.vue?vue&type=script&setup=true&lang.ts
var GameAccountFilterFields_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameAccountFilterFields",
	__ssrInlineRender: true,
	props: /*@__PURE__*/ mergeModels({
		games: {},
		currencies: {}
	}, {
		"search": { required: true },
		"searchModifiers": {},
		"gameId": { required: true },
		"gameIdModifiers": {},
		"rank": { required: true },
		"rankModifiers": {},
		"currency": { required: true },
		"currencyModifiers": {},
		"minPrice": { required: true },
		"minPriceModifiers": {},
		"maxPrice": { required: true },
		"maxPriceModifiers": {},
		"minLevel": { required: true },
		"minLevelModifiers": {},
		"maxLevel": { required: true },
		"maxLevelModifiers": {},
		"minSkinCount": { required: true },
		"minSkinCountModifiers": {},
		"maxSkinCount": { required: true },
		"maxSkinCountModifiers": {}
	}),
	emits: /*@__PURE__*/ mergeModels(["apply", "reset"], [
		"update:search",
		"update:gameId",
		"update:rank",
		"update:currency",
		"update:minPrice",
		"update:maxPrice",
		"update:minLevel",
		"update:maxLevel",
		"update:minSkinCount",
		"update:maxSkinCount"
	]),
	setup(__props, { emit: __emit }) {
		const { t } = useI18n();
		const search = useModel(__props, "search");
		const gameId = useModel(__props, "gameId");
		const rank = useModel(__props, "rank");
		const currency = useModel(__props, "currency");
		const minPrice = useModel(__props, "minPrice");
		const maxPrice = useModel(__props, "maxPrice");
		const minLevel = useModel(__props, "minLevel");
		const maxLevel = useModel(__props, "maxLevel");
		const minSkinCount = useModel(__props, "minSkinCount");
		const maxSkinCount = useModel(__props, "maxSkinCount");
		const hasPriceFilter = computed(() => minPrice.value !== "" || maxPrice.value !== "");
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<form${ssrRenderAttrs(mergeProps({ class: "game-accounts-filters" }, _attrs))} data-v-c4bbdc75><label class="game-accounts-search" data-v-c4bbdc75>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span class="sr-only" data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountSearch"))}</span><input${ssrRenderAttr("value", search.value)} type="search" maxlength="120"${ssrRenderAttr("placeholder", unref(t)("common.gameAccountSearch"))} autocomplete="off" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountGameFilter"))}</span><select data-v-c4bbdc75><option value="" data-v-c4bbdc75${ssrIncludeBooleanAttr(Array.isArray(gameId.value) ? ssrLooseContain(gameId.value, "") : ssrLooseEqual(gameId.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
			ssrRenderList(__props.games, (game) => {
				_push(`<option${ssrRenderAttr("value", String(game.id))} data-v-c4bbdc75${ssrIncludeBooleanAttr(Array.isArray(gameId.value) ? ssrLooseContain(gameId.value, String(game.id)) : ssrLooseEqual(gameId.value, String(game.id))) ? " selected" : ""}>${ssrInterpolate(game.name)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))}</span><input${ssrRenderAttr("value", rank.value)} type="search" maxlength="100" autocomplete="off" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountCurrency"))}</span><select${ssrIncludeBooleanAttr(hasPriceFilter.value) ? " required" : ""} data-v-c4bbdc75><option value="" data-v-c4bbdc75${ssrIncludeBooleanAttr(Array.isArray(currency.value) ? ssrLooseContain(currency.value, "") : ssrLooseEqual(currency.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
			ssrRenderList(__props.currencies, (code) => {
				_push(`<option${ssrRenderAttr("value", code)} data-v-c4bbdc75${ssrIncludeBooleanAttr(Array.isArray(currency.value) ? ssrLooseContain(currency.value, code) : ssrLooseEqual(currency.value, code)) ? " selected" : ""}>${ssrInterpolate(code)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMinimumPrice"))}</span><input${ssrRenderAttr("value", minPrice.value)} type="number" min="0" step="any" inputmode="decimal" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMaximumPrice"))}</span><input${ssrRenderAttr("value", maxPrice.value)} type="number"${ssrRenderAttr("min", minPrice.value || "0")} step="any" inputmode="decimal" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMinimumLevel"))}</span><input${ssrRenderAttr("value", minLevel.value)} type="number" min="0" max="100000" step="1" inputmode="numeric" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMaximumLevel"))}</span><input${ssrRenderAttr("value", maxLevel.value)} type="number"${ssrRenderAttr("min", minLevel.value || "0")} max="100000" step="1" inputmode="numeric" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMinimumSkins"))}</span><input${ssrRenderAttr("value", minSkinCount.value)} type="number" min="0" max="1000000" step="1" inputmode="numeric" data-v-c4bbdc75></label><label data-v-c4bbdc75><span data-v-c4bbdc75>${ssrInterpolate(unref(t)("common.gameAccountMaximumSkins"))}</span><input${ssrRenderAttr("value", maxSkinCount.value)} type="number"${ssrRenderAttr("min", minSkinCount.value || "0")} max="1000000" step="1" inputmode="numeric" data-v-c4bbdc75></label><div class="game-accounts-filter-actions" data-v-c4bbdc75><button class="game-accounts-apply" type="submit" data-v-c4bbdc75>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 17,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`${ssrInterpolate(unref(t)("common.gameAccountApplyFilters"))}</button><button class="game-accounts-reset" type="button" data-v-c4bbdc75>`);
			_push(ssrRenderComponent(unref(RotateCw), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`${ssrInterpolate(unref(t)("common.gameAccountResetFilters"))}</button></div></form>`);
		};
	}
});
// src/components/GameAccountFilterFields.vue
var _sfc_setup$1 = GameAccountFilterFields_vue_vue_type_script_setup_true_lang_default.setup;
GameAccountFilterFields_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameAccountFilterFields.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var GameAccountFilterFields_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameAccountFilterFields_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-c4bbdc75"]]);
// src/pages/PublishedGameAccounts.vue?vue&type=script&setup=true&lang.ts
var firstSampleGameId = 0x1ff973cafa83e9;
var PublishedGameAccounts_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PublishedGameAccounts",
	__ssrInlineRender: true,
	setup(__props) {
		const { t, locale } = useI18n();
		const labels = computed(() => gameClassifiedsCopy(locale.value));
		const heroFeatures = computed(() => [{
			icon: Search,
			label: t("common.gameAccountSearch")
		}, {
			icon: MessagesSquare,
			label: t("common.gameAccountContactSeller")
		}]);
		const route = useRoute();
		const router = useRouter();
		const [DefineListing, ListingContent] = createReusableTemplate();
		const selectedId = computed(() => {
			const id = route.query.listing;
			return typeof id === "string" && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : void 0;
		});
		const detail = ref();
		const detailFailed = ref(false);
		const detailGate = new LatestRequestGate();
		const publishedDate = computed(() => {
			if (!detail.value?.published_at) return "";
			const date = new Date(detail.value.published_at);
			return Number.isFinite(date.getTime()) ? date.toLocaleDateString(locale.value, { dateStyle: "medium" }) : "";
		});
		const games = ref([]);
		const catalogGames = ref([]);
		const brokenImages = ref(/* @__PURE__ */ new Set());
		const catalogGate = new LatestRequestGate();
		const listingsSupplyGames = ref(false);
		const sampleLogos = computed(() => {
			const logos = /* @__PURE__ */ new Map();
			for (const [code, id] of classifiedGameIdByCode) {
				const logo = availableLogo(classifiedSampleLogo(catalogGames.value, id));
				if (logo) logos.set(code, logo);
			}
			return logos;
		});
		const catalogById = computed(() => new Map(catalogGames.value.map((game) => [game.id, game])));
		function availableLogo(logo) {
			return logo && !brokenImages.value.has(logo.url) ? logo : void 0;
		}
		function rememberBrokenImage(url) {
			brokenImages.value.add(url);
		}
		function exactCatalogLogo(id, name) {
			const catalog = catalogById.value.get(id);
			if (catalog?.name === name) return availableLogo(classifiedCatalogLogo(catalog));
		}
		function listingLogo(listing) {
			if (listing.is_sample) return sampleLogos.value.get(listing.game_code);
			return exactCatalogLogo(listing.game_id, listing.game_name);
		}
		const railGames = computed(() => {
			return games.value.map((game) => {
				const sampleLogo = game.id >= firstSampleGameId && game.code ? sampleLogos.value.get(game.code) : void 0;
				return {
					...game,
					logo: sampleLogo ?? exactCatalogLogo(game.id, game.name)
				};
			}).sort((a, b) => Number(Boolean(b.logo)) - Number(Boolean(a.logo)));
		});
		const gameRail = ref(null);
		const railFocusId = ref("");
		const railCanGoBack = ref(false);
		const railCanGoForward = ref(false);
		const listings = ref([]);
		const availableCurrencies = ref([]);
		const total = ref(0);
		const page = ref(1);
		const pageSize = ref(24);
		const requestGate = new LatestRequestGate();
		const search = ref("");
		const gameId = ref("");
		const currency = ref("");
		const minPrice = ref("");
		const maxPrice = ref("");
		const rank = ref("");
		const minLevel = ref("");
		const maxLevel = ref("");
		const minSkinCount = ref("");
		const maxSkinCount = ref("");
		const loading = ref(true);
		const error = ref("");
		const submittedFilters = ref(defaultGameAccountFilters());
		const retryFilters = ref(defaultGameAccountFilters());
		const smallViewport = ref();
		const mobileFiltersOpen = ref(false);
		let viewportQuery;
		function defaultGameAccountFilters() {
			return {
				query: "",
				currency: "",
				page: 1,
				pageSize: 24,
				gameId: "",
				minPrice: "",
				maxPrice: "",
				rank: "",
				minLevel: "",
				maxLevel: "",
				minSkinCount: "",
				maxSkinCount: ""
			};
		}
		const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));
		const filtersActive = computed(() => Boolean(submittedFilters.value.query || submittedFilters.value.gameId || submittedFilters.value.currency || submittedFilters.value.minPrice || submittedFilters.value.maxPrice || submittedFilters.value.rank || submittedFilters.value.minLevel || submittedFilters.value.maxLevel || submittedFilters.value.minSkinCount || submittedFilters.value.maxSkinCount));
		function price(item) {
			return formatGameAccountPrice(item.price_minor, item.currency, locale.value);
		}
		function validContactUrl(item) {
			if (item.is_sample || !item.seller_contact_url) return;
			if (item.seller_contact_kind !== "line" && item.seller_contact_kind !== "facebook") return;
			return validateSellerContactUrl(item.seller_contact_url, item.seller_contact_kind);
		}
		function safeImageUrl(item) {
			if (item.is_sample) return;
			const url = validateGameAccountImageUrl(item.image_url, item.image_alt);
			return url && !brokenImages.value.has(url) ? url : void 0;
		}
		function hideBrokenImage(item) {
			const url = safeImageUrl(item);
			if (url) brokenImages.value.add(url);
		}
		async function loadDetail() {
			const id = selectedId.value;
			const request = detailGate.begin();
			detail.value = void 0;
			detailFailed.value = false;
			if (!id) return;
			try {
				const { listing } = await api(`market/game-accounts/listings/${id}`);
				if (!detailGate.isLatest(request)) return;
				if (listing.id !== id) {
					detailFailed.value = true;
					return;
				}
				detail.value = listing;
			} catch {
				if (detailGate.isLatest(request)) detailFailed.value = true;
			}
		}
		function closeDetail(open) {
			if (!open && selectedId.value) router.replace({ query: {
				...route.query,
				listing: void 0
			} });
		}
		watch(selectedId, loadDetail);
		function currentFormFilters() {
			return snapshotGameAccountFilters({
				query: search.value,
				currency: currency.value,
				page: 1,
				pageSize: pageSize.value,
				gameId: gameId.value,
				minPrice: minPrice.value,
				maxPrice: maxPrice.value,
				rank: rank.value,
				minLevel: minLevel.value,
				maxLevel: maxLevel.value,
				minSkinCount: minSkinCount.value,
				maxSkinCount: maxSkinCount.value
			});
		}
		function loadCatalogGames() {
			const request = catalogGate.begin();
			return api("market/catalog").then((catalog) => {
				const available = catalog.games.filter((game) => game.source === "live");
				if (catalogGate.isLatest(request)) catalogGames.value = available;
				return available;
			}).catch(() => games.value);
		}
		async function loadListings(requestFilters = snapshotGameAccountFilters(submittedFilters.value)) {
			const querySnapshot = snapshotGameAccountFilters(requestFilters);
			retryFilters.value = snapshotGameAccountFilters(querySnapshot);
			const requestId = requestGate.begin();
			loading.value = true;
			error.value = "";
			try {
				const suffix = buildGameAccountListingsQuery(querySnapshot);
				const catalog = listingsSupplyGames.value ? void 0 : loadCatalogGames();
				const result = await api(`market/game-accounts/listings${suffix}`);
				const filterGames = result.available_games ?? await catalog;
				if (!requestGate.isLatest(requestId)) return;
				listingsSupplyGames.value = result.available_games !== void 0;
				if (filterGames) games.value = filterGames;
				listings.value = result.items.filter((item) => item.is_sample || item.seller_contact_kind === "line" || item.seller_contact_kind === "facebook");
				total.value = result.total;
				page.value = result.page;
				pageSize.value = result.page_size;
				availableCurrencies.value = normalizeAvailableCurrencies(result.available_currencies);
			} catch {
				if (!requestGate.isLatest(requestId)) return;
				error.value = t("common.loadError");
				listings.value = [];
				total.value = 0;
			} finally {
				if (requestGate.isLatest(requestId)) loading.value = false;
			}
		}
		function applyFilters() {
			const snapshot = currentFormFilters();
			submittedFilters.value = snapshotGameAccountFilters(snapshot);
			loadListings(snapshot);
		}
		function updateGameRailControls() {
			const rail = gameRail.value;
			const position = Math.abs(rail?.scrollLeft ?? 0);
			railCanGoBack.value = position > 1;
			railCanGoForward.value = !!rail && position < rail.scrollWidth - rail.clientWidth - 1;
		}
		useResizeObserver(gameRail, updateGameRailControls);
		watch(railGames, (games) => {
			if (!games.some((game) => String(game.id) === railFocusId.value)) railFocusId.value = "";
			updateGameRailControls();
		}, { flush: "post" });
		watch(() => submittedFilters.value.gameId, (id) => {
			if (!gameRail.value?.contains(document.activeElement)) railFocusId.value = games.value.some((game) => String(game.id) === id) ? id : "";
		});
		function resetFilters() {
			search.value = "";
			gameId.value = "";
			currency.value = "";
			minPrice.value = "";
			maxPrice.value = "";
			rank.value = "";
			minLevel.value = "";
			maxLevel.value = "";
			minSkinCount.value = "";
			maxSkinCount.value = "";
			const defaults = defaultGameAccountFilters();
			submittedFilters.value = snapshotGameAccountFilters(defaults);
			loadListings(defaults);
		}
		function applyMobileFilters() {
			applyFilters();
			mobileFiltersOpen.value = false;
		}
		function updateViewport() {
			smallViewport.value = viewportQuery?.matches ?? false;
			if (!smallViewport.value) mobileFiltersOpen.value = false;
		}
		onMounted(() => {
			viewportQuery = window.matchMedia("(max-width: 620px)");
			updateViewport();
			viewportQuery.addEventListener("change", updateViewport);
			loadListings(submittedFilters.value);
			if (selectedId.value) loadDetail();
		});
		onUnmounted(() => viewportQuery?.removeEventListener("change", updateViewport));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "game-accounts-page",
				"aria-labelledby": "game-accounts-title"
			}, _attrs))} data-v-fa7336b6><header class="game-accounts-hero" data-v-fa7336b6><h1 id="game-accounts-title" data-v-fa7336b6>${ssrInterpolate(unref(t)("common.gameAccountsTitle"))}</h1><ul data-v-fa7336b6><!--[-->`);
			ssrRenderList(heroFeatures.value, (feature) => {
				_push(`<li data-v-fa7336b6>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(feature.icon), {
					size: 15,
					"aria-hidden": "true"
				}, null), _parent);
				_push(`${ssrInterpolate(feature.label)}</li>`);
			});
			_push(`<!--]--></ul></header>`);
			if (games.value.length || loading.value) {
				_push(`<section class="game-accounts-gallery" aria-labelledby="game-accounts-gallery-title"${ssrRenderAttr("aria-busy", loading.value && !games.value.length)} data-v-fa7336b6><div class="game-accounts-gallery-heading" data-v-fa7336b6><h2 id="game-accounts-gallery-title" data-v-fa7336b6>${ssrInterpolate(unref(t)("common.cta"))}</h2>`);
				if (railCanGoBack.value || railCanGoForward.value) {
					_push(`<div class="game-accounts-gallery-actions" data-v-fa7336b6><button type="button"${ssrRenderAttr("aria-label", unref(t)("customer.previous"))}${ssrRenderAttr("aria-disabled", !railCanGoBack.value)} aria-controls="game-accounts-game-options" data-v-fa7336b6>`);
					_push(ssrRenderComponent(unref(ChevronLeft), {
						size: 19,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button><button type="button"${ssrRenderAttr("aria-label", unref(t)("customer.next"))}${ssrRenderAttr("aria-disabled", !railCanGoForward.value)} aria-controls="game-accounts-game-options" data-v-fa7336b6>`);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 19,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button></div>`);
				} else _push(`<!---->`);
				_push(`</div><ul id="game-accounts-game-options" class="game-accounts-game-options" role="toolbar" aria-labelledby="game-accounts-gallery-title" data-v-fa7336b6><li role="none" data-v-fa7336b6><button class="game-accounts-game-option" type="button"${ssrIncludeBooleanAttr(!games.value.length) ? " disabled" : ""}${ssrRenderAttr("tabindex", railFocusId.value === "" ? 0 : -1)}${ssrRenderAttr("aria-pressed", submittedFilters.value.gameId === "")} aria-controls="game-accounts-listings" data-v-fa7336b6><span class="game-accounts-game-name" data-v-fa7336b6>${ssrInterpolate(unref(t)("common.all"))}</span></button></li><!--[-->`);
				ssrRenderList(railGames.value, (game) => {
					_push(`<li role="none" data-v-fa7336b6><button class="game-accounts-game-option" type="button"${ssrRenderAttr("tabindex", railFocusId.value === String(game.id) ? 0 : -1)}${ssrRenderAttr("aria-pressed", submittedFilters.value.gameId === String(game.id))}${ssrRenderAttr("title", game.name)} aria-controls="game-accounts-listings" data-v-fa7336b6>`);
					_push(ssrRenderComponent(OfficialGameLogo_default, {
						class: "account-filter-art",
						logo: game.logo,
						name: game.name,
						decorative: "",
						onUnavailable: rememberBrokenImage
					}, null, _parent));
					_push(`<bdi class="game-accounts-game-name" data-v-fa7336b6>${ssrInterpolate(game.name)}</bdi></button></li>`);
				});
				_push(`<!--]-->`);
				if (loading.value && !games.value.length) {
					_push(`<!--[-->`);
					ssrRenderList(unref(classifiedGameIdByCode).size, (placeholder) => {
						_push(`<li class="game-accounts-option-placeholder" aria-hidden="true" data-v-fa7336b6></li>`);
					});
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				_push(`</ul></section>`);
			} else _push(`<!---->`);
			_push(`<div class="game-accounts-market" data-v-fa7336b6>`);
			if (!smallViewport.value) {
				_push(`<aside class="game-accounts-filter-sidebar"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))} data-v-fa7336b6>`);
				_push(ssrRenderComponent(GameAccountFilterFields_default, {
					search: search.value,
					"onUpdate:search": ($event) => search.value = $event,
					"game-id": gameId.value,
					"onUpdate:gameId": ($event) => gameId.value = $event,
					rank: rank.value,
					"onUpdate:rank": ($event) => rank.value = $event,
					currency: currency.value,
					"onUpdate:currency": ($event) => currency.value = $event,
					"min-price": minPrice.value,
					"onUpdate:minPrice": ($event) => minPrice.value = $event,
					"max-price": maxPrice.value,
					"onUpdate:maxPrice": ($event) => maxPrice.value = $event,
					"min-level": minLevel.value,
					"onUpdate:minLevel": ($event) => minLevel.value = $event,
					"max-level": maxLevel.value,
					"onUpdate:maxLevel": ($event) => maxLevel.value = $event,
					"min-skin-count": minSkinCount.value,
					"onUpdate:minSkinCount": ($event) => minSkinCount.value = $event,
					"max-skin-count": maxSkinCount.value,
					"onUpdate:maxSkinCount": ($event) => maxSkinCount.value = $event,
					games: games.value,
					currencies: availableCurrencies.value,
					onApply: applyFilters,
					onReset: resetFilters
				}, null, _parent));
				_push(`</aside>`);
			} else _push(`<!---->`);
			if (smallViewport.value !== false) {
				_push(`<div class="game-accounts-mobile-controls" data-v-fa7336b6><div class="game-accounts-search-row" data-v-fa7336b6><form class="game-accounts-quick-search"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))} data-v-fa7336b6><input${ssrRenderAttr("value", search.value)} type="search" maxlength="120"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))}${ssrRenderAttr("placeholder", unref(t)("common.gameAccountSearch"))} autocomplete="off" data-v-fa7336b6><button type="submit"${ssrRenderAttr("aria-label", unref(t)("common.search"))} data-v-fa7336b6>`);
				_push(ssrRenderComponent(unref(Search), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></form>`);
				_push(ssrRenderComponent(unref(Dialog_default), {
					open: mobileFiltersOpen.value,
					"onUpdate:open": ($event) => mobileFiltersOpen.value = $event,
					modal: true
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(DialogTrigger_default), { "as-child": "" }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`<button class="game-accounts-mobile-filter-trigger" type="button" aria-haspopup="dialog" aria-controls="mobile-game-account-filters"${ssrRenderAttr("aria-expanded", mobileFiltersOpen.value)} data-v-fa7336b6${_scopeId}>`);
										_push(ssrRenderComponent(unref(SlidersHorizontal), {
											size: 18,
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
										_push(`<span data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountApplyFilters"))}</span></button>`);
									} else return [createVNode("button", {
										class: "game-accounts-mobile-filter-trigger",
										type: "button",
										"aria-haspopup": "dialog",
										"aria-controls": "mobile-game-account-filters",
										"aria-expanded": mobileFiltersOpen.value
									}, [createVNode(unref(SlidersHorizontal), {
										size: 18,
										"aria-hidden": "true"
									}), createVNode("span", null, toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)], 8, ["aria-expanded"])];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(ssrRenderComponent(unref(DialogContent_default), {
								id: "mobile-game-account-filters",
								class: "game-accounts-mobile-sheet",
								"aria-modal": "true"
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(ssrRenderComponent(unref(DialogHeader_default), null, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) {
													_push(ssrRenderComponent(unref(DialogTitle_default), null, {
														default: withCtx((_, _push, _parent, _scopeId) => {
															if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountApplyFilters"))}`);
															else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)];
														}),
														_: 1
													}, _parent, _scopeId));
													_push(ssrRenderComponent(unref(DialogDescription_default), null, {
														default: withCtx((_, _push, _parent, _scopeId) => {
															if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountSearch"))}`);
															else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountSearch")), 1)];
														}),
														_: 1
													}, _parent, _scopeId));
												} else return [createVNode(unref(DialogTitle_default), null, {
													default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)]),
													_: 1
												}), createVNode(unref(DialogDescription_default), null, {
													default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountSearch")), 1)]),
													_: 1
												})];
											}),
											_: 1
										}, _parent, _scopeId));
										_push(ssrRenderComponent(GameAccountFilterFields_default, {
											search: search.value,
											"onUpdate:search": ($event) => search.value = $event,
											"game-id": gameId.value,
											"onUpdate:gameId": ($event) => gameId.value = $event,
											rank: rank.value,
											"onUpdate:rank": ($event) => rank.value = $event,
											currency: currency.value,
											"onUpdate:currency": ($event) => currency.value = $event,
											"min-price": minPrice.value,
											"onUpdate:minPrice": ($event) => minPrice.value = $event,
											"max-price": maxPrice.value,
											"onUpdate:maxPrice": ($event) => maxPrice.value = $event,
											"min-level": minLevel.value,
											"onUpdate:minLevel": ($event) => minLevel.value = $event,
											"max-level": maxLevel.value,
											"onUpdate:maxLevel": ($event) => maxLevel.value = $event,
											"min-skin-count": minSkinCount.value,
											"onUpdate:minSkinCount": ($event) => minSkinCount.value = $event,
											"max-skin-count": maxSkinCount.value,
											"onUpdate:maxSkinCount": ($event) => maxSkinCount.value = $event,
											games: games.value,
											currencies: availableCurrencies.value,
											onApply: applyMobileFilters,
											onReset: resetFilters
										}, null, _parent, _scopeId));
									} else return [createVNode(unref(DialogHeader_default), null, {
										default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountSearch")), 1)]),
											_: 1
										})]),
										_: 1
									}), createVNode(GameAccountFilterFields_default, {
										search: search.value,
										"onUpdate:search": ($event) => search.value = $event,
										"game-id": gameId.value,
										"onUpdate:gameId": ($event) => gameId.value = $event,
										rank: rank.value,
										"onUpdate:rank": ($event) => rank.value = $event,
										currency: currency.value,
										"onUpdate:currency": ($event) => currency.value = $event,
										"min-price": minPrice.value,
										"onUpdate:minPrice": ($event) => minPrice.value = $event,
										"max-price": maxPrice.value,
										"onUpdate:maxPrice": ($event) => maxPrice.value = $event,
										"min-level": minLevel.value,
										"onUpdate:minLevel": ($event) => minLevel.value = $event,
										"max-level": maxLevel.value,
										"onUpdate:maxLevel": ($event) => maxLevel.value = $event,
										"min-skin-count": minSkinCount.value,
										"onUpdate:minSkinCount": ($event) => minSkinCount.value = $event,
										"max-skin-count": maxSkinCount.value,
										"onUpdate:maxSkinCount": ($event) => maxSkinCount.value = $event,
										games: games.value,
										currencies: availableCurrencies.value,
										onApply: applyMobileFilters,
										onReset: resetFilters
									}, null, 8, [
										"search",
										"onUpdate:search",
										"game-id",
										"onUpdate:gameId",
										"rank",
										"onUpdate:rank",
										"currency",
										"onUpdate:currency",
										"min-price",
										"onUpdate:minPrice",
										"max-price",
										"onUpdate:maxPrice",
										"min-level",
										"onUpdate:minLevel",
										"max-level",
										"onUpdate:maxLevel",
										"min-skin-count",
										"onUpdate:minSkinCount",
										"max-skin-count",
										"onUpdate:maxSkinCount",
										"games",
										"currencies"
									])];
								}),
								_: 1
							}, _parent, _scopeId));
						} else return [createVNode(unref(DialogTrigger_default), { "as-child": "" }, {
							default: withCtx(() => [createVNode("button", {
								class: "game-accounts-mobile-filter-trigger",
								type: "button",
								"aria-haspopup": "dialog",
								"aria-controls": "mobile-game-account-filters",
								"aria-expanded": mobileFiltersOpen.value
							}, [createVNode(unref(SlidersHorizontal), {
								size: 18,
								"aria-hidden": "true"
							}), createVNode("span", null, toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)], 8, ["aria-expanded"])]),
							_: 1
						}), createVNode(unref(DialogContent_default), {
							id: "mobile-game-account-filters",
							class: "game-accounts-mobile-sheet",
							"aria-modal": "true"
						}, {
							default: withCtx(() => [createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountSearch")), 1)]),
									_: 1
								})]),
								_: 1
							}), createVNode(GameAccountFilterFields_default, {
								search: search.value,
								"onUpdate:search": ($event) => search.value = $event,
								"game-id": gameId.value,
								"onUpdate:gameId": ($event) => gameId.value = $event,
								rank: rank.value,
								"onUpdate:rank": ($event) => rank.value = $event,
								currency: currency.value,
								"onUpdate:currency": ($event) => currency.value = $event,
								"min-price": minPrice.value,
								"onUpdate:minPrice": ($event) => minPrice.value = $event,
								"max-price": maxPrice.value,
								"onUpdate:maxPrice": ($event) => maxPrice.value = $event,
								"min-level": minLevel.value,
								"onUpdate:minLevel": ($event) => minLevel.value = $event,
								"max-level": maxLevel.value,
								"onUpdate:maxLevel": ($event) => maxLevel.value = $event,
								"min-skin-count": minSkinCount.value,
								"onUpdate:minSkinCount": ($event) => minSkinCount.value = $event,
								"max-skin-count": maxSkinCount.value,
								"onUpdate:maxSkinCount": ($event) => maxSkinCount.value = $event,
								games: games.value,
								currencies: availableCurrencies.value,
								onApply: applyMobileFilters,
								onReset: resetFilters
							}, null, 8, [
								"search",
								"onUpdate:search",
								"game-id",
								"onUpdate:gameId",
								"rank",
								"onUpdate:rank",
								"currency",
								"onUpdate:currency",
								"min-price",
								"onUpdate:minPrice",
								"max-price",
								"onUpdate:maxPrice",
								"min-level",
								"onUpdate:minLevel",
								"max-level",
								"onUpdate:maxLevel",
								"min-skin-count",
								"onUpdate:minSkinCount",
								"max-skin-count",
								"onUpdate:maxSkinCount",
								"games",
								"currencies"
							])]),
							_: 1
						})];
					}),
					_: 1
				}, _parent));
				_push(`</div></div>`);
			} else _push(`<!---->`);
			_push(ssrRenderComponent(unref(DefineListing), null, {
				default: withCtx(({ item, expanded, logo }, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(OfficialGameLogo_default, {
							class: "game-account-logo",
							logo,
							name: item.game_name,
							onUnavailable: rememberBrokenImage
						}, null, _parent, _scopeId));
						_push(`<div class="game-account-body" data-v-fa7336b6${_scopeId}>`);
						if (item.is_sample && !expanded) _push(`<span class="game-account-sample-label" data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(locale) === "th" ? "ประกาศตัวอย่าง" : unref(sampleLabel)(unref(locale)))}</span>`);
						else _push(`<!---->`);
						if (!expanded) _push(`<h3 data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.title)}</h3>`);
						else _push(`<!---->`);
						_push(`<p class="game-account-game" data-v-fa7336b6${_scopeId}><bdi data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.game_name)}</bdi>`);
						if (!item.is_sample) _push(`<span data-v-fa7336b6${_scopeId}>· #${ssrInterpolate(item.id)}</span>`);
						else _push(`<!---->`);
						_push(`</p>`);
						if (expanded && !item.is_sample && publishedDate.value) _push(`<time${ssrRenderAttr("datetime", item.published_at || void 0)} data-v-fa7336b6${_scopeId}>${ssrInterpolate(publishedDate.value)}</time>`);
						else _push(`<!---->`);
						if (expanded && logo?.owner_name) _push(`<small class="game-account-logo-credit" data-v-fa7336b6${_scopeId}>${ssrInterpolate(logo.owner_name)}</small>`);
						else _push(`<!---->`);
						if (expanded) _push(`<p class="game-account-full-description" data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.description)}</p>`);
						else _push(`<!---->`);
						if (expanded && safeImageUrl(item)) _push(`<figure class="game-account-art game-account-art--listing" data-v-fa7336b6${_scopeId}><img${ssrRenderAttr("src", safeImageUrl(item))}${ssrRenderAttr("alt", item.image_alt || "")} loading="lazy" referrerpolicy="no-referrer" data-v-fa7336b6${_scopeId}><figcaption data-v-fa7336b6${_scopeId}>${ssrInterpolate(labels.value.sellerPhoto)}</figcaption></figure>`);
						else _push(`<!---->`);
						_push(`<dl class="game-account-stats" data-v-fa7336b6${_scopeId}><div data-v-fa7336b6${_scopeId}>`);
						_push(ssrRenderComponent(unref(Crown), {
							size: 14,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<dt data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))}</dt><dd data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.rank)}</dd></div><div data-v-fa7336b6${_scopeId}>`);
						_push(ssrRenderComponent(unref(Star), {
							size: 14,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<dt data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountLevel"))}</dt><dd data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.level)}</dd></div><div data-v-fa7336b6${_scopeId}>`);
						_push(ssrRenderComponent(unref(Shirt), {
							size: 14,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<dt data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountSkinCount"))}</dt><dd data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.skin_count)}</dd></div></dl><div class="game-account-footer" data-v-fa7336b6${_scopeId}><strong data-v-fa7336b6${_scopeId}>${ssrInterpolate(price(item))}</strong>`);
						if (!expanded) _push(ssrRenderComponent(unref(RouterLink), {
							class: "game-account-details",
							to: { query: { listing: String(item.id) } },
							"aria-haspopup": "dialog"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(t)("common.details"))}<span class="sr-only" data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.title)}</span>`);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 16,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [
									createTextVNode(toDisplayString(unref(t)("common.details")), 1),
									createVNode("span", { class: "sr-only" }, toDisplayString(item.title), 1),
									createVNode(unref(ArrowRight), {
										size: 16,
										"aria-hidden": "true"
									})
								];
							}),
							_: 2
						}, _parent, _scopeId));
						else _push(`<!---->`);
						if (validContactUrl(item)) {
							_push(`<a class="game-account-contact"${ssrRenderAttr("href", validContactUrl(item))}${ssrRenderAttr("data-channel", item.seller_contact_kind)} target="_blank" rel="noopener noreferrer" data-v-fa7336b6${_scopeId}>`);
							_push(ssrRenderComponent(unref(MessageCircle), {
								size: 18,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`<span data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountContactSeller"))} · <bdi data-v-fa7336b6${_scopeId}>${ssrInterpolate(item.seller_contact_kind === "line" ? "LINE" : "Facebook")}</bdi></span></a>`);
						} else if (!item.is_sample) _push(`<span class="game-account-contact-unavailable" data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountContactUnavailable"))}</span>`);
						else _push(`<!---->`);
						_push(`</div></div>`);
					} else return [createVNode(OfficialGameLogo_default, {
						class: "game-account-logo",
						logo,
						name: item.game_name,
						onUnavailable: rememberBrokenImage
					}, null, 8, ["logo", "name"]), createVNode("div", { class: "game-account-body" }, [
						item.is_sample && !expanded ? (openBlock(), createBlock("span", {
							key: 0,
							class: "game-account-sample-label"
						}, toDisplayString(unref(locale) === "th" ? "ประกาศตัวอย่าง" : unref(sampleLabel)(unref(locale))), 1)) : createCommentVNode("", true),
						!expanded ? (openBlock(), createBlock("h3", { key: 1 }, toDisplayString(item.title), 1)) : createCommentVNode("", true),
						createVNode("p", { class: "game-account-game" }, [createVNode("bdi", null, toDisplayString(item.game_name), 1), !item.is_sample ? (openBlock(), createBlock("span", { key: 0 }, "· #" + toDisplayString(item.id), 1)) : createCommentVNode("", true)]),
						expanded && !item.is_sample && publishedDate.value ? (openBlock(), createBlock("time", {
							key: 2,
							datetime: item.published_at || void 0
						}, toDisplayString(publishedDate.value), 9, ["datetime"])) : createCommentVNode("", true),
						expanded && logo?.owner_name ? (openBlock(), createBlock("small", {
							key: 3,
							class: "game-account-logo-credit"
						}, toDisplayString(logo.owner_name), 1)) : createCommentVNode("", true),
						expanded ? (openBlock(), createBlock("p", {
							key: 4,
							class: "game-account-full-description"
						}, toDisplayString(item.description), 1)) : createCommentVNode("", true),
						expanded && safeImageUrl(item) ? (openBlock(), createBlock("figure", {
							key: 5,
							class: "game-account-art game-account-art--listing"
						}, [createVNode("img", {
							src: safeImageUrl(item),
							alt: item.image_alt || "",
							loading: "lazy",
							referrerpolicy: "no-referrer",
							onError: ($event) => hideBrokenImage(item)
						}, null, 40, [
							"src",
							"alt",
							"onError"
						]), createVNode("figcaption", null, toDisplayString(labels.value.sellerPhoto), 1)])) : createCommentVNode("", true),
						createVNode("dl", { class: "game-account-stats" }, [
							createVNode("div", null, [
								createVNode(unref(Crown), {
									size: 14,
									"aria-hidden": "true"
								}),
								createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountRankFilter")), 1),
								createVNode("dd", null, toDisplayString(item.rank), 1)
							]),
							createVNode("div", null, [
								createVNode(unref(Star), {
									size: 14,
									"aria-hidden": "true"
								}),
								createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountLevel")), 1),
								createVNode("dd", null, toDisplayString(item.level), 1)
							]),
							createVNode("div", null, [
								createVNode(unref(Shirt), {
									size: 14,
									"aria-hidden": "true"
								}),
								createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountSkinCount")), 1),
								createVNode("dd", null, toDisplayString(item.skin_count), 1)
							])
						]),
						createVNode("div", { class: "game-account-footer" }, [
							createVNode("strong", null, toDisplayString(price(item)), 1),
							!expanded ? (openBlock(), createBlock(unref(RouterLink), {
								key: 0,
								class: "game-account-details",
								to: { query: { listing: String(item.id) } },
								"aria-haspopup": "dialog"
							}, {
								default: withCtx(() => [
									createTextVNode(toDisplayString(unref(t)("common.details")), 1),
									createVNode("span", { class: "sr-only" }, toDisplayString(item.title), 1),
									createVNode(unref(ArrowRight), {
										size: 16,
										"aria-hidden": "true"
									})
								]),
								_: 2
							}, 1032, ["to"])) : createCommentVNode("", true),
							validContactUrl(item) ? (openBlock(), createBlock("a", {
								key: 1,
								class: "game-account-contact",
								href: validContactUrl(item),
								"data-channel": item.seller_contact_kind,
								target: "_blank",
								rel: "noopener noreferrer"
							}, [createVNode(unref(MessageCircle), {
								size: 18,
								"aria-hidden": "true"
							}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("common.gameAccountContactSeller")) + " · ", 1), createVNode("bdi", null, toDisplayString(item.seller_contact_kind === "line" ? "LINE" : "Facebook"), 1)])], 8, ["href", "data-channel"])) : !item.is_sample ? (openBlock(), createBlock("span", {
								key: 2,
								class: "game-account-contact-unavailable"
							}, toDisplayString(unref(t)("common.gameAccountContactUnavailable")), 1)) : createCommentVNode("", true)
						])
					])];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(unref(Dialog_default), {
				open: selectedId.value !== void 0,
				"onUpdate:open": closeDetail
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(DialogContent_default), { class: "game-account-detail" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(unref(DialogHeader_default), null, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) {
											_push(ssrRenderComponent(unref(DialogTitle_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(detail.value?.title || unref(t)("common.details"))}`);
													else return [createTextVNode(toDisplayString(detail.value?.title || unref(t)("common.details")), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
											_push(ssrRenderComponent(unref(DialogDescription_default), { class: { "game-account-sample-description": detail.value?.is_sample } }, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) {
														_push(`${ssrInterpolate(detail.value?.is_sample ? unref(sampleLabel)(unref(locale)) : unref(t)("common.gameAccountContactOnlyNotice"))} `);
														if (detail.value?.is_sample && unref(locale) === "th") _push(`<span data-v-fa7336b6${_scopeId}> · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย</span>`);
														else _push(`<!---->`);
														if (detail.value?.is_sample && unref(locale) === "en") _push(`<span data-v-fa7336b6${_scopeId}> · Sample listing. Game artwork does not verify the account.</span>`);
														else _push(`<!---->`);
													} else return [
														createTextVNode(toDisplayString(detail.value?.is_sample ? unref(sampleLabel)(unref(locale)) : unref(t)("common.gameAccountContactOnlyNotice")) + " ", 1),
														detail.value?.is_sample && unref(locale) === "th" ? (openBlock(), createBlock("span", { key: 0 }, " · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย")) : createCommentVNode("", true),
														detail.value?.is_sample && unref(locale) === "en" ? (openBlock(), createBlock("span", { key: 1 }, " · Sample listing. Game artwork does not verify the account.")) : createCommentVNode("", true)
													];
												}),
												_: 1
											}, _parent, _scopeId));
										} else return [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(detail.value?.title || unref(t)("common.details")), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), { class: { "game-account-sample-description": detail.value?.is_sample } }, {
											default: withCtx(() => [
												createTextVNode(toDisplayString(detail.value?.is_sample ? unref(sampleLabel)(unref(locale)) : unref(t)("common.gameAccountContactOnlyNotice")) + " ", 1),
												detail.value?.is_sample && unref(locale) === "th" ? (openBlock(), createBlock("span", { key: 0 }, " · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย")) : createCommentVNode("", true),
												detail.value?.is_sample && unref(locale) === "en" ? (openBlock(), createBlock("span", { key: 1 }, " · Sample listing. Game artwork does not verify the account.")) : createCommentVNode("", true)
											]),
											_: 1
										}, 8, ["class"])];
									}),
									_: 1
								}, _parent, _scopeId));
								if (detail.value) _push(ssrRenderComponent(unref(ListingContent), {
									item: detail.value,
									expanded: true,
									logo: listingLogo(detail.value)
								}, null, _parent, _scopeId));
								else if (detailFailed.value) _push(`<p class="game-accounts-error" role="alert" data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("common.loadError"))} <button type="button" data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("ui.retry"))}</button></p>`);
								else _push(`<p role="status" data-v-fa7336b6${_scopeId}>${ssrInterpolate(unref(t)("ui.loadingGames"))}</p>`);
							} else return [createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(detail.value?.title || unref(t)("common.details")), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), { class: { "game-account-sample-description": detail.value?.is_sample } }, {
									default: withCtx(() => [
										createTextVNode(toDisplayString(detail.value?.is_sample ? unref(sampleLabel)(unref(locale)) : unref(t)("common.gameAccountContactOnlyNotice")) + " ", 1),
										detail.value?.is_sample && unref(locale) === "th" ? (openBlock(), createBlock("span", { key: 0 }, " · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย")) : createCommentVNode("", true),
										detail.value?.is_sample && unref(locale) === "en" ? (openBlock(), createBlock("span", { key: 1 }, " · Sample listing. Game artwork does not verify the account.")) : createCommentVNode("", true)
									]),
									_: 1
								}, 8, ["class"])]),
								_: 1
							}), detail.value ? (openBlock(), createBlock(unref(ListingContent), {
								key: 0,
								item: detail.value,
								expanded: true,
								logo: listingLogo(detail.value)
							}, null, 8, ["item", "logo"])) : detailFailed.value ? (openBlock(), createBlock("p", {
								key: 1,
								class: "game-accounts-error",
								role: "alert"
							}, [createTextVNode(toDisplayString(unref(t)("common.loadError")) + " ", 1), createVNode("button", {
								type: "button",
								onClick: loadDetail
							}, toDisplayString(unref(t)("ui.retry")), 1)])) : (openBlock(), createBlock("p", {
								key: 2,
								role: "status"
							}, toDisplayString(unref(t)("ui.loadingGames")), 1))];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(unref(DialogContent_default), { class: "game-account-detail" }, {
						default: withCtx(() => [createVNode(unref(DialogHeader_default), null, {
							default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
								default: withCtx(() => [createTextVNode(toDisplayString(detail.value?.title || unref(t)("common.details")), 1)]),
								_: 1
							}), createVNode(unref(DialogDescription_default), { class: { "game-account-sample-description": detail.value?.is_sample } }, {
								default: withCtx(() => [
									createTextVNode(toDisplayString(detail.value?.is_sample ? unref(sampleLabel)(unref(locale)) : unref(t)("common.gameAccountContactOnlyNotice")) + " ", 1),
									detail.value?.is_sample && unref(locale) === "th" ? (openBlock(), createBlock("span", { key: 0 }, " · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย")) : createCommentVNode("", true),
									detail.value?.is_sample && unref(locale) === "en" ? (openBlock(), createBlock("span", { key: 1 }, " · Sample listing. Game artwork does not verify the account.")) : createCommentVNode("", true)
								]),
								_: 1
							}, 8, ["class"])]),
							_: 1
						}), detail.value ? (openBlock(), createBlock(unref(ListingContent), {
							key: 0,
							item: detail.value,
							expanded: true,
							logo: listingLogo(detail.value)
						}, null, 8, ["item", "logo"])) : detailFailed.value ? (openBlock(), createBlock("p", {
							key: 1,
							class: "game-accounts-error",
							role: "alert"
						}, [createTextVNode(toDisplayString(unref(t)("common.loadError")) + " ", 1), createVNode("button", {
							type: "button",
							onClick: loadDetail
						}, toDisplayString(unref(t)("ui.retry")), 1)])) : (openBlock(), createBlock("p", {
							key: 2,
							role: "status"
						}, toDisplayString(unref(t)("ui.loadingGames")), 1))]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(`<section id="game-accounts-listings" class="game-accounts-listings" aria-labelledby="game-accounts-listings-title"${ssrRenderAttr("aria-busy", loading.value)} data-v-fa7336b6><div class="game-accounts-safety" data-v-fa7336b6><span aria-hidden="true" data-v-fa7336b6>`);
			_push(ssrRenderComponent(unref(ShieldCheck), { size: 25 }, null, _parent));
			_push(`</span><p data-v-fa7336b6>${ssrInterpolate(unref(t)("common.gameAccountContactOnlyNotice"))}</p></div><div class="game-accounts-results-heading" data-v-fa7336b6><h2 id="game-accounts-listings-title" class="game-accounts-listings-title" data-v-fa7336b6>`);
			if (filtersActive.value) _push(ssrRenderComponent(unref(Search), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			else _push(ssrRenderComponent(unref(Flame), {
				class: "game-accounts-latest",
				size: 22,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(filtersActive.value ? unref(t)("ui.searchResults") : unref(locale) === "th" ? "ประกาศล่าสุด" : unref(t)("affiliateMarketplace.filters.latest"))}</h2>`);
			if (filtersActive.value && smallViewport.value) {
				_push(`<button class="game-accounts-clear" type="button" data-v-fa7336b6>`);
				_push(ssrRenderComponent(unref(RotateCcw), {
					size: 15,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(t)("common.gameAccountResetFilters"))}</button>`);
			} else _push(`<!---->`);
			_push(`</div>`);
			if (error.value) _push(`<p class="game-accounts-error" role="alert" data-v-fa7336b6>${ssrInterpolate(error.value)} <button type="button" data-v-fa7336b6>${ssrInterpolate(unref(t)("ui.retry"))}</button></p>`);
			else if (loading.value && !listings.value.length) {
				_push(`<div class="game-accounts-results" role="status" data-v-fa7336b6><span class="sr-only" data-v-fa7336b6>${ssrInterpolate(unref(t)("ui.loadingGames"))}</span><!--[-->`);
				ssrRenderList(6, (placeholder) => {
					_push(`<div class="game-account-card game-account-card--placeholder" aria-hidden="true" data-v-fa7336b6><div class="game-account-art" data-v-fa7336b6></div><div class="game-account-body" data-v-fa7336b6></div></div>`);
				});
				_push(`<!--]--></div>`);
			} else if (listings.value.length) {
				_push(`<div class="game-accounts-results" aria-live="polite" data-v-fa7336b6><!--[-->`);
				ssrRenderList(listings.value, (item) => {
					_push(`<article class="game-account-card" data-v-fa7336b6>`);
					_push(ssrRenderComponent(unref(ListingContent), {
						item,
						expanded: false,
						logo: listingLogo(item)
					}, null, _parent));
					_push(`</article>`);
				});
				_push(`<!--]--></div>`);
			} else {
				_push(`<div class="game-accounts-empty" role="status" data-v-fa7336b6><span class="game-accounts-icon" data-v-fa7336b6>`);
				_push(ssrRenderComponent(unref(CircleAlert), {
					size: 23,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</span>`);
				if (filtersActive.value) _push(`<p data-v-fa7336b6>${ssrInterpolate(unref(t)("ui.noResults"))}</p>`);
				else _push(`<p data-v-fa7336b6>${ssrInterpolate(unref(t)("common.gameAccountsUnavailable"))}</p>`);
				_push(ssrRenderComponent(_component_LocaleLink, {
					class: "game-accounts-home",
					to: "/"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(t)("common.backHome"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), { size: 16 }, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(t)("common.backHome")) + " ", 1), createVNode(unref(ArrowRight), { size: 16 })];
					}),
					_: 1
				}, _parent));
				_push(`</div>`);
			}
			if (total.value > pageSize.value) {
				_push(`<nav class="game-accounts-pagination"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPagination"))} data-v-fa7336b6><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value <= 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPreviousPage"))} data-v-fa7336b6>`);
				_push(ssrRenderComponent(unref(ArrowRight), {
					class: "previous-page-icon",
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button><span aria-live="polite" data-v-fa7336b6>${ssrInterpolate(page.value)} / ${ssrInterpolate(pageCount.value)}</span><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value >= pageCount.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(t)("common.gameAccountNextPage"))} data-v-fa7336b6>`);
				_push(ssrRenderComponent(unref(ArrowRight), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></nav>`);
			} else _push(`<!---->`);
			_push(`</section></div></section>`);
		};
	}
});
// src/pages/PublishedGameAccounts.vue
var _sfc_setup = PublishedGameAccounts_vue_vue_type_script_setup_true_lang_default.setup;
PublishedGameAccounts_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/PublishedGameAccounts.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PublishedGameAccounts_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PublishedGameAccounts_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-fa7336b6"]]);
export { PublishedGameAccounts_default as default };
