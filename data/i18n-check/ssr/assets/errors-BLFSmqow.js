// src/locales/ja/errors.json
var unauthorized = "ログインして続けてください。";
var forbidden = "このアカウントではこの操作を実行できません。";
var rateLimited = "リクエストが多すぎます。後で再試行してください。";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited
};
export { errors_default as default, forbidden, rateLimited, unauthorized };
