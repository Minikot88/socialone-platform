// src/locales/zh-hans/adminCenter.json
var group = {
	"business": "业务概览",
	"customers": "客户与访问权限",
	"catalog": "目录",
	"orders": "订单与财务",
	"content": "内容与系统"
};
var menu = {
	"dashboard": "业务仪表板",
	"reports": "报告",
	"customers": "客户管理",
	"roles": "角色与权限",
	"membership": "会员",
	"support": "支持",
	"providers": "供应商",
	"games": "游戏",
	"packages": "套餐",
	"services": "服务",
	"products": "商品",
	"inventory": "库存",
	"orders": "订单",
	"payments": "付款",
	"wallets": "钱包",
	"refunds": "退款",
	"pricing": "定价",
	"promotions": "促销",
	"content": "内容",
	"seo": "SEO",
	"notifications": "通知",
	"system": "系统管理",
	"reviews": "草稿审核",
	"images": "图片"
};
var field = {
	"id": "ID",
	"label": "记录",
	"status": "状态",
	"price": "售价",
	"cost": "成本",
	"previousPrice": "原价",
	"total": "数量",
	"amount": "金额",
	"balance": "余额",
	"stock": "库存",
	"updated": "更新时间",
	"markup": "加价幅度（基点）",
	"interval": "间隔（分钟）",
	"nextRun": "下次运行",
	"lastAttempt": "上次尝试",
	"lastOutcome": "上次结果",
	"productId": "商品 ID",
	"actorId": "操作人 ID",
	"submitted": "提交审核时间",
	"decided": "决定时间",
	"publishAt": "计划发布时间",
	"channel": "渠道",
	"recipients": "接收人",
	"attempts": "本周期尝试次数",
	"lastError": "最近错误",
	"lastFailure": "最近失败"
};
var status = {
	"active": "有效",
	"suspended": "已暂停",
	"published": "已发布",
	"draft": "草稿",
	"scheduled": "已排期",
	"pending": "待审核",
	"approved": "已批准",
	"rejected": "已退回",
	"superseded": "已替代",
	"disabled": "已停用",
	"archived": "已归档",
	"ok": "成功"
};
var bulk = {
	"suspend": "暂停账户",
	"unpublish": "撤下",
	"archive": "归档",
	"disablePromotion": "停用促销",
	"disableImages": "停用图片"
};
var title = "SocialOne 管理中心";
var subtitle = "业务管理 · 本地环境 / 测试钱包";
var navigation = "正在加载记录…";
var openManager = "打开管理工具";
var review24Social = "审核 24Social 服务";
var create = "新建条目";
var exportCsv = "导出为 CSV";
var imported = "已导入数据库";
var notImported = "下一页";
var chooseAuthorizedMenu = "请选择有权访问的菜单开始操作。";
var search = "搜索";
var all = "全部";
var sortBy = "排序依据";
var order = "排序方向";
var ascending = "升序";
var descending = "降序";
var loading = "每页条数";
var empty = "未找到记录";
var select = "选择";
var actions = "操作";
var open = "打开";
var itemCount = "项";
var page = "页码";
var itemsPerPage = "等待导入数据库";
var previous = "上一页";
var next = "管理中心菜单";
var scheduleLocal = "按本地时间安排发布";
var submitDraft = "提交草稿审核";
var draftChanged = "当前草稿与已提交的版本不同。";
var imagePreview = "图片预览";
var approvePublish = "批准发布";
var returnDraft = "退回草稿修改";
var saved = "已保存";
var requeued = "已重新加入发送队列";
var refreshPartial = "更改已保存，但无法刷新列表。";
var retryRefresh = "重试刷新列表";
var metrics = {
	"audit": "系统活动",
	"customers": "活跃客户",
	"catalog": "已发布商品",
	"payments": "沙盒支付笔数",
	"sales": "数字商品商店净销售额（测试）",
	"support": "未关闭的支持工单"
};
var securityCenter = {
	"menu": "安全中心",
	"title": "安全中心",
	"description": "最近的登录和安全事件。此处不显示账户详情或凭据。",
	"loading": "正在加载安全记录…",
	"empty": "没有安全事件。",
	"denied": "你没有权限查看安全记录。",
	"event": "事件",
	"outcome": "结果",
	"time": "时间",
	"login": "登录",
	"success": "成功",
	"failure": "失败"
};
var analytics = {
	"intro": "基于站内记录的订单量和已完成商品热度。",
	"startDate": "开始日期",
	"endDate": "结束日期",
	"market": "市场",
	"compare": "与另一时段比较",
	"comparisonStart": "比较时段开始日期",
	"comparisonEnd": "比较时段结束日期",
	"apply": "应用筛选",
	"sourceClass": "数据来源类别",
	"simulatedNotice": "模拟的供应商或订单数据，不代表真实收入。",
	"fixtureNotice": "QA 测试数据，不代表真实收入。",
	"scopeNotice": "本报告仅显示订单数量。授权员工可在财务报告中查看财务总额。",
	"statusSemantics": "显示所选日期范围内创建订单的当前状态。",
	"totalOrders": "订单总数",
	"comparisonTotal": "比较时段订单",
	"orders": "订单",
	"completedOrders": "已完成",
	"cancelledOrders": "已取消",
	"comparisonOrders": "对比订单",
	"comparisonCompleted": "比较时段已完成",
	"comparisonCancelled": "比较时段已取消",
	"details": "详情",
	"showDetails": "显示热门商品",
	"hideDetails": "隐藏热门商品",
	"popularItems": "完成订单最多的商品",
	"noItems": "此市场和时段没有已完成商品。",
	"unavailable": "暂不可用的指标",
	"unavailableReason": "这些指标暂无经过验证的数据来源。暂不可用表示未知，并非零。",
	"excludedSources": "由于记录未保存经过验证的来源分类，因此不统计数字商店订单。",
	"empty": "此时段没有订单数据。",
	"invalidRange": "请选择有效的日期范围。",
	"invalidComparisonRange": "请选择有效的比较日期范围。",
	"rangeLimit": "每个日期范围最多为 366 天。",
	"exportCsv": "将报告导出为 CSV",
	"exporting": "正在准备 CSV…",
	"exported": "CSV 已下载。",
	"tableLabel": "按市场汇总订单",
	"financialReportLink": "打开财务报告",
	"markets": {
		"all": "所有市场",
		"game": "游戏",
		"social": "社交服务",
		"shop": "数字商店"
	},
	"metrics": {
		"customerGrowth": "客户增长",
		"activeCustomers": "活跃客户",
		"searchKeywords": "搜索关键词",
		"conversionFunnel": "转化漏斗",
		"failedCheckoutEvents": "结账失败事件",
		"contentPerformance": "内容浏览与转化",
		"affiliateClicks": "联盟链接点击",
		"confirmedAffiliateConversions": "供应商确认的联盟转化",
		"affiliateCommission": "已确认的联盟佣金",
		"shopOrderMetrics": "数字商店订单指标"
	},
	"loading": "正在加载报告…"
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
	itemCount: "项",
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
	metrics,
	securityCenter,
	analytics
};
export { actions, all, analytics, approvePublish, ascending, bulk, chooseAuthorizedMenu, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, securityCenter, select, sortBy, status, submitDraft, subtitle, title };
