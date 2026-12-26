import { createTextVNode, defineComponent, onMounted, ref, resolveComponent, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { d as useSession, f as api, h as locales, v as useI18n } from "../entry-server.js";
import { useRouter } from "vue-router";
import { n as thaiDate } from "./market-BGX387dg.js";
// src/pages/CustomerAccount.vue?vue&type=script&setup=true&lang.ts
var CustomerAccount_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "CustomerAccount",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const session = useSession();
		useRouter();
		const { t, locale } = useI18n();
		const name = ref(session.account?.name ?? "");
		const language = ref(locale.value);
		const current = ref("");
		const password = ref("");
		const confirmation = ref("");
		const sessions = ref([]);
		const benefits = ref();
		const busy = ref(false);
		const ready = ref(false);
		const status = ref("");
		const error = ref("");
		async function load() {
			if (props.page === "settings") language.value = (await api("market/account/locale")).locale;
			if (props.page === "sessions") sessions.value = (await api("customer/sessions")).sessions;
			if (props.page === "membership") benefits.value = await api("market/account/benefits");
			ready.value = true;
		}
		async function run(action) {
			if (busy.value) return;
			busy.value = true;
			error.value = "";
			status.value = "";
			try {
				await action();
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => run(load));
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[--><div class="page-heading"><h1>${ssrInterpolate(unref(t)("customer." + __props.page))}</h1></div>`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (!ready.value && !error.value) _push(`<p role="status">${ssrInterpolate(unref(t)("customer.loading"))}</p>`);
			else _push(`<!---->`);
			if (!ready.value && error.value) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.retry"))}</button>`);
			else _push(`<!---->`);
			if (__props.page === "profile") _push(`<form class="surface customer-form"><p>${ssrInterpolate(unref(t)("customer.email"))} · ${ssrInterpolate(unref(session).account?.email)}</p><label>${ssrInterpolate(unref(t)("customer.name"))}<input${ssrRenderAttr("value", name.value)} minlength="2" maxlength="80" autocomplete="name" required></label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.save"))}</button></form>`);
			else _push(`<!---->`);
			if (__props.page === "settings" && ready.value) {
				_push(`<form class="surface customer-form"><label>${ssrInterpolate(unref(t)("customer.language"))}<select><!--[-->`);
				ssrRenderList(unref(locales), (item) => {
					_push(`<option${ssrRenderAttr("value", item.code)}${ssrIncludeBooleanAttr(Array.isArray(language.value) ? ssrLooseContain(language.value, item.code) : ssrLooseEqual(language.value, item.code)) ? " selected" : ""}>${ssrInterpolate(item.nativeName)}</option>`);
				});
				_push(`<!--]--></select></label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.save"))}</button>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/notifications" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.preferences"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.preferences")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</form>`);
			} else _push(`<!---->`);
			if (__props.page === "security") {
				_push(`<section class="surface space-y-4"><p>${ssrInterpolate(unref(t)("customer.securityInfo"))}</p><div class="button-row">`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/change-password" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.changePassword"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.changePassword")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/sessions" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.sessions"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.sessions")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></section>`);
			} else _push(`<!---->`);
			if (__props.page === "changePassword") _push(`<form class="surface customer-form"><label>${ssrInterpolate(unref(t)("customer.currentPassword"))}<input${ssrRenderAttr("value", current.value)} type="password" minlength="8" maxlength="128" autocomplete="current-password" required></label><label>${ssrInterpolate(unref(t)("customer.newPassword"))}<input${ssrRenderAttr("value", password.value)} type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><label>${ssrInterpolate(unref(t)("customer.confirmPassword"))}<input${ssrRenderAttr("value", confirmation.value)} type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.changePassword"))}</button></form>`);
			else _push(`<!---->`);
			if (__props.page === "sessions" && ready.value) {
				_push(`<section class="surface space-y-4"><button${ssrIncludeBooleanAttr(busy.value || sessions.value.every((item) => item.current)) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.revokeOthers"))}</button><ul class="customer-list"><!--[-->`);
				ssrRenderList(sessions.value, (item) => {
					_push(`<li><div><strong>${ssrInterpolate(unref(t)(item.current ? "customer.sessionCurrent" : "customer.sessionOther"))}</strong><p>${ssrInterpolate(unref(t)("customer.expires", { date: unref(thaiDate)(item.expires_at) }))}</p></div>`);
					if (!item.current) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(unref(t)("customer.revoke"))}</button>`);
					else _push(`<!---->`);
					_push(`</li>`);
				});
				_push(`<!--]--></ul></section>`);
			} else _push(`<!---->`);
			if (__props.page === "membership" && benefits.value) {
				_push(`<!--[--><section class="surface space-y-3"><h2>${ssrInterpolate(benefits.value.membership.label)} · ${ssrInterpolate(unref(t)("customer.memberDiscount", { discount: benefits.value.membership.discount }))}</h2><p>${ssrInterpolate(unref(t)("customer.activityPoints", {
					points: benefits.value.activity_points,
					days: benefits.value.checkin_days
				}))}</p><button${ssrIncludeBooleanAttr(busy.value || benefits.value.checked_in_today) ? " disabled" : ""}>${ssrInterpolate(unref(t)(benefits.value.checked_in_today ? "customer.checkedIn" : "customer.checkin"))}</button></section><section class="surface space-y-3"><p>${ssrInterpolate(unref(t)("customer.referral"))} · <strong>${ssrInterpolate(benefits.value.referral_code)}</strong></p><p>${ssrInterpolate(unref(t)("customer.referred", { count: benefits.value.referrals }))}</p><h2>${ssrInterpolate(unref(t)("customer.coupon"))}</h2>`);
				if (!benefits.value.coupons.length) _push(`<p>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(benefits.value.coupons, (coupon) => {
					_push(`<p>${ssrInterpolate(coupon.code)} · ${ssrInterpolate(coupon.discount)}%</p>`);
				});
				_push(`<!--]-->`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/cart" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.cart"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.cart")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section><!--]-->`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/CustomerAccount.vue
var _sfc_setup = CustomerAccount_vue_vue_type_script_setup_true_lang_default.setup;
CustomerAccount_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/CustomerAccount.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var CustomerAccount_default = CustomerAccount_vue_vue_type_script_setup_true_lang_default;
export { CustomerAccount_default as default };
