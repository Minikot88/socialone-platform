const groups=[
["หน้าร้านหลัก","Storefront",1,5,"⌂"],["เติมเกม","Game Top-up",6,12,"🎮"],["บริการโซเชียล","Social Media",13,17,"◎"],["ตลาดไอดีเกม","Classifieds",18,21,"♙"],["อุปกรณ์เกมมิ่ง","Gaming Gear",22,25,"▣"],["สมาชิกดิจิทัล","Digital Membership",26,28,"◇"],["เข้าสู่ระบบ","Authentication",29,35,"↪"],["บัญชีลูกค้า","Customer Portal",36,44,"◉"],["การเงินและคำสั่งซื้อ","Wallet & Commerce",45,53,"▤"],["ข่าวสารและช่วยเหลือ","Content & Support",54,71,"✦"],["ระบบผู้ดูแล","Admin Center",72,102,"⚙"],["สถานะระบบ","System States",103,106,"!"],["เติมเงินมือถือ","Mobile Recharge",107,107,"▣"],["บัตรเติมเงิน","Prepaid Cards",108,108,"◇"],["จัดการบริการเติมเงิน","Recharge Administration",109,110,"⚙"]];
const raw=`หน้าแรก|Homepage|home
ผลการค้นหา|Global Search|search
กิจกรรม|Activities|catalog|เติมเกม;บริการโซเชียล;ตลาดไอดีเกม;อุปกรณ์เกมมิ่ง;สมาชิกดิจิทัล|4
รายละเอียดกิจกรรม|Activity Detail|detail|หัวข้อกิจกรรม;รายละเอียด;ระยะเวลา|3
รีวิวลูกค้า|Customer Reviews|reviews
แค็ตตาล็อกเกมทั้งหมด|Game Catalog|games
รายละเอียดเกมและเลือกแพ็กเกจ|Game Detail|game
คู่มือค้นหา UID|UID Guide|article|เปิดเกมและเข้าสู่โปรไฟล์;คัดลอก UID;ตรวจสอบ UID ก่อนยืนยัน|7
ตรวจสอบรายการเติมเกม|Top-up Review|review|ชื่อเกม;UID;แพ็กเกจ;ยอดชำระ (ทดสอบ)|10
สถานะกำลังดำเนินการ|Top-up Processing|status|กำลังตรวจสอบรายการ;รายการของคุณอยู่ในคิวประมวลผล|51
สถานะเติมเกมสำเร็จ|Top-up Success|status|เติมเกมสำเร็จ;ตัวอย่างสถานะการดำเนินการสำเร็จ|50
สถานะเติมเกมไม่สำเร็จ|Top-up Failed|status|ไม่สามารถดำเนินการรายการ;ตรวจสอบข้อมูลหรือติดต่อเจ้าหน้าที่|64
ศูนย์บริการโซเชียลมีเดีย|Social Hub|catalog|YouTube;TikTok;Facebook;Instagram;Discord|14
แค็ตตาล็อกบริการ|Social Catalog|services
รายละเอียดบริการ|Service Detail|detail|บริการโปรโมตคอนเทนต์;รายละเอียดบริการ;ระยะเวลาดำเนินการ;ข้อกำหนด|16
แบบฟอร์มคำขอบริการ|Service Request|form|แพลตฟอร์ม;บริการที่เลือก;URL คอนเทนต์;รายละเอียดคำขอ|17
ประวัติรายการบริการโซเชียล|Service History|table|เลขรายการ;แพลตฟอร์ม;บริการ;สถานะ|51
ตลาดประกาศไอดีเกม|Account Marketplace|catalog|RoV;Free Fire;PUBG Mobile;Genshin Impact;Honkai: Star Rail;Magic Chess|19
รายละเอียดประกาศ|Listing Detail|detail|ประกาศไอดีเกมตัวอย่าง;รายละเอียดบัญชี;ราคาเสนอขาย;ข้อควรทราบ|20
ติดต่อผู้ลงประกาศ|Contact Seller|form|ชื่อผู้ลงประกาศ;ช่องทางติดต่อ;ข้อความถึงผู้ลงประกาศ|21
รายงานประกาศ|Report Listing|form|เหตุผลในการรายงาน;รายละเอียดเพิ่มเติม;หลักฐานอ้างอิง|18
แค็ตตาล็อกอุปกรณ์เกมมิ่ง|Gear Catalog|catalog|คีย์บอร์ด Mechanical;เมาส์ไร้สาย;หูฟัง Gaming;จอ Gaming;Game Controller;Mouse Pad|23
รายละเอียดสินค้า|Product Detail|detail|คีย์บอร์ด Mechanical;ข้อมูลสเปก;รายละเอียดสินค้า;ข้อเสนอจากพันธมิตร|25
เปรียบเทียบสินค้า|Product Comparison|compare|ราคา;ประเภท;การเชื่อมต่อ;การรับประกัน|25
เปรียบเทียบข้อเสนอจากร้านค้า|Store Offers|table|ร้านค้า;สินค้า;ราคา;ข้อเสนอ|23
เลือกแพลตฟอร์มและแพ็กเกจ|Membership Catalog|catalog|Streaming;AI;Productivity;Creative Tools;Music;Cloud Storage|27
รายละเอียดแพ็กเกจสมาชิก|Membership Detail|detail|แพ็กเกจสมาชิกตัวอย่าง;คุณสมบัติ;ระยะเวลา;ราคาและเงื่อนไข|28
เปรียบเทียบแพ็กเกจ|Plan Comparison|compare|ราคาเดือน;จำนวนผู้ใช้;ฟีเจอร์;การต่ออายุ|27
เข้าสู่ระบบ|Login|auth|อีเมล;รหัสผ่าน|36
สมัครสมาชิก|Register|auth|ชื่อผู้ใช้;อีเมล;รหัสผ่าน;ยืนยันรหัสผ่าน|33
กู้คืนรหัสผ่าน|Forgot Password|auth|อีเมล|32
ตั้งรหัสผ่านใหม่|Reset Password|auth|รหัสผ่านใหม่;ยืนยันรหัสผ่าน|29
ยืนยันบัญชี|Account Verification|auth|อีเมล;รหัสยืนยัน|29
ยืนยันตัวตนสองขั้นตอน|Two-Factor Authentication|auth|รหัส 6 หลัก|36
เซสชันหมดอายุ|Session Expired|status|เซสชันหมดอายุ;กรุณาเข้าสู่ระบบใหม่|29
ภาพรวมบัญชีลูกค้า|Customer Dashboard|dashboard
บัญชีของฉัน|My Account|account
รายการโปรด|Favorites|favorites
รายการที่ดูล่าสุด|Recently Viewed|games
การแจ้งเตือน|Notifications|notifications
คะแนนสะสมและสิทธิพิเศษ|Loyalty & Rewards|loyalty
คูปองของฉัน|My Coupons|catalog|WELCOME;GAME DAY;MEMBER|4
แนะนำเพื่อน|Referral|referral
เช็กอินรายวัน|Daily Check-in|checkin
กระเป๋าเงิน|Wallet|wallet
เติมเครดิต|Deposit|form|จำนวนเครดิต;วิธีชำระเงิน (ทดสอบ);หมายเหตุ|47
ชำระเงิน|Payment|payment
ตะกร้าสินค้า|Shopping Cart|cart
ตรวจสอบคำสั่งซื้อ|Checkout|checkout
ประวัติคำสั่งซื้อ|Order History|table|เลขคำสั่งซื้อ;รายการ;ยอดรวม;สถานะ|51
รายละเอียดและติดตามคำสั่งซื้อ|Order Tracking|tracking
ประวัติธุรกรรม|Transaction History|table|รหัสธุรกรรม;ประเภท;ยอดเครดิต;วันที่;สถานะ|45
ประวัติการคืนเครดิต|Refund History|table|รหัสคืนเครดิต;คำสั่งซื้อ;จำนวนเครดิต;สถานะ|51
ข่าวสารเกม|Gaming News|catalog|ข่าวอัปเดตแพตช์;แนะนำเกมใหม่;กิจกรรมประจำเดือน|55
รายละเอียดข่าวและบทความ|Article Detail|article|ภาพรวมการอัปเดต;รายละเอียดข่าว;ข่าวที่เกี่ยวข้อง|54
สกินและไอเทมใหม่|Skins & Items|catalog|สกินตัวอย่าง A;สกินตัวอย่าง B;ไอเทมกิจกรรม|57
รายละเอียดสกิน|Skin Detail|detail|สกินตัวอย่าง;รายละเอียดรูปลักษณ์;ระยะเวลากิจกรรม|56
กิจกรรม|Events|catalog|กิจกรรมชุมชน;กิจกรรมประจำสัปดาห์;กิจกรรมพิเศษ|59
รายละเอียดกิจกรรม|Event Detail|detail|กิจกรรมตัวอย่าง;วันจัดกิจกรรม;กติกา;วิธีเข้าร่วม|60
ปฏิทินกิจกรรม|Event Calendar|calendar
ศูนย์ช่วยเหลือ|Help Center|help
คำถามที่พบบ่อย|FAQ|faq
คำร้องของฉัน|My Tickets|table|เลขคำร้อง;หัวข้อ;อัปเดตล่าสุด;สถานะ|65
สร้างคำร้อง|Create Ticket|form|หมวดคำร้อง;หัวข้อ;รายละเอียดปัญหา;ไฟล์แนบ|65
รายละเอียดคำร้องและการสนทนา|Ticket Conversation|chat
เกี่ยวกับ SocialOne|About Us|article|เกี่ยวกับเรา;5 ตลาดหลัก;แนวทางการให้บริการ|67
ติดต่อเรา|Contact Us|form|ชื่อ;อีเมล;หัวข้อ;ข้อความ|61
ข้อกำหนดการใช้งาน|Terms of Service|article|การใช้งานบัญชี;ขอบเขตบริการ;ความรับผิดชอบ|61
นโยบายความเป็นส่วนตัว|Privacy Policy|article|ข้อมูลที่เก็บรวบรวม;วัตถุประสงค์;สิทธิของผู้ใช้|37
นโยบายคืนเงิน|Refund Policy|article|เงื่อนไขการคืนเครดิต;วิธีส่งคำร้อง;ระยะเวลาดำเนินการ|64
การเปิดเผยข้อมูล Affiliate|Affiliate Disclosure|article|ความสัมพันธ์กับพันธมิตร;การส่งต่อเว็บไซต์;ข้อควรทราบ|22
Admin Dashboard|Admin Overview|adminDashboard
จัดการคำสั่งซื้อ|Order Management|admin|เลขคำสั่งซื้อ;ลูกค้า;ยอดรวม;สถานะ|74
จัดการรายละเอียดคำสั่งซื้อ|Order Detail Management|adminDetail|เลขคำสั่งซื้อ;ลูกค้า;สถานะ;หมายเหตุผู้ดูแล
จัดการลูกค้า|Customer Management|admin|ชื่อผู้ใช้;อีเมล;ระดับสมาชิก;สถานะ
จัดการบทบาทและสิทธิ์|RBAC Management|admin|บทบาท;สิทธิ์;จำนวนผู้ใช้;สถานะ
จัดการ Provider API|Provider Management|providers
ประวัติการ Sync|Sync History|admin|รหัสงาน;Provider;จำนวนรายการ;ผลลัพธ์
จัดการเกม|Game Management|admin|ชื่อเกม;Provider;แพ็กเกจ;สถานะ
จัดการแพ็กเกจเกม|Package Management|admin|แพ็กเกจ;เกม;ราคาทุน;ราคาขาย;สถานะ
จัดการแค็ตตาล็อก Social|Social Catalog Management|admin|บริการ;แพลตฟอร์ม;หน่วย;สถานะ
ตรวจสอบและเผยแพร่บริการ|Service Approval|admin|ชื่อบริการ;Provider;ผลตรวจ;สถานะ
จัดการประกาศไอดีเกม|Classified Management|admin|ประกาศ;เกม;ผู้ลงประกาศ;สถานะ
จัดการสินค้าอุปกรณ์เกมมิ่ง|Gear Management|admin|ชื่อสินค้า;หมวดหมู่;พันธมิตร;สถานะ
จัดการสมาชิกดิจิทัล|Membership Management|admin|แพ็กเกจ;แพลตฟอร์ม;ระยะเวลา;สถานะ
จัดการพันธมิตรและร้านค้า|Partner Management|admin|ร้านค้า;ประเภท;ช่องทาง;สถานะ
จัดการ Product Feed และลิงก์|Product Feed Management|admin|ชื่อ Feed;แหล่งข้อมูล;ลิงก์;สถานะ
ตั้งราคาขายและ Markup|Pricing Management|adminDetail|Provider;หมวดสินค้า;Markup (%);ราคาขั้นต่ำ
ภาพรวมการเงินและ Wallet|Financial Dashboard|finance
จัดการบัญชี Ledger|Ledger Management|admin|รหัสรายการ;บัญชี;Debits;Credits;สถานะ
จัดการคืนเครดิต|Refund Management|admin|เลขคืนเครดิต;ลูกค้า;จำนวนเครดิต;สถานะ
จัดการกิจกรรมและคูปอง|Activity & Coupon Management|admin|ชื่อกิจกรรม;ตลาด;คูปอง;วันหมดอายุ;สถานะ
จัดการสมาชิก VIP และคะแนนสะสม|VIP & Loyalty|admin|ระดับสมาชิก;คะแนนขั้นต่ำ;สิทธิพิเศษ;สถานะ
จัดการเนื้อหา CMS|CMS Management|admin|หัวข้อเนื้อหา;ประเภท;วันเผยแพร่;สถานะ
คลังภาพและสื่อ|Media Library|catalog|ภาพแบนเนอร์;ภาพเกม;ภาพโปรโมชั่น;ภาพข่าว|94
จัดการภาษาและ SEO|Language & SEO|adminDetail|ภาษาเริ่มต้น;Meta title;Meta description;URL slug
จัดการการแจ้งเตือน|Notification Management|admin|หัวข้อ;ช่องทาง;กลุ่มผู้รับ;สถานะ
จัดการคำร้องลูกค้า|Support Management|admin|เลขคำร้อง;หัวข้อ;ผู้รับผิดชอบ;สถานะ|65
รายงานและ Business Analytics|Reports & Analytics|finance
ประวัติ Audit Log|Audit Logs|admin|เวลา;ผู้ใช้งาน;การกระทำ;รายละเอียด
สถานะระบบ|System Health|health
การตั้งค่าระบบ|System Settings|adminDetail|ชื่อระบบ;ภาษา;ธีม;โหมดการชำระเงิน
ไม่มีข้อมูล|Empty State|status|ยังไม่มีข้อมูล;รายการจะปรากฏที่นี่เมื่อมีข้อมูล|1
เกิดข้อผิดพลาด|Error State|status|เกิดข้อผิดพลาด;โปรดลองอีกครั้งภายหลัง|1
ไม่มีอินเทอร์เน็ต|Offline|status|ไม่มีการเชื่อมต่อ;ตรวจสอบอินเทอร์เน็ตของคุณ|1
ไม่มีสิทธิ์เข้าถึง|Access Denied|status|ไม่มีสิทธิ์เข้าถึง;กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์|29
เติมเงินมือถือ|Mobile Recharge|utility
บัตรเติมเงิน|Prepaid Cards|utility
จัดการเติมเงินมือถือ|Mobile Recharge Management|admin
จัดการบัตรเติมเงิน|Prepaid Card Management|admin`;
const screens=raw.split("\n").map((r,i)=>{let [title,en,type,details="",next=""]=r.split("|");return {id:i+1,title,en,type,items:details.split(";").filter(Boolean),next:Number(next)||0,group:groups.findIndex(g=>i+1>=g[2]&&i+1<=g[3])}});
if(typeof module!=="undefined")module.exports={screens,groups};
