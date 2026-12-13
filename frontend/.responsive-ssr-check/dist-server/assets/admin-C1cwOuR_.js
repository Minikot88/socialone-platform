// src/locales/ar/admin.json
var stockTitle = "فحص المخزون وسحبه";
var stockHelp = "تُعرض المعرّفات المرجعية فقط، وتظل الرموز سرية. لا يمكن سحب المخزون الذي تم تسليمه أو حجزه.";
var stockReason = "سبب تعديل المخزون";
var withdrawalAudit = "سبب السحب";
var withdrawalActor = "المشرف";
var withdrawn = "تم السحب";
var delivered = "تم التسليم";
var reserved = "محجوز";
var available = "متاح للتسليم";
var withdraw = "سحب من المخزون";
var admin_default = {
	stockTitle,
	stockHelp,
	stockReason,
	withdrawalAudit,
	withdrawalActor,
	withdrawn,
	delivered,
	reserved,
	available,
	withdraw
};
export { available, admin_default as default, delivered, reserved, stockHelp, stockReason, stockTitle, withdraw, withdrawalActor, withdrawalAudit, withdrawn };
