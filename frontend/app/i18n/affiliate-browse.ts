type BrowseCopy = { updatedAfter: string; updatedBefore: string; oldest: string; reset: string }

export const affiliateBrowseLocales = {
  th: { updatedAfter: 'ตรวจสอบตั้งแต่วันที่ (UTC)', updatedBefore: 'ตรวจสอบถึงวันที่ (UTC)', oldest: 'ตรวจสอบเก่าสุด', reset: 'ล้างการค้นหา ตัวกรอง และรายการเปรียบเทียบ' },
  en: { updatedAfter: 'Checked on or after (UTC)', updatedBefore: 'Checked on or before (UTC)', oldest: 'Oldest check first', reset: 'Reset search, filters, and comparison' },
  'zh-hans': { updatedAfter: '核查起始日期（UTC）', updatedBefore: '核查截止日期（UTC）', oldest: '最早核查优先', reset: '重置搜索、筛选和比较' },
  'zh-hant': { updatedAfter: '查核起始日期（UTC）', updatedBefore: '查核截止日期（UTC）', oldest: '最早查核優先', reset: '重設搜尋、篩選與比較' },
  ja: { updatedAfter: '確認日の開始日（UTC）', updatedBefore: '確認日の終了日（UTC）', oldest: '確認日が古い順', reset: '検索・絞り込み・比較をリセット' },
  ko: { updatedAfter: '확인 시작일 (UTC)', updatedBefore: '확인 종료일 (UTC)', oldest: '오래된 확인일 순', reset: '검색, 필터 및 비교 초기화' },
  id: { updatedAfter: 'Diperiksa sejak (UTC)', updatedBefore: 'Diperiksa hingga (UTC)', oldest: 'Pemeriksaan terlama', reset: 'Reset pencarian, filter, dan perbandingan' },
  ms: { updatedAfter: 'Disemak mulai (UTC)', updatedBefore: 'Disemak hingga (UTC)', oldest: 'Semakan paling lama', reset: 'Tetapkan semula carian, penapis dan perbandingan' },
  vi: { updatedAfter: 'Đã kiểm tra từ ngày (UTC)', updatedBefore: 'Đã kiểm tra đến ngày (UTC)', oldest: 'Kiểm tra cũ nhất trước', reset: 'Đặt lại tìm kiếm, bộ lọc và so sánh' },
  es: { updatedAfter: 'Verificado desde (UTC)', updatedBefore: 'Verificado hasta (UTC)', oldest: 'Verificación más antigua primero', reset: 'Restablecer búsqueda, filtros y comparación' },
  pt: { updatedAfter: 'Verificado a partir de (UTC)', updatedBefore: 'Verificado até (UTC)', oldest: 'Verificação mais antiga primeiro', reset: 'Redefinir pesquisa, filtros e comparação' },
  fr: { updatedAfter: 'Vérifié à partir du (UTC)', updatedBefore: 'Vérifié jusqu’au (UTC)', oldest: 'Vérification la plus ancienne d’abord', reset: 'Réinitialiser la recherche, les filtres et la comparaison' },
  de: { updatedAfter: 'Geprüft ab (UTC)', updatedBefore: 'Geprüft bis (UTC)', oldest: 'Älteste Prüfung zuerst', reset: 'Suche, Filter und Vergleich zurücksetzen' },
  ar: { updatedAfter: 'تم التحقق في أو بعد (UTC)', updatedBefore: 'تم التحقق في أو قبل (UTC)', oldest: 'الأقدم تحققًا أولًا', reset: 'إعادة ضبط البحث وعوامل التصفية والمقارنة' },
} satisfies Record<string, BrowseCopy>

export function affiliateBrowseCopy(locale: string): BrowseCopy {
  return affiliateBrowseLocales[locale as keyof typeof affiliateBrowseLocales] ?? affiliateBrowseLocales.th
}
