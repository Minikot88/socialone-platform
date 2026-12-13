// src/locales/de/validation.json
var required = "Füllen Sie dieses Feld aus.";
var email = "Geben Sie eine gültige E-Mail-Adresse ein.";
var invalid = "Prüfen Sie den eingegebenen Wert.";
var passwordMismatch = "Die Passwörter stimmen nicht überein.";
var minimumLength = "Geben Sie mindestens {count} Zeichen ein.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
