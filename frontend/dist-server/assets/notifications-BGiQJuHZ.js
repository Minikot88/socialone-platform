// src/locales/ar/notifications.json
var bell = "التنبيهات، غير المقروء: {count}";
var unread = "{count} غير مقروءة";
var empty = "لا توجد تنبيهات بعد";
var refresh = "تحديث";
var more = "عرض التنبيهات الأقدم";
var saved = "تم حفظ التفضيلات";
var required = "تصل إشعارات الطلبات والمدفوعات والتسليم وأمان الحساب دائمًا داخل التطبيق. يمكنك ضبط الفئات الاختيارية، ومنها ردود الدعم، أدناه.";
var follow = "متابعة هذه اللعبة";
var unfollow = "إلغاء متابعة هذه اللعبة";
var preferences = {
	"game_updates": "المظاهر الجديدة والفعاليات في الألعاب التي تتابعها",
	"restock": "عودة المنتجات التي تتابعها إلى المخزون",
	"new_products": "منتجات جديدة للألعاب التي تتابعها",
	"price_changes": "تغيّر أسعار المنتجات التي تتابعها",
	"promotions": "العروض الترويجية",
	"game_reminders": "تذكيرات قبل فعاليات الألعاب وإطلاق المظاهر",
	"support": "ردود الدعم",
	"security": "أمان الحساب"
};
var admin = {
	"title": "إرسال التنبيهات داخل التطبيق",
	"status": "الحالة",
	"queued": "في قائمة الانتظار",
	"retrying": "تمت جدولة إعادة المحاولة",
	"delivered": "تم الإرسال",
	"skipped": "لا يوجد مستلمون مستوفون للشروط",
	"failed": "فشل",
	"deliveredCount": "المستلمون",
	"failures": "حالات الفشل في هذه الدورة",
	"created": "وقت الحدث",
	"actions": "الإجراءات",
	"writeError": "تعذّر حفظ التنبيه داخل التطبيق",
	"retry": "إعادة محاولة الإرسال داخل التطبيق",
	"requeued": "أُعيد الإرسال إلى قائمة الانتظار"
};
var securityAlwaysOn = "مفعّلة دائمًا · داخل التطبيق فقط";
var notifications_default = {
	bell,
	unread,
	empty,
	refresh,
	more,
	saved,
	required,
	follow,
	unfollow,
	preferences,
	admin,
	securityAlwaysOn
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, securityAlwaysOn, unfollow, unread };
