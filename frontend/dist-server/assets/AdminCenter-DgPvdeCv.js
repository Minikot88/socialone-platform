import { computed, createTextVNode, createVNode, defineComponent, mergeProps, nextTick, onMounted, reactive, ref, resolveDynamicComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderStyle, ssrRenderVNode } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { A as normalizeWebsiteSettings, G as _plugin_vue_export_helper_default, K as LocaleLink_default, Q as locales, Y as money, at as useI18n, j as useSession, k as defaultWebsiteSettings, q as api } from "../entry-server.js";
// src/locales/couponRules.ts
var couponRules = {
	th: {
		usage: "ใช้แล้ว {count} ครั้ง · กรอกเวลาท้องถิ่นของเครื่อง เว้นว่างเพื่อไม่จำกัดเงื่อนไข",
		starts: "เริ่มใช้",
		expires: "สิ้นสุด",
		total: "จำนวนครั้งรวม",
		perAccount: "จำนวนครั้งต่อบัญชี",
		minimum: "ยอดขั้นต่ำ (บาท)",
		membership: "รหัสระดับสมาชิก",
		scope: "ใช้กับ",
		any: "ทุกรายการที่รองรับ",
		game: "เฉพาะเกม",
		product: "เฉพาะสินค้าร้านโค้ดหนึ่งรายการ",
		gameId: "รหัสเกม",
		productId: "รหัสสินค้า",
		enabled: "เปิดใช้งาน",
		endAfterStart: "วันสิ้นสุดต้องอยู่หลังวันเริ่มต้น"
	},
	en: {
		usage: "Used {count} times · Enter local device times; leave blank for no limit",
		starts: "Starts",
		expires: "Expires",
		total: "Total uses",
		perAccount: "Uses per account",
		minimum: "Minimum subtotal (THB)",
		membership: "Membership tier ID",
		scope: "Applies to",
		any: "All eligible items",
		game: "One game",
		product: "One digital code product",
		gameId: "Game ID",
		productId: "Product ID",
		enabled: "Enabled",
		endAfterStart: "Expiry must be after the start time"
	},
	"zh-hans": {
		usage: "已使用 {count} 次 · 输入设备本地时间；留空表示不限制",
		starts: "开始时间",
		expires: "结束时间",
		total: "总使用次数",
		perAccount: "每个账户可使用次数",
		minimum: "最低小计（泰铢）",
		membership: "会员等级 ID",
		scope: "适用范围",
		any: "所有符合条件的商品",
		game: "指定游戏",
		product: "指定一件数字商品",
		gameId: "游戏 ID",
		productId: "商品 ID",
		enabled: "启用",
		endAfterStart: "结束时间必须晚于开始时间"
	},
	"zh-hant": {
		usage: "已使用 {count} 次 · 請輸入裝置當地時間；留空表示不限",
		starts: "開始時間",
		expires: "結束時間",
		total: "總使用次數",
		perAccount: "每個帳戶可使用次數",
		minimum: "最低小計（泰銖）",
		membership: "會員等級 ID",
		scope: "適用範圍",
		any: "所有符合資格的商品",
		game: "指定遊戲",
		product: "指定一項數位商品",
		gameId: "遊戲 ID",
		productId: "商品 ID",
		enabled: "啟用",
		endAfterStart: "結束時間必須晚於開始時間"
	},
	ja: {
		usage: "{count} 回使用済み · 端末の現地時刻を入力してください。空欄は制限なし",
		starts: "開始日時",
		expires: "終了日時",
		total: "合計使用回数",
		perAccount: "アカウントごとの使用回数",
		minimum: "最低小計（THB）",
		membership: "会員ランク ID",
		scope: "適用対象",
		any: "対象となるすべての商品",
		game: "指定ゲーム",
		product: "指定デジタル商品",
		gameId: "ゲーム ID",
		productId: "商品 ID",
		enabled: "有効にする",
		endAfterStart: "終了日時は開始日時より後にしてください"
	},
	ko: {
		usage: "{count}회 사용 · 기기의 현지 시간을 입력하세요. 비워 두면 제한 없음",
		starts: "시작 일시",
		expires: "만료 일시",
		total: "총 사용 횟수",
		perAccount: "계정당 사용 횟수",
		minimum: "최소 소계 (THB)",
		membership: "회원 등급 ID",
		scope: "적용 대상",
		any: "대상 상품 전체",
		game: "지정 게임",
		product: "지정 디지털 상품",
		gameId: "게임 ID",
		productId: "상품 ID",
		enabled: "사용 설정",
		endAfterStart: "만료 일시는 시작 일시보다 뒤여야 합니다"
	},
	id: {
		usage: "Digunakan {count} kali · Masukkan waktu lokal perangkat; kosongkan tanpa batas",
		starts: "Mulai berlaku",
		expires: "Berakhir",
		total: "Jumlah penggunaan total",
		perAccount: "Penggunaan per akun",
		minimum: "Subtotal minimum (THB)",
		membership: "ID tingkat keanggotaan",
		scope: "Berlaku untuk",
		any: "Semua item yang memenuhi syarat",
		game: "Satu game",
		product: "Satu produk kode digital",
		gameId: "ID game",
		productId: "ID produk",
		enabled: "Aktifkan",
		endAfterStart: "Waktu berakhir harus setelah waktu mulai"
	},
	ms: {
		usage: "Digunakan {count} kali · Masukkan masa tempatan peranti; kosongkan untuk tanpa had",
		starts: "Mula berkuat kuasa",
		expires: "Tamat tempoh",
		total: "Jumlah penggunaan keseluruhan",
		perAccount: "Penggunaan bagi setiap akaun",
		minimum: "Jumlah kecil minimum (THB)",
		membership: "ID tahap keahlian",
		scope: "Terpakai untuk",
		any: "Semua item yang layak",
		game: "Satu permainan",
		product: "Satu produk kod digital",
		gameId: "ID permainan",
		productId: "ID produk",
		enabled: "Aktifkan",
		endAfterStart: "Masa tamat mesti selepas masa mula"
	},
	vi: {
		usage: "Đã dùng {count} lần · Nhập giờ địa phương trên thiết bị; để trống nếu không giới hạn",
		starts: "Bắt đầu",
		expires: "Hết hạn",
		total: "Tổng số lượt dùng",
		perAccount: "Lượt dùng mỗi tài khoản",
		minimum: "Giá trị tối thiểu (THB)",
		membership: "ID hạng thành viên",
		scope: "Áp dụng cho",
		any: "Mọi sản phẩm đủ điều kiện",
		game: "Một trò chơi",
		product: "Một sản phẩm mã kỹ thuật số",
		gameId: "ID trò chơi",
		productId: "ID sản phẩm",
		enabled: "Bật",
		endAfterStart: "Thời điểm hết hạn phải sau thời điểm bắt đầu"
	},
	es: {
		usage: "Usado {count} veces · Introduce la hora local del dispositivo; déjalo en blanco para no limitar",
		starts: "Comienza",
		expires: "Caduca",
		total: "Usos totales",
		perAccount: "Usos por cuenta",
		minimum: "Subtotal mínimo (THB)",
		membership: "ID del nivel de membresía",
		scope: "Se aplica a",
		any: "Todos los artículos válidos",
		game: "Un juego",
		product: "Un producto de códigos digitales",
		gameId: "ID del juego",
		productId: "ID del producto",
		enabled: "Activar",
		endAfterStart: "La caducidad debe ser posterior al inicio"
	},
	pt: {
		usage: "Usado {count} vezes · Insira a hora local do dispositivo; deixe em branco para sem limite",
		starts: "Início",
		expires: "Expiração",
		total: "Usos totais",
		perAccount: "Usos por conta",
		minimum: "Subtotal mínimo (THB)",
		membership: "ID do nível de associação",
		scope: "Aplica-se a",
		any: "Todos os itens elegíveis",
		game: "Um jogo",
		product: "Um produto de código digital",
		gameId: "ID do jogo",
		productId: "ID do produto",
		enabled: "Ativar",
		endAfterStart: "A expiração deve ser posterior ao início"
	},
	fr: {
		usage: "Utilisé {count} fois · Saisissez l’heure locale de l’appareil ; laissez vide pour aucune limite",
		starts: "Début",
		expires: "Expiration",
		total: "Nombre total d’utilisations",
		perAccount: "Utilisations par compte",
		minimum: "Sous-total minimum (THB)",
		membership: "ID du niveau d’adhésion",
		scope: "S’applique à",
		any: "Tous les articles admissibles",
		game: "Un jeu",
		product: "Un produit de codes numériques",
		gameId: "ID du jeu",
		productId: "ID du produit",
		enabled: "Activer",
		endAfterStart: "L’expiration doit être postérieure au début"
	},
	de: {
		usage: "{count}-mal verwendet · Lokale Gerätezeit eingeben; leer lassen für unbegrenzt",
		starts: "Beginn",
		expires: "Ablauf",
		total: "Nutzungen insgesamt",
		perAccount: "Nutzungen je Konto",
		minimum: "Mindestzwischensumme (THB)",
		membership: "Mitgliedschaftsstufen-ID",
		scope: "Gilt für",
		any: "Alle berechtigten Artikel",
		game: "Ein Spiel",
		product: "Ein digitales Codeprodukt",
		gameId: "Spiel-ID",
		productId: "Produkt-ID",
		enabled: "Aktivieren",
		endAfterStart: "Das Ablaufdatum muss nach dem Start liegen"
	},
	ar: {
		usage: "استُخدم {count} مرة · أدخل التوقيت المحلي للجهاز؛ اتركه فارغًا بلا حد",
		starts: "تاريخ البدء",
		expires: "تاريخ الانتهاء",
		total: "إجمالي مرات الاستخدام",
		perAccount: "مرات الاستخدام لكل حساب",
		minimum: "الحد الأدنى للمجموع الفرعي (THB)",
		membership: "معرّف مستوى العضوية",
		scope: "ينطبق على",
		any: "كل العناصر المؤهلة",
		game: "لعبة واحدة",
		product: "منتج أكواد رقمية واحد",
		gameId: "معرّف اللعبة",
		productId: "معرّف المنتج",
		enabled: "تفعيل",
		endAfterStart: "يجب أن يكون الانتهاء بعد البدء"
	}
};
// src/components/AdminRecordForm.vue?vue&type=script&setup=true&lang.ts
var AdminRecordForm_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminRecordForm",
	__ssrInlineRender: true,
	props: {
		menu: {},
		row: {}
	},
	emits: ["saved"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const session = useSession();
		const { locale } = useI18n({ useScope: "global" });
		const couponText = computed(() => couponRules[locale.value] ?? couponRules.th);
		const rights = computed(() => session.account?.permissions ?? []);
		const row = props.row;
		function localTime(timestamp) {
			if (typeof timestamp !== "string" || !timestamp) return "";
			const date = new Date(timestamp);
			return (/* @__PURE__ */ new Date(date.getTime() - date.getTimezoneOffset() * 6e4)).toISOString().slice(0, 23);
		}
		const coupon = reactive({
			starts: localTime(row?.starts_at),
			ends: localTime(row?.expires_at),
			total: String(row?.usage_limit ?? ""),
			perBuyer: String(row?.per_customer_limit ?? ""),
			minimum: row?.minimum_subtotal == null ? "" : (Number(row.minimum_subtotal) / 100).toFixed(2),
			tier: String(row?.eligible_membership ?? ""),
			scope: row?.eligible_game_id != null ? "game" : row?.eligible_product_id != null ? "product" : "any",
			scopeId: String(row?.eligible_product_id ?? row?.eligible_game_id ?? "")
		});
		const form = reactive({
			id: row?.id ?? "",
			name: row?.label ?? "",
			status: row?.status ?? "",
			membership: String(row?.membership ?? "standard"),
			category: String(row?.category ?? ""),
			platform: String(row?.platform ?? ""),
			description: String(row?.description ?? ""),
			unit: String(row?.unit ?? ""),
			minimum: Number(row?.minimum ?? 1),
			maximum: Number(row?.maximum ?? 100),
			cost: Number(row?.cost ?? 0),
			price: Number(row?.price ?? 0),
			floor: Number(row?.minimum_price ?? 0),
			markup: row?.markup_bps == null ? 0 : Number(row.markup_bps) / 100,
			mode: row?.markup_bps == null ? "fixed" : "percentage",
			clearPromotion: false,
			discount: Number(row?.discount ?? 0),
			amount: 0,
			enabled: props.menu === "promotions" && row?.active != null ? Boolean(row.active) : !["paused", "disabled"].includes(row?.status ?? ""),
			interval: Number(row?.interval_minutes ?? 60),
			reason: "",
			account: "",
			codes: "",
			permissions: Array.isArray(row?.permissions) ? [...row.permissions] : []
		});
		const permissions = ref([]);
		const memberships = ref([]);
		const busy = ref(false);
		const error = ref("");
		computed(() => Number(form.id.split(":").at(-1)));
		const testDeposit = computed(() => form.id.startsWith("sandbox:"));
		const formAvailable = computed(() => {
			if (props.menu === "packages") return rights.value.includes("finance") || rights.value.includes("roles");
			if (props.menu === "membership") return rights.value.includes("users") && rights.value.includes("finance");
			if (props.menu === "services") return !row?.external_id && !row?.id.startsWith("social:");
			if (props.menu === "orders") return form.id.startsWith("social:") && ["pending", "processing"].includes(form.status);
			if (props.menu === "payments") return testDeposit.value;
			if (props.menu === "pricing") return form.id.startsWith("current-package:");
			if (props.menu === "providers") return ["24term", "24social"].includes(form.id);
			return true;
		});
		onMounted(async () => {
			try {
				if (props.menu === "roles") permissions.value = (await api("admin-center/roles/options")).permissions;
				if (props.menu === "customers") memberships.value = (await api("admin-center/lists/membership?size=100")).rows.map((item) => item.id);
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			if (formAvailable.value) {
				_push(`<section${ssrRenderAttrs(mergeProps({ class: "admin-record surface" }, _attrs))} data-v-bb62cae6><h3 data-v-bb62cae6>${ssrInterpolate(unref(row) ? "จัดการ " + unref(row).label : "สร้างรายการ")}</h3>`);
				if (error.value) _push(`<p role="alert" data-v-bb62cae6>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				_push(`<form class="form-grid" data-v-bb62cae6>`);
				if (__props.menu === "customers") {
					_push(`<!--[--><label data-v-bb62cae6>ระดับสมาชิก<select required data-v-bb62cae6><!--[-->`);
					ssrRenderList(memberships.value, (item) => {
						_push(`<option data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.membership) ? ssrLooseContain(form.membership, null) : ssrLooseEqual(form.membership, null)) ? " selected" : ""}>${ssrInterpolate(item)}</option>`);
					});
					_push(`<!--]--></select></label><label data-v-bb62cae6>สถานะบัญชี<select data-v-bb62cae6><option value="active" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "active") : ssrLooseEqual(form.status, "active")) ? " selected" : ""}>เปิดใช้งาน</option><option value="suspended" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.status) ? ssrLooseContain(form.status, "suspended") : ssrLooseEqual(form.status, "suspended")) ? " selected" : ""}>ระงับ</option></select></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "roles") {
					_push(`<!--[--><label data-v-bb62cae6>ชื่อบทบาท<input${ssrRenderAttr("value", form.name)} minlength="2" maxlength="60" required data-v-bb62cae6></label><fieldset data-v-bb62cae6><legend data-v-bb62cae6>สิทธิ์ของบทบาท</legend><!--[-->`);
					ssrRenderList(permissions.value, (permission) => {
						_push(`<label class="inline-choice" data-v-bb62cae6><input${ssrRenderDynamicModel("checkbox", form.permissions, permission.code)} type="checkbox"${ssrRenderAttr("value", permission.code)} data-v-bb62cae6> ${ssrInterpolate(permission.label)}</label>`);
					});
					_push(`<!--]--></fieldset><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "providers") _push(`<!--[--><label data-v-bb62cae6>ความถี่ (นาที)<input${ssrRenderAttr("value", form.interval)} type="number" min="5" max="1440" required data-v-bb62cae6></label><label class="inline-choice" data-v-bb62cae6><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-bb62cae6> เปิด Scheduled Sync แบบอ่านอย่างเดียว</label><!--]-->`);
				else _push(`<!---->`);
				if (__props.menu === "games") _push(`<label data-v-bb62cae6>หมวดหมู่เกม<input${ssrRenderAttr("value", form.category)} maxlength="80" data-v-bb62cae6></label>`);
				else _push(`<!---->`);
				if (["packages", "pricing"].includes(__props.menu) && rights.value.includes("finance")) {
					_push(`<!--[-->`);
					if (unref(row)?.promotion != null) _push(`<p data-v-bb62cae6>${ssrInterpolate(_ctx.$t("providerCatalog.038"))} ${ssrInterpolate(Number(unref(row).promotion) / 100)} THB</p>`);
					else _push(`<!---->`);
					if (unref(row)?.promotion != null) _push(`<label class="inline-choice" data-v-bb62cae6><input${ssrRenderDynamicModel("checkbox", form.clearPromotion, void 0)} type="checkbox" data-v-bb62cae6> ${ssrInterpolate(_ctx.$t("providerCatalog.039"))}</label>`);
					else _push(`<!---->`);
					_push(`<label data-v-bb62cae6>วิธีราคา<select data-v-bb62cae6><option value="fixed" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขาย (บาท)</option><option value="percentage" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option><option value="fixed_markup" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed_markup") : ssrLooseEqual(form.mode, "fixed_markup")) ? " selected" : ""}>Markup (บาท)</option></select></label><label data-v-bb62cae6>ราคา / ส่วนต่าง<input${ssrRenderAttr("value", form.amount)} type="number" step="0.01" min="0" required data-v-bb62cae6></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "services") {
					_push(`<!--[--><label data-v-bb62cae6>ชื่อบริการ<input${ssrRenderAttr("value", form.name)} maxlength="120" required data-v-bb62cae6></label><label data-v-bb62cae6>หมวดหมู่<input${ssrRenderAttr("value", form.category)} maxlength="80" required data-v-bb62cae6></label><label data-v-bb62cae6>แพลตฟอร์ม<input${ssrRenderAttr("value", form.platform)} maxlength="50" required data-v-bb62cae6></label><label data-v-bb62cae6>รายละเอียด<textarea maxlength="1000" required data-v-bb62cae6>${ssrInterpolate(form.description)}</textarea></label><label data-v-bb62cae6>หน่วย<input${ssrRenderAttr("value", form.unit)} maxlength="40" required data-v-bb62cae6></label><label data-v-bb62cae6>จำนวนขั้นต่ำ<input${ssrRenderAttr("value", form.minimum)} type="number" min="1" max="1000000" required data-v-bb62cae6></label><label data-v-bb62cae6>จำนวนสูงสุด<input${ssrRenderAttr("value", form.maximum)} type="number"${ssrRenderAttr("min", form.minimum)} max="1000000" required data-v-bb62cae6></label><label data-v-bb62cae6>ต้นทุน (สตางค์)<input${ssrRenderAttr("value", form.cost)} type="number" min="0" max="10000000" required data-v-bb62cae6></label><label data-v-bb62cae6>วิธีราคา<select data-v-bb62cae6><option value="fixed" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "fixed") : ssrLooseEqual(form.mode, "fixed")) ? " selected" : ""}>ราคาขายคงที่</option><option value="percentage" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(form.mode) ? ssrLooseContain(form.mode, "percentage") : ssrLooseEqual(form.mode, "percentage")) ? " selected" : ""}>Markup (%)</option></select></label>`);
					if (form.mode === "percentage") _push(`<label data-v-bb62cae6>Markup (%)<input${ssrRenderAttr("value", form.markup)} type="number" step="0.01" min="0" max="1000" required data-v-bb62cae6></label>`);
					else _push(`<label data-v-bb62cae6>ราคาขาย (สตางค์)<input${ssrRenderAttr("value", form.price)} type="number" min="1" max="10000000" required data-v-bb62cae6></label>`);
					_push(`<label data-v-bb62cae6>ราคาขั้นต่ำ (สตางค์)<input${ssrRenderAttr("value", form.floor)} type="number" min="0" max="10000000" required data-v-bb62cae6></label><!--]-->`);
				} else _push(`<!---->`);
				if (__props.menu === "wallets") _push(`<label data-v-bb62cae6>ยอดปรับ Test Wallet (สตางค์)<input${ssrRenderAttr("value", form.amount)} type="number" min="-1000000" max="1000000" required data-v-bb62cae6></label>`);
				else _push(`<!---->`);
				if (__props.menu === "wallets" || __props.menu === "inventory" && unref(row)?.status === "available") _push(`<label data-v-bb62cae6>เหตุผล<input${ssrRenderAttr("value", form.reason)} required minlength="3" maxlength="240" data-v-bb62cae6></label>`);
				else _push(`<!---->`);
				if (__props.menu === "refunds") _push(`<label data-v-bb62cae6>เหตุผลคืนเงิน<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-bb62cae6></label>`);
				else _push(`<!---->`);
				if (__props.menu === "promotions" || __props.menu === "membership") {
					_push(`<!--[--><label data-v-bb62cae6>รหัส<input${ssrRenderAttr("value", form.id)}${ssrIncludeBooleanAttr(!!unref(row)) ? " readonly" : ""} required maxlength="30"${ssrRenderAttr("pattern", __props.menu === "promotions" ? "[a-zA-Z0-9_\\x2D]{2,30}" : void 0)} data-v-bb62cae6></label>`);
					if (__props.menu === "membership") _push(`<label data-v-bb62cae6>ชื่อระดับสมาชิก<input${ssrRenderAttr("value", form.name)} maxlength="80" required data-v-bb62cae6></label>`);
					else _push(`<!---->`);
					_push(`<label data-v-bb62cae6>ส่วนลด (%)<input${ssrRenderAttr("value", form.discount)} type="number"${ssrRenderAttr("min", __props.menu === "membership" ? 0 : 1)} max="50" required data-v-bb62cae6></label>`);
					if (__props.menu === "promotions") {
						_push(`<!--[--><p data-v-bb62cae6>${ssrInterpolate(couponText.value.usage.replace("{count}", String(unref(row)?.redemptions ?? 0)))}</p><label data-v-bb62cae6>${ssrInterpolate(couponText.value.starts)}<input${ssrRenderAttr("value", coupon.starts)} name="starts" type="datetime-local" step="any" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.expires)}<input${ssrRenderAttr("value", coupon.ends)} name="ends" type="datetime-local" step="any" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.total)}<input${ssrRenderAttr("value", coupon.total)} name="total" type="number" min="1" max="9007199254740991" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.perAccount)}<input${ssrRenderAttr("value", coupon.perBuyer)} name="perBuyer" type="number" min="1" max="9007199254740991" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.minimum)}<input${ssrRenderAttr("value", coupon.minimum)} name="minimum" type="number" min="0.01" step="0.01" max="90071992547409" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.membership)}<input${ssrRenderAttr("value", coupon.tier)} name="tier" maxlength="40" pattern="[a-z][a-z0-9_\\x2D]{1,39}" data-v-bb62cae6></label><label data-v-bb62cae6>${ssrInterpolate(couponText.value.scope)}<select name="scope" data-v-bb62cae6><option value="any" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(coupon.scope) ? ssrLooseContain(coupon.scope, "any") : ssrLooseEqual(coupon.scope, "any")) ? " selected" : ""}>${ssrInterpolate(couponText.value.any)}</option><option value="game" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(coupon.scope) ? ssrLooseContain(coupon.scope, "game") : ssrLooseEqual(coupon.scope, "game")) ? " selected" : ""}>${ssrInterpolate(couponText.value.game)}</option><option value="product" data-v-bb62cae6${ssrIncludeBooleanAttr(Array.isArray(coupon.scope) ? ssrLooseContain(coupon.scope, "product") : ssrLooseEqual(coupon.scope, "product")) ? " selected" : ""}>${ssrInterpolate(couponText.value.product)}</option></select></label>`);
						if (coupon.scope !== "any") _push(`<label data-v-bb62cae6>${ssrInterpolate(coupon.scope === "game" ? couponText.value.gameId : couponText.value.productId)} <input${ssrRenderAttr("value", coupon.scopeId)} name="scopeId" type="number" min="1" max="9007199254740991" required data-v-bb62cae6></label>`);
						else _push(`<!---->`);
						_push(`<label class="inline-choice" data-v-bb62cae6><input${ssrRenderDynamicModel("checkbox", form.enabled, void 0)} type="checkbox" data-v-bb62cae6> ${ssrInterpolate(couponText.value.enabled)}</label><!--]-->`);
					} else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if ((__props.menu !== "inventory" || unref(row)?.status === "available") && (__props.menu !== "packages" || rights.value.includes("finance"))) _push(`<button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bb62cae6>${ssrInterpolate(__props.menu === "orders" ? "ดำเนินการขั้นถัดไป" : __props.menu === "inventory" ? "ถอนสต็อก" : __props.menu === "payments" ? "ตรวจสอบ Sandbox Payment" : __props.menu === "services" ? "บันทึกฉบับร่าง" : __props.menu === "refunds" ? "คืน Test Wallet" : "บันทึก")}</button>`);
				else _push(`<!---->`);
				if (unref(row) && ["roles", "membership"].includes(__props.menu)) _push(`<button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} type="button" data-v-bb62cae6>ลบรายการ</button>`);
				else _push(`<!---->`);
				_push(`</form>`);
				if (__props.menu === "roles" && unref(row)) _push(`<form class="form-grid" data-v-bb62cae6><label data-v-bb62cae6>รหัสบัญชีเจ้าหน้าที่<input${ssrRenderAttr("value", form.account)} type="number" min="1" required data-v-bb62cae6></label><div class="button-row" data-v-bb62cae6><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bb62cae6>มอบหมายบทบาท</button><button type="button"${ssrIncludeBooleanAttr(busy.value || Number(form.account) < 1) ? " disabled" : ""} data-v-bb62cae6>ถอนบทบาท</button></div></form>`);
				else _push(`<!---->`);
				if (__props.menu === "packages" && rights.value.includes("roles")) _push(`<form class="form-grid" data-v-bb62cae6><label data-v-bb62cae6>หลักฐานตรวจสิทธิ์<input${ssrRenderAttr("value", form.reason)} required minlength="10" maxlength="500" data-v-bb62cae6></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bb62cae6>${ssrInterpolate(unref(row)?.status === "published" ? "หยุดเผยแพร่" : "เผยแพร่แพ็กเกจ")}</button></form>`);
				else _push(`<!---->`);
				if (__props.menu === "inventory" && unref(row)) _push(`<form class="form-grid" data-v-bb62cae6><label data-v-bb62cae6>เพิ่มรหัสสินค้า #${ssrInterpolate(unref(row).product_id)} (หนึ่งรหัสต่อบรรทัด)<textarea rows="3" maxlength="8100" autocomplete="off" required data-v-bb62cae6>${ssrInterpolate(form.codes)}</textarea></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-bb62cae6>เพิ่มสต็อก</button></form>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
		};
	}
});
// src/components/AdminRecordForm.vue
var _sfc_setup$9 = AdminRecordForm_vue_vue_type_script_setup_true_lang_default.setup;
AdminRecordForm_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AdminRecordForm.vue");
	return _sfc_setup$9 ? _sfc_setup$9(props, ctx) : void 0;
};
var AdminRecordForm_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminRecordForm_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-bb62cae6"]]);
// src/components/WebsiteManager.vue?vue&type=script&setup=true&lang.ts
var WebsiteManager_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "WebsiteManager",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const { locale } = useI18n();
		const th = computed(() => locale.value === "th");
		const copy = (thai, english) => th.value ? thai : english;
		const value = reactive(structuredClone(defaultWebsiteSettings));
		const version = ref(0);
		const history = ref([]);
		const loaded = ref(false);
		const loading = ref(false);
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		const previewValue = ref();
		const confirmChange = ref(false);
		const announcementStart = ref("");
		const announcementEnd = ref("");
		const gameIds = ref("");
		const productIds = ref("");
		const marketLabels = computed(() => [
			["games", copy("เติมเกม", "Game top-ups")],
			["social", copy("โซเชียล", "Social services")],
			["accounts", copy("บัญชีเกม", "Game accounts")],
			["gear", copy("อุปกรณ์เกม", "Gaming gear")],
			["membership", copy("สมาชิก", "Membership")]
		]);
		const socialKeys = [
			"whatsapp_url",
			"line_url",
			"facebook_url",
			"instagram_url",
			"youtube_url"
		];
		const sortedSections = computed(() => [...value.home.sections].sort((a, b) => a.order - b.order));
		const canManage = computed(() => session.account?.permissions.includes("roles") === true && session.account.permissions.includes("publish"));
		const sectionNames = {
			hero: ["ฮีโร่หน้าแรก", "Homepage hero"],
			featured_games: ["เกมแนะนำ", "Featured games"],
			featured_products: ["สินค้าแนะนำ", "Featured products"],
			promotions: ["โปรโมชั่น", "Promotions"],
			skins: ["สกิน", "Skins"],
			events: ["กิจกรรม", "Events"],
			news: ["ข่าว", "News"],
			markets: ["การ์ดหมวดร้าน", "Market cards"],
			contact: ["ช่องทางติดต่อ", "Contact links"]
		};
		const title = (section) => sectionNames[section][th.value ? 0 : 1];
		const localeOptions = computed(() => locales.map((item) => ({
			code: item.code,
			name: item.nativeName ?? item.code
		})));
		watch([
			value,
			gameIds,
			productIds,
			announcementStart,
			announcementEnd
		], () => {
			previewValue.value = void 0;
			confirmChange.value = false;
		}, {
			deep: true,
			flush: "sync"
		});
		function hydrate(response) {
			Object.assign(value, normalizeWebsiteSettings(response.value));
			version.value = response.version;
			history.value = response.history ?? [];
			gameIds.value = value.home.featured_game_ids.join(", ");
			productIds.value = value.home.featured_product_ids.join(", ");
			announcementStart.value = localDateTime(value.announcement.starts_at);
			announcementEnd.value = localDateTime(value.announcement.ends_at);
			confirmChange.value = false;
		}
		function localDateTime(input) {
			if (!input) return "";
			const date = new Date(input);
			if (!Number.isFinite(date.getTime())) return "";
			return (/* @__PURE__ */ new Date(date.getTime() - date.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16);
		}
		async function load() {
			if (!canManage.value) {
				error.value = copy("ต้องมีสิทธิ์จัดการบทบาทและเผยแพร่เพื่อเข้าถึงการตั้งค่าเว็บไซต์", "Website settings require both role management and publish permissions.");
				return;
			}
			loading.value = true;
			loaded.value = false;
			error.value = "";
			status.value = "";
			previewValue.value = void 0;
			try {
				hydrate(await api("admin-center/website"));
				loaded.value = true;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		}
		onMounted(load);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "website-manager surface",
				"aria-busy": loading.value || busy.value
			}, _attrs))} data-v-63ca1339><div class="website-title" data-v-63ca1339><div data-v-63ca1339><p class="eyebrow" data-v-63ca1339>SOCIALONE</p><h2 data-v-63ca1339>${ssrInterpolate(copy("จัดการเว็บไซต์", "Website management"))}</h2><p data-v-63ca1339>${ssrInterpolate(copy("ตั้งค่าร้านค้าและตรวจฉบับร่างก่อนเผยแพร่", "Configure the storefront and preview changes before publishing."))}</p></div><div class="button-row" data-v-63ca1339><span data-v-63ca1339>${ssrInterpolate(copy("รุ่น", "Version"))} ${ssrInterpolate(version.value)}</span><button type="button" data-test="website-reload"${ssrIncludeBooleanAttr(loading.value || busy.value) ? " disabled" : ""} data-v-63ca1339>${ssrInterpolate(copy("โหลดล่าสุด", "Reload"))}</button></div></div>`);
			if (error.value) _push(`<p role="alert" data-v-63ca1339>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status" data-v-63ca1339>${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (loading.value) _push(`<p role="status" data-v-63ca1339>${ssrInterpolate(copy("กำลังโหลดการตั้งค่า…", "Loading website settings…"))}</p>`);
			else _push(`<!---->`);
			if (!canManage.value) _push(`<p role="alert" data-v-63ca1339>${ssrInterpolate(copy("ต้องมีสิทธิ์จัดการบทบาทและเผยแพร่เพื่อเข้าถึงการตั้งค่าเว็บไซต์", "Website settings require both role management and publish permissions."))}</p>`);
			else _push(`<!---->`);
			if (canManage.value && !loading.value && !loaded.value && !error.value) _push(`<p role="status" data-v-63ca1339>${ssrInterpolate(copy("โหลดการตั้งค่าเว็บไซต์ก่อนแก้ไข", "Load website settings before editing."))}</p>`);
			else _push(`<!---->`);
			if (canManage.value && loaded.value && !loading.value) {
				_push(`<form class="website-form" data-v-63ca1339><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("แบรนด์และธีม", "Brand and appearance"))}</legend><label data-v-63ca1339>${ssrInterpolate(copy("ชื่อแบรนด์", "Brand name"))}<input${ssrRenderAttr("value", value.brand.name)} maxlength="80" required data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("โลโก้ URL", "Logo URL"))}<input${ssrRenderAttr("value", value.brand.logo_url)} type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("Favicon URL", "Favicon URL"))}<input${ssrRenderAttr("value", value.brand.favicon_url)} type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("ธีมเริ่มต้น", "Default theme"))}<select data-v-63ca1339><option value="light" data-v-63ca1339${ssrIncludeBooleanAttr(Array.isArray(value.appearance.theme) ? ssrLooseContain(value.appearance.theme, "light") : ssrLooseEqual(value.appearance.theme, "light")) ? " selected" : ""}>${ssrInterpolate(copy("สว่าง", "Light"))}</option><option value="dark" data-v-63ca1339${ssrIncludeBooleanAttr(Array.isArray(value.appearance.theme) ? ssrLooseContain(value.appearance.theme, "dark") : ssrLooseEqual(value.appearance.theme, "dark")) ? " selected" : ""}>${ssrInterpolate(copy("มืด", "Dark"))}</option></select></label><label data-v-63ca1339>${ssrInterpolate(copy("ภาษาเริ่มต้น", "Default language"))}<select data-v-63ca1339><!--[-->`);
				ssrRenderList(localeOptions.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.code)} data-v-63ca1339${ssrIncludeBooleanAttr(Array.isArray(value.appearance.default_locale) ? ssrLooseContain(value.appearance.default_locale, item.code) : ssrLooseEqual(value.appearance.default_locale, item.code)) ? " selected" : ""}>${ssrInterpolate(item.name)} · ${ssrInterpolate(item.code)}</option>`);
				});
				_push(`<!--]--></select></label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("เมนูส่วนหัว", "Header navigation"))}</legend><!--[-->`);
				ssrRenderList(marketLabels.value, ([key, label]) => {
					_push(`<label class="inline-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", value.header[key], void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(label)}</label>`);
				});
				_push(`<!--]--></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("เปิด/ปิดตลาด", "Market visibility"))}</legend><!--[-->`);
				ssrRenderList(marketLabels.value, ([key, label]) => {
					_push(`<label class="inline-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", value.markets[key], void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(label)}</label>`);
				});
				_push(`<!--]--></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("ฮีโร่หน้าแรก", "Homepage hero"))}</legend><label data-v-63ca1339>${ssrInterpolate(copy("หัวเรื่อง", "Title"))}<input${ssrRenderAttr("value", value.hero.title)} maxlength="120" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("คำโปรย", "Subtitle"))}<textarea maxlength="500" rows="2" data-v-63ca1339>${ssrInterpolate(value.hero.subtitle)}</textarea></label><label data-v-63ca1339>${ssrInterpolate(copy("ภาพ", "Image URL"))}<input${ssrRenderAttr("value", value.hero.image_url)} type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("ลิงก์ปลายทาง", "Destination"))}<input${ssrRenderAttr("value", value.hero.link)} maxlength="1000" placeholder="/games" data-v-63ca1339></label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("ส่วนหน้าแรกและลำดับ", "Homepage sections and order"))}</legend><!--[-->`);
				ssrRenderList(sortedSections.value, (section, index) => {
					_push(`<div class="website-section-row" data-v-63ca1339><label class="inline-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", section.enabled, void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(title(section.id))}</label><button type="button"${ssrRenderAttr("aria-label", copy("เลื่อนขึ้น", "Move up") + ": " + title(section.id))}${ssrIncludeBooleanAttr(index === 0) ? " disabled" : ""} data-v-63ca1339>↑</button><button type="button"${ssrRenderAttr("aria-label", copy("เลื่อนลง", "Move down") + ": " + title(section.id))}${ssrIncludeBooleanAttr(index === sortedSections.value.length - 1) ? " disabled" : ""} data-v-63ca1339>↓</button><label data-v-63ca1339>${ssrInterpolate(copy("หัวข้อส่วน", "Section heading"))}<input${ssrRenderAttr("value", section.title)} maxlength="120" data-v-63ca1339></label><label class="section-caption" data-v-63ca1339>${ssrInterpolate(copy("คำโปรยส่วน", "Section caption"))}<input${ssrRenderAttr("value", section.subtitle)} maxlength="500" data-v-63ca1339></label></div>`);
				});
				_push(`<!--]--><label data-v-63ca1339>${ssrInterpolate(copy("รหัสเกมแนะนำ (ตัวเลข คั่นด้วยจุลภาค)", "Featured game IDs (numeric, comma separated)"))}<input${ssrRenderAttr("value", gameIds.value)} inputmode="numeric" maxlength="900" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("รหัสสินค้าแนะนำ (ตัวเลข คั่นด้วยจุลภาค)", "Featured product IDs (numeric, comma separated)"))}<input${ssrRenderAttr("value", productIds.value)} inputmode="numeric" maxlength="900" data-v-63ca1339></label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("ประกาศและบำรุงรักษา", "Announcement and maintenance"))}</legend><label class="inline-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", value.announcement.enabled, void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(copy("แสดงประกาศ", "Show announcement"))}</label><label data-v-63ca1339>${ssrInterpolate(copy("ข้อความประกาศ", "Announcement text"))}<textarea${ssrIncludeBooleanAttr(value.announcement.enabled) ? " required" : ""} maxlength="500" rows="2" data-v-63ca1339>${ssrInterpolate(value.announcement.text)}</textarea></label><label data-v-63ca1339>${ssrInterpolate(copy("แสดงตั้งแต่", "Show from"))}<input${ssrRenderAttr("value", announcementStart.value)} type="datetime-local" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("ซ่อนหลัง", "Hide after"))}<input${ssrRenderAttr("value", announcementEnd.value)} type="datetime-local"${ssrRenderAttr("min", announcementStart.value || void 0)} data-v-63ca1339></label><label class="inline-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", value.maintenance.enabled, void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(copy("เปิดโหมดบำรุงรักษา", "Enable maintenance mode"))}</label><label data-v-63ca1339>${ssrInterpolate(copy("ข้อความบำรุงรักษา", "Maintenance message"))}<textarea maxlength="500" rows="2" data-v-63ca1339>${ssrInterpolate(value.maintenance.message)}</textarea></label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("ช่องทางติดต่อและโซเชียล", "Contact and social links"))}</legend><label data-v-63ca1339>${ssrInterpolate(copy("อีเมล", "Email"))}<input${ssrRenderAttr("value", value.contact.email)} type="email" maxlength="254" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("โทรศัพท์", "Phone"))}<input${ssrRenderAttr("value", value.contact.phone)} maxlength="32" data-v-63ca1339></label><!--[-->`);
				ssrRenderList(socialKeys, (key) => {
					_push(`<label data-v-63ca1339>${ssrInterpolate(key.replace("_url", "").replace("_", " "))}<input${ssrRenderAttr("value", value.contact[key])} type="url" maxlength="1000" data-v-63ca1339></label>`);
				});
				_push(`<!--]--></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("ส่วนท้าย", "Footer"))}</legend><label data-v-63ca1339>${ssrInterpolate(copy("ข้อความส่วนท้าย", "Footer text"))}<textarea maxlength="500" rows="2" data-v-63ca1339>${ssrInterpolate(value.footer.text)}</textarea></label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339><legend data-v-63ca1339>${ssrInterpolate(copy("SEO", "SEO"))}</legend><label data-v-63ca1339>${ssrInterpolate(copy("ชื่อหน้า", "Page title"))}<input${ssrRenderAttr("value", value.seo.title)} maxlength="120" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("คำอธิบาย", "Description"))}<textarea maxlength="500" data-v-63ca1339>${ssrInterpolate(value.seo.description)}</textarea></label><label data-v-63ca1339>${ssrInterpolate(copy("Canonical URL", "Canonical URL"))}<input${ssrRenderAttr("value", value.seo.canonical_url)} type="url" maxlength="1000" data-v-63ca1339></label><label data-v-63ca1339>${ssrInterpolate(copy("ดัชนีค้นหา", "Search indexing"))}<select data-v-63ca1339><option value="noindex" data-v-63ca1339${ssrIncludeBooleanAttr(Array.isArray(value.seo.robots) ? ssrLooseContain(value.seo.robots, "noindex") : ssrLooseEqual(value.seo.robots, "noindex")) ? " selected" : ""}>noindex</option><option value="index" data-v-63ca1339${ssrIncludeBooleanAttr(Array.isArray(value.seo.robots) ? ssrLooseContain(value.seo.robots, "index") : ssrLooseEqual(value.seo.robots, "index")) ? " selected" : ""}>index</option></select></label></fieldset><label class="confirm-choice" data-v-63ca1339><input${ssrRenderDynamicModel("checkbox", confirmChange.value, void 0)} type="checkbox" data-v-63ca1339> ${ssrInterpolate(copy("ฉันตรวจสอบการตั้งค่าและต้องการเผยแพร่รุ่นใหม่", "I reviewed these settings and want to publish a new version."))}</label><div class="button-row" data-v-63ca1339><button type="button" data-test="website-preview"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339>${ssrInterpolate(copy("ดูตัวอย่าง", "Preview draft"))}</button><button class="primary" type="submit" data-test="website-save"${ssrIncludeBooleanAttr(busy.value || !confirmChange.value) ? " disabled" : ""} data-v-63ca1339>${ssrInterpolate(copy("ยืนยันและเผยแพร่", "Confirm and publish"))}</button></div></form>`);
			} else _push(`<!---->`);
			if (previewValue.value) {
				_push(`<section class="website-preview" data-test="website-preview-result" data-v-63ca1339><h3 data-v-63ca1339>${ssrInterpolate(copy("ตัวอย่างฉบับร่าง · ยังไม่เผยแพร่", "Draft preview · not published"))}</h3><div class="preview-brand" data-v-63ca1339>`);
				if (previewValue.value.brand.logo_url) _push(`<img${ssrRenderAttr("src", previewValue.value.brand.logo_url)}${ssrRenderAttr("alt", previewValue.value.brand.name)} data-v-63ca1339>`);
				else _push(`<strong data-v-63ca1339>${ssrInterpolate(previewValue.value.brand.name)}</strong>`);
				_push(`</div><div class="preview-hero" data-v-63ca1339>`);
				if (previewValue.value.hero.image_url) _push(`<img${ssrRenderAttr("src", previewValue.value.hero.image_url)} alt="" data-v-63ca1339>`);
				else _push(`<!---->`);
				_push(`<h4 data-v-63ca1339>${ssrInterpolate(previewValue.value.hero.title || copy("ไม่มีหัวเรื่องฮีโร่", "No hero title"))}</h4><p data-v-63ca1339>${ssrInterpolate(previewValue.value.hero.subtitle)}</p><span data-v-63ca1339>${ssrInterpolate(previewValue.value.hero.link)}</span></div><p data-v-63ca1339>${ssrInterpolate(copy("ธีม", "Theme"))}: ${ssrInterpolate(previewValue.value.appearance.theme)} · ${ssrInterpolate(copy("ภาษาเริ่มต้น", "Default language"))}: ${ssrInterpolate(previewValue.value.appearance.default_locale)}</p>`);
				if (previewValue.value.announcement.enabled) {
					_push(`<p role="status" data-v-63ca1339>${ssrInterpolate(previewValue.value.announcement.text)}`);
					if (previewValue.value.announcement.starts_at || previewValue.value.announcement.ends_at) _push(`<small data-v-63ca1339> · ${ssrInterpolate(previewValue.value.announcement.starts_at || copy("เริ่มทันที", "Now"))} → ${ssrInterpolate(previewValue.value.announcement.ends_at || copy("ไม่กำหนดวันสิ้นสุด", "No end date"))}</small>`);
					else _push(`<!---->`);
					_push(`</p>`);
				} else _push(`<!---->`);
				if (previewValue.value.maintenance.enabled) _push(`<p role="status" data-v-63ca1339>${ssrInterpolate(previewValue.value.maintenance.message)}</p>`);
				else _push(`<!---->`);
				_push(`<p data-v-63ca1339>${ssrInterpolate(copy("เมนูส่วนหัว", "Header links"))}: ${ssrInterpolate(marketLabels.value.filter(([key]) => previewValue.value.header[key]).map(([, label]) => label).join(" · ") || "—")}</p><ol data-v-63ca1339><!--[-->`);
				ssrRenderList(previewValue.value.home.sections, (section) => {
					_push(`<li class="${ssrRenderClass({ "preview-disabled": !section.enabled })}" data-v-63ca1339><strong data-v-63ca1339>${ssrInterpolate(section.title || title(section.id))}</strong>`);
					if (section.subtitle) _push(`<small data-v-63ca1339>${ssrInterpolate(section.subtitle)}</small>`);
					else _push(`<!---->`);
					_push(`<span data-v-63ca1339>${ssrInterpolate(section.enabled ? copy("แสดง", "Visible") : copy("ซ่อน", "Hidden"))}</span></li>`);
				});
				_push(`<!--]--></ol><div class="preview-markets" data-v-63ca1339><!--[-->`);
				ssrRenderList(marketLabels.value, ([key, label]) => {
					_push(`<span style="${ssrRenderStyle(previewValue.value.markets[key] ? null : { display: "none" })}" data-v-63ca1339>${ssrInterpolate(label)}</span>`);
				});
				_push(`<!--]--></div>`);
				if (previewValue.value.home.featured_game_ids.length || previewValue.value.home.featured_product_ids.length) _push(`<p data-v-63ca1339>${ssrInterpolate(copy("รายการแนะนำ", "Featured IDs"))}: ${ssrInterpolate(previewValue.value.home.featured_game_ids.join(", "))}${ssrInterpolate(previewValue.value.home.featured_game_ids.length && previewValue.value.home.featured_product_ids.length ? " · " : "")}${ssrInterpolate(previewValue.value.home.featured_product_ids.join(", "))}</p>`);
				else _push(`<!---->`);
				_push(`<p data-v-63ca1339>${ssrInterpolate([
					previewValue.value.contact.email,
					previewValue.value.contact.phone,
					...socialKeys.map((key) => previewValue.value.contact[key])
				].filter(Boolean).join(" · "))}</p><p data-v-63ca1339>${ssrInterpolate(previewValue.value.footer.text)}</p></section>`);
			} else _push(`<!---->`);
			_push(`<section class="website-history" data-v-63ca1339><h3 data-v-63ca1339>${ssrInterpolate(copy("ประวัติรุ่น", "Version history"))}</h3>`);
			if (!history.value.length) _push(`<p data-v-63ca1339>${ssrInterpolate(copy("ยังไม่มีประวัติ", "No history available"))}</p>`);
			else _push(`<!---->`);
			_push(`<!--[-->`);
			ssrRenderList(history.value, (item) => {
				_push(`<div class="website-history-row" data-v-63ca1339><span data-v-63ca1339>v${ssrInterpolate(item.version)} · ${ssrInterpolate(item.action || "saved")} · ${ssrInterpolate(item.created)} · ${ssrInterpolate(item.actor)}</span>`);
				if (item.version < version.value) _push(`<button type="button" data-test="website-rollback"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-63ca1339>${ssrInterpolate(copy("กู้คืน", "Restore"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			});
			_push(`<!--]--></section></section>`);
		};
	}
});
// src/components/WebsiteManager.vue
var _sfc_setup$8 = WebsiteManager_vue_vue_type_script_setup_true_lang_default.setup;
WebsiteManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/WebsiteManager.vue");
	return _sfc_setup$8 ? _sfc_setup$8(props, ctx) : void 0;
};
var WebsiteManager_default = /*#__PURE__*/ _plugin_vue_export_helper_default(WebsiteManager_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-63ca1339"]]);
// src/components/MarketManager.vue?vue&type=script&setup=true&lang.ts
var pageSize = 50;
var MarketManager_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "MarketManager",
	__ssrInlineRender: true,
	setup(__props) {
		const markets = [
			{
				value: "game",
				label: "เกม"
			},
			{
				value: "package",
				label: "แพ็กเกจเกม"
			},
			{
				value: "social_service",
				label: "บริการโซเชียล"
			},
			{
				value: "product",
				label: "สินค้าเกม"
			},
			{
				value: "game_account",
				label: "บัญชีเกม"
			},
			{
				value: "affiliate_gear",
				label: "อุปกรณ์เกม"
			},
			{
				value: "affiliate_membership",
				label: "สมาชิกและการสมัคร"
			}
		];
		useSession();
		const entityType = ref("game");
		const items = ref([]);
		const loading = ref(false);
		const saving = ref(null);
		const error = ref("");
		const notice = ref("");
		const reason = ref("");
		const query = ref("");
		const page = ref(1);
		const total = ref(0);
		const pages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));
		const filtered = computed(() => items.value.filter((item) => `${item.name} ${item.id} ${item.category ?? ""}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
		const toLocalInput = (value) => {
			if (!value) return null;
			const date = new Date(value);
			return (/* @__PURE__ */ new Date(date.getTime() - date.getTimezoneOffset() * 6e4)).toISOString().slice(0, 16);
		};
		async function load() {
			loading.value = true;
			error.value = "";
			notice.value = "";
			items.value = [];
			try {
				const params = new URLSearchParams({
					entity_type: entityType.value,
					q: query.value.trim(),
					page: String(page.value),
					page_size: String(pageSize)
				});
				const response = await api(`merchandising/items?${params}`);
				total.value = response.total;
				items.value = response.items.map((item) => {
					const localSchedule = toLocalInput(item.visible_from);
					return {
						...item,
						original_visible_from: item.visible_from,
						original_visible_from_local: localSchedule,
						visible_from: localSchedule
					};
				});
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		}
		onMounted(load);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-4",
				"aria-labelledby": "market-manager-title"
			}, _attrs))}><div class="section-heading"><div><h2 id="market-manager-title">จัดการรายการตลาด</h2><p>ปรับการแสดงผลของรายการที่ผ่านการตรวจและอนุมัติแล้ว</p></div><button type="button"${ssrIncludeBooleanAttr(loading.value) ? " disabled" : ""}>โหลดใหม่</button></div><div class="commerce-toolbar grid gap-3 sm:grid-cols-2"><label>ตลาด<select${ssrIncludeBooleanAttr(loading.value || !!saving.value) ? " disabled" : ""}><!--[-->`);
			ssrRenderList(markets, (market) => {
				_push(`<option${ssrRenderAttr("value", market.value)}${ssrIncludeBooleanAttr(Array.isArray(entityType.value) ? ssrLooseContain(entityType.value, market.value) : ssrLooseEqual(entityType.value, market.value)) ? " selected" : ""}>${ssrInterpolate(market.label)}</option>`);
			});
			_push(`<!--]--></select></label><label>ค้นหารายการ<input${ssrRenderAttr("value", query.value)} type="search" autocomplete="off"></label></div><button type="button"${ssrIncludeBooleanAttr(loading.value) ? " disabled" : ""}>ค้นหา</button><label>เหตุผลการเปลี่ยนแปลง<input${ssrRenderAttr("value", reason.value)} minlength="10" maxlength="1000" required placeholder="ระบุเหตุผลอย่างน้อย 10 ตัวอักษร"></label>`);
			if (loading.value) _push(`<p role="status">กำลังโหลดรายการตลาด…</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status">${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			if (!loading.value && !filtered.value.length) _push(`<p role="status">ไม่พบรายการตลาด</p>`);
			else _push(`<!---->`);
			_push(`<div class="section-heading" aria-label="เปลี่ยนหน้ารายการ"><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value <= 1) ? " disabled" : ""}>ก่อนหน้า</button><span>หน้า ${ssrInterpolate(page.value)} / ${ssrInterpolate(pages.value)} · ${ssrInterpolate(total.value)} รายการ</span><button type="button"${ssrIncludeBooleanAttr(loading.value || page.value >= pages.value) ? " disabled" : ""}>ถัดไป</button></div><!--[-->`);
			ssrRenderList(filtered.value, (item) => {
				_push(`<div class="surface space-y-3 p-4"${ssrRenderAttr("data-item", item.id)}><div class="section-heading"><div><h3>${ssrInterpolate(item.name)}</h3><small>#${ssrInterpolate(item.id)} · ${ssrInterpolate(item.gate === "eligible" ? "ผ่านเกณฑ์เผยแพร่" : "รอตรวจหรือยังไม่เผยแพร่")}</small></div><button type="button"${ssrIncludeBooleanAttr(saving.value === item.id || item.gate !== "eligible" || reason.value.trim().length < 10) ? " disabled" : ""}>${ssrInterpolate(saving.value === item.id ? "กำลังบันทึก…" : "บันทึก")}</button></div><div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", item.visible, void 0)} type="checkbox"${ssrIncludeBooleanAttr(item.gate !== "eligible") ? " disabled" : ""}> แสดงในตลาด</label><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", item.featured, void 0)} type="checkbox"${ssrIncludeBooleanAttr(item.gate !== "eligible") ? " disabled" : ""}> รายการแนะนำ</label><label>หมวดหมู่<input${ssrRenderAttr("value", item.override_category)} maxlength="100" placeholder="ใช้หมวดหมู่เดิม"></label><label>ลำดับแสดง<input${ssrRenderAttr("value", item.sort_order)} type="number" min="-100000" max="100000"></label></div><label>เริ่มแสดงตามเวลา<input${ssrRenderAttr("value", item.visible_from)} type="datetime-local"${ssrIncludeBooleanAttr(item.gate !== "eligible") ? " disabled" : ""}></label></div>`);
			});
			_push(`<!--]--></section>`);
		};
	}
});
// src/components/MarketManager.vue
var _sfc_setup$7 = MarketManager_vue_vue_type_script_setup_true_lang_default.setup;
MarketManager_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/MarketManager.vue");
	return _sfc_setup$7 ? _sfc_setup$7(props, ctx) : void 0;
};
var MarketManager_default = MarketManager_vue_vue_type_script_setup_true_lang_default;
// src/components/SafeRichContent.vue?vue&type=script&setup=true&lang.ts
var SafeRichContent_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "SafeRichContent",
	__ssrInlineRender: true,
	props: { source: {} },
	setup(__props) {
		const props = __props;
		function escapeHtml(value) {
			return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
		}
		function inline(value) {
			return escapeHtml(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
		}
		const html = computed(() => {
			const lines = props.source.split(/\r?\n/);
			const blocks = [];
			for (let index = 0; index < lines.length;) {
				const line = lines[index] ?? "";
				if (!line.trim()) {
					index += 1;
					continue;
				}
				const heading = line.match(/^(#{1,3})\s+(.+)$/);
				if (heading) {
					const level = heading[1].length + 1;
					blocks.push(`<h${level}>${inline(heading[2])}</h${level}>`);
					index += 1;
					continue;
				}
				if (/^\s*-\s+/.test(line)) {
					const items = [];
					while (index < lines.length && /^\s*-\s+/.test(lines[index] ?? "")) {
						items.push(`<li>${inline((lines[index] ?? "").replace(/^\s*-\s+/, ""))}</li>`);
						index += 1;
					}
					blocks.push(`<ul>${items.join("")}</ul>`);
					continue;
				}
				blocks.push(`<p>${inline(line)}</p>`);
				index += 1;
			}
			return blocks.join("");
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "safe-rich-content" }, _attrs))}>${html.value ?? ""}</div>`);
		};
	}
});
// src/components/SafeRichContent.vue
var _sfc_setup$6 = SafeRichContent_vue_vue_type_script_setup_true_lang_default.setup;
SafeRichContent_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/SafeRichContent.vue");
	return _sfc_setup$6 ? _sfc_setup$6(props, ctx) : void 0;
};
var SafeRichContent_default = SafeRichContent_vue_vue_type_script_setup_true_lang_default;
// src/components/ContentStudio.vue?vue&type=script&setup=true&lang.ts
var ContentStudio_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ContentStudio",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const rows = ref([]);
		const revisions = ref([]);
		ref(null);
		const selected = ref();
		const busy = ref(false);
		const error = ref("");
		const notice = ref("");
		const preview = ref(false);
		const query = ref("");
		const form = reactive({
			slug: "",
			kind: "news",
			data_source: "MANUAL",
			proof: "",
			title: "",
			summary: "",
			body: "",
			image_url: "",
			image_alt: "",
			source_url: "",
			source_owner: "",
			license_note: "",
			translations_json: "{}",
			region: "",
			starts_at: "",
			ends_at: "",
			publish_at: ""
		});
		const canEdit = computed(() => session.account?.permissions.some((p) => ["catalog", "support"].includes(p)) === true);
		const canPublish = computed(() => session.account?.permissions.includes("publish") === true);
		const canManageKind = (kind) => session.account?.permissions.includes(kind === "faq" || kind === "help" ? "support" : "catalog") === true;
		const visible = computed(() => rows.value.filter((row) => canManageKind(row.kind) && `${row.title} ${row.slug} ${row.kind}`.toLowerCase().includes(query.value.toLowerCase())));
		const selectedItem = computed(() => rows.value.find((item) => item.id === selected.value));
		const selectedKind = computed(() => selectedItem.value?.kind || form.kind);
		const canManageSelected = computed(() => canManageKind(selectedKind.value));
		const editable = computed(() => canManageSelected.value && (!selectedItem.value || selectedItem.value.status === "draft"));
		const canReview = computed(() => !!selectedItem.value && selectedItem.value.status === "draft" && canManageSelected.value);
		const canApproveRights = computed(() => !!selectedItem.value && selectedItem.value.status === "review" && !selectedItem.value.rights_verified && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id);
		const canPublishItem = computed(() => !!selectedItem.value && selectedItem.value.status === "review" && selectedItem.value.rights_verified && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id);
		const canSchedule = computed(() => canPublishItem.value && !!form.publish_at && new Date(form.publish_at).getTime() > Date.now());
		const canPromote = computed(() => !!selectedItem.value && selectedItem.value.status === "draft" && selectedItem.value.data_source === "SIMULATED" && !!form.proof.trim() && /^https:\/\//i.test(form.proof) && canPublish.value && canManageSelected.value && selectedItem.value.author_id !== session.account?.id);
		async function load() {
			rows.value = (await api("studio/items")).items;
		}
		function isPublicNow(item) {
			const now = Date.now();
			return item.rights_verified && ["published", "scheduled"].includes(item.status) && !!item.publish_at && new Date(item.publish_at).getTime() <= now && (!item.starts_at || new Date(item.starts_at).getTime() <= now) && (!item.ends_at || new Date(item.ends_at).getTime() > now);
		}
		onMounted(async () => {
			try {
				await load();
			} catch (e) {
				error.value = e.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "studio surface space-y-3",
				"aria-labelledby": "studio-title"
			}, _attrs))} data-v-8d795150><header class="section-heading" data-v-8d795150><div data-v-8d795150><p class="eyebrow" data-v-8d795150>CONTENT MANAGEMENT</p><h2 id="studio-title" data-v-8d795150>Content Studio</h2></div><button type="button"${ssrIncludeBooleanAttr(busy.value || !canEdit.value) ? " disabled" : ""} data-v-8d795150>สร้างเนื้อหา</button></header><p data-v-8d795150>เนื้อหาจริงต้องระบุแหล่งที่มา เจ้าของและสิทธิ์ก่อนส่งตรวจ ตัวอย่างทดสอบไม่สามารถเผยแพร่ได้</p>`);
			if (error.value) _push(`<p role="alert" data-v-8d795150>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-8d795150>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			_push(`<label data-v-8d795150>ค้นหา<input${ssrRenderAttr("value", query.value)} type="search" data-v-8d795150></label><div class="studio-items" data-v-8d795150><!--[-->`);
			ssrRenderList(visible.value, (item) => {
				_push(`<div class="studio-item" data-v-8d795150><button type="button"${ssrRenderAttr("aria-pressed", selected.value === item.id)} data-v-8d795150><b data-v-8d795150>${ssrInterpolate(item.title)} `);
				if (item.data_source === "SIMULATED") _push(`<span class="simulated-badge" data-v-8d795150>SIMULATED EXAMPLE</span>`);
				else _push(`<!---->`);
				_push(`</b><small data-v-8d795150>${ssrInterpolate(item.kind)} · ${ssrInterpolate(item.status)} · ${ssrInterpolate(item.rights_verified ? "สิทธิ์ตรวจแล้ว" : "รอตรวจสิทธิ์")}</small></button>`);
				if (isPublicNow(item)) _push(ssrRenderComponent(LocaleLink_default, { to: "/pages/" + item.slug }, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`เปิดหน้าสาธารณะ`);
						else return [createTextVNode("เปิดหน้าสาธารณะ")];
					}),
					_: 2
				}, _parent));
				else _push(`<!---->`);
				_push(`</div>`);
			});
			_push(`<!--]--></div><form class="studio-form" data-v-8d795150><label data-v-8d795150>ประเภท<select${ssrIncludeBooleanAttr(!!selected.value || !editable.value) ? " disabled" : ""} data-v-8d795150><option value="news" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "news") : ssrLooseEqual(form.kind, "news")) ? " selected" : ""}>ข่าว</option><option value="skin" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "skin") : ssrLooseEqual(form.kind, "skin")) ? " selected" : ""}>สกิน</option><option value="event" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "event") : ssrLooseEqual(form.kind, "event")) ? " selected" : ""}>อีเวนต์</option><option value="promotion" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "promotion") : ssrLooseEqual(form.kind, "promotion")) ? " selected" : ""}>โปรโมชัน</option><option value="faq" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "faq") : ssrLooseEqual(form.kind, "faq")) ? " selected" : ""}>FAQ</option><option value="help" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "help") : ssrLooseEqual(form.kind, "help")) ? " selected" : ""}>คู่มือช่วยเหลือ</option><option value="page" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "page") : ssrLooseEqual(form.kind, "page")) ? " selected" : ""}>หน้าเพจ</option><option value="banner" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.kind) ? ssrLooseContain(form.kind, "banner") : ssrLooseEqual(form.kind, "banner")) ? " selected" : ""}>แบนเนอร์</option></select></label><label data-v-8d795150>แหล่งเนื้อหา<select${ssrIncludeBooleanAttr(!!selected.value || !editable.value) ? " disabled" : ""} data-v-8d795150><option value="MANUAL" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.data_source) ? ssrLooseContain(form.data_source, "MANUAL") : ssrLooseEqual(form.data_source, "MANUAL")) ? " selected" : ""}>MANUAL · เนื้อหาจากแหล่งจริง</option><option value="SIMULATED" data-v-8d795150${ssrIncludeBooleanAttr(Array.isArray(form.data_source) ? ssrLooseContain(form.data_source, "SIMULATED") : ssrLooseEqual(form.data_source, "SIMULATED")) ? " selected" : ""}>SIMULATED · ตัวอย่างติดป้าย</option></select></label><label data-v-8d795150>Slug<input${ssrRenderAttr("value", form.slug)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxlength="100" data-v-8d795150></label><label data-v-8d795150>หัวข้อ<input${ssrRenderAttr("value", form.title)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} required minlength="2" maxlength="180" data-v-8d795150></label><label data-v-8d795150>สรุป<textarea${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} maxlength="500" data-v-8d795150>${ssrInterpolate(form.summary)}</textarea></label><label class="studio-body-editor" data-v-8d795150>เนื้อหา (Markdown แบบปลอดภัย) <div class="format-tools" role="group" aria-label="เครื่องมือจัดรูปแบบเนื้อหา" data-v-8d795150><button type="button"${ssrIncludeBooleanAttr(!editable.value) ? " disabled" : ""} aria-label="ตัวหนา" data-v-8d795150><strong data-v-8d795150>B</strong></button><button type="button"${ssrIncludeBooleanAttr(!editable.value) ? " disabled" : ""} aria-label="ตัวเอียง" data-v-8d795150><em data-v-8d795150>I</em></button><button type="button"${ssrIncludeBooleanAttr(!editable.value) ? " disabled" : ""} aria-label="หัวข้อย่อย" data-v-8d795150>หัวข้อย่อย</button><button type="button"${ssrIncludeBooleanAttr(!editable.value) ? " disabled" : ""} aria-label="รายการหัวข้อย่อย" data-v-8d795150>รายการ</button></div><textarea${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} required minlength="1" maxlength="50000" rows="6" aria-describedby="studio-markdown-help" data-v-8d795150>${ssrInterpolate(form.body)}</textarea><small id="studio-markdown-help" data-v-8d795150>รองรับหัวข้อ, รายการ, ตัวหนา และตัวเอียง; HTML ที่วางลงมาจะแสดงเป็นข้อความ</small></label><label data-v-8d795150>URL ภาพทางการ<input${ssrRenderAttr("value", form.image_url)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} type="url" data-v-8d795150></label><label data-v-8d795150>คำอธิบายภาพ<input${ssrRenderAttr("value", form.image_alt)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} maxlength="180" data-v-8d795150></label><label data-v-8d795150>URL แหล่งที่มา<input${ssrRenderAttr("value", form.source_url)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} type="url" required data-v-8d795150></label><label data-v-8d795150>เจ้าของเนื้อหา<input${ssrRenderAttr("value", form.source_owner)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} required minlength="2" maxlength="180" data-v-8d795150></label><label data-v-8d795150>ใบอนุญาต / หลักฐานสิทธิ์<textarea${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} required minlength="10" maxlength="1000" data-v-8d795150>${ssrInterpolate(form.license_note)}</textarea></label><label data-v-8d795150>คำแปล JSON สำหรับ th, en, zh-hans, zh-hant, ja, ko, id, ms, vi, es, pt, fr, de, ar<textarea${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} rows="5" placeholder="{&quot;en&quot;:{&quot;title&quot;:&quot;Title&quot;,&quot;summary&quot;:&quot;Summary&quot;,&quot;body&quot;:&quot;Text&quot;}}" data-v-8d795150>${ssrInterpolate(form.translations_json)}</textarea></label><label data-v-8d795150>ภูมิภาค<input${ssrRenderAttr("value", form.region)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} maxlength="80" data-v-8d795150></label><label data-v-8d795150>เริ่มแสดง<input${ssrRenderAttr("value", form.starts_at)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} type="datetime-local" data-v-8d795150></label><label data-v-8d795150>สิ้นสุด<input${ssrRenderAttr("value", form.ends_at)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} type="datetime-local" data-v-8d795150></label><label data-v-8d795150>กำหนดเผยแพร่<input${ssrRenderAttr("value", form.publish_at)}${ssrIncludeBooleanAttr(!editable.value) ? " readonly" : ""} type="datetime-local" data-v-8d795150></label><div class="studio-actions" data-v-8d795150><button class="primary" type="submit"${ssrIncludeBooleanAttr(busy.value || !editable.value) ? " disabled" : ""} data-v-8d795150>บันทึกฉบับร่าง</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !selected.value || !canManageSelected.value) ? " disabled" : ""} data-v-8d795150>ดูตัวอย่าง</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canReview.value) ? " disabled" : ""} data-v-8d795150>ส่งตรวจ</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canApproveRights.value) ? " disabled" : ""} data-v-8d795150>รับรองสิทธิ์</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canPublishItem.value) ? " disabled" : ""} data-v-8d795150>เผยแพร่</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canSchedule.value) ? " disabled" : ""} data-v-8d795150>ตั้งเวลาเผยแพร่</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canPublish.value || !canManageSelected.value || !selectedItem.value || !["published", "scheduled"].includes(selectedItem.value.status)) ? " disabled" : ""} data-v-8d795150>เก็บถาวร</button><button type="button"${ssrIncludeBooleanAttr(busy.value || !canPublish.value || !canManageSelected.value || selectedItem.value?.status !== "archived") ? " disabled" : ""} data-v-8d795150>กู้คืนฉบับเผยแพร่</button></div>`);
			if (selectedItem.value?.data_source === "SIMULATED") _push(`<fieldset class="studio-promotion" data-v-8d795150><legend data-v-8d795150>ตรวจหลักฐานเพื่อส่งเสริม</legend><label data-v-8d795150>URL หลักฐานสาธารณะ<input${ssrRenderAttr("value", form.proof)} type="url" maxlength="1000"${ssrIncludeBooleanAttr(selectedItem.value.source_evidence !== null) ? " readonly" : ""} data-v-8d795150></label><button type="button"${ssrIncludeBooleanAttr(busy.value || !canPromote.value) ? " disabled" : ""} data-v-8d795150>ส่งเสริมจาก SIMULATED เป็น MANUAL</button><p data-v-8d795150>ระบุ URL หลักฐานก่อนส่งเสริมเท่านั้น; การบันทึกฉบับร่างไม่ต้องใช้หลักฐาน ส่วนหลังส่งเสริมจะกลับไปตรวจสิทธิ์ก่อนเผยแพร่</p></fieldset>`);
			else _push(`<!---->`);
			_push(`</form>`);
			if (preview.value) {
				_push(`<article class="studio-preview" aria-label="ตัวอย่างเนื้อหา" data-v-8d795150><p data-v-8d795150>${ssrInterpolate(form.kind)} · ${ssrInterpolate(form.slug)}</p><h3 data-v-8d795150>${ssrInterpolate(form.title)}</h3><p data-v-8d795150>${ssrInterpolate(form.summary)}</p>`);
				if (form.image_url) _push(`<img${ssrRenderAttr("src", form.image_url)}${ssrRenderAttr("alt", form.image_alt)} data-v-8d795150>`);
				else _push(`<!---->`);
				_push(ssrRenderComponent(SafeRichContent_default, { source: form.body }, null, _parent));
				_push(`<a${ssrRenderAttr("href", form.source_url)} target="_blank" rel="noopener noreferrer" data-v-8d795150>แหล่งที่มา</a></article>`);
			} else _push(`<!---->`);
			if (selected.value) {
				_push(`<section class="studio-history" aria-labelledby="studio-history-title" data-v-8d795150><h3 id="studio-history-title" data-v-8d795150>ประวัติการแก้ไข</h3>`);
				if (!revisions.value.length) _push(`<p data-v-8d795150>ยังไม่มีประวัติการแก้ไข</p>`);
				else {
					_push(`<ol data-v-8d795150><!--[-->`);
					ssrRenderList(revisions.value, (revision, index) => {
						_push(`<li data-v-8d795150><time${ssrRenderAttr("datetime", revision.created_at)} data-v-8d795150>${ssrInterpolate(new Date(revision.created_at).toLocaleString())}</time> · ${ssrInterpolate(revision.action)} · ผู้ดำเนินการ ${ssrInterpolate(revision.actor_id)}<details data-v-8d795150><summary data-v-8d795150>ดูฉบับก่อนหน้า</summary><strong data-v-8d795150>${ssrInterpolate(revision.snapshot.title)}</strong><p data-v-8d795150>${ssrInterpolate(revision.snapshot.summary)}</p><pre data-v-8d795150>${ssrInterpolate(revision.snapshot.body)}</pre></details></li>`);
					});
					_push(`<!--]--></ol>`);
				}
				_push(`</section>`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/ContentStudio.vue
var _sfc_setup$5 = ContentStudio_vue_vue_type_script_setup_true_lang_default.setup;
ContentStudio_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ContentStudio.vue");
	return _sfc_setup$5 ? _sfc_setup$5(props, ctx) : void 0;
};
var ContentStudio_default = /*#__PURE__*/ _plugin_vue_export_helper_default(ContentStudio_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-8d795150"]]);
// src/components/BusinessSettings.vue?vue&type=script&setup=true&lang.ts
var BusinessSettings_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "BusinessSettings",
	__ssrInlineRender: true,
	setup(__props) {
		const session = useSession();
		const canManage = computed(() => session.account?.permissions?.includes("finance") ?? false);
		const settings = reactive({
			minimum_markup_bps: 0,
			checkout_fee_bps: 0,
			checkin_points: 1,
			referral_points: 1,
			refund_window_hours: 72,
			notify_restock: true,
			notify_new_products: true,
			notify_price_changes: true,
			notify_promotions: true,
			notify_game_updates: true,
			affiliate_enabled: true
		});
		const revision = ref(0);
		const audit = ref([]);
		const preview = ref();
		const selectedAudit = ref(null);
		const confirm = ref(false);
		const rollbackConfirm = ref(false);
		const busy = ref(false);
		const error = ref("");
		const status = ref("");
		watch(settings, () => {
			preview.value = void 0;
			confirm.value = false;
		}, { flush: "sync" });
		watch(selectedAudit, () => {
			rollbackConfirm.value = false;
		});
		async function load() {
			if (!canManage.value) return;
			busy.value = true;
			error.value = "";
			try {
				const result = await api("admin-center/business-settings");
				Object.assign(settings, result.settings);
				revision.value = result.revision;
				audit.value = result.audit;
				preview.value = void 0;
				confirm.value = false;
				rollbackConfirm.value = false;
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface business-settings space-y-5",
				"aria-labelledby": "business-settings-title"
			}, _attrs))}><header class="space-y-2"><h1 id="business-settings-title">Business settings</h1><p>Revision ${ssrInterpolate(revision.value)} · Changes affect new activity only. Existing orders and receipts are not rewritten.</p></header>`);
			if (!canManage.value) _push(`<p role="alert">Finance permission is required to view or change these settings.</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (canManage.value) _push(`<form class="space-y-5"><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="space-y-3"><legend>Prices and checkout</legend><label>Minimum markup for cost based pricing (basis points) <input${ssrRenderAttr("value", settings.minimum_markup_bps)} type="number" min="0" max="100000" step="1" required></label><label>Checkout fee (basis points) <input${ssrRenderAttr("value", settings.checkout_fee_bps)} type="number" min="0" max="2000" step="1" required></label><p>The fee is added to new cart quotes and allocated to their order lines. Any future refund returns the full line total, including its fee.</p></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="space-y-3"><legend>Loyalty points</legend><label>Points per completed check-in <input${ssrRenderAttr("value", settings.checkin_points)} type="number" min="0" max="100" step="1" required></label><label>Points per referred account <input${ssrRenderAttr("value", settings.referral_points)} type="number" min="0" max="100" step="1" required></label><p>These points are informational and have no cash value or redemption path. Membership discounts and coupons remain managed in their existing sections.</p></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="space-y-3"><legend>Refund review guidance</legend><label>Suggested review window (hours) <input${ssrRenderAttr("value", settings.refund_window_hours)} type="number" min="1" max="720" step="1" required></label><p>This only flags older requests for staff review. It never blocks a refund request or repayment and does not change existing orders.</p></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="space-y-2"><legend>In app notification categories</legend><label><input${ssrRenderDynamicModel("checkbox", settings.notify_restock, void 0)} type="checkbox"> Product restock</label><label><input${ssrRenderDynamicModel("checkbox", settings.notify_new_products, void 0)} type="checkbox"> New products</label><label><input${ssrRenderDynamicModel("checkbox", settings.notify_price_changes, void 0)} type="checkbox"> Price changes</label><label><input${ssrRenderDynamicModel("checkbox", settings.notify_promotions, void 0)} type="checkbox"> Promotions</label><label><input${ssrRenderDynamicModel("checkbox", settings.notify_game_updates, void 0)} type="checkbox"> Game updates and reminders</label></fieldset><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} class="space-y-2"><legend>Affiliate storefront</legend><label><input${ssrRenderDynamicModel("checkbox", settings.affiliate_enabled, void 0)} type="checkbox"> Show approved affiliate offers in public storefronts</label></fieldset><button class="primary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>Preview changes</button></form>`);
			else _push(`<!---->`);
			if (preview.value) {
				_push(`<section class="space-y-3" aria-label="Business settings preview"><h2>Review these changes before saving</h2><ul><!--[-->`);
				ssrRenderList(preview.value.changes, (change) => {
					_push(`<li>${ssrInterpolate(change.field)}: ${ssrInterpolate(change.before)} → ${ssrInterpolate(change.after)}</li>`);
				});
				_push(`<!--]--></ul><label><input${ssrRenderDynamicModel("checkbox", confirm.value, void 0)} type="checkbox"> I confirm this settings change and its effect on future activity.</label><button class="primary"${ssrIncludeBooleanAttr(busy.value || !confirm.value) ? " disabled" : ""}>Confirm and save</button></section>`);
			} else _push(`<!---->`);
			if (canManage.value && audit.value.length) {
				_push(`<section class="space-y-3" aria-label="Business settings audit history"><h2>Recent changes</h2><label>Restore a previous revision <select><option${ssrRenderAttr("value", null)}${ssrIncludeBooleanAttr(Array.isArray(selectedAudit.value) ? ssrLooseContain(selectedAudit.value, null) : ssrLooseEqual(selectedAudit.value, null)) ? " selected" : ""}>Choose an audited change</option><!--[-->`);
				ssrRenderList(audit.value, (row) => {
					_push(`<option${ssrRenderAttr("value", row.id)}${ssrIncludeBooleanAttr(Array.isArray(selectedAudit.value) ? ssrLooseContain(selectedAudit.value, row.id) : ssrLooseEqual(selectedAudit.value, row.id)) ? " selected" : ""}>Revision ${ssrInterpolate(row.revision)} · ${ssrInterpolate(row.action)} · ${ssrInterpolate(row.created_at)}</option>`);
				});
				_push(`<!--]--></select></label>`);
				if (selectedAudit.value) _push(`<label><input${ssrRenderDynamicModel("checkbox", rollbackConfirm.value, void 0)} type="checkbox"> Confirm restoration; this creates a new revision and preserves the audit history.</label>`);
				else _push(`<!---->`);
				if (selectedAudit.value) _push(`<button${ssrIncludeBooleanAttr(busy.value || !rollbackConfirm.value) ? " disabled" : ""}>Restore selected settings</button>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (canManage.value) _push(`<button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>Refresh settings</button>`);
			else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/BusinessSettings.vue
var _sfc_setup$4 = BusinessSettings_vue_vue_type_script_setup_true_lang_default.setup;
BusinessSettings_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/BusinessSettings.vue");
	return _sfc_setup$4 ? _sfc_setup$4(props, ctx) : void 0;
};
var BusinessSettings_default = BusinessSettings_vue_vue_type_script_setup_true_lang_default;
// src/components/ProviderOperations.vue?vue&type=script&setup=true&lang.ts
var ProviderOperations_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "ProviderOperations",
	__ssrInlineRender: true,
	setup(__props) {
		useSession();
		const snapshot = ref();
		const error = ref("");
		const status = ref("");
		const busy = ref(false);
		const intervals = ref({
			"24term": 60,
			"24social": 60
		});
		const schedules = ref({
			"24term": false,
			"24social": false
		});
		async function load() {
			error.value = "";
			try {
				snapshot.value = await api("admin-center/provider-operations");
				for (const provider of snapshot.value.providers) {
					intervals.value[provider.id] = provider.interval_minutes ?? 60;
					schedules.value[provider.id] = provider.schedule_enabled === true;
				}
			} catch (failure) {
				error.value = failure.message;
			}
		}
		onMounted(() => load());
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "surface space-y-5",
				"aria-labelledby": "provider-operations-title"
			}, _attrs))}><header class="flex flex-wrap items-center justify-between gap-3"><div><h2 id="provider-operations-title">ระบบผู้ให้บริการ</h2><p>สถานะจากการตั้งค่าในเครื่องและประวัติฐานข้อมูล · ${ssrInterpolate(snapshot.value?.mode ?? "กำลังโหลด")}</p></div><button type="button"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""}>โหลดสถานะ</button></header>`);
			if (error.value) _push(`<p role="alert">${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status">${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (snapshot.value) _push(`<p class="text-sm">ข้อมูลนี้อ่านจากระบบในเครื่อง ไม่มีการเรียก Provider สด</p>`);
			else _push(`<!---->`);
			if (snapshot.value) {
				_push(`<div class="grid gap-4 lg:grid-cols-2"><!--[-->`);
				ssrRenderList(snapshot.value.providers, (provider) => {
					_push(`<article class="surface space-y-3"><h3>${ssrInterpolate(provider.name)} · ${ssrInterpolate(provider.id)}</h3><dl class="grid grid-cols-2 gap-2"><dt>Credential</dt><dd>${ssrInterpolate(provider.configured ? "ตั้งค่าแล้ว" : "ยังไม่ตั้งค่า")}</dd><dt>สิทธิ์อ่าน</dt><dd>${ssrInterpolate(provider.enabled ? "เปิด" : "ปิด")}</dd><dt>การส่งคำขอ</dt><dd>ปิดในหน้านี้</dd><dt>สถานะการเชื่อมต่อจากประวัติ</dt><dd>${ssrInterpolate(provider.health)}</dd><dt>ซิงก์ล่าสุด</dt><dd>${ssrInterpolate(provider.last_sync ?? "ยังไม่มีข้อมูล")} · ${ssrInterpolate(provider.last_sync_outcome ?? "—")}</dd><dt>รอบตามตารางล่าสุด</dt><dd>${ssrInterpolate(provider.last_attempt_at ?? "ยังไม่มีข้อมูล")}</dd><dt>ผลล่าสุด</dt><dd>${ssrInterpolate(provider.last_outcome ?? "ยังไม่มีข้อมูล")}</dd><dt>รอบถัดไป</dt><dd>${ssrInterpolate(provider.next_run_at ?? "ยังไม่กำหนด")}</dd></dl>`);
					if (["24term", "24social"].includes(provider.id)) _push(`<form class="flex flex-wrap items-end gap-3"><label class="inline-choice"><input${ssrRenderDynamicModel("checkbox", schedules.value[provider.id], void 0)} type="checkbox"${ssrIncludeBooleanAttr(busy.value || !provider.schedule_enabled && (!provider.configured || !provider.enabled)) ? " disabled" : ""}> เปิดตารางซิงก์</label><label>ช่วงเวลา (นาที)<input${ssrRenderAttr("value", intervals.value[provider.id])} type="number" min="5" max="1440" step="1" required${ssrIncludeBooleanAttr(busy.value || schedules.value[provider.id] && (!provider.configured || !provider.enabled)) ? " disabled" : ""}></label><button type="submit"${ssrIncludeBooleanAttr(busy.value || schedules.value[provider.id] && (!provider.configured || !provider.enabled)) ? " disabled" : ""}>บันทึกตาราง</button></form>`);
					else _push(`<!---->`);
					_push(`<h4>ประวัติซิงก์</h4><ul><!--[-->`);
					ssrRenderList(snapshot.value.sync[provider.id] ?? [], (entry, index) => {
						_push(`<li>${ssrInterpolate(entry.created)} · ${ssrInterpolate(entry.action)} · ${ssrInterpolate(entry.outcome)}</li>`);
					});
					_push(`<!--]-->`);
					if (!snapshot.value.sync[provider.id]?.length) _push(`<li>ยังไม่มีประวัติ</li>`);
					else _push(`<!---->`);
					_push(`</ul></article>`);
				});
				_push(`<!--]--></div>`);
			} else _push(`<!---->`);
			if (snapshot.value) {
				_push(`<div class="grid gap-4 lg:grid-cols-2"><section><h3>การเปลี่ยนแปลงราคา</h3><ul><!--[-->`);
				ssrRenderList(snapshot.value.price_changes, (entry, index) => {
					_push(`<li>${ssrInterpolate(entry.created)} · ${ssrInterpolate(entry.provider)} · #${ssrInterpolate(entry.item)} · ${ssrInterpolate(entry.previous ?? "—")} → ${ssrInterpolate(entry.current ?? "—")}</li>`);
				});
				_push(`<!--]-->`);
				if (!snapshot.value.price_changes.length) _push(`<li>ยังไม่มีประวัติราคา</li>`);
				else _push(`<!---->`);
				_push(`</ul></section><section><h3>ประวัติข้อผิดพลาด</h3><ul><!--[-->`);
				ssrRenderList(snapshot.value.errors, (entry, index) => {
					_push(`<li>${ssrInterpolate(entry.created)} · ${ssrInterpolate(entry.provider)} · ${ssrInterpolate(entry.action)} · ${ssrInterpolate(entry.outcome)}</li>`);
				});
				_push(`<!--]-->`);
				if (!snapshot.value.errors.length) _push(`<li>ไม่พบข้อผิดพลาด</li>`);
				else _push(`<!---->`);
				_push(`</ul></section></div>`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/ProviderOperations.vue
var _sfc_setup$3 = ProviderOperations_vue_vue_type_script_setup_true_lang_default.setup;
ProviderOperations_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/ProviderOperations.vue");
	return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
var ProviderOperations_default = ProviderOperations_vue_vue_type_script_setup_true_lang_default;
// src/components/DataSources.vue?vue&type=script&setup=true&lang.ts
var DataSources_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "DataSources",
	__ssrInlineRender: true,
	setup(__props) {
		const { locale } = useI18n();
		useSession();
		const isThai = computed(() => String(locale.value).startsWith("th"));
		const text = (th, en) => isThai.value ? th : en;
		const data = ref();
		const busy = ref(false);
		const saving = ref(false);
		const error = ref("");
		const notice = ref("");
		const entity = ref("");
		const sourceType = ref("");
		const status = ref("");
		const issue = ref("");
		const query = ref("");
		const applied = ref({
			entity: "",
			source_type: "",
			status: "",
			issue: "",
			q: ""
		});
		const page = ref(1);
		const pageSize = ref(25);
		const editor = ref();
		const sampleKind = ref("news");
		const title = ref("");
		const description = ref("");
		const price = ref("");
		const gameId = ref("");
		const reason = ref("");
		const confirmed = ref(false);
		const chosenPolicy = ref("PRESERVE");
		const convertedId = ref("");
		const history = ref();
		const lastPage = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / pageSize.value)));
		const rowIsSample = (row) => row.source_type === "SIMULATED" && [
			"game_account",
			"affiliate_gear",
			"affiliate_membership",
			"news",
			"skin",
			"event",
			"promotion"
		].includes(row.entity_type);
		const supportsPolicy = (row) => row.policy !== null && ["game", "package"].includes(row.entity_type);
		const requestQuery = () => new URLSearchParams({
			entity_type: applied.value.entity,
			source_type: applied.value.source_type,
			status: applied.value.status,
			issue: applied.value.issue,
			q: applied.value.q,
			page: String(page.value),
			page_size: String(pageSize.value)
		}).toString();
		async function load() {
			busy.value = true;
			error.value = "";
			try {
				data.value = await api("admin-center/sources?" + requestQuery());
			} catch (failure) {
				error.value = failure.message;
				data.value = void 0;
			} finally {
				busy.value = false;
			}
		}
		function date(value) {
			return value ? new Intl.DateTimeFormat(isThai.value ? "th-TH" : "en", {
				dateStyle: "medium",
				timeStyle: "short",
				timeZone: "UTC"
			}).format(new Date(value)) : "—";
		}
		function labelEntity(value) {
			return value.replaceAll("_", " ");
		}
		onMounted(load);
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "source-panel",
				"aria-labelledby": "data-sources-title"
			}, _attrs))} data-v-8f842a4c><header class="source-heading" data-v-8f842a4c><div data-v-8f842a4c><p class="source-eyebrow" data-v-8f842a4c>${ssrInterpolate(text("ตรวจสอบที่มา · นโยบาย · รายการจำลอง", "Provenance · policy · simulated records"))}</p><h2 id="data-sources-title" data-testid="data-sources-title" data-v-8f842a4c>${ssrInterpolate(text("แหล่งข้อมูล", "Data sources"))}</h2><p data-v-8f842a4c>${ssrInterpolate(text("ค่า LIVE จะแสดงเฉพาะเมื่อระบบยืนยันแหล่งข้อมูลแล้วเท่านั้น", "LIVE is shown only when provenance is established by the system."))}</p></div><button type="button" data-testid="source-new" data-v-8f842a4c>${ssrInterpolate(text("เพิ่มรายการจำลอง", "New simulated record"))}</button></header>`);
			if (error.value) {
				_push(`<p role="alert" class="source-alert" data-v-8f842a4c>${ssrInterpolate(error.value)} `);
				if (!data.value) _push(`<button type="button" data-v-8f842a4c>${ssrInterpolate(text("ลองอีกครั้ง", "Retry"))}</button>`);
				else _push(`<!---->`);
				_push(`</p>`);
			} else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" class="source-notice" data-v-8f842a4c>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			if (data.value) _push(`<div class="source-summary" aria-label="Source summary" data-v-8f842a4c><article data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(data.value.summary.environment)} · ${ssrInterpolate(text("ทั้งหมด", "Total"))}</span><strong data-v-8f842a4c>${ssrInterpolate(data.value.summary.total)}</strong></article><article data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(text("ยืนยันแหล่งจริง", "Verified sources"))}</span><strong data-v-8f842a4c>${ssrInterpolate(data.value.summary.real)}</strong></article><article data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(text("จำลอง", "Simulated"))}</span><strong data-v-8f842a4c>${ssrInterpolate(data.value.summary.simulated)}</strong></article><article data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(text("ไม่ยืนยัน", "Unverified"))}</span><strong data-v-8f842a4c>${ssrInterpolate(data.value.summary.unverified)}</strong></article><article data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(text("ข้อมูลไม่ครบ", "Incomplete"))}</span><strong data-v-8f842a4c>${ssrInterpolate(data.value.summary.incomplete)}</strong></article></div>`);
			else _push(`<!---->`);
			_push(`<form class="source-filters" data-v-8f842a4c><label data-v-8f842a4c>${ssrInterpolate(text("ประเภทข้อมูล", "Entity type"))} <select data-testid="source-kind" data-v-8f842a4c><option value="" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(entity.value) ? ssrLooseContain(entity.value, "") : ssrLooseEqual(entity.value, "")) ? " selected" : ""}>${ssrInterpolate(text("ทั้งหมด", "All"))}</option><!--[-->`);
			ssrRenderList(data.value?.entity_types ?? [], (value) => {
				_push(`<option${ssrRenderAttr("value", value)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(entity.value) ? ssrLooseContain(entity.value, value) : ssrLooseEqual(entity.value, value)) ? " selected" : ""}>${ssrInterpolate(labelEntity(value))}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-8f842a4c>${ssrInterpolate(text("แหล่งที่มา", "Source"))} <select data-v-8f842a4c><option value="" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(sourceType.value) ? ssrLooseContain(sourceType.value, "") : ssrLooseEqual(sourceType.value, "")) ? " selected" : ""}>${ssrInterpolate(text("ทั้งหมด", "All"))}</option><!--[-->`);
			ssrRenderList(Object.keys(data.value?.summary.by_source ?? {}), (value) => {
				_push(`<option${ssrRenderAttr("value", value)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(sourceType.value) ? ssrLooseContain(sourceType.value, value) : ssrLooseEqual(sourceType.value, value)) ? " selected" : ""}>${ssrInterpolate(value)} (${ssrInterpolate(data.value?.summary.by_source[value])})</option>`);
			});
			_push(`<!--]--><option value="UNRESOLVED" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(sourceType.value) ? ssrLooseContain(sourceType.value, "UNRESOLVED") : ssrLooseEqual(sourceType.value, "UNRESOLVED")) ? " selected" : ""}>${ssrInterpolate(text("ไม่ทราบที่มา", "Unresolved"))} (${ssrInterpolate(data.value?.summary.unresolved ?? 0)})</option></select></label><label data-v-8f842a4c>${ssrInterpolate(text("สถานะ", "Status"))} <select data-v-8f842a4c><option value="" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, "") : ssrLooseEqual(status.value, "")) ? " selected" : ""}>${ssrInterpolate(text("ทั้งหมด", "All"))}</option><!--[-->`);
			ssrRenderList(data.value?.statuses ?? [], (value) => {
				_push(`<option${ssrRenderAttr("value", value)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, value) : ssrLooseEqual(status.value, value)) ? " selected" : ""}>${ssrInterpolate(value)}</option>`);
			});
			_push(`<!--]--></select></label><label data-v-8f842a4c>${ssrInterpolate(text("ปัญหา", "Issue"))} <select data-v-8f842a4c><option value="" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(issue.value) ? ssrLooseContain(issue.value, "") : ssrLooseEqual(issue.value, "")) ? " selected" : ""}>${ssrInterpolate(text("ทั้งหมด", "All"))}</option><!--[-->`);
			ssrRenderList(data.value?.issue_types ?? [], (value) => {
				_push(`<option${ssrRenderAttr("value", value)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(issue.value) ? ssrLooseContain(issue.value, value) : ssrLooseEqual(issue.value, value)) ? " selected" : ""}>${ssrInterpolate(value)} (${ssrInterpolate(data.value?.summary.by_issue[value] ?? 0)})</option>`);
			});
			_push(`<!--]--></select></label><label class="source-query-label" data-v-8f842a4c>${ssrInterpolate(text("ค้นหา", "Search"))} <input${ssrRenderAttr("value", query.value)} type="search" data-testid="source-query"${ssrRenderAttr("placeholder", text("ชื่อหรือรหัส", "Title or ID"))} data-v-8f842a4c></label><button type="submit" data-testid="source-search"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-8f842a4c>${ssrInterpolate(text("ค้นหา", "Search"))}</button></form>`);
			if (busy.value) _push(`<p role="status" data-v-8f842a4c>${ssrInterpolate(text("กำลังโหลด…", "Loading…"))}</p>`);
			else if (data.value) {
				_push(`<div class="source-table-wrap" tabindex="0" data-v-8f842a4c><table data-v-8f842a4c><thead data-v-8f842a4c><tr data-v-8f842a4c><th data-v-8f842a4c>${ssrInterpolate(text("รายการ", "Record"))}</th><th data-v-8f842a4c>${ssrInterpolate(text("ประเภท", "Type"))}</th><th data-v-8f842a4c>${ssrInterpolate(text("ที่มา", "Source"))}</th><th data-v-8f842a4c>${ssrInterpolate(text("สถานะ / ปัญหา", "Status / issues"))}</th><th data-v-8f842a4c>${ssrInterpolate(text("เวอร์ชัน", "Version"))}</th><th data-v-8f842a4c>${ssrInterpolate(text("จัดการ", "Actions"))}</th></tr></thead><tbody data-v-8f842a4c><!--[-->`);
				ssrRenderList(data.value.items, (row) => {
					_push(`<tr${ssrRenderAttr("data-source-id", row.entity_id)} data-v-8f842a4c><td data-v-8f842a4c><strong data-v-8f842a4c>${ssrInterpolate(row.title)}</strong><small data-v-8f842a4c>${ssrInterpolate(row.entity_id)} · ${ssrInterpolate(date(row.updated_at))}${ssrInterpolate(row.updated_at ? " UTC" : "")}</small></td><td data-v-8f842a4c>${ssrInterpolate(labelEntity(row.entity_type))}<small data-v-8f842a4c>${ssrInterpolate(row.verified ? text("ยืนยันแล้ว", "Verified") : text("ยังไม่ยืนยัน", "Unverified"))}</small></td><td data-v-8f842a4c>${ssrInterpolate(row.source_type ?? text("ไม่ทราบ", "Unknown"))}<small data-v-8f842a4c>${ssrInterpolate(row.origin)}</small></td><td data-v-8f842a4c>${ssrInterpolate(row.status)}`);
					if (row.issues.length) _push(`<small data-v-8f842a4c>${ssrInterpolate(row.issues.join(", "))}</small>`);
					else _push(`<small data-v-8f842a4c>${ssrInterpolate(text("ไม่มีปัญหาที่รายงาน", "No reported issues"))}</small>`);
					_push(`</td><td data-v-8f842a4c>${ssrInterpolate(row.version)}`);
					if (row.policy) _push(`<small data-v-8f842a4c>${ssrInterpolate(row.policy)}</small>`);
					else _push(`<!---->`);
					_push(`</td><td class="source-actions" data-v-8f842a4c>`);
					if (rowIsSample(row) && row.status !== "converted") {
						_push(`<!--[-->`);
						if (row.status !== "archived") _push(`<button type="button" data-testid="source-edit" data-v-8f842a4c>${ssrInterpolate(text("แก้ไข", "Edit"))}</button>`);
						else _push(`<!---->`);
						if (row.status !== "archived") _push(`<button type="button" data-testid="source-archive" data-v-8f842a4c>${ssrInterpolate(text("เก็บถาวร", "Archive"))}</button>`);
						else _push(`<!---->`);
						if (row.status === "archived") _push(`<button type="button" data-testid="source-restore" data-v-8f842a4c>${ssrInterpolate(text("กู้คืน", "Restore"))}</button>`);
						else _push(`<!---->`);
						if (row.status !== "archived") _push(`<button type="button" data-testid="source-convert" data-v-8f842a4c>${ssrInterpolate(text("แปลงเป็นรายการจริง", "Convert"))}</button>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else _push(`<!---->`);
					if (supportsPolicy(row)) _push(`<button type="button" data-testid="source-policy" data-v-8f842a4c>${ssrInterpolate(text("ตั้งนโยบาย", "Policy"))}</button>`);
					else _push(`<!---->`);
					_push(`<button type="button" data-testid="source-history" data-v-8f842a4c>${ssrInterpolate(text("ประวัติ", "History"))}</button></td></tr>`);
				});
				_push(`<!--]-->`);
				if (!data.value.items.length) _push(`<tr data-v-8f842a4c><td colspan="6" data-v-8f842a4c>${ssrInterpolate(text("ไม่พบรายการตามตัวกรอง", "No records match these filters."))}</td></tr>`);
				else _push(`<!---->`);
				_push(`</tbody></table><nav class="source-pages" aria-label="Pagination" data-v-8f842a4c><span data-v-8f842a4c>${ssrInterpolate(text("รายการ", "Rows"))} ${ssrInterpolate(data.value.total === 0 ? 0 : (page.value - 1) * pageSize.value + 1)}–${ssrInterpolate(Math.min(page.value * pageSize.value, data.value.total))} / ${ssrInterpolate(data.value.total)}</span><label data-v-8f842a4c>${ssrInterpolate(text("ต่อหน้า", "Per page"))} <select data-v-8f842a4c><option${ssrRenderAttr("value", 25)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(pageSize.value) ? ssrLooseContain(pageSize.value, 25) : ssrLooseEqual(pageSize.value, 25)) ? " selected" : ""}>25</option><option${ssrRenderAttr("value", 50)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(pageSize.value) ? ssrLooseContain(pageSize.value, 50) : ssrLooseEqual(pageSize.value, 50)) ? " selected" : ""}>50</option><option${ssrRenderAttr("value", 100)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(pageSize.value) ? ssrLooseContain(pageSize.value, 100) : ssrLooseEqual(pageSize.value, 100)) ? " selected" : ""}>100</option></select></label><button type="button"${ssrIncludeBooleanAttr(page.value <= 1 || busy.value) ? " disabled" : ""} data-v-8f842a4c>${ssrInterpolate(text("ก่อนหน้า", "Previous"))}</button><span data-v-8f842a4c>${ssrInterpolate(page.value)} / ${ssrInterpolate(lastPage.value)}</span><button type="button"${ssrIncludeBooleanAttr(page.value >= lastPage.value || busy.value) ? " disabled" : ""} data-v-8f842a4c>${ssrInterpolate(text("ถัดไป", "Next"))}</button></nav></div>`);
			} else _push(`<!---->`);
			if (data.value) {
				_push(`<div class="source-meta" data-v-8f842a4c><section data-v-8f842a4c><h3 data-v-8f842a4c>${ssrInterpolate(text("การซิงก์", "Synchronization"))}</h3><!--[-->`);
				ssrRenderList(data.value.sync, (item) => {
					_push(`<p data-v-8f842a4c>${ssrInterpolate(item.provider)} · ${ssrInterpolate(item.outcome ?? "—")} · ${ssrInterpolate(text("พยายามครั้งล่าสุด", "Last attempt"))} ${ssrInterpolate(date(item.last_attempt))} UTC · ${ssrInterpolate(text("สำเร็จล่าสุด", "Last success"))} ${ssrInterpolate(date(item.last_success))} UTC</p>`);
				});
				_push(`<!--]-->`);
				if (!data.value.sync.length) _push(`<p data-v-8f842a4c>${ssrInterpolate(text("ไม่มีประวัติ", "No synchronization history"))}</p>`);
				else _push(`<!---->`);
				_push(`</section><section data-v-8f842a4c><h3 data-v-8f842a4c>${ssrInterpolate(text("การนำเข้า", "Imports"))}</h3><!--[-->`);
				ssrRenderList(data.value.imports, (item, index) => {
					_push(`<p data-v-8f842a4c>${ssrInterpolate(item.origin)} · ${ssrInterpolate(item.outcome)} · ${ssrInterpolate(item.received)} · ${ssrInterpolate(date(item.created_at))} UTC</p>`);
				});
				_push(`<!--]-->`);
				if (!data.value.imports.length) _push(`<p data-v-8f842a4c>${ssrInterpolate(text("ไม่มีประวัติ", "No import history"))}</p>`);
				else _push(`<!---->`);
				_push(`</section></div>`);
			} else _push(`<!---->`);
			if (history.value) {
				_push(`<section class="source-dialog" aria-labelledby="source-history-title" data-v-8f842a4c><h3 id="source-history-title" data-v-8f842a4c>${ssrInterpolate(text("ประวัติรายการ", "Record history"))}</h3><button type="button" data-v-8f842a4c>${ssrInterpolate(text("ปิด", "Close"))}</button><ul data-v-8f842a4c><!--[-->`);
				ssrRenderList(history.value, (item, index) => {
					_push(`<li data-v-8f842a4c>${ssrInterpolate(item.event)} · ${ssrInterpolate(date(item.created_at))} UTC `);
					if (item.version) _push(`<span data-v-8f842a4c>· v${ssrInterpolate(item.version)}</span>`);
					else _push(`<!---->`);
					_push(` · ${ssrInterpolate(item.source_type ?? "—")}<small data-v-8f842a4c>${ssrInterpolate(item.actor_id ?? text("ระบบ", "System"))}</small>`);
					if (item.details.reason) _push(`<p data-v-8f842a4c>${ssrInterpolate(item.details.reason)}</p>`);
					else _push(`<!---->`);
					if (item.details.after) _push(`<p data-v-8f842a4c>${ssrInterpolate(item.details.before)} → ${ssrInterpolate(item.details.after)}</p>`);
					else _push(`<!---->`);
					_push(`</li>`);
				});
				_push(`<!--]--></ul>`);
				if (!history.value.length) _push(`<p data-v-8f842a4c>${ssrInterpolate(text("ไม่มีประวัติ", "No history available"))}</p>`);
				else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			if (editor.value) {
				_push(`<form class="source-dialog" aria-labelledby="source-action-title" data-v-8f842a4c><h3 id="source-action-title" data-v-8f842a4c>${ssrInterpolate(editor.value.action === "save" ? text(editor.value.row ? "แก้ไขรายการจำลอง" : "เพิ่มรายการจำลอง", editor.value.row ? "Edit simulated record" : "New simulated record") : editor.value.action === "policy" ? text("ปรับนโยบายแหล่งข้อมูล", "Change source policy") : text("ยืนยันการจัดการรายการ", "Confirm record action"))}</h3>`);
				if (editor.value.action === "save" && !editor.value.row) {
					_push(`<label data-v-8f842a4c>${ssrInterpolate(text("ประเภท", "Type"))}<select data-testid="sample-kind" data-v-8f842a4c><!--[-->`);
					ssrRenderList([
						"game_account",
						"affiliate_gear",
						"affiliate_membership",
						"news",
						"skin",
						"event",
						"promotion"
					], (kind) => {
						_push(`<option${ssrRenderAttr("value", kind)} data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(sampleKind.value) ? ssrLooseContain(sampleKind.value, kind) : ssrLooseEqual(sampleKind.value, kind)) ? " selected" : ""}>${ssrInterpolate(labelEntity(kind))}</option>`);
					});
					_push(`<!--]--></select></label>`);
				} else _push(`<!---->`);
				if (editor.value.action === "save") {
					_push(`<!--[--><label data-v-8f842a4c>${ssrInterpolate(text("ชื่อ", "Title"))}<input${ssrRenderAttr("value", title.value)} required minlength="3" maxlength="150" data-testid="sample-title" data-v-8f842a4c></label><label data-v-8f842a4c>${ssrInterpolate(text("รายละเอียด", "Description"))}<textarea required minlength="10" maxlength="1500" data-testid="sample-description" data-v-8f842a4c>${ssrInterpolate(description.value)}</textarea></label>`);
					if ([
						"game_account",
						"affiliate_gear",
						"affiliate_membership"
					].includes(editor.value.row?.entity_type ?? sampleKind.value)) _push(`<label data-v-8f842a4c>${ssrInterpolate(text("ราคา (THB)", "Price (THB)"))}<input${ssrRenderAttr("value", price.value)} type="number" min="0.01" max="1000000000" required step="0.01" data-testid="sample-price" data-v-8f842a4c></label>`);
					else _push(`<!---->`);
					if ((editor.value.row?.entity_type ?? sampleKind.value) === "game_account") _push(`<label data-v-8f842a4c>${ssrInterpolate(text("รหัสเกม (ถ้ามี)", "Game ID (optional)"))}<input${ssrRenderAttr("value", gameId.value)} inputmode="numeric" pattern="[1-9][0-9]{0,15}" data-v-8f842a4c></label>`);
					else _push(`<!---->`);
					_push(`<!--]-->`);
				} else _push(`<!---->`);
				if (editor.value.action === "policy") _push(`<label data-v-8f842a4c>${ssrInterpolate(text("นโยบาย", "Policy"))}<select data-testid="source-policy-value" data-v-8f842a4c><option value="PRESERVE" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(chosenPolicy.value) ? ssrLooseContain(chosenPolicy.value, "PRESERVE") : ssrLooseEqual(chosenPolicy.value, "PRESERVE")) ? " selected" : ""}>PRESERVE</option><option value="PROVIDER" data-v-8f842a4c${ssrIncludeBooleanAttr(Array.isArray(chosenPolicy.value) ? ssrLooseContain(chosenPolicy.value, "PROVIDER") : ssrLooseEqual(chosenPolicy.value, "PROVIDER")) ? " selected" : ""}>PROVIDER</option></select></label>`);
				else _push(`<!---->`);
				if (editor.value.action === "convert") _push(`<label data-v-8f842a4c>${ssrInterpolate(text("รหัสรายการที่ผ่านการตรวจสอบ", "Reviewed target ID"))}<input${ssrRenderAttr("value", convertedId.value)} required inputmode="numeric" pattern="[0-9]+" data-v-8f842a4c></label>`);
				else _push(`<!---->`);
				_push(`<label data-v-8f842a4c>${ssrInterpolate(text("เหตุผล (10–300 ตัวอักษร)", "Reason (10–300 characters)"))}<textarea required minlength="10" maxlength="300" data-testid="sample-reason" data-v-8f842a4c>${ssrInterpolate(reason.value)}</textarea></label><label class="source-confirm" data-v-8f842a4c><input${ssrRenderDynamicModel("checkbox", confirmed.value, void 0)} type="checkbox" data-testid="sample-confirm" data-v-8f842a4c>${ssrInterpolate(text("ฉันยืนยันการเปลี่ยนแปลงนี้", "I confirm this change"))}</label><div class="source-dialog-actions" data-v-8f842a4c><button type="button" data-v-8f842a4c>${ssrInterpolate(text("ยกเลิก", "Cancel"))}</button><button type="submit" data-testid="sample-submit"${ssrIncludeBooleanAttr(saving.value || !confirmed.value || reason.value.trim().length < 10 || editor.value.action === "save" && (title.value.trim().length < 3 || description.value.trim().length < 10) || editor.value.action === "convert" && !convertedId.value.trim()) ? " disabled" : ""} data-v-8f842a4c>${ssrInterpolate(saving.value ? text("กำลังบันทึก…", "Saving…") : text("ยืนยันและบันทึก", "Confirm and save"))}</button></div></form>`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/DataSources.vue
var _sfc_setup$2 = DataSources_vue_vue_type_script_setup_true_lang_default.setup;
DataSources_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/DataSources.vue");
	return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
var DataSources_default = /*#__PURE__*/ _plugin_vue_export_helper_default(DataSources_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-8f842a4c"]]);
// src/components/AnalyticsCenter.vue?vue&type=script&setup=true&lang.ts
var AnalyticsCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AnalyticsCenter",
	__ssrInlineRender: true,
	setup(__props) {
		function dateAtBangkok() {
			const parts = new Intl.DateTimeFormat("en-CA", {
				timeZone: "Asia/Bangkok",
				year: "numeric",
				month: "2-digit",
				day: "2-digit"
			}).formatToParts(/* @__PURE__ */ new Date());
			const part = Object.fromEntries(parts.map((item) => [item.type, item.value]));
			return `${part.year}-${part.month}-${part.day}`;
		}
		function shiftDate(value, amount) {
			const date = /* @__PURE__ */ new Date(`${value}T00:00:00.000Z`);
			date.setUTCDate(date.getUTCDate() + amount);
			return date.toISOString().slice(0, 10);
		}
		const today = dateAtBangkok();
		const periodStart = shiftDate(today, -29);
		const comparisonEnd = shiftDate(periodStart, -1);
		const state = reactive({
			start_date: periodStart,
			end_date: today,
			market: "all",
			compare: false,
			compare_start_date: shiftDate(comparisonEnd, -29),
			compare_end_date: comparisonEnd
		});
		const applied = ref();
		const report = ref();
		const loading = ref(false);
		const exporting = ref(false);
		const error = ref("");
		const status = ref("");
		const expanded = ref([]);
		const { t } = useI18n({ useScope: "global" });
		const session = useSession();
		const label = (key) => t("adminCenter.analytics." + key);
		const comparisonByMarket = computed(() => new Map((report.value?.comparison?.markets ?? []).map((item) => [item.market, item])));
		const unavailableLabels = {
			customer_growth: "customerGrowth",
			active_customers: "activeCustomers",
			search_keywords: "searchKeywords",
			conversion_funnel: "conversionFunnel",
			failed_checkout_events: "failedCheckoutEvents",
			content_views_or_conversion: "contentPerformance",
			affiliate_clicks: "affiliateClicks",
			confirmed_affiliate_conversions: "confirmedAffiliateConversions",
			affiliate_commission: "affiliateCommission",
			shop_order_metrics: "shopOrderMetrics"
		};
		function metricLabel(metric) {
			const key = unavailableLabels[metric];
			return key ? label("metrics." + key) : metric.replaceAll("_", " ");
		}
		function marketLabel(market) {
			return label("markets." + market);
		}
		function inclusiveDays(range) {
			if (!range.start_date || !range.end_date) return 1e400;
			return Math.round((Date.parse(`${range.end_date}T00:00:00Z`) - Date.parse(`${range.start_date}T00:00:00Z`)) / 864e5) + 1;
		}
		const rangeError = computed(() => {
			const current = {
				start_date: state.start_date,
				end_date: state.end_date
			};
			if (inclusiveDays(current) < 1) return label("invalidRange");
			if (inclusiveDays(current) > 366) return label("rangeLimit");
			if (state.compare) {
				const comparison = {
					start_date: state.compare_start_date,
					end_date: state.compare_end_date
				};
				if (inclusiveDays(comparison) < 1) return label("invalidComparisonRange");
				if (inclusiveDays(comparison) > 366) return label("rangeLimit");
			}
			return "";
		});
		function queryString(query, format) {
			const params = new URLSearchParams({
				start_date: query.current.start_date,
				end_date: query.current.end_date,
				market: query.market
			});
			if (query.comparison) {
				params.set("compare_start_date", query.comparison.start_date);
				params.set("compare_end_date", query.comparison.end_date);
			}
			if (format) params.set("format", format);
			return params.toString();
		}
		async function load() {
			if (rangeError.value) {
				error.value = rangeError.value;
				return;
			}
			const query = {
				current: {
					start_date: state.start_date,
					end_date: state.end_date
				},
				market: state.market,
				...state.compare ? { comparison: {
					start_date: state.compare_start_date,
					end_date: state.compare_end_date
				} } : {}
			};
			applied.value = query;
			loading.value = true;
			error.value = "";
			status.value = "";
			report.value = void 0;
			expanded.value = [];
			try {
				report.value = await api("analytics/operations?" + queryString(query));
			} catch (failure) {
				error.value = failure.message;
			} finally {
				loading.value = false;
			}
		}
		function comparisonValue(market, key) {
			return comparisonByMarket.value.get(market)?.[key] ?? 0;
		}
		onMounted(() => {
			load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: "analytics-center",
				"aria-busy": loading.value || exporting.value
			}, _attrs))} data-v-9456604d><p class="analytics-intro" data-v-9456604d>${ssrInterpolate(label("intro"))}</p><form class="analytics-filters" data-testid="date-range-form" data-v-9456604d><label data-v-9456604d>${ssrInterpolate(label("startDate"))}<input${ssrRenderAttr("value", state.start_date)} type="date" required data-v-9456604d></label><label data-v-9456604d>${ssrInterpolate(label("endDate"))}<input${ssrRenderAttr("value", state.end_date)} type="date" required data-v-9456604d></label><label data-v-9456604d>${ssrInterpolate(label("market"))} <select data-testid="market-filter" data-v-9456604d><option value="all" data-v-9456604d${ssrIncludeBooleanAttr(Array.isArray(state.market) ? ssrLooseContain(state.market, "all") : ssrLooseEqual(state.market, "all")) ? " selected" : ""}>${ssrInterpolate(marketLabel("all"))}</option><option value="game" data-v-9456604d${ssrIncludeBooleanAttr(Array.isArray(state.market) ? ssrLooseContain(state.market, "game") : ssrLooseEqual(state.market, "game")) ? " selected" : ""}>${ssrInterpolate(marketLabel("game"))}</option><option value="social" data-v-9456604d${ssrIncludeBooleanAttr(Array.isArray(state.market) ? ssrLooseContain(state.market, "social") : ssrLooseEqual(state.market, "social")) ? " selected" : ""}>${ssrInterpolate(marketLabel("social"))}</option><option value="shop" data-v-9456604d${ssrIncludeBooleanAttr(Array.isArray(state.market) ? ssrLooseContain(state.market, "shop") : ssrLooseEqual(state.market, "shop")) ? " selected" : ""}>${ssrInterpolate(marketLabel("shop"))}</option></select></label><label class="analytics-compare-toggle" data-v-9456604d><input${ssrRenderDynamicModel("checkbox", state.compare, void 0)} data-testid="compare-enabled" type="checkbox" data-v-9456604d>${ssrInterpolate(label("compare"))}</label>`);
			if (state.compare) _push(`<!--[--><label data-v-9456604d>${ssrInterpolate(label("comparisonStart"))}<input${ssrRenderAttr("value", state.compare_start_date)} type="date" required data-v-9456604d></label><label data-v-9456604d>${ssrInterpolate(label("comparisonEnd"))}<input${ssrRenderAttr("value", state.compare_end_date)} type="date" required data-v-9456604d></label><!--]-->`);
			else _push(`<!---->`);
			if (rangeError.value) _push(`<p class="analytics-validation" role="alert" data-v-9456604d>${ssrInterpolate(rangeError.value)}</p>`);
			else _push(`<!---->`);
			_push(`<button class="primary" type="submit"${ssrIncludeBooleanAttr(loading.value || !!rangeError.value) ? " disabled" : ""} data-v-9456604d>${ssrInterpolate(label("apply"))}</button></form>`);
			if (loading.value) _push(`<p role="status" data-v-9456604d>${ssrInterpolate(label("loading"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-9456604d>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (status.value) _push(`<p role="status" data-v-9456604d>${ssrInterpolate(status.value)}</p>`);
			else _push(`<!---->`);
			if (report.value && !loading.value) {
				_push(`<!--[--><div class="analytics-source" data-testid="source-class" data-v-9456604d><strong data-v-9456604d>${ssrInterpolate(label("sourceClass"))}: ${ssrInterpolate(report.value.source_class)}</strong><span data-v-9456604d>${ssrInterpolate(report.value.source_class === "SIMULATED" ? label("simulatedNotice") : label("fixtureNotice"))}</span></div><p class="analytics-scope" data-v-9456604d>${ssrInterpolate(label("scopeNotice"))}</p>`);
				if (unref(session).account?.permissions.includes("finance")) _push(ssrRenderComponent(LocaleLink_default, {
					class: "analytics-finance-link",
					to: "/admin-market?tab=finance"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(label("financialReportLink"))}`);
						else return [createTextVNode(toDisplayString(label("financialReportLink")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`<p class="analytics-semantics" data-v-9456604d>${ssrInterpolate(label("statusSemantics"))}</p><p class="analytics-total" data-v-9456604d>${ssrInterpolate(label("totalOrders"))}: <strong data-v-9456604d>${ssrInterpolate(report.value.total_orders)}</strong>`);
				if (report.value.comparison) _push(`<span data-testid="comparison-total" data-v-9456604d> · ${ssrInterpolate(label("comparisonTotal"))}: ${ssrInterpolate(report.value.comparison.total_orders)}</span>`);
				else _push(`<!---->`);
				_push(`</p>`);
				if (!report.value.markets.length) _push(`<div role="status" data-v-9456604d>${ssrInterpolate(label("empty"))}</div>`);
				else {
					_push(`<div class="analytics-table-wrap" tabindex="0" role="region"${ssrRenderAttr("aria-label", label("tableLabel"))} data-v-9456604d><table data-v-9456604d><thead data-v-9456604d><tr data-v-9456604d><th scope="col" data-v-9456604d>${ssrInterpolate(label("market"))}</th><th scope="col" data-v-9456604d>${ssrInterpolate(label("orders"))}</th><th scope="col" data-v-9456604d>${ssrInterpolate(label("completedOrders"))}</th><th scope="col" data-v-9456604d>${ssrInterpolate(label("cancelledOrders"))}</th>`);
					if (report.value.comparison) _push(`<!--[--><th scope="col" data-v-9456604d>${ssrInterpolate(label("comparisonOrders"))}</th><th scope="col" data-v-9456604d>${ssrInterpolate(label("comparisonCompleted"))}</th><th scope="col" data-v-9456604d>${ssrInterpolate(label("comparisonCancelled"))}</th><!--]-->`);
					else _push(`<!---->`);
					_push(`<th scope="col" data-v-9456604d>${ssrInterpolate(label("details"))}</th></tr></thead><tbody data-v-9456604d><!--[-->`);
					ssrRenderList(report.value.markets, (row) => {
						_push(`<!--[--><tr data-v-9456604d><th scope="row" data-v-9456604d>${ssrInterpolate(marketLabel(row.market))}</th><td data-v-9456604d>${ssrInterpolate(row.orders)}</td><td data-v-9456604d>${ssrInterpolate(row.completed_orders)}</td><td data-v-9456604d>${ssrInterpolate(row.cancelled_orders)}</td>`);
						if (report.value.comparison) _push(`<!--[--><td data-v-9456604d>${ssrInterpolate(comparisonValue(row.market, "orders"))}</td><td data-v-9456604d>${ssrInterpolate(comparisonValue(row.market, "completed_orders"))}</td><td data-v-9456604d>${ssrInterpolate(comparisonValue(row.market, "cancelled_orders"))}</td><!--]-->`);
						else _push(`<!---->`);
						_push(`<td data-v-9456604d><button type="button"${ssrRenderAttr("data-testid", `market-${row.market}-details`)}${ssrRenderAttr("aria-expanded", expanded.value.includes(row.market))} data-v-9456604d>${ssrInterpolate(expanded.value.includes(row.market) ? label("hideDetails") : label("showDetails"))}</button></td></tr>`);
						if (expanded.value.includes(row.market)) {
							_push(`<tr class="analytics-detail-row" data-v-9456604d><td${ssrRenderAttr("colspan", report.value.comparison ? 8 : 5)} data-v-9456604d><strong data-v-9456604d>${ssrInterpolate(label("popularItems"))}</strong>`);
							if (row.popular_items.length) {
								_push(`<ul data-v-9456604d><!--[-->`);
								ssrRenderList(row.popular_items, (item) => {
									_push(`<li data-v-9456604d>${ssrInterpolate(item.name)} · ${ssrInterpolate(item.completed_orders)}</li>`);
								});
								_push(`<!--]--></ul>`);
							} else _push(`<p data-v-9456604d>${ssrInterpolate(label("noItems"))}</p>`);
							_push(`</td></tr>`);
						} else _push(`<!---->`);
						_push(`<!--]-->`);
					});
					_push(`<!--]--></tbody></table></div>`);
				}
				_push(`<section class="analytics-unavailable" aria-labelledby="analytics-unavailable-heading" data-v-9456604d><h3 id="analytics-unavailable-heading" data-v-9456604d>${ssrInterpolate(label("unavailable"))}</h3><p data-v-9456604d>${ssrInterpolate(label("unavailableReason"))}</p><ul data-v-9456604d><!--[-->`);
				ssrRenderList(report.value.unavailable_metrics, (metric) => {
					_push(`<li data-v-9456604d>${ssrInterpolate(metricLabel(metric))}</li>`);
				});
				_push(`<!--]--></ul>`);
				if (report.value.excluded_sources.length) _push(`<p data-v-9456604d>${ssrInterpolate(label("excludedSources"))} ${ssrInterpolate(report.value.excluded_sources.join(" · "))}</p>`);
				else _push(`<!---->`);
				_push(`</section><button data-testid="export-csv" type="button"${ssrIncludeBooleanAttr(exporting.value || !applied.value) ? " disabled" : ""} data-v-9456604d>${ssrInterpolate(exporting.value ? label("exporting") : label("exportCsv"))}</button><!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/AnalyticsCenter.vue
var _sfc_setup$1 = AnalyticsCenter_vue_vue_type_script_setup_true_lang_default.setup;
AnalyticsCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AnalyticsCenter.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var AnalyticsCenter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AnalyticsCenter_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-9456604d"]]);
// src/pages/AdminCenter.vue?vue&type=script&setup=true&lang.ts
var AdminCenter_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AdminCenter",
	__ssrInlineRender: true,
	setup(__props) {
		const systemSources = {
			redis_ping: "Redis PING",
			redis_llen: "Redis LLEN",
			market_outbox: "market_outbox",
			provider_schedule_records: "admin_provider_schedules"
		};
		const groups = [
			{
				label: "group.business",
				menus: {
					dashboard: "menu.dashboard",
					reports: "menu.reports"
				}
			},
			{
				label: "group.customers",
				menus: {
					customers: "menu.customers",
					roles: "menu.roles",
					membership: "menu.membership",
					support: "menu.support"
				}
			},
			{
				label: "group.catalog",
				menus: {
					providers: "menu.providers",
					games: "menu.games",
					packages: "menu.packages",
					services: "menu.services",
					products: "menu.products",
					inventory: "menu.inventory"
				}
			},
			{
				label: "group.orders",
				menus: {
					orders: "menu.orders",
					payments: "menu.payments",
					wallets: "menu.wallets",
					refunds: "menu.refunds",
					pricing: "menu.pricing",
					promotions: "menu.promotions"
				}
			},
			{
				label: "group.content",
				menus: {
					content: "menu.content",
					seo: "menu.seo",
					notifications: "menu.notifications",
					system: "menu.system",
					security: "securityCenter.menu"
				}
			}
		];
		const nameKeys = Object.assign({}, ...groups.map((group) => group.menus), {
			reviews: "menu.reviews",
			images: "menu.images"
		});
		const controlComponents = {
			website: WebsiteManager_default,
			merchandising: MarketManager_default,
			studio: ContentStudio_default,
			business: BusinessSettings_default,
			operations: ProviderOperations_default,
			sources: DataSources_default
		};
		const metricKeys = /* @__PURE__ */ new Map([
			["audit", "metrics.audit"],
			["customers", "metrics.customers"],
			["catalog", "metrics.catalog"],
			["orders", "menu.orders"],
			["payments", "metrics.payments"],
			["sales", "metrics.sales"],
			["support", "metrics.support"]
		]);
		const fieldKeys = {
			id: "field.id",
			label: "field.label",
			status: "field.status",
			price: "field.price",
			cost: "field.cost",
			previous_price: "field.previousPrice",
			total: "field.total",
			amount: "field.amount",
			balance: "field.balance",
			stock: "field.stock",
			updated: "field.updated",
			markup_bps: "field.markup",
			interval_minutes: "field.interval",
			next_run_at: "field.nextRun",
			last_attempt_at: "field.lastAttempt",
			last_outcome: "field.lastOutcome",
			product_id: "field.productId",
			actor_id: "field.actorId",
			submitted_at: "field.submitted",
			decided_at: "field.decided",
			publish_at: "field.publishAt",
			channel: "field.channel",
			recipients: "field.recipients",
			attempts: "field.attempts",
			last_error: "field.lastError",
			last_failure_at: "field.lastFailure"
		};
		const statusKeys = {
			active: "status.active",
			suspended: "status.suspended",
			published: "status.published",
			draft: "status.draft",
			scheduled: "status.scheduled",
			pending: "status.pending",
			approved: "status.approved",
			rejected: "status.rejected",
			superseded: "status.superseded",
			disabled: "status.disabled",
			archived: "status.archived",
			ok: "status.ok"
		};
		const bulkKeys = {
			customers: "bulk.suspend",
			packages: "bulk.unpublish",
			services: "bulk.unpublish",
			products: "bulk.archive",
			promotions: "bulk.disablePromotion",
			content: "bulk.archive",
			images: "bulk.disableImages"
		};
		const { t, locale } = useI18n();
		const label = (key) => t("adminCenter." + key);
		const metricLabel = (row) => {
			const key = metricKeys.get(row.id);
			return key ? label(key) : row.label;
		};
		const name = (key) => label(nameKeys[key] ?? key);
		const field = (key) => fieldKeys[key] ? label(fieldKeys[key]) : key;
		const statusLabel = (key) => statusKeys[key] ? label(statusKeys[key]) : key;
		const bulkLabel = (key) => label(bulkKeys[key] ?? key);
		const filterOptions = {
			customers: ["active", "suspended"],
			providers: [
				"default",
				"scheduled",
				"paused"
			],
			games: ["available", "unavailable"],
			packages: [
				"published",
				"draft",
				"unavailable"
			],
			services: [
				"published",
				"draft",
				"approved",
				"disabled",
				"restricted",
				"unavailable"
			],
			products: [
				"draft",
				"published",
				"archived"
			],
			inventory: [
				"available",
				"reserved",
				"delivered",
				"withdrawn"
			],
			orders: [
				"pending",
				"processing",
				"completed",
				"cancelled",
				"success",
				"canceled",
				"delivered",
				"refunded"
			],
			payments: [
				"demo",
				"creating",
				"pending",
				"expired",
				"failed",
				"paid",
				"review",
				"refunded"
			],
			wallets: ["active", "suspended"],
			refunds: [
				"requested",
				"refunded",
				"review"
			],
			pricing: ["current", "changed"],
			promotions: [
				"active",
				"scheduled",
				"expired",
				"disabled"
			],
			content: [
				"draft",
				"scheduled",
				"published",
				"archived"
			],
			images: [
				"pending",
				"approved",
				"disabled"
			],
			notifications: [
				"queued",
				"retrying",
				"delivered",
				"skipped",
				"failed"
			],
			support: [
				"open",
				"closed",
				"in_progress",
				"waiting_customer"
			],
			seo: [
				"DRAFT",
				"TRANSLATED",
				"REVIEW_REQUIRED",
				"APPROVED",
				"PUBLISHED",
				"redirect:301",
				"redirect:308",
				"sitemap",
				"excluded"
			],
			reports: [
				"orders",
				"delivered",
				"refunded",
				"demo",
				"sandbox_paid",
				"open"
			],
			reviews: [
				"pending",
				"approved",
				"rejected",
				"superseded"
			]
		};
		const session = useSession();
		const route = useRoute();
		useRouter();
		const available = ref([]);
		const controls = ref([]);
		const info = ref({
			review: false,
			approve: false
		});
		const active = ref("dashboard");
		const listing = ref();
		const q = ref("");
		const state = ref("");
		const sort = ref("id");
		const direction = ref("asc");
		const page = ref(1);
		const size = ref(25);
		const selected = ref([]);
		const record = ref();
		const showForm = ref(false);
		const publishAt = ref("");
		const review = ref();
		const imagePreview = ref(false);
		const system = ref();
		const systemBusy = ref(false);
		const systemError = ref();
		const systemChecks = computed(() => system.value?.checks ?? []);
		const systemDegraded = computed(() => systemChecks.value.some((check) => check.status === "DEGRADED" || check.status === "UNAVAILABLE"));
		let lastSystemRequest = 0;
		const securityPage = ref();
		const securityDenied = ref(false);
		const busy = ref(false);
		const saving = ref(false);
		const error = ref("");
		const status = ref("");
		const refreshFailure = ref(false);
		let lastRequest = 0;
		const rights = computed(() => session.account?.permissions ?? []);
		const menu = computed(() => active.value === "images" ? {
			id: "images",
			bulk: true,
			editor: "assets"
		} : available.value.find((item) => item.id === active.value));
		const isControl = computed(() => controls.value.includes(active.value));
		const controlName = (key) => label("controls." + key);
		const columns = computed(() => Object.keys(listing.value?.rows[0] ?? {}).filter((key) => ![
			"description",
			"external_id",
			"minimum_price",
			"reference"
		].includes(key) || active.value === "reviews"));
		const canCreate = computed(() => [
			"roles",
			"services",
			"promotions"
		].includes(active.value) || active.value === "membership" && rights.value.includes("users") && rights.value.includes("finance"));
		const canEdit = computed(() => [
			"customers",
			"roles",
			"providers",
			"games",
			"packages",
			"services",
			"inventory",
			"orders",
			"payments",
			"wallets",
			"refunds",
			"pricing",
			"promotions"
		].includes(active.value) || active.value === "membership" && rights.value.includes("users") && rights.value.includes("finance"));
		const hasRowAction = computed(() => canEdit.value || menu.value?.editor || [
			"reviews",
			"services",
			"images",
			"content",
			"products",
			"notifications"
		].includes(active.value));
		const canSubmit = computed(() => record.value && [
			"products",
			"services",
			"content",
			"images"
		].includes(active.value) && (active.value === "images" ? record.value.status === "pending" : record.value.status === "draft") && !record.value.id.startsWith("social:"));
		function draftFilters() {
			return {
				q: q.value,
				status: state.value,
				sort: sort.value,
				direction: direction.value
			};
		}
		const applied = ref(draftFilters());
		const params = computed(() => new URLSearchParams({
			...applied.value,
			page: String(page.value),
			size: String(size.value)
		}).toString());
		function applyFilters() {
			applied.value = draftFilters();
			page.value = 1;
			return load();
		}
		function format(key, value, row) {
			if (value === null) return "—";
			if (key === "status" || key === "last_outcome") return statusLabel(String(value));
			if (typeof value === "number" && ([
				"price",
				"previous_price",
				"balance",
				"amount",
				"promotion",
				"minimum_profit"
			].includes(key) || key === "cost" && active.value !== "packages")) return money(value);
			if (key === "cost" && typeof value === "string" && active.value === "packages") return value + " THB";
			if (typeof value === "string" && (key === "updated" || key.endsWith("_at"))) return new Intl.DateTimeFormat(locale.value, {
				dateStyle: "medium",
				timeStyle: "short"
			}).format(new Date(value));
			if (key === "label" && active.value === "reviews") return name(String(value));
			if (key === "label" && !value) return row?.id ?? "—";
			return Array.isArray(value) ? value.join(", ") : String(value);
		}
		async function load(isRefreshRetry = false) {
			const seq = ++lastRequest;
			if (active.value === "reports") {
				if (!isRefreshRetry) refreshFailure.value = false;
				busy.value = false;
				error.value = "";
				listing.value = void 0;
				selected.value = [];
				record.value = void 0;
				showForm.value = false;
				return true;
			}
			if (controls.value.includes(active.value)) {
				if (!isRefreshRetry) refreshFailure.value = false;
				busy.value = false;
				error.value = "";
				listing.value = void 0;
				selected.value = [];
				record.value = void 0;
				showForm.value = false;
				return true;
			}
			if (!isRefreshRetry) refreshFailure.value = false;
			busy.value = true;
			error.value = "";
			selected.value = [];
			record.value = void 0;
			showForm.value = false;
			review.value = void 0;
			securityDenied.value = false;
			try {
				if (active.value === "security") {
					const query = new URLSearchParams({
						page: String(page.value),
						size: String(size.value)
					});
					const result = await api("admin-center/security/audit?" + query);
					if (seq === lastRequest) {
						securityPage.value = result;
						listing.value = void 0;
						refreshFailure.value = false;
					}
					return seq === lastRequest;
				}
				const target = active.value === "reviews" ? "reviews" : "lists/" + active.value;
				const result = await api("admin-center/" + target + "?" + params.value);
				if (seq === lastRequest) {
					listing.value = result;
					securityPage.value = void 0;
					refreshFailure.value = false;
				}
				return seq === lastRequest;
			} catch (failure) {
				if (seq === lastRequest) {
					error.value = failure.message;
					listing.value = void 0;
					securityPage.value = void 0;
					securityDenied.value = failure.status === 403;
				}
				return false;
			} finally {
				if (seq === lastRequest) busy.value = false;
			}
		}
		async function loadSystem() {
			if (active.value !== "system" || systemBusy.value || !available.value.some((item) => item.id === "system")) return;
			const seq = ++lastSystemRequest;
			system.value = void 0;
			systemError.value = void 0;
			systemBusy.value = true;
			try {
				const result = await api("admin-center/system/status");
				if (seq === lastSystemRequest) system.value = result;
			} catch (failure) {
				if (seq === lastSystemRequest) {
					const code = failure.status;
					systemError.value = code === 401 || code === 403 ? "denied" : "error";
				}
			} finally {
				if (seq === lastSystemRequest) systemBusy.value = false;
			}
		}
		const systemLatency = computed(() => new Intl.NumberFormat(locale.value, {
			style: "unit",
			unit: "millisecond",
			maximumFractionDigits: 2
		}));
		const systemCounts = computed(() => new Intl.NumberFormat(locale.value));
		const panelHeading = ref();
		async function formSaved() {
			const fromEditor = document.activeElement?.closest(".admin-record") != null || document.activeElement === document.body;
			const actionMenu = active.value;
			const actionRequest = lastRequest;
			status.value = "";
			const refreshed = await load();
			if (active.value === actionMenu && lastRequest === actionRequest + 1) {
				if (refreshed) status.value = label("saved");
				else refreshFailure.value = true;
				await nextTick();
				if (fromEditor && document.activeElement === document.body) panelHeading.value?.focus();
			}
		}
		onMounted(async () => {
			try {
				const response = await api("admin-center/menus");
				available.value = response.menus;
				controls.value = (response.controls ?? []).filter((item) => Object.hasOwn(controlComponents, item));
				info.value = response;
				const target = String(route.query.section ?? "");
				if (available.value.some((item) => item.id === target) || controls.value.includes(target) || target === "reviews" && response.review || target === "images" && rights.value.includes("catalog")) {
					active.value = target;
					if (target === "reviews") state.value = "pending";
				}
				if (active.value === "system") loadSystem();
				await applyFilters();
			} catch (failure) {
				error.value = failure.message;
			}
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[--><header class="catalog-heading admin-title" data-v-67d929e2><h1 data-v-67d929e2>${ssrInterpolate(label("title"))}</h1><p data-v-67d929e2>${ssrInterpolate(label("subtitle"))}</p></header>`);
			if (error.value && refreshFailure.value) _push(`<div class="admin-refresh-alert button-row" role="alert" data-v-67d929e2><span data-v-67d929e2>${ssrInterpolate(label("refreshPartial"))} ${ssrInterpolate(error.value)}</span><button type="button" data-test="retry-refresh"${ssrIncludeBooleanAttr(busy.value || saving.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("retryRefresh"))}</button></div>`);
			else if (error.value) _push(`<p role="alert" data-v-67d929e2>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (available.value.length || controls.value.length) {
				_push(`<div class="business-admin" data-v-67d929e2><nav class="surface business-admin-picker"${ssrRenderAttr("aria-label", label("navigation"))} data-v-67d929e2><label data-v-67d929e2>${ssrInterpolate(label("navigation"))} <select${ssrRenderAttr("value", active.value)} data-v-67d929e2><!--[-->`);
				ssrRenderList(available.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item.id)} data-v-67d929e2>${ssrInterpolate(name(item.id))}</option>`);
				});
				_push(`<!--]-->`);
				if (info.value.review && !available.value.some((item) => item.id === "reviews")) _push(`<option value="reviews" data-v-67d929e2>${ssrInterpolate(name("reviews"))}</option>`);
				else _push(`<!---->`);
				if (rights.value.includes("catalog") && !available.value.some((item) => item.id === "images")) _push(`<option value="images" data-v-67d929e2>${ssrInterpolate(name("images"))}</option>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(controls.value, (item) => {
					_push(`<option${ssrRenderAttr("value", item)} data-v-67d929e2>${ssrInterpolate(controlName(item))}</option>`);
				});
				_push(`<!--]--></select></label>`);
				if (rights.value.includes("catalog") || rights.value.includes("publish")) _push(ssrRenderComponent(LocaleLink_default, {
					class: "admin-affiliate-link",
					to: "/admin/affiliate"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("affiliateAdmin.title"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("affiliateAdmin.title")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</nav><nav class="surface business-admin-nav"${ssrRenderAttr("aria-label", label("navigation"))} data-v-67d929e2><!--[-->`);
				ssrRenderList(groups, (group) => {
					_push(`<div data-v-67d929e2>`);
					if (Object.keys(group.menus).some((key) => available.value.some((item) => item.id === key))) _push(`<h2 data-v-67d929e2>${ssrInterpolate(label(group.label))}</h2>`);
					else _push(`<!---->`);
					_push(`<!--[-->`);
					ssrRenderList(group.menus, (label, key) => {
						_push(`<!--[-->`);
						if (available.value.some((item) => item.id === key)) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === key ? "page" : void 0)} data-v-67d929e2>${ssrInterpolate(name(key))}</button>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					});
					_push(`<!--]--></div>`);
				});
				_push(`<!--]-->`);
				if (info.value.review) _push(`<button type="button"${ssrRenderAttr("aria-current", active.value === "reviews" ? "page" : void 0)} data-v-67d929e2>${ssrInterpolate(name("reviews"))}</button>`);
				else _push(`<!---->`);
				_push(`<!--[-->`);
				ssrRenderList(controls.value, (item) => {
					_push(`<button type="button"${ssrRenderAttr("aria-current", active.value === item ? "page" : void 0)} data-v-67d929e2>${ssrInterpolate(controlName(item))}</button>`);
				});
				_push(`<!--]-->`);
				if (rights.value.includes("catalog") || rights.value.includes("publish")) _push(ssrRenderComponent(LocaleLink_default, {
					class: "admin-affiliate-link",
					to: "/admin/affiliate"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(_ctx.$t("affiliateAdmin.title"))}`);
						else return [createTextVNode(toDisplayString(_ctx.$t("affiliateAdmin.title")), 1)];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</nav>`);
				if (isControl.value) ssrRenderVNode(_push, createVNode(resolveDynamicComponent(controlComponents[active.value]), null, null), _parent);
				else {
					_push(`<section class="surface business-admin-panel"${ssrRenderAttr("aria-busy", active.value === "system" ? void 0 : busy.value)} data-v-67d929e2><div class="section-heading" data-v-67d929e2><h2 tabindex="-1" data-v-67d929e2>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin.title") : name(active.value))}</h2><div class="button-row" data-v-67d929e2>`);
					if (active.value === "content" && rights.value.includes("catalog")) _push(`<button type="button" data-v-67d929e2>${ssrInterpolate(name("images"))}</button>`);
					else _push(`<!---->`);
					if (active.value === "products") _push(`<button type="button" data-v-67d929e2>${ssrInterpolate(name("images"))}</button>`);
					else _push(`<!---->`);
					if (menu.value?.editor) _push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/admin-market",
						query: { tab: menu.value.editor }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(label("openManager"))}`);
							else return [createTextVNode(toDisplayString(label("openManager")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (active.value === "services" && rights.value.includes("catalog") || active.value === "reviews" && info.value.approve) _push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/admin-market",
						query: { tab: "social-review" }
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(label("review24Social"))}`);
							else return [createTextVNode(toDisplayString(label("review24Social")), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (canCreate.value) _push(`<button type="button" data-v-67d929e2>${ssrInterpolate(label("create"))}</button>`);
					else _push(`<!---->`);
					_push(`</div></div>`);
					if (status.value) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(status.value)}</p>`);
					else _push(`<!---->`);
					if (active.value === "system") {
						_push(`<!--[--><section data-test="system-monitor" class="admin-system-monitor" aria-labelledby="system-monitor-heading"${ssrRenderAttr("aria-busy", systemBusy.value)} data-v-67d929e2><div class="button-row" data-v-67d929e2><h3 id="system-monitor-heading" data-v-67d929e2>${ssrInterpolate(label("monitor.title"))}</h3>`);
						if (systemError.value !== "denied") _push(`<button type="button"${ssrIncludeBooleanAttr(systemBusy.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("monitor.refresh"))}</button>`);
						else _push(`<!---->`);
						_push(`</div>`);
						if (systemBusy.value) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(label("monitor.loading"))}</p>`);
						else if (systemError.value) _push(`<p role="alert" data-v-67d929e2>${ssrInterpolate(label("monitor." + systemError.value))}</p>`);
						else if (system.value && !systemChecks.value.length) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(label("monitor.empty"))}</p>`);
						else if (system.value) {
							_push(`<!--[--><p role="status" data-v-67d929e2>${ssrInterpolate(label(systemDegraded.value ? "monitor.degraded" : "monitor.success"))}</p>`);
							if (system.value.observed_at) _push(`<p data-v-67d929e2>${ssrInterpolate(label("monitor.checkedAt"))} <time${ssrRenderAttr("datetime", system.value.observed_at)} data-v-67d929e2>${ssrInterpolate(format("checked_at", system.value.observed_at))}</time></p>`);
							else _push(`<!---->`);
							if (system.value.database) {
								_push(`<p class="admin-system-metadata" data-v-67d929e2><span data-v-67d929e2>${ssrInterpolate(label("monitor.components.postgresql"))}</span>`);
								if (system.value.revision) _push(`<span data-v-67d929e2>${ssrInterpolate(system.value.revision)}</span>`);
								else _push(`<!---->`);
								if (system.value.mode) _push(`<span data-v-67d929e2>${ssrInterpolate(system.value.mode)}</span>`);
								else _push(`<!---->`);
								if (system.value.imported != null) _push(`<span data-v-67d929e2>${ssrInterpolate(system.value.imported ? label("imported") : label("notImported"))}</span>`);
								else _push(`<!---->`);
								_push(`</p>`);
							} else _push(`<!---->`);
							_push(`<div class="business-admin-table" tabindex="0" role="region"${ssrRenderAttr("aria-label", label("monitor.title"))} data-v-67d929e2><table data-v-67d929e2><thead data-v-67d929e2><tr data-v-67d929e2><th scope="col" data-v-67d929e2>${ssrInterpolate(label("monitor.component"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(field("status"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(label("monitor.source"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(label("monitor.checkedAt"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(label("monitor.details"))}</th></tr></thead><tbody data-v-67d929e2><!--[-->`);
							ssrRenderList(systemChecks.value, (check) => {
								_push(`<tr data-v-67d929e2><th scope="row" data-v-67d929e2>${ssrInterpolate(label("monitor.components." + check.component))}</th><td data-v-67d929e2><strong data-v-67d929e2>${ssrInterpolate(label("monitor.status." + check.status))}</strong>`);
								if (check.reason) _push(`<span data-v-67d929e2>${ssrInterpolate(label("monitor.reasons." + check.reason))}</span>`);
								else _push(`<!---->`);
								_push(`</td><td data-v-67d929e2>${ssrInterpolate(check.source ? systemSources[check.source] ?? label("monitor.sources." + check.source) : "—")}</td><td data-v-67d929e2>`);
								if (check.checked_at) _push(`<time${ssrRenderAttr("datetime", check.checked_at)} data-v-67d929e2>${ssrInterpolate(format("checked_at", check.checked_at))}</time>`);
								else _push(`<span data-v-67d929e2>—</span>`);
								if (check.latency_ms != null) _push(`<span data-v-67d929e2>${ssrInterpolate(systemLatency.value.format(check.latency_ms))}</span>`);
								else _push(`<!---->`);
								_push(`</td><td data-v-67d929e2><!--[-->`);
								ssrRenderList(check.counts, (count, key) => {
									_push(`<span data-v-67d929e2>${ssrInterpolate(label("monitor.counts." + key))} ${ssrInterpolate(systemCounts.value.format(count))}</span>`);
								});
								_push(`<!--]-->`);
								if (check.latest_at) _push(`<span data-v-67d929e2>${ssrInterpolate(field(check.component === "provider_schedules" ? "last_attempt_at" : "last_failure_at"))} <time${ssrRenderAttr("datetime", check.latest_at)} data-v-67d929e2>${ssrInterpolate(format("latest_at", check.latest_at))}</time></span>`);
								else if (!Object.keys(check.counts).length) _push(`<span data-v-67d929e2>—</span>`);
								else _push(`<!---->`);
								_push(`</td></tr>`);
							});
							_push(`<!--]--></tbody></table></div><!--]-->`);
						} else _push(`<!---->`);
						_push(`</section><h3 data-v-67d929e2>${ssrInterpolate(label("metrics.audit"))}</h3><!--]-->`);
					} else _push(`<!---->`);
					if (active.value === "dashboard") {
						_push(`<!--[--><div class="admin-metrics" data-v-67d929e2><!--[-->`);
						ssrRenderList(listing.value?.rows, (row) => {
							_push(`<article class="admin-metric" data-v-67d929e2><span data-v-67d929e2>${ssrInterpolate(metricLabel(row))}</span><strong data-v-67d929e2>${ssrInterpolate(row.unit === "satang" ? unref(money)(Number(row.total)) : row.total)}</strong></article>`);
						});
						_push(`<!--]--></div>`);
						if (!busy.value && !listing.value?.rows.length) _push(`<p data-v-67d929e2>${ssrInterpolate(label("chooseAuthorizedMenu"))}</p>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					} else if (active.value === "security") {
						_push(`<section class="admin-security-audit"${ssrRenderAttr("aria-busy", busy.value)} data-v-67d929e2><p data-v-67d929e2>${ssrInterpolate(label("securityCenter.description"))}</p>`);
						if (securityDenied.value) _push(`<p role="alert" data-v-67d929e2>${ssrInterpolate(label("securityCenter.denied"))}</p>`);
						else if (busy.value) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(label("securityCenter.loading"))}</p>`);
						else if (securityPage.value && !securityPage.value.events.length) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(label("securityCenter.empty"))}</p>`);
						else if (securityPage.value) {
							_push(`<div class="business-admin-table" tabindex="0" role="region"${ssrRenderAttr("aria-label", label("securityCenter.title"))} data-v-67d929e2><table data-v-67d929e2><thead data-v-67d929e2><tr data-v-67d929e2><th scope="col" data-v-67d929e2>${ssrInterpolate(label("securityCenter.event"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(label("securityCenter.outcome"))}</th><th scope="col" data-v-67d929e2>${ssrInterpolate(label("securityCenter.time"))}</th></tr></thead><tbody data-v-67d929e2><!--[-->`);
							ssrRenderList(securityPage.value.events, (event) => {
								_push(`<tr data-v-67d929e2><td data-v-67d929e2>${ssrInterpolate(label("securityCenter.login"))}</td><td data-v-67d929e2>${ssrInterpolate(label(event.outcome === "success" ? "securityCenter.success" : "securityCenter.failure"))}</td><td data-v-67d929e2>${ssrInterpolate(format("created_at", event.created_at))}</td></tr>`);
							});
							_push(`<!--]--></tbody></table></div>`);
						} else _push(`<!---->`);
						if (securityPage.value && securityPage.value.events.length) _push(`<div class="business-admin-pages" data-v-67d929e2><span data-v-67d929e2>${ssrInterpolate(securityPage.value.total)} ${ssrInterpolate(label("itemCount"))} · ${ssrInterpolate(label("page"))} ${ssrInterpolate(securityPage.value.page)} / ${ssrInterpolate(Math.max(1, Math.ceil(securityPage.value.total / securityPage.value.size)))}</span><label data-v-67d929e2>${ssrInterpolate(label("itemsPerPage"))}<select data-v-67d929e2><option${ssrRenderAttr("value", 10)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 10) : ssrLooseEqual(size.value, 10)) ? " selected" : ""}>10</option><option${ssrRenderAttr("value", 25)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 25) : ssrLooseEqual(size.value, 25)) ? " selected" : ""}>25</option><option${ssrRenderAttr("value", 50)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 50) : ssrLooseEqual(size.value, 50)) ? " selected" : ""}>50</option></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value <= 1) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("previous"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value * size.value >= securityPage.value.total) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("next"))}</button></div>`);
						else _push(`<!---->`);
						_push(`</section>`);
					} else if (active.value === "reports") _push(ssrRenderComponent(AnalyticsCenter_default, null, null, _parent));
					else {
						_push(`<!--[--><form class="business-admin-filters" data-v-67d929e2><label data-v-67d929e2>${ssrInterpolate(label("search"))}<input${ssrRenderAttr("value", q.value)} type="search" maxlength="120" data-v-67d929e2></label><label data-v-67d929e2>${ssrInterpolate(field("status"))}<select data-v-67d929e2><option value="" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, "") : ssrLooseEqual(state.value, "")) ? " selected" : ""}>${ssrInterpolate(label("all"))}</option><!--[-->`);
						ssrRenderList(filterOptions[active.value] ?? [], (option) => {
							_push(`<option${ssrRenderAttr("value", option)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(state.value) ? ssrLooseContain(state.value, option) : ssrLooseEqual(state.value, option)) ? " selected" : ""}>${ssrInterpolate(active.value === "notifications" ? _ctx.$t("notifications.admin." + option) : statusLabel(option))}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-67d929e2>${ssrInterpolate(label("sortBy"))}<select data-v-67d929e2><option value="id" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "id") : ssrLooseEqual(sort.value, "id")) ? " selected" : ""}>${ssrInterpolate(field("id"))}</option><option value="label" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "label") : ssrLooseEqual(sort.value, "label")) ? " selected" : ""}>${ssrInterpolate(field("label"))}</option><option value="status" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(sort.value) ? ssrLooseContain(sort.value, "status") : ssrLooseEqual(sort.value, "status")) ? " selected" : ""}>${ssrInterpolate(field("status"))}</option></select></label><label data-v-67d929e2>${ssrInterpolate(label("order"))}<select data-v-67d929e2><option value="asc" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "asc") : ssrLooseEqual(direction.value, "asc")) ? " selected" : ""}>${ssrInterpolate(label("ascending"))}</option><option value="desc" data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(direction.value) ? ssrLooseContain(direction.value, "desc") : ssrLooseEqual(direction.value, "desc")) ? " selected" : ""}>${ssrInterpolate(label("descending"))}</option></select></label><button${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("search"))}</button></form>`);
						if (busy.value) _push(`<p role="status" data-v-67d929e2>${ssrInterpolate(label("loading"))}</p>`);
						else if (listing.value && !listing.value.rows.length) _push(`<p${ssrRenderAttr("role", active.value === "reports" ? "status" : void 0)} data-v-67d929e2>${ssrInterpolate(label("empty"))}</p>`);
						else if (listing.value) {
							_push(`<!--[-->`);
							if (menu.value?.bulk && selected.value.length) _push(`<button${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} type="button" data-v-67d929e2>${ssrInterpolate(bulkLabel(active.value))} (${ssrInterpolate(selected.value.length)})</button>`);
							else _push(`<!---->`);
							_push(`<div class="business-admin-table" tabindex="0" role="region"${ssrRenderAttr("aria-label", name(active.value))} data-v-67d929e2><table data-v-67d929e2><thead data-v-67d929e2><tr data-v-67d929e2>`);
							if (menu.value?.bulk) _push(`<th scope="col" data-v-67d929e2>${ssrInterpolate(label("select"))}</th>`);
							else _push(`<!---->`);
							_push(`<!--[-->`);
							ssrRenderList(columns.value, (column) => {
								_push(`<th scope="col" data-v-67d929e2>${ssrInterpolate(field(column))}</th>`);
							});
							_push(`<!--]-->`);
							if (hasRowAction.value) _push(`<th scope="col" data-v-67d929e2>${ssrInterpolate(label("actions"))}</th>`);
							else _push(`<!---->`);
							_push(`</tr></thead><tbody data-v-67d929e2><!--[-->`);
							ssrRenderList(listing.value.rows, (row) => {
								_push(`<tr data-v-67d929e2>`);
								if (menu.value?.bulk) _push(`<td data-v-67d929e2><label class="row-selection" data-v-67d929e2><input${ssrRenderDynamicModel("checkbox", selected.value, row.id)} type="checkbox"${ssrRenderAttr("value", row.id)}${ssrRenderAttr("aria-label", label("select") + " " + row.id)}${ssrIncludeBooleanAttr(row.id.startsWith("social:") && ![
									"approved",
									"published",
									"disabled"
								].includes(row.status)) ? " disabled" : ""} data-v-67d929e2></label></td>`);
								else _push(`<!---->`);
								_push(`<!--[-->`);
								ssrRenderList(columns.value, (column) => {
									_push(`<td data-v-67d929e2>`);
									if (active.value === "notifications" && column === "status") _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin." + row.status))}<!--]-->`);
									else if (active.value === "notifications" && column === "last_error" && row.last_error) _push(`<!--[-->${ssrInterpolate(_ctx.$t("notifications.admin.writeError"))}<!--]-->`);
									else _push(`<!--[-->${ssrInterpolate(format(column, row[column] ?? null, row))}<!--]-->`);
									_push(`</td>`);
								});
								_push(`<!--]-->`);
								if (hasRowAction.value) {
									_push(`<td data-v-67d929e2>`);
									if (active.value === "notifications") {
										_push(`<!--[-->`);
										if (row.status === "failed") _push(`<button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(_ctx.$t("notifications.admin.retry"))}</button>`);
										else _push(`<!---->`);
										_push(`<!--]-->`);
									} else _push(`<button type="button"${ssrRenderAttr("aria-pressed", record.value?.id === row.id)} data-v-67d929e2>${ssrInterpolate(label("open"))} ${ssrInterpolate(row.id)}</button>`);
									_push(`</td>`);
								} else _push(`<!---->`);
								_push(`</tr>`);
							});
							_push(`<!--]--></tbody></table></div><!--]-->`);
						} else _push(`<!---->`);
						if (listing.value) _push(`<div class="business-admin-pages" data-v-67d929e2><span data-v-67d929e2>${ssrInterpolate(listing.value.total)} ${ssrInterpolate(label("itemCount"))} · ${ssrInterpolate(label("page"))} ${ssrInterpolate(page.value)} / ${ssrInterpolate(Math.max(1, Math.ceil(listing.value.total / size.value)))}</span><label data-v-67d929e2>${ssrInterpolate(label("itemsPerPage"))}<select data-v-67d929e2><option${ssrRenderAttr("value", 5)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 5) : ssrLooseEqual(size.value, 5)) ? " selected" : ""}>5</option><option${ssrRenderAttr("value", 10)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 10) : ssrLooseEqual(size.value, 10)) ? " selected" : ""}>10</option><option${ssrRenderAttr("value", 25)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 25) : ssrLooseEqual(size.value, 25)) ? " selected" : ""}>25</option><option${ssrRenderAttr("value", 50)} data-v-67d929e2${ssrIncludeBooleanAttr(Array.isArray(size.value) ? ssrLooseContain(size.value, 50) : ssrLooseEqual(size.value, 50)) ? " selected" : ""}>50</option></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value <= 1) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("previous"))}</button><button type="button"${ssrIncludeBooleanAttr(busy.value || page.value * size.value >= listing.value.total) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("next"))}</button></div>`);
						else _push(`<!---->`);
						_push(`<!--]-->`);
					}
					if (showForm.value) _push(ssrRenderComponent(AdminRecordForm_default, {
						key: active.value + (record.value?.id ?? ""),
						menu: active.value,
						row: record.value,
						onSaved: formSaved
					}, null, _parent));
					else _push(`<!---->`);
					if (active.value === "services" && record.value?.id.startsWith("social:")) _push(ssrRenderComponent(LocaleLink_default, { to: {
						path: "/admin-market",
						query: {
							tab: "social-review",
							record: record.value.id.slice(7)
						}
					} }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(label("manage"))} ${ssrInterpolate(record.value.label)}`);
							else return [createTextVNode(toDisplayString(label("manage")) + " " + toDisplayString(record.value.label), 1)];
						}),
						_: 1
					}, _parent));
					else _push(`<!---->`);
					if (record.value && menu.value?.editor && !showForm.value) {
						_push(`<div class="button-row" data-v-67d929e2>`);
						_push(ssrRenderComponent(LocaleLink_default, { to: {
							path: "/admin-market",
							query: {
								tab: menu.value.editor,
								record: record.value.id
							}
						} }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(label("manage"))} ${ssrInterpolate(record.value.label)}`);
								else return [createTextVNode(toDisplayString(label("manage")) + " " + toDisplayString(record.value.label), 1)];
							}),
							_: 1
						}, _parent));
						_push(`</div>`);
					} else _push(`<!---->`);
					if (canSubmit.value) {
						_push(`<form class="business-admin-review" data-v-67d929e2><h3 data-v-67d929e2>${ssrInterpolate(record.value?.label)}</h3>`);
						if (active.value === "content") _push(`<label data-v-67d929e2>${ssrInterpolate(label("scheduleLocal"))}<input${ssrRenderAttr("value", publishAt.value)} type="datetime-local" data-v-67d929e2></label>`);
						else _push(`<!---->`);
						_push(`<button class="primary"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("submitDraft"))}</button></form>`);
					} else _push(`<!---->`);
					if (review.value && record.value) {
						_push(`<section class="business-admin-review" data-v-67d929e2><h3 data-v-67d929e2>${ssrInterpolate(name(record.value.label))} · ${ssrInterpolate(record.value.reference)}</h3>`);
						if (review.value.changed) _push(`<p data-v-67d929e2>${ssrInterpolate(label("draftChanged"))}</p>`);
						else _push(`<!---->`);
						if (record.value.label === "images" && review.value.draft.url) {
							_push(`<div data-v-67d929e2><button type="button"${ssrRenderAttr("aria-pressed", imagePreview.value)} data-v-67d929e2>${ssrInterpolate(label("imagePreview"))}</button>`);
							if (imagePreview.value) _push(`<img class="admin-image-review"${ssrRenderAttr("src", String(review.value.draft.url))}${ssrRenderAttr("alt", String(review.value.draft.alt))} referrerpolicy="no-referrer" data-v-67d929e2>`);
							else _push(`<!---->`);
							_push(`</div>`);
						} else _push(`<!---->`);
						_push(`<dl data-v-67d929e2><!--[-->`);
						ssrRenderList(review.value.draft, (value, key) => {
							_push(`<!--[--><dt data-v-67d929e2>${ssrInterpolate(field(String(key)))}</dt><dd data-v-67d929e2>${ssrInterpolate(format(String(key), value))}</dd><!--]-->`);
						});
						_push(`<!--]--></dl>`);
						if (review.value.can_decide) _push(`<div class="button-row" data-v-67d929e2><button class="primary" type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("approvePublish"))}</button><button type="button"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-67d929e2>${ssrInterpolate(label("returnDraft"))}</button></div>`);
						else _push(`<!---->`);
						_push(`</section>`);
					} else _push(`<!---->`);
					_push(`</section>`);
				}
				_push(`</div>`);
			} else _push(`<!---->`);
			_push(`<!--]-->`);
		};
	}
});
// src/pages/AdminCenter.vue
var _sfc_setup = AdminCenter_vue_vue_type_script_setup_true_lang_default.setup;
AdminCenter_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AdminCenter.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AdminCenter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AdminCenter_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-67d929e2"]]);
export { AdminCenter_default as default };
