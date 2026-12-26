// src/locales/ja/validation.json
var required = "この項目を入力してください。";
var email = "有効なメールアドレスを入力してください。";
var invalid = "入力内容を確認してください。";
var passwordMismatch = "入力したパスワードが一致しません。";
var minimumLength = "{count} 文字以上入力してください。";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
