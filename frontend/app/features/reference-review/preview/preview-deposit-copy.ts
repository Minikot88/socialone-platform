type DepositCopy = readonly [
  totalDeposits: string,
  bankTransfer: string,
  nonpayable: string,
  createAttempt: string,
  chooseResult: string,
  refundInfo: string,
]

const phrases: Record<string, DepositCopy> = {
  th: ['ยอดเติมสำเร็จ', 'โอนผ่านธนาคาร (ทดลอง)', 'ภาพจำลองสำหรับ Preview เท่านั้น สแกนหรือชำระเงินไม่ได้', 'สร้างรายการทดลอง', 'จำลองผลการชำระเงิน', 'รายการล้มเหลวหรือหมดอายุจะไม่เพิ่มเครดิต หากคืนเงินจากคำสั่งซื้อทดลอง ให้ตรวจที่ประวัติการคืนเงินของบัญชี'],
  en: ['Total deposited', 'Bank transfer (test)', 'Preview graphic only. It cannot be scanned or used to pay.', 'Create test deposit', 'Simulate payment outcome', 'Failed or expired deposits add no credit. Check your account’s refund history for refunds on test orders.'],
  'zh-hans': ['充值成功总额', '银行转账（测试）', '仅供预览。此示意图无法扫描或用于付款。', '创建测试充值', '模拟付款结果', '失败或过期的充值不会增加余额。测试订单的退款可在账户退款记录中查看。'],
  'zh-hant': ['儲值成功總額', '銀行轉帳（測試）', '僅供預覽。此示意圖無法掃描或用於付款。', '建立測試儲值', '模擬付款結果', '失敗或逾期的儲值不會增加餘額。測試訂單的退款可在帳戶退款紀錄中查看。'],
  ja: ['入金合計', '銀行振込（テスト）', 'プレビュー用の画像です。読み取りや支払いには使用できません。', 'テスト入金を作成', '支払い結果をシミュレート', '失敗または期限切れの入金は残高に反映されません。テスト注文の返金はアカウントの返金履歴で確認できます。'],
  ko: ['충전 완료 금액', '은행 이체(테스트)', '미리보기 전용 이미지입니다. 스캔하거나 결제할 수 없습니다.', '테스트 충전 생성', '결제 결과 시뮬레이션', '실패하거나 만료된 충전은 잔액에 반영되지 않습니다. 테스트 주문 환불은 계정의 환불 내역에서 확인하세요.'],
  id: ['Total setoran berhasil', 'Transfer bank (uji coba)', 'Hanya gambar pratinjau. Gambar ini tidak dapat dipindai atau digunakan untuk membayar.', 'Buat setoran uji coba', 'Simulasikan hasil pembayaran', 'Setoran yang gagal atau kedaluwarsa tidak menambah saldo. Lihat riwayat pengembalian dana akun untuk pesanan uji coba.'],
  ms: ['Jumlah deposit berjaya', 'Pindahan bank (ujian)', 'Imej pratonton sahaja. Imej ini tidak boleh diimbas atau digunakan untuk membayar.', 'Cipta deposit ujian', 'Simulasikan keputusan bayaran', 'Deposit yang gagal atau tamat tempoh tidak menambah kredit. Semak sejarah bayaran balik akaun untuk pesanan ujian.'],
  vi: ['Tổng tiền nạp thành công', 'Chuyển khoản ngân hàng (thử nghiệm)', 'Chỉ là hình minh họa xem trước. Không thể quét hoặc dùng để thanh toán.', 'Tạo giao dịch nạp thử', 'Mô phỏng kết quả thanh toán', 'Giao dịch nạp thất bại hoặc hết hạn không làm tăng số dư. Xem lịch sử hoàn tiền trong tài khoản cho các đơn hàng thử nghiệm.'],
  es: ['Total depositado', 'Transferencia bancaria (prueba)', 'Imagen de vista previa. No se puede escanear ni usar para pagar.', 'Crear depósito de prueba', 'Simular el resultado del pago', 'Los depósitos fallidos o vencidos no añaden saldo. Consulta el historial de reembolsos de tu cuenta para los pedidos de prueba.'],
  pt: ['Total depositado', 'Transferência bancária (teste)', 'Imagem de prévia. Não pode ser lida nem usada para pagamentos.', 'Criar depósito de teste', 'Simular resultado do pagamento', 'Depósitos com falha ou expirados não adicionam saldo. Consulte o histórico de reembolsos da conta para os pedidos de teste.'],
  fr: ['Total des dépôts réussis', 'Virement bancaire (test)', 'Visuel d’aperçu. Il ne peut pas être scanné ni utilisé pour payer.', 'Créer un dépôt de test', 'Simuler le résultat du paiement', 'Les dépôts échoués ou expirés ne créditent pas le solde. Consultez l’historique de remboursement de votre compte pour les commandes de test.'],
  de: ['Summe erfolgreicher Einzahlungen', 'Banküberweisung (Test)', 'Nur eine Vorschaugrafik. Sie kann weder gescannt noch zum Bezahlen verwendet werden.', 'Testeinzahlung erstellen', 'Zahlungsergebnis simulieren', 'Fehlgeschlagene oder abgelaufene Einzahlungen erhöhen das Guthaben nicht. Erstattungen für Testbestellungen stehen im Erstattungsverlauf des Kontos.'],
  ar: ['إجمالي الإيداعات الناجحة', 'تحويل مصرفي (اختبار)', 'صورة للمعاينة فقط. لا يمكن مسحها أو استخدامها للدفع.', 'إنشاء إيداع اختباري', 'محاكاة نتيجة الدفع', 'الإيداعات الفاشلة أو منتهية الصلاحية لا تضيف رصيدًا. راجع سجل المبالغ المستردة في حسابك للطلبات الاختبارية.'],
}

export function getPreviewDepositCopy(locale: string) {
  const [totalDeposits, bankTransfer, nonpayable, createAttempt, chooseResult, refundInfo] =
    phrases[locale.toLowerCase()] ?? phrases.th!
  return { totalDeposits, bankTransfer, nonpayable, createAttempt, chooseResult, refundInfo }
}
