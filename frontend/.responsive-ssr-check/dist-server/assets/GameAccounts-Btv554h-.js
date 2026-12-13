import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeModels, mergeProps, onMounted, onUnmounted, openBlock, ref, resolveComponent, toDisplayString, unref, useModel, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { createReusableTemplate } from "@vueuse/core";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ArrowRight, CircleAlert, Gamepad2, RotateCw, Search, ShieldCheck, SlidersHorizontal } from "lucide-vue-next";
import { F as useI18n, O as api, f as sampleLabel, l as MediaCover_default, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { t as MarketHero_default } from "./MarketHero-CZkPdG3n.js";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default, t as DialogTrigger_default } from "./dialog-SoxxD3pG.js";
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
// src/services/game-accounts.ts
function snapshotGameAccountFilters(filters) {
	return { ...filters };
}
function normalizeAvailableCurrencies(currencies) {
	return [...new Set(currencies.filter((code) => /^[A-Z]{3}$/.test(code)))].sort();
}
var LatestRequestGate = class {
	latest = 0;
	begin() {
		this.latest += 1;
		return this.latest;
	}
	isLatest(requestId) {
		return requestId === this.latest;
	}
};
var CONTACT_HOSTS = {
	line: ["line.me", "lin.ee"],
	facebook: ["facebook.com", "www.facebook.com"]
};
var IMAGE_HOSTS = /* @__PURE__ */ new Set([
	"24term.in.th",
	"cdn.24term.in.th",
	"cmsassets.rgpub.io",
	"images.blz-contentstack.com",
	"bnetcmsus-a.akamaihd.net"
]);
function parseHttpsUrl(value) {
	try {
		const url = new URL(value);
		if (url.protocol !== "https:" || url.port && url.port !== "443" || url.username || url.password) return;
		return url;
	} catch {
		return;
	}
}
function validateSellerContactUrl(value, kind) {
	const url = parseHttpsUrl(value);
	if (!url || !CONTACT_HOSTS[kind].includes(url.hostname) || !url.pathname || url.pathname === "/") return;
	return url.href;
}
function validateGameAccountImageUrl(value, alt) {
	if (!value || !alt?.trim()) return;
	const url = parseHttpsUrl(value);
	if (!url || !IMAGE_HOSTS.has(url.hostname)) return;
	return url.href;
}
function numberParam(params, key, raw, factor = 1) {
	if (raw.trim() === "") return;
	const value = Number(raw);
	if (Number.isFinite(value) && value >= 0) params.set(key, String(Math.round(value * factor)));
}
function buildGameAccountListingsQuery(filters) {
	const params = new URLSearchParams();
	const query = filters.query.trim();
	if (query) params.set("q", query);
	if (/^[A-Z]{3}$/.test(filters.currency)) params.set("currency", filters.currency);
	if (Number.isSafeInteger(filters.page) && filters.page > 0) params.set("page", String(filters.page));
	if (Number.isSafeInteger(filters.pageSize) && filters.pageSize > 0 && filters.pageSize <= 100) params.set("page_size", String(filters.pageSize));
	const gameId = Number(filters.gameId);
	if (filters.gameId && Number.isSafeInteger(gameId) && gameId > 0) params.set("game_id", String(gameId));
	const rank = filters.rank.trim();
	if (rank) params.set("rank", rank);
	numberParam(params, "min_level", filters.minLevel);
	numberParam(params, "max_level", filters.maxLevel);
	numberParam(params, "min_skin_count", filters.minSkinCount);
	numberParam(params, "max_skin_count", filters.maxSkinCount);
	if (params.has("currency")) {
		const factor = 10 ** (new Intl.NumberFormat("en", {
			style: "currency",
			currency: filters.currency
		}).resolvedOptions().maximumFractionDigits ?? 2);
		numberParam(params, "min_price_minor", filters.minPrice, factor);
		numberParam(params, "max_price_minor", filters.maxPrice, factor);
	}
	const encoded = params.toString();
	return encoded ? `?${encoded}` : "";
}
function formatGameAccountPrice(priceMinor, currency, locale) {
	if (!Number.isSafeInteger(priceMinor) || !/^[A-Z]{3}$/.test(currency)) return `${priceMinor} ${currency}`;
	try {
		const formatter = new Intl.NumberFormat(locale, {
			style: "currency",
			currency
		});
		const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
		return formatter.format(priceMinor / 10 ** fractionDigits);
	} catch {
		return `${currency} ${priceMinor}`;
	}
}
// src/pages/GameAccounts.vue?vue&type=script&setup=true&lang.ts
var GameAccounts_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameAccounts",
	__ssrInlineRender: true,
	setup(__props) {
		const sampleCatalogTitles = /* @__PURE__ */ new Map([
			["VALORANT", "Valorant"],
			["ROV", "Garena RoV"],
			["PUBGM", "PUBG Mobile (Global)"],
			["GENSHIN", "Genshin Impact"],
			["FREEFIRE", "Garena Free Fire"],
			["MLBB", "Mobile Legends: Bang Bang"]
		]);
		const localGameImage = /^\/v4\/assets\/game-media\/[a-f0-9]{64}-[1-9][0-9]{0,2}\.webp$/;
		const { t, locale } = useI18n();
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
		const catalogGate = new LatestRequestGate();
		const listingsSupplyGames = ref(false);
		const sampleCovers = computed(() => {
			const covers = /* @__PURE__ */ new Map();
			for (const [code, title] of sampleCatalogTitles) {
				const matches = catalogGames.value.filter((game) => game.name === title);
				const first = matches[0];
				if (!first?.image || !localGameImage.test(first.image)) continue;
				if (matches.some((game) => game.image_preview !== true || game.image !== first.image)) continue;
				covers.set(code, {
					image: first.image,
					image_alt: first.image_alt,
					image_credit: first.image_credit
				});
			}
			return covers;
		});
		const listings = ref([]);
		const brokenImages = ref(/* @__PURE__ */ new Set());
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
			}, _attrs))} data-v-9e39cb6b>`);
			_push(ssrRenderComponent(MarketHero_default, {
				class: "game-accounts-hero",
				market: "accounts",
				"heading-id": "game-accounts-title",
				title: unref(t)("common.gameAccountsTitle")
			}, null, _parent));
			if (games.value.length || loading.value) {
				_push(`<section class="game-accounts-gallery" aria-labelledby="game-accounts-gallery-title"${ssrRenderAttr("aria-busy", loading.value && !games.value.length)} data-v-9e39cb6b><h2 id="game-accounts-gallery-title" data-v-9e39cb6b>`);
				_push(ssrRenderComponent(unref(Gamepad2), {
					size: 24,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(unref(t)("common.cta"))}</h2><ul class="game-accounts-game-options" data-v-9e39cb6b><li data-v-9e39cb6b><button class="game-accounts-game-option" type="button"${ssrIncludeBooleanAttr(!games.value.length) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", submittedFilters.value.gameId === "")} data-v-9e39cb6b><span class="game-accounts-game-icon" aria-hidden="true" data-v-9e39cb6b>`);
				_push(ssrRenderComponent(unref(SlidersHorizontal), { size: 26 }, null, _parent));
				_push(`</span><span data-v-9e39cb6b>${ssrInterpolate(unref(t)("common.all"))}</span></button></li><!--[-->`);
				ssrRenderList(games.value, (game) => {
					_push(`<li data-v-9e39cb6b><button class="game-accounts-game-option" type="button"${ssrRenderAttr("data-tone", game.id % 4)}${ssrRenderAttr("aria-pressed", submittedFilters.value.gameId === String(game.id))} data-v-9e39cb6b>`);
					if (game.code && sampleCovers.value.has(game.code)) _push(ssrRenderComponent(MediaCover_default, {
						class: "account-filter-art",
						src: sampleCovers.value.get(game.code)?.image,
						title: game.name,
						variant: "game",
						sizes: "56px",
						"aria-hidden": "true"
					}, null, _parent));
					else {
						_push(`<span class="game-accounts-game-icon" aria-hidden="true" data-v-9e39cb6b>`);
						_push(ssrRenderComponent(unref(Gamepad2), { size: 29 }, null, _parent));
						_push(`</span>`);
					}
					_push(`<bdi data-v-9e39cb6b>${ssrInterpolate(game.name)}</bdi></button></li>`);
				});
				_push(`<!--]-->`);
				if (loading.value && !games.value.length) {
					_push(`<!--[-->`);
					ssrRenderList(unref(sampleCatalogTitles).size, (placeholder) => {
						_push(`<li class="game-accounts-option-placeholder" aria-hidden="true" data-v-9e39cb6b></li>`);
					});
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				_push(`</ul></section>`);
			} else _push(`<!---->`);
			_push(`<div class="game-accounts-market" data-v-9e39cb6b>`);
			if (!smallViewport.value) {
				_push(`<aside class="game-accounts-filter-sidebar"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))} data-v-9e39cb6b>`);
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
				_push(`<div class="game-accounts-mobile-controls" data-v-9e39cb6b><form class="game-accounts-quick-search"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))} data-v-9e39cb6b><input${ssrRenderAttr("value", search.value)} type="search" maxlength="120"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountSearch"))}${ssrRenderAttr("placeholder", unref(t)("common.gameAccountSearch"))} autocomplete="off" data-v-9e39cb6b><button type="submit"${ssrRenderAttr("aria-label", unref(t)("common.search"))} data-v-9e39cb6b>`);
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
										_push(`<button class="game-accounts-mobile-filter-trigger" type="button" aria-haspopup="dialog" aria-controls="mobile-game-account-filters"${ssrRenderAttr("aria-expanded", mobileFiltersOpen.value)} data-v-9e39cb6b${_scopeId}>`);
										_push(ssrRenderComponent(unref(SlidersHorizontal), {
											size: 18,
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
										_push(`<span data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountApplyFilters"))}</span></button>`);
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
				_push(`</div>`);
			} else _push(`<!---->`);
			_push(ssrRenderComponent(unref(DefineListing), null, {
				default: withCtx(({ item, expanded, cover }, _push, _parent, _scopeId) => {
					if (_push) {
						if (item.is_sample) {
							_push(`<div class="${ssrRenderClass([{ "game-account-art--catalog": cover }, "game-account-art game-account-art--sample"])}"${ssrRenderAttr("data-tone", item.game_id % 4)} data-v-9e39cb6b${_scopeId}>`);
							if (!expanded) _push(`<span class="game-account-sample-label" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(locale) === "th" ? "ประกาศตัวอย่าง · ภาพประกอบ" : unref(sampleLabel)(unref(locale)))}</span>`);
							else _push(`<!---->`);
							if (cover) _push(ssrRenderComponent(MediaCover_default, {
								class: "game-account-sample-cover",
								src: cover.image,
								alt: cover.image_alt,
								title: item.game_name,
								credit: cover.image_credit,
								variant: "game",
								sizes: "auto, 12rem"
							}, null, _parent, _scopeId));
							else {
								_push(`<span class="game-account-motif" aria-hidden="true" data-v-9e39cb6b${_scopeId}>`);
								_push(ssrRenderComponent(unref(Gamepad2), { "stroke-width": 1.3 }, null, _parent, _scopeId));
								_push(`</span>`);
							}
							_push(`</div>`);
						} else if (safeImageUrl(item)) _push(`<div class="game-account-art" data-v-9e39cb6b${_scopeId}><img${ssrRenderAttr("src", safeImageUrl(item))}${ssrRenderAttr("alt", item.image_alt || "")} loading="lazy" data-v-9e39cb6b${_scopeId}></div>`);
						else _push(`<!---->`);
						_push(`<div class="game-account-body" data-v-9e39cb6b${_scopeId}><p class="game-account-game" data-v-9e39cb6b${_scopeId}>`);
						_push(ssrRenderComponent(unref(Gamepad2), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<bdi data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.game_name)}</bdi>`);
						if (!item.is_sample) _push(`<span data-v-9e39cb6b${_scopeId}>· #${ssrInterpolate(item.id)}</span>`);
						else _push(`<!---->`);
						_push(`</p>`);
						if (!expanded) _push(`<h2 data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.title)}</h2>`);
						else if (!item.is_sample && publishedDate.value) _push(`<time${ssrRenderAttr("datetime", item.published_at || void 0)} data-v-9e39cb6b${_scopeId}>${ssrInterpolate(publishedDate.value)}</time>`);
						else _push(`<!---->`);
						_push(`<p class="${ssrRenderClass(expanded ? "game-account-full-description" : "game-account-description")}" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.description)}</p><dl class="game-account-stats" data-v-9e39cb6b${_scopeId}><div data-v-9e39cb6b${_scopeId}><dt data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))}</dt><dd data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.rank)}</dd></div><div data-v-9e39cb6b${_scopeId}><dt data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountLevel"))}</dt><dd data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.level)}</dd></div><div data-v-9e39cb6b${_scopeId}><dt data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountSkinCount"))}</dt><dd data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.skin_count)}</dd></div></dl><div class="game-account-footer" data-v-9e39cb6b${_scopeId}><strong data-v-9e39cb6b${_scopeId}>${ssrInterpolate(price(item))}</strong>`);
						if (!expanded) _push(ssrRenderComponent(unref(RouterLink), {
							class: "game-account-details",
							to: { query: { listing: String(item.id) } },
							"aria-haspopup": "dialog"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(t)("common.details"))}<span class="sr-only" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(item.title)}</span>`);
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
							_push(`<a class="game-account-contact"${ssrRenderAttr("href", validContactUrl(item))}${ssrRenderAttr("data-channel", item.seller_contact_kind)} target="_blank" rel="noopener noreferrer" data-v-9e39cb6b${_scopeId}>`);
							_push(ssrRenderComponent(unref(ShieldCheck), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`${ssrInterpolate(unref(t)("common.gameAccountContactSeller"))} · ${ssrInterpolate(item.seller_contact_kind === "line" ? "LINE" : "Facebook")}</a>`);
						} else if (!item.is_sample) _push(`<span class="game-account-contact-unavailable" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountContactUnavailable"))}</span>`);
						else _push(`<!---->`);
						_push(`</div></div>`);
					} else return [item.is_sample ? (openBlock(), createBlock("div", {
						key: 0,
						class: ["game-account-art game-account-art--sample", { "game-account-art--catalog": cover }],
						"data-tone": item.game_id % 4
					}, [!expanded ? (openBlock(), createBlock("span", {
						key: 0,
						class: "game-account-sample-label"
					}, toDisplayString(unref(locale) === "th" ? "ประกาศตัวอย่าง · ภาพประกอบ" : unref(sampleLabel)(unref(locale))), 1)) : createCommentVNode("", true), cover ? (openBlock(), createBlock(MediaCover_default, {
						key: 1,
						class: "game-account-sample-cover",
						src: cover.image,
						alt: cover.image_alt,
						title: item.game_name,
						credit: cover.image_credit,
						variant: "game",
						sizes: "auto, 12rem"
					}, null, 8, [
						"src",
						"alt",
						"title",
						"credit"
					])) : (openBlock(), createBlock("span", {
						key: 2,
						class: "game-account-motif",
						"aria-hidden": "true"
					}, [createVNode(unref(Gamepad2), { "stroke-width": 1.3 })]))], 10, ["data-tone"])) : safeImageUrl(item) ? (openBlock(), createBlock("div", {
						key: 1,
						class: "game-account-art"
					}, [createVNode("img", {
						src: safeImageUrl(item),
						alt: item.image_alt || "",
						loading: "lazy",
						onError: ($event) => hideBrokenImage(item)
					}, null, 40, [
						"src",
						"alt",
						"onError"
					])])) : createCommentVNode("", true), createVNode("div", { class: "game-account-body" }, [
						createVNode("p", { class: "game-account-game" }, [
							createVNode(unref(Gamepad2), {
								size: 16,
								"aria-hidden": "true"
							}),
							createVNode("bdi", null, toDisplayString(item.game_name), 1),
							!item.is_sample ? (openBlock(), createBlock("span", { key: 0 }, "· #" + toDisplayString(item.id), 1)) : createCommentVNode("", true)
						]),
						!expanded ? (openBlock(), createBlock("h2", { key: 0 }, toDisplayString(item.title), 1)) : !item.is_sample && publishedDate.value ? (openBlock(), createBlock("time", {
							key: 1,
							datetime: item.published_at || void 0
						}, toDisplayString(publishedDate.value), 9, ["datetime"])) : createCommentVNode("", true),
						createVNode("p", { class: expanded ? "game-account-full-description" : "game-account-description" }, toDisplayString(item.description), 3),
						createVNode("dl", { class: "game-account-stats" }, [
							createVNode("div", null, [createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountRankFilter")), 1), createVNode("dd", null, toDisplayString(item.rank), 1)]),
							createVNode("div", null, [createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountLevel")), 1), createVNode("dd", null, toDisplayString(item.level), 1)]),
							createVNode("div", null, [createVNode("dt", null, toDisplayString(unref(t)("common.gameAccountSkinCount")), 1), createVNode("dd", null, toDisplayString(item.skin_count), 1)])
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
							}, [createVNode(unref(ShieldCheck), {
								size: 16,
								"aria-hidden": "true"
							}), createTextVNode(toDisplayString(unref(t)("common.gameAccountContactSeller")) + " · " + toDisplayString(item.seller_contact_kind === "line" ? "LINE" : "Facebook"), 1)], 8, ["href", "data-channel"])) : !item.is_sample ? (openBlock(), createBlock("span", {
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
														if (detail.value?.is_sample && unref(locale) === "th") _push(`<span data-v-9e39cb6b${_scopeId}> · ประกาศตัวอย่าง ภาพเกมไม่ใช่หลักฐานของบัญชีที่ขาย</span>`);
														else _push(`<!---->`);
														if (detail.value?.is_sample && unref(locale) === "en") _push(`<span data-v-9e39cb6b${_scopeId}> · Sample listing. Game artwork does not verify the account.</span>`);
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
									cover: detail.value.is_sample ? sampleCovers.value.get(detail.value.game_code) : void 0
								}, null, _parent, _scopeId));
								else if (detailFailed.value) _push(`<p class="game-accounts-error" role="alert" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("common.loadError"))} <button type="button" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("ui.retry"))}</button></p>`);
								else _push(`<p role="status" data-v-9e39cb6b${_scopeId}>${ssrInterpolate(unref(t)("ui.loadingGames"))}</p>`);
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
								cover: detail.value.is_sample ? sampleCovers.value.get(detail.value.game_code) : void 0
							}, null, 8, ["item", "cover"])) : detailFailed.value ? (openBlock(), createBlock("p", {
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
							cover: detail.value.is_sample ? sampleCovers.value.get(detail.value.game_code) : void 0
						}, null, 8, ["item", "cover"])) : detailFailed.value ? (openBlock(), createBlock("p", {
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
			_push(`<div class="game-accounts-listings"${ssrRenderAttr("aria-busy", loading.value)} data-v-9e39cb6b><div class="game-accounts-safety" data-v-9e39cb6b><span aria-hidden="true" data-v-9e39cb6b>`);
			_push(ssrRenderComponent(unref(ShieldCheck), { size: 25 }, null, _parent));
			_push(`</span><p data-v-9e39cb6b>${ssrInterpolate(unref(t)("common.gameAccountContactOnlyNotice"))}</p></div>`);
			if (error.value) _push(`<p class="game-accounts-error" role="alert" data-v-9e39cb6b>${ssrInterpolate(error.value)} <button type="button" data-v-9e39cb6b>${ssrInterpolate(unref(t)("ui.retry"))}</button></p>`);
			else if (loading.value && !listings.value.length) {
				_push(`<div class="game-accounts-results" role="status" data-v-9e39cb6b><span class="sr-only" data-v-9e39cb6b>${ssrInterpolate(unref(t)("ui.loadingGames"))}</span><!--[-->`);
				ssrRenderList(6, (placeholder) => {
					_push(`<div class="game-account-card game-account-card--placeholder" aria-hidden="true" data-v-9e39cb6b><div class="game-account-art" data-v-9e39cb6b></div><div class="game-account-body" data-v-9e39cb6b></div></div>`);
				});
				_push(`<!--]--></div>`);
			} else if (listings.value.length) {
				_push(`<div class="game-accounts-results" aria-live="polite" data-v-9e39cb6b><!--[-->`);
				ssrRenderList(listings.value, (item) => {
					_push(`<article class="game-account-card" data-v-9e39cb6b>`);
					_push(ssrRenderComponent(unref(ListingContent), {
						item,
						expanded: false,
						cover: item.is_sample ? sampleCovers.value.get(item.game_code) : void 0
					}, null, _parent));
					_push(`</article>`);
				});
				_push(`<!--]--></div>`);
			} else {
				_push(`<div class="game-accounts-empty" role="status" data-v-9e39cb6b><span class="game-accounts-icon" data-v-9e39cb6b>`);
				_push(ssrRenderComponent(unref(CircleAlert), {
					size: 23,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</span>`);
				if (filtersActive.value) _push(`<p data-v-9e39cb6b>${ssrInterpolate(unref(t)("ui.noResults"))}</p>`);
				else _push(`<p data-v-9e39cb6b>${ssrInterpolate(unref(t)("common.gameAccountsUnavailable"))}</p>`);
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
				_push(`<nav class="game-accounts-pagination"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPagination"))} data-v-9e39cb6b><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value <= 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPreviousPage"))} data-v-9e39cb6b>`);
				_push(ssrRenderComponent(unref(ArrowRight), {
					class: "previous-page-icon",
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button><span aria-live="polite" data-v-9e39cb6b>${ssrInterpolate(page.value)} / ${ssrInterpolate(pageCount.value)}</span><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value >= pageCount.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", unref(t)("common.gameAccountNextPage"))} data-v-9e39cb6b>`);
				_push(ssrRenderComponent(unref(ArrowRight), {
					size: 18,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></nav>`);
			} else _push(`<!---->`);
			_push(`</div></div></section>`);
		};
	}
});
// src/pages/GameAccounts.vue
var _sfc_setup = GameAccounts_vue_vue_type_script_setup_true_lang_default.setup;
GameAccounts_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/GameAccounts.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var GameAccounts_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameAccounts_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-9e39cb6b"]]);
export { GameAccounts_default as default };
