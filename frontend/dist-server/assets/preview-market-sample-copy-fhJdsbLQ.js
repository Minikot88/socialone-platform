import { Z as localeCode, at as useI18n } from "../entry-server.js";
import { i as sample_controller_comfort_default } from "./PreviewExperience-CFKi9bBW.js";
// src/preview/preview-game-visuals.ts
var artwork = /* #__PURE__ */ Object.assign({
	"../assets/preview-atlas/analytics.jpg": "/v4/assets/analytics-X0WpYdu3.jpg",
	"../assets/preview-atlas/ancient-forge.jpg": "/v4/assets/ancient-forge-C443HZgC.jpg",
	"../assets/preview-atlas/crystal-board.jpg": "/v4/assets/crystal-board-Boz54eAP.jpg",
	"../assets/preview-atlas/desert-watchtower.jpg": "/v4/assets/desert-watchtower-D2Fwgvo0.jpg",
	"../assets/preview-atlas/esports-arena.jpg": "/v4/assets/esports-arena-BPOv3nMj.jpg",
	"../assets/preview-atlas/forest-arena.jpg": "/v4/assets/forest-arena-DxR27VuP.jpg",
	"../assets/preview-atlas/headphones.jpg": "/v4/assets/headphones-Cx-CaIgV.jpg",
	"../assets/preview-atlas/industrial-outpost.jpg": "/v4/assets/industrial-outpost-DCsGCQ9d.jpg",
	"../assets/preview-atlas/jade-valley.jpg": "/v4/assets/jade-valley-DRtNrXQQ.jpg",
	"../assets/preview-atlas/keyboard.jpg": "/v4/assets/keyboard-Bbj1sjAa.jpg",
	"../assets/preview-atlas/membership-family.jpg": "/v4/assets/membership-family-CkgiVHgL.jpg",
	"../assets/preview-atlas/membership-plus.jpg": "/v4/assets/membership-plus-DMZ-87dJ.jpg",
	"../assets/preview-atlas/membership-starter.jpg": "/v4/assets/membership-starter-C7PaLumB.jpg",
	"../assets/preview-atlas/moonlit-manor.jpg": "/v4/assets/moonlit-manor-CNHbux4O.jpg",
	"../assets/preview-atlas/mouse.jpg": "/v4/assets/mouse-BsWvKVQM.jpg",
	"../assets/preview-atlas/neon-arcade.jpg": "/v4/assets/neon-arcade-Bkb06qrs.jpg",
	"../assets/preview-atlas/night-stadium.jpg": "/v4/assets/night-stadium-CibZz9QR.jpg",
	"../assets/preview-atlas/orbital-port.jpg": "/v4/assets/orbital-port-CvWA6oQY.jpg",
	"../assets/preview-atlas/planner.jpg": "/v4/assets/planner-C8kdt6kJ.jpg",
	"../assets/preview-atlas/starting-grid.jpg": "/v4/assets/starting-grid-BIEESjPC.jpg",
	"../assets/preview-atlas/studio.jpg": "/v4/assets/studio-Df54u8Ip.jpg"
});
function getPreviewArtwork(slug) {
	return artwork[`../assets/preview-atlas/${slug}.jpg`] || sample_controller_comfort_default;
}
var scenes = [
	{
		slug: "crystal-board",
		hue: 274,
		ids: [
			45,
			72,
			60,
			67,
			66
		]
	},
	{
		slug: "industrial-outpost",
		hue: 9,
		ids: [
			43,
			50,
			32,
			27,
			23,
			25,
			24,
			17
		]
	},
	{
		slug: "esports-arena",
		hue: 223,
		ids: [
			30,
			15,
			69,
			42,
			20,
			26,
			19
		]
	},
	{
		slug: "desert-watchtower",
		hue: 34,
		ids: [
			29,
			14,
			22,
			56,
			49,
			64
		]
	},
	{
		slug: "jade-valley",
		hue: 161,
		ids: [
			71,
			51,
			21,
			41,
			28,
			13,
			35,
			33,
			31,
			18
		]
	},
	{
		slug: "ancient-forge",
		hue: 17,
		ids: [
			74,
			70,
			62,
			63,
			59,
			54,
			38
		]
	},
	{
		slug: "orbital-port",
		hue: 208,
		ids: [
			68,
			53,
			47,
			65
		]
	},
	{
		slug: "neon-arcade",
		hue: 291,
		ids: [
			73,
			58,
			52,
			39,
			34
		]
	},
	{
		slug: "forest-arena",
		hue: 178,
		ids: [
			61,
			55,
			48,
			36,
			16
		]
	},
	{
		slug: "starting-grid",
		hue: 341,
		ids: [40]
	},
	{
		slug: "night-stadium",
		hue: 195,
		ids: [57, 46]
	},
	{
		slug: "moonlit-manor",
		hue: 252,
		ids: [44]
	}
];
var scenesById = /* @__PURE__ */ new Map();
for (const scene of scenes) for (const id of scene.ids) scenesById.set(id, scene);
// src/preview/preview-market-sample-copy.ts
var items = [
	["social-sample-1", 0],
	["social-sample-2", 1],
	["social-sample-3", 2],
	["account-sample-1", 3],
	["account-sample-2", 4],
	["account-sample-3", 5],
	["gear-sample-1", 6],
	["gear-sample-2", 7],
	["gear-sample-3", 8],
	["member-sample-1", 9],
	["member-sample-2", 9],
	["member-sample-3", 10]
];
var translations = {
	en: {
		categories: [
			"Content",
			"Channels",
			"Tools",
			"RPG",
			"MOBA",
			"Adventure",
			"Keyboards",
			"Mice",
			"Audio",
			"Monthly",
			"Annual"
		],
		items: [
			["Weekly content planning", "Seven days of post ideas and a sample publishing calendar"],
			["Channel readiness review", "Review profile information and page consistency"],
			["Campaign analytics report", "Summarize reach trends using data the channel owner is authorized to use"],
			["RPG account · Asia server", "Level 48 · 12 characters · 9 outfits collected"],
			["MOBA account · Diamond rank", "Level 61 · 42 heroes · 18 skins collected"],
			["Adventure account · Co-op ready", "Level 32 · 6 areas unlocked · 5 outfits collected"],
			["75% mechanical keyboard", "Linear switches · Hot-swappable · USB-C"],
			["59 g wireless gaming mouse", "26,000 DPI sensor · 2.4 GHz wireless mode"],
			["Gaming headset with detachable mic", "50 mm drivers · 3.5 mm connection for PC and consoles"],
			["Game library membership · Starter", "Play on PC · 1 profile · Renews monthly"],
			["Game library membership · Plus", "PC and mobile support · Cloud saves"],
			["Game library membership · Family", "Up to 4 profiles · Manage membership from the primary device"]
		]
	},
	"zh-hans": {
		categories: [
			"内容",
			"频道",
			"工具",
			"RPG",
			"MOBA",
			"冒险",
			"键盘",
			"鼠标",
			"音频",
			"月度",
			"年度"
		],
		items: [
			["每周内容规划", "提供七天的发帖灵感和示例发布日历"],
			["频道准备情况检查", "检查个人资料和页面信息是否一致"],
			["活动数据报告", "利用频道所有者有权使用的数据总结覆盖趋势"],
			["RPG 账号 · 亚洲服务器", "48 级 · 12 个角色 · 已收藏 9 套服装"],
			["MOBA 账号 · 钻石段位", "61 级 · 42 位英雄 · 已收藏 18 款皮肤"],
			["冒险游戏账号 · 可组队游玩", "32 级 · 已解锁 6 个区域 · 已收藏 5 套服装"],
			["75% 配列机械键盘", "线性轴 · 支持热插拔 · USB-C"],
			["59 克无线游戏鼠标", "26,000 DPI 传感器 · 2.4 GHz 无线模式"],
			["带可拆卸麦克风的游戏耳机", "50 毫米驱动单元 · 以 3.5 毫米接口连接电脑或主机"],
			["游戏库会员 · Starter", "支持电脑游玩 · 1 个用户档案 · 每月续订"],
			["游戏库会员 · Plus", "支持电脑和移动设备 · 支持云存档"],
			["游戏库会员 · Family", "最多 4 个用户档案 · 在主设备上管理会员资格"]
		]
	},
	"zh-hant": {
		categories: [
			"內容",
			"頻道",
			"工具",
			"RPG",
			"MOBA",
			"冒險",
			"鍵盤",
			"滑鼠",
			"音訊",
			"月繳",
			"年繳"
		],
		items: [
			["每週內容規劃", "提供七天的發文靈感及範例發布日曆"],
			["頻道準備情形檢查", "檢查個人資料及頁面資訊是否一致"],
			["行銷活動數據報告", "利用頻道擁有者有權使用的資料整理觸及趨勢"],
			["RPG 帳號 · 亞洲伺服器", "48 級 · 12 名角色 · 已收藏 9 套服裝"],
			["MOBA 帳號 · 鑽石牌位", "61 級 · 42 名英雄 · 已收藏 18 款造型"],
			["冒險遊戲帳號 · 可組隊遊玩", "32 級 · 已解鎖 6 個區域 · 已收藏 5 套服裝"],
			["75% 配列機械式鍵盤", "線性軸 · 支援熱插拔 · USB-C"],
			["59 公克無線電競滑鼠", "26,000 DPI 感測器 · 2.4 GHz 無線模式"],
			["配有可拆式麥克風的電競耳機", "50 公釐驅動單體 · 以 3.5 公釐接頭連接電腦或遊戲主機"],
			["遊戲庫會員 · Starter", "支援電腦遊玩 · 1 個使用者設定檔 · 每月續訂"],
			["遊戲庫會員 · Plus", "支援電腦與行動裝置 · 支援雲端存檔"],
			["遊戲庫會員 · Family", "最多 4 個使用者設定檔 · 在主要裝置上管理會籍"]
		]
	},
	ja: {
		categories: [
			"コンテンツ",
			"チャンネル",
			"ツール",
			"RPG",
			"MOBA",
			"アドベンチャー",
			"キーボード",
			"マウス",
			"オーディオ",
			"月額",
			"年額"
		],
		items: [
			["週間コンテンツ計画", "7日分の投稿アイデアと公開スケジュールのサンプル"],
			["チャンネルの準備状況チェック", "プロフィール情報とページ全体の一貫性を確認"],
			["キャンペーン分析レポート", "チャンネル所有者が利用できるデータを基にリーチの傾向を整理"],
			["RPGアカウント · アジアサーバー", "レベル48 · キャラクター12体 · 衣装9着を収集済み"],
			["MOBAアカウント · ダイヤモンドランク", "レベル61 · ヒーロー42体 · スキン18種を収集済み"],
			["アドベンチャーアカウント · 協力プレイ対応", "レベル32 · 6エリアを解放済み · 衣装5着を収集済み"],
			["75%メカニカルキーボード", "リニアスイッチ · ホットスワップ対応 · USB-C"],
			["59 gのワイヤレスゲーミングマウス", "26,000 DPIセンサー · 2.4 GHzワイヤレスモード"],
			["着脱式マイク付きゲーミングヘッドセット", "50 mmドライバー · 3.5 mm接続でPCとゲーム機に対応"],
			["ゲームライブラリ会員プラン · Starter", "PCでプレイ · プロフィール1つ · 毎月更新"],
			["ゲームライブラリ会員プラン · Plus", "PCとモバイルに対応 · クラウドセーブ"],
			["ゲームライブラリ会員プラン · Family", "プロフィール最大4つ · メイン端末で会員プランを管理"]
		]
	},
	ko: {
		categories: [
			"콘텐츠",
			"채널",
			"도구",
			"RPG",
			"MOBA",
			"어드벤처",
			"키보드",
			"마우스",
			"오디오",
			"월간",
			"연간"
		],
		items: [
			["주간 콘텐츠 기획", "7일 분량의 게시물 아이디어와 예시 게시 일정표"],
			["채널 준비 상태 점검", "프로필 정보와 페이지 구성의 일관성을 확인"],
			["캠페인 분석 보고서", "채널 소유자가 사용할 수 있는 데이터로 도달 추세를 정리"],
			["RPG 계정 · 아시아 서버", "레벨 48 · 캐릭터 12명 · 의상 9벌 수집"],
			["MOBA 계정 · 다이아몬드 랭크", "레벨 61 · 영웅 42명 · 스킨 18개 수집"],
			["어드벤처 계정 · 협동 플레이 가능", "레벨 32 · 지역 6곳 잠금 해제 · 의상 5벌 수집"],
			["75% 배열 기계식 키보드", "리니어 스위치 · 핫스왑 지원 · USB-C"],
			["59 g 무선 게이밍 마우스", "26,000 DPI 센서 · 2.4 GHz 무선 모드"],
			["탈착식 마이크가 있는 게이밍 헤드셋", "50 mm 드라이버 · 3.5 mm 연결로 PC 및 콘솔 지원"],
			["게임 라이브러리 멤버십 · Starter", "PC 플레이 · 프로필 1개 · 매월 갱신"],
			["게임 라이브러리 멤버십 · Plus", "PC 및 모바일 지원 · 클라우드 저장"],
			["게임 라이브러리 멤버십 · Family", "프로필 최대 4개 · 기본 기기에서 멤버십 관리"]
		]
	},
	id: {
		categories: [
			"Konten",
			"Kanal",
			"Alat",
			"RPG",
			"MOBA",
			"Petualangan",
			"Keyboard",
			"Mouse",
			"Audio",
			"Bulanan",
			"Tahunan"
		],
		items: [
			["Perencanaan konten mingguan", "Ide unggahan untuk tujuh hari dan contoh kalender publikasi"],
			["Pemeriksaan kesiapan kanal", "Periksa informasi profil dan konsistensi halaman"],
			["Laporan analitik kampanye", "Ringkas tren jangkauan dari data yang boleh digunakan pemilik kanal"],
			["Akun RPG · Server Asia", "Level 48 · 12 karakter · 9 kostum terkumpul"],
			["Akun MOBA · Peringkat Diamond", "Level 61 · 42 hero · 18 skin terkumpul"],
			["Akun petualangan · Siap bermain bersama", "Level 32 · 6 area terbuka · 5 kostum terkumpul"],
			["Keyboard mekanis 75%", "Switch linear · Hot-swap · USB-C"],
			["Mouse gaming nirkabel 59 g", "Sensor 26.000 DPI · Mode nirkabel 2,4 GHz"],
			["Headset gaming dengan mikrofon lepas-pasang", "Driver 50 mm · Koneksi 3,5 mm untuk PC dan konsol"],
			["Keanggotaan pustaka game · Starter", "Bermain di PC · 1 profil · Diperpanjang setiap bulan"],
			["Keanggotaan pustaka game · Plus", "Mendukung PC dan perangkat seluler · Penyimpanan game di cloud"],
			["Keanggotaan pustaka game · Family", "Hingga 4 profil · Kelola keanggotaan dari perangkat utama"]
		]
	},
	ms: {
		categories: [
			"Kandungan",
			"Saluran",
			"Alat",
			"RPG",
			"MOBA",
			"Pengembaraan",
			"Papan kekunci",
			"Tetikus",
			"Audio",
			"Bulanan",
			"Tahunan"
		],
		items: [
			["Perancangan kandungan mingguan", "Idea siaran untuk tujuh hari dan contoh kalendar penerbitan"],
			["Semakan kesiapsiagaan saluran", "Semak maklumat profil dan kekonsistenan halaman"],
			["Laporan analitik kempen", "Ringkaskan trend capaian daripada data yang dibenarkan untuk kegunaan pemilik saluran"],
			["Akaun RPG · Pelayan Asia", "Tahap 48 · 12 watak · 9 pakaian dikumpulkan"],
			["Akaun MOBA · Pangkat Diamond", "Tahap 61 · 42 wira · 18 skin dikumpulkan"],
			["Akaun pengembaraan · Sedia bermain bersama", "Tahap 32 · 6 kawasan dibuka · 5 pakaian dikumpulkan"],
			["Papan kekunci mekanikal 75%", "Suis linear · Suis boleh ditukar tanpa mematikan peranti · USB-C"],
			["Tetikus permainan wayarles 59 g", "Penderia 26,000 DPI · Mod wayarles 2.4 GHz"],
			["Set kepala permainan dengan mikrofon boleh tanggal", "Pemacu 50 mm · Sambungan 3.5 mm untuk PC dan konsol"],
			["Keahlian pustaka permainan · Starter", "Main pada PC · 1 profil · Diperbaharui setiap bulan"],
			["Keahlian pustaka permainan · Plus", "Menyokong PC dan peranti mudah alih · Simpanan permainan di awan"],
			["Keahlian pustaka permainan · Family", "Sehingga 4 profil · Urus keahlian daripada peranti utama"]
		]
	},
	vi: {
		categories: [
			"Nội dung",
			"Kênh",
			"Công cụ",
			"RPG",
			"MOBA",
			"Phiêu lưu",
			"Bàn phím",
			"Chuột",
			"Âm thanh",
			"Theo tháng",
			"Theo năm"
		],
		items: [
			["Lên kế hoạch nội dung hằng tuần", "Ý tưởng bài đăng cho bảy ngày và lịch đăng mẫu"],
			["Kiểm tra mức độ sẵn sàng của kênh", "Xem lại thông tin hồ sơ và tính nhất quán của trang"],
			["Báo cáo phân tích chiến dịch", "Tóm tắt xu hướng tiếp cận từ dữ liệu chủ kênh được quyền sử dụng"],
			["Tài khoản RPG · Máy chủ châu Á", "Cấp 48 · 12 nhân vật · Đã sưu tầm 9 trang phục"],
			["Tài khoản MOBA · Hạng Kim Cương", "Cấp 61 · 42 tướng · Đã sưu tầm 18 trang phục"],
			["Tài khoản phiêu lưu · Sẵn sàng chơi phối hợp", "Cấp 32 · Đã mở khóa 6 khu vực · Đã sưu tầm 5 trang phục"],
			["Bàn phím cơ 75%", "Switch tuyến tính · Hỗ trợ thay nóng · USB-C"],
			["Chuột chơi game không dây 59 g", "Cảm biến 26.000 DPI · Chế độ không dây 2,4 GHz"],
			["Tai nghe chơi game có micrô tháo rời", "Màng loa 50 mm · Kết nối 3,5 mm với PC và máy chơi game"],
			["Gói thành viên thư viện game · Starter", "Chơi trên PC · 1 hồ sơ · Gia hạn hằng tháng"],
			["Gói thành viên thư viện game · Plus", "Hỗ trợ PC và thiết bị di động · Lưu tiến trình trên đám mây"],
			["Gói thành viên thư viện game · Family", "Tối đa 4 hồ sơ · Quản lý gói thành viên trên thiết bị chính"]
		]
	},
	es: {
		categories: [
			"Contenido",
			"Canales",
			"Herramientas",
			"RPG",
			"MOBA",
			"Aventura",
			"Teclados",
			"Ratones",
			"Audio",
			"Mensual",
			"Anual"
		],
		items: [
			["Planificación semanal de contenido", "Ideas para publicar durante siete días y un calendario de ejemplo"],
			["Revisión de la preparación del canal", "Revisión de los datos del perfil y la coherencia de la página"],
			["Informe de análisis de campañas", "Resumen de las tendencias de alcance a partir de datos que el titular del canal puede utilizar"],
			["Cuenta de RPG · Servidor de Asia", "Nivel 48 · 12 personajes · 9 trajes en la colección"],
			["Cuenta de MOBA · Rango Diamante", "Nivel 61 · 42 héroes · 18 aspectos en la colección"],
			["Cuenta de aventura · Lista para jugar en equipo", "Nivel 32 · 6 zonas desbloqueadas · 5 trajes en la colección"],
			["Teclado mecánico del 75 %", "Interruptores lineales · Intercambio en caliente · USB-C"],
			["Ratón inalámbrico para juegos de 59 g", "Sensor de 26.000 DPI · Modo inalámbrico de 2,4 GHz"],
			["Auriculares para juegos con micrófono desmontable", "Transductores de 50 mm · Conexión de 3,5 mm para PC y consolas"],
			["Suscripción a la biblioteca de juegos · Starter", "Juega en PC · 1 perfil · Renovación mensual"],
			["Suscripción a la biblioteca de juegos · Plus", "Compatible con PC y móviles · Partidas guardadas en la nube"],
			["Suscripción a la biblioteca de juegos · Family", "Hasta 4 perfiles · Gestiona la suscripción desde el dispositivo principal"]
		]
	},
	pt: {
		categories: [
			"Conteúdo",
			"Canais",
			"Ferramentas",
			"RPG",
			"MOBA",
			"Aventura",
			"Teclados",
			"Mouses",
			"Áudio",
			"Mensal",
			"Anual"
		],
		items: [
			["Planejamento semanal de conteúdo", "Ideias de postagens para sete dias e um exemplo de calendário de publicação"],
			["Revisão da preparação do canal", "Confira as informações do perfil e a consistência da página"],
			["Relatório de análise de campanha", "Resumo das tendências de alcance com dados que o responsável pelo canal pode usar"],
			["Conta de RPG · Servidor da Ásia", "Nível 48 · 12 personagens · 9 trajes na coleção"],
			["Conta de MOBA · Classificação Diamante", "Nível 61 · 42 heróis · 18 skins na coleção"],
			["Conta de aventura · Pronta para jogar em equipe", "Nível 32 · 6 áreas desbloqueadas · 5 trajes na coleção"],
			["Teclado mecânico de 75%", "Switches lineares · Hot-swap · USB-C"],
			["Mouse gamer sem fio de 59 g", "Sensor de 26.000 DPI · Modo sem fio de 2,4 GHz"],
			["Headset gamer com microfone removível", "Drivers de 50 mm · Conexão de 3,5 mm para PC e consoles"],
			["Assinatura da biblioteca de jogos · Starter", "Jogue no PC · 1 perfil · Renovação mensal"],
			["Assinatura da biblioteca de jogos · Plus", "Compatível com PC e celular · Progresso salvo na nuvem"],
			["Assinatura da biblioteca de jogos · Family", "Até 4 perfis · Gerencie a assinatura no dispositivo principal"]
		]
	},
	fr: {
		categories: [
			"Contenu",
			"Chaînes",
			"Outils",
			"RPG",
			"MOBA",
			"Aventure",
			"Claviers",
			"Souris",
			"Audio",
			"Mensuel",
			"Annuel"
		],
		items: [
			["Planification hebdomadaire de contenu", "Sept jours d’idées de publications et un exemple de calendrier éditorial"],
			["Vérification de la préparation de la chaîne", "Vérifiez les informations du profil et la cohérence de la page"],
			["Rapport d’analyse de campagne", "Synthèse des tendances de portée à partir des données que le propriétaire de la chaîne a le droit d’utiliser"],
			["Compte RPG · Serveur Asie", "Niveau 48 · 12 personnages · 9 tenues dans la collection"],
			["Compte MOBA · Rang Diamant", "Niveau 61 · 42 héros · 18 apparences dans la collection"],
			["Compte aventure · Prêt pour la coopération", "Niveau 32 · 6 zones débloquées · 5 tenues dans la collection"],
			["Clavier mécanique au format 75 %", "Switchs linéaires · Remplaçables à chaud · USB-C"],
			["Souris de jeu sans fil de 59 g", "Capteur de 26 000 DPI · Mode sans fil à 2,4 GHz"],
			["Casque de jeu avec micro amovible", "Transducteurs de 50 mm · Prise de 3,5 mm pour PC et consoles"],
			["Abonnement à la bibliothèque de jeux · Starter", "Jouez sur PC · 1 profil · Renouvellement mensuel"],
			["Abonnement à la bibliothèque de jeux · Plus", "Compatible PC et mobile · Sauvegardes dans le cloud"],
			["Abonnement à la bibliothèque de jeux · Family", "Jusqu’à 4 profils · Gérez l’abonnement depuis l’appareil principal"]
		]
	},
	de: {
		categories: [
			"Inhalte",
			"Kanäle",
			"Werkzeuge",
			"RPG",
			"MOBA",
			"Abenteuer",
			"Tastaturen",
			"Mäuse",
			"Audio",
			"Monatlich",
			"Jährlich"
		],
		items: [
			["Wöchentliche Inhaltsplanung", "Beitragsideen für sieben Tage und ein Beispiel für den Veröffentlichungsplan"],
			["Check zur Vorbereitung des Kanals", "Überprüfung der Profilangaben und der Einheitlichkeit der Seite"],
			["Bericht zur Kampagnenanalyse", "Zusammenfassung der Reichweitenentwicklung anhand von Daten, die der Kanalinhaber nutzen darf"],
			["RPG-Konto · Asien-Server", "Stufe 48 · 12 Charaktere · 9 Outfits gesammelt"],
			["MOBA-Konto · Diamant-Rang", "Stufe 61 · 42 Helden · 18 Skins gesammelt"],
			["Abenteuerkonto · Bereit für Koop", "Stufe 32 · 6 Gebiete freigeschaltet · 5 Outfits gesammelt"],
			["Mechanische Tastatur im 75-%-Format", "Lineare Schalter · Im Betrieb austauschbar · USB-C"],
			["Kabellose Gaming-Maus mit 59 g", "Sensor mit 26.000 DPI · 2,4-GHz-Funkmodus"],
			["Gaming-Headset mit abnehmbarem Mikrofon", "50-mm-Treiber · 3,5-mm-Anschluss für PC und Konsolen"],
			["Abo für die Spielebibliothek · Starter", "Spielen am PC · 1 Profil · Monatliche Verlängerung"],
			["Abo für die Spielebibliothek · Plus", "Für PC und Mobilgeräte · Spielstände in der Cloud"],
			["Abo für die Spielebibliothek · Family", "Bis zu 4 Profile · Abo auf dem Hauptgerät verwalten"]
		]
	},
	ar: {
		categories: [
			"المحتوى",
			"القنوات",
			"الأدوات",
			"تقمّص الأدوار",
			"معارك الفرق",
			"المغامرات",
			"لوحات المفاتيح",
			"أجهزة الماوس",
			"الصوتيات",
			"شهري",
			"سنوي"
		],
		items: [
			["تخطيط المحتوى الأسبوعي", "أفكار منشورات لسبعة أيام ونموذج لجدول النشر"],
			["مراجعة جاهزية القناة", "مراجعة معلومات الملف الشخصي واتساق الصفحة"],
			["تقرير تحليلات الحملة", "ملخص لاتجاهات الوصول من بيانات يحق لمالك القناة استخدامها"],
			["حساب تقمّص أدوار · خادم آسيا", "المستوى 48 · 12 شخصية · 9 أزياء في المجموعة"],
			["حساب معارك فرق · رتبة ألماسي", "المستوى 61 · 42 بطلاً · 18 مظهراً في المجموعة"],
			["حساب مغامرات · جاهز للعب التعاوني", "المستوى 32 · 6 مناطق مفتوحة · 5 أزياء في المجموعة"],
			["لوحة مفاتيح ميكانيكية بتنسيق 75٪", "مفاتيح خطية · قابلة للتبديل أثناء التشغيل · USB-C"],
			["ماوس ألعاب لاسلكي بوزن 59 غرامًا", "مستشعر بدقة 26,000 DPI · وضع لاسلكي بتردد 2.4 غيغاهرتز"],
			["سماعة ألعاب بميكروفون قابل للفصل", "وحدات صوت بقطر 50 مم · اتصال 3.5 مم للحاسوب وأجهزة الألعاب"],
			["عضوية مكتبة الألعاب · Starter", "اللعب على الحاسوب · ملف شخصي واحد · تجديد شهري"],
			["عضوية مكتبة الألعاب · Plus", "تدعم الحاسوب والأجهزة المحمولة · حفظ سحابي"],
			["عضوية مكتبة الألعاب · Family", "حتى أربعة ملفات شخصية · إدارة العضوية من الجهاز الرئيسي"]
		]
	}
};
var itemIndex = new Map(items.map(([id], index) => [id, index]));
function localizePreviewMarketSample(item, code) {
	const translation = translations[localeCode(code)];
	const index = itemIndex.get(item.id);
	if (!translation || index === void 0) return item;
	const [title, description] = translation.items[index];
	const category = translation.categories[items[index][1]];
	return {
		...item,
		title,
		category,
		description
	};
}
function usePreviewMarketSamples() {
	const { locale } = useI18n({ useScope: "global" });
	return { localizeSample: (item) => localizePreviewMarketSample(item, locale.value) };
}
export { getPreviewArtwork as n, usePreviewMarketSamples as t };
