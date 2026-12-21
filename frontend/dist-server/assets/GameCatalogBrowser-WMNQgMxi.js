import { computed, createBlock, createCommentVNode, createSlots, createTextVNode, createVNode, defineComponent, mergeModels, mergeProps, openBlock, ref, renderSlot, resolveDynamicComponent, toDisplayString, unref, useId, useModel, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderSlot, ssrRenderVNode } from "vue/server-renderer";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Flame, Gamepad2, Heart, LayoutGrid, ListFilter, Monitor, RotateCcw, Search, Smartphone } from "lucide-vue-next";
import { H as LocaleLink_default, O as GameTypographyCover_default, V as _plugin_vue_export_helper_default, tt as useI18n } from "../entry-server.js";
// src/services/game-catalog-display.ts
var featuredOrder = [
	45,
	43,
	30,
	29,
	28,
	51,
	22,
	31,
	73,
	74
];
function featuredPosition(game) {
	const index = featuredOrder.indexOf(Number(game.id));
	return index === -1 ? featuredOrder.length : index;
}
var gamePlatforms = [
	"mobile",
	"pc",
	"console"
];
var mobileTitles = /* @__PURE__ */ new Set([
	"eos red",
	"dragon raja",
	"legends of runeterra",
	"onmyoji arena",
	"mu archangel",
	"goddess of victory: nikke",
	"x-hero",
	"marvel snap",
	"super sus",
	"sausage man",
	"diablo: immortal",
	"mu origin 3",
	"seal m",
	"zepeto",
	"garena undawn",
	"maplestory r: evolution",
	"dragon nest m: classic",
	"honkai: star rail",
	"zenless zone zero",
	"genshin impact",
	"arena breakout",
	"metal slug: awakening",
	"afk journey",
	"love and deepspace",
	"garena haikyu!! fly high",
	"magic chess: go go",
	"identity v",
	"blood strike",
	"honor of kings",
	"racing master",
	"seven knights re:birth",
	"wuthering waves",
	"where winds meet",
	"sword of justice",
	"mobile legends: bang bang",
	"mobile legends (ไทย)",
	"garena free fire",
	"garena rov",
	"garena call of duty",
	"heartopia"
]);
var pcTitles = /* @__PURE__ */ new Set([
	"legends of runeterra",
	"dragon raja",
	"overwatch 2",
	"goddess of victory: nikke",
	"marvel snap",
	"diablo: immortal",
	"diablo iv",
	"honkai: star rail",
	"zenless zone zero",
	"genshin impact",
	"afk journey",
	"identity v",
	"blood strike",
	"marvel rivals",
	"wuthering waves",
	"where winds meet",
	"valorant"
]);
var consoleTitles = /* @__PURE__ */ new Set([
	"overwatch 2",
	"diablo iv",
	"honkai: star rail",
	"zenless zone zero",
	"genshin impact",
	"marvel rivals",
	"wuthering waves",
	"where winds meet",
	"valorant"
]);
function hasGamePlatform(game, platform) {
	if (game.metadata?.trim().toLowerCase() === platform) return true;
	const title = game.name.trim().toLowerCase();
	switch (platform) {
		case "mobile": return /\bmobile\b/i.test(title) || mobileTitles.has(title);
		case "pc": return /\b(?:pc|steam)\b/i.test(title) || pcTitles.has(title);
		case "console": return consoleTitles.has(title);
	}
}
var gamePublishers = [
	"Garena",
	"Riot Games",
	"HoYoverse"
];
var riotTitles = /* @__PURE__ */ new Set([
	"valorant",
	"legends of runeterra",
	"lol pc : league of legends",
	"lol: wild rift (mobile)",
	"tft: teamfight tactics mobile"
]);
var hoyoverseTitles = /* @__PURE__ */ new Set([
	"genshin impact",
	"honkai: star rail",
	"zenless zone zero"
]);
function gamePublisher(game) {
	const title = game.name.trim().toLowerCase();
	if (title.startsWith("garena ")) return "Garena";
	if (riotTitles.has(title)) return "Riot Games";
	if (hoyoverseTitles.has(title)) return "HoYoverse";
}
// src/components/GameCatalogGrid.vue?vue&type=script&setup=true&lang.ts
var GameCatalogGrid_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameCatalogGrid",
	__ssrInlineRender: true,
	props: { items: {} },
	setup(__props) {
		return (_ctx, _push, _parent, _attrs) => {
			if (__props.items.length) {
				_push(`<section${ssrRenderAttrs(mergeProps({
					class: "catalog-game-grid",
					"aria-label": _ctx.$t("common.games")
				}, _attrs))} data-v-997c0cd2><!--[-->`);
				ssrRenderList(__props.items, (game) => {
					_push(`<article${ssrRenderAttr("data-game-id", game.id)} class="${ssrRenderClass([{ "catalog-game-tile--actions": _ctx.$slots.action }, "catalog-game-tile"])}" data-v-997c0cd2>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(game.to ? LocaleLink_default : "div"), {
						to: game.to,
						class: "catalog-game-tile-main",
						title: game.name,
						"aria-label": game.to ? game.name + (game.note ? " " + game.note : "") : void 0
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<div class="catalog-game-tile-media" aria-hidden="true" data-v-997c0cd2${_scopeId}>`);
								_push(ssrRenderComponent(GameTypographyCover_default, { name: game.name }, null, _parent, _scopeId));
								_push(`</div><div class="catalog-game-tile-info" data-v-997c0cd2${_scopeId}><h3 dir="auto" data-v-997c0cd2${_scopeId}>${ssrInterpolate(game.name)}`);
								if (game.note) _push(`<small data-v-997c0cd2${_scopeId}>${ssrInterpolate(game.note)}</small>`);
								else _push(`<!---->`);
								_push(`</h3><p dir="auto" data-v-997c0cd2${_scopeId}>${ssrInterpolate(game.availability)}</p>`);
								if (game.to) _push(ssrRenderComponent(unref(ArrowRight), {
									class: "catalog-game-arrow",
									size: 19,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								else _push(`<!---->`);
								_push(`</div>`);
							} else return [createVNode("div", {
								class: "catalog-game-tile-media",
								"aria-hidden": "true"
							}, [createVNode(GameTypographyCover_default, { name: game.name }, null, 8, ["name"])]), createVNode("div", { class: "catalog-game-tile-info" }, [
								createVNode("h3", { dir: "auto" }, [createTextVNode(toDisplayString(game.name), 1), game.note ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(game.note), 1)) : createCommentVNode("", true)]),
								createVNode("p", { dir: "auto" }, toDisplayString(game.availability), 1),
								game.to ? (openBlock(), createBlock(unref(ArrowRight), {
									key: 0,
									class: "catalog-game-arrow",
									size: 19,
									"aria-hidden": "true"
								})) : createCommentVNode("", true)
							])];
						}),
						_: 2
					}), _parent);
					if (_ctx.$slots.action) {
						_push(`<div class="catalog-game-tile-actions" data-v-997c0cd2>`);
						ssrRenderSlot(_ctx.$slots, "action", { game }, null, _push, _parent);
						_push(`</div>`);
					} else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--></section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/GameCatalogGrid.vue
var _sfc_setup$1 = GameCatalogGrid_vue_vue_type_script_setup_true_lang_default.setup;
GameCatalogGrid_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameCatalogGrid.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var GameCatalogGrid_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameCatalogGrid_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-997c0cd2"]]);
// src/components/GameCatalogBrowser.vue?vue&type=script&setup=true&lang.ts
var pageSize = 10;
var GameCatalogBrowser_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameCatalogBrowser",
	__ssrInlineRender: true,
	props: /*@__PURE__*/ mergeModels({
		items: {},
		titleId: { default: "game-catalog-title" },
		title: {},
		favoriteIds: {},
		favoritesOnly: { type: Boolean },
		busy: { type: Boolean },
		error: { type: Boolean }
	}, {
		"query": { required: true },
		"queryModifiers": {}
	}),
	emits: ["update:query"],
	setup(__props) {
		const props = __props;
		const query = useModel(__props, "query");
		const { t, locale } = useI18n();
		const local = (thai, english) => locale.value === "th" ? thai : english;
		const number = computed(() => new Intl.NumberFormat(locale.value));
		const view = ref(props.favoritesOnly ? "favorites" : "all");
		const sort = ref("featured");
		const catalogCategory = ref("");
		const platforms = ref([]);
		const publishers = ref([]);
		const pricedOnly = ref(false);
		const filtersOpen = ref(false);
		const filterFieldsId = useId();
		const page = ref(1);
		ref();
		const catalogCategories = computed(() => [...new Set(props.items.flatMap((game) => game.metadata?.trim() || []))]);
		const platformOptions = computed(() => [
			{
				id: gamePlatforms[0],
				label: local("มือถือ", "Mobile"),
				icon: Smartphone
			},
			{
				id: gamePlatforms[1],
				label: "PC",
				icon: Monitor
			},
			{
				id: gamePlatforms[2],
				label: local("คอนโซล", "Console"),
				icon: Gamepad2
			}
		].map((option) => ({
			...option,
			count: props.items.filter((game) => hasGamePlatform(game, option.id)).length
		})));
		const publisherOptions = computed(() => gamePublishers.map((publisher) => ({
			publisher,
			count: props.items.filter((game) => gamePublisher(game) === publisher).length
		})).filter((option) => option.count > 0));
		const tabs = computed(() => [
			{
				id: "all",
				label: t("common.all"),
				icon: LayoutGrid
			},
			{
				id: "popular",
				label: local("เกมยอดนิยม", "Popular games"),
				icon: Flame
			},
			...platformOptions.value.filter((option) => option.count).map(({ id, label, icon }) => ({
				id,
				label,
				icon
			})),
			...props.favoriteIds ? [{
				id: "favorites",
				label: local("รายการโปรด", "Favorites"),
				icon: Heart
			}] : []
		]);
		const results = computed(() => {
			const term = query.value.trim().toLocaleLowerCase(locale.value);
			const collator = new Intl.Collator(locale.value);
			return props.items.filter((game) => (!term || [
				game.name,
				game.metadata,
				game.note
			].some((value) => value?.toLocaleLowerCase(locale.value).includes(term))) && (view.value !== "favorites" || props.favoriteIds?.includes(String(game.id))) && (view.value !== "popular" || !!game.popular) && (!gamePlatforms.some((platform) => platform === view.value) || hasGamePlatform(game, view.value)) && (!platforms.value.length || platforms.value.some((platform) => hasGamePlatform(game, platform))) && (!publishers.value.length || publishers.value.some((publisher) => gamePublisher(game) === publisher)) && (!catalogCategory.value || game.metadata === catalogCategory.value) && (!pricedOnly.value || game.price !== null)).sort((first, second) => {
				switch (sort.value) {
					case "popular": return Number(!!second.popular) - Number(!!first.popular) || featuredPosition(first) - featuredPosition(second);
					case "price-ascending":
					case "price-descending":
						if (first.price === null) return second.price === null ? 0 : 1;
						if (second.price === null) return -1;
						return sort.value === "price-ascending" ? first.price - second.price : second.price - first.price;
					case "name": return collator.compare(first.name, second.name);
					default: return featuredPosition(first) - featuredPosition(second);
				}
			});
		});
		const pageCount = computed(() => Math.max(1, Math.ceil(results.value.length / pageSize)));
		const start = computed(() => (page.value - 1) * pageSize);
		const pageItems = computed(() => results.value.slice(start.value, start.value + pageSize));
		const pages = computed(() => Array.from({ length: pageCount.value }, (_, index) => index + 1));
		const hasFilters = computed(() => Boolean(query.value || catalogCategory.value || platforms.value.length || publishers.value.length || pricedOnly.value || view.value !== "all" || sort.value !== "featured"));
		watch([
			query,
			view,
			sort,
			catalogCategory,
			platforms,
			publishers,
			pricedOnly
		], () => {
			page.value = 1;
		});
		watch(pageCount, (count) => {
			page.value = Math.min(count, page.value);
		});
		watch(() => props.favoritesOnly, (active) => {
			view.value = active ? "favorites" : "all";
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "doodle-catalog" }, _attrs))} data-v-cf8d93f8><header class="catalog-game-heading" data-v-cf8d93f8>`);
			_push(ssrRenderComponent(unref(Gamepad2), {
				class: "catalog-hero-mark",
				"stroke-width": 2.5,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div class="catalog-hero-copy" data-v-cf8d93f8><h1${ssrRenderAttr("id", __props.titleId)} data-v-cf8d93f8>${ssrInterpolate(__props.title || local("เติมเกม", "Game top-up"))}</h1><p data-v-cf8d93f8>${ssrInterpolate(local("เลือกเกมที่ต้องการเติม และแพ็กเกจจากผู้ให้บริการ", "Select a game and explore packages from the provider."))}</p></div><svg class="catalog-hero-art" viewBox="0 0 420 120" fill="none" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" data-v-cf8d93f8><path d="M13 134 133 38 115 72 174 35 155 68 267-13h165v147Z" fill="#4da2f9" fill-opacity=".18" data-v-cf8d93f8></path><path d="M91 137 242-10 218 32 276-6h156v143Z" fill="#2588f4" fill-opacity=".18" data-v-cf8d93f8></path><path d="M164 137 277-4 249 47 300 10 285 48 381-8h53v145Z" fill="#207bee" fill-opacity=".17" data-v-cf8d93f8></path><g stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-9 292 60)" data-v-cf8d93f8><path d="M244 42c5-10 11-15 26-15h40c14 0 21 5 26 15 6 12 10 34 6 44-5 11-19 8-25 1l-9-12h-36l-10 12c-7 8-20 10-25 0-5-9 1-33 7-45Z" data-v-cf8d93f8></path><path d="M258 51h18m-9-9v18m38-11h.01m16 0h.01m-8-8h.01m0 16h.01m-24 1h7M217 43l-12-9m8 23h-16m18 14-11 7m153-37 13-9m-10 22 15-1m-16 14 11 6" data-v-cf8d93f8></path></g></svg></header><nav class="catalog-game-categories"${ssrRenderAttr("aria-label", local("หมวดหมู่เกม", "Game categories"))} data-v-cf8d93f8><!--[-->`);
			ssrRenderList(tabs.value, (tab) => {
				_push(`<button type="button"${ssrRenderAttr("aria-pressed", view.value === tab.id)} data-v-cf8d93f8>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(tab.icon), {
					size: 22,
					"aria-hidden": "true"
				}, null), _parent);
				_push(`<span data-v-cf8d93f8>${ssrInterpolate(tab.label)}`);
				if (tab.id === "all" && __props.items.length) _push(`<!--[--> (${ssrInterpolate(number.value.format(__props.items.length))})<!--]-->`);
				else _push(`<!---->`);
				_push(`</span></button>`);
			});
			_push(`<!--]--></nav><div class="catalog-game-workspace" data-v-cf8d93f8><aside class="${ssrRenderClass([{ "catalog-game-filter--expanded": filtersOpen.value }, "catalog-game-filter"])}"${ssrRenderAttr("aria-label", local("ตัวกรอง", "Filters"))} data-v-cf8d93f8><h2 data-v-cf8d93f8>`);
			_push(ssrRenderComponent(unref(ListFilter), {
				size: 22,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(local("ตัวกรอง", "Filters"))}</h2><button class="catalog-filter-toggle" type="button"${ssrRenderAttr("aria-expanded", filtersOpen.value)}${ssrRenderAttr("aria-controls", unref(filterFieldsId))} data-v-cf8d93f8>`);
			_push(ssrRenderComponent(unref(ListFilter), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(local("ตัวกรอง", "Filters"))} `);
			_push(ssrRenderComponent(unref(ChevronDown), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button><div${ssrRenderAttr("id", unref(filterFieldsId))} class="catalog-filter-fields" data-v-cf8d93f8>`);
			if (platformOptions.value.some((option) => option.count)) {
				_push(`<fieldset data-v-cf8d93f8><legend data-v-cf8d93f8>${ssrInterpolate(local("ประเภทแพลตฟอร์ม", "Platforms"))}</legend><!--[-->`);
				ssrRenderList(platformOptions.value.filter((option) => option.count), (option) => {
					_push(`<label data-v-cf8d93f8><input${ssrRenderDynamicModel("checkbox", platforms.value, option.id)} type="checkbox"${ssrRenderAttr("value", option.id)} data-v-cf8d93f8><span data-v-cf8d93f8>${ssrInterpolate(option.label)}</span><span class="catalog-filter-count" data-v-cf8d93f8>${ssrInterpolate(number.value.format(option.count))}</span></label>`);
				});
				_push(`<!--]--></fieldset>`);
			} else _push(`<!---->`);
			if (publisherOptions.value.length) {
				_push(`<fieldset data-v-cf8d93f8><legend data-v-cf8d93f8>${ssrInterpolate(local("ผู้เผยแพร่เกม", "Game publishers"))}</legend><!--[-->`);
				ssrRenderList(publisherOptions.value, (option) => {
					_push(`<label data-v-cf8d93f8><input${ssrRenderDynamicModel("checkbox", publishers.value, option.publisher)} type="checkbox"${ssrRenderAttr("value", option.publisher)} data-v-cf8d93f8><span data-v-cf8d93f8>${ssrInterpolate(option.publisher)}</span><span class="catalog-filter-count" data-v-cf8d93f8>${ssrInterpolate(number.value.format(option.count))}</span></label>`);
				});
				_push(`<!--]--></fieldset>`);
			} else _push(`<!---->`);
			if (catalogCategories.value.length) {
				_push(`<label class="catalog-category-select" data-v-cf8d93f8>${ssrInterpolate(unref(t)("portal.014"))} <select data-v-cf8d93f8><option value="" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(catalogCategory.value) ? ssrLooseContain(catalogCategory.value, "") : ssrLooseEqual(catalogCategory.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
				ssrRenderList(catalogCategories.value, (entry) => {
					_push(`<option${ssrRenderAttr("value", entry)} data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(catalogCategory.value) ? ssrLooseContain(catalogCategory.value, entry) : ssrLooseEqual(catalogCategory.value, entry)) ? " selected" : ""}>${ssrInterpolate(entry)}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			_push(`<label class="catalog-price-filter" data-v-cf8d93f8><input${ssrRenderDynamicModel("checkbox", pricedOnly.value, void 0)} type="checkbox" data-v-cf8d93f8> ${ssrInterpolate(unref(t)("publicCatalog.014"))}</label><button class="catalog-clear" type="button"${ssrIncludeBooleanAttr(!hasFilters.value) ? " disabled" : ""} data-v-cf8d93f8>`);
			_push(ssrRenderComponent(unref(RotateCcw), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(local("ล้างตัวกรอง", "Clear filters"))}</button></div></aside><div class="catalog-game-results" data-v-cf8d93f8><div class="catalog-game-toolbar" data-v-cf8d93f8><label class="catalog-game-search" data-v-cf8d93f8><span class="sr-only" data-v-cf8d93f8>${ssrInterpolate(unref(t)("ui.searchGames"))}</span>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 19,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", local("ค้นหาเกม เช่น RoV, Free Fire, Valorant", "Search games, e.g. RoV, Free Fire, Valorant"))} data-v-cf8d93f8></label><label class="catalog-game-sort" data-v-cf8d93f8><span class="sr-only" data-v-cf8d93f8>${ssrInterpolate(local("เรียงตาม", "Sort by"))}</span><select data-v-cf8d93f8><option value="featured" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "featured") : ssrLooseEqual(sort.value, "featured")) ? " selected" : ""}>${ssrInterpolate(local("เรียงตาม: แนะนำ", "Sort by: Featured"))}</option><option value="popular" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "popular") : ssrLooseEqual(sort.value, "popular")) ? " selected" : ""}>${ssrInterpolate(local("ยอดนิยม", "Popularity"))}</option><option value="price-ascending" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "price-ascending") : ssrLooseEqual(sort.value, "price-ascending")) ? " selected" : ""}>${ssrInterpolate(local("ราคา: ต่ำไปสูง", "Price: low to high"))}</option><option value="price-descending" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "price-descending") : ssrLooseEqual(sort.value, "price-descending")) ? " selected" : ""}>${ssrInterpolate(local("ราคา: สูงไปต่ำ", "Price: high to low"))}</option><option value="name" data-v-cf8d93f8${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "name") : ssrLooseEqual(sort.value, "name")) ? " selected" : ""}>${ssrInterpolate(local("ชื่อเกม", "Game name"))}</option></select></label></div>`);
			if (__props.busy || __props.error) {
				_push(`<div class="catalog-game-empty"${ssrRenderAttr("aria-busy", __props.busy || void 0)} data-v-cf8d93f8>`);
				ssrRenderSlot(_ctx.$slots, "status", {}, null, _push, _parent);
				_push(`</div>`);
			} else if (!pageItems.value.length) _push(`<div class="catalog-game-empty" data-v-cf8d93f8><p role="status" data-v-cf8d93f8>${ssrInterpolate(unref(t)(__props.items.length ? "publicCatalog.011" : "ui.noGames"))}</p></div>`);
			else {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(GameCatalogGrid_default, {
					id: "game-options",
					items: pageItems.value
				}, createSlots({ _: 2 }, [_ctx.$slots.action ? {
					name: "action",
					fn: withCtx(({ game }, _push, _parent, _scopeId) => {
						if (_push) ssrRenderSlot(_ctx.$slots, "action", { game }, null, _push, _parent, _scopeId);
						else return [renderSlot(_ctx.$slots, "action", { game }, void 0, true)];
					}),
					key: "0"
				} : void 0]), _parent));
				_push(`<div class="catalog-game-pagination" data-v-cf8d93f8><p role="status" data-v-cf8d93f8>${ssrInterpolate(local("แสดง", "Showing"))} ${ssrInterpolate(number.value.format(start.value + 1))} – ${ssrInterpolate(number.value.format(start.value + pageItems.value.length))} ${ssrInterpolate(local("จาก", "of"))} ${ssrInterpolate(number.value.format(results.value.length))} ${ssrInterpolate(local("รายการ", "games"))}</p>`);
				if (pageCount.value > 1) {
					_push(`<nav${ssrRenderAttr("aria-label", local("หน้ารายการเกม", "Game catalog pages"))} data-v-cf8d93f8><button type="button"${ssrIncludeBooleanAttr(page.value === 1) ? " disabled" : ""}${ssrRenderAttr("aria-label", local("หน้าก่อนหน้า", "Previous page"))} data-v-cf8d93f8>`);
					_push(ssrRenderComponent(unref(ChevronLeft), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button><!--[-->`);
					ssrRenderList(pages.value, (entry) => {
						_push(`<button type="button"${ssrRenderAttr("aria-current", entry === page.value ? "page" : void 0)} data-v-cf8d93f8>${ssrInterpolate(number.value.format(entry))}</button>`);
					});
					_push(`<!--]--><button type="button"${ssrIncludeBooleanAttr(page.value === pageCount.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", local("หน้าถัดไป", "Next page"))} data-v-cf8d93f8>`);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button></nav>`);
				} else _push(`<!---->`);
				_push(`</div><!--]-->`);
			}
			_push(`</div></div></div>`);
		};
	}
});
// src/components/GameCatalogBrowser.vue
var _sfc_setup = GameCatalogBrowser_vue_vue_type_script_setup_true_lang_default.setup;
GameCatalogBrowser_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameCatalogBrowser.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var GameCatalogBrowser_default = /*#__PURE__*/ _plugin_vue_export_helper_default(GameCatalogBrowser_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-cf8d93f8"]]);
export { GameCatalogBrowser_default as t };
