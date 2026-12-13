// src/locales/id/notifications.json
var bell = "Notifikasi, {count} belum dibaca";
var unread = "{count} belum dibaca";
var empty = "Belum ada notifikasi";
var refresh = "Muat ulang";
var more = "Tampilkan notifikasi sebelumnya";
var saved = "Preferensi tersimpan";
var required = "Anda akan selalu menerima notifikasi tentang pesanan, transaksi keuangan, pengiriman, balasan tim bantuan, dan keamanan.";
var follow = "Ikuti game ini";
var unfollow = "Berhenti mengikuti game ini";
var preferences = {
	"game_updates": "Skin dan acara baru dari game yang diikuti",
	"restock": "Produk yang diikuti kembali tersedia",
	"new_products": "Produk baru untuk game yang diikuti",
	"price_changes": "Perubahan harga produk yang diikuti",
	"promotions": "Promosi",
	"game_reminders": "Pengingat sebelum acara game dan peluncuran skin"
};
var admin = {
	"title": "Pengiriman notifikasi dalam aplikasi",
	"status": "Status",
	"queued": "Dalam antrean",
	"retrying": "Percobaan ulang dijadwalkan",
	"delivered": "Terkirim",
	"skipped": "Tidak ada penerima yang memenuhi syarat",
	"failed": "Gagal",
	"deliveredCount": "Penerima",
	"failures": "Jumlah kegagalan dalam siklus ini",
	"created": "Waktu kejadian",
	"actions": "Tindakan",
	"writeError": "Gagal menyimpan notifikasi dalam aplikasi",
	"retry": "Coba kirim kembali dalam aplikasi",
	"requeued": "Pengiriman dimasukkan kembali ke antrean"
};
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
	admin
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, unfollow, unread };
