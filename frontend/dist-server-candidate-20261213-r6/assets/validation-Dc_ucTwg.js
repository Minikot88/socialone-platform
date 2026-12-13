// src/locales/zh-hant/validation.json
var required = "請填寫此欄。";
var email = "請輸入有效的電子郵件地址。";
var invalid = "請檢查輸入的值。";
var passwordMismatch = "兩次輸入的密碼不相符。";
var minimumLength = "請至少輸入 {count} 個字元。";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
