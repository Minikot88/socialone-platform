import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, getCurrentInstance, inject, mergeProps, nextTick, onMounted, onScopeDispose, openBlock, reactive, ref, renderList, resolveDynamicComponent, toDisplayString, unref, useSSRContext, vModelCheckbox, vModelSelect, vModelText, watch, withCtx, withDirectives, withModifiers } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { createReusableTemplate } from "@vueuse/core";
import { H as LocaleLink_default, I as sampleLabel, U as api, V as _plugin_vue_export_helper_default, et as usePublicData, j as useSession, p as Button_default, tt as useI18n } from "../entry-server.js";
import { routeLocationKey } from "vue-router";
import { Armchair, Cable, Clapperboard, Cloud, ExternalLink, Gamepad2, Headphones, Keyboard, ListChecks, Monitor, Mouse, PackageSearch, PenTool, Radio, Search, ShieldCheck, SlidersHorizontal, Ticket, Tv, Users, Webcam } from "lucide-vue-next";
import { a as DialogContent_default, i as DialogDescription_default, n as DialogTitle_default, r as DialogHeader_default, s as Dialog_default, t as DialogTrigger_default } from "./dialog-BTXJkrVp.js";
import { t as MembershipWorkspace_default } from "./MembershipWorkspace-CqRp5jnm.js";
// src/i18n/affiliate-browse.ts
var affiliateBrowseLocales = {
	th: {
		updatedAfter: "ตรวจสอบตั้งแต่วันที่ (UTC)",
		updatedBefore: "ตรวจสอบถึงวันที่ (UTC)",
		oldest: "ตรวจสอบเก่าสุด",
		reset: "ล้างการค้นหา ตัวกรอง และรายการเปรียบเทียบ"
	},
	en: {
		updatedAfter: "Checked on or after (UTC)",
		updatedBefore: "Checked on or before (UTC)",
		oldest: "Oldest check first",
		reset: "Reset search, filters, and comparison"
	},
	"zh-hans": {
		updatedAfter: "核查起始日期（UTC）",
		updatedBefore: "核查截止日期（UTC）",
		oldest: "最早核查优先",
		reset: "重置搜索、筛选和比较"
	},
	"zh-hant": {
		updatedAfter: "查核起始日期（UTC）",
		updatedBefore: "查核截止日期（UTC）",
		oldest: "最早查核優先",
		reset: "重設搜尋、篩選與比較"
	},
	ja: {
		updatedAfter: "確認日の開始日（UTC）",
		updatedBefore: "確認日の終了日（UTC）",
		oldest: "確認日が古い順",
		reset: "検索・絞り込み・比較をリセット"
	},
	ko: {
		updatedAfter: "확인 시작일 (UTC)",
		updatedBefore: "확인 종료일 (UTC)",
		oldest: "오래된 확인일 순",
		reset: "검색, 필터 및 비교 초기화"
	},
	id: {
		updatedAfter: "Diperiksa sejak (UTC)",
		updatedBefore: "Diperiksa hingga (UTC)",
		oldest: "Pemeriksaan terlama",
		reset: "Reset pencarian, filter, dan perbandingan"
	},
	ms: {
		updatedAfter: "Disemak mulai (UTC)",
		updatedBefore: "Disemak hingga (UTC)",
		oldest: "Semakan paling lama",
		reset: "Tetapkan semula carian, penapis dan perbandingan"
	},
	vi: {
		updatedAfter: "Đã kiểm tra từ ngày (UTC)",
		updatedBefore: "Đã kiểm tra đến ngày (UTC)",
		oldest: "Kiểm tra cũ nhất trước",
		reset: "Đặt lại tìm kiếm, bộ lọc và so sánh"
	},
	es: {
		updatedAfter: "Verificado desde (UTC)",
		updatedBefore: "Verificado hasta (UTC)",
		oldest: "Verificación más antigua primero",
		reset: "Restablecer búsqueda, filtros y comparación"
	},
	pt: {
		updatedAfter: "Verificado a partir de (UTC)",
		updatedBefore: "Verificado até (UTC)",
		oldest: "Verificação mais antiga primeiro",
		reset: "Redefinir pesquisa, filtros e comparação"
	},
	fr: {
		updatedAfter: "Vérifié à partir du (UTC)",
		updatedBefore: "Vérifié jusqu’au (UTC)",
		oldest: "Vérification la plus ancienne d’abord",
		reset: "Réinitialiser la recherche, les filtres et la comparaison"
	},
	de: {
		updatedAfter: "Geprüft ab (UTC)",
		updatedBefore: "Geprüft bis (UTC)",
		oldest: "Älteste Prüfung zuerst",
		reset: "Suche, Filter und Vergleich zurücksetzen"
	},
	ar: {
		updatedAfter: "تم التحقق في أو بعد (UTC)",
		updatedBefore: "تم التحقق في أو قبل (UTC)",
		oldest: "الأقدم تحققًا أولًا",
		reset: "إعادة ضبط البحث وعوامل التصفية والمقارنة"
	}
};
function affiliateBrowseCopy(locale) {
	return affiliateBrowseLocales[locale] ?? affiliateBrowseLocales.th;
}
// src/i18n/affiliate-collection.ts
var copy = {
	th: {
		all: "ข้อเสนอทั้งหมด",
		favorites: "รายการโปรด",
		recent: "ดูล่าสุด",
		clear: "ล้างประวัติการดู",
		favorite: "บันทึกเป็นรายการโปรด",
		alerts: "ติดตามการแจ้งเตือน",
		related: "ข้อเสนอที่เกี่ยวข้อง",
		noFavorites: "ยังไม่มีข้อเสนอในรายการโปรด",
		noRecent: "ยังไม่มีข้อเสนอที่ดูล่าสุด",
		noRelated: "ยังไม่มีข้อเสนออื่นในหมวดนี้",
		error: "เข้าถึงรายการของคุณไม่สำเร็จ กรุณาลองโหลดใหม่",
		preferenceNote: "เมื่อเปิดติดตามข้อเสนอ ระบบจะใช้การตั้งค่าแจ้งเตือนราคาเปลี่ยนแปลงสำหรับราคา และต้องเปิดทั้งโปรโมชันและสินค้าใหม่สำหรับข้อเสนอใหม่ในหมวดเดียวกัน"
	},
	en: {
		all: "All offers",
		favorites: "Favorites",
		recent: "Recently viewed",
		clear: "Clear viewing history",
		favorite: "Save to favorites",
		alerts: "Follow offer alerts",
		related: "Related offers",
		noFavorites: "No favorite offers yet",
		noRecent: "No recently viewed offers yet",
		noRelated: "No other offers in this category yet",
		error: "Your offer collection is unavailable. Try loading it again.",
		preferenceNote: "Offer alerts use your price changes preference. New offers in the same category require both promotions and new products to be enabled."
	},
	"zh-hans": {
		all: "全部优惠",
		favorites: "收藏",
		recent: "最近浏览",
		clear: "清除浏览记录",
		favorite: "加入收藏",
		alerts: "订阅优惠提醒",
		related: "相关优惠",
		noFavorites: "暂无收藏的优惠",
		noRecent: "暂无最近浏览的优惠",
		noRelated: "该类别暂无其他优惠",
		error: "暂时无法访问您的优惠列表。请重新加载。",
		preferenceNote: "价格提醒采用您的价格变动设置。同类别的新优惠提醒需要同时启用促销和新品通知。"
	},
	"zh-hant": {
		all: "所有優惠",
		favorites: "收藏",
		recent: "最近瀏覽",
		clear: "清除瀏覽記錄",
		favorite: "加入收藏",
		alerts: "訂閱優惠通知",
		related: "相關優惠",
		noFavorites: "尚無收藏的優惠",
		noRecent: "尚無最近瀏覽的優惠",
		noRelated: "這個類別暫無其他優惠",
		error: "目前無法存取您的優惠清單。請重新載入。",
		preferenceNote: "價格通知依您的價格變動設定而定。同類別的新優惠通知須同時開啟促銷和新商品通知。"
	},
	ja: {
		all: "すべてのオファー",
		favorites: "お気に入り",
		recent: "最近見たオファー",
		clear: "閲覧履歴を消去",
		favorite: "お気に入りに保存",
		alerts: "オファー通知をフォロー",
		related: "関連オファー",
		noFavorites: "お気に入りのオファーはまだありません",
		noRecent: "最近見たオファーはまだありません",
		noRelated: "このカテゴリに他のオファーはまだありません",
		error: "オファー一覧にアクセスできません。もう一度読み込んでください。",
		preferenceNote: "価格通知には価格変更の設定が適用されます。同じカテゴリの新着オファーを受け取るには、プロモーションと新商品の通知を両方オンにしてください。"
	},
	ko: {
		all: "모든 상품",
		favorites: "즐겨찾기",
		recent: "최근 본 상품",
		clear: "열람 기록 지우기",
		favorite: "즐겨찾기에 저장",
		alerts: "상품 알림 받기",
		related: "관련 상품",
		noFavorites: "즐겨찾는 상품이 아직 없습니다",
		noRecent: "최근 본 상품이 없습니다",
		noRelated: "이 카테고리에 다른 상품이 아직 없습니다",
		error: "상품 목록에 접근할 수 없습니다. 다시 불러와 주세요.",
		preferenceNote: "가격 알림은 가격 변동 설정을 따릅니다. 같은 카테고리의 새 상품 알림을 받으려면 프로모션과 신상품 알림을 모두 켜야 합니다."
	},
	id: {
		all: "Semua penawaran",
		favorites: "Favorit",
		recent: "Baru dilihat",
		clear: "Hapus riwayat penayangan",
		favorite: "Simpan ke favorit",
		alerts: "Ikuti notifikasi penawaran",
		related: "Penawaran terkait",
		noFavorites: "Belum ada penawaran favorit",
		noRecent: "Belum ada penawaran yang baru dilihat",
		noRelated: "Belum ada penawaran lain dalam kategori ini",
		error: "Koleksi penawaran Anda tidak tersedia. Coba muat ulang.",
		preferenceNote: "Notifikasi harga mengikuti preferensi perubahan harga. Untuk menerima notifikasi penawaran baru dalam kategori yang sama, aktifkan promo dan produk baru."
	},
	ms: {
		all: "Semua tawaran",
		favorites: "Kegemaran",
		recent: "Baru dilihat",
		clear: "Padam sejarah tontonan",
		favorite: "Simpan sebagai kegemaran",
		alerts: "Ikuti makluman tawaran",
		related: "Tawaran berkaitan",
		noFavorites: "Belum ada tawaran kegemaran",
		noRecent: "Belum ada tawaran yang baru dilihat",
		noRelated: "Belum ada tawaran lain dalam kategori ini",
		error: "Koleksi tawaran anda tidak tersedia. Cuba muat semula.",
		preferenceNote: "Makluman harga mengikut tetapan perubahan harga. Untuk tawaran baharu dalam kategori yang sama, hidupkan makluman promosi dan produk baharu."
	},
	vi: {
		all: "Tất cả ưu đãi",
		favorites: "Yêu thích",
		recent: "Đã xem gần đây",
		clear: "Xóa lịch sử xem",
		favorite: "Lưu vào mục yêu thích",
		alerts: "Theo dõi thông báo ưu đãi",
		related: "Ưu đãi liên quan",
		noFavorites: "Chưa có ưu đãi yêu thích",
		noRecent: "Chưa có ưu đãi đã xem gần đây",
		noRelated: "Chưa có ưu đãi nào khác trong danh mục này",
		error: "Không thể truy cập bộ sưu tập ưu đãi. Hãy thử tải lại.",
		preferenceNote: "Thông báo về giá tuân theo cài đặt thay đổi giá. Để nhận thông báo về ưu đãi mới trong cùng danh mục, hãy bật cả khuyến mãi và sản phẩm mới."
	},
	es: {
		all: "Todas las ofertas",
		favorites: "Favoritas",
		recent: "Vistas recientemente",
		clear: "Borrar historial de ofertas vistas",
		favorite: "Guardar en favoritas",
		alerts: "Seguir alertas de la oferta",
		related: "Ofertas relacionadas",
		noFavorites: "Todavía no tienes ofertas favoritas",
		noRecent: "Todavía no hay ofertas vistas recientemente",
		noRelated: "Todavía no hay otras ofertas en esta categoría",
		error: "Tu colección de ofertas no está disponible. Intenta volver a cargarla.",
		preferenceNote: "Las alertas de precio siguen tu preferencia para cambios de precio. Para recibir avisos de nuevas ofertas en la misma categoría, activa las promociones y los productos nuevos."
	},
	pt: {
		all: "Todas as ofertas",
		favorites: "Favoritas",
		recent: "Vistas recentemente",
		clear: "Limpar histórico de visualização",
		favorite: "Guardar nas favoritas",
		alerts: "Seguir alertas da oferta",
		related: "Ofertas relacionadas",
		noFavorites: "Ainda não há ofertas favoritas",
		noRecent: "Ainda não há ofertas vistas recentemente",
		noRelated: "Ainda não há outras ofertas nesta categoria",
		error: "A sua coleção de ofertas está indisponível. Tente carregá-la novamente.",
		preferenceNote: "Os alertas de preço seguem a sua preferência para alterações de preço. Para receber alertas de novas ofertas na mesma categoria, ative as promoções e os produtos novos."
	},
	fr: {
		all: "Toutes les offres",
		favorites: "Favoris",
		recent: "Vues récemment",
		clear: "Effacer l’historique de consultation",
		favorite: "Ajouter aux favoris",
		alerts: "Suivre les alertes de l’offre",
		related: "Offres similaires",
		noFavorites: "Aucune offre favorite pour le moment",
		noRecent: "Aucune offre consultée récemment",
		noRelated: "Aucune autre offre dans cette catégorie pour le moment",
		error: "Votre collection d’offres est indisponible. Essayez de la recharger.",
		preferenceNote: "Les alertes de prix suivent votre préférence pour les changements de prix. Pour recevoir les nouvelles offres de la même catégorie, activez les promotions et les nouveaux produits."
	},
	de: {
		all: "Alle Angebote",
		favorites: "Favoriten",
		recent: "Kürzlich angesehen",
		clear: "Ansichtsverlauf löschen",
		favorite: "In Favoriten speichern",
		alerts: "Angebotsmeldungen folgen",
		related: "Ähnliche Angebote",
		noFavorites: "Noch keine Angebote in den Favoriten",
		noRecent: "Noch keine kürzlich angesehenen Angebote",
		noRelated: "Noch keine weiteren Angebote in dieser Kategorie",
		error: "Ihre Angebotssammlung ist nicht verfügbar. Versuchen Sie, sie erneut zu laden.",
		preferenceNote: "Preismeldungen richten sich nach Ihrer Einstellung für Preisänderungen. Für neue Angebote derselben Kategorie müssen Aktionen und neue Produkte aktiviert sein."
	},
	ar: {
		all: "جميع العروض",
		favorites: "المفضلة",
		recent: "شوهدت مؤخرًا",
		clear: "مسح سجل المشاهدة",
		favorite: "إضافة إلى المفضلة",
		alerts: "متابعة تنبيهات العرض",
		related: "عروض ذات صلة",
		noFavorites: "لا توجد عروض مفضلة بعد",
		noRecent: "لا توجد عروض شوهدت مؤخرًا",
		noRelated: "لا توجد عروض أخرى في هذه الفئة بعد",
		error: "تعذّر الوصول إلى مجموعة عروضك. حاول تحميلها مرة أخرى.",
		preferenceNote: "تتبع تنبيهات الأسعار إعداد تغيّر الأسعار. لتلقي تنبيهات العروض الجديدة في الفئة نفسها، فعّل العروض الترويجية والمنتجات الجديدة معًا."
	}
};
function affiliateCollectionCopy(locale) {
	return copy[locale] ?? copy.th;
}
// src/services/affiliate-search.ts
var normalize = (value, locale = "th") => String(value ?? "").normalize("NFKC").toLocaleLowerCase(locale);
var publicState = (offer) => offer.is_sample === true || offer.state === void 0 || offer.state === "published";
var finitePrice = (offer) => Number.isSafeInteger(offer.price_minor) && Number(offer.price_minor) >= 0 ? Number(offer.price_minor) : void 0;
function affiliateTimestamp(value) {
	const parsed = value ? Date.parse(value) : NaN;
	return Number.isFinite(parsed) ? parsed : void 0;
}
function affiliateCalendarDate(value) {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
	const date = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
	return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? value : "";
}
var tokenMatches = (fields, query, locale) => {
	const terms = normalize(query, locale).trim().split(/\s+/).filter(Boolean);
	if (!terms.length) return true;
	const haystack = normalize(fields.filter((value) => value !== void 0 && value !== null).join(" "), locale);
	return terms.every((term) => haystack.includes(term));
};
function compareMissingLast(left, right, direction) {
	if (left === void 0 && right === void 0) return 0;
	if (left === void 0) return 1;
	if (right === void 0) return -1;
	return (left - right) * direction;
}
function filterAffiliateOffers(offers, filters = {}) {
	const locale = filters.locale || "th";
	const category = normalize(filters.category, locale);
	const brand = normalize(filters.brand, locale);
	const merchant = normalize(filters.merchant, locale);
	const requestedPlatforms = (filters.platforms ?? []).map((value) => normalize(value, locale)).filter(Boolean);
	const after = affiliateCalendarDate(filters.updatedAfter);
	const before = affiliateCalendarDate(filters.updatedBefore);
	const start = after ? Date.parse(`${after}T00:00:00Z`) : -1e400;
	const end = before ? Date.parse(`${before}T23:59:59.999Z`) : 1e400;
	const result = offers.filter((offer) => {
		if (!publicState(offer)) return false;
		if (category && normalize(offer.category, locale) !== category) return false;
		if (brand && normalize(offer.brand, locale) !== brand) return false;
		if (merchant && normalize(offer.merchant, locale) !== merchant) return false;
		if (filters.availableOnly && offer.availability !== true && offer.availability !== "available") return false;
		if (after || before) {
			const updated = affiliateTimestamp(offer.last_updated);
			if (updated === void 0 || updated < start || updated > end) return false;
		}
		const price = finitePrice(offer);
		if (filters.minPriceMinor !== void 0 && (price === void 0 || price < filters.minPriceMinor)) return false;
		if (filters.maxPriceMinor !== void 0 && (price === void 0 || price > filters.maxPriceMinor)) return false;
		if (requestedPlatforms.length && !requestedPlatforms.every((platform) => (offer.platforms ?? []).some((item) => normalize(item, locale) === platform))) return false;
		if (filters.specifications && !Object.entries(filters.specifications).every(([key, expected]) => {
			const actual = offer.specifications?.[key];
			return isPublicSpecificationKey(key) && actual !== void 0 && normalize(actual, locale) === normalize(expected, locale);
		})) return false;
		return tokenMatches([
			offer.title,
			offer.category,
			offer.brand,
			offer.merchant,
			offer.description,
			offer.region,
			...offer.platforms ?? [],
			...offer.features ?? [],
			offer.subscription_period,
			offer.renewal_terms,
			offer.cancellation_info,
			...Object.entries(offer.specifications ?? {}).flatMap(([key, value]) => isPublicSpecificationKey(key) && [
				"string",
				"number",
				"boolean"
			].includes(typeof value) ? [key, value] : [])
		], filters.query ?? "", locale);
	});
	const sort = filters.sort ?? "latest";
	return result.sort((left, right) => {
		if (sort === "price-asc" || sort === "price-desc") {
			const priceOrder = compareMissingLast(finitePrice(left), finitePrice(right), sort === "price-asc" ? 1 : -1);
			if (priceOrder) return priceOrder;
		} else {
			const dateOrder = compareMissingLast(affiliateTimestamp(left.last_updated), affiliateTimestamp(right.last_updated), sort === "oldest" ? 1 : -1);
			if (dateOrder) return dateOrder;
		}
		return String(left.id).localeCompare(String(right.id), locale, { numeric: true });
	});
}
function toggleAffiliateComparison(selected, offerId, max = 4) {
	const unique = selected.filter((value, index, all) => all.findIndex((candidate) => candidate === value) === index).slice(0, 4);
	const index = unique.findIndex((value) => value === offerId);
	if (index >= 0) return unique.filter((_value, current) => current !== index);
	const limit = Math.max(0, Math.min(4, Math.floor(max)));
	return unique.length >= limit ? unique : [...unique, offerId];
}
function isPublicSpecificationKey(key) {
	return !/(?:private|secret|password|credential|token|commission|internal|margin|cost)/i.test(key.normalize("NFKC"));
}
function displayValue(value) {
	if (value === null || value === void 0) return null;
	if (typeof value === "string") return value.trim() || null;
	if (typeof value === "number" || typeof value === "boolean") return String(value);
	if (Array.isArray(value)) return value.map(displayValue).filter((item) => item !== null).join(" · ") || null;
	if (typeof value === "object") return Object.entries(value).filter(([key]) => isPublicSpecificationKey(key)).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, displayValue(item)]).filter((entry) => entry[1] !== null).map(([key, item]) => `${key}: ${item}`).join(" · ") || null;
	return null;
}
var fixedComparisonFields = [
	{
		key: "category",
		label: "Category"
	},
	{
		key: "brand",
		label: "Brand"
	},
	{
		key: "merchant",
		label: "Merchant"
	},
	{
		key: "price_minor",
		label: "Price (minor units)"
	},
	{
		key: "currency",
		label: "Currency"
	},
	{
		key: "region",
		label: "Region"
	},
	{
		key: "platforms",
		label: "Platforms"
	},
	{
		key: "subscription_period",
		label: "Subscription period"
	},
	{
		key: "features",
		label: "Features"
	},
	{
		key: "renewal_terms",
		label: "Renewal terms"
	},
	{
		key: "cancellation_info",
		label: "Cancellation"
	},
	{
		key: "availability",
		label: "Availability"
	},
	{
		key: "last_updated",
		label: "Source checked"
	}
];
function buildAffiliateComparison(offers, selectedIds) {
	const selected = selectedIds.filter((id, index, all) => all.findIndex((candidate) => candidate === id) === index).slice(0, 4).map((id) => offers.find((offer) => offer.id === id && publicState(offer))).filter((offer) => Boolean(offer));
	const fields = /* @__PURE__ */ new Map();
	for (const field of fixedComparisonFields) fields.set(field.key, {
		label: field.label,
		value: (offer) => offer[field.key]
	});
	const specKeys = [...new Set(selected.flatMap((offer) => Object.keys(offer.specifications ?? {}).filter(isPublicSpecificationKey)))].sort();
	for (const key of specKeys) fields.set(`specifications.${key}`, {
		label: key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
		value: (offer) => offer.specifications?.[key]
	});
	return {
		offers: selected,
		rows: [...fields].map(([key, field]) => ({
			key,
			label: field.label,
			values: selected.map((offer) => displayValue(field.value(offer)))
		})).filter((row) => row.values.some((value) => value !== null))
	};
}
// src/services/affiliate-browse.ts
var facets = [
	"category",
	"brand",
	"merchant",
	"currency",
	"region",
	"provider_name",
	"subscription_period"
];
var sorts = [
	"latest",
	"oldest",
	"price-asc",
	"price-desc"
];
var maxStorageLength = 4096;
function emptyAffiliateBrowse() {
	return {
		category: "",
		brand: "",
		merchant: "",
		currency: "",
		availability: "",
		platform: "",
		specification: "",
		specificationValue: "",
		region: "",
		provider_name: "",
		subscription_period: "",
		minPrice: "",
		maxPrice: "",
		updatedAfter: "",
		updatedBefore: "",
		sort: "latest",
		page: 1,
		selectedIds: []
	};
}
function currencyDigits(locale, code) {
	if (!code) return 2;
	try {
		return new Intl.NumberFormat(locale, {
			style: "currency",
			currency: code
		}).resolvedOptions().maximumFractionDigits ?? 2;
	} catch {
		return 2;
	}
}
function toMinorPrice(value, digits) {
	if (String(value).trim() === "") return void 0;
	const amount = Number(value);
	if (!Number.isFinite(amount) || amount < 0) return void 0;
	const minor = Math.round(amount * 10 ** digits);
	return Number.isSafeInteger(minor) ? minor : void 0;
}
function selectedValue(raw, allowed) {
	return typeof raw === "string" && raw.length <= 256 && allowed.includes(raw) ? raw : "";
}
function storedPrice(raw, digits) {
	return typeof raw === "number" && toMinorPrice(raw, digits) !== void 0 ? raw : "";
}
function partitionKey(market, locale) {
	return `socialone:affiliate-browse:v1:${market}:${locale}`;
}
function affiliateRouteOfferId(raw) {
	if (typeof raw !== "string" || !/^[1-9]\d{0,15}$/.test(raw)) return void 0;
	const id = Number(raw);
	return Number.isSafeInteger(id) && String(id) === raw ? id : void 0;
}
function revalidateAffiliateBrowse(raw, offers, market, locale) {
	const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
	const rows = offers.filter((offer) => offer.type === market && (offer.is_sample === true || offer.state === void 0 || offer.state === "published"));
	const state = emptyAffiliateBrowse();
	for (const field of facets) state[field] = selectedValue(input[field], rows.map((offer) => offer[field]));
	state.platform = selectedValue(input.platform, rows.flatMap((offer) => offer.platforms ?? []));
	state.specification = selectedValue(input.specification, rows.flatMap((offer) => Object.keys(offer.specifications ?? {}).filter(isPublicSpecificationKey)));
	if (state.specification) {
		const values = rows.flatMap((offer) => {
			const value = offer.specifications?.[state.specification];
			return [
				"string",
				"number",
				"boolean"
			].includes(typeof value) ? [String(value)] : [];
		});
		state.specificationValue = selectedValue(input.specificationValue, values);
	}
	if (input.availability === "available" && rows.some((offer) => offer.availability === "available" || offer.availability === true)) state.availability = "available";
	state.updatedAfter = affiliateCalendarDate(input.updatedAfter);
	state.updatedBefore = affiliateCalendarDate(input.updatedBefore);
	if (state.updatedAfter && state.updatedBefore && state.updatedAfter > state.updatedBefore) {
		state.updatedAfter = "";
		state.updatedBefore = "";
	}
	if (sorts.includes(input.sort)) state.sort = input.sort;
	const currencies = [...new Set(rows.map((offer) => offer.currency).filter(Boolean))];
	const priceCurrency = state.currency || (currencies.length === 1 ? currencies[0] ?? "" : "");
	if (priceCurrency && priceCurrency === input.priceCurrency) {
		const digits = currencyDigits(locale, priceCurrency);
		state.minPrice = storedPrice(input.minPrice, digits);
		state.maxPrice = storedPrice(input.maxPrice, digits);
		if (typeof state.minPrice === "number" && typeof state.maxPrice === "number" && state.minPrice > state.maxPrice) {
			state.minPrice = "";
			state.maxPrice = "";
		}
	} else if (state.sort === "price-asc" || state.sort === "price-desc") state.sort = "latest";
	if (typeof input.page === "number" && Number.isSafeInteger(input.page) && input.page > 0) state.page = input.page;
	if (Array.isArray(input.selectedIds) && input.selectedIds.length <= 4) {
		const ids = new Set(rows.map((offer) => offer.id));
		state.selectedIds = [...new Set(input.selectedIds.filter((id) => (typeof id === "string" && id.length <= 80 || Number.isSafeInteger(id) && id > 0) && ids.has(id)))];
	}
	return {
		state,
		priceCurrency
	};
}
function loadAffiliateBrowse(market, locale, offers) {
	try {
		const raw = window.sessionStorage.getItem(partitionKey(market, locale));
		if (raw && raw.length <= maxStorageLength) return revalidateAffiliateBrowse(JSON.parse(raw), offers, market, locale).state;
	} catch {}
	return emptyAffiliateBrowse();
}
function saveAffiliateBrowse(market, locale, offers, current) {
	try {
		const key = partitionKey(market, locale);
		const { state, priceCurrency } = revalidateAffiliateBrowse(current, offers, market, locale);
		const defaults = JSON.stringify(emptyAffiliateBrowse());
		const encoded = JSON.stringify({
			...state,
			priceCurrency
		});
		if (JSON.stringify(state) === defaults || encoded.length > maxStorageLength) window.sessionStorage.removeItem(key);
		else window.sessionStorage.setItem(key, encoded);
	} catch {}
}
// src/services/affiliate-collection.ts
var emptyCollection = () => ({
	favorite_ids: [],
	recent_ids: [],
	alert_ids: []
});
function isCollectableAffiliateOffer(offer, market) {
	return !offer.is_sample && offer.type === market && (offer.state === void 0 || offer.state === "published") && typeof offer.id === "number" && Number.isSafeInteger(offer.id) && offer.id > 0;
}
function groupRelatedOffers(offers, market, categoryKey) {
	const groups = /* @__PURE__ */ new Map();
	for (const offer of filterAffiliateOffers(offers)) {
		if (!isCollectableAffiliateOffer(offer, market)) continue;
		const key = categoryKey(offer.category);
		if (!key) continue;
		const group = groups.get(key) ?? [];
		if (group.length < 5) group.push(offer);
		groups.set(key, group);
	}
	return groups;
}
function useAffiliateCollection(market) {
	const pinia = getCurrentInstance()?.appContext.config.globalProperties.$pinia;
	const session = pinia ? useSession(pinia) : void 0;
	const mounted = ref(false);
	const customer = computed(() => mounted.value && session?.account?.role === "customer" ? session.account : null);
	const collection = ref(emptyCollection());
	const ready = ref(false);
	const failed = ref(false);
	const queued = ref(0);
	const busy = computed(() => queued.value > 0);
	let version = 0;
	let queue = Promise.resolve();
	function request(change) {
		const account = customer.value;
		if (!account) return;
		const type = market.value;
		const csrf = account.csrf;
		const requestVersion = version;
		queued.value += 1;
		queue = queue.then(async () => {
			if (version !== requestVersion) return;
			try {
				const current = change ? await api("affiliate/collection", {
					body: {
						type,
						...change
					},
					csrf
				}) : await api(`affiliate/collection?type=${type}`);
				if (version !== requestVersion) return;
				collection.value = current;
				ready.value = true;
				failed.value = false;
			} catch {
				if (version === requestVersion) failed.value = true;
			} finally {
				if (version === requestVersion) queued.value -= 1;
			}
		});
		return queue;
	}
	function act(action, offer) {
		if (!isCollectableAffiliateOffer(offer, market.value)) return;
		if (action !== "view" && (!ready.value || busy.value || failed.value)) return;
		if (action === "subscribe" && !collection.value.favorite_ids.includes(offer.id)) return;
		return request({
			action,
			offer_id: offer.id
		});
	}
	watch([
		() => customer.value?.id,
		() => customer.value?.csrf,
		market
	], () => {
		version += 1;
		queue = Promise.resolve();
		queued.value = 0;
		collection.value = emptyCollection();
		ready.value = false;
		failed.value = false;
		request();
	}, { flush: "sync" });
	onMounted(() => {
		mounted.value = true;
	});
	onScopeDispose(() => {
		version += 1;
	});
	return {
		customer,
		collection,
		ready,
		busy,
		failed,
		act,
		reload: () => {
			if (!busy.value) request();
		},
		clear: () => {
			if (ready.value && !busy.value && !failed.value && collection.value.recent_ids.length) request({ action: "clear" });
		}
	};
}
// src/pages/AffiliateMarketplace.vue?vue&type=script&setup=true&lang.ts
var pageSize = 12;
var catalogPageSize = 200;
var AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AffiliateMarketplace",
	__ssrInlineRender: true,
	props: { market: {} },
	setup(__props) {
		const sampleIcons = {
			gear_mouse: Mouse,
			gear_keyboard: Keyboard,
			gear_headset: Headphones,
			gear_controller: Gamepad2,
			gear_monitor: Monitor,
			gear_chair: Armchair,
			gear_streaming: Webcam,
			gear_accessories: Cable,
			membership_gaming: Ticket,
			membership_console: Tv,
			membership_cloud: Cloud,
			membership_community: Users,
			membership_productivity: ListChecks,
			membership_design: PenTool,
			membership_streaming: Radio,
			membership_video: Clapperboard
		};
		const props = __props;
		const { locale, t } = useI18n();
		const route = inject(routeLocationKey, null);
		const targetOfferId = computed(() => affiliateRouteOfferId(route?.query.offer));
		const showMembershipWorkspace = computed(() => props.market === "membership" && !targetOfferId.value);
		const membershipDirectory = ref();
		const targetOffer = ref();
		const targetLoading = ref(!!targetOfferId.value);
		const targetHeading = ref();
		const snapshot = usePublicData();
		function publicOffers(rows) {
			return rows.filter((offer) => offer.type === props.market && (offer.is_sample === true || offer.state === void 0 || offer.state === "published")).map((offer) => ({
				...offer,
				...offer.is_sample && {
					image_url: null,
					destination_url: null,
					source_url: null,
					source_name: null,
					last_updated: null
				},
				specifications: Object.fromEntries(Object.entries(offer.specifications ?? {}).filter(([key, value]) => isPublicSpecificationKey(key) && [
					"string",
					"number",
					"boolean"
				].includes(typeof value) && String(value).trim()))
			}));
		}
		async function openMembershipDirectory(event) {
			const directory = membershipDirectory.value;
			if (!directory) return;
			event.preventDefault();
			directory.open = true;
			await nextTick();
			directory.querySelector("summary")?.focus();
		}
		function offersFromSnapshot() {
			const data = snapshot.value;
			if (data?.page !== "offers" || data.locale !== locale.value || data.affiliate_market !== props.market || !Array.isArray(data.affiliate_offers)) return void 0;
			return publicOffers(data.affiliate_offers);
		}
		const snapshotOffers = computed(offersFromSnapshot);
		const hasSnapshot = computed(() => snapshotOffers.value !== void 0);
		const offers = ref(snapshotOffers.value ?? []);
		const loading = ref(!hasSnapshot.value);
		const error = ref("");
		const { customer, collection, ready: collectionReady, busy: collectionBusy, failed: collectionFailed, act: collectionAction, reload: reloadCollection, clear: clearRecent } = useAffiliateCollection(computed(() => props.market));
		const collectionCopy = computed(() => affiliateCollectionCopy(locale.value));
		const browseCopy = computed(() => affiliateBrowseCopy(locale.value));
		const collectionView = ref("all");
		const expanded = ref(/* @__PURE__ */ new Set());
		const [DefineAffiliateFilters, AffiliateFilters] = createReusableTemplate();
		const filtersOpen = ref(false);
		const resultsHeading = ref();
		let requestVersion = 0;
		let targetVersion = 0;
		let editedBeforeRefresh = false;
		const catalogReady = ref(false);
		const viewingPersonal = computed(() => !!customer.value && collectionView.value !== "all");
		const publicBrowse = reactive(emptyAffiliateBrowse());
		const personalBrowse = reactive(emptyAffiliateBrowse());
		const publicQuery = ref("");
		const personalQuery = ref("");
		const browse = computed(() => viewingPersonal.value ? personalBrowse : publicBrowse);
		const query = computed({
			get: () => viewingPersonal.value ? personalQuery.value : publicQuery.value,
			set: (value) => {
				if (viewingPersonal.value) personalQuery.value = value;
				else {
					if (!catalogReady.value) editedBeforeRefresh = true;
					publicQuery.value = value;
				}
				browse.value.page = 1;
			}
		});
		const detailFields = [
			"region",
			"provider_name",
			"subscription_period"
		];
		const favorites = computed(() => new Set(collection.value.favorite_ids));
		const alerts = computed(() => new Set(collection.value.alert_ids));
		const recentOrder = computed(() => new Map(collection.value.recent_ids.map((id, index) => [id, index])));
		const personalOffers = computed(() => {
			const rows = collection.value.offers;
			return Array.isArray(rows) ? publicOffers(rows) : offers.value;
		});
		const collectionOffers = computed(() => {
			if (!viewingPersonal.value) return offers.value;
			const ids = collectionView.value === "favorites" ? favorites.value : recentOrder.value;
			return personalOffers.value.filter((offer) => isCollectableAffiliateOffer(offer, props.market) && ids.has(offer.id));
		});
		const labels = computed(() => ({
			title: t(props.market === "gear" ? "affiliateMarketplace.titleGear" : "affiliateMarketplace.titleMembership"),
			view: t(props.market === "gear" ? "affiliateMarketplace.viewMerchant" : "affiliateMarketplace.viewProvider"),
			sample: sampleLabel(locale.value)
		}));
		function optionsFor(field) {
			return [...new Set(collectionOffers.value.map((offer) => offer[field]).filter((value) => !!value))].sort((a, b) => a.localeCompare(b, locale.value));
		}
		const categories = computed(() => optionsFor("category"));
		const brands = computed(() => optionsFor("brand"));
		const merchants = computed(() => optionsFor("merchant"));
		const detailFilters = computed(() => [
			{
				field: "region",
				label: t("affiliateMarketplace.comparison.region"),
				values: optionsFor("region")
			},
			{
				field: "provider_name",
				label: t("affiliateMarketplace.provider"),
				values: optionsFor("provider_name")
			},
			{
				field: "subscription_period",
				label: t("affiliateMarketplace.period"),
				values: optionsFor("subscription_period")
			}
		]);
		const detailOptions = computed(() => detailFilters.value.filter((filter) => filter.values.length));
		function currenciesIn(rows) {
			return [...new Set(rows.map((offer) => offer.currency).filter((value) => !!value))].sort();
		}
		function effectiveCurrency(currency, available) {
			return currency || (available.length === 1 ? available[0] ?? "" : "");
		}
		const publicCurrencies = computed(() => currenciesIn(offers.value));
		const currencies = computed(() => viewingPersonal.value ? currenciesIn(collectionOffers.value) : publicCurrencies.value);
		const activeCurrency = computed(() => effectiveCurrency(browse.value.currency, currencies.value));
		const priceDigits = computed(() => currencyDigits(locale.value, activeCurrency.value));
		const priceStep = computed(() => 1 / 10 ** priceDigits.value);
		const platforms = computed(() => [...new Set(collectionOffers.value.flatMap((offer) => offer.platforms ?? []))].sort((a, b) => a.localeCompare(b, locale.value)));
		const specifications = computed(() => [...new Set(collectionOffers.value.flatMap((offer) => Object.keys(offer.specifications ?? {})))].sort((a, b) => a.localeCompare(b, locale.value)));
		const specificationValues = computed(() => [...new Set(collectionOffers.value.flatMap((offer) => {
			const key = browse.value.specification;
			const value = key ? offer.specifications?.[key] : void 0;
			return value === void 0 || value === null ? [] : [String(value)];
		}))].sort((a, b) => a.localeCompare(b, locale.value)));
		const hasAvailability = computed(() => collectionOffers.value.some((offer) => availabilityLabel(offer.availability)));
		const hasSamples = computed(() => offers.value.some((offer) => offer.is_sample));
		const relatedGroups = computed(() => groupRelatedOffers(offers.value, props.market, relatedCategory));
		const activeFilters = computed(() => {
			const state = browse.value;
			return {
				query: query.value,
				locale: locale.value,
				category: state.category,
				brand: state.brand,
				merchant: state.merchant,
				minPriceMinor: activeCurrency.value ? toMinorPrice(state.minPrice, priceDigits.value) : void 0,
				maxPriceMinor: activeCurrency.value ? toMinorPrice(state.maxPrice, priceDigits.value) : void 0,
				platforms: state.platform ? [state.platform] : void 0,
				specifications: state.specification && state.specificationValue ? { [state.specification]: state.specificationValue } : void 0,
				sort: !activeCurrency.value && (state.sort === "price-asc" || state.sort === "price-desc") ? "latest" : state.sort,
				updatedAfter: affiliateCalendarDate(state.updatedAfter),
				updatedBefore: affiliateCalendarDate(state.updatedBefore),
				currency: state.currency,
				availableOnly: !!state.availability,
				region: state.region,
				provider_name: state.provider_name,
				subscription_period: state.subscription_period
			};
		});
		const appliedCount = computed(() => {
			const filters = activeFilters.value;
			return [
				filters.category,
				filters.brand,
				filters.merchant,
				filters.platforms,
				filters.specifications,
				filters.minPriceMinor,
				filters.maxPriceMinor,
				filters.currency,
				filters.availableOnly || "",
				filters.updatedAfter,
				filters.updatedBefore,
				...detailFields.map((field) => filters[field])
			].filter((value) => value !== void 0 && value !== "").length + Number(filters.sort !== "latest");
		});
		const searchItems = computed(() => collectionOffers.value.map((offer) => {
			const updated = affiliateTimestamp(offer.last_updated);
			const price = publicPrice(offer);
			return {
				...offer,
				offer,
				description: [
					offer.description,
					localizedCategory(offer.category),
					offer.provider_name,
					offer.source_name,
					offer.currency,
					price?.formatter.format(price.amount),
					price ? String(price.amount) : "",
					availabilityLabel(offer.availability),
					updated === void 0 ? "" : new Date(updated).toISOString(),
					formattedDate(offer.last_updated)
				].filter(Boolean).join(" ")
			};
		}));
		const visibleOffers = computed(() => {
			const filters = activeFilters.value;
			const result = filterAffiliateOffers(searchItems.value.filter((item) => (!filters.currency || item.currency === filters.currency) && detailFilters.value.every(({ field }) => !filters[field] || item[field] === filters[field])), filters).map((item) => item.offer);
			if (viewingPersonal.value && collectionView.value === "recent" && filters.sort === "latest") return result.sort((left, right) => recentOrder.value.get(Number(left.id)) - recentOrder.value.get(Number(right.id)));
			return result;
		});
		const pageCount = computed(() => Math.max(1, Math.ceil(visibleOffers.value.length / pageSize)));
		const pagedOffers = computed(() => {
			if (targetOfferId.value) return targetOffer.value ? [targetOffer.value] : [];
			return visibleOffers.value.slice((browse.value.page - 1) * pageSize, browse.value.page * pageSize);
		});
		const comparison = computed(() => buildAffiliateComparison(collectionOffers.value, browse.value.selectedIds));
		const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
		const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
			dateStyle: "medium",
			timeStyle: "short",
			timeZone: "UTC"
		}));
		const priceFormatter = computed(() => {
			const language = locale.value;
			const formats = /* @__PURE__ */ new Map();
			return (code) => {
				let formatter = formats.get(code);
				if (!formatter) {
					formatter = new Intl.NumberFormat(language, {
						style: "currency",
						currency: code
					});
					formats.set(code, formatter);
				}
				return formatter;
			};
		});
		const comparisonRows = computed(() => [...comparison.value.rows, {
			key: "provider_name",
			label: t("affiliateMarketplace.provider"),
			values: comparison.value.offers.map((offer) => offer.provider_name ?? null)
		}].map((row) => ({
			...row,
			label: row.key === "last_updated" ? t("affiliateMarketplace.updated") : localizedComparisonLabel(row.key, row.label),
			values: row.values.map((value, index) => {
				if (value === null) return value;
				if (row.key === "category") return localizedCategory(value);
				if (row.key === "availability") return availabilityLabel(value);
				if (row.key === "last_updated") return formattedDate(value) ?? null;
				if (row.key === "price_minor") {
					const selectedOffer = comparison.value.offers[index];
					return selectedOffer ? formattedPrice(selectedOffer) : null;
				}
				return value;
			})
		})).filter((row) => row.values.some((value) => value !== null)));
		function availabilityLabel(value) {
			if (value === true || value === "true") value = "available";
			if (value === false || value === "false") value = "unavailable";
			if (value === "available" || value === "limited" || value === "unavailable" || value === "unknown") return t(`affiliateAdmin.${value}`);
			return null;
		}
		function categoryKey(value) {
			const key = value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
			if ([
				"gear_mouse",
				"gear_keyboard",
				"gear_headset",
				"gear_controller",
				"gear_monitor",
				"gear_pc",
				"gear_laptop",
				"gear_chair",
				"gear_streaming",
				"gear_accessories",
				"gear_components",
				"membership_gaming",
				"membership_console",
				"membership_cloud",
				"membership_community",
				"membership_licenses",
				"membership_productivity",
				"membership_design",
				"membership_creator",
				"membership_streaming",
				"membership_video"
			].includes(key)) return key;
			return {
				gaming_mouse: "gear_mouse",
				gaming_keyboard: "gear_keyboard",
				gaming_headset: "gear_headset",
				game_controller: "gear_controller",
				gaming_monitor: "gear_monitor",
				gaming_pc: "gear_pc",
				gaming_laptop: "gear_laptop",
				gaming_chair: "gear_chair",
				streaming_equipment: "gear_streaming",
				gaming_accessories: "gear_accessories",
				computer_components: "gear_components",
				gaming_subscriptions: "membership_gaming",
				console_membership: "membership_console",
				cloud_gaming: "membership_cloud",
				community_membership: "membership_community",
				software_licenses: "membership_licenses",
				productivity_tools: "membership_productivity",
				design_tools: "membership_design",
				creator_tools: "membership_creator",
				streaming_tools: "membership_streaming",
				video_editing_software: "membership_video"
			}[key];
		}
		function localizedCategory(value) {
			const key = categoryKey(value);
			return key ? t(`affiliateMarketplace.categories.${key}`) : value;
		}
		function relatedCategory(value) {
			return categoryKey(value) ?? value.normalize("NFKC").trim().toLowerCase();
		}
		function relatedOffers(offer) {
			return (relatedGroups.value.get(relatedCategory(offer.category)) ?? []).filter((item) => item.id !== offer.id).slice(0, 4);
		}
		function toggleRelated(offer) {
			if (expanded.value.delete(offer.id)) return;
			expanded.value.add(offer.id);
			collectionAction("view", offer);
		}
		function isFavorite(offer) {
			return typeof offer.id === "number" && favorites.value.has(offer.id);
		}
		function isAlerted(offer) {
			return typeof offer.id === "number" && alerts.value.has(offer.id);
		}
		async function toggleFavorite(offer, event) {
			const saved = isFavorite(offer);
			const trigger = event.currentTarget;
			const restoreFocus = saved && collectionView.value === "favorites" && document.activeElement === trigger;
			await collectionAction(saved ? "unsave" : "save", offer);
			await nextTick();
			if (restoreFocus && !trigger.isConnected && document.activeElement === document.body) resultsHeading.value?.focus();
		}
		function selectCollection(view) {
			if (view === collectionView.value) return;
			Object.assign(personalBrowse, emptyAffiliateBrowse());
			personalQuery.value = "";
			expanded.value.clear();
			collectionView.value = view;
		}
		function localizedComparisonLabel(key, fallback) {
			const translated = {
				category: "category",
				brand: "brand",
				merchant: "merchant",
				price_minor: "price",
				currency: "currency",
				region: "region",
				platforms: "platforms",
				subscription_period: "subscriptionPeriod",
				features: "features",
				renewal_terms: "renewal",
				cancellation_info: "cancellation",
				availability: "availability"
			}[key];
			return translated ? t(`affiliateMarketplace.comparison.${translated}`) : fallback;
		}
		function resetFilters() {
			query.value = "";
			Object.assign(browse.value, {
				...emptyAffiliateBrowse(),
				selectedIds: browse.value.selectedIds
			});
			changeFilters();
		}
		function resetBrowsing() {
			resetFilters();
			browse.value.selectedIds = [];
		}
		function changeFilters() {
			if (!viewingPersonal.value) editedBeforeRefresh = true;
			browse.value.page = 1;
		}
		function reconcileFilters() {
			const state = browse.value;
			for (const [field, options] of [
				["category", categories.value],
				["brand", brands.value],
				["merchant", merchants.value],
				["currency", currencies.value],
				["platform", platforms.value],
				["specification", specifications.value],
				["specificationValue", specificationValues.value]
			]) if (state[field] && !options.includes(state[field])) state[field] = "";
			for (const { field, values } of detailFilters.value) if (!values.includes(state[field])) state[field] = "";
			if (!collectionOffers.value.some((offer) => offer.availability === "available" || offer.availability === true)) state.availability = "";
		}
		function toggleCompare(id) {
			if (!viewingPersonal.value) editedBeforeRefresh = true;
			browse.value.selectedIds = toggleAffiliateComparison(browse.value.selectedIds, id);
		}
		function clearComparison() {
			if (!viewingPersonal.value) editedBeforeRefresh = true;
			browse.value.selectedIds = [];
		}
		async function changePage(target) {
			if (target < 1 || target > pageCount.value || browse.value.page === target) return;
			if (!viewingPersonal.value) editedBeforeRefresh = true;
			browse.value.page = target;
			await nextTick();
			resultsHeading.value?.focus();
		}
		function imageUrl(offer) {
			return safeExternalUrl(offer.image_url);
		}
		function safeExternalUrl(value) {
			if (!value) return void 0;
			try {
				const url = new URL(value);
				return url.protocol === "https:" && !url.username && !url.password ? url.href : void 0;
			} catch {
				return;
			}
		}
		function publicPrice(offer) {
			if (typeof offer.price_minor !== "number" || !Number.isSafeInteger(offer.price_minor) || offer.price_minor < 0 || !offer.currency) return void 0;
			const currencyCode = offer.currency;
			try {
				const formatter = priceFormatter.value(currencyCode);
				return {
					amount: offer.price_minor / 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2),
					formatter
				};
			} catch {
				return;
			}
		}
		function formattedPrice(offer) {
			const price = publicPrice(offer);
			return price?.formatter.format(price.amount);
		}
		function formattedDate(value) {
			const timestamp = affiliateTimestamp(value);
			return timestamp === void 0 ? void 0 : `${dateFormat.value.format(timestamp)} UTC`;
		}
		async function load() {
			const version = ++requestVersion;
			const market = props.market;
			const language = locale.value;
			if (!hasSnapshot.value) loading.value = true;
			error.value = "";
			try {
				const rows = /* @__PURE__ */ new Map();
				const cursors = /* @__PURE__ */ new Set();
				let after;
				do {
					const result = await api(`affiliate/offers?type=${market}${after ? `&after=${after}` : ""}`);
					if (version !== requestVersion || market !== props.market || language !== locale.value) return;
					if (!Array.isArray(result.offers) || result.offers.length > catalogPageSize) throw new Error("Invalid offer catalog");
					for (const row of publicOffers(result.offers)) rows.set(row.id, row);
					if (result.offers.length < catalogPageSize) break;
					const last = result.offers.at(-1)?.id;
					after = typeof last === "number" ? affiliateRouteOfferId(String(last)) : void 0;
					if (after === void 0 || cursors.has(after)) throw new Error("Invalid offer catalog cursor");
					cursors.add(after);
				} while (after);
				offers.value = [...rows.values()];
				if (!editedBeforeRefresh) {
					Object.assign(publicBrowse, loadAffiliateBrowse(market, language, offers.value));
					if (publicQuery.value.trim()) publicBrowse.page = 1;
				}
				if (!viewingPersonal.value) publicBrowse.page = Math.min(publicBrowse.page, pageCount.value);
				catalogReady.value = true;
			} catch {
				if (version === requestVersion) error.value = t("affiliateMarketplace.error");
			} finally {
				if (version === requestVersion) loading.value = false;
			}
		}
		async function loadTarget() {
			const version = ++targetVersion;
			const id = targetOfferId.value;
			const market = props.market;
			targetOffer.value = void 0;
			targetLoading.value = !!id;
			if (!id) return;
			selectCollection("all");
			try {
				const result = await api(`affiliate/offers/${id}`);
				if (version !== targetVersion || targetOfferId.value !== id || market !== props.market || result.offer?.id !== id) return;
				targetOffer.value = publicOffers([result.offer])[0];
				if (targetOffer.value) {
					await nextTick();
					if (version === targetVersion) targetHeading.value?.[0]?.focus();
				}
			} catch {} finally {
				if (version === targetVersion) targetLoading.value = false;
			}
		}
		for (const state of [publicBrowse, personalBrowse]) watch(() => state.specification, () => {
			state.specificationValue = "";
		}, { flush: "sync" });
		watch([browse, activeCurrency], ([state, code], [oldState, oldCode]) => {
			if (state !== oldState || code === oldCode) return;
			state.minPrice = "";
			state.maxPrice = "";
			if (state.sort === "price-asc" || state.sort === "price-desc") state.sort = "latest";
		}, { flush: "sync" });
		watch([browse, pageCount], ([state, count]) => {
			state.page = Math.min(state.page, count);
		});
		watch(collectionOffers, (rows) => {
			const ids = new Set(rows.map((offer) => offer.id));
			const state = browse.value;
			state.selectedIds = state.selectedIds.filter((id) => ids.has(id));
			reconcileFilters();
		});
		watch([
			publicBrowse,
			publicQuery,
			catalogReady
		], () => {
			if (!catalogReady.value) return;
			saveAffiliateBrowse(props.market, locale.value, offers.value, {
				...publicBrowse,
				page: publicQuery.value.trim() ? 1 : publicBrowse.page,
				priceCurrency: effectiveCurrency(publicBrowse.currency, publicCurrencies.value)
			});
		}, {
			deep: true,
			flush: "post"
		});
		watch([() => customer.value?.id, () => customer.value?.csrf], () => {
			selectCollection("all");
			if (publicQuery.value) publicBrowse.page = 1;
			publicQuery.value = "";
			expanded.value.clear();
			filtersOpen.value = false;
		});
		watch([() => props.market, locale], () => {
			selectCollection("all");
			catalogReady.value = false;
			editedBeforeRefresh = false;
			filtersOpen.value = false;
			publicQuery.value = "";
			Object.assign(publicBrowse, emptyAffiliateBrowse());
			offers.value = snapshotOffers.value ?? [];
			loading.value = !hasSnapshot.value;
			load();
		});
		watch([
			() => props.market,
			locale,
			targetOfferId
		], () => {
			loadTarget();
		});
		onMounted(() => {
			load();
			loadTarget();
		});
		onScopeDispose(() => {
			requestVersion += 1;
			targetVersion += 1;
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({ class: ["affiliate-market", { "affiliate-market--membership": showMembershipWorkspace.value }] }, _attrs))} data-v-ee95ffe5>`);
			if (showMembershipWorkspace.value) _push(ssrRenderComponent(MembershipWorkspace_default, null, {
				directory: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) _push(`<a href="#membership-directory" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(locale) === "th" ? "ดูแค็ตตาล็อกและรายการบันทึก" : "Browse catalog and saved offers")}</a>`);
					else return [createVNode("a", {
						href: "#membership-directory",
						onClick: openMembershipDirectory
					}, toDisplayString(unref(locale) === "th" ? "ดูแค็ตตาล็อกและรายการบันทึก" : "Browse catalog and saved offers"), 1)];
				}),
				_: 1
			}, _parent));
			else _push(`<!---->`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(showMembershipWorkspace.value ? "details" : "div"), {
				id: showMembershipWorkspace.value ? "membership-directory" : void 0,
				ref_key: "membershipDirectory",
				ref: membershipDirectory,
				class: "affiliate-directory"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						if (showMembershipWorkspace.value) _push(`<summary data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(locale) === "th" ? "แค็ตตาล็อกข้อเสนอและรายการบันทึก" : "Offer catalog and saved offers")}</summary>`);
						else _push(`<!---->`);
						_push(`<header class="affiliate-hero" data-v-ee95ffe5${_scopeId}><div class="affiliate-hero__copy" data-v-ee95ffe5${_scopeId}><p class="affiliate-eyebrow" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.eyebrow"))}</p>`);
						ssrRenderVNode(_push, createVNode(resolveDynamicComponent(showMembershipWorkspace.value ? "h2" : "h1"), null, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) _push(`${ssrInterpolate(labels.value.title)}`);
								else return [createTextVNode(toDisplayString(labels.value.title), 1)];
							}),
							_: 1
						}), _parent, _scopeId);
						if (!hasSamples.value) _push(`<p class="affiliate-intro" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.intro"))}</p>`);
						else _push(`<!---->`);
						_push(`</div><div class="affiliate-hero__mark" aria-hidden="true" data-v-ee95ffe5${_scopeId}>`);
						_push(ssrRenderComponent(unref(PackageSearch), {
							size: 50,
							"stroke-width": 1.35
						}, null, _parent, _scopeId));
						_push(`</div></header><aside id="affiliate-disclosure" class="affiliate-disclosure"${ssrRenderAttr("aria-label", unref(t)("affiliateMarketplace.disclosureTitle"))} data-v-ee95ffe5${_scopeId}>`);
						_push(ssrRenderComponent(unref(ShieldCheck), {
							size: 20,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<div data-v-ee95ffe5${_scopeId}><strong data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosureTitle"))}</strong><p data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosure"))}</p></div></aside>`);
						if (unref(customer) && !targetOfferId.value) {
							_push(`<section class="affiliate-collection"${ssrRenderAttr("aria-label", collectionCopy.value.favorites)} data-v-ee95ffe5${_scopeId}><div class="affiliate-collection-actions" data-v-ee95ffe5${_scopeId}>`);
							_push(ssrRenderComponent(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "all" ? "default" : "outline",
								"aria-pressed": collectionView.value === "all",
								onClick: ($event) => selectCollection("all")
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(collectionCopy.value.all)}`);
									else return [createTextVNode(toDisplayString(collectionCopy.value.all), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(ssrRenderComponent(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "favorites" ? "default" : "outline",
								"aria-pressed": collectionView.value === "favorites",
								disabled: !unref(collectionReady),
								onClick: ($event) => selectCollection("favorites")
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(collectionCopy.value.favorites)}`);
									else return [createTextVNode(toDisplayString(collectionCopy.value.favorites), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(ssrRenderComponent(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "recent" ? "default" : "outline",
								"aria-pressed": collectionView.value === "recent",
								disabled: !unref(collectionReady),
								onClick: ($event) => selectCollection("recent")
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(collectionCopy.value.recent)}`);
									else return [createTextVNode(toDisplayString(collectionCopy.value.recent), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							if (collectionView.value === "recent") _push(ssrRenderComponent(unref(Button_default), {
								type: "button",
								variant: "outline",
								"aria-disabled": unref(collectionBusy) || unref(collectionFailed) || !unref(collection).recent_ids.length,
								onClick: unref(clearRecent)
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(collectionCopy.value.clear)}`);
									else return [createTextVNode(toDisplayString(collectionCopy.value.clear), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							else _push(`<!---->`);
							_push(`</div>`);
							if (unref(collectionFailed)) {
								_push(`<div class="affiliate-collection-actions" data-v-ee95ffe5${_scopeId}><p role="alert" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionCopy.value.error)}</p>`);
								_push(ssrRenderComponent(unref(Button_default), {
									type: "button",
									variant: "outline",
									disabled: unref(collectionBusy),
									onClick: unref(reloadCollection)
								}, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(`${ssrInterpolate(unref(t)("customer.retry"))}`);
										else return [createTextVNode(toDisplayString(unref(t)("customer.retry")), 1)];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`</div>`);
							} else if (!unref(collectionReady)) _push(`<p role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.loading"))}</p>`);
							else if (unref(collection).favorite_ids.length) {
								_push(`<p data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionCopy.value.preferenceNote)} `);
								_push(ssrRenderComponent(LocaleLink_default, { to: "/notifications" }, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(`${ssrInterpolate(unref(t)("customer.preferences"))}`);
										else return [createTextVNode(toDisplayString(unref(t)("customer.preferences")), 1)];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`</p>`);
							} else _push(`<!---->`);
							_push(`</section>`);
						} else _push(`<!---->`);
						if (!targetOfferId.value) {
							_push(`<section class="affiliate-controls" role="search"${ssrRenderAttr("aria-label", labels.value.title)} data-v-ee95ffe5${_scopeId}><label class="affiliate-search" data-v-ee95ffe5${_scopeId}>`);
							_push(ssrRenderComponent(unref(Search), {
								size: 18,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`<span class="sr-only" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}</span><input${ssrRenderAttr("value", query.value)} type="search" maxlength="180" autocomplete="off"${ssrRenderAttr("placeholder", unref(t)("common.search"))} data-v-ee95ffe5${_scopeId}></label>`);
							_push(ssrRenderComponent(unref(DefineAffiliateFilters), null, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} <select data-affiliate-filter="category" data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.category) ? ssrLooseContain(browse.value.category, "") : ssrLooseEqual(browse.value.category, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.all"))}</option><!--[-->`);
										ssrRenderList(categories.value, (item) => {
											_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.category) ? ssrLooseContain(browse.value.category, item) : ssrLooseEqual(browse.value.category, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(localizedCategory(item))}</option>`);
										});
										_push(`<!--]--></select></label>`);
										if (brands.value.length) {
											_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.brand"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.brand) ? ssrLooseContain(browse.value.brand, "") : ssrLooseEqual(browse.value.brand, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(brands.value, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.brand) ? ssrLooseContain(browse.value.brand, item) : ssrLooseEqual(browse.value.brand, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
										} else _push(`<!---->`);
										if (merchants.value.length) {
											_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.merchant"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.merchant) ? ssrLooseContain(browse.value.merchant, "") : ssrLooseEqual(browse.value.merchant, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(merchants.value, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.merchant) ? ssrLooseContain(browse.value.merchant, item) : ssrLooseEqual(browse.value.merchant, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
										} else _push(`<!---->`);
										if (currencies.value.length) {
											_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.currency"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.currency) ? ssrLooseContain(browse.value.currency, "") : ssrLooseEqual(browse.value.currency, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(currencies.value, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.currency) ? ssrLooseContain(browse.value.currency, item) : ssrLooseEqual(browse.value.currency, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
										} else _push(`<!---->`);
										if (currencies.value.length > 1 && !browse.value.currency) _push(`<p class="affiliate-currency-hint" role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.chooseCurrency"))}</p>`);
										else _push(`<!---->`);
										_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.minPrice"))} <input${ssrRenderAttr("value", browse.value.minPrice)} type="number" min="0"${ssrRenderAttr("step", priceStep.value)}${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-ee95ffe5${_scopeId}></label><label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.maxPrice"))} <input${ssrRenderAttr("value", browse.value.maxPrice)} type="number" min="0"${ssrRenderAttr("step", priceStep.value)}${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-ee95ffe5${_scopeId}></label>`);
										if (platforms.value.length) {
											_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.platform"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.platform) ? ssrLooseContain(browse.value.platform, "") : ssrLooseEqual(browse.value.platform, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(platforms.value, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.platform) ? ssrLooseContain(browse.value.platform, item) : ssrLooseEqual(browse.value.platform, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
										} else _push(`<!---->`);
										if (specifications.value.length) {
											_push(`<!--[--><label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.specification"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.specification) ? ssrLooseContain(browse.value.specification, "") : ssrLooseEqual(browse.value.specification, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(specifications.value, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.specification) ? ssrLooseContain(browse.value.specification, item) : ssrLooseEqual(browse.value.specification, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
											if (browse.value.specification) {
												_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.specificationValue"))} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.specificationValue) ? ssrLooseContain(browse.value.specificationValue, "") : ssrLooseEqual(browse.value.specificationValue, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
												ssrRenderList(specificationValues.value, (item) => {
													_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.specificationValue) ? ssrLooseContain(browse.value.specificationValue, item) : ssrLooseEqual(browse.value.specificationValue, item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
												});
												_push(`<!--]--></select></label>`);
											} else _push(`<!---->`);
											_push(`<!--]-->`);
										} else _push(`<!---->`);
										_push(`<!--[-->`);
										ssrRenderList(detailOptions.value, ({ field, label, values }) => {
											_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(label)} <select data-v-ee95ffe5${_scopeId}><option value="" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value[field]) ? ssrLooseContain(browse.value[field], "") : ssrLooseEqual(browse.value[field], "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
											ssrRenderList(values, (item) => {
												_push(`<option${ssrRenderAttr("value", item)} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value[field]) ? ssrLooseContain(browse.value[field], item) : ssrLooseEqual(browse.value[field], item)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(item)}</option>`);
											});
											_push(`<!--]--></select></label>`);
										});
										_push(`<!--]--><label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(browseCopy.value.updatedAfter)} <input${ssrRenderAttr("value", browse.value.updatedAfter)} data-affiliate-filter="updated-after" type="date"${ssrRenderAttr("max", browse.value.updatedBefore || void 0)} data-v-ee95ffe5${_scopeId}></label><label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(browseCopy.value.updatedBefore)} <input${ssrRenderAttr("value", browse.value.updatedBefore)} data-affiliate-filter="updated-before" type="date"${ssrRenderAttr("min", browse.value.updatedAfter || void 0)} data-v-ee95ffe5${_scopeId}></label>`);
										if (hasAvailability.value) _push(`<label class="affiliate-check" data-v-ee95ffe5${_scopeId}><input${ssrRenderDynamicModel("checkbox", browse.value.availability, void 0, "available")} data-affiliate-filter="availability" type="checkbox" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.availableOnly"))}</label>`);
										else _push(`<!---->`);
										_push(`<label class="affiliate-category" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))} <select data-affiliate-filter="sort" data-v-ee95ffe5${_scopeId}><option value="latest" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.sort) ? ssrLooseContain(browse.value.sort, "latest") : ssrLooseEqual(browse.value.sort, "latest")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(viewingPersonal.value && collectionView.value === "recent" ? collectionCopy.value.recent : unref(t)("affiliateMarketplace.filters.latest"))}</option><option value="oldest" data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.sort) ? ssrLooseContain(browse.value.sort, "oldest") : ssrLooseEqual(browse.value.sort, "oldest")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(browseCopy.value.oldest)}</option><option value="price-asc"${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.sort) ? ssrLooseContain(browse.value.sort, "price-asc") : ssrLooseEqual(browse.value.sort, "price-asc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.priceAsc"))}</option><option value="price-desc"${ssrIncludeBooleanAttr(!activeCurrency.value) ? " disabled" : ""} data-v-ee95ffe5${ssrIncludeBooleanAttr(Array.isArray(browse.value.sort) ? ssrLooseContain(browse.value.sort, "price-desc") : ssrLooseEqual(browse.value.sort, "price-desc")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.priceDesc"))}</option></select></label>`);
										_push(ssrRenderComponent(unref(Button_default), {
											class: "affiliate-clear",
											type: "button",
											variant: "outline",
											onClick: resetFilters
										}, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.filters.clear"))}`);
												else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.clear")), 1)];
											}),
											_: 1
										}, _parent, _scopeId));
										if (!viewingPersonal.value) _push(ssrRenderComponent(unref(Button_default), {
											class: "affiliate-browse-reset",
											"data-affiliate-browse-reset": "",
											type: "button",
											variant: "outline",
											onClick: resetBrowsing
										}, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(browseCopy.value.reset)}`);
												else return [createTextVNode(toDisplayString(browseCopy.value.reset), 1)];
											}),
											_: 1
										}, _parent, _scopeId));
										else _push(`<!---->`);
									} else return [
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " ", 1), withDirectives(createVNode("select", {
											"onUpdate:modelValue": ($event) => browse.value.category = $event,
											"data-affiliate-filter": "category"
										}, [createVNode("option", { value: "" }, toDisplayString(unref(t)("affiliateMarketplace.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(categories.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(localizedCategory(item)), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.category]])]),
										brands.value.length ? (openBlock(), createBlock("label", {
											key: 0,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.brand")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.brand = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(brands.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.brand]])])) : createCommentVNode("", true),
										merchants.value.length ? (openBlock(), createBlock("label", {
											key: 1,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.merchant")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.merchant = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(merchants.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.merchant]])])) : createCommentVNode("", true),
										currencies.value.length ? (openBlock(), createBlock("label", {
											key: 2,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.currency")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.currency = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(currencies.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.currency]])])) : createCommentVNode("", true),
										currencies.value.length > 1 && !browse.value.currency ? (openBlock(), createBlock("p", {
											key: 3,
											class: "affiliate-currency-hint",
											role: "status"
										}, toDisplayString(unref(t)("affiliateMarketplace.filters.chooseCurrency")), 1)) : createCommentVNode("", true),
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.minPrice")) + " ", 1), withDirectives(createVNode("input", {
											"onUpdate:modelValue": ($event) => browse.value.minPrice = $event,
											type: "number",
											min: "0",
											step: priceStep.value,
											disabled: !activeCurrency.value
										}, null, 8, [
											"onUpdate:modelValue",
											"step",
											"disabled"
										]), [[vModelText, browse.value.minPrice]])]),
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.maxPrice")) + " ", 1), withDirectives(createVNode("input", {
											"onUpdate:modelValue": ($event) => browse.value.maxPrice = $event,
											type: "number",
											min: "0",
											step: priceStep.value,
											disabled: !activeCurrency.value
										}, null, 8, [
											"onUpdate:modelValue",
											"step",
											"disabled"
										]), [[vModelText, browse.value.maxPrice]])]),
										platforms.value.length ? (openBlock(), createBlock("label", {
											key: 4,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.platform")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.platform = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(platforms.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.platform]])])) : createCommentVNode("", true),
										specifications.value.length ? (openBlock(), createBlock(Fragment, { key: 5 }, [createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specification")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.specification = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specifications.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.specification]])]), browse.value.specification ? (openBlock(), createBlock("label", {
											key: 0,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specificationValue")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.specificationValue = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specificationValues.value, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.specificationValue]])])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true),
										(openBlock(true), createBlock(Fragment, null, renderList(detailOptions.value, ({ field, label, values }) => {
											return openBlock(), createBlock("label", {
												key: field,
												class: "affiliate-category"
											}, [createTextVNode(toDisplayString(label) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value[field] = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(values, (item) => {
												return openBlock(), createBlock("option", {
													key: item,
													value: item
												}, toDisplayString(item), 9, ["value"]);
											}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value[field]]])]);
										}), 128)),
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(browseCopy.value.updatedAfter) + " ", 1), withDirectives(createVNode("input", {
											"onUpdate:modelValue": ($event) => browse.value.updatedAfter = $event,
											"data-affiliate-filter": "updated-after",
											type: "date",
											max: browse.value.updatedBefore || void 0
										}, null, 8, ["onUpdate:modelValue", "max"]), [[vModelText, browse.value.updatedAfter]])]),
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(browseCopy.value.updatedBefore) + " ", 1), withDirectives(createVNode("input", {
											"onUpdate:modelValue": ($event) => browse.value.updatedBefore = $event,
											"data-affiliate-filter": "updated-before",
											type: "date",
											min: browse.value.updatedAfter || void 0
										}, null, 8, ["onUpdate:modelValue", "min"]), [[vModelText, browse.value.updatedBefore]])]),
										hasAvailability.value ? (openBlock(), createBlock("label", {
											key: 6,
											class: "affiliate-check"
										}, [withDirectives(createVNode("input", {
											"onUpdate:modelValue": ($event) => browse.value.availability = $event,
											"data-affiliate-filter": "availability",
											type: "checkbox",
											"true-value": "available",
											"false-value": ""
										}, null, 8, ["onUpdate:modelValue"]), [[vModelCheckbox, browse.value.availability]]), createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.availableOnly")), 1)])) : createCommentVNode("", true),
										createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), withDirectives(createVNode("select", {
											"onUpdate:modelValue": ($event) => browse.value.sort = $event,
											"data-affiliate-filter": "sort"
										}, [
											createVNode("option", { value: "latest" }, toDisplayString(viewingPersonal.value && collectionView.value === "recent" ? collectionCopy.value.recent : unref(t)("affiliateMarketplace.filters.latest")), 1),
											createVNode("option", { value: "oldest" }, toDisplayString(browseCopy.value.oldest), 1),
											createVNode("option", {
												value: "price-asc",
												disabled: !activeCurrency.value
											}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceAsc")), 9, ["disabled"]),
											createVNode("option", {
												value: "price-desc",
												disabled: !activeCurrency.value
											}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceDesc")), 9, ["disabled"])
										], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.sort]])]),
										createVNode(unref(Button_default), {
											class: "affiliate-clear",
											type: "button",
											variant: "outline",
											onClick: resetFilters
										}, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.clear")), 1)]),
											_: 1
										}),
										!viewingPersonal.value ? (openBlock(), createBlock(unref(Button_default), {
											key: 7,
											class: "affiliate-browse-reset",
											"data-affiliate-browse-reset": "",
											type: "button",
											variant: "outline",
											onClick: resetBrowsing
										}, {
											default: withCtx(() => [createTextVNode(toDisplayString(browseCopy.value.reset), 1)]),
											_: 1
										})) : createCommentVNode("", true)
									];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(`<div class="affiliate-filter-panel" data-v-ee95ffe5${_scopeId}>`);
							_push(ssrRenderComponent(unref(AffiliateFilters), null, null, _parent, _scopeId));
							_push(`</div>`);
							_push(ssrRenderComponent(unref(Dialog_default), {
								open: filtersOpen.value,
								"onUpdate:open": ($event) => filtersOpen.value = $event
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(ssrRenderComponent(unref(DialogTrigger_default), { "as-child": "" }, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) {
													_push(`<button type="button" class="${ssrRenderClass([{ "has-filters": appliedCount.value > 0 }, "affiliate-filter-toggle"])}" data-v-ee95ffe5${_scopeId}>`);
													_push(ssrRenderComponent(unref(SlidersHorizontal), {
														size: 18,
														"aria-hidden": "true"
													}, null, _parent, _scopeId));
													_push(`<span data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} · ${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))} `);
													if (appliedCount.value) _push(`<small data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) }))}</small>`);
													else _push(`<!---->`);
													_push(`</span></button>`);
												} else return [createVNode("button", {
													type: "button",
													class: ["affiliate-filter-toggle", { "has-filters": appliedCount.value > 0 }]
												}, [createVNode(unref(SlidersHorizontal), {
													size: 18,
													"aria-hidden": "true"
												}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), appliedCount.value ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) })), 1)) : createCommentVNode("", true)])], 2)];
											}),
											_: 1
										}, _parent, _scopeId));
										_push(ssrRenderComponent(unref(DialogContent_default), {
											class: "affiliate-filter-sheet",
											"aria-modal": "true"
										}, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) {
													_push(ssrRenderComponent(unref(DialogHeader_default), null, {
														default: withCtx((_, _push, _parent, _scopeId) => {
															if (_push) {
																_push(ssrRenderComponent(unref(DialogTitle_default), null, {
																	default: withCtx((_, _push, _parent, _scopeId) => {
																		if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.category"))} · ${ssrInterpolate(unref(t)("affiliateMarketplace.filters.sort"))}`);
																		else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)];
																	}),
																	_: 1
																}, _parent, _scopeId));
																_push(ssrRenderComponent(unref(DialogDescription_default), null, {
																	default: withCtx((_, _push, _parent, _scopeId) => {
																		if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}`);
																		else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)];
																	}),
																	_: 1
																}, _parent, _scopeId));
															} else return [createVNode(unref(DialogTitle_default), null, {
																default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
																_: 1
															}), createVNode(unref(DialogDescription_default), null, {
																default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
																_: 1
															})];
														}),
														_: 1
													}, _parent, _scopeId));
													_push(`<div class="affiliate-filter-sheet-fields" data-v-ee95ffe5${_scopeId}>`);
													_push(ssrRenderComponent(unref(AffiliateFilters), null, null, _parent, _scopeId));
													_push(`</div>`);
													if (viewingPersonal.value || hasSnapshot.value || !loading.value && !error.value) _push(ssrRenderComponent(unref(Button_default), {
														class: "affiliate-filter-results",
														type: "button",
														onClick: ($event) => filtersOpen.value = false
													}, {
														default: withCtx((_, _push, _parent, _scopeId) => {
															if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.filters.results"))}: ${ssrInterpolate(numberFormat.value.format(visibleOffers.value.length))}`);
															else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)];
														}),
														_: 1
													}, _parent, _scopeId));
													else _push(`<!---->`);
												} else return [
													createVNode(unref(DialogHeader_default), null, {
														default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
															default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
															_: 1
														}), createVNode(unref(DialogDescription_default), null, {
															default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
															_: 1
														})]),
														_: 1
													}),
													createVNode("div", {
														class: "affiliate-filter-sheet-fields",
														onInput: changeFilters,
														onChange: changeFilters
													}, [createVNode(unref(AffiliateFilters))], 32),
													viewingPersonal.value || hasSnapshot.value || !loading.value && !error.value ? (openBlock(), createBlock(unref(Button_default), {
														key: 0,
														class: "affiliate-filter-results",
														type: "button",
														onClick: ($event) => filtersOpen.value = false
													}, {
														default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)]),
														_: 1
													}, 8, ["onClick"])) : createCommentVNode("", true)
												];
											}),
											_: 1
										}, _parent, _scopeId));
									} else return [createVNode(unref(DialogTrigger_default), { "as-child": "" }, {
										default: withCtx(() => [createVNode("button", {
											type: "button",
											class: ["affiliate-filter-toggle", { "has-filters": appliedCount.value > 0 }]
										}, [createVNode(unref(SlidersHorizontal), {
											size: 18,
											"aria-hidden": "true"
										}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), appliedCount.value ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) })), 1)) : createCommentVNode("", true)])], 2)]),
										_: 1
									}), createVNode(unref(DialogContent_default), {
										class: "affiliate-filter-sheet",
										"aria-modal": "true"
									}, {
										default: withCtx(() => [
											createVNode(unref(DialogHeader_default), null, {
												default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
													default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
													_: 1
												}), createVNode(unref(DialogDescription_default), null, {
													default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
													_: 1
												})]),
												_: 1
											}),
											createVNode("div", {
												class: "affiliate-filter-sheet-fields",
												onInput: changeFilters,
												onChange: changeFilters
											}, [createVNode(unref(AffiliateFilters))], 32),
											viewingPersonal.value || hasSnapshot.value || !loading.value && !error.value ? (openBlock(), createBlock(unref(Button_default), {
												key: 0,
												class: "affiliate-filter-results",
												type: "button",
												onClick: ($event) => filtersOpen.value = false
											}, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)]),
												_: 1
											}, 8, ["onClick"])) : createCommentVNode("", true)
										]),
										_: 1
									})];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(`</section>`);
						} else _push(`<!---->`);
						if (targetOfferId.value) {
							_push(`<div class="affiliate-state" data-v-ee95ffe5${_scopeId}>`);
							_push(ssrRenderComponent(LocaleLink_default, { to: `/offers/${__props.market}` }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(collectionCopy.value.all)}`);
									else return [createTextVNode(toDisplayString(collectionCopy.value.all), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							if (targetLoading.value && !targetOffer.value) _push(`<p role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.loading"))}</p>`);
							else if (!targetOffer.value) _push(`<p role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("common.notFound"))}</p>`);
							else _push(`<!---->`);
							_push(`</div>`);
						} else if (!viewingPersonal.value && loading.value && !hasSnapshot.value) _push(`<p class="affiliate-state" role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.loading"))}</p>`);
						else if (!viewingPersonal.value && error.value) _push(`<p class="affiliate-state affiliate-state--error" role="alert" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(error.value)}</p>`);
						else _push(`<!---->`);
						if (targetOfferId.value ? !!targetOffer.value : viewingPersonal.value || !loading.value || hasSnapshot.value) {
							_push(`<!--[-->`);
							if (!targetOfferId.value && (viewingPersonal.value || !error.value || hasSnapshot.value)) _push(`<div class="affiliate-results-heading" data-v-ee95ffe5${_scopeId}><h2 id="affiliate-results" tabindex="-1" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.details"))}</h2><span role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.results"))}: ${ssrInterpolate(numberFormat.value.format(visibleOffers.value.length))}</span></div>`);
							else _push(`<!---->`);
							if (pagedOffers.value.length) {
								_push(`<div class="affiliate-grid"${ssrRenderAttr("data-affiliate-detail", targetOfferId.value || void 0)} data-v-ee95ffe5${_scopeId}><!--[-->`);
								ssrRenderList(pagedOffers.value, (offer) => {
									_push(`<article class="affiliate-card" data-v-ee95ffe5${_scopeId}>`);
									if (offer.is_sample) {
										_push(`<div class="affiliate-sample-art"${ssrRenderAttr("data-category", categoryKey(offer.category))} aria-hidden="true" data-v-ee95ffe5${_scopeId}>`);
										ssrRenderVNode(_push, createVNode(resolveDynamicComponent(sampleIcons[categoryKey(offer.category) ?? ""] ?? unref(PackageSearch)), {
											size: 64,
											"stroke-width": 1.4
										}, null), _parent, _scopeId);
										_push(`</div>`);
									} else if (imageUrl(offer)) _push(`<img class="affiliate-card__image"${ssrRenderAttr("src", imageUrl(offer))}${ssrRenderAttr("alt", offer.title)} loading="lazy" data-v-ee95ffe5${_scopeId}>`);
									else _push(`<!---->`);
									_push(`<div class="affiliate-card__top" data-v-ee95ffe5${_scopeId}><span class="affiliate-category-pill" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(localizedCategory(offer.category))}</span>`);
									if (offer.region) _push(`<span class="affiliate-region" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.region)}</span>`);
									else _push(`<!---->`);
									_push(`</div>`);
									if (targetOfferId.value) _push(`<h2 tabindex="-1" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.title)}</h2>`);
									else _push(`<h2 data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.title)}</h2>`);
									if (offer.is_sample) _push(`<span class="affiliate-sample-label" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(labels.value.sample)}</span>`);
									else _push(`<!---->`);
									if (offer.brand || offer.merchant) _push(`<p class="affiliate-meta" data-v-ee95ffe5${_scopeId}>${ssrInterpolate([offer.brand, offer.merchant].filter(Boolean).join(" · "))}</p>`);
									else _push(`<!---->`);
									if (offer.provider_name) _push(`<p class="affiliate-meta" data-v-ee95ffe5${_scopeId}><strong data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.provider"))}:</strong> ${ssrInterpolate(offer.provider_name)}</p>`);
									else _push(`<!---->`);
									if (offer.description) _push(`<p class="affiliate-description" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.description)}</p>`);
									else _push(`<!---->`);
									_push(`<dl class="affiliate-facts" data-v-ee95ffe5${_scopeId}>`);
									if (formattedPrice(offer)) {
										_push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)(offer.is_sample ? "affiliateMarketplace.comparison.price" : "affiliateMarketplace.price"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(formattedPrice(offer))}`);
										if (!offer.is_sample) _push(`<small data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.priceDisclaimer"))}</small>`);
										else _push(`<!---->`);
										_push(`</dd></div>`);
									} else _push(`<!---->`);
									if (availabilityLabel(offer.availability)) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.availability"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(availabilityLabel(offer.availability))}</dd></div>`);
									else _push(`<!---->`);
									if (offer.platforms?.length) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.platforms"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.platforms.join(" · "))}</dd></div>`);
									else _push(`<!---->`);
									if (offer.features?.length) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.features"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.features.join(" · "))}</dd></div>`);
									else _push(`<!---->`);
									_push(`<!--[-->`);
									ssrRenderList(offer.specifications, (value, key) => {
										_push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(key)}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(value)}</dd></div>`);
									});
									_push(`<!--]-->`);
									if (offer.subscription_period) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.period"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.subscription_period)}</dd></div>`);
									else _push(`<!---->`);
									if (offer.renewal_terms) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.renewal"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.renewal_terms)}</dd></div>`);
									else _push(`<!---->`);
									if (offer.cancellation_info) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.cancellation"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.cancellation_info)}</dd></div>`);
									else _push(`<!---->`);
									if (formattedDate(offer.last_updated)) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.updated"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(formattedDate(offer.last_updated))}</dd></div>`);
									else _push(`<!---->`);
									if (offer.source_name) _push(`<div data-v-ee95ffe5${_scopeId}><dt data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.source"))}</dt><dd data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.source_name)}</dd></div>`);
									else _push(`<!---->`);
									_push(`</dl>`);
									if (!offer.is_sample) {
										_push(`<!--[-->`);
										if (safeExternalUrl(offer.destination_url)) {
											_push(`<a class="affiliate-outbound"${ssrRenderAttr("href", safeExternalUrl(offer.destination_url))} target="_blank" rel="nofollow sponsored noopener noreferrer" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(labels.value.view)} `);
											_push(ssrRenderComponent(unref(ExternalLink), {
												size: 16,
												"aria-hidden": "true"
											}, null, _parent, _scopeId));
											_push(`</a>`);
										} else _push(`<span class="affiliate-link-pending" role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.destinationUnavailable"))}</span>`);
										_push(`<!--]-->`);
									} else _push(`<!---->`);
									if (unref(isCollectableAffiliateOffer)(offer, __props.market)) {
										_push(`<!--[-->`);
										if (unref(customer) && unref(collectionReady)) {
											_push(`<div class="affiliate-collection-actions" data-v-ee95ffe5${_scopeId}>`);
											_push(ssrRenderComponent(unref(Button_default), {
												type: "button",
												variant: isFavorite(offer) ? "default" : "outline",
												"aria-label": `${collectionCopy.value.favorite} · ${offer.title}`,
												"aria-pressed": isFavorite(offer),
												"aria-disabled": unref(collectionBusy) || unref(collectionFailed),
												onClick: ($event) => toggleFavorite(offer, $event)
											}, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(collectionCopy.value.favorite)}`);
													else return [createTextVNode(toDisplayString(collectionCopy.value.favorite), 1)];
												}),
												_: 2
											}, _parent, _scopeId));
											if (isFavorite(offer)) _push(ssrRenderComponent(unref(Button_default), {
												type: "button",
												variant: isAlerted(offer) ? "default" : "outline",
												"aria-label": `${collectionCopy.value.alerts} · ${offer.title}`,
												"aria-pressed": isAlerted(offer),
												"aria-disabled": unref(collectionBusy) || unref(collectionFailed),
												onClick: ($event) => unref(collectionAction)(isAlerted(offer) ? "unsubscribe" : "subscribe", offer)
											}, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) _push(`${ssrInterpolate(collectionCopy.value.alerts)}`);
													else return [createTextVNode(toDisplayString(collectionCopy.value.alerts), 1)];
												}),
												_: 2
											}, _parent, _scopeId));
											else _push(`<!---->`);
											_push(`</div>`);
										} else _push(`<!---->`);
										if (unref(customer) || relatedOffers(offer).length) {
											_push(`<details class="affiliate-related"${ssrIncludeBooleanAttr(expanded.value.has(offer.id)) ? " open" : ""} data-v-ee95ffe5${_scopeId}><summary${ssrRenderAttr("aria-label", `${collectionCopy.value.related} · ${offer.title}`)} data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionCopy.value.related)}</summary>`);
											if (expanded.value.has(offer.id)) {
												_push(`<!--[-->`);
												if (relatedOffers(offer).length) {
													_push(`<ul data-v-ee95ffe5${_scopeId}><!--[-->`);
													ssrRenderList(relatedOffers(offer), (related) => {
														_push(`<li data-v-ee95ffe5${_scopeId}>`);
														if (safeExternalUrl(related.destination_url)) {
															_push(`<a${ssrRenderAttr("href", safeExternalUrl(related.destination_url))} target="_blank" rel="nofollow sponsored noopener noreferrer" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(related.title)} `);
															_push(ssrRenderComponent(unref(ExternalLink), {
																size: 14,
																"aria-hidden": "true"
															}, null, _parent, _scopeId));
															_push(`</a>`);
														} else _push(`<span data-v-ee95ffe5${_scopeId}>${ssrInterpolate(related.title)}</span>`);
														if (formattedPrice(related)) _push(`<small data-v-ee95ffe5${_scopeId}>${ssrInterpolate(formattedPrice(related))}</small>`);
														else _push(`<!---->`);
														_push(`</li>`);
													});
													_push(`<!--]--></ul>`);
												} else _push(`<p data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionCopy.value.noRelated)}</p>`);
												_push(`<!--]-->`);
											} else _push(`<!---->`);
											_push(`</details>`);
										} else _push(`<!---->`);
										_push(`<!--]-->`);
									} else _push(`<!---->`);
									if (!targetOfferId.value) _push(ssrRenderComponent(unref(Button_default), {
										type: "button",
										variant: "outline",
										"aria-pressed": browse.value.selectedIds.includes(offer.id),
										onClick: ($event) => toggleCompare(offer.id)
									}, {
										default: withCtx((_, _push, _parent, _scopeId) => {
											if (_push) _push(`${ssrInterpolate(unref(t)(browse.value.selectedIds.includes(offer.id) ? "affiliateMarketplace.comparison.remove" : "affiliateMarketplace.comparison.add"))}`);
											else return [createTextVNode(toDisplayString(unref(t)(browse.value.selectedIds.includes(offer.id) ? "affiliateMarketplace.comparison.remove" : "affiliateMarketplace.comparison.add")), 1)];
										}),
										_: 2
									}, _parent, _scopeId));
									else _push(`<!---->`);
									_push(`</article>`);
								});
								_push(`<!--]--></div>`);
							} else if (viewingPersonal.value || !error.value) {
								_push(`<section class="affiliate-empty" role="status" data-v-ee95ffe5${_scopeId}>`);
								_push(ssrRenderComponent(unref(PackageSearch), {
									size: 36,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								if (collectionView.value !== "all" && !collectionOffers.value.length) _push(`<h2 data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionView.value === "favorites" ? collectionCopy.value.noFavorites : collectionCopy.value.noRecent)}</h2>`);
								else _push(`<div data-v-ee95ffe5${_scopeId}><h2 data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionOffers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.emptyTitle"))}</h2><p data-v-ee95ffe5${_scopeId}>${ssrInterpolate(collectionOffers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.empty"))}</p></div>`);
								_push(`</section>`);
							} else _push(`<!---->`);
							if (!targetOfferId.value && pageCount.value > 1) {
								_push(`<nav class="affiliate-pagination"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPagination"))} data-v-ee95ffe5${_scopeId}>`);
								_push(ssrRenderComponent(unref(Button_default), {
									type: "button",
									variant: "outline",
									disabled: browse.value.page <= 1,
									onClick: ($event) => changePage(browse.value.page - 1)
								}, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountPreviousPage"))}`);
										else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountPreviousPage")), 1)];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`<span role="status" data-v-ee95ffe5${_scopeId}><bdi data-v-ee95ffe5${_scopeId}>${ssrInterpolate(numberFormat.value.format(browse.value.page))} / ${ssrInterpolate(numberFormat.value.format(pageCount.value))}</bdi></span>`);
								_push(ssrRenderComponent(unref(Button_default), {
									type: "button",
									variant: "outline",
									disabled: browse.value.page >= pageCount.value,
									onClick: ($event) => changePage(browse.value.page + 1)
								}, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(`${ssrInterpolate(unref(t)("common.gameAccountNextPage"))}`);
										else return [createTextVNode(toDisplayString(unref(t)("common.gameAccountNextPage")), 1)];
									}),
									_: 1
								}, _parent, _scopeId));
								_push(`</nav>`);
							} else _push(`<!---->`);
							if (!targetOfferId.value && collectionOffers.value.length) {
								_push(`<section class="affiliate-comparison" aria-labelledby="affiliate-comparison-heading" data-v-ee95ffe5${_scopeId}><div class="affiliate-results-heading" data-v-ee95ffe5${_scopeId}><h2 id="affiliate-comparison-heading" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))}</h2><span data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: comparison.value.offers.length }))}</span></div>`);
								if (comparison.value.offers.length < 2) _push(`<p role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.empty"))}</p>`);
								else _push(`<!---->`);
								if (browse.value.selectedIds.length >= 4) _push(`<p role="status" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.limit", { count: 4 }))}</p>`);
								else _push(`<!---->`);
								if (comparison.value.offers.length) {
									_push(`<div class="affiliate-table-wrap" tabindex="0" role="region" aria-labelledby="affiliate-comparison-heading" data-v-ee95ffe5${_scopeId}><table class="affiliate-comparison-table" data-v-ee95ffe5${_scopeId}><caption data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))}</caption><thead data-v-ee95ffe5${_scopeId}><tr data-v-ee95ffe5${_scopeId}><th scope="col" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.offer"))}</th><!--[-->`);
									ssrRenderList(comparison.value.offers, (offer) => {
										_push(`<th scope="col" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(offer.title)} `);
										if (offer.is_sample) _push(`<span class="affiliate-sample-label" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(labels.value.sample)}</span>`);
										else _push(`<!---->`);
										_push(ssrRenderComponent(unref(Button_default), {
											type: "button",
											variant: "outline",
											"aria-label": `${unref(t)("affiliateMarketplace.comparison.remove")} ${offer.title}`,
											onClick: ($event) => toggleCompare(offer.id)
										}, {
											default: withCtx((_, _push, _parent, _scopeId) => {
												if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.remove"))}`);
												else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.remove")), 1)];
											}),
											_: 2
										}, _parent, _scopeId));
										_push(`</th>`);
									});
									_push(`<!--]--></tr></thead><tbody data-v-ee95ffe5${_scopeId}><!--[-->`);
									ssrRenderList(comparisonRows.value, (row) => {
										_push(`<tr data-v-ee95ffe5${_scopeId}><th scope="row" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(row.label)}</th><!--[-->`);
										ssrRenderList(row.values, (value, index) => {
											_push(`<td data-v-ee95ffe5${_scopeId}>${ssrInterpolate(value ?? "—")}</td>`);
										});
										_push(`<!--]--></tr>`);
									});
									_push(`<!--]--></tbody></table></div>`);
								} else _push(`<!---->`);
								if (browse.value.selectedIds.length) _push(ssrRenderComponent(unref(Button_default), {
									type: "button",
									variant: "outline",
									onClick: clearComparison
								}, {
									default: withCtx((_, _push, _parent, _scopeId) => {
										if (_push) _push(`${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.clear"))}`);
										else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.clear")), 1)];
									}),
									_: 1
								}, _parent, _scopeId));
								else _push(`<!---->`);
								_push(`</section>`);
							} else _push(`<!---->`);
							_push(`<!--]-->`);
						} else _push(`<!---->`);
						if (!targetOfferId.value && !viewingPersonal.value && (!loading.value || hasSnapshot.value) && (!error.value || hasSnapshot.value)) {
							_push(`<section class="affiliate-faq" aria-labelledby="affiliate-faq-title" data-v-ee95ffe5${_scopeId}><h2 id="affiliate-faq-title" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.faq.heading"))}</h2><!--[-->`);
							ssrRenderList(["price", __props.market], (item) => {
								_push(`<div class="affiliate-faq__entry" data-v-ee95ffe5${_scopeId}><h3 data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)(`affiliateMarketplace.faq.${item}.question`))}</h3><p data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)(`affiliateMarketplace.faq.${item}.answer`))}</p>`);
								if (item === "price") _push(`<a href="#affiliate-disclosure" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosureTitle"))}</a>`);
								else _push(`<a href="#affiliate-results" data-v-ee95ffe5${_scopeId}>${ssrInterpolate(unref(t)("affiliateMarketplace.details"))}</a>`);
								_push(`</div>`);
							});
							_push(`<!--]--></section>`);
						} else _push(`<!---->`);
					} else return [
						showMembershipWorkspace.value ? (openBlock(), createBlock("summary", { key: 0 }, toDisplayString(unref(locale) === "th" ? "แค็ตตาล็อกข้อเสนอและรายการบันทึก" : "Offer catalog and saved offers"), 1)) : createCommentVNode("", true),
						createVNode("header", { class: "affiliate-hero" }, [createVNode("div", { class: "affiliate-hero__copy" }, [
							createVNode("p", { class: "affiliate-eyebrow" }, toDisplayString(unref(t)("affiliateMarketplace.eyebrow")), 1),
							(openBlock(), createBlock(resolveDynamicComponent(showMembershipWorkspace.value ? "h2" : "h1"), null, {
								default: withCtx(() => [createTextVNode(toDisplayString(labels.value.title), 1)]),
								_: 1
							})),
							!hasSamples.value ? (openBlock(), createBlock("p", {
								key: 0,
								class: "affiliate-intro"
							}, toDisplayString(unref(t)("affiliateMarketplace.intro")), 1)) : createCommentVNode("", true)
						]), createVNode("div", {
							class: "affiliate-hero__mark",
							"aria-hidden": "true"
						}, [createVNode(unref(PackageSearch), {
							size: 50,
							"stroke-width": 1.35
						})])]),
						createVNode("aside", {
							id: "affiliate-disclosure",
							class: "affiliate-disclosure",
							"aria-label": unref(t)("affiliateMarketplace.disclosureTitle")
						}, [createVNode(unref(ShieldCheck), {
							size: 20,
							"aria-hidden": "true"
						}), createVNode("div", null, [createVNode("strong", null, toDisplayString(unref(t)("affiliateMarketplace.disclosureTitle")), 1), createVNode("p", null, toDisplayString(unref(t)("affiliateMarketplace.disclosure")), 1)])], 8, ["aria-label"]),
						unref(customer) && !targetOfferId.value ? (openBlock(), createBlock("section", {
							key: 1,
							class: "affiliate-collection",
							"aria-label": collectionCopy.value.favorites
						}, [createVNode("div", { class: "affiliate-collection-actions" }, [
							createVNode(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "all" ? "default" : "outline",
								"aria-pressed": collectionView.value === "all",
								onClick: ($event) => selectCollection("all")
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.all), 1)]),
								_: 1
							}, 8, [
								"variant",
								"aria-pressed",
								"onClick"
							]),
							createVNode(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "favorites" ? "default" : "outline",
								"aria-pressed": collectionView.value === "favorites",
								disabled: !unref(collectionReady),
								onClick: ($event) => selectCollection("favorites")
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.favorites), 1)]),
								_: 1
							}, 8, [
								"variant",
								"aria-pressed",
								"disabled",
								"onClick"
							]),
							createVNode(unref(Button_default), {
								type: "button",
								variant: collectionView.value === "recent" ? "default" : "outline",
								"aria-pressed": collectionView.value === "recent",
								disabled: !unref(collectionReady),
								onClick: ($event) => selectCollection("recent")
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.recent), 1)]),
								_: 1
							}, 8, [
								"variant",
								"aria-pressed",
								"disabled",
								"onClick"
							]),
							collectionView.value === "recent" ? (openBlock(), createBlock(unref(Button_default), {
								key: 0,
								type: "button",
								variant: "outline",
								"aria-disabled": unref(collectionBusy) || unref(collectionFailed) || !unref(collection).recent_ids.length,
								onClick: unref(clearRecent)
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.clear), 1)]),
								_: 1
							}, 8, ["aria-disabled", "onClick"])) : createCommentVNode("", true)
						]), unref(collectionFailed) ? (openBlock(), createBlock("div", {
							key: 0,
							class: "affiliate-collection-actions"
						}, [createVNode("p", { role: "alert" }, toDisplayString(collectionCopy.value.error), 1), createVNode(unref(Button_default), {
							type: "button",
							variant: "outline",
							disabled: unref(collectionBusy),
							onClick: unref(reloadCollection)
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("customer.retry")), 1)]),
							_: 1
						}, 8, ["disabled", "onClick"])])) : !unref(collectionReady) ? (openBlock(), createBlock("p", {
							key: 1,
							role: "status"
						}, toDisplayString(unref(t)("affiliateMarketplace.loading")), 1)) : unref(collection).favorite_ids.length ? (openBlock(), createBlock("p", { key: 2 }, [createTextVNode(toDisplayString(collectionCopy.value.preferenceNote) + " ", 1), createVNode(LocaleLink_default, { to: "/notifications" }, {
							default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("customer.preferences")), 1)]),
							_: 1
						})])) : createCommentVNode("", true)], 8, ["aria-label"])) : createCommentVNode("", true),
						!targetOfferId.value ? (openBlock(), createBlock("section", {
							key: 2,
							class: "affiliate-controls",
							role: "search",
							"aria-label": labels.value.title
						}, [
							createVNode("label", { class: "affiliate-search" }, [
								createVNode(unref(Search), {
									size: 18,
									"aria-hidden": "true"
								}),
								createVNode("span", { class: "sr-only" }, toDisplayString(unref(t)("affiliateMarketplace.search")), 1),
								withDirectives(createVNode("input", {
									"onUpdate:modelValue": ($event) => query.value = $event,
									type: "search",
									maxlength: "180",
									autocomplete: "off",
									placeholder: unref(t)("common.search")
								}, null, 8, ["onUpdate:modelValue", "placeholder"]), [[vModelText, query.value]])
							]),
							createVNode(unref(DefineAffiliateFilters), null, {
								default: withCtx(() => [
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " ", 1), withDirectives(createVNode("select", {
										"onUpdate:modelValue": ($event) => browse.value.category = $event,
										"data-affiliate-filter": "category"
									}, [createVNode("option", { value: "" }, toDisplayString(unref(t)("affiliateMarketplace.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(categories.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(localizedCategory(item)), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.category]])]),
									brands.value.length ? (openBlock(), createBlock("label", {
										key: 0,
										class: "affiliate-category"
									}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.brand")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.brand = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(brands.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.brand]])])) : createCommentVNode("", true),
									merchants.value.length ? (openBlock(), createBlock("label", {
										key: 1,
										class: "affiliate-category"
									}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.merchant")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.merchant = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(merchants.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.merchant]])])) : createCommentVNode("", true),
									currencies.value.length ? (openBlock(), createBlock("label", {
										key: 2,
										class: "affiliate-category"
									}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.currency")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.currency = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(currencies.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.currency]])])) : createCommentVNode("", true),
									currencies.value.length > 1 && !browse.value.currency ? (openBlock(), createBlock("p", {
										key: 3,
										class: "affiliate-currency-hint",
										role: "status"
									}, toDisplayString(unref(t)("affiliateMarketplace.filters.chooseCurrency")), 1)) : createCommentVNode("", true),
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.minPrice")) + " ", 1), withDirectives(createVNode("input", {
										"onUpdate:modelValue": ($event) => browse.value.minPrice = $event,
										type: "number",
										min: "0",
										step: priceStep.value,
										disabled: !activeCurrency.value
									}, null, 8, [
										"onUpdate:modelValue",
										"step",
										"disabled"
									]), [[vModelText, browse.value.minPrice]])]),
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.maxPrice")) + " ", 1), withDirectives(createVNode("input", {
										"onUpdate:modelValue": ($event) => browse.value.maxPrice = $event,
										type: "number",
										min: "0",
										step: priceStep.value,
										disabled: !activeCurrency.value
									}, null, 8, [
										"onUpdate:modelValue",
										"step",
										"disabled"
									]), [[vModelText, browse.value.maxPrice]])]),
									platforms.value.length ? (openBlock(), createBlock("label", {
										key: 4,
										class: "affiliate-category"
									}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.platform")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.platform = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(platforms.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.platform]])])) : createCommentVNode("", true),
									specifications.value.length ? (openBlock(), createBlock(Fragment, { key: 5 }, [createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specification")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.specification = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specifications.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.specification]])]), browse.value.specification ? (openBlock(), createBlock("label", {
										key: 0,
										class: "affiliate-category"
									}, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.specificationValue")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value.specificationValue = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(specificationValues.value, (item) => {
										return openBlock(), createBlock("option", {
											key: item,
											value: item
										}, toDisplayString(item), 9, ["value"]);
									}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.specificationValue]])])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true),
									(openBlock(true), createBlock(Fragment, null, renderList(detailOptions.value, ({ field, label, values }) => {
										return openBlock(), createBlock("label", {
											key: field,
											class: "affiliate-category"
										}, [createTextVNode(toDisplayString(label) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => browse.value[field] = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(values, (item) => {
											return openBlock(), createBlock("option", {
												key: item,
												value: item
											}, toDisplayString(item), 9, ["value"]);
										}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value[field]]])]);
									}), 128)),
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(browseCopy.value.updatedAfter) + " ", 1), withDirectives(createVNode("input", {
										"onUpdate:modelValue": ($event) => browse.value.updatedAfter = $event,
										"data-affiliate-filter": "updated-after",
										type: "date",
										max: browse.value.updatedBefore || void 0
									}, null, 8, ["onUpdate:modelValue", "max"]), [[vModelText, browse.value.updatedAfter]])]),
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(browseCopy.value.updatedBefore) + " ", 1), withDirectives(createVNode("input", {
										"onUpdate:modelValue": ($event) => browse.value.updatedBefore = $event,
										"data-affiliate-filter": "updated-before",
										type: "date",
										min: browse.value.updatedAfter || void 0
									}, null, 8, ["onUpdate:modelValue", "min"]), [[vModelText, browse.value.updatedBefore]])]),
									hasAvailability.value ? (openBlock(), createBlock("label", {
										key: 6,
										class: "affiliate-check"
									}, [withDirectives(createVNode("input", {
										"onUpdate:modelValue": ($event) => browse.value.availability = $event,
										"data-affiliate-filter": "availability",
										type: "checkbox",
										"true-value": "available",
										"false-value": ""
									}, null, 8, ["onUpdate:modelValue"]), [[vModelCheckbox, browse.value.availability]]), createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.availableOnly")), 1)])) : createCommentVNode("", true),
									createVNode("label", { class: "affiliate-category" }, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), withDirectives(createVNode("select", {
										"onUpdate:modelValue": ($event) => browse.value.sort = $event,
										"data-affiliate-filter": "sort"
									}, [
										createVNode("option", { value: "latest" }, toDisplayString(viewingPersonal.value && collectionView.value === "recent" ? collectionCopy.value.recent : unref(t)("affiliateMarketplace.filters.latest")), 1),
										createVNode("option", { value: "oldest" }, toDisplayString(browseCopy.value.oldest), 1),
										createVNode("option", {
											value: "price-asc",
											disabled: !activeCurrency.value
										}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceAsc")), 9, ["disabled"]),
										createVNode("option", {
											value: "price-desc",
											disabled: !activeCurrency.value
										}, toDisplayString(unref(t)("affiliateMarketplace.filters.priceDesc")), 9, ["disabled"])
									], 8, ["onUpdate:modelValue"]), [[vModelSelect, browse.value.sort]])]),
									createVNode(unref(Button_default), {
										class: "affiliate-clear",
										type: "button",
										variant: "outline",
										onClick: resetFilters
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.clear")), 1)]),
										_: 1
									}),
									!viewingPersonal.value ? (openBlock(), createBlock(unref(Button_default), {
										key: 7,
										class: "affiliate-browse-reset",
										"data-affiliate-browse-reset": "",
										type: "button",
										variant: "outline",
										onClick: resetBrowsing
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(browseCopy.value.reset), 1)]),
										_: 1
									})) : createCommentVNode("", true)
								]),
								_: 1
							}),
							createVNode("div", {
								class: "affiliate-filter-panel",
								onInput: changeFilters,
								onChange: changeFilters
							}, [createVNode(unref(AffiliateFilters))], 32),
							createVNode(unref(Dialog_default), {
								open: filtersOpen.value,
								"onUpdate:open": ($event) => filtersOpen.value = $event
							}, {
								default: withCtx(() => [createVNode(unref(DialogTrigger_default), { "as-child": "" }, {
									default: withCtx(() => [createVNode("button", {
										type: "button",
										class: ["affiliate-filter-toggle", { "has-filters": appliedCount.value > 0 }]
									}, [createVNode(unref(SlidersHorizontal), {
										size: 18,
										"aria-hidden": "true"
									}), createVNode("span", null, [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")) + " ", 1), appliedCount.value ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: numberFormat.value.format(appliedCount.value) })), 1)) : createCommentVNode("", true)])], 2)]),
									_: 1
								}), createVNode(unref(DialogContent_default), {
									class: "affiliate-filter-sheet",
									"aria-modal": "true"
								}, {
									default: withCtx(() => [
										createVNode(unref(DialogHeader_default), null, {
											default: withCtx(() => [createVNode(unref(DialogTitle_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.category")) + " · " + toDisplayString(unref(t)("affiliateMarketplace.filters.sort")), 1)]),
												_: 1
											}), createVNode(unref(DialogDescription_default), null, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.search")), 1)]),
												_: 1
											})]),
											_: 1
										}),
										createVNode("div", {
											class: "affiliate-filter-sheet-fields",
											onInput: changeFilters,
											onChange: changeFilters
										}, [createVNode(unref(AffiliateFilters))], 32),
										viewingPersonal.value || hasSnapshot.value || !loading.value && !error.value ? (openBlock(), createBlock(unref(Button_default), {
											key: 0,
											class: "affiliate-filter-results",
											type: "button",
											onClick: ($event) => filtersOpen.value = false
										}, {
											default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)]),
											_: 1
										}, 8, ["onClick"])) : createCommentVNode("", true)
									]),
									_: 1
								})]),
								_: 1
							}, 8, ["open", "onUpdate:open"])
						], 8, ["aria-label"])) : createCommentVNode("", true),
						targetOfferId.value ? (openBlock(), createBlock("div", {
							key: 3,
							class: "affiliate-state"
						}, [createVNode(LocaleLink_default, { to: `/offers/${__props.market}` }, {
							default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.all), 1)]),
							_: 1
						}, 8, ["to"]), targetLoading.value && !targetOffer.value ? (openBlock(), createBlock("p", {
							key: 0,
							role: "status"
						}, toDisplayString(unref(t)("affiliateMarketplace.loading")), 1)) : !targetOffer.value ? (openBlock(), createBlock("p", {
							key: 1,
							role: "status"
						}, toDisplayString(unref(t)("common.notFound")), 1)) : createCommentVNode("", true)])) : !viewingPersonal.value && loading.value && !hasSnapshot.value ? (openBlock(), createBlock("p", {
							key: 4,
							class: "affiliate-state",
							role: "status"
						}, toDisplayString(unref(t)("affiliateMarketplace.loading")), 1)) : !viewingPersonal.value && error.value ? (openBlock(), createBlock("p", {
							key: 5,
							class: "affiliate-state affiliate-state--error",
							role: "alert"
						}, toDisplayString(error.value), 1)) : createCommentVNode("", true),
						(targetOfferId.value ? !!targetOffer.value : viewingPersonal.value || !loading.value || hasSnapshot.value) ? (openBlock(), createBlock(Fragment, { key: 6 }, [
							!targetOfferId.value && (viewingPersonal.value || !error.value || hasSnapshot.value) ? (openBlock(), createBlock("div", {
								key: 0,
								class: "affiliate-results-heading"
							}, [createVNode("h2", {
								id: "affiliate-results",
								ref_key: "resultsHeading",
								ref: resultsHeading,
								tabindex: "-1"
							}, toDisplayString(unref(t)("affiliateMarketplace.details")), 513), createVNode("span", { role: "status" }, toDisplayString(unref(t)("affiliateMarketplace.filters.results")) + ": " + toDisplayString(numberFormat.value.format(visibleOffers.value.length)), 1)])) : createCommentVNode("", true),
							pagedOffers.value.length ? (openBlock(), createBlock("div", {
								key: 1,
								class: "affiliate-grid",
								"data-affiliate-detail": targetOfferId.value || void 0
							}, [(openBlock(true), createBlock(Fragment, null, renderList(pagedOffers.value, (offer) => {
								return openBlock(), createBlock("article", {
									key: offer.id,
									class: "affiliate-card"
								}, [
									offer.is_sample ? (openBlock(), createBlock("div", {
										key: 0,
										class: "affiliate-sample-art",
										"data-category": categoryKey(offer.category),
										"aria-hidden": "true"
									}, [(openBlock(), createBlock(resolveDynamicComponent(sampleIcons[categoryKey(offer.category) ?? ""] ?? unref(PackageSearch)), {
										size: 64,
										"stroke-width": 1.4
									}))], 8, ["data-category"])) : imageUrl(offer) ? (openBlock(), createBlock("img", {
										key: 1,
										class: "affiliate-card__image",
										src: imageUrl(offer),
										alt: offer.title,
										loading: "lazy"
									}, null, 8, ["src", "alt"])) : createCommentVNode("", true),
									createVNode("div", { class: "affiliate-card__top" }, [createVNode("span", { class: "affiliate-category-pill" }, toDisplayString(localizedCategory(offer.category)), 1), offer.region ? (openBlock(), createBlock("span", {
										key: 0,
										class: "affiliate-region"
									}, toDisplayString(offer.region), 1)) : createCommentVNode("", true)]),
									targetOfferId.value ? (openBlock(), createBlock("h2", {
										key: 2,
										ref_for: true,
										ref_key: "targetHeading",
										ref: targetHeading,
										tabindex: "-1"
									}, toDisplayString(offer.title), 513)) : (openBlock(), createBlock("h2", { key: 3 }, toDisplayString(offer.title), 1)),
									offer.is_sample ? (openBlock(), createBlock("span", {
										key: 4,
										class: "affiliate-sample-label"
									}, toDisplayString(labels.value.sample), 1)) : createCommentVNode("", true),
									offer.brand || offer.merchant ? (openBlock(), createBlock("p", {
										key: 5,
										class: "affiliate-meta"
									}, toDisplayString([offer.brand, offer.merchant].filter(Boolean).join(" · ")), 1)) : createCommentVNode("", true),
									offer.provider_name ? (openBlock(), createBlock("p", {
										key: 6,
										class: "affiliate-meta"
									}, [createVNode("strong", null, toDisplayString(unref(t)("affiliateMarketplace.provider")) + ":", 1), createTextVNode(" " + toDisplayString(offer.provider_name), 1)])) : createCommentVNode("", true),
									offer.description ? (openBlock(), createBlock("p", {
										key: 7,
										class: "affiliate-description"
									}, toDisplayString(offer.description), 1)) : createCommentVNode("", true),
									createVNode("dl", { class: "affiliate-facts" }, [
										formattedPrice(offer) ? (openBlock(), createBlock("div", { key: 0 }, [createVNode("dt", null, toDisplayString(unref(t)(offer.is_sample ? "affiliateMarketplace.comparison.price" : "affiliateMarketplace.price")), 1), createVNode("dd", null, [createTextVNode(toDisplayString(formattedPrice(offer)), 1), !offer.is_sample ? (openBlock(), createBlock("small", { key: 0 }, toDisplayString(unref(t)("affiliateMarketplace.priceDisclaimer")), 1)) : createCommentVNode("", true)])])) : createCommentVNode("", true),
										availabilityLabel(offer.availability) ? (openBlock(), createBlock("div", { key: 1 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.comparison.availability")), 1), createVNode("dd", null, toDisplayString(availabilityLabel(offer.availability)), 1)])) : createCommentVNode("", true),
										offer.platforms?.length ? (openBlock(), createBlock("div", { key: 2 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.comparison.platforms")), 1), createVNode("dd", null, toDisplayString(offer.platforms.join(" · ")), 1)])) : createCommentVNode("", true),
										offer.features?.length ? (openBlock(), createBlock("div", { key: 3 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.comparison.features")), 1), createVNode("dd", null, toDisplayString(offer.features.join(" · ")), 1)])) : createCommentVNode("", true),
										(openBlock(true), createBlock(Fragment, null, renderList(offer.specifications, (value, key) => {
											return openBlock(), createBlock("div", { key }, [createVNode("dt", null, toDisplayString(key), 1), createVNode("dd", null, toDisplayString(value), 1)]);
										}), 128)),
										offer.subscription_period ? (openBlock(), createBlock("div", { key: 4 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.period")), 1), createVNode("dd", null, toDisplayString(offer.subscription_period), 1)])) : createCommentVNode("", true),
										offer.renewal_terms ? (openBlock(), createBlock("div", { key: 5 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.renewal")), 1), createVNode("dd", null, toDisplayString(offer.renewal_terms), 1)])) : createCommentVNode("", true),
										offer.cancellation_info ? (openBlock(), createBlock("div", { key: 6 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.cancellation")), 1), createVNode("dd", null, toDisplayString(offer.cancellation_info), 1)])) : createCommentVNode("", true),
										formattedDate(offer.last_updated) ? (openBlock(), createBlock("div", { key: 7 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.updated")), 1), createVNode("dd", null, toDisplayString(formattedDate(offer.last_updated)), 1)])) : createCommentVNode("", true),
										offer.source_name ? (openBlock(), createBlock("div", { key: 8 }, [createVNode("dt", null, toDisplayString(unref(t)("affiliateMarketplace.source")), 1), createVNode("dd", null, toDisplayString(offer.source_name), 1)])) : createCommentVNode("", true)
									]),
									!offer.is_sample ? (openBlock(), createBlock(Fragment, { key: 8 }, [safeExternalUrl(offer.destination_url) ? (openBlock(), createBlock("a", {
										key: 0,
										class: "affiliate-outbound",
										href: safeExternalUrl(offer.destination_url),
										target: "_blank",
										rel: "nofollow sponsored noopener noreferrer",
										onClick: ($event) => unref(collectionAction)("view", offer)
									}, [createTextVNode(toDisplayString(labels.value.view) + " ", 1), createVNode(unref(ExternalLink), {
										size: 16,
										"aria-hidden": "true"
									})], 8, ["href", "onClick"])) : (openBlock(), createBlock("span", {
										key: 1,
										class: "affiliate-link-pending",
										role: "status"
									}, toDisplayString(unref(t)("affiliateMarketplace.destinationUnavailable")), 1))], 64)) : createCommentVNode("", true),
									unref(isCollectableAffiliateOffer)(offer, __props.market) ? (openBlock(), createBlock(Fragment, { key: 9 }, [unref(customer) && unref(collectionReady) ? (openBlock(), createBlock("div", {
										key: 0,
										class: "affiliate-collection-actions"
									}, [createVNode(unref(Button_default), {
										type: "button",
										variant: isFavorite(offer) ? "default" : "outline",
										"aria-label": `${collectionCopy.value.favorite} · ${offer.title}`,
										"aria-pressed": isFavorite(offer),
										"aria-disabled": unref(collectionBusy) || unref(collectionFailed),
										onClick: ($event) => toggleFavorite(offer, $event)
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.favorite), 1)]),
										_: 1
									}, 8, [
										"variant",
										"aria-label",
										"aria-pressed",
										"aria-disabled",
										"onClick"
									]), isFavorite(offer) ? (openBlock(), createBlock(unref(Button_default), {
										key: 0,
										type: "button",
										variant: isAlerted(offer) ? "default" : "outline",
										"aria-label": `${collectionCopy.value.alerts} · ${offer.title}`,
										"aria-pressed": isAlerted(offer),
										"aria-disabled": unref(collectionBusy) || unref(collectionFailed),
										onClick: ($event) => unref(collectionAction)(isAlerted(offer) ? "unsubscribe" : "subscribe", offer)
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(collectionCopy.value.alerts), 1)]),
										_: 1
									}, 8, [
										"variant",
										"aria-label",
										"aria-pressed",
										"aria-disabled",
										"onClick"
									])) : createCommentVNode("", true)])) : createCommentVNode("", true), unref(customer) || relatedOffers(offer).length ? (openBlock(), createBlock("details", {
										key: 1,
										class: "affiliate-related",
										open: expanded.value.has(offer.id)
									}, [createVNode("summary", {
										"aria-label": `${collectionCopy.value.related} · ${offer.title}`,
										onClick: withModifiers(($event) => toggleRelated(offer), ["prevent"])
									}, toDisplayString(collectionCopy.value.related), 9, ["aria-label", "onClick"]), expanded.value.has(offer.id) ? (openBlock(), createBlock(Fragment, { key: 0 }, [relatedOffers(offer).length ? (openBlock(), createBlock("ul", { key: 0 }, [(openBlock(true), createBlock(Fragment, null, renderList(relatedOffers(offer), (related) => {
										return openBlock(), createBlock("li", { key: related.id }, [safeExternalUrl(related.destination_url) ? (openBlock(), createBlock("a", {
											key: 0,
											href: safeExternalUrl(related.destination_url),
											target: "_blank",
											rel: "nofollow sponsored noopener noreferrer",
											onClick: ($event) => unref(collectionAction)("view", related)
										}, [createTextVNode(toDisplayString(related.title) + " ", 1), createVNode(unref(ExternalLink), {
											size: 14,
											"aria-hidden": "true"
										})], 8, ["href", "onClick"])) : (openBlock(), createBlock("span", { key: 1 }, toDisplayString(related.title), 1)), formattedPrice(related) ? (openBlock(), createBlock("small", { key: 2 }, toDisplayString(formattedPrice(related)), 1)) : createCommentVNode("", true)]);
									}), 128))])) : (openBlock(), createBlock("p", { key: 1 }, toDisplayString(collectionCopy.value.noRelated), 1))], 64)) : createCommentVNode("", true)], 8, ["open"])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true),
									!targetOfferId.value ? (openBlock(), createBlock(unref(Button_default), {
										key: 10,
										type: "button",
										variant: "outline",
										"aria-pressed": browse.value.selectedIds.includes(offer.id),
										onClick: ($event) => toggleCompare(offer.id)
									}, {
										default: withCtx(() => [createTextVNode(toDisplayString(unref(t)(browse.value.selectedIds.includes(offer.id) ? "affiliateMarketplace.comparison.remove" : "affiliateMarketplace.comparison.add")), 1)]),
										_: 2
									}, 1032, ["aria-pressed", "onClick"])) : createCommentVNode("", true)
								]);
							}), 128))], 8, ["data-affiliate-detail"])) : viewingPersonal.value || !error.value ? (openBlock(), createBlock("section", {
								key: 2,
								class: "affiliate-empty",
								role: "status"
							}, [createVNode(unref(PackageSearch), {
								size: 36,
								"aria-hidden": "true"
							}), collectionView.value !== "all" && !collectionOffers.value.length ? (openBlock(), createBlock("h2", { key: 0 }, toDisplayString(collectionView.value === "favorites" ? collectionCopy.value.noFavorites : collectionCopy.value.noRecent), 1)) : (openBlock(), createBlock("div", { key: 1 }, [createVNode("h2", null, toDisplayString(collectionOffers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.emptyTitle")), 1), createVNode("p", null, toDisplayString(collectionOffers.value.length ? unref(t)("affiliateMarketplace.noMatches") : unref(t)("affiliateMarketplace.empty")), 1)]))])) : createCommentVNode("", true),
							!targetOfferId.value && pageCount.value > 1 ? (openBlock(), createBlock("nav", {
								key: 3,
								class: "affiliate-pagination",
								"aria-label": unref(t)("common.gameAccountPagination")
							}, [
								createVNode(unref(Button_default), {
									type: "button",
									variant: "outline",
									disabled: browse.value.page <= 1,
									onClick: ($event) => changePage(browse.value.page - 1)
								}, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountPreviousPage")), 1)]),
									_: 1
								}, 8, ["disabled", "onClick"]),
								createVNode("span", { role: "status" }, [createVNode("bdi", null, toDisplayString(numberFormat.value.format(browse.value.page)) + " / " + toDisplayString(numberFormat.value.format(pageCount.value)), 1)]),
								createVNode(unref(Button_default), {
									type: "button",
									variant: "outline",
									disabled: browse.value.page >= pageCount.value,
									onClick: ($event) => changePage(browse.value.page + 1)
								}, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.gameAccountNextPage")), 1)]),
									_: 1
								}, 8, ["disabled", "onClick"])
							], 8, ["aria-label"])) : createCommentVNode("", true),
							!targetOfferId.value && collectionOffers.value.length ? (openBlock(), createBlock("section", {
								key: 4,
								class: "affiliate-comparison",
								"aria-labelledby": "affiliate-comparison-heading"
							}, [
								createVNode("div", { class: "affiliate-results-heading" }, [createVNode("h2", { id: "affiliate-comparison-heading" }, toDisplayString(unref(t)("affiliateMarketplace.comparison.heading")), 1), createVNode("span", null, toDisplayString(unref(t)("affiliateMarketplace.comparison.selectedCount", { count: comparison.value.offers.length })), 1)]),
								comparison.value.offers.length < 2 ? (openBlock(), createBlock("p", {
									key: 0,
									role: "status"
								}, toDisplayString(unref(t)("affiliateMarketplace.comparison.empty")), 1)) : createCommentVNode("", true),
								browse.value.selectedIds.length >= 4 ? (openBlock(), createBlock("p", {
									key: 1,
									role: "status"
								}, toDisplayString(unref(t)("affiliateMarketplace.comparison.limit", { count: 4 })), 1)) : createCommentVNode("", true),
								comparison.value.offers.length ? (openBlock(), createBlock("div", {
									key: 2,
									class: "affiliate-table-wrap",
									tabindex: "0",
									role: "region",
									"aria-labelledby": "affiliate-comparison-heading"
								}, [createVNode("table", { class: "affiliate-comparison-table" }, [
									createVNode("caption", null, toDisplayString(unref(t)("affiliateMarketplace.comparison.heading")), 1),
									createVNode("thead", null, [createVNode("tr", null, [createVNode("th", { scope: "col" }, toDisplayString(unref(t)("affiliateMarketplace.comparison.offer")), 1), (openBlock(true), createBlock(Fragment, null, renderList(comparison.value.offers, (offer) => {
										return openBlock(), createBlock("th", {
											key: offer.id,
											scope: "col"
										}, [
											createTextVNode(toDisplayString(offer.title) + " ", 1),
											offer.is_sample ? (openBlock(), createBlock("span", {
												key: 0,
												class: "affiliate-sample-label"
											}, toDisplayString(labels.value.sample), 1)) : createCommentVNode("", true),
											createVNode(unref(Button_default), {
												type: "button",
												variant: "outline",
												"aria-label": `${unref(t)("affiliateMarketplace.comparison.remove")} ${offer.title}`,
												onClick: ($event) => toggleCompare(offer.id)
											}, {
												default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.remove")), 1)]),
												_: 1
											}, 8, ["aria-label", "onClick"])
										]);
									}), 128))])]),
									createVNode("tbody", null, [(openBlock(true), createBlock(Fragment, null, renderList(comparisonRows.value, (row) => {
										return openBlock(), createBlock("tr", { key: row.key }, [createVNode("th", { scope: "row" }, toDisplayString(row.label), 1), (openBlock(true), createBlock(Fragment, null, renderList(row.values, (value, index) => {
											return openBlock(), createBlock("td", { key: comparison.value.offers[index]?.id ?? index }, toDisplayString(value ?? "—"), 1);
										}), 128))]);
									}), 128))])
								])])) : createCommentVNode("", true),
								browse.value.selectedIds.length ? (openBlock(), createBlock(unref(Button_default), {
									key: 3,
									type: "button",
									variant: "outline",
									onClick: clearComparison
								}, {
									default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.clear")), 1)]),
									_: 1
								})) : createCommentVNode("", true)
							])) : createCommentVNode("", true)
						], 64)) : createCommentVNode("", true),
						!targetOfferId.value && !viewingPersonal.value && (!loading.value || hasSnapshot.value) && (!error.value || hasSnapshot.value) ? (openBlock(), createBlock("section", {
							key: 7,
							class: "affiliate-faq",
							"aria-labelledby": "affiliate-faq-title"
						}, [createVNode("h2", { id: "affiliate-faq-title" }, toDisplayString(unref(t)("affiliateMarketplace.faq.heading")), 1), (openBlock(true), createBlock(Fragment, null, renderList(["price", __props.market], (item) => {
							return openBlock(), createBlock("div", {
								key: item,
								class: "affiliate-faq__entry"
							}, [
								createVNode("h3", null, toDisplayString(unref(t)(`affiliateMarketplace.faq.${item}.question`)), 1),
								createVNode("p", null, toDisplayString(unref(t)(`affiliateMarketplace.faq.${item}.answer`)), 1),
								item === "price" ? (openBlock(), createBlock("a", {
									key: 0,
									href: "#affiliate-disclosure"
								}, toDisplayString(unref(t)("affiliateMarketplace.disclosureTitle")), 1)) : (openBlock(), createBlock("a", {
									key: 1,
									href: "#affiliate-results"
								}, toDisplayString(unref(t)("affiliateMarketplace.details")), 1))
							]);
						}), 128))])) : createCommentVNode("", true)
					];
				}),
				_: 1
			}), _parent);
			_push(`</section>`);
		};
	}
});
// src/pages/AffiliateMarketplace.vue
var _sfc_setup = AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default.setup;
AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AffiliateMarketplace.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AffiliateMarketplace_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AffiliateMarketplace_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-ee95ffe5"]]);
export { AffiliateMarketplace_default as default };
