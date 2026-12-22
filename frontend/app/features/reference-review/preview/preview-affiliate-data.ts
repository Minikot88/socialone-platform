import { computed } from 'vue'
import { localeCode } from '../../../i18n'
import { usePreviewPortalCopy } from './preview-portal-copy'

export const previewListings = [
  { id: 'account-sample-1', game: 'Jade Valley', rank: 'Gold', level: 48, skins: 9, seller: 'Jade-Scout', updated: '2026-12-14T09:00:00+07:00' },
  { id: 'account-sample-2', game: 'Forest Arena', rank: 'Diamond', level: 61, skins: 18, seller: 'Arena-Guide', updated: '2026-12-12T13:00:00+07:00' },
  { id: 'account-sample-3', game: 'Moonlit Manor', rank: 'Silver', level: 32, skins: 5, seller: 'Manor-Map', updated: '2026-12-15T10:30:00+07:00' },
] as const

export const previewGear = [
  { id: 'gear-sample-1', brand: 'Arcadia Demo', platform: 'PC · macOS', rating: 4.8, reviewCount: 18, alternatePrice: 2490 },
  { id: 'gear-sample-2', brand: 'Pulse Demo', platform: 'PC', rating: 4.6, reviewCount: 23, alternatePrice: 1890 },
  { id: 'gear-sample-3', brand: 'Arcadia Demo', platform: 'PC · Console', rating: 4.7, reviewCount: 15, alternatePrice: 1590 },
] as const

export const previewPlans = [
  { id: 'member-sample-1', provider: 'Arcadia Play', platform: 'PC', profiles: 1 },
  { id: 'member-sample-2', provider: 'Arcadia Play', platform: 'PC · Mobile', profiles: 1 },
  { id: 'member-sample-3', provider: 'Arcadia Play', platform: 'PC · Mobile', profiles: 4 },
] as const

const keys = ['gameTitle', 'rank', 'level', 'skins', 'seller', 'report', 'reported', 'contact', 'gallery', 'ratings', 'related', 'profiles', 'cancelRenewal'] as const
type PreviewAffiliateCopy = Record<(typeof keys)[number], string>
const rows: Record<string, string> = {
  th: 'ชื่อเกม|แรงก์|เลเวลขั้นต่ำ|จำนวนสกินขั้นต่ำ|ผู้ลงประกาศ|รายงานประกาศ|บันทึกรายงานในพรีวิวแล้ว|ช่องทางติดต่อในพรีวิว|ขยายภาพ|คะแนนรีวิว|รายการที่เกี่ยวข้อง|จำนวนโปรไฟล์|ยกเลิกก่อนรอบต่ออายุถัดไป',
  en: 'Game title|Rank|Minimum level|Minimum skins|Seller|Report listing|Report saved in this preview|Preview contact|Enlarge image|Ratings|Related listings|Profiles|Cancel before the next renewal',
  'zh-hans': '游戏名称|段位|最低等级|最少皮肤数|发布者|举报信息|举报已保存在预览中|预览联系方式|放大图片|评分|相关条目|档案数量|请在下一次续订前取消',
  'zh-hant': '遊戲名稱|段位|最低等級|最少造型數|發佈者|檢舉刊登|檢舉已儲存在預覽中|預覽聯絡方式|放大圖片|評分|相關項目|個人檔案數|請在下次續訂前取消',
  ja: 'ゲーム名|ランク|最低レベル|スキンの最小数|出品者|出品を報告|プレビューに報告を保存しました|連絡先の例|画像を拡大|評価|関連する出品|プロフィール数|次回の更新前に解約',
  ko: '게임 이름|랭크|최소 레벨|최소 스킨 수|등록자|게시물 신고|미리보기에 신고를 저장했습니다|미리보기 연락처|이미지 확대|평점|관련 목록|프로필 수|다음 갱신 전에 해지',
  id: 'Judul game|Peringkat|Level minimum|Skin minimum|Penjual|Laporkan iklan|Laporan tersimpan di pratinjau|Kontak pratinjau|Perbesar gambar|Penilaian|Iklan terkait|Jumlah profil|Batalkan sebelum perpanjangan berikutnya',
  ms: 'Nama permainan|Pangkat|Tahap minimum|Bilangan skin minimum|Pengiklan|Laporkan iklan|Laporan disimpan dalam pratonton|Hubungan pratonton|Besarkan gambar|Penilaian|Iklan berkaitan|Bilangan profil|Batalkan sebelum pembaharuan seterusnya',
  vi: 'Tên trò chơi|Hạng|Cấp tối thiểu|Số trang phục tối thiểu|Người đăng|Báo cáo tin|Báo cáo đã lưu trong bản xem trước|Liên hệ mẫu|Phóng to ảnh|Điểm đánh giá|Tin liên quan|Số hồ sơ|Hủy trước kỳ gia hạn tiếp theo',
  es: 'Nombre del juego|Rango|Nivel mínimo|Aspectos mínimos|Vendedor|Denunciar anuncio|Denuncia guardada en la vista previa|Contacto de muestra|Ampliar imagen|Valoraciones|Anuncios relacionados|Perfiles|Cancela antes de la próxima renovación',
  pt: 'Nome do jogo|Classificação|Nível mínimo|Visuais mínimos|Anunciante|Denunciar anúncio|Denúncia salva na prévia|Contato de exemplo|Ampliar imagem|Avaliações|Anúncios relacionados|Perfis|Cancele antes da próxima renovação',
  fr: 'Nom du jeu|Rang|Niveau minimum|Nombre minimum de skins|Vendeur|Signaler l’annonce|Signalement enregistré dans l’aperçu|Coordonnées de démonstration|Agrandir l’image|Évaluations|Annonces similaires|Profils|Annuler avant le prochain renouvellement',
  de: 'Spieltitel|Rang|Mindeststufe|Minimale Anzahl an Skins|Anbieter|Anzeige melden|Meldung in der Vorschau gespeichert|Beispielkontakt|Bild vergrößern|Bewertungen|Ähnliche Anzeigen|Profile|Vor der nächsten Verlängerung kündigen',
  ar: 'اسم اللعبة|الرتبة|الحد الأدنى للمستوى|الحد الأدنى للمظاهر|المعلن|الإبلاغ عن الإعلان|حُفظ البلاغ في المعاينة|جهة اتصال تجريبية|تكبير الصورة|التقييمات|إعلانات ذات صلة|الملفات الشخصية|ألغِ قبل التجديد التالي',
}
const featuredLabels: Record<string, string> = {
  th: 'รายการแนะนำ', en: 'Featured', 'zh-hans': '精选', 'zh-hant': '精選', ja: 'おすすめ',
  ko: '추천', id: 'Pilihan', ms: 'Pilihan', vi: 'Nổi bật', es: 'Destacados', pt: 'Destaques',
  fr: 'Sélection', de: 'Empfehlungen', ar: 'مختارات',
}

export function usePreviewAffiliateCopy() {
  const { locale } = usePreviewPortalCopy()
  return computed(() => {
    const code = localeCode(locale.value)
    const row = (rows[code] ?? rows.en!).split('|')
    const content = Object.fromEntries(keys.map((key, index) => [key, row[index]])) as PreviewAffiliateCopy
    return { ...content, featured: featuredLabels[code] ?? featuredLabels.en! }
  })
}
