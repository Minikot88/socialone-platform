// src/locales/vi/notifications.json
var bell = "Thông báo, {count} chưa đọc";
var unread = "{count} chưa đọc";
var empty = "Chưa có thông báo";
var refresh = "Làm mới";
var more = "Xem thông báo cũ hơn";
var saved = "Đã lưu tùy chọn";
var required = "Bạn sẽ luôn nhận được thông báo về đơn hàng, giao dịch tài chính, giao hàng, phản hồi từ bộ phận hỗ trợ và bảo mật.";
var follow = "Theo dõi trò chơi này";
var unfollow = "Bỏ theo dõi trò chơi này";
var preferences = {
	"game_updates": "Skin mới và sự kiện của các trò chơi đang theo dõi",
	"restock": "Sản phẩm đang theo dõi có hàng trở lại",
	"new_products": "Sản phẩm mới của các trò chơi đang theo dõi",
	"price_changes": "Thay đổi giá của các sản phẩm đang theo dõi",
	"promotions": "Khuyến mãi",
	"game_reminders": "Nhắc trước khi sự kiện trò chơi bắt đầu hoặc skin ra mắt"
};
var admin = {
	"title": "Gửi thông báo trong ứng dụng",
	"status": "Trạng thái",
	"queued": "Đang chờ gửi",
	"retrying": "Đã lên lịch thử lại",
	"delivered": "Đã gửi",
	"skipped": "Không có người nhận đủ điều kiện",
	"failed": "Thất bại",
	"deliveredCount": "Số người nhận",
	"failures": "Số lần thất bại trong đợt này",
	"created": "Thời điểm xảy ra sự kiện",
	"actions": "Thao tác",
	"writeError": "Không lưu được thông báo trong ứng dụng",
	"retry": "Thử gửi lại thông báo trong ứng dụng",
	"requeued": "Đã đưa trở lại hàng đợi gửi"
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
