// src/locales/de/admin.json
var stockTitle = "Bestand prüfen und entnehmen";
var stockHelp = "Es werden nur Referenz-IDs angezeigt; Codes bleiben vertraulich. Nur nicht ausgelieferter und nicht reservierter Bestand kann entnommen werden.";
var stockReason = "Grund für Bestandskorrektur";
var withdrawalAudit = "Entnahmegrund";
var withdrawalActor = "Admin";
var withdrawn = "Entnommen";
var delivered = "Ausgeliefert";
var reserved = "Reserviert";
var available = "Zur Auslieferung verfügbar";
var withdraw = "Bestand entnehmen";
var admin_default = {
	stockTitle,
	stockHelp,
	stockReason,
	withdrawalAudit,
	withdrawalActor,
	withdrawn,
	delivered,
	reserved,
	available,
	withdraw
};
export { available, admin_default as default, delivered, reserved, stockHelp, stockReason, stockTitle, withdraw, withdrawalActor, withdrawalAudit, withdrawn };
