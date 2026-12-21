import { computed, createTextVNode, createVNode, defineComponent, mergeProps, ref, resolveDynamicComponent, toDisplayString, unref, useId, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderStyle, ssrRenderVNode } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, Bell, Check, ChevronRight, Clock3, CreditCard, Gift, Heart, History, Landmark, LifeBuoy, LockKeyhole, PackageCheck, Plus, Receipt, ScanLine, Settings, ShieldCheck, ShoppingCart, UserRound, Wallet, X } from "lucide-vue-next";
import { G as _plugin_vue_export_helper_default, K as LocaleLink_default, Q as locales, W as myAccountCopy } from "../entry-server.js";
import { t as usePreviewCopy } from "./preview-i18n-Dikk0vl8.js";
import { t as usePreviewPortalCopy } from "./preview-portal-copy-CdsHWAf-.js";
import { a as customerSample, o as customerSections } from "./PreviewExperience-CFKi9bBW.js";
// src/preview/preview-deposit-copy.ts
var phrases = {
	th: [
		"ยอดเติมสำเร็จ",
		"โอนผ่านธนาคาร (ทดลอง)",
		"ภาพจำลองสำหรับ Preview เท่านั้น สแกนหรือชำระเงินไม่ได้",
		"สร้างรายการทดลอง",
		"จำลองผลการชำระเงิน",
		"รายการล้มเหลวหรือหมดอายุจะไม่เพิ่มเครดิต หากคืนเงินจากคำสั่งซื้อทดลอง ให้ตรวจที่ประวัติการคืนเงินของบัญชี"
	],
	en: [
		"Total deposited",
		"Bank transfer (test)",
		"Preview graphic only. It cannot be scanned or used to pay.",
		"Create test deposit",
		"Simulate payment outcome",
		"Failed or expired deposits add no credit. Check your account’s refund history for refunds on test orders."
	],
	"zh-hans": [
		"充值成功总额",
		"银行转账（测试）",
		"仅供预览。此示意图无法扫描或用于付款。",
		"创建测试充值",
		"模拟付款结果",
		"失败或过期的充值不会增加余额。测试订单的退款可在账户退款记录中查看。"
	],
	"zh-hant": [
		"儲值成功總額",
		"銀行轉帳（測試）",
		"僅供預覽。此示意圖無法掃描或用於付款。",
		"建立測試儲值",
		"模擬付款結果",
		"失敗或逾期的儲值不會增加餘額。測試訂單的退款可在帳戶退款紀錄中查看。"
	],
	ja: [
		"入金合計",
		"銀行振込（テスト）",
		"プレビュー用の画像です。読み取りや支払いには使用できません。",
		"テスト入金を作成",
		"支払い結果をシミュレート",
		"失敗または期限切れの入金は残高に反映されません。テスト注文の返金はアカウントの返金履歴で確認できます。"
	],
	ko: [
		"충전 완료 금액",
		"은행 이체(테스트)",
		"미리보기 전용 이미지입니다. 스캔하거나 결제할 수 없습니다.",
		"테스트 충전 생성",
		"결제 결과 시뮬레이션",
		"실패하거나 만료된 충전은 잔액에 반영되지 않습니다. 테스트 주문 환불은 계정의 환불 내역에서 확인하세요."
	],
	id: [
		"Total setoran berhasil",
		"Transfer bank (uji coba)",
		"Hanya gambar pratinjau. Gambar ini tidak dapat dipindai atau digunakan untuk membayar.",
		"Buat setoran uji coba",
		"Simulasikan hasil pembayaran",
		"Setoran yang gagal atau kedaluwarsa tidak menambah saldo. Lihat riwayat pengembalian dana akun untuk pesanan uji coba."
	],
	ms: [
		"Jumlah deposit berjaya",
		"Pindahan bank (ujian)",
		"Imej pratonton sahaja. Imej ini tidak boleh diimbas atau digunakan untuk membayar.",
		"Cipta deposit ujian",
		"Simulasikan keputusan bayaran",
		"Deposit yang gagal atau tamat tempoh tidak menambah kredit. Semak sejarah bayaran balik akaun untuk pesanan ujian."
	],
	vi: [
		"Tổng tiền nạp thành công",
		"Chuyển khoản ngân hàng (thử nghiệm)",
		"Chỉ là hình minh họa xem trước. Không thể quét hoặc dùng để thanh toán.",
		"Tạo giao dịch nạp thử",
		"Mô phỏng kết quả thanh toán",
		"Giao dịch nạp thất bại hoặc hết hạn không làm tăng số dư. Xem lịch sử hoàn tiền trong tài khoản cho các đơn hàng thử nghiệm."
	],
	es: [
		"Total depositado",
		"Transferencia bancaria (prueba)",
		"Imagen de vista previa. No se puede escanear ni usar para pagar.",
		"Crear depósito de prueba",
		"Simular el resultado del pago",
		"Los depósitos fallidos o vencidos no añaden saldo. Consulta el historial de reembolsos de tu cuenta para los pedidos de prueba."
	],
	pt: [
		"Total depositado",
		"Transferência bancária (teste)",
		"Imagem de prévia. Não pode ser lida nem usada para pagamentos.",
		"Criar depósito de teste",
		"Simular resultado do pagamento",
		"Depósitos com falha ou expirados não adicionam saldo. Consulte o histórico de reembolsos da conta para os pedidos de teste."
	],
	fr: [
		"Total des dépôts réussis",
		"Virement bancaire (test)",
		"Visuel d’aperçu. Il ne peut pas être scanné ni utilisé pour payer.",
		"Créer un dépôt de test",
		"Simuler le résultat du paiement",
		"Les dépôts échoués ou expirés ne créditent pas le solde. Consultez l’historique de remboursement de votre compte pour les commandes de test."
	],
	de: [
		"Summe erfolgreicher Einzahlungen",
		"Banküberweisung (Test)",
		"Nur eine Vorschaugrafik. Sie kann weder gescannt noch zum Bezahlen verwendet werden.",
		"Testeinzahlung erstellen",
		"Zahlungsergebnis simulieren",
		"Fehlgeschlagene oder abgelaufene Einzahlungen erhöhen das Guthaben nicht. Erstattungen für Testbestellungen stehen im Erstattungsverlauf des Kontos."
	],
	ar: [
		"إجمالي الإيداعات الناجحة",
		"تحويل مصرفي (اختبار)",
		"صورة للمعاينة فقط. لا يمكن مسحها أو استخدامها للدفع.",
		"إنشاء إيداع اختباري",
		"محاكاة نتيجة الدفع",
		"الإيداعات الفاشلة أو منتهية الصلاحية لا تضيف رصيدًا. راجع سجل المبالغ المستردة في حسابك للطلبات الاختبارية."
	]
};
function getPreviewDepositCopy(locale) {
	const [totalDeposits, bankTransfer, nonpayable, createAttempt, chooseResult, refundInfo] = phrases[locale.toLowerCase()] ?? phrases.th;
	return {
		totalDeposits,
		bankTransfer,
		nonpayable,
		createAttempt,
		chooseResult,
		refundInfo
	};
}
// src/preview/PreviewDeposit.vue?vue&type=script&setup=true&lang.ts
var minimum = 1;
var maximum = 1e5;
var PreviewDeposit_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewDeposit",
	__ssrInlineRender: true,
	props: {
		balance: {},
		spent: {}
	},
	emits: ["credit"],
	setup(__props, { emit: __emit }) {
		const quickAmounts = [
			50,
			100,
			300,
			500,
			1e3
		];
		const outcomes = [
			"success",
			"failed",
			"expired"
		];
		const id = useId();
		const { copy } = usePreviewCopy();
		const { locale, t } = usePreviewPortalCopy();
		const labels = computed(() => getPreviewDepositCopy(locale.value));
		const currency = computed(() => new Intl.NumberFormat(locale.value, {
			style: "currency",
			currency: "THB"
		}));
		const wholeCurrency = computed(() => new Intl.NumberFormat(locale.value, {
			style: "currency",
			currency: "THB",
			maximumFractionDigits: 0,
			minimumFractionDigits: 0
		}));
		const amount = ref(50);
		const method = ref("promptpay");
		const attempts = ref([]);
		const amountError = ref(false);
		const current = computed(() => attempts.value[0]);
		const pending = computed(() => current.value?.status === "pending");
		const totalDeposits = computed(() => attempts.value.reduce((total, attempt) => total + (attempt.status === "success" ? attempt.amount : 0), 0));
		const methods = computed(() => [{
			id: "promptpay",
			label: copy("qrPreview"),
			icon: ScanLine
		}, {
			id: "bank",
			label: labels.value.bankTransfer,
			icon: Landmark
		}]);
		function methodLabel(value) {
			return value === "promptpay" ? copy("qrPreview") : labels.value.bankTransfer;
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "deposit-preview",
				"aria-labelledby": `${unref(id)}-title`
			}, _attrs))} data-v-d11a2e8c><header class="deposit-overview" data-v-d11a2e8c><div class="deposit-heading" data-v-d11a2e8c>`);
			_push(ssrRenderComponent(unref(Wallet), {
				size: 22,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<div data-v-d11a2e8c><h2${ssrRenderAttr("id", `${unref(id)}-title`)} data-v-d11a2e8c>${ssrInterpolate(unref(copy)("testWallet"))}</h2><p data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.testOnly"))}</p></div></div><dl class="deposit-totals" data-v-d11a2e8c><div data-v-d11a2e8c><dt data-v-d11a2e8c>${ssrInterpolate(unref(t)("adminCenter.field.balance"))}</dt><dd data-v-d11a2e8c>${ssrInterpolate(currency.value.format(__props.balance))}</dd></div><div data-v-d11a2e8c><dt data-v-d11a2e8c>${ssrInterpolate(labels.value.totalDeposits)}</dt><dd data-v-d11a2e8c>${ssrInterpolate(currency.value.format(totalDeposits.value))}</dd></div>`);
			if (__props.spent !== void 0) _push(`<div data-v-d11a2e8c><dt data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.spent"))}</dt><dd data-v-d11a2e8c>${ssrInterpolate(currency.value.format(__props.spent))}</dd></div>`);
			else _push(`<!---->`);
			_push(`</dl></header><div class="deposit-layout" data-v-d11a2e8c><form class="preview-card deposit-form" novalidate data-v-d11a2e8c><h3 data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.deposit"))}</h3><fieldset${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} data-v-d11a2e8c><label${ssrRenderAttr("for", `${unref(id)}-amount`)} data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.amount"))}</label><div class="deposit-quick" data-v-d11a2e8c><!--[-->`);
			ssrRenderList(quickAmounts, (value) => {
				_push(`<button type="button"${ssrRenderAttr("aria-pressed", Number(amount.value) === value)} data-v-d11a2e8c>${ssrInterpolate(wholeCurrency.value.format(value))}</button>`);
			});
			_push(`<!--]--></div><input${ssrRenderAttr("id", `${unref(id)}-amount`)}${ssrRenderAttr("value", amount.value)} type="number" inputmode="numeric"${ssrRenderAttr("min", minimum)}${ssrRenderAttr("max", maximum)} step="1" required${ssrRenderAttr("aria-invalid", amountError.value)}${ssrRenderAttr("aria-describedby", amountError.value ? `${unref(id)}-amount-limit ${unref(id)}-amount-error` : `${unref(id)}-amount-limit`)} data-v-d11a2e8c><small${ssrRenderAttr("id", `${unref(id)}-amount-limit`)} data-v-d11a2e8c>${ssrInterpolate(wholeCurrency.value.format(minimum))} – ${ssrInterpolate(wholeCurrency.value.format(maximum))}</small>`);
			if (amountError.value) _push(`<p${ssrRenderAttr("id", `${unref(id)}-amount-error`)} class="deposit-error" role="alert" data-v-d11a2e8c>${ssrInterpolate(unref(t)("validation.invalid"))}</p>`);
			else _push(`<!---->`);
			_push(`</fieldset><fieldset${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} data-v-d11a2e8c><legend data-v-d11a2e8c>${ssrInterpolate(unref(t)("walletDeposits.004"))}</legend><div class="deposit-methods" data-v-d11a2e8c><!--[-->`);
			ssrRenderList(methods.value, (item) => {
				_push(`<label class="deposit-method" data-v-d11a2e8c><input${ssrIncludeBooleanAttr(ssrLooseEqual(method.value, item.id)) ? " checked" : ""} type="radio"${ssrRenderAttr("name", `${unref(id)}-method`)}${ssrRenderAttr("value", item.id)} data-v-d11a2e8c>`);
				ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item.icon), {
					size: 18,
					"aria-hidden": "true"
				}, null), _parent);
				_push(` ${ssrInterpolate(item.label)}</label>`);
			});
			_push(`<!--]--></div></fieldset><button class="deposit-primary" type="submit"${ssrIncludeBooleanAttr(pending.value) ? " disabled" : ""} data-v-d11a2e8c>${ssrInterpolate(labels.value.createAttempt)}</button></form><section class="preview-card deposit-result"${ssrRenderAttr("aria-labelledby", `${unref(id)}-status`)} data-v-d11a2e8c><h3${ssrRenderAttr("id", `${unref(id)}-status`)} data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.status"))}</h3>`);
			if ((current.value?.method ?? method.value) === "promptpay") {
				_push(`<figure class="deposit-figure" data-v-d11a2e8c><div class="deposit-graphic" aria-hidden="true" data-v-d11a2e8c>`);
				_push(ssrRenderComponent(unref(ScanLine), { size: 42 }, null, _parent));
				_push(`<strong data-v-d11a2e8c>TEST</strong></div><figcaption data-v-d11a2e8c>${ssrInterpolate(labels.value.nonpayable)}</figcaption></figure>`);
			} else _push(`<!---->`);
			if (current.value) {
				_push(`<!--[--><div class="deposit-status" role="status" aria-live="polite" data-v-d11a2e8c><span class="deposit-state"${ssrRenderAttr("data-state", current.value.status)} data-v-d11a2e8c>${ssrInterpolate(unref(t)(`customer.${current.value.status}`))}</span><strong data-v-d11a2e8c>${ssrInterpolate(currency.value.format(current.value.amount))}</strong></div><p class="deposit-reference" data-v-d11a2e8c><bdi data-v-d11a2e8c>${ssrInterpolate(current.value.id)}</bdi> · ${ssrInterpolate(methodLabel(current.value.method))}</p>`);
				if (pending.value) {
					_push(`<fieldset data-v-d11a2e8c><legend data-v-d11a2e8c>${ssrInterpolate(labels.value.chooseResult)}</legend><div class="deposit-quick" data-v-d11a2e8c><!--[-->`);
					ssrRenderList(outcomes, (outcome) => {
						_push(`<button type="button" data-v-d11a2e8c>${ssrInterpolate(unref(t)(`customer.${outcome}`))}</button>`);
					});
					_push(`<!--]--></div></fieldset>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<p class="deposit-empty" data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
			_push(`</section></div><section class="preview-card deposit-history"${ssrRenderAttr("aria-labelledby", `${unref(id)}-history`)} data-v-d11a2e8c><h3${ssrRenderAttr("id", `${unref(id)}-history`)} data-v-d11a2e8c>`);
			_push(ssrRenderComponent(unref(History), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(t)("customer.activity"))}</h3>`);
			if (attempts.value.length) {
				_push(`<ul data-v-d11a2e8c><!--[-->`);
				ssrRenderList(attempts.value, (attempt) => {
					_push(`<li data-v-d11a2e8c><div data-v-d11a2e8c><strong dir="ltr" data-v-d11a2e8c>${ssrInterpolate(attempt.id)}</strong><small data-v-d11a2e8c>${ssrInterpolate(methodLabel(attempt.method))}</small></div><span data-v-d11a2e8c>${ssrInterpolate(currency.value.format(attempt.amount))}</span><span class="deposit-state"${ssrRenderAttr("data-state", attempt.status)} data-v-d11a2e8c>${ssrInterpolate(unref(t)(`customer.${attempt.status}`))}</span></li>`);
				});
				_push(`<!--]--></ul>`);
			} else _push(`<p class="deposit-empty" data-v-d11a2e8c>${ssrInterpolate(unref(t)("customer.empty"))}</p>`);
			_push(`<details data-v-d11a2e8c><summary data-v-d11a2e8c>`);
			_push(ssrRenderComponent(unref(ShieldCheck), {
				size: 16,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` ${ssrInterpolate(unref(t)("customer.refunds"))}</summary><p data-v-d11a2e8c>${ssrInterpolate(labels.value.refundInfo)}</p></details></section></section>`);
		};
	}
});
// src/preview/PreviewDeposit.vue
var _sfc_setup$1 = PreviewDeposit_vue_vue_type_script_setup_true_lang_default.setup;
PreviewDeposit_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewDeposit.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var PreviewDeposit_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewDeposit_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-d11a2e8c"]]);
// src/preview/PreviewCustomer.vue?vue&type=script&setup=true&lang.ts
var PreviewCustomer_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewCustomer",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const customerSection = customerSections[0];
		const defaultPage = customerSection.pages[0];
		const route = useRoute();
		useRouter();
		const { copy, pageLabel, sectionLabel } = usePreviewCopy();
		const { portalCopy, t } = usePreviewPortalCopy();
		const notice = ref("");
		const filter = ref("");
		const orderStatus = ref("");
		const expanded = ref("");
		const editedDisplayName = ref(null);
		const displayName = computed({
			get: () => editedDisplayName.value ?? portalCopy("samplePlayer"),
			set: (value) => {
				editedDisplayName.value = value;
			}
		});
		const emailUpdates = ref(true);
		const securityAlerts = ref(true);
		const balance = ref(customerSample.balance);
		const payment = ref("credit");
		const checkoutComplete = ref(false);
		const cartQuantity = ref(1);
		const cartTotal = computed(() => cartQuantity.value * customerSample.cartPrice);
		const checkoutOrders = ref([]);
		const testWalletSpent = ref(0);
		const canCheckout = computed(() => !checkoutComplete.value && cartQuantity.value > 0 && (payment.value !== "credit" || balance.value >= cartTotal.value));
		const credits = ref([]);
		const refunds = ref([]);
		const checkedIn = ref(false);
		const activityPoints = computed(() => 120 + (checkedIn.value ? 20 : 0));
		const recoveryStep = ref("request");
		const favorites = ref([...customerSample.favorites]);
		const followed = ref([]);
		const notifications = ref(customerSample.notifications.map((item) => ({ ...item })));
		const notificationFilter = ref("all");
		const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length);
		const visibleNotifications = computed(() => notifications.value.filter((item) => notificationFilter.value === "all" || (notificationFilter.value === "read" ? item.read : !item.read)));
		const ticketDialog = ref();
		const ticketText = ref("");
		const replyText = ref("");
		const replies = ref({});
		const ticketTopic = ref("payment");
		const tickets = ref(customerSample.tickets.map((item) => ({ ...item })));
		const activePage = computed(() => customerSection.pages.find((item) => item.id === props.page) ?? defaultPage);
		const formattedMoney = computed(() => new Intl.NumberFormat(String(route.params.locale || "th"), {
			style: "currency",
			currency: "THB"
		}));
		const localeChoice = computed(() => String(route.params.locale || "th"));
		const sampleSignedOut = computed(() => props.page === "entry" && route.query.signedOut === "1" ? myAccountCopy(localeChoice.value).sampleLogout : "");
		const formattedDate = computed(() => new Intl.DateTimeFormat(localeChoice.value, {
			dateStyle: "medium",
			timeZone: "Asia/Bangkok"
		}));
		const number = computed(() => new Intl.NumberFormat(localeChoice.value));
		const routeIcons = {
			entry: LockKeyhole,
			register: UserRound,
			recovery: ShieldCheck,
			dashboard: UserRound,
			profile: UserRound,
			security: ShieldCheck,
			preferences: Settings,
			wallet: Wallet,
			deposit: Wallet,
			cart: ShoppingCart,
			checkout: CreditCard,
			orders: PackageCheck,
			tracking: Clock3,
			history: Receipt,
			favorites: Heart,
			recent: Clock3,
			membership: Gift,
			loyalty: Gift,
			coupons: Gift,
			referral: Gift,
			notifications: Bell,
			support: LifeBuoy,
			privacy: LockKeyhole
		};
		const activeIcon = computed(() => routeIcons[activePage.value.id] ?? UserRound);
		const allOrders = computed(() => [...checkoutOrders.value, ...customerSample.orders]);
		const orders = computed(() => allOrders.value.filter((order) => {
			const item = sampleOrderLabel(order.id);
			const status = order.status === "สำเร็จ" ? copy("completed") : t("customer.processing");
			return [
				order.id,
				item,
				status
			].join(" ").toLocaleLowerCase(localeChoice.value).includes(filter.value.trim().toLocaleLowerCase(localeChoice.value)) && (!orderStatus.value || order.status === orderStatus.value);
		}));
		watch(() => props.page, (page, previous) => {
			if (!(page === "dashboard" && ["entry", "register"].includes(previous))) notice.value = "";
			expanded.value = "";
			replyText.value = "";
			if (page === "recovery") recoveryStep.value = "request";
			orderStatus.value = "";
			filter.value = "";
			if (ticketDialog.value?.open) ticketDialog.value.close();
		});
		watch(localeChoice, () => {
			notice.value = "";
		});
		function simulate(message) {
			notice.value = message;
		}
		const sampleOrderLabel = (id) => (id === "SO-DEMO-2048" || id.startsWith("SO-TEST-") ? copy("package") : t("customer.shop")) + " · " + copy("sample");
		const supportTopics = {
			payment: {
				label: "customer.payments",
				answer: "answerPayment"
			},
			order: {
				label: "customer.timeline",
				answer: "answerOrder"
			},
			refund: {
				label: "customer.refunds",
				answer: "answerRefund"
			},
			security: {
				label: "customer.security",
				answer: "answerSecurity"
			}
		};
		function topicTitle(id) {
			return t(supportTopics[id].label);
		}
		function addSampleCredit(amount) {
			balance.value += amount;
			credits.value.unshift(amount);
			simulate(portalCopy("creditAdded", { amount: localeChoice.value === "th" ? amount + " บาท" : formattedMoney.value.format(amount) }));
		}
		const thaiHeadings = {
			"entry": "ยินดีต้อนรับกลับ",
			"register": "สร้างบัญชีตัวอย่าง",
			"recovery": "กู้คืนการเข้าถึงบัญชี",
			"dashboard": "ภาพรวมบัญชี",
			"profile": "โปรไฟล์ลูกค้า",
			"security": "ความปลอดภัยและเซสชัน",
			"preferences": "การตั้งค่าและภาษา",
			"wallet": "กระเป๋าเครดิต",
			"deposit": "เติมเครดิต TEST",
			"cart": "ตะกร้า",
			"checkout": "ตรวจสอบการชำระเงิน",
			"orders": "คำสั่งซื้อของฉัน",
			"tracking": "ติดตามรายการ",
			"history": "ประวัติการชำระเงินและคืนเงิน",
			"favorites": "รายการโปรด",
			"recent": "ดูล่าสุด",
			"membership": "สมาชิกและระดับ VIP",
			"loyalty": "แต้มสะสม",
			"coupons": "คูปองของฉัน",
			"referral": "ชวนเพื่อน",
			"notifications": "การแจ้งเตือน",
			"support": "ศูนย์ช่วยเหลือ",
			"privacy": "ข้อมูลและความเป็นส่วนตัว"
		};
		const heading = computed(() => pageLabel("customer", activePage.value.id, thaiHeadings[activePage.value.id] ?? activePage.value.label));
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({ class: "customer-preview" }, _attrs))} data-v-63f1fc54><header class="customer-preview__hero" data-v-63f1fc54><span class="customer-preview__hero-icon" data-v-63f1fc54>`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(activeIcon.value), {
				size: 24,
				"aria-hidden": "true"
			}, null), _parent);
			_push(`</span><div class="customer-preview__heading" data-v-63f1fc54><p class="customer-preview__eyebrow" data-v-63f1fc54>${ssrInterpolate(unref(sectionLabel)("customer", "บัญชีลูกค้า"))}</p><h1 data-v-63f1fc54>${ssrInterpolate(heading.value)}</h1></div><span class="customer-preview__test" data-v-63f1fc54>${ssrInterpolate(unref(copy)("sample"))}</span></header>`);
			if (sampleSignedOut.value) {
				_push(`<div class="customer-preview__notice" data-v-63f1fc54><p role="status" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Check), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(sampleSignedOut.value)}</p></div>`);
			} else if (notice.value) {
				_push(`<div class="customer-preview__notice" data-v-63f1fc54><p role="status" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Check), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(notice.value)}</p><button type="button"${ssrRenderAttr("aria-label", unref(copy)("close"))} data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(X), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></div>`);
			} else _push(`<!---->`);
			_push(`<section style="${ssrRenderStyle(__props.page === "deposit" ? null : { display: "none" })}" data-v-63f1fc54>`);
			_push(ssrRenderComponent(PreviewDeposit_default, {
				balance: balance.value,
				spent: testWalletSpent.value,
				onCredit: addSampleCredit
			}, null, _parent));
			_push(`<div class="preview-actions" data-v-63f1fc54>`);
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/wallet" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`${ssrInterpolate(unref(pageLabel)("customer", "wallet", "กระเป๋า TEST"))}`);
					else return [createTextVNode(toDisplayString(unref(pageLabel)("customer", "wallet", "กระเป๋า TEST")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</div></section>`);
			if ([
				"entry",
				"register",
				"recovery"
			].includes(__props.page)) {
				_push(`<section class="preview-grid customer-preview__form-layout" data-v-63f1fc54><article class="preview-card customer-preview__auth" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(__props.page === "entry" ? unref(copy)("login") : __props.page === "register" ? unref(copy)("register") : unref(pageLabel)("customer", "recovery", "กู้คืนบัญชี"))}</h2><p data-v-63f1fc54>${ssrInterpolate(__props.page === "recovery" ? unref(portalCopy)("recoveryPreview") : unref(portalCopy)("sampleMemory"))}</p>`);
				if (__props.page === "recovery" && recoveryStep.value === "done") {
					_push(`<div class="preview-actions" data-v-63f1fc54>`);
					_push(ssrRenderComponent(LocaleLink_default, {
						class: "primary",
						to: "/preview/customer/entry"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("backToLogin"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("backToLogin")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else {
					_push(`<form class="preview-fields" data-v-63f1fc54><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("email"))}<input${ssrRenderAttr("value", unref(customerSample).email)} readonly autocomplete="off" data-v-63f1fc54></label>`);
					if (__props.page !== "recovery") _push(`<label data-v-63f1fc54>${ssrInterpolate(unref(copy)("password"))}<input type="password" value="sample-only" readonly autocomplete="off" data-v-63f1fc54></label>`);
					else if (recoveryStep.value === "reset") _push(`<label data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.newPassword"))} · ${ssrInterpolate(unref(copy)("sample"))}<input type="password" value="SocialOne-PREVIEW" readonly autocomplete="off" data-v-63f1fc54></label>`);
					else _push(`<!---->`);
					_push(`<div class="preview-actions" data-v-63f1fc54><button class="primary" type="submit" data-v-63f1fc54>${ssrInterpolate(__props.page === "entry" ? unref(portalCopy)("openAccount") : __props.page === "register" ? unref(portalCopy)("registerAccount") : recoveryStep.value === "reset" ? unref(copy)("save") : unref(portalCopy)("recoverySteps"))}</button>`);
					if (__props.page === "entry") _push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/register" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("register"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("register")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (__props.page === "entry") _push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/recovery" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(pageLabel)("customer", "recovery", "ลืมรหัสผ่าน"))}`);
							else return [createTextVNode(toDisplayString(unref(pageLabel)("customer", "recovery", "ลืมรหัสผ่าน")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</div></form>`);
				}
				_push(`</article><article class="preview-card customer-preview__aside" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(pageLabel)("customer", "security", "ช่วยให้บัญชีปลอดภัย"))}</h2><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.securityInfo"))}</p>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/customer/security"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(t)("customer.security"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(t)("customer.security")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article></section>`);
			} else if (__props.page === "dashboard") {
				_push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card customer-preview__wallet" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Wallet), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("portal.010"))} <bdi data-v-63f1fc54>${ssrInterpolate(displayName.value)}</bdi></h2><div class="customer-preview__metric" dir="ltr" data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(balance.value))} <small data-v-63f1fc54>TEST</small></div>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/customer/wallet"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(localeChoice.value === "th" ? "ดูกระเป๋าเครดิต" : unref(t)("customer.wallet"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(localeChoice.value === "th" ? "ดูกระเป๋าเครดิต" : unref(t)("customer.wallet")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article><article class="preview-card" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(PackageCheck), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.timeline"))}</h2><div class="customer-preview__metric" data-v-63f1fc54>1</div><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.processing"))}</p>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/customer/tracking"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(t)("customer.timeline"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(t)("customer.timeline")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article><article class="preview-card" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Gift), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("vip"))}</h2><div class="customer-preview__metric" data-v-63f1fc54>${ssrInterpolate(number.value.format(activityPoints.value))} <small data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("points"))}</small></div><p data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("starter"))} · ${ssrInterpolate(number.value.format(1))} ${ssrInterpolate(unref(t)("ui.coupon"))}</p><div class="preview-actions" data-v-63f1fc54>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/membership" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.membership"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.membership")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/loyalty" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("loyalty"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("loyalty")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></article><article class="preview-card customer-preview__span" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("orders"))}</h2><ul class="customer-preview__activity" data-v-63f1fc54><!--[-->`);
				ssrRenderList(allOrders.value.slice(0, 4), (order) => {
					_push(`<li data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(Receipt), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span data-v-63f1fc54><strong data-v-63f1fc54>${ssrInterpolate(sampleOrderLabel(order.id))}</strong><small data-v-63f1fc54>${ssrInterpolate(order.id)} · ${ssrInterpolate(order.status === "สำเร็จ" ? unref(copy)("completed") : unref(t)("customer.processing"))}</small></span><strong data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(order.amount))}</strong></li>`);
				});
				_push(`<!--]--></ul>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/customer/orders"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(copy)("viewAll"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(copy)("viewAll")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article></section>`);
			} else if (__props.page === "profile") _push(`<section class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.profile"))} · ${ssrInterpolate(unref(copy)("sample"))}</h2><form class="preview-fields" data-v-63f1fc54><label data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.name"))}<input${ssrRenderAttr("value", displayName.value)} autocomplete="off" data-v-63f1fc54></label><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("email"))} · ${ssrInterpolate(unref(copy)("sample"))}<input${ssrRenderAttr("value", unref(customerSample).email)} readonly aria-describedby="profile-note" data-v-63f1fc54></label><button type="submit" data-v-63f1fc54>${ssrInterpolate(unref(copy)("save"))}</button></form><p id="profile-note" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("sampleMemory"))}</p></section>`);
			else if (__props.page === "security") _push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.sessions"))}</h2><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.sessionCurrent"))} · ${ssrInterpolate(unref(copy)("sample"))}</p><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.revokeOthers"))}</button></article><article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("account.004"))}</h2><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.securityInfo"))}</p><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.changePassword"))}</button><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrRenderDynamicModel("checkbox", securityAlerts.value, void 0)} type="checkbox" data-v-63f1fc54> ${ssrInterpolate(unref(portalCopy)("loginAlert"))}</label></article></section>`);
			else if (__props.page === "preferences") {
				_push(`<section class="preview-card customer-preview__settings" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.preferences"))}</h2><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("chooseLanguage"))}<select${ssrRenderAttr("value", localeChoice.value)} data-v-63f1fc54><!--[-->`);
				ssrRenderList(unref(locales), (item) => {
					_push(`<option${ssrRenderAttr("lang", item.htmlLang)}${ssrRenderAttr("value", item.code)} data-v-63f1fc54>${ssrInterpolate(item.nativeName)}</option>`);
				});
				_push(`<!--]--></select></label><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrRenderDynamicModel("checkbox", emailUpdates.value, void 0)} type="checkbox" data-v-63f1fc54> ${ssrInterpolate(unref(portalCopy)("emailOffers"))}</label><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrRenderDynamicModel("checkbox", securityAlerts.value, void 0)} type="checkbox" data-v-63f1fc54> ${ssrInterpolate(unref(t)("notifications.preferences.security"))}</label><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(copy)("save"))}</button></section>`);
			} else if (__props.page === "wallet") {
				_push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card customer-preview__wallet" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Wallet), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("testWallet"))}</h2><div class="customer-preview__metric" dir="ltr" data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(balance.value))} <small data-v-63f1fc54>TEST</small></div><div class="preview-actions" data-v-63f1fc54>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "primary",
					to: "/preview/customer/deposit"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(pageLabel)("customer", "deposit", "เติมเครดิต TEST"))}`);
						else return [createTextVNode(toDisplayString(unref(pageLabel)("customer", "deposit", "เติมเครดิต TEST")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></article><article class="preview-card" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Receipt), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.activity"))}</h2><ul class="customer-preview__activity" data-v-63f1fc54><!--[-->`);
				ssrRenderList(credits.value, (amount, index) => {
					_push(`<li data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(Plus), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.confirmDeposit"))}</span><strong data-v-63f1fc54>+${ssrInterpolate(formattedMoney.value.format(amount))}</strong></li>`);
				});
				_push(`<!--]--><li data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(CreditCard), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("startingBalance"))}</span><strong data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(unref(customerSample).balance))}</strong></li></ul>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/customer/history"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(localeChoice.value === "th" ? "ดูประวัติเครดิต" : unref(t)("portal.035"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(localeChoice.value === "th" ? "ดูประวัติเครดิต" : unref(t)("portal.035")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article></section>`);
			} else if (__props.page === "cart" || __props.page === "checkout") {
				_push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(PackageCheck), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("orderSummary"))}</h2>`);
				if (cartQuantity.value) _push(`<ul class="customer-preview__activity" data-v-63f1fc54><li data-v-63f1fc54><span data-v-63f1fc54>${ssrInterpolate(unref(copy)("package"))} · ${ssrInterpolate(unref(copy)("sample"))} × ${ssrInterpolate(number.value.format(cartQuantity.value))}</span><strong data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(unref(customerSample).cartPrice))}</strong></li><li data-v-63f1fc54><strong data-v-63f1fc54>${ssrInterpolate(unref(copy)("total"))}</strong><strong data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(cartTotal.value))} TEST</strong></li></ul>`);
				else _push(`<p role="status" data-v-63f1fc54>${ssrInterpolate(checkoutComplete.value && __props.page === "checkout" ? checkoutOrders.value[0]?.id : unref(copy)("empty"))}</p>`);
				if (__props.page === "cart") {
					_push(`<div class="preview-actions" data-v-63f1fc54>`);
					if (cartQuantity.value) {
						_push(`<label class="preview-fields" data-v-63f1fc54>${ssrInterpolate(unref(copy)("quantity"))} <select${ssrRenderAttr("value", cartQuantity.value)} data-v-63f1fc54><!--[-->`);
						ssrRenderList(5, (count) => {
							_push(`<option${ssrRenderAttr("value", count)} data-v-63f1fc54>${ssrInterpolate(number.value.format(count))}</option>`);
						});
						_push(`<!--]--></select></label>`);
					} else _push(`<!---->`);
					if (cartQuantity.value) _push(`<button type="button" class="secondary" data-v-63f1fc54>${ssrInterpolate(unref(t)("ui.remove"))}</button>`);
					else _push(`<button type="button" class="secondary" data-v-63f1fc54>${ssrInterpolate(unref(t)("ui.addToCart"))} · ${ssrInterpolate(unref(copy)("sample"))}</button>`);
					if (cartQuantity.value) _push(ssrRenderComponent(LocaleLink_default, {
						class: "primary",
						to: "/preview/customer/checkout"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(pageLabel)("customer", "checkout", "ชำระเงิน"))}`);
							else return [createTextVNode(toDisplayString(unref(pageLabel)("customer", "checkout", "ชำระเงิน")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</div>`);
				} else if (checkoutComplete.value) _push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/orders" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("orders"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("orders")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/cart" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("ui.cart"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("ui.cart")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</article>`);
				if (__props.page === "checkout" && cartQuantity.value) {
					_push(`<form class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("payment"))}</h2><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrIncludeBooleanAttr(ssrLooseEqual(payment.value, "credit")) ? " checked" : ""} type="radio" name="preview-customer-payment" value="credit" data-v-63f1fc54> ${ssrInterpolate(unref(copy)("testWallet"))} ${ssrInterpolate(formattedMoney.value.format(balance.value))}</label><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrIncludeBooleanAttr(ssrLooseEqual(payment.value, "qr")) ? " checked" : ""} type="radio" name="preview-customer-payment" value="qr" data-v-63f1fc54> ${ssrInterpolate(unref(copy)("qrPreview"))}</label><div class="preview-actions" data-v-63f1fc54><button type="submit"${ssrIncludeBooleanAttr(!canCheckout.value) ? " disabled" : ""} data-v-63f1fc54>${ssrInterpolate(unref(copy)("confirm"))}</button>`);
					if (!canCheckout.value) _push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/deposit" }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(pageLabel)("customer", "deposit", "เติมเครดิต TEST"))}`);
							else return [createTextVNode(toDisplayString(unref(pageLabel)("customer", "deposit", "เติมเครดิต TEST")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					_push(`</div></form>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else if ([
				"orders",
				"tracking",
				"history"
			].includes(__props.page)) {
				_push(`<section class="preview-card" data-v-63f1fc54><div class="customer-preview__table-head" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("orders"))}</h2><span data-v-63f1fc54>${ssrInterpolate(number.value.format(orders.value.length))} ${ssrInterpolate(unref(t)("adminCenter.itemCount"))}</span></div><div class="preview-fields customer-preview__filters" data-v-63f1fc54><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("search"))}<input${ssrRenderAttr("value", filter.value)}${ssrRenderAttr("placeholder", unref(t)("customer.search"))} type="search" data-v-63f1fc54></label><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("status"))}<select data-v-63f1fc54><option value="" data-v-63f1fc54${ssrIncludeBooleanAttr(Array.isArray(orderStatus.value) ? ssrLooseContain(orderStatus.value, "") : ssrLooseEqual(orderStatus.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><option value="กำลังดำเนินการ" data-v-63f1fc54${ssrIncludeBooleanAttr(Array.isArray(orderStatus.value) ? ssrLooseContain(orderStatus.value, "กำลังดำเนินการ") : ssrLooseEqual(orderStatus.value, "กำลังดำเนินการ")) ? " selected" : ""}>${ssrInterpolate(unref(t)("customer.processing"))}</option><option value="สำเร็จ" data-v-63f1fc54${ssrIncludeBooleanAttr(Array.isArray(orderStatus.value) ? ssrLooseContain(orderStatus.value, "สำเร็จ") : ssrLooseEqual(orderStatus.value, "สำเร็จ")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("completed"))}</option></select></label></div><div class="preview-table-wrap" role="region" tabindex="0"${ssrRenderAttr("aria-label", unref(copy)("orders"))} data-v-63f1fc54><table data-v-63f1fc54><thead data-v-63f1fc54><tr data-v-63f1fc54><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.orderNumber"))}</th><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(copy)("order"))}</th><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(t)("adminCenter.field.updated"))}</th><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(copy)("status"))}</th><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(copy)("amount"))}</th><th scope="col" data-v-63f1fc54>${ssrInterpolate(unref(copy)("details"))}</th></tr></thead><tbody data-v-63f1fc54><!--[-->`);
				ssrRenderList(orders.value, (order) => {
					_push(`<!--[--><tr data-v-63f1fc54><th scope="row" data-v-63f1fc54>${ssrInterpolate(order.id)}</th><td data-v-63f1fc54>${ssrInterpolate(sampleOrderLabel(order.id))}</td><td data-v-63f1fc54>${ssrInterpolate(formattedDate.value.format(new Date(order.date)))}</td><td data-v-63f1fc54><span class="customer-preview__status" data-v-63f1fc54>${ssrInterpolate(order.status === "สำเร็จ" ? unref(copy)("completed") : unref(t)("customer.processing"))}</span></td><td data-v-63f1fc54>${ssrInterpolate(formattedMoney.value.format(order.amount))} TEST</td><td data-v-63f1fc54><button type="button" class="text-button"${ssrRenderAttr("aria-expanded", expanded.value === order.id)} data-v-63f1fc54>${ssrInterpolate(expanded.value === order.id ? unref(copy)("close") : unref(copy)("details"))}</button></td></tr>`);
					if (expanded.value === order.id) _push(`<tr data-v-63f1fc54><td colspan="6" data-v-63f1fc54><p data-v-63f1fc54>${ssrInterpolate(order.status === "สำเร็จ" ? unref(t)("customer.delivered") : unref(t)("customer.processing"))}</p><button type="button"${ssrIncludeBooleanAttr(refunds.value.includes(order.id)) ? " disabled" : ""} data-v-63f1fc54>${ssrInterpolate(refunds.value.includes(order.id) ? unref(t)("customer.refundRequested") : unref(t)("customer.requestRefund"))}</button></td></tr>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				});
				_push(`<!--]-->`);
				if (orders.value.length === 0) _push(`<tr data-v-63f1fc54><td colspan="6" data-v-63f1fc54>${ssrInterpolate(unref(copy)("noResults"))}</td></tr>`);
				else _push(`<!---->`);
				_push(`</tbody></table></div>`);
				if (__props.page === "tracking") {
					_push(`<ol class="customer-preview__steps"${ssrRenderAttr("aria-label", unref(t)("customer.timeline"))} data-v-63f1fc54><li data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(Check), {
						size: 16,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(t)("customer.posted"))}</li><li data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(Clock3), {
						size: 16,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(t)("customer.processing"))}</li><li data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(PackageCheck), {
						size: 16,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(t)("customer.delivered"))}</li></ol>`);
				} else _push(`<!---->`);
				if (__props.page === "history") _push(`<p data-v-63f1fc54>${ssrInterpolate(refunds.value.length ? unref(t)("customer.refundRequested") + " · " + number.value.format(refunds.value.length) : unref(copy)("empty"))}</p>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (["favorites", "recent"].includes(__props.page)) {
				_push(`<section class="preview-grid" data-v-63f1fc54><!--[-->`);
				ssrRenderList(__props.page === "favorites" ? favorites.value : unref(customerSample).recent, (item) => {
					_push(`<article class="preview-card" data-v-63f1fc54>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(__props.page === "favorites" ? unref(Heart) : unref(Clock3)), {
						size: 20,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`<h2 data-v-63f1fc54>${ssrInterpolate(item.title)}</h2><p data-v-63f1fc54>${ssrInterpolate(item.description)}</p><div class="preview-actions" data-v-63f1fc54>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: item.to }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("details"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("details")), 1)];
						}),
						_: 2
					}, _parent));
					if (__props.page === "favorites") _push(`<button type="button" class="secondary"${ssrRenderAttr("aria-pressed", followed.value.includes(item.id))} data-v-63f1fc54>${ssrInterpolate(followed.value.includes(item.id) ? unref(t)("customer.unfollow") : unref(t)("customer.follow"))}</button>`);
					else _push(`<!---->`);
					if (__props.page === "favorites") _push(`<button type="button" class="text-button" data-v-63f1fc54>${ssrInterpolate(unref(t)("ui.remove"))}</button>`);
					else _push(`<!---->`);
					_push(`</div></article>`);
				});
				_push(`<!--]-->`);
				if (__props.page === "favorites" && !favorites.value.length) _push(`<p class="preview-card" data-v-63f1fc54>${ssrInterpolate(unref(copy)("empty"))}</p>`);
				else _push(`<!---->`);
				if (__props.page === "favorites") {
					_push(`<div class="preview-card preview-actions" data-v-63f1fc54>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/preview/games/catalog",
						query: { view: "favorites" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("games"))} · ${ssrInterpolate(unref(copy)("favorites"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("games")) + " · " + toDisplayString(unref(copy)("favorites")), 1)];
						}),
						_: 1
					}, _parent));
					_push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/preview/social/catalog",
						query: { view: "favorites" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(sectionLabel)("social", "โซเชียล"))} · ${ssrInterpolate(unref(copy)("favorites"))}`);
							else return [createTextVNode(toDisplayString(unref(sectionLabel)("social", "โซเชียล")) + " · " + toDisplayString(unref(copy)("favorites")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else if ([
				"membership",
				"loyalty",
				"coupons",
				"referral"
			].includes(__props.page)) {
				_push(`<section class="preview-grid" data-v-63f1fc54>`);
				if (__props.page === "membership") _push(`<article class="preview-card customer-preview__tier" data-v-63f1fc54><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.membership"))}</p><h2 data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("starter"))}</h2><div class="customer-preview__progress" data-v-63f1fc54><span data-v-63f1fc54></span></div><p data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("nextTier", { count: number.value.format(380) }))}</p><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("benefits"))}</button></article>`);
				else if (__props.page === "loyalty") _push(`<article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("loyalty"))}</h2><div class="customer-preview__metric" data-v-63f1fc54>${ssrInterpolate(number.value.format(activityPoints.value))} <small data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("points"))} · ${ssrInterpolate(unref(copy)("sample"))}</small></div><p aria-live="polite" data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.activityPoints", {
					points: number.value.format(activityPoints.value),
					days: number.value.format(checkedIn.value ? 1 : 0)
				}))}</p><button type="button"${ssrIncludeBooleanAttr(checkedIn.value) ? " disabled" : ""} data-v-63f1fc54>${ssrInterpolate(unref(t)(checkedIn.value ? "customer.checkedIn" : "customer.checkin"))}</button></article>`);
				else if (__props.page === "coupons") _push(`<article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>WELCOME-DEMO</h2><p data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("sampleDiscount", {
					amount: formattedMoney.value.format(20),
					minimum: formattedMoney.value.format(200)
				}))}</p><span class="customer-preview__status" data-v-63f1fc54>${ssrInterpolate(unref(copy)("sample"))}</span><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("copyCode"))}</button></article>`);
				else _push(`<article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("account.016"))}</h2><div class="customer-preview__metric" data-v-63f1fc54>PLAY-DEMO</div><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.referred", { count: number.value.format(2) }))} · ${ssrInterpolate(formattedMoney.value.format(0))} TEST</p><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("copyCode"))}</button></article>`);
				_push(`<article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("details"))}</h2><p data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.pointsPolicy"))}</p>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/dashboard" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("overview"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("overview")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</article></section>`);
			} else if (__props.page === "notifications") {
				_push(`<section class="preview-card" data-v-63f1fc54><div class="customer-preview__table-head" data-v-63f1fc54><div data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("notices"))}</h2><p aria-live="polite" data-v-63f1fc54>${ssrInterpolate(unref(t)("notifications.unread", { count: number.value.format(unreadCount.value) }))}</p></div><button type="button" class="secondary"${ssrIncludeBooleanAttr(unreadCount.value === 0) ? " disabled" : ""} data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.readAll"))}</button></div><div class="customer-preview__tabs" data-v-63f1fc54><button type="button"${ssrRenderAttr("aria-pressed", notificationFilter.value === "all")} data-v-63f1fc54>${ssrInterpolate(unref(copy)("all"))}</button><button type="button"${ssrRenderAttr("aria-pressed", notificationFilter.value === "unread")} data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.unread"))}</button><button type="button"${ssrRenderAttr("aria-pressed", notificationFilter.value === "read")} data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("read"))}</button></div><!--[-->`);
				ssrRenderList(visibleNotifications.value, (item) => {
					_push(`<article class="customer-preview__message" data-v-63f1fc54>`);
					_push(ssrRenderComponent(unref(Bell), {
						size: 19,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<div data-v-63f1fc54><h3 lang="th" data-v-63f1fc54>${ssrInterpolate(item.title)}</h3><p data-v-63f1fc54><span lang="th" data-v-63f1fc54>${ssrInterpolate(item.category)}</span>`);
					if (!item.read) _push(`<span class="customer-preview__dot" data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.unread"))}</span>`);
					else _push(`<!---->`);
					_push(`</p>`);
					if (expanded.value === item.id) _push(`<p lang="th" data-v-63f1fc54>${ssrInterpolate(item.detail)}</p>`);
					else _push(`<!---->`);
					_push(`</div><button type="button" class="text-button"${ssrRenderAttr("aria-expanded", expanded.value === item.id)} data-v-63f1fc54>${ssrInterpolate(expanded.value === item.id ? unref(copy)("close") : unref(copy)("details"))}</button></article>`);
				});
				_push(`<!--]-->`);
				if (!visibleNotifications.value.length) _push(`<p data-v-63f1fc54>${ssrInterpolate(unref(copy)("empty"))}</p>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else if (__props.page === "support") {
				_push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card" data-v-63f1fc54><div class="customer-preview__table-head" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.supportThread"))}</h2><button type="button" data-v-63f1fc54>`);
				_push(ssrRenderComponent(unref(Plus), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(` ${ssrInterpolate(unref(t)("customer.createTicket"))}</button></div><!--[-->`);
				ssrRenderList(tickets.value, (ticket) => {
					_push(`<div class="customer-preview__support-item" data-v-63f1fc54><strong data-v-63f1fc54>${ssrInterpolate(topicTitle(ticket.topic))}</strong><small data-v-63f1fc54>${ssrInterpolate(ticket.id)} · ${ssrInterpolate(unref(portalCopy)("waitingReply"))}</small><button type="button" class="text-button"${ssrRenderAttr("aria-expanded", expanded.value === ticket.id)} data-v-63f1fc54>${ssrInterpolate(expanded.value === ticket.id ? unref(copy)("close") : unref(copy)("details"))}</button>`);
					if (expanded.value === ticket.id) {
						_push(`<!--[--><p data-v-63f1fc54>${ssrInterpolate(ticket.detail)}</p>`);
						if (replies.value[ticket.id]?.length) {
							_push(`<ul data-v-63f1fc54><!--[-->`);
							ssrRenderList(replies.value[ticket.id], (message, index) => {
								_push(`<li data-v-63f1fc54>${ssrInterpolate(message)}</li>`);
							});
							_push(`<!--]--></ul>`);
						} else _push(`<!---->`);
						_push(`<form class="preview-fields" data-v-63f1fc54><label data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.reply"))} · ${ssrInterpolate(unref(copy)("sample"))}<textarea rows="2" maxlength="240" required data-v-63f1fc54>${ssrInterpolate(replyText.value)}</textarea></label><button type="submit"${ssrIncludeBooleanAttr(!replyText.value.trim()) ? " disabled" : ""} data-v-63f1fc54>${ssrInterpolate(unref(copy)("send"))}</button></form><!--]-->`);
					} else _push(`<!---->`);
					_push(`</div>`);
				});
				_push(`<!--]--></article><article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("faq"))}</h2><!--[-->`);
				ssrRenderList(supportTopics, (topic, id) => {
					_push(`<details class="customer-preview__topic" data-v-63f1fc54><summary data-v-63f1fc54>${ssrInterpolate(unref(t)(topic.label))} `);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</summary><p data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)(topic.answer))}</p></details>`);
				});
				_push(`<!--]-->`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "customer-preview__link",
					to: "/preview/help/faq"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(copy)("viewAll"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(copy)("viewAll")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</article><dialog class="customer-preview__dialog" aria-labelledby="preview-ticket-title" data-v-63f1fc54><form class="preview-fields" data-v-63f1fc54><h2 id="preview-ticket-title" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("ticketPreview"))}</h2><label data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.subject"))}<select data-v-63f1fc54><!--[-->`);
				ssrRenderList(supportTopics, (topic, id) => {
					_push(`<option${ssrRenderAttr("value", id)} data-v-63f1fc54${ssrIncludeBooleanAttr(Array.isArray(ticketTopic.value) ? ssrLooseContain(ticketTopic.value, id) : ssrLooseEqual(ticketTopic.value, id)) ? " selected" : ""}>${ssrInterpolate(unref(t)(topic.label))}</option>`);
				});
				_push(`<!--]--></select></label><label data-v-63f1fc54>${ssrInterpolate(unref(copy)("details"))}<textarea rows="4" maxlength="240" required autofocus data-v-63f1fc54>${ssrInterpolate(ticketText.value)}</textarea></label><div class="preview-actions" data-v-63f1fc54><button type="button" class="secondary" data-v-63f1fc54>${ssrInterpolate(unref(copy)("cancel"))}</button><button type="submit" data-v-63f1fc54>${ssrInterpolate(unref(copy)("send"))}</button></div></form></dialog></section>`);
			} else if (__props.page === "privacy") {
				_push(`<section class="preview-grid" data-v-63f1fc54><article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(copy)("privacy"))}</h2><p data-v-63f1fc54>${ssrInterpolate(heading.value)} · <bdi data-v-63f1fc54>${ssrInterpolate(displayName.value)}</bdi> · <bdi data-v-63f1fc54>${ssrInterpolate(unref(customerSample).email)}</bdi></p><div class="preview-actions" data-v-63f1fc54><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("requestCopy"))}</button><button type="button" class="secondary" data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("requestDeletion"))}</button></div><small data-v-63f1fc54>${ssrInterpolate(unref(portalCopy)("noDataChanges"))}</small></article><article class="preview-card" data-v-63f1fc54><h2 data-v-63f1fc54>${ssrInterpolate(unref(t)("customer.settings"))}</h2><label class="customer-preview__toggle" data-v-63f1fc54><input${ssrRenderDynamicModel("checkbox", emailUpdates.value, void 0)} type="checkbox" data-v-63f1fc54> ${ssrInterpolate(unref(portalCopy)("emailOffers"))}</label><div class="preview-actions" data-v-63f1fc54><button type="button" data-v-63f1fc54>${ssrInterpolate(unref(copy)("save"))}</button>`);
				_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/help/privacy" }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("privacy"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("privacy")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</div></article></section>`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/preview/PreviewCustomer.vue
var _sfc_setup = PreviewCustomer_vue_vue_type_script_setup_true_lang_default.setup;
PreviewCustomer_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewCustomer.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewCustomer_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewCustomer_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-63f1fc54"]]);
export { PreviewCustomer_default as default };
