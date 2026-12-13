// src/locales/zh-hant/financeReport.json
var period = {
	"label": "報告期間",
	"day": "每日",
	"week": "每週（星期一至星期日）",
	"month": "每月",
	"year": "每年",
	"custom": "自訂範圍"
};
var date = { "label": "報告期間內的日期" };
var submit = "查看報告";
var bounds = "自 {first} 起至 {next} 之前，泰國時間（Asia/Bangkok）";
var range = {
	"start": "開始日期",
	"end": "結束日期",
	"invalid": "請依序輸入有效的開始日期和結束日期。",
	"tooLong": "日期範圍不得超過366天。"
};
var title = "會計與對帳";
var metrics = {
	"testSales": "測試銷售額",
	"testRefunds": "測試退款",
	"testRevenue": "測試淨收入",
	"inventoryCost": "已交付代碼成本",
	"estimatedTestCost": "社交服務和遊戲預估成本",
	"estimatedTestGrossProfit": "測試預估毛利",
	"reservedWallet": "期末凍結的測試錢包餘額",
	"actualPayments": "實際收款",
	"actualRefunds": "實際退款",
	"actualProviderCost": "實際供應商淨成本"
};
var provider = {
	"balance": "{provider} 餘額",
	"empty": "截至本期結束尚無餘額記錄"
};
var stock = {
	"reserve": "已保留庫存",
	"capture": "從保留庫存中出庫",
	"release": "已釋放保留",
	"expire": "保留已過期"
};
var anomalies = {
	"title": "目前仍偵測到的所有問題",
	"differences": "帳本差異",
	"review": "待審查",
	"account": "使用者帳戶 #{id}"
};
var journal = {
	"title": "複式記帳 · {count} 筆記錄",
	"time": "時間",
	"accountReference": "帳戶和參考編號",
	"debit": "借方",
	"credit": "貸方",
	"amount": "金額"
};
var pagination = {
	"previous": "上一頁",
	"next": "下一頁"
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
