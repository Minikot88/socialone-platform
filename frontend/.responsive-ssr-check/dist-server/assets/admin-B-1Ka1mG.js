// src/locales/fr/admin.json
var stockTitle = "Inspecter et retirer du stock";
var stockHelp = "Seuls les identifiants de référence sont affichés ; les codes restent confidentiels. Seul le stock non livré et non réservé peut être retiré.";
var stockReason = "Motif de l’ajustement du stock";
var withdrawalAudit = "Motif du retrait";
var withdrawalActor = "Administration";
var withdrawn = "Retiré";
var delivered = "Livré";
var reserved = "Réservé";
var available = "Disponible pour livraison";
var withdraw = "Retirer du stock";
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
