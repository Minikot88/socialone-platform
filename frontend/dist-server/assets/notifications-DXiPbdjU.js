// src/locales/zh-hant/notifications.json
var bell = "通知，未讀 {count} 則";
var unread = "{count} 則未讀";
var empty = "目前沒有通知";
var refresh = "重新整理";
var more = "查看較早的通知";
var saved = "已儲存通知偏好設定";
var required = "訂單、付款、交付和帳戶安全通知一律會在應用程式內提供。你可以在下方設定選用類別，包括客服回覆。";
var follow = "追蹤此遊戲";
var unfollow = "取消追蹤此遊戲";
var preferences = {
	"game_updates": "追蹤中遊戲的新造型與活動",
	"restock": "追蹤中的商品補貨",
	"new_products": "追蹤中遊戲的新商品",
	"price_changes": "追蹤中商品的價格變動",
	"promotions": "促銷活動",
	"game_reminders": "遊戲活動開始前與造型推出前的提醒",
	"support": "客服回覆",
	"security": "帳戶安全"
};
var admin = {
	"title": "應用程式內通知傳送",
	"status": "狀態",
	"queued": "等待傳送",
	"retrying": "已排程重試",
	"delivered": "已傳送",
	"skipped": "沒有符合條件的收件人",
	"failed": "失敗",
	"deliveredCount": "收件人數",
	"failures": "本輪失敗次數",
	"created": "事件發生時間",
	"actions": "操作",
	"writeError": "無法儲存應用程式內通知",
	"retry": "重試傳送應用程式內通知",
	"requeued": "已重新加入傳送佇列"
};
var securityAlwaysOn = "一律開啟 · 僅限應用程式內";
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
