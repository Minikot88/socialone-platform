// src/locales/ms/adminCenter.json
var group = {
	"business": "Gambaran keseluruhan perniagaan",
	"customers": "Pelanggan dan akses",
	"catalog": "Katalog",
	"orders": "Pesanan dan kewangan",
	"content": "Kandungan dan sistem"
};
var menu = {
	"dashboard": "Papan pemuka perniagaan",
	"reports": "Laporan",
	"customers": "Pengurusan pelanggan",
	"roles": "Peranan dan kebenaran",
	"membership": "Keahlian",
	"support": "Sokongan",
	"providers": "Penyedia",
	"games": "Permainan",
	"packages": "Pakej",
	"services": "Perkhidmatan",
	"products": "Produk",
	"inventory": "Inventori",
	"orders": "Pesanan",
	"payments": "Pembayaran",
	"wallets": "Dompet",
	"refunds": "Bayaran balik",
	"pricing": "Harga",
	"promotions": "Promosi",
	"content": "Kandungan",
	"seo": "SEO",
	"notifications": "Pemberitahuan",
	"system": "Pentadbiran sistem",
	"reviews": "Semakan draf",
	"images": "Imej"
};
var controls = {
	"website": "Pengurusan laman web",
	"merchandising": "Pengurusan pasaran",
	"studio": "Studio kandungan",
	"business": "Tetapan perniagaan",
	"operations": "Operasi penyedia",
	"sources": "Sumber data"
};
var field = {
	"id": "ID",
	"label": "Rekod",
	"status": "Status",
	"price": "Harga jualan",
	"cost": "Kos",
	"previousPrice": "Harga sebelumnya",
	"total": "Bilangan",
	"amount": "Amaun",
	"balance": "Baki",
	"stock": "Stok",
	"updated": "Dikemas kini",
	"markup": "Tokokan (mata asas)",
	"interval": "Selang (minit)",
	"nextRun": "Pelaksanaan seterusnya",
	"lastAttempt": "Percubaan terakhir",
	"lastOutcome": "Keputusan terakhir",
	"productId": "ID produk",
	"actorId": "ID pelaksana",
	"submitted": "Dihantar untuk semakan",
	"decided": "Masa keputusan",
	"publishAt": "Penerbitan berjadual",
	"channel": "Saluran",
	"recipients": "Penerima",
	"attempts": "Percubaan dalam kitaran ini",
	"lastError": "Ralat terakhir",
	"lastFailure": "Kegagalan terakhir"
};
var status = {
	"active": "Aktif",
	"suspended": "Digantung",
	"published": "Diterbitkan",
	"draft": "Draf",
	"scheduled": "Dijadualkan",
	"pending": "Menunggu semakan",
	"approved": "Diluluskan",
	"rejected": "Dikembalikan",
	"superseded": "Digantikan",
	"disabled": "Dinyahdayakan",
	"archived": "Diarkibkan",
	"ok": "Berjaya"
};
var bulk = {
	"suspend": "Gantung akaun",
	"unpublish": "Tarik balik penerbitan",
	"archive": "Arkibkan",
	"disablePromotion": "Nyahaktifkan promosi",
	"disableImages": "Nyahaktifkan imej"
};
var title = "Pusat Pentadbiran SocialOne";
var subtitle = "Urus perniagaan · Persekitaran setempat / Dompet ujian";
var navigation = "Memuatkan rekod…";
var openManager = "Buka alat pengurusan";
var review24Social = "Semak perkhidmatan 24Social";
var create = "Cipta rekod";
var exportCsv = "Eksport sebagai CSV";
var imported = "Telah diimport ke pangkalan data";
var notImported = "Seterusnya";
var chooseAuthorizedMenu = "Pilih menu yang boleh anda akses untuk bermula.";
var search = "Cari";
var all = "Semua";
var sortBy = "Isih mengikut";
var order = "Arah isihan";
var ascending = "Menaik";
var descending = "Menurun";
var loading = "Rekod setiap halaman";
var empty = "Tiada rekod ditemui";
var select = "Pilih";
var actions = "Tindakan";
var open = "Buka";
var itemCount = "entri";
var page = "Halaman";
var itemsPerPage = "Menunggu import ke pangkalan data";
var previous = "Sebelumnya";
var next = "Menu pusat pentadbiran";
var scheduleLocal = "Jadualkan penerbitan mengikut waktu tempatan";
var submitDraft = "Serahkan draf untuk disemak";
var draftChanged = "Draf semasa berbeza daripada versi yang diserahkan.";
var imagePreview = "Pratonton imej";
var approvePublish = "Luluskan penerbitan";
var returnDraft = "Kembalikan draf untuk disunting";
var saved = "Disimpan";
var requeued = "Penghantaran dimasukkan semula ke dalam baris gilir";
var refreshPartial = "Perubahan telah disimpan, tetapi senarai tidak dapat dimuat semula.";
var retryRefresh = "Cuba muat semula senarai";
var monitor = {
	"title": "Pemantauan sistem",
	"refresh": "Semak lagi",
	"loading": "Menyemak status sistem…",
	"error": "Status sistem tidak dapat dimuatkan.",
	"denied": "Akaun anda tidak boleh melihat status sistem.",
	"empty": "Tiada hasil pemantauan sistem dikembalikan.",
	"degraded": "Sesetengah semakan melaporkan masalah.",
	"success": "Semakan yang dijalankan tidak melaporkan masalah.",
	"component": "Komponen",
	"source": "Sumber",
	"checkedAt": "Masa semakan",
	"details": "Butiran",
	"components": {
		"celery_queue": "Baris gilir lalai Celery",
		"notification_outbox": "Peti keluar pemberitahuan",
		"provider_schedules": "Jadual penyegerakan penyedia",
		"celery_worker": "Pekerja Celery",
		"ssr": "Pemapar sebelah pelayan",
		"frontend": "Antara muka pelayar",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "Normal",
		"DEGRADED": "Terganggu",
		"UNAVAILABLE": "Tidak tersedia",
		"NOT_CHECKED": "Tidak disemak"
	},
	"reasons": {
		"not_configured": "Redis belum dikonfigurasikan",
		"probe_failed": "Semakan tidak selesai",
		"broker_unavailable": "Sambungan Redis tidak tersedia",
		"schema_mismatch": "Revisi pangkalan data berbeza daripada binaan ini",
		"import_incomplete": "Import pangkalan data belum selesai",
		"recorded_failures": "Terdapat kegagalan dalam rekod yang disimpan",
		"not_observable": "Tiada isyarat langsung daripada API ini"
	},
	"sources": {
		"api_request": "Permintaan API semasa",
		"database_metadata": "Metadata pangkalan data"
	},
	"counts": {
		"pending": "Menunggu",
		"failed": "Gagal",
		"enabled": "Didayakan",
		"due": "Sudah tiba masa",
		"waiting": "Dalam baris gilir"
	}
};
var metrics = {
	"audit": "Aktiviti sistem",
	"customers": "Pelanggan aktif",
	"catalog": "Produk yang diterbitkan",
	"payments": "Bayaran dalam persekitaran ujian",
	"sales": "Jualan bersih kedai produk digital (ujian)",
	"support": "Tiket sokongan yang masih dibuka"
};
var securityCenter = {
	"menu": "Pusat Keselamatan",
	"title": "Pusat Keselamatan",
	"description": "Log masuk dan peristiwa keselamatan terkini. Butiran akaun dan kelayakan tidak dipaparkan di sini.",
	"loading": "Memuatkan sejarah keselamatan…",
	"empty": "Tiada peristiwa keselamatan.",
	"denied": "Anda tiada kebenaran untuk melihat sejarah keselamatan.",
	"event": "Peristiwa",
	"outcome": "Hasil",
	"time": "Masa",
	"login": "Log masuk",
	"success": "Berjaya",
	"failure": "Gagal"
};
var analytics = {
	"intro": "Jumlah pesanan dan populariti item yang selesai berdasarkan rekod dalaman.",
	"startDate": "Tarikh mula",
	"endDate": "Tarikh tamat",
	"market": "Pasaran",
	"compare": "Bandingkan dengan tempoh lain",
	"comparisonStart": "Mula tempoh perbandingan",
	"comparisonEnd": "Akhir tempoh perbandingan",
	"apply": "Gunakan penapis",
	"sourceClass": "Kelas sumber data",
	"simulatedNotice": "Data penyedia atau pesanan simulasi. Bukan hasil sebenar.",
	"fixtureNotice": "Data fixture QA. Bukan hasil sebenar.",
	"scopeNotice": "Laporan ini hanya menunjukkan jumlah pesanan. Jumlah kewangan tersedia dalam laporan untuk kakitangan berkuasa.",
	"statusSemantics": "Status menunjukkan keadaan semasa pesanan yang dibuat dalam tarikh terpilih.",
	"totalOrders": "Jumlah pesanan",
	"comparisonTotal": "Pesanan tempoh perbandingan",
	"orders": "Pesanan",
	"completedOrders": "Selesai",
	"cancelledOrders": "Dibatalkan",
	"comparisonOrders": "Pesanan perbandingan",
	"comparisonCompleted": "Selesai dalam perbandingan",
	"comparisonCancelled": "Dibatalkan dalam perbandingan",
	"details": "Butiran",
	"showDetails": "Tunjukkan item popular",
	"hideDetails": "Sembunyikan item popular",
	"popularItems": "Item paling banyak diselesaikan",
	"noItems": "Tiada item selesai untuk pasaran dan tempoh ini.",
	"unavailable": "Metrik tidak tersedia",
	"unavailableReason": "Tiada sumber disahkan untuk metrik ini. Tidak tersedia bermaksud tidak diketahui, bukannya sifar.",
	"excludedSources": "Pesanan kedai digital dikecualikan kerana rekod tidak menyimpan pengelasan sumber yang disahkan.",
	"empty": "Tiada data pesanan untuk tempoh ini.",
	"invalidRange": "Pilih julat tarikh yang sah.",
	"invalidComparisonRange": "Pilih julat perbandingan yang sah.",
	"rangeLimit": "Setiap julat maksimum 366 hari.",
	"exportCsv": "Eksport laporan sebagai CSV",
	"exporting": "Menyediakan CSV…",
	"exported": "CSV dimuat turun.",
	"tableLabel": "Ringkasan pesanan mengikut pasaran",
	"financialReportLink": "Buka laporan kewangan",
	"markets": {
		"all": "Semua pasaran",
		"game": "Permainan",
		"social": "Perkhidmatan sosial",
		"shop": "Kedai digital"
	},
	"metrics": {
		"customerGrowth": "Pertumbuhan pelanggan",
		"activeCustomers": "Pelanggan aktif",
		"searchKeywords": "Kata kunci carian",
		"conversionFunnel": "Corong penukaran",
		"failedCheckoutEvents": "Peristiwa checkout gagal",
		"contentPerformance": "Paparan dan penukaran kandungan",
		"affiliateClicks": "Klik afiliasi",
		"confirmedAffiliateConversions": "Penukaran afiliasi yang disahkan penyedia",
		"affiliateCommission": "Komisen afiliasi yang disahkan",
		"shopOrderMetrics": "Metrik pesanan kedai digital"
	},
	"loading": "Memuatkan laporan…"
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
	itemCount,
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
