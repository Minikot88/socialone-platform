// src/locales/en/notifications.json
var bell = "Notifications, {count} unread";
var unread = "{count} unread";
var empty = "No notifications yet";
var refresh = "Refresh";
var more = "Show older notifications";
var saved = "Preferences saved";
var required = "Order, payment, delivery, and account security notifications always arrive in the app. Configure optional categories, including support replies, below.";
var follow = "Follow this game";
var unfollow = "Unfollow this game";
var preferences = {
	"game_updates": "New skins and events for followed games",
	"restock": "Followed products back in stock",
	"new_products": "New products for followed games",
	"price_changes": "Price changes for followed products",
	"promotions": "Promotions",
	"game_reminders": "Reminders before game events and skin releases",
	"support": "Support replies",
	"security": "Account security"
};
var admin = {
	"title": "In-app notification delivery",
	"status": "Status",
	"queued": "Queued",
	"retrying": "Retry scheduled",
	"delivered": "Delivered",
	"skipped": "No eligible recipients",
	"failed": "Failed",
	"deliveredCount": "Recipients",
	"failures": "Failures this cycle",
	"created": "Event time",
	"actions": "Actions",
	"writeError": "In-app write failed",
	"retry": "Retry in-app delivery",
	"requeued": "Delivery queued again"
};
var securityAlwaysOn = "Always on · in-app only";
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
