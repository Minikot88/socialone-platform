import { Fragment, computed, createBlock, createCommentVNode, createTextVNode, createVNode, defineComponent, mergeProps, openBlock, renderList, renderSlot, resolveDynamicComponent, shallowRef, toDisplayString, unref, useSSRContext, watch, withCtx } from "vue";
import { ssrIncludeBooleanAttr, ssrInterpolate, ssrRenderAttr, ssrRenderAttrs, ssrRenderClass, ssrRenderComponent, ssrRenderList, ssrRenderSlot, ssrRenderVNode } from "vue/server-renderer";
import { useRoute } from "vue-router";
import { ArrowRight, ChevronDown, ChevronLeft, CircleHelp, Heart, LockKeyhole, MessageSquare, QrCode, ShieldCheck, UserRound, Wallet } from "lucide-vue-next";
import { G as _plugin_vue_export_helper_default, K as LocaleLink_default, L as resolveGameArt, O as OfficialGameLogo_default, Z as localeCode } from "../entry-server.js";
import { t as usePreviewCopy } from "./preview-i18n-Dikk0vl8.js";
// src/preview/preview-game-data.ts
var thaiGameActions = {
	showFewer: "ย่อรายการ",
	reviews: "รีวิวลูกค้า",
	available: "มีแพ็กเกจ"
};
var gameActions = {
	th: thaiGameActions,
	en: {
		showFewer: "Show fewer",
		reviews: "Customer reviews",
		available: "Packages available"
	},
	"zh-hans": {
		showFewer: "收起列表",
		reviews: "客户评价",
		available: "有可选套餐"
	},
	"zh-hant": {
		showFewer: "收合清單",
		reviews: "顧客評論",
		available: "有可選套裝"
	},
	ja: {
		showFewer: "表示を減らす",
		reviews: "カスタマーレビュー",
		available: "パックあり"
	},
	ko: {
		showFewer: "간략히 보기",
		reviews: "고객 리뷰",
		available: "패키지 이용 가능"
	},
	id: {
		showFewer: "Tampilkan lebih sedikit",
		reviews: "Ulasan pelanggan",
		available: "Paket tersedia"
	},
	ms: {
		showFewer: "Paparkan kurang",
		reviews: "Ulasan pelanggan",
		available: "Pakej tersedia"
	},
	vi: {
		showFewer: "Thu gọn",
		reviews: "Đánh giá của khách hàng",
		available: "Có gói khả dụng"
	},
	es: {
		showFewer: "Mostrar menos",
		reviews: "Opiniones de clientes",
		available: "Paquetes disponibles"
	},
	pt: {
		showFewer: "Mostrar menos",
		reviews: "Avaliações de clientes",
		available: "Pacotes disponíveis"
	},
	fr: {
		showFewer: "Afficher moins",
		reviews: "Avis clients",
		available: "Packs disponibles"
	},
	de: {
		showFewer: "Weniger anzeigen",
		reviews: "Kundenbewertungen",
		available: "Pakete verfügbar"
	},
	ar: {
		showFewer: "عرض أقل",
		reviews: "تقييمات العملاء",
		available: "الباقات متاحة"
	}
};
function previewGameActions(locale) {
	return gameActions[locale] ?? thaiGameActions;
}
var general = {
	currency: "package",
	uid: "UID",
	example: "00123456789",
	description: {
		th: "เลือกแพ็กเกจสำหรับบัญชีผู้เล่นของคุณตามรายการที่เผยแพร่",
		en: "Find the available packages for your player account."
	},
	guide: {
		th: "ค้นหารหัสผู้เล่นในหน้าโปรไฟล์หรือเมนูบัญชีในเกม จากนั้นเปรียบเทียบกับรหัสที่ต้องการใช้ หากตำแหน่งต่างกันให้ตรวจคู่มือของผู้เผยแพร่เกม",
		en: "Look for the player ID under Profile or Account in the game. Consult the publisher’s instructions if the menu has changed."
	}
};
var titleStyles = {
	"magic chess: go go": {
		currency: "gem",
		uid: "User ID",
		example: "00123456789",
		description: {
			th: "วางแผนจัดทีมและสู้บนกระดานกลยุทธ์ เลือกแพ็กเกจ Diamonds สำหรับ Magic Chess: Go Go",
			en: "Build a team and battle on a tactical board. Find Diamonds packages for Magic Chess: Go Go."
		},
		guide: {
			th: "ในแอป Magic Chess: Go Go แตะรูปโปรไฟล์ที่มุมซ้ายบน แล้วดูบรรทัด ID ใต้ชื่อผู้เล่น เมื่อต้องใช้ Zone ID ให้ตรวจคู่มือของช่องทางเติมเกมนั้น",
			en: "In the Magic Chess: Go Go app, tap your profile picture in the top left and find the ID below your player name. Check the top-up channel’s instructions for any Zone ID requirement."
		},
		source: "https://help.codashop.com/th-th/magic-chess-go-go",
		related: [
			"blood strike",
			"garena free fire",
			"valorant"
		]
	},
	"blood strike": {
		currency: "coin",
		uid: "User ID",
		example: "00123456789",
		description: {
			th: "รวมทีมและลงสนาม Battle Royale สำรวจแพ็กเกจ Gold และตัวเลือกที่มีในแค็ตตาล็อก Blood Strike",
			en: "Squad up in Battle Royale and explore the Gold packages available for Blood Strike."
		},
		guide: {
			th: "เปิดเมนูบัญชีในเกมเพื่อค้นหา User ID หากต้องตรวจเซิร์ฟเวอร์ให้ใช้เมนูช่วยเหลือ “How to find your User ID?” ใน GamesClub ของ NetEase",
			en: "Look for User ID in the game’s account menu. For server information, use the “How to find your User ID?” guide in NetEase GamesClub."
		},
		source: "https://pay.neteasegames.com/BloodStrike/topup?c=hwyy_1.1.hpen&from=home",
		related: [
			"garena free fire",
			"valorant",
			"magic chess: go go"
		]
	},
	valorant: {
		currency: "points",
		uid: "Riot ID",
		example: "ExamplePlayer#TST",
		description: {
			th: "วางแผนกับทีมและเล่นแบบ Tactical Shooter สำรวจแพ็กเกจ VALORANT Points ที่มีให้เลือก",
			en: "Plan with your team in this tactical shooter and explore the available VALORANT Points packages."
		},
		guide: {
			th: "เปิดหน้าจัดการบัญชี Riot แล้วดู Riot ID ซึ่งประกอบด้วยชื่อในเกมและแท็กหลัง #",
			en: "Open Riot Account Management to find your Riot ID, which combines your game name and the tagline after #."
		},
		source: "https://support.riotgames.com/en-us/riot/account/riot-id-faq",
		related: [
			"blood strike",
			"garena free fire",
			"magic chess: go go"
		]
	},
	"garena free fire": {
		currency: "gem",
		uid: "Player ID",
		example: "00123456789",
		description: {
			th: "เลือกแพ็กเกจ Diamonds สำหรับบัญชี Free Fire และเตรียมทีมสำหรับรอบถัดไป",
			en: "Find Diamonds packages for your Free Fire account and get ready for the next round."
		},
		guide: {
			th: "แตะชื่อผู้เล่นบนหน้าหลักของ Free Fire แล้วเปิดแท็บแกลเลอรีเพื่อดู Player ID ใต้ชื่อผู้เล่น",
			en: "Select your nickname from the Free Fire home screen. The Gallery tab shows the player ID beneath the name."
		},
		source: "https://ffsuporte.garena.com/support/solutions/articles/154000130475-como-acho-o-id-da-conta-",
		related: [
			"blood strike",
			"valorant",
			"magic chess: go go"
		]
	},
	"garena rov": {
		...general,
		localizedGuide: false,
		currency: "points",
		description: {
			th: "รวมทีมลงสนาม 5 ต่อ 5 และเลือกแพ็กเกจคูปองจากแค็ตตาล็อก RoV",
			en: "Team up for 5v5 battles and browse RoV coupon packages in the catalog."
		},
		guide: {
			th: "แตะรูปเฟืองบนหน้าหลักของ RoV เพื่อเปิดการตั้งค่า จากนั้นแตะ Player ID ข้างชื่อผู้เล่นเพื่อดูและคัดลอกรหัส",
			en: "Open the gear menu on the RoV home screen, then select Player ID beside your player name to view and copy it."
		},
		source: "https://th.support.codashop.com/hc/th/articles/18401958059023",
		related: [
			"magic chess: go go",
			"garena free fire",
			"mobile legends: bang bang"
		]
	},
	"mobile legends: bang bang": {
		...general,
		localizedGuide: false,
		currency: "gem",
		description: {
			th: "สำรวจแพ็กเกจ Diamonds สำหรับบัญชี Mobile Legends: Bang Bang ของคุณ",
			en: "Explore Diamonds packages for your Mobile Legends: Bang Bang account."
		},
		guide: {
			th: "แตะรูปโปรไฟล์ที่มุมซ้ายบนในเกม แล้วดู User ID ใต้ชื่อบัญชี ตัวเลขในวงเล็บข้างรหัสคือ Zone ID",
			en: "Open your profile from the top-left corner in the game. Your User ID is below the account name, followed by the Zone ID in brackets."
		},
		source: "https://kw.support.codashop.com/hc/en-us/articles/360004075415-Where-Can-I-Find-My-Mobile-Legends-User-ID",
		related: [
			"magic chess: go go",
			"garena rov",
			"garena free fire"
		]
	},
	"pubg mobile (global)": {
		...general,
		localizedGuide: false,
		currency: "coin",
		description: {
			th: "เลือกแพ็กเกจ UC สำหรับบัญชี PUBG Mobile (Global) ของคุณ",
			en: "Browse UC packages for your PUBG Mobile (Global) account."
		},
		guide: {
			th: "แตะโปรไฟล์ในหน้าล็อบบี้ PUBG Mobile เพื่อเปิดหน้าข้อมูลผู้เล่น แล้วดู Character ID ของบัญชี",
			en: "Open your player profile from the PUBG Mobile lobby and look for your account’s Character ID."
		},
		source: "https://pubgmobile.helpshift.com/hc/en/3-pubg-mobile/faq/614-where-can-i-find-my-character-id-uid/",
		related: [
			"garena free fire",
			"blood strike",
			"valorant"
		]
	},
	"bigo live": {
		...general,
		localizedGuide: false,
		currency: "gem",
		uid: "BIGO ID",
		example: "SampleBIGO001",
		description: {
			th: "สำรวจแพ็กเกจ Diamonds สำหรับบัญชี BIGO LIVE",
			en: "Browse Diamonds packages for your BIGO LIVE account."
		},
		guide: {
			th: "ในแอป BIGO LIVE เปิดเมนูฉันที่มุมขวาล่าง แตะไอคอนแก้ไขโปรไฟล์ แล้วดูรหัสในช่อง BIGO ID",
			en: "In BIGO LIVE, open Me in the bottom-right corner, then edit your profile to find the BIGO ID field."
		},
		source: "https://www.bigo.tv/blog/change-bigo-id"
	},
	"genshin impact": {
		...general,
		localizedGuide: false,
		currency: "gem",
		description: {
			th: "สำรวจแพ็กเกจ Genesis Crystals และตัวเลือกอื่นที่มีในแค็ตตาล็อก Genshin Impact",
			en: "Browse Genesis Crystals and other available Genshin Impact packages."
		},
		guide: {
			th: "ดู UID ที่มุมขวาล่างของหน้าจอเกม หรือเปิดเมนู Paimon ที่มุมซ้ายบนเพื่อคัดลอกรหัส",
			en: "Find your UID in the bottom-right corner while playing, or copy it from the Paimon menu in the top-left corner."
		},
		source: "https://webstatic.hoyoverse.com/upload/static-resource/2022/10/26/632e2a9e72c1b88a3d591a522a3ce6f8_2161892176476230990.pdf#page=2",
		related: [
			"honkai: star rail",
			"zenless zone zero",
			"wuthering waves"
		]
	}
};
function gameName(name) {
	const key = name.trim().toLowerCase();
	return key === "free fire" ? "garena free fire" : key;
}
function previewGameStyle(name) {
	const key = gameName(name);
	return titleStyles[key === "mobile legends (ไทย)" ? "mobile legends: bang bang" : key] ?? general;
}
function previewRelatedGames(current, games) {
	const ordered = [...(previewGameStyle(current.name).related ?? []).flatMap((name) => games.find((game) => gameName(game.name) === name) ?? []), ...games];
	const seen = /* @__PURE__ */ new Set([gameName(current.name)]);
	return ordered.filter((game) => {
		const key = gameName(game.name);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	}).slice(0, 3);
}
// src/preview/preview-game-copy.ts
var variants = {
	"magic chess: go go": "magic",
	"blood strike": "blood",
	valorant: "valorant",
	"garena free fire": "freeFire",
	"free fire": "freeFire"
};
var localizedCopy = {
	ar: {
		general: {
			description: "اختر من الباقات المتاحة لحساب اللاعب.",
			guide: "ابحث عن معرّف اللاعب في قائمة الملف الشخصي أو الحساب داخل اللعبة. إذا تغيّر مكانه، راجع دليل الناشر."
		},
		magic: {
			description: "كوّن فريقًا وخض معارك على رقعة تكتيكية. اطّلع على باقات الألماس المتاحة للعبة Magic Chess: Go Go.",
			guide: "في تطبيق Magic Chess: Go Go، اضغط على صورة ملفك الشخصي في أعلى اليسار للعثور على المعرّف أسفل اسم اللاعب. إن احتجت إلى معرّف المنطقة، اتّبع تعليمات قناة الشحن."
		},
		blood: {
			description: "شكّل فريقًا في معارك الباتل رويال واستعرض باقات الذهب المتاحة للعبة Blood Strike.",
			guide: "ابحث عن معرّف المستخدم في قائمة الحساب داخل اللعبة. ولمعلومات الخادم، راجع دليل العثور على معرّف المستخدم في NetEase GamesClub."
		},
		valorant: {
			description: "نسّق مع فريقك في لعبة التصويب التكتيكية هذه وتعرّف على باقات نقاط VALORANT المتاحة.",
			guide: "افتح صفحة إدارة حساب Riot للعثور على Riot ID. يتكوّن المعرّف من اسم اللاعب والوسم الذي يلي علامة #."
		},
		freeFire: {
			description: "اطّلع على باقات الألماس لحسابك في Free Fire وجهّز فريقك للجولة القادمة.",
			guide: "اضغط على اسمك المستعار في الشاشة الرئيسية للعبة Free Fire. يظهر معرّف اللاعب تحت الاسم في تبويب المعرض."
		}
	},
	"zh-hans": {
		general: {
			description: "查看适用于你的玩家账号的可用充值套餐。",
			guide: "在游戏的个人资料或账号菜单中查找玩家 ID。如果菜单位置有变化，请查看发行商的指南。"
		},
		magic: {
			description: "组建队伍，在策略棋盘上展开对战。查看 Magic Chess: Go Go 的钻石套餐。",
			guide: "在 Magic Chess: Go Go 应用中，点击左上角的头像，在玩家名称下方查找 ID。若充值渠道要求填写区服 ID，请查看该渠道的说明。"
		},
		blood: {
			description: "在大逃杀战场上组队，查看 Blood Strike 当前提供的金币套餐。",
			guide: "在游戏的账号菜单中查找用户 ID。如需确认服务器，请查看 NetEase GamesClub 中的用户 ID 查询指南。"
		},
		valorant: {
			description: "与队友一起制定战术，查看当前可用的 VALORANT 点数套餐。",
			guide: "打开 Riot 账号管理页面，找到 Riot ID。它由游戏名称和 # 后的标记组成。"
		},
		freeFire: {
			description: "查看 Free Fire 账号可用的钻石套餐，为下一场对战做好准备。",
			guide: "在 Free Fire 主界面点按昵称，然后打开资料展示页。玩家 ID 位于昵称下方。"
		}
	},
	"zh-hant": {
		general: {
			description: "查看適用於你的玩家帳號的可用儲值方案。",
			guide: "在遊戲的個人資料或帳號選單中尋找玩家 ID。若選單位置有變動，請查看發行商的指南。"
		},
		magic: {
			description: "組建隊伍，在策略棋盤上展開對戰。查看 Magic Chess: Go Go 的鑽石方案。",
			guide: "在 Magic Chess: Go Go 應用程式中，點選左上角的頭像，於玩家名稱下方查看 ID。若儲值管道要求區服 ID，請確認該管道的說明。"
		},
		blood: {
			description: "與隊友投入大逃殺對戰，查看 Blood Strike 目前提供的金幣方案。",
			guide: "在遊戲的帳號選單內查看使用者 ID。若要確認伺服器，請查看 NetEase GamesClub 的使用者 ID 指南。"
		},
		valorant: {
			description: "在這款戰術射擊遊戲中與隊友配合，查看可用的 VALORANT 點數方案。",
			guide: "開啟 Riot 帳號管理頁面查看 Riot ID。它由遊戲名稱及 # 後面的標籤組成。"
		},
		freeFire: {
			description: "查看 Free Fire 帳號可用的鑽石方案，為下一場對戰做好準備。",
			guide: "在 Free Fire 主畫面點選暱稱，接著開啟展示頁籤。玩家 ID 位於暱稱下方。"
		}
	},
	ja: {
		general: {
			description: "プレイヤーアカウントで利用できるチャージパッケージをご確認ください。",
			guide: "ゲーム内のプロフィールまたはアカウントメニューでプレイヤー ID を確認してください。見つからない場合は、ゲームの配信元の案内をご確認ください。"
		},
		magic: {
			description: "チームを組み、戦略ボードで対戦しましょう。Magic Chess: Go Go のダイヤパッケージを確認できます。",
			guide: "Magic Chess: Go Go アプリで左上のプロフィール画像をタップし、プレイヤー名の下にある ID を確認してください。ゾーン ID が必要な場合は、チャージ先の案内をご確認ください。"
		},
		blood: {
			description: "チームを組んでバトルロイヤルへ。Blood Strike のゴールドパッケージを確認できます。",
			guide: "ゲーム内のアカウントメニューでユーザー ID を確認してください。サーバー情報は NetEase GamesClub のユーザー ID 確認ガイドをご覧ください。"
		},
		valorant: {
			description: "チームで戦略を立てて戦うタクティカルシューターです。購入可能な VALORANT ポイントパッケージをご確認ください。",
			guide: "Riot のアカウント管理を開き、Riot ID を確認してください。ゲーム名と # の後のタグラインを合わせたものが Riot ID です。"
		},
		freeFire: {
			description: "Free Fire アカウント向けのダイヤパッケージを確認して、次の対戦に備えましょう。",
			guide: "Free Fire のホーム画面でニックネームをタップし、ギャラリータブを開いてください。名前の下にプレイヤー ID が表示されます。"
		}
	},
	ko: {
		general: {
			description: "플레이어 계정으로 이용할 수 있는 충전 패키지를 확인하세요.",
			guide: "게임 내 프로필이나 계정 메뉴에서 플레이어 ID를 확인하세요. 메뉴가 바뀐 경우 게임 배급사의 안내를 참고하세요."
		},
		magic: {
			description: "팀을 구성하고 전략 보드에서 겨뤄 보세요. Magic Chess: Go Go의 다이아몬드 패키지를 확인할 수 있습니다.",
			guide: "Magic Chess: Go Go 앱 왼쪽 상단에서 프로필 사진을 누르고 플레이어 이름 아래의 ID를 확인하세요. 지역 ID가 필요하다면 이용 중인 충전 채널의 안내를 확인하세요."
		},
		blood: {
			description: "팀을 이루어 배틀로얄에 뛰어들고, Blood Strike의 골드 패키지를 확인하세요.",
			guide: "게임 내 계정 메뉴에서 사용자 ID를 찾아보세요. 서버 정보는 NetEase GamesClub의 사용자 ID 찾기 안내를 참고하세요."
		},
		valorant: {
			description: "팀과 함께 전술을 세우는 슈팅 게임입니다. 이용할 수 있는 VALORANT 포인트 패키지를 확인하세요.",
			guide: "Riot 계정 관리에서 게임 이름과 # 뒤의 태그라인으로 구성된 Riot ID를 찾을 수 있습니다."
		},
		freeFire: {
			description: "Free Fire 계정에 사용할 수 있는 다이아몬드 패키지를 확인하고 다음 경기를 준비하세요.",
			guide: "Free Fire 홈 화면에서 닉네임을 누른 뒤 갤러리 탭을 여세요. 플레이어 ID는 닉네임 아래에 있습니다."
		}
	},
	id: {
		general: {
			description: "Cari paket yang tersedia untuk akun pemain Anda.",
			guide: "Cari ID pemain di menu Profil atau Akun dalam game. Jika menu berubah, lihat petunjuk penerbit."
		},
		magic: {
			description: "Susun tim dan bertarung di papan taktis. Lihat paket Diamonds untuk Magic Chess: Go Go.",
			guide: "Di aplikasi Magic Chess: Go Go, ketuk foto profil di kiri atas dan cari ID di bawah nama pemain. Jika perlu ID zona, periksa petunjuk kanal isi ulang."
		},
		blood: {
			description: "Bentuk regu untuk Battle Royale dan lihat paket Gold yang tersedia untuk Blood Strike.",
			guide: "Cari ID pengguna di menu akun dalam game. Untuk informasi server, buka panduan pencarian ID pengguna di NetEase GamesClub."
		},
		valorant: {
			description: "Susun strategi bersama tim di game tembak-menembak taktis ini dan lihat paket VALORANT Points yang tersedia.",
			guide: "Buka manajemen akun Riot untuk menemukan Riot ID, yang terdiri dari nama pemain dan tag setelah tanda #."
		},
		freeFire: {
			description: "Lihat paket Diamonds untuk akun Free Fire dan siapkan tim untuk pertandingan berikutnya.",
			guide: "Ketuk nama panggilan di beranda Free Fire lalu buka tab Galeri. ID pemain ditampilkan di bawah nama."
		}
	},
	ms: {
		general: {
			description: "Semak pakej tambah nilai yang tersedia untuk akaun pemain anda.",
			guide: "Cari ID pemain dalam menu Profil atau Akaun dalam permainan. Jika menu berubah, rujuk panduan penerbit."
		},
		magic: {
			description: "Bina pasukan dan bertarung di papan taktikal. Semak pakej Diamonds untuk Magic Chess: Go Go.",
			guide: "Dalam aplikasi Magic Chess: Go Go, ketik foto profil di penjuru kiri atas dan cari ID di bawah nama pemain. Jika ID zon diperlukan, semak arahan saluran tambah nilai."
		},
		blood: {
			description: "Bentuk skuad untuk Battle Royale dan semak pakej Gold bagi Blood Strike.",
			guide: "Cari ID pengguna dalam menu akaun permainan. Untuk maklumat pelayan, rujuk panduan mencari ID pengguna di NetEase GamesClub."
		},
		valorant: {
			description: "Rancang strategi bersama pasukan dalam permainan tembak-menembak taktikal ini dan lihat pakej VALORANT Points yang tersedia.",
			guide: "Buka pengurusan akaun Riot untuk mencari Riot ID, yang mengandungi nama dalam permainan dan tag selepas tanda #."
		},
		freeFire: {
			description: "Semak pakej Diamonds untuk akaun Free Fire anda dan sediakan pasukan untuk perlawanan seterusnya.",
			guide: "Ketik nama panggilan di halaman utama Free Fire dan buka tab Galeri. ID pemain tertera di bawah nama."
		}
	},
	vi: {
		general: {
			description: "Xem các gói nạp hiện có cho tài khoản người chơi của bạn.",
			guide: "Tìm ID người chơi trong mục Hồ sơ hoặc Tài khoản trong trò chơi. Nếu vị trí thay đổi, hãy xem hướng dẫn của nhà phát hành."
		},
		magic: {
			description: "Xây dựng đội hình và thi đấu trên bàn cờ chiến thuật. Xem các gói Diamonds của Magic Chess: Go Go.",
			guide: "Trong ứng dụng Magic Chess: Go Go, chạm ảnh hồ sơ ở góc trên bên trái và tìm ID bên dưới tên người chơi. Nếu cần ID khu vực, hãy xem hướng dẫn của kênh nạp."
		},
		blood: {
			description: "Lập đội trong Battle Royale và xem các gói Gold hiện có cho Blood Strike.",
			guide: "Tìm ID người dùng trong mục tài khoản của trò chơi. Để biết thông tin máy chủ, hãy xem hướng dẫn tìm ID người dùng trong NetEase GamesClub."
		},
		valorant: {
			description: "Phối hợp với đồng đội trong trò chơi bắn súng chiến thuật và xem các gói VALORANT Points hiện có.",
			guide: "Mở trang quản lý tài khoản Riot để tìm Riot ID. ID gồm tên trong trò chơi và thẻ theo sau ký hiệu #."
		},
		freeFire: {
			description: "Xem các gói Diamonds cho tài khoản Free Fire và chuẩn bị cho trận đấu tiếp theo.",
			guide: "Chạm biệt danh trên màn hình chính Free Fire và mở thẻ Bộ sưu tập. ID người chơi nằm bên dưới tên."
		}
	},
	es: {
		general: {
			description: "Consulta los paquetes de recarga disponibles para tu cuenta de jugador.",
			guide: "Busca el ID de jugador en el perfil o en el menú de cuenta del juego. Si el menú ha cambiado, consulta la guía del editor."
		},
		magic: {
			description: "Forma un equipo y compite en el tablero táctico. Consulta los paquetes de diamantes para Magic Chess: Go Go.",
			guide: "En Magic Chess: Go Go, toca tu foto de perfil en la esquina superior izquierda y busca el ID debajo de tu nombre. Si necesitas un ID de zona, revisa las instrucciones del canal de recarga."
		},
		blood: {
			description: "Reúne a tu equipo para Battle Royale y consulta los paquetes de oro disponibles para Blood Strike.",
			guide: "Busca el ID de usuario en el menú de cuenta del juego. Para saber qué servidor usas, consulta la guía del ID de usuario de NetEase GamesClub."
		},
		valorant: {
			description: "Coordínate con tu equipo en este juego de disparos táctico y consulta los paquetes de VALORANT Points disponibles.",
			guide: "Abre la página de gestión de la cuenta de Riot para ver tu Riot ID. Lo componen el nombre de jugador y la etiqueta que sigue al símbolo #."
		},
		freeFire: {
			description: "Consulta los paquetes de diamantes para tu cuenta de Free Fire y prepara a tu equipo para la próxima partida.",
			guide: "Toca tu apodo en la pantalla principal de Free Fire y abre la pestaña Galería. El ID de jugador aparece debajo del nombre."
		}
	},
	pt: {
		general: {
			description: "Veja os pacotes de recarga disponíveis para sua conta de jogador.",
			guide: "Procure o ID de jogador no perfil ou no menu de conta do jogo. Se o menu mudou, consulte o guia da publicadora."
		},
		magic: {
			description: "Monte sua equipe e dispute batalhas no tabuleiro tático. Confira os pacotes de diamantes de Magic Chess: Go Go.",
			guide: "No aplicativo Magic Chess: Go Go, toque na foto do perfil no canto superior esquerdo e procure o ID abaixo do seu nome. Se precisar de um ID de zona, confira as instruções do canal de recarga."
		},
		blood: {
			description: "Reúna seu esquadrão no Battle Royale e confira os pacotes de ouro disponíveis para Blood Strike.",
			guide: "Procure o ID de usuário no menu da conta dentro do jogo. Para informações sobre o servidor, consulte o guia de como encontrar seu ID no NetEase GamesClub."
		},
		valorant: {
			description: "Planeje as jogadas com sua equipe neste jogo de tiro tático e veja os pacotes de VALORANT Points disponíveis.",
			guide: "Abra a página de gerenciamento da conta Riot para encontrar seu Riot ID. Ele inclui o nome de jogador e a etiqueta que vem depois do símbolo #."
		},
		freeFire: {
			description: "Veja os pacotes de diamantes para a sua conta de Free Fire e prepare sua equipe para a próxima partida.",
			guide: "Toque no seu apelido na tela inicial do Free Fire e abra a aba Galeria. O ID de jogador aparece abaixo do nome."
		}
	},
	fr: {
		general: {
			description: "Découvrez les packs de recharge disponibles pour votre compte joueur.",
			guide: "Cherchez votre identifiant joueur dans le profil ou le menu du compte du jeu. Si le menu a changé, consultez le guide de l’éditeur."
		},
		magic: {
			description: "Formez une équipe et affrontez vos adversaires sur le plateau tactique. Découvrez les packs de diamants de Magic Chess: Go Go.",
			guide: "Dans Magic Chess: Go Go, touchez votre photo de profil en haut à gauche. L’identifiant figure sous votre nom. Si un identifiant de zone est nécessaire, consultez les instructions du service de recharge."
		},
		blood: {
			description: "Formez votre escouade pour le Battle Royale et consultez les packs d’or disponibles pour Blood Strike.",
			guide: "Cherchez votre identifiant dans le menu du compte du jeu. Pour savoir quel serveur utiliser, consultez le guide de recherche d’identifiant sur NetEase GamesClub."
		},
		valorant: {
			description: "Coordonnez-vous avec votre équipe dans ce jeu de tir tactique et découvrez les packs de points VALORANT disponibles.",
			guide: "Ouvrez la page de gestion du compte Riot pour afficher votre Riot ID. Il se compose de votre nom en jeu et du suffixe après le symbole #."
		},
		freeFire: {
			description: "Consultez les packs de diamants pour votre compte Free Fire et préparez votre équipe pour la prochaine partie.",
			guide: "Touchez votre pseudo sur l’écran d’accueil de Free Fire, puis ouvrez l’onglet Galerie. L’identifiant joueur apparaît sous le pseudo."
		}
	},
	de: {
		general: {
			description: "Sieh dir die verfügbaren Aufladepakete für dein Spielerkonto an.",
			guide: "Suche deine Spieler-ID im Profil- oder Kontomenü des Spiels. Wenn sich das Menü geändert hat, findest du Hinweise in der Anleitung des Publishers."
		},
		magic: {
			description: "Stelle dein Team zusammen und tritt auf dem Taktikbrett an. Entdecke die Diamantpakete von Magic Chess: Go Go.",
			guide: "Tippe in Magic Chess: Go Go oben links auf dein Profilbild. Die ID steht unter deinem Spielernamen. Falls du eine Zonen-ID brauchst, lies die Anleitung des Aufladeanbieters."
		},
		blood: {
			description: "Tritt mit deinem Team im Battle Royale an und entdecke die verfügbaren Goldpakete für Blood Strike.",
			guide: "Suche die Benutzer-ID im Kontomenü des Spiels. Hinweise zum Server findest du in der Benutzer-ID-Anleitung von NetEase GamesClub."
		},
		valorant: {
			description: "Stimme deine Taktik mit deinem Team ab und entdecke die verfügbaren VALORANT-Punktepakete.",
			guide: "Öffne die Riot-Kontoverwaltung, um deine Riot ID zu finden. Sie besteht aus dem Spielernamen und dem Tag nach dem #-Zeichen."
		},
		freeFire: {
			description: "Entdecke die Diamantpakete für dein Free-Fire-Konto und bereite dein Team auf die nächste Runde vor.",
			guide: "Tippe auf dem Free-Fire-Startbildschirm auf deinen Namen und öffne die Galerie. Die Spieler-ID steht unter dem Namen."
		}
	}
};
function localizedPreviewGameCopy(name, locale) {
	const variant = variants[name.trim().toLowerCase()] ?? "general";
	return localizedCopy[localeCode(locale)]?.[variant];
}
// src/preview/PreviewGameDetail.vue?vue&type=script&setup=true&lang.ts
var PACKAGE_LIMIT = 8;
var PreviewGameDetail_vue_vue_type_script_setup_true_lang_default = /*@__PURE__*/ defineComponent({
	__name: "PreviewGameDetail",
	__ssrInlineRender: true,
	props: {
		game: {},
		detail: {},
		packagesState: {},
		packageId: {},
		uid: {},
		payment: {},
		games: {},
		stage: {},
		outcome: {},
		favorite: {
			type: Boolean,
			default: void 0
		},
		storefront: { type: Boolean },
		showPreviewLink: { type: Boolean },
		approvedLogo: {}
	},
	emits: [
		"update:packageId",
		"update:uid",
		"update:payment",
		"update:outcome",
		"update:favorite",
		"retry",
		"proceed"
	],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emit = __emit;
		const route = useRoute();
		const { copy } = usePreviewCopy();
		const failedMedia = shallowRef(/* @__PURE__ */ new Set());
		const expandedPackages = shallowRef(false);
		watch(() => props.game.id, () => {
			expandedPackages.value = false;
		});
		const uidInput = shallowRef(null);
		const locale = computed(() => localeCode(route.params.locale));
		const labels = computed(() => previewGameActions(locale.value));
		watch(locale, () => uidInput.value?.setCustomValidity(""));
		const sourceLanguage = computed(() => locale.value === "th" ? "th" : "en");
		const style = computed(() => previewGameStyle(props.game.name));
		const localizedGame = computed(() => style.value.localizedGuide === false ? void 0 : localizedPreviewGameCopy(props.game.name, locale.value));
		const lang = computed(() => localizedGame.value ? locale.value : sourceLanguage.value);
		const detail = computed(() => props.detail && String(props.detail.id) === String(props.game.id) ? props.detail : null);
		const related = computed(() => previewRelatedGames(props.game, props.games).map((game) => {
			const { logo } = resolveGameArt({
				...game,
				id: Number(game.id),
				source: game.source ?? "live"
			});
			return {
				game,
				logo
			};
		}));
		const packages = computed(() => detail.value?.packages ?? []);
		const selected = computed(() => packages.value.find((item) => item.id === props.packageId));
		const visiblePackages = computed(() => {
			if (props.storefront || expandedPackages.value || packages.value.length <= PACKAGE_LIMIT) return packages.value;
			const firstPackages = packages.value.slice(0, PACKAGE_LIMIT);
			const chosen = selected.value;
			return chosen && !firstPackages.some((item) => item.id === chosen.id) ? [...firstPackages.slice(0, -1), chosen] : firstPackages;
		});
		const ready = computed(() => props.packagesState === "ready" && !!selected.value);
		const layoutOnly = computed(() => props.packagesState === "ready" && detail.value !== null && !packages.value.length);
		const availability = computed(() => {
			if (props.packagesState === "error") return copy("packageLoadError");
			if (props.packagesState !== "ready") return copy("loading");
			return packages.value.length ? labels.value.available : copy("unavailable");
		});
		const maskedUid = computed(() => {
			const uid = props.uid.trim();
			if (!uid) return "—";
			return uid.length > 4 ? `••••${uid.slice(-4)}` : "•".repeat(uid.length);
		});
		const currency = computed(() => new Intl.NumberFormat(String(route.params.locale || "th"), {
			style: "currency",
			currency: "THB"
		}));
		const guide = computed(() => localizedGame.value?.guide ?? style.value.guide[sourceLanguage.value]);
		const description = computed(() => props.storefront && detail.value?.description || localizedGame.value?.description || style.value.description[sourceLanguage.value]);
		const logo = computed(() => {
			if (props.approvedLogo) return props.approvedLogo;
			const game = props.game;
			const current = detail.value;
			return resolveGameArt({
				...game,
				id: Number(game.id),
				source: game.source ?? "live",
				assets: current?.assets?.map((asset) => ({
					...asset,
					alt: asset.alt ?? "",
					owner_name: asset.owner_name ?? void 0
				})) ?? game.assets
			}).logo;
		});
		const failedLogo = shallowRef();
		watch(() => logo.value?.url, () => {
			failedLogo.value = void 0;
		});
		const visibleLogo = computed(() => logo.value?.url !== failedLogo.value ? logo.value : void 0);
		const summaryLabel = computed(() => copy(props.storefront && !props.showPreviewLink ? "package" : "orderSummary"));
		const previewLink = computed(() => ({
			path: "/preview/games/details",
			query: { game: String(props.game.id) }
		}));
		const flow = computed(() => copy(layoutOnly.value ? "unavailable" : props.stage === "checkout" ? "runPreviewOrder" : "proceedCheckout"));
		const outcomes = computed(() => [
			{
				id: "success",
				label: copy("sampleSuccess")
			},
			{
				id: "pending",
				label: copy("samplePending")
			},
			{
				id: "failed",
				label: copy("sampleFailed")
			}
		]);
		function usable(url) {
			return Boolean(url && !failedMedia.value.has(url));
		}
		function onAssetError(url) {
			if (url) failedMedia.value = /* @__PURE__ */ new Set([...failedMedia.value, url]);
		}
		function updateUid(event) {
			const input = event.target;
			input.setCustomValidity("");
			emit("update:uid", input.value);
		}
		return (_ctx, _push, _parent, _attrs) => {
			_push(`<article${ssrRenderAttrs(mergeProps({
				class: ["game-preview", { "game-preview--storefront": __props.storefront }],
				"data-game-id": __props.game.id
			}, _attrs))} data-v-aea6f281><header class="game-preview__banner" data-v-aea6f281><div class="game-preview__intro" data-v-aea6f281><div class="game-preview__banner-nav" data-v-aea6f281>`);
			_push(ssrRenderComponent(LocaleLink_default, {
				to: __props.storefront ? "/games" : "/preview/games/catalog",
				class: "game-preview__back"
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(ssrRenderComponent(unref(ChevronLeft), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(` ${ssrInterpolate(unref(copy)("games"))}`);
					} else return [createVNode(unref(ChevronLeft), { "aria-hidden": "true" }), createTextVNode(" " + toDisplayString(unref(copy)("games")), 1)];
				}),
				_: 1
			}, _parent));
			ssrRenderSlot(_ctx.$slots, "banner-actions", {}, null, _push, _parent);
			if (__props.favorite !== void 0) {
				_push(`<button type="button" class="game-preview__favorite"${ssrRenderAttr("aria-pressed", __props.favorite)}${ssrRenderAttr("aria-label", unref(copy)("favorites"))}${ssrRenderAttr("title", unref(copy)("favorites"))} data-v-aea6f281>`);
				_push(ssrRenderComponent(unref(Heart), { "aria-hidden": "true" }, null, _parent));
				_push(`</button>`);
			} else _push(`<!---->`);
			_push(`</div><div class="game-preview__identity" data-v-aea6f281>`);
			_push(ssrRenderComponent(OfficialGameLogo_default, {
				logo: logo.value,
				name: __props.game.name,
				class: "game-preview__mark",
				eager: "",
				decorative: "",
				onUnavailable: ($event) => failedLogo.value = $event
			}, null, _parent));
			_push(`<div data-v-aea6f281><div class="game-preview__meta" data-v-aea6f281><span class="${ssrRenderClass([{ "game-preview__availability--active": __props.packagesState === "ready" && packages.value.length > 0 }, "game-preview__availability"])}" data-v-aea6f281>${ssrInterpolate(availability.value)}</span>`);
			if (detail.value?.category) _push(`<span class="game-preview__category" data-v-aea6f281>${ssrInterpolate(detail.value.category)}</span>`);
			else _push(`<!---->`);
			_push(`</div><h1 data-v-aea6f281>${ssrInterpolate(__props.game.name)}</h1><p${ssrRenderAttr("lang", __props.storefront && detail.value?.description ? void 0 : lang.value)} data-v-aea6f281>${ssrInterpolate(description.value)}</p>`);
			if (!visibleLogo.value) _push(`<span class="game-preview__art-status" data-v-aea6f281>${ssrInterpolate(_ctx.$t(logo.value ? "realContent.imageUnavailable" : "realContent.imagePending"))}</span>`);
			else _push(`<!---->`);
			ssrRenderSlot(_ctx.$slots, "game-metadata", {}, null, _push, _parent);
			if (visibleLogo.value?.owner_name) _push(`<small class="game-preview__credit" data-v-aea6f281>${ssrInterpolate(visibleLogo.value.owner_name)}</small>`);
			else _push(`<!---->`);
			_push(`</div></div></div></header>`);
			ssrRenderVNode(_push, createVNode(resolveDynamicComponent(__props.storefront ? "div" : "form"), {
				class: "game-preview__body",
				onSubmit: ($event) => !__props.storefront && ready.value && emit("proceed")
			}, {
				default: withCtx((_, _push, _parent, _scopeId) => {
					if (_push) {
						_push(`<div class="game-preview__steps" data-v-aea6f281${_scopeId}><section class="game-preview__panel" data-v-aea6f281${_scopeId}><header class="game-preview__section-head" data-v-aea6f281${_scopeId}><span class="game-preview__step" aria-hidden="true" data-v-aea6f281${_scopeId}>1</span><h2 data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("playerInfo"))}</h2></header>`);
						if (__props.storefront) _push(`<div class="game-preview__uid game-preview__uid--example" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid)}</span><p data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("sample"))} <bdi dir="ltr" data-v-aea6f281${_scopeId}>${ssrInterpolate(style.value.example)}</bdi></p></div>`);
						else _push(`<label class="game-preview__uid" for="preview-game-uid" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid)}</span><input id="preview-game-uid"${ssrRenderAttr("value", __props.uid)}${ssrRenderAttr("placeholder", style.value.example)}${ssrIncludeBooleanAttr(layoutOnly.value) ? " disabled" : ""} dir="ltr" autocomplete="off" autocapitalize="off"${ssrRenderAttr("spellcheck", false)} required maxlength="50" pattern="[!-~]{1,50}" aria-describedby="preview-game-uid-note" data-v-aea6f281${_scopeId}></label>`);
						if (!__props.storefront) _push(`<p id="preview-game-uid-note" class="game-preview__hint" data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("uidRule"))}</p>`);
						else _push(`<!---->`);
						_push(`<details class="game-preview__help" data-v-aea6f281${_scopeId}><summary data-v-aea6f281${_scopeId}>`);
						_push(ssrRenderComponent(unref(CircleHelp), { "aria-hidden": "true" }, null, _parent, _scopeId));
						_push(` ${ssrInterpolate(unref(copy)("uidHelp"))}</summary><figure class="game-preview__uid-diagram" data-v-aea6f281${_scopeId}><div class="game-preview__uid-card" aria-hidden="true" data-v-aea6f281${_scopeId}><span class="game-preview__uid-avatar" data-v-aea6f281${_scopeId}>`);
						_push(ssrRenderComponent(unref(UserRound), null, null, _parent, _scopeId));
						_push(`</span><span class="game-preview__uid-lines" data-v-aea6f281${_scopeId}><i data-v-aea6f281${_scopeId}></i><i data-v-aea6f281${_scopeId}></i></span><span class="game-preview__uid-example" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("playerUid"))}</span><bdi data-v-aea6f281${_scopeId}>${ssrInterpolate(style.value.example)}</bdi></span></div><figcaption data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("previewAsset"))}</figcaption></figure><p${ssrRenderAttr("lang", lang.value)} data-v-aea6f281${_scopeId}>${ssrInterpolate(guide.value)}</p>`);
						if (style.value.source) _push(`<a${ssrRenderAttr("href", style.value.source)} target="_blank" rel="noopener noreferrer" data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("gameGuideSource"))}</a>`);
						else _push(`<!---->`);
						_push(`</details></section><fieldset class="game-preview__panel game-preview__packages" data-v-aea6f281${_scopeId}><legend class="game-preview__section-head" data-v-aea6f281${_scopeId}><span class="game-preview__step" aria-hidden="true" data-v-aea6f281${_scopeId}>2</span> ${ssrInterpolate(unref(copy)("choosePackage"))}</legend>`);
						if (__props.packagesState === "loading" || __props.packagesState === "idle") _push(`<p class="game-preview__state" role="status" data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("loadingPackages"))}</p>`);
						else if (__props.packagesState === "error") _push(`<div class="game-preview__state" role="alert" data-v-aea6f281${_scopeId}><p data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("packageLoadError"))}</p><button type="button" class="game-preview__retry" data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("retry"))}</button></div>`);
						else if (layoutOnly.value) {
							_push(`<div class="game-preview__empty-notice" data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(LockKeyhole), { "aria-hidden": "true" }, null, _parent, _scopeId));
							ssrRenderSlot(_ctx.$slots, "no-packages", {}, () => {
								_push(`<p class="game-preview__state" data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("noPackages"))}</p>`);
							}, _push, _parent, _scopeId);
							_push(`</div>`);
						} else {
							_push(`<!--[-->`);
							ssrRenderVNode(_push, createVNode(resolveDynamicComponent(__props.storefront ? "ul" : "div"), {
								id: __props.storefront ? "game-package-list" : "game-preview-packages",
								class: "game-preview__package-grid"
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) {
										_push(`<!--[-->`);
										ssrRenderList(visiblePackages.value, (item) => {
											ssrRenderVNode(_push, createVNode(resolveDynamicComponent(__props.storefront ? "li" : "label"), {
												key: item.id,
												class: ["game-preview__package", {
													"game-preview__package--selected": item.id === __props.packageId,
													"game-preview__package--text": !usable(item.image)
												}],
												id: __props.storefront ? `package-${item.id}` : void 0,
												tabindex: __props.storefront ? -1 : void 0
											}, {
												default: withCtx((_, _push, _parent, _scopeId) => {
													if (_push) {
														if (__props.storefront) _push(`<button type="button" class="game-preview__package-button"${ssrRenderAttr("aria-label", `${item.name} · ${currency.value.format(item.retail / 100)}`)}${ssrRenderAttr("aria-pressed", item.id === __props.packageId)} data-v-aea6f281${_scopeId}></button>`);
														else _push(`<input type="radio" name="preview-game-package"${ssrIncludeBooleanAttr(item.id === __props.packageId) ? " checked" : ""} required data-v-aea6f281${_scopeId}>`);
														if (item.image && usable(item.image)) _push(`<img${ssrRenderAttr("src", item.image)}${ssrRenderAttr("alt", item.image_alt || "")} width="40" height="40" loading="lazy" data-game-art-role="package" data-v-aea6f281${_scopeId}>`);
														else _push(`<!---->`);
														_push(`<strong data-v-aea6f281${_scopeId}>${ssrInterpolate(item.name)}</strong><span class="game-preview__price" data-v-aea6f281${_scopeId}>${ssrInterpolate(currency.value.format(item.retail / 100))}</span>`);
														if (item.image_credit && usable(item.image)) _push(`<small class="game-preview__package-attribution" data-v-aea6f281${_scopeId}>${ssrInterpolate(item.image_credit)}</small>`);
														else _push(`<!---->`);
													} else return [
														__props.storefront ? (openBlock(), createBlock("button", {
															key: 0,
															type: "button",
															class: "game-preview__package-button",
															"aria-label": `${item.name} · ${currency.value.format(item.retail / 100)}`,
															"aria-pressed": item.id === __props.packageId,
															onClick: ($event) => emit("update:packageId", item.id)
														}, null, 8, [
															"aria-label",
															"aria-pressed",
															"onClick"
														])) : (openBlock(), createBlock("input", {
															key: 1,
															type: "radio",
															name: "preview-game-package",
															checked: item.id === __props.packageId,
															required: "",
															onChange: ($event) => emit("update:packageId", item.id)
														}, null, 40, ["checked", "onChange"])),
														item.image && usable(item.image) ? (openBlock(), createBlock("img", {
															key: 2,
															src: item.image,
															alt: item.image_alt || "",
															width: "40",
															height: "40",
															loading: "lazy",
															"data-game-art-role": "package",
															onError: ($event) => onAssetError(item.image)
														}, null, 40, [
															"src",
															"alt",
															"onError"
														])) : createCommentVNode("", true),
														createVNode("strong", null, toDisplayString(item.name), 1),
														createVNode("span", { class: "game-preview__price" }, toDisplayString(currency.value.format(item.retail / 100)), 1),
														item.image_credit && usable(item.image) ? (openBlock(), createBlock("small", {
															key: 3,
															class: "game-preview__package-attribution"
														}, toDisplayString(item.image_credit), 1)) : createCommentVNode("", true)
													];
												}),
												_: 2
											}), _parent, _scopeId);
										});
										_push(`<!--]-->`);
									} else return [(openBlock(true), createBlock(Fragment, null, renderList(visiblePackages.value, (item) => {
										return openBlock(), createBlock(resolveDynamicComponent(__props.storefront ? "li" : "label"), {
											key: item.id,
											class: ["game-preview__package", {
												"game-preview__package--selected": item.id === __props.packageId,
												"game-preview__package--text": !usable(item.image)
											}],
											id: __props.storefront ? `package-${item.id}` : void 0,
											tabindex: __props.storefront ? -1 : void 0
										}, {
											default: withCtx(() => [
												__props.storefront ? (openBlock(), createBlock("button", {
													key: 0,
													type: "button",
													class: "game-preview__package-button",
													"aria-label": `${item.name} · ${currency.value.format(item.retail / 100)}`,
													"aria-pressed": item.id === __props.packageId,
													onClick: ($event) => emit("update:packageId", item.id)
												}, null, 8, [
													"aria-label",
													"aria-pressed",
													"onClick"
												])) : (openBlock(), createBlock("input", {
													key: 1,
													type: "radio",
													name: "preview-game-package",
													checked: item.id === __props.packageId,
													required: "",
													onChange: ($event) => emit("update:packageId", item.id)
												}, null, 40, ["checked", "onChange"])),
												item.image && usable(item.image) ? (openBlock(), createBlock("img", {
													key: 2,
													src: item.image,
													alt: item.image_alt || "",
													width: "40",
													height: "40",
													loading: "lazy",
													"data-game-art-role": "package",
													onError: ($event) => onAssetError(item.image)
												}, null, 40, [
													"src",
													"alt",
													"onError"
												])) : createCommentVNode("", true),
												createVNode("strong", null, toDisplayString(item.name), 1),
												createVNode("span", { class: "game-preview__price" }, toDisplayString(currency.value.format(item.retail / 100)), 1),
												item.image_credit && usable(item.image) ? (openBlock(), createBlock("small", {
													key: 3,
													class: "game-preview__package-attribution"
												}, toDisplayString(item.image_credit), 1)) : createCommentVNode("", true)
											]),
											_: 2
										}, 1032, [
											"id",
											"tabindex",
											"class"
										]);
									}), 128))];
								}),
								_: 1
							}), _parent, _scopeId);
							if (!__props.storefront && packages.value.length > PACKAGE_LIMIT) {
								_push(`<button type="button" class="game-preview__package-toggle"${ssrRenderAttr("aria-expanded", expandedPackages.value)} aria-controls="game-preview-packages" data-v-aea6f281${_scopeId}>${ssrInterpolate(expandedPackages.value ? labels.value.showFewer : unref(copy)("viewAll"))} `);
								_push(ssrRenderComponent(unref(ChevronDown), { "aria-hidden": "true" }, null, _parent, _scopeId));
								_push(`</button>`);
							} else _push(`<!---->`);
							_push(`<!--]-->`);
						}
						_push(`</fieldset><fieldset class="game-preview__panel"${ssrIncludeBooleanAttr(layoutOnly.value) ? " disabled" : ""} data-v-aea6f281${_scopeId}><legend class="game-preview__section-head" data-v-aea6f281${_scopeId}><span class="game-preview__step" aria-hidden="true" data-v-aea6f281${_scopeId}>3</span> ${ssrInterpolate(unref(copy)("payment"))}</legend>`);
						if (__props.storefront) {
							_push(`<div class="game-preview__payment-grid game-preview__payment-grid--example" data-v-aea6f281${_scopeId}><div class="game-preview__payment" data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(Wallet), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("testWallet"))}</span></div><div class="game-preview__payment" data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(QrCode), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("qrPreview"))}</span></div></div>`);
						} else {
							_push(`<div class="game-preview__payment-grid" data-v-aea6f281${_scopeId}><label class="${ssrRenderClass([{ "game-preview__payment--selected": __props.payment === "test-wallet" }, "game-preview__payment"])}" data-v-aea6f281${_scopeId}><input type="radio" name="preview-game-payment"${ssrIncludeBooleanAttr(__props.payment === "test-wallet") ? " checked" : ""} data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(Wallet), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("testWallet"))}</span></label><label class="${ssrRenderClass([{ "game-preview__payment--selected": __props.payment === "test-qr" }, "game-preview__payment"])}" data-v-aea6f281${_scopeId}><input type="radio" name="preview-game-payment"${ssrIncludeBooleanAttr(__props.payment === "test-qr") ? " checked" : ""} data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(QrCode), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`<span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("qrPreview"))}</span></label></div>`);
						}
						if (__props.stage === "checkout" && !layoutOnly.value) {
							_push(`<label class="game-preview__outcome" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("resultPreview"))}</span><select${ssrRenderAttr("value", __props.outcome || "success")} data-v-aea6f281${_scopeId}><!--[-->`);
							ssrRenderList(outcomes.value, (item) => {
								_push(`<option${ssrRenderAttr("value", item.id)} data-v-aea6f281${_scopeId}>${ssrInterpolate(item.label)}</option>`);
							});
							_push(`<!--]--></select></label>`);
						} else _push(`<!---->`);
						_push(`</fieldset></div><aside class="game-preview__summary"${ssrRenderAttr("aria-label", summaryLabel.value)} data-v-aea6f281${_scopeId}><section class="game-preview__panel game-preview__review" data-v-aea6f281${_scopeId}><h2 data-v-aea6f281${_scopeId}>${ssrInterpolate(summaryLabel.value)}</h2><p class="game-preview__review-title" data-v-aea6f281${_scopeId}>${ssrInterpolate(__props.game.name)}</p>`);
						if (!layoutOnly.value) {
							_push(`<dl data-v-aea6f281${_scopeId}>`);
							if (__props.uid) _push(`<div data-v-aea6f281${_scopeId}><dt data-v-aea6f281${_scopeId}>${ssrInterpolate(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid)}</dt><dd data-v-aea6f281${_scopeId}><bdi dir="ltr" data-v-aea6f281${_scopeId}>${ssrInterpolate(maskedUid.value)}</bdi></dd></div>`);
							else _push(`<!---->`);
							_push(`<div data-v-aea6f281${_scopeId}><dt data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("package"))}</dt><dd data-v-aea6f281${_scopeId}>${ssrInterpolate(selected.value?.name || "—")}</dd></div><div data-v-aea6f281${_scopeId}><dt data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("catalogPrice"))}</dt><dd data-v-aea6f281${_scopeId}>${ssrInterpolate(selected.value ? currency.value.format(selected.value.retail / 100) : "—")}</dd></div>`);
							if (!__props.storefront) _push(`<div data-v-aea6f281${_scopeId}><dt data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("payment"))}</dt><dd data-v-aea6f281${_scopeId}>${ssrInterpolate(__props.payment === "test-qr" ? unref(copy)("qrPreview") : unref(copy)("testWallet"))}</dd></div>`);
							else _push(`<!---->`);
							_push(`</dl>`);
						} else _push(`<!---->`);
						if (!layoutOnly.value) _push(`<div class="game-preview__total" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("total"))}</span><strong data-v-aea6f281${_scopeId}>${ssrInterpolate(selected.value ? currency.value.format(selected.value.retail / 100) : "—")}</strong></div>`);
						else _push(`<!---->`);
						if (__props.showPreviewLink) _push(ssrRenderComponent(LocaleLink_default, {
							to: previewLink.value,
							class: "game-preview__cta"
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(`${ssrInterpolate(unref(copy)("preview"))} `);
									_push(ssrRenderComponent(unref(ArrowRight), { "aria-hidden": "true" }, null, _parent, _scopeId));
								} else return [createTextVNode(toDisplayString(unref(copy)("preview")) + " ", 1), createVNode(unref(ArrowRight), { "aria-hidden": "true" })];
							}),
							_: 1
						}, _parent, _scopeId));
						else if (!__props.storefront) {
							_push(`<button type="submit"${ssrIncludeBooleanAttr(!ready.value) ? " disabled" : ""} class="game-preview__cta" data-v-aea6f281${_scopeId}>${ssrInterpolate(flow.value)} `);
							_push(ssrRenderComponent(unref(ArrowRight), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(`</button>`);
						} else _push(`<!---->`);
						if (!__props.storefront || __props.showPreviewLink) {
							_push(`<p class="game-preview__safety" data-v-aea6f281${_scopeId}>`);
							_push(ssrRenderComponent(unref(ShieldCheck), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(unref(copy)("previewDisclaimer"))}</p>`);
						} else _push(`<!---->`);
						ssrRenderSlot(_ctx.$slots, "summary-actions", {}, null, _push, _parent, _scopeId);
						_push(`</section>`);
						if (!__props.storefront) _push(`<section class="game-preview__panel game-preview__promotion" data-v-aea6f281${_scopeId}><div data-v-aea6f281${_scopeId}><h2 data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("previewPromotion"))}</h2><p data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("promotionPreviewNote"))}</p></div></section>`);
						else _push(`<!---->`);
						_push(`</aside>`);
						if (!__props.storefront || __props.showPreviewLink) {
							_push(`<div class="game-preview__mobile-review" data-v-aea6f281${_scopeId}>`);
							if (!layoutOnly.value) _push(`<div class="game-preview__mobile-total" data-v-aea6f281${_scopeId}><span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("total"))}</span><strong data-v-aea6f281${_scopeId}>${ssrInterpolate(selected.value ? currency.value.format(selected.value.retail / 100) : "—")}</strong></div>`);
							else _push(`<!---->`);
							if (__props.showPreviewLink) _push(ssrRenderComponent(LocaleLink_default, {
								to: previewLink.value,
								class: "game-preview__cta"
							}, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`${ssrInterpolate(unref(copy)("preview"))}`);
									else return [createTextVNode(toDisplayString(unref(copy)("preview")), 1)];
								}),
								_: 1
							}, _parent, _scopeId));
							else _push(`<button type="submit"${ssrIncludeBooleanAttr(!ready.value) ? " disabled" : ""} class="game-preview__cta" data-v-aea6f281${_scopeId}>${ssrInterpolate(flow.value)}</button>`);
							_push(`</div>`);
						} else _push(`<!---->`);
					} else return [
						createVNode("div", { class: "game-preview__steps" }, [
							createVNode("section", { class: "game-preview__panel" }, [
								createVNode("header", { class: "game-preview__section-head" }, [createVNode("span", {
									class: "game-preview__step",
									"aria-hidden": "true"
								}, "1"), createVNode("h2", null, toDisplayString(unref(copy)("playerInfo")), 1)]),
								__props.storefront ? (openBlock(), createBlock("div", {
									key: 0,
									class: "game-preview__uid game-preview__uid--example"
								}, [createVNode("span", null, toDisplayString(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid), 1), createVNode("p", null, [createTextVNode(toDisplayString(unref(copy)("sample")) + " ", 1), createVNode("bdi", { dir: "ltr" }, toDisplayString(style.value.example), 1)])])) : (openBlock(), createBlock("label", {
									key: 1,
									class: "game-preview__uid",
									for: "preview-game-uid"
								}, [createVNode("span", null, toDisplayString(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid), 1), createVNode("input", {
									id: "preview-game-uid",
									ref_key: "uidInput",
									ref: uidInput,
									value: __props.uid,
									placeholder: style.value.example,
									disabled: layoutOnly.value,
									dir: "ltr",
									autocomplete: "off",
									autocapitalize: "off",
									spellcheck: false,
									required: "",
									maxlength: "50",
									pattern: "[!-~]{1,50}",
									"aria-describedby": "preview-game-uid-note",
									onInput: updateUid,
									onInvalid: ($event) => uidInput.value?.setCustomValidity(unref(copy)("uidRule"))
								}, null, 40, [
									"value",
									"placeholder",
									"disabled",
									"onInvalid"
								])])),
								!__props.storefront ? (openBlock(), createBlock("p", {
									key: 2,
									id: "preview-game-uid-note",
									class: "game-preview__hint"
								}, toDisplayString(unref(copy)("uidRule")), 1)) : createCommentVNode("", true),
								createVNode("details", { class: "game-preview__help" }, [
									createVNode("summary", null, [createVNode(unref(CircleHelp), { "aria-hidden": "true" }), createTextVNode(" " + toDisplayString(unref(copy)("uidHelp")), 1)]),
									createVNode("figure", { class: "game-preview__uid-diagram" }, [createVNode("div", {
										class: "game-preview__uid-card",
										"aria-hidden": "true"
									}, [
										createVNode("span", { class: "game-preview__uid-avatar" }, [createVNode(unref(UserRound))]),
										createVNode("span", { class: "game-preview__uid-lines" }, [createVNode("i"), createVNode("i")]),
										createVNode("span", { class: "game-preview__uid-example" }, [createVNode("span", null, toDisplayString(unref(copy)("playerUid")), 1), createVNode("bdi", null, toDisplayString(style.value.example), 1)])
									]), createVNode("figcaption", null, toDisplayString(unref(copy)("previewAsset")), 1)]),
									createVNode("p", { lang: lang.value }, toDisplayString(guide.value), 9, ["lang"]),
									style.value.source ? (openBlock(), createBlock("a", {
										key: 0,
										href: style.value.source,
										target: "_blank",
										rel: "noopener noreferrer"
									}, toDisplayString(unref(copy)("gameGuideSource")), 9, ["href"])) : createCommentVNode("", true)
								])
							]),
							createVNode("fieldset", { class: "game-preview__panel game-preview__packages" }, [createVNode("legend", { class: "game-preview__section-head" }, [createVNode("span", {
								class: "game-preview__step",
								"aria-hidden": "true"
							}, "2"), createTextVNode(" " + toDisplayString(unref(copy)("choosePackage")), 1)]), __props.packagesState === "loading" || __props.packagesState === "idle" ? (openBlock(), createBlock("p", {
								key: 0,
								class: "game-preview__state",
								role: "status"
							}, toDisplayString(unref(copy)("loadingPackages")), 1)) : __props.packagesState === "error" ? (openBlock(), createBlock("div", {
								key: 1,
								class: "game-preview__state",
								role: "alert"
							}, [createVNode("p", null, toDisplayString(unref(copy)("packageLoadError")), 1), createVNode("button", {
								type: "button",
								class: "game-preview__retry",
								onClick: ($event) => emit("retry")
							}, toDisplayString(unref(copy)("retry")), 9, ["onClick"])])) : layoutOnly.value ? (openBlock(), createBlock("div", {
								key: 2,
								class: "game-preview__empty-notice"
							}, [createVNode(unref(LockKeyhole), { "aria-hidden": "true" }), renderSlot(_ctx.$slots, "no-packages", {}, () => [createVNode("p", { class: "game-preview__state" }, toDisplayString(unref(copy)("noPackages")), 1)], true)])) : (openBlock(), createBlock(Fragment, { key: 3 }, [(openBlock(), createBlock(resolveDynamicComponent(__props.storefront ? "ul" : "div"), {
								id: __props.storefront ? "game-package-list" : "game-preview-packages",
								class: "game-preview__package-grid"
							}, {
								default: withCtx(() => [(openBlock(true), createBlock(Fragment, null, renderList(visiblePackages.value, (item) => {
									return openBlock(), createBlock(resolveDynamicComponent(__props.storefront ? "li" : "label"), {
										key: item.id,
										class: ["game-preview__package", {
											"game-preview__package--selected": item.id === __props.packageId,
											"game-preview__package--text": !usable(item.image)
										}],
										id: __props.storefront ? `package-${item.id}` : void 0,
										tabindex: __props.storefront ? -1 : void 0
									}, {
										default: withCtx(() => [
											__props.storefront ? (openBlock(), createBlock("button", {
												key: 0,
												type: "button",
												class: "game-preview__package-button",
												"aria-label": `${item.name} · ${currency.value.format(item.retail / 100)}`,
												"aria-pressed": item.id === __props.packageId,
												onClick: ($event) => emit("update:packageId", item.id)
											}, null, 8, [
												"aria-label",
												"aria-pressed",
												"onClick"
											])) : (openBlock(), createBlock("input", {
												key: 1,
												type: "radio",
												name: "preview-game-package",
												checked: item.id === __props.packageId,
												required: "",
												onChange: ($event) => emit("update:packageId", item.id)
											}, null, 40, ["checked", "onChange"])),
											item.image && usable(item.image) ? (openBlock(), createBlock("img", {
												key: 2,
												src: item.image,
												alt: item.image_alt || "",
												width: "40",
												height: "40",
												loading: "lazy",
												"data-game-art-role": "package",
												onError: ($event) => onAssetError(item.image)
											}, null, 40, [
												"src",
												"alt",
												"onError"
											])) : createCommentVNode("", true),
											createVNode("strong", null, toDisplayString(item.name), 1),
											createVNode("span", { class: "game-preview__price" }, toDisplayString(currency.value.format(item.retail / 100)), 1),
											item.image_credit && usable(item.image) ? (openBlock(), createBlock("small", {
												key: 3,
												class: "game-preview__package-attribution"
											}, toDisplayString(item.image_credit), 1)) : createCommentVNode("", true)
										]),
										_: 2
									}, 1032, [
										"id",
										"tabindex",
										"class"
									]);
								}), 128))]),
								_: 1
							}, 8, ["id"])), !__props.storefront && packages.value.length > PACKAGE_LIMIT ? (openBlock(), createBlock("button", {
								key: 0,
								type: "button",
								class: "game-preview__package-toggle",
								"aria-expanded": expandedPackages.value,
								"aria-controls": "game-preview-packages",
								onClick: ($event) => expandedPackages.value = !expandedPackages.value
							}, [createTextVNode(toDisplayString(expandedPackages.value ? labels.value.showFewer : unref(copy)("viewAll")) + " ", 1), createVNode(unref(ChevronDown), { "aria-hidden": "true" })], 8, ["aria-expanded", "onClick"])) : createCommentVNode("", true)], 64))]),
							createVNode("fieldset", {
								class: "game-preview__panel",
								disabled: layoutOnly.value
							}, [
								createVNode("legend", { class: "game-preview__section-head" }, [createVNode("span", {
									class: "game-preview__step",
									"aria-hidden": "true"
								}, "3"), createTextVNode(" " + toDisplayString(unref(copy)("payment")), 1)]),
								__props.storefront ? (openBlock(), createBlock("div", {
									key: 0,
									class: "game-preview__payment-grid game-preview__payment-grid--example"
								}, [createVNode("div", { class: "game-preview__payment" }, [createVNode(unref(Wallet), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("testWallet")), 1)]), createVNode("div", { class: "game-preview__payment" }, [createVNode(unref(QrCode), { "aria-hidden": "true" }), createVNode("span", null, toDisplayString(unref(copy)("qrPreview")), 1)])])) : (openBlock(), createBlock("div", {
									key: 1,
									class: "game-preview__payment-grid"
								}, [createVNode("label", { class: ["game-preview__payment", { "game-preview__payment--selected": __props.payment === "test-wallet" }] }, [
									createVNode("input", {
										type: "radio",
										name: "preview-game-payment",
										checked: __props.payment === "test-wallet",
										onChange: ($event) => emit("update:payment", "test-wallet")
									}, null, 40, ["checked", "onChange"]),
									createVNode(unref(Wallet), { "aria-hidden": "true" }),
									createVNode("span", null, toDisplayString(unref(copy)("testWallet")), 1)
								], 2), createVNode("label", { class: ["game-preview__payment", { "game-preview__payment--selected": __props.payment === "test-qr" }] }, [
									createVNode("input", {
										type: "radio",
										name: "preview-game-payment",
										checked: __props.payment === "test-qr",
										onChange: ($event) => emit("update:payment", "test-qr")
									}, null, 40, ["checked", "onChange"]),
									createVNode(unref(QrCode), { "aria-hidden": "true" }),
									createVNode("span", null, toDisplayString(unref(copy)("qrPreview")), 1)
								], 2)])),
								__props.stage === "checkout" && !layoutOnly.value ? (openBlock(), createBlock("label", {
									key: 2,
									class: "game-preview__outcome"
								}, [createVNode("span", null, toDisplayString(unref(copy)("resultPreview")), 1), createVNode("select", {
									value: __props.outcome || "success",
									onChange: ($event) => emit("update:outcome", $event.target.value)
								}, [(openBlock(true), createBlock(Fragment, null, renderList(outcomes.value, (item) => {
									return openBlock(), createBlock("option", {
										key: item.id,
										value: item.id
									}, toDisplayString(item.label), 9, ["value"]);
								}), 128))], 40, ["value", "onChange"])])) : createCommentVNode("", true)
							], 8, ["disabled"])
						]),
						createVNode("aside", {
							class: "game-preview__summary",
							"aria-label": summaryLabel.value
						}, [createVNode("section", { class: "game-preview__panel game-preview__review" }, [
							createVNode("h2", null, toDisplayString(summaryLabel.value), 1),
							createVNode("p", { class: "game-preview__review-title" }, toDisplayString(__props.game.name), 1),
							!layoutOnly.value ? (openBlock(), createBlock("dl", { key: 0 }, [
								__props.uid ? (openBlock(), createBlock("div", { key: 0 }, [createVNode("dt", null, toDisplayString(style.value.uid === "UID" ? unref(copy)("playerUid") : style.value.uid), 1), createVNode("dd", null, [createVNode("bdi", { dir: "ltr" }, toDisplayString(maskedUid.value), 1)])])) : createCommentVNode("", true),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(unref(copy)("package")), 1), createVNode("dd", null, toDisplayString(selected.value?.name || "—"), 1)]),
								createVNode("div", null, [createVNode("dt", null, toDisplayString(unref(copy)("catalogPrice")), 1), createVNode("dd", null, toDisplayString(selected.value ? currency.value.format(selected.value.retail / 100) : "—"), 1)]),
								!__props.storefront ? (openBlock(), createBlock("div", { key: 1 }, [createVNode("dt", null, toDisplayString(unref(copy)("payment")), 1), createVNode("dd", null, toDisplayString(__props.payment === "test-qr" ? unref(copy)("qrPreview") : unref(copy)("testWallet")), 1)])) : createCommentVNode("", true)
							])) : createCommentVNode("", true),
							!layoutOnly.value ? (openBlock(), createBlock("div", {
								key: 1,
								class: "game-preview__total"
							}, [createVNode("span", null, toDisplayString(unref(copy)("total")), 1), createVNode("strong", null, toDisplayString(selected.value ? currency.value.format(selected.value.retail / 100) : "—"), 1)])) : createCommentVNode("", true),
							__props.showPreviewLink ? (openBlock(), createBlock(LocaleLink_default, {
								key: 2,
								to: previewLink.value,
								class: "game-preview__cta"
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(unref(copy)("preview")) + " ", 1), createVNode(unref(ArrowRight), { "aria-hidden": "true" })]),
								_: 1
							}, 8, ["to"])) : !__props.storefront ? (openBlock(), createBlock("button", {
								key: 3,
								type: "submit",
								disabled: !ready.value,
								class: "game-preview__cta"
							}, [createTextVNode(toDisplayString(flow.value) + " ", 1), createVNode(unref(ArrowRight), { "aria-hidden": "true" })], 8, ["disabled"])) : createCommentVNode("", true),
							!__props.storefront || __props.showPreviewLink ? (openBlock(), createBlock("p", {
								key: 4,
								class: "game-preview__safety"
							}, [createVNode(unref(ShieldCheck), { "aria-hidden": "true" }), createTextVNode(" " + toDisplayString(unref(copy)("previewDisclaimer")), 1)])) : createCommentVNode("", true),
							renderSlot(_ctx.$slots, "summary-actions", {}, void 0, true)
						]), !__props.storefront ? (openBlock(), createBlock("section", {
							key: 0,
							class: "game-preview__panel game-preview__promotion"
						}, [createVNode("div", null, [createVNode("h2", null, toDisplayString(unref(copy)("previewPromotion")), 1), createVNode("p", null, toDisplayString(unref(copy)("promotionPreviewNote")), 1)])])) : createCommentVNode("", true)], 8, ["aria-label"]),
						!__props.storefront || __props.showPreviewLink ? (openBlock(), createBlock("div", {
							key: 0,
							class: "game-preview__mobile-review"
						}, [!layoutOnly.value ? (openBlock(), createBlock("div", {
							key: 0,
							class: "game-preview__mobile-total"
						}, [createVNode("span", null, toDisplayString(unref(copy)("total")), 1), createVNode("strong", null, toDisplayString(selected.value ? currency.value.format(selected.value.retail / 100) : "—"), 1)])) : createCommentVNode("", true), __props.showPreviewLink ? (openBlock(), createBlock(LocaleLink_default, {
							key: 1,
							to: previewLink.value,
							class: "game-preview__cta"
						}, {
							default: withCtx(() => [createTextVNode(toDisplayString(unref(copy)("preview")), 1)]),
							_: 1
						}, 8, ["to"])) : (openBlock(), createBlock("button", {
							key: 2,
							type: "submit",
							disabled: !ready.value,
							class: "game-preview__cta"
						}, toDisplayString(flow.value), 9, ["disabled"]))])) : createCommentVNode("", true)
					];
				}),
				_: 3
			}), _parent);
			_push(`<section class="game-preview__panel game-preview__faq" data-v-aea6f281><h2 data-v-aea6f281>${ssrInterpolate(unref(copy)("faq"))}</h2><details class="game-preview__help" data-v-aea6f281><summary data-v-aea6f281>${ssrInterpolate(unref(copy)("uidHelp"))} · ${ssrInterpolate(__props.game.name)}</summary><p${ssrRenderAttr("lang", lang.value)} data-v-aea6f281>${ssrInterpolate(guide.value)}</p></details><details class="game-preview__help" data-v-aea6f281><summary data-v-aea6f281>${ssrInterpolate(unref(copy)("paymentFaq"))}</summary><p data-v-aea6f281>${ssrInterpolate(__props.storefront && !__props.showPreviewLink ? unref(copy)("testWallet") : unref(copy)("previewDisclaimer"))}</p></details></section>`);
			if (related.value.length || !__props.storefront) {
				_push(`<section class="game-preview__related" data-v-aea6f281><header class="game-preview__related-head" data-v-aea6f281>`);
				if (related.value.length) _push(`<h2 data-v-aea6f281>${ssrInterpolate(unref(copy)("relatedGames"))}</h2>`);
				else _push(`<!---->`);
				if (!__props.storefront) _push(ssrRenderComponent(LocaleLink_default, {
					to: {
						path: "/preview",
						hash: "#preview-reviews",
						query: { reviewGame: String(__props.game.id) }
					},
					class: "game-preview__review-link"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(ssrRenderComponent(unref(MessageSquare), { "aria-hidden": "true" }, null, _parent, _scopeId));
							_push(` ${ssrInterpolate(labels.value.reviews)} <span data-v-aea6f281${_scopeId}>${ssrInterpolate(unref(copy)("sample"))}</span>`);
						} else return [
							createVNode(unref(MessageSquare), { "aria-hidden": "true" }),
							createTextVNode(" " + toDisplayString(labels.value.reviews) + " ", 1),
							createVNode("span", null, toDisplayString(unref(copy)("sample")), 1)
						];
					}),
					_: 1
				}, _parent));
				else _push(`<!---->`);
				_push(`</header>`);
				if (related.value.length) {
					_push(`<div class="game-preview__related-grid" data-v-aea6f281><!--[-->`);
					ssrRenderList(related.value, ({ game: relatedGame, logo: relatedLogo }) => {
						_push(ssrRenderComponent(LocaleLink_default, {
							key: relatedGame.id,
							to: __props.storefront ? `/games/${relatedGame.id}` : {
								path: "/preview/games/details",
								query: { game: String(relatedGame.id) }
							},
							class: "game-preview__related-tile",
							"data-game-id": relatedGame.id
						}, {
							default: withCtx((_, _push, _parent, _scopeId) => {
								if (_push) {
									_push(ssrRenderComponent(OfficialGameLogo_default, {
										logo: relatedLogo,
										name: relatedGame.name,
										class: "game-preview__related-logo",
										decorative: ""
									}, null, _parent, _scopeId));
									_push(`<span data-v-aea6f281${_scopeId}>${ssrInterpolate(relatedGame.name)}</span>`);
									_push(ssrRenderComponent(unref(ArrowRight), { "aria-hidden": "true" }, null, _parent, _scopeId));
								} else return [
									createVNode(OfficialGameLogo_default, {
										logo: relatedLogo,
										name: relatedGame.name,
										class: "game-preview__related-logo",
										decorative: ""
									}, null, 8, ["logo", "name"]),
									createVNode("span", null, toDisplayString(relatedGame.name), 1),
									createVNode(unref(ArrowRight), { "aria-hidden": "true" })
								];
							}),
							_: 2
						}, _parent));
					});
					_push(`<!--]--></div>`);
				} else _push(`<!---->`);
				_push(`</section>`);
			} else _push(`<!---->`);
			ssrRenderSlot(_ctx.$slots, "default", {}, null, _push, _parent);
			_push(`</article>`);
		};
	}
});
// src/preview/PreviewGameDetail.vue
var _sfc_setup = PreviewGameDetail_vue_vue_type_script_setup_true_lang_default.setup;
PreviewGameDetail_vue_vue_type_script_setup_true_lang_default.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("src/preview/PreviewGameDetail.vue");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var PreviewGameDetail_default = /*#__PURE__*/ _plugin_vue_export_helper_default(PreviewGameDetail_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-aea6f281"]]);
export { PreviewGameDetail_default as t };
