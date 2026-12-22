import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, defineComponent, mergeProps, nextTick, onMounted, ref, unref, useId, useSSRContext, watch } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderSlot } from "vue/server-renderer";
import { c as workspacePlatforms, o as safeWorkspaceDestination, s as workspaceCategories, tt as useI18n } from "../entry-server.js";
import { ArrowDown, ArrowUpRight, Check, ChevronRight, Crown, Layers3, ListChecks, Search, Sparkles, Tag } from "lucide-vue-next";
// src/components/MembershipWorkspace.vue?vue&type=script&setup=true&lang.ts
var MembershipWorkspace_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MembershipWorkspace",
	__ssrInlineRender: true,
	props: {
		initialPlatform: {},
		initialPlan: {},
		mode: {},
		preview: { type: Boolean }
	},
	setup(__props) {
		const props = __props;
		const labels = {
			th: {
				title: "บริการแพลตฟอร์ม",
				accent: "และสมาชิกดิจิทัล",
				intro: "สำรวจแพ็กเกจสตรีมมิง เครื่องมือทำงาน และบริการ AI พร้อมเทียบระยะเวลาและคุณสมบัติ",
				shortcuts: "แพ็กเกจแนะนำ",
				platform: "เลือกแอปหรือแพลตฟอร์ม",
				platformIntro: "ค้นหาตามชื่อหรือหมวดบริการ",
				platformSearch: "ค้นหาแพลตฟอร์ม",
				all: "ทั้งหมด",
				plans: "เลือกแพ็กเกจ",
				planIntro: "เปรียบเทียบระยะเวลาและคุณสมบัติ",
				searchPlan: "ค้นหาแพ็กเกจ",
				noPlatforms: "ไม่พบแพลตฟอร์มที่ตรงกับตัวกรอง",
				noPlans: "ไม่พบแพ็กเกจที่ตรงกับคำค้น",
				selectPlatform: "เลือกแพลตฟอร์มเพื่อดูแพ็กเกจ",
				choosePlan: "เลือกแพ็กเกจเพื่อดูรายละเอียด",
				sample: "ข้อมูลตัวอย่าง",
				price: "ราคาตัวอย่าง",
				regularPrice: "ราคาอ้างอิงตัวอย่าง",
				discount: "ส่วนลดตัวอย่าง",
				summary: "สรุปแพ็กเกจ",
				summaryIntro: "ตรวจรายละเอียดก่อนเปิดเว็บผู้ให้บริการ",
				official: "ดูที่เว็บไซต์ผู้ให้บริการ",
				unavailable: "ยังไม่มีลิงก์ผู้ให้บริการที่ตรวจสอบแล้ว",
				disclosure: "แพ็กเกจและราคานี้ใช้สำหรับทดลองเปรียบเทียบ ตรวจราคาและเงื่อนไขจริงบนเว็บไซต์ผู้ให้บริการ",
				viewPlans: "ไปที่แพ็กเกจ",
				viewSummary: "ไปที่สรุปแพ็กเกจ",
				compare: "เปรียบเทียบ",
				remove: "นำออกจากการเปรียบเทียบ",
				clear: "ล้างรายการ",
				comparison: "เปรียบเทียบแพ็กเกจตัวอย่าง",
				limit: "เปรียบเทียบได้สูงสุด 3 แพ็กเกจ",
				offer: "แพ็กเกจ",
				duration: "ระยะเวลา",
				feature: "คุณสมบัติ",
				emptyComparison: "เลือกเปรียบเทียบในรายการแพ็กเกจเพื่อเริ่มดูข้อแตกต่าง"
			},
			en: {
				title: "Platforms",
				accent: "& digital memberships",
				intro: "Explore streaming, productivity and AI plans. Compare their terms and features before visiting the provider.",
				shortcuts: "Featured plans",
				platform: "Choose a platform",
				platformIntro: "Search by name or service category",
				platformSearch: "Search platforms",
				all: "All",
				plans: "Choose a plan",
				planIntro: "Compare plan terms and features",
				searchPlan: "Search plans",
				noPlatforms: "No platforms match these filters.",
				noPlans: "No plans match this search.",
				selectPlatform: "Choose a platform to view its plans.",
				choosePlan: "Choose a plan to see its details.",
				sample: "Sample data",
				price: "Sample price",
				regularPrice: "Sample reference price",
				discount: "Sample discount",
				summary: "Plan summary",
				summaryIntro: "Review the details before visiting the provider",
				official: "Visit the provider’s website",
				unavailable: "No verified provider link is available",
				disclosure: "Plans and prices are for comparison practice. Check the provider’s site for actual prices and terms.",
				viewPlans: "Go to plans",
				viewSummary: "Go to plan summary",
				compare: "Compare",
				remove: "Remove from comparison",
				clear: "Clear selections",
				comparison: "Compare sample plans",
				limit: "Compare up to 3 plans",
				offer: "Plan",
				duration: "Duration",
				feature: "Features",
				emptyComparison: "Choose Compare on a plan to start comparing."
			},
			ar: {
				title: "المنصات",
				accent: "والعضويات الرقمية",
				intro: "استكشف خطط البث والإنتاجية والذكاء الاصطناعي وقارن المدة والمزايا قبل زيارة موقع المزود.",
				shortcuts: "الخطط المميزة",
				platform: "اختر منصة",
				platformIntro: "ابحث بالاسم أو فئة الخدمة",
				platformSearch: "البحث عن منصات",
				all: "الكل",
				plans: "اختر خطة",
				planIntro: "قارن مدة الخطط ومزاياها",
				searchPlan: "البحث عن الخطط",
				noPlatforms: "لا توجد منصات تطابق هذه الفلاتر.",
				noPlans: "لا توجد خطط تطابق هذا البحث.",
				selectPlatform: "اختر منصة لعرض خططها.",
				choosePlan: "اختر خطة لعرض تفاصيلها.",
				sample: "بيانات توضيحية",
				price: "سعر توضيحي",
				regularPrice: "سعر مرجعي توضيحي",
				discount: "خصم توضيحي",
				summary: "ملخص الخطة",
				summaryIntro: "راجع التفاصيل قبل زيارة موقع المزود",
				official: "زيارة موقع المزود",
				unavailable: "لا يتوفر رابط مؤكد للمزود",
				disclosure: "الخطط والأسعار أمثلة للمقارنة. راجع موقع المزود لمعرفة الأسعار والشروط الفعلية.",
				viewPlans: "انتقل إلى الخطط",
				viewSummary: "انتقل إلى ملخص الخطة",
				compare: "قارن",
				remove: "أزل من المقارنة",
				clear: "امسح الاختيارات",
				comparison: "قارن الخطط التوضيحية",
				limit: "يمكنك مقارنة ما يصل إلى 3 خطط",
				offer: "الخطة",
				duration: "المدة",
				feature: "المزايا",
				emptyComparison: "اختر قارن بجانب إحدى الخطط لبدء المقارنة."
			}
		};
		const { locale } = useI18n();
		const copy = computed(() => locale.value === "th" ? labels.th : locale.value === "ar" ? labels.ar : labels.en);
		const language = computed(() => locale.value === "th" ? "th" : "en");
		const instanceId = useId();
		const titleId = `${instanceId}-title`;
		const platformHeading = `${instanceId}-platforms`;
		const plansHeading = `${instanceId}-plans`;
		const summaryHeading = `${instanceId}-summary`;
		const comparisonHeading = `${instanceId}-comparison`;
		const currency = computed(() => new Intl.NumberFormat(locale.value, {
			style: "currency",
			currency: "THB"
		}));
		const percent = computed(() => new Intl.NumberFormat(locale.value, {
			style: "percent",
			maximumFractionDigits: 0
		}));
		function startingPlatform() {
			return workspacePlatforms.find((platform) => platform.id === props.initialPlatform) ?? workspacePlatforms.find((platform) => platform.plans.some((plan) => plan.id === props.initialPlan)) ?? workspacePlatforms[0];
		}
		function firstPlan(platform) {
			return platform?.plans.find((plan) => plan.id === props.initialPlan) ?? platform?.plans[0];
		}
		const firstPlatform = startingPlatform();
		const platformId = ref(firstPlatform?.id);
		const planId = ref(firstPlan(firstPlatform)?.id);
		const platformQuery = ref("");
		const planQuery = ref("");
		const categoryId = ref("all");
		const comparison = ref([]);
		const brokenLogos = ref([]);
		function matches(query, values) {
			const normalized = query.trim().toLocaleLowerCase(locale.value);
			return values.some((value) => value.toLocaleLowerCase(locale.value).includes(normalized));
		}
		const categoryName = (id) => workspaceCategories.find((category) => category.id === id)?.label[language.value] ?? "";
		const platformResults = computed(() => workspacePlatforms.filter((platform) => (categoryId.value === "all" || platform.category === categoryId.value) && matches(platformQuery.value, [platform.name, categoryName(platform.category)])));
		const platform = computed(() => workspacePlatforms.find((item) => item.id === platformId.value));
		const planResults = computed(() => (platform.value?.plans ?? []).filter((plan) => matches(planQuery.value, [
			plan.title,
			plan.duration[language.value],
			plan.feature[language.value]
		])));
		const currentPlan = computed(() => planResults.value.find((plan) => plan.id === planId.value));
		const officialLink = computed(() => currentPlan.value ? safeWorkspaceDestination(currentPlan.value.destination ?? platform.value?.destination) : void 0);
		const referencePrice = computed(() => currentPlan.value && hasDiscount(currentPlan.value) ? currentPlan.value.regularPrice : void 0);
		const savings = computed(() => referencePrice.value !== void 0 && currentPlan.value ? referencePrice.value - currentPlan.value.price : void 0);
		const featured = computed(() => workspacePlatforms.filter((item) => [
			"hbo-max",
			"netflix",
			"youtube",
			"chatgpt"
		].includes(item.id) && item.plans.length).slice(0, 4));
		watch(platformResults, (results) => {
			if (!results.some((item) => item.id === platformId.value)) choosePlatform(results[0]);
		});
		watch(planResults, (results) => {
			if (!results.some((item) => item.id === planId.value)) planId.value = results[0]?.id;
		});
		watch(() => [props.initialPlatform, props.initialPlan], () => {
			categoryId.value = "all";
			platformQuery.value = "";
			choosePlatform(startingPlatform(), props.initialPlan);
		});
		async function focusMode() {
			const id = props.mode === "details" ? summaryHeading : props.mode === "compare" ? comparisonHeading : void 0;
			if (!id) return;
			await nextTick();
			const heading = document.getElementById(id);
			heading?.focus({ preventScroll: true });
			heading?.scrollIntoView?.({ block: "start" });
		}
		onMounted(focusMode);
		watch(() => props.mode, focusMode, { flush: "post" });
		function choosePlatform(next, requestedPlan) {
			platformId.value = next?.id;
			planQuery.value = "";
			planId.value = (next?.plans.find((item) => item.id === requestedPlan) ?? next?.plans[0])?.id;
		}
		function hasDiscount(plan) {
			return typeof plan.regularPrice === "number" && plan.regularPrice > plan.price;
		}
		function isCompared(item, plan) {
			return comparison.value.some((entry) => entry.platform.id === item.id && entry.plan.id === plan.id);
		}
		function mark(platform) {
			return platform.logo && !brokenLogos.value.includes(platform.id) ? platform.logo : void 0;
		}
		function initialMark(platform) {
			return platform.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "membership-workspace",
				"data-membership-workspace": "",
				"data-membership-preview": __props.preview || void 0,
				"aria-labelledby": titleId
			}, _attrs))}><header class="mw-hero"><div class="mw-hero-copy"><h1${ssrRenderAttr("id", titleId)}>`);
			_push(ssrRenderComponent(unref(Crown), { "aria-hidden": "true" }, null, _parent));
			_push(`<span>${ssrInterpolate(copy.value.title)} <strong>${ssrInterpolate(copy.value.accent)}</strong></span></h1><p>${ssrInterpolate(copy.value.intro)}</p><p class="mw-sample">`);
			_push(ssrRenderComponent(unref(Tag), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.sample)}</p></div>`);
			if (featured.value.length) {
				_push(`<div class="mw-hero-art" aria-hidden="true"><span class="mw-hero-brand">S</span><!--[-->`);
				ssrRenderList(featured.value, (item) => {
					_push(`<span class="mw-brandmark"${ssrRenderAttr("data-mw-brand", item.id)}>`);
					if (mark(item)) _push(`<img${ssrRenderAttr("src", mark(item))} alt="" width="44" height="44">`);
					else _push(`<span>${ssrInterpolate(initialMark(item))}</span>`);
					_push(`</span>`);
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			_push(`</header>`);
			if (featured.value.length) {
				_push(`<div class="mw-featured"><h2>`);
				_push(ssrRenderComponent(unref(Sparkles), { "aria-hidden": "true" }, null, _parent));
				_push(`${ssrInterpolate(copy.value.shortcuts)}</h2><ul><!--[-->`);
				ssrRenderList(featured.value, (item) => {
					_push(`<li><button type="button"${ssrRenderAttr("aria-controls", plansHeading)}><span class="mw-brandmark"${ssrRenderAttr("data-mw-brand", item.id)} aria-hidden="true">`);
					if (mark(item)) _push(`<img${ssrRenderAttr("src", mark(item))} alt="" width="32" height="32">`);
					else _push(`<span>${ssrInterpolate(initialMark(item))}</span>`);
					_push(`</span><span><strong dir="auto">${ssrInterpolate(item.name)}</strong><small dir="auto">${ssrInterpolate(item.plans[0]?.title)}</small></span></button></li>`);
				});
				_push(`<!--]--></ul></div>`);
			} else _push(`<!---->`);
			_push(`<div class="mw-columns"><section class="mw-panel mw-platform-panel"${ssrRenderAttr("aria-labelledby", platformHeading)}><header class="mw-panel-head"><span class="mw-panel-icon">`);
			_push(ssrRenderComponent(unref(Layers3), { "aria-hidden": "true" }, null, _parent));
			_push(`</span><div><h2${ssrRenderAttr("id", platformHeading)}>${ssrInterpolate(copy.value.platform)}</h2><p>${ssrInterpolate(copy.value.platformIntro)}</p></div></header><label class="mw-search"><span class="sr-only">${ssrInterpolate(copy.value.platformSearch)}</span>`);
			_push(ssrRenderComponent(unref(Search), { "aria-hidden": "true" }, null, _parent));
			_push(`<input${ssrRenderAttr("value", platformQuery.value)} type="search"${ssrRenderAttr("placeholder", copy.value.platformSearch)} data-membership-search="platform"></label><div class="mw-categories" role="group"${ssrRenderAttr("aria-label", copy.value.platformIntro)}><button type="button" data-membership-category="all"${ssrRenderAttr("aria-pressed", categoryId.value === "all")}>${ssrInterpolate(copy.value.all)}</button><!--[-->`);
			ssrRenderList(unref(workspaceCategories), (category) => {
				_push(`<button type="button"${ssrRenderAttr("data-membership-category", category.id)}${ssrRenderAttr("aria-pressed", categoryId.value === category.id)}>${ssrInterpolate(category.label[language.value])}</button>`);
			});
			_push(`<!--]--></div>`);
			if (platformResults.value.length) {
				_push(`<ul class="mw-platform-list"><!--[-->`);
				ssrRenderList(platformResults.value, (item) => {
					_push(`<li><button type="button"${ssrRenderAttr("data-membership-platform", item.id)}${ssrRenderAttr("aria-pressed", platformId.value === item.id)}${ssrRenderAttr("aria-controls", plansHeading)}><span class="mw-brandmark"${ssrRenderAttr("data-mw-brand", item.id)} aria-hidden="true">`);
					if (mark(item)) _push(`<img${ssrRenderAttr("src", mark(item))} alt="" width="38" height="38">`);
					else _push(`<span>${ssrInterpolate(initialMark(item))}</span>`);
					_push(`</span><span class="mw-platform-name"><strong dir="auto">${ssrInterpolate(item.name)}</strong><small>${ssrInterpolate(categoryName(item.category))}</small></span>`);
					if (platformId.value === item.id) _push(ssrRenderComponent(unref(Check), {
						class: "mw-row-check",
						"aria-hidden": "true"
					}, null, _parent));
					else _push(ssrRenderComponent(unref(ChevronRight), {
						class: "mw-chevron",
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button></li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<p class="mw-empty" role="status">${ssrInterpolate(copy.value.noPlatforms)}</p>`);
			if (platform.value) {
				_push(`<a class="mw-jump"${ssrRenderAttr("href", `#${plansHeading}`)}>${ssrInterpolate(copy.value.viewPlans)} `);
				_push(ssrRenderComponent(unref(ArrowDown), { "aria-hidden": "true" }, null, _parent));
				_push(`</a>`);
			} else _push(`<!---->`);
			_push(`</section><section class="mw-panel mw-plan-panel"${ssrRenderAttr("aria-labelledby", plansHeading)}><header class="mw-panel-head"><span class="mw-panel-icon">`);
			_push(ssrRenderComponent(unref(ListChecks), { "aria-hidden": "true" }, null, _parent));
			_push(`</span><div><h2${ssrRenderAttr("id", plansHeading)} tabindex="-1">${ssrInterpolate(copy.value.plans)}</h2><p>${ssrInterpolate(copy.value.planIntro)}`);
			if (platform.value) _push(`<!--[--> · <bdi>${ssrInterpolate(platform.value.name)}</bdi><!--]-->`);
			else _push(`<!---->`);
			_push(`</p></div></header><label class="mw-search"><span class="sr-only">${ssrInterpolate(copy.value.searchPlan)}</span>`);
			_push(ssrRenderComponent(unref(Search), { "aria-hidden": "true" }, null, _parent));
			_push(`<input${ssrRenderAttr("value", planQuery.value)} type="search"${ssrRenderAttr("placeholder", copy.value.searchPlan)}${ssrIncludeBooleanAttr(!platform.value) ? " disabled" : ""} data-membership-search="plan"></label>`);
			if (platform.value && planResults.value.length) {
				_push(`<ul class="mw-plan-list"><!--[-->`);
				ssrRenderList(planResults.value, (plan) => {
					_push(`<li class="${ssrRenderClass({ "mw-plan-card--selected": planId.value === plan.id })}"><button class="mw-plan-pick" type="button"${ssrRenderAttr("data-membership-plan", plan.id)}${ssrRenderAttr("aria-pressed", planId.value === plan.id)}><span class="mw-brandmark mw-plan-logo"${ssrRenderAttr("data-mw-brand", platform.value.id)} aria-hidden="true">`);
					if (mark(platform.value)) _push(`<img${ssrRenderAttr("src", mark(platform.value))} alt="" width="52" height="52">`);
					else _push(`<span>${ssrInterpolate(initialMark(platform.value))}</span>`);
					_push(`</span><span class="mw-plan-copy"><strong dir="auto">${ssrInterpolate(plan.title)}</strong><small>${ssrInterpolate(plan.duration[language.value])} · ${ssrInterpolate(plan.feature[language.value])}</small></span><span class="mw-price"><small>${ssrInterpolate(copy.value.price)}</small><strong><bdi>${ssrInterpolate(currency.value.format(plan.price))}</bdi></strong></span><span class="mw-selection-dot" aria-hidden="true">`);
					if (planId.value === plan.id) _push(ssrRenderComponent(unref(Check), null, null, _parent));
					else _push(`<!---->`);
					_push(`</span></button><button type="button" class="mw-compare-action"${ssrRenderAttr("data-membership-compare", plan.id)}${ssrRenderAttr("aria-pressed", isCompared(platform.value, plan))}${ssrRenderAttr("aria-label", `${copy.value.compare} ${plan.title}`)}${ssrIncludeBooleanAttr(comparison.value.length >= 3 && !isCompared(platform.value, plan)) ? " disabled" : ""}>${ssrInterpolate(isCompared(platform.value, plan) ? copy.value.remove : copy.value.compare)}</button></li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<p class="mw-empty" role="status">${ssrInterpolate(platform.value ? copy.value.noPlans : copy.value.selectPlatform)}</p>`);
			if (currentPlan.value) {
				_push(`<a class="mw-jump"${ssrRenderAttr("href", `#${summaryHeading}`)}>${ssrInterpolate(copy.value.viewSummary)} `);
				_push(ssrRenderComponent(unref(ArrowDown), { "aria-hidden": "true" }, null, _parent));
				_push(`</a>`);
			} else _push(`<!---->`);
			if (comparison.value.length) _push(`<a class="mw-compare-jump"${ssrRenderAttr("href", `#${comparisonHeading}`)}>${ssrInterpolate(copy.value.comparison)} (${ssrInterpolate(comparison.value.length)})</a>`);
			else _push(`<!---->`);
			_push(`</section><section class="mw-panel mw-summary-panel"${ssrRenderAttr("aria-labelledby", summaryHeading)}><header class="mw-panel-head"><span class="mw-panel-icon">`);
			_push(ssrRenderComponent(unref(Tag), { "aria-hidden": "true" }, null, _parent));
			_push(`</span><div><h2${ssrRenderAttr("id", summaryHeading)} tabindex="-1">${ssrInterpolate(copy.value.summary)}</h2><p>${ssrInterpolate(copy.value.summaryIntro)}</p></div></header>`);
			if (platform.value && currentPlan.value) {
				_push(`<!--[--><div class="mw-summary-plan"><span class="mw-brandmark"${ssrRenderAttr("data-mw-brand", platform.value.id)} aria-hidden="true">`);
				if (mark(platform.value)) _push(`<img${ssrRenderAttr("src", mark(platform.value))} alt="" width="48" height="48">`);
				else _push(`<span>${ssrInterpolate(initialMark(platform.value))}</span>`);
				_push(`</span><div><small dir="auto">${ssrInterpolate(platform.value.name)}</small><strong dir="auto">${ssrInterpolate(currentPlan.value.title)}</strong><p>${ssrInterpolate(currentPlan.value.duration[language.value])} · ${ssrInterpolate(currentPlan.value.feature[language.value])}</p></div></div><dl class="mw-summary-prices">`);
				if (referencePrice.value !== void 0) _push(`<div><dt>${ssrInterpolate(copy.value.regularPrice)}</dt><dd><bdi>${ssrInterpolate(currency.value.format(referencePrice.value))}</bdi></dd></div>`);
				else _push(`<!---->`);
				if (savings.value !== void 0 && referencePrice.value) _push(`<div class="mw-discount"><dt>${ssrInterpolate(copy.value.discount)}</dt><dd><bdi>${ssrInterpolate(currency.value.format(savings.value))}</bdi> <bdi>(${ssrInterpolate(percent.value.format(savings.value / referencePrice.value))})</bdi></dd></div>`);
				else _push(`<!---->`);
				_push(`<div class="mw-summary-total"><dt>${ssrInterpolate(copy.value.price)}</dt><dd><bdi>${ssrInterpolate(currency.value.format(currentPlan.value.price))}</bdi></dd></div></dl>`);
				if (officialLink.value) {
					_push(`<a class="mw-provider" data-membership-provider${ssrRenderAttr("href", officialLink.value)} target="_blank" rel="noopener noreferrer">`);
					_push(ssrRenderComponent(unref(ArrowUpRight), { "aria-hidden": "true" }, null, _parent));
					_push(`${ssrInterpolate(copy.value.official)}</a>`);
				} else _push(`<button type="button" class="mw-provider mw-provider--disabled" data-membership-provider disabled>${ssrInterpolate(copy.value.unavailable)}</button>`);
				_push(`<p class="mw-disclosure">${ssrInterpolate(copy.value.disclosure)}</p><!--]-->`);
			} else _push(`<p class="mw-empty" role="status">${ssrInterpolate(copy.value.choosePlan)}</p>`);
			_push(`</section></div>`);
			if (comparison.value.length || __props.mode === "compare") {
				_push(`<section class="mw-panel mw-comparison"${ssrRenderAttr("aria-labelledby", comparisonHeading)}><header><h2${ssrRenderAttr("id", comparisonHeading)} tabindex="-1">${ssrInterpolate(copy.value.comparison)}</h2>`);
				if (comparison.value.length) _push(`<button type="button" data-membership-clear>${ssrInterpolate(copy.value.clear)}</button>`);
				else _push(`<!---->`);
				_push(`</header>`);
				if (comparison.value.length >= 3) _push(`<p role="status">${ssrInterpolate(copy.value.limit)}</p>`);
				else _push(`<!---->`);
				if (!comparison.value.length) _push(`<p>${ssrInterpolate(copy.value.emptyComparison)}</p>`);
				else {
					_push(`<div class="mw-table-scroll" tabindex="0" role="region"${ssrRenderAttr("aria-labelledby", comparisonHeading)}><table data-membership-table><thead><tr><th scope="col">${ssrInterpolate(copy.value.offer)}</th><th scope="col">${ssrInterpolate(copy.value.duration)}</th><th scope="col">${ssrInterpolate(copy.value.feature)}</th><th scope="col">${ssrInterpolate(copy.value.price)}</th></tr></thead><tbody><!--[-->`);
					ssrRenderList(comparison.value, (entry) => {
						_push(`<tr><th scope="row"><bdi>${ssrInterpolate(entry.platform.name)} · ${ssrInterpolate(entry.plan.title)}</bdi></th><td>${ssrInterpolate(entry.plan.duration[language.value])}</td><td>${ssrInterpolate(entry.plan.feature[language.value])}</td><td><bdi>${ssrInterpolate(currency.value.format(entry.plan.price))}</bdi></td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
				}
				_push(`</section>`);
			} else _push(`<!---->`);
			ssrRenderSlot(_ctx.$slots, "directory", {}, null, _push, _parent);
			_push(`</section>`);
		};
	}
});
// src/components/MembershipWorkspace.vue
var MembershipWorkspace_exports = /* @__PURE__ */ __exportAll({ default: () => MembershipWorkspace_default });
var _sfc_setup = MembershipWorkspace_vue_vue_type_script_setup_true_lang_default.setup;
MembershipWorkspace_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MembershipWorkspace.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var MembershipWorkspace_default = MembershipWorkspace_vue_vue_type_script_setup_true_lang_default;
export { MembershipWorkspace_exports as n, MembershipWorkspace_default as t };
