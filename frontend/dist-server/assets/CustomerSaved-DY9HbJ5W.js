import { computed, createTextVNode, createVNode, defineComponent, onBeforeUnmount, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { B as sampleLabel, G as _plugin_vue_export_helper_default, L as resolveGameArt, O as OfficialGameLogo_default, Y as money, at as useI18n, it as usePublicData, j as useSession, q as api } from "../entry-server.js";
// src/pages/CustomerSaved.vue?vue&type=script&setup=true&lang.ts
var CustomerSaved_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerSaved",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const { locale } = useI18n();
		const session = useSession();
		const publicData = usePublicData();
		const customerId = computed(() => session.account?.role === "customer" ? session.account.id : null);
		const products = ref([]);
		const wishlist = ref([]);
		const followed = ref([]);
		const games = ref([]);
		const selected = ref("");
		const busy = ref(false);
		const ready = ref(false);
		const failure = ref();
		let revision = 0;
		const nameFor = (name) => games.value.find((game) => game.name.toLowerCase() === name.toLowerCase());
		function followedLogo(name) {
			const marks = games.value.filter((game) => game.name.toLowerCase() === name.toLowerCase()).map((game) => resolveGameArt(game).logo);
			const mark = marks[0];
			return mark && marks.every((entry) => entry?.url === mark.url) ? mark : void 0;
		}
		const options = computed(() => games.value.filter((game) => !followed.value.includes(game.name.toLowerCase())));
		const savedItems = computed(() => {
			const published = new Map(products.value.map((item) => [item.id, item]));
			return wishlist.value.map((id) => ({
				id,
				product: published.get(id)
			}));
		});
		async function update(change) {
			if (busy.value || customerId.value === null) return;
			const current = revision;
			busy.value = true;
			failure.value = void 0;
			try {
				if (change) {
					await api(change.route, {
						body: change.body,
						csrf: session.account?.csrf
					});
					if (current !== revision) return;
					change = void 0;
					selected.value = "";
				}
				ready.value = false;
				if (props.page === "wishlist") {
					const items = await api("shop/wishlist");
					if (current !== revision) return;
					wishlist.value = items.ids;
					products.value = items.products;
				} else {
					const [list, catalog] = await Promise.all([api("market/follows"), api("game-store").catch(() => null)]);
					if (current !== revision) return;
					followed.value = list.games;
					const verifiedSnapshot = publicData.value?.catalog;
					if (verifiedSnapshot?.term_sync && verifiedSnapshot.games.length) games.value = verifiedSnapshot.games;
					else if (catalog?.games.length) games.value = catalog.games;
					else {
						const syncedCatalog = await api("market/catalog").catch(() => null);
						if (current !== revision) return;
						games.value = syncedCatalog?.term_sync ? syncedCatalog.games : [];
						if (!syncedCatalog || !syncedCatalog.term_sync && !catalog) failure.value = "read";
					}
				}
				ready.value = true;
			} catch {
				if (current === revision) failure.value = change ?? "read";
			} finally {
				if (current === revision) busy.value = false;
			}
		}
		function reset() {
			revision++;
			failure.value = void 0;
			busy.value = false;
			ready.value = false;
			selected.value = "";
			wishlist.value = [];
			products.value = [];
			followed.value = [];
			games.value = [];
			update();
		}
		onMounted(reset);
		watch([
			customerId,
			() => session.account?.csrf,
			() => props.page
		], reset, { flush: "sync" });
		watch(selected, () => {
			if (failure.value !== "read" && failure.value?.body.enabled) failure.value = void 0;
		});
		onBeforeUnmount(() => {
			revision++;
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading" data-v-53eab2d2><h1 data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer." + __props.page))}</h1></div>`);
			if (customerId.value === null) _push(`<p role="alert" data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.accountOnly"))}</p>`);
			else if (failure.value) _push(`<p role="alert" data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.requestFailed"))} <button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.retry"))}</button></p>`);
			else if (!ready.value) _push(`<p role="status" data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.loading"))}</p>`);
			else _push(`<!---->`);
			if (ready.value && __props.page === "wishlist") {
				_push(`<section class="surface customer-saved-panel"${ssrRenderAttr("aria-busy", busy.value)} data-v-53eab2d2>`);
				if (!wishlist.value.length) _push(`<p data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.empty"))}</p>`);
				else {
					_push(`<ul class="customer-list" data-v-53eab2d2><!--[-->`);
					ssrRenderList(savedItems.value, ({ id, product }) => {
						_push(`<li data-v-53eab2d2>`);
						if (product) {
							_push(`<div class="customer-saved-product" data-v-53eab2d2>`);
							_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop/" + product.sku }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(product.name)}`);
									else return [createTextVNode(toDisplayString(product.name), 1)];
								}),
								_: 2
							}, _parent));
							if (product.is_sample) _push(`<span class="sample-label" data-v-53eab2d2>${ssrInterpolate(unref(sampleLabel)(unref(locale)))}</span>`);
							else _push(`<!---->`);
							_push(`<strong data-v-53eab2d2>${ssrInterpolate(unref(money)(product.price))}</strong></div>`);
						} else _push(`<span data-v-53eab2d2>#${ssrInterpolate(id)} · ${ssrInterpolate(_ctx.$t("customer.unavailable"))}</span>`);
						_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("customer.remove") + " " + (product?.name || "#" + id))} data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.remove"))}</button></li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("customer.browseShop"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("customer.browseShop")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else _push(`<!---->`);
			if (ready.value && __props.page === "followedGames") {
				_push(`<section class="surface customer-saved-panel"${ssrRenderAttr("aria-busy", busy.value)} data-v-53eab2d2><form class="button-row customer-follow-form" data-v-53eab2d2><label data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.chooseGame"))} <select${ssrIncludeBooleanAttr(busy.value || !options.value.length) ? " disabled" : ""} required data-v-53eab2d2><option value="" data-v-53eab2d2${ssrIncludeBooleanAttr(Array.isArray(selected.value) ? ssrLooseContain(selected.value, "") : ssrLooseEqual(selected.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("customer.chooseGame"))}</option><!--[-->`);
				ssrRenderList(options.value, (game) => {
					_push(`<option${ssrRenderAttr("value", game.name)} data-v-53eab2d2${ssrIncludeBooleanAttr(Array.isArray(selected.value) ? ssrLooseContain(selected.value, game.name) : ssrLooseEqual(selected.value, game.name)) ? " selected" : ""}>${ssrInterpolate(game.name)}</option>`);
				});
				_push(`<!--]--></select></label><button${ssrIncludeBooleanAttr(busy.value || !selected.value) ? " disabled" : ""} data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.follow"))}</button></form>`);
				if (!followed.value.length && failure.value !== "read") _push(`<p data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.empty"))}</p>`);
				else if (followed.value.length) {
					_push(`<ul class="customer-list" data-v-53eab2d2><!--[-->`);
					ssrRenderList(followed.value, (game) => {
						_push(`<li data-v-53eab2d2>`);
						if (nameFor(game)) _push(ssrRenderComponent(_component_LocaleLink, {
							class: "customer-followed-game",
							to: {
								path: "/games",
								query: { game: nameFor(game)?.id }
							}
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(OfficialGameLogo_default, {
										class: "customer-followed-logo",
										logo: followedLogo(game),
										name: game,
										decorative: ""
									}, null, _parent, _scopeId));
									_push(` ${ssrInterpolate(nameFor(game)?.name)}`);
								} else return [createVNode(OfficialGameLogo_default, {
									class: "customer-followed-logo",
									logo: followedLogo(game),
									name: game,
									decorative: ""
								}, null, 8, ["logo", "name"]), createTextVNode(" " + toDisplayString(nameFor(game)?.name), 1)];
							}),
							_: 2
						}, _parent));
						else _push(`<span data-v-53eab2d2>${ssrInterpolate(game)}</span>`);
						_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-label", _ctx.$t("customer.unfollow") + " " + (nameFor(game)?.name || game))} data-v-53eab2d2>${ssrInterpolate(_ctx.$t("customer.unfollow"))}</button></li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<!---->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/games" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.marketTopup"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.marketTopup")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerSaved.vue
var _sfc_setup = CustomerSaved_vue_vue_type_script_setup_true_lang_default.setup;
CustomerSaved_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerSaved.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerSaved_default = /*#__PURE__*/ _plugin_vue_export_helper_default(CustomerSaved_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-53eab2d2"]]);
export { CustomerSaved_default as default };
