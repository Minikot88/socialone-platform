import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, defineComponent, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { J as locales, U as api, V as _plugin_vue_export_helper_default, j as useSession, tt as useI18n } from "../entry-server.js";
import { useRoute } from "vue-router";
// src/components/SupportDesk.vue?vue&type=script&setup=true&lang.ts
var base = "market/support/tickets";
var SupportDesk_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SupportDesk",
	__ssrInlineRender: true,
	props: {
		staffDesk: { type: Boolean },
		standalone: { type: Boolean }
	},
	setup(__props) {
		const props = __props;
		const session = useSession();
		const route = useRoute();
		const { t, te, locale } = useI18n();
		const copy = (key) => t("customer." + key);
		const allowed = computed(() => props.staffDesk ? !!session.account?.permissions.includes("support") : session.account?.role === "customer");
		const statuses = [
			"open",
			"in_progress",
			"waiting_customer",
			"closed"
		];
		const priorities = [
			"low",
			"normal",
			"high"
		];
		const orderKinds = [
			"shop",
			"game",
			"social"
		];
		const tickets = ref([]);
		const next = ref(null);
		const thread = ref();
		const failedSelectionId = ref(null);
		const staff = ref([]);
		const subject = ref("");
		const message = ref("");
		const response = ref("");
		const createFile = ref();
		const replyFile = ref();
		const orderKind = ref("");
		const orderId = ref();
		const priority = ref("normal");
		const ticketStatus = ref("open");
		const assignee = ref(null);
		const rating = ref(5);
		const comment = ref("");
		const mine = ref(false);
		const busy = ref(false);
		const loading = ref(true);
		const listError = ref("");
		const error = ref("");
		const status = ref("");
		const visible = computed(() => tickets.value.filter((t) => !mine.value || t.assigned_to === session.account?.id));
		const unlistedAssignee = computed(() => assignee.value !== null && !staff.value.some((member) => member.id === assignee.value));
		const formatter = computed(() => new Intl.DateTimeFormat(locales.find((item) => item.code === locale.value)?.htmlLang ?? "th", {
			dateStyle: "medium",
			timeStyle: "short",
			timeZone: "Asia/Bangkok"
		}));
		const date = (value) => formatter.value.format(new Date(value));
		let identityRun = 0;
		let selectionRun = 0;
		async function load(append = false) {
			const run = identityRun;
			const page = await api(base + (append ? "?before=" + next.value : ""));
			if (run !== identityRun) return;
			tickets.value = append ? [...tickets.value, ...page.tickets] : page.tickets;
			next.value = page.next_before;
			if (!append && !props.staffDesk) listError.value = "";
		}
		async function loadDesk() {
			const run = identityRun;
			listError.value = "";
			loading.value = true;
			try {
				await load();
				if (run === identityRun && props.staffDesk) {
					const result = await api("market/staff/support-assignees");
					if (run === identityRun) staff.value = result.assignees;
				}
			} catch (failure) {
				if (run === identityRun) listError.value = failure.message;
			} finally {
				if (run === identityRun) loading.value = false;
			}
		}
		watch(() => [
			session.account?.id,
			allowed.value,
			route.query.kind,
			route.query.order
		], () => {
			++identityRun;
			++selectionRun;
			tickets.value = [];
			thread.value = void 0;
			failedSelectionId.value = null;
			staff.value = [];
			next.value = null;
			error.value = "";
			status.value = "";
			subject.value = "";
			message.value = "";
			response.value = "";
			orderKind.value = "";
			orderId.value = void 0;
			const { kind, order } = route.query;
			if (allowed.value && !props.staffDesk && typeof kind === "string" && orderKinds.includes(kind) && typeof order === "string" && /^[1-9]\d{0,14}$/.test(order)) {
				orderKind.value = kind;
				orderId.value = Number(order);
			}
			if (createFile.value) createFile.value.value = "";
			if (replyFile.value) replyFile.value.value = "";
			if (allowed.value) loadDesk();
		}, { immediate: true });
		function filesFor(messageId) {
			return thread.value?.attachments.filter((file) => file.message_id === messageId) ?? [];
		}
		function fileUrl(file) {
			return "/api/v1/" + base + "/" + thread.value?.ticket.id + "/attachments/" + file;
		}
		return (_ctx, _push, _parent, _attrs) => {
			const _component_LocaleLink = resolveComponent("LocaleLink");
			_push(`<!--[-->`);
			if (__props.standalone) {
				_push(`<div class="page-heading" data-v-cab4901c><h1 data-v-cab4901c>${ssrInterpolate(_ctx.$t("customer.support"))}</h1>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: "/help" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("customer.openHelp"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("customer.openHelp")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div>`);
			} else _push(`<!---->`);
			if (allowed.value) {
				_push(`<section id="support-desk" class="surface support-desk space-y-5" data-v-cab4901c><h2 data-v-cab4901c>${ssrInterpolate(copy("supportThread"))}</h2>`);
				if (error.value) {
					_push(`<p role="alert" data-v-cab4901c>${ssrInterpolate(error.value)} `);
					if (failedSelectionId.value !== null) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("retry"))}</button>`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else _push(`<!---->`);
				if (status.value) _push(`<p role="status" data-v-cab4901c>${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (!__props.staffDesk) {
					_push(`<form class="grid gap-4 sm:grid-cols-2" data-v-cab4901c><label data-v-cab4901c>${ssrInterpolate(copy("subject"))}<input${ssrRenderAttr("value", subject.value)} minlength="3" maxlength="120" required data-v-cab4901c></label><label data-v-cab4901c>${ssrInterpolate(copy("linkedOrder"))}<select data-v-cab4901c><option value="" data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(orderKind.value) ? ssrLooseContain(orderKind.value, "") : ssrLooseEqual(orderKind.value, "")) ? " selected" : ""}>${ssrInterpolate(copy("noOrder"))}</option><!--[-->`);
					ssrRenderList(orderKinds, (key) => {
						_push(`<option${ssrRenderAttr("value", key)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(orderKind.value) ? ssrLooseContain(orderKind.value, key) : ssrLooseEqual(orderKind.value, key)) ? " selected" : ""}>${ssrInterpolate(copy(key))}</option>`);
					});
					_push(`<!--]--></select></label>`);
					if (orderKind.value) _push(`<label data-v-cab4901c>${ssrInterpolate(copy("orderNumber"))}<input${ssrRenderAttr("value", orderId.value)} type="number" min="1" required data-v-cab4901c></label>`);
					else _push(`<!---->`);
					_push(`<label class="sm:col-span-2" data-v-cab4901c>${ssrInterpolate(copy("message"))}<textarea minlength="3" maxlength="2000" required data-v-cab4901c>${ssrInterpolate(message.value)}</textarea></label><label data-v-cab4901c>${ssrInterpolate(copy("ticketAttachment"))}<input type="file" accept=".png,.jpg,.jpeg" data-v-cab4901c></label><p data-v-cab4901c>${ssrInterpolate(copy("supportPrivacy"))}</p><div data-v-cab4901c><button class="primary"${ssrIncludeBooleanAttr(busy.value || loading.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("createTicket"))}</button></div></form>`);
				} else _push(`<label class="inline-choice" data-v-cab4901c><input${ssrRenderDynamicModel("checkbox", mine.value, void 0)} type="checkbox" data-v-cab4901c>${ssrInterpolate(copy("onlyAssignedToMe"))}</label>`);
				_push(`<h3 data-v-cab4901c>${ssrInterpolate(__props.staffDesk ? copy("supportQueue") : copy("myTickets"))}</h3>`);
				if (loading.value) _push(`<p role="status" data-v-cab4901c>${ssrInterpolate(copy("loading"))}</p>`);
				else if (listError.value) _push(`<p role="alert" data-v-cab4901c>${ssrInterpolate(listError.value)} <button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("retry"))}</button></p>`);
				else if (!visible.value.length) _push(`<p data-v-cab4901c>${ssrInterpolate(unref(te)("customer.empty", unref(locale)) ? copy("empty") : unref(t)("ui.noResults"))}</p>`);
				else _push(`<!---->`);
				_push(`<ul class="space-y-2" data-v-cab4901c><!--[-->`);
				ssrRenderList(visible.value, (ticket) => {
					_push(`<li data-v-cab4901c><button type="button" class="text-left"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", thread.value?.ticket.id === ticket.id)} data-v-cab4901c> #${ssrInterpolate(ticket.id)} ${ssrInterpolate(ticket.subject)} · ${ssrInterpolate(copy(ticket.status))} · ${ssrInterpolate(copy(ticket.priority))}</button></li>`);
				});
				_push(`<!--]--></ul>`);
				if (next.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("olderTickets"))}</button>`);
				else _push(`<!---->`);
				if (thread.value) {
					_push(`<article class="surface space-y-4" data-v-cab4901c><h3 data-v-cab4901c>#${ssrInterpolate(thread.value.ticket.id)} ${ssrInterpolate(thread.value.ticket.subject)}</h3><p data-v-cab4901c>${ssrInterpolate(copy(thread.value.ticket.status))} · ${ssrInterpolate(copy("priority"))} ${ssrInterpolate(copy(thread.value.ticket.priority))}</p>`);
					if (thread.value.ticket.order_kind && thread.value.ticket.order_id) {
						_push(`<p data-v-cab4901c>`);
						if (!__props.staffDesk) _push(ssrRenderComponent(_component_LocaleLink, { to: "/history/" + thread.value.ticket.order_kind + "/" + thread.value.ticket.order_id }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(copy(thread.value.ticket.order_kind))} #${ssrInterpolate(thread.value.ticket.order_id)}`);
								else return [createTextVNode(toDisplayString(copy(thread.value.ticket.order_kind)) + " #" + toDisplayString(thread.value.ticket.order_id), 1)];
							}),
							_: 1
						}, _parent));
						else _push(`<!--[-->${ssrInterpolate(copy(thread.value.ticket.order_kind))} #${ssrInterpolate(thread.value.ticket.order_id)}<!--]-->`);
						_push(`</p>`);
					} else _push(`<!---->`);
					_push(`<p class="prose-text" data-v-cab4901c>${ssrInterpolate(thread.value.ticket.message)}</p><!--[-->`);
					ssrRenderList(filesFor(null), (file) => {
						_push(`<p data-v-cab4901c><a${ssrRenderAttr("href", fileUrl(file.id))} download data-v-cab4901c>${ssrInterpolate(unref(t)("customer.downloadFile", { name: file.name }))} (${ssrInterpolate(Math.ceil(file.size / 1024))} KiB)</a></p>`);
					});
					_push(`<!--]-->`);
					if (thread.value.ticket.reply) _push(`<p class="prose-text" data-v-cab4901c>${ssrInterpolate(copy("team"))} · ${ssrInterpolate(thread.value.ticket.reply)}</p>`);
					else _push(`<!---->`);
					if (thread.value.next_messages_before) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("olderMessages"))}</button>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(thread.value.messages, (item) => {
						_push(`<article class="surface" data-v-cab4901c><p data-v-cab4901c>${ssrInterpolate(copy(item.role === "admin" ? "team" : "customer"))} · ${ssrInterpolate(date(item.created))}</p><p class="prose-text" data-v-cab4901c>${ssrInterpolate(item.message)}</p><!--[-->`);
						ssrRenderList(filesFor(item.id), (file) => {
							_push(`<p data-v-cab4901c><a${ssrRenderAttr("href", fileUrl(file.id))} download data-v-cab4901c>${ssrInterpolate(unref(t)("customer.downloadFile", { name: file.name }))} (${ssrInterpolate(Math.ceil(file.size / 1024))} KiB)</a></p>`);
						});
						_push(`<!--]--></article>`);
					});
					_push(`<!--]--><div class="tile-grid" data-v-cab4901c><section class="space-y-2" data-v-cab4901c><h4 data-v-cab4901c>${ssrInterpolate(copy("ticketSla"))}</h4><p data-v-cab4901c>${ssrInterpolate(copy("slaInfo"))}</p><!--[-->`);
					ssrRenderList(thread.value.sla, (item, key) => {
						_push(`<p data-v-cab4901c><strong data-v-cab4901c>${ssrInterpolate(copy(key))}</strong> · ${ssrInterpolate(copy(item.status === "pending" ? "slaPending" : item.status))}<br data-v-cab4901c> ${ssrInterpolate(copy("due"))} ${ssrInterpolate(date(item.due_at))}`);
						if (item.achieved_at) _push(`<!--[--> · ${ssrInterpolate(copy("achieved"))} ${ssrInterpolate(date(item.achieved_at))}<!--]-->`);
						else _push(`<!---->`);
						_push(`</p>`);
					});
					_push(`<!--]--></section><section class="space-y-2" data-v-cab4901c><h4 data-v-cab4901c>${ssrInterpolate(copy("timeline"))}</h4><ol class="space-y-2" data-v-cab4901c><!--[-->`);
					ssrRenderList(thread.value.history, (step) => {
						_push(`<li data-v-cab4901c>`);
						if (step.previous) _push(`<!--[-->${ssrInterpolate(copy(step.previous))} → <!--]-->`);
						else _push(`<!---->`);
						_push(`${ssrInterpolate(copy(step.status))} · ${ssrInterpolate(step.baseline ? copy("originalStatus") + " " : "")}${ssrInterpolate(date(step.recorded_at))}</li>`);
					});
					_push(`<!--]--></ol></section></div><form class="space-y-3" data-v-cab4901c><label data-v-cab4901c>${ssrInterpolate(copy("reply"))}<textarea minlength="3" maxlength="2000" required data-v-cab4901c>${ssrInterpolate(response.value)}</textarea></label><label data-v-cab4901c>${ssrInterpolate(copy("messageAttachment"))}<input type="file" accept=".png,.jpg,.jpeg" data-v-cab4901c></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy(thread.value.ticket.status === "closed" ? "reopenTicket" : "sendMessage"))}</button></form>`);
					if (__props.staffDesk) {
						_push(`<form class="grid gap-4 sm:grid-cols-2" data-v-cab4901c><label data-v-cab4901c>${ssrInterpolate(copy("priority"))}<select data-v-cab4901c><!--[-->`);
						ssrRenderList(priorities, (key) => {
							_push(`<option${ssrRenderAttr("value", key)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(priority.value) ? ssrLooseContain(priority.value, key) : ssrLooseEqual(priority.value, key)) ? " selected" : ""}>${ssrInterpolate(copy(key))}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-cab4901c>${ssrInterpolate(copy("status"))}<select data-v-cab4901c><!--[-->`);
						ssrRenderList(statuses, (key) => {
							_push(`<option${ssrRenderAttr("value", key)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(ticketStatus.value) ? ssrLooseContain(ticketStatus.value, key) : ssrLooseEqual(ticketStatus.value, key)) ? " selected" : ""}>${ssrInterpolate(copy(key))}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-cab4901c>${ssrInterpolate(copy("assignee"))}<select data-v-cab4901c><option${ssrRenderAttr("value", null)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, null) : ssrLooseEqual(assignee.value, null)) ? " selected" : ""}>${ssrInterpolate(copy("unassigned"))}</option>`);
						if (unlistedAssignee.value) _push(`<option${ssrRenderAttr("value", assignee.value)} disabled data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, assignee.value) : ssrLooseEqual(assignee.value, assignee.value)) ? " selected" : ""}>${ssrInterpolate(copy("previousAssigneeUnavailable"))}</option>`);
						else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(staff.value, (member) => {
							_push(`<option${ssrRenderAttr("value", member.id)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, member.id) : ssrLooseEqual(assignee.value, member.id)) ? " selected" : ""}>${ssrInterpolate(member.name)} (#${ssrInterpolate(member.id)})</option>`);
						});
						_push(`<!--]--></select></label><div data-v-cab4901c><button${ssrIncludeBooleanAttr(busy.value || unlistedAssignee.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("saveAssignment"))}</button></div></form>`);
					} else if (thread.value.ticket.status === "closed") {
						_push(`<form class="space-y-3" data-v-cab4901c><h4 data-v-cab4901c>${ssrInterpolate(copy("rateSupport"))}</h4><label data-v-cab4901c>${ssrInterpolate(copy("satisfaction"))}<select data-v-cab4901c><!--[-->`);
						ssrRenderList(5, (score) => {
							_push(`<option${ssrRenderAttr("value", score)} data-v-cab4901c${ssrIncludeBooleanAttr(Array.isArray(rating.value) ? ssrLooseContain(rating.value, score) : ssrLooseEqual(rating.value, score)) ? " selected" : ""}>${ssrInterpolate(score)} / 5</option>`);
						});
						_push(`<!--]--></select></label><label data-v-cab4901c>${ssrInterpolate(copy("feedback"))}<textarea maxlength="1000" data-v-cab4901c>${ssrInterpolate(comment.value)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-cab4901c>${ssrInterpolate(copy("save"))}</button></form>`);
					} else _push(`<!---->`);
					if (__props.staffDesk && thread.value.feedback) _push(`<section class="space-y-2" data-v-cab4901c><h4 data-v-cab4901c>${ssrInterpolate(copy("customerFeedback"))}</h4><p data-v-cab4901c>${ssrInterpolate(thread.value.feedback.rating)} / 5</p><p class="prose-text" data-v-cab4901c>${ssrInterpolate(thread.value.feedback.comment)}</p></section>`);
					else _push(`<!---->`);
					_push(`</article>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else if (unref(session).account) {
				_push(`<section class="surface" data-v-cab4901c>`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/admin-market",
					query: { tab: "support" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(copy("supportQueueLink"))}`);
						else return [createTextVNode(toDisplayString(copy("supportQueueLink")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/components/SupportDesk.vue
var SupportDesk_exports = /* @__PURE__ */ __exportAll({ default: () => SupportDesk_default });
var _sfc_setup = SupportDesk_vue_vue_type_script_setup_true_lang_default.setup;
SupportDesk_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SupportDesk.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var SupportDesk_default = /*#__PURE__*/ _plugin_vue_export_helper_default(SupportDesk_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-cab4901c"]]);
export { SupportDesk_exports as n, SupportDesk_default as t };
