// src/locales/ja/admin.json
var stockTitle = "在庫の確認と取り下げ";
var stockHelp = "参照 ID のみを表示し、コードは非公開です。未配達かつ予約されていない在庫のみ取り下げできます。";
var stockReason = "在庫調整の理由";
var withdrawalAudit = "取り下げ理由";
var withdrawalActor = "管理者";
var withdrawn = "取り下げ済み";
var delivered = "配達済み";
var reserved = "予約済み";
var available = "配達可能";
var withdraw = "在庫を取り下げる";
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
