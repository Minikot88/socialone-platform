import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { localeCode } from '../i18n'

type ModuleCopy = {
  marketIntro: Record<'games' | 'social' | 'accounts' | 'gear' | 'memberships', string>
  adminChart: Record<'title' | 'subtitle' | 'week' | 'month' | 'overview' | 'latest' | 'items' | 'sectionItems', string>
  marketText: Record<'featuredGames' | 'maxPrice' | 'unlimited' | 'chooseForPackages' | 'results', string>
}

const moduleMessages: Record<string, ModuleCopy> & { th: ModuleCopy } = {
  th: {
    marketIntro: {
      games: "ค้นหาเกมของคุณและเลือกแพ็กเกจจาก 24term",
      social: "เลือกบริการสำหรับวางแผนและดูแลช่องทาง",
      accounts: "ค้นประกาศและทดลองติดต่อผู้ลงประกาศ",
      gear: "เทียบสเปกและราคาก่อนเลือกอุปกรณ์",
      memberships: "เปรียบเทียบสิทธิประโยชน์รายเดือนและรายปี",
    },
    adminChart: {
      title: "แนวโน้มคำสั่งซื้อ",
      subtitle: "จำนวนรายการ",
      week: "7 วัน",
      month: "30 วัน",
      overview: "ภาพรวมงานวันนี้",
      latest: "รายการล่าสุด",
      items: "รายการ",
      sectionItems: "รายการในหมวดนี้",
    },
    marketText: {
      featuredGames: "เกมแนะนำ",
      maxPrice: "ราคาสูงสุด (บาท)",
      unlimited: "ไม่จำกัด",
      chooseForPackages: "เลือกเกมเพื่อดูแพ็กเกจและทดลองเติมเกม",
      results: "รายการ",
    },
  },
  en: {
    marketIntro: {
      games: "Find your game and choose a package from 24term",
      social: "Explore services to plan and manage your channels",
      accounts: "Browse listings and try contacting a seller",
      gear: "Compare specs and prices before choosing gear",
      memberships: "Compare the benefits of monthly and annual plans",
    },
    adminChart: {
      title: "Order trends",
      subtitle: "Order count",
      week: "7 days",
      month: "30 days",
      overview: "Today’s overview",
      latest: "Recent records",
      items: "Records",
      sectionItems: "Records in this section",
    },
    marketText: {
      featuredGames: "Featured games",
      maxPrice: "Maximum price (THB)",
      unlimited: "No limit",
      chooseForPackages: "Choose a game to see packages and try a top-up",
      results: "Results",
    },
  },
  'zh-hans': {
    marketIntro: {
      games: "查找游戏并选择 24term 提供的充值套餐",
      social: "查看用于规划内容和管理渠道的服务",
      accounts: "浏览刊登信息并试用联系卖家的功能",
      gear: "选购设备前比较规格和价格",
      memberships: "比较月度和年度会员权益",
    },
    adminChart: {
      title: "订单趋势",
      subtitle: "订单数量",
      week: "7 天",
      month: "30 天",
      overview: "今日概览",
      latest: "近期记录",
      items: "条记录",
      sectionItems: "本部分的记录",
    },
    marketText: {
      featuredGames: "推荐游戏",
      maxPrice: "最高价格（泰铢）",
      unlimited: "不限",
      chooseForPackages: "选择游戏以查看套餐并试用充值",
      results: "条结果",
    },
  },
  'zh-hant': {
    marketIntro: {
      games: "尋找你的遊戲並選擇 24term 提供的儲值方案",
      social: "查看用於規劃內容和管理頻道的服務",
      accounts: "瀏覽刊登資訊並試用聯絡賣家的功能",
      gear: "選購設備前比較規格和價格",
      memberships: "比較月度和年度會員權益",
    },
    adminChart: {
      title: "訂單趨勢",
      subtitle: "訂單數量",
      week: "7 天",
      month: "30 天",
      overview: "今日概覽",
      latest: "近期紀錄",
      items: "筆紀錄",
      sectionItems: "本區段的紀錄",
    },
    marketText: {
      featuredGames: "推薦遊戲",
      maxPrice: "最高價格（泰銖）",
      unlimited: "不限",
      chooseForPackages: "選擇遊戲以查看方案並試用儲值",
      results: "筆結果",
    },
  },
  ja: {
    marketIntro: {
      games: "ゲームを探して 24term のチャージパッケージを選びましょう",
      social: "コンテンツの計画やチャンネル管理に役立つサービスを探しましょう",
      accounts: "出品一覧を見て、出品者への連絡を試せます",
      gear: "機材を選ぶ前に仕様と価格を比較しましょう",
      memberships: "月間プランと年間プランの特典を比較しましょう",
    },
    adminChart: {
      title: "注文の推移",
      subtitle: "注文数",
      week: "7 日間",
      month: "30 日間",
      overview: "今日の概要",
      latest: "最近の記録",
      items: "件",
      sectionItems: "このセクションの記録",
    },
    marketText: {
      featuredGames: "おすすめゲーム",
      maxPrice: "上限価格（THB）",
      unlimited: "上限なし",
      chooseForPackages: "ゲームを選んでパッケージを確認し、チャージを試す",
      results: "件",
    },
  },
  ko: {
    marketIntro: {
      games: "게임을 찾고 24term 충전 패키지를 선택하세요",
      social: "콘텐츠를 기획하고 채널을 관리하는 서비스를 살펴보세요",
      accounts: "등록 목록을 둘러보고 판매자 문의를 체험해 보세요",
      gear: "장비를 고르기 전에 사양과 가격을 비교하세요",
      memberships: "월간 및 연간 플랜의 혜택을 비교하세요",
    },
    adminChart: {
      title: "주문 추이",
      subtitle: "주문 수",
      week: "7일",
      month: "30일",
      overview: "오늘의 개요",
      latest: "최근 기록",
      items: "건",
      sectionItems: "이 섹션의 기록",
    },
    marketText: {
      featuredGames: "추천 게임",
      maxPrice: "최대 가격 (THB)",
      unlimited: "제한 없음",
      chooseForPackages: "게임을 선택해 패키지를 확인하고 충전을 체험하세요",
      results: "건",
    },
  },
  id: {
    marketIntro: {
      games: "Temukan game Anda dan pilih paket dari 24term",
      social: "Jelajahi layanan untuk merencanakan konten dan mengelola kanal",
      accounts: "Lihat daftar iklan dan coba hubungi penjual",
      gear: "Bandingkan spesifikasi dan harga sebelum memilih perangkat",
      memberships: "Bandingkan manfaat paket bulanan dan tahunan",
    },
    adminChart: {
      title: "Tren pesanan",
      subtitle: "Jumlah pesanan",
      week: "7 hari",
      month: "30 hari",
      overview: "Ringkasan hari ini",
      latest: "Catatan terbaru",
      items: "Catatan",
      sectionItems: "Catatan di bagian ini",
    },
    marketText: {
      featuredGames: "Game pilihan",
      maxPrice: "Harga maksimum (THB)",
      unlimited: "Tanpa batas",
      chooseForPackages: "Pilih game untuk melihat paket dan mencoba isi ulang",
      results: "Hasil",
    },
  },
  ms: {
    marketIntro: {
      games: "Cari permainan anda dan pilih pakej daripada 24term",
      social: "Terokai perkhidmatan untuk merancang kandungan dan mengurus saluran",
      accounts: "Semak senarai iklan dan cuba hubungi penjual",
      gear: "Bandingkan spesifikasi dan harga sebelum memilih peralatan",
      memberships: "Bandingkan manfaat pelan bulanan dan tahunan",
    },
    adminChart: {
      title: "Trend pesanan",
      subtitle: "Bilangan pesanan",
      week: "7 hari",
      month: "30 hari",
      overview: "Ringkasan hari ini",
      latest: "Rekod terkini",
      items: "Rekod",
      sectionItems: "Rekod dalam bahagian ini",
    },
    marketText: {
      featuredGames: "Permainan pilihan",
      maxPrice: "Harga maksimum (THB)",
      unlimited: "Tiada had",
      chooseForPackages: "Pilih permainan untuk melihat pakej dan mencuba tambah nilai",
      results: "Hasil",
    },
  },
  vi: {
    marketIntro: {
      games: "Tìm trò chơi và chọn gói nạp từ 24term",
      social: "Khám phá các dịch vụ lập kế hoạch nội dung và quản lý kênh",
      accounts: "Xem tin đăng và thử liên hệ người bán",
      gear: "So sánh thông số và giá trước khi chọn thiết bị",
      memberships: "So sánh quyền lợi của các gói theo tháng và theo năm",
    },
    adminChart: {
      title: "Xu hướng đơn hàng",
      subtitle: "Số lượng đơn hàng",
      week: "7 ngày",
      month: "30 ngày",
      overview: "Tổng quan hôm nay",
      latest: "Bản ghi gần đây",
      items: "Bản ghi",
      sectionItems: "Bản ghi trong mục này",
    },
    marketText: {
      featuredGames: "Trò chơi nổi bật",
      maxPrice: "Giá tối đa (THB)",
      unlimited: "Không giới hạn",
      chooseForPackages: "Chọn trò chơi để xem gói và thử nạp",
      results: "Kết quả",
    },
  },
  es: {
    marketIntro: {
      games: "Busca tu juego y elige un paquete de 24term",
      social: "Explora servicios para planificar contenido y gestionar canales",
      accounts: "Consulta anuncios y prueba la opción de contactar con vendedores",
      gear: "Compara las especificaciones y los precios antes de elegir tu equipo",
      memberships: "Compara las ventajas de los planes mensuales y anuales",
    },
    adminChart: {
      title: "Tendencia de pedidos",
      subtitle: "Número de pedidos",
      week: "7 días",
      month: "30 días",
      overview: "Resumen de hoy",
      latest: "Registros recientes",
      items: "Registros",
      sectionItems: "Registros de esta sección",
    },
    marketText: {
      featuredGames: "Juegos destacados",
      maxPrice: "Precio máximo (THB)",
      unlimited: "Sin límite",
      chooseForPackages: "Elige un juego para ver sus paquetes y probar una recarga",
      results: "Resultados",
    },
  },
  pt: {
    marketIntro: {
      games: "Encontre seu jogo e escolha um pacote da 24term",
      social: "Explore serviços para planejar conteúdo e gerenciar canais",
      accounts: "Veja os anúncios e experimente a opção de contatar um vendedor",
      gear: "Compare as especificações e os preços antes de escolher seu equipamento",
      memberships: "Compare os benefícios dos planos mensais e anuais",
    },
    adminChart: {
      title: "Tendência de pedidos",
      subtitle: "Número de pedidos",
      week: "7 dias",
      month: "30 dias",
      overview: "Resumo de hoje",
      latest: "Registros recentes",
      items: "Registros",
      sectionItems: "Registros desta seção",
    },
    marketText: {
      featuredGames: "Jogos em destaque",
      maxPrice: "Preço máximo (THB)",
      unlimited: "Sem limite",
      chooseForPackages: "Escolha um jogo para ver os pacotes e testar uma recarga",
      results: "Resultados",
    },
  },
  fr: {
    marketIntro: {
      games: "Trouvez votre jeu et choisissez un pack de recharge 24term",
      social: "Découvrez les services de planification de contenu et de gestion de vos canaux",
      accounts: "Parcourez les annonces et essayez la prise de contact avec un vendeur",
      gear: "Comparez les caractéristiques et les prix avant de choisir votre équipement",
      memberships: "Comparez les avantages des formules mensuelles et annuelles",
    },
    adminChart: {
      title: "Évolution des commandes",
      subtitle: "Nombre de commandes",
      week: "7 jours",
      month: "30 jours",
      overview: "Aperçu du jour",
      latest: "Enregistrements récents",
      items: "Enregistrements",
      sectionItems: "Enregistrements de cette section",
    },
    marketText: {
      featuredGames: "Jeux à la une",
      maxPrice: "Prix maximal (THB)",
      unlimited: "Sans limite",
      chooseForPackages: "Choisissez un jeu pour voir ses packs et simuler une recharge",
      results: "Résultats",
    },
  },
  de: {
    marketIntro: {
      games: "Finde dein Spiel und wähle ein Aufladepaket von 24term",
      social: "Entdecke Dienste zur Planung von Inhalten und zur Kanalverwaltung",
      accounts: "Durchsuche die Anzeigen und probiere aus, wie du einen Verkäufer kontaktierst",
      gear: "Vergleiche technische Daten und Preise, bevor du deine Ausrüstung auswählst",
      memberships: "Vergleiche die Vorteile der Monats- und Jahrestarife",
    },
    adminChart: {
      title: "Bestellentwicklung",
      subtitle: "Anzahl der Bestellungen",
      week: "7 Tage",
      month: "30 Tage",
      overview: "Heutiger Überblick",
      latest: "Neueste Einträge",
      items: "Einträge",
      sectionItems: "Einträge in diesem Bereich",
    },
    marketText: {
      featuredGames: "Empfohlene Spiele",
      maxPrice: "Höchstpreis (THB)",
      unlimited: "Keine Obergrenze",
      chooseForPackages: "Wähle ein Spiel aus, um Pakete zu sehen und das Aufladen auszuprobieren",
      results: "Ergebnisse",
    },
  },
  ar: {
    marketIntro: {
      games: "ابحث عن لعبتك واختر إحدى باقات الشحن من 24term",
      social: "استكشف خدمات تخطيط المحتوى وإدارة القنوات",
      accounts: "تصفّح الإعلانات وجرّب التواصل مع البائع",
      gear: "قارن المواصفات والأسعار قبل اختيار معداتك",
      memberships: "قارن مزايا الخطط الشهرية والسنوية",
    },
    adminChart: {
      title: "اتجاهات الطلبات",
      subtitle: "عدد الطلبات",
      week: "٧ أيام",
      month: "٣٠ يومًا",
      overview: "نظرة عامة على اليوم",
      latest: "السجلات الأخيرة",
      items: "سجلات",
      sectionItems: "السجلات في هذا القسم",
    },
    marketText: {
      featuredGames: "ألعاب مميّزة",
      maxPrice: "الحد الأقصى للسعر (بات تايلاندي)",
      unlimited: "دون حدّ",
      chooseForPackages: "اختر لعبةً لعرض الباقات وتجربة الشحن",
      results: "نتائج",
    },
  },
}

export function usePreviewModuleCopy() {
  const { locale } = useI18n({ useScope: 'global' })
  const language = computed(() => localeCode(locale.value))
  const messages = computed(() => moduleMessages[language.value] ?? moduleMessages.th)

  function chartAxisLabels(period: 'week' | 'month'): string[] {
    if (period === 'week') {
      const weekday = new Intl.DateTimeFormat(language.value, { weekday: 'short', timeZone: 'UTC' })
      // The first seven UTC dates of January 2024 are Monday through Sunday.
      return [1, 2, 3, 4, 5, 6, 7].map(day => weekday.format(new Date(Date.UTC(2024, 0, day))))
    }
    const number = new Intl.NumberFormat(language.value)
    return [1, 5, 10, 15, 20, 25, 30].map(day => number.format(day))
  }

  return {
    marketIntro: computed(() => messages.value.marketIntro),
    adminChart: computed(() => messages.value.adminChart),
    marketText: computed(() => messages.value.marketText),
    chartAxisLabels,
  }
}
