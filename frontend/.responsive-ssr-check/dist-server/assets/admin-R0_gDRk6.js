// src/locales/vi/admin.json
var stockTitle = "Kiểm tra và thu hồi kho hàng";
var stockHelp = "Chỉ hiển thị mã tham chiếu; mã sản phẩm được giữ kín. Chỉ có thể thu hồi hàng chưa giao và chưa được giữ chỗ.";
var stockReason = "Lý do điều chỉnh kho";
var withdrawalAudit = "Lý do thu hồi";
var withdrawalActor = "Quản trị viên";
var withdrawn = "Đã thu hồi";
var delivered = "Đã giao";
var reserved = "Đã giữ chỗ";
var available = "Có thể giao";
var withdraw = "Thu hồi kho hàng";
var admin_default = {
	stockTitle,
	stockHelp,
	stockReason,
	withdrawalAudit,
	withdrawalActor,
	withdrawn,
	delivered,
	reserved,
	available,
	withdraw
};
export { available, admin_default as default, delivered, reserved, stockHelp, stockReason, stockTitle, withdraw, withdrawalActor, withdrawalAudit, withdrawn };
