import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, openBlock, ref, resolveDynamicComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { K as LocaleLink_default, Z as localeCode, at as useI18n } from "../entry-server.js";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, AtSign, BarChart3, Bell, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, Grid2X2, Heart, Image, LayoutDashboard, List, MessageCircle, Music2, Radio, Search, ShieldCheck, ShoppingBag, UserRound, Video, Wallet, X } from "lucide-vue-next";
import { n as getPreviewArtwork, t as usePreviewMarketSamples } from "./preview-market-sample-copy-fhJdsbLQ.js";
import { t as usePreviewCopy } from "./preview-i18n-Dikk0vl8.js";
import { r as previewMarketItems } from "./PreviewExperience-CFKi9bBW.js";
// src/preview/preview-social-copy.ts
var keys = [
	"intro",
	"localOnly",
	"cards",
	"table",
	"favoriteOnly",
	"batch",
	"batchFormat",
	"batchError",
	"samplePrice",
	"unit",
	"pricingNote",
	"partial",
	"queued",
	"date"
];
var translations = {
	th: "เลือกบริการวางแผนคอนเทนต์ ตรวจช่องทาง และวิเคราะห์แคมเปญ|รายการและราคาเป็นตัวอย่างสำหรับทดลองใช้งานในหน้านี้เท่านั้น ไม่มีการเรียกเก็บเงินหรือส่งงานให้ผู้ให้บริการ|การ์ด|ตาราง|เฉพาะรายการโปรด|หลายรายการ|กรอกรหัสบริการและจำนวน หนึ่งรายการต่อบรรทัด เช่น SOC-01, 2 ได้สูงสุด 8 บรรทัด|ตรวจให้แต่ละบรรทัดใช้รหัสบริการตัวอย่างและจำนวนเต็ม 1–20 ไม่เกิน 8 บรรทัด|ราคาตัวอย่าง|ต่อชิ้นงาน|ภาพอ้างอิง 24Social แสดงราคาเงินบาทต่อ 1,000 หน่วยรวม VAT แล้ว เงื่อนไข API เช่น หน่วยราคา ภาษี และส่วนลดบัญชียังต้องตรวจยืนยัน ราคาตัวอย่างที่นี่ใช้ต่อชิ้นงาน|คืนเงินบางส่วน|สร้างรายการตัวอย่างแล้ว|วันที่และเวลา",
	en: "Plan content, review channel readiness and explore campaign reports|These services and prices are local samples. Nothing is charged or sent to a provider.|Cards|Table|Favorites only|Batch preview|Enter a service code and quantity per line, for example SOC-01, 2. Up to 8 lines.|Use one preview service code and a whole number from 1 to 20 on each of up to 8 lines.|Sample price|per deliverable|The supplied 24Social reference shows THB per 1,000 units including VAT. API units, tax and account discounts still require verification. The sample here is priced per deliverable.|Partially refunded|Preview orders created|Date and time",
	"zh-hans": "规划内容、检查频道并查看推广报告|服务与价格均为本地示例，不会收费或发送给供应商。|卡片|表格|仅收藏|批量预览|每行输入服务代码和数量，例如 SOC-01, 2。最多 8 行。|请使用预览服务代码，每行数量为 1 至 20 的整数，最多 8 行。|示例价格|每项交付|提供的 24Social 参考图显示每 1,000 单位的含税泰铢价格。API 单位、税费和账户折扣仍待核实。本页按每项交付显示示例价格。|部分退款|已创建预览订单|日期和时间",
	"zh-hant": "規劃內容、檢查頻道並查看推廣報告|服務和價格為本機範例，不會收費或送交供應商。|卡片|表格|僅收藏|批次預覽|每行輸入服務代號與數量，例如 SOC-01, 2。最多 8 行。|請使用預覽服務代號，每行數量為 1 至 20 的整數，最多 8 行。|範例價格|每項交付|提供的 24Social 參考畫面以泰銖顯示含稅的每 1,000 單位價格。API 單位、稅與帳戶折扣仍待確認。此頁依每項交付顯示範例價格。|部分退款|已建立預覽訂單|日期和時間",
	ja: "コンテンツ企画、チャンネルの確認、キャンペーン分析|サービスと料金はローカルのサンプルです。請求や事業者への送信は行われません。|カード|表|お気に入りのみ|一括プレビュー|各行にサービスコードと数量を入力します。例：SOC-01, 2。最大 8 行。|有効なプレビューコードと 1〜20 の整数を各行に入力してください。最大 8 行です。|サンプル価格|成果物ごと|提供された 24Social の参照画面は税込みで 1,000 単位当たりのタイバーツ価格です。API の単位、税、アカウント割引は要確認です。サンプル料金は成果物単位です。|一部返金済み|プレビュー注文を作成しました|日時",
	ko: "콘텐츠를 기획하고 채널을 검토하며 캠페인 보고서를 확인하세요.|서비스와 가격은 로컬 예시이며 결제되거나 공급업체에 전달되지 않습니다.|카드|표|즐겨찾기만|일괄 미리보기|한 줄에 서비스 코드와 수량을 입력하세요. 예: SOC-01, 2. 최대 8줄입니다.|최대 8줄에 유효한 미리보기 서비스 코드와 1–20 사이 정수를 입력하세요.|예시 가격|결과물당|제공된 24Social 참고 화면에는 VAT 포함 1,000단위당 태국 바트 가격이 표시됩니다. API 단위, 세금, 계정 할인은 확인이 필요합니다. 여기의 예시 가격은 결과물당 가격입니다.|부분 환불|미리보기 주문이 만들어졌습니다|날짜 및 시간",
	id: "Rencanakan konten, tinjau kesiapan kanal, dan lihat laporan kampanye|Layanan dan harga ini hanya contoh lokal. Tidak ada tagihan atau pengiriman ke penyedia.|Kartu|Tabel|Hanya favorit|Pratinjau massal|Masukkan kode layanan dan jumlah per baris, misalnya SOC-01, 2. Maksimal 8 baris.|Gunakan kode layanan pratinjau dan bilangan bulat 1–20 per baris, maksimal 8 baris.|Harga contoh|per hasil kerja|Referensi 24Social yang disediakan menampilkan THB per 1.000 unit termasuk PPN. Satuan, pajak, dan diskon akun API masih perlu diverifikasi. Contoh ini dihargai per hasil kerja.|Dikembalikan sebagian|Pesanan pratinjau dibuat|Tanggal dan waktu",
	ms: "Rancang kandungan, semak kesediaan saluran dan terokai laporan kempen|Perkhidmatan dan harga ini ialah contoh tempatan. Tiada caj atau penghantaran kepada penyedia.|Kad|Jadual|Kegemaran sahaja|Pratonton berkelompok|Masukkan kod perkhidmatan dan kuantiti pada setiap baris, contohnya SOC-01, 2. Maksimum 8 baris.|Gunakan kod perkhidmatan pratonton dan integer 1–20 bagi setiap baris, maksimum 8 baris.|Harga contoh|setiap hasil kerja|Rujukan 24Social yang dibekalkan memaparkan THB bagi 1,000 unit termasuk VAT. Unit, cukai dan diskaun akaun API masih perlu disahkan. Contoh ini berharga bagi setiap hasil kerja.|Bayaran balik separa|Pesanan pratonton dicipta|Tarikh dan masa",
	vi: "Lên kế hoạch nội dung, xem xét kênh và xem báo cáo chiến dịch|Dịch vụ và giá là ví dụ cục bộ. Không thu phí hay gửi cho nhà cung cấp.|Thẻ|Bảng|Chỉ mục yêu thích|Xem trước theo lô|Nhập mã dịch vụ và số lượng mỗi dòng, ví dụ SOC-01, 2. Tối đa 8 dòng.|Dùng mã dịch vụ xem trước và số nguyên 1–20 mỗi dòng, tối đa 8 dòng.|Giá mẫu|mỗi sản phẩm bàn giao|Ảnh 24Social tham chiếu hiển thị giá THB cho 1.000 đơn vị đã gồm VAT. Đơn vị, thuế và chiết khấu tài khoản API vẫn cần xác minh. Giá mẫu tại đây tính theo từng sản phẩm bàn giao.|Đã hoàn một phần|Đã tạo đơn xem trước|Ngày và giờ",
	es: "Planifica contenido, revisa canales y consulta informes de campañas|Los servicios y precios son ejemplos locales. No se cobra ni se envía nada a un proveedor.|Tarjetas|Tabla|Solo favoritos|Vista previa por lote|Introduce el código y la cantidad en cada línea, por ejemplo SOC-01, 2. Hasta 8 líneas.|Usa un código de prueba válido y un entero de 1 a 20 por línea, hasta 8 líneas.|Precio de ejemplo|por entregable|La referencia facilitada de 24Social muestra THB por 1.000 unidades con IVA. Quedan por verificar las unidades, el impuesto y los descuentos de cuenta de la API. El ejemplo se tarifa por entregable.|Reembolso parcial|Pedidos de prueba creados|Fecha y hora",
	pt: "Planeje conteúdo, revise canais e consulte relatórios de campanha|Serviços e preços são exemplos locais. Nada é cobrado ou enviado a um fornecedor.|Cartões|Tabela|Apenas favoritos|Prévia em lote|Informe um código e uma quantidade por linha, por exemplo SOC-01, 2. Até 8 linhas.|Use um código de prévia e um inteiro de 1 a 20 por linha, com até 8 linhas.|Preço de exemplo|por entrega|A referência fornecida do 24Social exibe THB por 1.000 unidades com IVA. Unidade, imposto e descontos da API ainda precisam de confirmação. O exemplo mostra o preço por entrega.|Reembolso parcial|Pedidos de exemplo criados|Data e hora",
	fr: "Planifiez vos contenus, vérifiez vos canaux et explorez les rapports de campagne|Services et tarifs sont des exemples locaux. Aucun paiement ni envoi au prestataire.|Cartes|Tableau|Favoris seulement|Aperçu par lot|Saisissez un code et une quantité par ligne, par exemple SOC-01, 2. Maximum 8 lignes.|Utilisez un code de test et un entier de 1 à 20 par ligne, jusqu’à 8 lignes.|Tarif d’exemple|par livrable|La référence 24Social fournie affiche des THB par 1 000 unités, TVA incluse. Les unités, la taxe et les remises de l’API restent à confirmer. Le tarif présenté ici est un exemple par livrable.|Remboursement partiel|Commandes de test créées|Date et heure",
	de: "Inhalte planen, Kanäle prüfen und Kampagnenberichte ansehen|Dienste und Preise sind lokale Beispiele. Es wird nichts berechnet oder an Anbieter gesendet.|Karten|Tabelle|Nur Favoriten|Stapelvorschau|Gib pro Zeile einen Servicecode und eine Menge ein, z. B. SOC-01, 2. Bis zu 8 Zeilen.|Nutze pro Zeile einen Vorschaucode und eine ganze Zahl von 1 bis 20, maximal 8 Zeilen.|Beispielpreis|je Leistung|Die bereitgestellte 24Social-Referenz zeigt THB je 1.000 Einheiten inklusive MwSt. Die API-Einheiten, Steuern und Kontorabatte sind noch zu prüfen. Hier gilt der Beispielpreis je Leistung.|Teilweise erstattet|Vorschauaufträge erstellt|Datum und Uhrzeit",
	ar: "خطط للمحتوى وراجع القنوات واستعرض تقارير الحملات|الخدمات والأسعار أمثلة محلية فقط. لن يُخصم أي مبلغ أو يُرسل شيء إلى مزوّد الخدمة.|بطاقات|جدول|المفضلة فقط|معاينة دفعة|أدخل رمز خدمة وكمية لكل سطر، مثل SOC-01, 2. الحد الأقصى 8 أسطر.|أدخل رمز خدمة تجريبية وعدداً صحيحاً من 1 إلى 20 في كل سطر، بحد أقصى 8 أسطر.|سعر تجريبي|لكل عمل مُسلّم|يعرض مرجع 24Social المقدم الأسعار بالبات التايلاندي لكل 1,000 وحدة شاملة الضريبة. وحدات الواجهة والضرائب وخصومات الحساب تحتاج إلى تحقق. السعر التجريبي هنا لكل عمل مُسلّم.|استرداد جزئي|أُنشئت طلبات تجريبية|التاريخ والوقت"
};
function usePreviewSocialCopy() {
	const { locale } = useI18n();
	return computed(() => {
		const values = (translations[localeCode(locale.value)] || translations.en).split("|");
		return Object.fromEntries(keys.map((key, index) => [key, values[index]]));
	});
}
// src/preview/preview-social-data.ts
var socialPlatforms = [
	{
		id: "facebook",
		name: "Facebook"
	},
	{
		id: "instagram",
		name: "Instagram"
	},
	{
		id: "tiktok",
		name: "TikTok"
	},
	{
		id: "youtube",
		name: "YouTube"
	},
	{
		id: "x",
		name: "X"
	},
	{
		id: "line",
		name: "LINE"
	},
	{
		id: "twitch",
		name: "Twitch"
	},
	{
		id: "shopee",
		name: "Shopee"
	},
	{
		id: "kick",
		name: "Kick"
	}
];
var socialStatuses = [
	"pending",
	"processing",
	"completed",
	"failed",
	"cancelled",
	"refunded",
	"partial"
];
var previewSocialServices = [
	["facebook", 0],
	["instagram", 1],
	["youtube", 2],
	["tiktok", 0],
	["x", 2],
	["line", 1],
	["twitch", 2],
	["shopee", 0],
	["kick", 1],
	["instagram", 2],
	["facebook", 1],
	["youtube", 0]
].map(([platform, kind], index) => ({
	id: index < 3 ? `social-sample-${index + 1}` : `social-preview-${index + 1}`,
	code: `SOC-${String(index + 1).padStart(2, "0")}`,
	platform,
	kind,
	price: previewMarketItems.social[kind].price,
	art: [
		"planner",
		"studio",
		"analytics"
	][kind],
	base: previewMarketItems.social[kind]
}));
function isSocialQuantity(input) {
	return typeof input === "number" && Number.isInteger(input) && input > 0 && input <= 20;
}
function sampleSocialHistory() {
	return socialStatuses.map((status, index) => {
		const service = previewSocialServices[index];
		return {
			id: `SO-PREVIEW-${1007 - index}`,
			serviceId: service.id,
			date: `2026-12-${String(15 - index).padStart(2, "0")}T04:00:00Z`,
			quantity: 1,
			amount: service.price,
			status,
			refundAmount: status === "refunded" ? service.price : status === "partial" ? Math.floor(service.price / 2) : 0
		};
	});
}
// src/preview/PreviewSocial.vue?vue&type=script&setup=true&lang.ts
var previewTimeZone = "Asia/Bangkok";
var pageSize = 5;
var PreviewSocial_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewSocial",
	__ssrInlineRender: true,
	props: { page: {} },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		useRouter();
		const { t, locale } = useI18n();
		const { copy } = usePreviewCopy();
		const words = usePreviewSocialCopy();
		const { localizeSample } = usePreviewMarketSamples();
		const activeLocale = computed(() => localeCode(locale.value));
		const money = computed(() => new Intl.NumberFormat(activeLocale.value, {
			style: "currency",
			currency: "THB"
		}));
		const dates = computed(() => new Intl.DateTimeFormat(activeLocale.value, {
			dateStyle: "medium",
			timeStyle: "short",
			timeZone: previewTimeZone
		}));
		const calendarDays = new Intl.DateTimeFormat("sv-SE", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			timeZone: previewTimeZone
		});
		const icons = {
			facebook: UserRound,
			instagram: Image,
			tiktok: Music2,
			youtube: Video,
			x: AtSign,
			line: MessageCircle,
			twitch: Radio,
			shopee: ShoppingBag,
			kick: Video
		};
		const platform = ref("all");
		const category = ref("all");
		const search = ref("");
		const view = ref("cards");
		const saved = ref([]);
		const quantity = ref(1);
		const orderServiceId = ref(previewSocialServices[0].id);
		const batchInput = ref("");
		const formError = ref(false);
		const orders = ref(sampleSocialHistory());
		const notice = ref("");
		const historyQuery = ref("");
		const historyStatus = ref("all");
		const startDate = ref("");
		const endDate = ref("");
		const historyPage = ref(1);
		ref();
		ref();
		const inspectedOrderId = ref("");
		const inspectedOrder = computed(() => orders.value.find((item) => item.id === inspectedOrderId.value));
		const catalog = computed(() => props.page === "catalog" || props.page === "dashboard" || props.page === "favorites");
		const dashboard = computed(() => props.page === "dashboard" || catalog.value && route.query.view === "dashboard");
		const favoritesOnly = computed(() => props.page === "favorites" || catalog.value && route.query.view === "favorites");
		const batch = computed(() => props.page === "order" && route.query.mode === "batch");
		const refunds = computed(() => props.page === "history" && route.query.view === "refunds");
		const chosenService = computed(() => previewSocialServices.find((service) => service.id === route.query.item) || previewSocialServices[0]);
		const orderService = computed(() => previewSocialServices.find((service) => service.id === orderServiceId.value) || chosenService.value);
		const validDateRange = computed(() => !startDate.value || !endDate.value || startDate.value <= endDate.value);
		const categories = computed(() => previewSocialServices.slice(0, 3).map((service) => localizeSample(service.base).category));
		const services = computed(() => {
			const filter = search.value.trim().toLocaleLowerCase();
			return previewSocialServices.filter((service) => (platform.value === "all" || service.platform === platform.value) && (category.value === "all" || category.value === service.kind) && (!favoritesOnly.value || saved.value.includes(service.id)) && (!filter || `${service.code} ${localizedTitle(service)} ${localizeSample(service.base).description}`.toLocaleLowerCase().includes(filter)));
		});
		const history = computed(() => orders.value.filter((row) => {
			const day = calendarDays.format(new Date(row.date));
			const query = historyQuery.value.trim().toLocaleLowerCase();
			const service = serviceFromOrder(row);
			return validDateRange.value && (!refunds.value || row.refundAmount > 0) && (historyStatus.value === "all" || row.status === historyStatus.value) && (!startDate.value || day >= startDate.value) && (!endDate.value || day <= endDate.value) && (!query || `${row.id} ${localizedTitle(service)}`.toLocaleLowerCase().includes(query));
		}));
		const pageCount = computed(() => Math.max(1, Math.ceil(history.value.length / pageSize)));
		const historyRows = computed(() => history.value.slice((historyPage.value - 1) * pageSize, historyPage.value * pageSize));
		const spent = computed(() => orders.value.reduce((total, row) => total + (["completed", "partial"].includes(row.status) ? row.amount - row.refundAmount : 0), 0));
		const waiting = computed(() => orders.value.filter((row) => row.status === "pending" || row.status === "processing").length);
		const title = computed(() => dashboard.value ? t("customer.dashboard") : favoritesOnly.value ? copy("favorites") : props.page === "details" ? t("socialCatalog.details") : props.page === "order" ? copy("order") : props.page === "history" ? refunds.value ? t("customer.refunds") : t("customer.history") : t("socialCatalog.001"));
		watch(() => route.query.platform, (value) => {
			platform.value = socialPlatforms.find((item) => item.id === value)?.id || "all";
		}, { immediate: true });
		watch([
			() => route.query.item,
			() => props.page,
			() => route.query.mode
		], () => {
			orderServiceId.value = chosenService.value.id;
			quantity.value = 1;
			formError.value = false;
		}, { immediate: true });
		watch([
			historyQuery,
			historyStatus,
			startDate,
			endDate,
			refunds
		], () => {
			historyPage.value = 1;
		});
		watch(pageCount, (count) => {
			historyPage.value = Math.min(historyPage.value, count);
		});
		function platformName(id) {
			return socialPlatforms.find((item) => item.id === id).name;
		}
		function localizedTitle(service) {
			return `${localizeSample(service.base).title} · ${platformName(service.platform)}`;
		}
		function statusLabel(status) {
			return status === "partial" ? words.value.partial : t(`customer.${status}`);
		}
		function serviceFromOrder(order) {
			return previewSocialServices.find((service) => service.id === order.serviceId) || previewSocialServices[0];
		}
		function socialLink(page, query = {}) {
			return {
				path: `/preview/social/${page}`,
				query
			};
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "social-center" }, _attrs))}><header class="social-center-hero"><div><p class="social-center-hero-label">`);
			_push(ssrRenderComponent(unref(Radio), {
				size: 15,
				"aria-hidden": "true"
			}, null, _parent));
			_push(` SocialOne · ${ssrInterpolate(unref(copy)("sample"))}</p><h1>${ssrInterpolate(title.value)}</h1><p>${ssrInterpolate(unref(words).intro)}</p></div><div class="social-center-art"><img${ssrRenderAttr("src", unref(getPreviewArtwork)("studio"))} alt="" width="320" height="134"><span>${ssrInterpolate(unref(copy)("previewAsset"))}</span></div></header><div class="social-center-layout"><aside class="social-center-side"${ssrRenderAttr("aria-label", unref(t)("socialCatalog.001"))}><nav${ssrRenderAttr("aria-label", unref(t)("socialCatalog.001"))} class="social-center-menu">`);
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("catalog", { view: "dashboard" }),
				"aria-current": dashboard.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(LayoutDashboard), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("customer.dashboard"))}`);
					} else return [createVNode(unref(LayoutDashboard), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(t)("customer.dashboard")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("catalog"),
				"aria-current": catalog.value && !dashboard.value && !favoritesOnly.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Grid2X2), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("socialCatalog.001"))}`);
					} else return [createVNode(unref(Grid2X2), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(t)("socialCatalog.001")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("catalog", { view: "favorites" }),
				"aria-current": favoritesOnly.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Heart), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(copy)("favorites"))} `);
						if (saved.value.length) _push(`<span class="social-center-count"${_scopeId}>${ssrInterpolate(saved.value.length)}</span>`);
						else _push(`<!---->`);
					} else return [
						createVNode(unref(Heart), {
							size: 18,
							"aria-hidden": "true"
						}),
						createTextVNode(toDisplayString(unref(copy)("favorites")) + " ", 1),
						saved.value.length ? (openBlock(), createBlock("span", {
							key: 0,
							class: "social-center-count"
						}, toDisplayString(saved.value.length), 1)) : createCommentVNode("", true)
					];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("order", { mode: "batch" }),
				"aria-current": batch.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(List), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(words).batch)}`);
					} else return [createVNode(unref(List), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(words).batch), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("history"),
				"aria-current": props.page === "history" && !refunds.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(CalendarDays), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("customer.history"))}`);
					} else return [createVNode(unref(CalendarDays), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(t)("customer.history")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, {
				to: socialLink("history", { view: "refunds" }),
				"aria-current": refunds.value ? "page" : void 0
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(Wallet), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("customer.refunds"))}`);
					} else return [createVNode(unref(Wallet), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(t)("customer.refunds")), 1)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/help/support" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(CircleHelp), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(copy)("help"))}`);
					} else return [createVNode(unref(CircleHelp), {
						size: 18,
						"aria-hidden": "true"
					}), createTextVNode(toDisplayString(unref(copy)("help")), 1)];
				}),
				_: 1
			}, _parent));
			_push(`</nav><div class="social-center-sidebar-wallet"><p>${ssrInterpolate(unref(copy)("testWallet"))}</p><strong>${ssrInterpolate(money.value.format(250))}</strong>`);
			_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/customer/wallet" }, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`${ssrInterpolate(unref(t)("customer.wallet"))} `);
						_push(ssrRenderComponent(unref(ArrowRight), {
							size: 14,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
					} else return [createTextVNode(toDisplayString(unref(t)("customer.wallet")) + " ", 1), createVNode(unref(ArrowRight), {
						size: 14,
						"aria-hidden": "true"
					})];
				}),
				_: 1
			}, _parent));
			_push(`</div></aside><div class="social-center-workspace"><p class="social-center-info">`);
			_push(ssrRenderComponent(unref(ShieldCheck), {
				size: 18,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`<span>${ssrInterpolate(unref(words).localOnly)}</span></p>`);
			if (dashboard.value) {
				_push(`<!--[--><section class="social-center-metrics"${ssrRenderAttr("aria-label", unref(t)("customer.dashboard"))}><div>`);
				_push(ssrRenderComponent(unref(UserRound), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(copy)("account"))}</span><strong>DEMO-01</strong></div><div>`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(t)("customer.membership"))}</span><strong>${ssrInterpolate(unref(copy)("sample"))}</strong></div><div>`);
				_push(ssrRenderComponent(unref(Wallet), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(copy)("testWallet"))}</span><strong>${ssrInterpolate(money.value.format(250))}</strong></div><div>`);
				_push(ssrRenderComponent(unref(BarChart3), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(t)("customer.spent"))}</span><strong>${ssrInterpolate(money.value.format(spent.value))}</strong></div><div>`);
				_push(ssrRenderComponent(unref(List), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(copy)("orders"))}</span><strong>${ssrInterpolate(orders.value.length)}</strong></div><div>`);
				_push(ssrRenderComponent(unref(Bell), {
					size: 20,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<span>${ssrInterpolate(unref(copy)("pending"))}</span><strong>${ssrInterpolate(waiting.value)}</strong></div></section><section class="social-center-panel"><div class="social-center-row"><h2>${ssrInterpolate(unref(t)("customer.activity"))}</h2>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "social-center-button",
					to: socialLink("catalog")
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(t)("socialCatalog.001"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(t)("socialCatalog.001")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`</div><ul class="social-center-activity"><!--[-->`);
				ssrRenderList(orders.value.slice(0, 4), (row) => {
					_push(`<li><div><strong>${ssrInterpolate(localizedTitle(serviceFromOrder(row)))}</strong><small>${ssrInterpolate(row.id)} · ${ssrInterpolate(dates.value.format(new Date(row.date)))}</small></div><button class="social-center-chip" type="button"${ssrRenderAttr("data-status", row.status)}>${ssrInterpolate(statusLabel(row.status))}</button></li>`);
				});
				_push(`<!--]--></ul></section><!--]-->`);
			} else if (catalog.value) {
				_push(`<div class="social-center-catalog"><div class="social-center-catalog-main"><section class="social-center-panel social-center-filters"><h2>${ssrInterpolate(unref(t)("socialCatalog.platformLabel"))}</h2><div class="social-center-platforms"><button type="button"${ssrRenderAttr("aria-pressed", platform.value === "all")}>`);
				_push(ssrRenderComponent(unref(Grid2X2), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(copy)("all"))}</button><!--[-->`);
				ssrRenderList(unref(socialPlatforms), (item) => {
					_push(`<button type="button"${ssrRenderAttr("aria-pressed", platform.value === item.id)}>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(icons[item.id]), {
						size: 19,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`${ssrInterpolate(item.name)}</button>`);
				});
				_push(`<!--]--></div><div class="social-center-filterrow"><label><span>${ssrInterpolate(unref(t)("socialCatalog.searchLabel"))}</span><input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", unref(t)("socialCatalog.004"))}></label><label><span>${ssrInterpolate(unref(copy)("category"))}</span><select><option value="all"${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, "all") : ssrLooseEqual(category.value, "all")) ? " selected" : ""}>${ssrInterpolate(unref(t)("socialCatalog.005"))}</option><!--[-->`);
				ssrRenderList(categories.value, (name, idx) => {
					_push(`<option${ssrRenderAttr("value", idx)}${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, idx) : ssrLooseEqual(category.value, idx)) ? " selected" : ""}>${ssrInterpolate(name)}</option>`);
				});
				_push(`<!--]--></select></label><button class="social-center-button" type="button">${ssrInterpolate(unref(copy)("clear"))}</button></div></section><div class="social-center-row social-center-results-head"><div><h2>${ssrInterpolate(favoritesOnly.value ? unref(words).favoriteOnly : unref(t)("socialCatalog.resultsHeading"))}</h2><small aria-live="polite">${ssrInterpolate(unref(t)("socialCatalog.resultsCount", { count: services.value.length }))}</small></div><div class="social-center-segment"${ssrRenderAttr("aria-label", unref(t)("socialCatalog.resultsHeading"))}><button type="button"${ssrRenderAttr("aria-pressed", view.value === "cards")}>`);
				_push(ssrRenderComponent(unref(Grid2X2), {
					size: 15,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(words).cards)}</button><button type="button"${ssrRenderAttr("aria-pressed", view.value === "table")}>`);
				_push(ssrRenderComponent(unref(List), {
					size: 15,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(words).table)}</button></div></div>`);
				if (!services.value.length) {
					_push(`<div class="social-center-panel social-center-empty">`);
					_push(ssrRenderComponent(unref(Search), {
						size: 24,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<strong>${ssrInterpolate(unref(t)("socialCatalog.011"))}</strong><p>${ssrInterpolate(unref(t)("socialCatalog.013"))}</p><button class="social-center-button" type="button">${ssrInterpolate(unref(copy)("clear"))}</button></div>`);
				} else if (view.value === "cards") {
					_push(`<div class="social-center-grid"><!--[-->`);
					ssrRenderList(services.value, (service) => {
						_push(`<article class="social-center-card"><div class="social-center-art"><img${ssrRenderAttr("src", unref(getPreviewArtwork)(service.art))} alt="" width="320" height="134" loading="lazy"><span>${ssrInterpolate(unref(copy)("previewAsset"))}</span></div><div class="social-center-card-body"><div class="social-center-row"><span class="social-center-chip">${ssrInterpolate(platformName(service.platform))}</span><button class="social-center-favorite" type="button"${ssrRenderAttr("aria-label", `${unref(copy)("favorites")} · ${localizedTitle(service)}`)}${ssrRenderAttr("aria-pressed", saved.value.includes(service.id))}>`);
						_push(ssrRenderComponent(unref(Heart), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</button></div><h3>`);
						_push(ssrRenderComponent(LocaleLink_default, { to: socialLink("details", { item: service.id }) }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(localizeSample)(service.base).title)}`);
								else return [createTextVNode(toDisplayString(unref(localizeSample)(service.base).title), 1)];
							}),
							_: 2
						}, _parent));
						_push(`</h3><p>${ssrInterpolate(unref(localizeSample)(service.base).description)}</p><div class="social-center-price"><strong>${ssrInterpolate(money.value.format(service.price))}</strong><small>${ssrInterpolate(unref(words).unit)} · ${ssrInterpolate(unref(words).samplePrice)}</small></div>`);
						_push(ssrRenderComponent(LocaleLink_default, {
							class: "social-center-card-link",
							to: socialLink("details", { item: service.id })
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(copy)("details"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(unref(copy)("details")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})];
							}),
							_: 2
						}, _parent));
						_push(`</div></article>`);
					});
					_push(`<!--]--></div>`);
				} else {
					_push(`<div class="social-center-panel social-center-tablewrap" tabindex="0"><table class="social-center-table"><thead><tr><th scope="col">ID</th><th scope="col">${ssrInterpolate(unref(t)("socialCatalog.001"))}</th><th scope="col">${ssrInterpolate(unref(t)("socialCatalog.platformLabel"))}</th><th scope="col">${ssrInterpolate(unref(words).samplePrice)}</th><th scope="col">${ssrInterpolate(unref(copy)("actions"))}</th></tr></thead><tbody><!--[-->`);
					ssrRenderList(services.value, (service) => {
						_push(`<tr><td>${ssrInterpolate(service.code)}</td><td>`);
						_push(ssrRenderComponent(LocaleLink_default, { to: socialLink("details", { item: service.id }) }, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(unref(localizeSample)(service.base).title)}`);
								else return [createTextVNode(toDisplayString(unref(localizeSample)(service.base).title), 1)];
							}),
							_: 2
						}, _parent));
						_push(`<small>${ssrInterpolate(unref(localizeSample)(service.base).category)}</small></td><td>${ssrInterpolate(platformName(service.platform))}</td><td>${ssrInterpolate(money.value.format(service.price))}</td><td><button class="social-center-favorite" type="button"${ssrRenderAttr("aria-label", `${unref(copy)("favorites")} · ${localizedTitle(service)}`)}${ssrRenderAttr("aria-pressed", saved.value.includes(service.id))}>`);
						_push(ssrRenderComponent(unref(Heart), {
							size: 18,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`</button></td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
				}
				_push(`</div><aside class="social-center-panel social-center-summary"><h2>${ssrInterpolate(unref(t)("socialCatalog.017"))}</h2><p class="social-center-chip">${ssrInterpolate(unref(copy)("sample"))}</p><p>${ssrInterpolate(unref(words).localOnly)}</p><details class="social-center-disclosure"><summary>${ssrInterpolate(unref(t)("socialCatalog.016"))}</summary><p>${ssrInterpolate(unref(words).pricingNote)}</p></details></aside></div>`);
			} else if (props.page === "details") {
				_push(`<div class="social-center-detail"><section class="social-center-panel social-center-detail-main"><div class="social-center-art"><img${ssrRenderAttr("src", unref(getPreviewArtwork)(chosenService.value.art))} alt="" width="320" height="134"><span>${ssrInterpolate(unref(copy)("previewAsset"))}</span></div><p class="social-center-chip">${ssrInterpolate(platformName(chosenService.value.platform))} · ${ssrInterpolate(unref(copy)("sample"))}</p><h2>${ssrInterpolate(unref(localizeSample)(chosenService.value.base).title)}</h2><p>${ssrInterpolate(unref(localizeSample)(chosenService.value.base).description)}</p><details class="social-center-disclosure"><summary>${ssrInterpolate(unref(copy)("terms"))}</summary><p>${ssrInterpolate(unref(words).localOnly)}</p></details></section><section class="social-center-panel social-center-summary"><h2>${ssrInterpolate(unref(words).samplePrice)}</h2><p class="social-center-price"><strong>${ssrInterpolate(money.value.format(chosenService.value.price))}</strong><small>${ssrInterpolate(unref(words).unit)}</small></p><p>${ssrInterpolate(unref(t)("socialCatalog.serviceId", { id: chosenService.value.code }))}</p><dl><div><dt>${ssrInterpolate(unref(t)("socialCatalog.017"))}</dt><dd>${ssrInterpolate(unref(copy)("sample"))}</dd></div><div><dt>${ssrInterpolate(unref(t)("socialCatalog.minimum"))}</dt><dd>1</dd></div><div><dt>${ssrInterpolate(unref(t)("socialCatalog.maximum"))}</dt><dd>${ssrInterpolate(unref(20))}</dd></div></dl>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "social-center-button primary",
					to: socialLink("order", { item: chosenService.value.id })
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(unref(copy)("runPreviewOrder"))} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(unref(copy)("runPreviewOrder")) + " ", 1), createVNode(unref(ArrowRight), {
							size: 16,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				_push(`<button class="social-center-button" type="button"${ssrRenderAttr("aria-pressed", saved.value.includes(chosenService.value.id))}>`);
				_push(ssrRenderComponent(unref(Heart), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(copy)("favorites"))}</button></section></div>`);
			} else if (props.page === "order") {
				_push(`<!--[--><nav class="social-center-segment"${ssrRenderAttr("aria-label", unref(copy)("order"))}>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					to: socialLink("order", { item: orderService.value.id }),
					"aria-current": !batch.value ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("order"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("order")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, {
					to: socialLink("order", { mode: "batch" }),
					"aria-current": batch.value ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(words).batch)}`);
						else return [createTextVNode(toDisplayString(unref(words).batch), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</nav><div class="social-center-detail">`);
				if (batch.value) {
					_push(`<form class="social-center-panel social-center-form"><label><span>${ssrInterpolate(unref(words).batch)}</span><textarea dir="ltr" rows="5" maxlength="250"${ssrRenderAttr("aria-invalid", formError.value || void 0)}${ssrRenderAttr("aria-describedby", formError.value ? "social-batch-guide social-batch-error" : "social-batch-guide")} placeholder="SOC-01, 1">${ssrInterpolate(batchInput.value)}</textarea></label><p id="social-batch-guide">${ssrInterpolate(unref(words).batchFormat)}</p>`);
					if (formError.value) _push(`<p id="social-batch-error" role="alert">${ssrInterpolate(unref(words).batchError)}</p>`);
					else _push(`<!---->`);
					_push(`<button class="social-center-button primary" type="submit">${ssrInterpolate(unref(copy)("runPreviewOrder"))}</button></form>`);
				} else {
					_push(`<form class="social-center-panel social-center-form" novalidate><label><span>${ssrInterpolate(unref(t)("socialCatalog.001"))}</span><select><!--[-->`);
					ssrRenderList(unref(previewSocialServices), (item) => {
						_push(`<option${ssrRenderAttr("value", item.id)}${ssrIncludeBooleanAttr(Array.isArray(orderServiceId.value) ? ssrLooseContain(orderServiceId.value, item.id) : ssrLooseEqual(orderServiceId.value, item.id)) ? " selected" : ""}>${ssrInterpolate(localizedTitle(item))}</option>`);
					});
					_push(`<!--]--></select></label><label><span>${ssrInterpolate(unref(copy)("quantity"))}</span><input${ssrRenderAttr("value", quantity.value)} type="number" min="1"${ssrRenderAttr("max", unref(20))} step="1" required${ssrRenderAttr("aria-invalid", formError.value || void 0)}${ssrRenderAttr("aria-describedby", formError.value ? "social-quantity-error" : void 0)}></label>`);
					if (formError.value) _push(`<p id="social-quantity-error" role="alert">${ssrInterpolate(unref(t)("socialCatalog.minimum"))} 1 · ${ssrInterpolate(unref(t)("socialCatalog.maximum"))} ${ssrInterpolate(unref(20))}</p>`);
					else _push(`<!---->`);
					_push(`<button class="social-center-button primary" type="submit">${ssrInterpolate(unref(copy)("runPreviewOrder"))}</button></form>`);
				}
				_push(`<section class="social-center-panel social-center-summary"><h2>${ssrInterpolate(batch.value ? unref(t)("socialCatalog.001") : unref(copy)("orderSummary"))}</h2>`);
				if (batch.value) {
					_push(`<div class="social-center-batch-list"><!--[-->`);
					ssrRenderList(unref(previewSocialServices), (item) => {
						_push(`<div><bdi>${ssrInterpolate(item.code)}</bdi><span>${ssrInterpolate(localizedTitle(item))}</span></div>`);
					});
					_push(`<!--]--></div>`);
				} else _push(`<!--[--><p class="social-center-summary-title">${ssrInterpolate(localizedTitle(orderService.value))}</p><dl><div><dt>${ssrInterpolate(unref(words).samplePrice)}</dt><dd>${ssrInterpolate(money.value.format(orderService.value.price))}</dd></div><div><dt>${ssrInterpolate(unref(copy)("total"))}</dt><dd>${ssrInterpolate(unref(isSocialQuantity)(quantity.value) ? money.value.format(orderService.value.price * quantity.value) : "—")}</dd></div></dl><!--]-->`);
				_push(`</section></div><!--]-->`);
			} else if (props.page === "history") {
				_push(`<!--[-->`);
				if (notice.value) _push(`<p class="social-center-info" role="status">${ssrInterpolate(notice.value)}</p>`);
				else _push(`<!---->`);
				_push(`<nav class="social-center-segment"${ssrRenderAttr("aria-label", unref(t)("customer.history"))}>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					to: socialLink("history"),
					"aria-current": !refunds.value ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(copy)("orders"))}`);
						else return [createTextVNode(toDisplayString(unref(copy)("orders")), 1)];
					}),
					_: 1
				}, _parent));
				_push(ssrRenderComponent(LocaleLink_default, {
					to: socialLink("history", { view: "refunds" }),
					"aria-current": refunds.value ? "page" : void 0
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("customer.refunds"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("customer.refunds")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</nav><section class="social-center-panel social-center-filters"><div class="social-center-filterrow social-center-history-filter"><label><span>${ssrInterpolate(unref(copy)("search"))}</span><input${ssrRenderAttr("value", historyQuery.value)} type="search"${ssrRenderAttr("placeholder", unref(t)("customer.search"))}></label><label><span>${ssrInterpolate(unref(copy)("status"))}</span><select><option value="all"${ssrIncludeBooleanAttr(Array.isArray(historyStatus.value) ? ssrLooseContain(historyStatus.value, "all") : ssrLooseEqual(historyStatus.value, "all")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
				ssrRenderList(unref(socialStatuses), (status) => {
					_push(`<option${ssrRenderAttr("value", status)}${ssrIncludeBooleanAttr(Array.isArray(historyStatus.value) ? ssrLooseContain(historyStatus.value, status) : ssrLooseEqual(historyStatus.value, status)) ? " selected" : ""}>${ssrInterpolate(statusLabel(status))}</option>`);
				});
				_push(`<!--]--></select></label><label><span>${ssrInterpolate(unref(t)("customer.start"))}</span><input${ssrRenderAttr("value", startDate.value)} type="date"></label><label><span>${ssrInterpolate(unref(t)("customer.end"))}</span><input${ssrRenderAttr("value", endDate.value)} type="date"></label></div>`);
				if (!validDateRange.value) _push(`<p role="alert">${ssrInterpolate(unref(t)("adminCenter.analytics.invalidRange"))}</p>`);
				else _push(`<!---->`);
				_push(`</section>`);
				if (!historyRows.value.length) {
					_push(`<div class="social-center-panel social-center-empty">`);
					_push(ssrRenderComponent(unref(Search), {
						size: 24,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`${ssrInterpolate(unref(copy)("empty"))}</div>`);
				} else {
					_push(`<div class="social-center-panel social-center-tablewrap" tabindex="0"><table class="social-center-table social-center-order-table"><thead><tr><th scope="col">${ssrInterpolate(unref(t)("customer.orderNumber"))}</th><th scope="col">${ssrInterpolate(unref(words).date)}</th><th scope="col">${ssrInterpolate(unref(t)("socialCatalog.001"))}</th><th scope="col">${ssrInterpolate(unref(copy)("amount"))}</th><th scope="col">${ssrInterpolate(unref(copy)("status"))}</th><th scope="col">${ssrInterpolate(unref(copy)("details"))}</th></tr></thead><tbody><!--[-->`);
					ssrRenderList(historyRows.value, (row) => {
						_push(`<tr><td><bdi>${ssrInterpolate(row.id)}</bdi></td><td>${ssrInterpolate(dates.value.format(new Date(row.date)))}</td><td>${ssrInterpolate(localizedTitle(serviceFromOrder(row)))}</td><td>${ssrInterpolate(money.value.format(refunds.value ? row.refundAmount : row.amount))}</td><td><span class="social-center-chip"${ssrRenderAttr("data-status", row.status)}>${ssrInterpolate(statusLabel(row.status))}</span></td><td><button class="social-center-button" type="button">${ssrInterpolate(unref(copy)("details"))}</button></td></tr>`);
					});
					_push(`<!--]--></tbody></table></div>`);
				}
				if (pageCount.value > 1) {
					_push(`<div class="social-center-pagination"><button class="social-center-button" type="button"${ssrRenderAttr("aria-label", unref(copy)("previous"))}${ssrIncludeBooleanAttr(historyPage.value === 1) ? " disabled" : ""}>`);
					_push(ssrRenderComponent(unref(ChevronLeft), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button><span aria-live="polite">${ssrInterpolate(historyPage.value)} / ${ssrInterpolate(pageCount.value)}</span><button class="social-center-button" type="button"${ssrRenderAttr("aria-label", unref(copy)("next"))}${ssrIncludeBooleanAttr(historyPage.value === pageCount.value) ? " disabled" : ""}>`);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button></div>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			if (props.page === "details") _push(`<details class="social-center-panel social-center-disclosure"><summary>${ssrInterpolate(unref(t)("socialCatalog.016"))}</summary><p>${ssrInterpolate(unref(words).pricingNote)}</p></details>`);
			else _push(`<!---->`);
			_push(`</div></div><dialog class="social-center-dialog" aria-labelledby="social-order-heading">`);
			if (inspectedOrder.value) {
				_push(`<div class="social-center-dialog-body"><div class="social-center-row"><h2 id="social-order-heading" tabindex="-1"><bdi>${ssrInterpolate(inspectedOrder.value.id)}</bdi></h2><button class="social-center-favorite" type="button"${ssrRenderAttr("aria-label", unref(copy)("close"))}>`);
				_push(ssrRenderComponent(unref(X), {
					size: 19,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`</button></div><p>${ssrInterpolate(localizedTitle(serviceFromOrder(inspectedOrder.value)))}</p><dl><div><dt>${ssrInterpolate(unref(copy)("quantity"))}</dt><dd>${ssrInterpolate(inspectedOrder.value.quantity)}</dd></div><div><dt>${ssrInterpolate(unref(copy)("amount"))}</dt><dd>${ssrInterpolate(money.value.format(inspectedOrder.value.amount))}</dd></div>`);
				if (inspectedOrder.value.refundAmount) _push(`<div><dt>${ssrInterpolate(unref(t)("customer.refunded"))}</dt><dd>${ssrInterpolate(money.value.format(inspectedOrder.value.refundAmount))}</dd></div>`);
				else _push(`<!---->`);
				_push(`</dl><h3>${ssrInterpolate(unref(t)("customer.timeline"))}</h3><ol class="social-center-timeline"><li><span>${ssrInterpolate(dates.value.format(new Date(inspectedOrder.value.date)))}</span><strong>${ssrInterpolate(unref(words).queued)}</strong></li><li><span>${ssrInterpolate(unref(copy)("status"))}</span><strong>${ssrInterpolate(statusLabel(inspectedOrder.value.status))}</strong></li></ol>`);
				if (["completed", "partial"].includes(inspectedOrder.value.status)) _push(`<button type="button" class="social-center-button">${ssrInterpolate(unref(t)("customer.requestRefund"))} · ${ssrInterpolate(unref(copy)("sample"))}</button>`);
				else _push(`<!---->`);
				_push(`</div>`);
			} else _push(`<!---->`);
			_push(`</dialog></div>`);
		};
	}
});
// src/preview/PreviewSocial.vue
var _sfc_setup = PreviewSocial_vue_vue_type_script_setup_true_lang_default.setup;
PreviewSocial_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewSocial.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewSocial_default = PreviewSocial_vue_vue_type_script_setup_true_lang_default;
export { PreviewSocial_default as default };
