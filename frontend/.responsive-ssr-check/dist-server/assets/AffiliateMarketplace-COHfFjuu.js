import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onMounted, openBlock, reactive, ref, renderList, resolveDynamicComponent, toDisplayString, unref, useSSRContext, vModelCheckbox, vModelSelect, vModelText, watch, withCtx, withDirectives } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { createReusableTemplate } from "@vueuse/core";
import { F as useI18n, O as api, S as usePublicData, f as sampleLabel, o as Button_default, x as _plugin_vue_export_helper_default } from "../entry-server.js";
import { Armchair, Cable, Clapperboard, Cloud, ExternalLink, Gamepad2, Headphones, Keyboard, ListChecks, Monitor, Mouse, PackageSearch, PenTool, Radio, Search, ShieldCheck, SlidersHorizontal, Ticket, Tv, Users, Webcam } from "lucide-vue-next";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default, t as DialogTrigger_default } from "./dialog-SoxxD3pG.js";
// src/services/affiliate-search.ts
var normalize = (value, locale = "th") => String(value ?? "").normalize("NFKC").toLocaleLowerCase(locale);
var publicState = (offer) => offer.state === void 0 || offer.state === "published";
var finitePrice = (offer) => Number.isSafeInteger(offer.price_minor) && Number(offer.price_minor) >= 0 ? Number(offer.price_minor) : void 0;
var timestamp = (offer) => {
	const parsed = offer.last_updated ? Date.parse(offer.last_updated) : NaN;
	return Number.isFinite(parsed) ? parsed : void 0;
};
var tokenMatches = (fields, query, locale) => {
	const terms = normalize(query, locale).trim().split(/\s+/).filter(Boolean);
	if (!terms.length) return true;
	const haystack = normalize(fields.filter((value) => value !== void 0 && value !== null).join(" "), locale);
	return terms.every((term) => haystack.includes(term));
};
function compareMissingLast(left, right, direction) {
	if (left === void 0 && right === void 0) return 0;
	if (left === void 0) return 1;
	if (right === void 0) return -1;
	return (left - right) * direction;
}
function filterAffiliateOffers(offers, filters = {}) {
	const locale = filters.locale || "th";
	const category = normalize(filters.category, locale);
	const brand = normalize(filters.brand, locale);
	const merchant = normalize(filters.merchant, locale);
	const requestedPlatforms = (filters.platforms ?? []).map((value) => normalize(value, locale)).filter(Boolean);
	const result = offers.filter((offer) => {
		if (!publicState(offer)) return false;
		if (category && normalize(offer.category, locale) !== category) return false;
		if (brand && normalize(offer.brand, locale) !== brand) return false;
		if (merchant && normalize(offer.merchant, locale) !== merchant) return false;
		if (filters.availableOnly && offer.availability !== true) return false;
		const price = finitePrice(offer);
		if (filters.minPriceMinor !== void 0 && (price === void 0 || price < filters.minPriceMinor)) return false;
		if (filters.maxPriceMinor !== void 0 && (price === void 0 || price > filters.maxPriceMinor)) return false;
		if (requestedPlatforms.length && !requestedPlatforms.every((platform) => (offer.platforms ?? []).some((item) => normalize(item, locale) === platform))) return false;
		if (filters.specifications && !Object.entries(filters.specifications).every(([key, expected]) => {
			const actual = offer.specifications?.[key];
			return actual !== void 0 && normalize(actual, locale) === normalize(expected, locale);
		})) return false;
		return tokenMatches([
			offer.title,
			offer.category,
			offer.brand,
			offer.merchant,
			offer.description,
			offer.region,
			...offer.platforms ?? [],
			...offer.features ?? [],
			offer.subscription_period,
			offer.renewal_terms,
			offer.cancellation_info,
			...Object.entries(offer.specifications ?? {}).flatMap(([key, value]) => [key, value])
		], filters.query ?? "", locale);
	});
	const sort = filters.sort ?? "latest";
	return result.sort((left, right) => {
		if (sort === "price-asc" || sort === "price-desc") {
			const priceOrder = compareMissingLast(finitePrice(left), finitePrice(right), sort === "price-asc" ? 1 : -1);
			if (priceOrder) return priceOrder;
		} else {
			const dateOrder = compareMissingLast(timestamp(left), timestamp(right), -1);
			if (dateOrder) return dateOrder;
		}
		return String(left.id).localeCompare(String(right.id), locale, { numeric: true });
	});
}
function toggleAffiliateComparison(selected, offerId, max = 4) {
	const unique = selected.filter((value, index, all) => all.findIndex((candidate) => candidate === value) === index).slice(0, 4);
	const index = unique.findIndex((value) => value === offerId);
	if (index >= 0) return unique.filter((_value, current) => current !== index);
	const limit = Math.max(0, Math.min(4, Math.floor(max)));
	return unique.length >= limit ? unique : [...unique, offerId];
}
function safeSpecificationKey(key) {
	return !/(?:private|secret|password|credential|token|commission|internal|margin|cost)/i.test(key);
}
function displayValue(value) {
	if (value === null || value === void 0) return null;
	if (typeof value === "string") return value.trim() || null;
	if (typeof value === "number" || typeof value === "boolean") return String(value);
	if (Array.isArray(value)) return value.map(displayValue).filter((item) => item !== null).join(" · ") || null;
	if (typeof value === "object") return Object.entries(value).filter(([key]) => safeSpecificationKey(key)).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, displayValue(item)]).filter((entry) => entry[1] !== null).map(([key, item]) => `${key}: ${item}`).join(" · ") || null;
	return null;
}
var fixedComparisonFields = [
	{
		key: "category",
		label: "Category"
	},
	{
		key: "brand",
		label: "Brand"
	},
	{
		key: "merchant",
		label: "Merchant"
	},
	{
		key: "price_minor",
		label: "Price (minor units)"
	},
	{
		key: "currency",
		label: "Currency"
	},
	{
		key: "region",
		label: "Region"
	},
	{
		key: "platforms",
		label: "Platforms"
	},
	{
		key: "subscription_period",
		label: "Subscription period"
	},
	{
		key: "features",
		label: "Features"
	},
	{
		key: "renewal_terms",
		label: "Renewal terms"
	},
	{
		key: "cancellation_info",
		label: "Cancellation"
	},
	{
		key: "availability",
		label: "Availability"
	}
];
function buildAffiliateComparison(offers, selectedIds) {
	const selected = selectedIds.filter((id, index, all) => all.findIndex((candidate) => candidate === id) === index).slice(0, 4).map((id) => offers.find((offer) => offer.id === id && publicState(offer))).filter((offer) => Boolean(offer));
	const fields = /* @__PURE__ */ new Map();
	for (const field of fixedComparisonFields) fields.set(field.key, {
		label: field.label,
		value: (offer) => offer[field.key]
	});
	const specKeys = [...new Set(selected.flatMap((offer) => Object.keys(offer.specifications ?? {}).filter(safeSpecificationKey)))].sort();
	for (const key of specKeys) fields.set(`specifications.${key}`, {
		label: key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
		value: (offer) => offer.specifications?.[key]
	});
	return {
		offers: selected,
		rows: [...fields].map(([key, field]) => ({
			key,
			label: field.label,
			values: selected.map((offer) => displayValue(field.value(offer)))
		})).filter((row) => row.values.some((value) => value !== null))
	};
}
// src/pages/AffiliateMarketplace.vue?vue&type=script&setup=true&lang.ts
var pageSize = 12;
var AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AffiliateMarketplace",
	__ssrInlineRender: true,
	props: { market: {} },
	setup(__props) {
		const sampleIcons = {
			gear_mouse: Mouse,
			gear_keyboard: Keyboard,
			gear_headset: Headphones,
			gear_controller: Gamepad2,
			gear_monitor: Monitor,
			gear_chair: Armchair,
			gear_streaming: Webcam,
			gear_accessories: Cable,
			membership_gaming: Ticket,
			membership_console: Tv,
			membership_cloud: Cloud,
			membership_community: Users,
			membership_productivity: ListChecks,
			membership_design: PenTool,
			membership_streaming: Radio,
			membership_video: Clapperboard
		};
		const props = __props;
		const { locale, t } = useI18n();
		const snapshot = usePublicData();
		function publicOffers(rows) {
			return rows.filter((offer) => offer.type === props.market && (offer.state === void 0 || offer.state === "published")).map((offer) => ({
				...offer,
				...offer.is_sample && {
					image_url: null,
					destination_url: null,
					source_url: null,
					source_name: null,
					last_updated: null
				},
				specifications: Object.fromEntries(Object.entries(offer.specifications ?? {}).filter(([key, value]) => isPublicSpecificationKey(key) && [
					"string",
					"number",
					"boolean"
				].includes(typeof value) && String(value).trim()))
			}));
		}
		function offersFromSnapshot() {
			const data = snapshot.value;
			if (data?.page !== "offers" || data.locale !== locale.value || data.affiliate_market !== props.market || !Array.isArray(data.affiliate_offers)) return void 0;
			return publicOffers(data.affiliate_offers);
		}
		const snapshotOffers = computed(offersFromSnapshot);
		const hasSnapshot = computed(() => snapshotOffers.value !== void 0);
		const offers = ref(snapshotOffers.value ?? []);
		const loading = ref(!hasSnapshot.value);
		const error = ref("");
		const query = ref("");
		const [DefineAffiliateFilters, AffiliateFilters] = createReusableTemplate();
		const filtersOpen = ref(false);
		const category = ref("");
		const brand = ref("");
		const merchant = ref("");
		const currency = ref("");
		const minPrice = ref("");
		const maxPrice = ref("");
		const platform = ref("");
		const specification = ref("");
		const specificationValue = ref("");
		const availability = ref("");
		const details = reactive({
			region: "",
			provider_name: "",
			subscription_period: ""
		});
		const sort = ref("latest");
		const selectedIds = ref([]);
		const page = ref(1);
		const resultsHeading = ref();
		let requestVersion = 0;
		const labels = computed(() => ({
			title: t(props.market === "gear" ? "affiliateMarketplace.titleGear" : "affiliateMarketplace.titleMembership"),
			view: t(props.market === "gear" ? "affiliateMarketplace.viewMerchant" : "affiliateMarketplace.viewProvider"),
			sample: sampleLabel(locale.value)
		}));
		function optionsFor(field) {
			return [...new Set(offers.value.map((offer) => offer[field]).filter((value) => !!value))].sort((a, b) => a.localeCompare(b, locale.value));
		}
		const categories = computed(() => optionsFor("category"));
		const brands = computed(() => optionsFor("brand"));
		const merchants = computed(() => optionsFor("merchant"));
		const detailFilters = computed(() => [
			{
				field: "region",
				label: t("affiliateMarketplace.comparison.region"),
				values: optionsFor("region")
			},
			{
				field: "provider_name",
				label: t("affiliateMarketplace.provider"),
				values: optionsFor("provider_name")
			},
			{
				field: "subscription_period",
				label: t("affiliateMarketplace.period"),
				values: optionsFor("subscription_period")
			}
		]);
		const detailOptions = computed(() => detailFilters.value.filter((filter) => filter.values.length));
		const currencies = computed(() => [...new Set(offers.value.map((offer) => offer.currency).filter((value) => !!value))].sort());
		const activeCurrency = computed(() => currency.value || (currencies.value.length === 1 ? currencies.value[0] ?? "" : ""));
		const priceStep = computed(() => 1 / 10 ** currencyDigits(activeCurrency.value));
		const platforms = computed(() => [...new Set(offers.value.flatMap((offer) => offer.platforms ?? []))].sort((a, b) => a.localeCompare(b, locale.value)));
		const specifications = computed(() => [...new Set(offers.value.flatMap((offer) => Object.keys(offer.specifications ?? {})))].sort((a, b) => a.localeCompare(b, locale.value)));
		const specificationValues = computed(() => [...new Set(offers.value.flatMap((offer) => {
			const value = specification.value ? offer.specifications?.[specification.value] : void 0;
			return value === void 0 || value === null ? [] : [String(value)];
		}))].sort((a, b) => a.localeCompare(b, locale.value)));
		const hasAvailability = computed(() => offers.value.some((offer) => availabilityLabel(offer.availability)));
		const hasSamples = computed(() => offers.value.some((offer) => offer.is_sample));
		const activeFilters = computed(() => ({
			query: query.value,
			locale: locale.value,
			category: category.value || void 0,
			brand: brand.value || void 0,
			merchant: merchant.value || void 0,
			minPriceMinor: activeCurrency.value ? toMinorPrice(minPrice.value, activeCurrency.value) : void 0,
			maxPriceMinor: activeCurrency.value ? toMinorPrice(maxPrice.value, activeCurrency.value) : void 0,
			platforms: platform.value ? [platform.value] : void 0,
			specifications: specification.value && specificationValue.value ? { [specification.value]: specificationValue.value } : void 0,
			sort: activeCurrency.value ? sort.value : "latest",
			currency: currency.value,
			availability: availability.value,
			...details
		}));
		const appliedCount = computed(() => {
			const filters = activeFilters.value;
			return [
				filters.category,
				filters.brand,
				filters.merchant,
				filters.platforms,
				filters.specifications,
				filters.minPriceMinor,
				filters.maxPriceMinor,
				currency.value,
				availability.value,
				...Object.values(details)
			].filter((value) => value !== void 0 && value !== "").length + Number(filters.sort !== "latest");
		});
		const searchItems = computed(() => offers.value.map((offer) => ({
			...offer,
			offer,
			description: [
				offer.description,
				localizedCategory(offer.category),
				offer.provider_name,
				offer.source_name,
				offer.currency,
				availabilityLabel(offer.availability)
			].filter(Boolean).join(" ")
		})));
		const visibleOffers = computed(() => {
			const filters = activeFilters.value;
			return filterAffiliateOffers(searchItems.value.filter((item) => (!filters.currency || item.currency === filters.currency) && (!filters.availability || item.availability === filters.availability) && detailFilters.value.every(({ field }) => !filters[field] || item[field] === filters[field])), filters).map((item) => item.offer);
		});
		const pageCount = computed(() => Math.max(1, Math.ceil(visibleOffers.value.length / pageSize)));
		const pagedOffers = computed(() => visibleOffers.value.slice((page.value - 1) * pageSize, page.value * pageSize));
		const comparison = computed(() => buildAffiliateComparison(offers.value, selectedIds.value));
		const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
		const comparisonRows = computed(() => [
			...comparison.value.rows,
			{
				key: "provider_name",
				label: t("affiliateMarketplace.provider"),
				values: comparison.value.offers.map((offer) => offer.provider_name ?? null)
			},
			{
				key: "last_updated",
				label: t("affiliateMarketplace.updated"),
				values: comparison.value.offers.map((offer) => formattedDate(offer.last_updated) ?? null)
			}
		].filter((row) => row.values.some((value) => value !== null)).map((row) => ({
			...row,
			label: localizedComparisonLabel(row.key, row.label),
			values: row.values.map((value, index) => {
				if (value === null) return value;
				if (row.key === "category") return localizedCategory(value);
				if (row.key === "availability") return availabilityLabel(value);
				if (row.key === "price_minor") {
					const selectedOffer = comparison.value.offers[index];
					return selectedOffer ? formattedPrice(selectedOffer) : null;
				}
				return value;
			})
		})));
		function isPublicSpecificationKey(key) {
			return !/(?:private|secret|password|credential|token|commission|internal|margin|cost)/i.test(key.normalize("NFKC"));
		}
		function availabilityLabel(value) {
			if (value === "available" || value === "limited" || value === "unavailable" || value === "unknown") return t(`affiliateAdmin.${value}`);
			return null;
		}
		function currencyDigits(code) {
			if (!code) return 2;
			try {
				return new Intl.NumberFormat(locale.value, {
					style: "currency",
					currency: code
				}).resolvedOptions().maximumFractionDigits ?? 2;
			} catch {
				return 2;
			}
		}
		function toMinorPrice(value, code) {
			if (String(value).trim() === "") return void 0;
			const amount = Number(value);
			if (!Number.isFinite(amount) || amount < 0) return void 0;
			const minor = Math.round(amount * 10 ** currencyDigits(code));
			return Number.isSafeInteger(minor) ? minor : void 0;
		}
		function categoryKey(value) {
			const key = value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
			if ([
				"gear_mouse",
				"gear_keyboard",
				"gear_headset",
				"gear_controller",
				"gear_monitor",
				"gear_pc",
				"gear_laptop",
				"gear_chair",
				"gear_streaming",
				"gear_accessories",
				"gear_components",
				"membership_gaming",
				"membership_console",
				"membership_cloud",
				"membership_community",
				"membership_licenses",
				"membership_productivity",
				"membership_design",
				"membership_creator",
				"membership_streaming",
				"membership_video"
			].includes(key)) return key;
			return {
				gaming_mouse: "gear_mouse",
				gaming_keyboard: "gear_keyboard",
				gaming_headset: "gear_headset",
				game_controller: "gear_controller",
				gaming_monitor: "gear_monitor",
				gaming_pc: "gear_pc",
				gaming_laptop: "gear_laptop",
				gaming_chair: "gear_chair",
				streaming_equipment: "gear_streaming",
				gaming_accessories: "gear_accessories",
				computer_components: "gear_components",
				gaming_subscriptions: "membership_gaming",
				console_membership: "membership_console",
				cloud_gaming: "membership_cloud",
				community_membership: "membership_community",
				software_licenses: "membership_licenses",
				productivity_tools: "membership_productivity",
				design_tools: "membership_design",
				creator_tools: "membership_creator",
				streaming_tools: "membership_streaming",
				video_editing_software: "membership_video"
			}[key];
		}
		function localizedCategory(value) {
			const key = categoryKey(value);
			return key ? t(`affiliateMarketplace.categories.${key}`) : value;
		}
		function localizedComparisonLabel(key, fallback) {
			const translated = {
				category: "category",
				brand: "brand",
				merchant: "merchant",
				price_minor: "price",
				currency: "currency",
				region: "region",
				platforms: "platforms",
				subscription_period: "subscriptionPeriod",
				features: "features",
				renewal_terms: "renewal",
				cancellation_info: "cancellation",
				availability: "availability"
			}[key];
			return translated ? t(`affiliateMarketplace.comparison.${translated}`) : fallback;
		}
		function resetFilters() {
			query.value = "";
			category.value = "";
			brand.value = "";
			merchant.value = "";
			currency.value = "";
			minPrice.value = "";
			maxPrice.value = "";
			platform.value = "";
			specification.value = "";
			specificationValue.value = "";
			availability.value = "";
			sort.value = "latest";
			details.region = "";
			details.provider_name = "";
			details.subscription_period = "";
		}
		function reconcileFilters() {
			for (const [selection, options] of [
				[category, categories],
				[brand, brands],
				[merchant, merchants],
				[currency, currencies],
				[platform, platforms],
				[specification, specifications],
				[specificationValue, specificationValues]
			]) if (selection.value && !options.value.includes(selection.value)) selection.value = "";
			for (const { field, values } of detailFilters.value) if (!values.includes(details[field])) details[field] = "";
			if (!hasAvailability.value) availability.value = "";
		}
		function toggleCompare(id) {
			selectedIds.value = toggleAffiliateComparison(selectedIds.value, id, 4);
		}
		async function changePage(target) {
			if (target < 1 || target > pageCount.value || page.value === target) return;
			page.value = target;
			await nextTick();
			resultsHeading.value?.focus();
		}
		function imageUrl(offer) {
			return safeExternalUrl(offer.image_url);
		}
		function safeExternalUrl(value) {
			if (!value) return void 0;
			try {
				const url = new URL(value);
				return url.protocol === "https:" && !url.username && !url.password ? url.href : void 0;
			} catch {
				return;
			}
		}
		function formattedPrice(offer) {
			if (!Number.isSafeInteger(offer.price_minor) || !offer.currency) return void 0;
			const currencyCode = offer.currency;
			try {
				return new Intl.NumberFormat(locale.value, {
					style: "currency",
					currency: currencyCode
				}).format(offer.price_minor / 10 ** currencyDigits(currencyCode));
			} catch {
				return;
			}
		}
		function formattedDate(value) {
			if (!value) return void 0;
			const date = new Date(value);
			if (!Number.isFinite(date.getTime())) return void 0;
			return new Intl.DateTimeFormat(locale.value, {
				dateStyle: "medium",
				timeStyle: "short"
			}).format(date);
		}
		async function load() {
			const version = ++requestVersion;
			if (!hasSnapshot.value) loading.value = true;
			error.value = "";
			try {
				const result = await api(`affiliate/offers?type=${props.market}`);
				if (version === requestVersion) {
					offers.value = Array.isArray(result.offers) ? publicOffers(result.offers) : [];
					selectedIds.value = selectedIds.value.filter((id) => offers.value.some((offer) => offer.id === id));
					reconcileFilters();
				}
			} catch {
				if (version === requestVersion) error.value = t("affiliateMarketplace.error");
			} finally {
				if (version === requestVersion) loading.value = false;
			}
		}
		watch(specification, () => {
			specificationValue.value = "";
		});
		watch(activeCurrency, () => {
			minPrice.value = "";
			maxPrice.value = "";
			sort.value = "latest";
		});
		watch(activeFilters, () => {
			page.value = 1;
		});
		watch(pageCount, (count) => {
			page.value = Math.min(page.value, count);
		});
		watch([() => props.market, locale], () => {
			filtersOpen.value = false;
			resetFilters();
			selectedIds.value = [];
			offers.value = snapshotOffers.value ?? [];
			loading.value = !hasSnapshot.value;
			load();
		});
		onMounted(() => {
			load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "affiliate-market" }, _attrs))} data-v-75bbcf79><header class="affiliate-hero" data-v-75bbcf79><div class="affiliate-hero__copy" data-v-75bbcf79><p class="affiliate-eyebrow" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.eyebrow"))}</p><h1 data-v-75bbcf79>${ssrInterpolate(labels.value.title)}</h1>`);
			if (!hasSamples.value) _push(`<p class="affiliate-intro" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.intro"))}</p>`);
			else _push(`<!---->`);
			_push(`</div><div class="affiliate-hero__mark" aria-hidden="true" data-v-75bbcf79>`);
			_push(ssrRenderComponent(unref(PackageSearch), {
				size: 50,
				"stroke-width": 1.35
			}, null, _parent));
			_push(`</div></header><aside class="affiliate-disclosure"${ssrRenderAttr("aria-label", unref(t)("affiliateMarketplace.disclosureTitle"))} data-v-75bbcf79>`);
			_push(ssrRenderComponent(unref(ShieldCheck), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div data-v-75bbcf79><strong data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosureTitle"))}</strong><p data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosure"))}</p></div></aside><section class="affiliate-controls"${ssrRenderAttr("aria-label", unref(t)("affiliateMarketplace.filters.sort"))} data-v-75bbcf79><label class="affiliate-search" data-v-75bbcf79>`);
			_push(ssrRenderComponent(unref(Search), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span class="sr-only" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}</span><input${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", unref(t)("affiliateMarketplace.search"))} data-v-75bbcf79></label>`);
			_push(ssrRenderComponent(unref(DefineAffiliateFilters), null, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "") : ssrLooseEqual(category.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.all"))}</option><!--[-->`);
						ssrRenderList(categories.value, (item) => {
							_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, item) : ssrLooseEqual(category.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(localizedCategory(item))}</option>`);
						});
						_push(`<!--]--></select></label>`);
						if (brands.value.length) {
							_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.brand"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(brand.value) ? ssrLooseContain(brand.value, "") : ssrLooseEqual(brand.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(brands.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(brand.value) ? ssrLooseContain(brand.value, item) : ssrLooseEqual(brand.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (merchants.value.length) {
							_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.merchant"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(merchant.value) ? ssrLooseContain(merchant.value, "") : ssrLooseEqual(merchant.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(merchants.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(merchant.value) ? ssrLooseContain(merchant.value, item) : ssrLooseEqual(merchant.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (currencies.value.length) {
							_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.currency"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(currency.value) ? ssrLooseContain(currency.value, "") : ssrLooseEqual(currency.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(currencies.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(currency.value) ? ssrLooseContain(currency.value, item) : ssrLooseEqual(currency.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (currencies.value.length > 1 && !currency.value) _push(`<p class="affiliate-currency-hint" role="status" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.chooseCurrency"))}</p>`);
						else _push(`<!---->`);
						_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.minPrice"))} <input${ssrRenderAttr("value", minPrice.value)} type="number" min="0"${ssrRenderAttr("step", priceStep.value)}${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-75bbcf79${_scopeId}></label><label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.maxPrice"))} <input${ssrRenderAttr("value", maxPrice.value)} type="number" min="0"${ssrRenderAttr("step", priceStep.value)}${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-75bbcf79${_scopeId}></label>`);
						if (platforms.value.length) {
							_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.platform"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, "") : ssrLooseEqual(platform.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(platforms.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(platform.value) ? ssrLooseContain(platform.value, item) : ssrLooseEqual(platform.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						if (specifications.value.length) {
							_push(`<!--[--><label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.specification"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(specification.value) ? ssrLooseContain(specification.value, "") : ssrLooseEqual(specification.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(specifications.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(specification.value) ? ssrLooseContain(specification.value, item) : ssrLooseEqual(specification.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
							if (specification.value) {
								_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.specificationValue"))} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(specificationValue.value) ? ssrLooseContain(specificationValue.value, "") : ssrLooseEqual(specificationValue.value, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
								ssrRenderList(specificationValues.value, (item) => {
									_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(specificationValue.value) ? ssrLooseContain(specificationValue.value, item) : ssrLooseEqual(specificationValue.value, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
								});
								_push(`<!--]--></select></label>`);
							} else _push(`<!---->`);
							_push(`<!--]-->`);
						} else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(detailOptions.value, ({ field, label, values }) => {
							_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(label)} <select data-v-75bbcf79${_scopeId}><option value="" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(details[field]) ? ssrLooseContain(details[field], "") : ssrLooseEqual(details[field], "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
							ssrRenderList(values, (item) => {
								_push(`<option${ssrRenderAttr("value", item)} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(details[field]) ? ssrLooseContain(details[field], item) : ssrLooseEqual(details[field], item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						});
						_push(`<!--]-->`);
						if (hasAvailability.value) _push(`<label class="affiliate-check" data-v-75bbcf79${_scopeId}><input${ssrRenderDynamicModel("checkbox", availability.value, void 0, "available")} type="checkbox" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.availableOnly"))}</label>`);
						else _push(`<!---->`);
						_push(`<label class="affiliate-category" data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))} <select data-v-75bbcf79${_scopeId}><option value="latest" data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "latest") : ssrLooseEqual(sort.value, "latest")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.latest"))}</option><option value="price-asc"${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "price-asc") : ssrLooseEqual(sort.value, "price-asc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.priceAsc"))}</option><option value="price-desc"${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-75bbcf79${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "price-desc") : ssrLooseEqual(sort.value, "price-desc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.priceDesc"))}</option></select></label>`);
						_push(ssrRenderComponent(unref(Button_default), {
							class: "affiliate-clear",
							type: "button",
							variant: "outline",
							onClick: resetFilters
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.filters.clear"))}`);
								else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.clear")), 1)];
							}),
							_: 1
						}, _parent, _scopeId));
					} else return [
						createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => category.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("affiliateMarketplace.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(categories.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(localizedCategory(item)), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, category.value]])]),
						brands.value.length ? (openBlock(), createBlock("label", {
							key: 0,
							class: "affiliate-category"
						}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.brand")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => brand.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(brands.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, brand.value]])])) : createCommentVNode("", true),
						merchants.value.length ? (openBlock(), createBlock("label", {
							key: 1,
							class: "affiliate-category"
						}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.merchant")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => merchant.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(merchants.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, merchant.value]])])) : createCommentVNode("", true),
						currencies.value.length ? (openBlock(), createBlock("label", {
							key: 2,
							class: "affiliate-category"
						}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.currency")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => currency.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(currencies.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, currency.value]])])) : createCommentVNode("", true),
						currencies.value.length > 1 && !currency.value ? (openBlock(), createBlock("p", {
							key: 3,
							class: "affiliate-currency-hint",
							role: "status"
						}, toDisplayString(unref(t)("affiliateMarketplace.filters.chooseCurrency")), 1)) : createCommentVNode("", true),
						createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.minPrice")) + " ", 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => minPrice.value = $event,
							type: "number",
							min: "0",
							step: priceStep.value,
							disabled: !activeCurrency.value
						}, null, 8, [
							"onUpdate:modelValue",
							"step",
							"disabled"
						]), [[vModelText, minPrice.value]])]),
						createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.maxPrice")) + " ", 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => maxPrice.value = $event,
							type: "number",
							min: "0",
							step: priceStep.value,
							disabled: !activeCurrency.value
						}, null, 8, [
							"onUpdate:modelValue",
							"step",
							"disabled"
						]), [[vModelText, maxPrice.value]])]),
						platforms.value.length ? (openBlock(), createBlock("label", {
							key: 4,
							class: "affiliate-category"
						}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.platform")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => platform.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(platforms.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, platform.value]])])) : createCommentVNode("", true),
						specifications.value.length ? (openBlock(), createBlock(Fragment, { key: 5 }, [createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specification")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => specification.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specifications.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, specification.value]])]), specification.value ? (openBlock(), createBlock("label", {
							key: 0,
							class: "affiliate-category"
						}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specificationValue")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => specificationValue.value = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specificationValues.value, (item) => {
							return openBlock(), createBlock("option", {
								key: item,
								value: item
							}, toDisplayString(item), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, specificationValue.value]])])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true),
						(openBlock(true), createBlock(Fragment, null, renderList(detailOptions.value, ({ field, label, values }) => {
							return openBlock(), createBlock("label", {
								key: field,
								class: "affiliate-category"
							}, [createTextVNode(toDisplayString(label) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => details[field] = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(values, (item) => {
								return openBlock(), createBlock("option", {
									key: item,
									value: item
								}, toDisplayString(item), 9, ["value"]);
							}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, details[field]]])]);
						}), 128)),
						hasAvailability.value ? (openBlock(), createBlock("label", {
							key: 6,
							class: "affiliate-check"
						}, [withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => availability.value = $event,
							type: "checkbox",
							"true-value": "available",
							"false-value": ""
						}, null, 8, ["onUpdate:modelValue"]), [[vModelCheckbox, availability.value]]), createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.availableOnly")), 1)])) : createCommentVNode("", true),
						createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => sort.value = $event }, [
							createVNode("option", { value: "latest" }, toDisplayString(unref(t)("affiliateMarketplace.filters.latest")), 1),
							createVNode("option", {
								value: "price-asc",
								disabled: !activeCurrency.value
							}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceAsc")), 9, ["disabled"]),
							createVNode("option", {
								value: "price-desc",
								disabled: !activeCurrency.value
							}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceDesc")), 9, ["disabled"])
						], 8, ["onUpdate:modelValue"]), [[vModelSelect, sort.value]])]),
						createVNode(unref(Button_default), {
							class: "affiliate-clear",
							type: "button",
							variant: "outline",
							onClick: resetFilters
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.clear")), 1)]),
							_: 1
						})
					];
				}),
				_: 1
			}, _parent));
			_push(`<div class="affiliate-filter-panel" data-v-75bbcf79>`);
			_push(ssrRenderComponent(unref(AffiliateFilters), null, null, _parent));
			_push(`</div>`);
			_push(ssrRenderComponent(unref(Dialog_default), {
				open: filtersOpen.value,
				"onUpdate:open": ($event) => filtersOpen.value = $event
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(DialogTrigger_default), { "as-child": "" }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`<button type="button" class="affiliate-filter-toggle" data-v-75bbcf79${_scopeId}>`);
									_push(ssrRenderComponent(unref(SlidersHorizontal), {
										size: 18,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(`<span data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} · ${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))} `);
									if (appliedCount.value) _push(`<small data-v-75bbcf79${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) }))}</small>`);
									else _push(`<!---->`);
									_push(`</span></button>`);
								} else return [createVNode("button", {
									type: "button",
									class: "affiliate-filter-toggle"
								}, [createVNode(unref(SlidersHorizontal), {
									size: 18,
									"aria-hidden": "true"
								}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), appliedCount.value ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) })), 1)) : createCommentVNode("", true)])])];
							}),
							_: 1
						}, _parent, _scopeId));
						_push(ssrRenderComponent(unref(DialogContent_default), {
							class: "affiliate-filter-sheet",
							"aria-modal": "true"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(DialogHeader_default), null, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) {
												_push(ssrRenderComponent(unref(DialogTitle_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} · ${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))}`);
														else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)];
													}),
													_: 1
												}, _parent, _scopeId));
												_push(ssrRenderComponent(unref(DialogDescription_default), null, {
													default: withCtx((_, _push, _parent, _scopeId) => {
														if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}`);
														else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)];
													}),
													_: 1
												}, _parent, _scopeId));
											} else return [createVNode(unref(DialogTitle_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
												_: 1
											}), createVNode(unref(DialogDescription_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
												_: 1
											})];
										}),
										_: 1
									}, _parent, _scopeId));
									_push(`<div class="affiliate-filter-sheet-fields" data-v-75bbcf79${_scopeId}>`);
									_push(ssrRenderComponent(unref(AffiliateFilters), null, null, _parent, _scopeId));
									_push(`</div>`);
									if (hasSnapshot.value || !loading.value && !error.value) _push(ssrRenderComponent(unref(Button_default), {
										class: "affiliate-filter-results",
										type: "button",
										onClick: ($event) => filtersOpen.value = false
									}, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.filters.results"))}: ${ssrInterpolate(numberFormat.value.format(visibleOffers.value.length))}`);
											else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)];
										}),
										_: 1
									}, _parent, _scopeId));
									else _push(`<!---->`);
								} else return [
									createVNode(unref(DialogHeader_default), null, {
										default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
											_: 1
										}), createVNode(unref(DialogDescription_default), null, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
											_: 1
										})]),
										_: 1
									}),
									createVNode("div", { class: "affiliate-filter-sheet-fields" }, [createVNode(unref(AffiliateFilters))]),
									hasSnapshot.value || !loading.value && !error.value ? (openBlock(), createBlock(unref(Button_default), {
										key: 0,
										class: "affiliate-filter-results",
										type: "button",
										onClick: ($event) => filtersOpen.value = false
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)]),
										_: 1
									}, 8, ["onClick"])) : createCommentVNode("", true)
								];
							}),
							_: 1
						}, _parent, _scopeId));
					} else return [createVNode(unref(DialogTrigger_default), { "as-child": "" }, {
						default: withCtx(() => [createVNode("button", {
							type: "button",
							class: "affiliate-filter-toggle"
						}, [createVNode(unref(SlidersHorizontal), {
							size: 18,
							"aria-hidden": "true"
						}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), appliedCount.value ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) })), 1)) : createCommentVNode("", true)])])]),
						_: 1
					}), createVNode(unref(DialogContent_default), {
						class: "affiliate-filter-sheet",
						"aria-modal": "true"
					}, {
						default: withCtx(() => [
							createVNode(unref(DialogHeader_default), null, {
								default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
									_: 1
								}), createVNode(unref(DialogDescription_default), null, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
									_: 1
								})]),
								_: 1
							}),
							createVNode("div", { class: "affiliate-filter-sheet-fields" }, [createVNode(unref(AffiliateFilters))]),
							hasSnapshot.value || !loading.value && !error.value ? (openBlock(), createBlock(unref(Button_default), {
								key: 0,
								class: "affiliate-filter-results",
								type: "button",
								onClick: ($event) => filtersOpen.value = false
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)]),
								_: 1
							}, 8, ["onClick"])) : createCommentVNode("", true)
						]),
						_: 1
					})];
				}),
				_: 1
			}, _parent));
			_push(`</section>`);
			if (loading.value && !hasSnapshot.value) _push(`<p class="affiliate-state" role="status" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.loading"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p class="affiliate-state affiliate-state--error" role="alert" data-v-75bbcf79>${ssrInterpolate(error.value || unref(t)("affiliateMarketplace.error"))}</p>`);
			else _push(`<!---->`);
			if (!loading.value || hasSnapshot.value) {
				_push(`<!--[-->`);
				if (!error.value || hasSnapshot.value) _push(`<div class="affiliate-results-heading" data-v-75bbcf79><h2 tabindex="-1" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.details"))}</h2><span role="status" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.results"))}: ${ssrInterpolate(numberFormat.value.format(visibleOffers.value.length))}</span></div>`);
				else _push(`<!---->`);
				if (pagedOffers.value.length) {
					_push(`<div class="affiliate-grid" data-v-75bbcf79><!--[-->`);
					ssrRenderList(pagedOffers.value, (offer) => {
						_push(`<article class="affiliate-card" data-v-75bbcf79>`);
						if (offer.is_sample) {
							_push(`<div class="affiliate-sample-art"${ssrRenderAttr("data-category", categoryKey(offer.category))} aria-hidden="true" data-v-75bbcf79>`);
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(sampleIcons[categoryKey(offer.category) ?? ""] ?? unref(PackageSearch)), {
								size: 64,
								"stroke-width": 1.4
							}, null), _parent);
							_push(`</div>`);
						} else if (imageUrl(offer)) _push(`<img class="affiliate-card__image"${ssrRenderAttr("src", imageUrl(offer))}${ssrRenderAttr("alt", offer.title)} loading="lazy" data-v-75bbcf79>`);
						else _push(`<!---->`);
						_push(`<div class="affiliate-card__top" data-v-75bbcf79><span class="affiliate-category-pill" data-v-75bbcf79>${ssrInterpolate(localizedCategory(offer.category))}</span>`);
						if (offer.region) _push(`<span class="affiliate-region" data-v-75bbcf79>${ssrInterpolate(offer.region)}</span>`);
						else _push(`<!---->`);
						_push(`</div><h2 data-v-75bbcf79>${ssrInterpolate(offer.title)}</h2>`);
						if (offer.is_sample) _push(`<span class="affiliate-sample-label" data-v-75bbcf79>${ssrInterpolate(labels.value.sample)}</span>`);
						else _push(`<!---->`);
						if (offer.brand || offer.merchant) _push(`<p class="affiliate-meta" data-v-75bbcf79>${ssrInterpolate([offer.brand, offer.merchant].filter(Boolean).join(" · "))}</p>`);
						else _push(`<!---->`);
						if (offer.provider_name) _push(`<p class="affiliate-meta" data-v-75bbcf79><strong data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.provider"))}:</strong> ${ssrInterpolate(offer.provider_name)}</p>`);
						else _push(`<!---->`);
						if (offer.description) _push(`<p class="affiliate-description" data-v-75bbcf79>${ssrInterpolate(offer.description)}</p>`);
						else _push(`<!---->`);
						_push(`<dl class="affiliate-facts" data-v-75bbcf79>`);
						if (formattedPrice(offer)) {
							_push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)(offer.is_sample ? "affiliateMarketplace.comparison.price" : "affiliateMarketplace.price"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(formattedPrice(offer))}`);
							if (!offer.is_sample) _push(`<small data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.priceDisclaimer"))}</small>`);
							else _push(`<!---->`);
							_push(`</dd></div>`);
						} else _push(`<!---->`);
						if (availabilityLabel(offer.availability)) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.availability"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(availabilityLabel(offer.availability))}</dd></div>`);
						else _push(`<!---->`);
						if (offer.platforms?.length) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.platforms"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.platforms.join(" · "))}</dd></div>`);
						else _push(`<!---->`);
						if (offer.features?.length) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.features"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.features.join(" · "))}</dd></div>`);
						else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(offer.specifications, (value, key) => {
							_push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(key)}</dt><dd data-v-75bbcf79>${ssrInterpolate(value)}</dd></div>`);
						});
						_push(`<!--]-->`);
						if (offer.subscription_period) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.period"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.subscription_period)}</dd></div>`);
						else _push(`<!---->`);
						if (offer.renewal_terms) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.renewal"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.renewal_terms)}</dd></div>`);
						else _push(`<!---->`);
						if (offer.cancellation_info) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.cancellation"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.cancellation_info)}</dd></div>`);
						else _push(`<!---->`);
						if (formattedDate(offer.last_updated)) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.updated"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(formattedDate(offer.last_updated))}</dd></div>`);
						else _push(`<!---->`);
						if (offer.source_name) _push(`<div data-v-75bbcf79><dt data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.source"))}</dt><dd data-v-75bbcf79>${ssrInterpolate(offer.source_name)}</dd></div>`);
						else _push(`<!---->`);
						_push(`</dl>`);
						if (!offer.is_sample) {
							_push(`<!--[-->`);
							if (safeExternalUrl(offer.destination_url)) {
								_push(`<a class="affiliate-outbound"${ssrRenderAttr("href", safeExternalUrl(offer.destination_url))} target="_blank" rel="nofollow sponsored noopener noreferrer" data-v-75bbcf79>${ssrInterpolate(labels.value.view)} `);
								_push(ssrRenderComponent(unref(ExternalLink), {
									size: 16,
									"aria-hidden": "true"
								}, null, _parent));
								_push(`</a>`);
							} else _push(`<span class="affiliate-link-pending" role="status" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.destinationUnavailable"))}</span>`);
							_push(`<!--]-->`);
						} else _push(`<!---->`);
						_push(ssrRenderComponent(unref(Button_default), {
							type: "button",
							variant: "outline",
							"aria-pressed": selectedIds.value.includes(offer.id),
							onClick: ($event) => toggleCompare(offer.id)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(t)(selectedIds.value.includes(offer.id) ? "affiliateMarketplace.comparison.remove" : "affiliateMarketplace.comparison.add"))}`);
								else return [createTextVNode(toDisplayString(unref(t)(selectedIds.value.includes(offer.id) ? "affiliateMarketplace.comparison.remove" : "affiliateMarketplace.comparison.add")), 1)];
							}),
							_: 2
						}, _parent));
						_push(`</article>`);
					});
					_push(`<!--]--></div>`);
				} else if (!error.value) {
					_push(`<section class="affiliate-empty" role="status" data-v-75bbcf79>`);
					_push(ssrRenderComponent(unref(PackageSearch), {
						size: 36,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<div data-v-75bbcf79><h2 data-v-75bbcf79>${ssrInterpolate(offers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.emptyTitle"))}</h2><p data-v-75bbcf79>${ssrInterpolate(offers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.empty"))}</p></div></section>`);
				} else _push(`<!---->`);
				if (pageCount.value > 1) {
					_push(`<nav class="affiliate-pagination"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPagination"))} data-v-75bbcf79>`);
					_push(ssrRenderComponent(unref(Button_default), {
						type: "button",
						variant: "outline",
						disabled: page.value <= 1,
						onClick: ($event) => changePage(page.value - 1)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountPreviousPage"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountPreviousPage")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`<span role="status" data-v-75bbcf79><bdi data-v-75bbcf79>${ssrInterpolate(numberFormat.value.format(page.value))} / ${ssrInterpolate(numberFormat.value.format(pageCount.value))}</bdi></span>`);
					_push(ssrRenderComponent(unref(Button_default), {
						type: "button",
						variant: "outline",
						disabled: page.value >= pageCount.value,
						onClick: ($event) => changePage(page.value + 1)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountNextPage"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountNextPage")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</nav>`);
				} else _push(`<!---->`);
				if (offers.value.length) {
					_push(`<section class="affiliate-comparison" aria-labelledby="affiliate-comparison-heading" data-v-75bbcf79><div class="affiliate-results-heading" data-v-75bbcf79><h2 id="affiliate-comparison-heading" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))}</h2><span data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: comparison.value.offers.length }))}</span></div>`);
					if (comparison.value.offers.length < 2) _push(`<p role="status" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.empty"))}</p>`);
					else _push(`<!---->`);
					if (selectedIds.value.length >= 4) _push(`<p role="status" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.limit", { count: 4 }))}</p>`);
					else _push(`<!---->`);
					if (comparison.value.offers.length) {
						_push(`<div class="affiliate-table-wrap" tabindex="0" role="region" aria-labelledby="affiliate-comparison-heading" data-v-75bbcf79><table class="affiliate-comparison-table" data-v-75bbcf79><caption data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))}</caption><thead data-v-75bbcf79><tr data-v-75bbcf79><th scope="col" data-v-75bbcf79>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.offer"))}</th><!--[-->`);
						ssrRenderList(comparison.value.offers, (offer) => {
							_push(`<th scope="col" data-v-75bbcf79>${ssrInterpolate(offer.title)} `);
							if (offer.is_sample) _push(`<span class="affiliate-sample-label" data-v-75bbcf79>${ssrInterpolate(labels.value.sample)}</span>`);
							else _push(`<!---->`);
							_push(`</th>`);
						});
						_push(`<!--]--></tr></thead><tbody data-v-75bbcf79><!--[-->`);
						ssrRenderList(comparisonRows.value, (row) => {
							_push(`<tr data-v-75bbcf79><th scope="row" data-v-75bbcf79>${ssrInterpolate(row.label)}</th><!--[-->`);
							ssrRenderList(row.values, (value, index) => {
								_push(`<td data-v-75bbcf79>${ssrInterpolate(value ?? "—")}</td>`);
							});
							_push(`<!--]--></tr>`);
						});
						_push(`<!--]--></tbody></table></div>`);
					} else _push(`<!---->`);
					if (selectedIds.value.length) _push(ssrRenderComponent(unref(Button_default), {
						type: "button",
						variant: "outline",
						onClick: ($event) => selectedIds.value = []
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.clear"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.clear")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/pages/AffiliateMarketplace.vue
var _sfc_setup = AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default.setup;
AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AffiliateMarketplace.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AffiliateMarketplace_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-75bbcf79"]]);
export { AffiliateMarketplace_default as default };
