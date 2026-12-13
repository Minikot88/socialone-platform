// src/locales/ko/admin.json
var stockTitle = "재고 확인 및 회수";
var stockHelp = "참조 ID만 표시하며 코드는 비공개로 유지됩니다. 미배송이고 예약되지 않은 재고만 회수할 수 있습니다.";
var stockReason = "재고 조정 사유";
var withdrawalAudit = "회수 사유";
var withdrawalActor = "관리자";
var withdrawn = "회수됨";
var delivered = "배송 완료";
var reserved = "예약됨";
var available = "배송 가능";
var withdraw = "재고 회수";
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
