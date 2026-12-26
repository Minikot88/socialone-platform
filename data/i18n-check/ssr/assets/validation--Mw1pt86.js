// src/locales/en/validation.json
var required = "Complete this field.";
var email = "Enter a valid email address.";
var invalid = "Check the value entered.";
var passwordMismatch = "The passwords do not match.";
var minimumLength = "Enter at least {count} characters.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
