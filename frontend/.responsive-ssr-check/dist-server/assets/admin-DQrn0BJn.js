// src/locales/es/admin.json
var stockTitle = "Revisar y retirar existencias";
var stockHelp = "Solo se muestran los ID de referencia; los códigos son privados. Solo se pueden retirar artículos no entregados ni reservados.";
var stockReason = "Motivo del ajuste de existencias";
var withdrawalAudit = "Motivo de la retirada";
var withdrawalActor = "Administrador";
var withdrawn = "Retirado";
var delivered = "Entregado";
var reserved = "Reservado";
var available = "Disponible para entregar";
var withdraw = "Retirar existencias";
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
