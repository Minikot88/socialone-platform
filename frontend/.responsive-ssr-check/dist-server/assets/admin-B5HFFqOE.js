// src/locales/pt/admin.json
var stockTitle = "Inspecionar e retirar estoque";
var stockHelp = "Apenas os IDs de referência são exibidos; os códigos permanecem privados. Só é possível retirar estoque não entregue e não reservado.";
var stockReason = "Motivo do ajuste de estoque";
var withdrawalAudit = "Motivo da retirada";
var withdrawalActor = "Administrador";
var withdrawn = "Retirado";
var delivered = "Entregue";
var reserved = "Reservado";
var available = "Disponível para entrega";
var withdraw = "Retirar estoque";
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
