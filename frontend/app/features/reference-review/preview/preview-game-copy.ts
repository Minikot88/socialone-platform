import { localeCode } from '../../../i18n'

type GameCopy = { description: string; guide: string }
type GameVariant = 'general' | 'magic' | 'blood' | 'valorant' | 'freeFire'

const variants: Record<string, GameVariant> = {
  'magic chess: go go': 'magic',
  'blood strike': 'blood',
  valorant: 'valorant',
  'garena free fire': 'freeFire',
  'free fire': 'freeFire',
}

// Thai and English use the source copy defined by the game's presentation configuration.
const localizedCopy: Partial<Record<string, Record<GameVariant, GameCopy>>> = {
  ar: {
    general: {
      description: "اختر من الباقات المتاحة لحساب اللاعب.",
      guide: "ابحث عن معرّف اللاعب في قائمة الملف الشخصي أو الحساب داخل اللعبة. إذا تغيّر مكانه، راجع دليل الناشر.",
    },
    magic: {
      description: "كوّن فريقًا وخض معارك على رقعة تكتيكية. اطّلع على باقات الألماس المتاحة للعبة Magic Chess: Go Go.",
      guide: "في تطبيق Magic Chess: Go Go، اضغط على صورة ملفك الشخصي في أعلى اليسار للعثور على المعرّف أسفل اسم اللاعب. إن احتجت إلى معرّف المنطقة، اتّبع تعليمات قناة الشحن.",
    },
    blood: {
      description: "شكّل فريقًا في معارك الباتل رويال واستعرض باقات الذهب المتاحة للعبة Blood Strike.",
      guide: "ابحث عن معرّف المستخدم في قائمة الحساب داخل اللعبة. ولمعلومات الخادم، راجع دليل العثور على معرّف المستخدم في NetEase GamesClub.",
    },
    valorant: {
      description: "نسّق مع فريقك في لعبة التصويب التكتيكية هذه وتعرّف على باقات نقاط VALORANT المتاحة.",
      guide: "افتح صفحة إدارة حساب Riot للعثور على Riot ID. يتكوّن المعرّف من اسم اللاعب والوسم الذي يلي علامة #.",
    },
    freeFire: {
      description: "اطّلع على باقات الألماس لحسابك في Free Fire وجهّز فريقك للجولة القادمة.",
      guide: "اضغط على اسمك المستعار في الشاشة الرئيسية للعبة Free Fire. يظهر معرّف اللاعب تحت الاسم في تبويب المعرض.",
    },
  },
  'zh-hans': {
    general: {
      description: "查看适用于你的玩家账号的可用充值套餐。",
      guide: "在游戏的个人资料或账号菜单中查找玩家 ID。如果菜单位置有变化，请查看发行商的指南。",
    },
    magic: {
      description: "组建队伍，在策略棋盘上展开对战。查看 Magic Chess: Go Go 的钻石套餐。",
      guide: "在 Magic Chess: Go Go 应用中，点击左上角的头像，在玩家名称下方查找 ID。若充值渠道要求填写区服 ID，请查看该渠道的说明。",
    },
    blood: {
      description: "在大逃杀战场上组队，查看 Blood Strike 当前提供的金币套餐。",
      guide: "在游戏的账号菜单中查找用户 ID。如需确认服务器，请查看 NetEase GamesClub 中的用户 ID 查询指南。",
    },
    valorant: {
      description: "与队友一起制定战术，查看当前可用的 VALORANT 点数套餐。",
      guide: "打开 Riot 账号管理页面，找到 Riot ID。它由游戏名称和 # 后的标记组成。",
    },
    freeFire: {
      description: "查看 Free Fire 账号可用的钻石套餐，为下一场对战做好准备。",
      guide: "在 Free Fire 主界面点按昵称，然后打开资料展示页。玩家 ID 位于昵称下方。",
    },
  },
  'zh-hant': {
    general: {
      description: "查看適用於你的玩家帳號的可用儲值方案。",
      guide: "在遊戲的個人資料或帳號選單中尋找玩家 ID。若選單位置有變動，請查看發行商的指南。",
    },
    magic: {
      description: "組建隊伍，在策略棋盤上展開對戰。查看 Magic Chess: Go Go 的鑽石方案。",
      guide: "在 Magic Chess: Go Go 應用程式中，點選左上角的頭像，於玩家名稱下方查看 ID。若儲值管道要求區服 ID，請確認該管道的說明。",
    },
    blood: {
      description: "與隊友投入大逃殺對戰，查看 Blood Strike 目前提供的金幣方案。",
      guide: "在遊戲的帳號選單內查看使用者 ID。若要確認伺服器，請查看 NetEase GamesClub 的使用者 ID 指南。",
    },
    valorant: {
      description: "在這款戰術射擊遊戲中與隊友配合，查看可用的 VALORANT 點數方案。",
      guide: "開啟 Riot 帳號管理頁面查看 Riot ID。它由遊戲名稱及 # 後面的標籤組成。",
    },
    freeFire: {
      description: "查看 Free Fire 帳號可用的鑽石方案，為下一場對戰做好準備。",
      guide: "在 Free Fire 主畫面點選暱稱，接著開啟展示頁籤。玩家 ID 位於暱稱下方。",
    },
  },
  ja: {
    general: {
      description: "プレイヤーアカウントで利用できるチャージパッケージをご確認ください。",
      guide: "ゲーム内のプロフィールまたはアカウントメニューでプレイヤー ID を確認してください。見つからない場合は、ゲームの配信元の案内をご確認ください。",
    },
    magic: {
      description: "チームを組み、戦略ボードで対戦しましょう。Magic Chess: Go Go のダイヤパッケージを確認できます。",
      guide: "Magic Chess: Go Go アプリで左上のプロフィール画像をタップし、プレイヤー名の下にある ID を確認してください。ゾーン ID が必要な場合は、チャージ先の案内をご確認ください。",
    },
    blood: {
      description: "チームを組んでバトルロイヤルへ。Blood Strike のゴールドパッケージを確認できます。",
      guide: "ゲーム内のアカウントメニューでユーザー ID を確認してください。サーバー情報は NetEase GamesClub のユーザー ID 確認ガイドをご覧ください。",
    },
    valorant: {
      description: "チームで戦略を立てて戦うタクティカルシューターです。購入可能な VALORANT ポイントパッケージをご確認ください。",
      guide: "Riot のアカウント管理を開き、Riot ID を確認してください。ゲーム名と # の後のタグラインを合わせたものが Riot ID です。",
    },
    freeFire: {
      description: "Free Fire アカウント向けのダイヤパッケージを確認して、次の対戦に備えましょう。",
      guide: "Free Fire のホーム画面でニックネームをタップし、ギャラリータブを開いてください。名前の下にプレイヤー ID が表示されます。",
    },
  },
  ko: {
    general: {
      description: "플레이어 계정으로 이용할 수 있는 충전 패키지를 확인하세요.",
      guide: "게임 내 프로필이나 계정 메뉴에서 플레이어 ID를 확인하세요. 메뉴가 바뀐 경우 게임 배급사의 안내를 참고하세요.",
    },
    magic: {
      description: "팀을 구성하고 전략 보드에서 겨뤄 보세요. Magic Chess: Go Go의 다이아몬드 패키지를 확인할 수 있습니다.",
      guide: "Magic Chess: Go Go 앱 왼쪽 상단에서 프로필 사진을 누르고 플레이어 이름 아래의 ID를 확인하세요. 지역 ID가 필요하다면 이용 중인 충전 채널의 안내를 확인하세요.",
    },
    blood: {
      description: "팀을 이루어 배틀로얄에 뛰어들고, Blood Strike의 골드 패키지를 확인하세요.",
      guide: "게임 내 계정 메뉴에서 사용자 ID를 찾아보세요. 서버 정보는 NetEase GamesClub의 사용자 ID 찾기 안내를 참고하세요.",
    },
    valorant: {
      description: "팀과 함께 전술을 세우는 슈팅 게임입니다. 이용할 수 있는 VALORANT 포인트 패키지를 확인하세요.",
      guide: "Riot 계정 관리에서 게임 이름과 # 뒤의 태그라인으로 구성된 Riot ID를 찾을 수 있습니다.",
    },
    freeFire: {
      description: "Free Fire 계정에 사용할 수 있는 다이아몬드 패키지를 확인하고 다음 경기를 준비하세요.",
      guide: "Free Fire 홈 화면에서 닉네임을 누른 뒤 갤러리 탭을 여세요. 플레이어 ID는 닉네임 아래에 있습니다.",
    },
  },
  id: {
    general: {
      description: "Cari paket yang tersedia untuk akun pemain Anda.",
      guide: "Cari ID pemain di menu Profil atau Akun dalam game. Jika menu berubah, lihat petunjuk penerbit.",
    },
    magic: {
      description: "Susun tim dan bertarung di papan taktis. Lihat paket Diamonds untuk Magic Chess: Go Go.",
      guide: "Di aplikasi Magic Chess: Go Go, ketuk foto profil di kiri atas dan cari ID di bawah nama pemain. Jika perlu ID zona, periksa petunjuk kanal isi ulang.",
    },
    blood: {
      description: "Bentuk regu untuk Battle Royale dan lihat paket Gold yang tersedia untuk Blood Strike.",
      guide: "Cari ID pengguna di menu akun dalam game. Untuk informasi server, buka panduan pencarian ID pengguna di NetEase GamesClub.",
    },
    valorant: {
      description: "Susun strategi bersama tim di game tembak-menembak taktis ini dan lihat paket VALORANT Points yang tersedia.",
      guide: "Buka manajemen akun Riot untuk menemukan Riot ID, yang terdiri dari nama pemain dan tag setelah tanda #.",
    },
    freeFire: {
      description: "Lihat paket Diamonds untuk akun Free Fire dan siapkan tim untuk pertandingan berikutnya.",
      guide: "Ketuk nama panggilan di beranda Free Fire lalu buka tab Galeri. ID pemain ditampilkan di bawah nama.",
    },
  },
  ms: {
    general: {
      description: "Semak pakej tambah nilai yang tersedia untuk akaun pemain anda.",
      guide: "Cari ID pemain dalam menu Profil atau Akaun dalam permainan. Jika menu berubah, rujuk panduan penerbit.",
    },
    magic: {
      description: "Bina pasukan dan bertarung di papan taktikal. Semak pakej Diamonds untuk Magic Chess: Go Go.",
      guide: "Dalam aplikasi Magic Chess: Go Go, ketik foto profil di penjuru kiri atas dan cari ID di bawah nama pemain. Jika ID zon diperlukan, semak arahan saluran tambah nilai.",
    },
    blood: {
      description: "Bentuk skuad untuk Battle Royale dan semak pakej Gold bagi Blood Strike.",
      guide: "Cari ID pengguna dalam menu akaun permainan. Untuk maklumat pelayan, rujuk panduan mencari ID pengguna di NetEase GamesClub.",
    },
    valorant: {
      description: "Rancang strategi bersama pasukan dalam permainan tembak-menembak taktikal ini dan lihat pakej VALORANT Points yang tersedia.",
      guide: "Buka pengurusan akaun Riot untuk mencari Riot ID, yang mengandungi nama dalam permainan dan tag selepas tanda #.",
    },
    freeFire: {
      description: "Semak pakej Diamonds untuk akaun Free Fire anda dan sediakan pasukan untuk perlawanan seterusnya.",
      guide: "Ketik nama panggilan di halaman utama Free Fire dan buka tab Galeri. ID pemain tertera di bawah nama.",
    },
  },
  vi: {
    general: {
      description: "Xem các gói nạp hiện có cho tài khoản người chơi của bạn.",
      guide: "Tìm ID người chơi trong mục Hồ sơ hoặc Tài khoản trong trò chơi. Nếu vị trí thay đổi, hãy xem hướng dẫn của nhà phát hành.",
    },
    magic: {
      description: "Xây dựng đội hình và thi đấu trên bàn cờ chiến thuật. Xem các gói Diamonds của Magic Chess: Go Go.",
      guide: "Trong ứng dụng Magic Chess: Go Go, chạm ảnh hồ sơ ở góc trên bên trái và tìm ID bên dưới tên người chơi. Nếu cần ID khu vực, hãy xem hướng dẫn của kênh nạp.",
    },
    blood: {
      description: "Lập đội trong Battle Royale và xem các gói Gold hiện có cho Blood Strike.",
      guide: "Tìm ID người dùng trong mục tài khoản của trò chơi. Để biết thông tin máy chủ, hãy xem hướng dẫn tìm ID người dùng trong NetEase GamesClub.",
    },
    valorant: {
      description: "Phối hợp với đồng đội trong trò chơi bắn súng chiến thuật và xem các gói VALORANT Points hiện có.",
      guide: "Mở trang quản lý tài khoản Riot để tìm Riot ID. ID gồm tên trong trò chơi và thẻ theo sau ký hiệu #.",
    },
    freeFire: {
      description: "Xem các gói Diamonds cho tài khoản Free Fire và chuẩn bị cho trận đấu tiếp theo.",
      guide: "Chạm biệt danh trên màn hình chính Free Fire và mở thẻ Bộ sưu tập. ID người chơi nằm bên dưới tên.",
    },
  },
  es: {
    general: {
      description: "Consulta los paquetes de recarga disponibles para tu cuenta de jugador.",
      guide: "Busca el ID de jugador en el perfil o en el menú de cuenta del juego. Si el menú ha cambiado, consulta la guía del editor.",
    },
    magic: {
      description: "Forma un equipo y compite en el tablero táctico. Consulta los paquetes de diamantes para Magic Chess: Go Go.",
      guide: "En Magic Chess: Go Go, toca tu foto de perfil en la esquina superior izquierda y busca el ID debajo de tu nombre. Si necesitas un ID de zona, revisa las instrucciones del canal de recarga.",
    },
    blood: {
      description: "Reúne a tu equipo para Battle Royale y consulta los paquetes de oro disponibles para Blood Strike.",
      guide: "Busca el ID de usuario en el menú de cuenta del juego. Para saber qué servidor usas, consulta la guía del ID de usuario de NetEase GamesClub.",
    },
    valorant: {
      description: "Coordínate con tu equipo en este juego de disparos táctico y consulta los paquetes de VALORANT Points disponibles.",
      guide: "Abre la página de gestión de la cuenta de Riot para ver tu Riot ID. Lo componen el nombre de jugador y la etiqueta que sigue al símbolo #.",
    },
    freeFire: {
      description: "Consulta los paquetes de diamantes para tu cuenta de Free Fire y prepara a tu equipo para la próxima partida.",
      guide: "Toca tu apodo en la pantalla principal de Free Fire y abre la pestaña Galería. El ID de jugador aparece debajo del nombre.",
    },
  },
  pt: {
    general: {
      description: "Veja os pacotes de recarga disponíveis para sua conta de jogador.",
      guide: "Procure o ID de jogador no perfil ou no menu de conta do jogo. Se o menu mudou, consulte o guia da publicadora.",
    },
    magic: {
      description: "Monte sua equipe e dispute batalhas no tabuleiro tático. Confira os pacotes de diamantes de Magic Chess: Go Go.",
      guide: "No aplicativo Magic Chess: Go Go, toque na foto do perfil no canto superior esquerdo e procure o ID abaixo do seu nome. Se precisar de um ID de zona, confira as instruções do canal de recarga.",
    },
    blood: {
      description: "Reúna seu esquadrão no Battle Royale e confira os pacotes de ouro disponíveis para Blood Strike.",
      guide: "Procure o ID de usuário no menu da conta dentro do jogo. Para informações sobre o servidor, consulte o guia de como encontrar seu ID no NetEase GamesClub.",
    },
    valorant: {
      description: "Planeje as jogadas com sua equipe neste jogo de tiro tático e veja os pacotes de VALORANT Points disponíveis.",
      guide: "Abra a página de gerenciamento da conta Riot para encontrar seu Riot ID. Ele inclui o nome de jogador e a etiqueta que vem depois do símbolo #.",
    },
    freeFire: {
      description: "Veja os pacotes de diamantes para a sua conta de Free Fire e prepare sua equipe para a próxima partida.",
      guide: "Toque no seu apelido na tela inicial do Free Fire e abra a aba Galeria. O ID de jogador aparece abaixo do nome.",
    },
  },
  fr: {
    general: {
      description: "Découvrez les packs de recharge disponibles pour votre compte joueur.",
      guide: "Cherchez votre identifiant joueur dans le profil ou le menu du compte du jeu. Si le menu a changé, consultez le guide de l’éditeur.",
    },
    magic: {
      description: "Formez une équipe et affrontez vos adversaires sur le plateau tactique. Découvrez les packs de diamants de Magic Chess: Go Go.",
      guide: "Dans Magic Chess: Go Go, touchez votre photo de profil en haut à gauche. L’identifiant figure sous votre nom. Si un identifiant de zone est nécessaire, consultez les instructions du service de recharge.",
    },
    blood: {
      description: "Formez votre escouade pour le Battle Royale et consultez les packs d’or disponibles pour Blood Strike.",
      guide: "Cherchez votre identifiant dans le menu du compte du jeu. Pour savoir quel serveur utiliser, consultez le guide de recherche d’identifiant sur NetEase GamesClub.",
    },
    valorant: {
      description: "Coordonnez-vous avec votre équipe dans ce jeu de tir tactique et découvrez les packs de points VALORANT disponibles.",
      guide: "Ouvrez la page de gestion du compte Riot pour afficher votre Riot ID. Il se compose de votre nom en jeu et du suffixe après le symbole #.",
    },
    freeFire: {
      description: "Consultez les packs de diamants pour votre compte Free Fire et préparez votre équipe pour la prochaine partie.",
      guide: "Touchez votre pseudo sur l’écran d’accueil de Free Fire, puis ouvrez l’onglet Galerie. L’identifiant joueur apparaît sous le pseudo.",
    },
  },
  de: {
    general: {
      description: "Sieh dir die verfügbaren Aufladepakete für dein Spielerkonto an.",
      guide: "Suche deine Spieler-ID im Profil- oder Kontomenü des Spiels. Wenn sich das Menü geändert hat, findest du Hinweise in der Anleitung des Publishers.",
    },
    magic: {
      description: "Stelle dein Team zusammen und tritt auf dem Taktikbrett an. Entdecke die Diamantpakete von Magic Chess: Go Go.",
      guide: "Tippe in Magic Chess: Go Go oben links auf dein Profilbild. Die ID steht unter deinem Spielernamen. Falls du eine Zonen-ID brauchst, lies die Anleitung des Aufladeanbieters.",
    },
    blood: {
      description: "Tritt mit deinem Team im Battle Royale an und entdecke die verfügbaren Goldpakete für Blood Strike.",
      guide: "Suche die Benutzer-ID im Kontomenü des Spiels. Hinweise zum Server findest du in der Benutzer-ID-Anleitung von NetEase GamesClub.",
    },
    valorant: {
      description: "Stimme deine Taktik mit deinem Team ab und entdecke die verfügbaren VALORANT-Punktepakete.",
      guide: "Öffne die Riot-Kontoverwaltung, um deine Riot ID zu finden. Sie besteht aus dem Spielernamen und dem Tag nach dem #-Zeichen.",
    },
    freeFire: {
      description: "Entdecke die Diamantpakete für dein Free-Fire-Konto und bereite dein Team auf die nächste Runde vor.",
      guide: "Tippe auf dem Free-Fire-Startbildschirm auf deinen Namen und öffne die Galerie. Die Spieler-ID steht unter dem Namen.",
    },
  },
}

export function localizedPreviewGameCopy(name: string, locale: unknown): GameCopy | undefined {
  const variant = variants[name.trim().toLowerCase()] ?? 'general'
  return localizedCopy[localeCode(locale)]?.[variant]
}
