// src/locales/ko/validation.json
var required = "이 항목을 입력하세요.";
var email = "올바른 이메일 주소를 입력하세요.";
var invalid = "입력한 값을 확인하세요.";
var passwordMismatch = "입력한 비밀번호가 일치하지 않습니다.";
var minimumLength = "{count}자 이상 입력하세요.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
