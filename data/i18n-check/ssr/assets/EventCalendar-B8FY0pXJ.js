import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrInterpolate, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { f as api, u as usePublicData } from "../entry-server.js";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/EventCalendar.vue?vue&type=script&setup=true&lang.ts
var EventCalendar_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "EventCalendar",
	__ssrInlineRender: true,
	setup(__props) {
		const snapshot = usePublicData();
		const articles = ref(snapshot.value?.articles || []);
		function bangkokMonth(value) {
			const parts = new Intl.DateTimeFormat("en", {
				timeZone: "Asia/Bangkok",
				year: "numeric",
				month: "2-digit"
			}).formatToParts(new Date(value));
			return parts.find((p) => p.type === "year").value + "-" + parts.find((p) => p.type === "month").value;
		}
		const month = ref(bangkokMonth(/* @__PURE__ */ new Date()));
		const error = ref("");
		const loading = ref(!snapshot.value);
		const events = computed(() => articles.value.filter((a) => ["event", "skin"].includes(a.category) && a.starts_at).filter((a) => bangkokMonth(a.starts_at) === month.value).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()));
		onMounted(async () => {
			try {
				if (!snapshot.value) articles.value = (await api("market/articles")).articles;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		});
		watch(snapshot, (data) => {
			if (data) {
				articles.value = data.articles;
				loading.value = false;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common.events"))}</h1><p>${ssrInterpolate(_ctx.$t("eventCalendar.001"))}</p></div><label class="surface">${ssrInterpolate(_ctx.$t("eventCalendar.002"))}<input${ssrRenderAttr("value", month.value)} type="month"></label>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else if (loading.value) _push(`<p role="status">${ssrInterpolate(_ctx.$t("eventCalendar.003"))}</p>`);
			else if (!events.value.length) _push(`<p>${ssrInterpolate(_ctx.$t("eventCalendar.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<section class="tile-grid"><!--[-->`);
			ssrRenderList(events.value, (event) => {
				_push(`<article class="surface space-y-3"><p class="eyebrow">${ssrInterpolate(event.category === "skin" ? _ctx.$t("eventCalendar.005") : _ctx.$t("eventCalendar.006"))} · ${ssrInterpolate(event.game)}</p><h2>${ssrInterpolate(event.title)}</h2><p>${ssrInterpolate(unref(thaiDate)(event.starts_at))}`);
				if (event.ends_at) _push(`<!--[--> – ${ssrInterpolate(unref(thaiDate)(event.ends_at))}<!--]-->`);
				else _push(`<!---->`);
				_push(`</p><p>${ssrInterpolate(event.summary)}</p><p>${ssrInterpolate(event.verified ? _ctx.$t("eventCalendar.007") : _ctx.$t("eventCalendar.008"))}</p>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/skins?article=" + event.slug }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</article>`);
			});
			_push(`<!--]--></section>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/skins" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("eventCalendar.009"))}`);
					else return [createTextVNode(toDisplayString(_ctx.$t("eventCalendar.009")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`<!--]-->`);
		};
	}
});
// src/pages/EventCalendar.vue
var _sfc_setup = EventCalendar_vue_vue_type_script_setup_true_lang_default.setup;
EventCalendar_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/EventCalendar.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var EventCalendar_default = EventCalendar_vue_vue_type_script_setup_true_lang_default;
export { EventCalendar_default as default };
