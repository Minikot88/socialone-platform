// src/locales/ko/errors.json
var unauthorized = "계속하려면 로그인하세요.";
var forbidden = "이 계정은 이 작업을 할 수 없습니다.";
var rateLimited = "요청이 너무 많습니다. 나중에 다시 시도하세요.";
var conflict = "항목이 변경되었거나 요청을 완료할 수 없습니다. 내용을 확인한 후 다시 시도하세요.";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
