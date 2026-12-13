// src/locales/ja/notifications.json
var bell = "通知、未読 {count} 件";
var unread = "未読{count}件";
var empty = "通知はまだありません";
var refresh = "更新";
var more = "以前の通知を表示";
var saved = "設定を保存しました";
var required = "注文・支払い・お届け・アカウントのセキュリティ通知は常にアプリ内に表示されます。サポートからの返信を含む任意のカテゴリは下で設定できます。";
var follow = "このゲームをフォロー";
var unfollow = "このゲームのフォローを解除";
var preferences = {
	"game_updates": "フォロー中のゲームの新しいスキンやイベント",
	"restock": "フォロー中の商品の再入荷",
	"new_products": "フォロー中のゲームの新商品",
	"price_changes": "フォロー中の商品の価格変更",
	"promotions": "キャンペーン",
	"game_reminders": "ゲームイベントの開催前やスキンのリリース前のリマインダー",
	"support": "サポートからの返信",
	"security": "アカウントのセキュリティ"
};
var admin = {
	"title": "アプリ内通知の配信",
	"status": "ステータス",
	"queued": "配信待ち",
	"retrying": "再試行予定",
	"delivered": "配信済み",
	"skipped": "配信対象者なし",
	"failed": "失敗",
	"deliveredCount": "配信先の人数",
	"failures": "今回の処理での失敗回数",
	"created": "イベントの発生日時",
	"actions": "操作",
	"writeError": "アプリ内通知を保存できませんでした",
	"retry": "アプリ内通知の配信を再試行",
	"requeued": "配信キューに戻しました"
};
var securityAlwaysOn = "常にオン・アプリ内のみ";
var notifications_default = {
	bell,
	unread,
	empty,
	refresh,
	more,
	saved,
	required,
	follow,
	unfollow,
	preferences,
	admin,
	securityAlwaysOn
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, securityAlwaysOn, unfollow, unread };
