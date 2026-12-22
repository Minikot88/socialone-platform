import { computed, createTextVNode, createVNode, defineComponent, inject, mergeProps, onMounted, onUnmounted, ref, toDisplayString, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { RouterLink, routeLocationKey } from "vue-router";
import { t as useV49MockStore } from "./mock-store-BL0Tqzv0.js";
import { i as topup_demo_qr_default, r as membership_brand_sketches_default, t as V49WorkflowScreen_default } from "./V49WorkflowScreen-Cg1NJkrc.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
import { r as utility_brand_sketches_default, t as V49UtilityMarket_default } from "./V49UtilityMarket-gj486Lqi.js";
import { n as v49Screens, t as v49Screen } from "./screen-registry-hghrTgwo.js";
import { t as useV49Theme } from "./v49-DXjLYeth.js";
// src/assets/v49/socialone-auth-hero.webp
var socialone_auth_hero_default = "/v4/assets/socialone-auth-hero-1D_CYmZj.webp";
// src/assets/v49/activity-rov-skin.webp
var activity_rov_skin_default = "/v4/assets/activity-rov-skin-DOC7WQOB.webp";
// src/v49/V49CustomerPortal.vue?vue&type=script&setup=true&lang.ts
var V49CustomerPortal_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49CustomerPortal",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const store = useV49MockStore();
		const email = ref(store.repositories.customer.auth().email);
		const otp = ref("123456");
		const depositAmount = ref(200);
		const paymentMethod = ref("wallet");
		const contactName = ref("");
		const contactMsg = ref("");
		const openFaq = ref(0);
		const notice = ref("");
		const error = ref("");
		const balance = computed(() => store.repositories.wallet.balanceMinor());
		const cart = computed(() => store.repositories.orders.cart());
		const orders = computed(() => store.repositories.orders.list());
		const transactions = computed(() => store.repositories.wallet.transactions());
		const tickets = computed(() => store.repositories.support.list());
		const notifications = computed(() => store.repositories.customer.notifications());
		const coupons = computed(() => store.repositories.customer.coupons());
		const loyalty = computed(() => store.repositories.customer.loyalty());
		const favorites = computed(() => store.repositories.customer.favorites().map((id) => store.repositories.catalog.find(id)).filter(Boolean));
		const money = (minor) => `฿${(minor / 100).toFixed(2)}`;
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-portal v49-user-panel",
				"data-screen-id": __props.screen.id
			}, _attrs))} data-v-8ecc4da7>`);
			if (__props.screen.id >= 29 && __props.screen.id <= 34) {
				_push(`<div class="v49-portal__auth" data-v-8ecc4da7><img${ssrRenderAttr("src", unref(socialone_auth_hero_default))} alt="ภาพประกอบการเข้าสู่ระบบ SocialOne" data-v-8ecc4da7><form data-v-8ecc4da7><h2 data-v-8ecc4da7>${ssrInterpolate(__props.screen.title)} (จำลองใน Frontend)</h2><label data-v-8ecc4da7>อีเมล<input${ssrRenderAttr("value", email.value)} type="email" autocomplete="off" data-v-8ecc4da7></label>`);
				if ([
					29,
					30,
					32
				].includes(__props.screen.id)) _push(`<label data-v-8ecc4da7>รหัสทดสอบ (ห้ามใช้รหัสจริง)<input type="password" value="sample-only" readonly autocomplete="off" data-v-8ecc4da7></label>`);
				else _push(`<!---->`);
				if (__props.screen.id === 33 || __props.screen.id === 34) _push(`<label data-v-8ecc4da7>รหัสยืนยัน 6 หลัก<input${ssrRenderAttr("value", otp.value)} maxlength="6" inputmode="numeric" data-v-8ecc4da7></label>`);
				else _push(`<!---->`);
				_push(`<button type="submit" data-v-8ecc4da7>ดำเนินการแบบจำลอง</button></form></div>`);
			} else if (__props.screen.id >= 36 && __props.screen.id <= 39) {
				_push(`<div class="v49-portal__grid" data-v-8ecc4da7><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>ยอดเครดิต TEST</h3><strong data-v-8ecc4da7>${ssrInterpolate(money(balance.value))}</strong>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/46" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เติมเครดิต TEST`);
						else return [createTextVNode("เติมเครดิต TEST")];
					}),
					_: 1
				}, _parent));
				_push(`<button type="button" data-v-8ecc4da7>อัปเดตข้อมูลบัญชี</button></article><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>คะแนนสะสม &amp; VIP</h3><strong data-v-8ecc4da7>${ssrInterpolate(loyalty.value.points)} คะแนน (${ssrInterpolate(loyalty.value.tier)})</strong>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/44" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เช็กอินรายวัน`);
						else return [createTextVNode("เช็กอินรายวัน")];
					}),
					_: 1
				}, _parent));
				_push(`</article><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>รายการโปรด (${ssrInterpolate(favorites.value.length)})</h3><ul data-v-8ecc4da7><!--[-->`);
				ssrRenderList(favorites.value, (fav) => {
					_push(`<li data-v-8ecc4da7>${ssrInterpolate(fav.title)} — ${ssrInterpolate(money(fav.priceMinor))}</li>`);
				});
				_push(`<!--]--></ul></article></div>`);
			} else if (__props.screen.id === 40) {
				_push(`<div class="v49-portal__stack" data-v-8ecc4da7><!--[-->`);
				ssrRenderList(notifications.value, (n) => {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><small data-v-8ecc4da7>${ssrInterpolate(n.category)} · ${ssrInterpolate(n.read ? "อ่านแล้ว" : "ใหม่")}</small><h3 data-v-8ecc4da7>${ssrInterpolate(n.title)}</h3><p data-v-8ecc4da7>${ssrInterpolate(n.detail)}</p>`);
					if (!n.read) _push(`<button type="button" data-v-8ecc4da7>ทำเครื่องหมายว่าอ่านแล้ว</button>`);
					else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--></div>`);
			} else if (__props.screen.id >= 41 && __props.screen.id <= 44) {
				_push(`<div class="v49-portal__grid" data-v-8ecc4da7><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>เช็กอินรายวัน &amp; คะแนน</h3><p data-v-8ecc4da7>คะแนนสะสม: <strong data-v-8ecc4da7>${ssrInterpolate(loyalty.value.points)}</strong></p><button type="button" data-v-8ecc4da7>${ssrInterpolate(loyalty.value.checkedInToday ? "เช็กอินแล้ววันนี้" : "กดเช็กอิน +25 คะแนน")}</button></article><!--[-->`);
				ssrRenderList(coupons.value, (c) => {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><strong data-v-8ecc4da7>${ssrInterpolate(c.code)}</strong><p data-v-8ecc4da7>${ssrInterpolate(c.title)} (ขั้นต่ำ ${ssrInterpolate(money(c.minSpendMinor))})</p><button type="button" data-v-8ecc4da7>${ssrInterpolate(c.claimed ? "เก็บแล้ว ✓" : "เก็บคูปองตัวอย่าง")}</button></article>`);
				});
				_push(`<!--]--></div>`);
			} else if (__props.screen.id >= 45 && __props.screen.id <= 47) {
				_push(`<div class="v49-portal__grid" data-v-8ecc4da7><form class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>กระเป๋าเครดิต TEST: ${ssrInterpolate(money(balance.value))}</h3><label data-v-8ecc4da7>จำนวนเติมเครดิตตัวอย่าง (บาท)<input${ssrRenderAttr("value", depositAmount.value)} type="number" min="10" max="50000" data-v-8ecc4da7></label><img${ssrRenderAttr("src", unref(topup_demo_qr_default))} alt="QR จำลอง" class="v49-portal__qr" data-v-8ecc4da7><button type="submit" data-v-8ecc4da7>เติมเครดิต TEST จำลอง</button></form><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>ธุรกรรมล่าสุด (${ssrInterpolate(transactions.value.length)})</h3><ul data-v-8ecc4da7><!--[-->`);
				ssrRenderList(transactions.value, (tx) => {
					_push(`<li data-v-8ecc4da7>${ssrInterpolate(tx.id)} · ${ssrInterpolate(tx.type)} · ${ssrInterpolate(money(tx.amountMinor))}</li>`);
				});
				_push(`<!--]--></ul></article></div>`);
			} else if (__props.screen.id === 48 || __props.screen.id === 49) {
				_push(`<div class="v49-portal__stack" data-v-8ecc4da7><article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>ตะกร้าสินค้า (${ssrInterpolate(cart.value.length)} รายการ)</h3>`);
				if (!cart.value.length) _push(`<p data-v-8ecc4da7>ยังไม่มีสินค้าในตะกร้า — เลือกสินค้าจากหน้าเติมเกม มือถือ หรือบัตรเติมเงิน</p>`);
				else {
					_push(`<ul data-v-8ecc4da7><!--[-->`);
					ssrRenderList(cart.value, (line) => {
						_push(`<li data-v-8ecc4da7>${ssrInterpolate(line.itemId)} × ${ssrInterpolate(line.quantity)} = ${ssrInterpolate(money(line.unitPriceMinor * line.quantity))}</li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`<label data-v-8ecc4da7>วิธีชำระจำลอง <select data-v-8ecc4da7><option value="wallet" data-v-8ecc4da7${ssrIncludeBooleanAttr(Array.isArray(paymentMethod.value) ? ssrLooseContain(paymentMethod.value, "wallet") : ssrLooseEqual(paymentMethod.value, "wallet")) ? " selected" : ""}>เครดิต TEST (${ssrInterpolate(money(balance.value))})</option><option value="qr" data-v-8ecc4da7${ssrIncludeBooleanAttr(Array.isArray(paymentMethod.value) ? ssrLooseContain(paymentMethod.value, "qr") : ssrLooseEqual(paymentMethod.value, "qr")) ? " selected" : ""}>QR ตัวอย่าง</option></select></label><div class="v49-portal__row" data-v-8ecc4da7><button type="button" data-v-8ecc4da7>เพิ่มสินค้าตัวอย่าง</button><button type="button" data-v-8ecc4da7>ยืนยันคำสั่งซื้อจำลอง</button><button type="button" data-v-8ecc4da7>ล้างตะกร้า</button></div></article></div>`);
			} else if (__props.screen.id >= 50 && __props.screen.id <= 53) {
				_push(`<div class="v49-portal__stack" data-v-8ecc4da7>`);
				if (!orders.value.length && __props.screen.id !== 52) {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><p data-v-8ecc4da7>ยังไม่มีคำสั่งซื้อจำลองในเซสชันนี้</p><button type="button" data-v-8ecc4da7>รีเฟรชรายการคำสั่งซื้อ</button>`);
					_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/107" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`ทดลองสร้างรายการ`);
							else return [createTextVNode("ทดลองสร้างรายการ")];
						}),
						_: 1
					}, _parent));
					_push(`</article>`);
				} else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(orders.value, (ord) => {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><strong data-v-8ecc4da7>${ssrInterpolate(ord.id)} · ${ssrInterpolate(ord.status)} · ${ssrInterpolate(money(ord.totalMinor))}</strong><small data-v-8ecc4da7>วิธีชำระ: ${ssrInterpolate(ord.payment)} · ${ssrInterpolate(ord.createdAt)}</small>`);
					if (ord.receiptAvailable) _push(`<p class="v49-portal__receipt" data-v-8ecc4da7>ใบเสร็จตัวอย่าง (Non-Financial Mock Receipt): ${ssrInterpolate(ord.id)} · ชำระสำเร็จ</p>`);
					else _push(`<!---->`);
					_push(`<div class="v49-portal__row" data-v-8ecc4da7>`);
					if (ord.status !== "completed") _push(`<button type="button" data-v-8ecc4da7>จำลองดำเนินการสำเร็จ</button>`);
					else _push(`<!---->`);
					_push(`<button type="button" data-v-8ecc4da7>ขอคืนเครดิตตัวอย่าง</button></div></article>`);
				});
				_push(`<!--]-->`);
				if (__props.screen.id === 52) {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>ประวัติธุรกรรมกระเป๋าเงิน (${ssrInterpolate(transactions.value.length)})</h3><ul data-v-8ecc4da7><!--[-->`);
					ssrRenderList(transactions.value, (tx) => {
						_push(`<li data-v-8ecc4da7>${ssrInterpolate(tx.id)} · ${ssrInterpolate(tx.type)} · ${ssrInterpolate(money(tx.amountMinor))} · คงเหลือ ${ssrInterpolate(money(tx.balanceMinor))}</li>`);
					});
					_push(`<!--]--></ul><button type="button" data-v-8ecc4da7>รีเฟรชประวัติธุรกรรม</button></article>`);
				} else _push(`<!---->`);
				_push(`</div>`);
			} else if (__props.screen.id === 63 || __props.screen.id === 65) {
				_push(`<div class="v49-portal__stack" data-v-8ecc4da7><div class="v49-portal__row" data-v-8ecc4da7><button type="button" data-v-8ecc4da7>อัปเดตสถานะคำร้อง</button>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/64" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`สร้างคำร้องใหม่ (#64)`);
						else return [createTextVNode("สร้างคำร้องใหม่ (#64)")];
					}),
					_: 1
				}, _parent));
				_push(`</div><!--[-->`);
				ssrRenderList(tickets.value, (t) => {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><strong data-v-8ecc4da7>${ssrInterpolate(t.id)} · ${ssrInterpolate(t.subject)} (${ssrInterpolate(t.status)})</strong><p data-v-8ecc4da7>${ssrInterpolate(t.detail)}</p>`);
					if (t.attachment) _push(`<small data-v-8ecc4da7>ไฟล์แนบ: ${ssrInterpolate(t.attachment.name)} (${ssrInterpolate(t.attachment.status)})</small>`);
					else _push(`<!---->`);
					_push(`</article>`);
				});
				_push(`<!--]--></div>`);
			} else if (__props.screen.id >= 54 && __props.screen.id <= 60) {
				_push(`<div class="v49-portal__grid" data-v-8ecc4da7><article class="v49-portal__card" data-v-8ecc4da7><img${ssrRenderAttr("src", unref(activity_rov_skin_default))} alt="ภาพข่าวและสกินตัวอย่าง" class="v49-portal__thumb" data-v-8ecc4da7><h3 data-v-8ecc4da7>${ssrInterpolate(__props.screen.title)}</h3><p data-v-8ecc4da7>รวมข่าวสารเกม สกินใหม่ และตารางกิจกรรมประจำเดือนสำหรับ Frontend Preview</p><button type="button" data-v-8ecc4da7>อ่านต่อ</button>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/3" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`ดูกิจกรรมทั้งหมด`);
						else return [createTextVNode("ดูกิจกรรมทั้งหมด")];
					}),
					_: 1
				}, _parent));
				_push(`</article></div>`);
			} else {
				_push(`<div class="v49-portal__stack" data-v-8ecc4da7>`);
				if (__props.screen.id === 61 || __props.screen.id === 62) {
					_push(`<article class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>คำถามที่พบบ่อย (FAQ)</h3><!--[-->`);
					ssrRenderList([
						"เติมเกมใช้เวลากี่นาที?",
						"ทำไมรายการ OpenID คืนเครดิตไม่ได้?",
						"ข้อมูลในหน้า Preview เป็นของจริงหรือไม่?"
					], (q, idx) => {
						_push(`<div data-v-8ecc4da7><button type="button" data-v-8ecc4da7>${ssrInterpolate(q)}</button>`);
						if (openFaq.value === idx) _push(`<p data-v-8ecc4da7>คำตอบตัวอย่าง: รายการทั้งหมดใน V49 Preview ใช้ Mock Store ภายในเบราว์เซอร์เท่านั้น ไม่มีการเชื่อมต่อระบบชำระเงินจริง</p>`);
						else _push(`<!---->`);
						_push(`</div>`);
					});
					_push(`<!--]--></article>`);
				} else if (__props.screen.id === 67) _push(`<form class="v49-portal__card" data-v-8ecc4da7><h3 data-v-8ecc4da7>ติดต่อเรา (จำลอง)</h3><label data-v-8ecc4da7>ชื่อผู้ติดต่อ<input${ssrRenderAttr("value", contactName.value)} required data-v-8ecc4da7></label><label data-v-8ecc4da7>ข้อความ<textarea rows="4" required data-v-8ecc4da7>${ssrInterpolate(contactMsg.value)}</textarea></label><button type="submit" data-v-8ecc4da7>ส่งข้อความ</button></form>`);
				else _push(`<article class="v49-portal__card" data-v-8ecc4da7><h2 data-v-8ecc4da7>${ssrInterpolate(__props.screen.title)}</h2><p data-v-8ecc4da7>เอกสารและนโยบายตัวอย่างสำหรับ SocialOne Marketplace V49 (Frontend-only)</p><button type="button" data-v-8ecc4da7>รับทราบเอกสารตัวอย่าง</button></article>`);
				_push(`</div>`);
			}
			if (error.value) _push(`<p role="alert" data-v-8ecc4da7>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-8ecc4da7>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/v49/V49CustomerPortal.vue
var _sfc_setup$3 = V49CustomerPortal_vue_vue_type_script_setup_true_lang_default.setup;
V49CustomerPortal_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49CustomerPortal.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var V49CustomerPortal_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49CustomerPortal_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-8ecc4da7"]]);
// src/assets/v49/activity-esports-arena.webp
var activity_esports_arena_default = "/v4/assets/activity-esports-arena-EKQ4wOu6.webp";
// src/assets/v49/socialone-controller-banner.webp
var socialone_controller_banner_default = "/v4/assets/socialone-controller-banner-AN7WQNUU.webp";
// src/assets/v49/socialone-gaming-hero.webp
var socialone_gaming_hero_default = "/v4/assets/socialone-gaming-hero-C9ycGOBy.webp";
// src/v49/V49HomeView.vue?vue&type=script&setup=true&lang.ts
var V49HomeView_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49HomeView",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const store = useV49MockStore();
		const activeSlide = ref(0);
		const paused = ref(false);
		const activityMarket = ref("all");
		const activityQuery = ref("");
		const reviewMarket = ref("all");
		const helpfulIds = ref([]);
		const notice = ref("");
		const imageMap = {
			rov: activity_rov_skin_default,
			esports: activity_esports_arena_default,
			hero: socialone_gaming_hero_default,
			controller: socialone_controller_banner_default,
			membership: membership_brand_sketches_default,
			utility: utility_brand_sketches_default
		};
		const publishedActivities = computed(() => store.repositories.activities.list().filter((a) => a.status === "published"));
		const filteredActivities = computed(() => {
			const q = activityQuery.value.trim().toLowerCase();
			return store.repositories.activities.list().filter((a) => (activityMarket.value === "all" || a.market === activityMarket.value) && (!q || `${a.title} ${a.summary} ${a.gameTag ?? ""}`.toLowerCase().includes(q)));
		});
		const featuredItems = computed(() => store.repositories.catalog.listPublished().slice(0, 6));
		const currentSlide = computed(() => publishedActivities.value[activeSlide.value % Math.max(1, publishedActivities.value.length)]);
		const money = (minor) => `฿${(minor / 100).toFixed(2)}`;
		const markets = [
			{
				title: "เติมเกม",
				desc: "UID / OpenID แพ็กเกจตัวอย่าง",
				to: "/preview/v49/6"
			},
			{
				title: "บริการโซเชียล",
				desc: "วางแผนคอนเทนต์และตรวจช่องทาง",
				to: "/preview/v49/13"
			},
			{
				title: "ตลาดไอดีเกม",
				desc: "ประกาศไอดีเกมและรายละเอียด",
				to: "/preview/v49/18"
			},
			{
				title: "อุปกรณ์เกมมิ่ง",
				desc: "เทียบสเปกและร้านค้าพันธมิตร",
				to: "/preview/v49/22"
			},
			{
				title: "สมาชิกดิจิทัล",
				desc: "แพ็กเกจ Streaming & AI",
				to: "/preview/v49/26"
			},
			{
				title: "เติมเงินมือถือ",
				desc: "AIS / TRUE / DTAC จำลอง",
				to: "/preview/v49/107"
			},
			{
				title: "บัตรเติมเงิน",
				desc: "บัตรเติมเงินตัวอย่าง หลายมูลค่า",
				to: "/preview/v49/108"
			}
		];
		const demoReviews = [
			{
				id: "REV-1",
				author: "PlayerTH (ตัวอย่าง)",
				market: "games",
				rating: "5/5",
				text: "เลือกแพ็กเกจและตรวจ UID ก่อนชำระได้ชัดเจน"
			},
			{
				id: "REV-2",
				author: "CreatorDemo (ตัวอย่าง)",
				market: "social",
				rating: "5/5",
				text: "คำนวณยอดรวมต่อ URL ชัดเจน ไม่มีค่าใช้จ่ายแอบแฝง"
			},
			{
				id: "REV-3",
				author: "GearTester (ตัวอย่าง)",
				market: "gear",
				rating: "4/5",
				text: "ตารางเทียบสเปกและข้อเสนอร้านค้าดูง่ายทั้งมือถือและเดสก์ท็อป"
			}
		];
		const visibleReviews = computed(() => demoReviews.filter((r) => reviewMarket.value === "all" || r.market === reviewMarket.value));
		function stepSlide(delta) {
			const len = publishedActivities.value.length;
			if (!len) return;
			activeSlide.value = (activeSlide.value + delta + len) % len;
			notice.value = `กำลังแสดงกิจกรรมที่ ${activeSlide.value % len + 1}`;
		}
		let timer;
		onMounted(() => {
			if (!(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)) timer = setInterval(() => {
				if (!paused.value) stepSlide(1);
			}, 5e3);
		});
		onUnmounted(() => {
			if (timer) clearInterval(timer);
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-home v49-user-panel",
				"data-screen-id": __props.screen.id
			}, _attrs))} data-v-ee09fd72>`);
			if (__props.screen.id === 1) {
				_push(`<!--[--><div class="v49-home__hero" data-v-ee09fd72><div data-v-ee09fd72><p class="v49-home__eyebrow" data-v-ee09fd72>SocialOne Marketplace · Version 49</p><h2 data-v-ee09fd72>ศูนย์รวมบริการเกมและดิจิทัล 7 ตลาด (Frontend Preview)</h2><p data-v-ee09fd72>เลือกเติมเกม บริการโซเชียล ไอดีเกม อุปกรณ์เกมมิ่ง สมาชิกดิจิทัล เติมเงินมือถือ และบัตรเติมเงิน</p><div class="v49-home__cta" data-v-ee09fd72>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/6" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เริ่มเติมเกม`);
						else return [createTextVNode("เริ่มเติมเกม")];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/2" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`ค้นหาทั้งหมด`);
						else return [createTextVNode("ค้นหาทั้งหมด")];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/48" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`ตะกร้าสินค้า (${ssrInterpolate(unref(store).repositories.orders.cart().length)})`);
						else return [createTextVNode("ตะกร้าสินค้า (" + toDisplayString(unref(store).repositories.orders.cart().length) + ")", 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></div><img${ssrRenderAttr("src", unref(socialone_gaming_hero_default))} alt="ภาพหลัก SocialOne Marketplace V49" data-v-ee09fd72></div>`);
				if (currentSlide.value) {
					_push(`<section class="v49-carousel" aria-label="กิจกรรมเด่น 16:9" tabindex="0" data-v-ee09fd72><div class="v49-carousel__frame" data-v-ee09fd72><img${ssrRenderAttr("src", imageMap[currentSlide.value.imageKey])}${ssrRenderAttr("alt", currentSlide.value.title)} data-v-ee09fd72><div class="v49-carousel__overlay" data-v-ee09fd72><span data-v-ee09fd72>${ssrInterpolate(currentSlide.value.startDate)} – ${ssrInterpolate(currentSlide.value.endDate)}</span><h3 data-v-ee09fd72>${ssrInterpolate(currentSlide.value.title)}</h3><p data-v-ee09fd72>${ssrInterpolate(currentSlide.value.summary)}</p>`);
					_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/4" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`ดูรายละเอียดกิจกรรม`);
							else return [createTextVNode("ดูรายละเอียดกิจกรรม")];
						}),
						_: 1
					}, _parent));
					_push(`</div></div><div class="v49-carousel__dots" data-v-ee09fd72><button type="button" aria-label="สไลด์ก่อนหน้า" data-v-ee09fd72>←</button><!--[-->`);
					ssrRenderList(publishedActivities.value, (item, idx) => {
						_push(`<button type="button"${ssrRenderAttr("aria-current", idx === activeSlide.value % publishedActivities.value.length ? "true" : void 0)} data-v-ee09fd72>${ssrInterpolate(idx + 1)}</button>`);
					});
					_push(`<!--]--><button type="button" aria-label="สไลด์ถัดไป" data-v-ee09fd72>→</button></div></section>`);
				} else _push(`<!---->`);
				_push(`<section aria-label="ตลาดทั้งหมด 7 หมวด" data-v-ee09fd72><h3 data-v-ee09fd72>7 ตลาดบริการ</h3><div class="v49-home__grid" data-v-ee09fd72><!--[-->`);
				ssrRenderList(markets, (m) => {
					_push(ssrRenderComponent(unref(RouterLink), {
						key: m.to,
						to: m.to,
						class: "v49-home__card"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`<strong data-v-ee09fd72${_scopeId}>${ssrInterpolate(m.title)}</strong><small data-v-ee09fd72${_scopeId}>${ssrInterpolate(m.desc)}</small>`);
							else return [createVNode("strong", null, toDisplayString(m.title), 1), createVNode("small", null, toDisplayString(m.desc), 1)];
						}),
						_: 2
					}, _parent));
				});
				_push(`<!--]--></div></section><section aria-label="สินค้าแนะนำตัวอย่าง" data-v-ee09fd72><h3 data-v-ee09fd72>รายการแนะนำ (เชื่อม Catalog กลาง)</h3><div class="v49-home__grid" data-v-ee09fd72><!--[-->`);
				ssrRenderList(featuredItems.value, (item) => {
					_push(`<article class="v49-home__card" data-v-ee09fd72><small data-v-ee09fd72>${ssrInterpolate(item.market)}</small><strong data-v-ee09fd72>${ssrInterpolate(item.title)}</strong><p data-v-ee09fd72>${ssrInterpolate(item.description)}</p><b data-v-ee09fd72>${ssrInterpolate(money(item.priceMinor))}</b></article>`);
				});
				_push(`<!--]--></div></section><!--]-->`);
			} else if (__props.screen.id === 3) {
				_push(`<!--[--><div class="v49-home__toolbar" data-v-ee09fd72><label data-v-ee09fd72>ค้นหากิจกรรม<input${ssrRenderAttr("value", activityQuery.value)} type="search" placeholder="ชื่อกิจกรรม หรือเกม" data-v-ee09fd72></label><label data-v-ee09fd72>หมวดตลาด <select data-v-ee09fd72><option value="all" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(activityMarket.value) ? ssrLooseContain(activityMarket.value, "all") : ssrLooseEqual(activityMarket.value, "all")) ? " selected" : ""}>ทุกหมวด</option><option value="games" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(activityMarket.value) ? ssrLooseContain(activityMarket.value, "games") : ssrLooseEqual(activityMarket.value, "games")) ? " selected" : ""}>เติมเกม</option><option value="gear" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(activityMarket.value) ? ssrLooseContain(activityMarket.value, "gear") : ssrLooseEqual(activityMarket.value, "gear")) ? " selected" : ""}>อุปกรณ์เกมมิ่ง</option><option value="prepaid" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(activityMarket.value) ? ssrLooseContain(activityMarket.value, "prepaid") : ssrLooseEqual(activityMarket.value, "prepaid")) ? " selected" : ""}>บัตรเติมเงิน</option></select></label></div><div class="v49-home__grid" data-v-ee09fd72><!--[-->`);
				ssrRenderList(filteredActivities.value, (act) => {
					_push(`<article class="v49-home__card" data-v-ee09fd72><img${ssrRenderAttr("src", imageMap[act.imageKey])}${ssrRenderAttr("alt", act.title)} class="v49-home__thumb" data-v-ee09fd72><small data-v-ee09fd72>${ssrInterpolate(act.status)} · ${ssrInterpolate(act.startDate)} ถึง ${ssrInterpolate(act.endDate)}</small><h3 data-v-ee09fd72>${ssrInterpolate(act.title)}</h3><p data-v-ee09fd72>${ssrInterpolate(act.summary)}</p>`);
					_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/4" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`เปิดรายละเอียด`);
							else return [createTextVNode("เปิดรายละเอียด")];
						}),
						_: 2
					}, _parent));
					_push(`<button type="button" data-v-ee09fd72>ติดตามกิจกรรม</button></article>`);
				});
				_push(`<!--]--></div><!--]-->`);
			} else if (__props.screen.id === 4) {
				_push(`<!--[-->`);
				if (publishedActivities.value[0]) {
					_push(`<article class="v49-home__detail" data-v-ee09fd72><img${ssrRenderAttr("src", imageMap[publishedActivities.value[0].imageKey])}${ssrRenderAttr("alt", publishedActivities.value[0].title)} class="v49-home__thumb" data-v-ee09fd72><h2 data-v-ee09fd72>${ssrInterpolate(publishedActivities.value[0].title)}</h2><p data-v-ee09fd72>ระยะเวลา: ${ssrInterpolate(publishedActivities.value[0].startDate)} – ${ssrInterpolate(publishedActivities.value[0].endDate)}</p><p data-v-ee09fd72>${ssrInterpolate(publishedActivities.value[0].summary)}</p><div class="v49-home__cta" data-v-ee09fd72><button type="button" data-v-ee09fd72>แจ้งเตือนกิจกรรม</button>`);
					_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/6" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`ไปที่ตลาดเกม`);
							else return [createTextVNode("ไปที่ตลาดเกม")];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/3" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`กลับหน้ารวมกิจกรรม`);
							else return [createTextVNode("กลับหน้ารวมกิจกรรม")];
						}),
						_: 1
					}, _parent));
					_push(`</div></article>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else {
				_push(`<!--[--><div class="v49-home__toolbar" data-v-ee09fd72><label data-v-ee09fd72>กรองตามบริการ <select data-v-ee09fd72><option value="all" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(reviewMarket.value) ? ssrLooseContain(reviewMarket.value, "all") : ssrLooseEqual(reviewMarket.value, "all")) ? " selected" : ""}>ทุกบริการ</option><option value="games" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(reviewMarket.value) ? ssrLooseContain(reviewMarket.value, "games") : ssrLooseEqual(reviewMarket.value, "games")) ? " selected" : ""}>เติมเกม</option><option value="social" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(reviewMarket.value) ? ssrLooseContain(reviewMarket.value, "social") : ssrLooseEqual(reviewMarket.value, "social")) ? " selected" : ""}>บริการโซเชียล</option><option value="gear" data-v-ee09fd72${ssrIncludeBooleanAttr(Array.isArray(reviewMarket.value) ? ssrLooseContain(reviewMarket.value, "gear") : ssrLooseEqual(reviewMarket.value, "gear")) ? " selected" : ""}>อุปกรณ์เกมมิ่ง</option></select></label></div><div class="v49-home__grid" data-v-ee09fd72><!--[-->`);
				ssrRenderList(visibleReviews.value, (rev) => {
					_push(`<article class="v49-home__card" data-v-ee09fd72><small data-v-ee09fd72>${ssrInterpolate(rev.author)} · ${ssrInterpolate(rev.rating)}</small><p data-v-ee09fd72>${ssrInterpolate(rev.text)}</p><button type="button" data-v-ee09fd72>${ssrInterpolate(helpfulIds.value.includes(rev.id) ? "มีประโยชน์แล้ว ✓" : "มีประโยชน์")}</button></article>`);
				});
				_push(`<!--]--></div><!--]-->`);
			}
			if (notice.value) _push(`<p role="status" data-v-ee09fd72>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/v49/V49HomeView.vue
var _sfc_setup$2 = V49HomeView_vue_vue_type_script_setup_true_lang_default.setup;
V49HomeView_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49HomeView.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var V49HomeView_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49HomeView_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-ee09fd72"]]);
// src/v49/V49StatusScreen.vue?vue&type=script&setup=true&lang.ts
var V49StatusScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49StatusScreen",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const props = __props;
		const retried = ref(false);
		const detail = computed(() => ({
			10: "รายการตัวอย่างอยู่ในคิวประมวลผล",
			11: "รายการตัวอย่างดำเนินการสำเร็จ",
			12: "ตรวจข้อมูลและลองใหม่หรือติดต่อฝ่ายช่วยเหลือ",
			35: "กรุณาเข้าสู่ระบบอีกครั้ง",
			103: "รายการจะปรากฏที่นี่เมื่อมีข้อมูล",
			104: "โปรดลองอีกครั้งภายหลัง",
			105: retried.value ? "ลองเชื่อมต่อแล้ว แต่ Preview ยังอยู่ในโหมดออฟไลน์" : "ตรวจการเชื่อมต่อแล้วลองอีกครั้ง",
			106: "เข้าสู่ระบบด้วยบทบาทที่มีสิทธิ์เพื่อดำเนินการต่อ"
		})[props.screen.id] ?? "สถานะตัวอย่างสำหรับ Frontend เท่านั้น");
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-status",
				role: "status"
			}, _attrs))} data-v-19fe69ee><span aria-hidden="true" data-v-19fe69ee>${ssrInterpolate(__props.screen.id === 11 ? "✓" : __props.screen.id === 12 || __props.screen.id === 104 ? "!" : "○")}</span><h2 data-v-19fe69ee>${ssrInterpolate(__props.screen.title)}</h2><p data-v-19fe69ee>${ssrInterpolate(detail.value)}</p><div data-v-19fe69ee>`);
			if ([
				12,
				104,
				105
			].includes(__props.screen.id)) _push(`<button type="button" data-action="retry-status" data-v-19fe69ee>ลองอีกครั้ง</button>`);
			else _push(`<!---->`);
			if (__props.screen.id === 106 || __props.screen.id === 35) _push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49/29" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`เข้าสู่ระบบ`);
					else return [createTextVNode("เข้าสู่ระบบ")];
				}),
				_: 1
			}, _parent));
			else _push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`กลับ UI Review`);
					else return [createTextVNode("กลับ UI Review")];
				}),
				_: 1
			}, _parent));
			_push(`</div></section>`);
		};
	}
});
// src/v49/V49StatusScreen.vue
var _sfc_setup$1 = V49StatusScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49StatusScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49StatusScreen.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var V49StatusScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49StatusScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-19fe69ee"]]);
// src/v49/V49CanonicalScreen.vue?vue&type=script&setup=true&lang.ts
var V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49CanonicalScreen",
	__ssrInlineRender: true,
	props: { screenId: {} },
	setup(__props) {
		const props = __props;
		const route = inject(routeLocationKey, null);
		const resolvedId = computed(() => props.screenId ?? Number(route?.params.screenId));
		const screen = computed(() => v49Screen(resolvedId.value));
		const previous = computed(() => screen.value && v49Screen(screen.value.id - 1));
		const next = computed(() => screen.value && v49Screen(screen.value.id + 1));
		const workflowPath = computed(() => screen.value ? `/preview/${screen.value.section}/${screen.value.page}` : "/preview/v49");
		const store = useV49MockStore();
		const notice = ref("");
		const search = ref("");
		const adminSearch = ref("");
		const adminStatusFilter = ref("all");
		const extraRows = ref([]);
		const adminFormOpen = ref(false);
		const editingId = ref("");
		const recordName = ref("");
		const recordPrice = ref(99);
		const supportSubject = ref("");
		const supportDetail = ref("");
		const supportAttachment = ref();
		const activityPreviewUrl = ref("");
		const adminRole = ref("admin");
		const { theme, toggleTheme } = useV49Theme();
		const isHome = computed(() => !!screen.value && [
			1,
			3,
			4,
			5
		].includes(screen.value.id));
		const isMarket = computed(() => !!screen.value && [
			"games",
			"social",
			"accounts",
			"gear",
			"memberships"
		].includes(screen.value.section));
		const isUtility = computed(() => screen.value?.section === "mobile" || screen.value?.section === "prepaid");
		const utilityMarket = computed(() => screen.value?.section === "prepaid" ? "prepaid" : "mobile");
		const isStatus = computed(() => !!screen.value && (screen.value.section === "system" || [
			10,
			11,
			12,
			35
		].includes(screen.value.id)));
		const isAdmin = computed(() => screen.value?.role === "admin");
		const adminMarketMap = {
			79: "games",
			80: "games",
			81: "social",
			82: "social",
			83: "accounts",
			84: "gear",
			85: "memberships",
			109: "mobile",
			110: "prepaid"
		};
		const domainRows = computed(() => {
			const id = screen.value?.id ?? 0;
			if (id === 73 || id === 74) return [...store.repositories.orders.list().map((o) => ({
				id: o.id,
				name: `${o.payment.toUpperCase()} · ฿${(o.totalMinor / 100).toFixed(2)} (${o.status})`,
				status: o.status === "completed" ? "เผยแพร่" : "ร่าง",
				updated: o.createdAt.slice(0, 10)
			})), ...extraRows.value];
			if (id === 92) return [...store.repositories.activities.list().map((a) => ({
				id: a.id,
				name: a.title,
				status: a.status === "published" ? "เผยแพร่" : "ร่าง",
				updated: a.endDate
			})), ...extraRows.value];
			if (id === 98) return [...store.repositories.support.list().map((t) => ({
				id: t.id,
				name: `${t.subject}${t.attachment ? ` [${t.attachment.name}]` : ""}`,
				status: t.status === "open" ? "ร่าง" : "เผยแพร่",
				updated: t.createdAt.slice(0, 10)
			})), ...extraRows.value];
			if (id === 100) return [...store.repositories.admin.auditLogs().map((l) => ({
				id: l.id,
				name: `${l.action} → ${l.target} (${l.actor})`,
				status: "เผยแพร่",
				updated: l.createdAt.slice(0, 10)
			})), ...extraRows.value];
			const market = adminMarketMap[id];
			return [...store.repositories.catalog.list(market).map((item) => ({
				id: item.id,
				name: `${item.title} · ฿${(item.priceMinor / 100).toFixed(2)}`,
				status: item.published ? "เผยแพร่" : "ร่าง",
				updated: "21 ธ.ค. 2569",
				market: item.market,
				priceMinor: item.priceMinor
			})), ...extraRows.value];
		});
		const rows = computed(() => {
			const q = adminSearch.value.trim().toLowerCase();
			return domainRows.value.filter((r) => (adminStatusFilter.value === "all" || r.status === adminStatusFilter.value) && (!q || `${r.id} ${r.name}`.toLowerCase().includes(q)));
		});
		const filteredScreens = computed(() => {
			const needle = search.value.trim().toLocaleLowerCase("th");
			return needle ? v49Screens.filter((item) => `${item.id} ${item.title} ${item.titleEn}`.toLocaleLowerCase("th").includes(needle)).slice(0, 12) : [];
		});
		const adminSummary = computed(() => ({
			orders: store.repositories.orders.list().length,
			balance: `฿${(store.repositories.wallet.balanceMinor() / 100).toFixed(2)}`,
			catalogCount: store.repositories.catalog.list().length,
			tickets: store.repositories.support.list().length
		}));
		return (_ctx, _push, _parent, _attrs) => {
			if (screen.value) {
				_push(`<main${ssrRenderAttrs(mergeProps({
					class: "v49-canonical",
					"data-canonical-screen": screen.value.id,
					"data-role": screen.value.role,
					"data-v49-theme": unref(theme)
				}, _attrs))} data-v-feb6a9de><nav class="v49-canonical__rail" aria-label="Canonical screen navigation" data-v-feb6a9de>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`110 หน้าจอ`);
						else return [createTextVNode("110 หน้าจอ")];
					}),
					_: 1
				}, _parent));
				if (previous.value) _push(ssrRenderComponent(unref(RouterLink), { to: previous.value.path }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`← ${ssrInterpolate(previous.value.id)}`);
						else return [createTextVNode("← " + toDisplayString(previous.value.id), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<span data-v-feb6a9de>${ssrInterpolate(screen.value.id)} / 110</span>`);
				if (next.value) _push(ssrRenderComponent(unref(RouterLink), { to: next.value.path }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(next.value.id)} →`);
						else return [createTextVNode(toDisplayString(next.value.id) + " →", 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<button type="button" data-action="toggle-theme"${ssrRenderAttr("aria-pressed", unref(theme) === "dark")} data-v-feb6a9de>${ssrInterpolate(unref(theme) === "dark" ? "โหมดสว่าง" : "โหมดมืด")}</button></nav><header class="v49-canonical__heading" data-v-feb6a9de><p data-v-feb6a9de>SocialOne V49 · ${ssrInterpolate(screen.value.role === "admin" ? "Admin" : "User")}</p><h1 data-v-feb6a9de>${ssrInterpolate(screen.value.title)}</h1><p lang="en" data-v-feb6a9de>${ssrInterpolate(screen.value.titleEn)}</p>`);
				_push(ssrRenderComponent(unref(RouterLink), {
					to: workflowPath.value,
					"data-action": "open-workflow"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิด workflow เต็มของหน้านี้`);
						else return [createTextVNode("เปิด workflow เต็มของหน้านี้")];
					}),
					_: 1
				}, _parent));
				_push(`</header>`);
				if (isHome.value) _push(ssrRenderComponent(V49HomeView_default, { screen: screen.value }, null, _parent));
				else if (isStatus.value) _push(ssrRenderComponent(V49StatusScreen_default, { screen: screen.value }, null, _parent));
				else if (isUtility.value) _push(ssrRenderComponent(V49UtilityMarket_default, {
					market: utilityMarket.value,
					page: screen.value.page
				}, null, _parent));
				else if (isMarket.value) _push(ssrRenderComponent(V49WorkflowScreen_default, { screen: screen.value }, null, _parent));
				else if (isAdmin.value) {
					_push(`<section class="v49-admin" data-v-feb6a9de>`);
					if (screen.value.id === 72 || screen.value.id === 89 || screen.value.id === 99) _push(`<div class="v49-admin__kpis" data-v-feb6a9de><article data-v-feb6a9de><strong data-v-feb6a9de>คำสั่งซื้อจำลอง</strong><span data-v-feb6a9de>${ssrInterpolate(adminSummary.value.orders)}</span></article><article data-v-feb6a9de><strong data-v-feb6a9de>ยอด Wallet Fixture</strong><span data-v-feb6a9de>${ssrInterpolate(adminSummary.value.balance)}</span></article><article data-v-feb6a9de><strong data-v-feb6a9de>รายการ Catalog</strong><span data-v-feb6a9de>${ssrInterpolate(adminSummary.value.catalogCount)}</span></article><article data-v-feb6a9de><strong data-v-feb6a9de>คำร้อง Support</strong><span data-v-feb6a9de>${ssrInterpolate(adminSummary.value.tickets)}</span></article></div>`);
					else _push(`<!---->`);
					_push(`<div class="v49-admin__toolbar" data-v-feb6a9de><label data-v-feb6a9de>ค้นหา<input${ssrRenderAttr("value", adminSearch.value)} type="search" placeholder="ค้นหารายการ" data-v-feb6a9de></label><label data-v-feb6a9de>สถานะ<select data-v-feb6a9de><option value="all" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminStatusFilter.value) ? ssrLooseContain(adminStatusFilter.value, "all") : ssrLooseEqual(adminStatusFilter.value, "all")) ? " selected" : ""}>ทั้งหมด</option><option value="ร่าง" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminStatusFilter.value) ? ssrLooseContain(adminStatusFilter.value, "ร่าง") : ssrLooseEqual(adminStatusFilter.value, "ร่าง")) ? " selected" : ""}>ร่าง</option><option value="เผยแพร่" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminStatusFilter.value) ? ssrLooseContain(adminStatusFilter.value, "เผยแพร่") : ssrLooseEqual(adminStatusFilter.value, "เผยแพร่")) ? " selected" : ""}>เผยแพร่</option></select></label><button type="button" data-action="add-record" data-v-feb6a9de>เพิ่มรายการ</button></div>`);
					if (screen.value.id === 92) {
						_push(`<div class="v49-admin__upload" data-v-feb6a9de><label data-v-feb6a9de>อัปโหลดรูปโปสเตอร์กิจกรรม (PNG/JPG/WEBP)<input type="file" accept="image/png,image/jpeg,image/webp" data-v-feb6a9de></label>`);
						if (activityPreviewUrl.value && activityPreviewUrl.value.startsWith("blob:")) _push(`<img${ssrRenderAttr("src", activityPreviewUrl.value)} alt="ตัวอย่างโปสเตอร์กิจกรรม" data-v-feb6a9de>`);
						else _push(`<!---->`);
						_push(`</div>`);
					} else _push(`<!---->`);
					if (screen.value.id === 98) {
						_push(`<div class="v49-admin__toolbar" data-v-feb6a9de><label data-v-feb6a9de>จำลองสิทธิ์ตรวจไฟล์แนบ <select data-v-feb6a9de><option value="admin" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminRole.value) ? ssrLooseContain(adminRole.value, "admin") : ssrLooseEqual(adminRole.value, "admin")) ? " selected" : ""}>Admin (อนุญาต)</option><option value="support" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminRole.value) ? ssrLooseContain(adminRole.value, "support") : ssrLooseEqual(adminRole.value, "support")) ? " selected" : ""}>Support (อนุญาต)</option><option value="customer" data-v-feb6a9de${ssrIncludeBooleanAttr(Array.isArray(adminRole.value) ? ssrLooseContain(adminRole.value, "customer") : ssrLooseEqual(adminRole.value, "customer")) ? " selected" : ""}>Customer (ปฏิเสธ)</option></select></label><!--[-->`);
						ssrRenderList(unref(store).repositories.support.list(), (t) => {
							_push(`<button type="button" data-v-feb6a9de>ตรวจไฟล์แนบ ${ssrInterpolate(t.id)}</button>`);
						});
						_push(`<!--]--></div>`);
					} else _push(`<!---->`);
					if (adminFormOpen.value) {
						_push(`<form data-admin-form data-v-feb6a9de><h2 data-v-feb6a9de>${ssrInterpolate(editingId.value ? "แก้ไขรายการ" : "เพิ่มรายการ")}</h2><label data-v-feb6a9de>ชื่อรายการ<input${ssrRenderAttr("value", recordName.value)} name="record-name" required maxlength="120" data-v-feb6a9de></label>`);
						if (!editingId.value) _push(`<label data-v-feb6a9de>ราคาตัวอย่าง (บาท)<input${ssrRenderAttr("value", recordPrice.value)} type="number" min="1" max="100000" data-v-feb6a9de></label>`);
						else _push(`<!---->`);
						_push(`<div data-v-feb6a9de><button type="submit" data-v-feb6a9de>บันทึก</button><button type="button" data-v-feb6a9de>ยกเลิก</button></div></form>`);
					} else _push(`<!---->`);
					_push(`<div class="v49-admin__table-wrap" data-v-feb6a9de><table data-v-feb6a9de><thead data-v-feb6a9de><tr data-v-feb6a9de><th data-v-feb6a9de>รหัส</th><th data-v-feb6a9de>รายการ</th><th data-v-feb6a9de>สถานะ</th><th data-v-feb6a9de>อัปเดต</th><th data-v-feb6a9de>Action</th></tr></thead><tbody data-v-feb6a9de><!--[-->`);
					ssrRenderList(rows.value, (row) => {
						_push(`<tr${ssrRenderAttr("data-record", row.id)} data-v-feb6a9de><td data-v-feb6a9de>${ssrInterpolate(row.id)}</td><td data-v-feb6a9de>${ssrInterpolate(row.name)}</td><td data-v-feb6a9de>${ssrInterpolate(row.status)}</td><td data-v-feb6a9de>${ssrInterpolate(row.updated)}</td><td data-v-feb6a9de><div class="v49-admin__actions" data-v-feb6a9de><button type="button" data-action="edit-record" data-v-feb6a9de>แก้ไข</button><button type="button" data-action="publish-record" data-v-feb6a9de>${ssrInterpolate(row.status === "เผยแพร่" ? "พัก" : "เผยแพร่")}</button><button type="button" data-action="delete-record" data-v-feb6a9de>ลบ</button></div></td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
					if (screen.value.id === 77) _push(`<p class="v49-canonical__note" data-v-feb6a9de>Provider และ Sync เป็นสถานะจำลองแบบ read-only ไม่มี secret หรือ network action</p>`);
					else _push(`<!---->`);
					if (screen.value.id === 89 || screen.value.id === 90 || screen.value.id === 99) _push(`<p class="v49-canonical__note" data-v-feb6a9de>ตัวเลขทางการเงินทั้งหมดเป็น fixture และไม่ใช่ยอดเงินจริง</p>`);
					else _push(`<!---->`);
					if (notice.value) _push(`<p role="status" data-v-feb6a9de>${ssrInterpolate(notice.value)}</p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else if (screen.value.id === 64) {
					_push(`<section class="v49-user-panel" data-v-feb6a9de><form data-v-feb6a9de><label data-v-feb6a9de>หัวข้อ<input${ssrRenderAttr("value", supportSubject.value)} name="subject" required data-v-feb6a9de></label><label data-v-feb6a9de>รายละเอียด<textarea name="detail" required rows="5" data-v-feb6a9de>${ssrInterpolate(supportDetail.value)}</textarea></label><label data-v-feb6a9de>ไฟล์แนบ<input type="file" accept="image/png,image/jpeg,application/pdf,text/plain" data-v-feb6a9de></label>`);
					if (supportAttachment.value) _push(`<p data-v-feb6a9de>${ssrInterpolate(supportAttachment.value.name)} · พร้อมแนบ</p>`);
					else _push(`<!---->`);
					_push(`<button type="submit" data-v-feb6a9de>สร้างคำร้อง</button></form>`);
					if (notice.value) _push(`<p role="status" data-v-feb6a9de>${ssrInterpolate(notice.value)}</p>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else if (screen.value.id === 2) {
					_push(`<section class="v49-user-panel" data-v-feb6a9de><label data-v-feb6a9de>ค้นหาทุกหน้าและบริการ (ไม่แสดงเมนู Admin)<input${ssrRenderAttr("value", search.value)} type="search" placeholder="เกม บริการ หรือหน้าช่วยเหลือ" data-v-feb6a9de></label>`);
					if (filteredScreens.value.length) {
						_push(`<ul data-v-feb6a9de><!--[-->`);
						ssrRenderList(filteredScreens.value, (item) => {
							_push(`<li data-v-feb6a9de>`);
							_push(ssrRenderComponent(unref(RouterLink), { to: item.path }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(item.id)} · ${ssrInterpolate(item.title)}`);
									else return [createTextVNode(toDisplayString(item.id) + " · " + toDisplayString(item.title), 1)];
								}),
								_: 2
							}, _parent));
							_push(`</li>`);
						});
						_push(`<!--]--></ul>`);
					} else _push(`<p data-v-feb6a9de>${ssrInterpolate(search.value.trim() ? "ไม่พบรายการที่ตรงกับคำค้นหา" : "กรอกคำค้นหาเพื่อดูผลลัพธ์")}</p>`);
					_push(`</section>`);
				} else _push(ssrRenderComponent(V49CustomerPortal_default, { screen: screen.value }, null, _parent));
				_push(`</main>`);
			} else {
				_push(`<main${ssrRenderAttrs(mergeProps({ class: "v49-canonical v49-canonical--missing" }, _attrs))} data-v-feb6a9de><p role="alert" data-v-feb6a9de>ไม่พบหน้าจอ Canonical ที่ขอ</p>`);
				_push(ssrRenderComponent(unref(RouterLink), { to: "/preview/v49" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`กลับรายการ 110 หน้า`);
						else return [createTextVNode("กลับรายการ 110 หน้า")];
					}),
					_: 1
				}, _parent));
				_push(`</main>`);
			}
		};
	}
});
// src/v49/V49CanonicalScreen.vue
var _sfc_setup = V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49CanonicalScreen.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49CanonicalScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49CanonicalScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-feb6a9de"]]);
export { V49CanonicalScreen_default as default };
