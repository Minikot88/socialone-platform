import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, nextTick, onMounted, openBlock, ref, renderList, toDisplayString, unref, useId, useSSRContext, vModelSelect, vModelText, watch, withCtx, withDirectives, withModifiers } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderClass, ssrRenderComponent, ssrRenderList } from "vue/server-renderer";
import { createReusableTemplate } from "@vueuse/core";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Flag, Flame, Gamepad2, Heart, RotateCcw, Search, ShieldCheck, Shirt, SlidersHorizontal, Sparkles, Star, Trophy, X, ZoomIn } from "lucide-vue-next";
import { B as sampleLabel, F as catalogGameIdForSample, K as LocaleLink_default, L as resolveGameArt, O as OfficialGameLogo_default, R as resolveSampleGameArt, Z as localeCode, at as useI18n, l as m03_hero_default, q as api } from "../entry-server.js";
import { useRoute } from "vue-router";
// src/components/game-account-classifieds-copy.ts
var keys = [
	"intro",
	"sampleNotice",
	"featured",
	"gameRail",
	"sort",
	"latest",
	"priceUp",
	"priceDown",
	"skins",
	"characters",
	"listingInfo",
	"related",
	"safety",
	"contactRule",
	"report",
	"localSaved",
	"art",
	"gallery",
	"listings",
	"published",
	"available",
	"reserved",
	"invalidRange"
];
var rows = {
	th: "ค้นหาประกาศตามเกม แรงก์ และงบของคุณ|ประกาศทั้งหมดเป็นตัวอย่างสำหรับทดลองใช้งาน ตลาดนี้ไม่มีการชำระเงินผ่าน SocialOne|ประกาศล่าสุด|เลือกเกมของคุณ|เรียงตาม|ล่าสุด|ราคาต่ำไปสูง|ราคาสูงไปต่ำ|จำนวนสกินมากที่สุด|ตัวละคร|รายละเอียดบัญชีตัวอย่าง|ประกาศที่เกี่ยวข้อง|ข้อควรระวังก่อนติดต่อ|ตรวจเจ้าของบัญชีและเงื่อนไขการโอนของเกมก่อนติดต่อผู้ขาย อย่าส่งรหัสผ่านหรือข้อมูลการเงิน|รายงานประกาศ|บันทึกในหน้าทดลองแล้ว|ภาพประกอบตัวอย่าง|แกลเลอรีภาพ|ประกาศ|ประกาศที่เผยแพร่|เปิดรับการติดต่อ|จองแล้ว (ตัวอย่าง)|ค่าสูงสุดต้องไม่น้อยกว่าค่าต่ำสุด",
	en: "Find listings for your game, rank and budget|Every listing here is a sample. Payments are unavailable on SocialOne for this market.|Latest listings|Choose your game|Sort by|Newest|Lowest price|Highest price|Most skins|Characters|Sample account details|Related listings|Before contacting a seller|Check the account owner and the game’s transfer rules. Keep passwords and financial information private.|Report listing|Saved in this preview|Illustrative preview art|Image gallery|Listings|Published listings|Open to enquiries|Reserved (sample)|The maximum must be at least the minimum",
	ar: "ابحث عن إعلان حسب اللعبة والرتبة والميزانية|جميع الإعلانات هنا أمثلة. الدفع عبر SocialOne غير متاح في هذا السوق.|أحدث الإعلانات|اختر لعبتك|ترتيب حسب|الأحدث|أقل سعر|أعلى سعر|أكثر المظاهر|الشخصيات|تفاصيل حساب تجريبي|إعلانات ذات صلة|قبل التواصل مع البائع|تحقق من مالك الحساب وشروط نقله. احتفظ بكلمات المرور والمعلومات المالية بسرية.|الإبلاغ عن الإعلان|تم الحفظ في هذه المعاينة|رسم توضيحي للمعاينة|معرض الصور|الإعلانات|الإعلانات المنشورة|متاح للاستفسار|محجوز (مثال)|يجب ألا تقل القيمة القصوى عن الدنيا",
	de: "Anzeigen nach Spiel, Rang und Budget finden|Alle Anzeigen hier sind Beispiele. In diesem Markt sind Zahlungen über SocialOne nicht verfügbar.|Neueste Anzeigen|Spiel auswählen|Sortieren nach|Neueste zuerst|Niedrigster Preis|Höchster Preis|Meiste Skins|Charaktere|Beispiel-Kontodetails|Ähnliche Anzeigen|Vor der Kontaktaufnahme|Eigentümer und Übertragungsregeln prüfen. Passwörter und Finanzdaten vertraulich behandeln.|Anzeige melden|In dieser Vorschau gespeichert|Vorschaugrafik|Bildergalerie|Anzeigen|Veröffentlichte Anzeigen|Offen für Anfragen|Reserviert (Beispiel)|Der Höchstwert darf nicht kleiner als der Mindestwert sein",
	es: "Busca anuncios por juego, rango y presupuesto|Todos los anuncios son ejemplos. Este mercado no admite pagos en SocialOne.|Últimos anuncios|Elige tu juego|Ordenar por|Más recientes|Menor precio|Mayor precio|Más aspectos|Personajes|Detalles de la cuenta de ejemplo|Anuncios relacionados|Antes de contactar al vendedor|Comprueba quién es el titular y las reglas de transferencia. Mantén en privado contraseñas y datos financieros.|Denunciar anuncio|Guardado en esta vista previa|Ilustración de vista previa|Galería de imágenes|Anuncios|Anuncios publicados|Admite consultas|Reservado (ejemplo)|El máximo debe ser igual o mayor que el mínimo",
	fr: "Trouvez une annonce selon le jeu, le rang et le budget|Toutes les annonces sont des exemples. Aucun paiement via SocialOne sur ce marché.|Dernières annonces|Choisissez votre jeu|Trier par|Plus récentes|Prix croissant|Prix décroissant|Plus de skins|Personnages|Détails du compte exemple|Annonces similaires|Avant de contacter le vendeur|Vérifiez le propriétaire et les règles de transfert du jeu. Gardez vos mots de passe et données financières privés.|Signaler l’annonce|Enregistré dans cet aperçu|Illustration d’aperçu|Galerie d’images|Annonces|Annonces publiées|Disponible pour les demandes|Réservé (exemple)|Le maximum doit être supérieur ou égal au minimum",
	id: "Cari iklan berdasarkan gim, peringkat, dan anggaran|Semua iklan di sini adalah contoh. Pembayaran lewat SocialOne tidak tersedia di pasar ini.|Iklan terbaru|Pilih gim Anda|Urutkan menurut|Terbaru|Harga terendah|Harga tertinggi|Skin terbanyak|Karakter|Detail akun contoh|Iklan terkait|Sebelum menghubungi penjual|Periksa pemilik akun dan aturan transfer gim. Jaga kerahasiaan kata sandi dan informasi keuangan.|Laporkan iklan|Tersimpan dalam pratinjau|Ilustrasi pratinjau|Galeri gambar|Iklan|Iklan diterbitkan|Terbuka untuk pertanyaan|Dipesan (contoh)|Nilai maksimum tidak boleh lebih kecil dari minimum",
	ja: "ゲーム、ランク、予算から掲載情報を探す|掲載情報はすべてサンプルです。この市場では SocialOne による支払いはできません。|新着の掲載情報|ゲームを選ぶ|並べ替え|新着順|価格が安い順|価格が高い順|スキンが多い順|キャラクター|サンプルアカウントの詳細|関連する掲載情報|出品者に連絡する前に|所有者とゲームの譲渡規約を確認し、パスワードや金融情報は開示しないでください。|掲載を報告|プレビューに保存しました|プレビュー用イラスト|画像ギャラリー|掲載情報|公開済みの掲載情報|問い合わせ受付中|予約済み（サンプル）|最大値は最小値以上にしてください",
	ko: "게임, 랭크, 예산으로 게시글을 찾아보세요|모든 게시글은 예시입니다. 이 마켓에서는 SocialOne 결제가 제공되지 않습니다.|새 게시글|게임 선택|정렬 기준|최신순|낮은 가격순|높은 가격순|스킨 많은 순|캐릭터|예시 계정 상세|관련 게시글|판매자에게 연락하기 전에|계정 소유자와 게임의 양도 규정을 확인하고 비밀번호와 금융 정보를 공개하지 마세요.|게시글 신고|미리보기에 저장되었습니다|미리보기 삽화|이미지 갤러리|게시글|공개된 게시글|문의 가능|예약됨(예시)|최댓값은 최솟값 이상이어야 합니다",
	ms: "Cari iklan mengikut permainan, kedudukan dan bajet|Semua iklan ialah contoh. Bayaran melalui SocialOne tidak tersedia di pasaran ini.|Iklan terkini|Pilih permainan anda|Isih mengikut|Terkini|Harga terendah|Harga tertinggi|Skin terbanyak|Watak|Butiran akaun contoh|Iklan berkaitan|Sebelum menghubungi penjual|Semak pemilik akaun dan peraturan pindah milik. Rahsiakan kata laluan dan maklumat kewangan.|Laporkan iklan|Disimpan dalam pratonton ini|Ilustrasi pratonton|Galeri imej|Iklan|Iklan diterbitkan|Terbuka untuk pertanyaan|Ditempah (contoh)|Nilai maksimum mestilah sekurang-kurangnya nilai minimum",
	pt: "Encontre anúncios por jogo, classificação e orçamento|Todos os anúncios são exemplos. Pagamentos pelo SocialOne não estão disponíveis neste mercado.|Anúncios recentes|Escolha seu jogo|Ordenar por|Mais recentes|Menor preço|Maior preço|Mais skins|Personagens|Detalhes da conta de exemplo|Anúncios relacionados|Antes de contatar o vendedor|Verifique o proprietário e as regras de transferência do jogo. Mantenha senhas e dados financeiros em sigilo.|Denunciar anúncio|Salvo nesta prévia|Ilustração de prévia|Galeria de imagens|Anúncios|Anúncios publicados|Aberto a consultas|Reservado (exemplo)|O máximo deve ser igual ou maior que o mínimo",
	vi: "Tìm tin theo trò chơi, bậc xếp hạng và ngân sách|Tất cả tin đều là mẫu. Thị trường này không hỗ trợ thanh toán qua SocialOne.|Tin mới nhất|Chọn trò chơi|Sắp xếp theo|Mới nhất|Giá thấp nhất|Giá cao nhất|Nhiều trang phục nhất|Nhân vật|Chi tiết tài khoản mẫu|Tin liên quan|Trước khi liên hệ người đăng|Kiểm tra chủ tài khoản và quy định chuyển nhượng. Giữ bí mật mật khẩu và thông tin tài chính.|Báo cáo tin|Đã lưu trong bản xem trước|Ảnh minh họa xem trước|Thư viện ảnh|Tin đăng|Tin đã xuất bản|Có thể hỏi thông tin|Đã giữ chỗ (mẫu)|Giá trị tối đa phải không nhỏ hơn giá trị tối thiểu",
	"zh-hans": "按游戏、段位和预算查找帖子|所有帖子均为示例。此市场不支持通过 SocialOne 付款。|最新帖子|选择游戏|排序方式|最新|价格从低到高|价格从高到低|皮肤数量最多|角色|示例账号详情|相关帖子|联系发布者前|请核实账号所有者及游戏转让规则，勿透露密码或财务信息。|举报帖子|已保存在此预览中|预览插画|图片库|帖子|已发布的帖子|可咨询|已预留（示例）|最大值不得小于最小值",
	"zh-hant": "依遊戲、牌位及預算搜尋刊登|所有刊登均為範例。此市場不支援透過 SocialOne 付款。|最新刊登|選擇遊戲|排序依據|最新|價格由低至高|價格由高至低|造型數量最多|角色|範例帳號詳情|相關刊登|聯絡賣家前|請核實帳號持有人及遊戲轉讓規則，勿透露密碼或財務資料。|檢舉刊登|已儲存至此預覽|預覽插圖|圖片集|刊登|已發佈的刊登|可供查詢|已預留（範例）|最大值不得小於最小值"
};
var sellerPhoto = {
	th: "ภาพจากผู้ลงประกาศ",
	en: "Seller photo",
	ar: "صورة من صاحب الإعلان",
	de: "Foto des Anbieters",
	es: "Foto del vendedor",
	fr: "Photo du vendeur",
	id: "Foto dari penjual",
	ja: "出品者の写真",
	ko: "판매자 사진",
	ms: "Foto daripada penjual",
	pt: "Foto do vendedor",
	vi: "Ảnh của người bán",
	"zh-hans": "卖家提供的照片",
	"zh-hant": "賣家提供的照片"
};
function gameClassifiedsCopy(locale) {
	const code = localeCode(locale);
	const values = (rows[code] ?? rows.en).split("|");
	return {
		...Object.fromEntries(keys.map((key, index) => [key, values[index]])),
		sellerPhoto: sellerPhoto[code] ?? sellerPhoto.en
	};
}
// src/services/classified-game-art.ts
var identities = {
	"free-fire": {
		code: "FREEFIRE",
		catalogName: "Garena Free Fire"
	},
	"genshin-impact": {
		code: "GENSHIN",
		catalogName: "Genshin Impact"
	},
	"mobile-legends": {
		code: "MLBB",
		catalogName: "Mobile Legends: Bang Bang"
	},
	"pubg-mobile": {
		code: "PUBGM",
		catalogName: "PUBG Mobile (Global)"
	},
	rov: {
		code: "ROV",
		catalogName: "Garena RoV"
	},
	valorant: {
		code: "VALORANT",
		catalogName: "Valorant"
	}
};
var classifiedGameIdByCode = new Map(Object.entries(identities).map(([id, { code }]) => [code, id]));
function classifiedCatalogLogo(game) {
	if (game.source === "live") return resolveGameArt(game).logo;
}
function classifiedSampleLogo(games, id) {
	const catalogId = catalogGameIdForSample(id);
	const offer = games.find((game) => game.id === catalogId && game.source === "live" && game.name === identities[id].catalogName);
	return (offer && classifiedCatalogLogo(offer)) ?? resolveSampleGameArt(id).logo;
}
// src/services/game-accounts.ts
function snapshotGameAccountFilters(filters) {
	return { ...filters };
}
function normalizeAvailableCurrencies(currencies) {
	return [...new Set(currencies.filter((code) => /^[A-Z]{3}$/.test(code)))].sort();
}
var LatestRequestGate = class {
	latest = 0;
	begin() {
		this.latest += 1;
		return this.latest;
	}
	isLatest(requestId) {
		return requestId === this.latest;
	}
};
var CONTACT_HOSTS = {
	line: ["line.me", "lin.ee"],
	facebook: ["facebook.com", "www.facebook.com"]
};
var IMAGE_HOSTS = /* @__PURE__ */ new Set([
	"24term.in.th",
	"cdn.24term.in.th",
	"cmsassets.rgpub.io",
	"images.blz-contentstack.com",
	"bnetcmsus-a.akamaihd.net"
]);
function parseHttpsUrl(value) {
	try {
		const url = new URL(value);
		if (url.protocol !== "https:" || url.port && url.port !== "443" || url.username || url.password) return;
		return url;
	} catch {
		return;
	}
}
function validateSellerContactUrl(value, kind) {
	const url = parseHttpsUrl(value);
	if (!url || !CONTACT_HOSTS[kind].includes(url.hostname) || !url.pathname || url.pathname === "/") return;
	return url.href;
}
function validateGameAccountImageUrl(value, alt) {
	if (!value || !alt?.trim()) return;
	const url = parseHttpsUrl(value);
	if (!url || !IMAGE_HOSTS.has(url.hostname)) return;
	return url.href;
}
function numberParam(params, key, raw, factor = 1) {
	if (raw.trim() === "") return;
	const value = Number(raw);
	if (Number.isFinite(value) && value >= 0) params.set(key, String(Math.round(value * factor)));
}
function buildGameAccountListingsQuery(filters) {
	const params = new URLSearchParams();
	const query = filters.query.trim();
	if (query) params.set("q", query);
	if (/^[A-Z]{3}$/.test(filters.currency)) params.set("currency", filters.currency);
	if (Number.isSafeInteger(filters.page) && filters.page > 0) params.set("page", String(filters.page));
	if (Number.isSafeInteger(filters.pageSize) && filters.pageSize > 0 && filters.pageSize <= 100) params.set("page_size", String(filters.pageSize));
	const gameId = Number(filters.gameId);
	if (filters.gameId && Number.isSafeInteger(gameId) && gameId > 0) params.set("game_id", String(gameId));
	const rank = filters.rank.trim();
	if (rank) params.set("rank", rank);
	numberParam(params, "min_level", filters.minLevel);
	numberParam(params, "max_level", filters.maxLevel);
	numberParam(params, "min_skin_count", filters.minSkinCount);
	numberParam(params, "max_skin_count", filters.maxSkinCount);
	if (params.has("currency")) {
		const factor = 10 ** (new Intl.NumberFormat("en", {
			style: "currency",
			currency: filters.currency
		}).resolvedOptions().maximumFractionDigits ?? 2);
		numberParam(params, "min_price_minor", filters.minPrice, factor);
		numberParam(params, "max_price_minor", filters.maxPrice, factor);
	}
	const encoded = params.toString();
	return encoded ? `?${encoded}` : "";
}
function formatGameAccountPrice(priceMinor, currency, locale) {
	if (!Number.isSafeInteger(priceMinor) || !/^[A-Z]{3}$/.test(currency)) return `${priceMinor} ${currency}`;
	try {
		const formatter = new Intl.NumberFormat(locale, {
			style: "currency",
			currency
		});
		const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
		return formatter.format(priceMinor / 10 ** fractionDigits);
	} catch {
		return `${currency} ${priceMinor}`;
	}
}
// src/services/game-account-classifieds.ts
var classifiedGames = [
	{
		id: "free-fire",
		name: "Garena Free Fire",
		abbreviation: "Free Fire",
		ranks: [
			"Gold",
			"Platinum",
			"Diamond",
			"Heroic",
			"Master",
			"Grandmaster"
		],
		regions: [
			"Thailand",
			"Indonesia",
			"Brazil"
		]
	},
	{
		id: "genshin-impact",
		name: "Genshin Impact",
		abbreviation: "Genshin",
		ranks: [],
		regions: [
			"Asia",
			"America",
			"Europe",
			"TW/HK/MO"
		]
	},
	{
		id: "mobile-legends",
		name: "Mobile Legends: Bang Bang",
		abbreviation: "MLBB",
		ranks: [
			"Grandmaster",
			"Epic",
			"Legend",
			"Mythic",
			"Mythical Honor",
			"Mythical Glory"
		],
		regions: [
			"Thailand",
			"Indonesia",
			"Philippines"
		]
	},
	{
		id: "pubg-mobile",
		name: "PUBG MOBILE",
		abbreviation: "PUBG MOBILE",
		ranks: [
			"Platinum",
			"Diamond",
			"Crown",
			"Ace",
			"Ace Master",
			"Ace Dominator"
		],
		regions: [
			"Asia",
			"Europe",
			"Middle East",
			"North America"
		]
	},
	{
		id: "rov",
		name: "Garena RoV",
		abbreviation: "RoV",
		ranks: [
			"Gold",
			"Platinum",
			"Diamond",
			"Veteran",
			"Master",
			"Conqueror"
		],
		regions: ["Thailand"]
	},
	{
		id: "valorant",
		name: "VALORANT",
		abbreviation: "VALORANT",
		ranks: [
			"Silver 3",
			"Gold 2",
			"Platinum 3",
			"Diamond 1",
			"Diamond 3",
			"Ascendant 2",
			"Immortal 1"
		],
		regions: [
			"Asia Pacific",
			"Europe",
			"North America",
			"Korea",
			"Brazil"
		]
	}
];
var classifiedCurrencies = [
	"THB",
	"USD",
	"EUR"
];
var defaultClassifiedFilters = {
	query: "",
	gameId: "",
	region: "",
	rank: "",
	currency: "",
	minPrice: "",
	maxPrice: "",
	minLevel: "",
	maxLevel: "",
	minSkinCount: "",
	maxSkinCount: "",
	sort: "latest",
	page: 1,
	pageSize: 9
};
var listingSeeds = {
	"free-fire": [
		[
			"Heroic สายบุก พร้อมชุดนักแข่ง",
			"Heroic",
			68,
			48,
			22,
			"Thailand",
			1250,
			"THB",
			"MP40, M1887 และชุดแฟชั่น"
		],
		[
			"Diamond คอลเลกชันชุดสตรีท",
			"Diamond",
			51,
			26,
			16,
			"Thailand",
			650,
			"THB",
			"ชุดสตรีทและสกิน Gloo Wall"
		],
		[
			"Master สาย Squad พร้อมชุด Evo",
			"Master",
			78,
			70,
			32,
			"Thailand",
			2450,
			"THB",
			"Evo Gun และชุดแฟชั่น"
		],
		[
			"Platinum ชุดลุย Clash Squad",
			"Platinum",
			43,
			17,
			12,
			"Indonesia",
			390,
			"THB",
			"สกิน SCAR และ UMP"
		],
		[
			"Grandmaster คอลเลกชันอาวุธ",
			"Grandmaster",
			86,
			95,
			39,
			"Brazil",
			83,
			"USD",
			"สกินปืนและชุดแฟชั่น"
		],
		[
			"Heroic ตัวหลักสายซัพพอร์ต",
			"Heroic",
			62,
			39,
			25,
			"Thailand",
			980,
			"THB",
			"ตัวละคร Dimitri และสกิน Gloo Wall"
		],
		[
			"Gold ชุดเริ่มต้นสายชิล",
			"Gold",
			34,
			8,
			9,
			"Indonesia",
			280,
			"THB",
			"ชุดแฟชั่นและสกินอาวุธเริ่มต้น"
		],
		[
			"Diamond สายเก็บชุดเทศกาล",
			"Diamond",
			55,
			33,
			20,
			"Brazil",
			23,
			"USD",
			"ชุดเทศกาลและสกินรถ"
		],
		[
			"Master สายสไนเปอร์",
			"Master",
			75,
			65,
			29,
			"Thailand",
			2090,
			"THB",
			"สกิน AWM, M82B และชุดลายพราง"
		],
		[
			"Platinum พร้อมทีมตัวละคร Clash Squad",
			"Platinum",
			45,
			21,
			18,
			"Thailand",
			550,
			"THB",
			"ตัวละคร Kelly และ Hayato"
		]
	],
	"genshin-impact": [
		[
			"AR 58 ทีมสำรวจ Fontaine พร้อม Furina",
			null,
			58,
			3,
			42,
			"Asia",
			1900,
			"THB",
			"Furina, Neuvillette และชุดตัวละคร 3 ชุด"
		],
		[
			"AR 55 คอลเลกชัน Mondstadt",
			null,
			55,
			4,
			33,
			"Europe",
			39,
			"EUR",
			"Jean, Diluc และชุดตัวละคร Mondstadt"
		],
		[
			"AR 60 ทีมธาตุไฟฟ้าและอาวุธห้าดาว",
			null,
			60,
			5,
			51,
			"Asia",
			3600,
			"THB",
			"Raiden Shogun และ Engulfing Lightning"
		],
		[
			"AR 49 ทีมสำรวจ Liyue พร้อม Zhongli",
			null,
			49,
			1,
			25,
			"Asia",
			790,
			"THB",
			"Zhongli และเควสต์สำรวจ Liyue"
		],
		[
			"AR 57 ทีมสวนดอกไม้ Sumeru",
			null,
			57,
			2,
			39,
			"America",
			54,
			"USD",
			"Nahida และทีมปฏิกิริยา Bloom"
		],
		[
			"AR 54 ทีม Ayaka พร้อมชุดเดินเล่น",
			null,
			54,
			1,
			32,
			"TW/HK/MO",
			1290,
			"THB",
			"Ayaka และชุด Springbloom Missive"
		],
		[
			"AR 60 สะสมตัวละครสายสำรวจ",
			null,
			60,
			6,
			60,
			"Europe",
			105,
			"EUR",
			"ชุดตัวละครและทีมสำรวจหลายธาตุ"
		],
		[
			"AR 45 ชุดเริ่มต้นสำหรับทีม Anemo",
			null,
			45,
			0,
			21,
			"Asia",
			590,
			"THB",
			"Kazuha และอาวุธธาตุลม"
		],
		[
			"AR 56 คอลเลกชันตัวละคร Inazuma",
			null,
			56,
			2,
			37,
			"America",
			37,
			"USD",
			"Yae Miko, Yoimiya และทีม Inazuma"
		],
		[
			"AR 59 ทีม Hydro พร้อมชุดริมทะเล",
			null,
			59,
			4,
			48,
			"Asia",
			2490,
			"THB",
			"Kokomi, Yelan และชุดตัวละคร 4 ชุด"
		]
	],
	"mobile-legends": [
		[
			"Mythical Honor โรมและซัพพอร์ต",
			"Mythical Honor",
			60,
			48,
			73,
			"Thailand",
			1690,
			"THB",
			"Angela, Estes และ Floryn"
		],
		[
			"Epic คอลเลกชันสายไฟต์เตอร์",
			"Epic",
			39,
			18,
			31,
			"Philippines",
			21,
			"USD",
			"Chou, Ruby และ Terizla"
		],
		[
			"Mythical Glory เมจครบหลายทางเลือก",
			"Mythical Glory",
			72,
			83,
			91,
			"Indonesia",
			2890,
			"THB",
			"Kagura, Lunox และ Valentina"
		],
		[
			"Legend ตำแหน่ง Gold Lane",
			"Legend",
			48,
			32,
			52,
			"Thailand",
			990,
			"THB",
			"Beatrix, Claude และ Brody"
		],
		[
			"Mythic แอสซาซินและสกินพิเศษ",
			"Mythic",
			57,
			56,
			67,
			"Indonesia",
			58,
			"USD",
			"Fanny, Hayabusa และ Gusion"
		],
		[
			"Grandmaster เริ่มเล่นทีมเพื่อน",
			"Grandmaster",
			30,
			12,
			24,
			"Thailand",
			450,
			"THB",
			"Layla, Tigreal และ Nana"
		],
		[
			"Mythical Honor สาย Roam จังหวะเปิด",
			"Mythical Honor",
			63,
			59,
			79,
			"Philippines",
			65,
			"USD",
			"Khufra, Tigreal และ Atlas"
		],
		[
			"Legend ป่าและไฟต์เตอร์",
			"Legend",
			46,
			29,
			45,
			"Indonesia",
			850,
			"THB",
			"Fredrinn, Balmond และ Alpha"
		],
		[
			"Mythic สกินเมจพร้อมคอลเลกชันฮีโร่",
			"Mythic",
			55,
			52,
			71,
			"Thailand",
			1750,
			"THB",
			"Eudora, Aurora และ Luo Yi"
		],
		[
			"Epic โรมกึ่งแทงก์",
			"Epic",
			41,
			25,
			40,
			"Thailand",
			720,
			"THB",
			"Minotaur, Belerick และ Hylos"
		]
	],
	"pubg-mobile": [
		[
			"Ace Master สายสควอดพร้อม M416",
			"Ace Master",
			72,
			67,
			null,
			"Asia",
			3200,
			"THB",
			"สกิน M416 และชุดลายพราง"
		],
		[
			"Diamond ชุดแรงก์ประจำฤดูกาล",
			"Diamond",
			45,
			19,
			null,
			"Europe",
			32,
			"EUR",
			"ชุดฤดูกาลและสกินปืนกล"
		],
		[
			"Ace Dominator คอลเลกชันอาวุธ",
			"Ace Dominator",
			82,
			92,
			null,
			"Middle East",
			99,
			"USD",
			"M416, AKM และร่มกระโดด"
		],
		[
			"Crown สไตล์ลุยแผนที่ Erangel",
			"Crown",
			57,
			29,
			null,
			"Asia",
			1190,
			"THB",
			"สกิน AKM และชุดสนาม"
		],
		[
			"Ace ชุดฤดูกาลและสกินปืน",
			"Ace",
			60,
			45,
			null,
			"North America",
			52,
			"USD",
			"สกิน SCAR-L และชุดลุยหิมะ"
		],
		[
			"Diamond สาย Duo โหมดคลาสสิก",
			"Diamond",
			51,
			23,
			null,
			"Asia",
			890,
			"THB",
			"กระเป๋าและชุดแฟชั่น"
		],
		[
			"Ace Master คอลเลกชันสายสไนเปอร์",
			"Ace Master",
			70,
			55,
			null,
			"Europe",
			72,
			"EUR",
			"Kar98k และ AWM"
		],
		[
			"Platinum ชุดสบาย ๆ กับทีมเพื่อน",
			"Platinum",
			39,
			15,
			null,
			"Asia",
			510,
			"THB",
			"ชุดสตรีทและสกิน UMP45"
		],
		[
			"Crown สะสมร่มและชุดลายพราง",
			"Crown",
			58,
			35,
			null,
			"Middle East",
			40,
			"USD",
			"ร่มกระโดด กระเป๋า และหมวก"
		],
		[
			"Ace สายโจมตีระยะกลาง",
			"Ace",
			64,
			51,
			null,
			"Asia",
			1890,
			"THB",
			"M416 และ Mini14"
		]
	],
	"rov": [
		[
			"Conqueror โรมและซัพพอร์ตพร้อม Alice",
			"Conqueror",
			30,
			48,
			73,
			"Thailand",
			1450,
			"THB",
			"Alice, Annette และ Aya"
		],
		[
			"Diamond คอลเลกชันแครี่",
			"Diamond",
			28,
			21,
			42,
			"Thailand",
			680,
			"THB",
			"Violet, Tel’Annas และ Capheny"
		],
		[
			"Master สกินเมจหลายตัวหลัก",
			"Master",
			30,
			55,
			79,
			"Thailand",
			1890,
			"THB",
			"Liliana, Tulen และ Krixi"
		],
		[
			"Veteran ทีมป่าและไฟต์เตอร์",
			"Veteran",
			30,
			38,
			64,
			"Thailand",
			950,
			"THB",
			"Nakroth, Zanis และ Airi"
		],
		[
			"Gold ไอดีตัวอย่างเริ่มลงแรงก์",
			"Gold",
			23,
			11,
			23,
			"Thailand",
			320,
			"THB",
			"Valhein, Thane และ Krixi"
		],
		[
			"Platinum สายออฟเลน",
			"Platinum",
			26,
			17,
			36,
			"Thailand",
			470,
			"THB",
			"Omen, Maloch และ Florentino"
		],
		[
			"Master สายโรมเปิดไฟต์",
			"Master",
			30,
			46,
			68,
			"Thailand",
			1290,
			"THB",
			"Baldum, Mina และ Lumburr"
		],
		[
			"Conqueror คอลเลกชันสกินฮีโร่",
			"Conqueror",
			30,
			76,
			98,
			"Thailand",
			2750,
			"THB",
			"สกินแครี่ เมจ และแอสซาซิน"
		],
		[
			"Veteran สายเมจเดินเกม",
			"Veteran",
			29,
			31,
			51,
			"Thailand",
			890,
			"THB",
			"Raz, Lauriel และ Ignis"
		],
		[
			"Diamond พร้อมทีมซัพพอร์ต",
			"Diamond",
			29,
			25,
			45,
			"Thailand",
			750,
			"THB",
			"Payna, Alice และ Sephera"
		]
	],
	"valorant": [
		[
			"Diamond 1 สาย Sentinel กับสกิน Vandal",
			"Diamond 1",
			86,
			14,
			19,
			"Asia Pacific",
			1450,
			"THB",
			"Prime Vandal และ Reaver Sheriff"
		],
		[
			"Gold 2 ชุด Controller สายซุ่ม",
			"Gold 2",
			58,
			8,
			14,
			"Asia Pacific",
			690,
			"THB",
			"Omen, Viper และ Phantom"
		],
		[
			"Ascendant 2 นักสะสม Vandal",
			"Ascendant 2",
			132,
			29,
			22,
			"Europe",
			79,
			"EUR",
			"Reaver Vandal และ Oni Phantom"
		],
		[
			"Silver 3 เริ่มเล่นสาย Duelist",
			"Silver 3",
			32,
			4,
			10,
			"Asia Pacific",
			420,
			"THB",
			"Jett, Phoenix และ Ghost"
		],
		[
			"Diamond 3 พร้อมเอเจนต์ Initiator",
			"Diamond 3",
			91,
			16,
			20,
			"Korea",
			54,
			"USD",
			"Sova, Fade และ Recon Phantom"
		],
		[
			"Platinum 3 คอลเลกชัน Phantom",
			"Platinum 3",
			73,
			12,
			17,
			"North America",
			39,
			"USD",
			"Oni Phantom และ Classic"
		],
		[
			"Immortal 1 สกินอาวุธหลายชุด",
			"Immortal 1",
			151,
			41,
			23,
			"Asia Pacific",
			3900,
			"THB",
			"Vandal, Operator และสกินมีด"
		],
		[
			"Gold 2 สะสมสกินปืนพก",
			"Gold 2",
			54,
			9,
			15,
			"Brazil",
			27,
			"USD",
			"Ghost, Frenzy และ Sheriff"
		],
		[
			"Platinum 3 ทีมเล่นสาย Sentinel",
			"Platinum 3",
			69,
			11,
			18,
			"Asia Pacific",
			1150,
			"THB",
			"Killjoy, Cypher และ Guardian"
		],
		[
			"Diamond 1 คู่ Vandal และ Operator",
			"Diamond 1",
			90,
			15,
			19,
			"Europe",
			49,
			"EUR",
			"Vandal และ Operator สองสไตล์"
		]
	]
};
var classifiedListings = classifiedGames.flatMap((game, gameIndex) => listingSeeds[game.id].map(([title, rank, level, skinCount, characterCount, region, price, currency, highlight], index) => {
	const sequence = index * classifiedGames.length + gameIndex;
	const listingNumber = String(index + 1).padStart(2, "0");
	return {
		id: `sample-${game.id}-${listingNumber}`,
		gameId: game.id,
		title,
		rank,
		level,
		skinCount,
		characterCount,
		region,
		items: [highlight],
		description: `ตัวอย่างบัญชี ${game.abbreviation} · ${highlight}`,
		seller: `Demo ${game.abbreviation} #${listingNumber}`,
		priceMinor: price * 100,
		currency,
		listedAt: (/* @__PURE__ */ new Date(Date.UTC(2026, 11, 15, 2) - sequence * 36e5)).toISOString(),
		status: index === 8 ? "reserved" : "available"
	};
}));
function normalize(value) {
	return value.normalize("NFKC").toLowerCase().trim();
}
function bound(raw) {
	const parsed = Number(raw);
	if (raw.trim() && Number.isFinite(parsed) && parsed >= 0) return parsed;
}
var currencyOrder = new Map(classifiedCurrencies.map((currency, index) => [currency, index]));
var gameById = new Map(classifiedGames.map((game) => [game.id, game]));
function queryClassifiedListings(filters, source = classifiedListings) {
	const query = normalize(filters.query).split(/\s+/u).filter(Boolean);
	const rank = normalize(filters.rank);
	const lowerPrice = bound(filters.minPrice);
	const upperPrice = bound(filters.maxPrice);
	const minPrice = Math.round((lowerPrice ?? 0) * 100);
	const maxPrice = Math.round((upperPrice ?? 1e400) * 100);
	const [minLevel, maxLevel] = [bound(filters.minLevel) ?? 0, bound(filters.maxLevel) ?? 1e400];
	const [minSkins, maxSkins] = [bound(filters.minSkinCount) ?? 0, bound(filters.maxSkinCount) ?? 1e400];
	const currency = filters.currency || (lowerPrice !== void 0 || upperPrice !== void 0 ? "THB" : "");
	const matching = source.filter((listing) => {
		if (filters.gameId && listing.gameId !== filters.gameId) return false;
		if (filters.region && listing.region !== filters.region) return false;
		if (rank && normalize(listing.rank ?? "") !== rank) return false;
		if (currency && listing.currency !== currency) return false;
		if (listing.priceMinor < minPrice || listing.priceMinor > maxPrice) return false;
		if (listing.level < minLevel || listing.level > maxLevel) return false;
		if (listing.skinCount < minSkins || listing.skinCount > maxSkins) return false;
		const game = gameById.get(listing.gameId);
		const text = normalize([
			listing.id,
			listing.title,
			game?.name,
			game?.abbreviation,
			listing.seller,
			listing.rank,
			listing.region,
			...listing.items
		].join(" "));
		return query.every((term) => text.includes(term));
	});
	matching.sort((a, b) => {
		if (filters.sort === "price-asc" || filters.sort === "price-desc") {
			const groupOrder = (currencyOrder.get(a.currency) ?? 0) - (currencyOrder.get(b.currency) ?? 0);
			const priceOrder = filters.sort === "price-asc" ? a.priceMinor - b.priceMinor : b.priceMinor - a.priceMinor;
			if (groupOrder || priceOrder) return groupOrder || priceOrder;
		}
		if (filters.sort === "skins" && a.skinCount !== b.skinCount) return b.skinCount - a.skinCount;
		return b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id);
	});
	const total = matching.length;
	const pageSize = Number.isInteger(filters.pageSize) && filters.pageSize > 0 && filters.pageSize <= 100 ? filters.pageSize : defaultClassifiedFilters.pageSize;
	const totalPages = Math.max(1, Math.ceil(total / pageSize));
	const page = Number.isInteger(filters.page) ? Math.max(1, Math.min(totalPages, filters.page)) : 1;
	return {
		items: matching.slice((page - 1) * pageSize, page * pageSize),
		total,
		page,
		pageSize,
		totalPages
	};
}
function relatedClassifiedListings(listing, limit = 3) {
	return classifiedListings.filter((candidate) => candidate.gameId === listing.gameId && candidate.id !== listing.id).slice(0, limit);
}
// src/components/GameAccountClassifieds.vue?vue&type=script&setup=true&lang.ts
var historyKey = "socialone-classifieds-favorites";
var brandName = "SocialOne";
var GameAccountClassifieds_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "GameAccountClassifieds",
	__ssrInlineRender: true,
	props: { previewPage: {} },
	setup(__props) {
		const props = __props;
		const route = useRoute();
		const { locale, t } = useI18n();
		const labels = computed(() => gameClassifiedsCopy(locale.value));
		const number = computed(() => new Intl.NumberFormat(locale.value));
		const date = computed(() => new Intl.DateTimeFormat(locale.value, {
			dateStyle: "medium",
			timeZone: "Asia/Bangkok"
		}));
		const headingId = useId();
		const resultsId = useId();
		const dialogTitleId = useId();
		const [DefineFilters, FilterFields] = createReusableTemplate();
		const [DefineCard, ListingCard] = createReusableTemplate();
		const localizedSample = computed(() => locale.value === "th" ? "ประกาศตัวอย่าง" : sampleLabel(locale.value));
		const draft = ref({ ...defaultClassifiedFilters });
		const filters = ref({ ...defaultClassifiedFilters });
		const favorites = ref([]);
		const reported = ref([]);
		const savedOnly = computed(() => props.previewPage === "favorites" || route.query.tab === "saved");
		const selectedId = computed(() => typeof route.query.listing === "string" ? route.query.listing : "");
		const detailRequested = computed(() => ["details", "contact"].includes(props.previewPage ?? "") || !!selectedId.value);
		const detail = computed(() => selectedId.value ? classifiedListings.find((item) => item.id === selectedId.value) : classifiedListings[0]);
		const result = computed(() => queryClassifiedListings(filters.value, savedOnly.value ? classifiedListings.filter((item) => favorites.value.includes(item.id)) : classifiedListings));
		const related = computed(() => detail.value ? relatedClassifiedListings(detail.value) : []);
		const currentPageNumbers = computed(() => Array.from({ length: result.value.totalPages }, (_, index) => index + 1));
		const gameOptions = new Map(classifiedGames.map((game) => [game.id, game]));
		const filterGames = computed(() => draft.value.gameId ? classifiedGames.filter((game) => game.id === draft.value.gameId) : classifiedGames);
		const ranks = computed(() => [...new Set(filterGames.value.flatMap((game) => [...game.ranks]))]);
		const regions = computed(() => [...new Set(filterGames.value.flatMap((game) => [...game.regions]))]);
		const catalogGames = ref([]);
		const unavailableLogos = ref(/* @__PURE__ */ new Set());
		const gameLogos = computed(() => new Map(classifiedGames.map((game) => [game.id, classifiedSampleLogo(catalogGames.value, game.id)])));
		function listingLogo(id) {
			const logo = gameLogos.value.get(id);
			return logo && !unavailableLogos.value.has(logo.url) ? logo : void 0;
		}
		function rejectLogo(url) {
			unavailableLogos.value.add(url);
		}
		const gameCategories = computed(() => classifiedGames.map((game) => ({
			...game,
			logo: listingLogo(game.id)
		})));
		const detailLogo = computed(() => detail.value && listingLogo(detail.value.gameId));
		const statusText = ref("");
		const rangeError = ref(false);
		const dialog = ref();
		const modal = ref("safety");
		const message = ref("");
		const sortOptions = computed(() => [
			{
				id: "latest",
				label: labels.value.latest
			},
			{
				id: "price-asc",
				label: labels.value.priceUp
			},
			{
				id: "price-desc",
				label: labels.value.priceDown
			},
			{
				id: "skins",
				label: labels.value.skins
			}
		]);
		const ranges = [
			[{
				key: "minPrice",
				name: "MinimumPrice"
			}, {
				key: "maxPrice",
				name: "MaximumPrice"
			}],
			[{
				key: "minLevel",
				name: "MinimumLevel"
			}, {
				key: "maxLevel",
				name: "MaximumLevel"
			}],
			[{
				key: "minSkinCount",
				name: "MinimumSkins"
			}, {
				key: "maxSkinCount",
				name: "MaximumSkins"
			}]
		];
		const showCurrencyOrder = computed(() => !filters.value.currency && filters.value.sort.startsWith("price-"));
		onMounted(() => {
			try {
				const saved = JSON.parse(sessionStorage.getItem(historyKey) ?? "[]");
				if (Array.isArray(saved)) favorites.value = classifiedListings.filter((item) => saved.includes(item.id)).map((item) => item.id);
			} catch {}
			api("market/catalog").then(({ games }) => {
				catalogGames.value = Array.isArray(games) ? games : [];
			}).catch(() => {});
		});
		watch([selectedId, detailRequested], async ([, showingDetail]) => {
			statusText.value = "";
			dialog.value?.close();
			if (!showingDetail) return;
			await nextTick();
			const heading = document.getElementById(headingId);
			heading?.focus({ preventScroll: true });
			heading?.scrollIntoView({ block: "start" });
		});
		watch(savedOnly, () => {
			filters.value = {
				...filters.value,
				page: 1
			};
		});
		watch(() => draft.value.gameId, () => {
			if (!ranks.value.includes(draft.value.rank)) draft.value.rank = "";
			if (!regions.value.includes(draft.value.region)) draft.value.region = "";
		});
		function marketLink(page, id) {
			const query = id ? { listing: id } : {};
			if (props.previewPage) return {
				path: "/preview/accounts/" + page,
				query
			};
			if (page === "favorites") query.tab = "saved";
			return {
				path: "/game-accounts",
				query
			};
		}
		function price(item) {
			return formatGameAccountPrice(item.priceMinor, item.currency, locale.value);
		}
		function applyFilters() {
			rangeError.value = ranges.some(([min, max]) => draft.value[min.key] !== "" && draft.value[max.key] !== "" && Number(draft.value[min.key]) > Number(draft.value[max.key]));
			if (rangeError.value) return;
			filters.value = {
				...draft.value,
				page: 1
			};
			dialog.value?.close();
		}
		function resetFilters() {
			draft.value = { ...defaultClassifiedFilters };
			filters.value = { ...defaultClassifiedFilters };
			rangeError.value = false;
		}
		function toggleFavorite(id) {
			favorites.value = favorites.value.includes(id) ? favorites.value.filter((item) => item !== id) : [...favorites.value, id];
			try {
				sessionStorage.setItem(historyKey, JSON.stringify(favorites.value));
			} catch {}
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<!--[-->`);
			_push(ssrRenderComponent(unref(DefineFilters), null, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<form class="class-filter-form"${_scopeId}><label class="class-filter-search"${_scopeId}><span${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountSearch"))}</span><input${ssrRenderAttr("value", draft.value.query)} type="search"${ssrRenderAttr("placeholder", unref(t)("common.gameAccountSearch"))} maxlength="120"${_scopeId}></label><label${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountGameFilter"))} <select${_scopeId}><option value=""${ssrIncludeBooleanAttr(Array.isArray(draft.value.gameId) ? ssrLooseContain(draft.value.gameId, "") : ssrLooseEqual(draft.value.gameId, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(unref(classifiedGames), (game) => {
							_push(`<option${ssrRenderAttr("value", game.id)}${ssrIncludeBooleanAttr(Array.isArray(draft.value.gameId) ? ssrLooseContain(draft.value.gameId, game.id) : ssrLooseEqual(draft.value.gameId, game.id)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(game.name)}</option>`);
						});
						_push(`<!--]--></select></label><div class="class-filter-pair"${_scopeId}><label${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))} <select${ssrIncludeBooleanAttr(!ranks.value.length) ? " disabled" : ""}${_scopeId}><option value=""${ssrIncludeBooleanAttr(Array.isArray(draft.value.rank) ? ssrLooseContain(draft.value.rank, "") : ssrLooseEqual(draft.value.rank, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(ranks.value, (rank) => {
							_push(`<option${ssrRenderAttr("value", rank)}${ssrIncludeBooleanAttr(Array.isArray(draft.value.rank) ? ssrLooseContain(draft.value.rank, rank) : ssrLooseEqual(draft.value.rank, rank)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(rank)}</option>`);
						});
						_push(`<!--]--></select></label><label${_scopeId}>${ssrInterpolate(unref(t)("ui.region"))} <select${_scopeId}><option value=""${ssrIncludeBooleanAttr(Array.isArray(draft.value.region) ? ssrLooseContain(draft.value.region, "") : ssrLooseEqual(draft.value.region, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(regions.value, (region) => {
							_push(`<option${ssrRenderAttr("value", region)}${ssrIncludeBooleanAttr(Array.isArray(draft.value.region) ? ssrLooseContain(draft.value.region, region) : ssrLooseEqual(draft.value.region, region)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(region)}</option>`);
						});
						_push(`<!--]--></select></label></div><label${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccountCurrency"))} <select${_scopeId}><option value=""${ssrIncludeBooleanAttr(Array.isArray(draft.value.currency) ? ssrLooseContain(draft.value.currency, "") : ssrLooseEqual(draft.value.currency, "")) ? " selected" : ""}${_scopeId}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(unref(classifiedCurrencies), (currency) => {
							_push(`<option${ssrIncludeBooleanAttr(Array.isArray(draft.value.currency) ? ssrLooseContain(draft.value.currency, null) : ssrLooseEqual(draft.value.currency, null)) ? " selected" : ""}${_scopeId}>${ssrInterpolate(currency)}</option>`);
						});
						_push(`<!--]--></select></label><!--[-->`);
						ssrRenderList(ranges, (range) => {
							_push(`<div class="class-filter-pair"${_scopeId}><!--[-->`);
							ssrRenderList(range, (bound) => {
								_push(`<label${_scopeId}>${ssrInterpolate(unref(t)("common.gameAccount" + bound.name))} <input${ssrRenderAttr("value", draft.value[bound.key])} type="number" min="0"${ssrRenderAttr("step", bound.key.endsWith("Price") ? ".01" : "1")}${ssrRenderAttr("inputmode", bound.key.endsWith("Price") ? "decimal" : "numeric")}${_scopeId}></label>`);
							});
							_push(`<!--]--></div>`);
						});
						_push(`<!--]-->`);
						if (rangeError.value) _push(`<p class="class-filter-error" role="alert"${_scopeId}>${ssrInterpolate(labels.value.invalidRange)}</p>`);
						else _push(`<!---->`);
						_push(`<div class="class-filter-actions"${_scopeId}><button type="submit" class="class-btn class-btn--primary"${_scopeId}>`);
						_push(ssrRenderComponent(unref(Search), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("common.gameAccountApplyFilters"))}</button><button type="button" class="class-btn"${_scopeId}>`);
						_push(ssrRenderComponent(unref(RotateCcw), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("common.gameAccountResetFilters"))}</button></div></form>`);
					} else return [createVNode("form", {
						class: "class-filter-form",
						onSubmit: withModifiers(applyFilters, ["prevent"])
					}, [
						createVNode("label", { class: "class-filter-search" }, [createVNode("span", null, toDisplayString(unref(t)("common.gameAccountSearch")), 1), withDirectives(createVNode("input", {
							"onUpdate:modelValue": ($event) => draft.value.query = $event,
							type: "search",
							placeholder: unref(t)("common.gameAccountSearch"),
							maxlength: "120"
						}, null, 8, ["onUpdate:modelValue", "placeholder"]), [[vModelText, draft.value.query]])]),
						createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("common.gameAccountGameFilter")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => draft.value.gameId = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(unref(classifiedGames), (game) => {
							return openBlock(), createBlock("option", {
								key: game.id,
								value: game.id
							}, toDisplayString(game.name), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, draft.value.gameId]])]),
						createVNode("div", { class: "class-filter-pair" }, [createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("common.gameAccountRankFilter")) + " ", 1), withDirectives(createVNode("select", {
							"onUpdate:modelValue": ($event) => draft.value.rank = $event,
							disabled: !ranks.value.length
						}, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(ranks.value, (rank) => {
							return openBlock(), createBlock("option", {
								key: rank,
								value: rank
							}, toDisplayString(rank), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue", "disabled"]), [[vModelSelect, draft.value.rank]])]), createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("ui.region")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => draft.value.region = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(regions.value, (region) => {
							return openBlock(), createBlock("option", {
								key: region,
								value: region
							}, toDisplayString(region), 9, ["value"]);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, draft.value.region]])])]),
						createVNode("label", null, [createTextVNode(toDisplayString(unref(t)("common.gameAccountCurrency")) + " ", 1), withDirectives(createVNode("select", { "onUpdate:modelValue": ($event) => draft.value.currency = $event }, [createVNode("option", { value: "" }, toDisplayString(unref(t)("common.all")), 1), (openBlock(true), createBlock(Fragment, null, renderList(unref(classifiedCurrencies), (currency) => {
							return openBlock(), createBlock("option", { key: currency }, toDisplayString(currency), 1);
						}), 128))], 8, ["onUpdate:modelValue"]), [[vModelSelect, draft.value.currency]])]),
						(openBlock(), createBlock(Fragment, null, renderList(ranges, (range) => {
							return createVNode("div", {
								key: range[0].key,
								class: "class-filter-pair"
							}, [(openBlock(true), createBlock(Fragment, null, renderList(range, (bound) => {
								return openBlock(), createBlock("label", { key: bound.key }, [createTextVNode(toDisplayString(unref(t)("common.gameAccount" + bound.name)) + " ", 1), createVNode("input", {
									value: draft.value[bound.key],
									type: "number",
									min: "0",
									step: bound.key.endsWith("Price") ? ".01" : "1",
									inputmode: bound.key.endsWith("Price") ? "decimal" : "numeric",
									onInput: ($event) => draft.value[bound.key] = $event.target.value
								}, null, 40, [
									"value",
									"step",
									"inputmode",
									"onInput"
								])]);
							}), 128))]);
						}), 64)),
						rangeError.value ? (openBlock(), createBlock("p", {
							key: 0,
							class: "class-filter-error",
							role: "alert"
						}, toDisplayString(labels.value.invalidRange), 1)) : createCommentVNode("", true),
						createVNode("div", { class: "class-filter-actions" }, [createVNode("button", {
							type: "submit",
							class: "class-btn class-btn--primary"
						}, [createVNode(unref(Search), {
							size: 16,
							"aria-hidden": "true"
						}), createTextVNode(toDisplayString(unref(t)("common.gameAccountApplyFilters")), 1)]), createVNode("button", {
							type: "button",
							class: "class-btn",
							onClick: resetFilters
						}, [createVNode(unref(RotateCcw), {
							size: 16,
							"aria-hidden": "true"
						}), createTextVNode(toDisplayString(unref(t)("common.gameAccountResetFilters")), 1)])])
					], 32)];
				}),
				_: 1
			}, _parent));
			_push(ssrRenderComponent(unref(DefineCard), null, {
				default: withCtx(({ item, logo }, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<article class="class-card"${ssrRenderAttr("data-listing", item.id)}${ssrRenderAttr("data-game", item.gameId)}${_scopeId}><div class="class-card-head"${_scopeId}><span class="class-card-label"${_scopeId}>${ssrInterpolate(localizedSample.value)}`);
						if (logo) _push(`<!--[--> · ${ssrInterpolate(unref(t)("realContent.roles.logo"))}<!--]-->`);
						else _push(`<!---->`);
						_push(`</span><button type="button" class="class-favorite"${ssrRenderAttr("aria-label", unref(t)("customer.wishlist") + " · " + item.title)}${ssrRenderAttr("aria-pressed", favorites.value.includes(item.id))}${_scopeId}>`);
						_push(ssrRenderComponent(unref(Heart), {
							size: 17,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`</button></div>`);
						_push(ssrRenderComponent(OfficialGameLogo_default, {
							class: "class-card-image",
							logo,
							name: unref(gameOptions).get(item.gameId)?.name ?? item.gameId,
							onUnavailable: rejectLogo
						}, null, _parent, _scopeId));
						_push(`<div class="class-card-body"${_scopeId}><h3 lang="th"${_scopeId}>${ssrInterpolate(item.title)}</h3><p class="class-card-game"${_scopeId}>`);
						_push(ssrRenderComponent(unref(Gamepad2), {
							size: 13,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`<bdi${_scopeId}>${ssrInterpolate(unref(gameOptions).get(item.gameId)?.name)}</bdi></p><ul class="class-card-meta"${_scopeId}>`);
						if (item.rank) {
							_push(`<li${_scopeId}>`);
							_push(ssrRenderComponent(unref(Trophy), {
								size: 12,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))} <bdi${_scopeId}>${ssrInterpolate(item.rank)}</bdi></li>`);
						} else _push(`<!---->`);
						_push(`<li${_scopeId}>`);
						_push(ssrRenderComponent(unref(Star), {
							size: 12,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("common.gameAccountLevel"))} ${ssrInterpolate(number.value.format(item.level))}</li><li${_scopeId}>`);
						_push(ssrRenderComponent(unref(Shirt), {
							size: 12,
							"aria-hidden": "true"
						}, null, _parent, _scopeId));
						_push(`${ssrInterpolate(unref(t)("common.gameAccountSkinCount"))} ${ssrInterpolate(number.value.format(item.skinCount))}</li><li${_scopeId}><bdi${_scopeId}>${ssrInterpolate(item.region)}</bdi></li></ul><div class="class-card-footer"${_scopeId}><strong class="class-card-price"${_scopeId}><bdi${_scopeId}>${ssrInterpolate(price(item))}</bdi></strong>`);
						_push(ssrRenderComponent(LocaleLink_default, {
							class: "class-btn",
							to: marketLink("details", item.id),
							"aria-label": unref(t)("common.details") + " · " + item.title
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(t)("common.details"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(unref(t)("common.details")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})];
							}),
							_: 2
						}, _parent, _scopeId));
						_push(`</div></div></article>`);
					} else return [createVNode("article", {
						class: "class-card",
						"data-listing": item.id,
						"data-game": item.gameId
					}, [
						createVNode("div", { class: "class-card-head" }, [createVNode("span", { class: "class-card-label" }, [createTextVNode(toDisplayString(localizedSample.value), 1), logo ? (openBlock(), createBlock(Fragment, { key: 0 }, [createTextVNode(" · " + toDisplayString(unref(t)("realContent.roles.logo")), 1)], 64)) : createCommentVNode("", true)]), createVNode("button", {
							type: "button",
							class: "class-favorite",
							"aria-label": unref(t)("customer.wishlist") + " · " + item.title,
							"aria-pressed": favorites.value.includes(item.id),
							onClick: ($event) => toggleFavorite(item.id)
						}, [createVNode(unref(Heart), {
							size: 17,
							"aria-hidden": "true"
						})], 8, [
							"aria-label",
							"aria-pressed",
							"onClick"
						])]),
						createVNode(OfficialGameLogo_default, {
							class: "class-card-image",
							logo,
							name: unref(gameOptions).get(item.gameId)?.name ?? item.gameId,
							onUnavailable: rejectLogo
						}, null, 8, ["logo", "name"]),
						createVNode("div", { class: "class-card-body" }, [
							createVNode("h3", { lang: "th" }, toDisplayString(item.title), 1),
							createVNode("p", { class: "class-card-game" }, [createVNode(unref(Gamepad2), {
								size: 13,
								"aria-hidden": "true"
							}), createVNode("bdi", null, toDisplayString(unref(gameOptions).get(item.gameId)?.name), 1)]),
							createVNode("ul", { class: "class-card-meta" }, [
								item.rank ? (openBlock(), createBlock("li", { key: 0 }, [
									createVNode(unref(Trophy), {
										size: 12,
										"aria-hidden": "true"
									}),
									createTextVNode(toDisplayString(unref(t)("common.gameAccountRankFilter")) + " ", 1),
									createVNode("bdi", null, toDisplayString(item.rank), 1)
								])) : createCommentVNode("", true),
								createVNode("li", null, [createVNode(unref(Star), {
									size: 12,
									"aria-hidden": "true"
								}), createTextVNode(toDisplayString(unref(t)("common.gameAccountLevel")) + " " + toDisplayString(number.value.format(item.level)), 1)]),
								createVNode("li", null, [createVNode(unref(Shirt), {
									size: 12,
									"aria-hidden": "true"
								}), createTextVNode(toDisplayString(unref(t)("common.gameAccountSkinCount")) + " " + toDisplayString(number.value.format(item.skinCount)), 1)]),
								createVNode("li", null, [createVNode("bdi", null, toDisplayString(item.region), 1)])
							]),
							createVNode("div", { class: "class-card-footer" }, [createVNode("strong", { class: "class-card-price" }, [createVNode("bdi", null, toDisplayString(price(item)), 1)]), createVNode(LocaleLink_default, {
								class: "class-btn",
								to: marketLink("details", item.id),
								"aria-label": unref(t)("common.details") + " · " + item.title
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(unref(t)("common.details")) + " ", 1), createVNode(unref(ArrowRight), {
									size: 15,
									"aria-hidden": "true"
								})]),
								_: 1
							}, 8, ["to", "aria-label"])])
						])
					], 8, ["data-listing", "data-game"])];
				}),
				_: 1
			}, _parent));
			_push(`<section class="class-market"${ssrRenderAttr("aria-labelledby", unref(headingId))}>`);
			if (!detailRequested.value) {
				_push(`<!--[--><header class="class-hero class-hero--art"><img class="class-hero-art"${ssrRenderAttr("src", unref(m03_hero_default))} alt="" width="2172" height="724" decoding="async" fetchpriority="high"><div class="class-hero-copy"><span class="class-hero-brand">`);
				_push(ssrRenderComponent(unref(Gamepad2), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(brandName)}</span><h1${ssrRenderAttr("id", unref(headingId))}>${ssrInterpolate(unref(t)("common.gameAccountsTitle"))}</h1><p>${ssrInterpolate(labels.value.intro)}</p><div class="class-hero-actions"><button type="button" class="class-btn class-btn--primary">`);
				_push(ssrRenderComponent(unref(Search), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(t)("common.gameAccountSearch"))}</button><button type="button" class="class-btn">`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(labels.value.safety)}</button></div></div></header><section class="class-games"${ssrRenderAttr("aria-label", labels.value.gameRail)}><h2 class="class-section-heading">`);
				_push(ssrRenderComponent(unref(Gamepad2), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(labels.value.gameRail)}</h2><div class="class-game-rail"><button type="button" data-game="all" class="class-game-card"${ssrRenderAttr("aria-pressed", !filters.value.gameId)}><span class="class-game-thumb class-game-thumb--all" aria-hidden="true">${ssrInterpolate(number.value.format(unref(classifiedGames).length))}</span><strong class="class-game-name">${ssrInterpolate(unref(t)("common.all"))}</strong></button><!--[-->`);
				ssrRenderList(gameCategories.value, (game) => {
					_push(`<button type="button"${ssrRenderAttr("data-game", game.id)} class="class-game-card"${ssrRenderAttr("aria-pressed", filters.value.gameId === game.id)}>`);
					_push(ssrRenderComponent(OfficialGameLogo_default, {
						class: "class-game-thumb",
						logo: game.logo,
						name: game.name,
						decorative: "",
						onUnavailable: rejectLogo
					}, null, _parent));
					_push(`<strong class="class-game-name"><bdi>${ssrInterpolate(game.name)}</bdi></strong></button>`);
				});
				_push(`<!--]--></div></section><div class="class-workspace"><aside class="class-filter-panel"${ssrRenderAttr("aria-label", unref(t)("socialCatalog.003"))}>`);
				_push(ssrRenderComponent(unref(FilterFields), null, null, _parent));
				_push(`</aside><section${ssrRenderAttr("id", unref(resultsId))} class="class-results" tabindex="-1"><p class="class-notice">`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 22,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(labels.value.sampleNotice)}</p><div class="class-results-head"><div><h2 class="class-section-heading">`);
				_push(ssrRenderComponent(unref(Flame), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(savedOnly.value ? unref(t)("customer.wishlist") : filters.value.sort === "latest" ? labels.value.featured : labels.value.listings)}</h2><p aria-live="polite">${ssrInterpolate(number.value.format(result.value.total))} ${ssrInterpolate(labels.value.listings)}</p></div><div class="class-results-tools"><button type="button" class="class-btn class-mobile-filters">`);
				_push(ssrRenderComponent(unref(SlidersHorizontal), {
					size: 16,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(t)("socialCatalog.003"))}</button>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "class-btn",
					to: marketLink(savedOnly.value ? "listings" : "favorites")
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(Heart), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`${ssrInterpolate(savedOnly.value ? unref(t)("common.all") : unref(t)("customer.wishlist"))}`);
						} else return [createVNode(unref(Heart), {
							size: 16,
							"aria-hidden": "true"
						}), createTextVNode(toDisplayString(savedOnly.value ? unref(t)("common.all") : unref(t)("customer.wishlist")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<label class="class-sort"><span>${ssrInterpolate(labels.value.sort)}</span><select${ssrRenderAttr("value", filters.value.sort)}><!--[-->`);
				ssrRenderList(sortOptions.value, (option) => {
					_push(`<option${ssrRenderAttr("value", option.id)}>${ssrInterpolate(option.label)}</option>`);
				});
				_push(`<!--]--></select></label></div></div>`);
				if (showCurrencyOrder.value) _push(`<p class="class-currency-order">${ssrInterpolate(unref(t)("common.gameAccountCurrency"))} · THB → USD → EUR</p>`);
				else _push(`<!---->`);
				if (result.value.items.length) {
					_push(`<div class="class-listings"><!--[-->`);
					ssrRenderList(result.value.items, (item) => {
						_push(ssrRenderComponent(unref(ListingCard), {
							key: item.id,
							item,
							logo: listingLogo(item.gameId)
						}, null, _parent));
					});
					_push(`<!--]--></div>`);
				} else {
					_push(`<div class="class-empty">`);
					_push(ssrRenderComponent(unref(Search), {
						size: 26,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<p>${ssrInterpolate(unref(t)("common.gameAccountsUnavailable"))}</p><button type="button" class="class-btn">${ssrInterpolate(unref(t)("common.gameAccountResetFilters"))}</button></div>`);
				}
				if (result.value.totalPages > 1) {
					_push(`<nav class="class-pagination"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPagination"))}><button type="button" class="class-btn"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountPreviousPage"))}${ssrIncludeBooleanAttr(result.value.page === 1) ? " disabled" : ""}>`);
					_push(ssrRenderComponent(unref(ChevronLeft), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button><!--[-->`);
					ssrRenderList(currentPageNumbers.value, (page) => {
						_push(`<button type="button" class="class-btn"${ssrRenderAttr("aria-current", page === result.value.page ? "page" : void 0)}>${ssrInterpolate(number.value.format(page))}</button>`);
					});
					_push(`<!--]--><button type="button" class="class-btn"${ssrRenderAttr("aria-label", unref(t)("common.gameAccountNextPage"))}${ssrIncludeBooleanAttr(result.value.page === result.value.totalPages) ? " disabled" : ""}>`);
					_push(ssrRenderComponent(unref(ChevronRight), {
						size: 17,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`</button></nav>`);
				} else _push(`<!---->`);
				if (!__props.previewPage) _push(ssrRenderComponent(LocaleLink_default, {
					class: "class-published",
					to: {
						path: "/game-accounts",
						query: { view: "published" }
					}
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`${ssrInterpolate(labels.value.published)} `);
							_push(ssrRenderComponent(unref(ArrowRight), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
						} else return [createTextVNode(toDisplayString(labels.value.published) + " ", 1), createVNode(unref(ArrowRight), {
							size: 15,
							"aria-hidden": "true"
						})];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</section></div><!--]-->`);
			} else if (detail.value) {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "class-btn class-back",
					to: marketLink("listings")
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(ArrowLeft), {
								size: 16,
								"aria-hidden": "true"
							}, null, _parent, _scopeId));
							_push(`${ssrInterpolate(unref(t)("common.gameAccountsTitle"))}`);
						} else return [createVNode(unref(ArrowLeft), {
							size: 16,
							"aria-hidden": "true"
						}), createTextVNode(toDisplayString(unref(t)("common.gameAccountsTitle")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`<header class="class-detail-header"><p><bdi>${ssrInterpolate(unref(gameOptions).get(detail.value.gameId)?.name)}</bdi> · ${ssrInterpolate(localizedSample.value)}</p><h1${ssrRenderAttr("id", unref(headingId))} tabindex="-1" lang="th">${ssrInterpolate(detail.value.title)}</h1><p><time${ssrRenderAttr("datetime", detail.value.listedAt)}>${ssrInterpolate(date.value.format(new Date(detail.value.listedAt)))}</time> · ${ssrInterpolate(labels.value[detail.value.status])}</p></header><div class="class-detail-layout"><div class="class-detail-main"><section class="class-gallery"${ssrRenderAttr("aria-label", labels.value.gallery)}>`);
				if (detailLogo.value) {
					_push(`<button type="button" class="class-gallery-stage"${ssrRenderAttr("aria-label", labels.value.gallery)}>`);
					_push(ssrRenderComponent(OfficialGameLogo_default, {
						logo: detailLogo.value,
						name: unref(gameOptions).get(detail.value.gameId)?.name ?? detail.value.gameId,
						onUnavailable: rejectLogo
					}, null, _parent));
					_push(`<span>`);
					_push(ssrRenderComponent(unref(ZoomIn), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`${ssrInterpolate(labels.value.gallery)}</span></button>`);
				} else _push(ssrRenderComponent(OfficialGameLogo_default, { name: unref(gameOptions).get(detail.value.gameId)?.name ?? detail.value.gameId }, null, _parent));
				if (detailLogo.value?.owner_name) _push(`<small class="class-gallery-credit">${ssrInterpolate(unref(t)("realContent.roles.logo"))} · ${ssrInterpolate(detailLogo.value.owner_name)}</small>`);
				else _push(`<!---->`);
				_push(`</section><section class="class-detail-info"><h2>${ssrInterpolate(labels.value.listingInfo)}</h2><dl class="class-detail-facts">`);
				if (detail.value.rank) _push(`<div><dt>${ssrInterpolate(unref(t)("common.gameAccountRankFilter"))}</dt><dd><bdi>${ssrInterpolate(detail.value.rank)}</bdi></dd></div>`);
				else _push(`<!---->`);
				_push(`<div><dt>${ssrInterpolate(unref(t)("common.gameAccountLevel"))}</dt><dd>${ssrInterpolate(number.value.format(detail.value.level))}</dd></div><div><dt>${ssrInterpolate(unref(t)("ui.region"))}</dt><dd><bdi>${ssrInterpolate(detail.value.region)}</bdi></dd></div><div><dt>${ssrInterpolate(unref(t)("common.gameAccountSkinCount"))}</dt><dd>${ssrInterpolate(number.value.format(detail.value.skinCount))}</dd></div>`);
				if (detail.value.characterCount !== null) _push(`<div><dt>${ssrInterpolate(labels.value.characters)}</dt><dd>${ssrInterpolate(number.value.format(detail.value.characterCount))}</dd></div>`);
				else _push(`<!---->`);
				_push(`</dl><p lang="th">${ssrInterpolate(detail.value.description)}</p><ul lang="th"><!--[-->`);
				ssrRenderList(detail.value.items, (item) => {
					_push(`<li>${ssrInterpolate(item)}</li>`);
				});
				_push(`<!--]--></ul></section></div><aside class="class-detail-aside"><p>${ssrInterpolate(localizedSample.value)}</p><strong class="class-card-price"><bdi>${ssrInterpolate(price(detail.value))}</bdi></strong><p><bdi>${ssrInterpolate(detail.value.seller)}</bdi> · ${ssrInterpolate(labels.value[detail.value.status])}</p><button type="button" class="class-btn class-btn--primary class-contact">`);
				_push(ssrRenderComponent(unref(ArrowRight), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(t)("common.gameAccountContactSeller"))} · ${ssrInterpolate(localizedSample.value)}</button><button type="button" class="class-btn class-detail-favorite"${ssrRenderAttr("aria-pressed", favorites.value.includes(detail.value.id))}>`);
				_push(ssrRenderComponent(unref(Heart), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(unref(t)("customer.wishlist"))}</button><button type="button" class="class-btn class-report"${ssrIncludeBooleanAttr(reported.value.includes(detail.value.id)) ? " disabled" : ""}>`);
				_push(ssrRenderComponent(unref(Flag), {
					size: 17,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`${ssrInterpolate(labels.value.report)}</button>`);
				if (statusText.value) _push(`<p role="status">${ssrInterpolate(statusText.value)}</p>`);
				else _push(`<!---->`);
				_push(`<div class="class-notice">`);
				_push(ssrRenderComponent(unref(ShieldCheck), {
					size: 21,
					"aria-hidden": "true"
				}, null, _parent));
				_push(`<div><strong>${ssrInterpolate(labels.value.safety)}</strong><p>${ssrInterpolate(labels.value.contactRule)}</p></div></div></aside></div>`);
				if (related.value.length) {
					_push(`<section class="class-related"><h2 class="class-section-heading">`);
					_push(ssrRenderComponent(unref(Sparkles), {
						size: 20,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`${ssrInterpolate(labels.value.related)}</h2><div class="class-listings"><!--[-->`);
					ssrRenderList(related.value, (item) => {
						_push(ssrRenderComponent(unref(ListingCard), {
							key: item.id,
							item,
							logo: listingLogo(item.gameId)
						}, null, _parent));
					});
					_push(`<!--]--></div></section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			} else {
				_push(`<section class="class-empty"><h1${ssrRenderAttr("id", unref(headingId))}>${ssrInterpolate(unref(t)("common.gameAccountsTitle"))}</h1><p>${ssrInterpolate(unref(t)("common.gameAccountsUnavailable"))}</p>`);
				_push(ssrRenderComponent(LocaleLink_default, {
					class: "class-btn",
					to: marketLink("listings")
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`${ssrInterpolate(unref(t)("common.backHome"))}`);
						else return [createTextVNode(toDisplayString(unref(t)("common.backHome")), 1)];
					}),
					_: 1
				}, _parent));
				_push(`</section>`);
			}
			_push(`<dialog class="${ssrRenderClass([{ "class-filter-dialog": modal.value === "filters" }, "class-modal"])}"${ssrRenderAttr("aria-labelledby", unref(dialogTitleId))}><div class="class-modal-body"><div class="class-modal-head"><h2${ssrRenderAttr("id", unref(dialogTitleId))}>${ssrInterpolate(modal.value === "filters" ? unref(t)("socialCatalog.003") : modal.value === "gallery" ? labels.value.gallery : modal.value === "contact" ? unref(t)("common.gameAccountContactSeller") : modal.value === "report" ? labels.value.report : labels.value.safety)}</h2><button type="button" class="class-btn"${ssrRenderAttr("aria-label", unref(t)("common.close"))}>`);
			_push(ssrRenderComponent(unref(X), {
				size: 20,
				"aria-hidden": "true"
			}, null, _parent));
			_push(`</button></div>`);
			if (modal.value === "filters") _push(ssrRenderComponent(unref(FilterFields), null, null, _parent));
			else if (modal.value === "gallery" && detail.value) {
				_push(`<!--[-->`);
				_push(ssrRenderComponent(OfficialGameLogo_default, {
					class: "class-dialog-logo",
					logo: detailLogo.value,
					name: unref(gameOptions).get(detail.value.gameId)?.name ?? detail.value.gameId,
					onUnavailable: rejectLogo
				}, null, _parent));
				if (detailLogo.value?.owner_name) _push(`<small class="class-gallery-credit">${ssrInterpolate(detailLogo.value.owner_name)}</small>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else if (modal.value === "contact" || modal.value === "report") {
				_push(`<form class="class-modal-form"><p>${ssrInterpolate(labels.value.sampleNotice)}</p>`);
				if (modal.value === "contact") _push(`<p><bdi>${ssrInterpolate(detail.value?.seller)}</bdi> · ${ssrInterpolate(labels.value.contactRule)}</p>`);
				else _push(`<!---->`);
				_push(`<label>${ssrInterpolate(unref(t)("common.details"))}<textarea required maxlength="300" rows="4">${ssrInterpolate(message.value)}</textarea></label><button type="submit" class="class-btn class-btn--primary"${ssrIncludeBooleanAttr(!message.value.trim()) ? " disabled" : ""}>${ssrInterpolate(unref(t)("ui.send"))} · ${ssrInterpolate(localizedSample.value)}</button></form>`);
			} else _push(`<p>${ssrInterpolate(labels.value.contactRule)}</p>`);
			_push(`</div></dialog></section><!--]-->`);
		};
	}
});
// src/components/GameAccountClassifieds.vue
var GameAccountClassifieds_exports = /* @__PURE__ */ __exportAll({ default: () => GameAccountClassifieds_default });
var _sfc_setup = GameAccountClassifieds_vue_vue_type_script_setup_true_lang_default.setup;
GameAccountClassifieds_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/GameAccountClassifieds.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var GameAccountClassifieds_default = GameAccountClassifieds_vue_vue_type_script_setup_true_lang_default;
export { formatGameAccountPrice as a, validateGameAccountImageUrl as c, classifiedGameIdByCode as d, classifiedSampleLogo as f, buildGameAccountListingsQuery as i, validateSellerContactUrl as l, GameAccountClassifieds_exports as n, normalizeAvailableCurrencies as o, gameClassifiedsCopy as p, LatestRequestGate as r, snapshotGameAccountFilters as s, GameAccountClassifieds_default as t, classifiedCatalogLogo as u };
