// src/locales/vi/validation.json
var required = "Vui lòng điền mục này.";
var email = "Nhập địa chỉ email hợp lệ.";
var invalid = "Kiểm tra giá trị đã nhập.";
var passwordMismatch = "Mật khẩu không khớp.";
var minimumLength = "Nhập ít nhất {count} ký tự.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
