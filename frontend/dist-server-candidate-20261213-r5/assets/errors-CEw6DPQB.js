// src/locales/ar/errors.json
var unauthorized = "سجّل الدخول للمتابعة.";
var forbidden = "لا يمكن لحسابك تنفيذ هذا الإجراء.";
var rateLimited = "طلبات كثيرة جدًا. أعد المحاولة لاحقًا.";
var conflict = "تغيّر العنصر أو تعذّر إكماله. راجع التفاصيل ثم حاول مرة أخرى.";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
