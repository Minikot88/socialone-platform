// src/locales/zh-hant/adminCenter.json
var group = {
	"business": "業務概覽",
	"customers": "客戶與存取權限",
	"catalog": "目錄",
	"orders": "訂單與財務",
	"content": "內容與系統"
};
var menu = {
	"dashboard": "業務儀表板",
	"reports": "報告",
	"customers": "客戶管理",
	"roles": "角色與權限",
	"membership": "會員",
	"support": "支援",
	"providers": "供應商",
	"games": "遊戲",
	"packages": "套裝",
	"services": "服務",
	"products": "商品",
	"inventory": "庫存",
	"orders": "訂單",
	"payments": "付款",
	"wallets": "錢包",
	"refunds": "退款",
	"pricing": "定價",
	"promotions": "促銷",
	"content": "內容",
	"seo": "SEO",
	"notifications": "通知",
	"system": "系統管理",
	"reviews": "草稿審核",
	"images": "圖片"
};
var controls = {
	"website": "網站管理",
	"merchandising": "市場管理",
	"studio": "內容工作室",
	"business": "業務設定",
	"operations": "供應商營運",
	"sources": "資料來源"
};
var field = {
	"id": "ID",
	"label": "記錄",
	"status": "狀態",
	"price": "售價",
	"cost": "成本",
	"previousPrice": "先前價格",
	"total": "數量",
	"amount": "金額",
	"balance": "餘額",
	"stock": "庫存",
	"updated": "更新時間",
	"markup": "加價幅度（基點）",
	"interval": "間隔（分鐘）",
	"nextRun": "下次執行",
	"lastAttempt": "上次嘗試",
	"lastOutcome": "上次結果",
	"productId": "商品 ID",
	"actorId": "操作人員 ID",
	"submitted": "提交審核時間",
	"decided": "決定時間",
	"publishAt": "預定發布時間",
	"channel": "管道",
	"recipients": "收件者",
	"attempts": "本週期嘗試次數",
	"lastError": "最近錯誤",
	"lastFailure": "最近失敗"
};
var status = {
	"active": "有效",
	"suspended": "已暫停",
	"published": "已發布",
	"draft": "草稿",
	"scheduled": "已排程",
	"pending": "待審核",
	"approved": "已核准",
	"rejected": "已退回",
	"superseded": "已替代",
	"disabled": "已停用",
	"archived": "已封存",
	"ok": "成功"
};
var bulk = {
	"suspend": "停權",
	"unpublish": "下架",
	"archive": "封存",
	"disablePromotion": "停用促銷",
	"disableImages": "停用圖片"
};
var title = "SocialOne 管理中心";
var subtitle = "業務管理 · 本機環境 / 測試錢包";
var navigation = "正在載入紀錄…";
var openManager = "開啟管理工具";
var review24Social = "審查 24Social 服務";
var create = "新增項目";
var exportCsv = "匯出為 CSV";
var imported = "已匯入資料庫";
var notImported = "下一頁";
var chooseAuthorizedMenu = "請選擇有權存取的選單項目以開始操作。";
var search = "搜尋";
var all = "全部";
var sortBy = "排序依據";
var order = "排序方向";
var ascending = "遞增";
var descending = "遞減";
var loading = "每頁筆數";
var empty = "找不到紀錄";
var select = "選取";
var actions = "操作";
var open = "開啟";
var itemCount = "項";
var page = "頁次";
var itemsPerPage = "等待匯入資料庫";
var previous = "上一頁";
var next = "管理中心選單";
var scheduleLocal = "依當地時間排程發布";
var submitDraft = "送出草稿以供審查";
var draftChanged = "目前的草稿與已送出的版本不同。";
var imagePreview = "圖片預覽";
var approvePublish = "核准發布";
var returnDraft = "退回草稿修改";
var saved = "已儲存";
var requeued = "已重新加入發送佇列";
var refreshPartial = "變更已儲存，但無法重新整理清單。";
var retryRefresh = "重試重新整理清單";
var monitor = {
	"title": "系統監控",
	"refresh": "重新檢查",
	"loading": "正在檢查系統狀態…",
	"error": "無法載入系統狀態。",
	"denied": "此帳號無權查看系統狀態。",
	"empty": "系統未回傳檢查結果。",
	"degraded": "部分檢查發現問題。",
	"success": "已執行的檢查未發現問題。",
	"component": "元件",
	"source": "來源",
	"checkedAt": "檢查時間",
	"details": "詳細資料",
	"components": {
		"celery_queue": "Celery 預設佇列",
		"notification_outbox": "通知寄送佇列",
		"provider_schedules": "供應商同步排程",
		"celery_worker": "Celery 工作程序",
		"ssr": "伺服器端算繪程式",
		"frontend": "瀏覽器介面",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "正常",
		"DEGRADED": "運作異常",
		"UNAVAILABLE": "無法使用",
		"NOT_CHECKED": "未檢查"
	},
	"reasons": {
		"not_configured": "尚未設定 Redis",
		"probe_failed": "未完成檢查",
		"broker_unavailable": "無法連線至 Redis",
		"schema_mismatch": "資料庫修訂版本與此建置不同",
		"import_incomplete": "資料庫匯入尚未完成",
		"recorded_failures": "已儲存的紀錄中有失敗項目",
		"not_observable": "此 API 無法直接觀測"
	},
	"sources": {
		"api_request": "目前的 API 請求",
		"database_metadata": "資料庫中繼資料"
	},
	"counts": {
		"pending": "待處理",
		"failed": "失敗",
		"enabled": "已啟用",
		"due": "已到執行時間",
		"waiting": "排隊中"
	}
};
var metrics = {
	"audit": "系統活動",
	"customers": "啟用中的客戶",
	"catalog": "已發布商品",
	"payments": "沙盒付款筆數",
	"sales": "數位商品商店淨銷售額（測試）",
	"support": "未結案的支援單"
};
var securityCenter = {
	"menu": "安全中心",
	"title": "安全中心",
	"description": "最近的登入與安全事件。此處不會顯示帳戶詳細資料或憑證。",
	"loading": "正在載入安全記錄…",
	"empty": "沒有安全事件。",
	"denied": "你沒有權限查看安全記錄。",
	"event": "事件",
	"outcome": "結果",
	"time": "時間",
	"login": "登入",
	"success": "成功",
	"failure": "失敗"
};
var analytics = {
	"intro": "根據站內紀錄統計訂單量與已完成商品的熱門程度。",
	"startDate": "開始日期",
	"endDate": "結束日期",
	"market": "市場",
	"compare": "與另一期間比較",
	"comparisonStart": "比較期間開始日期",
	"comparisonEnd": "比較期間結束日期",
	"apply": "套用篩選",
	"sourceClass": "資料來源類別",
	"simulatedNotice": "模擬的供應商或訂單資料，不代表實際營收。",
	"fixtureNotice": "QA 測試資料，不代表實際營收。",
	"scopeNotice": "本報告僅顯示訂單數量。授權員工可在財務報告中查看財務總額。",
	"statusSemantics": "顯示所選日期範圍內建立訂單的目前狀態。",
	"totalOrders": "訂單總數",
	"comparisonTotal": "比較期間訂單",
	"orders": "訂單",
	"completedOrders": "已完成",
	"cancelledOrders": "已取消",
	"comparisonOrders": "對照訂單",
	"comparisonCompleted": "比較期間已完成",
	"comparisonCancelled": "比較期間已取消",
	"details": "詳細資料",
	"showDetails": "顯示熱門商品",
	"hideDetails": "隱藏熱門商品",
	"popularItems": "完成訂單最多的商品",
	"noItems": "此市場與期間沒有已完成商品。",
	"unavailable": "無法提供的指標",
	"unavailableReason": "這些指標目前沒有經過驗證的資料來源。無法提供代表未知，而非零。",
	"excludedSources": "由於記錄未儲存經過驗證的來源分類，因此不納入數位商店訂單。",
	"empty": "此期間沒有訂單資料。",
	"invalidRange": "請選擇有效的日期範圍。",
	"invalidComparisonRange": "請選擇有效的比較日期範圍。",
	"rangeLimit": "每個日期範圍最多為 366 天。",
	"exportCsv": "將報告匯出為 CSV",
	"exporting": "正在準備 CSV…",
	"exported": "CSV 已下載。",
	"tableLabel": "依市場彙整訂單",
	"financialReportLink": "開啟財務報告",
	"markets": {
		"all": "所有市場",
		"game": "遊戲",
		"social": "社群服務",
		"shop": "數位商店"
	},
	"metrics": {
		"customerGrowth": "客戶成長",
		"activeCustomers": "活躍客戶",
		"searchKeywords": "搜尋關鍵字",
		"conversionFunnel": "轉換漏斗",
		"failedCheckoutEvents": "結帳失敗事件",
		"contentPerformance": "內容瀏覽與轉換",
		"affiliateClicks": "聯盟連結點擊",
		"confirmedAffiliateConversions": "供應商確認的聯盟轉換",
		"affiliateCommission": "已確認的聯盟佣金",
		"shopOrderMetrics": "數位商店訂單指標"
	},
	"loading": "正在載入報告…"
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
	all,
	sortBy,
	order,
	ascending,
	descending,
	loading,
	empty,
	select,
	actions,
	open,
	itemCount: "項",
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
