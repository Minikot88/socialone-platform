import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, createVNode, defineAsyncComponent, defineComponent, nextTick, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { G as _plugin_vue_export_helper_default, H as syncedPackagesLabel, L as resolveGameArt, O as OfficialGameLogo_default, P as publicDetailRoute, U as unavailableLabel, V as syncLabel, Y as money, at as useI18n, f as EmptyPanel_default, g as MediaCover_default, it as usePublicData, p as Button_default, q as api, r as thaiDate, x as useDuplicateGameNames } from "../entry-server.js";
import { Check, ChevronRight, Clock3, Gamepad2, Info, PackageOpen, Search } from "lucide-vue-next";
import { useRoute } from "vue-router";
import { t as GameCatalogGrid_default } from "./GameCatalogGrid-Bvalrtnj.js";
import { t as MarketHero_default } from "./MarketHero-B6WeQjUO.js";
// src/pages/PublicCatalog.vue?vue&type=script&setup=true&lang.ts
var PublicCatalog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PublicCatalog",
	__ssrInlineRender: true,
	props: {
		domain: {},
		signedIn: { type: Boolean },
		catalogFallback: {}
	},
	setup(__props) {
		const ServicePreviewDialog = defineAsyncComponent(() => import("./ServicePreviewDialog-ByCvRSWX.js"));
		const props = __props;
		const { t, locale } = useI18n();
		const route = useRoute();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const category = ref("");
		const pricedOnly = ref(false);
		const snapshot = usePublicData();
		const fetchedCatalog = ref();
		const catalogData = computed(() => snapshot.value?.catalog ?? props.catalogFallback ?? fetchedCatalog.value);
		const rows = computed(() => catalogData.value?.[props.domain]);
		const termSync = computed(() => props.domain === "games" ? catalogData.value?.term_sync : void 0);
		const error = ref("");
		const picked = ref();
		const detail = ref();
		const selectedLogo = computed(() => {
			const game = picked.value;
			if (!game) return;
			return resolveGameArt({
				id: Number(game.id),
				name: game.name,
				source: game.source,
				assets: [...game.assets ?? [], ...detail.value?.assets ?? []]
			}).logo;
		});
		const packageId = ref();
		const detailError = ref("");
		const unavailableGameIds = ref(/* @__PURE__ */ new Set());
		const staleGameNotice = ref(false);
		const open = ref(false);
		const expanded = ref(false);
		const panel = ref();
		const gameRail = ref();
		let revision = 0;
		const catalog = computed(() => props.signedIn || termSync.value ? rows.value?.filter((row) => row.source === "live") : rows.value);
		const visible = computed(() => catalog.value?.filter((x) => (!category.value || (x.category || x.platform) === category.value) && (!pricedOnly.value || x.price !== null) && [
			x.name,
			x.category,
			x.platform
		].join(" ").toLowerCase().includes(query.value.trim().toLowerCase())) || []);
		const displayed = computed(() => {
			const items = visible.value.map((item) => {
				return {
					item,
					artwork: (props.domain === "games" ? resolveGameArt({
						...item,
						id: Number(item.id)
					}) : void 0)?.logo
				};
			});
			if (props.domain !== "games" || !expanded.value || termSync.value) return items;
			return [...items.filter(({ artwork }) => artwork), ...items.filter(({ artwork }) => !artwork)];
		});
		const categories = computed(() => [...new Set(catalog.value?.map((x) => x.category || x.platform).filter((x) => !!x) || [])]);
		const isDuplicateGame = useDuplicateGameNames(catalog);
		const fullGameGrid = computed(() => props.domain === "games" && !!termSync.value && expanded.value);
		const gameCards = computed(() => displayed.value.map(({ item, artwork }) => ({
			id: item.id,
			name: item.name,
			note: isDuplicateGame(item.name) ? `#${item.id}` : void 0,
			artwork,
			availability: item.price !== null ? `${t("common.fromPrice")} ${money(item.price)}` : (item.synced_packages ?? 0) > 0 ? syncedPackagesLabel(locale.value, item.synced_packages) : unavailableLabel(locale.value),
			to: unavailableGameIds.value.has(String(item.id)) ? void 0 : publicDetailRoute("games", item.id, item.localized_slug)
		})));
		const gameRoute = computed(() => picked.value && publicDetailRoute("games", picked.value.id, picked.value.localized_slug));
		const packageRoute = computed(() => gameRoute.value && {
			...gameRoute.value,
			hash: packageId.value ? "#package-" + packageId.value : ""
		});
		const syncedPackageCount = computed(() => picked.value?.synced_packages ?? detail.value?.synced_packages ?? 0);
		function resetSelection() {
			revision++;
			picked.value = void 0;
			packageId.value = void 0;
			detail.value = void 0;
			detailError.value = "";
			staleGameNotice.value = false;
		}
		async function pick(item, focus = true, restorePackageFromRoute = false) {
			if (props.domain === "games" && unavailableGameIds.value.has(String(item.id))) return;
			const showPanel = focus && (expanded.value || !!termSync.value);
			if (focus) expanded.value = false;
			const needsDetail = item.id !== picked.value?.id || !!detailError.value;
			if (needsDetail) {
				resetSelection();
				picked.value = item;
			}
			if (showPanel) nextTick(() => panel.value?.focus());
			if (!needsDetail) return;
			const request = revision;
			try {
				const data = await api("market/games/" + item.id);
				if (request !== revision) return;
				if (!data || String(data.id) !== String(item.id) || !Array.isArray(data.packages)) {
					detailError.value = t("common.loadError");
					return;
				}
				detail.value = data;
				const routePackageId = restorePackageFromRoute ? /^#package-(\d+)$/.exec(route.hash)?.[1] : void 0;
				packageId.value = data.packages.find((pack) => String(pack.id) === routePackageId)?.id ?? data.packages[0]?.id;
			} catch (failure) {
				if (request !== revision) return;
				if (failure.status === 404) {
					unavailableGameIds.value = /* @__PURE__ */ new Set([...unavailableGameIds.value, String(item.id)]);
					resetSelection();
					staleGameNotice.value = true;
					return;
				}
				detailError.value = failure.message;
			}
		}
		function selectInitialGame() {
			if (props.domain !== "games") return;
			resetSelection();
			const requestedId = typeof route.query.game === "string" ? route.query.game : "";
			expanded.value = Boolean(termSync.value && !requestedId);
			const requested = requestedId ? visible.value.find((item) => String(item.id) === requestedId) : void 0;
			if (requestedId && (!requested || unavailableGameIds.value.has(String(requested.id)))) {
				staleGameNotice.value = true;
				return;
			}
			const selected = requested ?? visible.value.find((item) => item.price !== null && !unavailableGameIds.value.has(String(item.id))) ?? visible.value.find((item) => (item.synced_packages ?? 0) > 0 && !unavailableGameIds.value.has(String(item.id)));
			if (selected) pick(selected, false, Boolean(route.hash));
		}
		function resetGameRailPosition() {
			nextTick(() => {
				if (props.domain === "games" && gameRail.value) gameRail.value.scrollLeft = 0;
			});
		}
		onMounted(async () => {
			resetGameRailPosition();
			if (!catalogData.value) try {
				fetchedCatalog.value = await api("market/catalog");
			} catch (failure) {
				if (!catalogData.value) error.value = failure.message;
			}
			else selectInitialGame();
		});
		watch(() => route.path, resetGameRailPosition);
		watch(catalogData, (data) => {
			if (data) error.value = "";
			selectInitialGame();
		});
		watch(() => route.query.game, () => {
			nextTick(selectInitialGame);
		});
		watch(() => route.query.q, (value) => {
			query.value = typeof value === "string" ? value : "";
		});
		watch(visible, (items) => {
			if (props.domain === "games" && picked.value && !items.includes(picked.value)) resetSelection();
		});
		watch(displayed, () => {
			const focused = typeof document !== "undefined" ? document.activeElement : null;
			if (!expanded.value || !(focused instanceof HTMLElement) || !gameRail.value?.contains(focused)) return;
			nextTick(() => {
				if (focused.isConnected && document.activeElement === document.body) focused.focus();
			});
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (__props.domain === "games" && (!__props.signedIn || fullGameGrid.value)) {
				_push(`<header class="${ssrRenderClass(fullGameGrid.value ? "catalog-game-heading" : "topup-catalog-header")}" data-v-075a3456><h1 data-v-075a3456>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common.games"))}</h1>`);
				if (!termSync.value) _push(`<p data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.001"))}</p>`);
				else _push(`<!---->`);
				_push(`</header>`);
			} else if (!__props.signedIn) _push(ssrRenderComponent(MarketHero_default, {
				market: "social",
				title: unref(snapshot)?.translation?.title || _ctx.$t("common.services"),
				description: _ctx.$t("publicCatalog.002")
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<div class="${ssrRenderClass(__props.domain === "games" ? "topup-chooser public-topup-chooser" : "service-catalog-contents")}" data-v-075a3456>`);
			if (termSync.value?.at) {
				_push(`<p class="catalog-sync" data-v-075a3456>`);
				_push(ssrRenderComponent(unref(Clock3), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(unref(syncLabel)(unref(locale)))} <time${ssrRenderAttr("datetime", termSync.value.at)} data-v-075a3456>${ssrInterpolate(unref(thaiDate)(termSync.value.at))}</time></p>`);
			} else _push(`<!---->`);
			_push(`<div class="${ssrRenderClass(fullGameGrid.value ? "catalog-game-toolbar" : "catalog-tools")}" data-v-075a3456><label class="${ssrRenderClass({ "catalog-game-search": fullGameGrid.value })}" data-v-075a3456><span class="sr-only" data-v-075a3456>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("ui.searchGames") : _ctx.$t("socialCatalog.searchLabel"))}</span>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t(__props.domain === "games" ? "ui.searchGames" : "publicCatalog.003"))} data-v-075a3456></label>`);
			if (categories.value.length) {
				_push(`<label class="catalog-category" data-v-075a3456><span data-v-075a3456>${ssrInterpolate(_ctx.$t("portal.014"))}</span><select data-v-075a3456><option value="" data-v-075a3456${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
				ssrRenderList(categories.value, (c) => {
					_push(`<option data-v-075a3456${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}>${ssrInterpolate(c)}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			if (fullGameGrid.value) _push(`<label class="catalog-game-availability" data-v-075a3456><span class="sr-only" data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.014"))}</span><select data-v-075a3456><option${ssrRenderAttr("value", false)} data-v-075a3456${ssrIncludeBooleanAttr(Array.isArray(pricedOnly.value) ? ssrLooseContain(pricedOnly.value, false) : ssrLooseEqual(pricedOnly.value, false)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><option${ssrRenderAttr("value", true)} data-v-075a3456${ssrIncludeBooleanAttr(Array.isArray(pricedOnly.value) ? ssrLooseContain(pricedOnly.value, true) : ssrLooseEqual(pricedOnly.value, true)) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("publicCatalog.014"))}</option></select></label>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (error.value) _push(`<p role="alert" data-v-075a3456>${ssrInterpolate(error.value)}</p>`);
			else if (!rows.value) _push(`<p role="status" data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.004"))}</p>`);
			else _push(`<!---->`);
			if (fullGameGrid.value) _push(`<p class="catalog-game-count" role="status" data-v-075a3456>${ssrInterpolate(visible.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</p>`);
			else {
				_push(`<div class="${ssrRenderClass([{ "topup-game-heading": __props.domain === "games" }, "section-heading"])}" data-v-075a3456><h2 data-v-075a3456>`);
				if (__props.domain === "games") _push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
				else _push(`<!---->`);
				_push(`${ssrInterpolate(__props.domain === "games" ? _ctx.$t("common.cta") : _ctx.$t("publicCatalog.006"))}</h2>`);
				if (__props.domain === "games" && visible.value.length > 1) {
					_push(`<button type="button"${ssrRenderAttr("aria-expanded", expanded.value)} aria-controls="game-options" data-v-075a3456>${ssrInterpolate(expanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll"))} `);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button>`);
				} else if (__props.domain === "services") _push(`<span data-v-075a3456>${ssrInterpolate(visible.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</span>`);
				else _push(`<!---->`);
				_push(`</div>`);
			}
			if (__props.domain === "games" && unref(route).query.game && visible.value.length && !picked.value) _push(`<p role="status" data-v-075a3456>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
			else if (__props.domain === "games" && staleGameNotice.value) _push(`<p role="status" data-v-075a3456>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
			else if (__props.domain === "games" && !unref(route).query.game && !picked.value && visible.value.length && !visible.value.some((item) => item.price !== null && !unavailableGameIds.value.has(String(item.id)))) _push(`<p role="status" data-v-075a3456>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
			else _push(`<!---->`);
			if (fullGameGrid.value) _push(ssrRenderComponent(GameCatalogGrid_default, {
				id: "game-options",
				items: gameCards.value
			}, null, _parent));
			else {
				_push(`<section id="game-options"${ssrRenderAttr("aria-label", __props.domain === "games" ? _ctx.$t("common.cta") : _ctx.$t("publicCatalog.006"))} class="${ssrRenderClass(__props.domain === "games" ? ["game-options", { expanded: expanded.value }] : "game-card-grid")}" data-v-075a3456><!--[-->`);
				ssrRenderList(displayed.value, ({ item, artwork }) => {
					_push(`<article${ssrRenderAttr("data-game-id", __props.domain === "games" ? item.id : void 0)} class="${ssrRenderClass({
						"topup-game-card": __props.domain === "games",
						"topup-game-card--text": __props.domain === "games" && !artwork,
						"visual-card": __props.domain === "services"
					})}" data-v-075a3456>`);
					if (__props.domain === "games") {
						_push(`<!--[--><button type="button"${ssrIncludeBooleanAttr(unavailableGameIds.value.has(String(item.id))) ? " disabled" : ""}${ssrRenderAttr("aria-label", item.name + (unref(isDuplicateGame)(item.name) ? " #" + item.id : ""))}${ssrRenderAttr("title", item.name)}${ssrRenderAttr("aria-pressed", picked.value?.id === item.id)} data-v-075a3456>`);
						_push(ssrRenderComponent(OfficialGameLogo_default, {
							class: "topup-game-cover",
							logo: artwork,
							name: item.name
						}, null, _parent));
						_push(`<strong dir="auto" data-v-075a3456>${ssrInterpolate(item.name)}</strong>`);
						if (unref(isDuplicateGame)(item.name)) {
							_push(`<small dir="auto" data-v-075a3456>#${ssrInterpolate(item.id)}`);
							if (item.category) _push(`<!--[--> · ${ssrInterpolate(item.category)}<!--]-->`);
							else _push(`<!---->`);
							_push(`</small>`);
						} else _push(`<!---->`);
						if (unavailableGameIds.value.has(String(item.id))) _push(`<small class="topup-card-availability" data-v-075a3456>${ssrInterpolate(_ctx.$t("games.004"))}</small>`);
						else if (item.price !== null) _push(`<small class="topup-card-availability" data-v-075a3456>${ssrInterpolate(_ctx.$t("common.fromPrice"))} ${ssrInterpolate(unref(money)(item.price))}</small>`);
						else if ((item.synced_packages ?? 0) > 0) _push(`<small class="topup-card-availability synced-package-status" data-v-075a3456>${ssrInterpolate(unref(syncedPackagesLabel)(unref(locale), item.synced_packages))}</small>`);
						else _push(`<small class="topup-card-availability" data-v-075a3456>${ssrInterpolate(termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("publicCatalog.008"))}</small>`);
						_push(`</button>`);
						if (expanded.value && !unavailableGameIds.value.has(String(item.id))) _push(ssrRenderComponent(_component_LocaleLink, { to: unref(publicDetailRoute)("games", item.id, item.localized_slug) }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}<span class="sr-only" data-v-075a3456${_scopeId}>${ssrInterpolate(item.name)} #${ssrInterpolate(item.id)}</span>`);
								else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1), createVNode("span", { class: "sr-only" }, toDisplayString(item.name) + " #" + toDisplayString(item.id), 1)];
							}),
							_: 2
						}, _parent));
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else {
						_push(`<!--[-->`);
						_push(ssrRenderComponent(MediaCover_default, {
							src: item.image,
							alt: item.image_alt,
							title: item.name,
							credit: item.image_credit || void 0,
							kind: item.platform
						}, null, _parent));
						_push(`<div class="visual-card-body" data-v-075a3456><h2 data-v-075a3456>${ssrInterpolate(item.name)}</h2><p data-v-075a3456>${ssrInterpolate(item.category)}</p>`);
						if (item.price !== null) _push(`<p data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.007"))} ${ssrInterpolate(unref(money)(item.price))} ${ssrInterpolate(item.unit ? "/ " + item.unit : "")}</p>`);
						else _push(`<p data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.008"))}</p>`);
						_push(ssrRenderComponent(unref(Button_default), {
							class: "mt-3 w-full",
							variant: "outline",
							onClick: ($event) => {
								picked.value = item;
								open.value = true;
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.010"))}`);
								else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.010")), 1)];
							}),
							_: 2
						}, _parent));
						_push(`</div><!--]-->`);
					}
					_push(`</article>`);
				});
				_push(`<!--]--></section>`);
			}
			_push(`</div>`);
			if (__props.domain === "games" && rows.value && !visible.value.length) {
				_push(`<div class="empty-panel" data-v-075a3456><p role="status" data-v-075a3456>${ssrInterpolate(catalog.value?.length ? _ctx.$t("publicCatalog.011") : _ctx.$t("ui.noGames"))}</p>`);
				if (query.value || category.value || pricedOnly.value) _push(`<button type="button" data-v-075a3456>${ssrInterpolate(_ctx.$t("ui.clearSearch"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else if (rows.value && !visible.value.length) _push(ssrRenderComponent(EmptyPanel_default, {
				title: _ctx.$t("publicCatalog.011"),
				description: _ctx.$t("publicCatalog.012"),
				to: "/games",
				action: _ctx.$t("publicCatalog.013")
			}, null, _parent));
			else _push(`<!---->`);
			if (__props.domain === "games" && picked.value) {
				_push(`<div class="topup-flow public-topup-flow" data-v-075a3456><ol class="topup-steps" role="list"${ssrRenderAttr("aria-label", _ctx.$t("common.guides"))} data-v-075a3456><li${ssrRenderAttr("aria-current", !detail.value ? "step" : void 0)} data-v-075a3456><span class="topup-step-number" aria-hidden="true" data-v-075a3456>1</span>`);
				_push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
				_push(`${ssrInterpolate(_ctx.$t("common.cta"))}</li><li${ssrRenderAttr("aria-current", detail.value ? "step" : void 0)} data-v-075a3456><span class="topup-step-number" aria-hidden="true" data-v-075a3456>2</span>`);
				_push(ssrRenderComponent(unref(PackageOpen), { "aria-hidden": "true" }, null, _parent));
				_push(`${ssrInterpolate(_ctx.$t(detail.value?.packages.length ? "storefront.014" : "ui.package"))}</li><li data-v-075a3456><span class="topup-step-number" aria-hidden="true" data-v-075a3456>3</span>`);
				_push(ssrRenderComponent(unref(Info), { "aria-hidden": "true" }, null, _parent));
				_push(`${ssrInterpolate(_ctx.$t("common.details"))}</li></ol><section tabindex="-1" class="surface topup-selection topup-panel" aria-labelledby="selected-game" data-v-075a3456><header class="topup-game-summary"${ssrRenderAttr("data-game-id", picked.value.id)} data-v-075a3456>`);
				_push(ssrRenderComponent(OfficialGameLogo_default, {
					class: "topup-summary-logo",
					logo: selectedLogo.value,
					name: picked.value.name
				}, null, _parent));
				_push(`<div class="topup-summary-copy" data-v-075a3456><h2 id="selected-game" dir="auto" data-v-075a3456>${ssrInterpolate(picked.value.name)}</h2>`);
				if (selectedLogo.value?.owner_name) _push(`<small data-v-075a3456>${ssrInterpolate(selectedLogo.value.owner_name)}</small>`);
				else _push(`<!---->`);
				if (unref(isDuplicateGame)(picked.value.name)) {
					_push(`<small dir="auto" data-v-075a3456>#${ssrInterpolate(picked.value.id)}`);
					if (picked.value.category) _push(`<!--[--> · ${ssrInterpolate(picked.value.category)}<!--]-->`);
					else _push(`<!---->`);
					_push(`</small>`);
				} else _push(`<!---->`);
				if (detail.value?.description) _push(`<p dir="auto" data-v-075a3456>${ssrInterpolate(detail.value.description)}</p>`);
				else _push(`<!---->`);
				_push(`</div></header>`);
				if (detailError.value) _push(`<div data-v-075a3456><p role="alert" data-v-075a3456>${ssrInterpolate(detailError.value)}</p><button type="button" data-v-075a3456>${ssrInterpolate(_ctx.$t("ui.retry"))}</button></div>`);
				else if (!detail.value) _push(`<p role="status" data-v-075a3456>${ssrInterpolate(_ctx.$t("publicCatalog.016"))}</p>`);
				else {
					_push(`<!--[-->`);
					if (detail.value.packages.length) {
						_push(`<fieldset class="topup-fieldset" data-v-075a3456><legend class="topup-step-label" data-v-075a3456><span class="topup-step-number" aria-hidden="true" data-v-075a3456>2</span>${ssrInterpolate(_ctx.$t("storefront.014"))}</legend><div class="package-options" data-v-075a3456><!--[-->`);
						ssrRenderList(detail.value.packages, (pack) => {
							_push(`<div class="topup-package" data-v-075a3456><input${ssrRenderAttr("id", "topup-package-" + pack.id)}${ssrIncludeBooleanAttr(ssrLooseEqual(packageId.value, pack.id)) ? " checked" : ""} class="sr-only" type="radio" name="topup-package"${ssrRenderAttr("value", pack.id)} data-v-075a3456>`);
							if (pack.image) {
								_push(`<div class="topup-package-media" data-v-075a3456>`);
								_push(ssrRenderComponent(MediaCover_default, {
									src: pack.image,
									alt: pack.image_alt,
									title: pack.name,
									credit: pack.image_credit,
									sizes: "auto, (max-width: 540px) 45vw, 12rem",
									contain: "",
									"compact-missing": ""
								}, null, _parent));
								_push(`</div>`);
							} else _push(`<!---->`);
							if (pack.id === packageId.value) {
								_push(`<span class="topup-package-mark" aria-hidden="true" data-v-075a3456>`);
								_push(ssrRenderComponent(unref(Check), { size: 13 }, null, _parent));
								_push(`</span>`);
							} else _push(`<!---->`);
							_push(`<label${ssrRenderAttr("for", "topup-package-" + pack.id)} data-v-075a3456><span dir="auto" data-v-075a3456>${ssrInterpolate(pack.name)}</span><strong dir="auto" data-v-075a3456>${ssrInterpolate(unref(money)(pack.retail))}</strong></label></div>`);
						});
						_push(`<!--]--></div></fieldset>`);
					} else _push(`<div class="topup-package-notice" data-v-075a3456><h3 class="topup-step-label" data-v-075a3456><span class="topup-step-number" aria-hidden="true" data-v-075a3456>2</span>${ssrInterpolate(_ctx.$t("ui.package"))}</h3><p role="status" class="${ssrRenderClass({ "synced-package-status": syncedPackageCount.value > 0 })}" data-v-075a3456>${ssrInterpolate(syncedPackageCount.value > 0 ? unref(syncedPackagesLabel)(unref(locale), syncedPackageCount.value) : termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("gameDetail.001"))}</p></div>`);
					_push(`<!--]-->`);
				}
				_push(`<footer class="topup-actions" data-v-075a3456>`);
				if (packageRoute.value) _push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(ssrRenderComponent(_component_LocaleLink, {
							class: "topup-primary-action",
							to: packageRoute.value
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(Info), {
										size: 18,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`${ssrInterpolate(_ctx.$t("common.details"))} `);
									_push(ssrRenderComponent(unref(ChevronRight), {
										size: 16,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [
									createVNode(unref(Info), {
										size: 18,
										"aria-hidden": "true"
									}),
									createTextVNode(toDisplayString(_ctx.$t("common.details")) + " ", 1),
									createVNode(unref(ChevronRight), {
										size: 16,
										"aria-hidden": "true"
									})
								];
							}),
							_: 1
						}, _parent, _scopeId));
						else return [createVNode(_component_LocaleLink, {
							class: "topup-primary-action",
							to: packageRoute.value
						}, {
							default: withCtx(() => [
								createVNode(unref(Info), {
									size: 18,
									"aria-hidden": "true"
								}),
								createTextVNode(toDisplayString(_ctx.$t("common.details")) + " ", 1),
								createVNode(unref(ChevronRight), {
									size: 16,
									"aria-hidden": "true"
								})
							]),
							_: 1
						}, 8, ["to"])];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				if (detail.value?.packages.length && !__props.signedIn && !termSync.value) _push(ssrRenderComponent(unref(Button_default), {
					"as-child": "",
					variant: "outline"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: {
							path: "/login",
							query: { game: picked.value.id }
						} }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("common.login"))}`);
								else return [createTextVNode(toDisplayString(_ctx.$t("common.login")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
						else return [createVNode(_component_LocaleLink, { to: {
							path: "/login",
							query: { game: picked.value.id }
						} }, {
							default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("common.login")), 1)]),
							_: 1
						}, 8, ["to"])];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</footer></section></div>`);
			} else _push(`<!---->`);
			if (__props.domain === "services" && picked.value) _push(ssrRenderComponent(unref(ServicePreviewDialog), {
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event,
				picked: picked.value
			}, null, _parent));
			else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/PublicCatalog.vue
var PublicCatalog_exports = /* @__PURE__ */ __exportAll({ default: () => PublicCatalog_default });
var _sfc_setup = PublicCatalog_vue_vue_type_script_setup_true_lang_default.setup;
PublicCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/PublicCatalog.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PublicCatalog_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PublicCatalog_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-075a3456"]]);
export { PublicCatalog_exports as n, PublicCatalog_default as t };
