// src/locales/zh-hans/admin.json
var stockTitle = "检查并撤回库存";
var stockHelp = "仅显示参考编号，商品码保持私密。只能撤回尚未交付且未预留的库存。";
var stockReason = "库存调整原因";
var withdrawalAudit = "撤回原因";
var withdrawalActor = "管理员";
var withdrawn = "已撤回";
var delivered = "已交付";
var reserved = "已预留";
var available = "可交付";
var withdraw = "撤回库存";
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
