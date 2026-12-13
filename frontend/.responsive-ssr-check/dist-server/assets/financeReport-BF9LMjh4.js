// src/locales/vi/financeReport.json
var period = {
	"label": "Kỳ báo cáo",
	"day": "Hằng ngày",
	"week": "Hằng tuần (Thứ Hai–Chủ nhật)",
	"month": "Hằng tháng",
	"year": "Hằng năm",
	"custom": "Tùy chỉnh"
};
var date = { "label": "Ngày trong kỳ báo cáo" };
var submit = "Xem báo cáo";
var bounds = "Từ {first} đến trước {next}, giờ Thái Lan (Asia/Bangkok)";
var range = {
	"start": "Ngày bắt đầu",
	"end": "Ngày kết thúc",
	"invalid": "Nhập ngày bắt đầu và ngày kết thúc hợp lệ theo đúng thứ tự.",
	"tooLong": "Khoảng thời gian không được vượt quá 366 ngày."
};
var title = "Sổ kế toán và đối soát";
var metrics = {
	"testSales": "Doanh số thử nghiệm",
	"testRefunds": "Hoàn tiền thử nghiệm",
	"testRevenue": "Doanh thu thuần thử nghiệm",
	"inventoryCost": "Chi phí mã đã giao",
	"estimatedTestCost": "Chi phí ước tính cho dịch vụ xã hội và trò chơi",
	"estimatedTestGrossProfit": "Lợi nhuận gộp thử nghiệm ước tính",
	"reservedWallet": "Số dư ví thử nghiệm giữ lại cuối kỳ",
	"actualPayments": "Thanh toán thực tế",
	"actualRefunds": "Hoàn tiền thực tế",
	"actualProviderCost": "Chi phí ròng thực tế của nhà cung cấp"
};
var provider = {
	"balance": "Số dư {provider}",
	"empty": "Không có ghi nhận số dư đến cuối kỳ này"
};
var stock = {
	"reserve": "Đã giữ chỗ kho",
	"capture": "Xuất từ kho đã giữ chỗ",
	"release": "Đã giải phóng giữ chỗ",
	"expire": "Giữ chỗ đã hết hạn"
};
var anomalies = {
	"title": "Tất cả vấn đề hiện vẫn được phát hiện",
	"differences": "Chênh lệch sổ cái",
	"review": "Đang chờ xem xét",
	"account": "Tài khoản người dùng #{id}"
};
var journal = {
	"title": "Sổ nhật ký kép · {count} bút toán",
	"time": "Thời gian",
	"accountReference": "Tài khoản và mã tham chiếu",
	"debit": "Nợ",
	"credit": "Có",
	"amount": "Số tiền"
};
var pagination = {
	"previous": "Trang trước",
	"next": "Trang sau"
};
var financeReport_default = {
	period,
	date,
	submit,
	bounds,
	range,
	title,
	metrics,
	provider,
	stock,
	anomalies,
	journal,
	pagination
};
export { anomalies, bounds, date, financeReport_default as default, journal, metrics, pagination, period, provider, range, stock, submit, title };
