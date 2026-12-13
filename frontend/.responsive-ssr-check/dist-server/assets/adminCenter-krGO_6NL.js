// src/locales/ja/adminCenter.json
var group = {
	"business": "Business overview",
	"customers": "Customers and access",
	"catalog": "Catalog",
	"orders": "Orders and finance",
	"content": "Content and system"
};
var menu = {
	"dashboard": "ビジネスダッシュボード",
	"reports": "レポート",
	"customers": "顧客管理",
	"roles": "ロールと権限",
	"membership": "会員",
	"support": "サポート",
	"providers": "プロバイダー",
	"games": "ゲーム",
	"packages": "パッケージ",
	"services": "サービス",
	"products": "商品",
	"inventory": "在庫",
	"orders": "注文",
	"payments": "支払い",
	"wallets": "ウォレット",
	"refunds": "返金",
	"pricing": "価格設定",
	"promotions": "プロモーション",
	"content": "コンテンツ",
	"seo": "SEO",
	"notifications": "通知",
	"system": "システム管理",
	"reviews": "下書き審査",
	"images": "画像"
};
var field = {
	"id": "ID",
	"label": "Record",
	"status": "Status",
	"price": "Sale price",
	"cost": "Cost",
	"previousPrice": "Previous price",
	"total": "Count",
	"amount": "Amount",
	"balance": "Balance",
	"stock": "Stock",
	"updated": "Updated",
	"markup": "Markup (bps)",
	"interval": "Interval (minutes)",
	"nextRun": "Next run",
	"lastAttempt": "Last attempt",
	"lastOutcome": "Last result",
	"productId": "Product ID",
	"actorId": "Actor ID",
	"submitted": "Submitted for review",
	"decided": "Decision time",
	"publishAt": "Scheduled publication",
	"channel": "Channel",
	"recipients": "Recipients",
	"attempts": "Attempts this cycle",
	"lastError": "Latest error",
	"lastFailure": "Latest failure"
};
var status = {
	"active": "Active",
	"suspended": "Suspended",
	"published": "Published",
	"draft": "Draft",
	"scheduled": "Scheduled",
	"pending": "Pending review",
	"approved": "Approved",
	"rejected": "Returned",
	"superseded": "Superseded",
	"disabled": "Disabled",
	"archived": "Archived",
	"ok": "Successful"
};
var bulk = {
	"suspend": "Suspend account",
	"unpublish": "Unpublish",
	"archive": "Archive",
	"disablePromotion": "Disable promotion",
	"disableImages": "Disable images"
};
var title = "SocialOne Admin Center";
var subtitle = "Manage business · Local / Test Wallet";
var navigation = "Admin Center menu";
var openManager = "Open management tools";
var review24Social = "Review 24Social services";
var create = "Create item";
var exportCsv = "Export CSV";
var imported = "Imported into database";
var notImported = "Waiting for database import";
var chooseAuthorizedMenu = "Choose an authorized menu to get started";
var search = "Search";
var all = "All";
var sortBy = "Sort by";
var order = "Order";
var ascending = "Ascending";
var descending = "Descending";
var loading = "Loading records…";
var empty = "No records found";
var select = "Select";
var actions = "Actions";
var open = "Open";
var itemCount = "件";
var page = "Page";
var itemsPerPage = "Items per page";
var previous = "Previous";
var next = "Next";
var scheduleLocal = "Schedule publication in local time";
var submitDraft = "Submit draft for review";
var draftChanged = "The current draft differs from the submitted version";
var imagePreview = "Image preview";
var approvePublish = "Approve publication";
var returnDraft = "Return draft";
var saved = "Saved";
var requeued = "Delivery queued again";
var refreshPartial = "変更は保存されましたが、一覧を更新できませんでした。";
var retryRefresh = "一覧の更新を再試行";
var metrics = {
	"audit": "システムアクティビティ",
	"customers": "有効な顧客アカウント",
	"catalog": "公開済み商品",
	"payments": "サンドボックス決済件数",
	"sales": "デジタル商品ストアの純売上（テスト）",
	"support": "未解決のサポートチケット"
};
var adminCenter_default = {
	group,
	menu,
	field,
	status,
	bulk,
	title,
	subtitle,
	navigation,
	openManager,
	review24Social,
	create,
	exportCsv,
	imported,
	notImported,
	chooseAuthorizedMenu,
	search,
	all: "All",
	sortBy,
	order,
	ascending,
	descending,
	loading,
	empty,
	select,
	actions,
	open,
	itemCount: "件",
	page,
	itemsPerPage,
	previous,
	next,
	scheduleLocal,
	submitDraft,
	draftChanged,
	imagePreview,
	approvePublish,
	returnDraft,
	saved,
	requeued,
	refreshPartial,
	retryRefresh,
	metrics
};
export { actions, all, approvePublish, ascending, bulk, chooseAuthorizedMenu, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, select, sortBy, status, submitDraft, subtitle, title };
