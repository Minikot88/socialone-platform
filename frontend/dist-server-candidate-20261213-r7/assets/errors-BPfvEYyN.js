// src/locales/zh-hant/errors.json
var unauthorized = "請登入後繼續。";
var forbidden = "此帳戶無權執行此操作。";
var rateLimited = "請求過多，請稍後再試。";
var conflict = "項目已變更或無法完成。請檢查詳情後再試。";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
