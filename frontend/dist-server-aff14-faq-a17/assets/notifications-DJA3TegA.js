// src/locales/zh-hans/notifications.json
var bell = "通知，未读 {count} 条";
var unread = "{count} 条未读";
var empty = "暂无通知";
var refresh = "刷新";
var more = "查看更早的通知";
var saved = "通知偏好已保存";
var required = "你将始终收到订单、财务、交付、客服回复和安全通知。";
var follow = "关注此游戏";
var unfollow = "取消关注此游戏";
var preferences = {
	"game_updates": "所关注游戏的新皮肤和活动",
	"restock": "所关注商品补货",
	"new_products": "所关注游戏的新商品",
	"price_changes": "所关注商品的价格变化",
	"promotions": "促销活动",
	"game_reminders": "游戏活动开始前及皮肤发布前的提醒"
};
var admin = {
	"title": "应用内通知发送",
	"status": "状态",
	"queued": "等待发送",
	"retrying": "已安排重试",
	"delivered": "已发送",
	"skipped": "没有符合条件的接收者",
	"failed": "失败",
	"deliveredCount": "接收人数",
	"failures": "本轮失败次数",
	"created": "事件发生时间",
	"actions": "操作",
	"writeError": "保存应用内通知失败",
	"retry": "重试发送应用内通知",
	"requeued": "已重新加入发送队列"
};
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
	admin
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, unfollow, unread };
