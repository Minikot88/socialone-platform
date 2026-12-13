// src/locales/ko/notifications.json
var bell = "알림, 읽지 않음 {count}개";
var unread = "읽지 않은 알림 {count}개";
var empty = "아직 알림이 없습니다";
var refresh = "새로고침";
var more = "이전 알림 더 보기";
var saved = "알림 설정이 저장되었습니다";
var required = "주문·결제·배송 및 계정 보안 알림은 항상 앱 안에서 제공됩니다. 고객 지원 답변을 포함한 선택 알림은 아래에서 설정할 수 있습니다.";
var follow = "이 게임 팔로우";
var unfollow = "이 게임 팔로우 취소";
var preferences = {
	"game_updates": "팔로우한 게임의 새 스킨 및 이벤트",
	"restock": "팔로우한 상품의 재입고",
	"new_products": "팔로우한 게임의 새 상품",
	"price_changes": "팔로우한 상품의 가격 변경",
	"promotions": "프로모션",
	"game_reminders": "게임 이벤트 시작 및 스킨 출시 전 알림",
	"support": "고객 지원 답변",
	"security": "계정 보안"
};
var admin = {
	"title": "앱 내 알림 발송",
	"status": "상태",
	"queued": "발송 대기",
	"retrying": "재시도 예약",
	"delivered": "발송 완료",
	"skipped": "조건에 맞는 수신자 없음",
	"failed": "실패",
	"deliveredCount": "수신자 수",
	"failures": "이번 처리의 실패 횟수",
	"created": "이벤트 발생 시간",
	"actions": "작업",
	"writeError": "앱 내 알림을 저장하지 못했습니다",
	"retry": "앱 내 알림 다시 보내기",
	"requeued": "발송 대기열에 다시 추가됨"
};
var securityAlwaysOn = "항상 켜짐 · 앱 내 전용";
var notifications_default = {
	bell,
	unread,
	empty,
	refresh,
	more,
	saved,
	required,
	follow,
	unfollow,
	preferences,
	admin,
	securityAlwaysOn
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, securityAlwaysOn, unfollow, unread };
