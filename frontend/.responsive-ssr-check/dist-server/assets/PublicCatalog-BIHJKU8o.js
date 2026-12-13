import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, createVNode, defineComponent, nextTick, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { Check, ChevronRight, Clock3, Gamepad2, Search } from "lucide-vue-next";
import { A as money, D as publicDetailRoute, F as useI18n, O as api, S as usePublicData, a as EmptyPanel_default, h as unavailableLabel, l as MediaCover_default, m as syncedPackagesLabel, o as Button_default, p as syncLabel, r as thaiDate, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { useRoute } from "vue-router";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default } from "./dialog-SoxxD3pG.js";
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
		const props = __props;
		const { t, locale } = useI18n();
		const route = useRoute();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const category = ref("");
		const snapshot = usePublicData();
		const fetchedCatalog = ref();
		const catalogData = computed(() => snapshot.value?.catalog ?? props.catalogFallback ?? fetchedCatalog.value);
		const rows = computed(() => catalogData.value?.[props.domain]);
		const termSync = computed(() => props.domain === "games" ? catalogData.value?.term_sync : void 0);
		const error = ref("");
		const picked = ref();
		const detail = ref();
		const banner = computed(() => detail.value?.assets?.find((asset) => asset.role === "banner"));
		const selectedCover = computed(() => detail.value?.image === void 0 ? picked.value : detail.value);
		const packageId = ref();
		const detailError = ref("");
		const open = ref(false);
		const expanded = ref(false);
		const panel = ref();
		let revision = 0;
		const catalog = computed(() => props.signedIn || termSync.value ? rows.value?.filter((row) => row.source === "live") : rows.value);
		const visible = computed(() => catalog.value?.filter((x) => (!category.value || (x.category || x.platform) === category.value) && [
			x.name,
			x.category,
			x.platform
		].join(" ").toLowerCase().includes(query.value.trim().toLowerCase())) || []);
		const categories = computed(() => [...new Set(catalog.value?.map((x) => x.category || x.platform).filter((x) => !!x) || [])]);
		const isDuplicateGame = (name) => (catalog.value?.filter((item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase()).length ?? 0) > 1;
		const packageRoute = computed(() => picked.value && {
			...publicDetailRoute("games", picked.value.id, picked.value.localized_slug),
			hash: packageId.value ? "#package-" + packageId.value : ""
		});
		function resetSelection() {
			revision++;
			picked.value = void 0;
			packageId.value = void 0;
			detail.value = void 0;
			detailError.value = "";
		}
		async function pick(item, focus = true) {
			const showPanel = focus && (expanded.value || !!termSync.value);
			expanded.value = false;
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
				packageId.value = data.packages[0]?.id;
			} catch (failure) {
				if (request === revision) detailError.value = failure.message;
			}
		}
		function selectInitialGame() {
			if (props.domain !== "games") return;
			resetSelection();
			const selected = route.query.game ? visible.value.find((item) => String(item.id) === route.query.game) : visible.value.find((item) => item.price !== null) ?? visible.value.find((item) => (item.synced_packages ?? 0) > 0);
			if (selected) pick(selected, false);
		}
		onMounted(async () => {
			if (!catalogData.value) try {
				fetchedCatalog.value = await api("market/catalog");
			} catch (failure) {
				if (!catalogData.value) error.value = failure.message;
			}
			else selectInitialGame();
		});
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
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (!__props.signedIn) {
				_push(`<div class="${ssrRenderClass([{ "topup-hero": __props.domain === "games" }, "catalog-heading"])}" data-v-77178404><p class="eyebrow" data-v-77178404>${ssrInterpolate(__props.domain === "games" ? "SOCIALONE GAME STORE" : "CONNECT YOUR DIGITAL WORLD")}</p><h1 data-v-77178404>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common." + __props.domain))}</h1>`);
				if (!termSync.value) _push(`<p data-v-77178404>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("publicCatalog.001") : _ctx.$t("publicCatalog.002"))}</p>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			if (termSync.value?.at) {
				_push(`<p class="catalog-sync" data-v-77178404>`);
				_push(ssrRenderComponent(unref(Clock3), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(unref(syncLabel)(unref(locale)))} <time${ssrRenderAttr("datetime", termSync.value.at)} data-v-77178404>${ssrInterpolate(unref(thaiDate)(termSync.value.at))}</time></p>`);
			} else _push(`<!---->`);
			_push(`<div class="catalog-tools" data-v-77178404><label data-v-77178404><span class="sr-only" data-v-77178404>${ssrInterpolate(__props.domain === "games" ? _ctx.$t("ui.searchGames") : _ctx.$t("common.search") + _ctx.$t("providerCatalog.003"))}</span>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("publicCatalog.003"))} data-v-77178404></label>`);
			if (categories.value.length) {
				_push(`<label data-v-77178404>${ssrInterpolate(_ctx.$t("portal.014"))} <select data-v-77178404><option value="" data-v-77178404${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
				ssrRenderList(categories.value, (c) => {
					_push(`<option data-v-77178404${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}>${ssrInterpolate(c)}</option>`);
				});
				_push(`<!--]--></select></label>`);
			} else _push(`<!---->`);
			_push(`</div>`);
			if (error.value) _push(`<p role="alert" data-v-77178404>${ssrInterpolate(error.value)}</p>`);
			else if (!rows.value) _push(`<p role="status" data-v-77178404>${ssrInterpolate(_ctx.$t("publicCatalog.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<div class="section-heading" data-v-77178404><h2 data-v-77178404>`);
			if (__props.domain === "games") _push(ssrRenderComponent(unref(Gamepad2), { "aria-hidden": "true" }, null, _parent));
			else _push(`<!---->`);
			_push(`${ssrInterpolate(__props.domain === "games" ? _ctx.$t("common.cta") : _ctx.$t("publicCatalog.006"))}</h2>`);
			if (__props.domain === "games" && visible.value.length > 1) {
				_push(`<button type="button"${ssrRenderAttr("aria-expanded", expanded.value)} aria-controls="game-options" data-v-77178404>${ssrInterpolate(expanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll"))} (${ssrInterpolate(visible.value.length)}) `);
				_push(ssrRenderComponent(unref(ChevronRight), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button>`);
			} else _push(`<span data-v-77178404>${ssrInterpolate(visible.value.length)} ${ssrInterpolate(_ctx.$t("assetManager.002"))}</span>`);
			_push(`</div>`);
			if (__props.domain === "games" && unref(route).query.game && visible.value.length && !picked.value) _push(`<p role="status" data-v-77178404>${ssrInterpolate(_ctx.$t("games.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<section id="game-options"${ssrRenderAttr("aria-label", __props.domain === "games" ? _ctx.$t("common.cta") : _ctx.$t("publicCatalog.006"))} class="${ssrRenderClass(__props.domain === "games" ? ["game-options", { expanded: expanded.value }] : "game-card-grid")}" data-v-77178404><!--[-->`);
			ssrRenderList(visible.value, (item) => {
				_push(`<article class="${ssrRenderClass({
					"topup-game-card": __props.domain === "games",
					"visual-card": __props.domain === "services"
				})}" data-v-77178404>`);
				if (__props.domain === "games") {
					_push(`<!--[--><button type="button"${ssrRenderAttr("aria-pressed", picked.value?.id === item.id)} data-v-77178404>`);
					_push(ssrRenderComponent(MediaCover_default, {
						class: "topup-game-cover",
						src: item.image,
						alt: item.image_alt,
						title: item.name,
						credit: item.image_credit,
						variant: "game",
						sizes: expanded.value ? "auto, (max-width: 540px) 46vw, 11rem" : "auto, (max-width: 540px) 6.7rem, 10rem",
						"compact-missing": ""
					}, null, _parent));
					if (picked.value?.id === item.id) _push(ssrRenderComponent(unref(Check), {
						class: "chosen",
						"aria-hidden": "true"
					}, null, _parent));
					else _push(`<!---->`);
					_push(`<strong data-v-77178404>${ssrInterpolate(item.name)}</strong>`);
					if (isDuplicateGame(item.name)) _push(`<small data-v-77178404>#${ssrInterpolate(item.id)} · ${ssrInterpolate(item.category)}</small>`);
					else _push(`<!---->`);
					if (item.price !== null) _push(`<small data-v-77178404>${ssrInterpolate(_ctx.$t("common.fromPrice"))} ${ssrInterpolate(unref(money)(item.price))}</small>`);
					else if ((item.synced_packages ?? 0) > 0) _push(`<small class="synced-package-status" data-v-77178404>${ssrInterpolate(unref(syncedPackagesLabel)(unref(locale), item.synced_packages))}</small>`);
					else _push(`<small data-v-77178404>${ssrInterpolate(termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("publicCatalog.008"))}</small>`);
					_push(`</button>`);
					_push(ssrRenderComponent(_component_LocaleLink, { to: unref(publicDetailRoute)("games", item.id, item.localized_slug) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}<span class="sr-only" data-v-77178404${_scopeId}>${ssrInterpolate(item.name)} #${ssrInterpolate(item.id)}</span>`);
							else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1), createVNode("span", { class: "sr-only" }, toDisplayString(item.name) + " #" + toDisplayString(item.id), 1)];
						}),
						_: 2
					}, _parent));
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
					_push(`<div class="visual-card-body" data-v-77178404><h2 data-v-77178404>${ssrInterpolate(item.name)}</h2><p data-v-77178404>${ssrInterpolate(item.category)}</p>`);
					if (item.price !== null) _push(`<p data-v-77178404>${ssrInterpolate(_ctx.$t("publicCatalog.007"))} ${ssrInterpolate(unref(money)(item.price))} ${ssrInterpolate(item.unit ? "/ " + item.unit : "")}</p>`);
					else _push(`<p data-v-77178404>${ssrInterpolate(_ctx.$t("publicCatalog.008"))}</p>`);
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
			if (__props.domain === "games" && rows.value && !visible.value.length) {
				_push(`<div class="empty-panel" data-v-77178404><p role="status" data-v-77178404>${ssrInterpolate(catalog.value?.length ? _ctx.$t("publicCatalog.011") : _ctx.$t("ui.noGames"))}</p>`);
				if (query.value || category.value) _push(`<button type="button" data-v-77178404>${ssrInterpolate(_ctx.$t("ui.clearSearch"))}</button>`);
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
				_push(`<section tabindex="-1" class="surface topup-selection" aria-labelledby="selected-game" data-v-77178404><header data-v-77178404>`);
				if (banner.value) _push(ssrRenderComponent(MediaCover_default, {
					class: "game-banner",
					src: banner.value.url,
					alt: banner.value.alt,
					title: picked.value.name,
					credit: banner.value.owner_name,
					variant: "banner",
					sizes: "auto, (max-width: 640px) 90vw, 36rem",
					"compact-missing": ""
				}, null, _parent));
				else _push(ssrRenderComponent(MediaCover_default, {
					class: "selected-cover",
					src: selectedCover.value?.image,
					alt: selectedCover.value?.image_alt,
					title: picked.value.name,
					credit: selectedCover.value?.image_credit,
					variant: "game",
					sizes: "auto, 8rem",
					"compact-missing": ""
				}, null, _parent));
				_push(`<div data-v-77178404><h2 id="selected-game" data-v-77178404>${ssrInterpolate(picked.value.name)}</h2>`);
				if (isDuplicateGame(picked.value.name)) _push(`<small data-v-77178404>#${ssrInterpolate(picked.value.id)} · ${ssrInterpolate(picked.value.category)}</small>`);
				else _push(`<!---->`);
				if (detail.value?.description) _push(`<p data-v-77178404>${ssrInterpolate(detail.value.description)}</p>`);
				else _push(`<!---->`);
				_push(`</div></header>`);
				if (detailError.value) _push(`<div data-v-77178404><p role="alert" data-v-77178404>${ssrInterpolate(detailError.value)}</p><button type="button" data-v-77178404>${ssrInterpolate(_ctx.$t("ui.retry"))}</button></div>`);
				else if (!detail.value) _push(`<p role="status" data-v-77178404>${ssrInterpolate(_ctx.$t("publicCatalog.016"))}</p>`);
				else if (!detail.value.packages.length) _push(`<p role="status" class="${ssrRenderClass({ "synced-package-status": (picked.value.synced_packages ?? detail.value.synced_packages ?? 0) > 0 })}" data-v-77178404>${ssrInterpolate((picked.value.synced_packages ?? detail.value.synced_packages ?? 0) > 0 ? unref(syncedPackagesLabel)(unref(locale), picked.value.synced_packages ?? detail.value.synced_packages) : termSync.value ? unref(unavailableLabel)(unref(locale)) : _ctx.$t("gameDetail.001"))}</p>`);
				else {
					_push(`<!--[--><fieldset data-v-77178404><legend data-v-77178404>${ssrInterpolate(_ctx.$t("storefront.014"))}</legend><div class="package-options" data-v-77178404><!--[-->`);
					ssrRenderList(detail.value.packages, (pack) => {
						_push(`<label class="topup-package" data-v-77178404><input${ssrIncludeBooleanAttr(ssrLooseEqual(packageId.value, pack.id)) ? " checked" : ""} type="radio" name="topup-package"${ssrRenderAttr("value", pack.id)} data-v-77178404>`);
						if (pack.image) _push(ssrRenderComponent(MediaCover_default, {
							src: pack.image,
							alt: pack.image_alt,
							title: pack.name,
							credit: pack.image_credit,
							sizes: "auto, (max-width: 540px) 50vw, 12rem",
							contain: "",
							"compact-missing": ""
						}, null, _parent));
						else _push(`<!---->`);
						_push(`<span data-v-77178404>${ssrInterpolate(pack.name)}</span><strong data-v-77178404>${ssrInterpolate(unref(money)(pack.retail))}</strong></label>`);
					});
					_push(`<!--]--></div></fieldset><footer data-v-77178404>`);
					if (packageRoute.value) _push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: packageRoute.value }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`${ssrInterpolate(_ctx.$t("common.details"))} `);
										_push(ssrRenderComponent(unref(ChevronRight), {
											size: 16,
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
									} else return [createTextVNode(toDisplayString(_ctx.$t("common.details")) + " ", 1), createVNode(unref(ChevronRight), {
										size: 16,
										"aria-hidden": "true"
									})];
								}),
								_: 1
							}, _parent, _scopeId));
							else return [createVNode(_component_LocaleLink, { to: packageRoute.value }, {
								default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("common.details")) + " ", 1), createVNode(unref(ChevronRight), {
									size: 16,
									"aria-hidden": "true"
								})]),
								_: 1
							}, 8, ["to"])];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (!__props.signedIn && !termSync.value) _push(ssrRenderComponent(unref(Button_default), {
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
					_push(`</footer><!--]-->`);
				}
				_push(`</section>`);
			} else _push(`<!---->`);
			if (__props.domain === "services") _push(ssrRenderComponent(unref(Dialog_default), {
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(unref(DialogHeader_default), null, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) {
											_push(ssrRenderComponent(unref(DialogTitle_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(picked.value?.name)}`);
													else return [createTextVNode(toDisplayString(picked.value?.name), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
											_push(ssrRenderComponent(unref(DialogDescription_default), null, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.015"))}`);
													else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)];
												}),
												_: 1
											}, _parent, _scopeId));
										} else return [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
											_: 1
										})];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`<p data-v-77178404${_scopeId}>${ssrInterpolate(picked.value?.platform)} · ${ssrInterpolate(picked.value?.category)}<br data-v-77178404${_scopeId}>${ssrInterpolate(picked.value?.price ? unref(money)(picked.value.price) : "")} / ${ssrInterpolate(picked.value?.unit)}</p>`);
								_push(ssrRenderComponent(unref(Button_default), { "as-child": "" }, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(ssrRenderComponent(_component_LocaleLink, { to: "/login" }, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(_ctx.$t("publicCatalog.017"))}`);
												else return [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)];
											}),
											_: 1
										}, _parent, _scopeId));
										else return [createVNode(_component_LocaleLink, { to: "/login" }, {
											default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
											_: 1
										})];
									}),
									_: 1
								}, _parent, _scopeId));
							} else return [
								createVNode(unref(DialogHeader_default), null, {
									default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
										_: 1
									}), createVNode(unref(DialogDescription_default), null, {
										default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
										_: 1
									})]),
									_: 1
								}),
								createVNode("p", null, [
									createTextVNode(toDisplayString(picked.value?.platform) + " · " + toDisplayString(picked.value?.category), 1),
									createVNode("br"),
									createTextVNode(toDisplayString(picked.value?.price ? unref(money)(picked.value.price) : "") + " / " + toDisplayString(picked.value?.unit), 1)
								]),
								createVNode(unref(Button_default), { "as-child": "" }, {
									default: withCtx(() => [createVNode(_component_LocaleLink, { to: "/login" }, {
										default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
										_: 1
									})]),
									_: 1
								})
							];
						}),
						_: 1
					}, _parent, _scopeId));
					else return [createVNode(unref(DialogContent_default), { class: "max-h-[85vh] overflow-y-auto" }, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(picked.value?.name), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.015")), 1)]),
									_: 1
								})]),
								_: 1
							}),
							createVNode("p", null, [
								createTextVNode(toDisplayString(picked.value?.platform) + " · " + toDisplayString(picked.value?.category), 1),
								createVNode("br"),
								createTextVNode(toDisplayString(picked.value?.price ? unref(money)(picked.value.price) : "") + " / " + toDisplayString(picked.value?.unit), 1)
							]),
							createVNode(unref(Button_default), { "as-child": "" }, {
								default: withCtx(() => [createVNode(_component_LocaleLink, { to: "/login" }, {
									default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("publicCatalog.017")), 1)]),
									_: 1
								})]),
								_: 1
							})
						]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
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
var PublicCatalog_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PublicCatalog_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-77178404"]]);
export { PublicCatalog_exports as n, PublicCatalog_default as t };
