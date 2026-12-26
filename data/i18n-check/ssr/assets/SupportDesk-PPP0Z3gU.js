import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, defineComponent, ref, resolveComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { d as useSession, f as api } from "../entry-server.js";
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
		const allowed = computed(() => props.staffDesk ? !!session.account?.permissions.includes("support") : session.account?.role === "customer");
		const statuses = {
			open: "เปิด",
			in_progress: "กำลังดำเนินการ",
			waiting_customer: "รอข้อมูลจากลูกค้า",
			closed: "ปิดแล้ว"
		};
		const priorities = {
			low: "ต่ำ",
			normal: "ปกติ",
			high: "สูง"
		};
		const orderKinds = {
			shop: "ร้านรหัสเกม",
			game: "เติมเกม",
			social: "บริการ Social"
		};
		const outcomes = {
			pending: "อยู่ในกำหนด",
			overdue: "เกินกำหนด",
			met: "เสร็จในกำหนด",
			late: "เสร็จเกินกำหนด",
			unknown: "ข้อมูลเวลาเดิมไม่ครบ",
			unanswered: "ปิดคำร้องก่อนมีคำตอบ"
		};
		const milestones = {
			first_response: "ตอบครั้งแรก",
			resolution: "ปิดคำร้อง"
		};
		const tickets = ref([]);
		const next = ref(null);
		const thread = ref();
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
		const error = ref("");
		const status = ref("");
		const visible = computed(() => tickets.value.filter((t) => !mine.value || t.assigned_to === session.account?.id));
		const unlistedAssignee = computed(() => assignee.value !== null && !staff.value.some((member) => member.id === assignee.value));
		const formatter = new Intl.DateTimeFormat("th-TH", {
			dateStyle: "medium",
			timeStyle: "short",
			timeZone: "Asia/Bangkok"
		});
		const date = (value) => formatter.format(new Date(value));
		let identityRun = 0;
		let selectionRun = 0;
		async function load(append = false) {
			const run = identityRun;
			const page = await api(base + (append ? "?before=" + next.value : ""));
			if (run !== identityRun) return;
			tickets.value = append ? [...tickets.value, ...page.tickets] : page.tickets;
			next.value = page.next_before;
		}
		watch(() => [
			session.account?.id,
			allowed.value,
			route.query.kind,
			route.query.order
		], async () => {
			const run = ++identityRun;
			++selectionRun;
			tickets.value = [];
			thread.value = void 0;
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
			if (allowed.value && !props.staffDesk && typeof kind === "string" && Object.hasOwn(orderKinds, kind) && typeof order === "string" && /^[1-9]\d{0,14}$/.test(order)) {
				orderKind.value = kind;
				orderId.value = Number(order);
			}
			if (createFile.value) createFile.value.value = "";
			if (replyFile.value) replyFile.value.value = "";
			loading.value = allowed.value;
			if (!allowed.value) return;
			try {
				await load();
				if (props.staffDesk) {
					const result = await api("market/staff/support-assignees");
					if (run === identityRun) staff.value = result.assignees;
				}
			} catch (failure) {
				if (run === identityRun) error.value = failure.message;
			} finally {
				if (run === identityRun) loading.value = false;
			}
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
				_push(`<div class="page-heading"><h1>${ssrInterpolate(_ctx.$t("customer.support"))}</h1>`);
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
				_push(`<section id="support-desk" class="surface space-y-5" lang="th"><h2>คำร้องและบทสนทนา</h2>`);
				if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
				else _push(`<!---->`);
				if (!__props.staffDesk) {
					_push(`<form class="grid gap-4 sm:grid-cols-2"><label>หัวข้อคำร้อง<input${ssrRenderAttr("value", subject.value)} minlength="3" maxlength="120" required></label><label>ประเภทคำสั่งซื้อที่เกี่ยวข้อง<select><option value=""${ssrIncludeBooleanAttr(Array.isArray(orderKind.value) ? ssrLooseContain(orderKind.value, "") : ssrLooseEqual(orderKind.value, "")) ? " selected" : ""}>ไม่ผูกคำสั่งซื้อ</option><!--[-->`);
					ssrRenderList(orderKinds, (label, key) => {
						_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(orderKind.value) ? ssrLooseContain(orderKind.value, key) : ssrLooseEqual(orderKind.value, key)) ? " selected" : ""}>${ssrInterpolate(label)}</option>`);
					});
					_push(`<!--]--></select></label>`);
					if (orderKind.value) _push(`<label>เลขคำสั่งซื้อ<input${ssrRenderAttr("value", orderId.value)} type="number" min="1" required></label>`);
					else _push(`<!---->`);
					_push(`<label class="sm:col-span-2">รายละเอียดคำร้อง<textarea minlength="3" maxlength="2000" required>${ssrInterpolate(message.value)}</textarea></label><label>ไฟล์แนบคำร้อง (PNG หรือ JPEG ไม่เกิน 1 MiB)<input type="file" accept=".png,.jpg,.jpeg"></label><p>เก็บรหัสผ่าน รหัสเกมที่ซื้อ และข้อมูลบัตรไว้เป็นส่วนตัว</p><div><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>สร้างคำร้อง</button></div></form>`);
				} else _push(`<label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", mine.value, void 0)} type="checkbox">เฉพาะคำร้องที่มอบหมายให้ฉัน</label>`);
				_push(`<h3>${ssrInterpolate(__props.staffDesk ? "คิวคำร้อง" : "คำร้องของฉัน")}</h3>`);
				if (loading.value) _push(`<p role="status">กำลังโหลดคำร้อง</p>`);
				else if (!visible.value.length) _push(`<p>ยังไม่มีคำร้องในรายการนี้</p>`);
				else _push(`<!---->`);
				_push(`<ul class="space-y-2"><!--[-->`);
				ssrRenderList(visible.value, (ticket) => {
					_push(`<li><button type="button" class="text-left"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}${ssrRenderAttr("aria-pressed", thread.value?.ticket.id === ticket.id)}> #${ssrInterpolate(ticket.id)} ${ssrInterpolate(ticket.subject)} · ${ssrInterpolate(statuses[ticket.status])} · ${ssrInterpolate(priorities[ticket.priority])}</button></li>`);
				});
				_push(`<!--]--></ul>`);
				if (next.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>โหลดคำร้องก่อนหน้า</button>`);
				else _push(`<!---->`);
				if (thread.value) {
					_push(`<article class="surface space-y-4"><h3>#${ssrInterpolate(thread.value.ticket.id)} ${ssrInterpolate(thread.value.ticket.subject)}</h3><p>${ssrInterpolate(statuses[thread.value.ticket.status])} · ความสำคัญ${ssrInterpolate(priorities[thread.value.ticket.priority])}</p>`);
					if (thread.value.ticket.order_kind && thread.value.ticket.order_id) {
						_push(`<p>`);
						if (!__props.staffDesk) _push(ssrRenderComponent(_component_LocaleLink, { to: "/history/" + thread.value.ticket.order_kind + "/" + thread.value.ticket.order_id }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(orderKinds[thread.value.ticket.order_kind])} #${ssrInterpolate(thread.value.ticket.order_id)}`);
								else return [createTextVNode(toDisplayString(orderKinds[thread.value.ticket.order_kind]) + " #" + toDisplayString(thread.value.ticket.order_id), 1)];
							}),
							_: 1
						}, _parent));
						else _push(`<!--[-->${ssrInterpolate(orderKinds[thread.value.ticket.order_kind])} #${ssrInterpolate(thread.value.ticket.order_id)}<!--]-->`);
						_push(`</p>`);
					} else _push(`<!---->`);
					_push(`<p class="prose-text">${ssrInterpolate(thread.value.ticket.message)}</p><!--[-->`);
					ssrRenderList(filesFor(null), (file) => {
						_push(`<p><a${ssrRenderAttr("href", fileUrl(file.id))} download>ดาวน์โหลด ${ssrInterpolate(file.name)} (${ssrInterpolate(Math.ceil(file.size / 1024))} KiB)</a></p>`);
					});
					_push(`<!--]-->`);
					if (thread.value.ticket.reply) _push(`<p class="prose-text">ทีมงาน: ${ssrInterpolate(thread.value.ticket.reply)}</p>`);
					else _push(`<!---->`);
					if (thread.value.next_messages_before) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>โหลดข้อความก่อนหน้า</button>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(thread.value.messages, (item) => {
						_push(`<article class="surface"><p>${ssrInterpolate(item.role === "admin" ? "ทีมงาน" : "ลูกค้า")} · ${ssrInterpolate(date(item.created))}</p><p class="prose-text">${ssrInterpolate(item.message)}</p><!--[-->`);
						ssrRenderList(filesFor(item.id), (file) => {
							_push(`<p><a${ssrRenderAttr("href", fileUrl(file.id))} download>ดาวน์โหลด ${ssrInterpolate(file.name)} (${ssrInterpolate(Math.ceil(file.size / 1024))} KiB)</a></p>`);
						});
						_push(`<!--]--></article>`);
					});
					_push(`<!--]--><div class="tile-grid"><section class="space-y-2"><h4>เป้าหมายเวลาช่วยเหลือ (SLA ทดลอง)</h4><p>นับชั่วโมงต่อเนื่องจากเวลาสร้างคำร้องตามความสำคัญปัจจุบัน</p><!--[-->`);
					ssrRenderList(thread.value.sla, (item, key) => {
						_push(`<p><strong>${ssrInterpolate(milestones[key])}</strong> · ${ssrInterpolate(outcomes[item.status])}<br> ครบกำหนด ${ssrInterpolate(date(item.due_at))}`);
						if (item.achieved_at) _push(`<!--[--> · เสร็จ ${ssrInterpolate(date(item.achieved_at))}<!--]-->`);
						else _push(`<!---->`);
						_push(`</p>`);
					});
					_push(`<!--]--></section><section class="space-y-2"><h4>ประวัติสถานะ</h4><ol class="space-y-2"><!--[-->`);
					ssrRenderList(thread.value.history, (step) => {
						_push(`<li>`);
						if (step.previous) _push(`<!--[-->${ssrInterpolate(statuses[step.previous])} → <!--]-->`);
						else _push(`<!---->`);
						_push(`${ssrInterpolate(statuses[step.status])} · ${ssrInterpolate(step.baseline ? "สถานะเดิมเมื่อเริ่มบันทึก " : "")}${ssrInterpolate(date(step.recorded_at))}</li>`);
					});
					_push(`<!--]--></ol></section></div><form class="space-y-3"><label>ตอบในบทสนทนา<textarea minlength="3" maxlength="2000" required>${ssrInterpolate(response.value)}</textarea></label><label>ไฟล์แนบข้อความ (PNG หรือ JPEG ไม่เกิน 1 MiB)<input type="file" accept=".png,.jpg,.jpeg"></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>${ssrInterpolate(thread.value.ticket.status === "closed" ? "ส่งข้อความและเปิดคำร้องอีกครั้ง" : "ส่งข้อความ")}</button></form>`);
					if (__props.staffDesk) {
						_push(`<form class="grid gap-4 sm:grid-cols-2"><label>ความสำคัญ<select><!--[-->`);
						ssrRenderList(priorities, (label, key) => {
							_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(priority.value) ? ssrLooseContain(priority.value, key) : ssrLooseEqual(priority.value, key)) ? " selected" : ""}>${ssrInterpolate(label)}</option>`);
						});
						_push(`<!--]--></select></label><label>สถานะคำร้อง<select><!--[-->`);
						ssrRenderList(statuses, (label, key) => {
							_push(`<option${ssrRenderAttr("value", key)}${ssrIncludeBooleanAttr(Array.isArray(ticketStatus.value) ? ssrLooseContain(ticketStatus.value, key) : ssrLooseEqual(ticketStatus.value, key)) ? " selected" : ""}>${ssrInterpolate(label)}</option>`);
						});
						_push(`<!--]--></select></label><label>ผู้รับผิดชอบ<select><option${ssrRenderAttr("value", null)}${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, null) : ssrLooseEqual(assignee.value, null)) ? " selected" : ""}>ยังไม่มอบหมาย</option>`);
						if (unlistedAssignee.value) _push(`<option${ssrRenderAttr("value", assignee.value)} disabled${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, assignee.value) : ssrLooseEqual(assignee.value, assignee.value)) ? " selected" : ""}>ผู้รับผิดชอบเดิมไม่มีสิทธิ์แล้ว</option>`);
						else _push(`<!---->`);
						_push(`<!--[-->`);
						ssrRenderList(staff.value, (member) => {
							_push(`<option${ssrRenderAttr("value", member.id)}${ssrIncludeBooleanAttr(Array.isArray(assignee.value) ? ssrLooseContain(assignee.value, member.id) : ssrLooseEqual(assignee.value, member.id)) ? " selected" : ""}>${ssrInterpolate(member.name)} (#${ssrInterpolate(member.id)})</option>`);
						});
						_push(`<!--]--></select></label><div><button${ssrIncludeBooleanAttr(busy.value || unlistedAssignee.value) ? " disabled" : ""}>บันทึกสถานะและมอบหมาย</button></div></form>`);
					} else if (thread.value.ticket.status === "closed") {
						_push(`<form class="space-y-3"><h4>ประเมินการช่วยเหลือ</h4><label>คะแนนความพึงพอใจ<select><!--[-->`);
						ssrRenderList(5, (score) => {
							_push(`<option${ssrRenderAttr("value", score)}${ssrIncludeBooleanAttr(Array.isArray(rating.value) ? ssrLooseContain(rating.value, score) : ssrLooseEqual(rating.value, score)) ? " selected" : ""}>${ssrInterpolate(score)} / 5</option>`);
						});
						_push(`<!--]--></select></label><label>ข้อเสนอแนะเพิ่มเติม<textarea maxlength="1000">${ssrInterpolate(comment.value)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>บันทึกคะแนน</button></form>`);
					} else _push(`<!---->`);
					if (__props.staffDesk && thread.value.feedback) _push(`<section class="space-y-2"><h4>ความเห็นจากลูกค้า</h4><p>${ssrInterpolate(thread.value.feedback.rating)} / 5</p><p class="prose-text">${ssrInterpolate(thread.value.feedback.comment)}</p></section>`);
					else _push(`<!---->`);
					_push(`</article>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else if (unref(session).account) {
				_push(`<section class="surface" lang="th">`);
				_push(ssrRenderComponent(_component_LocaleLink, { to: {
					path: "/admin-market",
					query: { tab: "support" }
				} }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิดคิวคำร้องสำหรับทีมงาน`);
						else return [createTextVNode("เปิดคิวคำร้องสำหรับทีมงาน")];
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
var SupportDesk_default = SupportDesk_vue_vue_type_script_setup_true_lang_default;
export { SupportDesk_exports as n, SupportDesk_default as t };
