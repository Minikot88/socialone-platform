// src/locales/id/admin.json
var stockTitle = "Periksa dan tarik stok";
var stockHelp = "Hanya ID referensi yang ditampilkan; kode tetap rahasia. Hanya stok yang belum dikirim dan tidak dipesan yang dapat ditarik.";
var stockReason = "Alasan penyesuaian stok";
var withdrawalAudit = "Alasan penarikan";
var withdrawalActor = "Admin";
var withdrawn = "Ditarik";
var delivered = "Dikirim";
var reserved = "Dipesan";
var available = "Siap dikirim";
var withdraw = "Tarik stok";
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
