// src/locales/zh-hant/admin.json
var stockTitle = "檢查並撤回庫存";
var stockHelp = "僅顯示參考編號，商品碼保持私密。只能撤回尚未交付且未保留的庫存。";
var stockReason = "庫存調整原因";
var withdrawalAudit = "撤回原因";
var withdrawalActor = "管理員";
var withdrawn = "已撤回";
var delivered = "已交付";
var reserved = "已保留";
var available = "可交付";
var withdraw = "撤回庫存";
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
