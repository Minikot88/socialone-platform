// src/locales/ms/financeReport.json
var period = {
	"label": "Tempoh laporan",
	"day": "Harian",
	"week": "Mingguan (Isnin–Ahad)",
	"month": "Bulanan",
	"year": "Tahunan",
	"custom": "Julat tersuai"
};
var date = { "label": "Tarikh dalam tempoh laporan" };
var submit = "Lihat laporan";
var bounds = "Dari {first} hingga sebelum {next}, waktu Thailand (Asia/Bangkok)";
var range = {
	"start": "Tarikh mula",
	"end": "Tarikh akhir",
	"invalid": "Masukkan tarikh mula dan akhir yang sah mengikut turutan.",
	"tooLong": "Julat tidak boleh melebihi 366 hari."
};
var title = "Lejar dan penyelarasan kewangan";
var metrics = {
	"testSales": "Jualan ujian",
	"testRefunds": "Bayaran balik ujian",
	"testRevenue": "Hasil bersih ujian",
	"inventoryCost": "Kos kod yang dihantar",
	"estimatedTestCost": "Anggaran kos sosial dan permainan",
	"estimatedTestGrossProfit": "Anggaran untung kasar ujian",
	"reservedWallet": "Baki dompet ujian yang ditahan pada akhir tempoh",
	"actualPayments": "Pembayaran sebenar",
	"actualRefunds": "Bayaran balik sebenar",
	"actualProviderCost": "Kos bersih penyedia sebenar"
};
var provider = {
	"balance": "Baki {provider}",
	"empty": "Tiada pemerhatian baki sehingga akhir tempoh ini"
};
var stock = {
	"reserve": "Stok ditempah",
	"capture": "Diambil daripada stok ditempah",
	"release": "Tempahan dilepaskan",
	"expire": "Tempahan luput"
};
var anomalies = {
	"title": "Semua isu yang masih dikesan",
	"differences": "Perbezaan lejar",
	"review": "Menunggu semakan",
	"account": "Akaun pengguna #{id}"
};
var journal = {
	"title": "Jurnal catatan bergu · {count} catatan",
	"time": "Masa",
	"accountReference": "Akaun dan rujukan",
	"debit": "Debit",
	"credit": "Kredit",
	"amount": "Amaun"
};
var pagination = {
	"previous": "Halaman sebelumnya",
	"next": "Halaman seterusnya"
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
