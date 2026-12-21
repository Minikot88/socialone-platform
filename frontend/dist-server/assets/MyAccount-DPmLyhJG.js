import { computed, createBlock, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, openBlock, ref, resolveComponent, resolveDynamicComponent, toDisplayString, unref, useId, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { Bell, Camera, ChevronRight, CircleHelp, CreditCard, Gift, Heart, KeyRound, Link2, LogOut, ReceiptText, Save, Settings, Shield, ShieldCheck, ShoppingBag, Smartphone, UserRound, Wallet, X } from "lucide-vue-next";
import { $ as localizedPath, G as _plugin_vue_export_helper_default, K as LocaleLink_default, Q as locales, W as myAccountCopy, Z as localeCode, at as useI18n, j as useSession, nt as readDisplayTheme, q as api, r as thaiDate, tt as supportedLocale } from "../entry-server.js";
import { useRoute, useRouter } from "vue-router";
import { t as getPreviewAuthSecurityCopy } from "./preview-auth-security-copy-C48XoTay.js";
// src/account/MyAccountDialog.vue?vue&type=script&setup=true&lang.ts
var exampleCode = "482731";
var exampleSessionDate = "2026-12-30T03:00:00Z";
var MyAccountDialog_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MyAccountDialog",
	__ssrInlineRender: true,
	props: {
		kind: {},
		preview: { type: Boolean }
	},
	emits: ["close", "logout"],
	setup(__props, { emit: __emit }) {
		const providers = [
			"Google",
			"Discord",
			"Apple"
		];
		const props = __props;
		useRouter();
		useSession();
		const { t, locale } = useI18n();
		const labels = computed(() => myAccountCopy(locale.value));
		const example = computed(() => getPreviewAuthSecurityCopy(locale.value));
		const id = useId();
		const dialog = ref();
		const heading = ref();
		const trigger = ref();
		const busy = ref(false);
		const loading = ref(false);
		const loadFailed = ref(false);
		const historyFailed = ref(false);
		const ready = ref(false);
		const status = ref("");
		const error = ref("");
		const confirmation = ref();
		const currentPassword = ref("");
		const newPassword = ref("");
		const confirmPassword = ref("");
		const otp = ref("");
		const editingTwoFactor = ref(false);
		const twoFactorActive = ref(false);
		const linked = ref([]);
		const sessions = ref([]);
		const history = ref([]);
		const exampleSessions = [{
			public_id: "sample-current",
			current: true,
			expires_at: exampleSessionDate
		}, {
			public_id: "sample-other",
			current: false,
			expires_at: exampleSessionDate
		}];
		const sampleSessions = ref([...exampleSessions]);
		const privacyCompleted = ref(false);
		const keepPreviewChoices = ref(true);
		let revision = 0;
		let mounted = false;
		const rows = computed(() => props.preview ? sampleSessions.value : sessions.value);
		const otherSessions = computed(() => rows.value.some((row) => !row.current));
		const interactivePreview = computed(() => props.kind === "twoFactor" || props.kind === "connections");
		const detailDescription = computed(() => {
			switch (props.kind) {
				case "signOutEverywhere": return labels.value.signOutEverywhereConfirm;
				case "copyData": return labels.value.requestCopyConfirm;
				case "closeAccount": return labels.value.requestCloseConfirm;
				case "password": return t("account.005");
				default: return "";
			}
		});
		const confirmDescription = computed(() => {
			const entry = confirmation.value;
			if (!entry) return "";
			if ("provider" in entry) return labels.value.confirmDisconnect;
			return entry.session === "others" ? labels.value.revokeOthersConfirm : labels.value.revokeSessionConfirm;
		});
		function clearPassword() {
			currentPassword.value = "";
			newPassword.value = "";
			confirmPassword.value = "";
		}
		function reset() {
			clearPassword();
			otp.value = "";
			editingTwoFactor.value = false;
			confirmation.value = void 0;
			error.value = "";
			status.value = "";
			privacyCompleted.value = false;
			ready.value = false;
			loadFailed.value = false;
			historyFailed.value = false;
			loading.value = false;
		}
		async function loadSessions() {
			const request = ++revision;
			if (props.preview) {
				ready.value = true;
				return;
			}
			loadFailed.value = false;
			historyFailed.value = false;
			loading.value = true;
			const [active, events] = await Promise.allSettled([api("customer/sessions"), api("customer/security/login-history")]);
			if (request !== revision) return;
			loadFailed.value = active.status === "rejected";
			historyFailed.value = events.status === "rejected";
			sessions.value = active.status === "fulfilled" ? active.value.sessions : [];
			history.value = events.status === "fulfilled" ? events.value.events : [];
			ready.value = !loadFailed.value;
			loading.value = false;
		}
		async function synchronize() {
			if (!mounted) return;
			const request = ++revision;
			reset();
			if (!props.kind) {
				if (dialog.value?.open) dialog.value.close();
				return;
			}
			await nextTick();
			if (request !== revision || !dialog.value) return;
			if (!dialog.value.open) {
				trigger.value = document.activeElement instanceof HTMLElement ? document.activeElement : void 0;
				dialog.value.showModal();
			}
			heading.value?.focus();
			if (props.kind === "devices") loadSessions();
		}
		onMounted(() => {
			mounted = true;
			synchronize();
		});
		onBeforeUnmount(() => {
			mounted = false;
			revision++;
			clearPassword();
			if (dialog.value?.open) dialog.value.close();
		});
		watch(() => props.kind, () => void synchronize());
		watch(() => props.preview, () => {
			sampleSessions.value = [...exampleSessions];
			linked.value = [];
			twoFactorActive.value = false;
			keepPreviewChoices.value = true;
			synchronize();
		});
		return (_ctx, _push, _parent, _attrs) => {
			const _component_RouterLink = resolveComponent("RouterLink");
			_push(`<dialog${ssrRenderAttrs(mergeProps({
				ref_key: "dialog",
				ref: dialog,
				class: "my-account-dialog",
				"aria-labelledby": `${unref(id)}-title`,
				"aria-describedby": detailDescription.value ? `${unref(id)}-description` : void 0
			}, _attrs))} data-v-18a8f49c>`);
			if (__props.kind) {
				_push(`<div class="account-dialog-body" data-v-18a8f49c><header class="account-dialog-header" data-v-18a8f49c><h2${ssrRenderAttr("id", `${unref(id)}-title`)} tabindex="-1" data-v-18a8f49c>${ssrInterpolate(labels.value[__props.kind])}</h2><button type="button" class="account-dialog-icon-button"${ssrRenderAttr("aria-label", unref(t)("common.close"))}${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>`);
				_push(ssrRenderComponent(unref(X), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></header>`);
				if (__props.preview) _push(`<p class="account-dialog-note" data-v-18a8f49c>${ssrInterpolate(labels.value.previewNoWrites)}</p>`);
				else _push(`<!---->`);
				if (detailDescription.value) _push(`<p${ssrRenderAttr("id", `${unref(id)}-description`)} data-v-18a8f49c>${ssrInterpolate(detailDescription.value)}</p>`);
				else _push(`<!---->`);
				if (error.value) _push(`<p${ssrRenderAttr("id", `${unref(id)}-error`)} class="account-dialog-error" role="alert" data-v-18a8f49c>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (status.value) _push(`<p class="account-dialog-note" role="status" data-v-18a8f49c>${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (__props.kind === "password") _push(`<form class="account-dialog-form"${ssrRenderAttr("autocomplete", __props.preview ? "off" : void 0)} data-v-18a8f49c><label data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.currentPassword"))} <input${ssrRenderAttr("value", currentPassword.value)} type="password"${ssrRenderAttr("autocomplete", __props.preview ? "off" : "current-password")} minlength="8" maxlength="128" required${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} dir="auto" data-v-18a8f49c></label><label data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.newPassword"))} <input${ssrRenderAttr("value", newPassword.value)} type="password"${ssrRenderAttr("autocomplete", __props.preview ? "off" : "new-password")} maxlength="128" required${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-describedby", error.value ? `${unref(id)}-error` : void 0)} dir="auto" data-v-18a8f49c></label><label data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.confirmPassword"))} <input${ssrRenderAttr("value", confirmPassword.value)} type="password"${ssrRenderAttr("autocomplete", __props.preview ? "off" : "new-password")} maxlength="128" required${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-describedby", error.value ? `${unref(id)}-error` : void 0)} dir="auto" data-v-18a8f49c></label><button type="submit" class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(busy.value ? labels.value.saving : labels.value.password)}</button></form>`);
				else if (interactivePreview.value && !__props.preview) {
					_push(`<div class="account-dialog-form" data-v-18a8f49c><p data-v-18a8f49c>${ssrInterpolate(labels.value.liveUnavailable)}</p>`);
					_push(ssrRenderComponent(_component_RouterLink, { to: {
						path: unref(localizedPath)("/preview/customer/profile", unref(locale)),
						hash: __props.kind === "twoFactor" ? "#two-factor" : "#connections"
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(labels.value.preview)}`);
							else return [createTextVNode(toDisplayString(labels.value.preview), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else if (__props.kind === "twoFactor") {
					_push(`<!--[--><div class="account-dialog-row" data-v-18a8f49c><span data-v-18a8f49c>${ssrInterpolate(twoFactorActive.value ? labels.value.twoFactorEnabled : labels.value.twoFactorDisabled)}</span><button type="button"${ssrRenderAttr("aria-expanded", editingTwoFactor.value)} data-v-18a8f49c>${ssrInterpolate(twoFactorActive.value ? labels.value.disableTwoFactor : labels.value.enableTwoFactor)}</button></div>`);
					if (editingTwoFactor.value) _push(`<form class="account-dialog-form" autocomplete="off" data-v-18a8f49c><p data-v-18a8f49c>${ssrInterpolate(example.value.exampleCode)} <code dir="ltr" data-v-18a8f49c>${ssrInterpolate(exampleCode)}</code></p><label data-v-18a8f49c>${ssrInterpolate(example.value.codeLabel)} <input${ssrRenderAttr("value", otp.value)} name="example-otp" type="text" inputmode="numeric" dir="ltr" maxlength="6" required${ssrRenderAttr("aria-invalid", !!error.value)}${ssrRenderAttr("aria-describedby", error.value ? `${unref(id)}-error` : void 0)} data-v-18a8f49c></label><button type="submit" class="primary" data-v-18a8f49c>${ssrInterpolate(example.value.verify)}</button></form>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else if (__props.kind === "connections") {
					_push(`<ul class="account-dialog-list" data-v-18a8f49c><!--[-->`);
					ssrRenderList(providers, (provider) => {
						_push(`<li class="account-dialog-row" data-v-18a8f49c><div data-v-18a8f49c><strong data-v-18a8f49c>${ssrInterpolate(provider)}</strong><p data-v-18a8f49c>${ssrInterpolate(linked.value.includes(provider) ? labels.value.connectedProvider : labels.value.disconnectedProvider)}</p></div><button type="button"${ssrIncludeBooleanAttr(!!confirmation.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(linked.value.includes(provider) ? labels.value.disconnectProvider : labels.value.connectProvider)} <bdi data-v-18a8f49c>${ssrInterpolate(provider)}</bdi></button></li>`);
					});
					_push(`<!--]--></ul>`);
				} else if (__props.kind === "devices") {
					_push(`<!--[-->`);
					if (loading.value) _push(`<p role="status" data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
					else _push(`<!---->`);
					if (loadFailed.value || historyFailed.value) _push(`<div class="account-dialog-row" data-v-18a8f49c><p role="alert" data-v-18a8f49c>${ssrInterpolate(labels.value.securityLoadFailed)}</p><button type="button"${ssrIncludeBooleanAttr(busy.value || loading.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.retry"))}</button></div>`);
					else _push(`<!---->`);
					if (ready.value) {
						_push(`<!--[-->`);
						if (!rows.value.length) _push(`<p data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
						else {
							_push(`<ul class="account-dialog-list" data-v-18a8f49c><!--[-->`);
							ssrRenderList(rows.value, (row) => {
								_push(`<li class="account-dialog-row" data-v-18a8f49c><div data-v-18a8f49c><strong data-v-18a8f49c>${ssrInterpolate(unref(t)(row.current ? "customer.sessionCurrent" : "customer.sessionOther"))}</strong><p data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.expires", { date: unref(thaiDate)(row.expires_at) }))}</p></div>`);
								if (!row.current) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !!confirmation.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.revoke"))}</button>`);
								else _push(`<!---->`);
								_push(`</li>`);
							});
							_push(`<!--]--></ul>`);
						}
						if (otherSessions.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value || !!confirmation.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.revokeOthers"))}</button>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else _push(`<!---->`);
					if (!loading.value && !historyFailed.value && !__props.preview) {
						_push(`<details data-v-18a8f49c><summary data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.loginHistory"))}</summary>`);
						if (!history.value.length) _push(`<p data-v-18a8f49c>${ssrInterpolate(unref(t)("customer.loginHistoryEmpty"))}</p>`);
						else {
							_push(`<ul class="account-dialog-list" data-v-18a8f49c><!--[-->`);
							ssrRenderList(history.value, (event, index) => {
								_push(`<li class="account-dialog-row" data-v-18a8f49c><span data-v-18a8f49c>${ssrInterpolate(unref(t)(event.outcome === "success" ? "customer.loginSuccess" : "customer.loginFailed"))}</span><time${ssrRenderAttr("datetime", event.created_at)} data-v-18a8f49c>${ssrInterpolate(unref(thaiDate)(event.created_at))}</time></li>`);
							});
							_push(`<!--]--></ul>`);
						}
						_push(`</details>`);
					} else _push(`<!---->`);
					_push(`<!--]-->`);
				} else if (__props.kind === "logout" || __props.kind === "signOutEverywhere") _push(`<div class="account-dialog-actions" data-v-18a8f49c><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(unref(t)("ui.cancel"))}</button><button type="button" class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(busy.value ? labels.value.saving : labels.value[__props.kind])}</button></div>`);
				else if (__props.kind === "privacySettings") {
					_push(`<div class="account-dialog-form" data-v-18a8f49c>`);
					if (!__props.preview) _push(ssrRenderComponent(_component_RouterLink, { to: unref(localizedPath)("/policies/cookies", unref(locale)) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("businessPages.page.cookies.title"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("businessPages.page.cookies.title")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (!__props.preview) _push(ssrRenderComponent(_component_RouterLink, { to: unref(localizedPath)("/policies/privacy", unref(locale)) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(t)("businessPages.page.privacy.title"))}`);
							else return [createTextVNode(toDisplayString(unref(t)("businessPages.page.privacy.title")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (__props.preview) _push(`<!--[--><label class="account-dialog-checkbox" data-v-18a8f49c><input${ssrRenderDynamicModel("checkbox", keepPreviewChoices.value, void 0)} type="checkbox" data-v-18a8f49c> ${ssrInterpolate(unref(t)("businessPages.010"))}</label><button type="button" class="primary"${ssrIncludeBooleanAttr(privacyCompleted.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(labels.value.save)}</button><!--]-->`);
					else _push(`<!---->`);
					_push(`</div>`);
				} else if (__props.kind === "copyData" || __props.kind === "closeAccount") {
					_push(`<div class="account-dialog-actions" data-v-18a8f49c><button type="button" data-v-18a8f49c>${ssrInterpolate(unref(t)("ui.cancel"))}</button>`);
					if (__props.preview) _push(`<button type="button" class="primary"${ssrIncludeBooleanAttr(privacyCompleted.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(labels.value.confirmAction)}</button>`);
					else _push(ssrRenderComponent(_component_RouterLink, { to: unref(localizedPath)("/support", unref(locale)) }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(labels.value.requestSupport)}`);
							else return [createTextVNode(toDisplayString(labels.value.requestSupport), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else _push(`<!---->`);
				if (confirmation.value) _push(`<section class="account-dialog-confirm"${ssrRenderAttr("aria-label", confirmDescription.value)} data-v-18a8f49c><p data-v-18a8f49c>${ssrInterpolate(confirmDescription.value)}</p><div class="account-dialog-actions" data-v-18a8f49c><button type="button" data-account-confirm-cancel${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(unref(t)("ui.cancel"))}</button><button type="button" class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-18a8f49c>${ssrInterpolate(busy.value ? labels.value.saving : labels.value.confirmAction)}</button></div></section>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			_push(`</dialog>`);
		};
	}
});
// src/account/MyAccountDialog.vue
var _sfc_setup$1 = MyAccountDialog_vue_vue_type_script_setup_true_lang_default.setup;
MyAccountDialog_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/account/MyAccountDialog.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var MyAccountDialog_default = /*#__PURE__*/ _plugin_vue_export_helper_default(MyAccountDialog_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-18a8f49c"]]);
// src/account/MyAccount.vue?vue&type=script&setup=true&lang.ts
var MyAccount_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MyAccount",
	__ssrInlineRender: true,
	props: { preview: {
		type: Boolean,
		default: false
	} },
	setup(__props) {
		const dialogAnchors = {
			"#password": "password",
			"#devices": "devices",
			"#two-factor": "twoFactor",
			"#connections": "connections"
		};
		const props = __props;
		const session = useSession();
		const route = useRoute();
		const router = useRouter();
		const { t } = useI18n();
		const code = computed(() => localeCode(route.params.locale));
		const copy = computed(() => myAccountCopy(code.value));
		const sample = {
			name: "SocialOne Member",
			email: "member@example.test",
			username: "socialone-member"
		};
		const name = ref(props.preview ? sample.name : session.account?.name ?? "");
		const username = ref(sample.username);
		const email = ref(sample.email);
		const phone = ref("");
		const savedName = ref(name.value);
		const savedEmail = ref(email.value);
		const language = ref(code.value);
		const savedLanguage = ref();
		const theme = ref("light");
		const photo = ref("");
		ref();
		const heading = ref();
		const imageError = ref(false);
		const nameError = ref(false);
		const emailError = ref(false);
		const phoneError = ref(false);
		const busy = ref(false);
		const loadBusy = ref(false);
		const loadIssues = ref([]);
		const feedback = ref();
		const metrics = ref();
		const benefits = ref();
		const preferences = ref();
		const previewAlerts = ref({
			orderAlerts: true,
			walletAlerts: true,
			newsAlerts: false,
			promotionAlerts: false,
			emailAlerts: false,
			pushAlerts: false
		});
		const previewVisit = ref(0);
		const dialog = ref(null);
		let trigger;
		let sectionAnchor = "";
		const displayName = computed(() => savedName.value || "—");
		const displayEmail = computed(() => props.preview ? savedEmail.value : session.account?.email ?? "");
		const accountVerification = computed(() => props.preview ? savedEmail.value === sample.email ? copy.value.verified : copy.value.unverified : copy.value.verificationUnknown);
		const number = computed(() => new Intl.NumberFormat(code.value));
		const currency = computed(() => new Intl.NumberFormat(code.value, {
			style: "currency",
			currency: "THB"
		}));
		const joined = computed(() => props.preview ? new Intl.DateTimeFormat(code.value, {
			dateStyle: "medium",
			timeZone: "Asia/Bangkok"
		}).format(/* @__PURE__ */ new Date("2026-04-12T05:00:00Z")) : "");
		const isolatedWallet = ref(false);
		const quick = [
			{
				icon: Wallet,
				key: "deposit",
				live: "/deposit",
				sample: "/deposit"
			},
			{
				icon: ShoppingBag,
				key: "orderHistory",
				live: "/history",
				sample: "/orders"
			},
			{
				icon: ReceiptText,
				key: "transactions",
				live: "/payments",
				sample: "/history"
			},
			{
				icon: Heart,
				key: "favorites",
				live: "/wishlist",
				sample: "/favorites"
			},
			{
				icon: Gift,
				key: "rewards",
				live: "/membership",
				sample: "/coupons"
			},
			{
				icon: CircleHelp,
				key: "support",
				live: "/support",
				sample: "/support"
			}
		];
		const security = [
			{
				icon: KeyRound,
				key: "password",
				hint: "passwordHint"
			},
			{
				icon: ShieldCheck,
				key: "twoFactor",
				hint: "twoFactorHint"
			},
			{
				icon: Link2,
				key: "connections",
				hint: "connectionsHint"
			},
			{
				icon: Smartphone,
				key: "devices",
				hint: "devicesHint"
			},
			{
				icon: LogOut,
				key: "signOutEverywhere"
			}
		];
		const displayModes = [
			"light",
			"dark",
			"system"
		];
		const previewOptions = [
			"orderAlerts",
			"walletAlerts",
			"newsAlerts",
			"promotionAlerts",
			"emailAlerts",
			"pushAlerts"
		];
		const optionalPreferences = [
			"restock",
			"new_products",
			"price_changes",
			"game_reminders",
			"support"
		];
		const stats = computed(() => [
			{
				icon: Wallet,
				label: copy.value.testCredit,
				value: props.preview ? currency.value.format(500) : isolatedWallet.value && metrics.value ? currency.value.format(metrics.value.balance) : "—"
			},
			{
				icon: ShoppingBag,
				label: copy.value.orders,
				value: props.preview ? number.value.format(24) : metrics.value ? number.value.format(metrics.value.orders) : "—"
			},
			{
				icon: Gift,
				label: copy.value.points,
				value: props.preview ? number.value.format(150) : benefits.value ? number.value.format(benefits.value.activity_points) : "—"
			},
			{
				icon: CreditCard,
				label: copy.value.spent,
				value: props.preview ? currency.value.format(1840) : isolatedWallet.value && metrics.value ? currency.value.format(metrics.value.spent) : "—"
			}
		]);
		async function load() {
			if (props.preview || loadBusy.value || !session.account) return;
			const owner = session.account.id;
			loadBusy.value = true;
			const responses = await Promise.allSettled([
				metrics.value ? Promise.resolve({ metrics: metrics.value }) : api("customer/dashboard"),
				benefits.value ? Promise.resolve(benefits.value) : api("market/account/benefits"),
				preferences.value ? Promise.resolve(void 0) : api("market/preferences"),
				savedLanguage.value ? Promise.resolve(void 0) : api("market/account/locale")
			]);
			loadBusy.value = false;
			if (session.account?.id !== owner) return;
			const [summary, membership, notices, accountLocale] = responses;
			if (summary.status === "fulfilled") metrics.value = summary.value.metrics;
			if (membership.status === "fulfilled") benefits.value = membership.value;
			if (notices.status === "fulfilled" && notices.value) {
				notices.value;
				preferences.value = { ...notices.value };
			}
			if (accountLocale.status === "fulfilled" && accountLocale.value) {
				const loadedLocale = accountLocale.value.configured ? supportedLocale(accountLocale.value.locale) : void 0;
				savedLanguage.value = loadedLocale ?? code.value;
				language.value = loadedLocale ?? code.value;
			}
			loadIssues.value = responses.map((item) => item.status).filter((status) => status === "rejected");
		}
		function syncTheme(event) {
			const { mode, preview } = event.detail;
			if (preview === props.preview) theme.value = mode;
		}
		let pendingImage;
		function clearPhoto() {
			pendingImage?.abort();
			pendingImage = void 0;
			photo.value = "";
		}
		function focusManagementSection() {
			if (typeof document === "undefined") return;
			if (props.preview ? route.params.section !== "customer" : route.meta.unifiedAccount !== true) return;
			const previewSection = {
				security: "#security",
				preferences: "#settings",
				privacy: "#privacy"
			};
			const legacyPage = String(route.params.page);
			const hash = route.hash || (props.preview ? previewSection[legacyPage] : "") || "";
			dialog.value = dialogAnchors[hash] ?? null;
			sectionAnchor = hash;
			if (!hash || dialog.value) return;
			nextTick(() => {
				if ([
					"#personal",
					"#security",
					"#settings",
					"#privacy",
					"#notifications",
					"#photo"
				].includes(hash)) {
					const section = document.getElementById(hash.slice(1));
					section?.focus({ preventScroll: true });
					section?.scrollIntoView?.({ block: "start" });
				}
			});
		}
		function closeDialog() {
			dialog.value = null;
			const anchor = sectionAnchor;
			sectionAnchor = "";
			if (dialogAnchors[anchor]) router.replace({
				path: route.path,
				query: route.query,
				hash: "#security"
			});
			nextTick(() => {
				if (trigger?.isConnected) trigger.focus({ preventScroll: true });
				else if (!anchor) heading.value?.focus({ preventScroll: true });
				trigger = void 0;
			});
		}
		function completePreviewLogout() {
			if (!props.preview) return;
			clearPhoto();
			name.value = savedName.value = sample.name;
			email.value = savedEmail.value = sample.email;
			username.value = sample.username;
			phone.value = "";
			previewAlerts.value = {
				orderAlerts: true,
				walletAlerts: true,
				newsAlerts: false,
				promotionAlerts: false,
				emailAlerts: false,
				pushAlerts: false
			};
			feedback.value = void 0;
			imageError.value = nameError.value = emailError.value = phoneError.value = false;
			previewVisit.value += 1;
			router.push({
				path: localizedPath("/preview/customer/entry", code.value),
				query: { signedOut: "1" }
			});
		}
		watch([() => route.hash, () => route.params.page], focusManagementSection);
		watch(code, (value) => {
			if (props.preview) language.value = value;
		});
		onMounted(() => {
			isolatedWallet.value = location.hostname === "127.0.0.1" && location.port === "18015" && document.documentElement.dataset.fixtures === "true";
			theme.value = readDisplayTheme(props.preview) ?? (document.documentElement.dataset.theme === "dark" && !props.preview ? "dark" : "light");
			window.addEventListener("socialone:display-theme", syncTheme);
			load();
		});
		onActivated(focusManagementSection);
		onDeactivated(() => {
			dialog.value = null;
		});
		onMounted(focusManagementSection);
		onBeforeUnmount(() => {
			window.removeEventListener("socialone:display-theme", syncTheme);
			clearPhoto();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: ["my-account", { "my-account--preview": __props.preview }] }, _attrs))}><div class="my-account__heading"><h1 tabindex="-1">${ssrInterpolate(copy.value.title)}</h1>`);
			if (__props.preview) _push(`<span>${ssrInterpolate(copy.value.preview)}</span>`);
			else _push(`<!---->`);
			_push(`</div><section class="my-account__hero"${ssrRenderAttr("aria-label", copy.value.personal)}><div class="my-account__profile"><div class="my-account__avatar">`);
			if (photo.value) _push(`<img${ssrRenderAttr("src", photo.value)}${ssrRenderAttr("alt", copy.value.avatar)}>`);
			else _push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent));
			_push(`</div><div class="my-account__identity"><strong>${ssrInterpolate(displayName.value)}</strong><p><bdi dir="ltr">${ssrInterpolate(displayEmail.value)}</bdi></p><div class="my-account__meta"><span>${ssrInterpolate(__props.preview ? copy.value.sampleMember : unref(session).account?.membership)}</span><span>`);
			_push(ssrRenderComponent(unref(ShieldCheck), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(accountVerification.value)}</span><span>${ssrInterpolate(copy.value.memberSince)} ${ssrInterpolate(joined.value || "—")}</span></div></div>`);
			if (__props.preview) {
				_push(`<button id="photo" type="button" class="my-account__avatar-action"${ssrRenderAttr("aria-label", copy.value.changeAvatar)}${ssrRenderAttr("title", copy.value.changeAvatar)}>`);
				_push(ssrRenderComponent(unref(Camera), { "aria-hidden": "true" }, null, _parent));
				_push(`</button>`);
			} else _push(ssrRenderComponent(LocaleLink_default, {
				class: "my-account__avatar-action",
				to: "/preview/customer/profile#photo",
				"aria-label": copy.value.changeAvatar + " · " + copy.value.preview,
				title: copy.value.changeAvatar + " · " + copy.value.preview
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(ssrRenderComponent(unref(Camera), { "aria-hidden": "true" }, null, _parent, _scopeId));
					else return [createVNode(unref(Camera), { "aria-hidden": "true" })];
				}),
				_: 1
			}, _parent));
			_push(`</div>`);
			if (__props.preview) _push(`<input type="file" accept="image/png,image/jpeg,image/webp" hidden>`);
			else _push(`<!---->`);
			_push(`<div class="my-account__stats"><!--[-->`);
			ssrRenderList(stats.value, (stat) => {
				_push(`<div class="my-account__stat">`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(stat.icon), { "aria-hidden": "true" }, null), _parent);
				_push(`<strong>${ssrInterpolate(stat.value)}</strong><span>${ssrInterpolate(stat.label)}</span></div>`);
			});
			_push(`<!--]--></div></section>`);
			if (imageError.value) _push(`<p class="my-account__error" role="alert">${ssrInterpolate(copy.value.invalidImage)}</p>`);
			else _push(`<!---->`);
			_push(`<nav class="my-account__quick"${ssrRenderAttr("aria-label", copy.value.title)}><!--[-->`);
			ssrRenderList(quick, (item) => {
				_push(ssrRenderComponent(LocaleLink_default, {
					key: item.key,
					to: __props.preview ? "/preview/customer" + item.sample : item.live,
					class: "my-account__quick-link"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), { "aria-hidden": "true" }, null), _parent, _scopeId);
							_push(`<span${_scopeId}>${ssrInterpolate(copy.value[item.key])}</span>`);
						} else return [(openBlock(), createBlock(resolveDynamicComponent(item.icon), { "aria-hidden": "true" })), createVNode("span", null, toDisplayString(copy.value[item.key]), 1)];
					}),
					_: 2
				}, _parent));
			});
			_push(`<!--]--></nav>`);
			if (loadBusy.value) _push(`<p class="my-account__status" role="status">${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else if (loadIssues.value.length) _push(`<div class="my-account__error" role="alert">${ssrInterpolate(copy.value.error)} <button type="button" class="my-account__button">${ssrInterpolate(copy.value.retry)}</button></div>`);
			else _push(`<!---->`);
			_push(`<form novalidate><div class="my-account__columns"><div class="my-account__column"><section id="personal" class="my-account__card" aria-labelledby="account-personal-title" tabindex="-1"><h2 id="account-personal-title" class="my-account__card-heading">`);
			_push(ssrRenderComponent(unref(UserRound), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.personal)}</h2><div class="my-account__fields"><div class="my-account__field"><label for="account-name">${ssrInterpolate(copy.value.displayName)}</label><input id="account-name"${ssrRenderAttr("value", name.value)} maxlength="80" minlength="2" autocomplete="name" required${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-invalid", nameError.value || void 0)}${ssrRenderAttr("aria-describedby", nameError.value ? "account-name-error" : void 0)}>`);
			if (nameError.value) _push(`<small id="account-name-error" class="my-account__error">${ssrInterpolate(copy.value.nameInvalid)}</small>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (__props.preview) _push(`<div class="my-account__field"><label for="account-username">${ssrInterpolate(copy.value.username)}</label><input id="account-username"${ssrRenderAttr("value", username.value)} maxlength="32" autocomplete="off"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></div>`);
			else _push(`<!---->`);
			_push(`<div class="my-account__field"><label for="account-email">${ssrInterpolate(copy.value.email)} <small class="my-account__hint">${ssrInterpolate(accountVerification.value)}</small></label>`);
			if (__props.preview) _push(`<input id="account-email"${ssrRenderAttr("value", email.value)} type="email" dir="ltr" autocomplete="off" required maxlength="254"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-invalid", emailError.value || void 0)}${ssrRenderAttr("aria-describedby", emailError.value ? "account-email-error" : void 0)}>`);
			else _push(`<input id="account-email"${ssrRenderAttr("value", displayEmail.value)} type="email" dir="ltr" readonly>`);
			if (emailError.value) _push(`<small id="account-email-error" class="my-account__error">${ssrInterpolate(unref(t)("validation.email"))}</small>`);
			else _push(`<!---->`);
			_push(`</div>`);
			if (__props.preview) {
				_push(`<div class="my-account__field"><label for="account-phone">${ssrInterpolate(copy.value.phone)} <small class="my-account__hint">${ssrInterpolate(copy.value.unverified)}</small></label><input id="account-phone"${ssrRenderAttr("value", phone.value)} type="tel" dir="ltr" autocomplete="off" maxlength="22"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-invalid", phoneError.value || void 0)}${ssrRenderAttr("aria-describedby", phoneError.value ? "account-phone-error" : void 0)}>`);
				if (phoneError.value) _push(`<small id="account-phone-error" class="my-account__error">${ssrInterpolate(copy.value.phoneInvalid)}</small>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			if (__props.preview && photo.value) _push(`<div class="my-account__field"><div class="my-account__action-bar"><button type="button" class="my-account__button">${ssrInterpolate(copy.value.removeImage)}</button></div><small class="my-account__hint">${ssrInterpolate(copy.value.avatarHint)}</small></div>`);
			else _push(`<!---->`);
			_push(`</div></section></div><div class="my-account__column"><section id="security" class="my-account__card" aria-labelledby="account-security-title" tabindex="-1"><h2 id="account-security-title" class="my-account__card-heading">`);
			_push(ssrRenderComponent(unref(ShieldCheck), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.security)}</h2><div class="my-account__rows"><!--[-->`);
			ssrRenderList(security, (item) => {
				_push(`<button type="button" class="my-account__row" aria-haspopup="dialog">`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
					class: "my-account__row-icon",
					"aria-hidden": "true"
				}, null), _parent);
				_push(`<span class="my-account__row-copy"><strong>${ssrInterpolate(copy.value[item.key])}</strong>`);
				if ("hint" in item) _push(`<small>${ssrInterpolate(copy.value[item.hint])}</small>`);
				else _push(`<!---->`);
				_push(`</span>`);
				_push(ssrRenderComponent(unref(ChevronRight), {
					class: "my-account__row-chevron",
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button>`);
			});
			_push(`<!--]--></div></section><section id="settings" class="my-account__card" aria-labelledby="account-settings-title" tabindex="-1"><h2 id="account-settings-title" class="my-account__card-heading">`);
			_push(ssrRenderComponent(unref(Settings), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.general)}</h2><div class="my-account__fields"><div class="my-account__field"><label for="account-language">${ssrInterpolate(copy.value.language)}</label><select id="account-language"${ssrRenderAttr("value", language.value)}${ssrIncludeBooleanAttr(busy.value || !__props.preview && !savedLanguage.value) ? " disabled" : ""}><!--[-->`);
			ssrRenderList(unref(locales), (item) => {
				_push(`<option${ssrRenderAttr("value", item.code)}${ssrRenderAttr("lang", item.htmlLang)}${ssrRenderAttr("dir", item.dir)}>${ssrInterpolate(item.nativeName)}</option>`);
			});
			_push(`<!--]--></select></div><div class="my-account__field"><span id="account-display-title">${ssrInterpolate(copy.value.appearance)}</span><div class="my-account__choices" role="group" aria-labelledby="account-display-title"><!--[-->`);
			ssrRenderList(displayModes, (mode) => {
				_push(`<button class="my-account__choice" type="button"${ssrRenderAttr("aria-pressed", theme.value === mode)}>${ssrInterpolate(copy.value[mode])}</button>`);
			});
			_push(`<!--]--></div></div></div></section></div></div><section id="notifications" class="my-account__card" aria-labelledby="account-alerts-title" tabindex="-1"><h2 id="account-alerts-title" class="my-account__card-heading">`);
			_push(ssrRenderComponent(unref(Bell), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.notifications)}</h2><div class="my-account__switches">`);
			if (__props.preview) {
				_push(`<!--[-->`);
				ssrRenderList(previewOptions, (key) => {
					_push(`<label class="my-account__switch"><span>${ssrInterpolate(copy.value[key])}</span><input${ssrRenderDynamicModel("checkbox", previewAlerts.value[key], void 0)} type="checkbox" role="switch"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></label>`);
				});
				_push(`<!--]-->`);
			} else {
				_push(`<!--[--><!--[-->`);
				ssrRenderList(["orderAlerts", "walletAlerts"], (key) => {
					_push(`<div class="my-account__switch"><span>${ssrInterpolate(copy.value[key])}</span><small>${ssrInterpolate(copy.value.requiredAlerts)}</small></div>`);
				});
				_push(`<!--]-->`);
				if (preferences.value) _push(`<!--[--><label class="my-account__switch"><span>${ssrInterpolate(unref(t)("notifications.preferences.game_updates"))}</span><input${ssrRenderDynamicModel("checkbox", preferences.value.game_updates, void 0)} type="checkbox" role="switch"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></label><label class="my-account__switch"><span>${ssrInterpolate(copy.value.promotionAlerts)}</span><input${ssrRenderDynamicModel("checkbox", preferences.value.promotions, void 0)} type="checkbox" role="switch"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></label><!--]-->`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(["emailAlerts", "pushAlerts"], (key) => {
					_push(`<div class="my-account__switch"><span>${ssrInterpolate(copy.value[key])}</span>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/profile#notifications" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(copy.value.preview)}`);
							else return [createTextVNode(toDisplayString(copy.value.preview), 1)];
						}),
						_: 2
					}, _parent));
					_push(`</div>`);
				});
				_push(`<!--]--><!--]-->`);
			}
			_push(`<div class="my-account__switch"><span>${ssrInterpolate(copy.value.securityAlerts)}</span><small>${ssrInterpolate(copy.value.requiredAlerts)}</small></div></div>`);
			if (!__props.preview && preferences.value) {
				_push(`<details class="my-account__more"><summary>${ssrInterpolate(copy.value.additionalNotifications)}</summary><div class="my-account__switches"><!--[-->`);
				ssrRenderList(optionalPreferences, (key) => {
					_push(`<label class="my-account__switch"><span>${ssrInterpolate(unref(t)("notifications.preferences." + key))}</span><input${ssrRenderDynamicModel("checkbox", preferences.value[key], void 0)} type="checkbox" role="switch"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}></label>`);
				});
				_push(`<!--]--></div></details>`);
			} else _push(`<!---->`);
			_push(`</section><div class="my-account__save"><button type="submit" class="my-account__button my-account__button--primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>`);
			_push(ssrRenderComponent(unref(Save), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(busy.value ? copy.value.saving : copy.value.save)}</button>`);
			if (feedback.value === "error" || feedback.value === "savePartial") _push(`<p class="my-account__error" role="alert">${ssrInterpolate(copy.value[feedback.value])}</p>`);
			else if (feedback.value) _push(`<p class="my-account__status" role="status">${ssrInterpolate(copy.value[feedback.value])}</p>`);
			else _push(`<!---->`);
			_push(`</div></form><section id="privacy" class="my-account__card my-account__privacy" aria-labelledby="account-privacy-title" tabindex="-1"><h2 id="account-privacy-title" class="my-account__card-heading">`);
			_push(ssrRenderComponent(unref(Shield), { "aria-hidden": "true" }, null, _parent));
			_push(`${ssrInterpolate(copy.value.privacy)}</h2><div class="my-account__rows"><!--[-->`);
			ssrRenderList([
				"privacySettings",
				"copyData",
				"closeAccount"
			], (key) => {
				_push(`<button type="button" class="my-account__row" aria-haspopup="dialog"><span class="my-account__row-copy">${ssrInterpolate(copy.value[key])}</span>`);
				_push(ssrRenderComponent(unref(ChevronRight), {
					class: "my-account__row-chevron",
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button>`);
			});
			_push(`<!--]-->`);
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "my-account__row",
				to: __props.preview ? "/preview/help/terms" : "/policies/terms"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<span class="my-account__row-copy"${_scopeId}>${ssrInterpolate(copy.value.terms)}</span>`);
						_push(ssrRenderComponent(unref(ChevronRight), {
							class: "my-account__row-chevron",
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
					} else return [createVNode("span", { class: "my-account__row-copy" }, toDisplayString(copy.value.terms), 1), createVNode(unref(ChevronRight), {
						class: "my-account__row-chevron",
						"aria-hidden": "true"
					})];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				class: "my-account__row",
				to: __props.preview ? "/preview/help/privacy" : "/policies/privacy"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<span class="my-account__row-copy"${_scopeId}>${ssrInterpolate(copy.value.privacyPolicy)}</span>`);
						_push(ssrRenderComponent(unref(ChevronRight), {
							class: "my-account__row-chevron",
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
					} else return [createVNode("span", { class: "my-account__row-copy" }, toDisplayString(copy.value.privacyPolicy), 1), createVNode(unref(ChevronRight), {
						class: "my-account__row-chevron",
						"aria-hidden": "true"
					})];
				}),
				_: 1
			}, _parent));
			_push(`<button type="button" class="my-account__row my-account__row--danger" aria-haspopup="dialog">`);
			_push(ssrRenderComponent(unref(LogOut), {
				class: "my-account__row-icon",
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span class="my-account__row-copy">${ssrInterpolate(copy.value.logout)}</span></button></div></section>`);
			_push(ssrRenderComponent(MyAccountDialog_default, {
				key: previewVisit.value,
				kind: dialog.value,
				preview: __props.preview,
				onClose: closeDialog,
				onLogout: completePreviewLogout
			}, null, _parent));
			_push(`</div>`);
		};
	}
});
// src/account/MyAccount.vue
var _sfc_setup = MyAccount_vue_vue_type_script_setup_true_lang_default.setup;
MyAccount_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/account/MyAccount.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var MyAccount_default = MyAccount_vue_vue_type_script_setup_true_lang_default;
export { MyAccount_default as default };
