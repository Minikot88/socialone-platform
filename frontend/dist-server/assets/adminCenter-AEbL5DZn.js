// src/locales/id/adminCenter.json
var group = {
	"business": "Ringkasan bisnis",
	"customers": "Pelanggan dan akses",
	"catalog": "Katalog",
	"orders": "Pesanan dan keuangan",
	"content": "Konten dan sistem"
};
var menu = {
	"dashboard": "Dasbor bisnis",
	"reports": "Laporan",
	"customers": "Manajemen pelanggan",
	"roles": "Peran dan izin",
	"membership": "Keanggotaan",
	"support": "Dukungan",
	"providers": "Penyedia",
	"games": "Game",
	"packages": "Paket",
	"services": "Layanan",
	"products": "Produk",
	"inventory": "Inventaris",
	"orders": "Pesanan",
	"payments": "Pembayaran",
	"wallets": "Dompet",
	"refunds": "Pengembalian dana",
	"pricing": "Harga",
	"promotions": "Promosi",
	"content": "Konten",
	"seo": "SEO",
	"notifications": "Notifikasi",
	"system": "Administrasi sistem",
	"reviews": "Tinjau draf",
	"images": "Gambar"
};
var controls = {
	"website": "Manajemen situs web",
	"merchandising": "Manajemen pasar",
	"studio": "Studio konten",
	"business": "Pengaturan bisnis",
	"operations": "Operasi penyedia",
	"sources": "Sumber data"
};
var field = {
	"id": "ID",
	"label": "Entri",
	"status": "Status",
	"price": "Harga jual",
	"cost": "Biaya",
	"previousPrice": "Harga sebelumnya",
	"total": "Jumlah",
	"amount": "Nominal",
	"balance": "Saldo",
	"stock": "Stok",
	"updated": "Diperbarui",
	"markup": "Kenaikan harga (poin basis)",
	"interval": "Interval (menit)",
	"nextRun": "Proses berikutnya",
	"lastAttempt": "Percobaan terakhir",
	"lastOutcome": "Hasil terakhir",
	"productId": "ID produk",
	"actorId": "ID pelaksana",
	"submitted": "Diajukan untuk ditinjau",
	"decided": "Waktu keputusan",
	"publishAt": "Jadwal penerbitan",
	"channel": "Saluran",
	"recipients": "Penerima",
	"attempts": "Percobaan dalam siklus ini",
	"lastError": "Kesalahan terakhir",
	"lastFailure": "Kegagalan terakhir"
};
var status = {
	"active": "Aktif",
	"suspended": "Ditangguhkan",
	"published": "Diterbitkan",
	"draft": "Draf",
	"scheduled": "Terjadwal",
	"pending": "Menunggu peninjauan",
	"approved": "Disetujui",
	"rejected": "Dikembalikan",
	"superseded": "Digantikan",
	"disabled": "Dinonaktifkan",
	"archived": "Diarsipkan",
	"ok": "Berhasil"
};
var bulk = {
	"suspend": "Tangguhkan akun",
	"unpublish": "Tarik dari publikasi",
	"archive": "Arsipkan",
	"disablePromotion": "Nonaktifkan promosi",
	"disableImages": "Nonaktifkan gambar"
};
var title = "Pusat Admin SocialOne";
var subtitle = "Kelola bisnis · Lingkungan lokal / Dompet uji";
var navigation = "Menu pusat admin";
var openManager = "Buka alat pengelolaan";
var review24Social = "Tinjau layanan 24Social";
var create = "Buat entri";
var exportCsv = "Ekspor sebagai CSV";
var imported = "Sudah diimpor ke basis data";
var notImported = "Menunggu impor ke basis data";
var chooseAuthorizedMenu = "Pilih menu yang dapat Anda akses untuk memulai.";
var search = "Cari";
var all = "Semua";
var sortBy = "Urutkan berdasarkan";
var order = "Arah urutan";
var ascending = "Menaik";
var descending = "Menurun";
var loading = "Memuat entri…";
var empty = "Tidak ada entri yang ditemukan";
var select = "Pilih";
var actions = "Tindakan";
var open = "Buka";
var itemCount = "entri";
var page = "Halaman";
var itemsPerPage = "Entri per halaman";
var previous = "Sebelumnya";
var next = "Berikutnya";
var scheduleLocal = "Jadwalkan publikasi menurut waktu setempat";
var submitDraft = "Ajukan draf untuk ditinjau";
var draftChanged = "Draf saat ini berbeda dengan versi yang diajukan.";
var imagePreview = "Pratinjau gambar";
var approvePublish = "Setujui publikasi";
var returnDraft = "Kembalikan draf untuk diperbaiki";
var saved = "Tersimpan";
var requeued = "Pengiriman kembali masuk antrean";
var refreshPartial = "Perubahan tersimpan, tetapi daftar tidak dapat diperbarui.";
var retryRefresh = "Coba perbarui daftar lagi";
var monitor = {
	"title": "Pemantauan sistem",
	"refresh": "Periksa lagi",
	"loading": "Memeriksa status sistem…",
	"error": "Status sistem tidak dapat dimuat.",
	"denied": "Akun Anda tidak dapat melihat status sistem.",
	"empty": "Tidak ada hasil pemantauan yang diterima.",
	"degraded": "Beberapa pemeriksaan menemukan masalah.",
	"success": "Pemeriksaan yang dijalankan tidak menemukan masalah.",
	"component": "Komponen",
	"source": "Sumber",
	"checkedAt": "Waktu pemeriksaan",
	"details": "Rincian",
	"components": {
		"celery_queue": "Antrean bawaan Celery",
		"notification_outbox": "Kotak keluar notifikasi",
		"provider_schedules": "Jadwal sinkronisasi penyedia",
		"celery_worker": "Worker Celery",
		"ssr": "Perender sisi server",
		"frontend": "Antarmuka di peramban",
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
		"NOT_CHECKED": "Belum diperiksa"
	},
	"reasons": {
		"not_configured": "Redis belum dikonfigurasi",
		"probe_failed": "Pemeriksaan tidak selesai",
		"broker_unavailable": "Koneksi Redis tidak tersedia",
		"schema_mismatch": "Revisi basis data berbeda dari versi aplikasi ini",
		"import_incomplete": "Impor basis data belum selesai",
		"recorded_failures": "Ada kegagalan dalam catatan tersimpan",
		"not_observable": "Tidak ada sinyal langsung dari API ini"
	},
	"sources": {
		"api_request": "Permintaan API saat ini",
		"database_metadata": "Metadata basis data"
	},
	"counts": {
		"pending": "Tertunda",
		"failed": "Gagal",
		"enabled": "Aktif",
		"due": "Jatuh tempo",
		"waiting": "Dalam antrean"
	}
};
var metrics = {
	"audit": "Aktivitas sistem",
	"customers": "Pelanggan aktif",
	"catalog": "Produk yang dipublikasikan",
	"payments": "Pembayaran di lingkungan uji",
	"sales": "Penjualan bersih toko produk digital (uji)",
	"support": "Tiket dukungan terbuka"
};
var securityCenter = {
	"menu": "Pusat Keamanan",
	"title": "Pusat Keamanan",
	"description": "Riwayat login dan peristiwa keamanan terbaru. Detail akun dan kredensial tidak ditampilkan di sini.",
	"loading": "Memuat riwayat keamanan…",
	"empty": "Tidak ada peristiwa keamanan.",
	"denied": "Anda tidak memiliki izin untuk melihat riwayat keamanan.",
	"event": "Peristiwa",
	"outcome": "Hasil",
	"time": "Waktu",
	"login": "Login",
	"success": "Berhasil",
	"failure": "Gagal"
};
var analytics = {
	"intro": "Jumlah pesanan dan popularitas item yang selesai berdasarkan catatan internal.",
	"startDate": "Tanggal mulai",
	"endDate": "Tanggal akhir",
	"market": "Pasar",
	"compare": "Bandingkan dengan periode lain",
	"comparisonStart": "Awal periode pembanding",
	"comparisonEnd": "Akhir periode pembanding",
	"apply": "Terapkan filter",
	"sourceClass": "Kelas sumber data",
	"simulatedNotice": "Data penyedia atau pesanan simulasi. Bukan pendapatan nyata.",
	"fixtureNotice": "Data fixture QA. Bukan pendapatan nyata.",
	"scopeNotice": "Laporan ini hanya memuat jumlah pesanan. Total keuangan tersedia di laporan untuk staf berwenang.",
	"statusSemantics": "Status menampilkan keadaan terkini pesanan yang dibuat pada tanggal terpilih.",
	"totalOrders": "Total pesanan",
	"comparisonTotal": "Pesanan periode pembanding",
	"orders": "Pesanan",
	"completedOrders": "Selesai",
	"cancelledOrders": "Dibatalkan",
	"comparisonOrders": "Pesanan pembanding",
	"comparisonCompleted": "Selesai pada periode pembanding",
	"comparisonCancelled": "Dibatalkan pada periode pembanding",
	"details": "Detail",
	"showDetails": "Tampilkan item populer",
	"hideDetails": "Sembunyikan item populer",
	"popularItems": "Item yang paling banyak selesai",
	"noItems": "Tidak ada item selesai untuk pasar dan periode ini.",
	"unavailable": "Metrik tidak tersedia",
	"unavailableReason": "Tidak ada sumber terverifikasi untuk metrik ini. Tidak tersedia berarti tidak diketahui, bukan nol.",
	"excludedSources": "Pesanan toko digital dikecualikan karena catatan tidak menyimpan klasifikasi sumber yang terverifikasi.",
	"empty": "Tidak ada data pesanan untuk periode ini.",
	"invalidRange": "Pilih rentang tanggal yang valid.",
	"invalidComparisonRange": "Pilih rentang tanggal pembanding yang valid.",
	"rangeLimit": "Setiap rentang maksimal 366 hari.",
	"exportCsv": "Ekspor laporan sebagai CSV",
	"exporting": "Menyiapkan CSV…",
	"exported": "CSV diunduh.",
	"tableLabel": "Ringkasan pesanan menurut pasar",
	"financialReportLink": "Buka laporan keuangan",
	"markets": {
		"all": "Semua pasar",
		"game": "Game",
		"social": "Layanan sosial",
		"shop": "Toko digital"
	},
	"metrics": {
		"customerGrowth": "Pertumbuhan pelanggan",
		"activeCustomers": "Pelanggan aktif",
		"searchKeywords": "Kata kunci pencarian",
		"conversionFunnel": "Corong konversi",
		"failedCheckoutEvents": "Kegagalan checkout",
		"contentPerformance": "Tayangan dan konversi konten",
		"affiliateClicks": "Klik afiliasi",
		"confirmedAffiliateConversions": "Konversi afiliasi yang dikonfirmasi penyedia",
		"affiliateCommission": "Komisi afiliasi terkonfirmasi",
		"shopOrderMetrics": "Metrik pesanan toko digital"
	},
	"loading": "Memuat laporan…"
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
