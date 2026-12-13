// src/locales/de/financeReport.json
var period = {
	"label": "Berichtszeitraum",
	"day": "Täglich",
	"week": "Wöchentlich (Montag–Sonntag)",
	"month": "Monatlich",
	"year": "Jährlich",
	"custom": "Benutzerdefiniert"
};
var date = { "label": "Datum im Berichtszeitraum" };
var submit = "Bericht anzeigen";
var bounds = "Von {first} bis vor {next}, thailändische Zeit (Asia/Bangkok)";
var range = {
	"start": "Startdatum",
	"end": "Enddatum",
	"invalid": "Geben Sie gültige Start- und Enddaten in der richtigen Reihenfolge ein.",
	"tooLong": "Der Zeitraum darf höchstens 366 Tage umfassen."
};
var title = "Finanzbuch und Abstimmung";
var metrics = {
	"testSales": "Testumsatz",
	"testRefunds": "Erstattungen im Test",
	"testRevenue": "Netto-Testumsatz",
	"inventoryCost": "Kosten gelieferter Codes",
	"estimatedTestCost": "Geschätzte Social- und Spielkosten",
	"estimatedTestGrossProfit": "Geschätzter Test-Bruttogewinn",
	"reservedWallet": "Zurückgehaltenes Testguthaben zum Periodenende",
	"actualPayments": "Tatsächliche Zahlungen",
	"actualRefunds": "Tatsächliche Erstattungen",
	"actualProviderCost": "Tatsächliche Nettokosten des Anbieters"
};
var provider = {
	"balance": "Guthaben von {provider}",
	"empty": "Bis zum Ende dieses Zeitraums liegt keine Guthabenmeldung vor"
};
var stock = {
	"reserve": "Bestand reserviert",
	"capture": "Aus reserviertem Bestand entnommen",
	"release": "Reservierung freigegeben",
	"expire": "Reservierung abgelaufen"
};
var anomalies = {
	"title": "Alle weiterhin erkannten Auffälligkeiten",
	"differences": "Ledger-Differenzen",
	"review": "Zur Prüfung ausstehend",
	"account": "Benutzerkonto #{id}"
};
var journal = {
	"title": "Doppelte Buchführung · {count} Einträge",
	"time": "Zeit",
	"accountReference": "Konto und Referenz",
	"debit": "Soll",
	"credit": "Haben",
	"amount": "Betrag"
};
var pagination = {
	"previous": "Zurück",
	"next": "Weiter"
};
var financeReport_default = {
	period,
	date,
	submit,
	bounds,
	range,
	title,
	metrics,
	provider,
	stock,
	anomalies,
	journal,
	pagination
};
export { anomalies, bounds, date, financeReport_default as default, journal, metrics, pagination, period, provider, range, stock, submit, title };
