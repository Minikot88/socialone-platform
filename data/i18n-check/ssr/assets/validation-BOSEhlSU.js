// src/locales/zh-hans/validation.json
var required = "请填写此项。";
var email = "请输入有效的电子邮件地址。";
var invalid = "请检查输入的值。";
var passwordMismatch = "两次输入的密码不一致。";
var minimumLength = "请至少输入 {count} 个字符。";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
