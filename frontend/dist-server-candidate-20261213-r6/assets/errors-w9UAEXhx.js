// src/locales/zh-hans/errors.json
var unauthorized = "请登录后继续。";
var forbidden = "此账户无权执行此操作。";
var rateLimited = "请求过多，请稍后重试。";
var conflict = "项目已更改或无法完成。请检查详情后重试。";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
