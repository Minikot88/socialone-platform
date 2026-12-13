// src/locales/ja/adminCenter.json
var group = {
	"business": "事業概要",
	"customers": "顧客とアクセス権",
	"catalog": "カタログ",
	"orders": "注文と財務",
	"content": "コンテンツとシステム"
};
var menu = {
	"dashboard": "ビジネスダッシュボード",
	"reports": "レポート",
	"customers": "顧客管理",
	"roles": "ロールと権限",
	"membership": "会員",
	"support": "サポート",
	"providers": "プロバイダー",
	"games": "ゲーム",
	"packages": "パッケージ",
	"services": "サービス",
	"products": "商品",
	"inventory": "在庫",
	"orders": "注文",
	"payments": "支払い",
	"wallets": "ウォレット",
	"refunds": "返金",
	"pricing": "価格設定",
	"promotions": "プロモーション",
	"content": "コンテンツ",
	"seo": "SEO",
	"notifications": "通知",
	"system": "システム管理",
	"reviews": "下書き審査",
	"images": "画像"
};
var controls = {
	"website": "ウェブサイト管理",
	"merchandising": "マーケット管理",
	"studio": "コンテンツスタジオ",
	"business": "ビジネス設定",
	"operations": "プロバイダー運用",
	"sources": "データソース"
};
var field = {
	"id": "ID",
	"label": "項目",
	"status": "ステータス",
	"price": "販売価格",
	"cost": "原価",
	"previousPrice": "変更前の価格",
	"total": "件数",
	"amount": "金額",
	"balance": "残高",
	"stock": "在庫",
	"updated": "更新日時",
	"markup": "上乗せ幅（ベーシスポイント）",
	"interval": "間隔（分）",
	"nextRun": "次回実行",
	"lastAttempt": "最終試行",
	"lastOutcome": "直近の結果",
	"productId": "商品ID",
	"actorId": "操作ユーザーID",
	"submitted": "審査申請日時",
	"decided": "判断日時",
	"publishAt": "公開予定日時",
	"channel": "チャネル",
	"recipients": "受信者",
	"attempts": "今回の試行回数",
	"lastError": "直近のエラー",
	"lastFailure": "直近の失敗"
};
var status = {
	"active": "有効",
	"suspended": "一時停止中",
	"published": "公開中",
	"draft": "下書き",
	"scheduled": "予約済み",
	"pending": "審査待ち",
	"approved": "承認済み",
	"rejected": "差し戻し",
	"superseded": "置き換え済み",
	"disabled": "無効",
	"archived": "アーカイブ済み",
	"ok": "成功"
};
var bulk = {
	"suspend": "アカウントを一時停止",
	"unpublish": "非公開にする",
	"archive": "アーカイブ",
	"disablePromotion": "キャンペーンを停止",
	"disableImages": "画像を無効化"
};
var title = "SocialOne 管理センター";
var subtitle = "業務管理 · ローカル環境／テスト用ウォレット";
var navigation = "管理センターのメニュー";
var openManager = "管理ツールを開く";
var review24Social = "24Socialのサービスを審査";
var create = "項目を作成";
var exportCsv = "CSVでエクスポート";
var imported = "データベースに取り込み済み";
var notImported = "データベースへの取り込み待ち";
var chooseAuthorizedMenu = "利用できるメニュー項目を選択してください。";
var search = "検索";
var all = "すべて";
var sortBy = "並べ替えの基準";
var order = "並び順";
var ascending = "昇順";
var descending = "降順";
var loading = "レコードを読み込み中…";
var empty = "該当するデータが見つかりません";
var select = "選択";
var actions = "操作";
var open = "開く";
var itemCount = "件";
var page = "ページ";
var itemsPerPage = "1ページあたりの表示件数";
var previous = "前へ";
var next = "次へ";
var scheduleLocal = "現地時刻で公開を予約";
var submitDraft = "下書きを審査に提出";
var draftChanged = "現在の下書きは提出された版と異なります。";
var imagePreview = "画像プレビュー";
var approvePublish = "公開を承認";
var returnDraft = "下書きを差し戻す";
var saved = "保存しました";
var requeued = "配信キューに再登録しました";
var refreshPartial = "変更は保存されましたが、一覧を更新できませんでした。";
var retryRefresh = "一覧の更新を再試行";
var monitor = {
	"title": "システム監視",
	"refresh": "再確認",
	"loading": "システムの状態を確認しています…",
	"error": "システムの状態を取得できませんでした。",
	"denied": "このアカウントにはシステムの状態を表示する権限がありません。",
	"empty": "システムの確認結果が返されませんでした。",
	"degraded": "一部の確認項目で問題が見つかりました。",
	"success": "確認した項目では問題が見つかりませんでした。",
	"component": "コンポーネント",
	"source": "情報源",
	"checkedAt": "確認日時",
	"details": "詳細",
	"components": {
		"celery_queue": "Celery の既定キュー",
		"notification_outbox": "通知送信キュー",
		"provider_schedules": "プロバイダーの同期スケジュール",
		"celery_worker": "Celery ワーカー",
		"ssr": "サーバー側レンダラー",
		"frontend": "ブラウザーの画面",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "正常",
		"DEGRADED": "一部異常",
		"UNAVAILABLE": "利用不可",
		"NOT_CHECKED": "未確認"
	},
	"reasons": {
		"not_configured": "Redis が設定されていません",
		"probe_failed": "確認を完了できませんでした",
		"broker_unavailable": "Redis に接続できません",
		"schema_mismatch": "データベースのリビジョンがこのビルドと異なります",
		"import_incomplete": "データベースのインポートが完了していません",
		"recorded_failures": "保存された記録に失敗が含まれています",
		"not_observable": "この API から直接確認できません"
	},
	"sources": {
		"api_request": "現在の API リクエスト",
		"database_metadata": "データベースのメタデータ"
	},
	"counts": {
		"pending": "処理待ち",
		"failed": "失敗",
		"enabled": "有効",
		"due": "実行時刻に到達",
		"waiting": "キュー内"
	}
};
var metrics = {
	"audit": "システムアクティビティ",
	"customers": "有効な顧客アカウント",
	"catalog": "公開済み商品",
	"payments": "サンドボックス決済件数",
	"sales": "デジタル商品ストアの純売上（テスト）",
	"support": "未解決のサポートチケット"
};
var securityCenter = {
	"menu": "セキュリティセンター",
	"title": "セキュリティセンター",
	"description": "最近のログインとセキュリティイベントです。アカウント情報や認証情報は表示されません。",
	"loading": "セキュリティ履歴を読み込み中…",
	"empty": "セキュリティイベントはありません。",
	"denied": "セキュリティ履歴を表示する権限がありません。",
	"event": "イベント",
	"outcome": "結果",
	"time": "日時",
	"login": "ログイン",
	"success": "成功",
	"failure": "失敗"
};
var analytics = {
	"intro": "自社の記録に基づく注文数と完了した商品の人気です。",
	"startDate": "開始日",
	"endDate": "終了日",
	"market": "マーケット",
	"compare": "別の期間と比較",
	"comparisonStart": "比較期間の開始日",
	"comparisonEnd": "比較期間の終了日",
	"apply": "フィルターを適用",
	"sourceClass": "データソース区分",
	"simulatedNotice": "プロバイダーまたは注文のシミュレーションデータです。実際の売上ではありません。",
	"fixtureNotice": "QAテストデータです。実際の売上ではありません。",
	"scopeNotice": "このレポートに表示されるのは注文数のみです。財務合計は権限のあるスタッフが財務レポートで確認できます。",
	"statusSemantics": "選択した期間内に作成された注文の現在の状態を表示します。",
	"totalOrders": "注文総数",
	"comparisonTotal": "比較期間の注文",
	"orders": "注文",
	"completedOrders": "完了",
	"cancelledOrders": "キャンセル",
	"comparisonOrders": "比較対象の注文",
	"comparisonCompleted": "比較期間に完了",
	"comparisonCancelled": "比較期間にキャンセル",
	"details": "詳細",
	"showDetails": "人気の商品を表示",
	"hideDetails": "人気の商品を非表示",
	"popularItems": "完了数の多い商品",
	"noItems": "このマーケットと期間に完了した商品はありません。",
	"unavailable": "利用できない指標",
	"unavailableReason": "これらの指標には検証済みデータソースがありません。利用不可はゼロではなく不明を意味します。",
	"excludedSources": "検証済みのソース分類が記録にないため、デジタルショップの注文は除外されます。",
	"empty": "この期間の注文データはありません。",
	"invalidRange": "有効な日付範囲を選択してください。",
	"invalidComparisonRange": "有効な比較期間を選択してください。",
	"rangeLimit": "各期間は最大366日です。",
	"exportCsv": "レポートをCSVでエクスポート",
	"exporting": "CSVを準備中…",
	"exported": "CSVをダウンロードしました。",
	"tableLabel": "マーケット別注文概要",
	"financialReportLink": "財務レポートを開く",
	"markets": {
		"all": "すべてのマーケット",
		"game": "ゲーム",
		"social": "ソーシャルサービス",
		"shop": "デジタルショップ"
	},
	"metrics": {
		"customerGrowth": "顧客の増加",
		"activeCustomers": "アクティブ顧客",
		"searchKeywords": "検索キーワード",
		"conversionFunnel": "コンバージョン経路",
		"failedCheckoutEvents": "チェックアウト失敗イベント",
		"contentPerformance": "コンテンツの閲覧とコンバージョン",
		"affiliateClicks": "アフィリエイトのクリック",
		"confirmedAffiliateConversions": "プロバイダー確認済みのアフィリエイト成約",
		"affiliateCommission": "確認済みアフィリエイト報酬",
		"shopOrderMetrics": "デジタルショップ注文の指標"
	},
	"loading": "レポートを読み込み中…"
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
	itemCount: "件",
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
