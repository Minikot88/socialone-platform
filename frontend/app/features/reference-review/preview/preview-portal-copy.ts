import { useI18n } from 'vue-i18n'
import { localeCode } from '../../../i18n'

const languages = ["th","en","ja","ko","zh-hans","zh-hant","id","ms","vi","es","pt","fr","de","ar"] as const
type TranslationRow<Keys extends readonly string[]> = { readonly [Index in keyof Keys]: string }
type Phrase = TranslationRow<typeof languages>

// Each row follows the locale order above. Placeholders match the Thai source.
const phrases = {
  openAccount: ["ดูบัญชีตัวอย่าง", "Open sample account", "サンプルアカウントを開く", "샘플 계정 열기", "打开示例账户", "開啟範例帳戶", "Buka akun contoh", "Buka akaun contoh", "Mở tài khoản mẫu", "Abrir cuenta de ejemplo", "Abrir conta de exemplo", "Ouvrir le compte de démonstration", "Beispielkonto öffnen", "فتح الحساب التجريبي"],
  registerAccount: ["สร้างบัญชีตัวอย่าง", "Create a sample account", "サンプルアカウントを作成", "샘플 계정 만들기", "创建示例账户", "建立範例帳戶", "Buat akun contoh", "Cipta akaun contoh", "Tạo tài khoản mẫu", "Crear cuenta de ejemplo", "Criar conta de exemplo", "Créer un compte de démonstration", "Beispielkonto erstellen", "إنشاء حساب تجريبي"],
  recoverySteps: ["ดูวิธีกู้คืน", "View recovery steps", "復旧手順を確認", "복구 단계 보기", "查看恢复步骤", "查看復原步驟", "Lihat langkah pemulihan", "Lihat langkah pemulihan", "Xem các bước khôi phục", "Ver los pasos de recuperación", "Ver etapas de recuperação", "Voir les étapes de récupération", "Wiederherstellungsschritte anzeigen", "عرض خطوات الاستعادة"],
  recoveryPreview: ["นี่คือการกู้คืนแบบทดลอง ระบบจะไม่ส่งอีเมล", "This is a recovery preview. No email is sent.", "復旧のプレビューです。メールは送信されません。", "복구 미리보기입니다. 이메일은 발송되지 않습니다.", "这是恢复预览，不会发送电子邮件。", "這是復原預覽，系統不會寄送電子郵件。", "Ini pratinjau pemulihan. Tidak ada email yang dikirim.", "Ini pratonton pemulihan. Tiada e-mel dihantar.", "Đây là bản xem trước khôi phục. Không có email nào được gửi.", "Esta es una vista previa de recuperación. No se envía ningún correo.", "Esta é uma prévia da recuperação. Nenhum e-mail será enviado.", "Ceci est un aperçu de la récupération. Aucun e-mail n’est envoyé.", "Dies ist eine Vorschau der Wiederherstellung. Es wird keine E-Mail gesendet.", "هذه معاينة لعملية الاستعادة. لن تُرسل أي رسالة بريد إلكتروني."],
  sampleMemory: ["การเปลี่ยนแปลงจะอยู่ในหน้านี้ชั่วคราว", "Changes are kept temporarily in this preview.", "変更はこのプレビューに一時保存されます。", "변경 사항은 이 미리보기에 임시로 보관됩니다.", "更改会临时保留在此预览中。", "變更會暫時保留在此預覽中。", "Perubahan disimpan sementara dalam pratinjau ini.", "Perubahan disimpan sementara dalam pratonton ini.", "Các thay đổi được lưu tạm thời trong bản xem trước này.", "Los cambios se conservan temporalmente en esta vista previa.", "As alterações são mantidas temporariamente nesta prévia.", "Les modifications sont conservées temporairement dans cet aperçu.", "Änderungen werden vorübergehend in dieser Vorschau gespeichert.", "تُحفظ التغييرات مؤقتًا في هذه المعاينة."],
  sampleSaved: ["บันทึกการเปลี่ยนแปลงในพรีวิวแล้ว", "Preview changes saved", "プレビューの変更を保存しました", "미리보기 변경 사항이 저장되었습니다", "已保存预览更改", "已儲存預覽變更", "Perubahan pratinjau tersimpan", "Perubahan pratonton disimpan", "Đã lưu thay đổi trong bản xem trước", "Cambios guardados en la vista previa", "Alterações salvas na prévia", "Modifications enregistrées dans l’aperçu", "Vorschauänderungen gespeichert", "تم حفظ تغييرات المعاينة"],
  sampleAction: ["แสดงตัวอย่างการดำเนินการแล้ว", "Sample action previewed", "操作例を表示しました", "예시 작업을 미리 보았습니다", "已预览示例操作", "已預覽範例操作", "Tindakan contoh ditampilkan", "Tindakan contoh dipratonton", "Đã xem trước thao tác mẫu", "Acción de ejemplo mostrada", "Ação de exemplo visualizada", "Action de démonstration affichée", "Beispielaktion angezeigt", "تم عرض معاينة الإجراء التجريبي"],
  addCredit: ["เติมตัวอย่าง {amount}", "Add {amount} in test credit", "テスト残高に{amount}を追加", "테스트 잔액에 {amount} 추가", "添加 {amount} 测试余额", "新增 {amount} 測試餘額", "Tambah kredit uji {amount}", "Tambah kredit ujian {amount}", "Thêm {amount} tín dụng thử nghiệm", "Añadir {amount} de saldo de prueba", "Adicionar {amount} de saldo de teste", "Ajouter {amount} de crédit test", "{amount} Testguthaben hinzufügen", "إضافة {amount} إلى الرصيد التجريبي"],
  creditAdded: ["เพิ่มเครดิตตัวอย่าง {amount} แล้ว · โหมด TEST เท่านั้น", "{amount} added to the test wallet.", "テストウォレットに{amount}を追加しました。", "테스트 지갑에 {amount}을(를) 추가했습니다.", "已向测试钱包添加 {amount}。", "已向測試錢包新增 {amount}。", "{amount} ditambahkan ke dompet uji.", "{amount} ditambah pada dompet ujian.", "Đã thêm {amount} vào ví thử nghiệm.", "Se añadieron {amount} a la cartera de prueba.", "{amount} adicionados à carteira de teste.", "{amount} ont été ajoutés au portefeuille test.", "{amount} zum Testwallet hinzugefügt.", "أُضيف {amount} إلى المحفظة التجريبية."],
  startingBalance: ["ยอดเริ่มต้น", "Starting balance", "開始時の残高", "시작 잔액", "初始余额", "初始餘額", "Saldo awal", "Baki awal", "Số dư ban đầu", "Saldo inicial", "Saldo inicial", "Solde initial", "Anfangsguthaben", "الرصيد الابتدائي"],
  emailOffers: ["รับข่าวสารและข้อเสนอทางอีเมล", "Email me news and offers", "ニュースや特典をメールで受け取る", "이메일로 소식과 혜택 받기", "通过电子邮件接收资讯和优惠", "透過電子郵件接收資訊和優惠", "Terima berita dan penawaran lewat email", "Terima berita dan tawaran melalui e-mel", "Nhận tin tức và ưu đãi qua email", "Recibir noticias y ofertas por correo", "Receber notícias e ofertas por e-mail", "Recevoir les actualités et offres par e-mail", "Neuigkeiten und Angebote per E-Mail erhalten", "تلقي الأخبار والعروض عبر البريد الإلكتروني"],
  loginAlert: ["แจ้งเตือนเมื่อมีการเข้าสู่ระบบใหม่", "Notify me of new sign-ins", "新しいログインを通知する", "새 로그인 알림 받기", "通知我新的登录", "通知我新的登入", "Beri tahu saya saat ada login baru", "Maklumkan saya apabila ada log masuk baharu", "Thông báo khi có lượt đăng nhập mới", "Avisarme de los nuevos inicios de sesión", "Avisar sobre novos acessos", "Me prévenir des nouvelles connexions", "Bei neuen Anmeldungen benachrichtigen", "إشعاري عند تسجيل دخول جديد"],
  benefits: ["ดูสิทธิประโยชน์", "View benefits", "特典を確認", "혜택 보기", "查看权益", "查看權益", "Lihat manfaat", "Lihat manfaat", "Xem quyền lợi", "Ver beneficios", "Ver benefícios", "Voir les avantages", "Vorteile ansehen", "عرض المزايا"],
  copyCode: ["คัดลอกรหัส", "Copy code", "コードをコピー", "코드 복사", "复制代码", "複製代碼", "Salin kode", "Salin kod", "Sao chép mã", "Copiar código", "Copiar código", "Copier le code", "Code kopieren", "نسخ الرمز"],
  copied: ["คัดลอกรหัสตัวอย่างแล้ว", "Sample code copied", "サンプルコードをコピーしました", "샘플 코드를 복사했습니다", "已复制示例代码", "已複製範例代碼", "Kode contoh disalin", "Kod contoh disalin", "Đã sao chép mã mẫu", "Código de ejemplo copiado", "Código de exemplo copiado", "Code de démonstration copié", "Beispielcode kopiert", "تم نسخ الرمز التجريبي"],
  copyUnavailable: ["เลือกและคัดลอกรหัสจากหน้าจอ", "Select and copy the code from the screen.", "画面のコードを選択してコピーしてください。", "화면에서 코드를 선택해 복사하세요.", "请在屏幕上选择并复制代码。", "請在畫面上選取並複製代碼。", "Pilih dan salin kode dari layar.", "Pilih dan salin kod pada skrin.", "Chọn và sao chép mã trên màn hình.", "Selecciona y copia el código en pantalla.", "Selecione e copie o código na tela.", "Sélectionnez et copiez le code à l’écran.", "Wählen Sie den Code auf dem Bildschirm aus und kopieren Sie ihn.", "حدّد الرمز وانسخه من الشاشة."],
  points: ["แต้ม", "Points", "ポイント", "포인트", "积分", "點數", "Poin", "Mata", "Điểm", "Puntos", "Pontos", "Points", "Punkte", "نقاط"],
  nextTier: ["อีก {count} แต้มถึงระดับถัดไป", "{count} points to the next tier", "次のランクまであと{count}ポイント", "다음 등급까지 {count}포인트", "还差 {count} 积分升至下一级", "還差 {count} 點即可升級", "{count} poin lagi ke tingkat berikutnya", "{count} mata lagi ke peringkat seterusnya", "Còn {count} điểm để lên hạng tiếp theo", "Faltan {count} puntos para el siguiente nivel", "Faltam {count} pontos para o próximo nível", "Encore {count} points avant le niveau suivant", "Noch {count} Punkte bis zur nächsten Stufe", "تبقى {count} نقطة للوصول إلى المستوى التالي"],
  starter: ["ระดับเริ่มต้น", "Starter tier", "スターターランク", "스타터 등급", "入门等级", "入門等級", "Tingkat awal", "Peringkat permulaan", "Hạng khởi đầu", "Nivel inicial", "Nível inicial", "Niveau débutant", "Einstiegsstufe", "المستوى المبتدئ"],
  redeem: ["แลกรางวัล", "Redeem rewards", "特典と交換", "보상 교환", "兑换奖励", "兌換獎勵", "Tukar hadiah", "Tebus ganjaran", "Đổi phần thưởng", "Canjear recompensas", "Resgatar recompensas", "Échanger des récompenses", "Prämien einlösen", "استبدال المكافآت"],
  read: ["อ่านแล้ว", "Read", "既読", "읽음", "已读", "已讀", "Sudah dibaca", "Sudah dibaca", "Đã đọc", "Leídas", "Lidas", "Lues", "Gelesen", "مقروءة"],
  requestCopy: ["ขอสำเนาข้อมูล", "Request a copy of my data", "データのコピーを請求", "내 데이터 사본 요청", "请求我的数据副本", "請求我的資料副本", "Minta salinan data saya", "Minta salinan data saya", "Yêu cầu bản sao dữ liệu của tôi", "Solicitar una copia de mis datos", "Solicitar uma cópia dos meus dados", "Demander une copie de mes données", "Eine Kopie meiner Daten anfordern", "طلب نسخة من بياناتي"],
  requestDeletion: ["ขอลบบัญชี", "Request account deletion", "アカウントの削除を請求", "계정 삭제 요청", "请求删除账户", "請求刪除帳戶", "Ajukan penghapusan akun", "Minta pemadaman akaun", "Yêu cầu xóa tài khoản", "Solicitar la eliminación de la cuenta", "Solicitar a exclusão da conta", "Demander la suppression du compte", "Kontolöschung beantragen", "طلب حذف الحساب"],
  noDataChanges: ["พรีวิวนี้จะไม่ส่งออกหรือลบข้อมูลจริง", "This preview does not export or delete real data.", "このプレビューでは実際のデータを出力したり削除したりしません。", "이 미리보기는 실제 데이터를 내보내거나 삭제하지 않습니다.", "此预览不会导出或删除真实数据。", "此預覽不會匯出或刪除真實資料。", "Pratinjau ini tidak mengekspor atau menghapus data asli.", "Pratonton ini tidak mengeksport atau memadamkan data sebenar.", "Bản xem trước này không xuất hoặc xóa dữ liệu thật.", "Esta vista previa no exporta ni elimina datos reales.", "Esta prévia não exporta nem exclui dados reais.", "Cet aperçu n’exporte ni ne supprime de données réelles.", "Diese Vorschau exportiert oder löscht keine echten Daten.", "لا تُصدّر هذه المعاينة بيانات حقيقية ولا تحذفها."],
  addRecord: ["เพิ่มรายการ", "Add record", "項目を追加", "항목 추가", "添加记录", "新增紀錄", "Tambah catatan", "Tambah rekod", "Thêm bản ghi", "Añadir registro", "Adicionar registro", "Ajouter un élément", "Eintrag hinzufügen", "إضافة سجل"],
  editRecord: ["แก้ไขรายการตัวอย่าง", "Edit sample record", "サンプル項目を編集", "샘플 항목 수정", "编辑示例记录", "編輯範例紀錄", "Edit catatan contoh", "Edit rekod contoh", "Chỉnh sửa bản ghi mẫu", "Editar registro de ejemplo", "Editar registro de exemplo", "Modifier l’élément de démonstration", "Beispieleintrag bearbeiten", "تعديل السجل التجريبي"],
  changeStatus: ["เปลี่ยนสถานะ", "Change status", "ステータスを変更", "상태 변경", "更改状态", "變更狀態", "Ubah status", "Tukar status", "Đổi trạng thái", "Cambiar estado", "Alterar status", "Modifier le statut", "Status ändern", "تغيير الحالة"],
  recordName: ["ชื่อรายการ", "Record name", "項目名", "항목 이름", "记录名称", "紀錄名稱", "Nama catatan", "Nama rekod", "Tên bản ghi", "Nombre del registro", "Nome do registro", "Nom de l’élément", "Name des Eintrags", "اسم السجل"],
  savePreview: ["บันทึกในพรีวิว", "Save in preview", "プレビューに保存", "미리보기에 저장", "保存到预览", "儲存到預覽", "Simpan di pratinjau", "Simpan dalam pratonton", "Lưu trong bản xem trước", "Guardar en la vista previa", "Salvar na prévia", "Enregistrer dans l’aperçu", "In der Vorschau speichern", "حفظ في المعاينة"],
  previewExport: ["เตรียมรายการตัวอย่างสำหรับส่งออกแล้ว", "Sample records are ready to export", "サンプル項目を書き出す準備ができました", "샘플 항목을 내보낼 준비가 되었습니다", "示例记录已准备导出", "範例紀錄已準備匯出", "Catatan contoh siap diekspor", "Rekod contoh sedia untuk dieksport", "Bản ghi mẫu đã sẵn sàng để xuất", "Los registros de ejemplo están listos para exportarse", "Os registros de exemplo estão prontos para exportação", "Les éléments de démonstration sont prêts à être exportés", "Beispieleinträge sind für den Export bereit", "السجلات التجريبية جاهزة للتصدير"],
  sampleSystem: ["สถานะระบบและการสำรองข้อมูลเป็นข้อมูลตัวอย่าง", "System and backup statuses are sample data.", "システムとバックアップの状態はサンプルデータです。", "시스템 및 백업 상태는 샘플 데이터입니다.", "系统和备份状态为示例数据。", "系統與備份狀態為範例資料。", "Status sistem dan cadangan adalah data contoh.", "Status sistem dan sandaran ialah data contoh.", "Trạng thái hệ thống và sao lưu là dữ liệu mẫu.", "El estado del sistema y de las copias son datos de ejemplo.", "Os estados do sistema e do backup são dados de exemplo.", "Les états du système et des sauvegardes sont fictifs.", "System- und Sicherungsstatus sind Beispieldaten.", "حالة النظام والنسخ الاحتياطية بيانات تجريبية."],
  showing: ["แสดง {visible} จาก {total} รายการ", "Showing {visible} of {total} records", "{total}件中{visible}件を表示", "총 {total}개 중 {visible}개 표시", "显示 {total} 条中的 {visible} 条", "顯示 {total} 筆中的 {visible} 筆", "Menampilkan {visible} dari {total} catatan", "Memaparkan {visible} daripada {total} rekod", "Đang hiển thị {visible} trong số {total} bản ghi", "Se muestran {visible} de {total} registros", "Exibindo {visible} de {total} registros", "{visible} éléments affichés sur {total}", "{visible} von {total} Einträgen werden angezeigt", "عرض {visible} من أصل {total} سجل"],
  now: ["ตอนนี้", "Just now", "たった今", "방금", "刚刚", "剛剛", "Baru saja", "Baru sahaja", "Vừa xong", "Ahora mismo", "Agora mesmo", "À l’instant", "Gerade eben", "الآن"],
  yesterday: ["เมื่อวาน", "Yesterday", "昨日", "어제", "昨天", "昨天", "Kemarin", "Semalam", "Hôm qua", "Ayer", "Ontem", "Hier", "Gestern", "أمس"],
  today: ["วันนี้", "Today", "今日", "오늘", "今天", "今天", "Hari ini", "Hari ini", "Hôm nay", "Hoy", "Hoje", "Aujourd’hui", "Heute", "اليوم"],
  ticketPreview: ["สร้างคำขอตัวอย่าง", "Create a sample ticket", "サンプルチケットを作成", "샘플 문의 만들기", "创建示例工单", "建立範例工單", "Buat tiket contoh", "Cipta tiket contoh", "Tạo yêu cầu mẫu", "Crear solicitud de ejemplo", "Criar chamado de exemplo", "Créer un ticket de démonstration", "Beispielticket erstellen", "إنشاء تذكرة تجريبية"],
  samplePlayer: ["ผู้เล่นตัวอย่าง", "Sample player", "サンプルプレイヤー", "샘플 플레이어", "示例玩家", "範例玩家", "Pemain contoh", "Pemain contoh", "Người chơi mẫu", "Jugador de ejemplo", "Jogador de exemplo", "Joueur de démonstration", "Beispielspieler", "لاعب تجريبي"],
  waitingReply: ["รอตอบกลับ", "Awaiting a reply", "返信待ち", "답변 대기 중", "等待回复", "等待回覆", "Menunggu balasan", "Menunggu balasan", "Đang chờ trả lời", "A la espera de respuesta", "Aguardando resposta", "En attente de réponse", "Wartet auf Antwort", "بانتظار الرد"],
  simulatedConnection: ["เชื่อมต่อจำลอง", "Simulated connection", "接続のシミュレーション", "모의 연결", "模拟连接", "模擬連線", "Koneksi simulasi", "Sambungan simulasi", "Kết nối mô phỏng", "Conexión simulada", "Conexão simulada", "Connexion simulée", "Simulierte Verbindung", "اتصال محاكى"],
  answerPayment: ["ตรวจยอดล่าสุดและรายการเติมเครดิตที่กระเป๋า TEST แล้วเปิดคำขอหากยอดไม่ตรงกัน", "Check your test wallet balance and recent top-ups. Open a ticket if the amounts do not match.", "テストウォレットの残高と最近の入金を確認し、金額が一致しなければ問い合わせてください。", "테스트 지갑의 잔액과 최근 충전 내역을 확인하세요. 금액이 맞지 않으면 문의를 등록하세요.", "请核对测试钱包余额和近期充值。如金额不符，请提交工单。", "請核對測試錢包餘額和近期儲值。如金額不符，請提交工單。", "Periksa saldo dan isi ulang terakhir di dompet uji. Buka tiket jika jumlahnya berbeda.", "Semak baki dan tambah nilai terkini dalam dompet ujian. Buka tiket jika amaun tidak sepadan.", "Kiểm tra số dư và các lần nạp gần đây trong ví thử nghiệm. Gửi yêu cầu nếu số tiền không khớp.", "Revisa el saldo y las últimas recargas de la cartera de prueba. Abre una solicitud si los importes no coinciden.", "Confira o saldo e as últimas recargas da carteira de teste. Abra um chamado se os valores não coincidirem.", "Vérifiez le solde et les dernières recharges du portefeuille test. Ouvrez un ticket si les montants diffèrent.", "Prüfen Sie den Kontostand und die letzten Aufladungen im Testwallet. Öffnen Sie bei Abweichungen ein Ticket.", "تحقق من رصيد المحفظة التجريبية وعمليات الشحن الأخيرة. افتح تذكرة إذا لم تتطابق المبالغ."],
  answerOrder: ["เปิดเมนูติดตามรายการ แล้วค้นหาด้วยเลขคำสั่งซื้อบนใบสรุป", "Open order tracking and search for the order number on your summary.", "注文追跡を開き、注文概要にある注文番号で検索してください。", "주문 추적을 열고 요약에 표시된 주문 번호로 검색하세요.", "打开订单跟踪，并按订单摘要上的编号搜索。", "開啟訂單追蹤，並依訂單摘要上的編號搜尋。", "Buka pelacakan pesanan dan cari nomor pesanan pada ringkasan.", "Buka penjejakan pesanan dan cari nombor pesanan dalam ringkasan.", "Mở phần theo dõi đơn hàng rồi tìm theo mã đơn trên bản tóm tắt.", "Abre el seguimiento y busca el número de pedido del resumen.", "Abra o acompanhamento e pesquise pelo número do pedido no resumo.", "Ouvrez le suivi et recherchez le numéro de commande figurant sur le récapitulatif.", "Öffnen Sie die Bestellverfolgung und suchen Sie nach der Bestellnummer in Ihrer Übersicht.", "افتح تتبع الطلبات وابحث برقم الطلب الوارد في ملخصك."],
  answerRefund: ["เลือกประวัติและคืนเงินเพื่อดูสถานะคำขอและเลขอ้างอิง", "Open refund history to see the request status and reference number.", "返金履歴を開くと、申請の状況と照会番号を確認できます。", "환불 내역에서 요청 상태와 참조 번호를 확인하세요.", "打开退款历史记录，查看申请状态和参考编号。", "開啟退款記錄以查看申請狀態和參考編號。", "Buka riwayat pengembalian dana untuk melihat status dan nomor referensi.", "Buka sejarah bayaran balik untuk menyemak status permintaan dan nombor rujukan.", "Mở lịch sử hoàn tiền để xem trạng thái và mã tham chiếu của yêu cầu.", "Abre el historial de reembolsos para consultar el estado y el número de referencia.", "Abra o histórico de reembolsos para ver o status e o número de referência.", "Ouvrez l’historique des remboursements pour consulter le statut et la référence de la demande.", "Im Erstattungsverlauf finden Sie den Status und die Referenznummer der Anfrage.", "افتح سجل الاسترداد للاطلاع على حالة الطلب ورقمه المرجعي."],
  answerSecurity: ["ตรวจเซสชันที่ใช้งานและเปิดการแจ้งเตือนการเข้าใช้งานใหม่", "Review active sessions and enable alerts for new sign-ins.", "有効なセッションを確認し、新しいログインの通知を有効にしてください。", "활성 세션을 확인하고 새 로그인 알림을 켜세요.", "检查活动会话并启用新登录提醒。", "檢查使用中的工作階段並啟用新登入通知。", "Tinjau sesi aktif dan aktifkan pemberitahuan login baru.", "Semak sesi aktif dan hidupkan pemberitahuan log masuk baharu.", "Kiểm tra các phiên đang hoạt động và bật thông báo đăng nhập mới.", "Revisa las sesiones activas y activa las alertas de nuevos inicios de sesión.", "Confira as sessões ativas e ative os alertas de novos acessos.", "Vérifiez les sessions actives et activez les alertes de connexion.", "Prüfen Sie aktive Sitzungen und aktivieren Sie Hinweise auf neue Anmeldungen.", "راجع الجلسات النشطة وفعّل تنبيهات تسجيل الدخول الجديد."],
  sampleDiscount: ["ส่วนลดตัวอย่าง {amount} สำหรับรายการตั้งแต่ {minimum}", "Sample discount of {amount} on orders of {minimum} or more", "{minimum}以上の注文で{amount}割引のサンプル", "{minimum} 이상 주문 시 {amount} 할인 예시", "订单满 {minimum} 可享 {amount} 示例折扣", "訂單滿 {minimum} 可享 {amount} 範例折扣", "Contoh diskon {amount} untuk pesanan minimal {minimum}", "Contoh diskaun {amount} untuk pesanan minimum {minimum}", "Giảm thử nghiệm {amount} cho đơn từ {minimum}", "Descuento de ejemplo de {amount} en pedidos desde {minimum}", "Desconto de exemplo de {amount} em pedidos a partir de {minimum}", "Remise de démonstration de {amount} dès {minimum} de commande", "Beispielrabatt von {amount} ab {minimum} Bestellwert", "خصم تجريبي بقيمة {amount} على الطلبات من {minimum}"],
} as const satisfies Record<string, Phrase>

type PortalPhrase = keyof typeof phrases

const statusPaths: Record<string, string> = {
  'กำลังดำเนินการ': 'customer.processing',
  'สำเร็จ': 'customer.completed',
  'รอตอบกลับ': 'customer.waiting_customer',
  'รอตรวจสอบ': 'adminCenter.status.pending',
  'อนุมัติแล้ว': 'adminCenter.status.approved',
  'ใช้งาน': 'adminCenter.status.active',
  'จำกัดชั่วคราว': 'adminCenter.status.suspended',
  'เปิดใช้งาน': 'adminCenter.status.active',
  'ฉบับร่าง': 'adminCenter.status.draft',
  'รอชำระ': 'customer.pending',
  'ตั้งเวลา': 'adminCenter.status.scheduled',
  'เผยแพร่': 'adminCenter.status.published',
  'ยังไม่เผยแพร่': 'adminCenter.status.draft',
  'พร้อมตรวจ': 'adminCenter.status.pending',
  'ส่งแล้ว': 'notifications.admin.delivered',
  'บันทึกแล้ว': 'customer.saved',
  'พร้อมใช้งาน': 'adminCenter.status.active',
  'ไม่ได้ตรวจสอบ': 'adminCenter.monitor.status.NOT_CHECKED',
  'กำหนดไว้': 'adminCenter.status.scheduled',
  'ปิดใช้งาน': 'adminCenter.status.disabled',
}

export function usePreviewPortalCopy() {
  const { locale, t } = useI18n({ useScope: 'global' })

  function portalCopy(key: PortalPhrase, values: Record<string, string | number> = {}) {
    const index = languages.findIndex(item => item === localeCode(locale.value))
    return (phrases[key][index] ?? phrases[key][0]).replace(/\{(\w+)\}/g, (_, token: string) => String(values[token] ?? ''))
  }

  function statusCopy(source: string): string {
    if (localeCode(locale.value) === 'th') return source
    if (source === 'เชื่อมต่อจำลอง') return portalCopy('simulatedConnection')
    if (source === 'รอตอบกลับ') return portalCopy('waitingReply')
    const key = statusPaths[source]
    if (key) return t(key)
    const published = source.match(/^เผยแพร่ (\d+)$/)
    return published ? t('adminCenter.status.published') + ' ' + published[1] : source
  }

  function timeCopy(source: string): string {
    if (source === 'ตอนนี้') return portalCopy('now')
    if (source === 'เมื่อวาน') return portalCopy('yesterday')
    const december = source.match(/^(\d{1,2}) ธ\.ค\.$/)
    if (december && localeCode(locale.value) !== 'th') {
      const day = new Date(Date.UTC(2026, 11, Number(december[1]), 5))
      return new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(day)
    }
    return source
  }

  return { locale, portalCopy, statusCopy, timeCopy, t }
}

