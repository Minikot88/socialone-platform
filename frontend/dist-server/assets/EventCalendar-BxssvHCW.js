import { computed, createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { J as locales, U as api, V as _plugin_vue_export_helper_default, _ as MediaCover_default, b as intersectsMonth, et as usePublicData, r as thaiDate, tt as useI18n, v as EditorialSample_default, y as contentStatus } from "../entry-server.js";
// src/pages/EventCalendar.vue?vue&type=script&setup=true&lang.ts
var timeZone = "Asia/Bangkok";
var EventCalendar_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "EventCalendar",
	__ssrInlineRender: true,
	setup(__props) {
		const { locale } = useI18n();
		const snapshot = usePublicData();
		const articles = ref(snapshot.value?.articles || []);
		const scheduled = ref([]);
		let generation = 0;
		async function loadCalendar() {
			const current = ++generation;
			scheduled.value = [];
			try {
				const feeds = await Promise.all(["event", "skin"].map((kind) => api(`studio/public/items?kind=${kind}&locale=${encodeURIComponent(locale.value)}`)));
				if (current !== generation) return;
				scheduled.value = feeds.flatMap((feed) => feed.items.map((item) => ({
					...item,
					studio: true,
					game: "",
					category: item.kind,
					verified: item.data_source !== "SIMULATED",
					is_sample: item.data_source === "SIMULATED",
					image: item.image_url,
					image_credit: item.source_owner,
					starts_at: item.starts_at || item.publish_at
				})));
			} catch {
				if (current === generation) scheduled.value = [];
			}
		}
		onMounted(loadCalendar);
		watch(locale, loadCalendar);
		const currentDate = new Intl.DateTimeFormat("en", {
			calendar: "gregory",
			numberingSystem: "latn",
			timeZone,
			year: "numeric",
			month: "2-digit"
		}).formatToParts(/* @__PURE__ */ new Date());
		const selectedYear = ref(currentDate.find((part) => part.type === "year").value);
		const selectedMonth = ref(currentDate.find((part) => part.type === "month").value);
		const month = computed(() => selectedYear.value + "-" + selectedMonth.value);
		const monthOptions = computed(() => {
			const language = locales.find((item) => item.code === locale.value)?.htmlLang ?? "th";
			const formatter = new Intl.DateTimeFormat(language, {
				calendar: "gregory",
				timeZone,
				month: "long"
			});
			return Array.from({ length: 12 }, (_, index) => ({
				value: String(index + 1).padStart(2, "0"),
				label: formatter.format(new Date(Date.UTC(2e3, index, 1)))
			}));
		});
		const error = ref("");
		const loading = ref(!snapshot.value);
		const events = computed(() => [...articles.value, ...scheduled.value].filter((a) => ["event", "skin"].includes(a.category)).filter((a) => intersectsMonth(a, month.value)).sort((a, b) => (a.release_date || a.starts_at || "").localeCompare(b.release_date || b.starts_at || "")));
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
			_push(`<!--[--><div class="page-heading event-heading" data-v-7fd33583><h1 data-v-7fd33583>${ssrInterpolate(unref(snapshot)?.translation?.title || _ctx.$t("common.events"))}</h1><p data-v-7fd33583>${ssrInterpolate(_ctx.$t("eventCalendar.001"))}</p></div><div class="surface calendar-month-fields" data-v-7fd33583><label data-v-7fd33583>${ssrInterpolate(_ctx.$t("eventCalendar.002"))} <select data-v-7fd33583><!--[-->`);
			ssrRenderList(monthOptions.value, (item) => {
				_push(`<option${ssrRenderAttr("value", item.value)} data-v-7fd33583${ssrIncludeBooleanAttr(Array.isArray(selectedMonth.value) ? ssrLooseContain(selectedMonth.value, item.value) : ssrLooseEqual(selectedMonth.value, item.value)) ? " selected" : ""}>${ssrInterpolate(item.label)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-7fd33583>${ssrInterpolate(_ctx.$t("eventCalendar.yearLabel"))} <input${ssrRenderAttr("value", selectedYear.value)} type="number" inputmode="numeric" min="1" max="9999" step="1" data-v-7fd33583></label></div>`);
			if (error.value) _push(`<p role="alert" data-v-7fd33583>${ssrInterpolate(error.value)}</p>`);
			else if (loading.value) _push(`<p role="status" data-v-7fd33583>${ssrInterpolate(_ctx.$t("eventCalendar.003"))}</p>`);
			else if (!events.value.length) _push(`<p data-v-7fd33583>${ssrInterpolate(_ctx.$t("eventCalendar.004"))}</p>`);
			else _push(`<!---->`);
			_push(`<section class="tile-grid event-card-grid" data-v-7fd33583><!--[-->`);
			ssrRenderList(events.value, (event) => {
				_push(`<article class="surface event-card" data-v-7fd33583>`);
				if (event.is_sample === true) _push(ssrRenderComponent(EditorialSample_default, { slug: event.slug }, null, _parent));
				else _push(ssrRenderComponent(MediaCover_default, {
					class: "event-card-cover",
					src: event.image,
					alt: event.image_alt,
					title: event.title,
					credit: event.image_credit || void 0
				}, null, _parent));
				_push(`<p class="eyebrow" data-v-7fd33583>${ssrInterpolate(event.category === "skin" ? _ctx.$t("eventCalendar.005") : _ctx.$t("eventCalendar.006"))} · ${ssrInterpolate(event.game)}</p><h2 data-v-7fd33583>${ssrInterpolate(event.title)}</h2>`);
				if (event.starts_at) {
					_push(`<p data-v-7fd33583>${ssrInterpolate(unref(thaiDate)(event.starts_at))}`);
					if (event.ends_at) _push(`<!--[--> – ${ssrInterpolate(unref(thaiDate)(event.ends_at))}<!--]-->`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else {
					_push(`<p data-v-7fd33583>${ssrInterpolate(_ctx.$t("realContent.dateOnly"))}: ${ssrInterpolate(event.release_date)}`);
					if (event.sale_end_date) _push(`<!--[--> – ${ssrInterpolate(event.sale_end_date)}<!--]-->`);
					else _push(`<!---->`);
					_push(`</p>`);
				}
				_push(`<p data-v-7fd33583>${ssrInterpolate(event.summary)}</p><p class="status-badge"${ssrRenderAttr("data-availability", unref(contentStatus)(event))} data-v-7fd33583>${ssrInterpolate(_ctx.$t("realContent." + unref(contentStatus)(event)))}</p>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "studio" in event ? "/pages/" + event.slug : "/skins?article=" + event.slug }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("common.details"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("common.details")), 1)];
					}),
					_: 2
				}, _parent));
				_push(`</article>`);
			});
			_push(`<!--]--></section><div class="calendar-links" data-v-7fd33583>`);
			_push(ssrRenderComponent(_component_LocaleLink, { to: "/skins" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(_ctx.$t("eventCalendar.009"))}`);
					else return [createTextVNode(toDisplayString(_ctx.$t("eventCalendar.009")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</div><!--]-->`);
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
var EventCalendar_default = /*#__PURE__*/ _plugin_vue_export_helper_default(EventCalendar_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-7fd33583"]]);
export { EventCalendar_default as default };
