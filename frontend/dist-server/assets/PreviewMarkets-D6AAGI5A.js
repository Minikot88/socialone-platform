import { computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, openBlock, ref, resolveDynamicComponent, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderVNode } from "vue/server-renderer";
import { useRoute, useRouter } from "vue-router";
import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, Clock3, Compass, ExternalLink, Flag, Gamepad2, Headphones, Heart, Keyboard, Layers, ListFilter, MessageCircle, Mouse, Search, ShieldCheck, ShoppingBag, Sparkles, Star, XCircle, ZoomIn } from "lucide-vue-next";
import { $ as localizedPath, G as _plugin_vue_export_helper_default, H as syncedPackagesLabel, K as LocaleLink_default, L as resolveGameArt, U as unavailableLabel, Z as localeCode, at as useI18n, x as useDuplicateGameNames } from "../entry-server.js";
import { t as GameCatalogGrid_default } from "./GameCatalogGrid-Bvalrtnj.js";
import { t as PreviewGameDetail_default } from "./PreviewGameDetail-WuRJ7DoO.js";
import { t as usePreviewPortalCopy } from "./preview-portal-copy-CdsHWAf-.js";
import { n as getPreviewArtwork, t as usePreviewMarketSamples } from "./preview-market-sample-copy-fhJdsbLQ.js";
import { t as usePreviewCopy } from "./preview-i18n-Dikk0vl8.js";
import { t as usePreviewModuleCopy } from "./preview-module-copy-CuQk0m10.js";
import { n as marketSections, r as previewMarketItems } from "./PreviewExperience-CFKi9bBW.js";
// src/preview/preview-affiliate-data.ts
var previewListings = [
	{
		id: "account-sample-1",
		game: "Jade Valley",
		rank: "Gold",
		level: 48,
		skins: 9,
		seller: "Jade-Scout",
		updated: "2026-12-14T09:00:00+07:00"
	},
	{
		id: "account-sample-2",
		game: "Forest Arena",
		rank: "Diamond",
		level: 61,
		skins: 18,
		seller: "Arena-Guide",
		updated: "2026-12-12T13:00:00+07:00"
	},
	{
		id: "account-sample-3",
		game: "Moonlit Manor",
		rank: "Silver",
		level: 32,
		skins: 5,
		seller: "Manor-Map",
		updated: "2026-12-15T10:30:00+07:00"
	}
];
var previewGear = [
	{
		id: "gear-sample-1",
		brand: "Arcadia Demo",
		platform: "PC · macOS",
		rating: 4.8,
		reviewCount: 18,
		alternatePrice: 2490
	},
	{
		id: "gear-sample-2",
		brand: "Pulse Demo",
		platform: "PC",
		rating: 4.6,
		reviewCount: 23,
		alternatePrice: 1890
	},
	{
		id: "gear-sample-3",
		brand: "Arcadia Demo",
		platform: "PC · Console",
		rating: 4.7,
		reviewCount: 15,
		alternatePrice: 1590
	}
];
var previewPlans = [
	{
		id: "member-sample-1",
		provider: "Arcadia Play",
		platform: "PC",
		profiles: 1
	},
	{
		id: "member-sample-2",
		provider: "Arcadia Play",
		platform: "PC · Mobile",
		profiles: 1
	},
	{
		id: "member-sample-3",
		provider: "Arcadia Play",
		platform: "PC · Mobile",
		profiles: 4
	}
];
var keys$1 = [
	"gameTitle",
	"rank",
	"level",
	"skins",
	"seller",
	"report",
	"reported",
	"contact",
	"gallery",
	"ratings",
	"related",
	"profiles",
	"cancelRenewal"
];
var rows = {
	th: "ชื่อเกม|แรงก์|เลเวลขั้นต่ำ|จำนวนสกินขั้นต่ำ|ผู้ลงประกาศ|รายงานประกาศ|บันทึกรายงานในพรีวิวแล้ว|ช่องทางติดต่อในพรีวิว|ขยายภาพ|คะแนนรีวิว|รายการที่เกี่ยวข้อง|จำนวนโปรไฟล์|ยกเลิกก่อนรอบต่ออายุถัดไป",
	en: "Game title|Rank|Minimum level|Minimum skins|Seller|Report listing|Report saved in this preview|Preview contact|Enlarge image|Ratings|Related listings|Profiles|Cancel before the next renewal",
	"zh-hans": "游戏名称|段位|最低等级|最少皮肤数|发布者|举报信息|举报已保存在预览中|预览联系方式|放大图片|评分|相关条目|档案数量|请在下一次续订前取消",
	"zh-hant": "遊戲名稱|段位|最低等級|最少造型數|發佈者|檢舉刊登|檢舉已儲存在預覽中|預覽聯絡方式|放大圖片|評分|相關項目|個人檔案數|請在下次續訂前取消",
	ja: "ゲーム名|ランク|最低レベル|スキンの最小数|出品者|出品を報告|プレビューに報告を保存しました|連絡先の例|画像を拡大|評価|関連する出品|プロフィール数|次回の更新前に解約",
	ko: "게임 이름|랭크|최소 레벨|최소 스킨 수|등록자|게시물 신고|미리보기에 신고를 저장했습니다|미리보기 연락처|이미지 확대|평점|관련 목록|프로필 수|다음 갱신 전에 해지",
	id: "Judul game|Peringkat|Level minimum|Skin minimum|Penjual|Laporkan iklan|Laporan tersimpan di pratinjau|Kontak pratinjau|Perbesar gambar|Penilaian|Iklan terkait|Jumlah profil|Batalkan sebelum perpanjangan berikutnya",
	ms: "Nama permainan|Pangkat|Tahap minimum|Bilangan skin minimum|Pengiklan|Laporkan iklan|Laporan disimpan dalam pratonton|Hubungan pratonton|Besarkan gambar|Penilaian|Iklan berkaitan|Bilangan profil|Batalkan sebelum pembaharuan seterusnya",
	vi: "Tên trò chơi|Hạng|Cấp tối thiểu|Số trang phục tối thiểu|Người đăng|Báo cáo tin|Báo cáo đã lưu trong bản xem trước|Liên hệ mẫu|Phóng to ảnh|Điểm đánh giá|Tin liên quan|Số hồ sơ|Hủy trước kỳ gia hạn tiếp theo",
	es: "Nombre del juego|Rango|Nivel mínimo|Aspectos mínimos|Vendedor|Denunciar anuncio|Denuncia guardada en la vista previa|Contacto de muestra|Ampliar imagen|Valoraciones|Anuncios relacionados|Perfiles|Cancela antes de la próxima renovación",
	pt: "Nome do jogo|Classificação|Nível mínimo|Visuais mínimos|Anunciante|Denunciar anúncio|Denúncia salva na prévia|Contato de exemplo|Ampliar imagem|Avaliações|Anúncios relacionados|Perfis|Cancele antes da próxima renovação",
	fr: "Nom du jeu|Rang|Niveau minimum|Nombre minimum de skins|Vendeur|Signaler l’annonce|Signalement enregistré dans l’aperçu|Coordonnées de démonstration|Agrandir l’image|Évaluations|Annonces similaires|Profils|Annuler avant le prochain renouvellement",
	de: "Spieltitel|Rang|Mindeststufe|Minimale Anzahl an Skins|Anbieter|Anzeige melden|Meldung in der Vorschau gespeichert|Beispielkontakt|Bild vergrößern|Bewertungen|Ähnliche Anzeigen|Profile|Vor der nächsten Verlängerung kündigen",
	ar: "اسم اللعبة|الرتبة|الحد الأدنى للمستوى|الحد الأدنى للمظاهر|المعلن|الإبلاغ عن الإعلان|حُفظ البلاغ في المعاينة|جهة اتصال تجريبية|تكبير الصورة|التقييمات|إعلانات ذات صلة|الملفات الشخصية|ألغِ قبل التجديد التالي"
};
var featuredLabels = {
	th: "รายการแนะนำ",
	en: "Featured",
	"zh-hans": "精选",
	"zh-hant": "精選",
	ja: "おすすめ",
	ko: "추천",
	id: "Pilihan",
	ms: "Pilihan",
	vi: "Nổi bật",
	es: "Destacados",
	pt: "Destaques",
	fr: "Sélection",
	de: "Empfehlungen",
	ar: "مختارات"
};
function usePreviewAffiliateCopy() {
	const { locale } = usePreviewPortalCopy();
	return computed(() => {
		const code = localeCode(locale.value);
		const row = (rows[code] ?? rows.en).split("|");
		return {
			...Object.fromEntries(keys$1.map((key, index) => [key, row[index]])),
			featured: featuredLabels[code] ?? featuredLabels.en
		};
	});
}
// src/preview/preview-market-language.ts
var keys = [
	"saveItem",
	"saved",
	"compare",
	"added",
	"tryFilters",
	"sampleOrder",
	"sampleOutcome",
	"sampleTotal",
	"noOrders",
	"savedHint",
	"chooseTwo",
	"enquiry",
	"verifySeller",
	"previewMessage",
	"storedLocally"
];
var messages = Object.fromEntries(Object.entries({
	th: "เก็บไว้|บันทึกแล้ว|เปรียบเทียบ|เลือกเทียบแล้ว|ลองเปลี่ยนคำค้นหาหรือหมวดหมู่|สร้างรายการตัวอย่าง|ผลที่ต้องการทดลอง|ยอดรวมตัวอย่าง|ยังไม่มีรายการจำลอง|กดเก็บไว้จากหน้ารายการเพื่อกลับมาดูภายหลัง|เลือกอย่างน้อยสองรายการ|ข้อความสอบถาม|ตรวจสอบหลักฐานเจ้าของบัญชีก่อนติดต่อผู้ลงประกาศ|ดูตัวอย่างข้อความ|บันทึกข้อความไว้เฉพาะในพรีวิวนี้",
	en: "Save item|Saved|Compare|Added to comparison|Try another search or category|Create preview order|Preview outcome|Preview total|No preview orders yet|Save items from the catalog to find them here|Choose at least two items|Enquiry message|Verify the account owner before contacting the seller|Preview message|Message saved in this preview",
	"zh-hans": "收藏|已收藏|比较|已加入比较|试试其他搜索词或分类|创建预览订单|预览结果|预览总额|暂无预览订单|从目录收藏商品后可在这里查看|请选择至少两件商品|咨询留言|联系卖家前请核实账户归属|预览留言|留言已保存在本预览中",
	"zh-hant": "收藏|已收藏|比較|已加入比較|試試其他搜尋詞或分類|建立預覽訂單|預覽結果|預覽總額|尚無預覽訂單|從目錄收藏商品後可在此查看|請選擇至少兩件商品|詢問留言|聯絡賣家前請確認帳號歸屬|預覽留言|留言已儲存在此預覽中",
	ja: "保存|保存済み|比較|比較に追加済み|別の検索語やカテゴリをお試しください|プレビュー注文を作成|プレビュー結果|プレビュー合計|プレビュー注文はまだありません|カタログで保存した商品はここに表示されます|2件以上を選択してください|問い合わせメッセージ|販売者に連絡する前にアカウントの所有者を確認してください|メッセージをプレビュー|メッセージをこのプレビューに保存しました",
	ko: "저장|저장됨|비교|비교에 추가됨|다른 검색어 또는 카테고리를 선택하세요|미리보기 주문 만들기|미리보기 결과|미리보기 합계|미리보기 주문이 없습니다|카탈로그에서 저장한 항목을 여기에서 확인할 수 있습니다|항목을 두 개 이상 선택하세요|문의 메시지|판매자에게 연락하기 전에 계정 소유자를 확인하세요|메시지 미리보기|메시지가 이 미리보기에 저장되었습니다",
	id: "Simpan|Tersimpan|Bandingkan|Ditambahkan ke perbandingan|Coba pencarian atau kategori lain|Buat pesanan pratinjau|Hasil pratinjau|Total pratinjau|Belum ada pesanan pratinjau|Simpan item dari katalog untuk menemukannya di sini|Pilih minimal dua item|Pesan pertanyaan|Verifikasi pemilik akun sebelum menghubungi penjual|Pratinjau pesan|Pesan disimpan di pratinjau ini",
	ms: "Simpan|Disimpan|Bandingkan|Ditambah pada perbandingan|Cuba carian atau kategori lain|Buat pesanan pratonton|Hasil pratonton|Jumlah pratonton|Belum ada pesanan pratonton|Simpan item dari katalog untuk melihatnya di sini|Pilih sekurang-kurangnya dua item|Mesej pertanyaan|Sahkan pemilik akaun sebelum menghubungi penjual|Pratonton mesej|Mesej disimpan dalam pratonton ini",
	vi: "Lưu mục|Đã lưu|So sánh|Đã thêm vào so sánh|Thử tìm kiếm hoặc chọn danh mục khác|Tạo đơn thử nghiệm|Kết quả thử nghiệm|Tổng thử nghiệm|Chưa có đơn thử nghiệm|Lưu mục từ danh mục để xem lại tại đây|Chọn ít nhất hai mục|Tin nhắn hỏi đáp|Xác minh chủ tài khoản trước khi liên hệ người bán|Xem trước tin nhắn|Đã lưu tin nhắn trong bản xem trước này",
	es: "Guardar|Guardado|Comparar|Añadido a la comparación|Prueba otra búsqueda o categoría|Crear pedido de prueba|Resultado de la prueba|Total de prueba|Aún no hay pedidos de prueba|Guarda artículos del catálogo para encontrarlos aquí|Elige al menos dos artículos|Mensaje de consulta|Verifica quién es titular de la cuenta antes de contactar al vendedor|Previsualizar mensaje|Mensaje guardado en esta vista previa",
	pt: "Salvar item|Salvo|Comparar|Adicionado à comparação|Experimente outra pesquisa ou categoria|Criar pedido de teste|Resultado do teste|Total de teste|Ainda não há pedidos de teste|Salve itens do catálogo para encontrá-los aqui|Escolha pelo menos dois itens|Mensagem de consulta|Verifique o titular da conta antes de contatar o vendedor|Prévia da mensagem|Mensagem salva nesta prévia",
	fr: "Enregistrer|Enregistré|Comparer|Ajouté au comparatif|Essayez une autre recherche ou catégorie|Créer une commande de test|Résultat du test|Total de test|Aucune commande de test|Enregistrez des articles du catalogue pour les retrouver ici|Choisissez au moins deux articles|Message de demande|Vérifiez à qui appartient le compte avant de contacter le vendeur|Aperçu du message|Message enregistré dans cet aperçu",
	de: "Merken|Gemerkt|Vergleichen|Zum Vergleich hinzugefügt|Versuche einen anderen Suchbegriff oder eine andere Kategorie|Testbestellung erstellen|Testergebnis|Testgesamtbetrag|Noch keine Testbestellungen|Merke Artikel aus dem Katalog, um sie hier wiederzufinden|Wähle mindestens zwei Artikel aus|Anfragenachricht|Prüfe den Kontoinhaber, bevor du den Verkäufer kontaktierst|Nachricht in der Vorschau ansehen|Nachricht in dieser Vorschau gespeichert",
	ar: "حفظ العنصر|تم الحفظ|مقارنة|أُضيف إلى المقارنة|جرّب بحثًا أو فئة أخرى|إنشاء طلب تجريبي|نتيجة التجربة|الإجمالي التجريبي|لا توجد طلبات تجريبية بعد|احفظ عناصر من الكتالوج لتجدها هنا|اختر عنصرين على الأقل|رسالة الاستفسار|تحقق من مالك الحساب قبل التواصل مع البائع|معاينة الرسالة|حُفظت الرسالة في هذه المعاينة"
}).map(([locale, row]) => [locale, Object.fromEntries(row.split("|").map((value, index) => [keys[index], value]))]));
function usePreviewMarketLanguage() {
	const { locale } = useI18n({ useScope: "global" });
	return computed(() => messages[localeCode(locale.value)] || messages.en);
}
// src/preview/PreviewMarkets.vue?vue&type=script&setup=true&lang.ts
var PreviewMarkets_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewMarkets",
	__ssrInlineRender: true,
	props: {
		section: {},
		page: {},
		games: {},
		catalogState: {}
	},
	emits: ["retryCatalog"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const route = useRoute();
		const router = useRouter();
		const { copy, sectionLabel, pageLabel } = usePreviewCopy();
		const { t } = usePreviewPortalCopy();
		const { marketIntro, marketText } = usePreviewModuleCopy();
		const marketLanguage = usePreviewMarketLanguage();
		const affiliateCopy = usePreviewAffiliateCopy();
		const { localizeSample } = usePreviewMarketSamples();
		const search = ref("");
		const category = ref("ทั้งหมด");
		const priceLimit = ref("");
		const mobileFiltersOpen = ref(false);
		const selected = ref("");
		const quantity = ref(1);
		const contactMessage = ref("");
		const contactSaved = ref(false);
		const catalogView = ref("all");
		const listingTitle = ref("");
		const listingRank = ref("");
		const minLevel = ref("");
		const minSkins = ref("");
		const brand = ref("");
		const dialog = ref();
		const dialogMode = ref("gallery");
		const offerDestination = ref("");
		const reportText = ref("");
		const reported = ref([]);
		const saved = ref([]);
		const gameFavorites = ref([]);
		const gameFilter = ref("all");
		const compared = ref([]);
		const gameDetail = ref(null);
		const packages = computed(() => gameDetail.value?.packages ?? []);
		const packageId = ref(null);
		const packagesState = ref("idle");
		const detailRetry = ref(0);
		const testUid = ref("");
		const payment = ref("test-wallet");
		const outcome = ref("success");
		const sampleReceipt = ref(null);
		const money = computed(() => new Intl.NumberFormat(String(route.params.locale || "th"), {
			style: "currency",
			currency: "THB"
		}));
		const number = computed(() => new Intl.NumberFormat(String(route.params.locale || "th")));
		const ratingNumber = computed(() => new Intl.NumberFormat(String(route.params.locale || "th"), { minimumFractionDigits: 1 }));
		const date = computed(() => new Intl.DateTimeFormat(String(route.params.locale || "th"), {
			dateStyle: "medium",
			timeZone: "Asia/Bangkok"
		}));
		const sampleQuantityValid = computed(() => Number.isInteger(quantity.value) && quantity.value >= 1 && quantity.value <= 1e4);
		const market = computed(() => marketSections.find((item) => item.id === props.section) ?? marketSections[0]);
		const currentPage = computed(() => market.value.pages.find((item) => item.id === props.page) ?? market.value.pages[0]);
		const isGames = computed(() => market.value.id === "games");
		const isGameDetail = computed(() => isGames.value && ["details", "checkout"].includes(currentPage.value.id));
		const isClassified = computed(() => market.value.id === "accounts");
		const isGear = computed(() => market.value.id === "gear");
		const isMembership = computed(() => market.value.id === "memberships");
		const isAffiliate = computed(() => isGear.value || isMembership.value);
		const featuredSamples = [
			"account-sample-2",
			"gear-sample-1",
			"member-sample-2"
		];
		const marketArt = {
			games: "orbital-port",
			social: "studio",
			accounts: "jade-valley",
			gear: "keyboard",
			memberships: "membership-plus"
		};
		const marketIcons = {
			games: Gamepad2,
			social: BarChart3,
			accounts: Compass,
			gear: Headphones,
			memberships: ShoppingBag
		};
		const itemIcons = {
			"social-sample-1": CalendarDays,
			"social-sample-2": MessageCircle,
			"social-sample-3": BarChart3,
			"account-sample-1": Compass,
			"account-sample-2": ShieldCheck,
			"account-sample-3": Layers,
			"gear-sample-1": Keyboard,
			"gear-sample-2": Mouse,
			"gear-sample-3": Headphones,
			"member-sample-1": Gamepad2,
			"member-sample-2": Layers,
			"member-sample-3": Sparkles
		};
		const sampleArt = {
			"social-sample-1": "planner",
			"social-sample-2": "studio",
			"social-sample-3": "analytics",
			"account-sample-1": "jade-valley",
			"account-sample-2": "forest-arena",
			"account-sample-3": "moonlit-manor",
			"gear-sample-1": "keyboard",
			"gear-sample-2": "mouse",
			"gear-sample-3": "headphones",
			"member-sample-1": "membership-starter",
			"member-sample-2": "membership-plus",
			"member-sample-3": "membership-family"
		};
		const games = computed(() => props.games ?? []);
		const selectedGame = computed(() => games.value.find((game) => String(game.id) === selected.value));
		const featuredGames = computed(() => [
			"magic chess: go go",
			"blood strike",
			"valorant",
			"garena free fire",
			"genshin impact",
			"mobile legends: bang bang",
			"pubg mobile (global)",
			"garena rov"
		].flatMap((name) => games.value.find((game) => game.name.toLowerCase() === name) || []));
		const isDuplicateGame = useDuplicateGameNames(games);
		function artworkFor(game) {
			return resolveGameArt({
				...game,
				id: Number(game.id),
				source: game.source ?? "live"
			}).logo;
		}
		const gameFilters = computed(() => [
			{
				id: "all",
				label: copy("all")
			},
			{
				id: "popular",
				label: marketText.value.featuredGames
			},
			{
				id: "available",
				label: copy("catalogPrice")
			},
			{
				id: "favorites",
				label: copy("favorites")
			}
		]);
		const nonGameItems = computed(() => isGames.value ? [] : previewMarketItems[market.value.id].map(localizeSample));
		const categories = computed(() => ["ทั้งหมด", ...new Set(nonGameItems.value.map((item) => item.category))]);
		const gameCards = computed(() => {
			const query = search.value.trim().toLocaleLowerCase("th");
			return (gameFilter.value === "popular" ? featuredGames.value : games.value).filter((game) => {
				if (query && !game.name.toLocaleLowerCase("th").includes(query)) return false;
				if (gameFilter.value === "favorites") return gameFavorites.value.includes(String(game.id));
				return gameFilter.value !== "available" || game.price !== null;
			}).map((game) => ({
				id: String(game.id),
				name: game.name,
				note: isDuplicateGame(game.name) ? `#${game.id}` : void 0,
				availability: game.price !== null ? `${copy("fromPrice")} ${money.value.format(game.price / 100)}` : game.synced_packages ? syncedPackagesLabel(localeCode(route.params.locale), game.synced_packages) : unavailableLabel(localeCode(route.params.locale)),
				artwork: artworkFor(game),
				to: gameLink("details", String(game.id))
			}));
		});
		const items = computed(() => {
			const query = search.value.trim().toLocaleLowerCase("th");
			const results = nonGameItems.value.filter((item) => {
				const listing = findListing(item.id);
				const gear = findGear(item.id);
				const searchable = [
					item.title,
					item.description,
					listing?.game,
					gear?.brand,
					findPlan(item.id)?.provider
				];
				return (!query || searchable.join(" ").toLocaleLowerCase("th").includes(query)) && (category.value === "ทั้งหมด" || item.category === category.value) && (!Number(priceLimit.value) || item.price <= Number(priceLimit.value)) && (catalogView.value !== "saved" || isSaved(item.id)) && (catalogView.value !== "featured" || featuredSamples.includes(item.id)) && (!brand.value || gear?.brand === brand.value) && (!listing || matchesListing(listing));
			});
			if (isClassified.value && catalogView.value === "latest") results.sort((first, second) => Date.parse(findListing(second.id).updated) - Date.parse(findListing(first.id).updated));
			return results;
		});
		const picked = computed(() => nonGameItems.value.find((item) => item.id === selected.value));
		const listingDetails = computed(() => findListing(selected.value));
		const gearDetails = computed(() => findGear(selected.value));
		const planDetails = computed(() => findPlan(selected.value));
		const relatedItems = computed(() => nonGameItems.value.filter((item) => item.id !== selected.value));
		const selectedArt = computed(() => getPreviewArtwork(sampleArt[selected.value] || marketArt[market.value.id]));
		const savedItems = computed(() => nonGameItems.value.filter((item) => saved.value.includes(item.id)));
		const comparisonItems = computed(() => isGear.value ? nonGameItems.value.filter((item) => compared.value.includes(item.id)) : nonGameItems.value);
		const sampleOffers = computed(() => gearDetails.value && picked.value ? [{
			name: "Arcadia Market",
			domain: "arcadia-market.example",
			price: picked.value.price
		}, {
			name: "Pulse Shop",
			domain: "pulse-shop.example",
			price: gearDetails.value.alternatePrice
		}] : []);
		const receiptTitle = computed(() => copy({
			success: "sampleSuccess",
			pending: "samplePending",
			failed: "sampleFailed"
		}[sampleReceipt.value?.state || "pending"]));
		const receiptIcon = computed(() => ({
			success: CheckCircle2,
			pending: Clock3,
			failed: XCircle
		})[sampleReceipt.value?.state || "pending"]);
		const catalogPage = computed(() => market.value.id === "accounts" ? "listings" : "catalog");
		const detailAction = computed(() => market.value.id === "social" ? "order" : market.value.id === "accounts" ? "contact" : "compare");
		function itemIcon(id) {
			return itemIcons[id] || marketIcons[market.value.id];
		}
		function findListing(id) {
			return previewListings.find((item) => item.id === id);
		}
		function findGear(id) {
			return previewGear.find((item) => item.id === id);
		}
		function findPlan(id) {
			return previewPlans.find((item) => item.id === id);
		}
		function matchesListing(listing) {
			return (!listingTitle.value || listing.game === listingTitle.value) && (!listingRank.value || listing.rank === listingRank.value) && listing.level >= Number(minLevel.value) && listing.skins >= Number(minSkins.value);
		}
		function sampleLink(page, id) {
			return {
				path: `/preview/${market.value.id}/${page}`,
				query: { item: id }
			};
		}
		const isSaved = (id) => saved.value.includes(id);
		function setGameFavorite(id, favorite) {
			if (favorite === gameFavorites.value.includes(id)) return;
			gameFavorites.value = favorite ? [...gameFavorites.value, id] : gameFavorites.value.filter((item) => item !== id);
		}
		const isCompared = (id) => compared.value.includes(id);
		function toggleCompared(key) {
			compared.value = isCompared(key) ? compared.value.filter((value) => value !== key) : [...compared.value, key];
		}
		function keepForComparison(key) {
			if (market.value.id === "gear" && !isCompared(key)) toggleCompared(key);
		}
		function clearMarketFilters() {
			search.value = "";
			category.value = "ทั้งหมด";
			priceLimit.value = "";
			listingTitle.value = "";
			listingRank.value = "";
			minLevel.value = "";
			minSkins.value = "";
			brand.value = "";
		}
		function choose(id) {
			if (id === selected.value) return;
			selected.value = id;
			contactMessage.value = "";
			contactSaved.value = false;
			dialog.value?.close();
			if (isGames.value) {
				gameDetail.value = null;
				packageId.value = null;
				testUid.value = "";
				payment.value = "test-wallet";
			}
		}
		function gameLink(page, gameId = selected.value) {
			return {
				path: `/preview/games/${page}`,
				query: gameId ? { game: gameId } : {}
			};
		}
		function proceedGame() {
			if (currentPage.value.id === "checkout") submitPreview();
			else router.push({
				...gameLink("checkout"),
				path: localizedPath("/preview/games/checkout", String(route.params.locale || "th"))
			});
		}
		function submitPreview() {
			const pkg = packages.value.find((item) => item.id === packageId.value);
			if (selectedGame.value && pkg && isGames.value) sampleReceipt.value = {
				state: outcome.value,
				title: selectedGame.value.name,
				description: pkg.name,
				total: pkg.retail / 100
			};
			else if (!isGames.value && picked.value && sampleQuantityValid.value) sampleReceipt.value = {
				state: outcome.value,
				title: picked.value.title,
				description: `${number.value.format(quantity.value)} ${marketText.value.results}`,
				total: picked.value.price * quantity.value
			};
			else return;
			const page = isGames.value ? "status" : "history";
			const path = localizedPath(`/preview/${market.value.id}/${page}`, String(route.params.locale || "th"));
			router.push(path);
		}
		watch(() => props.section, () => {
			choose("");
			clearMarketFilters();
			quantity.value = 1;
			catalogView.value = "all";
			mobileFiltersOpen.value = false;
			testUid.value = "";
			sampleReceipt.value = null;
		});
		watch(() => route.params.locale, () => {
			category.value = "ทั้งหมด";
		});
		watch(() => route.query.view, (view) => {
			if (view === "favorites") gameFilter.value = view;
		}, { immediate: true });
		watch(() => [props.section, route.query.q], ([section, query]) => {
			if (section === "games" && typeof query === "string") search.value = query.slice(0, 120);
		}, { immediate: true });
		watch(() => [
			route.query.game,
			route.query.item,
			currentPage.value.id,
			games.value
		], ([gameId, sampleId, page]) => {
			if (isGameDetail.value) {
				const id = typeof gameId === "string" ? gameId : selected.value || String(featuredGames.value[0]?.id ?? "");
				if (games.value.some((game) => String(game.id) === id)) choose(id);
				else if (props.catalogState === "ready") choose("");
			} else if (!isGames.value && [
				"details",
				"order",
				"contact"
			].includes(page)) {
				const entry = nonGameItems.value.find((item) => item.id === (sampleId ?? selected.value)) ?? nonGameItems.value[0];
				if (entry) choose(entry.id);
			}
		}, { immediate: true });
		watch(() => [
			isGameDetail.value,
			selectedGame.value?.id,
			detailRetry.value
		], ([detailPage, id], _previous, cleanup) => {
			if (!detailPage || id == null) return;
			const controller = new AbortController();
			cleanup(() => controller.abort());
			packagesState.value = "loading";
			fetch(`/api/v1/market/games/${id}`, {
				credentials: "omit",
				signal: controller.signal
			}).then(async (response) => {
				if (!response.ok) throw new Error("Catalog detail unavailable");
				const detail = await response.json();
				if (controller.signal.aborted) return;
				if (String(detail.id) !== String(id) || !Array.isArray(detail.packages)) throw new Error("Invalid catalog detail");
				gameDetail.value = detail;
				if (!detail.packages.some((item) => item.id === packageId.value)) packageId.value = detail.packages[0]?.id ?? null;
				packagesState.value = "ready";
			}).catch(() => {
				if (!controller.signal.aborted) packagesState.value = "error";
			});
		}, { immediate: true });
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				class: ["preview-market", { "preview-market--details": isGameDetail.value }],
				"aria-labelledby": isGameDetail.value && selectedGame.value ? void 0 : "preview-market-title"
			}, _attrs))} data-v-bfcb3b56>`);
			if (isGameDetail.value && selectedGame.value) _push(ssrRenderComponent(PreviewGameDetail_default, {
				game: selectedGame.value,
				detail: gameDetail.value,
				"packages-state": packagesState.value,
				games: games.value,
				stage: currentPage.value.id === "checkout" ? "checkout" : "details",
				favorite: gameFavorites.value.includes(String(selectedGame.value.id)),
				"package-id": packageId.value,
				"onUpdate:packageId": ($event) => packageId.value = $event,
				uid: testUid.value,
				"onUpdate:uid": ($event) => testUid.value = $event,
				payment: payment.value,
				"onUpdate:payment": ($event) => payment.value = $event,
				outcome: outcome.value,
				"onUpdate:outcome": ($event) => outcome.value = $event,
				onRetry: ($event) => detailRetry.value++,
				onProceed: proceedGame,
				"onUpdate:favorite": ($event) => setGameFavorite(String(selectedGame.value.id), $event)
			}, null, _parent));
			else {
				_push(`<!--[-->`);
				if (isGames.value) _push(`<header class="catalog-game-heading" data-v-bfcb3b56><h1 id="preview-market-title" data-v-bfcb3b56>${ssrInterpolate(unref(sectionLabel)(market.value.id, market.value.label))}</h1></header>`);
				else {
					_push(`<header class="preview-market-head" data-v-bfcb3b56><div class="preview-market-intro" data-v-bfcb3b56>`);
					if (!isGames.value) ssrRenderVNode(_push, createVNode(resolveDynamicComponent(marketIcons[market.value.id]), {
						size: 21,
						"aria-hidden": "true"
					}, null), _parent);
					else _push(`<!---->`);
					_push(`<h1 id="preview-market-title" data-v-bfcb3b56>${ssrInterpolate(unref(sectionLabel)(market.value.id, market.value.label))}</h1><p data-v-bfcb3b56>${ssrInterpolate(unref(marketIntro)[market.value.id])}</p></div>`);
					if (!isGames.value) _push(`<div class="preview-market-art" data-v-bfcb3b56><img${ssrRenderAttr("src", unref(getPreviewArtwork)(marketArt[market.value.id]))} alt="" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(copy)("previewAsset"))}</span></div>`);
					else _push(`<!---->`);
					_push(`</header>`);
				}
				if (isGameDetail.value) {
					_push(`<section class="preview-market-panel" data-v-bfcb3b56>`);
					if (__props.catalogState === "loading") _push(`<p role="status" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("loadingGames"))}</p>`);
					else _push(`<p data-v-bfcb3b56>${ssrInterpolate(__props.catalogState === "error" ? unref(copy)("packageLoadError") : unref(marketText).chooseForPackages)}</p>`);
					if (__props.catalogState === "error") _push(`<button type="button" class="preview-primary" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("retry"))}</button>`);
					else _push(ssrRenderComponent(LocaleLink_default, {
						class: "preview-primary",
						to: "/preview/games/catalog"
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(pageLabel)("games", "catalog", "เลือกเกม"))}`);
							else return [createTextVNode(toDisplayString(unref(pageLabel)("games", "catalog", "เลือกเกม")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</section>`);
				} else if (currentPage.value.id === catalogPage.value && isGames.value) {
					_push(`<!--[--><div class="catalog-game-toolbar" data-v-bfcb3b56><label class="catalog-game-search" data-v-bfcb3b56><span class="sr-only" data-v-bfcb3b56>${ssrInterpolate(unref(t)("ui.searchGames"))}</span>`);
					_push(ssrRenderComponent(unref(Search), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", unref(t)("ui.searchGames"))} data-v-bfcb3b56></label><label class="preview-fields" data-v-bfcb3b56><span class="sr-only" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("filters"))}</span><select data-v-bfcb3b56><!--[-->`);
					ssrRenderList(gameFilters.value, (filter) => {
						_push(`<option${ssrRenderAttr("value", filter.id)} data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(gameFilter.value) ? ssrLooseContain(gameFilter.value, filter.id) : ssrLooseEqual(gameFilter.value, filter.id)) ? " selected" : ""}>${ssrInterpolate(filter.label)}</option>`);
					});
					_push(`<!--]--></select></label></div>`);
					if (__props.catalogState === "ready") _push(`<p class="catalog-game-count" role="status" data-v-bfcb3b56>${ssrInterpolate(number.value.format(gameCards.value.length))} ${ssrInterpolate(unref(marketText).results)}</p>`);
					else _push(`<!---->`);
					if (__props.catalogState === "loading") _push(`<div class="preview-empty" role="status" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("loadingGames"))}</div>`);
					else if (__props.catalogState === "error") _push(`<div class="preview-empty" data-v-bfcb3b56><p role="alert" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("packageLoadError"))}</p><button type="button" class="preview-primary" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("retry"))}</button></div>`);
					else if (gameCards.value.length) _push(ssrRenderComponent(GameCatalogGrid_default, { items: gameCards.value }, {
						action: withCtx(({ game }, _push, _parent, _scopeId) => {
							if (_push) {
								_push(`<button type="button"${ssrRenderAttr("aria-pressed", gameFavorites.value.includes(String(game.id)))}${ssrRenderAttr("aria-label", `${unref(marketLanguage).saveItem} · ${game.name}`)} data-v-bfcb3b56${_scopeId}>`);
								_push(ssrRenderComponent(unref(Heart), {
									size: 17,
									"aria-hidden": "true"
								}, null, _parent, _scopeId));
								_push(`</button>`);
							} else return [createVNode("button", {
								type: "button",
								"aria-pressed": gameFavorites.value.includes(String(game.id)),
								"aria-label": `${unref(marketLanguage).saveItem} · ${game.name}`,
								onClick: ($event) => setGameFavorite(String(game.id), !gameFavorites.value.includes(String(game.id)))
							}, [createVNode(unref(Heart), {
								size: 17,
								"aria-hidden": "true"
							})], 8, [
								"aria-pressed",
								"aria-label",
								"onClick"
							])];
						}),
						_: 1
					}, _parent));
					else {
						_push(`<div class="preview-empty" data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(Search), {
							size: 26,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`<h3 data-v-bfcb3b56>${ssrInterpolate(unref(copy)("noResults"))}</h3><p data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).tryFilters)}</p></div>`);
					}
					_push(`<!--]-->`);
				} else if (currentPage.value.id === catalogPage.value) {
					_push(`<!--[--><nav class="preview-market-category-rail"${ssrRenderAttr("aria-label", unref(copy)("category"))} data-v-bfcb3b56><!--[-->`);
					ssrRenderList(categories.value, (item) => {
						_push(`<button type="button"${ssrRenderAttr("aria-pressed", category.value === item)} data-v-bfcb3b56>`);
						ssrRenderVNode(_push, createVNode(resolveDynamicComponent(item === "ทั้งหมด" ? marketIcons[market.value.id] : itemIcon(nonGameItems.value.find((entry) => entry.category === item)?.id || "")), {
							size: 18,
							"aria-hidden": "true"
						}, null), _parent);
						_push(` ${ssrInterpolate(item === "ทั้งหมด" ? unref(copy)("all") : item)}</button>`);
					});
					_push(`<!--]--></nav>`);
					if (isClassified.value || isAffiliate.value) {
						_push(`<div class="preview-market-list-toolbar" data-v-bfcb3b56><div class="preview-actions" data-v-bfcb3b56><button type="button"${ssrRenderAttr("aria-pressed", catalogView.value === "all")} data-v-bfcb3b56>${ssrInterpolate(unref(copy)("all"))}</button><button type="button"${ssrRenderAttr("aria-pressed", catalogView.value === "featured")} data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).featured)}</button>`);
						if (isClassified.value) _push(`<button type="button"${ssrRenderAttr("aria-pressed", catalogView.value === "latest")} data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.latest"))}</button>`);
						else _push(`<!---->`);
						_push(`<button type="button"${ssrRenderAttr("aria-pressed", catalogView.value === "saved")} data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(Heart), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`${ssrInterpolate(unref(pageLabel)("accounts", "favorites", "รายการโปรด"))} <span data-v-bfcb3b56>${ssrInterpolate(number.value.format(savedItems.value.length))}</span></button></div>`);
						if (isAffiliate.value) _push(ssrRenderComponent(LocaleLink_default, {
							class: "preview-primary",
							to: `/preview/${market.value.id}/compare`
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))} `);
									if (isGear.value && comparisonItems.value.length) _push(`<span data-v-bfcb3b56${_scopeId}>· ${ssrInterpolate(number.value.format(comparisonItems.value.length))}</span>`);
									else _push(`<!---->`);
								} else return [createTextVNode(toDisplayString(unref(t)("affiliateMarketplace.comparison.heading")) + " ", 1), isGear.value && comparisonItems.value.length ? (openBlock(), createBlock("span", { key: 0 }, "· " + toDisplayString(number.value.format(comparisonItems.value.length)), 1)) : createCommentVNode("", true)];
							}),
							_: 1
						}, _parent));
						else _push(`<!---->`);
						_push(`</div>`);
					} else _push(`<!---->`);
					_push(`<div class="preview-market-workspace" data-v-bfcb3b56><aside class="preview-market-aside" data-v-bfcb3b56><button class="preview-market-filter-toggle" type="button" aria-controls="preview-market-filters"${ssrRenderAttr("aria-expanded", mobileFiltersOpen.value)} data-v-bfcb3b56>`);
					_push(ssrRenderComponent(unref(ListFilter), {
						size: 16,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(copy)("filter"))}</button><div id="preview-market-filters" class="${ssrRenderClass([{ "preview-market-filters--open": mobileFiltersOpen.value }, "preview-market-filters"])}" data-v-bfcb3b56><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>`);
					_push(ssrRenderComponent(unref(Search), {
						size: 14,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(copy)("search"))}</span><input${ssrRenderAttr("value", search.value)} type="search"${ssrRenderAttr("placeholder", unref(sectionLabel)(market.value.id, market.value.label))} data-v-bfcb3b56></label>`);
					if (!isGames.value) {
						_push(`<label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(copy)("category"))}</span><select data-v-bfcb3b56><!--[-->`);
						ssrRenderList(categories.value, (item) => {
							_push(`<option${ssrRenderAttr("value", item)} data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(category.value) ? ssrLooseContain(category.value, item) : ssrLooseEqual(category.value, item)) ? " selected" : ""}>${ssrInterpolate(item === "ทั้งหมด" ? unref(copy)("all") : item)}</option>`);
						});
						_push(`<!--]--></select></label>`);
					} else _push(`<!---->`);
					if (!isGames.value) _push(`<label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(marketText).maxPrice)}</span><input${ssrRenderAttr("value", priceLimit.value)} type="number" min="0"${ssrRenderAttr("placeholder", unref(marketText).unlimited)} data-v-bfcb3b56></label>`);
					else _push(`<!---->`);
					if (isClassified.value) {
						_push(`<!--[--><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).gameTitle)}</span><select data-v-bfcb3b56><option value="" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(listingTitle.value) ? ssrLooseContain(listingTitle.value, "") : ssrLooseEqual(listingTitle.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
						ssrRenderList(unref(previewListings), (listing) => {
							_push(`<option${ssrRenderAttr("value", listing.game)} data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(listingTitle.value) ? ssrLooseContain(listingTitle.value, listing.game) : ssrLooseEqual(listingTitle.value, listing.game)) ? " selected" : ""}>${ssrInterpolate(listing.game)}</option>`);
						});
						_push(`<!--]--></select></label><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).rank)}</span><select data-v-bfcb3b56><option value="" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(listingRank.value) ? ssrLooseContain(listingRank.value, "") : ssrLooseEqual(listingRank.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
						ssrRenderList(unref(previewListings), (listing) => {
							_push(`<option${ssrRenderAttr("value", listing.rank)} data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(listingRank.value) ? ssrLooseContain(listingRank.value, listing.rank) : ssrLooseEqual(listingRank.value, listing.rank)) ? " selected" : ""}>${ssrInterpolate(listing.rank)}</option>`);
						});
						_push(`<!--]--></select></label><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).level)}</span><input${ssrRenderAttr("value", minLevel.value)} min="0" type="number"${ssrRenderAttr("placeholder", unref(marketText).unlimited)} data-v-bfcb3b56></label><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).skins)}</span><input${ssrRenderAttr("value", minSkins.value)} min="0" type="number"${ssrRenderAttr("placeholder", unref(marketText).unlimited)} data-v-bfcb3b56></label><!--]-->`);
					} else _push(`<!---->`);
					if (isGear.value) {
						_push(`<label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.brand"))}</span><select data-v-bfcb3b56><option value="" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(brand.value) ? ssrLooseContain(brand.value, "") : ssrLooseEqual(brand.value, "")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("all"))}</option><!--[-->`);
						ssrRenderList(new Set(unref(previewGear).map((gear) => gear.brand)), (entry) => {
							_push(`<option${ssrRenderAttr("value", entry)} data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(brand.value) ? ssrLooseContain(brand.value, entry) : ssrLooseEqual(brand.value, entry)) ? " selected" : ""}>${ssrInterpolate(entry)}</option>`);
						});
						_push(`<!--]--></select></label>`);
					} else _push(`<!---->`);
					if (!isGames.value) _push(`<button type="button" class="preview-market-reset" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("resetFilters"))}</button>`);
					else _push(`<!---->`);
					_push(`</div><p class="preview-count" data-v-bfcb3b56>${ssrInterpolate(number.value.format(items.value.length))} ${ssrInterpolate(unref(marketText).results)}</p></aside><div class="preview-market-main" data-v-bfcb3b56>`);
					if (items.value.length) {
						_push(`<div class="preview-market-grid" data-v-bfcb3b56><!--[-->`);
						ssrRenderList(items.value, (item) => {
							_push(`<article class="preview-card preview-market-card" data-v-bfcb3b56>`);
							_push(ssrRenderComponent(LocaleLink_default, {
								to: sampleLink("details", item.id),
								class: "preview-market-card-main",
								onClick: ($event) => choose(item.id)
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`<div class="preview-market-photo-frame" data-v-bfcb3b56${_scopeId}><img class="preview-market-photo"${ssrRenderAttr("src", unref(getPreviewArtwork)(sampleArt[item.id] || marketArt[market.value.id]))} alt="" loading="lazy" data-v-bfcb3b56${_scopeId}><span data-v-bfcb3b56${_scopeId}>${ssrInterpolate(unref(copy)("previewAsset"))}</span></div><div class="preview-market-card-text" data-v-bfcb3b56${_scopeId}>`);
										if ("category" in item) _push(`<p class="preview-market-kicker" data-v-bfcb3b56${_scopeId}>${ssrInterpolate(item.category)} · ${ssrInterpolate(unref(copy)("sample"))}</p>`);
										else _push(`<!---->`);
										_push(`<h3 data-v-bfcb3b56${_scopeId}>${ssrInterpolate(item.title)}</h3>`);
										if (isClassified.value) _push(`<p data-v-bfcb3b56${_scopeId}>${ssrInterpolate(findListing(item.id)?.game)} · ${ssrInterpolate(findListing(item.id)?.rank)}</p>`);
										else _push(`<!---->`);
										if (isGear.value) {
											_push(`<p data-v-bfcb3b56${_scopeId}>${ssrInterpolate(findGear(item.id)?.brand)} · `);
											_push(ssrRenderComponent(unref(Star), {
												size: 13,
												"aria-hidden": "true"
											}, null, _parent, _scopeId));
											_push(` ${ssrInterpolate(ratingNumber.value.format(findGear(item.id)?.rating || 0))} <span class="sr-only" data-v-bfcb3b56${_scopeId}>${ssrInterpolate(unref(affiliateCopy).ratings)} · ${ssrInterpolate(unref(copy)("sample"))}</span></p>`);
										} else _push(`<!---->`);
										if (isMembership.value) _push(`<p data-v-bfcb3b56${_scopeId}>${ssrInterpolate(findPlan(item.id)?.provider)} · ${ssrInterpolate(findPlan(item.id)?.platform)}</p>`);
										else _push(`<!---->`);
										if ("description" in item) _push(`<p data-v-bfcb3b56${_scopeId}>${ssrInterpolate(item.description)}</p>`);
										else _push(`<!---->`);
										if (item.price !== null) _push(`<strong data-v-bfcb3b56${_scopeId}>${ssrInterpolate(money.value.format(item.price))} <small data-v-bfcb3b56${_scopeId}>${ssrInterpolate(unref(copy)("sample"))}</small></strong>`);
										else _push(`<strong data-v-bfcb3b56${_scopeId}>${ssrInterpolate(unref(copy)("details"))}</strong>`);
										_push(`</div>`);
										_push(ssrRenderComponent(unref(ArrowRight), {
											size: 17,
											class: "preview-market-card-arrow",
											"aria-hidden": "true"
										}, null, _parent, _scopeId));
									} else return [
										createVNode("div", { class: "preview-market-photo-frame" }, [createVNode("img", {
											class: "preview-market-photo",
											src: unref(getPreviewArtwork)(sampleArt[item.id] || marketArt[market.value.id]),
											alt: "",
											loading: "lazy"
										}, null, 8, ["src"]), createVNode("span", null, toDisplayString(unref(copy)("previewAsset")), 1)]),
										createVNode("div", { class: "preview-market-card-text" }, [
											"category" in item ? (openBlock(), createBlock("p", {
												key: 0,
												class: "preview-market-kicker"
											}, toDisplayString(item.category) + " · " + toDisplayString(unref(copy)("sample")), 1)) : createCommentVNode("", true),
											createVNode("h3", null, toDisplayString(item.title), 1),
											isClassified.value ? (openBlock(), createBlock("p", { key: 1 }, toDisplayString(findListing(item.id)?.game) + " · " + toDisplayString(findListing(item.id)?.rank), 1)) : createCommentVNode("", true),
											isGear.value ? (openBlock(), createBlock("p", { key: 2 }, [
												createTextVNode(toDisplayString(findGear(item.id)?.brand) + " · ", 1),
												createVNode(unref(Star), {
													size: 13,
													"aria-hidden": "true"
												}),
												createTextVNode(" " + toDisplayString(ratingNumber.value.format(findGear(item.id)?.rating || 0)) + " ", 1),
												createVNode("span", { class: "sr-only" }, toDisplayString(unref(affiliateCopy).ratings) + " · " + toDisplayString(unref(copy)("sample")), 1)
											])) : createCommentVNode("", true),
											isMembership.value ? (openBlock(), createBlock("p", { key: 3 }, toDisplayString(findPlan(item.id)?.provider) + " · " + toDisplayString(findPlan(item.id)?.platform), 1)) : createCommentVNode("", true),
											"description" in item ? (openBlock(), createBlock("p", { key: 4 }, toDisplayString(item.description), 1)) : createCommentVNode("", true),
											item.price !== null ? (openBlock(), createBlock("strong", { key: 5 }, [createTextVNode(toDisplayString(money.value.format(item.price)) + " ", 1), createVNode("small", null, toDisplayString(unref(copy)("sample")), 1)])) : (openBlock(), createBlock("strong", { key: 6 }, toDisplayString(unref(copy)("details")), 1))
										]),
										createVNode(unref(ArrowRight), {
											size: 17,
											class: "preview-market-card-arrow",
											"aria-hidden": "true"
										})
									];
								}),
								_: 2
							}, _parent));
							if (isClassified.value || isAffiliate.value) {
								_push(`<div class="preview-market-card-actions preview-actions" data-v-bfcb3b56><button type="button"${ssrRenderAttr("aria-pressed", isSaved(item.id))} data-v-bfcb3b56>`);
								_push(ssrRenderComponent(unref(Heart), {
									size: 15,
									"aria-hidden": "true"
								}, null, _parent));
								_push(` ${ssrInterpolate(isSaved(item.id) ? unref(marketLanguage).saved : unref(marketLanguage).saveItem)}</button>`);
								if (market.value.id === "gear") _push(`<button type="button"${ssrRenderAttr("aria-pressed", isCompared(item.id))} data-v-bfcb3b56>${ssrInterpolate(isCompared(item.id) ? unref(marketLanguage).added : unref(marketLanguage).compare)}</button>`);
								else _push(`<!---->`);
								_push(`</div>`);
							} else _push(`<!---->`);
							_push(`</article>`);
						});
						_push(`<!--]--></div>`);
					} else {
						_push(`<div class="preview-empty" data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(Search), {
							size: 26,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`<h3 data-v-bfcb3b56>${ssrInterpolate(unref(copy)("noResults"))}</h3><p data-v-bfcb3b56>${ssrInterpolate(!isGames.value && catalogView.value === "saved" ? unref(marketLanguage).savedHint : unref(marketLanguage).tryFilters)}</p></div>`);
					}
					_push(`</div></div><!--]-->`);
				} else if (currentPage.value.id === "details" && picked.value) {
					_push(`<section class="preview-market-panel preview-market-panel--detail" data-v-bfcb3b56><button type="button" class="preview-market-photo-frame preview-market-detail-photo"${ssrRenderAttr("aria-label", unref(affiliateCopy).gallery)} data-v-bfcb3b56><img class="preview-market-photo"${ssrRenderAttr("src", selectedArt.value)} alt="" data-v-bfcb3b56>`);
					_push(ssrRenderComponent(unref(ZoomIn), {
						class: "preview-market-zoom",
						size: 34,
						"aria-hidden": "true"
					}, null, _parent));
					_push(`<span data-v-bfcb3b56>${ssrInterpolate(unref(copy)("previewAsset"))}</span></button><div class="preview-market-detail-copy" data-v-bfcb3b56><p class="preview-market-kicker" data-v-bfcb3b56>${ssrInterpolate(picked.value.category)} · ${ssrInterpolate(unref(copy)("sample"))}</p><h2 data-v-bfcb3b56>${ssrInterpolate(picked.value.title)}</h2><p data-v-bfcb3b56>${ssrInterpolate(picked.value.description)}</p>`);
					if (picked.value.price !== null) _push(`<strong data-v-bfcb3b56>${ssrInterpolate(money.value.format(picked.value.price))} · ${ssrInterpolate(unref(copy)("sample"))}</strong>`);
					else _push(`<!---->`);
					if (listingDetails.value) _push(`<dl class="preview-market-specs" data-v-bfcb3b56><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).gameTitle)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(listingDetails.value.game)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).rank)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(listingDetails.value.rank)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).seller)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(listingDetails.value.seller)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("adminCenter.field.updated"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(date.value.format(new Date(listingDetails.value.updated)))}</dd></div></dl>`);
					else if (gearDetails.value) {
						_push(`<dl class="preview-market-specs" data-v-bfcb3b56><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.brand"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(gearDetails.value.brand)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.platforms"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(gearDetails.value.platform)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).ratings)} · ${ssrInterpolate(unref(copy)("sample"))}</dt><dd data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(Star), {
							size: 14,
							"aria-hidden": "true"
						}, null, _parent));
						_push(` ${ssrInterpolate(ratingNumber.value.format(gearDetails.value.rating))} (${ssrInterpolate(number.value.format(gearDetails.value.reviewCount))})</dd></div></dl>`);
					} else if (planDetails.value) _push(`<dl class="preview-market-specs" data-v-bfcb3b56><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.provider"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(planDetails.value.provider)} · ${ssrInterpolate(unref(copy)("sample"))}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.platforms"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(planDetails.value.platform)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.period"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(picked.value.category)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).profiles)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(number.value.format(planDetails.value.profiles))}</dd></div></dl>`);
					else _push(`<!---->`);
					_push(`<div class="preview-actions" data-v-bfcb3b56>`);
					_push(ssrRenderComponent(LocaleLink_default, {
						class: "primary",
						to: sampleLink(detailAction.value, picked.value.id),
						onClick: ($event) => keepForComparison(picked.value.id)
					}, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(pageLabel)(market.value.id, detailAction.value, market.value.pages.find((page) => page.id === detailAction.value)?.label || unref(copy)("continue")))}`);
							else return [createTextVNode(toDisplayString(unref(pageLabel)(market.value.id, detailAction.value, market.value.pages.find((page) => page.id === detailAction.value)?.label || unref(copy)("continue"))), 1)];
						}),
						_: 1
					}, _parent));
					if (isClassified.value || isAffiliate.value) {
						_push(`<button type="button"${ssrRenderAttr("aria-pressed", isSaved(picked.value.id))} data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(Heart), {
							size: 15,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`${ssrInterpolate(isSaved(picked.value.id) ? unref(marketLanguage).saved : unref(marketLanguage).saveItem)}</button>`);
					} else _push(`<!---->`);
					_push(`</div>`);
					if (listingDetails.value) {
						_push(`<div class="preview-market-note" data-v-bfcb3b56><p data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(ShieldCheck), {
							size: 16,
							"aria-hidden": "true"
						}, null, _parent));
						_push(` ${ssrInterpolate(unref(marketLanguage).verifySeller)}</p><div class="preview-actions" data-v-bfcb3b56>`);
						if (!reported.value.includes(picked.value.id)) {
							_push(`<button type="button" data-v-bfcb3b56>`);
							_push(ssrRenderComponent(unref(Flag), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent));
							_push(`${ssrInterpolate(unref(affiliateCopy).report)}</button>`);
						} else _push(`<span role="status" data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).reported)}</span>`);
						_push(`</div></div>`);
					} else if (gearDetails.value) {
						_push(`<div class="preview-market-offers" data-v-bfcb3b56><h3 data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.merchant"))} · ${ssrInterpolate(unref(copy)("sample"))}</h3><!--[-->`);
						ssrRenderList(sampleOffers.value, (offer) => {
							_push(`<div class="preview-market-offer" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(offer.name)} <strong data-v-bfcb3b56>${ssrInterpolate(money.value.format(offer.price))}</strong></span><button type="button"${ssrRenderAttr("aria-label", `${unref(t)("affiliateMarketplace.viewMerchant")} · ${offer.name}`)} data-v-bfcb3b56>`);
							_push(ssrRenderComponent(unref(ExternalLink), {
								size: 15,
								"aria-hidden": "true"
							}, null, _parent));
							_push(`${ssrInterpolate(unref(t)("affiliateMarketplace.viewMerchant"))}</button></div>`);
						});
						_push(`<!--]--></div>`);
					} else if (planDetails.value) {
						_push(`<div class="preview-market-note" data-v-bfcb3b56><p data-v-bfcb3b56><strong data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.renewal"))}</strong> · ${ssrInterpolate(picked.value.category)}. ${ssrInterpolate(unref(affiliateCopy).cancelRenewal)}</p><button class="preview-primary" type="button" data-v-bfcb3b56>`);
						_push(ssrRenderComponent(unref(ExternalLink), {
							size: 15,
							"aria-hidden": "true"
						}, null, _parent));
						_push(`${ssrInterpolate(unref(t)("affiliateMarketplace.viewProvider"))}</button></div>`);
					} else _push(`<!---->`);
					_push(`</div></section>`);
				} else if (currentPage.value.id === "order" && picked.value) {
					_push(`<section class="preview-market-panel" data-v-bfcb3b56><p class="preview-market-kicker" data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).sampleOrder)}</p><h2 data-v-bfcb3b56>${ssrInterpolate(picked.value.title)}</h2><form class="preview-market-form" data-v-bfcb3b56><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(copy)("quantity"))} (${ssrInterpolate(unref(copy)("sample"))})</span><input${ssrRenderAttr("value", quantity.value)} type="number" min="1" max="10000" aria-describedby="preview-quantity-limits" required data-v-bfcb3b56><small id="preview-quantity-limits"${ssrRenderAttr("role", sampleQuantityValid.value ? void 0 : "status")} data-v-bfcb3b56>${ssrInterpolate(unref(copy)("quantity"))} ${ssrInterpolate(number.value.format(1))}–${ssrInterpolate(number.value.format(1e4))}</small></label><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).sampleOutcome)}</span><select data-v-bfcb3b56><option value="success" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(outcome.value) ? ssrLooseContain(outcome.value, "success") : ssrLooseEqual(outcome.value, "success")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("sampleSuccess"))}</option><option value="pending" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(outcome.value) ? ssrLooseContain(outcome.value, "pending") : ssrLooseEqual(outcome.value, "pending")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("samplePending"))}</option><option value="failed" data-v-bfcb3b56${ssrIncludeBooleanAttr(Array.isArray(outcome.value) ? ssrLooseContain(outcome.value, "failed") : ssrLooseEqual(outcome.value, "failed")) ? " selected" : ""}>${ssrInterpolate(unref(copy)("sampleFailed"))}</option></select></label>`);
					if (sampleQuantityValid.value) _push(`<p class="preview-market-total" data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).sampleTotal)} <strong data-v-bfcb3b56>${ssrInterpolate(money.value.format(picked.value.price * quantity.value))}</strong></p>`);
					else _push(`<!---->`);
					_push(`<button class="preview-primary" type="submit"${ssrIncludeBooleanAttr(!sampleQuantityValid.value) ? " disabled" : ""} data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).sampleOrder)}</button></form></section>`);
				} else if (currentPage.value.id === "status" || currentPage.value.id === "history") {
					_push(`<section class="preview-market-panel" data-v-bfcb3b56>`);
					ssrRenderVNode(_push, createVNode(resolveDynamicComponent(receiptIcon.value), {
						class: "preview-market-icon preview-market-receipt-icon",
						size: 32,
						"aria-hidden": "true"
					}, null), _parent);
					_push(`<p class="preview-market-kicker" data-v-bfcb3b56>${ssrInterpolate(unref(pageLabel)(market.value.id, currentPage.value.id, currentPage.value.label))} · ${ssrInterpolate(unref(copy)("sample"))}</p><h2 data-v-bfcb3b56>${ssrInterpolate(sampleReceipt.value ? receiptTitle.value : unref(marketLanguage).noOrders)}</h2>`);
					if (sampleReceipt.value) _push(`<dl class="preview-market-receipt" role="status" data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(copy)("order"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(sampleReceipt.value.title)}</dd><dt data-v-bfcb3b56>${ssrInterpolate(unref(copy)("details"))}</dt><dd data-v-bfcb3b56>${ssrInterpolate(sampleReceipt.value.description)}</dd><dt data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).sampleTotal)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(money.value.format(sampleReceipt.value.total))}</dd></dl>`);
					else _push(`<!---->`);
					_push(`<div class="preview-actions" data-v-bfcb3b56>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/" + market.value.id + "/" + catalogPage.value }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("viewAll"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("viewAll")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div></section>`);
				} else if (currentPage.value.id === "favorites" || currentPage.value.id === "wishlist") {
					_push(`<section class="${ssrRenderClass([{ "preview-market-no-saves": !savedItems.value.length }, "preview-market-panel"])}" data-v-bfcb3b56>`);
					if (!savedItems.value.length) _push(ssrRenderComponent(unref(Heart), {
						size: 28,
						"aria-hidden": "true"
					}, null, _parent));
					else _push(`<!---->`);
					_push(`<h2 data-v-bfcb3b56>${ssrInterpolate(unref(pageLabel)(market.value.id, currentPage.value.id, currentPage.value.label))}</h2><p data-v-bfcb3b56>${ssrInterpolate(savedItems.value.length ? `${unref(marketLanguage).saved} · ${savedItems.value.length} ${unref(marketText).results}` : unref(marketLanguage).savedHint)}</p><div class="preview-market-grid" data-v-bfcb3b56><!--[-->`);
					ssrRenderList(savedItems.value, (item) => {
						_push(ssrRenderComponent(LocaleLink_default, {
							key: item.id,
							class: "preview-card preview-market-saved",
							to: sampleLink("details", item.id)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(unref(Heart), {
										size: 16,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
									_push(` ${ssrInterpolate(item.title)} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [
									createVNode(unref(Heart), {
										size: 16,
										"aria-hidden": "true"
									}),
									createTextVNode(" " + toDisplayString(item.title) + " ", 1),
									createVNode(unref(ArrowRight), {
										size: 15,
										"aria-hidden": "true"
									})
								];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div><div class="preview-actions" data-v-bfcb3b56>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/" + market.value.id + "/" + catalogPage.value }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("viewAll"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("viewAll")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div></section>`);
				} else if (currentPage.value.id === "compare") {
					_push(`<section class="preview-market-panel preview-market-panel--wide" data-v-bfcb3b56><h2 id="preview-market-comparison" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.heading"))} · ${ssrInterpolate(unref(copy)("sample"))}</h2>`);
					if (isGear.value && comparisonItems.value.length < 2) _push(`<p data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).chooseTwo)}</p>`);
					else _push(`<!---->`);
					if (comparisonItems.value.length) {
						_push(`<div class="preview-market-table" role="region" aria-labelledby="preview-market-comparison" tabindex="0" data-v-bfcb3b56><table data-v-bfcb3b56><thead data-v-bfcb3b56><tr data-v-bfcb3b56><th scope="col" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.offer"))}</th><!--[-->`);
						ssrRenderList(comparisonItems.value, (item) => {
							_push(`<th scope="col" data-v-bfcb3b56>`);
							_push(ssrRenderComponent(LocaleLink_default, { to: sampleLink("details", item.id) }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(item.title)}`);
									else return [createTextVNode(toDisplayString(item.title), 1)];
								}),
								_: 2
							}, _parent));
							_push(`</th>`);
						});
						_push(`<!--]--></tr></thead><tbody data-v-bfcb3b56><tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.price"))}</th><!--[-->`);
						ssrRenderList(comparisonItems.value, (item) => {
							_push(`<td data-v-bfcb3b56>${ssrInterpolate(money.value.format(item.price))} <small data-v-bfcb3b56>${ssrInterpolate(unref(copy)("sample"))}</small></td>`);
						});
						_push(`<!--]--></tr><tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.platforms"))}</th><!--[-->`);
						ssrRenderList(comparisonItems.value, (item) => {
							_push(`<td data-v-bfcb3b56>${ssrInterpolate(findGear(item.id)?.platform || findPlan(item.id)?.platform)}</td>`);
						});
						_push(`<!--]--></tr><tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.features"))}</th><!--[-->`);
						ssrRenderList(comparisonItems.value, (item) => {
							_push(`<td data-v-bfcb3b56>${ssrInterpolate(item.description)}</td>`);
						});
						_push(`<!--]--></tr>`);
						if (isMembership.value) {
							_push(`<tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.period"))}</th><!--[-->`);
							ssrRenderList(comparisonItems.value, (item) => {
								_push(`<td data-v-bfcb3b56>${ssrInterpolate(item.category)} · ${ssrInterpolate(unref(affiliateCopy).cancelRenewal)}</td>`);
							});
							_push(`<!--]--></tr>`);
						} else _push(`<!---->`);
						if (isGear.value) {
							_push(`<tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.comparison.brand"))}</th><!--[-->`);
							ssrRenderList(comparisonItems.value, (item) => {
								_push(`<td data-v-bfcb3b56>${ssrInterpolate(findGear(item.id)?.brand)}</td>`);
							});
							_push(`<!--]--></tr>`);
						} else _push(`<!---->`);
						_push(`<tr data-v-bfcb3b56><th scope="row" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("actions"))}</th><!--[-->`);
						ssrRenderList(comparisonItems.value, (item) => {
							_push(`<td data-v-bfcb3b56>`);
							if (isGear.value) _push(`<button type="button"${ssrRenderAttr("aria-label", `${unref(t)("affiliateMarketplace.comparison.remove")} · ${item.title}`)} data-v-bfcb3b56>${ssrInterpolate(unref(t)("ui.remove"))}</button>`);
							else _push(ssrRenderComponent(LocaleLink_default, { to: sampleLink("details", item.id) }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(unref(copy)("details"))}`);
									else return [createTextVNode(toDisplayString(unref(copy)("details")), 1)];
								}),
								_: 2
							}, _parent));
							_push(`</td>`);
						});
						_push(`<!--]--></tr></tbody></table></div>`);
					} else _push(`<!---->`);
					_push(`<div class="preview-actions" data-v-bfcb3b56>`);
					_push(ssrRenderComponent(LocaleLink_default, { to: "/preview/" + market.value.id + "/" + catalogPage.value }, {
						default: withCtx((_, _push, _parent, _scopeId) => {
							if (_push) _push(`${ssrInterpolate(unref(copy)("viewAll"))}`);
							else return [createTextVNode(toDisplayString(unref(copy)("viewAll")), 1)];
						}),
						_: 1
					}, _parent));
					_push(`</div></section>`);
				} else if (currentPage.value.id === "contact") {
					_push(`<section class="preview-market-panel" data-v-bfcb3b56><p class="preview-market-kicker" data-v-bfcb3b56>${ssrInterpolate(unref(pageLabel)("accounts", "contact", "ติดต่อผู้ขาย"))} · ${ssrInterpolate(unref(copy)("sample"))}</p>`);
					if (picked.value) _push(`<h2 data-v-bfcb3b56>${ssrInterpolate(picked.value.title)}</h2>`);
					else _push(`<h2 data-v-bfcb3b56>${ssrInterpolate(unref(pageLabel)("accounts", "contact", "ติดต่อผู้ขาย"))}</h2>`);
					if (listingDetails.value) _push(`<dl class="preview-market-specs" data-v-bfcb3b56><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).seller)}</dt><dd data-v-bfcb3b56>${ssrInterpolate(listingDetails.value.seller)}</dd></div><div data-v-bfcb3b56><dt data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).contact)} · ${ssrInterpolate(unref(copy)("sample"))}</dt><dd data-v-bfcb3b56><bdi data-v-bfcb3b56>${ssrInterpolate(listingDetails.value.seller.toLowerCase())}@seller.example</bdi></dd></div></dl>`);
					else _push(`<!---->`);
					_push(`<p data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).verifySeller)}</p><label class="preview-fields" data-v-bfcb3b56><span data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).enquiry)}</span><textarea rows="4" maxlength="400" data-v-bfcb3b56>${ssrInterpolate(contactMessage.value)}</textarea></label><button class="preview-primary" type="button"${ssrIncludeBooleanAttr(!contactMessage.value.trim()) ? " disabled" : ""} data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).previewMessage)}</button>`);
					if (contactSaved.value) _push(`<div class="preview-market-note" role="status" data-v-bfcb3b56><p data-v-bfcb3b56>${ssrInterpolate(unref(marketLanguage).storedLocally)}</p><blockquote data-v-bfcb3b56>${ssrInterpolate(contactMessage.value.trim())}</blockquote></div>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				if (currentPage.value.id === "details" && (isClassified.value || isAffiliate.value) && relatedItems.value.length) {
					_push(`<section class="preview-market-panel preview-market-panel--wide" data-v-bfcb3b56><h2 data-v-bfcb3b56>${ssrInterpolate(unref(affiliateCopy).related)}</h2><div class="preview-market-grid" data-v-bfcb3b56><!--[-->`);
					ssrRenderList(relatedItems.value, (item) => {
						_push(ssrRenderComponent(LocaleLink_default, {
							key: item.id,
							class: "preview-card preview-market-saved",
							to: sampleLink("details", item.id)
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									ssrRenderVNode(_push, createVNode(resolveDynamicComponent(itemIcon(item.id)), {
										size: 17,
										"aria-hidden": "true"
									}, null), _parent, _scopeId);
									_push(` ${ssrInterpolate(item.title)} `);
									_push(ssrRenderComponent(unref(ArrowRight), {
										size: 16,
										"aria-hidden": "true"
									}, null, _parent, _scopeId));
								} else return [
									(openBlock(), createBlock(resolveDynamicComponent(itemIcon(item.id)), {
										size: 17,
										"aria-hidden": "true"
									})),
									createTextVNode(" " + toDisplayString(item.title) + " ", 1),
									createVNode(unref(ArrowRight), {
										size: 16,
										"aria-hidden": "true"
									})
								];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div></section>`);
				} else _push(`<!---->`);
				if (isAffiliate.value) {
					_push(`<aside class="preview-market-panel preview-market-panel--wide preview-market-affiliate" data-v-bfcb3b56><div data-v-bfcb3b56><h2 data-v-bfcb3b56>`);
					_push(ssrRenderComponent(unref(ShieldCheck), {
						size: 18,
						"aria-hidden": "true"
					}, null, _parent));
					_push(` ${ssrInterpolate(unref(t)("affiliateMarketplace.disclosureTitle"))}</h2><p data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.disclosure"))}</p><p data-v-bfcb3b56>${ssrInterpolate(unref(copy)("sample"))} · ${ssrInterpolate(unref(t)("affiliateMarketplace.destinationUnavailable"))}</p></div><div data-v-bfcb3b56><h2 data-v-bfcb3b56>${ssrInterpolate(unref(copy)("faq"))}</h2><details data-v-bfcb3b56><summary data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.faq.price.question"))}</summary><p data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.priceDisclaimer"))}</p></details><details data-v-bfcb3b56><summary data-v-bfcb3b56>${ssrInterpolate(unref(t)(isGear.value ? "affiliateMarketplace.faq.gear.question" : "affiliateMarketplace.faq.membership.question"))}</summary><p data-v-bfcb3b56>${ssrInterpolate(unref(t)(isGear.value ? "affiliateMarketplace.faq.gear.answer" : "affiliateMarketplace.faq.membership.answer"))}</p></details></div></aside>`);
				} else _push(`<!---->`);
				if (isClassified.value || isAffiliate.value) {
					_push(`<dialog class="preview-market-dialog" aria-labelledby="preview-market-dialog-title" data-v-bfcb3b56><h2 id="preview-market-dialog-title" data-v-bfcb3b56>${ssrInterpolate(dialogMode.value === "report" ? unref(affiliateCopy).report : dialogMode.value === "gallery" ? unref(affiliateCopy).gallery : unref(affiliateCopy).contact)}</h2>`);
					if (dialogMode.value === "report") _push(`<form class="preview-market-form" data-v-bfcb3b56><p data-v-bfcb3b56>${ssrInterpolate(picked.value?.title)} · ${ssrInterpolate(unref(copy)("sample"))}</p><label class="preview-fields" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("details"))}<textarea rows="3" maxlength="400" required data-v-bfcb3b56>${ssrInterpolate(reportText.value)}</textarea></label><button class="preview-primary" type="submit"${ssrIncludeBooleanAttr(!reportText.value.trim()) ? " disabled" : ""} data-v-bfcb3b56>${ssrInterpolate(unref(copy)("send"))}</button></form>`);
					else if (dialogMode.value === "gallery") _push(`<div data-v-bfcb3b56><img${ssrRenderAttr("src", selectedArt.value)}${ssrRenderAttr("alt", `${picked.value?.title || ""} · ${unref(copy)("previewAsset")}`)} data-v-bfcb3b56><p data-v-bfcb3b56>${ssrInterpolate(unref(copy)("previewAsset"))}</p></div>`);
					else _push(`<div class="preview-market-note" data-v-bfcb3b56><p data-v-bfcb3b56><bdi data-v-bfcb3b56>${ssrInterpolate(offerDestination.value)}</bdi> · ${ssrInterpolate(unref(copy)("sample"))}</p><p data-v-bfcb3b56>${ssrInterpolate(unref(t)("affiliateMarketplace.destinationUnavailable"))}</p></div>`);
					_push(`<form method="dialog" class="preview-actions" data-v-bfcb3b56><button type="submit" data-v-bfcb3b56>${ssrInterpolate(unref(copy)("close"))}</button></form></dialog>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			}
			_push(`</section>`);
		};
	}
});
// src/preview/PreviewMarkets.vue
var _sfc_setup = PreviewMarkets_vue_vue_type_script_setup_true_lang_default.setup;
PreviewMarkets_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewMarkets.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewMarkets_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewMarkets_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-bfcb3b56"]]);
export { PreviewMarkets_default as default };
