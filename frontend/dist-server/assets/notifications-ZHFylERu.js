// src/locales/ms/notifications.json
var bell = "Pemberitahuan, {count} belum dibaca";
var unread = "{count} belum dibaca";
var empty = "Belum ada pemberitahuan";
var refresh = "Muat semula";
var more = "Papar pemberitahuan terdahulu";
var saved = "Tetapan disimpan";
var required = "Pemberitahuan pesanan, pembayaran, penghantaran dan keselamatan akaun sentiasa tersedia dalam aplikasi. Tetapkan kategori pilihan, termasuk balasan sokongan, di bawah.";
var follow = "Ikuti permainan ini";
var unfollow = "Berhenti mengikuti permainan ini";
var preferences = {
	"game_updates": "Skin dan acara baharu untuk permainan yang diikuti",
	"restock": "Produk yang diikuti kembali dalam stok",
	"new_products": "Produk baharu untuk permainan yang diikuti",
	"price_changes": "Perubahan harga produk yang diikuti",
	"promotions": "Promosi",
	"game_reminders": "Peringatan sebelum acara permainan dan pelancaran skin",
	"support": "Balasan sokongan",
	"security": "Keselamatan akaun"
};
var admin = {
	"title": "Penghantaran pemberitahuan dalam aplikasi",
	"status": "Status",
	"queued": "Dalam barisan",
	"retrying": "Percubaan semula dijadualkan",
	"delivered": "Dihantar",
	"skipped": "Tiada penerima yang layak",
	"failed": "Gagal",
	"deliveredCount": "Penerima",
	"failures": "Kegagalan dalam kitaran ini",
	"created": "Masa peristiwa",
	"actions": "Tindakan",
	"writeError": "Pemberitahuan dalam aplikasi gagal disimpan",
	"retry": "Cuba hantar semula dalam aplikasi",
	"requeued": "Penghantaran dimasukkan semula ke barisan"
};
var securityAlwaysOn = "Sentiasa aktif · dalam aplikasi sahaja";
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
