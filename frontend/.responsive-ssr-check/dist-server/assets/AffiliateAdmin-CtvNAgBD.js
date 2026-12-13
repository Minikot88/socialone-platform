import { computed, defineComponent, mergeProps, onMounted, reactive, ref, unref, useSSRContext, watch } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderList } from "vue/server-renderer";
import { F as useI18n, O as api, w as useSession, x as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/pages/AffiliateAdmin.vue?vue&type=script&setup=true&lang.ts
var pageSize = 10;
var AffiliateAdmin_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AffiliateAdmin",
	__ssrInlineRender: true,
	setup(__props) {
		const reviewStates = [
			"pending",
			"approved",
			"rejected",
			"superseded"
		];
		const policyLabels = {
			allowed: "linkAllowed",
			blocked: "linkBlocked",
			unchecked: "linkUnchecked"
		};
		const stateLabels = {
			draft: "stateDraft",
			published: "statePublished",
			archived: "stateArchived"
		};
		const statGroups = [
			{
				title: "type",
				labels: {
					gear: "gear",
					membership: "membership"
				}
			},
			{
				title: "status",
				labels: stateLabels
			},
			{
				title: "linkPolicy",
				labels: policyLabels
			}
		];
		function blankOffer() {
			return {
				id: 0,
				type: "gear",
				provider_name: "",
				provider_product_id: "",
				title: "",
				category: "",
				brand: null,
				merchant: "",
				description: "",
				price_minor: null,
				currency: null,
				original_price_minor: null,
				discount_percent: null,
				availability: "unknown",
				availability_checked_at: null,
				region: "",
				platforms: [],
				specifications: {},
				features: [],
				subscription_period: null,
				renewal_terms: null,
				cancellation_info: null,
				source_name: "",
				source_url: "",
				last_updated: "",
				destination_url: "",
				image_url: null,
				image_rights_note: null,
				image_rights_source_url: null,
				image_rights_checked_at: null,
				image_rights_expires_at: null,
				state: "draft"
			};
		}
		const { t } = useI18n();
		const session = useSession();
		const permissions = computed(() => session.account?.permissions ?? []);
		const canCatalog = computed(() => permissions.value.includes("catalog"));
		const canPublish = computed(() => permissions.value.includes("publish"));
		const offers = ref([]);
		const catalogLoaded = ref(false);
		let catalogRequest = 0;
		const reviews = ref([]);
		const reviewState = ref("pending");
		const selectedReview = ref();
		const selectedReviewId = ref();
		const editingId = ref();
		const form = reactive(blankOffer());
		const platformsText = ref("");
		const featuresText = ref("");
		const specificationsText = ref("");
		const rejectionReason = ref("");
		const busy = ref(false);
		const saving = ref(false);
		const error = ref("");
		const notice = ref("");
		const reviewError = ref("");
		const copyKeys = [
			"title",
			"subtitle",
			"access",
			"offers",
			"queue",
			"newOffer",
			"edit",
			"type",
			"gear",
			"membership",
			"provider",
			"providerId",
			"name",
			"category",
			"brand",
			"merchant",
			"description",
			"price",
			"currency",
			"original",
			"discount",
			"availability",
			"available",
			"limited",
			"unavailable",
			"unknown",
			"availabilityChecked",
			"region",
			"platforms",
			"specs",
			"features",
			"period",
			"renewal",
			"cancellation",
			"sourceName",
			"sourceUrl",
			"lastUpdated",
			"destination",
			"image",
			"rightsNote",
			"rightsUrl",
			"rightsChecked",
			"rightsExpires",
			"save",
			"create",
			"submit",
			"archive",
			"status",
			"stateDraft",
			"statePublished",
			"stateArchived",
			"noOffers",
			"noReviews",
			"review",
			"approve",
			"reject",
			"reason",
			"selfBlock",
			"changed",
			"refresh",
			"required",
			"priceCurrencyRequired",
			"availabilityTimeRequired",
			"imageRightsRequired",
			"saved",
			"submitted",
			"decided",
			"archived",
			"imageRightsHelp",
			"sourceEvidence",
			"cancel",
			"linkPolicy",
			"linkAllowed",
			"linkBlocked",
			"linkUnchecked",
			"linkScope"
		];
		const copy = computed(() => Object.fromEntries(copyKeys.map((key) => [key, t(`affiliateAdmin.${key}`)])));
		function linkInfo(url, allowed) {
			try {
				const parsed = new URL(url);
				if (parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.port) return {
					host: parsed.hostname,
					policy: allowed === true ? "allowed" : allowed === false ? "blocked" : "unchecked"
				};
			} catch {}
			return {
				host: "—",
				policy: "blocked"
			};
		}
		function offerLinks(offer) {
			const source = linkInfo(offer.source_url, offer.source_allowed);
			const destination = linkInfo(offer.destination_url, offer.destination_allowed);
			return {
				source,
				destination,
				policy: source.policy === "blocked" || destination.policy === "blocked" ? "blocked" : source.policy === "allowed" && destination.policy === "allowed" ? "allowed" : "unchecked"
			};
		}
		const reviewLinks = computed(() => selectedReview.value && offerLinks(selectedReview.value.draft));
		const providers = computed(() => [...new Set(offers.value.map((offer) => offer.provider_name))].sort());
		const filters = reactive({
			search: "",
			provider: "",
			state: "",
			policy: ""
		});
		const offerPage = ref(1);
		const catalogRows = computed(() => offers.value.map((offer) => ({
			offer,
			...offerLinks(offer)
		})));
		const filteredRows = computed(() => {
			const search = filters.search.trim().toLowerCase();
			return catalogRows.value.filter(({ offer, source, destination, policy }) => (!filters.provider || offer.provider_name === filters.provider) && (!filters.state || offer.state === filters.state) && (!filters.policy || policy === filters.policy) && (!search || [
				offer.title,
				offer.merchant,
				offer.provider_name,
				offer.provider_product_id,
				source.host,
				destination.host
			].some((value) => value.toLowerCase().includes(search))));
		});
		const offerStats = computed(() => {
			const counts = {
				gear: 0,
				membership: 0,
				draft: 0,
				published: 0,
				archived: 0,
				allowed: 0,
				blocked: 0,
				unchecked: 0
			};
			for (const { offer, policy } of filteredRows.value) {
				counts[offer.type]++;
				counts[offer.state]++;
				counts[policy]++;
			}
			return counts;
		});
		const pageCount = computed(() => Math.ceil(filteredRows.value.length / pageSize));
		const pageRows = computed(() => filteredRows.value.slice((offerPage.value - 1) * pageSize, offerPage.value * pageSize));
		watch(filters, () => {
			offerPage.value = 1;
		});
		watch(offers, () => {
			if (!providers.value.includes(filters.provider)) filters.provider = "";
			offerPage.value = Math.min(offerPage.value, Math.max(1, pageCount.value));
		});
		function labelReviewState(state) {
			return reviewStates.includes(state) ? t(`adminCenter.status.${state}`) : state;
		}
		async function load() {
			busy.value = true;
			error.value = "";
			selectedReview.value = void 0;
			selectedReviewId.value = void 0;
			reviewError.value = "";
			const tasks = [];
			catalogLoaded.value = false;
			const request = ++catalogRequest;
			if (canCatalog.value) tasks.push(api("affiliate/staff/offers").then((result) => {
				if (request !== catalogRequest) return;
				offers.value = result.offers;
				catalogLoaded.value = true;
			}));
			if (canPublish.value) tasks.push(api(`affiliate/staff/reviews?state=${reviewState.value}`).then((result) => {
				reviews.value = result.reviews;
			}));
			try {
				await Promise.all(tasks);
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			if (canCatalog.value || canPublish.value) load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<main${ssrRenderAttrs(mergeProps({ class: "affiliate-admin" }, _attrs))} data-v-98b12c2f><header class="admin-heading" data-v-98b12c2f><div data-v-98b12c2f><p class="eyebrow" data-v-98b12c2f>SOCIALONE · AFFILIATE</p><h1 data-v-98b12c2f>${ssrInterpolate(copy.value.title)}</h1><p data-v-98b12c2f>${ssrInterpolate(copy.value.subtitle)}</p></div><button type="button" class="secondary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.refresh)}</button></header>`);
			if (!canCatalog.value && !canPublish.value) _push(`<p class="state error" role="alert" data-v-98b12c2f>${ssrInterpolate(copy.value.access)}</p>`);
			else {
				_push(`<!--[-->`);
				if (canCatalog.value && (catalogLoaded.value || canPublish.value)) {
					_push(`<nav class="affiliate-admin-nav"${ssrRenderAttr("aria-label", unref(t)("adminCenter.navigation"))} data-v-98b12c2f><button type="button" class="secondary" data-v-98b12c2f>${ssrInterpolate(editingId.value ? copy.value.edit : copy.value.newOffer)}</button>`);
					if (catalogLoaded.value) _push(`<button type="button" class="secondary" data-v-98b12c2f>${ssrInterpolate(copy.value.offers)}</button>`);
					else _push(`<!---->`);
					if (canPublish.value) _push(`<button type="button" class="secondary" data-v-98b12c2f>${ssrInterpolate(copy.value.queue)}</button>`);
					else _push(`<!---->`);
					_push(`</nav>`);
				} else _push(`<!---->`);
				if (error.value) _push(`<p class="state error" role="alert" data-v-98b12c2f>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (notice.value) _push(`<p class="state success" role="status" data-v-98b12c2f>${ssrInterpolate(notice.value)}</p>`);
				else _push(`<!---->`);
				_push(`<p class="source-note" data-v-98b12c2f>${ssrInterpolate(copy.value.sourceEvidence)}</p>`);
				if (canCatalog.value) {
					_push(`<section id="affiliate-offer-form" class="admin-section" tabindex="-1" data-v-98b12c2f><div class="section-title" data-v-98b12c2f><h2 data-v-98b12c2f>${ssrInterpolate(editingId.value ? copy.value.edit : copy.value.newOffer)}</h2>`);
					if (editingId.value) _push(`<button type="button" class="secondary" data-v-98b12c2f>${ssrInterpolate(copy.value.cancel)}</button>`);
					else _push(`<!---->`);
					_push(`</div><form class="offer-form" data-v-98b12c2f><label data-v-98b12c2f>${ssrInterpolate(copy.value.type)}<select name="type" data-v-98b12c2f><option value="gear" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.type) ? ssrLooseContain(form.type, "gear") : ssrLooseEqual(form.type, "gear")) ? " selected" : ""}>${ssrInterpolate(copy.value.gear)}</option><option value="membership" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.type) ? ssrLooseContain(form.type, "membership") : ssrLooseEqual(form.type, "membership")) ? " selected" : ""}>${ssrInterpolate(copy.value.membership)}</option></select></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.provider)}<input${ssrRenderAttr("value", form.provider_name)} name="provider_name" required maxlength="120" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.providerId)}<input${ssrRenderAttr("value", form.provider_product_id)} name="provider_product_id" required maxlength="160" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.name)}<input${ssrRenderAttr("value", form.title)} name="title" required maxlength="160" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.category)}<input${ssrRenderAttr("value", form.category)} name="category" required maxlength="80" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.brand)}<input${ssrRenderAttr("value", form.brand)} name="brand" maxlength="120" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.merchant)}<input${ssrRenderAttr("value", form.merchant)} name="merchant" required maxlength="120" data-v-98b12c2f></label><label class="wide" data-v-98b12c2f>${ssrInterpolate(copy.value.description)}<textarea name="description" required maxlength="4000" rows="3" data-v-98b12c2f>${ssrInterpolate(form.description)}</textarea></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.price)}<input${ssrRenderAttr("value", form.price_minor)} name="price_minor" type="number" min="0" step="1" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.currency)}<input${ssrRenderAttr("value", form.currency)} name="currency" maxlength="3" placeholder="" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.original)}<input${ssrRenderAttr("value", form.original_price_minor)} name="original_price_minor" type="number" min="0" step="1" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.discount)}<input${ssrRenderAttr("value", form.discount_percent)} name="discount_percent" type="number" min="0.01" max="100" step="0.01" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.availability)}<select name="availability" data-v-98b12c2f><option value="unknown" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "unknown") : ssrLooseEqual(form.availability, "unknown")) ? " selected" : ""}>${ssrInterpolate(copy.value.unknown)}</option><option value="available" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "available") : ssrLooseEqual(form.availability, "available")) ? " selected" : ""}>${ssrInterpolate(copy.value.available)}</option><option value="limited" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "limited") : ssrLooseEqual(form.availability, "limited")) ? " selected" : ""}>${ssrInterpolate(copy.value.limited)}</option><option value="unavailable" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "unavailable") : ssrLooseEqual(form.availability, "unavailable")) ? " selected" : ""}>${ssrInterpolate(copy.value.unavailable)}</option></select></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.availabilityChecked)}<input${ssrRenderAttr("value", form.availability_checked_at)} name="availability_checked_at" type="datetime-local" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.region)}<input${ssrRenderAttr("value", form.region)} name="region" required maxlength="80" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.platforms)}<textarea name="platforms" rows="2" data-v-98b12c2f>${ssrInterpolate(platformsText.value)}</textarea></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.specs)}<textarea name="specifications" rows="2" data-v-98b12c2f>${ssrInterpolate(specificationsText.value)}</textarea></label><label class="wide" data-v-98b12c2f>${ssrInterpolate(copy.value.features)}<textarea name="features" rows="2" data-v-98b12c2f>${ssrInterpolate(featuresText.value)}</textarea></label>`);
					if (form.type === "membership") _push(`<!--[--><label data-v-98b12c2f>${ssrInterpolate(copy.value.period)}<input${ssrRenderAttr("value", form.subscription_period)} name="subscription_period" required maxlength="80" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.renewal)}<textarea name="renewal_terms" required maxlength="1000" data-v-98b12c2f>${ssrInterpolate(form.renewal_terms)}</textarea></label><label class="wide" data-v-98b12c2f>${ssrInterpolate(copy.value.cancellation)}<textarea name="cancellation_info" required maxlength="1000" data-v-98b12c2f>${ssrInterpolate(form.cancellation_info)}</textarea></label><!--]-->`);
					else _push(`<!---->`);
					_push(`<label data-v-98b12c2f>${ssrInterpolate(copy.value.sourceName)}<input${ssrRenderAttr("value", form.source_name)} name="source_name" required maxlength="160" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.sourceUrl)}<input${ssrRenderAttr("value", form.source_url)} name="source_url" type="url" required maxlength="2048" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.lastUpdated)}<input${ssrRenderAttr("value", form.last_updated)} name="last_updated" type="datetime-local" required data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.destination)}<input${ssrRenderAttr("value", form.destination_url)} name="destination_url" type="url" required maxlength="2048" data-v-98b12c2f></label><label class="wide" data-v-98b12c2f>${ssrInterpolate(copy.value.image)}<input${ssrRenderAttr("value", form.image_url)} name="image_url" type="url" maxlength="2048" data-v-98b12c2f></label><p class="wide help" data-v-98b12c2f>${ssrInterpolate(copy.value.imageRightsHelp)}</p>`);
					if (form.image_url) _push(`<!--[--><label class="wide" data-v-98b12c2f>${ssrInterpolate(copy.value.rightsNote)}<textarea name="image_rights_note" maxlength="1000" rows="2" data-v-98b12c2f>${ssrInterpolate(form.image_rights_note)}</textarea></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.rightsUrl)}<input${ssrRenderAttr("value", form.image_rights_source_url)} name="image_rights_source_url" type="url" maxlength="2048" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.rightsChecked)}<input${ssrRenderAttr("value", form.image_rights_checked_at)} name="image_rights_checked_at" type="datetime-local" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.rightsExpires)}<input${ssrRenderAttr("value", form.image_rights_expires_at)} name="image_rights_expires_at" type="datetime-local" data-v-98b12c2f></label><!--]-->`);
					else _push(`<!---->`);
					_push(`<div class="wide actions" data-v-98b12c2f><button type="submit"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(editingId.value ? copy.value.save : copy.value.create)}</button></div></form></section>`);
				} else _push(`<!---->`);
				if (canCatalog.value && catalogLoaded.value) {
					_push(`<section id="affiliate-offers" class="admin-section" tabindex="-1" data-v-98b12c2f><div class="section-title" data-v-98b12c2f><h2 data-v-98b12c2f>${ssrInterpolate(copy.value.offers)}</h2><span role="status" data-v-98b12c2f>${ssrInterpolate(filteredRows.value.length)} / ${ssrInterpolate(offers.value.length)} ${ssrInterpolate(unref(t)("adminCenter.itemCount"))}</span></div><p class="help" data-v-98b12c2f>${ssrInterpolate(copy.value.linkScope)}</p>`);
					if (offers.value.length) {
						_push(`<div class="offer-filters" data-v-98b12c2f><label data-v-98b12c2f>${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}<input id="offer-search"${ssrRenderAttr("value", filters.search)} type="search" data-v-98b12c2f></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.provider)}<select id="offer-provider" data-v-98b12c2f><option value="" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.provider) ? ssrLooseContain(filters.provider, "") : ssrLooseEqual(filters.provider, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(providers.value, (provider) => {
							_push(`<option${ssrRenderAttr("value", provider)} data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.provider) ? ssrLooseContain(filters.provider, provider) : ssrLooseEqual(filters.provider, provider)) ? " selected" : ""}>${ssrInterpolate(provider)}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.status)}<select id="offer-state" data-v-98b12c2f><option value="" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.state) ? ssrLooseContain(filters.state, "") : ssrLooseEqual(filters.state, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(stateLabels, (label, state) => {
							_push(`<option${ssrRenderAttr("value", state)} data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.state) ? ssrLooseContain(filters.state, state) : ssrLooseEqual(filters.state, state)) ? " selected" : ""}>${ssrInterpolate(copy.value[label])}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-98b12c2f>${ssrInterpolate(copy.value.linkPolicy)}<select id="offer-policy" data-v-98b12c2f><option value="" data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.policy) ? ssrLooseContain(filters.policy, "") : ssrLooseEqual(filters.policy, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(policyLabels, (label, policy) => {
							_push(`<option${ssrRenderAttr("value", policy)} data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(filters.policy) ? ssrLooseContain(filters.policy, policy) : ssrLooseEqual(filters.policy, policy)) ? " selected" : ""}>${ssrInterpolate(copy.value[label])}</option>`);
						});
						_push(`<!--]--></select></label><button type="button" class="secondary" data-action="clear-filters" data-v-98b12c2f>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.clear"))}</button></div>`);
					} else _push(`<!---->`);
					_push(`<div class="offer-stats" data-v-98b12c2f><!--[-->`);
					ssrRenderList(statGroups, (group) => {
						_push(`<div data-v-98b12c2f><h3 data-v-98b12c2f>${ssrInterpolate(copy.value[group.title])}</h3><dl data-v-98b12c2f><!--[-->`);
						ssrRenderList(group.labels, (label, stat) => {
							_push(`<div data-v-98b12c2f><dt data-v-98b12c2f>${ssrInterpolate(copy.value[label])}</dt><dd${ssrRenderAttr("data-stat", stat)} data-v-98b12c2f>${ssrInterpolate(offerStats.value[stat])}</dd></div>`);
						});
						_push(`<!--]--></dl></div>`);
					});
					_push(`<!--]--></div>`);
					if (!offers.value.length) _push(`<p class="state" data-v-98b12c2f>${ssrInterpolate(copy.value.noOffers)}</p>`);
					else if (!filteredRows.value.length) _push(`<p class="state" data-v-98b12c2f>${ssrInterpolate(unref(t)("affiliateMarketplace.noMatches"))}</p>`);
					else {
						_push(`<div class="offer-list" data-v-98b12c2f><!--[-->`);
						ssrRenderList(pageRows.value, ({ offer, source, destination, policy }) => {
							_push(`<article class="offer-row"${ssrRenderAttr("data-offer-id", offer.id)} data-v-98b12c2f><div data-v-98b12c2f><strong data-v-98b12c2f>${ssrInterpolate(offer.title)}</strong><p data-v-98b12c2f>${ssrInterpolate(copy.value[offer.type])} · ${ssrInterpolate(offer.merchant)} · ${ssrInterpolate(copy.value[stateLabels[offer.state]])}</p><p data-v-98b12c2f>${ssrInterpolate(copy.value.provider)}: ${ssrInterpolate(offer.provider_name)} · ${ssrInterpolate(offer.provider_product_id)}</p><p${ssrRenderAttr("data-policy", source.policy)} data-v-98b12c2f>${ssrInterpolate(copy.value.sourceUrl)}: <bdi data-v-98b12c2f>${ssrInterpolate(source.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[source.policy]])}</p><p${ssrRenderAttr("data-policy", destination.policy)} data-v-98b12c2f>${ssrInterpolate(copy.value.destination)}: <bdi data-v-98b12c2f>${ssrInterpolate(destination.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[destination.policy]])}</p></div><div class="row-actions" data-v-98b12c2f>`);
							if (offer.state === "draft") _push(`<button type="button" data-action="edit" class="secondary"${ssrIncludeBooleanAttr(saving.value || busy.value) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.edit)}</button>`);
							else _push(`<!---->`);
							if (offer.state === "draft") _push(`<button type="button" data-action="submit"${ssrIncludeBooleanAttr(saving.value || busy.value || policy === "blocked") ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.submit)}</button>`);
							else _push(`<!---->`);
							if (offer.state === "draft" || offer.state === "published") _push(`<button type="button" class="danger"${ssrIncludeBooleanAttr(saving.value || busy.value) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.archive)}</button>`);
							else _push(`<!---->`);
							_push(`</div></article>`);
						});
						_push(`<!--]--></div>`);
					}
					if (pageCount.value > 1) _push(`<div class="row-actions" data-v-98b12c2f><button type="button" class="secondary"${ssrIncludeBooleanAttr(offerPage.value <= 1) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(unref(t)("adminCenter.previous"))}</button><span data-v-98b12c2f>${ssrInterpolate(unref(t)("adminCenter.page"))} ${ssrInterpolate(offerPage.value)} / ${ssrInterpolate(pageCount.value)}</span><button type="button" class="secondary" data-action="next-offers"${ssrIncludeBooleanAttr(offerPage.value >= pageCount.value) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(unref(t)("adminCenter.next"))}</button></div>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				if (canPublish.value) {
					_push(`<section id="affiliate-reviews" class="admin-section" tabindex="-1" data-v-98b12c2f><div class="section-title" data-v-98b12c2f><h2 data-v-98b12c2f>${ssrInterpolate(copy.value.queue)}</h2><label class="review-filter" for="review-state" data-v-98b12c2f>${ssrInterpolate(copy.value.status)} <select id="review-state"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-98b12c2f><!--[-->`);
					ssrRenderList(reviewStates, (state) => {
						_push(`<option${ssrRenderAttr("value", state)} data-v-98b12c2f${ssrIncludeBooleanAttr(Array.isArray(reviewState.value) ? ssrLooseContain(reviewState.value, state) : ssrLooseEqual(reviewState.value, state)) ? " selected" : ""}>${ssrInterpolate(labelReviewState(state))}</option>`);
					});
					_push(`<!--]--></select></label></div>`);
					if (!reviews.value.length) _push(`<p class="state" data-v-98b12c2f>${ssrInterpolate(copy.value.noReviews)}</p>`);
					else {
						_push(`<div class="offer-list" data-v-98b12c2f><!--[-->`);
						ssrRenderList(reviews.value, (review) => {
							_push(`<button type="button" class="review-row"${ssrRenderAttr("data-review-id", review.id)} data-v-98b12c2f><span data-v-98b12c2f><strong data-v-98b12c2f>${ssrInterpolate(review.title)}</strong><small data-v-98b12c2f>${ssrInterpolate(copy.value.status)}: ${ssrInterpolate(labelReviewState(review.state))}</small></span><span data-v-98b12c2f>${ssrInterpolate(copy.value.review)} #${ssrInterpolate(review.id)}</span></button>`);
						});
						_push(`<!--]--></div>`);
					}
					if (reviewError.value) _push(`<p class="state error" role="alert" data-v-98b12c2f>${ssrInterpolate(reviewError.value)}</p>`);
					else _push(`<!---->`);
					if (selectedReview.value && reviewLinks.value) {
						_push(`<article class="review-detail" data-v-98b12c2f><h3 data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.title)}</h3><p data-v-98b12c2f>${ssrInterpolate(copy.value.status)}: ${ssrInterpolate(labelReviewState(selectedReview.value.state))}</p><p data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.type)} · ${ssrInterpolate(selectedReview.value.draft.category)} · ${ssrInterpolate(selectedReview.value.draft.merchant)}</p><p data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.description)}</p><dl data-v-98b12c2f><dt data-v-98b12c2f>${ssrInterpolate(copy.value.sourceUrl)}</dt><dd${ssrRenderAttr("data-policy", reviewLinks.value.source.policy)} data-v-98b12c2f>`);
						if (reviewLinks.value.source.policy === "allowed") _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.source_url)} target="_blank" rel="noopener noreferrer" data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.source_url)}</a>`);
						else _push(`<bdi data-v-98b12c2f>${ssrInterpolate(reviewLinks.value.source.host)}</bdi>`);
						_push(` · ${ssrInterpolate(copy.value[policyLabels[reviewLinks.value.source.policy]])}</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.destination)}</dt><dd${ssrRenderAttr("data-policy", reviewLinks.value.destination.policy)} data-v-98b12c2f><bdi data-v-98b12c2f>${ssrInterpolate(reviewLinks.value.destination.policy === "allowed" ? selectedReview.value.draft.destination_url : reviewLinks.value.destination.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[reviewLinks.value.destination.policy]])}</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.price)}</dt><dd data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.price_minor ?? "—")} ${ssrInterpolate(selectedReview.value.draft.currency ?? "")}</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.image)}</dt><dd data-v-98b12c2f>`);
						if (selectedReview.value.draft.image_url) _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.image_url)} target="_blank" rel="noopener noreferrer" data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.image_url)}</a>`);
						else _push(`<span data-v-98b12c2f>—</span>`);
						_push(`</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.rightsNote)}</dt><dd data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.image_rights_note || "—")}</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.rightsUrl)}</dt><dd data-v-98b12c2f>`);
						if (selectedReview.value.draft.image_rights_source_url) _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.image_rights_source_url)} target="_blank" rel="noopener noreferrer" data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.image_rights_source_url)}</a>`);
						else _push(`<span data-v-98b12c2f>—</span>`);
						_push(`</dd><dt data-v-98b12c2f>${ssrInterpolate(copy.value.rightsChecked)}</dt><dd data-v-98b12c2f>${ssrInterpolate(selectedReview.value.draft.image_rights_checked_at || "—")}</dd></dl>`);
						if (selectedReview.value.state === "pending" && !selectedReview.value.can_decide) _push(`<p class="state" data-v-98b12c2f>${ssrInterpolate(copy.value.selfBlock)}</p>`);
						else _push(`<!---->`);
						if (selectedReview.value.changed) _push(`<p class="state error" data-v-98b12c2f>${ssrInterpolate(copy.value.changed)}</p>`);
						else _push(`<!---->`);
						if (selectedReview.value.can_decide && !selectedReview.value.changed) _push(`<!--[--><label data-v-98b12c2f>${ssrInterpolate(copy.value.reason)}<textarea minlength="10" maxlength="1000" rows="2" data-v-98b12c2f>${ssrInterpolate(rejectionReason.value)}</textarea></label><div class="row-actions" data-v-98b12c2f><button type="button" data-action="approve"${ssrIncludeBooleanAttr(saving.value || reviewLinks.value.policy === "blocked") ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.approve)}</button><button type="button" class="danger" data-action="reject"${ssrIncludeBooleanAttr(saving.value || rejectionReason.value.trim().length < 10) ? " disabled" : ""} data-v-98b12c2f>${ssrInterpolate(copy.value.reject)}</button></div><!--]-->`);
						else _push(`<!---->`);
						_push(`</article>`);
					} else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			}
			_push(`</main>`);
		};
	}
});
// src/pages/AffiliateAdmin.vue
var _sfc_setup = AffiliateAdmin_vue_vue_type_script_setup_true_lang_default.setup;
AffiliateAdmin_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AffiliateAdmin.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AffiliateAdmin_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AffiliateAdmin_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-98b12c2f"]]);
export { AffiliateAdmin_default as default };
