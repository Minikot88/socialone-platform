export const affiliateSourceLocales: Record<string, Record<string, string>> = {
  th: {
    title: 'แหล่งข้อมูล Affiliate', networks: 'เครือข่าย', partners: 'พาร์ตเนอร์', feeds: 'ฟีด',
    destination: 'โดเมนปลายทาง', sourceUrl: 'URL ของฟีด', interval: 'รอบเวลาที่ตั้งไว้ (นาที)',
    urlHint: 'ใช้ HTTPS บนโดเมนที่อนุญาต ระบุเส้นทางสาธารณะ และเว้นข้อมูลเข้าสู่ระบบ พารามิเตอร์ และแฟรกเมนต์',
    enabled: 'เปิดใช้งาน', parentDisabled: 'เครือข่ายหรือพาร์ตเนอร์ยังปิดอยู่',
    needsNetwork: 'สร้างเครือข่ายก่อนเพิ่มพาร์ตเนอร์', needsPartner: 'สร้างพาร์ตเนอร์ก่อนเพิ่มฟีด',
    check: 'ตรวจนโยบาย URL', history: 'ประวัติการตรวจนโยบาย URL', policyHint: 'ตรวจโดเมนและสถานะการเปิดใช้งานเท่านั้น การตรวจนี้จะไม่เชื่อมต่อเว็บไซต์หรือเรียกข้อมูลจากฟีด',
    validated: 'ผ่านนโยบาย URL', blocked: 'ไม่ผ่านนโยบาย URL', drafted: 'สร้างรายการฉบับร่างแล้ว', failed: 'ตรวจไม่สำเร็จ', noRuns: 'ยังไม่มีผลตรวจนโยบาย URL',
  },
  en: {
    title: 'Affiliate sources', networks: 'Networks', partners: 'Partners', feeds: 'Feeds', destination: 'Destination hostname', sourceUrl: 'Feed URL', interval: 'Configured interval (minutes)',
    urlHint: 'Use HTTPS on an approved hostname and a public path. Omit credentials, query parameters and fragments.', enabled: 'Enabled', parentDisabled: 'Network or partner disabled',
    needsNetwork: 'Create a network before adding partners.', needsPartner: 'Create a partner before adding feeds.', check: 'Check URL policy', history: 'URL policy check history',
    policyHint: 'This check verifies the hostnames and enabled settings. It does not contact the website or fetch the feed.', validated: 'URL policy passed', blocked: 'URL policy blocked', drafted: 'Drafts created', failed: 'Check failed', noRuns: 'No URL policy checks recorded',
  },
  'zh-hans': {
    title: '联盟来源', networks: '网络', partners: '合作伙伴', feeds: '数据源', destination: '目标主机名', sourceUrl: '数据源网址', interval: '设置的间隔（分钟）',
    urlHint: '请在获准的主机名和公开路径上使用 HTTPS。请勿填写凭据、查询参数或片段。', enabled: '已启用', parentDisabled: '网络或合作伙伴已停用', needsNetwork: '请先创建网络，再添加合作伙伴。', needsPartner: '请先创建合作伙伴，再添加数据源。',
    check: '检查网址政策', history: '网址政策检查记录', policyHint: '此检查仅验证主机名和启用状态，不会连接网站或获取数据源内容。', validated: '网址政策检查通过', blocked: '网址政策已拦截', drafted: '已创建草稿', failed: '检查失败', noRuns: '尚无网址政策检查记录',
  },
  'zh-hant': {
    title: '聯盟來源', networks: '網路', partners: '合作夥伴', feeds: '資料來源', destination: '目標主機名稱', sourceUrl: '資料來源網址', interval: '設定的間隔（分鐘）',
    urlHint: '請在核准的主機名稱和公開路徑上使用 HTTPS。請勿填寫憑證、查詢參數或片段。', enabled: '已啟用', parentDisabled: '網路或合作夥伴已停用', needsNetwork: '請先建立網路，再新增合作夥伴。', needsPartner: '請先建立合作夥伴，再新增資料來源。',
    check: '檢查網址政策', history: '網址政策檢查記錄', policyHint: '此檢查僅驗證主機名稱和啟用狀態，不會連線網站或擷取資料來源內容。', validated: '網址政策檢查通過', blocked: '網址政策已封鎖', drafted: '已建立草稿', failed: '檢查失敗', noRuns: '尚無網址政策檢查記錄',
  },
  ja: {
    title: 'アフィリエイトソース', networks: 'ネットワーク', partners: 'パートナー', feeds: 'フィード', destination: 'リンク先ホスト名', sourceUrl: 'フィードURL', interval: '設定間隔（分）',
    urlHint: '承認済みホスト名の公開パスでHTTPSを使用してください。認証情報、クエリパラメーター、フラグメントは含めないでください。', enabled: '有効', parentDisabled: 'ネットワークまたはパートナーが無効です', needsNetwork: 'パートナーを追加する前にネットワークを作成してください。', needsPartner: 'フィードを追加する前にパートナーを作成してください。',
    check: 'URLポリシーを確認', history: 'URLポリシーの確認履歴', policyHint: 'この確認ではホスト名と有効状態のみを検証します。サイトへの接続やフィードの取得は行いません。', validated: 'URLポリシーに合格', blocked: 'URLポリシーでブロック', drafted: '下書きを作成しました', failed: '確認に失敗しました', noRuns: 'URLポリシーの確認記録はありません',
  },
  ko: {
    title: '제휴 소스', networks: '네트워크', partners: '파트너', feeds: '피드', destination: '대상 호스트 이름', sourceUrl: '피드 URL', interval: '설정된 간격(분)',
    urlHint: '승인된 호스트 이름의 공개 경로에서 HTTPS를 사용하세요. 자격 증명, 쿼리 매개변수, 프래그먼트는 제외하세요.', enabled: '사용', parentDisabled: '네트워크 또는 파트너가 사용 중지됨', needsNetwork: '파트너를 추가하기 전에 네트워크를 만드세요.', needsPartner: '피드를 추가하기 전에 파트너를 만드세요.',
    check: 'URL 정책 확인', history: 'URL 정책 확인 기록', policyHint: '이 확인은 호스트 이름과 사용 설정만 검증합니다. 웹사이트에 연결하거나 피드를 가져오지 않습니다.', validated: 'URL 정책 통과', blocked: 'URL 정책 차단', drafted: '초안 생성됨', failed: '확인 실패', noRuns: 'URL 정책 확인 기록이 없습니다',
  },
  id: {
    title: 'Sumber afiliasi', networks: 'Jaringan', partners: 'Mitra', feeds: 'Umpan', destination: 'Nama host tujuan', sourceUrl: 'URL umpan', interval: 'Interval yang ditetapkan (menit)',
    urlHint: 'Gunakan HTTPS pada host yang disetujui dan jalur publik. Jangan sertakan kredensial, parameter kueri, atau fragmen.', enabled: 'Aktif', parentDisabled: 'Jaringan atau mitra dinonaktifkan', needsNetwork: 'Buat jaringan sebelum menambahkan mitra.', needsPartner: 'Buat mitra sebelum menambahkan umpan.',
    check: 'Periksa kebijakan URL', history: 'Riwayat pemeriksaan kebijakan URL', policyHint: 'Pemeriksaan ini hanya memvalidasi nama host dan status aktif. Situs tidak dihubungi dan umpan tidak diambil.', validated: 'Kebijakan URL lolos', blocked: 'Kebijakan URL diblokir', drafted: 'Draf dibuat', failed: 'Pemeriksaan gagal', noRuns: 'Belum ada pemeriksaan kebijakan URL',
  },
  ms: {
    title: 'Sumber afiliasi', networks: 'Rangkaian', partners: 'Rakan kongsi', feeds: 'Suapan', destination: 'Nama hos destinasi', sourceUrl: 'URL suapan', interval: 'Selang yang ditetapkan (minit)',
    urlHint: 'Gunakan HTTPS pada hos yang diluluskan dan laluan awam. Jangan sertakan kelayakan, parameter pertanyaan atau fragmen.', enabled: 'Didayakan', parentDisabled: 'Rangkaian atau rakan kongsi dilumpuhkan', needsNetwork: 'Cipta rangkaian sebelum menambah rakan kongsi.', needsPartner: 'Cipta rakan kongsi sebelum menambah suapan.',
    check: 'Semak dasar URL', history: 'Sejarah semakan dasar URL', policyHint: 'Semakan ini hanya mengesahkan nama hos dan tetapan didayakan. Laman web tidak dihubungi dan suapan tidak diambil.', validated: 'Dasar URL lulus', blocked: 'Dasar URL disekat', drafted: 'Draf dicipta', failed: 'Semakan gagal', noRuns: 'Tiada semakan dasar URL direkodkan',
  },
  vi: {
    title: 'Nguồn liên kết', networks: 'Mạng lưới', partners: 'Đối tác', feeds: 'Nguồn cấp dữ liệu', destination: 'Tên máy chủ đích', sourceUrl: 'URL nguồn dữ liệu', interval: 'Khoảng thời gian đã đặt (phút)',
    urlHint: 'Dùng HTTPS trên máy chủ được phê duyệt và đường dẫn công khai. Không nhập thông tin xác thực, tham số truy vấn hoặc đoạn URL.', enabled: 'Đã bật', parentDisabled: 'Mạng lưới hoặc đối tác đã tắt', needsNetwork: 'Tạo mạng lưới trước khi thêm đối tác.', needsPartner: 'Tạo đối tác trước khi thêm nguồn dữ liệu.',
    check: 'Kiểm tra chính sách URL', history: 'Lịch sử kiểm tra chính sách URL', policyHint: 'Kiểm tra này chỉ xác minh tên máy chủ và trạng thái bật. Không kết nối trang web hoặc tải nguồn dữ liệu.', validated: 'URL đạt chính sách', blocked: 'URL bị chính sách chặn', drafted: 'Đã tạo bản nháp', failed: 'Kiểm tra thất bại', noRuns: 'Chưa có lần kiểm tra chính sách URL nào',
  },
  es: {
    title: 'Fuentes de afiliación', networks: 'Redes', partners: 'Socios', feeds: 'Fuentes de datos', destination: 'Nombre de host de destino', sourceUrl: 'URL de la fuente', interval: 'Intervalo configurado (minutos)',
    urlHint: 'Usa HTTPS en un host aprobado y una ruta pública. Omite credenciales, parámetros de consulta y fragmentos.', enabled: 'Activado', parentDisabled: 'La red o el socio está desactivado', needsNetwork: 'Crea una red antes de añadir socios.', needsPartner: 'Crea un socio antes de añadir fuentes.',
    check: 'Comprobar política de URL', history: 'Historial de comprobaciones de la política de URL', policyHint: 'Esta comprobación solo valida los nombres de host y el estado de activación. No contacta con el sitio ni obtiene la fuente.', validated: 'Política de URL aprobada', blocked: 'URL bloqueada por la política', drafted: 'Borradores creados', failed: 'Error en la comprobación', noRuns: 'No hay comprobaciones de la política de URL registradas',
  },
  pt: {
    title: 'Fontes de afiliados', networks: 'Redes', partners: 'Parceiros', feeds: 'Feeds', destination: 'Nome do host de destino', sourceUrl: 'URL do feed', interval: 'Intervalo configurado (minutos)',
    urlHint: 'Use HTTPS em um host aprovado e caminho público. Não inclua credenciais, parâmetros de consulta nem fragmentos.', enabled: 'Ativado', parentDisabled: 'A rede ou o parceiro está desativado', needsNetwork: 'Crie uma rede antes de adicionar parceiros.', needsPartner: 'Crie um parceiro antes de adicionar feeds.',
    check: 'Verificar política de URL', history: 'Histórico de verificações da política de URL', policyHint: 'Esta verificação valida apenas os nomes de host e o estado de ativação. Não acessa o site nem busca o feed.', validated: 'Política de URL aprovada', blocked: 'URL bloqueada pela política', drafted: 'Rascunhos criados', failed: 'Falha na verificação', noRuns: 'Nenhuma verificação da política de URL foi registrada',
  },
  fr: {
    title: 'Sources d’affiliation', networks: 'Réseaux', partners: 'Partenaires', feeds: 'Flux', destination: 'Nom d’hôte de destination', sourceUrl: 'URL du flux', interval: 'Intervalle configuré (minutes)',
    urlHint: 'Utilisez HTTPS sur un nom d’hôte approuvé et un chemin public. N’incluez ni identifiants, ni paramètres de requête, ni fragment.', enabled: 'Activé', parentDisabled: 'Le réseau ou le partenaire est désactivé', needsNetwork: 'Créez un réseau avant d’ajouter des partenaires.', needsPartner: 'Créez un partenaire avant d’ajouter des flux.',
    check: 'Vérifier la règle URL', history: 'Historique des vérifications de la règle URL', policyHint: 'Cette vérification valide uniquement les noms d’hôte et l’état d’activation. Elle ne contacte pas le site et ne récupère pas le flux.', validated: 'Règle URL respectée', blocked: 'URL bloquée par la règle', drafted: 'Brouillons créés', failed: 'Échec de la vérification', noRuns: 'Aucune vérification de la règle URL enregistrée',
  },
  de: {
    title: 'Affiliate-Quellen', networks: 'Netzwerke', partners: 'Partner', feeds: 'Feeds', destination: 'Zielhostname', sourceUrl: 'Feed-URL', interval: 'Eingestelltes Intervall (Minuten)',
    urlHint: 'Verwende HTTPS auf einem genehmigten Hostnamen und einem öffentlichen Pfad. Keine Zugangsdaten, Abfrageparameter oder Fragmente angeben.', enabled: 'Aktiviert', parentDisabled: 'Netzwerk oder Partner ist deaktiviert', needsNetwork: 'Erstelle zuerst ein Netzwerk, bevor du Partner hinzufügst.', needsPartner: 'Erstelle zuerst einen Partner, bevor du Feeds hinzufügst.',
    check: 'URL-Richtlinie prüfen', history: 'Prüfverlauf der URL-Richtlinie', policyHint: 'Diese Prüfung kontrolliert nur Hostnamen und Aktivierung. Sie kontaktiert die Website nicht und ruft keine Feed-Daten ab.', validated: 'URL-Richtlinie bestanden', blocked: 'Durch URL-Richtlinie blockiert', drafted: 'Entwürfe erstellt', failed: 'Prüfung fehlgeschlagen', noRuns: 'Keine Prüfungen der URL-Richtlinie erfasst',
  },
  ar: {
    title: 'مصادر التسويق بالعمولة', networks: 'الشبكات', partners: 'الشركاء', feeds: 'الخلاصات', destination: 'اسم مضيف الوجهة', sourceUrl: 'رابط الخلاصة', interval: 'الفاصل المحدد (بالدقائق)',
    urlHint: 'استخدم HTTPS على اسم مضيف معتمد ومسار عام. لا تُدرج بيانات اعتماد أو معاملات استعلام أو أجزاء الرابط.', enabled: 'مفعّل', parentDisabled: 'الشبكة أو الشريك معطّل', needsNetwork: 'أنشئ شبكة قبل إضافة الشركاء.', needsPartner: 'أنشئ شريكًا قبل إضافة الخلاصات.',
    check: 'تحقق من سياسة الرابط', history: 'سجل التحقق من سياسة الرابط', policyHint: 'يتحقق هذا الفحص من أسماء المضيفين وحالة التفعيل فقط. لا يتصل بالموقع ولا يجلب بيانات الخلاصة.', validated: 'اجتاز سياسة الرابط', blocked: 'حُظر وفق سياسة الرابط', drafted: 'أُنشئت المسودات', failed: 'فشل التحقق', noRuns: 'لم تُسجَّل عمليات تحقق من سياسة الرابط',
  },
}

export type AffiliateSourceLocale = keyof typeof affiliateSourceLocales
