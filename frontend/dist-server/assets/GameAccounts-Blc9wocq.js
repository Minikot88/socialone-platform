import { computed, defineAsyncComponent, defineComponent, unref, useSSRContext } from "vue";
import { ssrRenderComponent } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { t as GameAccountClassifieds_default } from "./GameAccountClassifieds-C3pTlNfv.js";
// src/pages/GameAccounts.vue?vue&type=script&setup=true&lang.ts
var GameAccounts_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameAccounts",
	__ssrInlineRender: true,
	setup(__props) {
		const PublishedGameAccounts = defineAsyncComponent(() => import("./PublishedGameAccounts-Bm0FgLm2.js"));
		const route = useRoute();
		const usePublishedListings = computed(() => route.query.view === "published" || typeof route.query.listing === "string" && /^[1-9]\d*$/.test(route.query.listing));
		return (_ctx, _push, _parent, _attrs) => {
			if (usePublishedListings.value) _push(ssrRenderComponent(unref(PublishedGameAccounts), _attrs, null, _parent));
			else _push(ssrRenderComponent(GameAccountClassifieds_default, _attrs, null, _parent));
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
var GameAccounts_default = GameAccounts_vue_vue_type_script_setup_true_lang_default;
export { GameAccounts_default as default };
