import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, m as money } from "../entry-server.js";
// src/pages/CustomerSaved.vue?vue&type=script&setup=true&lang.ts
var CustomerSaved_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerSaved",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		useSession();
		const products = ref([]);
		const wishlist = ref([]);
		const followed = ref([]);
		const games = ref([]);
		const selected = ref("");
		const busy = ref(false);
		const ready = ref(false);
		const error = ref("");
		const nameFor = (name) => games.value.find((game) => game.name.toLowerCase() === name.toLowerCase());
		const options = computed(() => games.value.filter((game) => !followed.value.includes(game.name.toLowerCase())));
		async function load() {
			if (props.page === "wishlist") {
				const [items, catalog] = await Promise.all([api("shop/wishlist"), api("shop/products")]);
				wishlist.value = items.ids;
				products.value = catalog.products;
			} else {
				const [list, catalog] = await Promise.all([api("market/follows"), api("game-store")]);
				followed.value = list.games;
				games.value = catalog.games;
			}
			ready.value = true;
		}
		async function update(action) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			try {
				await action?.();
				await load();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => update());
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(_ctx.$t("customer." + __props.page))}</h1></div>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)} <button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.retry"))}</button></p>`);
			else _push(`<!---->`);
			if (!ready.value && !error.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("customer.loading"))}</p>`);
			else _push(`<!---->`);
			if (ready.value && __props.page === "wishlist") {
				_push(`<section class="surface space-y-4">`);
				if (!wishlist.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("customer.empty"))}</p>`);
				else {
					_push(`<ul class="customer-list"><!--[-->`);
					ssrRenderList(wishlist.value, (id) => {
						_push(`<li>`);
						if (products.value.find((item) => item.id === id)) {
							_push(`<!--[-->`);
							_push(ssrRenderComponent(_component_LocaleLink, { to: "/shop/" + products.value.find((item) => item.id === id)?.sku }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(products.value.find((item) => item.id === id)?.name)}`);
									else return [createTextVNode(toDisplayString(products.value.find((item) => item.id === id)?.name), 1)];
								}),
								_: 2
							}, _parent));
							_push(`<strong>${ssrInterpolate(unref(money)(products.value.find((item) => item.id === id)?.price ?? 0))}</strong><!--]-->`);
						} else _push(`<span>#${ssrInterpolate(id)} · ${ssrInterpolate(_ctx.$t("customer.outOfStock"))}</span>`);
						_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.remove"))}</button></li>`);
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
				_push(`<section class="surface space-y-4"><form class="button-row customer-follow-form"><label>${ssrInterpolate(_ctx.$t("customer.chooseGame"))}<select required><option value=""${ssrIncludeBooleanAttr(Array.isArray(selected.value) ? ssrLooseContain(selected.value, "") : ssrLooseEqual(selected.value, "")) ? " selected" : ""}>${ssrInterpolate(_ctx.$t("customer.chooseGame"))}</option><!--[-->`);
				ssrRenderList(options.value, (game) => {
					_push(`<option${ssrRenderAttr("value", game.name)}${ssrIncludeBooleanAttr(Array.isArray(selected.value) ? ssrLooseContain(selected.value, game.name) : ssrLooseEqual(selected.value, game.name)) ? " selected" : ""}>${ssrInterpolate(game.name)}</option>`);
				});
				_push(`<!--]--></select></label><button${ssrIncludeBooleanAttr(busy.value || !selected.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.follow"))}</button></form>`);
				if (!followed.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("customer.empty"))}</p>`);
				else {
					_push(`<ul class="customer-list"><!--[-->`);
					ssrRenderList(followed.value, (game) => {
						_push(`<li>`);
						if (nameFor(game)) _push(ssrRenderComponent(_component_LocaleLink, { to: {
							path: "/games",
							query: { game: nameFor(game)?.id }
						} }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(nameFor(game)?.name)}`);
								else return [createTextVNode(toDisplayString(nameFor(game)?.name), 1)];
							}),
							_: 2
						}, _parent));
						else _push(`<span>${ssrInterpolate(game)}</span>`);
						_push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(_ctx.$t("customer.unfollow"))}</button></li>`);
					});
					_push(`<!--]--></ul>`);
				}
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
var CustomerSaved_default = CustomerSaved_vue_vue_type_script_setup_true_lang_default;
export { CustomerSaved_default as default };
