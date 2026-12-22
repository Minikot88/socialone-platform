type Labels = {
  sample: string
  sync: string
  unavailable: string
  pending: string
  priceReview: string
  syncedPackages: string
}

const labels: Record<string, Labels> & { en: Labels } = {
  th: {
    sample: 'ข้อมูลตัวอย่าง · ภาพประกอบ',
    sync: 'ซิงก์ล่าสุด',
    unavailable: 'ยังไม่พร้อมให้บริการ',
    pending: 'รอตรวจสอบก่อนเผยแพร่',
    priceReview: 'กำลังตรวจสอบราคา',
    syncedPackages: '{count} แพ็กเกจ · รออนุมัติราคา',
  },
  en: {
    sample: 'Sample data · Illustrative image',
    sync: 'Last synced',
    unavailable: 'Not yet available',
    pending: 'Pending review before publishing',
    priceReview: 'Price under review',
    syncedPackages: '{count} packages · retail approval pending',
  },
  'zh-hans': {
    sample: '示例数据 · 示意图片',
    sync: '最近同步',
    unavailable: '暂未提供',
    pending: '发布前待审核',
    priceReview: '价格审核中',
    syncedPackages: '{count} 个套餐 · 等待零售价审批',
  },
  'zh-hant': {
    sample: '範例資料 · 示意圖片',
    sync: '最近同步',
    unavailable: '尚未提供',
    pending: '發布前待審核',
    priceReview: '價格審核中',
    syncedPackages: '{count} 個方案 · 等待零售價審核',
  },
  ja: {
    sample: 'サンプルデータ · イメージ画像',
    sync: '最終同期',
    unavailable: '現在ご利用いただけません',
    pending: '公開前の確認待ち',
    priceReview: '価格を確認中',
    syncedPackages: '{count} パッケージ · 販売価格の承認待ち',
  },
  ko: {
    sample: '샘플 데이터 · 참고 이미지',
    sync: '마지막 동기화',
    unavailable: '아직 이용할 수 없습니다',
    pending: '게시 전 검토 대기 중',
    priceReview: '가격 검토 중',
    syncedPackages: '{count}개 패키지 · 판매가 승인 대기 중',
  },
  id: {
    sample: 'Data contoh · Gambar ilustrasi',
    sync: 'Terakhir disinkronkan',
    unavailable: 'Belum tersedia',
    pending: 'Menunggu tinjauan sebelum diterbitkan',
    priceReview: 'Harga sedang ditinjau',
    syncedPackages: '{count} paket · menunggu persetujuan harga jual',
  },
  ms: {
    sample: 'Data contoh · Gambar ilustrasi',
    sync: 'Kali terakhir disegerakkan',
    unavailable: 'Belum tersedia',
    pending: 'Menunggu semakan sebelum diterbitkan',
    priceReview: 'Harga sedang disemak',
    syncedPackages: '{count} pakej · menunggu kelulusan harga runcit',
  },
  vi: {
    sample: 'Dữ liệu mẫu · Hình ảnh minh họa',
    sync: 'Đồng bộ lần cuối',
    unavailable: 'Chưa khả dụng',
    pending: 'Chờ duyệt trước khi xuất bản',
    priceReview: 'Đang xác minh giá',
    syncedPackages: '{count} gói · chờ duyệt giá bán lẻ',
  },
  es: {
    sample: 'Datos de ejemplo · Imagen ilustrativa',
    sync: 'Última sincronización',
    unavailable: 'Aún no disponible',
    pending: 'Pendiente de revisión antes de publicar',
    priceReview: 'Precio en revisión',
    syncedPackages: '{count} paquetes · pendiente de aprobación del precio',
  },
  pt: {
    sample: 'Dados de exemplo · Imagem ilustrativa',
    sync: 'Última sincronização',
    unavailable: 'Ainda não disponível',
    pending: 'Aguardando revisão antes da publicação',
    priceReview: 'Preço em análise',
    syncedPackages: '{count} pacotes · aguardando aprovação do preço',
  },
  fr: {
    sample: 'Données exemple · Image illustrative',
    sync: 'Dernière synchronisation',
    unavailable: 'Pas encore disponible',
    pending: 'En attente de validation avant publication',
    priceReview: 'Prix en cours de vérification',
    syncedPackages: '{count} forfaits · prix de vente en attente d’approbation',
  },
  de: {
    sample: 'Beispieldaten · Beispielbild',
    sync: 'Zuletzt synchronisiert',
    unavailable: 'Noch nicht verfügbar',
    pending: 'Prüfung vor Veröffentlichung ausstehend',
    priceReview: 'Preis wird geprüft',
    syncedPackages: '{count} Pakete · Freigabe des Verkaufspreises ausstehend',
  },
  ar: {
    sample: 'بيانات تجريبية · صورة توضيحية',
    sync: 'آخر مزامنة',
    unavailable: 'غير متاح بعد',
    pending: 'بانتظار المراجعة قبل النشر',
    priceReview: 'السعر قيد المراجعة',
    syncedPackages: '{count} باقات · بانتظار اعتماد سعر البيع',
  },
}

function forLocale(locale: string, key: keyof Labels): string {
  const normalized = locale.trim().replaceAll('_', '-').toLowerCase()
  const parts = normalized.split('-').filter(Boolean)
  let language = parts[0] ?? ''

  if (language === 'zh') {
    const script = parts.find((part) => part === 'hans' || part === 'hant')
    const region = parts.find((part) => part.length === 2)
    language = script === 'hant' || (!script && region && ['tw', 'hk', 'mo'].includes(region))
      ? 'zh-hant'
      : 'zh-hans'
  }

  return (labels[language] ?? labels.en)[key]
}

export function sampleLabel(locale: string): string {
  return forLocale(locale, 'sample')
}

export function syncLabel(locale: string): string {
  return forLocale(locale, 'sync')
}

export function unavailableLabel(locale: string): string {
  return forLocale(locale, 'unavailable')
}

export function pendingLabel(locale: string): string {
  return forLocale(locale, 'pending')
}

export function priceReviewLabel(locale: string): string {
  return forLocale(locale, 'priceReview')
}

export function syncedPackagesLabel(locale: string, count: number): string {
  return forLocale(locale, 'syncedPackages').replace('{count}', new Intl.NumberFormat(locale).format(count))
}
