// src/locales/ar/financeReport.json
var period = {
	"label": "الفترة المشمولة بالتقرير",
	"day": "يومي",
	"week": "أسبوعي (من الاثنين إلى الأحد)",
	"month": "شهري",
	"year": "سنوي",
	"custom": "مخصص"
};
var date = { "label": "التاريخ ضمن فترة التقرير" };
var submit = "عرض التقرير";
var bounds = "من {first} وحتى ما قبل {next}، بتوقيت تايلاند (Asia/Bangkok)";
var range = {
	"start": "من تاريخ",
	"end": "إلى تاريخ",
	"invalid": "أدخل تاريخي البداية والنهاية بترتيب صحيح.",
	"tooLong": "يجب ألا تتجاوز الفترة 366 يومًا."
};
var title = "دفتر الحسابات والتسوية";
var metrics = {
	"testSales": "مبيعات الاختبار",
	"testRefunds": "مبالغ الاختبار المستردة",
	"testRevenue": "صافي إيرادات الاختبار",
	"inventoryCost": "تكلفة الرموز المسلّمة",
	"estimatedTestCost": "التكلفة التقديرية لخدمات التواصل والألعاب",
	"estimatedTestGrossProfit": "إجمالي الربح التقديري للاختبار",
	"reservedWallet": "رصيد محفظة الاختبار المحجوز عند إغلاق الفترة",
	"actualPayments": "المدفوعات الفعلية",
	"actualRefunds": "المبالغ المستردة فعليًا",
	"actualProviderCost": "صافي تكلفة المزوّد الفعلية"
};
var provider = {
	"balance": "رصيد {provider}",
	"empty": "لا توجد ملاحظة رصيد حتى نهاية هذه الفترة"
};
var stock = {
	"reserve": "حجز مخزون",
	"capture": "صرف من المخزون المحجوز",
	"release": "تحرير الحجز",
	"expire": "انتهاء الحجز"
};
var anomalies = {
	"title": "كل المشكلات التي ما زالت مكتشفة",
	"differences": "فروق دفتر الأستاذ",
	"review": "بانتظار المراجعة",
	"account": "حساب المستخدم #{id}"
};
var journal = {
	"title": "دفتر القيود المزدوجة · {count} إدخال",
	"time": "الوقت",
	"accountReference": "الحساب والمرجع",
	"debit": "مدين",
	"credit": "دائن",
	"amount": "المبلغ"
};
var pagination = {
	"previous": "السابق",
	"next": "التالي"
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
