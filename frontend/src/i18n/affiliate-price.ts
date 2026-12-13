type PriceCopy = Record<'open' | 'current' | 'proposed' | 'previous' | 'input' | 'approval' | 'submit' | 'submitted', string>

export const affiliatePriceLocales: Readonly<Record<string, PriceCopy> & Record<'th' | 'en', PriceCopy>> = {
  th: {
    open: 'เสนอเปลี่ยนราคา', current: 'ราคาปัจจุบัน (หน่วยย่อย)', proposed: 'ราคาที่เสนอ (หน่วยย่อย)',
    previous: 'ราคาเมื่อส่งตรวจ (หน่วยย่อย)', input: 'ราคาใหม่ (หน่วยย่อย)',
    approval: 'ราคาหน้าร้านจะเปลี่ยนเมื่อผู้อนุมัติอีกบัญชีอนุมัติเท่านั้น เมื่ออนุมัติ ระบบจะลบราคาเปรียบเทียบและส่วนลดเดิม',
    submit: 'ส่งราคาตรวจสอบ', submitted: 'ส่งราคาตรวจสอบแล้ว ราคาหน้าร้านยังเท่าเดิม',
  },
  en: {
    open: 'Propose price change', current: 'Current price (minor units)', proposed: 'Proposed price (minor units)',
    previous: 'Price at submission (minor units)', input: 'New price (minor units)',
    approval: 'The storefront price changes after a separate approver approves the proposal. Approval clears the existing comparison price and discount.',
    submit: 'Submit price for review', submitted: 'Price submitted for review. The storefront price is unchanged.',
  },
  'zh-hans': {
    open: '提议调整价格', current: '当前价格（最小货币单位）', proposed: '建议价格（最小货币单位）',
    previous: '提交时的价格（最小货币单位）', input: '新价格（最小货币单位）',
    approval: '另一名审核人批准后，商城价格才会变更。批准后将清除原有的对比价和折扣。',
    submit: '提交价格审核', submitted: '价格已提交审核。商城价格保持不变。',
  },
  'zh-hant': {
    open: '提議調整價格', current: '目前價格（最小貨幣單位）', proposed: '建議價格（最小貨幣單位）',
    previous: '送審時的價格（最小貨幣單位）', input: '新價格（最小貨幣單位）',
    approval: '由另一位審核人核准後，商店價格才會變更。核准後將清除原有的比較價與折扣。',
    submit: '送審價格', submitted: '價格已送審。商店價格維持原價。',
  },
  ja: {
    open: '価格変更を提案', current: '現在の価格（最小通貨単位）', proposed: '提案価格（最小通貨単位）',
    previous: '申請時の価格（最小通貨単位）', input: '新しい価格（最小通貨単位）',
    approval: '別の担当者の承認後にストア価格が変わります。承認すると、既存の比較価格と割引が削除されます。',
    submit: '価格を審査に提出', submitted: '価格を審査に提出しました。ストア価格は引き続き現在の価格です。',
  },
  ko: {
    open: '가격 변경 제안', current: '현재 가격(최소 통화 단위)', proposed: '제안 가격(최소 통화 단위)',
    previous: '제출 당시 가격(최소 통화 단위)', input: '새 가격(최소 통화 단위)',
    approval: '다른 승인자가 승인하면 스토어 가격이 바뀝니다. 승인 시 기존 비교 가격과 할인이 삭제됩니다.',
    submit: '가격 검토 요청', submitted: '가격 검토를 요청했습니다. 스토어 가격은 그대로 유지됩니다.',
  },
  id: {
    open: 'Usulkan perubahan harga', current: 'Harga saat ini (satuan terkecil)', proposed: 'Harga usulan (satuan terkecil)',
    previous: 'Harga saat diajukan (satuan terkecil)', input: 'Harga baru (satuan terkecil)',
    approval: 'Harga di toko berubah setelah disetujui oleh peninjau lain. Persetujuan menghapus harga pembanding dan diskon yang ada.',
    submit: 'Ajukan harga untuk ditinjau', submitted: 'Harga telah diajukan untuk ditinjau. Harga di toko tetap sama.',
  },
  ms: {
    open: 'Cadangkan perubahan harga', current: 'Harga semasa (unit terkecil)', proposed: 'Harga cadangan (unit terkecil)',
    previous: 'Harga semasa dihantar (unit terkecil)', input: 'Harga baharu (unit terkecil)',
    approval: 'Harga di kedai berubah selepas diluluskan oleh pelulus lain. Kelulusan membuang harga perbandingan dan diskaun sedia ada.',
    submit: 'Hantar harga untuk semakan', submitted: 'Harga telah dihantar untuk semakan. Harga di kedai kekal sama.',
  },
  vi: {
    open: 'Đề xuất đổi giá', current: 'Giá hiện tại (đơn vị tiền tệ nhỏ nhất)', proposed: 'Giá đề xuất (đơn vị tiền tệ nhỏ nhất)',
    previous: 'Giá khi gửi duyệt (đơn vị tiền tệ nhỏ nhất)', input: 'Giá mới (đơn vị tiền tệ nhỏ nhất)',
    approval: 'Giá trên cửa hàng chỉ thay đổi sau khi một người khác phê duyệt. Khi phê duyệt, giá so sánh và mức giảm hiện có sẽ bị xóa.',
    submit: 'Gửi giá để xét duyệt', submitted: 'Đã gửi giá để xét duyệt. Giá trên cửa hàng vẫn giữ nguyên.',
  },
  es: {
    open: 'Proponer un cambio de precio', current: 'Precio actual (unidades menores)', proposed: 'Precio propuesto (unidades menores)',
    previous: 'Precio al enviar la propuesta (unidades menores)', input: 'Nuevo precio (unidades menores)',
    approval: 'El precio de la tienda cambia cuando otra persona aprueba la propuesta. La aprobación elimina el precio de referencia y el descuento vigentes.',
    submit: 'Enviar precio a revisión', submitted: 'Precio enviado a revisión. El precio de la tienda sigue igual.',
  },
  pt: {
    open: 'Propor alteração de preço', current: 'Preço atual (unidades menores)', proposed: 'Preço proposto (unidades menores)',
    previous: 'Preço no envio (unidades menores)', input: 'Novo preço (unidades menores)',
    approval: 'O preço na loja muda após a aprovação por outra pessoa. A aprovação remove o preço de referência e o desconto atuais.',
    submit: 'Enviar preço para análise', submitted: 'Preço enviado para análise. O preço na loja continua igual.',
  },
  fr: {
    open: 'Proposer un changement de prix', current: 'Prix actuel (unités monétaires mineures)', proposed: 'Prix proposé (unités monétaires mineures)',
    previous: 'Prix lors de la soumission (unités monétaires mineures)', input: 'Nouveau prix (unités monétaires mineures)',
    approval: 'Le prix en boutique change après validation par une autre personne. La validation efface le prix de référence et la remise en cours.',
    submit: 'Soumettre le prix à validation', submitted: 'Prix soumis à validation. Le prix en boutique reste identique.',
  },
  de: {
    open: 'Preisänderung vorschlagen', current: 'Aktueller Preis (kleinste Währungseinheit)', proposed: 'Preisvorschlag (kleinste Währungseinheit)',
    previous: 'Preis bei Einreichung (kleinste Währungseinheit)', input: 'Neuer Preis (kleinste Währungseinheit)',
    approval: 'Der Preis im Shop ändert sich nach Freigabe durch eine andere Person. Die Freigabe entfernt den bisherigen Vergleichspreis und Rabatt.',
    submit: 'Preis zur Prüfung einreichen', submitted: 'Preis zur Prüfung eingereicht. Der Preis im Shop bleibt unverändert.',
  },
  ar: {
    open: 'اقتراح تغيير السعر', current: 'السعر الحالي (أصغر وحدة نقدية)', proposed: 'السعر المقترح (أصغر وحدة نقدية)',
    previous: 'السعر وقت الإرسال (أصغر وحدة نقدية)', input: 'السعر الجديد (أصغر وحدة نقدية)',
    approval: 'يتغير سعر المتجر بعد موافقة شخص آخر على الاقتراح. تؤدي الموافقة إلى إزالة سعر المقارنة والخصم الحاليين.',
    submit: 'إرسال السعر للمراجعة', submitted: 'أُرسل السعر للمراجعة. سعر المتجر ما زال كما هو.',
  },
}
