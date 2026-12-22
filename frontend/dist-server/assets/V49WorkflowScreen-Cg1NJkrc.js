import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { computed, createTextVNode, createVNode, defineComponent, inject, mergeProps, ref, resolveDynamicComponent, unref, useSSRContext, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { RouterLink, routerKey } from "vue-router";
import { t as useV49MockStore } from "./mock-store-BL0Tqzv0.js";
import { V as _plugin_vue_export_helper_default } from "../entry-server.js";
// src/assets/v49/topup-demo-qr.png
var topup_demo_qr_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAYwAAAGMCAIAAABGWwIdAAAFrUlEQVR42u3dwY3UQBCGUQY5Am5kQP7RkAE3UmgiwJqVe0r1V78XwGL3mk+9h1K91lrfALr67ggAkQIQKUCkAEQKQKQAkQIQKUCkAEQKQKQAkQIQKUCkAEQKQKQAkQIQKUCkAEQKQKQAkQIQKUCkAEQKQKQAkQIQKQCRAkQKQKQAkQIQKQCRAkQKQKQAkQIQKQCRAkQKQKQAkQIQKQCRAkQKQKQAkQLo6+r2QD9+/jr2l/H3z++yM6z8t6aeoe/QTQpApACRAhApQKQARApApACRAhApQKQARArgP67Eh+42W/SOylmwd87n5Nk036GbFIBIASIFIFIAIgWIFIBIASIFIFIAIgWIFMCHXVNfrNus3NT3OnnH38nfoZsUgEgBIgUgUoBIAYgUgEgBIgUgUoBIAYgUwK3LEWSp3KlXOZdX+e5TZ9zcpABECkCkAJECEClApABECkCkAJECEClApADaMLs3UOK+PPN0uEkBIgUgUoBIAYgUgEgBIgUgUoBIAYgUgEgBg4yd3Tt5FixxVm7XrkDfoZsUgEgBiBQgUgAiBYgUgEgBiBQgUgAiBYgUQAORs3tT57x2vXvl3r3En+M7dJMCEClApABECkCkAJECEClApABECkCkAJEC+LB2s3v2lD2XOFNWOd/nO3STAhApQKQARApApACRAhApQKQARApApACRAviw11qr1QNVzp112+OW+F67ZtwS9+5VzvdVzi26SQGIFCBSACIFiBSASAGIFCBSACIFIFKASAE8dp388pXzYlPnBHepnDszc+cmBSBSgEgBiBSASAEiBSBSgEgBiBSASAEiBfBh7Wb3ps64VT5zt3mxqfNriee86/+gmxSASAEiBSBSgEgBiBSASAEiBSBSgEgBiBTArXaze1N34e2ah6qcF9v1b1X+vqZ+h4ln6CYF+HMPQKQARAoQKQCRAkQKQKQARAoQKQCRAg52OYLnpu4KTHyvbrNp3WbuEuf73KQAf+4BiBQgUgAiBSBSgEgBiBQgUgAiBSBSQKDXWivuoU+eg+u2ey5Rt72NJ8/luUkB/twDEClApABECkCkAJECECkAkQJECkCkgKHaze5Vzky9w7+VpdsZ7vrmu52hmxSASAEiBSBSgEgBiBSASAEiBSBSgEgBiBTArbF797rNpiU+z67fReL5VEqcN3STAhApQKQARAoQKQCRAhApQKQARAoQKQCRArg1du9et+dJ/DnvmLp7rlLi9+wmBSBSgEgBiBQgUgAiBSBSgEgBiBQgUgAiBXArcu/eybrtues2J5g4+7nr3d2kAEQKQKQAkQIQKUCkAEQKQKQAkQIQKUCkANq4uj2Q/Wt9znnX8yTu5jv5fOzdAxApQKQARAoQKQCRAhApQKQARApApACRAnjsSnzoxB1kiTOJlXv3uv1Op+65S3wvNylApABEChApAJECEClApABEChApAJECECkg0DX1xSpn5RLnzrrN5VX+nG5zlLvefeocpZsU4M89AJECRApApABEChApAJECRApApABECgh0OYIs3ebg3jF1f1+3ecNd831uUgAiBYgUgEgBIgUgUgAiBYgUgEgBiBQgUgCPmd0L021n3Dsq5wS7nfPUeUM3KQCRAkQKQKQAkQIQKQCRAkQKQKQAkQIQKYBbY2f3EveLVUrcGZe4B3DX87hJAYgUgEgBIgUgUgAiBYgUgEgBIgUgUgAiBUSJnN0z63Rv19zirnPeNQdX+XNOPmc3KQCRAkQKQKQAkQIQKQCRAkQKQKQARAoQKYDHXmstpwC4SQGIFCBSACIFIFKASAGIFCBSACIFIFKASAGIFCBSACIFIFKASAGIFCBSACIFIFKASAGIFCBSACIFIFKASAGIFIBIASIFIFKASAGIFIBIASIFIFKASAGIFIBIASIFIFKASAGIFIBIASIFIFKASAGIFMDX/QOdZaY1CpWzpQAAAABJRU5ErkJggg==";
// src/assets/v49/membership-brand-sketches.png
var membership_brand_sketches_default = "/v4/assets/membership-brand-sketches-BE-LGfGP.png";
// src/assets/v49/socialone-market-games.webp
var socialone_market_games_default = "/v4/assets/socialone-market-games-XcklR5FW.webp";
// src/assets/v49/socialone-market-social.webp
var socialone_market_social_default = "/v4/assets/socialone-market-social-cnO4ESO4.webp";
// src/assets/v49/gear-atlas.png
var gear_atlas_default = "/v4/assets/gear-atlas-De4iSvRG.png";
// src/v49/V49WorkflowScreen.vue?vue&type=script&setup=true&lang.ts
var V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "V49WorkflowScreen",
	__ssrInlineRender: true,
	props: { screen: {} },
	setup(__props) {
		const props = __props;
		const router = inject(routerKey, null);
		const store = useV49MockStore();
		const uid = ref("");
		const selectedGameId = ref("game-pack-100");
		const multiUidOpen = ref(false);
		const extraUids = ref([]);
		const newExtraUid = ref("");
		const uidGuideGame = ref("RoV");
		const recipient = ref("");
		const selectedMembershipId = ref("membership-standard");
		const links = ref("");
		const quantity = ref(1e3);
		const gameQuery = ref("");
		const sellerMessage = ref("");
		const reportReason = ref("ข้อมูลไม่ตรง");
		const reportDetail = ref("");
		const error = ref("");
		const notice = ref("");
		const completedRequest = ref("");
		const marketItems = computed(() => store.repositories.catalog.listPublished(props.screen.section));
		const filteredGames = computed(() => {
			const q = gameQuery.value.trim().toLowerCase();
			return marketItems.value.filter((item) => !q || `${item.title} ${item.description} ${item.category ?? ""}`.toLowerCase().includes(q));
		});
		const selectedGame = computed(() => marketItems.value.find((item) => item.id === selectedGameId.value) ?? marketItems.value[0]);
		const socialOrders = computed(() => store.repositories.orders.list());
		const money = (minor) => new Intl.NumberFormat("th-TH", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		}).format(minor / 100);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "v49-workflow",
				"data-screen-id": __props.screen.id,
				"data-section": __props.screen.section,
				"data-page": __props.screen.page
			}, _attrs))} data-v-9561c9f1><header class="v49-workflow__hero" data-v-9561c9f1><div data-v-9561c9f1><p data-v-9561c9f1>Screen ${ssrInterpolate(__props.screen.id)} · Frontend mock</p><h1 data-v-9561c9f1>${ssrInterpolate(__props.screen.title)}</h1><p lang="en" data-v-9561c9f1>${ssrInterpolate(__props.screen.titleEn)}</p></div>`);
			if (__props.screen.section === "games") _push(`<img${ssrRenderAttr("src", unref(socialone_market_games_default))} alt="ตลาดเติมเกม SocialOne" data-v-9561c9f1>`);
			else if (__props.screen.section === "social") _push(`<img${ssrRenderAttr("src", unref(socialone_market_social_default))} alt="บริการโซเชียล SocialOne" data-v-9561c9f1>`);
			else if (__props.screen.section === "gear") _push(`<img${ssrRenderAttr("src", unref(gear_atlas_default))} alt="อุปกรณ์เกมมิ่ง SocialOne" data-v-9561c9f1>`);
			else if (__props.screen.section === "memberships") _push(`<img${ssrRenderAttr("src", unref(membership_brand_sketches_default))} alt="สมาชิกดิจิทัล SocialOne" data-v-9561c9f1>`);
			else _push(`<!---->`);
			_push(`</header>`);
			if (__props.screen.id === 6) {
				_push(`<div class="v49-workflow__panel" data-v-9561c9f1><label data-v-9561c9f1>ค้นหาเกม / แพ็กเกจ<input${ssrRenderAttr("value", gameQuery.value)} type="search" placeholder="RoV, VALORANT, Free Fire" data-v-9561c9f1></label><div class="v49-workflow__catalog" data-v-9561c9f1><!--[-->`);
				ssrRenderList(filteredGames.value, (item) => {
					_push(`<article data-v-9561c9f1><small data-v-9561c9f1>${ssrInterpolate(item.category)} · ${ssrInterpolate(item.meta?.mode)}</small><h2 data-v-9561c9f1>${ssrInterpolate(item.title)}</h2><p data-v-9561c9f1>${ssrInterpolate(item.description)}</p><strong data-v-9561c9f1>฿${ssrInterpolate(money(item.priceMinor))}</strong>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(unref(router) ? unref(RouterLink) : "a"), {
						to: "/preview/v49/7",
						href: "/preview/v49/7"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`เลือกแพ็กเกจ`);
							else return [createTextVNode("เลือกแพ็กเกจ")];
						}),
						_: 2
					}), _parent);
					_push(`</article>`);
				});
				_push(`<!--]--></div></div>`);
			} else if (__props.screen.section === "games" && ["details", "review"].includes(__props.screen.page)) {
				_push(`<form data-v-9561c9f1><label data-v-9561c9f1>เลือกเกม / แพ็กเกจ <select data-v-9561c9f1><!--[-->`);
				ssrRenderList(marketItems.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.id)} data-v-9561c9f1${ssrIncludeBooleanAttr(Array.isArray(selectedGameId.value) ? ssrLooseContain(selectedGameId.value, item.id) : ssrLooseEqual(selectedGameId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(item.title)} · ฿${ssrInterpolate(money(item.priceMinor))}</option>`);
				});
				_push(`<!--]--></select></label><label data-v-9561c9f1>UID / รหัสผู้เล่น<input${ssrRenderAttr("value", uid.value)} name="uid" autocomplete="off" placeholder="PLAYER-1024" data-v-9561c9f1></label><div class="v49-workflow__row" data-v-9561c9f1><button type="button" data-action="open-multi-uid" data-v-9561c9f1>เพิ่มหลาย UID (${ssrInterpolate(extraUids.value.length)})</button>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(unref(router) ? unref(RouterLink) : "a"), {
					to: "/preview/v49/8",
					href: "/preview/v49/8"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`คู่มือค้นหา UID`);
						else return [createTextVNode("คู่มือค้นหา UID")];
					}),
					_: 1
				}), _parent);
				_push(`</div>`);
				if (selectedGame.value?.openIdOnly) _push(`<p class="v49-workflow__note" data-v-9561c9f1>รายการเติมผ่าน OpenID ไม่สามารถขอคืนเครดิตอัตโนมัติได้เมื่อส่งคำสั่งแล้ว</p>`);
				else _push(`<!---->`);
				if (__props.screen.id === 9) _push(`<div class="v49-workflow__qr" data-v-9561c9f1><img${ssrRenderAttr("src", unref(topup_demo_qr_default))} alt="ตัวอย่าง QR จำลอง" data-v-9561c9f1><small data-v-9561c9f1>QR ตัวอย่างสำหรับตรวจสอบหน้าจอเท่านั้น ไม่ใช่รายการชำระเงินจริง</small></div>`);
				else _push(`<!---->`);
				_push(`<button type="submit" data-v-9561c9f1>เพิ่มลงตะกร้า</button></form>`);
			} else _push(`<!---->`);
			if (multiUidOpen.value) {
				_push(`<div class="v49-modal" role="dialog" aria-modal="true" aria-label="เพิ่มหลาย UID" data-v-9561c9f1><div class="v49-modal__box" data-v-9561c9f1><h2 data-v-9561c9f1>จัดการหลาย UID</h2><div class="v49-workflow__row" data-v-9561c9f1><input${ssrRenderAttr("value", newExtraUid.value)} placeholder="กรอก UID เพิ่มเติม" data-v-9561c9f1><button type="button" data-v-9561c9f1>เพิ่ม</button></div><ul data-v-9561c9f1><!--[-->`);
				ssrRenderList(extraUids.value, (u) => {
					_push(`<li data-v-9561c9f1>${ssrInterpolate(u)} <button type="button" data-v-9561c9f1>ลบ</button></li>`);
				});
				_push(`<!--]--></ul><div class="v49-workflow__row" data-v-9561c9f1><button type="button" data-action="save-multi-uid" data-v-9561c9f1>บันทึกและปิด</button><button type="button" data-action="close-multi-uid" data-v-9561c9f1>ปิด</button></div></div></div>`);
			} else if (__props.screen.id === 8) {
				_push(`<article class="v49-workflow__panel" data-v-9561c9f1><div class="v49-workflow__row" data-v-9561c9f1><!--[-->`);
				ssrRenderList([
					"RoV",
					"VALORANT",
					"Free Fire"
				], (g) => {
					_push(`<button type="button" data-v-9561c9f1>${ssrInterpolate(g)}</button>`);
				});
				_push(`<!--]--></div><h2 data-v-9561c9f1>วิธีดู UID ของ ${ssrInterpolate(uidGuideGame.value)}</h2><ol data-v-9561c9f1><li data-v-9561c9f1>เปิดเกม ${ssrInterpolate(uidGuideGame.value)} และเข้าสู่หน้าโปรไฟล์ผู้เล่น</li><li data-v-9561c9f1>คัดลอกรหัส UID / Riot ID และตรวจตัวเลขให้ครบก่อนยืนยัน</li></ol>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(unref(router) ? unref(RouterLink) : "a"), {
					to: "/preview/v49/7",
					href: "/preview/v49/7"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`กลับไปหน้าเลือกแพ็กเกจ`);
						else return [createTextVNode("กลับไปหน้าเลือกแพ็กเกจ")];
					}),
					_: 1
				}), _parent);
				_push(`</article>`);
			} else if (__props.screen.section === "social" && __props.screen.page === "order") _push(`<form data-v-9561c9f1><label data-v-9561c9f1>URL คอนเทนต์ (หนึ่ง URL ต่อบรรทัด)<textarea rows="4" placeholder="https://example.test/content" data-v-9561c9f1>${ssrInterpolate(links.value)}</textarea></label><label data-v-9561c9f1>จำนวนต่อ URL<input${ssrRenderAttr("value", quantity.value)} type="number" min="100" max="100000" step="100" data-v-9561c9f1></label><p data-v-9561c9f1>ราคาอ้างอิงตัวอย่าง 199 บาท / 1,000 หน่วย / URL</p><button type="submit"${ssrIncludeBooleanAttr(!!completedRequest.value) ? " disabled" : ""} data-v-9561c9f1>สร้างคำขอและชำระด้วยเครดิต TEST</button></form>`);
			else if (__props.screen.id === 17) {
				_push(`<div class="v49-workflow__panel" data-v-9561c9f1><h2 data-v-9561c9f1>ประวัติคำขอบริการโซเชียล (${ssrInterpolate(socialOrders.value.length)})</h2>`);
				if (!socialOrders.value.length) _push(`<p data-v-9561c9f1>ยังไม่มีรายการ — สามารถสร้างคำขอตัวอย่างได้ที่หน้า #16</p>`);
				else {
					_push(`<ul data-v-9561c9f1><!--[-->`);
					ssrRenderList(socialOrders.value, (ord) => {
						_push(`<li data-v-9561c9f1>${ssrInterpolate(ord.id)} · ฿${ssrInterpolate(money(ord.totalMinor))} · ${ssrInterpolate(ord.status)}</li>`);
					});
					_push(`<!--]--></ul>`);
				}
				_push(`</div>`);
			} else if (__props.screen.id === 20) _push(`<form data-v-9561c9f1><label data-v-9561c9f1>ข้อความถึงผู้ลงประกาศ<textarea rows="4" placeholder="สอบถามรายละเอียดบัญชีตัวอย่าง" data-v-9561c9f1>${ssrInterpolate(sellerMessage.value)}</textarea></label><button type="submit" data-v-9561c9f1>ส่งข้อความตัวอย่าง</button></form>`);
			else if (__props.screen.id === 21) _push(`<form data-v-9561c9f1><label data-v-9561c9f1>เหตุผลในการรายงาน<select data-v-9561c9f1><option data-v-9561c9f1${ssrIncludeBooleanAttr(Array.isArray(reportReason.value) ? ssrLooseContain(reportReason.value, null) : ssrLooseEqual(reportReason.value, null)) ? " selected" : ""}>ข้อมูลไม่ตรง</option><option data-v-9561c9f1${ssrIncludeBooleanAttr(Array.isArray(reportReason.value) ? ssrLooseContain(reportReason.value, null) : ssrLooseEqual(reportReason.value, null)) ? " selected" : ""}>สงสัยบัญชีไม่ปลอดภัย</option><option data-v-9561c9f1${ssrIncludeBooleanAttr(Array.isArray(reportReason.value) ? ssrLooseContain(reportReason.value, null) : ssrLooseEqual(reportReason.value, null)) ? " selected" : ""}>อื่น ๆ</option></select></label><label data-v-9561c9f1>รายละเอียดเพิ่มเติม<textarea rows="4" placeholder="ระบุเหตุผลตัวอย่าง" data-v-9561c9f1>${ssrInterpolate(reportDetail.value)}</textarea></label><button type="submit" data-v-9561c9f1>ส่งรายงานตัวอย่าง</button></form>`);
			else if (__props.screen.id === 24 || __props.screen.id === 25) {
				_push(`<div class="v49-workflow__panel" data-v-9561c9f1><table data-v-9561c9f1><thead data-v-9561c9f1><tr data-v-9561c9f1><th data-v-9561c9f1>สินค้า</th><th data-v-9561c9f1>หมวด</th><th data-v-9561c9f1>ราคา</th><th data-v-9561c9f1>รายละเอียด / ร้านค้าพันธมิตร</th></tr></thead><tbody data-v-9561c9f1><!--[-->`);
				ssrRenderList(marketItems.value, (item) => {
					_push(`<tr data-v-9561c9f1><td data-v-9561c9f1>${ssrInterpolate(item.title)}</td><td data-v-9561c9f1>${ssrInterpolate(item.category)}</td><td data-v-9561c9f1>฿${ssrInterpolate(money(item.priceMinor))}</td><td data-v-9561c9f1>${ssrInterpolate(item.meta?.partner || item.meta?.connection || item.description)}</td></tr>`);
				});
				_push(`<!--]--></tbody></table></div>`);
			} else if (__props.screen.section === "memberships" && ["details", "catalog"].includes(__props.screen.page)) {
				_push(`<form data-v-9561c9f1><label data-v-9561c9f1>อีเมลผู้รับ<input${ssrRenderAttr("value", recipient.value)} name="recipient" type="email" autocomplete="off" placeholder="member@example.test" data-v-9561c9f1></label><label data-v-9561c9f1>แพ็กเกจ <select data-v-9561c9f1><!--[-->`);
				ssrRenderList(marketItems.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.id)} data-v-9561c9f1${ssrIncludeBooleanAttr(Array.isArray(selectedMembershipId.value) ? ssrLooseContain(selectedMembershipId.value, item.id) : ssrLooseEqual(selectedMembershipId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(item.title)} · ฿${ssrInterpolate(money(item.priceMinor))}</option>`);
				});
				_push(`<!--]--></select></label><button type="submit" data-v-9561c9f1>เพิ่มแพ็กเกจลงตะกร้า</button></form>`);
			} else {
				_push(`<div class="v49-workflow__catalog" data-v-9561c9f1><!--[-->`);
				ssrRenderList(marketItems.value, (item) => {
					_push(`<article data-v-9561c9f1><small data-v-9561c9f1>${ssrInterpolate(item.category || item.market)}</small><h2 data-v-9561c9f1>${ssrInterpolate(item.title)}</h2><p data-v-9561c9f1>${ssrInterpolate(item.description)}</p>`);
					if (item.meta) {
						_push(`<p data-v-9561c9f1><!--[-->`);
						ssrRenderList(item.meta, (v, k) => {
							_push(`<small data-v-9561c9f1>${ssrInterpolate(k)}: ${ssrInterpolate(v)} · </small>`);
						});
						_push(`<!--]--></p>`);
					} else _push(`<!---->`);
					_push(`<strong data-v-9561c9f1>฿${ssrInterpolate(money(item.priceMinor))}</strong></article>`);
				});
				_push(`<!--]-->`);
				if (!marketItems.value.length) _push(`<article data-v-9561c9f1><h2 data-v-9561c9f1>${ssrInterpolate(__props.screen.title)}</h2><p data-v-9561c9f1>มุมมองนี้ใช้ข้อมูลตัวอย่างร่วมกับ workflow ของตลาด และไม่มีการส่งข้อมูลออกจาก Frontend</p></article>`);
				else _push(`<!---->`);
				_push(`</div>`);
			}
			if (error.value) _push(`<p role="alert" data-v-9561c9f1>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-9561c9f1>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/v49/V49WorkflowScreen.vue
var V49WorkflowScreen_exports = /* @__PURE__ */ __exportAll({ default: () => V49WorkflowScreen_default });
var _sfc_setup = V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default.setup;
V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/v49/V49WorkflowScreen.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var V49WorkflowScreen_default = /*#__PURE__*/ _plugin_vue_export_helper_default(V49WorkflowScreen_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-9561c9f1"]]);
export { topup_demo_qr_default as i, V49WorkflowScreen_exports as n, membership_brand_sketches_default as r, V49WorkflowScreen_default as t };
