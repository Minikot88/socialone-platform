// src/locales/en/financeReport.json
var period = {
	"label": "Report period",
	"day": "Daily",
	"week": "Weekly (Monday–Sunday)",
	"month": "Monthly",
	"year": "Yearly",
	"custom": "Custom range"
};
var date = { "label": "Date within report period" };
var submit = "View report";
var bounds = "From {first} up to (but not including) {next}, Thailand time (Asia/Bangkok)";
var range = {
	"start": "Start date",
	"end": "End date",
	"invalid": "Enter valid start and end dates in order.",
	"tooLong": "The range must not exceed 366 days."
};
var title = "Accounting and reconciliation";
var metrics = {
	"testSales": "Test sales",
	"testRefunds": "Test refunds",
	"testRevenue": "Net test revenue",
	"inventoryCost": "Cost of delivered codes",
	"estimatedTestCost": "Estimated social and game cost",
	"estimatedTestGrossProfit": "Estimated test gross profit",
	"reservedWallet": "Reserved test wallet at period end",
	"actualPayments": "Actual payments",
	"actualRefunds": "Actual refunds",
	"actualProviderCost": "Net actual provider cost"
};
var provider = {
	"balance": "{provider} balance",
	"empty": "No balance observation is available through this period"
};
var stock = {
	"reserve": "Stock reserved",
	"capture": "Captured from reserved stock",
	"release": "Reservation released",
	"expire": "Reservation expired"
};
var anomalies = {
	"title": "All currently detected issues",
	"differences": "Ledger differences",
	"review": "Awaiting review",
	"account": "User account #{id}"
};
var journal = {
	"title": "Double-entry journal · {count} entries",
	"time": "Time",
	"accountReference": "Account and reference",
	"debit": "Debit",
	"credit": "Credit",
	"amount": "Amount"
};
var pagination = {
	"previous": "Previous page",
	"next": "Next page"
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
