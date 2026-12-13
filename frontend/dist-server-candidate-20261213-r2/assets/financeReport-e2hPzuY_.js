// src/locales/ja/financeReport.json
var period = {
	"label": "レポート期間",
	"day": "日次",
	"week": "週次（月曜日～日曜日）",
	"month": "月次",
	"year": "年次",
	"custom": "カスタム範囲"
};
var date = { "label": "レポート期間内の日付" };
var submit = "レポートを表示";
var bounds = "{first} から {next} より前まで（タイ時間・Asia/Bangkok）";
var range = {
	"start": "開始日",
	"end": "終了日",
	"invalid": "開始日と終了日を正しい順序で入力してください。",
	"tooLong": "期間は366日以内にしてください。"
};
var title = "会計と照合";
var metrics = {
	"testSales": "テスト売上",
	"testRefunds": "テスト返金",
	"testRevenue": "テスト純収益",
	"inventoryCost": "納品済みコードの原価",
	"estimatedTestCost": "ソーシャル・ゲームの推定原価",
	"estimatedTestGrossProfit": "テスト推定粗利益",
	"reservedWallet": "期間終了時のテストウォレット留保額",
	"actualPayments": "実際の支払い",
	"actualRefunds": "実際の返金",
	"actualProviderCost": "実際のプロバイダー純費用"
};
var provider = {
	"balance": "{provider} 残高",
	"empty": "この期間の終了時までに残高記録がありません"
};
var stock = {
	"reserve": "在庫を予約",
	"capture": "予約在庫から引当",
	"release": "予約を解除",
	"expire": "予約期限切れ"
};
var anomalies = {
	"title": "現在検出されているすべての問題",
	"differences": "台帳差異",
	"review": "確認待ち",
	"account": "ユーザーアカウント #{id}"
};
var journal = {
	"title": "複式仕訳帳 · {count} 件",
	"time": "日時",
	"accountReference": "勘定科目と参照",
	"debit": "借方",
	"credit": "貸方",
	"amount": "金額"
};
var pagination = {
	"previous": "前のページ",
	"next": "次のページ"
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
