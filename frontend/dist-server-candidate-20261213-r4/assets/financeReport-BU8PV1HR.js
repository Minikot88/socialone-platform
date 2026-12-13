// src/locales/fr/financeReport.json
var period = {
	"label": "Période du rapport",
	"day": "Quotidien",
	"week": "Hebdomadaire (lundi–dimanche)",
	"month": "Mensuel",
	"year": "Annuel",
	"custom": "Personnalisé"
};
var date = { "label": "Date dans la période du rapport" };
var submit = "Afficher le rapport";
var bounds = "Du {first} jusqu’avant le {next}, heure de Thaïlande (Asia/Bangkok)";
var range = {
	"start": "Date de début",
	"end": "Date de fin",
	"invalid": "Saisissez des dates de début et de fin valides dans l’ordre.",
	"tooLong": "La période ne peut pas dépasser 366 jours."
};
var title = "Comptabilité et rapprochement";
var metrics = {
	"testSales": "Ventes de test",
	"testRefunds": "Remboursements de test",
	"testRevenue": "Revenu net de test",
	"inventoryCost": "Coût des codes livrés",
	"estimatedTestCost": "Coût estimé des services sociaux et des jeux",
	"estimatedTestGrossProfit": "Marge brute estimée du test",
	"reservedWallet": "Solde test réservé à la clôture de la période",
	"actualPayments": "Paiements réels",
	"actualRefunds": "Remboursements réels",
	"actualProviderCost": "Coût net réel du fournisseur"
};
var provider = {
	"balance": "Solde {provider}",
	"empty": "Aucune observation de solde avant la fin de cette période"
};
var stock = {
	"reserve": "Stock réservé",
	"capture": "Prélevé sur le stock réservé",
	"release": "Réservation libérée",
	"expire": "Réservation expirée"
};
var anomalies = {
	"title": "Toutes les anomalies encore détectées",
	"differences": "Écarts du grand livre",
	"review": "En attente de vérification",
	"account": "Compte utilisateur n°{id}"
};
var journal = {
	"title": "Journal en partie double · {count} écritures",
	"time": "Heure",
	"accountReference": "Compte et référence",
	"debit": "Débit",
	"credit": "Crédit",
	"amount": "Montant"
};
var pagination = {
	"previous": "Page précédente",
	"next": "Page suivante"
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
