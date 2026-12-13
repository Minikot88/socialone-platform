// src/locales/ko/adminCenter.json
var group = {
	"business": "사업 현황",
	"customers": "고객 및 접근 권한",
	"catalog": "카탈로그",
	"orders": "주문 및 재무",
	"content": "콘텐츠 및 시스템"
};
var menu = {
	"dashboard": "비즈니스 대시보드",
	"reports": "보고서",
	"customers": "고객 관리",
	"roles": "역할 및 권한",
	"membership": "멤버십",
	"support": "지원",
	"providers": "공급자",
	"games": "게임",
	"packages": "패키지",
	"services": "서비스",
	"products": "상품",
	"inventory": "재고",
	"orders": "주문",
	"payments": "결제",
	"wallets": "지갑",
	"refunds": "환불",
	"pricing": "가격",
	"promotions": "프로모션",
	"content": "콘텐츠",
	"seo": "SEO",
	"notifications": "알림",
	"system": "시스템 관리",
	"reviews": "초안 검토",
	"images": "이미지"
};
var controls = {
	"website": "웹사이트 관리",
	"merchandising": "마켓 관리",
	"studio": "콘텐츠 스튜디오",
	"business": "비즈니스 설정",
	"operations": "공급자 운영",
	"sources": "데이터 소스"
};
var field = {
	"id": "ID",
	"label": "항목",
	"status": "상태",
	"price": "판매가",
	"cost": "원가",
	"previousPrice": "이전 가격",
	"total": "개수",
	"amount": "금액",
	"balance": "잔액",
	"stock": "재고",
	"updated": "업데이트",
	"markup": "가산율(베이시스 포인트)",
	"interval": "간격(분)",
	"nextRun": "다음 실행",
	"lastAttempt": "최근 시도",
	"lastOutcome": "최근 결과",
	"productId": "상품 ID",
	"actorId": "작업자 ID",
	"submitted": "검토 제출 시간",
	"decided": "결정 시간",
	"publishAt": "게시 예정 시간",
	"channel": "채널",
	"recipients": "수신자",
	"attempts": "이번 주기 시도 횟수",
	"lastError": "최근 오류",
	"lastFailure": "최근 실패"
};
var status = {
	"active": "활성",
	"suspended": "정지됨",
	"published": "게시됨",
	"draft": "초안",
	"scheduled": "예약됨",
	"pending": "검토 대기 중",
	"approved": "승인됨",
	"rejected": "반려됨",
	"superseded": "대체됨",
	"disabled": "비활성화됨",
	"archived": "보관됨",
	"ok": "성공"
};
var bulk = {
	"suspend": "계정 정지",
	"unpublish": "게시 취소",
	"archive": "보관",
	"disablePromotion": "프로모션 비활성화",
	"disableImages": "이미지 비활성화"
};
var title = "SocialOne 관리 센터";
var subtitle = "업무 관리 · 로컬 환경 / 테스트 지갑";
var navigation = "기록을 불러오는 중…";
var openManager = "관리 도구 열기";
var review24Social = "24Social 서비스 검토";
var create = "항목 만들기";
var exportCsv = "CSV로 내보내기";
var imported = "데이터베이스에 가져오기 완료";
var notImported = "다음";
var chooseAuthorizedMenu = "이용 권한이 있는 메뉴를 선택하세요.";
var search = "검색";
var all = "전체";
var sortBy = "정렬 기준";
var order = "정렬 순서";
var ascending = "오름차순";
var descending = "내림차순";
var loading = "페이지당 항목 수";
var empty = "검색된 기록이 없습니다";
var select = "선택";
var actions = "작업";
var open = "열기";
var itemCount = "건";
var page = "페이지";
var itemsPerPage = "데이터베이스로 가져오기 대기 중";
var previous = "이전";
var next = "관리 센터 메뉴";
var scheduleLocal = "현지 시간으로 게시 예약";
var submitDraft = "검토용 초안 제출";
var draftChanged = "현재 초안이 제출된 버전과 다릅니다.";
var imagePreview = "이미지 미리보기";
var approvePublish = "게시 승인";
var returnDraft = "초안 반려";
var saved = "저장됨";
var requeued = "발송 대기열에 다시 추가됨";
var refreshPartial = "변경 사항은 저장되었지만 목록을 새로 고치지 못했습니다.";
var retryRefresh = "목록 새로 고침 재시도";
var monitor = {
	"title": "시스템 모니터",
	"refresh": "다시 확인",
	"loading": "시스템 상태를 확인하는 중…",
	"error": "시스템 상태를 불러오지 못했습니다.",
	"denied": "이 계정에는 시스템 상태를 볼 권한이 없습니다.",
	"empty": "시스템 확인 결과가 반환되지 않았습니다.",
	"degraded": "일부 확인 항목에서 문제가 발견되었습니다.",
	"success": "확인을 마친 항목에서 문제가 발견되지 않았습니다.",
	"component": "구성 요소",
	"source": "출처",
	"checkedAt": "확인 시각",
	"details": "세부 정보",
	"components": {
		"celery_queue": "Celery 기본 대기열",
		"notification_outbox": "알림 발송 대기열",
		"provider_schedules": "공급자 동기화 일정",
		"celery_worker": "Celery 워커",
		"ssr": "서버 측 렌더러",
		"frontend": "브라우저 화면",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "정상",
		"DEGRADED": "일부 이상",
		"UNAVAILABLE": "사용 불가",
		"NOT_CHECKED": "확인하지 않음"
	},
	"reasons": {
		"not_configured": "Redis가 구성되지 않았습니다",
		"probe_failed": "확인을 완료하지 못했습니다",
		"broker_unavailable": "Redis에 연결할 수 없습니다",
		"schema_mismatch": "데이터베이스 리비전이 이 빌드와 다릅니다",
		"import_incomplete": "데이터베이스 가져오기가 완료되지 않았습니다",
		"recorded_failures": "저장된 기록에 실패가 있습니다",
		"not_observable": "이 API에서 직접 확인할 수 없습니다"
	},
	"sources": {
		"api_request": "현재 API 요청",
		"database_metadata": "데이터베이스 메타데이터"
	},
	"counts": {
		"pending": "처리 대기",
		"failed": "실패",
		"enabled": "활성화",
		"due": "실행 시각 도달",
		"waiting": "대기열에 있음"
	}
};
var metrics = {
	"audit": "시스템 활동",
	"customers": "활성 고객",
	"catalog": "게시된 상품",
	"payments": "샌드박스 결제 건수",
	"sales": "디지털 상품 스토어 순매출 (테스트)",
	"support": "열려 있는 지원 요청"
};
var securityCenter = {
	"menu": "보안 센터",
	"title": "보안 센터",
	"description": "최근 로그인 및 보안 이벤트입니다. 계정 정보와 자격 증명은 표시하지 않습니다.",
	"loading": "보안 기록을 불러오는 중…",
	"empty": "보안 이벤트가 없습니다.",
	"denied": "보안 기록을 볼 권한이 없습니다.",
	"event": "이벤트",
	"outcome": "결과",
	"time": "시간",
	"login": "로그인",
	"success": "성공",
	"failure": "실패"
};
var analytics = {
	"intro": "자체 기록을 기준으로 한 주문량과 완료된 항목의 인기도입니다.",
	"startDate": "시작일",
	"endDate": "종료일",
	"market": "마켓",
	"compare": "다른 기간과 비교",
	"comparisonStart": "비교 기간 시작일",
	"comparisonEnd": "비교 기간 종료일",
	"apply": "필터 적용",
	"sourceClass": "데이터 출처 유형",
	"simulatedNotice": "시뮬레이션된 제공업체 또는 주문 데이터입니다. 실제 매출이 아닙니다.",
	"fixtureNotice": "QA 테스트 데이터입니다. 실제 매출이 아닙니다.",
	"scopeNotice": "이 보고서는 주문 수만 표시합니다. 재무 합계는 권한이 있는 직원이 재무 보고서에서 확인할 수 있습니다.",
	"statusSemantics": "선택한 기간에 생성된 주문의 현재 상태를 표시합니다.",
	"totalOrders": "총 주문",
	"comparisonTotal": "비교 기간 주문",
	"orders": "주문",
	"completedOrders": "완료",
	"cancelledOrders": "취소",
	"comparisonOrders": "비교 주문",
	"comparisonCompleted": "비교 기간 완료",
	"comparisonCancelled": "비교 기간 취소",
	"details": "세부 정보",
	"showDetails": "인기 항목 표시",
	"hideDetails": "인기 항목 숨기기",
	"popularItems": "완료 건수가 많은 항목",
	"noItems": "이 마켓과 기간에 완료된 항목이 없습니다.",
	"unavailable": "사용할 수 없는 지표",
	"unavailableReason": "이 지표에는 검증된 출처가 없습니다. 사용할 수 없음은 0이 아니라 알 수 없음을 뜻합니다.",
	"excludedSources": "기록에 검증된 출처 분류가 없어 디지털 상점 주문은 제외됩니다.",
	"empty": "이 기간의 주문 데이터가 없습니다.",
	"invalidRange": "올바른 날짜 범위를 선택하세요.",
	"invalidComparisonRange": "올바른 비교 날짜 범위를 선택하세요.",
	"rangeLimit": "각 기간은 최대 366일까지 선택할 수 있습니다.",
	"exportCsv": "보고서를 CSV로 내보내기",
	"exporting": "CSV 준비 중…",
	"exported": "CSV를 다운로드했습니다.",
	"tableLabel": "마켓별 주문 요약",
	"financialReportLink": "재무 보고서 열기",
	"markets": {
		"all": "전체 마켓",
		"game": "게임",
		"social": "소셜 서비스",
		"shop": "디지털 스토어"
	},
	"metrics": {
		"customerGrowth": "고객 증가",
		"activeCustomers": "활성 고객",
		"searchKeywords": "검색어",
		"conversionFunnel": "전환 퍼널",
		"failedCheckoutEvents": "결제 실패 이벤트",
		"contentPerformance": "콘텐츠 조회 및 전환",
		"affiliateClicks": "제휴 링크 클릭",
		"confirmedAffiliateConversions": "제공업체가 확인한 제휴 전환",
		"affiliateCommission": "확인된 제휴 수수료",
		"shopOrderMetrics": "디지털 상점 주문 지표"
	},
	"loading": "보고서를 불러오는 중…"
};
var adminCenter_default = {
	group,
	menu,
	controls,
	field,
	status,
	bulk,
	title,
	subtitle,
	navigation,
	openManager,
	review24Social,
	create,
	exportCsv,
	imported,
	notImported,
	chooseAuthorizedMenu,
	search,
	all,
	sortBy,
	order,
	ascending,
	descending,
	loading,
	empty,
	select,
	actions,
	open,
	itemCount: "건",
	page,
	itemsPerPage,
	previous,
	next,
	scheduleLocal,
	submitDraft,
	draftChanged,
	imagePreview,
	approvePublish,
	returnDraft,
	saved,
	requeued,
	refreshPartial,
	retryRefresh,
	monitor,
	metrics,
	securityCenter,
	analytics
};
export { actions, all, analytics, approvePublish, ascending, bulk, chooseAuthorizedMenu, controls, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, monitor, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, securityCenter, select, sortBy, status, submitDraft, subtitle, title };
