// src/locales/id/financeReport.json
var period = {
	"label": "Periode laporan",
	"day": "Harian",
	"week": "Mingguan (Senin–Minggu)",
	"month": "Bulanan",
	"year": "Tahunan",
	"custom": "Rentang khusus"
};
var date = { "label": "Tanggal dalam periode laporan" };
var submit = "Lihat laporan";
var bounds = "Dari {first} hingga sebelum {next}, waktu Thailand (Asia/Bangkok)";
var range = {
	"start": "Tanggal mulai",
	"end": "Tanggal akhir",
	"invalid": "Masukkan tanggal mulai dan akhir yang valid secara berurutan.",
	"tooLong": "Rentang tidak boleh lebih dari 366 hari."
};
var title = "Buku keuangan dan rekonsiliasi";
var metrics = {
	"testSales": "Penjualan uji coba",
	"testRefunds": "Pengembalian dana uji coba",
	"testRevenue": "Pendapatan bersih uji coba",
	"inventoryCost": "Biaya kode yang dikirim",
	"estimatedTestCost": "Perkiraan biaya layanan sosial dan game",
	"estimatedTestGrossProfit": "Perkiraan laba kotor uji coba",
	"reservedWallet": "Saldo dompet uji coba yang ditahan pada akhir periode",
	"actualPayments": "Pembayaran aktual",
	"actualRefunds": "Pengembalian aktual",
	"actualProviderCost": "Biaya bersih penyedia aktual"
};
var provider = {
	"balance": "Saldo {provider}",
	"empty": "Tidak ada catatan saldo hingga akhir periode ini"
};
var stock = {
	"reserve": "Stok dicadangkan",
	"capture": "Diambil dari stok yang dicadangkan",
	"release": "Cadangan dilepas",
	"expire": "Cadangan kedaluwarsa"
};
var anomalies = {
	"title": "Semua masalah yang masih terdeteksi",
	"differences": "Selisih ledger",
	"review": "Menunggu peninjauan",
	"account": "Akun pengguna #{id}"
};
var journal = {
	"title": "Jurnal entri berpasangan · {count} entri",
	"time": "Waktu",
	"accountReference": "Akun dan referensi",
	"debit": "Debit",
	"credit": "Kredit",
	"amount": "Jumlah"
};
var pagination = {
	"previous": "Halaman sebelumnya",
	"next": "Halaman berikutnya"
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
