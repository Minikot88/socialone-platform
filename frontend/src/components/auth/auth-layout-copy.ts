import { localeCode } from '../../i18n'

const messages = {
  th: ['ศูนย์รวมบริการดิจิทัลและเกม', 'เข้าถึงบัญชีได้สะดวก', 'จัดการบัญชีและติดตามรายการของคุณ', 'บริการหลากหลาย', 'เติมเกม โซเชียล และอุปกรณ์เกมมิ่ง', 'เลือกตามงบของคุณ', 'ดูราคาและโปรโมชันก่อนตัดสินใจ', 'นโยบายความเป็นส่วนตัว'],
  en: ['Your hub for gaming and digital services', 'Easy account access', 'Manage your account and track your activity', 'A range of services', 'Game top-ups, social services, and gaming gear', 'Find options for your budget', 'Review prices and offers before you decide', 'Privacy policy'],
  ar: ['وجهتك للألعاب والخدمات الرقمية', 'دخول سهل إلى الحساب', 'أدر حسابك وتابع نشاطك', 'خدمات متنوعة', 'شحن الألعاب وخدمات التواصل ومعدات الألعاب', 'خيارات تناسب ميزانيتك', 'اطّلع على الأسعار والعروض قبل الاختيار', 'سياسة الخصوصية'],
  de: ['Deine Plattform für Gaming und digitale Dienste', 'Einfacher Kontozugriff', 'Verwalte dein Konto und behalte deine Aktivitäten im Blick', 'Vielfältige Dienste', 'Spielguthaben, Social-Media-Dienste und Gaming-Zubehör', 'Passende Optionen für dein Budget', 'Prüfe Preise und Angebote vor deiner Auswahl', 'Datenschutz'],
  es: ['Tu centro de juegos y servicios digitales', 'Acceso sencillo a tu cuenta', 'Gestiona tu cuenta y consulta tu actividad', 'Servicios variados', 'Recargas de juegos, servicios sociales y accesorios de juego', 'Opciones para tu presupuesto', 'Consulta los precios y las ofertas antes de decidir', 'Política de privacidad'],
  fr: ['Votre espace jeux et services numériques', 'Accédez facilement à votre compte', 'Gérez votre compte et suivez votre activité', 'Des services variés', 'Recharges de jeux, services sociaux et accessoires de jeu', 'Des options adaptées à votre budget', 'Consultez les prix et les offres avant de choisir', 'Politique de confidentialité'],
  id: ['Pusat gim dan layanan digital Anda', 'Akses akun dengan mudah', 'Kelola akun dan pantau aktivitas Anda', 'Beragam layanan', 'Isi ulang gim, layanan sosial, dan perlengkapan gim', 'Pilihan sesuai anggaran Anda', 'Cek harga dan promo sebelum memilih', 'Kebijakan privasi'],
  ja: ['ゲームとデジタルサービスの総合サイト', 'アカウントにかんたんアクセス', 'アカウントの管理と利用履歴の確認', '幅広いサービス', 'ゲームチャージ、SNSサービス、ゲーミング機器', '予算に合ったサービスを探す', '選ぶ前に価格やキャンペーンを確認', 'プライバシーポリシー'],
  ko: ['게임과 디지털 서비스를 한곳에서', '간편한 계정 접근', '계정을 관리하고 이용 내역을 확인하세요', '다양한 서비스', '게임 충전, 소셜 서비스, 게이밍 장비', '예산에 맞는 선택', '결정하기 전에 가격과 혜택을 확인하세요', '개인정보 처리방침'],
  ms: ['Pusat permainan dan perkhidmatan digital anda', 'Akses akaun dengan mudah', 'Urus akaun dan pantau aktiviti anda', 'Pelbagai perkhidmatan', 'Tambah nilai permainan, perkhidmatan sosial dan peralatan permainan', 'Pilihan mengikut bajet anda', 'Semak harga dan tawaran sebelum memilih', 'Dasar privasi'],
  pt: ['Seu espaço de jogos e serviços digitais', 'Acesso fácil à sua conta', 'Gerencie sua conta e acompanhe suas atividades', 'Diversos serviços', 'Recargas de jogos, serviços sociais e acessórios gamer', 'Opções para seu orçamento', 'Confira preços e ofertas antes de decidir', 'Política de privacidade'],
  vi: ['Trung tâm trò chơi và dịch vụ số của bạn', 'Dễ dàng truy cập tài khoản', 'Quản lý tài khoản và theo dõi hoạt động', 'Dịch vụ đa dạng', 'Nạp game, dịch vụ mạng xã hội và thiết bị chơi game', 'Lựa chọn phù hợp với ngân sách', 'Xem giá và ưu đãi trước khi quyết định', 'Chính sách quyền riêng tư'],
  'zh-hans': ['您的游戏和数字服务平台', '便捷访问账户', '管理账户并查看活动记录', '多种服务可选', '游戏充值、社交服务与游戏装备', '寻找适合预算的选项', '选择前查看价格和优惠', '隐私政策'],
  'zh-hant': ['您的遊戲與數位服務平台', '輕鬆存取帳戶', '管理帳戶並查看活動記錄', '多種服務可選', '遊戲儲值、社群服務與遊戲裝備', '尋找符合預算的選項', '選擇前查看價格和優惠', '隱私權政策'],
} as const

export function authLayoutCopy(locale: string) {
  const normalized = localeCode(locale)
  const copy = Object.hasOwn(messages, normalized) ? messages[normalized as keyof typeof messages] : messages.en
  const [tagline, accessTitle, accessBody, servicesTitle, servicesBody, offersTitle, offersBody, privacy] =
    copy
  return { tagline, accessTitle, accessBody, servicesTitle, servicesBody, offersTitle, offersBody, privacy }
}
