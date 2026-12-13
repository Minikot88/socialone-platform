// src/locales/ko/financeReport.json
var period = {
	"label": "보고 기간",
	"day": "일별",
	"week": "주별(월요일~일요일)",
	"month": "월별",
	"year": "연간",
	"custom": "사용자 지정 범위"
};
var date = { "label": "보고 기간 내 날짜" };
var submit = "보고서 보기";
var bounds = "{first}부터 {next} 전까지, 태국 시간(Asia/Bangkok)";
var range = {
	"start": "시작일",
	"end": "종료일",
	"invalid": "유효한 시작일과 종료일을 순서대로 입력하세요.",
	"tooLong": "기간은 366일을 초과할 수 없습니다."
};
var title = "회계 및 대사";
var metrics = {
	"testSales": "테스트 판매",
	"testRefunds": "테스트 환불",
	"testRevenue": "테스트 순매출",
	"inventoryCost": "전달된 코드 원가",
	"estimatedTestCost": "소셜 및 게임 예상 비용",
	"estimatedTestGrossProfit": "테스트 예상 매출총이익",
	"reservedWallet": "기간 종료 시 보류된 테스트 지갑 잔액",
	"actualPayments": "실제 결제액",
	"actualRefunds": "실제 환불액",
	"actualProviderCost": "실제 순 제공업체 비용"
};
var provider = {
	"balance": "{provider} 잔액",
	"empty": "이 기간 종료 시점까지 잔액 기록이 없습니다"
};
var stock = {
	"reserve": "재고 예약",
	"capture": "예약 재고에서 출고",
	"release": "예약 해제",
	"expire": "예약 만료"
};
var anomalies = {
	"title": "현재 발견된 모든 문제",
	"differences": "원장 차이",
	"review": "검토 대기",
	"account": "사용자 계정 #{id}"
};
var journal = {
	"title": "복식 분개장 · {count}건",
	"time": "시간",
	"accountReference": "계정 및 참조",
	"debit": "차변",
	"credit": "대변",
	"amount": "금액"
};
var pagination = {
	"previous": "이전 페이지",
	"next": "다음 페이지"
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
