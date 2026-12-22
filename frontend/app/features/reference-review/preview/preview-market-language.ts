import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { localeCode } from '../../../i18n'

const keys = ['saveItem', 'saved', 'compare', 'added', 'tryFilters', 'sampleOrder', 'sampleOutcome', 'sampleTotal', 'noOrders', 'savedHint', 'chooseTwo', 'enquiry', 'verifySeller', 'previewMessage', 'storedLocally'] as const
type Key = (typeof keys)[number]

const source: Record<string, string> = {
  th: 'เก็บไว้|บันทึกแล้ว|เปรียบเทียบ|เลือกเทียบแล้ว|ลองเปลี่ยนคำค้นหาหรือหมวดหมู่|สร้างรายการตัวอย่าง|ผลที่ต้องการทดลอง|ยอดรวมตัวอย่าง|ยังไม่มีรายการจำลอง|กดเก็บไว้จากหน้ารายการเพื่อกลับมาดูภายหลัง|เลือกอย่างน้อยสองรายการ|ข้อความสอบถาม|ตรวจสอบหลักฐานเจ้าของบัญชีก่อนติดต่อผู้ลงประกาศ|ดูตัวอย่างข้อความ|บันทึกข้อความไว้เฉพาะในพรีวิวนี้',
  en: 'Save item|Saved|Compare|Added to comparison|Try another search or category|Create preview order|Preview outcome|Preview total|No preview orders yet|Save items from the catalog to find them here|Choose at least two items|Enquiry message|Verify the account owner before contacting the seller|Preview message|Message saved in this preview',
  'zh-hans': '收藏|已收藏|比较|已加入比较|试试其他搜索词或分类|创建预览订单|预览结果|预览总额|暂无预览订单|从目录收藏商品后可在这里查看|请选择至少两件商品|咨询留言|联系卖家前请核实账户归属|预览留言|留言已保存在本预览中',
  'zh-hant': '收藏|已收藏|比較|已加入比較|試試其他搜尋詞或分類|建立預覽訂單|預覽結果|預覽總額|尚無預覽訂單|從目錄收藏商品後可在此查看|請選擇至少兩件商品|詢問留言|聯絡賣家前請確認帳號歸屬|預覽留言|留言已儲存在此預覽中',
  ja: '保存|保存済み|比較|比較に追加済み|別の検索語やカテゴリをお試しください|プレビュー注文を作成|プレビュー結果|プレビュー合計|プレビュー注文はまだありません|カタログで保存した商品はここに表示されます|2件以上を選択してください|問い合わせメッセージ|販売者に連絡する前にアカウントの所有者を確認してください|メッセージをプレビュー|メッセージをこのプレビューに保存しました',
  ko: '저장|저장됨|비교|비교에 추가됨|다른 검색어 또는 카테고리를 선택하세요|미리보기 주문 만들기|미리보기 결과|미리보기 합계|미리보기 주문이 없습니다|카탈로그에서 저장한 항목을 여기에서 확인할 수 있습니다|항목을 두 개 이상 선택하세요|문의 메시지|판매자에게 연락하기 전에 계정 소유자를 확인하세요|메시지 미리보기|메시지가 이 미리보기에 저장되었습니다',
  id: 'Simpan|Tersimpan|Bandingkan|Ditambahkan ke perbandingan|Coba pencarian atau kategori lain|Buat pesanan pratinjau|Hasil pratinjau|Total pratinjau|Belum ada pesanan pratinjau|Simpan item dari katalog untuk menemukannya di sini|Pilih minimal dua item|Pesan pertanyaan|Verifikasi pemilik akun sebelum menghubungi penjual|Pratinjau pesan|Pesan disimpan di pratinjau ini',
  ms: 'Simpan|Disimpan|Bandingkan|Ditambah pada perbandingan|Cuba carian atau kategori lain|Buat pesanan pratonton|Hasil pratonton|Jumlah pratonton|Belum ada pesanan pratonton|Simpan item dari katalog untuk melihatnya di sini|Pilih sekurang-kurangnya dua item|Mesej pertanyaan|Sahkan pemilik akaun sebelum menghubungi penjual|Pratonton mesej|Mesej disimpan dalam pratonton ini',
  vi: 'Lưu mục|Đã lưu|So sánh|Đã thêm vào so sánh|Thử tìm kiếm hoặc chọn danh mục khác|Tạo đơn thử nghiệm|Kết quả thử nghiệm|Tổng thử nghiệm|Chưa có đơn thử nghiệm|Lưu mục từ danh mục để xem lại tại đây|Chọn ít nhất hai mục|Tin nhắn hỏi đáp|Xác minh chủ tài khoản trước khi liên hệ người bán|Xem trước tin nhắn|Đã lưu tin nhắn trong bản xem trước này',
  es: 'Guardar|Guardado|Comparar|Añadido a la comparación|Prueba otra búsqueda o categoría|Crear pedido de prueba|Resultado de la prueba|Total de prueba|Aún no hay pedidos de prueba|Guarda artículos del catálogo para encontrarlos aquí|Elige al menos dos artículos|Mensaje de consulta|Verifica quién es titular de la cuenta antes de contactar al vendedor|Previsualizar mensaje|Mensaje guardado en esta vista previa',
  pt: 'Salvar item|Salvo|Comparar|Adicionado à comparação|Experimente outra pesquisa ou categoria|Criar pedido de teste|Resultado do teste|Total de teste|Ainda não há pedidos de teste|Salve itens do catálogo para encontrá-los aqui|Escolha pelo menos dois itens|Mensagem de consulta|Verifique o titular da conta antes de contatar o vendedor|Prévia da mensagem|Mensagem salva nesta prévia',
  fr: 'Enregistrer|Enregistré|Comparer|Ajouté au comparatif|Essayez une autre recherche ou catégorie|Créer une commande de test|Résultat du test|Total de test|Aucune commande de test|Enregistrez des articles du catalogue pour les retrouver ici|Choisissez au moins deux articles|Message de demande|Vérifiez à qui appartient le compte avant de contacter le vendeur|Aperçu du message|Message enregistré dans cet aperçu',
  de: 'Merken|Gemerkt|Vergleichen|Zum Vergleich hinzugefügt|Versuche einen anderen Suchbegriff oder eine andere Kategorie|Testbestellung erstellen|Testergebnis|Testgesamtbetrag|Noch keine Testbestellungen|Merke Artikel aus dem Katalog, um sie hier wiederzufinden|Wähle mindestens zwei Artikel aus|Anfragenachricht|Prüfe den Kontoinhaber, bevor du den Verkäufer kontaktierst|Nachricht in der Vorschau ansehen|Nachricht in dieser Vorschau gespeichert',
  ar: 'حفظ العنصر|تم الحفظ|مقارنة|أُضيف إلى المقارنة|جرّب بحثًا أو فئة أخرى|إنشاء طلب تجريبي|نتيجة التجربة|الإجمالي التجريبي|لا توجد طلبات تجريبية بعد|احفظ عناصر من الكتالوج لتجدها هنا|اختر عنصرين على الأقل|رسالة الاستفسار|تحقق من مالك الحساب قبل التواصل مع البائع|معاينة الرسالة|حُفظت الرسالة في هذه المعاينة',
}

const messages = Object.fromEntries(Object.entries(source).map(([locale, row]) => [locale,
  Object.fromEntries(row.split('|').map((value, index) => [keys[index]!, value])) as Record<Key, string>,
]))

export function usePreviewMarketLanguage() {
  const { locale } = useI18n({ useScope: 'global' })
  return computed(() => messages[localeCode(locale.value)] || messages.en!)
}
