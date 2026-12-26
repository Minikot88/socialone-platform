// src/locales/th/notifications.json
var bell = "การแจ้งเตือน ยังไม่อ่าน {count} รายการ";
var unread = "ยังไม่อ่าน {count} รายการ";
var empty = "ยังไม่มีการแจ้งเตือน";
var refresh = "รีเฟรช";
var more = "ดูรายการเก่ากว่า";
var saved = "บันทึกการตั้งค่าแล้ว";
var required = "การแจ้งเตือนคำสั่งซื้อ การเงิน การส่งมอบ คำตอบจากทีมช่วยเหลือ และความปลอดภัยจะแสดงเสมอ";
var follow = "ติดตามเกมนี้";
var unfollow = "เลิกติดตามเกมนี้";
var preferences = {
	"game_updates": "สกินใหม่และกิจกรรมของเกมที่ติดตาม",
	"restock": "สินค้าที่ติดตามกลับเข้าสต็อก",
	"new_products": "สินค้าใหม่ของเกมที่ติดตาม",
	"price_changes": "ราคาสินค้าที่ติดตามเปลี่ยนแปลง",
	"promotions": "โปรโมชั่น",
	"game_reminders": "เตือนก่อนเริ่มกิจกรรมหรือเปิดตัวสกิน"
};
var admin = {
	"title": "สถานะการส่งแจ้งเตือนในแอป",
	"status": "สถานะ",
	"queued": "รอส่ง",
	"retrying": "รอส่งใหม่อัตโนมัติ",
	"delivered": "ส่งแล้ว",
	"skipped": "ไม่มีผู้รับที่เข้าเงื่อนไข",
	"failed": "ล้มเหลว",
	"deliveredCount": "จำนวนผู้รับ",
	"failures": "ครั้งที่ล้มเหลวในรอบนี้",
	"created": "เวลาเหตุการณ์",
	"actions": "ดำเนินการ",
	"writeError": "บันทึกการแจ้งเตือนล้มเหลว",
	"retry": "ส่งใหม่ในแอป",
	"requeued": "เพิ่มกลับเข้าคิวแล้ว"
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
