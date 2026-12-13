// src/locales/ar/validation.json
var required = "أكمل هذا الحقل.";
var email = "أدخل عنوان بريد إلكتروني صالحًا.";
var invalid = "تحقق من القيمة المدخلة.";
var passwordMismatch = "كلمتا المرور غير متطابقتين.";
var minimumLength = "أدخل {count} أحرف على الأقل.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
