// src/locales/de/errors.json
var unauthorized = "Melden Sie sich an, um fortzufahren.";
var forbidden = "Ihr Konto kann diese Aktion nicht ausführen.";
var rateLimited = "Zu viele Anfragen. Versuchen Sie es später erneut.";
var conflict = "Der Eintrag wurde geändert oder konnte nicht abgeschlossen werden. Prüfen Sie die Angaben und versuchen Sie es erneut.";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
