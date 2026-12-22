import { computed, defineComponent, mergeProps, onMounted, reactive, ref, unref, useSSRContext, watch } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrLooseContain, ssrLooseEqual, ssrRenderAttr, ssrRenderAttrs, ssrRenderComponent, ssrRenderDynamicModel, ssrRenderList } from "vue/server-renderer";
import { U as api, V as _plugin_vue_export_helper_default, j as useSession, q as localeCode, tt as useI18n } from "../entry-server.js";
// src/i18n/affiliate-sources.ts
var affiliateSourceLocales = {
	th: {
		title: "แหล่งข้อมูล Affiliate",
		networks: "เครือข่าย",
		partners: "พาร์ตเนอร์",
		feeds: "ฟีด",
		destination: "โดเมนปลายทาง",
		sourceUrl: "URL ของฟีด",
		interval: "รอบเวลาที่ตั้งไว้ (นาที)",
		urlHint: "ใช้ HTTPS บนโดเมนที่อนุญาต ระบุเส้นทางสาธารณะ และเว้นข้อมูลเข้าสู่ระบบ พารามิเตอร์ และแฟรกเมนต์",
		enabled: "เปิดใช้งาน",
		parentDisabled: "เครือข่ายหรือพาร์ตเนอร์ยังปิดอยู่",
		needsNetwork: "สร้างเครือข่ายก่อนเพิ่มพาร์ตเนอร์",
		needsPartner: "สร้างพาร์ตเนอร์ก่อนเพิ่มฟีด",
		check: "ตรวจนโยบาย URL",
		history: "ประวัติการตรวจนโยบาย URL",
		policyHint: "ตรวจโดเมนและสถานะการเปิดใช้งานเท่านั้น การตรวจนี้จะไม่เชื่อมต่อเว็บไซต์หรือเรียกข้อมูลจากฟีด",
		validated: "ผ่านนโยบาย URL",
		blocked: "ไม่ผ่านนโยบาย URL",
		drafted: "สร้างรายการฉบับร่างแล้ว",
		failed: "ตรวจไม่สำเร็จ",
		noRuns: "ยังไม่มีผลตรวจนโยบาย URL"
	},
	en: {
		title: "Affiliate sources",
		networks: "Networks",
		partners: "Partners",
		feeds: "Feeds",
		destination: "Destination hostname",
		sourceUrl: "Feed URL",
		interval: "Configured interval (minutes)",
		urlHint: "Use HTTPS on an approved hostname and a public path. Omit credentials, query parameters and fragments.",
		enabled: "Enabled",
		parentDisabled: "Network or partner disabled",
		needsNetwork: "Create a network before adding partners.",
		needsPartner: "Create a partner before adding feeds.",
		check: "Check URL policy",
		history: "URL policy check history",
		policyHint: "This check verifies the hostnames and enabled settings. It does not contact the website or fetch the feed.",
		validated: "URL policy passed",
		blocked: "URL policy blocked",
		drafted: "Drafts created",
		failed: "Check failed",
		noRuns: "No URL policy checks recorded"
	},
	"zh-hans": {
		title: "联盟来源",
		networks: "网络",
		partners: "合作伙伴",
		feeds: "数据源",
		destination: "目标主机名",
		sourceUrl: "数据源网址",
		interval: "设置的间隔（分钟）",
		urlHint: "请在获准的主机名和公开路径上使用 HTTPS。请勿填写凭据、查询参数或片段。",
		enabled: "已启用",
		parentDisabled: "网络或合作伙伴已停用",
		needsNetwork: "请先创建网络，再添加合作伙伴。",
		needsPartner: "请先创建合作伙伴，再添加数据源。",
		check: "检查网址政策",
		history: "网址政策检查记录",
		policyHint: "此检查仅验证主机名和启用状态，不会连接网站或获取数据源内容。",
		validated: "网址政策检查通过",
		blocked: "网址政策已拦截",
		drafted: "已创建草稿",
		failed: "检查失败",
		noRuns: "尚无网址政策检查记录"
	},
	"zh-hant": {
		title: "聯盟來源",
		networks: "網路",
		partners: "合作夥伴",
		feeds: "資料來源",
		destination: "目標主機名稱",
		sourceUrl: "資料來源網址",
		interval: "設定的間隔（分鐘）",
		urlHint: "請在核准的主機名稱和公開路徑上使用 HTTPS。請勿填寫憑證、查詢參數或片段。",
		enabled: "已啟用",
		parentDisabled: "網路或合作夥伴已停用",
		needsNetwork: "請先建立網路，再新增合作夥伴。",
		needsPartner: "請先建立合作夥伴，再新增資料來源。",
		check: "檢查網址政策",
		history: "網址政策檢查記錄",
		policyHint: "此檢查僅驗證主機名稱和啟用狀態，不會連線網站或擷取資料來源內容。",
		validated: "網址政策檢查通過",
		blocked: "網址政策已封鎖",
		drafted: "已建立草稿",
		failed: "檢查失敗",
		noRuns: "尚無網址政策檢查記錄"
	},
	ja: {
		title: "アフィリエイトソース",
		networks: "ネットワーク",
		partners: "パートナー",
		feeds: "フィード",
		destination: "リンク先ホスト名",
		sourceUrl: "フィードURL",
		interval: "設定間隔（分）",
		urlHint: "承認済みホスト名の公開パスでHTTPSを使用してください。認証情報、クエリパラメーター、フラグメントは含めないでください。",
		enabled: "有効",
		parentDisabled: "ネットワークまたはパートナーが無効です",
		needsNetwork: "パートナーを追加する前にネットワークを作成してください。",
		needsPartner: "フィードを追加する前にパートナーを作成してください。",
		check: "URLポリシーを確認",
		history: "URLポリシーの確認履歴",
		policyHint: "この確認ではホスト名と有効状態のみを検証します。サイトへの接続やフィードの取得は行いません。",
		validated: "URLポリシーに合格",
		blocked: "URLポリシーでブロック",
		drafted: "下書きを作成しました",
		failed: "確認に失敗しました",
		noRuns: "URLポリシーの確認記録はありません"
	},
	ko: {
		title: "제휴 소스",
		networks: "네트워크",
		partners: "파트너",
		feeds: "피드",
		destination: "대상 호스트 이름",
		sourceUrl: "피드 URL",
		interval: "설정된 간격(분)",
		urlHint: "승인된 호스트 이름의 공개 경로에서 HTTPS를 사용하세요. 자격 증명, 쿼리 매개변수, 프래그먼트는 제외하세요.",
		enabled: "사용",
		parentDisabled: "네트워크 또는 파트너가 사용 중지됨",
		needsNetwork: "파트너를 추가하기 전에 네트워크를 만드세요.",
		needsPartner: "피드를 추가하기 전에 파트너를 만드세요.",
		check: "URL 정책 확인",
		history: "URL 정책 확인 기록",
		policyHint: "이 확인은 호스트 이름과 사용 설정만 검증합니다. 웹사이트에 연결하거나 피드를 가져오지 않습니다.",
		validated: "URL 정책 통과",
		blocked: "URL 정책 차단",
		drafted: "초안 생성됨",
		failed: "확인 실패",
		noRuns: "URL 정책 확인 기록이 없습니다"
	},
	id: {
		title: "Sumber afiliasi",
		networks: "Jaringan",
		partners: "Mitra",
		feeds: "Umpan",
		destination: "Nama host tujuan",
		sourceUrl: "URL umpan",
		interval: "Interval yang ditetapkan (menit)",
		urlHint: "Gunakan HTTPS pada host yang disetujui dan jalur publik. Jangan sertakan kredensial, parameter kueri, atau fragmen.",
		enabled: "Aktif",
		parentDisabled: "Jaringan atau mitra dinonaktifkan",
		needsNetwork: "Buat jaringan sebelum menambahkan mitra.",
		needsPartner: "Buat mitra sebelum menambahkan umpan.",
		check: "Periksa kebijakan URL",
		history: "Riwayat pemeriksaan kebijakan URL",
		policyHint: "Pemeriksaan ini hanya memvalidasi nama host dan status aktif. Situs tidak dihubungi dan umpan tidak diambil.",
		validated: "Kebijakan URL lolos",
		blocked: "Kebijakan URL diblokir",
		drafted: "Draf dibuat",
		failed: "Pemeriksaan gagal",
		noRuns: "Belum ada pemeriksaan kebijakan URL"
	},
	ms: {
		title: "Sumber afiliasi",
		networks: "Rangkaian",
		partners: "Rakan kongsi",
		feeds: "Suapan",
		destination: "Nama hos destinasi",
		sourceUrl: "URL suapan",
		interval: "Selang yang ditetapkan (minit)",
		urlHint: "Gunakan HTTPS pada hos yang diluluskan dan laluan awam. Jangan sertakan kelayakan, parameter pertanyaan atau fragmen.",
		enabled: "Didayakan",
		parentDisabled: "Rangkaian atau rakan kongsi dilumpuhkan",
		needsNetwork: "Cipta rangkaian sebelum menambah rakan kongsi.",
		needsPartner: "Cipta rakan kongsi sebelum menambah suapan.",
		check: "Semak dasar URL",
		history: "Sejarah semakan dasar URL",
		policyHint: "Semakan ini hanya mengesahkan nama hos dan tetapan didayakan. Laman web tidak dihubungi dan suapan tidak diambil.",
		validated: "Dasar URL lulus",
		blocked: "Dasar URL disekat",
		drafted: "Draf dicipta",
		failed: "Semakan gagal",
		noRuns: "Tiada semakan dasar URL direkodkan"
	},
	vi: {
		title: "Nguồn liên kết",
		networks: "Mạng lưới",
		partners: "Đối tác",
		feeds: "Nguồn cấp dữ liệu",
		destination: "Tên máy chủ đích",
		sourceUrl: "URL nguồn dữ liệu",
		interval: "Khoảng thời gian đã đặt (phút)",
		urlHint: "Dùng HTTPS trên máy chủ được phê duyệt và đường dẫn công khai. Không nhập thông tin xác thực, tham số truy vấn hoặc đoạn URL.",
		enabled: "Đã bật",
		parentDisabled: "Mạng lưới hoặc đối tác đã tắt",
		needsNetwork: "Tạo mạng lưới trước khi thêm đối tác.",
		needsPartner: "Tạo đối tác trước khi thêm nguồn dữ liệu.",
		check: "Kiểm tra chính sách URL",
		history: "Lịch sử kiểm tra chính sách URL",
		policyHint: "Kiểm tra này chỉ xác minh tên máy chủ và trạng thái bật. Không kết nối trang web hoặc tải nguồn dữ liệu.",
		validated: "URL đạt chính sách",
		blocked: "URL bị chính sách chặn",
		drafted: "Đã tạo bản nháp",
		failed: "Kiểm tra thất bại",
		noRuns: "Chưa có lần kiểm tra chính sách URL nào"
	},
	es: {
		title: "Fuentes de afiliación",
		networks: "Redes",
		partners: "Socios",
		feeds: "Fuentes de datos",
		destination: "Nombre de host de destino",
		sourceUrl: "URL de la fuente",
		interval: "Intervalo configurado (minutos)",
		urlHint: "Usa HTTPS en un host aprobado y una ruta pública. Omite credenciales, parámetros de consulta y fragmentos.",
		enabled: "Activado",
		parentDisabled: "La red o el socio está desactivado",
		needsNetwork: "Crea una red antes de añadir socios.",
		needsPartner: "Crea un socio antes de añadir fuentes.",
		check: "Comprobar política de URL",
		history: "Historial de comprobaciones de la política de URL",
		policyHint: "Esta comprobación solo valida los nombres de host y el estado de activación. No contacta con el sitio ni obtiene la fuente.",
		validated: "Política de URL aprobada",
		blocked: "URL bloqueada por la política",
		drafted: "Borradores creados",
		failed: "Error en la comprobación",
		noRuns: "No hay comprobaciones de la política de URL registradas"
	},
	pt: {
		title: "Fontes de afiliados",
		networks: "Redes",
		partners: "Parceiros",
		feeds: "Feeds",
		destination: "Nome do host de destino",
		sourceUrl: "URL do feed",
		interval: "Intervalo configurado (minutos)",
		urlHint: "Use HTTPS em um host aprovado e caminho público. Não inclua credenciais, parâmetros de consulta nem fragmentos.",
		enabled: "Ativado",
		parentDisabled: "A rede ou o parceiro está desativado",
		needsNetwork: "Crie uma rede antes de adicionar parceiros.",
		needsPartner: "Crie um parceiro antes de adicionar feeds.",
		check: "Verificar política de URL",
		history: "Histórico de verificações da política de URL",
		policyHint: "Esta verificação valida apenas os nomes de host e o estado de ativação. Não acessa o site nem busca o feed.",
		validated: "Política de URL aprovada",
		blocked: "URL bloqueada pela política",
		drafted: "Rascunhos criados",
		failed: "Falha na verificação",
		noRuns: "Nenhuma verificação da política de URL foi registrada"
	},
	fr: {
		title: "Sources d’affiliation",
		networks: "Réseaux",
		partners: "Partenaires",
		feeds: "Flux",
		destination: "Nom d’hôte de destination",
		sourceUrl: "URL du flux",
		interval: "Intervalle configuré (minutes)",
		urlHint: "Utilisez HTTPS sur un nom d’hôte approuvé et un chemin public. N’incluez ni identifiants, ni paramètres de requête, ni fragment.",
		enabled: "Activé",
		parentDisabled: "Le réseau ou le partenaire est désactivé",
		needsNetwork: "Créez un réseau avant d’ajouter des partenaires.",
		needsPartner: "Créez un partenaire avant d’ajouter des flux.",
		check: "Vérifier la règle URL",
		history: "Historique des vérifications de la règle URL",
		policyHint: "Cette vérification valide uniquement les noms d’hôte et l’état d’activation. Elle ne contacte pas le site et ne récupère pas le flux.",
		validated: "Règle URL respectée",
		blocked: "URL bloquée par la règle",
		drafted: "Brouillons créés",
		failed: "Échec de la vérification",
		noRuns: "Aucune vérification de la règle URL enregistrée"
	},
	de: {
		title: "Affiliate-Quellen",
		networks: "Netzwerke",
		partners: "Partner",
		feeds: "Feeds",
		destination: "Zielhostname",
		sourceUrl: "Feed-URL",
		interval: "Eingestelltes Intervall (Minuten)",
		urlHint: "Verwende HTTPS auf einem genehmigten Hostnamen und einem öffentlichen Pfad. Keine Zugangsdaten, Abfrageparameter oder Fragmente angeben.",
		enabled: "Aktiviert",
		parentDisabled: "Netzwerk oder Partner ist deaktiviert",
		needsNetwork: "Erstelle zuerst ein Netzwerk, bevor du Partner hinzufügst.",
		needsPartner: "Erstelle zuerst einen Partner, bevor du Feeds hinzufügst.",
		check: "URL-Richtlinie prüfen",
		history: "Prüfverlauf der URL-Richtlinie",
		policyHint: "Diese Prüfung kontrolliert nur Hostnamen und Aktivierung. Sie kontaktiert die Website nicht und ruft keine Feed-Daten ab.",
		validated: "URL-Richtlinie bestanden",
		blocked: "Durch URL-Richtlinie blockiert",
		drafted: "Entwürfe erstellt",
		failed: "Prüfung fehlgeschlagen",
		noRuns: "Keine Prüfungen der URL-Richtlinie erfasst"
	},
	ar: {
		title: "مصادر التسويق بالعمولة",
		networks: "الشبكات",
		partners: "الشركاء",
		feeds: "الخلاصات",
		destination: "اسم مضيف الوجهة",
		sourceUrl: "رابط الخلاصة",
		interval: "الفاصل المحدد (بالدقائق)",
		urlHint: "استخدم HTTPS على اسم مضيف معتمد ومسار عام. لا تُدرج بيانات اعتماد أو معاملات استعلام أو أجزاء الرابط.",
		enabled: "مفعّل",
		parentDisabled: "الشبكة أو الشريك معطّل",
		needsNetwork: "أنشئ شبكة قبل إضافة الشركاء.",
		needsPartner: "أنشئ شريكًا قبل إضافة الخلاصات.",
		check: "تحقق من سياسة الرابط",
		history: "سجل التحقق من سياسة الرابط",
		policyHint: "يتحقق هذا الفحص من أسماء المضيفين وحالة التفعيل فقط. لا يتصل بالموقع ولا يجلب بيانات الخلاصة.",
		validated: "اجتاز سياسة الرابط",
		blocked: "حُظر وفق سياسة الرابط",
		drafted: "أُنشئت المسودات",
		failed: "فشل التحقق",
		noRuns: "لم تُسجَّل عمليات تحقق من سياسة الرابط"
	}
};
// src/components/AffiliateSources.vue?vue&type=script&setup=true&lang.ts
var pageSize$1 = 10;
var AffiliateSources_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AffiliateSources",
	__ssrInlineRender: true,
	setup(__props) {
		const { t: global, locale } = useI18n({ useScope: "global" });
		const { t } = useI18n({
			useScope: "local",
			missingWarn: false,
			fallbackWarn: false,
			messages: affiliateSourceLocales
		});
		useSession();
		const kinds = [
			"networks",
			"partners",
			"feeds"
		];
		const kind = ref("networks");
		const sources = ref();
		const draft = ref();
		ref();
		ref();
		const requested = ref(false);
		const loading = ref(false);
		const saving = ref(false);
		const checking = ref();
		const busy = computed(() => loading.value || saving.value || checking.value !== void 0);
		const error = ref("");
		const notice = ref("");
		const search = ref("");
		const status = ref("all");
		const page = ref(1);
		const histories = ref({});
		ref(0);
		const networks = computed(() => sources.value?.networks ?? []);
		const partners = computed(() => sources.value?.partners ?? []);
		const networksById = computed(() => new Map(networks.value.map((row) => [row.id, row])));
		const partnersById = computed(() => new Map(partners.value.map((row) => [row.id, row])));
		function feedHost(value) {
			try {
				return new URL(value).hostname;
			} catch {
				return "";
			}
		}
		const rows = computed(() => {
			if (!sources.value) return [];
			switch (kind.value) {
				case "networks": return networks.value.map((row) => ({
					kind: "networks",
					...row,
					label: row.name,
					info: "",
					parentDisabled: false
				}));
				case "partners": return partners.value.map((row) => {
					const network = networksById.value.get(row.network_id);
					return {
						kind: "partners",
						...row,
						label: row.name,
						info: [network?.name, row.destination_host].filter(Boolean).join(" · "),
						parentDisabled: !network?.enabled
					};
				});
				default: return sources.value.feeds.map((row) => {
					const partner = partnersById.value.get(row.partner_id);
					const network = partner ? networksById.value.get(partner.network_id) : void 0;
					return {
						kind: "feeds",
						...row,
						label: `${global(`affiliateAdmin.${row.type}`)} #${row.id}`,
						info: [partner?.name, feedHost(row.source_url)].filter(Boolean).join(" · "),
						parentDisabled: !partner?.enabled || !network?.enabled,
						lastCheck: sources.value?.latest_policy_checks[row.id],
						history: histories.value[row.id]
					};
				});
			}
		});
		const filteredRows = computed(() => {
			const term = search.value.trim().toLocaleLowerCase();
			return rows.value.filter((row) => (status.value === "all" || row.enabled === (status.value === "enabled")) && `${row.label} ${row.info}`.toLocaleLowerCase().includes(term));
		});
		const pages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize$1)));
		const visibleRows = computed(() => filteredRows.value.slice((page.value - 1) * pageSize$1, page.value * pageSize$1));
		const prerequisite = computed(() => {
			if (kind.value === "partners" && !networks.value.length) return t("needsNetwork");
			if (kind.value === "feeds" && !partners.value.length) return t("needsPartner");
			return "";
		});
		const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
			dateStyle: "medium",
			timeStyle: "short"
		}));
		watch([
			kind,
			search,
			status
		], () => {
			page.value = 1;
		});
		watch(pages, (total) => {
			page.value = Math.min(page.value, total);
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<section${ssrRenderAttrs(mergeProps({
				id: "affiliate-sources",
				class: "source-panel",
				tabindex: "-1",
				"aria-labelledby": "affiliate-sources-title"
			}, _attrs))} data-v-25752ad3><div class="source-controls" data-v-25752ad3><h2 id="affiliate-sources-title" data-v-25752ad3>${ssrInterpolate(unref(t)("title"))}</h2><button type="button" class="secondary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(global)(requested.value ? "affiliateAdmin.refresh" : "adminCenter.openManager"))}</button></div>`);
			if (loading.value) _push(`<p role="status" data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.loading"))}</p>`);
			else _push(`<!---->`);
			if (error.value) _push(`<p role="alert" data-v-25752ad3>${ssrInterpolate(error.value)}</p>`);
			else _push(`<!---->`);
			if (notice.value) _push(`<p role="status" data-v-25752ad3>${ssrInterpolate(notice.value)}</p>`);
			else _push(`<!---->`);
			if (sources.value) {
				_push(`<!--[--><div class="source-controls" role="group"${ssrRenderAttr("aria-label", unref(t)("title"))} data-v-25752ad3><!--[-->`);
				ssrRenderList(kinds, (item) => {
					_push(`<button type="button" class="secondary"${ssrRenderAttr("aria-pressed", kind.value === item)}${ssrIncludeBooleanAttr(busy.value || Boolean(draft.value)) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(t)(item))}</button>`);
				});
				_push(`<!--]--></div>`);
				if (kind.value === "feeds") _push(`<p class="muted" data-v-25752ad3>${ssrInterpolate(unref(t)("policyHint"))}</p>`);
				else _push(`<!---->`);
				_push(`<div class="source-controls" data-v-25752ad3><label data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.search"))}<input${ssrRenderAttr("value", search.value)} type="search" data-v-25752ad3></label><label data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.field.status"))} <select data-v-25752ad3><option value="all" data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, "all") : ssrLooseEqual(status.value, "all")) ? " selected" : ""}>${ssrInterpolate(unref(global)("adminCenter.all"))}</option><option value="enabled" data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, "enabled") : ssrLooseEqual(status.value, "enabled")) ? " selected" : ""}>${ssrInterpolate(unref(t)("enabled"))}</option><option value="disabled" data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(status.value) ? ssrLooseContain(status.value, "disabled") : ssrLooseEqual(status.value, "disabled")) ? " selected" : ""}>${ssrInterpolate(unref(global)("adminCenter.status.disabled"))}</option></select></label><button type="button"${ssrIncludeBooleanAttr(busy.value || Boolean(draft.value) || Boolean(prerequisite.value)) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.create"))}</button></div>`);
				if (prerequisite.value) _push(`<p class="muted" data-v-25752ad3>${ssrInterpolate(prerequisite.value)}</p>`);
				else _push(`<!---->`);
				if (draft.value) {
					_push(`<form${ssrRenderAttr("aria-label", draft.value.id ? unref(global)("affiliateAdmin.edit") : unref(global)("adminCenter.create"))} data-v-25752ad3><fieldset${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-25752ad3><legend data-v-25752ad3>${ssrInterpolate(draft.value.id ? unref(global)("affiliateAdmin.edit") : unref(global)("adminCenter.create"))}</legend>`);
					if (draft.value.kind !== "feeds") _push(`<label data-v-25752ad3>${ssrInterpolate(unref(global)("affiliateAdmin.name"))} <input${ssrRenderAttr("value", draft.value.fields.name)} name="name" required maxlength="120" data-v-25752ad3></label>`);
					else _push(`<!---->`);
					if (draft.value.kind === "partners") {
						_push(`<!--[--><label data-v-25752ad3>${ssrInterpolate(unref(t)("networks"))}<select name="network_id" required data-v-25752ad3><!--[-->`);
						ssrRenderList(networks.value, (network) => {
							_push(`<option${ssrRenderAttr("value", network.id)} data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(draft.value.fields.network_id) ? ssrLooseContain(draft.value.fields.network_id, network.id) : ssrLooseEqual(draft.value.fields.network_id, network.id)) ? " selected" : ""}>${ssrInterpolate(network.name)}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-25752ad3>${ssrInterpolate(unref(t)("destination"))}<input${ssrRenderAttr("value", draft.value.fields.destination_host)} name="destination_host" required maxlength="253" dir="ltr" autocapitalize="none" spellcheck="false" data-v-25752ad3></label><!--]-->`);
					} else _push(`<!---->`);
					if (draft.value.kind === "feeds") {
						_push(`<!--[--><label data-v-25752ad3>${ssrInterpolate(unref(t)("partners"))}<select name="partner_id" required data-v-25752ad3><!--[-->`);
						ssrRenderList(partners.value, (partner) => {
							_push(`<option${ssrRenderAttr("value", partner.id)} data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(draft.value.fields.partner_id) ? ssrLooseContain(draft.value.fields.partner_id, partner.id) : ssrLooseEqual(draft.value.fields.partner_id, partner.id)) ? " selected" : ""}>${ssrInterpolate(networksById.value.get(partner.network_id)?.name)} · ${ssrInterpolate(partner.name)}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-25752ad3>${ssrInterpolate(unref(global)("affiliateAdmin.type"))}<select name="type" data-v-25752ad3><option value="gear" data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(draft.value.fields.type) ? ssrLooseContain(draft.value.fields.type, "gear") : ssrLooseEqual(draft.value.fields.type, "gear")) ? " selected" : ""}>${ssrInterpolate(unref(global)("affiliateAdmin.gear"))}</option><option value="membership" data-v-25752ad3${ssrIncludeBooleanAttr(Array.isArray(draft.value.fields.type) ? ssrLooseContain(draft.value.fields.type, "membership") : ssrLooseEqual(draft.value.fields.type, "membership")) ? " selected" : ""}>${ssrInterpolate(unref(global)("affiliateAdmin.membership"))}</option></select></label><label data-v-25752ad3>${ssrInterpolate(unref(t)("sourceUrl"))} <input${ssrRenderAttr("value", draft.value.fields.source_url)} name="source_url" type="url" required maxlength="2048" dir="ltr" aria-describedby="affiliate-source-url-hint" autocapitalize="none" spellcheck="false" data-v-25752ad3><small id="affiliate-source-url-hint" data-v-25752ad3>${ssrInterpolate(unref(t)("urlHint"))}</small></label><label data-v-25752ad3>${ssrInterpolate(unref(t)("interval"))}<input${ssrRenderAttr("value", draft.value.fields.interval_minutes)} name="interval_minutes" type="number" required min="15" max="43200" step="1" data-v-25752ad3></label><!--]-->`);
					} else _push(`<!---->`);
					_push(`<label class="checkbox" data-v-25752ad3><input${ssrRenderDynamicModel("checkbox", draft.value.fields.enabled, void 0)} name="enabled" type="checkbox" data-v-25752ad3>${ssrInterpolate(unref(t)("enabled"))}</label><div class="source-controls" data-v-25752ad3><button type="submit" data-v-25752ad3>${ssrInterpolate(unref(global)("affiliateAdmin.save"))}</button><button type="button" class="secondary" data-v-25752ad3>${ssrInterpolate(unref(global)("affiliateAdmin.cancel"))}</button></div></fieldset></form>`);
				} else _push(`<!---->`);
				if (visibleRows.value.length) {
					_push(`<ul class="source-list" data-v-25752ad3><!--[-->`);
					ssrRenderList(visibleRows.value, (row) => {
						_push(`<li${ssrRenderAttr("data-source-id", row.id)} data-v-25752ad3><div class="source-controls source-row" data-v-25752ad3><div data-v-25752ad3><strong data-v-25752ad3>${ssrInterpolate(row.label)}</strong>`);
						if (row.info) _push(`<p class="muted" data-v-25752ad3>${ssrInterpolate(row.info)}</p>`);
						else _push(`<!---->`);
						_push(`<p data-v-25752ad3>${ssrInterpolate(row.enabled ? unref(t)("enabled") : unref(global)("adminCenter.status.disabled"))}`);
						if (row.enabled && row.parentDisabled) _push(`<!--[--> · ${ssrInterpolate(unref(t)("parentDisabled"))}<!--]-->`);
						else _push(`<!---->`);
						_push(`</p></div><div class="source-controls" data-v-25752ad3><button type="button" class="secondary"${ssrIncludeBooleanAttr(busy.value || Boolean(draft.value)) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(global)("affiliateAdmin.edit"))}</button>`);
						if (row.kind === "feeds") _push(`<button type="button" class="secondary"${ssrIncludeBooleanAttr(busy.value || Boolean(draft.value)) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(t)("check"))}</button>`);
						else _push(`<!---->`);
						_push(`</div></div>`);
						if (row.kind === "feeds") {
							_push(`<details data-v-25752ad3><summary data-v-25752ad3>${ssrInterpolate(unref(t)("history"))} `);
							if (row.lastCheck) _push(`<!--[--> · ${ssrInterpolate(unref(t)(row.lastCheck.outcome))} · ${ssrInterpolate(dateFormat.value.format(new Date(row.lastCheck.created_at)))}<!--]-->`);
							else _push(`<!---->`);
							_push(`</summary>`);
							if (row.history?.loading) _push(`<p role="status" data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.loading"))}</p>`);
							else _push(`<!---->`);
							if (row.history?.retry) _push(`<div class="source-controls" data-v-25752ad3><p role="alert" data-v-25752ad3>${ssrInterpolate(row.history.error)}</p><button type="button" class="secondary" data-v-25752ad3>${ssrInterpolate(unref(global)("ui.retry"))}</button></div>`);
							else _push(`<!---->`);
							if (row.history?.page?.checks.length) {
								_push(`<ul data-v-25752ad3><!--[-->`);
								ssrRenderList(row.history.page.checks, (run) => {
									_push(`<li${ssrRenderAttr("data-policy-check-id", run.id)} data-v-25752ad3><time${ssrRenderAttr("datetime", run.created_at)} data-v-25752ad3>${ssrInterpolate(dateFormat.value.format(new Date(run.created_at)))}</time> · ${ssrInterpolate(unref(t)(run.outcome))}</li>`);
								});
								_push(`<!--]--></ul>`);
							} else if (row.history?.page && !row.history.loading && !row.history.retry) _push(`<p class="muted" data-v-25752ad3>${ssrInterpolate(unref(t)("noRuns"))}</p>`);
							else _push(`<!---->`);
							if (row.history?.page && (row.history.cursors.length > 1 || row.history.page.next_before_id)) _push(`<div class="source-controls" data-v-25752ad3><button type="button" class="secondary"${ssrRenderAttr("aria-disabled", row.history.loading || row.history.cursors.length === 1)} data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.previous"))}</button><span role="status" data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.page"))} ${ssrInterpolate(row.history.cursors.length)}</span><button type="button" class="secondary"${ssrRenderAttr("aria-disabled", row.history.loading || !row.history.page.next_before_id)} data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.next"))}</button></div>`);
							else _push(`<!---->`);
							_push(`</details>`);
						} else _push(`<!---->`);
						_push(`</li>`);
					});
					_push(`<!--]--></ul>`);
				} else _push(`<p data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.empty"))}</p>`);
				if (pages.value > 1) _push(`<div class="source-controls" data-v-25752ad3><button type="button" class="secondary"${ssrIncludeBooleanAttr(page.value === 1) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.previous"))}</button><span data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.page"))} ${ssrInterpolate(page.value)} / ${ssrInterpolate(pages.value)}</span><button type="button" class="secondary"${ssrIncludeBooleanAttr(page.value === pages.value) ? " disabled" : ""} data-v-25752ad3>${ssrInterpolate(unref(global)("adminCenter.next"))}</button></div>`);
				else _push(`<!---->`);
				_push(`<!--]-->`);
			} else _push(`<!---->`);
			_push(`</section>`);
		};
	}
});
// src/components/AffiliateSources.vue
var _sfc_setup$1 = AffiliateSources_vue_vue_type_script_setup_true_lang_default.setup;
AffiliateSources_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/components/AffiliateSources.vue");
	return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
var AffiliateSources_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AffiliateSources_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-25752ad3"]]);
// src/i18n/affiliate-price.ts
var affiliatePriceLocales = {
	th: {
		open: "เสนอเปลี่ยนราคา",
		current: "ราคาปัจจุบัน (หน่วยย่อย)",
		proposed: "ราคาที่เสนอ (หน่วยย่อย)",
		previous: "ราคาเมื่อส่งตรวจ (หน่วยย่อย)",
		input: "ราคาใหม่ (หน่วยย่อย)",
		approval: "ราคาหน้าร้านจะเปลี่ยนเมื่อผู้อนุมัติอีกบัญชีอนุมัติเท่านั้น เมื่ออนุมัติ ระบบจะลบราคาเปรียบเทียบและส่วนลดเดิม",
		submit: "ส่งราคาตรวจสอบ",
		submitted: "ส่งราคาตรวจสอบแล้ว ราคาหน้าร้านยังเท่าเดิม"
	},
	en: {
		open: "Propose price change",
		current: "Current price (minor units)",
		proposed: "Proposed price (minor units)",
		previous: "Price at submission (minor units)",
		input: "New price (minor units)",
		approval: "The storefront price changes after a separate approver approves the proposal. Approval clears the existing comparison price and discount.",
		submit: "Submit price for review",
		submitted: "Price submitted for review. The storefront price is unchanged."
	},
	"zh-hans": {
		open: "提议调整价格",
		current: "当前价格（最小货币单位）",
		proposed: "建议价格（最小货币单位）",
		previous: "提交时的价格（最小货币单位）",
		input: "新价格（最小货币单位）",
		approval: "另一名审核人批准后，商城价格才会变更。批准后将清除原有的对比价和折扣。",
		submit: "提交价格审核",
		submitted: "价格已提交审核。商城价格保持不变。"
	},
	"zh-hant": {
		open: "提議調整價格",
		current: "目前價格（最小貨幣單位）",
		proposed: "建議價格（最小貨幣單位）",
		previous: "送審時的價格（最小貨幣單位）",
		input: "新價格（最小貨幣單位）",
		approval: "由另一位審核人核准後，商店價格才會變更。核准後將清除原有的比較價與折扣。",
		submit: "送審價格",
		submitted: "價格已送審。商店價格維持原價。"
	},
	ja: {
		open: "価格変更を提案",
		current: "現在の価格（最小通貨単位）",
		proposed: "提案価格（最小通貨単位）",
		previous: "申請時の価格（最小通貨単位）",
		input: "新しい価格（最小通貨単位）",
		approval: "別の担当者の承認後にストア価格が変わります。承認すると、既存の比較価格と割引が削除されます。",
		submit: "価格を審査に提出",
		submitted: "価格を審査に提出しました。ストア価格は引き続き現在の価格です。"
	},
	ko: {
		open: "가격 변경 제안",
		current: "현재 가격(최소 통화 단위)",
		proposed: "제안 가격(최소 통화 단위)",
		previous: "제출 당시 가격(최소 통화 단위)",
		input: "새 가격(최소 통화 단위)",
		approval: "다른 승인자가 승인하면 스토어 가격이 바뀝니다. 승인 시 기존 비교 가격과 할인이 삭제됩니다.",
		submit: "가격 검토 요청",
		submitted: "가격 검토를 요청했습니다. 스토어 가격은 그대로 유지됩니다."
	},
	id: {
		open: "Usulkan perubahan harga",
		current: "Harga saat ini (satuan terkecil)",
		proposed: "Harga usulan (satuan terkecil)",
		previous: "Harga saat diajukan (satuan terkecil)",
		input: "Harga baru (satuan terkecil)",
		approval: "Harga di toko berubah setelah disetujui oleh peninjau lain. Persetujuan menghapus harga pembanding dan diskon yang ada.",
		submit: "Ajukan harga untuk ditinjau",
		submitted: "Harga telah diajukan untuk ditinjau. Harga di toko tetap sama."
	},
	ms: {
		open: "Cadangkan perubahan harga",
		current: "Harga semasa (unit terkecil)",
		proposed: "Harga cadangan (unit terkecil)",
		previous: "Harga semasa dihantar (unit terkecil)",
		input: "Harga baharu (unit terkecil)",
		approval: "Harga di kedai berubah selepas diluluskan oleh pelulus lain. Kelulusan membuang harga perbandingan dan diskaun sedia ada.",
		submit: "Hantar harga untuk semakan",
		submitted: "Harga telah dihantar untuk semakan. Harga di kedai kekal sama."
	},
	vi: {
		open: "Đề xuất đổi giá",
		current: "Giá hiện tại (đơn vị tiền tệ nhỏ nhất)",
		proposed: "Giá đề xuất (đơn vị tiền tệ nhỏ nhất)",
		previous: "Giá khi gửi duyệt (đơn vị tiền tệ nhỏ nhất)",
		input: "Giá mới (đơn vị tiền tệ nhỏ nhất)",
		approval: "Giá trên cửa hàng chỉ thay đổi sau khi một người khác phê duyệt. Khi phê duyệt, giá so sánh và mức giảm hiện có sẽ bị xóa.",
		submit: "Gửi giá để xét duyệt",
		submitted: "Đã gửi giá để xét duyệt. Giá trên cửa hàng vẫn giữ nguyên."
	},
	es: {
		open: "Proponer un cambio de precio",
		current: "Precio actual (unidades menores)",
		proposed: "Precio propuesto (unidades menores)",
		previous: "Precio al enviar la propuesta (unidades menores)",
		input: "Nuevo precio (unidades menores)",
		approval: "El precio de la tienda cambia cuando otra persona aprueba la propuesta. La aprobación elimina el precio de referencia y el descuento vigentes.",
		submit: "Enviar precio a revisión",
		submitted: "Precio enviado a revisión. El precio de la tienda sigue igual."
	},
	pt: {
		open: "Propor alteração de preço",
		current: "Preço atual (unidades menores)",
		proposed: "Preço proposto (unidades menores)",
		previous: "Preço no envio (unidades menores)",
		input: "Novo preço (unidades menores)",
		approval: "O preço na loja muda após a aprovação por outra pessoa. A aprovação remove o preço de referência e o desconto atuais.",
		submit: "Enviar preço para análise",
		submitted: "Preço enviado para análise. O preço na loja continua igual."
	},
	fr: {
		open: "Proposer un changement de prix",
		current: "Prix actuel (unités monétaires mineures)",
		proposed: "Prix proposé (unités monétaires mineures)",
		previous: "Prix lors de la soumission (unités monétaires mineures)",
		input: "Nouveau prix (unités monétaires mineures)",
		approval: "Le prix en boutique change après validation par une autre personne. La validation efface le prix de référence et la remise en cours.",
		submit: "Soumettre le prix à validation",
		submitted: "Prix soumis à validation. Le prix en boutique reste identique."
	},
	de: {
		open: "Preisänderung vorschlagen",
		current: "Aktueller Preis (kleinste Währungseinheit)",
		proposed: "Preisvorschlag (kleinste Währungseinheit)",
		previous: "Preis bei Einreichung (kleinste Währungseinheit)",
		input: "Neuer Preis (kleinste Währungseinheit)",
		approval: "Der Preis im Shop ändert sich nach Freigabe durch eine andere Person. Die Freigabe entfernt den bisherigen Vergleichspreis und Rabatt.",
		submit: "Preis zur Prüfung einreichen",
		submitted: "Preis zur Prüfung eingereicht. Der Preis im Shop bleibt unverändert."
	},
	ar: {
		open: "اقتراح تغيير السعر",
		current: "السعر الحالي (أصغر وحدة نقدية)",
		proposed: "السعر المقترح (أصغر وحدة نقدية)",
		previous: "السعر وقت الإرسال (أصغر وحدة نقدية)",
		input: "السعر الجديد (أصغر وحدة نقدية)",
		approval: "يتغير سعر المتجر بعد موافقة شخص آخر على الاقتراح. تؤدي الموافقة إلى إزالة سعر المقارنة والخصم الحاليين.",
		submit: "إرسال السعر للمراجعة",
		submitted: "أُرسل السعر للمراجعة. سعر المتجر ما زال كما هو."
	}
};
// src/pages/AffiliateAdmin.vue?vue&type=script&setup=true&lang.ts
var maxPriceMinor = 10 ** 12;
var pageSize = 10;
var AffiliateAdmin_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "AffiliateAdmin",
	__ssrInlineRender: true,
	setup(__props) {
		const reviewStates = [
			"pending",
			"approved",
			"rejected",
			"superseded"
		];
		const policyLabels = {
			allowed: "linkAllowed",
			blocked: "linkBlocked",
			unchecked: "linkUnchecked"
		};
		const stateLabels = {
			draft: "stateDraft",
			published: "statePublished",
			archived: "stateArchived"
		};
		const statGroups = [
			{
				title: "type",
				labels: {
					gear: "gear",
					membership: "membership"
				}
			},
			{
				title: "status",
				labels: stateLabels
			},
			{
				title: "linkPolicy",
				labels: policyLabels
			}
		];
		function blankOffer() {
			return {
				id: 0,
				type: "gear",
				provider_name: "",
				provider_product_id: "",
				title: "",
				category: "",
				brand: null,
				merchant: "",
				description: "",
				price_minor: null,
				currency: null,
				original_price_minor: null,
				discount_percent: null,
				availability: "unknown",
				availability_checked_at: null,
				region: "",
				platforms: [],
				specifications: {},
				features: [],
				subscription_period: null,
				renewal_terms: null,
				cancellation_info: null,
				source_name: "",
				source_url: "",
				last_updated: "",
				destination_url: "",
				image_url: null,
				image_rights_note: null,
				image_rights_source_url: null,
				image_rights_checked_at: null,
				image_rights_expires_at: null,
				state: "draft"
			};
		}
		const { t, locale } = useI18n();
		const session = useSession();
		const permissions = computed(() => session.account?.permissions ?? []);
		const canCatalog = computed(() => permissions.value.includes("catalog"));
		const canPublish = computed(() => permissions.value.includes("publish"));
		const offers = ref([]);
		const catalogLoaded = ref(false);
		let catalogRequest = 0;
		const reviews = ref([]);
		const reviewState = ref("pending");
		const selectedReview = ref();
		const selectedReviewId = ref();
		const editingId = ref();
		const editingPriceId = ref();
		const newPrice = ref("");
		const form = reactive(blankOffer());
		const platformsText = ref("");
		const featuresText = ref("");
		const specificationsText = ref("");
		const rejectionReason = ref("");
		const busy = ref(false);
		const saving = ref(false);
		const error = ref("");
		const notice = ref("");
		const reviewError = ref("");
		const copyKeys = [
			"title",
			"subtitle",
			"access",
			"offers",
			"queue",
			"newOffer",
			"edit",
			"type",
			"gear",
			"membership",
			"provider",
			"providerId",
			"name",
			"category",
			"brand",
			"merchant",
			"description",
			"price",
			"currency",
			"original",
			"discount",
			"availability",
			"available",
			"limited",
			"unavailable",
			"unknown",
			"availabilityChecked",
			"region",
			"platforms",
			"specs",
			"features",
			"period",
			"renewal",
			"cancellation",
			"sourceName",
			"sourceUrl",
			"lastUpdated",
			"destination",
			"image",
			"rightsNote",
			"rightsUrl",
			"rightsChecked",
			"rightsExpires",
			"save",
			"create",
			"submit",
			"archive",
			"status",
			"stateDraft",
			"statePublished",
			"stateArchived",
			"noOffers",
			"noReviews",
			"review",
			"approve",
			"reject",
			"reason",
			"selfBlock",
			"changed",
			"refresh",
			"required",
			"priceCurrencyRequired",
			"availabilityTimeRequired",
			"imageRightsRequired",
			"saved",
			"submitted",
			"decided",
			"archived",
			"imageRightsHelp",
			"sourceEvidence",
			"cancel",
			"linkPolicy",
			"linkAllowed",
			"linkBlocked",
			"linkUnchecked",
			"linkScope"
		];
		const copy = computed(() => Object.fromEntries(copyKeys.map((key) => [key, t(`affiliateAdmin.${key}`)])));
		const priceCopy = computed(() => affiliatePriceLocales[localeCode(locale.value)] ?? affiliatePriceLocales.th);
		const priceNumbers = computed(() => new Intl.NumberFormat(locale.value));
		function displayPrice(price, currency) {
			return price === null || !currency ? "—" : `${priceNumbers.value.format(price)} ${currency}`;
		}
		function isPricedPublished(offer) {
			return offer.state === "published" && Number.isSafeInteger(offer.price_minor) && Boolean(offer.currency);
		}
		function validNewPrice(price, current) {
			return typeof price === "number" && Number.isSafeInteger(price) && price > 0 && price <= maxPriceMinor && price !== current;
		}
		const priceReview = computed(() => {
			const detail = selectedReview.value;
			if (typeof detail?.proposed_price_minor !== "number" || typeof detail.previous_price_minor !== "number") return;
			return {
				current: detail.draft.price_minor,
				previous: detail.previous_price_minor,
				proposed: detail.proposed_price_minor,
				currency: detail.draft.currency
			};
		});
		function linkInfo(url, allowed) {
			try {
				const parsed = new URL(url);
				if (parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.port) return {
					host: parsed.hostname,
					policy: allowed === true ? "allowed" : allowed === false ? "blocked" : "unchecked"
				};
			} catch {}
			return {
				host: "—",
				policy: "blocked"
			};
		}
		function offerLinks(offer) {
			const source = linkInfo(offer.source_url, offer.source_allowed);
			const destination = linkInfo(offer.destination_url, offer.destination_allowed);
			return {
				source,
				destination,
				policy: source.policy === "blocked" || destination.policy === "blocked" ? "blocked" : source.policy === "allowed" && destination.policy === "allowed" ? "allowed" : "unchecked"
			};
		}
		const reviewLinks = computed(() => selectedReview.value && offerLinks(selectedReview.value.draft));
		const providers = computed(() => [...new Set(offers.value.map((offer) => offer.provider_name))].sort());
		const filters = reactive({
			search: "",
			provider: "",
			state: "",
			policy: ""
		});
		const offerPage = ref(1);
		const catalogRows = computed(() => offers.value.map((offer) => ({
			offer,
			...offerLinks(offer)
		})));
		const filteredRows = computed(() => {
			const search = filters.search.trim().toLowerCase();
			return catalogRows.value.filter(({ offer, source, destination, policy }) => (!filters.provider || offer.provider_name === filters.provider) && (!filters.state || offer.state === filters.state) && (!filters.policy || policy === filters.policy) && (!search || [
				offer.title,
				offer.merchant,
				offer.provider_name,
				offer.provider_product_id,
				source.host,
				destination.host
			].some((value) => value.toLowerCase().includes(search))));
		});
		const offerStats = computed(() => {
			const counts = {
				gear: 0,
				membership: 0,
				draft: 0,
				published: 0,
				archived: 0,
				allowed: 0,
				blocked: 0,
				unchecked: 0
			};
			for (const { offer, policy } of filteredRows.value) {
				counts[offer.type]++;
				counts[offer.state]++;
				counts[policy]++;
			}
			return counts;
		});
		const pageCount = computed(() => Math.ceil(filteredRows.value.length / pageSize));
		const pageRows = computed(() => filteredRows.value.slice((offerPage.value - 1) * pageSize, offerPage.value * pageSize));
		watch(filters, () => {
			offerPage.value = 1;
		});
		watch(offers, () => {
			if (!providers.value.includes(filters.provider)) filters.provider = "";
			offerPage.value = Math.min(offerPage.value, Math.max(1, pageCount.value));
		});
		function labelReviewState(state) {
			return reviewStates.includes(state) ? t(`adminCenter.status.${state}`) : state;
		}
		async function load() {
			busy.value = true;
			error.value = "";
			editingPriceId.value = void 0;
			newPrice.value = "";
			selectedReview.value = void 0;
			selectedReviewId.value = void 0;
			reviewError.value = "";
			const tasks = [];
			catalogLoaded.value = false;
			const request = ++catalogRequest;
			if (canCatalog.value) tasks.push(api("affiliate/staff/offers").then((result) => {
				if (request !== catalogRequest) return;
				offers.value = result.offers;
				catalogLoaded.value = true;
			}));
			if (canPublish.value) tasks.push(api(`affiliate/staff/reviews?state=${reviewState.value}`).then((result) => {
				reviews.value = result.reviews;
			}));
			try {
				await Promise.all(tasks);
			} catch (failure) {
				error.value = failure.message;
			} finally {
				busy.value = false;
			}
		}
		onMounted(() => {
			if (canCatalog.value || canPublish.value) load();
		});
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<div${ssrRenderAttrs(mergeProps({ class: "affiliate-admin" }, _attrs))} data-v-2e3f9ec3><header class="admin-heading" data-v-2e3f9ec3><div data-v-2e3f9ec3><p class="eyebrow" data-v-2e3f9ec3>SOCIALONE · AFFILIATE</p><h1 data-v-2e3f9ec3>${ssrInterpolate(copy.value.title)}</h1><p data-v-2e3f9ec3>${ssrInterpolate(copy.value.subtitle)}</p></div><button type="button" class="secondary"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.refresh)}</button></header>`);
			if (!canCatalog.value && !canPublish.value) _push(`<p class="state error" role="alert" data-v-2e3f9ec3>${ssrInterpolate(copy.value.access)}</p>`);
			else {
				_push(`<!--[-->`);
				if (canCatalog.value && (catalogLoaded.value || canPublish.value)) {
					_push(`<nav class="affiliate-admin-nav"${ssrRenderAttr("aria-label", unref(t)("adminCenter.navigation"))} data-v-2e3f9ec3><button type="button" class="secondary" data-v-2e3f9ec3>${ssrInterpolate(editingId.value ? copy.value.edit : copy.value.newOffer)}</button>`);
					if (catalogLoaded.value) _push(`<button type="button" class="secondary" data-v-2e3f9ec3>${ssrInterpolate(copy.value.offers)}</button>`);
					else _push(`<!---->`);
					if (canPublish.value) _push(`<button type="button" class="secondary" data-v-2e3f9ec3>${ssrInterpolate(copy.value.queue)}</button>`);
					else _push(`<!---->`);
					_push(`</nav>`);
				} else _push(`<!---->`);
				if (error.value) _push(`<p class="state error" role="alert" data-v-2e3f9ec3>${ssrInterpolate(error.value)}</p>`);
				else _push(`<!---->`);
				if (notice.value) _push(`<p class="state success" role="status" data-v-2e3f9ec3>${ssrInterpolate(notice.value)}</p>`);
				else _push(`<!---->`);
				_push(`<p class="source-note" data-v-2e3f9ec3>${ssrInterpolate(copy.value.sourceEvidence)}</p>`);
				if (canCatalog.value) _push(ssrRenderComponent(AffiliateSources_default, null, null, _parent));
				else _push(`<!---->`);
				if (canCatalog.value) {
					_push(`<section id="affiliate-offer-form" class="admin-section" tabindex="-1" data-v-2e3f9ec3><div class="section-title" data-v-2e3f9ec3><h2 data-v-2e3f9ec3>${ssrInterpolate(editingId.value ? copy.value.edit : copy.value.newOffer)}</h2>`);
					if (editingId.value) _push(`<button type="button" class="secondary" data-v-2e3f9ec3>${ssrInterpolate(copy.value.cancel)}</button>`);
					else _push(`<!---->`);
					_push(`</div><form class="offer-form" data-v-2e3f9ec3><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.type)}<select name="type" data-v-2e3f9ec3><option value="gear" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.type) ? ssrLooseContain(form.type, "gear") : ssrLooseEqual(form.type, "gear")) ? " selected" : ""}>${ssrInterpolate(copy.value.gear)}</option><option value="membership" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.type) ? ssrLooseContain(form.type, "membership") : ssrLooseEqual(form.type, "membership")) ? " selected" : ""}>${ssrInterpolate(copy.value.membership)}</option></select></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.provider)}<input${ssrRenderAttr("value", form.provider_name)} name="provider_name" required maxlength="120" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.providerId)}<input${ssrRenderAttr("value", form.provider_product_id)} name="provider_product_id" required maxlength="160" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.name)}<input${ssrRenderAttr("value", form.title)} name="title" required maxlength="160" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.category)}<input${ssrRenderAttr("value", form.category)} name="category" required maxlength="80" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.brand)}<input${ssrRenderAttr("value", form.brand)} name="brand" maxlength="120" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.merchant)}<input${ssrRenderAttr("value", form.merchant)} name="merchant" required maxlength="120" data-v-2e3f9ec3></label><label class="wide" data-v-2e3f9ec3>${ssrInterpolate(copy.value.description)}<textarea name="description" required maxlength="4000" rows="3" data-v-2e3f9ec3>${ssrInterpolate(form.description)}</textarea></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.price)}<input${ssrRenderAttr("value", form.price_minor)} name="price_minor" type="number" min="0" step="1" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.currency)}<input${ssrRenderAttr("value", form.currency)} name="currency" maxlength="3" placeholder="" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.original)}<input${ssrRenderAttr("value", form.original_price_minor)} name="original_price_minor" type="number" min="0" step="1" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.discount)}<input${ssrRenderAttr("value", form.discount_percent)} name="discount_percent" type="number" min="0.01" max="100" step="0.01" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.availability)}<select name="availability" data-v-2e3f9ec3><option value="unknown" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "unknown") : ssrLooseEqual(form.availability, "unknown")) ? " selected" : ""}>${ssrInterpolate(copy.value.unknown)}</option><option value="available" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "available") : ssrLooseEqual(form.availability, "available")) ? " selected" : ""}>${ssrInterpolate(copy.value.available)}</option><option value="limited" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "limited") : ssrLooseEqual(form.availability, "limited")) ? " selected" : ""}>${ssrInterpolate(copy.value.limited)}</option><option value="unavailable" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(form.availability) ? ssrLooseContain(form.availability, "unavailable") : ssrLooseEqual(form.availability, "unavailable")) ? " selected" : ""}>${ssrInterpolate(copy.value.unavailable)}</option></select></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.availabilityChecked)}<input${ssrRenderAttr("value", form.availability_checked_at)} name="availability_checked_at" type="datetime-local" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.region)}<input${ssrRenderAttr("value", form.region)} name="region" required maxlength="80" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.platforms)}<textarea name="platforms" rows="2" data-v-2e3f9ec3>${ssrInterpolate(platformsText.value)}</textarea></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.specs)}<textarea name="specifications" rows="2" data-v-2e3f9ec3>${ssrInterpolate(specificationsText.value)}</textarea></label><label class="wide" data-v-2e3f9ec3>${ssrInterpolate(copy.value.features)}<textarea name="features" rows="2" data-v-2e3f9ec3>${ssrInterpolate(featuresText.value)}</textarea></label>`);
					if (form.type === "membership") _push(`<!--[--><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.period)}<input${ssrRenderAttr("value", form.subscription_period)} name="subscription_period" required maxlength="80" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.renewal)}<textarea name="renewal_terms" required maxlength="1000" data-v-2e3f9ec3>${ssrInterpolate(form.renewal_terms)}</textarea></label><label class="wide" data-v-2e3f9ec3>${ssrInterpolate(copy.value.cancellation)}<textarea name="cancellation_info" required maxlength="1000" data-v-2e3f9ec3>${ssrInterpolate(form.cancellation_info)}</textarea></label><!--]-->`);
					else _push(`<!---->`);
					_push(`<label data-v-2e3f9ec3>${ssrInterpolate(copy.value.sourceName)}<input${ssrRenderAttr("value", form.source_name)} name="source_name" required maxlength="160" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.sourceUrl)}<input${ssrRenderAttr("value", form.source_url)} name="source_url" type="url" required maxlength="2048" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.lastUpdated)}<input${ssrRenderAttr("value", form.last_updated)} name="last_updated" type="datetime-local" required data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.destination)}<input${ssrRenderAttr("value", form.destination_url)} name="destination_url" type="url" required maxlength="2048" data-v-2e3f9ec3></label><label class="wide" data-v-2e3f9ec3>${ssrInterpolate(copy.value.image)}<input${ssrRenderAttr("value", form.image_url)} name="image_url" type="url" maxlength="2048" data-v-2e3f9ec3></label><p class="wide help" data-v-2e3f9ec3>${ssrInterpolate(copy.value.imageRightsHelp)}</p>`);
					if (form.image_url) _push(`<!--[--><label class="wide" data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsNote)}<textarea name="image_rights_note" maxlength="1000" rows="2" data-v-2e3f9ec3>${ssrInterpolate(form.image_rights_note)}</textarea></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsUrl)}<input${ssrRenderAttr("value", form.image_rights_source_url)} name="image_rights_source_url" type="url" maxlength="2048" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsChecked)}<input${ssrRenderAttr("value", form.image_rights_checked_at)} name="image_rights_checked_at" type="datetime-local" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsExpires)}<input${ssrRenderAttr("value", form.image_rights_expires_at)} name="image_rights_expires_at" type="datetime-local" data-v-2e3f9ec3></label><!--]-->`);
					else _push(`<!---->`);
					_push(`<div class="wide actions" data-v-2e3f9ec3><button type="submit"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(editingId.value ? copy.value.save : copy.value.create)}</button></div></form></section>`);
				} else _push(`<!---->`);
				if (canCatalog.value && catalogLoaded.value) {
					_push(`<section id="affiliate-offers" class="admin-section" tabindex="-1" data-v-2e3f9ec3><div class="section-title" data-v-2e3f9ec3><h2 data-v-2e3f9ec3>${ssrInterpolate(copy.value.offers)}</h2><span role="status" data-v-2e3f9ec3>${ssrInterpolate(filteredRows.value.length)} / ${ssrInterpolate(offers.value.length)} ${ssrInterpolate(unref(t)("adminCenter.itemCount"))}</span></div><p class="help" data-v-2e3f9ec3>${ssrInterpolate(copy.value.linkScope)}</p>`);
					if (offers.value.length) {
						_push(`<div class="offer-filters" data-v-2e3f9ec3><label data-v-2e3f9ec3>${ssrInterpolate(unref(t)("affiliateMarketplace.search"))}<input id="offer-search"${ssrRenderAttr("value", filters.search)} type="search" data-v-2e3f9ec3></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.provider)}<select id="offer-provider" data-v-2e3f9ec3><option value="" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.provider) ? ssrLooseContain(filters.provider, "") : ssrLooseEqual(filters.provider, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(providers.value, (provider) => {
							_push(`<option${ssrRenderAttr("value", provider)} data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.provider) ? ssrLooseContain(filters.provider, provider) : ssrLooseEqual(filters.provider, provider)) ? " selected" : ""}>${ssrInterpolate(provider)}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.status)}<select id="offer-state" data-v-2e3f9ec3><option value="" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.state) ? ssrLooseContain(filters.state, "") : ssrLooseEqual(filters.state, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(stateLabels, (label, state) => {
							_push(`<option${ssrRenderAttr("value", state)} data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.state) ? ssrLooseContain(filters.state, state) : ssrLooseEqual(filters.state, state)) ? " selected" : ""}>${ssrInterpolate(copy.value[label])}</option>`);
						});
						_push(`<!--]--></select></label><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.linkPolicy)}<select id="offer-policy" data-v-2e3f9ec3><option value="" data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.policy) ? ssrLooseContain(filters.policy, "") : ssrLooseEqual(filters.policy, "")) ? " selected" : ""}>${ssrInterpolate(unref(t)("common.all"))}</option><!--[-->`);
						ssrRenderList(policyLabels, (label, policy) => {
							_push(`<option${ssrRenderAttr("value", policy)} data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(filters.policy) ? ssrLooseContain(filters.policy, policy) : ssrLooseEqual(filters.policy, policy)) ? " selected" : ""}>${ssrInterpolate(copy.value[label])}</option>`);
						});
						_push(`<!--]--></select></label><button type="button" class="secondary" data-action="clear-filters" data-v-2e3f9ec3>${ssrInterpolate(unref(t)("affiliateMarketplace.filters.clear"))}</button></div>`);
					} else _push(`<!---->`);
					_push(`<div class="offer-stats" data-v-2e3f9ec3><!--[-->`);
					ssrRenderList(statGroups, (group) => {
						_push(`<div data-v-2e3f9ec3><h3 data-v-2e3f9ec3>${ssrInterpolate(copy.value[group.title])}</h3><dl data-v-2e3f9ec3><!--[-->`);
						ssrRenderList(group.labels, (label, stat) => {
							_push(`<div data-v-2e3f9ec3><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value[label])}</dt><dd${ssrRenderAttr("data-stat", stat)} data-v-2e3f9ec3>${ssrInterpolate(offerStats.value[stat])}</dd></div>`);
						});
						_push(`<!--]--></dl></div>`);
					});
					_push(`<!--]--></div>`);
					if (!offers.value.length) _push(`<p class="state" data-v-2e3f9ec3>${ssrInterpolate(copy.value.noOffers)}</p>`);
					else if (!filteredRows.value.length) _push(`<p class="state" data-v-2e3f9ec3>${ssrInterpolate(unref(t)("affiliateMarketplace.noMatches"))}</p>`);
					else {
						_push(`<div class="offer-list" data-v-2e3f9ec3><!--[-->`);
						ssrRenderList(pageRows.value, ({ offer, source, destination, policy }) => {
							_push(`<article class="offer-row"${ssrRenderAttr("data-offer-id", offer.id)} data-v-2e3f9ec3><div data-v-2e3f9ec3><strong data-v-2e3f9ec3>${ssrInterpolate(offer.title)}</strong><p data-v-2e3f9ec3>${ssrInterpolate(copy.value[offer.type])} · ${ssrInterpolate(offer.merchant)} · ${ssrInterpolate(copy.value[stateLabels[offer.state]])}</p><p data-v-2e3f9ec3>${ssrInterpolate(copy.value.provider)}: ${ssrInterpolate(offer.provider_name)} · ${ssrInterpolate(offer.provider_product_id)}</p>`);
							if (isPricedPublished(offer)) _push(`<p data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.current)} · <bdi data-current-price data-v-2e3f9ec3>${ssrInterpolate(displayPrice(offer.price_minor, offer.currency))}</bdi></p>`);
							else _push(`<!---->`);
							_push(`<p${ssrRenderAttr("data-policy", source.policy)} data-v-2e3f9ec3>${ssrInterpolate(copy.value.sourceUrl)}: <bdi data-v-2e3f9ec3>${ssrInterpolate(source.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[source.policy]])}</p><p${ssrRenderAttr("data-policy", destination.policy)} data-v-2e3f9ec3>${ssrInterpolate(copy.value.destination)}: <bdi data-v-2e3f9ec3>${ssrInterpolate(destination.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[destination.policy]])}</p></div><div class="row-actions" data-v-2e3f9ec3>`);
							if (offer.state === "draft") _push(`<button type="button" data-action="edit" class="secondary"${ssrIncludeBooleanAttr(saving.value || busy.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.edit)}</button>`);
							else _push(`<!---->`);
							if (offer.state === "draft") _push(`<button type="button" data-action="submit"${ssrIncludeBooleanAttr(saving.value || busy.value || policy === "blocked") ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.submit)}</button>`);
							else _push(`<!---->`);
							if (isPricedPublished(offer)) _push(`<button${ssrRenderAttr("id", `affiliate-price-action-${offer.id}`)} type="button" class="secondary" data-action="price-review"${ssrRenderAttr("aria-expanded", editingPriceId.value === offer.id)}${ssrRenderAttr("aria-controls", editingPriceId.value === offer.id ? `affiliate-price-form-${offer.id}` : void 0)}${ssrIncludeBooleanAttr(saving.value || busy.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.open)}</button>`);
							else _push(`<!---->`);
							if (offer.state === "draft" || offer.state === "published") _push(`<button type="button" class="danger"${ssrIncludeBooleanAttr(saving.value || busy.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.archive)}</button>`);
							else _push(`<!---->`);
							_push(`</div>`);
							if (isPricedPublished(offer) && editingPriceId.value === offer.id) _push(`<form${ssrRenderAttr("id", `affiliate-price-form-${offer.id}`)} class="price-review-form"${ssrRenderAttr("aria-labelledby", `affiliate-price-action-${offer.id}`)} data-v-2e3f9ec3><label${ssrRenderAttr("for", `affiliate-price-input-${offer.id}`)} data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.input)} · <bdi data-v-2e3f9ec3>${ssrInterpolate(offer.currency)}</bdi></label><input${ssrRenderAttr("id", `affiliate-price-input-${offer.id}`)}${ssrRenderAttr("value", newPrice.value)} name="new_price_minor" type="number" inputmode="numeric" min="1"${ssrRenderAttr("max", maxPriceMinor)} step="1" required${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""}${ssrRenderAttr("aria-describedby", `affiliate-price-help-${offer.id}`)} data-v-2e3f9ec3><p${ssrRenderAttr("id", `affiliate-price-help-${offer.id}`)} data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.approval)}</p><div class="row-actions" data-v-2e3f9ec3><button type="submit"${ssrIncludeBooleanAttr(saving.value || busy.value || !validNewPrice(newPrice.value, offer.price_minor)) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.submit)}</button><button type="button" class="secondary"${ssrIncludeBooleanAttr(saving.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.cancel)}</button></div></form>`);
							else _push(`<!---->`);
							_push(`</article>`);
						});
						_push(`<!--]--></div>`);
					}
					if (pageCount.value > 1) _push(`<div class="row-actions" data-v-2e3f9ec3><button type="button" class="secondary"${ssrIncludeBooleanAttr(offerPage.value <= 1) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(unref(t)("adminCenter.previous"))}</button><span data-v-2e3f9ec3>${ssrInterpolate(unref(t)("adminCenter.page"))} ${ssrInterpolate(offerPage.value)} / ${ssrInterpolate(pageCount.value)}</span><button type="button" class="secondary" data-action="next-offers"${ssrIncludeBooleanAttr(offerPage.value >= pageCount.value) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(unref(t)("adminCenter.next"))}</button></div>`);
					else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				if (canPublish.value) {
					_push(`<section id="affiliate-reviews" class="admin-section" tabindex="-1" data-v-2e3f9ec3><div class="section-title" data-v-2e3f9ec3><h2 data-v-2e3f9ec3>${ssrInterpolate(copy.value.queue)}</h2><label class="review-filter" for="review-state" data-v-2e3f9ec3>${ssrInterpolate(copy.value.status)} <select id="review-state"${ssrIncludeBooleanAttr(busy.value) ? " disabled" : ""} data-v-2e3f9ec3><!--[-->`);
					ssrRenderList(reviewStates, (state) => {
						_push(`<option${ssrRenderAttr("value", state)} data-v-2e3f9ec3${ssrIncludeBooleanAttr(Array.isArray(reviewState.value) ? ssrLooseContain(reviewState.value, state) : ssrLooseEqual(reviewState.value, state)) ? " selected" : ""}>${ssrInterpolate(labelReviewState(state))}</option>`);
					});
					_push(`<!--]--></select></label></div>`);
					if (!reviews.value.length) _push(`<p class="state" data-v-2e3f9ec3>${ssrInterpolate(copy.value.noReviews)}</p>`);
					else {
						_push(`<div class="offer-list" data-v-2e3f9ec3><!--[-->`);
						ssrRenderList(reviews.value, (review) => {
							_push(`<button type="button" class="review-row"${ssrRenderAttr("data-review-id", review.id)} data-v-2e3f9ec3><span data-v-2e3f9ec3><strong data-v-2e3f9ec3>${ssrInterpolate(review.title)}</strong><small data-v-2e3f9ec3>${ssrInterpolate(copy.value.status)}: ${ssrInterpolate(labelReviewState(review.state))}</small></span><span data-v-2e3f9ec3>${ssrInterpolate(copy.value.review)} #${ssrInterpolate(review.id)}</span></button>`);
						});
						_push(`<!--]--></div>`);
					}
					if (reviewError.value) _push(`<p class="state error" role="alert" data-v-2e3f9ec3>${ssrInterpolate(reviewError.value)}</p>`);
					else _push(`<!---->`);
					if (selectedReview.value && reviewLinks.value) {
						_push(`<article class="review-detail" data-v-2e3f9ec3><h3 data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.title)}</h3><p data-v-2e3f9ec3>${ssrInterpolate(copy.value.status)}: ${ssrInterpolate(labelReviewState(selectedReview.value.state))}</p><p data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.type)} · ${ssrInterpolate(selectedReview.value.draft.category)} · ${ssrInterpolate(selectedReview.value.draft.merchant)}</p><p data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.description)}</p><dl data-v-2e3f9ec3><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.sourceUrl)}</dt><dd${ssrRenderAttr("data-policy", reviewLinks.value.source.policy)} data-v-2e3f9ec3>`);
						if (reviewLinks.value.source.policy === "allowed") _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.source_url)} target="_blank" rel="noopener noreferrer" data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.source_url)}</a>`);
						else _push(`<bdi data-v-2e3f9ec3>${ssrInterpolate(reviewLinks.value.source.host)}</bdi>`);
						_push(` · ${ssrInterpolate(copy.value[policyLabels[reviewLinks.value.source.policy]])}</dd><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.destination)}</dt><dd${ssrRenderAttr("data-policy", reviewLinks.value.destination.policy)} data-v-2e3f9ec3><bdi data-v-2e3f9ec3>${ssrInterpolate(reviewLinks.value.destination.policy === "allowed" ? selectedReview.value.draft.destination_url : reviewLinks.value.destination.host)}</bdi> · ${ssrInterpolate(copy.value[policyLabels[reviewLinks.value.destination.policy]])}</dd>`);
						if (priceReview.value) {
							_push(`<!--[--><dt data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.current)}</dt><dd data-v-2e3f9ec3><bdi data-current-price data-v-2e3f9ec3>${ssrInterpolate(displayPrice(priceReview.value.current, priceReview.value.currency))}</bdi></dd><dt data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.proposed)}</dt><dd data-v-2e3f9ec3><bdi data-proposed-price data-v-2e3f9ec3>${ssrInterpolate(displayPrice(priceReview.value.proposed, priceReview.value.currency))}</bdi></dd>`);
							if (priceReview.value.previous !== priceReview.value.current) _push(`<!--[--><dt data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.previous)}</dt><dd data-v-2e3f9ec3><bdi data-v-2e3f9ec3>${ssrInterpolate(displayPrice(priceReview.value.previous, priceReview.value.currency))}</bdi></dd><!--]-->`);
							else _push(`<!---->`);
							_push(`<!--]-->`);
						} else _push(`<!--[--><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.price)}</dt><dd data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.price_minor ?? "—")} ${ssrInterpolate(selectedReview.value.draft.currency ?? "")}</dd><!--]-->`);
						_push(`<dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.image)}</dt><dd data-v-2e3f9ec3>`);
						if (selectedReview.value.draft.image_url) _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.image_url)} target="_blank" rel="noopener noreferrer" data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.image_url)}</a>`);
						else _push(`<span data-v-2e3f9ec3>—</span>`);
						_push(`</dd><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsNote)}</dt><dd data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.image_rights_note || "—")}</dd><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsUrl)}</dt><dd data-v-2e3f9ec3>`);
						if (selectedReview.value.draft.image_rights_source_url) _push(`<a${ssrRenderAttr("href", selectedReview.value.draft.image_rights_source_url)} target="_blank" rel="noopener noreferrer" data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.image_rights_source_url)}</a>`);
						else _push(`<span data-v-2e3f9ec3>—</span>`);
						_push(`</dd><dt data-v-2e3f9ec3>${ssrInterpolate(copy.value.rightsChecked)}</dt><dd data-v-2e3f9ec3>${ssrInterpolate(selectedReview.value.draft.image_rights_checked_at || "—")}</dd></dl>`);
						if (priceReview.value && selectedReview.value.state === "pending") _push(`<p class="help" data-v-2e3f9ec3>${ssrInterpolate(priceCopy.value.approval)}</p>`);
						else _push(`<!---->`);
						if (selectedReview.value.state === "pending" && !selectedReview.value.can_decide) _push(`<p class="state" data-v-2e3f9ec3>${ssrInterpolate(copy.value.selfBlock)}</p>`);
						else _push(`<!---->`);
						if (selectedReview.value.changed) _push(`<p class="state error" data-v-2e3f9ec3>${ssrInterpolate(copy.value.changed)}</p>`);
						else _push(`<!---->`);
						if (selectedReview.value.can_decide && !selectedReview.value.changed) _push(`<!--[--><label data-v-2e3f9ec3>${ssrInterpolate(copy.value.reason)}<textarea minlength="10" maxlength="1000" rows="2" data-v-2e3f9ec3>${ssrInterpolate(rejectionReason.value)}</textarea></label><div class="row-actions" data-v-2e3f9ec3><button type="button" data-action="approve"${ssrIncludeBooleanAttr(saving.value || reviewLinks.value.policy === "blocked") ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.approve)}</button><button type="button" class="danger" data-action="reject"${ssrIncludeBooleanAttr(saving.value || rejectionReason.value.trim().length < 10) ? " disabled" : ""} data-v-2e3f9ec3>${ssrInterpolate(copy.value.reject)}</button></div><!--]-->`);
						else _push(`<!---->`);
						_push(`</article>`);
					} else _push(`<!---->`);
					_push(`</section>`);
				} else _push(`<!---->`);
				_push(`<!--]-->`);
			}
			_push(`</div>`);
		};
	}
});
// src/pages/AffiliateAdmin.vue
var _sfc_setup = AffiliateAdmin_vue_vue_type_script_setup_true_lang_default.setup;
AffiliateAdmin_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/pages/AffiliateAdmin.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var AffiliateAdmin_default = /*#__PURE__*/ _plugin_vue_export_helper_default(AffiliateAdmin_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-2e3f9ec3"]]);
export { AffiliateAdmin_default as default };
