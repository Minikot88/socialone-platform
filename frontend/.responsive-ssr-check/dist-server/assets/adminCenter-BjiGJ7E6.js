// src/locales/ko/adminCenter.json
var group = {
	"business": "Business overview",
	"customers": "Customers and access",
	"catalog": "Catalog",
	"orders": "Orders and finance",
	"content": "Content and system"
};
var menu = {
	"dashboard": "비즈니스 대시보드",
	"reports": "보고서",
	"customers": "고객 관리",
	"roles": "역할 및 권한",
	"membership": "멤버십",
	"support": "지원",
	"providers": "공급자",
	"games": "게임",
	"packages": "패키지",
	"services": "서비스",
	"products": "상품",
	"inventory": "재고",
	"orders": "주문",
	"payments": "결제",
	"wallets": "지갑",
	"refunds": "환불",
	"pricing": "가격",
	"promotions": "프로모션",
	"content": "콘텐츠",
	"seo": "SEO",
	"notifications": "알림",
	"system": "시스템 관리",
	"reviews": "초안 검토",
	"images": "이미지"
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
var itemCount = "건";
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
var refreshPartial = "변경 사항은 저장되었지만 목록을 새로 고치지 못했습니다.";
var retryRefresh = "목록 새로 고침 재시도";
var metrics = {
	"audit": "시스템 활동",
	"customers": "활성 고객",
	"catalog": "게시된 상품",
	"payments": "샌드박스 결제 건수",
	"sales": "디지털 상품 스토어 순매출 (테스트)",
	"support": "열려 있는 지원 요청"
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
	itemCount: "건",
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
