import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, nextTick, onMounted, openBlock, ref, renderList, toDisplayString, unref, useSSRContext, vModelSelect, watch, withCtx, withDirectives } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { BadgeCheck, ChevronRight, Grid2X2, Layers3, Network, Search, ShieldCheck, SlidersHorizontal } from "lucide-vue-next";
import { F as priceReviewLabel, G as money, N as matchesSocialOfferSearch, U as api, V as _plugin_vue_export_helper_default, W as displayLocale, et as usePublicData, p as Button_default, tt as useI18n } from "../entry-server.js";
import { useRoute } from "vue-router";
import { t as MarketHero_default } from "./MarketHero-BJS7l_Mf.js";
import { t as PlatformIcon_default } from "./social-catalog-5koG5ea-.js";
import { t as ResponsiveFilters_default } from "./ResponsiveFilters-BHgXQH-9.js";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default } from "./dialog-BTXJkrVp.js";
// src/pages/SocialCatalog.vue?vue&type=script&setup=true&lang.ts
var pageSize = 12;
var SocialCatalog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SocialCatalog",
	__ssrInlineRender: true,
	setup(__props) {
		const route = useRoute();
		const { locale, t } = useI18n();
		const snapshot = usePublicData();
		const fallback = ref();
		const error = ref("");
		const searchInput = ref();
		const query = ref(typeof route.query.q === "string" ? route.query.q : "");
		const exactId = ref(route.query.exact_id === "true");
		const platform = ref("");
		const platformsExpanded = ref(false);
		const category = ref("");
		const serviceId = ref("");
		const minPrice = ref("");
		const minPriceError = ref("");
		const maxPrice = ref("");
		const maxPriceError = ref("");
		const priceSort = ref("");
		const page = ref(1);
		const hasFilters = computed(() => Boolean(query.value || exactId.value || platform.value || category.value || serviceId.value || minPrice.value || maxPrice.value || minPriceError.value || maxPriceError.value || priceSort.value));
		const picked = ref();
		const open = ref(false);
		let detailButton;
		const catalog = computed(() => snapshot.value?.catalog ?? fallback.value);
		const rows = computed(() => catalog.value?.services);
		const catalogRows = computed(() => (rows.value ?? []).filter((x) => x.catalog_visible !== false));
		const platforms = computed(() => [...new Set(catalogRows.value.map((x) => x.platform))].sort());
		const platformRows = computed(() => catalogRows.value.filter((x) => !platform.value || x.platform === platform.value));
		const categories = computed(() => [...new Set(platformRows.value.map((x) => x.category))].sort());
		const serviceOptions = computed(() => platformRows.value.filter((x) => !category.value || x.category === category.value).slice().sort((a, b) => a.name.localeCompare(b.name) || a.service_id.localeCompare(b.service_id)));
		const offerPrice = (offer) => offer.pricing_verified === false ? null : offer.price;
		const hasPrices = computed(() => rows.value?.some((offer) => offerPrice(offer) !== null));
		const filtered = computed(() => {
			const floor = minPrice.value && !minPriceError.value ? Number(minPrice.value) : null;
			const ceiling = maxPrice.value && !maxPriceError.value ? Number(maxPrice.value) : null;
			const matches = platformRows.value.filter((offer) => {
				const price = offerPrice(offer);
				return (!category.value || offer.category === category.value) && (!serviceId.value || offer.id === serviceId.value) && (floor === null || price !== null && price / 100 >= floor) && (ceiling === null || price !== null && price / 100 <= ceiling) && matchesSocialOfferSearch(offer, query.value, exactId.value);
			});
			if (!priceSort.value) return matches;
			const direction = priceSort.value === "asc" ? 1 : -1;
			return matches.sort((a, b) => {
				const first = offerPrice(a), second = offerPrice(b);
				if (first === null || second === null) return Number(first === null) - Number(second === null);
				return direction * (first - second);
			});
		});
		const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)));
		const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));
		watch(platform, () => {
			category.value = "";
			serviceId.value = "";
		});
		watch(category, () => {
			serviceId.value = "";
		});
		watch([
			platform,
			category,
			serviceId,
			query,
			exactId,
			minPrice,
			maxPrice,
			minPriceError,
			maxPriceError,
			priceSort
		], () => {
			page.value = 1;
		});
		watch(pageCount, (count) => {
			if (page.value > count) page.value = count;
		});
		watch([() => route.query.q, () => route.query.exact_id], ([value, exact]) => {
			clearFilters();
			query.value = typeof value === "string" ? value : "";
			exactId.value = exact === "true";
		});
		const number = (value) => new Intl.NumberFormat(displayLocale()).format(value);
		const displayPrice = (offer) => {
			const price = offerPrice(offer);
			return price === null ? priceReviewLabel(locale.value) : money(price);
		};
		const displayRate = (offer) => offer.rate_unit === null || offerPrice(offer) === null ? displayPrice(offer) : `${displayPrice(offer)} ${t("socialCatalog.008")} ${number(offer.rate_unit)} ${t("socialCatalog.unit")}`;
		const heroTrust = computed(() => {
			if (!rows.value) return void 0;
			const catalogOnly = {
				icon: ShieldCheck,
				label: t("socialCatalog.018")
			};
			return [{
				icon: Network,
				label: t("socialCatalog.resultsCount", { count: number(rows.value.length) })
			}, catalogOnly];
		});
		function pick(item, event) {
			detailButton = event.currentTarget;
			picked.value = item;
			open.value = true;
		}
		function restoreDetailFocus(event) {
			event.preventDefault();
			if (detailButton?.isConnected) detailButton.focus();
			else searchInput.value?.focus();
			detailButton = void 0;
		}
		function updatePriceLimit(event, bound) {
			const input = event.currentTarget;
			if (bound === "min") {
				minPrice.value = input.value;
				minPriceError.value = input.validationMessage;
			} else {
				maxPrice.value = input.value;
				maxPriceError.value = input.validationMessage;
			}
		}
		function clearFilters() {
			platform.value = "";
			category.value = "";
			serviceId.value = "";
			query.value = "";
			exactId.value = false;
			minPrice.value = "";
			minPriceError.value = "";
			maxPrice.value = "";
			maxPriceError.value = "";
			priceSort.value = "";
			page.value = 1;
		}
		async function resetFromButton() {
			clearFilters();
			await nextTick();
			searchInput.value?.focus();
		}
		onMounted(async () => {
			if (snapshot.value) return;
			try {
				fallback.value = await api("market/catalog");
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[-->`);
			_push(ssrRenderComponent(MarketHero_default, {
				class: "social-catalog-hero",
				market: "social",
				title: unref(snapshot)?.translation?.title || _ctx.$t("socialCatalog.001"),
				description: _ctx.$t("socialCatalog.002"),
				trust: heroTrust.value,
				"trust-class": "social-hero-meta"
			}, null, _parent));
			_push(`<div class="social-catalog-shell" data-v-43ee36a6>`);
			if (platforms.value.length) {
				_push(`<div class="social-platform-heading" data-v-43ee36a6><p data-v-43ee36a6>`);
				_push(ssrRenderComponent(unref(Layers3), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(_ctx.$t("socialCatalog.platformLabel"))}</p>`);
				if (platforms.value.length > 2) _push(ssrRenderComponent(unref(Button_default), {
					class: "social-platform-toggle",
					type: "button",
					variant: "ghost",
					"aria-controls": "social-platform-options",
					"aria-expanded": platformsExpanded.value,
					onClick: ($event) => platformsExpanded.value = !platformsExpanded.value
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(platformsExpanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll"))} `);
							_push(ssrRenderComponent(unref(ChevronRight), {
								class: "social-platform-toggle-arrow",
								size: 17,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(platformsExpanded.value ? _ctx.$t("common.close") : _ctx.$t("ui.viewAll")) + " ", 1), createVNode(unref(ChevronRight), {
							class: "social-platform-toggle-arrow",
							size: 17,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			if (platforms.value.length) {
				_push(`<div id="social-platform-options" class="platform-filters" role="group"${ssrRenderAttr("data-expanded", platformsExpanded.value)}${ssrRenderAttr("aria-label", _ctx.$t("socialCatalog.platformLabel"))} data-v-43ee36a6>`);
				_push(ssrRenderComponent(unref(Button_default), {
					class: "social-platform-tile",
					type: "button",
					variant: "outline",
					"aria-pressed": !platform.value,
					onClick: ($event) => platform.value = ""
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<span class="social-all-platforms-icon" aria-hidden="true" data-v-43ee36a6${_scopeId}>`);
							_push(ssrRenderComponent(unref(Grid2X2), { size: 24 }, null, _parent, _scopeId));
							_push(`</span><span data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.006"))}</span>`);
						} else return [createVNode("span", {
							class: "social-all-platforms-icon",
							"aria-hidden": "true"
						}, [createVNode(unref(Grid2X2), { size: 24 })]), createVNode("span", null, toDisplayString(_ctx.$t("socialCatalog.006")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<!--[-->`);
				ssrRenderList(platforms.value, (value) => {
					_push(ssrRenderComponent(unref(Button_default), {
						key: value,
						class: "social-platform-tile",
						"data-brand": value,
						type: "button",
						variant: "outline",
						"aria-pressed": platform.value === value,
						onClick: ($event) => platform.value = value
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) {
								_push(ssrRenderComponent(PlatformIcon_default, { platform: value }, null, _parent, _scopeId));
								_push(`<span dir="auto" data-v-43ee36a6${_scopeId}>${ssrInterpolate(value)}</span>`);
							} else return [createVNode(PlatformIcon_default, { platform: value }, null, 8, ["platform"]), createVNode("span", { dir: "auto" }, toDisplayString(value), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			_push(`<div class="social-catalog-layout" data-v-43ee36a6><section class="social-filters"${ssrRenderAttr("aria-label", _ctx.$t("socialCatalog.003"))} data-v-43ee36a6>`);
			if (rows.value?.length) {
				_push(`<p class="social-filter-heading" data-v-43ee36a6>`);
				_push(ssrRenderComponent(unref(SlidersHorizontal), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(_ctx.$t("socialCatalog.003"))}</p>`);
			} else _push(`<!---->`);
			_push(`<div class="social-search" data-v-43ee36a6>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<label data-v-43ee36a6><span class="sr-only" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.searchLabel"))}</span><input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", _ctx.$t("socialCatalog.004"))} data-v-43ee36a6></label></div>`);
			_push(ssrRenderComponent(ResponsiveFilters_default, { title: _ctx.$t("socialCatalog.003") }, {
				default: withCtx(({ close }, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<div class="social-filter-controls" data-v-43ee36a6${_scopeId}><label class="social-category" data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.categoryLabel"))}<select${ssrRenderAttr("aria-label", _ctx.$t("socialCatalog.categoryLabel"))} data-v-43ee36a6${_scopeId}><option value="" data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.005"))}</option><!--[-->`);
						ssrRenderList(categories.value, (value) => {
							_push(`<option data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, null) : ssrLooseEqual(category.value, null)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(value)}</option>`);
						});
						_push(`<!--]--></select></label>`);
						if (serviceOptions.value.length) {
							_push(`<label class="social-category social-service-filter" data-v-43ee36a6${_scopeId}><span data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("adminCenter.menu.services"))}</span><select${ssrRenderAttr("aria-label", _ctx.$t("adminCenter.menu.services"))} data-v-43ee36a6${_scopeId}><option value="" data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(serviceId.value) ? ssrLooseContain(serviceId.value, "") : ssrLooseEqual(serviceId.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("common.all"))}</option><!--[-->`);
							ssrRenderList(serviceOptions.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item.id)} data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(serviceId.value) ? ssrLooseContain(serviceId.value, item.id) : ssrLooseEqual(serviceId.value, item.id)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item.name)} · #${ssrInterpolate(item.service_id)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (hasPrices.value) {
							_push(`<div class="social-price-controls" data-v-43ee36a6${_scopeId}><label class="social-price-filter" data-v-43ee36a6${_scopeId}><span data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("common.gameAccountMinimumPrice"))} (THB)</span><input name="minPrice" type="number" inputmode="decimal" min="0" step="0.01"${ssrRenderAttr("value", minPrice.value)}${ssrRenderAttr("aria-invalid", Boolean(minPriceError.value))}${ssrRenderAttr("aria-describedby", minPriceError.value ? "social-min-price-error" : void 0)} data-v-43ee36a6${_scopeId}></label><label class="social-price-filter" data-v-43ee36a6${_scopeId}><span data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("common.gameAccountMaximumPrice"))} (THB)</span><input name="maxPrice" type="number" inputmode="decimal" min="0" step="0.01"${ssrRenderAttr("value", maxPrice.value)}${ssrRenderAttr("aria-invalid", Boolean(maxPriceError.value))}${ssrRenderAttr("aria-describedby", maxPriceError.value ? "social-max-price-error" : void 0)} data-v-43ee36a6${_scopeId}></label><label class="social-category" data-v-43ee36a6${_scopeId}><span data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.016"))}</span><select name="priceSort" data-v-43ee36a6${_scopeId}><option value="" data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(priceSort.value) ? ssrLooseContain(priceSort.value, "") : ssrLooseEqual(priceSort.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("affiliateMarketplace.filters.sort"))}</option><option value="asc" data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(priceSort.value) ? ssrLooseContain(priceSort.value, "asc") : ssrLooseEqual(priceSort.value, "asc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("affiliateMarketplace.filters.priceAsc"))}</option><option value="desc" data-v-43ee36a6${ssrIncludeBooleanAttr(Array.isArray(priceSort.value) ? ssrLooseContain(priceSort.value, "desc") : ssrLooseEqual(priceSort.value, "desc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(_ctx.$t("affiliateMarketplace.filters.priceDesc"))}</option></select></label>`);
							if (minPriceError.value) _push(`<small id="social-min-price-error" role="alert" data-v-43ee36a6${_scopeId}>${ssrInterpolate(minPriceError.value)}</small>`);
							else _push(`<!---->`);
							if (maxPriceError.value) _push(`<small id="social-max-price-error" role="alert" data-v-43ee36a6${_scopeId}>${ssrInterpolate(maxPriceError.value)}</small>`);
							else _push(`<!---->`);
							_push(`</div>`);
						} else _push(`<!---->`);
						if (hasFilters.value) _push(ssrRenderComponent(unref(Button_default), {
							class: "social-reset",
							type: "button",
							variant: "outline",
							onClick: ($event) => {
								resetFromButton();
								close();
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(_ctx.$t("socialCatalog.015"))}`);
								else return [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.015")), 1)];
							}),
							_: 2
						}, _parent, _scopeId));
						else _push(`<!---->`);
						_push(`</div>`);
					} else return [createVNode("div", { class: "social-filter-controls" }, [
						createVNode("label", { class: "social-category" }, [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.categoryLabel")), 1), withDirectives(createVNode("select", {
							"onUpdate:modelValue": ($event) => category.value = $event,
							"aria-label": _ctx.$t("socialCatalog.categoryLabel")
						}, [createVNode("option", { value: "" }, toDisplayString(_ctx.$t("socialCatalog.005")), 1), (openBlock(true), createBlock(Fragment, null, renderList(categories.value, (value) => {
							return openBlock(), createBlock("option", { key: value }, toDisplayString(value), 1);
						}), 128))], 8, ["onUpdate:modelValue", "aria-label"]), [[vModelSelect, category.value]])]),
						serviceOptions.value.length ? (openBlock(), createBlock("label", {
							key: 0,
							class: "social-category social-service-filter"
						}, [createVNode("span", null, toDisplayString(_ctx.$t("adminCenter.menu.services")), 1), withDirectives(createVNode("select", {
							"onUpdate:modelValue": ($event) => serviceId.value = $event,
							"aria-label": _ctx.$t("adminCenter.menu.services")
						}, [createVNode("option", { value: "" }, toDisplayString(_ctx.$t("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(serviceOptions.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item.id,
								value: item.id
							}, toDisplayString(item.name) + " · #" + toDisplayString(item.service_id), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue", "aria-label"]), [[vModelSelect, serviceId.value]])])) : createCommentVNode("", true),
						hasPrices.value ? (openBlock(), createBlock("div", {
							key: 1,
							class: "social-price-controls"
						}, [
							createVNode("label", { class: "social-price-filter" }, [createVNode("span", null, toDisplayString(_ctx.$t("common.gameAccountMinimumPrice")) + " (THB)", 1), createVNode("input", {
								name: "minPrice",
								type: "number",
								inputmode: "decimal",
								min: "0",
								step: "0.01",
								value: minPrice.value,
								"aria-invalid": Boolean(minPriceError.value),
								"aria-describedby": minPriceError.value ? "social-min-price-error" : void 0,
								onInput: ($event) => updatePriceLimit($event, "min")
							}, null, 40, [
								"value",
								"aria-invalid",
								"aria-describedby",
								"onInput"
							])]),
							createVNode("label", { class: "social-price-filter" }, [createVNode("span", null, toDisplayString(_ctx.$t("common.gameAccountMaximumPrice")) + " (THB)", 1), createVNode("input", {
								name: "maxPrice",
								type: "number",
								inputmode: "decimal",
								min: "0",
								step: "0.01",
								value: maxPrice.value,
								"aria-invalid": Boolean(maxPriceError.value),
								"aria-describedby": maxPriceError.value ? "social-max-price-error" : void 0,
								onInput: ($event) => updatePriceLimit($event, "max")
							}, null, 40, [
								"value",
								"aria-invalid",
								"aria-describedby",
								"onInput"
							])]),
							createVNode("label", { class: "social-category" }, [createVNode("span", null, toDisplayString(_ctx.$t("socialCatalog.016")), 1), withDirectives(createVNode("select", {
								"onUpdate:modelValue": ($event) => priceSort.value = $event,
								name: "priceSort"
							}, [
								createVNode("option", { value: "" }, toDisplayString(_ctx.$t("affiliateMarketplace.filters.sort")), 1),
								createVNode("option", { value: "asc" }, toDisplayString(_ctx.$t("affiliateMarketplace.filters.priceAsc")), 1),
								createVNode("option", { value: "desc" }, toDisplayString(_ctx.$t("affiliateMarketplace.filters.priceDesc")), 1)
							], 8, ["onUpdate:modelValue"]), [[vModelSelect, priceSort.value]])]),
							minPriceError.value ? (openBlock(), createBlock("small", {
								key: 0,
								id: "social-min-price-error",
								role: "alert"
							}, toDisplayString(minPriceError.value), 1)) : createCommentVNode("", true),
							maxPriceError.value ? (openBlock(), createBlock("small", {
								key: 1,
								id: "social-max-price-error",
								role: "alert"
							}, toDisplayString(maxPriceError.value), 1)) : createCommentVNode("", true)
						])) : createCommentVNode("", true),
						hasFilters.value ? (openBlock(), createBlock(unref(Button_default), {
							key: 2,
							class: "social-reset",
							type: "button",
							variant: "outline",
							onClick: ($event) => {
								resetFromButton();
								close();
							}
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.015")), 1)]),
							_: 1
						}, 8, ["onClick"])) : createCommentVNode("", true)
					])];
				}),
				_: 1
			}, _parent));
			_push(`</section><section class="social-catalog-results" data-v-43ee36a6>`);
			if (error.value) _push(`<p role="alert" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.loadError"))}</p>`);
			else if (!rows.value) _push(`<p role="status" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.007"))}</p>`);
			else {
				_push(`<!--[--><div class="section-heading social-results-heading" data-v-43ee36a6><h2 data-v-43ee36a6>`);
				if (rows.value.length) _push(ssrRenderComponent(unref(Layers3), {
					size: 23,
					"aria-hidden": "true"
				}, null, _parent));
				else _push(`<!---->`);
				_push(`${ssrInterpolate(_ctx.$t("socialCatalog.resultsHeading"))}</h2><span role="status" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.resultsCount", { count: number(filtered.value.length) }))}</span></div>`);
				if (visible.value.length) {
					_push(`<div class="social-offer-grid" data-v-43ee36a6><!--[-->`);
					ssrRenderList(visible.value, (item) => {
						_push(`<article class="social-offer"${ssrRenderAttr("data-brand", item.platform)} data-v-43ee36a6><div class="social-offer-top" data-v-43ee36a6><svg class="social-cover-pattern" viewBox="0 0 320 114" preserveAspectRatio="none" aria-hidden="true" data-v-43ee36a6><path d="M-12 111C49 41 84 87 145 73S242 8 332 22M-14 119C56 62 78 103 153 84S241 32 332 39M-18 129C64 75 88 113 162 96S246 54 337 58" data-v-43ee36a6></path><circle cx="244" cy="56" r="48" data-v-43ee36a6></circle><circle cx="244" cy="56" r="38" data-v-43ee36a6></circle></svg><span class="social-offer-platform" data-v-43ee36a6><strong dir="auto" data-v-43ee36a6>${ssrInterpolate(item.platform)}</strong></span><span class="social-offer-art" aria-hidden="true" data-v-43ee36a6>`);
						_push(ssrRenderComponent(PlatformIcon_default, { platform: item.platform }, null, _parent));
						_push(`</span></div><div class="social-offer-content" data-v-43ee36a6><h3 dir="auto" data-v-43ee36a6>${ssrInterpolate(item.name)}</h3>`);
						if (item.description) _push(`<p class="social-offer-description" dir="auto" data-v-43ee36a6>${ssrInterpolate(item.description)}</p>`);
						else _push(`<!---->`);
						_push(`<div class="social-offer-meta" data-v-43ee36a6><small dir="auto" data-v-43ee36a6>${ssrInterpolate(item.category)}</small><span class="${ssrRenderClass([item.available ? "is-available" : "is-unavailable", "social-offer-state"])}" data-v-43ee36a6>`);
						if (item.available) _push(ssrRenderComponent(unref(BadgeCheck), {
							size: 15,
							"aria-hidden": "true"
						}, null, _parent));
						else _push(ssrRenderComponent(unref(ShieldCheck), {
							size: 15,
							"aria-hidden": "true"
						}, null, _parent));
						_push(` ${ssrInterpolate(item.available ? _ctx.$t("socialCatalog.009") : _ctx.$t("socialCatalog.010"))}</span>`);
						if (item.catalog_visible !== false) _push(`<span class="social-transaction-state is-available" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.009"))}</span>`);
						else _push(`<!---->`);
						if (item.purchasable !== true) _push(`<span class="social-transaction-state is-disabled" data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.018"))}</span>`);
						else _push(`<!---->`);
						_push(`</div><div class="social-offer-footer" data-v-43ee36a6><div class="social-offer-price" data-v-43ee36a6><strong data-v-43ee36a6>${ssrInterpolate(displayPrice(item))}</strong>`);
						if (offerPrice(item) !== null && item.rate_unit !== null) _push(`<small data-v-43ee36a6>${ssrInterpolate(_ctx.$t("socialCatalog.008"))} ${ssrInterpolate(number(item.rate_unit))} ${ssrInterpolate(_ctx.$t("socialCatalog.unit"))}</small>`);
						else _push(`<!---->`);
						_push(`</div>`);
						_push(ssrRenderComponent(unref(Button_default), {
							class: "social-detail-button",
							type: "button",
							variant: "outline",
							size: "icon",
							"aria-haspopup": "dialog",
							"aria-label": [
								_ctx.$t("socialCatalog.details"),
								item.name,
								_ctx.$t("socialCatalog.serviceId", { id: item.service_id })
							].join(" · "),
							onClick: ($event) => pick(item, $event)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(ssrRenderComponent(unref(ChevronRight), {
									class: "social-detail-arrow",
									size: 17,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								else return [createVNode(unref(ChevronRight), {
									class: "social-detail-arrow",
									size: 17,
									"aria-hidden": "true"
								})];
							}),
							_: 2
						}, _parent));
						_push(`</div></div></article>`);
					});
					_push(`<!--]--></div>`);
				} else {
					_push(`<div class="empty-panel" data-v-43ee36a6>`);
					_push(ssrRenderComponent(unref(ShieldCheck), {
						size: 35,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<div data-v-43ee36a6><h3 data-v-43ee36a6>${ssrInterpolate(catalogRows.value.length ? _ctx.$t("socialCatalog.011") : _ctx.$t("socialCatalog.012"))}</h3><p data-v-43ee36a6>${ssrInterpolate(catalogRows.value.length ? _ctx.$t("socialCatalog.013") : _ctx.$t("socialCatalog.014"))}</p></div>`);
					if (catalogRows.value.length && hasFilters.value) _push(ssrRenderComponent(unref(Button_default), {
						variant: "outline",
						onClick: resetFromButton
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("socialCatalog.015"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("socialCatalog.015")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</div>`);
				}
				if (filtered.value.length > pageSize) {
					_push(`<nav class="social-pagination"${ssrRenderAttr("aria-label", _ctx.$t("common.gameAccountPagination"))} data-v-43ee36a6>`);
					_push(ssrRenderComponent(unref(Button_default), {
						type: "button",
						variant: "outline",
						disabled: page.value <= 1,
						onClick: ($event) => page.value--
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.gameAccountPreviousPage"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("common.gameAccountPreviousPage")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`<span role="status" data-v-43ee36a6><bdi data-v-43ee36a6>${ssrInterpolate(number(page.value))} / ${ssrInterpolate(number(pageCount.value))}</bdi></span>`);
					_push(ssrRenderComponent(unref(Button_default), {
						type: "button",
						variant: "outline",
						disabled: page.value >= pageCount.value,
						onClick: ($event) => page.value++
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(_ctx.$t("common.gameAccountNextPage"))}`);
							else return [createTextVNode(toDisplayString(_ctx.$t("common.gameAccountNextPage")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</nav>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			}
			_push(`</section></div></div>`);
			_push(ssrRenderComponent(unref(Dialog_default), {
				open: open.value,
				"onUpdate:open": ($event) => open.value = $event
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (picked.value) _push(ssrRenderComponent(unref(DialogContent_default), {
							class: "max-h-[85vh] overflow-y-auto [overflow-wrap:anywhere]",
							onCloseAutoFocus: restoreDetailFocus
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(DialogHeader_default), null, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) {
												_push(ssrRenderComponent(unref(DialogTitle_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) _push(`${ssrInterpolate(picked.value.name)}`);
														else return [createTextVNode(toDisplayString(picked.value.name), 1)];
													}),
													_: 1
												}, _parent, _scopeId));
												_push(ssrRenderComponent(unref(DialogDescription_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) {
															_push(`${ssrInterpolate(picked.value.platform)} · ${ssrInterpolate(picked.value.category)}`);
															if (picked.value.service_type) _push(`<!--[--> · ${ssrInterpolate(picked.value.service_type)}<!--]-->`);
															else _push(`<!---->`);
															_push(` · ${ssrInterpolate(_ctx.$t("socialCatalog.serviceId", { id: picked.value.service_id }))}`);
														} else return [
															createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category), 1),
															picked.value.service_type ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString(picked.value.service_type), 1)], 64)) : createCommentVNode("", true),
															createTextVNode(" · " + toDisplayString(_ctx.$t("socialCatalog.serviceId", { id: picked.value.service_id })), 1)
														];
													}),
													_: 1
												}, _parent, _scopeId));
											} else return [createVNode(unref(DialogTitle_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
												_: 1
											}), createVNode(unref(DialogDescription_default), null, {
												default: withCtx(() => [
													createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category), 1),
													picked.value.service_type ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString(picked.value.service_type), 1)], 64)) : createCommentVNode("", true),
													createTextVNode(" · " + toDisplayString(_ctx.$t("socialCatalog.serviceId", { id: picked.value.service_id })), 1)
												]),
												_: 1
											})];
										}),
										_: 1
									}, _parent, _scopeId));
									_push(`<p class="prose-text" data-v-43ee36a6${_scopeId}>${ssrInterpolate(picked.value.description)}</p><dl class="social-facts" data-v-43ee36a6${_scopeId}><div data-v-43ee36a6${_scopeId}><dt data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.016"))}</dt><dd data-v-43ee36a6${_scopeId}>${ssrInterpolate(displayRate(picked.value))}</dd></div><div data-v-43ee36a6${_scopeId}><dt data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.minimum"))}</dt><dd data-v-43ee36a6${_scopeId}>${ssrInterpolate(number(picked.value.minimum))}</dd></div><div data-v-43ee36a6${_scopeId}><dt data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.maximum"))}</dt><dd data-v-43ee36a6${_scopeId}>${ssrInterpolate(number(picked.value.maximum))}</dd></div><div data-v-43ee36a6${_scopeId}><dt data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.017"))}</dt><dd data-v-43ee36a6${_scopeId}>${ssrInterpolate(picked.value.purchasable === true ? picked.value.available ? _ctx.$t("socialCatalog.009") : _ctx.$t("socialCatalog.010") : _ctx.$t("socialCatalog.018"))}</dd></div></dl>`);
									if (picked.value.purchasable !== true) _push(`<p class="social-transaction-notice" data-v-43ee36a6${_scopeId}>${ssrInterpolate(_ctx.$t("socialCatalog.018"))}</p>`);
									else _push(`<!---->`);
								} else return [
									createVNode(unref(DialogHeader_default), null, {
										default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [
												createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category), 1),
												picked.value.service_type ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString(picked.value.service_type), 1)], 64)) : createCommentVNode("", true),
												createTextVNode(" · " + toDisplayString(_ctx.$t("socialCatalog.serviceId", { id: picked.value.service_id })), 1)
											]),
											_: 1
										})]),
										_: 1
									}),
									createVNode("p", { class: "prose-text" }, toDisplayString(picked.value.description), 1),
									createVNode("dl", { class: "social-facts" }, [
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.016")), 1), createVNode("dd", null, toDisplayString(displayRate(picked.value)), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.minimum")), 1), createVNode("dd", null, toDisplayString(number(picked.value.minimum)), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.maximum")), 1), createVNode("dd", null, toDisplayString(number(picked.value.maximum)), 1)]),
										createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.017")), 1), createVNode("dd", null, toDisplayString(picked.value.purchasable === true ? picked.value.available ? _ctx.$t("socialCatalog.009") : _ctx.$t("socialCatalog.010") : _ctx.$t("socialCatalog.018")), 1)])
									]),
									picked.value.purchasable !== true ? (openBlock(), createBlock("p", {
										key: 0,
										class: "social-transaction-notice"
									}, toDisplayString(_ctx.$t("socialCatalog.018")), 1)) : createCommentVNode("", true)
								];
							}),
							_: 1
						}, _parent, _scopeId));
						else _push(`<!---->`);
					} else return [picked.value ? (openBlock(), createBlock(unref(DialogContent_default), {
						key: 0,
						class: "max-h-[85vh] overflow-y-auto [overflow-wrap:anywhere]",
						onCloseAutoFocus: restoreDetailFocus
					}, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(picked.value.name), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [
										createTextVNode(toDisplayString(picked.value.platform) + " · " + toDisplayString(picked.value.category), 1),
										picked.value.service_type ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString(picked.value.service_type), 1)], 64)) : createCommentVNode("", true),
										createTextVNode(" · " + toDisplayString(_ctx.$t("socialCatalog.serviceId", { id: picked.value.service_id })), 1)
									]),
									_: 1
								})]),
								_: 1
							}),
							createVNode("p", { class: "prose-text" }, toDisplayString(picked.value.description), 1),
							createVNode("dl", { class: "social-facts" }, [
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.016")), 1), createVNode("dd", null, toDisplayString(displayRate(picked.value)), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.minimum")), 1), createVNode("dd", null, toDisplayString(number(picked.value.minimum)), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.maximum")), 1), createVNode("dd", null, toDisplayString(number(picked.value.maximum)), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(_ctx.$t("socialCatalog.017")), 1), createVNode("dd", null, toDisplayString(picked.value.purchasable === true ? picked.value.available ? _ctx.$t("socialCatalog.009") : _ctx.$t("socialCatalog.010") : _ctx.$t("socialCatalog.018")), 1)])
							]),
							picked.value.purchasable !== true ? (openBlock(), createBlock("p", {
								key: 0,
								class: "social-transaction-notice"
							}, toDisplayString(_ctx.$t("socialCatalog.018")), 1)) : createCommentVNode("", true)
						]),
						_: 1
					})) : createCommentVNode("", true)];
				}),
				_: 1
			}, _parent));
			_push(`<!--]-->`);
		};
	}
});
// src/pages/SocialCatalog.vue
var _sfc_setup = SocialCatalog_vue_vue_type_script_setup_true_lang_default.setup;
SocialCatalog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/SocialCatalog.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var SocialCatalog_default = /*#__PURE__*/ _plugin_vue_export_helper_default(SocialCatalog_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-43ee36a6"]]);
export { SocialCatalog_default as default };
