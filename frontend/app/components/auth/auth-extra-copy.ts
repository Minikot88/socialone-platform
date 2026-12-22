import { localeCode } from '../../i18n'

const keys = ['providers', 'unavailable', 'recoveryIntro', 'resetIntro', 'invalidLink', 'anotherLink', 'previewSecurity'] as const
type Label = typeof keys[number]

const rows: Readonly<Record<string, string>> = {
  th: 'เข้าสู่ระบบด้วยบัญชีอื่น|ยังไม่เปิดให้เข้าสู่ระบบด้วย Google, Discord หรือ Apple|กรอกอีเมลของบัญชีเพื่อขอลิงก์ตั้งรหัสผ่านใหม่|ตั้งรหัสผ่านใหม่อย่างน้อย 10 ตัวอักษร|ลิงก์ไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่|ขอลิงก์ใหม่|ทดลองหน้าการยืนยันบัญชี',
  en: 'Sign in with another account|Google, Discord and Apple sign-in are currently unavailable.|Enter your account email to request a password reset link.|Choose a new password with at least 10 characters.|This link is invalid or expired. Request a new link.|Request another link|Preview account verification',
  ar: 'تسجيل الدخول بحساب آخر|تسجيل الدخول عبر Google أو Discord أو Apple غير متاح حاليًا.|أدخل بريد حسابك لطلب رابط إعادة تعيين كلمة المرور.|اختر كلمة مرور جديدة تتكون من 10 أحرف على الأقل.|هذا الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.|طلب رابط آخر|معاينة التحقق من الحساب',
  de: 'Mit einem anderen Konto anmelden|Die Anmeldung mit Google, Discord oder Apple ist derzeit nicht verfügbar.|Gib die E-Mail-Adresse deines Kontos an, um einen Link zum Zurücksetzen anzufordern.|Wähle ein neues Passwort mit mindestens 10 Zeichen.|Der Link ist ungültig oder abgelaufen. Fordere einen neuen Link an.|Neuen Link anfordern|Kontobestätigung in der Vorschau ansehen',
  es: 'Inicia sesión con otra cuenta|El acceso con Google, Discord y Apple no está disponible por ahora.|Introduce el correo de tu cuenta para solicitar un enlace de restablecimiento.|Elige una nueva contraseña de al menos 10 caracteres.|El enlace no es válido o ha caducado. Solicita uno nuevo.|Solicitar otro enlace|Vista previa de la verificación de cuenta',
  fr: 'Se connecter avec un autre compte|La connexion via Google, Discord ou Apple est actuellement indisponible.|Saisissez l’adresse e-mail de votre compte pour demander un lien de réinitialisation.|Choisissez un nouveau mot de passe d’au moins 10 caractères.|Le lien est invalide ou a expiré. Demandez-en un nouveau.|Demander un autre lien|Aperçu de la vérification du compte',
  id: 'Masuk dengan akun lain|Masuk dengan Google, Discord, atau Apple belum tersedia.|Masukkan email akun Anda untuk meminta tautan setel ulang kata sandi.|Pilih kata sandi baru dengan setidaknya 10 karakter.|Tautan tidak valid atau kedaluwarsa. Minta tautan baru.|Minta tautan lain|Pratinjau verifikasi akun',
  ja: '別のアカウントでログイン|Google、Discord、Appleでのログインは現在利用できません。|再設定リンクを受け取るにはアカウントのメールアドレスを入力してください。|新しいパスワードを10文字以上で設定してください。|リンクが無効か期限切れです。新しいリンクをリクエストしてください。|新しいリンクをリクエスト|アカウント認証のプレビュー',
  ko: '다른 계정으로 로그인|Google, Discord, Apple 로그인은 현재 사용할 수 없습니다.|재설정 링크를 요청하려면 계정 이메일을 입력하세요.|새 비밀번호를 10자 이상으로 설정하세요.|링크가 유효하지 않거나 만료되었습니다. 새 링크를 요청하세요.|새 링크 요청|계정 인증 미리보기',
  ms: 'Log masuk dengan akaun lain|Log masuk melalui Google, Discord atau Apple belum tersedia.|Masukkan e-mel akaun anda untuk meminta pautan tetapan semula.|Pilih kata laluan baharu dengan sekurang-kurangnya 10 aksara.|Pautan ini tidak sah atau telah tamat tempoh. Minta pautan baharu.|Minta pautan lain|Pratonton pengesahan akaun',
  pt: 'Entre com outra conta|O acesso com Google, Discord ou Apple está indisponível no momento.|Informe o e-mail da sua conta para solicitar um link de redefinição.|Escolha uma nova senha com pelo menos 10 caracteres.|O link é inválido ou expirou. Solicite um novo link.|Solicitar outro link|Prévia da verificação de conta',
  vi: 'Đăng nhập bằng tài khoản khác|Hiện chưa thể đăng nhập bằng Google, Discord hoặc Apple.|Nhập email tài khoản để yêu cầu liên kết đặt lại mật khẩu.|Chọn mật khẩu mới có ít nhất 10 ký tự.|Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.|Yêu cầu liên kết mới|Xem trước bước xác minh tài khoản',
  'zh-hans': '使用其他账号登录|暂不支持使用 Google、Discord 或 Apple 登录。|输入账号邮箱，以获取密码重置链接。|请设置至少包含 10 个字符的新密码。|链接无效或已过期。请申请新链接。|申请新链接|预览账号验证',
  'zh-hant': '使用其他帳號登入|目前無法使用 Google、Discord 或 Apple 登入。|請輸入帳號的電子郵件地址，索取密碼重設連結。|請設定至少包含 10 個字元的新密碼。|連結無效或已過期。請索取新連結。|索取新連結|預覽帳號驗證',
}

export function authExtraCopy(locale: string): Record<Label, string> {
  const messages = (rows[localeCode(locale)] ?? rows.en!).split('|')
  return Object.fromEntries(keys.map((key, index) => [key, messages[index]])) as Record<Label, string>
}
