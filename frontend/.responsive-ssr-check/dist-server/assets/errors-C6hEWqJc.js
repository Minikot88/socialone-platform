// src/locales/ja/errors.json
var unauthorized = "ログインして続けてください。";
var forbidden = "このアカウントではこの操作を実行できません。";
var rateLimited = "リクエストが多すぎます。後で再試行してください。";
var conflict = "項目が変更されたか、処理を完了できませんでした。内容を確認して再試行してください。";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
