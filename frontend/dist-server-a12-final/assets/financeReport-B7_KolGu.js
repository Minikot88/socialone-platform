// src/locales/zh-hans/financeReport.json
var period = {
	"label": "报告周期",
	"day": "每日",
	"week": "每周（周一至周日）",
	"month": "每月",
	"year": "每年",
	"custom": "自定义范围"
};
var date = { "label": "报告周期内的日期" };
var submit = "查看报告";
var bounds = "从 {first} 起至 {next} 之前，泰国时间（Asia/Bangkok）";
var range = {
	"start": "开始日期",
	"end": "结束日期",
	"invalid": "请按顺序输入有效的开始日期和结束日期。",
	"tooLong": "日期范围不能超过366天。"
};
var title = "会计与对账";
var metrics = {
	"testSales": "测试销售额",
	"testRefunds": "测试退款",
	"testRevenue": "测试净收入",
	"inventoryCost": "已交付代码成本",
	"estimatedTestCost": "社交服务和游戏预估成本",
	"estimatedTestGrossProfit": "测试预估毛利",
	"reservedWallet": "期末冻结的测试钱包余额",
	"actualPayments": "实际收款",
	"actualRefunds": "实际退款",
	"actualProviderCost": "实际供应商净成本"
};
var provider = {
	"balance": "{provider} 余额",
	"empty": "截至本期结束暂无余额记录"
};
var stock = {
	"reserve": "已预留库存",
	"capture": "从预留库存中出库",
	"release": "已释放预留",
	"expire": "预留已过期"
};
var anomalies = {
	"title": "当前仍检测到的所有问题",
	"differences": "账本差异",
	"review": "待审核",
	"account": "用户账户 #{id}"
};
var journal = {
	"title": "复式记账 · {count} 条记录",
	"time": "时间",
	"accountReference": "账户和参考编号",
	"debit": "借方",
	"credit": "贷方",
	"amount": "金额"
};
var pagination = {
	"previous": "上一页",
	"next": "下一页"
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
