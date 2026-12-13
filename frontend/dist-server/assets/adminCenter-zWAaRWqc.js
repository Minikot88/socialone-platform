// src/locales/ar/adminCenter.json
var group = {
	"business": "نظرة عامة على الأعمال",
	"customers": "العملاء وصلاحيات الوصول",
	"catalog": "الكتالوج",
	"orders": "الطلبات والشؤون المالية",
	"content": "المحتوى والنظام"
};
var menu = {
	"dashboard": "لوحة الأعمال",
	"reports": "التقارير",
	"customers": "إدارة العملاء",
	"roles": "الأدوار والصلاحيات",
	"membership": "العضوية",
	"support": "الدعم",
	"providers": "المزوّدون",
	"games": "الألعاب",
	"packages": "الباقات",
	"services": "الخدمات",
	"products": "المنتجات",
	"inventory": "المخزون",
	"orders": "الطلبات",
	"payments": "المدفوعات",
	"wallets": "المحافظ",
	"refunds": "المبالغ المستردة",
	"pricing": "التسعير",
	"promotions": "العروض",
	"content": "المحتوى",
	"seo": "SEO",
	"notifications": "الإشعارات",
	"system": "إدارة النظام",
	"reviews": "مراجعة المسودة",
	"images": "الصور"
};
var controls = {
	"website": "إدارة الموقع",
	"merchandising": "إدارة السوق",
	"studio": "استوديو المحتوى",
	"business": "إعدادات الأعمال",
	"operations": "عمليات المزوّد",
	"sources": "مصادر البيانات"
};
var field = {
	"id": "ID",
	"label": "السجل",
	"status": "الحالة",
	"price": "سعر البيع",
	"cost": "التكلفة",
	"previousPrice": "السعر السابق",
	"total": "العدد",
	"amount": "المبلغ",
	"balance": "الرصيد",
	"stock": "المخزون",
	"updated": "آخر تحديث",
	"markup": "هامش الزيادة (نقاط أساس)",
	"interval": "الفاصل الزمني (بالدقائق)",
	"nextRun": "التشغيل التالي",
	"lastAttempt": "آخر محاولة",
	"lastOutcome": "آخر نتيجة",
	"productId": "معرّف المنتج",
	"actorId": "معرّف منفّذ الإجراء",
	"submitted": "وقت الإرسال للمراجعة",
	"decided": "وقت القرار",
	"publishAt": "موعد النشر المجدول",
	"channel": "القناة",
	"recipients": "المستلمون",
	"attempts": "المحاولات في هذه الدورة",
	"lastError": "آخر خطأ",
	"lastFailure": "آخر إخفاق"
};
var status = {
	"active": "نشط",
	"suspended": "موقوف",
	"published": "منشور",
	"draft": "مسودة",
	"scheduled": "مجدول",
	"pending": "قيد المراجعة",
	"approved": "معتمد",
	"rejected": "مُعاد للتعديل",
	"superseded": "تم استبداله",
	"disabled": "معطّل",
	"archived": "مؤرشف",
	"ok": "ناجح"
};
var bulk = {
	"suspend": "تعليق الحساب",
	"unpublish": "إلغاء النشر",
	"archive": "أرشفة",
	"disablePromotion": "تعطيل العرض الترويجي",
	"disableImages": "تعطيل الصور"
};
var title = "مركز إدارة SocialOne";
var subtitle = "إدارة الأعمال · Local / Test Wallet";
var navigation = "قائمة مركز الإدارة";
var openManager = "فتح أدوات الإدارة";
var review24Social = "مراجعة خدمات 24Social";
var create = "إنشاء عنصر";
var exportCsv = "تصدير CSV";
var imported = "تم الاستيراد إلى قاعدة البيانات";
var notImported = "بانتظار استيراد قاعدة البيانات";
var chooseAuthorizedMenu = "اختر قسمًا لديك صلاحية الوصول إليه للبدء.";
var search = "بحث";
var all = "الكل";
var sortBy = "الفرز حسب";
var order = "ترتيب الفرز";
var ascending = "تصاعدي";
var descending = "تنازلي";
var loading = "جارٍ تحميل السجلات…";
var empty = "لم يتم العثور على سجلات";
var select = "تحديد";
var actions = "الإجراءات";
var open = "فتح";
var itemCount = "عناصر";
var page = "الصفحة";
var itemsPerPage = "العناصر في كل صفحة";
var previous = "السابق";
var next = "التالي";
var scheduleLocal = "جدولة النشر بالتوقيت المحلي";
var submitDraft = "إرسال المسودة للمراجعة";
var draftChanged = "تختلف المسودة الحالية عن النسخة المرسلة.";
var imagePreview = "معاينة الصورة";
var approvePublish = "الموافقة على النشر";
var returnDraft = "إعادة المسودة للتعديل";
var saved = "تم الحفظ";
var requeued = "أُعيد الإرسال إلى قائمة الانتظار";
var refreshPartial = "تم حفظ التغيير، لكن تعذّر تحديث القائمة.";
var retryRefresh = "إعادة تحميل القائمة";
var monitor = {
	"title": "مراقبة النظام",
	"refresh": "إعادة الفحص",
	"loading": "جارٍ فحص حالة النظام…",
	"error": "تعذّر تحميل حالة النظام.",
	"denied": "لا يملك حسابك صلاحية عرض حالة النظام.",
	"empty": "لم يُرجع النظام نتائج للفحص.",
	"degraded": "كشفت بعض الفحوص عن مشكلات.",
	"success": "لم تكشف الفحوص المنفّذة عن مشكلات.",
	"component": "المكوّن",
	"source": "المصدر",
	"checkedAt": "وقت الفحص",
	"details": "التفاصيل",
	"components": {
		"celery_queue": "قائمة انتظار Celery الافتراضية",
		"notification_outbox": "قائمة الإشعارات الصادرة",
		"provider_schedules": "جداول مزامنة المزوّدين",
		"celery_worker": "عامل Celery",
		"ssr": "التصيير على الخادم",
		"frontend": "واجهة المتصفح",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "سليم",
		"DEGRADED": "متدهور",
		"UNAVAILABLE": "غير متاح",
		"NOT_CHECKED": "لم يُفحَص"
	},
	"reasons": {
		"not_configured": "لم يُضبط Redis",
		"probe_failed": "لم يكتمل الفحص",
		"broker_unavailable": "اتصال Redis غير متاح",
		"schema_mismatch": "إصدار قاعدة البيانات مختلف عن إصدار التطبيق",
		"import_incomplete": "استيراد قاعدة البيانات غير مكتمل",
		"recorded_failures": "توجد عمليات فاشلة في السجلات",
		"not_observable": "لا توجد إشارة مباشرة من واجهة API هذه"
	},
	"sources": {
		"api_request": "طلب API الحالي",
		"database_metadata": "البيانات الوصفية لقاعدة البيانات"
	},
	"counts": {
		"pending": "قيد الانتظار",
		"failed": "فشل",
		"enabled": "مفعّل",
		"due": "حان موعده",
		"waiting": "في قائمة الانتظار"
	}
};
var metrics = {
	"audit": "نشاط النظام",
	"customers": "العملاء النشطون",
	"catalog": "المنتجات المنشورة",
	"payments": "مدفوعات بيئة الاختبار",
	"sales": "صافي مبيعات متجر المنتجات الرقمية (اختبار)",
	"support": "طلبات الدعم المفتوحة"
};
var securityCenter = {
	"menu": "مركز الأمان",
	"title": "مركز الأمان",
	"description": "سجلات تسجيل الدخول والإجراءات الأمنية الأخيرة. لا تُعرض بيانات الحساب أو بيانات الاعتماد هنا.",
	"loading": "جارٍ تحميل سجل الأمان…",
	"empty": "لا توجد أحداث أمان.",
	"denied": "ليس لديك إذن لعرض سجل الأمان.",
	"event": "الحدث",
	"outcome": "النتيجة",
	"time": "الوقت",
	"login": "تسجيل الدخول",
	"success": "ناجح",
	"failure": "فشل"
};
var analytics = {
	"intro": "حجم الطلبات وشعبية العناصر المكتملة وفق سجلات النظام.",
	"startDate": "تاريخ البدء",
	"endDate": "تاريخ الانتهاء",
	"market": "السوق",
	"compare": "مقارنة بفترة أخرى",
	"comparisonStart": "بداية فترة المقارنة",
	"comparisonEnd": "نهاية فترة المقارنة",
	"apply": "تطبيق عوامل التصفية",
	"sourceClass": "فئة مصدر البيانات",
	"simulatedNotice": "بيانات مزوّد أو طلبات محاكاة، وليست إيرادات فعلية.",
	"fixtureNotice": "بيانات اختبار QA، وليست إيرادات فعلية.",
	"scopeNotice": "يعرض هذا التقرير أعداد الطلبات فقط. تتوفر الإجماليات المالية للموظفين المخوّلين في التقرير المالي.",
	"statusSemantics": "تعرض الحالات الحالية للطلبات التي أُنشئت خلال التواريخ المحددة.",
	"totalOrders": "إجمالي الطلبات",
	"comparisonTotal": "طلبات فترة المقارنة",
	"orders": "الطلبات",
	"completedOrders": "مكتملة",
	"cancelledOrders": "ملغاة",
	"comparisonOrders": "طلبات المقارنة",
	"comparisonCompleted": "المكتملة في فترة المقارنة",
	"comparisonCancelled": "الملغاة في فترة المقارنة",
	"details": "التفاصيل",
	"showDetails": "عرض العناصر الشائعة",
	"hideDetails": "إخفاء العناصر الشائعة",
	"popularItems": "أكثر العناصر إتمامًا",
	"noItems": "لا توجد عناصر مكتملة لهذا السوق والفترة.",
	"unavailable": "مقاييس غير متاحة",
	"unavailableReason": "لا يتوفر مصدر موثّق لهذه المقاييس. غير متاح تعني غير معروف، وليس صفرًا.",
	"excludedSources": "تُستبعد طلبات المتجر الرقمي لأن السجلات لا تخزن تصنيف مصدر موثق.",
	"empty": "لا توجد بيانات طلبات لهذه الفترة.",
	"invalidRange": "اختر نطاقًا زمنيًا صالحًا.",
	"invalidComparisonRange": "اختر نطاقًا صالحًا للمقارنة.",
	"rangeLimit": "يمكن أن يتضمن كل نطاق 366 يومًا كحد أقصى.",
	"exportCsv": "تصدير التقرير بصيغة CSV",
	"exporting": "جارٍ إعداد CSV…",
	"exported": "تم تنزيل CSV.",
	"tableLabel": "ملخص الطلبات حسب السوق",
	"financialReportLink": "فتح التقرير المالي",
	"markets": {
		"all": "كل الأسواق",
		"game": "الألعاب",
		"social": "الخدمات الاجتماعية",
		"shop": "المتجر الرقمي"
	},
	"metrics": {
		"customerGrowth": "نمو العملاء",
		"activeCustomers": "العملاء النشطون",
		"searchKeywords": "عبارات البحث",
		"conversionFunnel": "مسار التحويل",
		"failedCheckoutEvents": "حالات فشل إتمام الشراء",
		"contentPerformance": "مشاهدات المحتوى والتحويلات",
		"affiliateClicks": "نقرات التسويق بالعمولة",
		"confirmedAffiliateConversions": "تحويلات مؤكدة من المزوّد",
		"affiliateCommission": "عمولات مؤكدة من التسويق بالعمولة",
		"shopOrderMetrics": "مقاييس طلبات المتجر الرقمي"
	},
	"loading": "جارٍ تحميل التقرير…"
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
