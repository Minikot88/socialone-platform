// src/locales/en/adminCenter.json
var group = {
	"business": "Business overview",
	"customers": "Customers and access",
	"catalog": "Catalog",
	"orders": "Orders and finance",
	"content": "Content and system"
};
var menu = {
	"dashboard": "Business dashboard",
	"reports": "Reports",
	"customers": "Customer management",
	"roles": "Roles and permissions",
	"membership": "Membership",
	"support": "Support",
	"providers": "Providers",
	"games": "Games",
	"packages": "Packages",
	"services": "Services",
	"products": "Products",
	"inventory": "Inventory",
	"orders": "Orders",
	"payments": "Payments",
	"wallets": "Wallets",
	"refunds": "Refunds",
	"pricing": "Pricing",
	"promotions": "Promotions",
	"content": "Content",
	"seo": "SEO",
	"notifications": "Notifications",
	"system": "System administration",
	"reviews": "Draft review and publish approval",
	"images": "Images"
};
var controls = {
	"website": "Website management",
	"merchandising": "Market management",
	"studio": "Content studio",
	"business": "Business settings",
	"operations": "Provider operations",
	"sources": "Data sources"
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
var itemCount = "items";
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
var refreshPartial = "The change was saved, but the list could not be refreshed.";
var retryRefresh = "Retry list refresh";
var monitor = {
	"title": "System monitor",
	"refresh": "Check again",
	"loading": "Checking system status…",
	"error": "Could not load system status.",
	"denied": "Your account cannot view system status.",
	"empty": "No system observations were returned.",
	"degraded": "Some checks reported problems.",
	"success": "Observed checks reported no problems.",
	"component": "Component",
	"source": "Source",
	"checkedAt": "Checked at",
	"details": "Details",
	"components": {
		"celery_queue": "Celery default queue",
		"notification_outbox": "Notification outbox",
		"provider_schedules": "Provider sync schedules",
		"celery_worker": "Celery worker",
		"ssr": "Server-side renderer",
		"frontend": "Browser frontend",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "OK",
		"DEGRADED": "Degraded",
		"UNAVAILABLE": "Unavailable",
		"NOT_CHECKED": "Not checked"
	},
	"reasons": {
		"not_configured": "Redis is not configured",
		"probe_failed": "The check did not complete",
		"broker_unavailable": "Redis connection unavailable",
		"schema_mismatch": "Database revision differs from this build",
		"import_incomplete": "The database import is incomplete",
		"recorded_failures": "Failures in the stored records",
		"not_observable": "No direct signal from this API"
	},
	"sources": {
		"api_request": "Current API request",
		"database_metadata": "Database metadata"
	},
	"counts": {
		"pending": "Pending",
		"failed": "Failed",
		"enabled": "Enabled",
		"due": "Due",
		"waiting": "Waiting"
	}
};
var metrics = {
	"audit": "System activity",
	"customers": "Active customers",
	"catalog": "Published products",
	"payments": "Sandbox payments",
	"sales": "Net digital-shop test sales",
	"support": "Open support tickets"
};
var securityCenter = {
	"menu": "Security Center",
	"title": "Security Center",
	"description": "Recent sign-ins and security events. Account details and credentials are not shown here.",
	"loading": "Loading security history…",
	"empty": "No security events found.",
	"denied": "You do not have permission to view the security history.",
	"event": "Event",
	"outcome": "Result",
	"time": "Time",
	"login": "Sign-in",
	"success": "Successful",
	"failure": "Failed"
};
var analytics = {
	"intro": "Order volume and completed item popularity, based on first-party records.",
	"startDate": "Start date",
	"endDate": "End date",
	"market": "Market",
	"compare": "Compare with another period",
	"comparisonStart": "Comparison start",
	"comparisonEnd": "Comparison end",
	"apply": "Apply filters",
	"sourceClass": "Data source class",
	"simulatedNotice": "Simulated provider/order data. These results are not real revenue.",
	"fixtureNotice": "QA fixture data. These results are not real revenue.",
	"scopeNotice": "This report contains order counts only. Financial totals are available in the finance report for authorized staff.",
	"statusSemantics": "Statuses show each order’s current state, for orders created within the selected dates.",
	"totalOrders": "Total orders",
	"comparisonTotal": "Comparison orders",
	"orders": "Orders",
	"completedOrders": "Completed",
	"cancelledOrders": "Cancelled",
	"comparisonOrders": "Comparison orders",
	"comparisonCompleted": "Comparison completed",
	"comparisonCancelled": "Comparison cancelled",
	"details": "Details",
	"showDetails": "Show popular items",
	"hideDetails": "Hide popular items",
	"popularItems": "Top completed items",
	"noItems": "No completed items for this market and period.",
	"unavailable": "Unavailable metrics",
	"unavailableReason": "No verified source is available for these metrics. Unavailable means unknown, not zero.",
	"excludedSources": "Digital-shop orders are excluded because records do not store a verified source classification.",
	"empty": "No order data for this period.",
	"invalidRange": "Choose a valid date range.",
	"invalidComparisonRange": "Choose a valid comparison date range.",
	"rangeLimit": "Each date range can include at most 366 days.",
	"exportCsv": "Export this report as CSV",
	"exporting": "Preparing CSV…",
	"exported": "CSV downloaded.",
	"tableLabel": "Order summary by market",
	"financialReportLink": "Open the finance report",
	"markets": {
		"all": "All markets",
		"game": "Games",
		"social": "Social services",
		"shop": "Digital shop"
	},
	"metrics": {
		"customerGrowth": "Customer growth",
		"activeCustomers": "Active customers",
		"searchKeywords": "Search keywords",
		"conversionFunnel": "Conversion funnel",
		"failedCheckoutEvents": "Failed checkout events",
		"contentPerformance": "Content views and conversion",
		"affiliateClicks": "Affiliate clicks",
		"confirmedAffiliateConversions": "Provider-confirmed affiliate conversions",
		"affiliateCommission": "Confirmed affiliate commission",
		"shopOrderMetrics": "Digital-shop order metrics"
	},
	"loading": "Loading report…"
};
var adminCenter_default = {
	group,
	menu,
	controls,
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
	itemCount,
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
	monitor,
	metrics,
	securityCenter,
	analytics
};
export { actions, all, analytics, approvePublish, ascending, bulk, chooseAuthorizedMenu, controls, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, monitor, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, securityCenter, select, sortBy, status, submitDraft, subtitle, title };
