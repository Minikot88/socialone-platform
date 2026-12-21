const groups=[
["หน้าร้านหลัก","Storefront",1,5,"⌂"],["เติมเกม","Game Top-up",6,12,"🎮"],["บริการโซเชียล","Social Media",13,17,"◎"],["ตลาดไอดีเกม","Classifieds",18,21,"♙"],["อุปกรณ์เกมมิ่ง","Gaming Gear",22,25,"▣"],["สมาชิกดิจิทัล","Digital Membership",26,28,"◇"],["เข้าสู่ระบบ","Authentication",29,35,"↪"],["บัญชีลูกค้า","Customer Portal",36,44,"◉"],["การเงินและคำสั่งซื้อ","Wallet & Commerce",45,53,"▤"],["ข่าวสารและช่วยเหลือ","Content & Support",54,71,"✦"],["ระบบผู้ดูแล","Admin Center",72,102,"⚙"],["สถานะระบบ","System States",103,106,"!"]];
const raw=`หน้าแรก|Homepage|home
ผลการค้นหา|Global Search|search
โปรโมชั่น|Promotions|catalog|โปรโมชั่นเติมเกม;คูปองสมาชิก;ดีลประจำสัปดาห์|4
รายละเอียดโปรโมชั่น|Promotion Detail|detail|โปรโมชั่นเติมเกม;ระยะเวลากิจกรรม;เงื่อนไขการรับสิทธิ์|6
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
จัดการโปรโมชั่นและคูปอง|Promotion Management|admin|ชื่อโปรโมชั่น;คูปอง;วันหมดอายุ;สถานะ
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
ไม่มีสิทธิ์เข้าถึง|Access Denied|status|ไม่มีสิทธิ์เข้าถึง;กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์|29`;
const screens=raw.split("\n").map((r,i)=>{let [title,en,type,details="",next=""]=r.split("|");return {id:i+1,title,en,type,items:details.split(";").filter(Boolean),next:Number(next)||0,group:groups.findIndex(g=>i+1>=g[2]&&i+1<=g[3])}});
if(typeof module!=="undefined")module.exports={screens,groups};

;
const $=q=>document.querySelector(q), esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const qaMode=new URLSearchParams(location.search).get("qa")==="1", qaStorage=new Map();
const get=(k,d)=>{try{return JSON.parse(qaMode?qaStorage.get(k):localStorage.getItem(k))??d}catch{return d}}, set=(k,v)=>{try{const json=JSON.stringify(v);qaMode?qaStorage.set(k,json):localStorage.setItem(k,json)}catch{}};
let state={id:1,search:"",cart:get("so-cart",[]),favorites:get("so-fav",[]),balance:get("so-wallet",0),game:get("so-game","Magic Chess: Go Go"),package:"100 เครดิต",price:49,checkin:get("so-checkin",false),theme:get("so-theme","light")};
const games=["Magic Chess: Go Go","RoV","Free Fire","PUBG Mobile","Genshin Impact","Honkai: Star Rail","Mobile Legends","Call of Duty Mobile"];
const colors=[["#143b9c","#6196ff"],["#5129a6","#a984f6"],["#793e15","#ec9d38"],["#1b695f","#44b2a7"],["#7f344d","#e68d9d"],["#2a4268","#8ca6b6"]];
const idLink=(id,label,cls="")=>`<a href="#${id}" class="${cls}">${esc(label)}</a>`;
const button=(label,act="demo",cls="primary")=>`<button type="button" class="${cls}" data-action="${esc(act)}">${esc(label)}</button>`;
const go=(id,label,cls="primary")=>idLink(id,label,cls);
const section=(title,html,link=0)=>`<section class="section"><div class="sectionhead"><h2>${esc(title)}</h2>${link?idLink(link,"ดูทั้งหมด"):''}</div>${html}</section>`;
const panel=(html,cl="")=>`<div class="panel ${cl}">${html}</div>`;
const note=msg=>`<div class="notice">${esc(msg)}</div>`;
const art=(label,i=0,cl="")=>`<div class="art ${cl}" style="--a:${colors[i%colors.length][0]};--b:${colors[i%colors.length][1]}"><strong>${esc(label)}</strong><small>SOCIAL<span>ONE</span></small></div>`;
const money=n=>"฿"+Number(n).toLocaleString("th-TH",{minimumFractionDigits:2,maximumFractionDigits:2});
const fields=items=>items.map(x=>{let type=x.includes("รหัสผ่าน")?"password":x.includes("อีเมล")?"email":x.includes("จำนวน")||x.includes("Markup")?"number":x.includes("ไฟล์แนบ")?"file":"text";return `<div class="field"><label>${esc(x)}</label>${/รายละเอียด|ข้อความ|หมายเหตุ|description/i.test(x)?`<textarea placeholder="${esc(x)}"></textarea>`:`<input type="${type}" placeholder="${esc(x)}" ${type==="number"?'min="0"':''}>`}</div>`}).join("");
const kv=(a,b)=>`<div class="kv"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`;
const stat=(title,val,sub="ข้อมูลตัวอย่าง")=>`<div class="stat"><p>${esc(title)}</p><strong>${esc(val)}</strong><span class="muted mini">${esc(sub)}</span></div>`;
const status=(s,i=0)=>`<span class="status ${i===1?"wait":i===2?"off":""}">${esc(s)}</span>`;
const chips=(arr)=>`<div class="chips">${arr.map((x,i)=>`<button class="chip ${i===0?"active":""}" data-filter="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
const toolbar=(label="ค้นหารายการ",add=false)=>`<div class="toolbar"><input class="localfilter" aria-label="${esc(label)}" placeholder="${esc(label)}"><div class="fieldrow"><select class="sorter" aria-label="เรียงตาม"><option>ล่าสุด</option><option>ชื่อ A–Z</option></select>${add?button("เพิ่มรายการ","add"):''}</div></div>`;
const marketIds=[6,13,18,22,26], marketIcons=["🎮","◎","♙","▣","◇"];
function card(name,i,next,kind="") {let isgame=kind==="game", subtitle=isgame?"เลือกแพ็กเกจเติมเกม":kind==="affiliate"?"ดูข้อเสนอจากพันธมิตร":kind==="listing"?"ประกาศตัวอย่าง · ติดต่อภายนอก":"รายละเอียดและข้อมูลตัวอย่าง";return `<article class="card filteritem" data-name="${esc(name)}" data-cat="${esc(kind)}">${art(name,i)}<div class="cardbody"><h3>${esc(name)}</h3><p class="muted mini">${subtitle}</p><div class="toolbar" style="margin:4px 0 0"><a href="#${next}" class="primary" ${isgame?'data-game="'+esc(name)+'"':''}>${isgame?"เติมเกม":kind==="affiliate"?"ดูสินค้า":"ดูรายละเอียด"}</a>${button(state.favorites.includes(name)?"♥":"♡","fav:"+name,"iconbtn")}</div></div></article>`}
function cards(names,next,kind="",g="grid"){return `<div class="${g}">${names.map((n,i)=>card(n,i,next,kind)).join("")}</div>`}
function marketcards(){return `<div class="grid five">${marketIds.map((id,i)=>`<a class="marketcard" href="#${id}"><span>${marketIcons[i]}</span>${esc(groups[i+1][0])}</a>`).join("")}</div>`}
function header(){const navs=[6,13,18,22,26,3,54,61];$("#header").innerHTML=`<div class="top"><button class="iconbtn mobilemenu" data-action="menu" aria-label="เปิดรายการหน้า">☰</button><a class="brand" href="#1"><i>✚</i>Social<b>One</b></a><form class="topsearch" id="global-search"><span>⌕</span><input name="q" aria-label="ค้นหาทั่วทั้งเว็บไซต์" placeholder="ค้นหาเกม บริการ และสินค้า" value="${esc(state.search)}"></form><div class="topright"><a class="primary" href="#45" title="Wallet">▤ <span class="walletlabel">${money(state.balance)}</span></a><a class="iconbtn" href="#40" aria-label="การแจ้งเตือน">♧</a><a class="iconbtn" href="#48" aria-label="ตะกร้า">🛒${state.cart.length?'<b>'+state.cart.length+'</b>':''}</a><button class="iconbtn lang" data-action="language">🇹🇭 ไทย</button><button class="iconbtn" data-action="theme" aria-label="สลับธีม">${state.theme==="dark"?"☾":"☼"}</button><a class="iconbtn" href="#37" aria-label="บัญชีของฉัน">◉ <span class="profiletext">บัญชีของฉัน</span></a></div></div><nav class="marketnav">${navs.map((id,i)=>`<a href="#${id}" class="${screens[state.id-1].group===screens[id-1].group&&state.id!==1?"active":""}">${i<5?marketIcons[i]+" ":""}${esc(id===6?"เติมเกม":id===13?"บริการโซเชียล":id===18?"ไอดีเกม":id===22?"อุปกรณ์เกมมิ่ง":id===26?"สมาชิกดิจิทัล":id===54?"ข่าวสาร":id===61?"ช่วยเหลือ":"โปรโมชั่น")}</a>`).join("")}<a href="#72">⚙ ผู้ดูแล</a></nav>`}
function sidebar(){const current=screens[state.id-1];$("#sidebar").innerHTML=`<div class="sidehead"><strong>รายการหน้าจอ</strong><span class="tag">106 หน้า</span><button class="iconbtn mobilemenu" data-action="menu" aria-label="ปิดเมนู">×</button></div><input class="sidefilter" id="screen-search" placeholder="ค้นหาหน้าจอ / ID" aria-label="ค้นหาหน้าจอ">${groups.map((g,i)=>`<details class="group" ${current.group===i?"open":""}><summary>${esc(g[4])} ${esc(g[0])} <span class="muted mini">(${g[3]-g[2]+1})</span></summary>${screens.slice(g[2]-1,g[3]).map(s=>`<a class="sidelink ${s.id===state.id?"active":""}" href="#${s.id}" data-screen="${esc(s.id+" "+s.title+" "+s.en)}"><span>${String(s.id).padStart(3,"0")}</span>${esc(s.title)}</a>`).join("")}</details>`).join("")}<div class="sidefoot">Master V4 · HTML/CSS Mockup<br>ข้อมูลทดสอบ · ไม่เชื่อมต่อ API</div>`}
function bottom(){const x=[[1,"⌂","หน้าแรก"],[6,"▦","ตลาด"],[38,"♡","รายการโปรด"],[50,"▤","คำสั่งซื้อ"],[37,"◉","บัญชี"]];$("#bottom").innerHTML=x.map(a=>`<a href="#${a[0]}" class="${state.id===a[0]?"active":""}"><span>${a[1]}</span>${a[2]}</a>`).join("")}
function table(s,admin=false){const cols=s.items.length?s.items:["รายการ","รายละเอียด","สถานะ"];const statuses=["สำเร็จ","รอตรวจสอบ","พร้อมใช้งาน"];let names=s.id===78?["24term","24Social","24term"]:s.id===79?games.slice(0,5):s.id===75?["demo_user","sample_member","test_customer"]:s.id===76?["Admin","Customer","Support"]:s.id===82?["Social content promotion","Content support","Platform service"]:s.id===83?["ประกาศ RoV","ประกาศ Free Fire","ประกาศ PUBG"]:s.id===84?["Keyboard","Gaming mouse","Headset"]:s.id===85?["Streaming","AI","Productivity"]:s.id===86?["พันธมิตร A","พันธมิตร B","พันธมิตร C"]:s.id===94?["ข่าวเกม","ประกาศระบบ","กิจกรรม"]:s.id===100?["เข้าสู่ระบบ","แก้ไขรายการ","อัปเดตการตั้งค่า"]:["ตัวอย่าง A","ตัวอย่าง B","ตัวอย่าง C","ตัวอย่าง D"];let rows=names.map((name,i)=>`<tr class="filteritem" data-name="${esc(name)}">${cols.map((c,j)=>`<td>${/สถานะ|ผลลัพธ์|ผลตรวจ/.test(c)?status(statuses[i%3],i%3):j===0?esc(/เลข|รหัส/.test(c)?"SO-"+String(1001+i):name):/ราคา|ยอด|เครดิต|Debits|Credits/.test(c)?money(49+i*30):/วันที่|เวลา|หมดอายุ|อัปเดต/.test(c)?"15 ธ.ค. 2569":/ลูกค้า|ผู้ใช้|ผู้รับผิดชอบ/.test(c)?"demo_user":/Provider/.test(c)?(i%2?"24Social":"24term"):esc(["","ข้อมูลตัวอย่าง","รายการทดสอบ","พร้อมใช้งาน"][j%4])}</td>`).join("")}<td>${s.next?go(s.next,"รายละเอียด","ghost"):button(admin?"แก้ไข":"ดูรายละเอียด",admin?"edit":"demo","ghost")}</td></tr>`).join("");return panel(toolbar("ค้นหาในรายการ",admin)+`<div class="tablewrap"><table><thead><tr>${cols.map(c=>"<th>"+esc(c)+"</th>").join("")}<th>จัดการ</th></tr></thead><tbody>${rows}</tbody></table></div><div class="toolbar" style="margin:14px 0 0"><span class="muted mini">แสดง ${names.length} รายการตัวอย่าง</span>${button("หน้า 1","demo","ghost")}</div>`)}
function chart(title){return panel(`<h3>${esc(title)}</h3><div class="chartbars">${[36,65,42,80,53,86,68,94,65,81,75,97].map(x=>'<div style="height:'+x+'%"></div>').join("")}</div><div class="toolbar" style="margin:10px 0 0"><span class="muted mini">ม.ค.</span><span class="muted mini">ข้อมูลจำลอง</span><span class="muted mini">ธ.ค.</span></div>`)}
function form(s,auth=false){const label=auth?(s.id===29?"เข้าสู่ระบบ":s.id===30?"สมัครสมาชิก":"ดำเนินการต่อ"):s.id===20?"บันทึกข้อความตัวอย่าง":s.id===21?"ส่งรายงานตัวอย่าง":s.id===46?"ดำเนินการเติมเครดิตทดสอบ":"บันทึกและดำเนินการ";return panel(`<form data-next="${s.next||0}" data-form="${s.id}">${auth?'<a href="#1" class="brand">Social<b>One</b></a><h2>'+esc(s.title)+'</h2>':""}${fields(s.items)}${s.id===29?'<div class="toolbar"><label><input type="checkbox"> จดจำฉัน</label><a href="#31">ลืมรหัสผ่าน?</a></div>':""}${[20,21,46,67].includes(s.id)?note("แบบฟอร์มจำลอง ไม่ส่งข้อมูลออกจากเว็บไซต์"):""}<button class="primary" type="submit">${label}</button>${auth?'<div class="spacer"></div><div class="muted mini">ยังไม่มีบัญชี? <a href="#30" style="color:var(--blue)">สมัครสมาชิก</a> · <a href="#29">เข้าสู่ระบบ</a></div>':""}</form>`,auth?"auth":"")}
function article(s){return panel(`<div class="article">${art(s.title,1)}${s.items.map(x=>`<section><h2>${esc(x)}</h2><p>ตัวอย่างโครงสร้างเนื้อหาของ SocialOne สำหรับ ${esc(x)} — เนื้อหาจริงจะเพิ่มเติมและตรวจสอบก่อนเปิดให้บริการ</p></section>`).join("")}${go(s.next||1,"กลับไปยังหน้าที่เกี่ยวข้อง","ghost")}</div>`)}
function render(s){let t=s.type,id=s.id;
switch(t){
case "home":return `<section class="hero"><div><span class="tag" style="background:#ffffff22;color:white">SocialOne Marketplace</span><h1>ทุกโลกดิจิทัล<br>ครบ จบ ในที่เดียว</h1><p>เติมเกม บริการโซเชียล ไอดีเกม อุปกรณ์เกมมิ่ง และสมาชิกดิจิทัล</p>${go(6,"เริ่มเติมเกม")}</div><div class="hero-art"><div class="gamepad">🎮</div><span>PLAY · CONNECT</span></div></section>${section("เลือกตลาดที่คุณสนใจ",marketcards())}${section("เกมยอดนิยม",cards(games.slice(0,4),7,"game","grid four"),6)}${section("โปรโมชั่นและข่าวสาร",`<div class="grid">${card("โปรโมชั่นประจำสัปดาห์",1,4)}${card("อัปเดตเกมใหม่",3,55)}${card("กิจกรรม SocialOne",4,59)}</div>`,3)}`;
case "games":return toolbar("ค้นหาชื่อเกม")+chips(["ทั้งหมด","ยอดนิยม","เกมมือถือ","รายการโปรด"])+cards(games,7,"game","grid four");
case "favorites":return state.favorites.length?cards(state.favorites,7,"game","grid four"):panel(`<div class="empty"><div class="big">♡</div><h2>ยังไม่มีรายการโปรด</h2><p class="muted">บันทึกเกมหรือสินค้าที่คุณสนใจเพื่อกลับมาดูภายหลัง</p>${go(6,"เลือกดูเกม")}</div>`);
case "search":{let q=state.search.toLowerCase();let result=screens.filter(x=>!q||(x.title+" "+x.en).toLowerCase().includes(q));let gs=games.filter(x=>!q||x.toLowerCase().includes(q));return `<div class="filterlayout"><div class="panel filters"><h3>ตัวกรอง</h3><div><b>ประเภทผลลัพธ์</b>${groups.slice(0,6).map(g=>'<div><label><input type="checkbox" checked> '+esc(g[0])+'</label></div>').join("")}</div><div class="field"><label>ช่วงราคา</label><input type="range"></div>${button("ใช้ตัวกรอง","demo")}</div><div>${chips(["ทั้งหมด","เกม","บริการ","ข่าวสาร"])}<p class="muted" style="margin-bottom:15px">ผลการค้นหา ${state.search?'“'+esc(state.search)+'”':''} · ${result.length+gs.length} รายการ</p>${gs.length?cards(gs.slice(0,4),7,"game","grid four"):""}${panel(result.slice(0,106).map(r=>`<div class="kv"><div><strong>${esc(r.title)}</strong><div class="muted mini">${esc(r.en)}</div></div>${go(r.id,"เปิดหน้า","ghost")}</div>`).join("")||"ไม่พบผลการค้นหา")}</div></div>`}
case "catalog":{let kind=id===18?"listing":[22,26].includes(id)?"affiliate":"";return (id===18?note("ประกาศจำลองเท่านั้น · ไม่มีระบบรับชำระเงินสำหรับการซื้อขายไอดีเกม"):id===22||id===26?note("Affiliate / Referral · รายการตัวอย่างสำหรับตรวจสอบ UI"):id===13?note("รายการตัวอย่าง · ยังไม่เชื่อมต่อ 24Social"):"")+toolbar()+chips(["ทั้งหมด","แนะนำ","ล่าสุด"])+cards(s.items,s.next||1,kind,"grid four")}
case "services":return note("โครงสร้างรายการบริการ Social Media แบบจำลอง ไม่ได้เชื่อมต่อ API")+toolbar("ค้นหาบริการ")+chips(["ทั้งหมด","YouTube","TikTok","Facebook","Instagram"])+cards(["Content Promotion","Video Content Support","Creator Campaign","Platform Marketing"],15,"","grid");
case "detail":{let item=s.items[0]||s.title;return `<div class="split">${panel(art(item,s.id%6,"detailhero")+section("รายละเอียด",s.items.slice(1).map(x=>kv(x,"ข้อมูลตัวอย่าง")).join("")))}${panel(`<span class="tag">ตัวอย่าง</span><div class="spacer"></div><h2>${esc(item)}</h2><p class="muted" style="margin:10px 0">รายละเอียดและเงื่อนไขของรายการ จะใช้ข้อมูลจริงเมื่อเชื่อมต่อระบบ</p>${id===19?note("การติดต่อและซื้อขายเกิดขึ้นภายนอก SocialOne"):id===23||id===27?note("ข้อเสนอจากพันธมิตร (จำลอง)"):""}${go(s.next||1,id===19?"ติดต่อผู้ลงประกาศ":id===23?"ดูข้อเสนอร้านค้า":id===27?"เปรียบเทียบแพ็กเกจ":id===15?"ส่งคำขอบริการ":"ดูรายการที่เกี่ยวข้อง")}`)}`;}
case "game":return note("ข้อมูลแพ็กเกจและราคาเป็นตัวอย่างสำหรับ Mockup ไม่ใช่ผลจาก API 24term")+`<div class="split"><div>${panel(art(state.game,0,"detailhero")+section("ข้อมูลบัญชีเกม",`<div class="field"><label>หมายเลข UID</label><input id="uid" placeholder="กรอก UID สำหรับทดสอบ"></div>${go(8,"วิธีค้นหา UID","ghost")}`))}${section("เลือกแพ็กเกจ",`<div class="grid">${[49,99,199,299,499,999].map((p,i)=>`<button class="panel pkg ${i===0?"active":""}" data-package="${(i+1)*100} เครดิต" data-price="${p}" style="text-align:left;cursor:pointer"><h3>${(i+1)*100} เครดิต</h3><p class="price">${money(p)}</p></button>`).join("")}</div>`)}</div>${panel(`<h2>สรุปรายการเติมเกม</h2>${kv("เกม",state.game)}<div class="kv"><span>แพ็กเกจ</span><strong id="selected-package">${esc(state.package)}</strong></div><div class="kv"><span>ยอดชำระทดสอบ</span><strong class="price" id="game-price">${money(state.price)}</strong></div><div class="spacer"></div>${button("เพิ่มลงตะกร้า","addcart")} ${go(9,"ตรวจสอบรายการ","ghost")}` )}</div>`;
case "review":return panel(`<h2>ตรวจสอบข้อมูลก่อนยืนยัน</h2>${kv("เกม",state.game)}${kv("UID","ตัวอย่าง")}${kv("แพ็กเกจ",state.package)}${kv("ยอดชำระ (ทดสอบ)",money(state.price))}<div class="spacer"></div>${go(s.next,"ยืนยันรายการทดสอบ")} ${go(7,"แก้ไข","ghost")}`);
case "status":{let symbol=[11].includes(id)?"✓":[10].includes(id)?"◷":[103].includes(id)?"□":[105].includes(id)?"⊘":"!";return panel(`<div class="empty"><div class="big">${symbol}</div><h2>${esc(s.items[0])}</h2><p class="muted">${esc(s.items[1])}</p>${go(s.next||1,id===35?"เข้าสู่ระบบใหม่":"ไปยังหน้าที่เกี่ยวข้อง")}${id===10?' <a href="#11" class="ghost">จำลองสำเร็จ</a> <a href="#12" class="ghost">จำลองล้มเหลว</a>':''}</div>`)}
case "reviews":return panel(`<div class="split"><div><span class="muted">คะแนนเฉลี่ยตัวอย่าง</span><div class="price" style="font-size:45px">— / 5</div><span style="color:#e2a72b;font-size:24px">☆☆☆☆☆</span><p class="muted">ยังไม่มีรีวิวจริง</p></div><div>${[5,4,3,2,1].map(n=>kv(n+" ดาว","—")).join("")}</div></div>${section("รีวิวจากลูกค้า",chips(["ทั้งหมด","เติมเกม","บริการโซเชียล"])+[1,2,3].map(n=>'<div class="kv"><div><strong>ผู้ใช้ตัวอย่าง '+n+'</strong><p class="muted mini">ข้อความรีวิวตัวอย่างสำหรับทดสอบการแสดงผล</p></div><span style="color:#e2a72b">☆☆☆☆☆</span></div>').join(""))}`);
case "auth":return form(s,true);
case "form":return `<div class="split">${form(s)}${panel("<h3>ข้อควรทราบ</h3><p class='muted' style='margin:10px 0'>นี่คือฟอร์มต้นแบบเพื่อทดสอบการจัดวางและขั้นตอนผู้ใช้ ไม่มีการส่งข้อมูลจริง</p>"+go(61,"ศูนย์ช่วยเหลือ","ghost"))}</div>`;
case "article":return article(s);
case "table":return table(s);
case "admin":return table(s,true);
case "compare":return panel(`<div class="tablewrap"><table><thead><tr><th>เปรียบเทียบ</th><th>ตัวเลือก A</th><th>ตัวเลือก B</th><th>ตัวเลือก C</th></tr></thead><tbody>${s.items.map(x=>'<tr><th>'+esc(x)+'</th><td>ข้อมูลตัวอย่าง</td><td>ข้อมูลตัวอย่าง</td><td>ข้อมูลตัวอย่าง</td></tr>').join("")}<tr><th>ดูรายละเอียด</th>${[1,2,3].map(()=>'<td>'+go(s.next,"ดูข้อเสนอ","ghost")+'</td>').join("")}</tr></tbody></table></div>`);
case "dashboard":return `<div class="hero" style="min-height:185px"><div><h1>สวัสดี สมาชิก SocialOne</h1><p>บัญชีและรายการของคุณ</p>${go(37,"จัดการบัญชี")}</div><div class="hero-art"><div class="gamepad">◉</div></div></div>${section("ภาพรวมของฉัน",'<div class="stats">'+stat("เครดิตทดสอบ",money(state.balance))+stat("รายการในตะกร้า",state.cart.length)+stat("รายการโปรด",state.favorites.length)+'</div>')}${section("ทางลัดบัญชี",'<div class="grid">'+[45,50,38,40,41,42,43,44,63].map(x=>idLink(x,screens[x-1].title,"marketcard")).join("")+'</div>')}`;
case "account":return `<div class="split">${panel('<h2>โปรไฟล์ของฉัน</h2><div class="spacer"></div><form data-next="0">'+fields(["ชื่อที่แสดง","อีเมล","เบอร์โทรศัพท์"])+ '<button class="primary">บันทึกข้อมูลตัวอย่าง</button></form>')}${panel('<h2>การตั้งค่า</h2>'+["ความปลอดภัยและรหัสผ่าน","ภาษาและภูมิภาค","โหมดการแสดงผล","การแจ้งเตือน","ความเป็นส่วนตัว"].map((x,i)=>'<div class="kv"><span>'+x+'</span>'+button("ตั้งค่า",i===2?"theme":i===1?"language":"demo","ghost")+'</div>').join(""))}</div>`;
case "notifications":return panel(["รายการทดสอบ","แจ้งเตือนกิจกรรม","อัปเดตระบบ"].map((x,i)=>`<div class="kv"><div><strong>${esc(x)}</strong><p class="muted mini">ตัวอย่างการแจ้งเตือน · วันนี้</p></div>${button("อ่านแล้ว","read","ghost")}</div>`).join(""));
case "loyalty":return panel('<h2>ระดับสมาชิก</h2><div class="spacer"></div><div class="stats">'+stat("คะแนนสะสม","0")+stat("ระดับสมาชิก","Basic")+stat("สิทธิพิเศษ","ตัวอย่าง")+'</div>'+section("สิทธิพิเศษ",cards(["คูปองสมาชิก","โบนัสคะแนน","กิจกรรม VIP"],42)));
case "referral":return panel('<h2>แชร์รหัสแนะนำเพื่อน</h2><p class="muted">รหัสจำลองสำหรับทดสอบหน้าจอ</p><div class="spacer"></div><div class="kv"><strong>SO-DEMO</strong>'+button("คัดลอก","copy:SO-DEMO")+'</div><div class="spacer"></div><div class="stats">'+stat("เพื่อนที่แนะนำ","0")+stat("รางวัล","฿0.00")+'</div>');
case "checkin":return panel('<h2>เช็กอินประจำวัน</h2><div class="spacer"></div><div class="week">'+Array.from({length:7},(_,i)=>'<div class="day '+(i===0&&state.checkin?"selected":"")+'">วันที่ '+(i+1)+'<div>☆</div></div>').join("")+'</div><div class="spacer"></div>'+button(state.checkin?"เช็กอินแล้ว":"เช็กอินวันนี้","checkin"));
case "wallet":return `<div class="hero" style="min-height:180px"><div><span>ยอดเครดิตทดสอบ</span><h1>${money(state.balance)}</h1><p>ไม่มีเงินจริงหรือการเชื่อมต่อระบบชำระเงิน</p>${go(46,"เติมเครดิตทดสอบ")}</div></div>${section("ธุรกรรมและเครดิต",'<div class="grid">'+[52,53,50].map(x=>idLink(x,screens[x-1].title,"marketcard")).join("")+'</div>')}`;
case "payment":return panel(note("โหมดจำลองเท่านั้น ไม่รับชำระเงินจริง")+ '<h2>เลือกวิธีชำระเงินทดสอบ</h2><div class="spacer"></div><label class="field"><span><input type="radio" name="pay" checked> Test Wallet</span></label><label class="field"><span><input type="radio" name="pay"> จำลองการเติมเครดิต</span></label>'+button("ยืนยันการชำระเงินตัวอย่าง","pay"));
case "cart":return `<div class="split">${panel(state.cart.length?state.cart.map((x,i)=>`<div class="kv"><div><h3>${esc(x.game)}</h3><p class="muted mini">${esc(x.package)}</p></div><div><b>${money(x.price)}</b> ${button("ลบ","remove:"+i,"ghost")}</div></div>`).join(""):'<div class="empty"><div class="big">🛒</div><h2>ตะกร้าของคุณว่าง</h2>'+go(6,"เลือกเกมเพื่อเติม")+'</div>')}${panel('<h2>สรุปคำสั่งซื้อ</h2>'+kv("จำนวนรายการ",state.cart.length)+kv("ยอดรวม",money(total()))+'<div class="spacer"></div>'+go(49,"ตรวจสอบคำสั่งซื้อ"))}</div>`;
case "checkout":return `<div class="split">${panel('<h2>รายการสินค้า</h2>'+ (state.cart.length?state.cart.map(x=>kv(x.game+" · "+x.package,money(x.price))).join(""):"<p class='muted'>ยังไม่มีสินค้าในตะกร้า</p>")+'<div class="spacer"></div>'+fields(["คูปองส่วนลด"]))}${panel('<h2>ยอดชำระทดสอบ</h2>'+kv("ยอดรวม",money(total()))+kv("ส่วนลด","฿0.00")+'<div class="spacer"></div>'+go(47,"ชำระเงินทดสอบ"))}</div>`;
case "tracking":return panel('<span class="tag">SO-DEMO-001</span><h2 style="margin:15px 0">ติดตามคำสั่งซื้อ</h2>'+["รับคำสั่งซื้อ","ตรวจสอบข้อมูล","กำลังดำเนินการ","เสร็จสมบูรณ์"].map((x,i)=>kv(x,i<2?"✓ ตัวอย่าง":i===2?"กำลังรอ":"—")).join("")+'<div class="spacer"></div>'+go(64,"แจ้งปัญหา","ghost"));
case "calendar":return panel('<div class="sectionhead"><h2>ธันวาคม 2569</h2><span class="tag">ตัวอย่าง</span></div><div class="week">'+["จ","อ","พ","พฤ","ศ","ส","อา"].map(x=>'<div class="day muted">'+x+'</div>').join("")+Array.from({length:31},(_,i)=>'<a href="#59" class="day '+([5,14,25].includes(i)?"selected":"")+'">'+(i+1)+'</a>').join("")+'</div>');
case "help":return panel('<h2>วันนี้ให้เราช่วยอะไรคุณ?</h2><div class="spacer"></div><input placeholder="ค้นหาวิธีแก้ไขปัญหา">'+section("หัวข้อช่วยเหลือ",'<div class="grid">'+[8,62,50,45,64,63].map(x=>go(x,screens[x-1].title,"marketcard")).join("")+'</div>'));
case "faq":return panel(["เติมเกมอย่างไร","ตรวจสอบ UID อย่างไร","ตรวจสอบคำสั่งซื้อได้ที่ไหน","ขอคืนเครดิตอย่างไร","ติดต่อเจ้าหน้าที่อย่างไร"].map(x=>'<details class="group"><summary>'+x+'</summary><p class="muted" style="padding:10px">ข้อมูลตัวอย่างของคำตอบ จะอัปเดตจากฝ่ายดูแลระบบก่อนเปิดให้บริการจริง</p></details>').join(""));
case "chat":return panel('<div class="sectionhead"><h2>คำร้อง SO-TICKET-001</h2>'+status("เปิดคำร้อง",1)+'</div><div id="messages"><div class="chatbubble">สวัสดีครับ มีอะไรให้ช่วยเหลือครับ</div><div class="chatbubble mine">ขอสอบถามสถานะคำสั่งซื้อ (ตัวอย่าง)</div></div><form data-form="chat"><div class="fieldrow"><input name="msg" placeholder="พิมพ์ข้อความตัวอย่าง" required><button class="primary">ส่ง</button></div></form>');
case "adminDashboard":return `<div class="stats">${stat("คำสั่งซื้อ","0")}${stat("ลูกค้า","0")}${stat("ยอดเงินทดสอบ","฿0.00")}${stat("Provider","2","24term / 24Social · จำลอง")}${stat("คำร้องเปิดอยู่","0")}${stat("บริการที่เผยแพร่","—")}</div>${section("ภาพรวมการดำเนินงาน",`<div class="split">${chart("แนวโน้มคำสั่งซื้อ (จำลอง)")}${panel('<h3>สถานะระบบ</h3>'+kv("API","ยังไม่เชื่อมต่อ")+kv("ฐานข้อมูล","Mockup")+kv("การชำระเงิน","TEST")+go(101,"ตรวจสอบระบบ","ghost"))}</div>`)}${section("จัดการระบบ",'<div class="grid four">'+[73,75,77,79,88,89,94,98].map(x=>go(x,screens[x-1].title,"marketcard")).join("")+'</div>')}`;
case "adminDetail":return panel(note("ฟอร์มจำลอง ไม่เปลี่ยนแปลงระบบจริง")+'<form data-next="0">'+fields(s.items)+'<button class="primary">บันทึกการตั้งค่าตัวอย่าง</button></form>');
case "providers":return `<div class="grid">${["24term","24Social"].map(x=>panel('<h2>'+x+'</h2><div class="spacer"></div>'+status("ไม่เชื่อมต่อ API",2)+kv("การเชื่อมต่อ","Mockup")+kv("ข้อมูลล่าสุด","ยังไม่ได้ Sync")+fields(["API endpoint"]) +button("จำลองการ Sync","sync")+' '+go(78,"ประวัติ","ghost"))).join("")}</div>`;
case "finance":return '<div class="stats">'+stat("รายรับทดสอบ","฿0.00")+stat("ค่าใช้จ่ายทดสอบ","฿0.00")+stat("คืนเครดิต","฿0.00")+'</div>'+section("รายงานภาพรวม",chart("ธุรกรรม — แผนภูมิจำลอง"))+section("รายละเอียด",'<div class="grid">'+[90,91,52].map(x=>go(x,screens[x-1].title,"marketcard")).join("")+'</div>');
case "health":return panel(["Web UI","API 24term","API 24Social","Database","Payment","Notification"].map((x,i)=>'<div class="kv"><strong>'+x+'</strong>'+status(i===0?"Mockup พร้อมใช้งาน":"ไม่เชื่อมต่อ",i===0?0:2)+'</div>').join(""));
default:return panel("<p>Mockup</p>");
}}
function total(){return state.cart.reduce((sum,x)=>sum+Number(x.price),0)}
function show(id){const previous=state.id;$("#sidebar").classList.remove("open");state.id=Number(id)||1;if(state.id<1||state.id>106)state.id=104;const s=screens[state.id-1],g=groups[s.group];document.title=s.title+" | SocialOne";document.documentElement.dataset.theme=state.theme;header();sidebar();bottom();$("#main").innerHTML=`<div class="crumb"><a href="#1">SocialOne</a> / ${esc(g[0])} / ${esc(s.title)}</div>${s.id===1?"":`<div class="pagehead"><div><h1>${esc(s.title)}</h1><p class="muted">${esc(s.en)}</p></div><span class="tag">หน้า ${String(s.id).padStart(3,"0")} / 106</span></div>`}${render(s)}`;if(previous!==state.id)window.scrollTo({top:0,left:0,behavior:"instant"})}
function toast(msg){const e=$("#toast");e.textContent=msg;e.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.classList.remove("show"),2400)}
function route(){show(location.hash.slice(1)||1)}window.addEventListener("hashchange",route);
document.addEventListener("click",e=>{const a=e.target.closest("[data-game]");if(a){state.game=a.dataset.game;set("so-game",state.game)}const p=e.target.closest("[data-package]");if(p){state.package=p.dataset.package;state.price=Number(p.dataset.price);document.querySelectorAll(".pkg").forEach(n=>n.classList.remove("active"));p.classList.add("active");const pack=$("#selected-package");if(pack)pack.textContent=state.package;const el=$("#game-price");if(el)el.textContent=money(state.price)}});

document.addEventListener("input",e=>{if(e.target.id==="screen-search"){let v=e.target.value.toLowerCase();document.querySelectorAll("#sidebar .group").forEach(g=>{let matched=0;g.querySelectorAll(".sidelink").forEach(a=>{let ok=a.dataset.screen.toLowerCase().includes(v);a.classList.toggle("hidden",!ok);if(ok)matched++});g.classList.toggle("hidden",!!v&&!matched);if(v&&matched)g.open=true})}if(e.target.classList.contains("localfilter")){let q=e.target.value.toLowerCase();document.querySelectorAll(".filteritem").forEach(n=>n.classList.toggle("hidden",!n.dataset.name.toLowerCase().includes(q)))}});
document.addEventListener("change",e=>{if(e.target.classList.contains("sorter")){const items=[...document.querySelectorAll(".filteritem")];if(e.target.selectedIndex===1)items.sort((a,b)=>a.dataset.name.localeCompare(b.dataset.name));items.forEach(n=>n.parentNode.appendChild(n))}});
route();

;
/* Shared SocialOne navigation and footer. Storefront and administration share the same shell. */
const shellChevron=()=>'<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const shellLink=(id,label,icon,extra='')=>`<a class="shell-menu-item" href="#${id}">${ico(icon,19)}<span>${esc(label)}</span>${extra}</a>`;
const shellAction=(action,label,icon)=>`<button type="button" class="shell-menu-item" data-action="${action}">${ico(icon,19)}<span>${esc(label)}</span></button>`;
function renderAppBar(){
  const admin=state.id>=72&&state.id<=102;
  const accountActive=state.id>=29&&state.id<=53;
  const moreActive=(state.id>=54&&state.id<=71)||admin;
  $("#header").innerHTML=`<div class="appbar"><div class="appbar-inner">
    <div class="appbar-identity">${brand()}${admin?'<span class="appbar-admin-name">ศูนย์จัดการ</span>':''}</div>
    <form id="global-search" class="appbar-search" role="search">
      ${ico("search",20)}<input name="q" aria-label="ค้นหาทั่วทั้งเว็บไซต์" placeholder="ค้นหาเกม บริการ และสินค้า" value="${esc(state.search)}" autocomplete="off"><button type="submit" aria-label="ค้นหา">ค้นหา</button>
    </form>
    <div class="appbar-actions">
      <button type="button" class="appbar-icon appbar-mobile-search" data-shell-search aria-label="เปิดช่องค้นหา">${ico("search",22)}</button>
      ${admin?'<button class="appbar-admin-nav" type="button" data-action="menu" aria-label="เปิดเมนูจัดการระบบ">'+ico("grid",20)+'<span>จัดการ</span></button><a class="appbar-return" href="#1">'+ico("home",19)+'<span>กลับหน้าร้าน</span></a>':'<a class="appbar-icon appbar-cart'+(state.id===48?' current':'')+'" href="#48" aria-label="ตะกร้าสินค้า">'+ico("cart",22)+(state.cart.length?'<span class="appbar-count">'+state.cart.length+'</span>':'')+'</a>'}
      <details class="appbar-menu account-menu">
        <summary class="appbar-account ${accountActive?"current":""}" aria-label="เมนูบัญชี">${ico("user",20)}<span>บัญชี</span>${shellChevron()}</summary>
        <div class="shell-popover account-popover">
          <div class="shell-account-intro"><div class="shell-avatar">${ico("user",24)}</div><div><strong>บัญชีของฉัน</strong><small>พื้นที่ทดลองใช้งาน</small></div></div>
          <a class="shell-signin" href="#29">เข้าสู่ระบบ</a>
          <div class="shell-menu-group">${shellLink(36,"ภาพรวมบัญชี","user")}${shellLink(50,"คำสั่งซื้อ","order")}${shellLink(45,"กระเป๋าเงิน","wallet",'<b class="shell-amount">'+money(state.balance)+'</b>')}${shellLink(38,"รายการโปรด","heart")}${shellLink(40,"การแจ้งเตือน","bell")}</div>
        </div>
      </details>
      <span class="appbar-separator"></span>
      <details class="appbar-menu more-menu">
        <summary class="appbar-more ${moreActive?"current":""}" aria-label="เมนูเพิ่มเติม">${ico("menu",22)}<span>เมนู</span></summary>
        <div class="shell-popover more-popover">
          <div class="shell-menu-group"><div class="shell-menu-heading">ข้อมูลและช่วยเหลือ</div>${shellLink(54,"ข่าวสารและกิจกรรม","news")}${shellLink(61,"ศูนย์ช่วยเหลือ","help")}${shellLink(67,"ติดต่อเรา","social")}</div>
          <div class="shell-menu-group"><div class="shell-menu-heading">การตั้งค่า</div>${shellAction("language","ภาษาไทย","globe")}${shellAction("theme",state.theme==="dark"?"โหมดสว่าง":"โหมดมืด",state.theme==="dark"?"sun":"moon")}</div>
          <div class="shell-menu-group"><div class="shell-menu-heading">พื้นที่ทดลอง</div>${shellLink(72,"ศูนย์จัดการระบบ","shield")}${shellAction("menu","ทะเบียน 106 หน้าจอ","grid")}<a class="shell-menu-item" href="ui-review.html?screen=${state.id}">${ico("gear",19)}<span>ตรวจหน้าจอทุกขนาด</span></a></div>
        </div>
      </details>
    </div>
  </div></div>`;
  // Main navigation is an independent bar, never a second dark utility toolbar.
  $("#market-navigation").innerHTML=admin?'':`<nav class="market-dock" aria-label="เมนูหลัก"><div class="market-dock-inner">
      ${navItems.slice(0,7).map(([id,label,icon])=>`<a class="market-dock-link ${navActive(id)?"active":""} ${id===1?"dock-home":""} ${id===3?"dock-promo":""}" href="#${id}" ${navActive(id)?'aria-current="page"':''}>${id===1?ico("home",18):id===3?ico("tag",18):''}<span>${esc(label)}</span></a>`).join("")}
    </div></nav>`;
}
function renderBottomBar(){
  const list=[[1,"home","หน้าแรก"],[6,"game","เติมเกม"],[50,"order","คำสั่งซื้อ"],[38,"heart","รายการโปรด"],[37,"user","บัญชี"]];
  const active=(id)=>id===1?state.id===1:id===6?state.id>=6&&state.id<=12:id===50?state.id>=48&&state.id<=53:id===38?state.id===38:id===37?(state.id>=29&&state.id<=44&&state.id!==38):false;
  $("#bottom").innerHTML=list.map(([id,icon,label])=>`<a href="#${id}" class="${active(id)?"active":""}" ${active(id)?'aria-current="page"':''}>${ico(icon,22)}<span>${label}</span></a>`).join("");
}
const footLink=(id,label)=>`<a href="#${id}">${esc(label)}</a>`;
function renderSiteFooter(){
  const admin=state.id>=72&&state.id<=102;
  $("#site-footer").innerHTML=admin?`<div class="footer-compact"><span>SocialOne · ศูนย์จัดการระบบ</span><span>พื้นที่ทดลอง · ไม่เชื่อมต่อ API</span>${footLink(1,"กลับหน้าร้าน")}</div>`:
  `<div class="footer-inner">
    <div class="footer-content">
      <div class="footer-brand">${brand()}<p>ศูนย์รวมเกมและบริการดิจิทัล</p><a class="footer-contact" href="#67">${ico("help",19)} ติดต่อทีมงาน</a></div>
      <div class="footer-links"><h2>บริการ</h2>${footLink(6,"เติมเกม")}${footLink(13,"บริการโซเชียล")}${footLink(18,"ตลาดไอดีเกม")}${footLink(22,"อุปกรณ์เกมมิ่ง")}${footLink(26,"สมาชิกดิจิทัล")}</div>
      <div class="footer-links"><h2>ช่วยเหลือ</h2>${footLink(61,"ศูนย์ช่วยเหลือ")}${footLink(62,"คำถามที่พบบ่อย")}${footLink(50,"ประวัติคำสั่งซื้อ")}${footLink(54,"ข่าวสารและกิจกรรม")}</div>
      <div class="footer-links"><h2>เกี่ยวกับเรา</h2>${footLink(66,"เกี่ยวกับ SocialOne")}${footLink(68,"ข้อกำหนดการใช้งาน")}${footLink(69,"นโยบายความเป็นส่วนตัว")}${footLink(70,"นโยบายคืนเงิน")}${footLink(71,"การเปิดเผย Affiliate")}</div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} SocialOne</span><span class="footer-demo">${ico("shield",16)} Mockup · ข้อมูลจำลอง ไม่มีธุรกรรมจริง</span></div>
  </div>`;
}
// Close popovers when the user selects an item, clicks outside, or presses Escape.
// Native details/summary still supports keyboard and touch without dependencies.
document.addEventListener("click",e=>{
  const search=e.target.closest("[data-shell-search]");
  if(search){
    const form=$("#global-search");
    const isOpen=form.classList.toggle("search-open");
    search.setAttribute("aria-expanded",String(isOpen));
    if(isOpen) form.querySelector("input").focus();
  }
  const selected=e.target.closest(".appbar-menu");
  document.querySelectorAll(".appbar-menu[open]").forEach(d=>{
    if(d!==selected||e.target.closest(".shell-menu-item,.shell-signin")) d.open=false;
  });
});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape")return;
  document.querySelectorAll(".appbar-menu[open]").forEach(d=>{d.open=false;d.querySelector("summary")?.focus()});
  const form=$("#global-search");if(form?.classList.contains("search-open")){form.classList.remove("search-open");document.querySelector("[data-shell-search]")?.setAttribute("aria-expanded","false");document.querySelector("[data-shell-search]")?.focus()}
});

;
/* SocialOne Cyber Gaming theme — UI layer only. The 106-screen register remains in screens.js. */
const ico=(name,size=22)=>{const paths={
game:'<path d="M6 8h12a4 4 0 0 1 4 4l-1 6a3 3 0 0 1-5 1l-2-3h-4l-2 3a3 3 0 0 1-5-1l-1-6a4 4 0 0 1 4-4Z"/><path d="M6 11v5m-2.5-2.5h5M16 12h.01M19 15h.01"/>',
home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',search:'<circle cx="10.8" cy="10.8" r="7.5"/><path d="m16 16 5 5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 21h4"/>',cart:'<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 6V4h14m4 7h-6v5h6"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/>',moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18"/>',social:'<path d="m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',gear:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/>',crown:'<path d="m3 6 5 6 4-8 4 8 5-6-2 14H5Z"/>',tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="8" cy="8" r="1"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h5v5H7Zm8 0h3m-3 5h3M7 16h11"/>',help:'<circle cx="12" cy="12" r="10"/><path d="M9 8a3 3 0 1 1 5 2.5c-2 1-2 2.5-2 3.5m0 3h.01"/>',heart:'<path d="M20.8 8.6c0 5-8.8 10.6-8.8 10.6S3.2 13.5 3.2 8.6a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/>',order:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM8 10h8m-8 4h8m-8 4h5"/>',shield:'<path d="m12 2 9 4v7c0 4-4.5 7.5-9 9-4.5-1.5-9-5-9-9V6z"/><path d="m8 12 3 3 5-5"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',filter:'<path d="M3 5h18M6 12h12M10 19h4"/><circle cx="7" cy="5" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/>',diamond:'<path d="m3 8 4-5h10l4 5-9 13zM3 8h18M7 3l5 18 5-18"/>',check:'<path d="m5 12 4 4 10-10"/>',login:'<path d="M14 3h7v18h-7M3 12h14m-5-5 5 5-5 5"/>',compare:'<path d="M5 3v18M18 3v18M2 7h6m7 10h6"/>'
};return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.grid)+'</svg>'};
const brand=()=>`<a class="brand cyberbrand" href="#1" aria-label="SocialOne หน้าแรก">${ico("game",34)}<span>Social<b>One</b></span></a>`;
const navItems=[[1,"หน้าแรก","home"],[6,"เติมเกม","game"],[13,"โซเชียลมีเดีย","social"],[18,"ตลาดไอดีเกม","user"],[22,"อุปกรณ์เกมมิ่ง","gear"],[26,"สมาชิกดิจิทัล","crown"],[3,"โปรโมชั่น","tag"],[54,"ข่าวสาร","news"],[61,"ช่วยเหลือ","help"]];
const oldRender=render,oldShow=show,oldSidebar=sidebar;
const catalogGames=[
 ["Magic Chess: Go Go","มือถือ","Moonton",3.08],["Blood Strike","มือถือ","อื่น ๆ",29.69],["Valorant","PC","Riot Games",141.50],["Free Fire","มือถือ","Garena",7.33],["RoV","มือถือ","Garena",11.06],["Genshin Impact","มือถือ","HoYoverse",187.54],["PUBG Mobile","มือถือ","อื่น ๆ",36.09],["Mobile Legends: Bang Bang","มือถือ","Moonton",33.35],["Dragon Raja","มือถือ","อื่น ๆ",28.99],["EOS RED","มือถือ","อื่น ๆ",53.26],["Honkai: Star Rail","PC","HoYoverse",39.00],["Call of Duty Mobile","มือถือ","อื่น ๆ",35.00]
];
const platformData=[["TikTok","♪","#111827","#ee3267"],["YouTube","▶","#ef2228","#a20d28"],["Facebook","f","#2586f6","#0750c7"],["Instagram","◎","#8c39ca","#f78c32"],["LINE","LINE","#09b74b","#018b3f"],["X","𝕏","#111827","#485163"],["Twitch","T","#6b35d9","#915afa"],["Discord","D","#5865f2","#3738a6"]];
const membershipData=[["Netflix","N","#141414","#c60a21"],["YouTube","▶","#ef101f","#9b0611"],["Disney+","D+","#153a78","#0772cf"],["HBO Max","max","#171a5c","#5c35e8"],["Canva","C","#12cfc3","#a344cc"],["CapCut","CC","#111827","#667085"],["ChatGPT","AI","#0b8e80","#065f56"],["Gemini","✦","#4579ff","#9b5cf1"]];
const gearData=["คีย์บอร์ด Mechanical","เมาส์ไร้สาย","หูฟัง Gaming","จอ Gaming","Game Controller","Mouse Pad"];
let gamePageNum=1;
let selectedPlatform="HBO Max",selectedPlan=0,selectedService="ทั้งหมด",selectedGear=0,selectedListing="RoV";
function logoTile(entry){return `<span class="platform-mark" style="--p1:${entry[2]};--p2:${entry[3]}">${esc(entry[1])}</span>`}
function navActive(id){let s=screens[state.id-1];return id===1?state.id===1:id===3?state.id===3||state.id===4:id===54?s.id>=54&&s.id<=60:id===61?s.id>=61&&s.id<=71:s.group===screens[id-1].group}
header=renderAppBar;
sidebar=function(){oldSidebar();$("#sidebar").classList.add("cyber-sidebar")};
bottom=renderBottomBar;
show=function(id){let n=Number(id)||1;document.body.dataset.screen=String(n);document.body.dataset.admin=n>=72&&n<=102?"yes":"no";oldShow(id);renderSiteFooter();if(n===6){gamePageNum=1;updateCount()}};
function hero(title,sub,cta=0,buttonLabel="",kind="default"){return `<section class="cyber-hero ${kind}"><div class="hero-copy"><div class="hero-label">${ico("game",22)} <span>SocialOne Marketplace</span></div><h1>${title}</h1><p>${esc(sub)}</p>${cta?go(cta,buttonLabel||"ดูรายละเอียด","hero-cta"):""}<div class="hero-features"><span>${ico("shield",19)} โหมดทดลอง</span><a href="#61">${ico("help",19)} ศูนย์ช่วยเหลือ</a></div></div></section>`};
function titleBand(title,sub,icon="game"){return `<div class="title-band"><div>${ico(icon,36)}<div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div></div><div class="band-symbol" aria-hidden="true">${ico(icon,94)}</div></div>`};
function gameArt(name){let words=name.split(" ");return `<div class="signature-art"><span class="doodle d1">✧</span><span class="doodle d2">✦</span><span class="doodle d3">✧</span><strong class="${name.length>20?"long-name":""}">${esc(name)}</strong><span class="doodle-line"></span><span class="art-icon">${ico("game",37)}</span></div>`};
function gCard(g,i,compact=false){let [n,platform,provider,p]=g;return `<article class="game-card filteritem" data-name="${esc(n)}" data-platform="${esc(platform)}" data-provider="${esc(provider)}" data-cat="game"><a href="#7" data-game="${esc(n)}">${gameArt(n)}</a><div class="game-info"><a href="#7" data-game="${esc(n)}"><h3>${esc(n)}</h3><p>เริ่มต้น <strong>${money(p)}</strong></p></a><button class="heart-button" data-action="fav:${esc(n)}" aria-label="บันทึก ${esc(n)}">${state.favorites.includes(n)?"♥":ico("heart",19)}</button></div></article>`};
function gameCards(gs,cls="") {return `<div class="game-grid ${cls}">${gs.map((g,i)=>gCard(g,i)).join("")}</div>`};
function platformStrip(arr=platformData,link=14){return `<div class="platform-strip">${arr.map(e=>`<a href="#${link}" data-platform-pick="${esc(e[0])}" class="platform-tile">${logoTile(e)}<strong>${esc(e[0])}</strong></a>`).join("")}</div>`};
function marketShortcuts(){return `<div class="market-shortcuts">${navItems.slice(1,6).map(x=>`<a href="#${x[0]}"><span>${ico(x[2],29)}</span><div><strong>${esc(x[1])}</strong><small>${esc(["เลือกเกมและแพ็กเกจ","บริการคอนเทนต์","ค้นหาประกาศ","ค้นหาและเปรียบเทียบ","ค้นหาแพ็กเกจ"][navItems.indexOf(x)-1])}</small></div></a>`).join("")}</div>`};
function filterBox(kind){let game=kind==="game",listing=kind==="listing",social=kind==="social";let h=game?"ประเภทแพลตฟอร์ม":listing?"เกม / แพลตฟอร์ม":social?"แพลตฟอร์ม":"หมวดหมู่";let labels=game?["มือถือ","PC","คอนโซล"]:listing?["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"]:social?platformData.map(x=>x[0]):gearData;return `<aside class="market-filters panel"><div class="sectionhead"><button class="filter-toggle" data-filter-toggle aria-expanded="false">${ico("filter",23)} ตัวกรอง <span class="chev">⌄</span></button></div><div class="filter-inner"><div class="filter-section"><strong>${h}</strong>${labels.map(x=>`<label class="checkline"><input type="checkbox" data-facet="${game?"platform":listing?"listing":social?"social":"gear"}" value="${esc(x)}"> ${esc(x)}</label>`).join("")}</div>${game?`<div class="filter-section"><strong>ผู้ให้บริการ</strong>${["Garena","Riot Games","HoYoverse","Moonton","อื่น ๆ"].map(x=>`<label class="checkline"><input type="checkbox" data-facet="provider" value="${x}"> ${x}</label>`).join("")}</div>`:''}${!game?'<div class="filter-section"><strong>ช่วงราคา (ตัวอย่าง)</strong><div class="amount-range"><input type="number" min="0" data-min-price placeholder="ต่ำสุด" aria-label="ราคาต่ำสุด"><input type="number" min="0" data-max-price placeholder="สูงสุด" aria-label="ราคาสูงสุด"></div></div>':''}<button class="ghost full" data-action="reset-filters">ล้างตัวกรอง</button></div></aside>`};
function marketCatalog(kind,content,heading,placeholder){return `<div class="market-layout">${filterBox(kind)}<div class="market-results"><div class="catalog-tools"><div class="catalog-input">${ico("search",21)}<input class="localfilter" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}"></div><select class="sorter" aria-label="เรียงตาม"><option>เรียงตาม: ยอดนิยม</option><option>ชื่อ A–Z</option></select></div><div class="sectionhead result-title"><h2>${esc(heading)}</h2><span class="muted mini" id="resultcount"></span></div>${content}<div id="catalog-empty" class="panel catalog-empty hidden">${ico("search",30)}<h3>ไม่พบรายการที่ตรงกับการค้นหา</h3><p>ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</p><button class="ghost" data-action="reset-filters">ล้างตัวกรอง</button></div></div></div>`};
function typeTabs(items){return `<div class="type-tabs">${items.map((x,i)=>`<button data-type-filter="${esc(x[0])}" class="${i===0?"active":""}">${ico(x[1],21)}${esc(x[0])}</button>`).join("")}</div>`};
function gameCatalog(){return '<div class="test-notice">'+ico("shield",16)+' <strong>พื้นที่ทดลองใช้งาน</strong> ยังไม่เปิดรับเงินจริงหรือส่งคำสั่งซื้อ Provider จริง</div>'+titleBand("เติมเกม","เลือกเกมที่ต้องการเติม และแพ็กเกจตัวอย่าง","game")+typeTabs([["ทั้งหมด ("+catalogGames.length+")","grid"],["เกมยอดนิยม","bolt"],["มือถือ","game"],["PC","gear"],["คอนโซล","game"],["รายการโปรด","heart"]])+marketCatalog("game",gameCards(catalogGames),"เกมทั้งหมด","ค้นหาเกม เช่น RoV, Free Fire, Valorant")+ `<div class="catalog-foot"><span id="game-page-range" class="muted"></span><div id="game-pagination" class="pagination"></div></div>`};
function topup(){return hero("ตลาดเติมเกมออนไลน์","เลือกเกม กรอกข้อมูล และเลือกแพ็กเกจสำหรับทดสอบ",0,"","short-hero")+section("เลือกเกมที่ต้องการเติม",`<div class="game-rail">${catalogGames.slice(0,10).map(g=>`<a href="#7" data-game="${esc(g[0])}" class="${g[0]===state.game?"selected":""}">${gameArt(g[0])}<span>${esc(g[0])}</span></a>`).join("")}</div>`,6)+`<div class="topup-layout"><div class="steps panel"><h3>${ico("order",23)} ขั้นตอนการเติมเกม</h3>${["เลือกเกม","กรอกข้อมูล","เลือกแพ็กเกจ","ตรวจสอบรายการ"].map((x,i)=>`<div class="step"><b>${i+1}</b><div><strong>${x}</strong><small>${["เลือกเกมที่ต้องการ","ระบุ UID ผู้เล่น","เลือกเครดิตทดสอบ","ยืนยันรายการจำลอง"][i]}</small></div></div>`).join("")}${note("ไม่มีการเรียก API หรือส่งคำสั่งเติมเกมจริง")}</div><div class="topup-main panel"><div class="game-banner">${gameArt(state.game)}<div><h2>${esc(state.game)}</h2><p class="muted">แพ็กเกจเครดิตตัวอย่าง</p><a href="#8" class="ghost">${ico("help",17)} วิธีหา UID</a></div></div><div class="step-title"><b>1</b><h2>กรอกข้อมูลการเติม</h2></div><div class="field"><label for="uid">UID ผู้เล่น</label><input id="uid" placeholder="กรอก UID สำหรับทดสอบ" inputmode="numeric"></div><div class="step-title"><b>2</b><h2>เลือกแพ็กเกจเติม</h2></div><div class="package-grid">${[49,99,199,299,499,999].map((p,i)=>`<button class="pkg package-card ${state.price===p?"active":""}" data-package="${(i+1)*100} เครดิต" data-price="${p}"><div class="gem-art">${ico("diamond",52)}</div><b>${(i+1)*100}</b><span>เครดิต</span><strong>${money(p)}</strong></button>`).join("")}</div><div class="step-title"><b>3</b><h2>ตรวจสอบและดำเนินการ</h2></div><div class="checkout-mini"><div class="payment-choice">${ico("wallet",24)} <span><strong>Test Wallet</strong><small>ไม่มีการชำระเงินจริง</small></span> ${ico("check",20)}</div><div class="summary-mini"><span id="selected-package">${esc(state.package)}</span> <strong class="price" id="game-price">${money(state.price)}</strong></div></div><div class="cta-row">${button("เพิ่มลงตะกร้า","addcart","ghost")}${go(9,"ตรวจสอบรายการเติมเกม","primary")}</div></div></div>`};
function socialCards(){return `<div class="social-grid">${platformData.map((p,i)=>`<article class="market-product filteritem" data-name="${esc(p[0]+" "+["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","คอนเทนต์สร้างสรรค์"][i%4])}" data-social="${esc(p[0])}" data-price="${29+i*10}"><div class="social-art" style="--p1:${p[2]};--p2:${p[3]}">${logoTile(p)}<span>${esc(p[0])}</span><div class="social-glow">${ico(i%2?"bolt":"social",62)}</div></div><div class="product-info"><h3>${esc(["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","คอนเทนต์สร้างสรรค์"][i%4]+" "+p[0])}</h3><p>บริการตัวอย่างสำหรับตรวจสอบ UI</p><div class="card-meta"><span>${ico("shield",15)} ตรวจสอบก่อนเผยแพร่</span></div><div class="product-bottom"><strong class="price">${money(29+i*10)}</strong>${go(15,"รายละเอียด","primary")}</div></div></article>`).join("")}</div>`};
function socialPage(){return hero("บริการโซเชียลมีเดีย","เลือกแพลตฟอร์มและบริการที่เหมาะกับคอนเทนต์ของคุณ",0,"","short-hero")+section("เลือกแพลตฟอร์ม",platformStrip(platformData,14))+marketCatalog("social",socialCards(),"บริการยอดนิยม","ค้นหาบริการหรือแพลตฟอร์ม")+section("ประเภทบริการ",`<div class="market-shortcuts services-categories">${["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","วางแผนคอนเทนต์","งานออกแบบ"].map((x,i)=>`<a href="#14" data-platform-pick="${esc(x)}"><span>${ico(["social","gear","order","tag","crown"][i],25)}</span><strong>${x}</strong></a>`).join("")}</div>`)+note("รายการจำลอง · ไม่เชื่อมต่อ 24Social และไม่รับคำสั่งซื้อจริง")};
function listingCards(){let names=["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"];return `<div class="listing-grid">${names.map((x,i)=>`<article class="market-product filteritem" data-name="${esc(x+" ประกาศไอดีเกม")}" data-listing="${esc(x)}" data-price="${[2900,5500,1890,3990,4200,2500][i]}"><div class="listing-art">${gameArt(x)}<span class="pill-sample">ประกาศตัวอย่าง</span></div><div class="product-info"><h3>ไอดี ${esc(x)} · ตัวอย่างประกาศ</h3><div class="card-meta"><span>${ico("crown",15)} ระดับบัญชี</span><span>${ico("game",15)} ข้อมูลจำลอง</span></div><strong class="price">${money([2900,5500,1890,3990,4200,2500][i])}</strong><div class="listing-actions"><a class="ghost" href="#19" data-listing-pick="${esc(x)}">รายละเอียด</a><a href="#20" class="contact-btn" data-listing-pick="${esc(x)}">ติดต่อผู้ลงประกาศ</a></div></div></article>`).join("")}</div>`};
function listingPage(){return hero("ตลาดไอดีเกม","รวมประกาศไอดีเกมตัวอย่าง ค้นหาง่าย และติดต่อผู้ขายโดยตรง",0,"","short-hero")+section("เลือกเกมที่คุณสนใจ",`<div class="game-rail listing-rail"><button data-listing-filter=""><span class="rail-all">${ico("grid",36)}</span><span>ทั้งหมด</span></button>${catalogGames.filter(g=>["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"].includes(g[0])).map(g=>`<button data-listing-filter="${esc(g[0])}">${gameArt(g[0])}<span>${esc(g[0])}</span></button>`).join("")}</div>`)+note("ประกาศตัวอย่างเท่านั้น ควรตรวจสอบสิทธิ์การโอนบัญชีและผู้ขายก่อนติดต่อ · SocialOne ไม่มีระบบรับชำระเงินสำหรับซื้อขายบัญชี")+marketCatalog("listing",listingCards(),"ประกาศล่าสุด","ค้นหาเกม ไอดี หรือรายละเอียดประกาศ")};
function gearArt(i){return `<div class="gear-art" style="background-position:${[0,50,100][i%3]}% ${i<3?0:100}%"></div>`};
function gearPage(){return titleBand("อุปกรณ์เกมมิ่ง","เลือกอุปกรณ์ที่เหมาะกับสไตล์การเล่นของคุณ","gear")+typeTabs([["ทั้งหมด","grid"],["คีย์บอร์ด","gear"],["เมาส์","gear"],["หูฟัง","help"],["จอภาพ","gear"]])+marketCatalog("gear",`<div class="listing-grid">${gearData.map((x,i)=>`<article class="market-product filteritem" data-name="${esc(x)}" data-gear="${esc(x)}" data-price="${[1290,890,1490,4990,1290,390][i]}">${gearArt(i)}<div class="product-info"><h3>${esc(x)}</h3><p>ภาพประกอบและข้อมูลตัวอย่าง</p><div class="product-bottom"><strong class="price">${money([1290,890,1490,4990,1290,390][i])}</strong><a class="primary" href="#23" data-gear-pick="${i}">ดูรายละเอียด</a></div></div></article>`).join("")}</div>`,"อุปกรณ์แนะนำ","ค้นหาอุปกรณ์เกมมิ่ง")+note("Affiliate / Referral · ภาพประกอบสร้างขึ้นใหม่ ไม่ใช่สินค้าจริงจากร้านค้า")};
function gearDetail(){return `<div class="split">${panel(gearArt(selectedGear))}${panel(`<h2>${esc(gearData[selectedGear])}</h2><div class="spacer"></div><span class="tag">Affiliate / Referral</span><p class="muted" style="margin:10px 0">ข้อมูลและภาพประกอบเป็นตัวอย่างสำหรับออกแบบ UI</p>${kv("ประเภท","Gaming Gear")}${kv("สถานะ","ตัวอย่างสินค้า")}${go(25,"ดูข้อเสนอจากร้านค้า")} ${go(24,"เปรียบเทียบสินค้า","ghost")}`)}</div>`};
function memberPlans(){let base=selectedPlatform==="HBO Max"?["4K / 30 วัน","HD / 30 วัน","รายเดือน","แพ็กเกจครอบครัว"]:["Standard / 30 วัน","Premium / 30 วัน","รายเดือน","รายปี"];return base.map((x,i)=>[selectedPlatform+" "+x,[99,59,149,189][i]])}
function membershipPage(){let selected=membershipData.find(x=>x[0]===selectedPlatform)||membershipData[3],p=memberPlans(),plan=p[selectedPlan]||p[0];return titleBand("บริการแพลตฟอร์มสมาชิกดิจิทัล","เลือกแพลตฟอร์มและเปรียบเทียบแพ็กเกจจากพันธมิตร","crown")+ `<div class="membership-layout"><div class="panel membership-list"><div class="step-title"><b>1</b><h2>เลือกแพลตฟอร์ม</h2></div><input id="membersearch" placeholder="ค้นหาแพลตฟอร์ม"><div class="member-options">${membershipData.map(x=>`<button class="member-option ${x[0]===selectedPlatform?"active":""}" data-member="${esc(x[0])}">${logoTile(x)}<strong>${esc(x[0])}</strong>${x[0]===selectedPlatform?ico("check",19):""}</button>`).join("")}</div></div><div class="panel membership-plans"><div class="step-title"><b>2</b><h2>เลือกแพ็กเกจ</h2></div><p class="muted">แพ็กเกจของ ${esc(selectedPlatform)} (ตัวอย่าง)</p><div class="spacer"></div>${p.map((x,i)=>`<button data-plan="${i}" class="plan-row ${i===selectedPlan?"active":""}">${logoTile(selected)}<div><strong>${esc(x[0])}</strong><small>รายละเอียดแพ็กเกจตัวอย่าง</small></div><b>${money(x[1])}</b><span class="radio-mark">${i===selectedPlan?ico("check",17):""}</span></button>`).join("")}</div><div class="panel membership-summary"><div class="step-title"><b>3</b><h2>สรุปข้อเสนอ</h2></div><div class="selected-member">${logoTile(selected)}<div><small>แพ็กเกจที่เลือก</small><strong>${esc(plan[0])}</strong></div></div>${kv("รูปแบบ","Affiliate / Referral")}${kv("ราคาตัวอย่าง",money(plan[1]))}<div class="summary-total"><span>ราคาแพ็กเกจ</span><strong>${money(plan[1])}</strong></div><div class="cta-stack">${go(27,"ดูรายละเอียดแพ็กเกจ","primary")}${go(28,"เปรียบเทียบแพ็กเกจ","ghost")}</div><p class="muted mini">การสั่งซื้อดำเนินการผ่านเว็บไซต์พันธมิตรเท่านั้น ไม่มีการรับชำระเงินภายใน SocialOne</p></div></div>`};
function memberDetail(){let x=membershipData.find(x=>x[0]===selectedPlatform),plan=memberPlans()[selectedPlan];return `<div class="split">${panel('<div class="membership-detail-logo">'+logoTile(x)+'</div><h2>'+esc(plan[0])+'</h2><p class="muted">รายละเอียดแพ็กเกจสำหรับทดสอบการจัดวาง UI</p>'+kv("แพลตฟอร์ม",selectedPlatform)+kv("ราคา (ตัวอย่าง)",money(plan[1]))+kv("เงื่อนไข","ตรวจสอบกับร้านค้าพันธมิตร"))}${panel('<h2>รายละเอียดข้อเสนอ</h2>'+note("ยังไม่มีลิงก์ร้านค้าจริงใน Mockup")+'<div class="cta-stack">'+go(28,"เปรียบเทียบแพ็กเกจ")+go(26,"กลับไปเลือกแพ็กเกจ","ghost")+'</div>')}</div>`};
function authPage(s){return `<section class="auth-cyber"><div class="auth-illustration"><div class="auth-intro">${brand()}<h1>${esc(s.title)}<br><span>SocialOne</span></h1><p>ศูนย์รวมบริการเกมและดิจิทัล<br>ครบทั้ง 5 ตลาดในที่เดียว</p><div class="auth-benefits"><span>${ico("bolt",25)} ขั้นตอนเรียบง่าย</span><span>${ico("game",25)} บริการหลากหลาย</span><span>${ico("shield",25)} โหมดทดสอบ</span></div></div></div><div class="auth-form-wrap">${form(s,true)}<div class="auth-note">${ico("shield",18)} ต้นแบบ UI — ไม่สร้างบัญชีหรือส่งรหัสผ่านจริง</div></div></section>`};
function homePage(){return hero("โลกแห่งเกมและ<br><em>ไลฟ์สไตล์ดิจิทัล</em>","เติมเกม ค้นหาสินค้า และบริการดิจิทัลในที่เดียว",6,"เริ่มเติมเกม","home-hero")+`<div class="home-search"><form id="hero-search" class="catalog-input">${ico("search",24)}<input name="q" placeholder="ค้นหาเกม บริการ หรือโปรโมชั่น..." aria-label="ค้นหาในหน้าร้าน"><button class="primary">ค้นหา</button></form></div>`+section("เลือกบริการที่ต้องการ",marketShortcuts())+section("เติมเกมยอดนิยม",gameCards(catalogGames.slice(0,6),"home-games"),6)+section("บริการโซเชียลมีเดีย",platformStrip(platformData,14),13)+`<div class="promo-strip"><div><span>${ico("tag",22)} โปรโมชั่นและสิทธิพิเศษ</span><h2>ดีลสำหรับสมาชิก Social<span>One</span></h2><p>ตัวอย่างแบนเนอร์โปรโมชั่น</p></div>${go(3,"ดูโปรโมชั่นทั้งหมด","hero-cta")}</div>`+section("อัปเดตและสินค้าแนะนำ",`<div class="listing-grid">${[["ข่าวสารเกม",54,"news"],["อุปกรณ์เกมมิ่ง",22,"gear"],["สมาชิกดิจิทัล",26,"crown"]].map(x=>`<a href="#${x[1]}" class="feature-tile"><span>${ico(x[2],34)}</span><div><h3>${x[0]}</h3><p>ดูรายการทั้งหมด</p></div></a>`).join("")}</div>`,54)};
function promotions(){return hero("โปรโมชั่นทั้งหมด","สำรวจโปรโมชั่นและคูปองตัวอย่างของ SocialOne",0,"","short-hero")+typeTabs([["ทั้งหมด","grid"],["เติมเกม","game"],["สมาชิก","crown"],["คูปอง","tag"]])+`<div class="promo-strip big-promo"><div><span>ดีลตัวอย่างประจำสัปดาห์</span><h2>โปรโมชั่นสำหรับผู้เล่น</h2><p>ตรวจสอบเงื่อนไขก่อนใช้งานจริง</p></div>${go(4,"ดูรายละเอียด","hero-cta")}</div>`+section("โปรโมชั่นแนะนำ",`<div class="listing-grid">${["เกมยอดนิยม","คูปองสมาชิก","กิจกรรมพิเศษ"].map((x,i)=>`<a href="#4" class="market-product"><div class="promo-card-art"><span>${ico(["game","tag","crown"][i],56)}</span><h2>${esc(x)}</h2></div><div class="product-info"><h3>${esc(x)}</h3><p>รายละเอียดโปรโมชั่นจำลอง</p><span class="tag">ดูเงื่อนไข</span></div></a>`).join("")}</div>`)+`<div class="coupon-band"><div>${ico("tag",30)} <strong>โค้ดส่วนลดตัวอย่าง</strong></div><strong>SO-DEMO</strong>${button("คัดลอกโค้ด","copy:SO-DEMO")}</div>`};
function promoDetail(){return `<div class="split">${panel('<div class="promo-detail-art"><div><span>โปรโมชั่นตัวอย่าง</span><h1>เติมเกม<br>รับสิทธิพิเศษ</h1><p>SocialOne</p></div></div>')}${panel('<h2>โปรโมชั่นเติมเกม</h2><div class="spacer"></div>'+note("รายละเอียดจำลอง ไม่ใช่ส่วนลดที่ใช้งานจริง")+'<p class="muted">ตรวจสอบเงื่อนไขและรายการที่ร่วมโปรโมชั่น</p>'+kv("สิทธิ์","สำหรับสมาชิก")+kv("ระยะเวลา","กำหนดภายหลัง")+'<div class="spacer"></div>'+go(6,"ดูเกมที่ร่วมโปรโมชั่น"))}</div>`+section("เงื่อนไข",panel('<ul><li>เฉพาะรายการที่ได้รับอนุญาต</li><li>รายละเอียดและส่วนลดต้องตรวจสอบก่อนเผยแพร่จริง</li></ul>'))+section("โปรโมชั่นอื่น ๆ",cards(["โปรโมชั่นเกม","คูปอง","กิจกรรม"],3))};
render=function(s){switch(s.id){case 1:return homePage();case 3:return promotions();case 4:return promoDetail();case 6:return gameCatalog();case 7:return topup();case 13:case 14:return socialPage();case 18:return listingPage();case 19:return panel('<div class="split">'+gameArt(selectedListing)+'<div><h2>ประกาศไอดี '+esc(selectedListing)+'</h2>'+note("ประกาศจำลอง · ติดต่อนอกระบบ")+kv("รายละเอียด","ข้อมูลตัวอย่าง")+kv("ราคาเสนอขาย","ยังไม่ยืนยัน")+'<div class="cta-row">'+go(20,"ติดต่อผู้ลงประกาศ")+go(21,"รายงานประกาศ","ghost")+'</div></div></div>');case 22:return gearPage();case 23:return gearDetail();case 26:return membershipPage();case 27:return memberDetail();case 29:case 30:case 31:case 32:case 33:case 34:return authPage(s);case 5:return titleBand("รีวิวจากลูกค้า SocialOne","ตัวอย่างหน้าสรุปความพึงพอใจ","heart")+oldRender(s);default:return oldRender(s)}};
function updateCount(){let el=$("#resultcount");let items=[...document.querySelectorAll(".market-results .filteritem:not(.hidden)")];if(el)el.textContent=items.length+" รายการตัวอย่าง";let empty=$("#catalog-empty");if(empty)empty.classList.toggle("hidden",items.length!==0);if(state.id===6){let max=Math.max(1,Math.ceil(items.length/10));gamePageNum=Math.min(max,gamePageNum);document.querySelectorAll(".market-results .filteritem").forEach(n=>n.classList.remove("page-hidden"));items.forEach((n,i)=>n.classList.toggle("page-hidden",i<(gamePageNum-1)*10||i>=gamePageNum*10));let range=$("#game-page-range"),nav=$("#game-pagination");if(range)range.textContent=items.length?("แสดง "+((gamePageNum-1)*10+1)+" – "+Math.min(gamePageNum*10,items.length)+" จาก "+items.length+" เกมตัวอย่าง"):"ไม่พบเกมที่ตรงกับตัวกรอง";if(nav)nav.innerHTML=Array.from({length:max},(_,i)=>'<button data-page="'+(i+1)+'" class="'+(gamePageNum===i+1?"active":"")+'">'+(i+1)+'</button>').join("")}};
function applyFacets(){gamePageNum=1;let checks=[...document.querySelectorAll("[data-facet]:checked")];let buckets={};checks.forEach(x=>(buckets[x.dataset.facet]??=[]).push(x.value));let q=($(".localfilter")?.value||"").toLowerCase();let platform=document.querySelector(".type-tabs .active")?.dataset.typeFilter;document.querySelectorAll(".market-results .filteritem").forEach((n,i)=>{let ok=n.dataset.name.toLowerCase().includes(q)&&Object.entries(buckets).every(([k,v])=>v.includes(n.dataset[k]));if(platform&&["มือถือ","PC","คอนโซล"].includes(platform))ok=ok&&n.dataset.platform===platform;if(platform==="เกมยอดนิยม")ok=ok&&i<6;if(platform==="รายการโปรด")ok=ok&&state.favorites.includes(n.dataset.name);if(platform&&["คีย์บอร์ด","เมาส์","หูฟัง","จอภาพ"].includes(platform))ok=ok&&n.dataset.name.includes(platform==="จอภาพ"?"จอ":platform);let lo=$("[data-min-price]"),hi=$("[data-max-price]");if(lo?.value)ok=ok&&Number(n.dataset.price)>=Number(lo.value);if(hi?.value)ok=ok&&Number(n.dataset.price)<=Number(hi.value);n.classList.toggle("hidden",!ok)});updateCount()}
document.addEventListener("click",e=>{let el=e.target.closest("[data-page]");if(el){gamePageNum=Number(el.dataset.page);updateCount();return}el=e.target.closest("[data-filter-toggle]");if(el){const f=el.closest(".market-filters");let open=f.classList.toggle("expanded");el.setAttribute("aria-expanded",String(open));return}el=e.target.closest("[data-platform-pick]");if(el){selectedService=el.dataset.platformPick;if(state.id===14){let f=$(".localfilter");if(f){f.value=selectedService;applyFacets()}}return}el=e.target.closest("[data-type-filter]");if(el){el.parentNode.querySelectorAll("button").forEach(b=>b.classList.remove("active"));el.classList.add("active");applyFacets();return}el=e.target.closest(".heart-button");if(el){if(state.id===6)applyFacets();return}el=e.target.closest("[data-member]");if(el){selectedPlatform=el.dataset.member;selectedPlan=0;show(26);return}el=e.target.closest("[data-plan]");if(el){selectedPlan=Number(el.dataset.plan);show(26);return}el=e.target.closest("[data-gear-pick]");if(el){selectedGear=Number(el.dataset.gearPick);return}el=e.target.closest("[data-listing-pick]");if(el){selectedListing=el.dataset.listingPick;return}el=e.target.closest("[data-listing-filter]");if(el){const q=el.dataset.listingFilter;el.closest(".game-rail")?.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b===el));let f=$(".localfilter");if(f){f.value=q;applyFacets()}return}el=e.target.closest("[data-game]");if(el&&state.id===7){show(7);return}el=e.target.closest("[data-action='reset-filters']");if(el){document.querySelectorAll("[data-facet]").forEach(c=>c.checked=false);document.querySelectorAll("[data-min-price],[data-max-price]").forEach(c=>c.value="");const f=$(".localfilter");if(f)f.value="";document.querySelectorAll(".type-tabs button").forEach((b,i)=>b.classList.toggle("active",i===0));applyFacets();return}});
document.addEventListener("change",e=>{if(e.target.matches("[data-facet]"))applyFacets();if(e.target.matches(".sorter"))updateCount()});
document.addEventListener("input",e=>{if(e.target.matches(".market-results .localfilter,[data-min-price],[data-max-price]"))applyFacets();if(e.target.id==="membersearch"){let q=e.target.value.toLowerCase();document.querySelectorAll(".member-option").forEach(n=>n.classList.toggle("hidden",!n.dataset.member.toLowerCase().includes(q)))}});
document.addEventListener("submit",e=>{if(e.target.id==="hero-search"){e.preventDefault();state.search=new FormData(e.target).get("q")||"";if(window.SocialOneMock)window.SocialOneMock.navigate(2);else location.hash="2"}});
window.addEventListener("hashchange",()=>{if(state.id===14&&selectedService!=="ทั้งหมด"){const f=$(".localfilter");if(f){f.value=selectedService;applyFacets()}selectedService="ทั้งหมด"}updateCount()});show(location.hash.slice(1)||1);updateCount();

;
/* Shared motion controller: one animation frame for scroll, one observer for reveal,
   no layout-forcing animation restarts, and motion never blocks application actions. */
(()=>{
  const header=document.querySelector("#header"),main=document.querySelector("#main");
  if(!header||!main)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const topButton=document.createElement("button");
  topButton.type="button";topButton.id="back-to-top";topButton.tabIndex=-1;
  topButton.setAttribute("aria-label","กลับด้านบน");
  topButton.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6M12 8v13"/></svg>';
  document.body.appendChild(topButton);
  topButton.addEventListener("click",()=>window.scrollTo({top:0,behavior:reduced.matches?"instant":"smooth"}));
  let ticking=false,scanPending=false,lastProgress=-1,routeAnimation=null;
  function progress(){
    const doc=document.documentElement,y=Math.max(window.scrollY,0),full=Math.max(0,doc.scrollHeight-window.innerHeight);
    const value=full?Math.min(1,y/full):0;
    if(Math.abs(value-lastProgress)>.001||value===0||value===1){header.style.setProperty("--page-progress",value);lastProgress=value}
    header.classList.toggle("is-scrolled",y>24);
    const visible=y>Math.min(600,Math.max(240,full*.65));
    if(topButton.classList.contains("visible")!==visible){topButton.classList.toggle("visible",visible);topButton.tabIndex=visible?0:-1}
  }
  function schedule(){if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;progress()})}}
  window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule,{passive:true});
  let seen=new WeakSet(),registered=new WeakSet();
  const selector=".game-card,.market-product,.card,.stat,.feature-tile,.sectionhead,.promo-strip,.title-band,.market-shortcuts,.platform-strip,.chartbars,.record-list tr,.article section";
  const observer="IntersectionObserver" in window?new IntersectionObserver(entries=>{
    let stagger=0;
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      if(reduced.matches||seen.has(entry.target)||!entry.target.isConnected)continue;
      seen.add(entry.target);entry.target.style.setProperty("--reveal-delay",Math.min(stagger++,4)*26+"ms");
      entry.target.classList.add("motion-reveal");
      entry.target.addEventListener("animationend",e=>{if(e.animationName==="reveal-in")entry.target.classList.remove("motion-reveal")},{once:true});
    }
  },{threshold:0.04,rootMargin:"0px 0px -3% 0px"}):null;
  function scan(){
    if(!observer||reduced.matches){observer?.disconnect();return}
    main.querySelectorAll(selector).forEach(el=>{
      if(seen.has(el)||registered.has(el))return;
      // Do not apply two reveal animations to nested targets.
      if(el.parentElement?.closest(selector))return;
      const r=el.getBoundingClientRect();
      if(r.height&&r.top<window.innerHeight*.97&&r.bottom>0){seen.add(el);return}
      registered.add(el);observer.observe(el);
    });
  }
  function queueScan(){if(!scanPending){scanPending=true;requestAnimationFrame(()=>{scanPending=false;scan();schedule()})}}
  function dockIntoView(){
    const dock=document.querySelector(".market-dock"),active=dock?.querySelector(".market-dock-link.active");
    if(!active||!dock||dock.scrollWidth<=dock.clientWidth+2)return;
    const a=active.getBoundingClientRect(),d=dock.getBoundingClientRect();
    if(a.left<d.left||a.right>d.right)dock.scrollTo({left:dock.scrollLeft+a.left-d.left-(d.width-a.width)/2,behavior:reduced.matches?"instant":"smooth"});
  }
  function animateRoute(){
    routeAnimation?.cancel();
    if(reduced.matches)return;
    if(main.animate)routeAnimation=main.animate([{opacity:.66,translate:"0 7px"},{opacity:1,translate:"0 0"}],{duration:250,easing:"cubic-bezier(.22,.75,.28,1)"});
    else{main.classList.remove("route-enter");requestAnimationFrame(()=>main.classList.add("route-enter"))}
  }
  let screen=String(state.id);
  function routeMotion(){
    const next=String(state.id);
    if(next!==screen){
      screen=next;observer?.disconnect();seen=new WeakSet();registered=new WeakSet();animateRoute()
    }
    queueScan();requestAnimationFrame(dockIntoView);
  }
  const existingShow=show;
  show=function(id){existingShow(id);routeMotion()};
  function ensureProgress(){
    if(!header.querySelector(".appbar-progress")){
      const bar=document.createElement("div");bar.className="appbar-progress";bar.setAttribute("aria-hidden","true");header.appendChild(bar);
    }
  }
  new MutationObserver(()=>{ensureProgress();schedule()}).observe(header,{childList:true});
  new MutationObserver(queueScan).observe(main,{subtree:true,childList:true});
  reduced.addEventListener?.("change",()=>{
    if(reduced.matches){observer?.disconnect();routeAnimation?.cancel();main.classList.remove("route-enter");main.querySelectorAll(".motion-reveal").forEach(el=>el.classList.remove("motion-reveal"))}
    else{registered=new WeakSet();queueScan()}
  });
  const presses=new WeakMap();
  document.addEventListener("click",e=>{
    if(reduced.matches)return;
    const target=e.target.closest("button[data-action],button[data-filter],button[data-type-filter],button[data-page],button[data-package],button[data-plan],button[data-member],button[data-filter-toggle]");
    if(!target||!target.isConnected||target.disabled||!target.animate)return;
    presses.get(target)?.cancel();
    presses.set(target,target.animate([{scale:1},{scale:.96,offset:.3},{scale:1}],{duration:210,easing:"cubic-bezier(.22,.75,.28,1)"}));
  });
  main.addEventListener("animationend",e=>{if(e.target===main&&e.animationName==="route-in")main.classList.remove("route-enter")});
  ensureProgress();animateRoute();queueScan();requestAnimationFrame(dockIntoView);
})();

;
/* Shared presentation and accessibility enhancements for all 106 registered screens. */
(()=>{
  const groupIcons=['home','game','social','user','gear','crown','login','user','wallet','news','shield','help'];
  const statusIcons={10:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',11:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-5"/>',12:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',35:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',103:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 6V4h8v2M9 12h6"/>',104:'<path d="M12 3 2 20h20L12 3Zm0 6v4m0 3h.01"/>',105:'<path d="m3 3 18 18M4 9a14 14 0 0 1 16 0M7 12a8 8 0 0 1 6-1m-3 5 2-1m0 5h.01"/>',106:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'};
  const main=document.querySelector('#main');
  if(!main)return;
  function enhance(){
    const screen=screens[state.id-1];if(!screen)return;
    const head=main.querySelector('.pagehead>div:first-child');
    if(head&&!head.querySelector('.pagehead-icon')){
      const copy=document.createElement('div');copy.className='pagehead-copy';copy.append(...head.childNodes);
      const mark=document.createElement('span');mark.className='pagehead-icon';mark.setAttribute('aria-hidden','true');mark.innerHTML=ico(groupIcons[screen.group]||'grid',26);head.append(mark,copy);
    }
    main.querySelectorAll('.tablewrap').forEach(wrap=>{
      const table=wrap.querySelector('table');if(!table)return;
      const headers=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      const isRecord=screen.type!=='compare' && headers.length && headers.at(-1)==='จัดการ';
      if(isRecord){
        wrap.classList.add('record-list');table.setAttribute('role','table');
        table.querySelectorAll('thead,tbody').forEach(e=>e.setAttribute('role','rowgroup'));
        table.querySelectorAll('tr').forEach(e=>e.setAttribute('role','row'));
        table.querySelectorAll('thead th').forEach(e=>{e.setAttribute('scope','col');e.setAttribute('role','columnheader')});
        table.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((cell,i)=>{cell.dataset.label=headers[i]||'';cell.setAttribute('role','cell')}));
      }else{
        wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','ตาราง '+screen.title+' เลื่อนแนวนอนเพื่อดูข้อมูลเพิ่มเติม');
      }
    });
    const status=main.querySelector('.empty .big');
    if(status&&!status.querySelector('svg')){
      if(statusIcons[state.id])status.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+statusIcons[state.id]+'</svg>';
      else status.innerHTML=ico(state.id===38?'heart':'grid',42);
      status.setAttribute('aria-hidden','true');
    }
    main.querySelectorAll('.heart-button').forEach(b=>b.setAttribute('aria-pressed',String(state.favorites.includes(b.dataset.action?.slice(4)))));
    main.querySelectorAll('.type-tabs button,.chips button,.pkg,.member-option,.plan-row').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.classList.contains('active')||b.classList.contains('selected')))});
    main.querySelectorAll('.field').forEach((field,i)=>{
      const label=field.querySelector('label'),input=field.querySelector('input,select,textarea');
      if(label&&input&&!label.contains(input)){if(!input.id)input.id='field-'+state.id+'-'+i;label.htmlFor=input.id}
    });
    main.querySelectorAll('img').forEach(img=>{img.decoding='async'});
  }
  const old=show;
  show=function(id){old(id);enhance()};
  const previewTheme=new URLSearchParams(location.search||'').get('previewTheme');
  if(['light','dark'].includes(previewTheme)&&previewTheme!==state.theme){state.theme=previewTheme;show(state.id)}else enhance();
  document.addEventListener('click',e=>{
    const button=e.target.closest('.heart-button,.type-tabs button,.chips button,.pkg,.member-option,.plan-row');
    if(!button)return;
    // The existing handlers update the mock state. Reflect it in accessible UI after the event.
    queueMicrotask(()=>{main.querySelectorAll('.heart-button').forEach(b=>b.setAttribute('aria-pressed',String(state.favorites.includes(b.dataset.action?.slice(4)))));main.querySelectorAll('.type-tabs button,.chips button,.pkg,.member-option,.plan-row').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.classList.contains('active')||b.classList.contains('selected')))})});
  });
})();

;
/* Local, versioned prototype data. All modules share this adapter; no provider calls. */
const Mock = (() => {
 const key="so-mock-v1", blank=()=>({version:1,profile:{},settings:{},records:{},orders:[],transactions:[],tickets:[],requests:[],reports:[],messages:{},notifications:["รายการทดสอบ","แจ้งเตือนกิจกรรม","อัปเดตระบบ"],recent:[],audit:[],coupon:"",points:0,selection:{},session:false});
 let data={...blank(),...get(key,{})};
 const save=()=>set(key,data);
 const uid=prefix=>prefix+"-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
 const now=()=>new Date().toLocaleString("th-TH");
 const log=(action,detail="")=>{data.audit.unshift({เวลา:now(),ผู้ใช้งาน:"demo_user",การกระทำ:action,รายละเอียด:String(detail)});data.audit=data.audit.slice(0,150);save()};
 const commit=(key,value)=>{data[key]=value;save();return value};
 const list=(key)=>data[key]??[];
 function transaction(type,amount,ref=""){data.transactions.unshift({รหัสธุรกรรม:uid("TX"),ประเภท:type,ยอดเครดิต:money(amount),วันที่:now(),สถานะ:"สำเร็จ",ref});save()}
 function order(items,stage="กำลังดำเนินการ",paid=0){let order={id:uid("SO"),items:structuredClone(items),stage,paid,date:now()};data.orders.unshift(order);data.selection.order=order.id;save();log("สร้างคำสั่งซื้อ",order.id);return order}
 function currentOrder(){return data.orders.find(x=>x.id===data.selection.order)||data.orders[0]}
 function records(s){
  if(s.id===50||s.id===73)return data.orders.map(o=>({"เลขคำสั่งซื้อ":o.id,"รายการ":o.items.map(x=>x.game+" · "+x.package).join(", "),"ลูกค้า":"demo_user","ยอดรวม":money(o.paid),"สถานะ":o.stage,_id:o.id}));
  if(s.id===52||s.id===90)return data.transactions.map(x=>({...x,"รหัสรายการ":x.รหัสธุรกรรม,"บัญชี":"Test Wallet",Debits:x.ประเภท==="ชำระเงิน"?x.ยอดเครดิต:"฿0.00",Credits:x.ประเภท!=="ชำระเงิน"?x.ยอดเครดิต:"฿0.00",_id:x.รหัสธุรกรรม}));
  if(s.id===53||s.id===91)return data.orders.filter(x=>x.stage==="คืนเครดิตแล้ว").map(x=>({"รหัสคืนเครดิต":"RF-"+x.id,"เลขคืนเครดิต":"RF-"+x.id,"คำสั่งซื้อ":x.id,"ลูกค้า":"demo_user","จำนวนเครดิต":money(x.paid),"สถานะ":x.stage,_id:x.id}));
  if(s.id===17)return data.requests.map(x=>({...x,"เลขรายการ":x._id,"สถานะ":"รอตรวจสอบ"}));
  if(s.id===63||s.id===98)return data.tickets.map(t=>({...t,"เลขคำร้อง":t._id,"อัปเดตล่าสุด":t.date,"ผู้รับผิดชอบ":"Support (Mock)","สถานะ":t.stage}));
  if(s.id===100)return data.audit.map((o,i)=>({...o,_id:"audit-"+i}));
  if(!data.records[s.id]){
   const names={25:["ร้านค้าตัวอย่าง A","ร้านค้าตัวอย่าง B","ร้านค้าตัวอย่าง C"],75:["demo_user","sample_member"],76:["Admin","Customer","Support"],77:["24term","24Social"],78:[],79:[...games],80:["100 เครดิต","200 เครดิต","300 เครดิต"],81:["Content support","Creator Campaign"],82:["Content support","Platform service"],83:["ประกาศ RoV","ประกาศ Free Fire"],84:["Keyboard","Gaming mouse","Headset"],85:["Streaming","AI","Productivity"],86:["พันธมิตร A","พันธมิตร B"],87:["Gaming Feed","Membership Feed"],92:["WELCOME","GAME DAY","MEMBER"],93:["Basic","Silver","Gold"],94:["ข่าวเกม","ประกาศระบบ","กิจกรรม"],97:["รายการทดสอบ","อัปเดตระบบ"]};
   data.records[s.id]=(names[s.id]||["รายการตัวอย่าง A","รายการตัวอย่าง B"]).map((n,i)=>Object.fromEntries([["_id",s.id+"-"+i],...s.items.map((c,j)=>[c,j===0?n:/สถานะ|ผลตรวจ|ผลลัพธ์/.test(c)?"พร้อมใช้งาน":/ราคา|ยอด|เครดิต/.test(c)?money(49+i*30):"ข้อมูลตัวอย่าง"])]));save();
  }
  return data.records[s.id];
 }
 const write=(s,row)=>{let rows=records(s);let old=rows.findIndex(x=>x._id===row._id);if(old>=0)rows[old]=row;else rows.unshift(row);data.records[s.id]=rows;save();log("บันทึก "+s.title,row[s.items[0]]||row._id)};
 const remove=(s,id)=>{data.records[s.id]=records(s).filter(x=>x._id!==id);save();log("ลบ "+s.title,id)};
 const snapshot=()=>structuredClone(data);
 const restore=value=>{data=structuredClone(value);save()};
 return {get data(){return data},save,commit,log,list,records,write,remove,transaction,order,currentOrder,snapshot,restore,uid,now};
})();

;
/* Shared interaction controller. Screen register stays canonical; feature handlers
   can be added through registry without changing navigation or shared UI. */
(() => {
 const D=Mock, R=new Map(), baseRender=render, baseShow=show;
 const fieldVal=(form,el)=>el.type==="checkbox"?el.checked:el.type==="file"?el.files?.[0]?.name||"":el.value;
 const values=form=>Object.fromEntries([...form.querySelectorAll("input,textarea,select")].filter(el=>el.type!=="password"&&!/รหัสยืนยัน|รหัส 6 หลัก|API key|secret|token/i.test(el.dataset.label||el.name||"")).map(el=>[el.dataset.label||el.name||el.placeholder||"ค่า",fieldVal(form,el)]));
 const persist=()=>{D.save();set("so-cart",state.cart);set("so-wallet",state.balance);set("so-fav",state.favorites);set("so-checkin",state.checkin)};
 const refresh=()=>{show(state.id);};
 function navigate(id){id=Number(id);if(state.id===id)show(id);else {if(qaMode){history.replaceState(null,"","#"+id);show(id)}else location.hash=String(id)}}
 const register=(key,fn)=>R.set(key,fn);
 const info=(title,body)=>dialog(title,body);
 const recordKeys=new Set([17,25,50,52,53,63,73,78,90,91,98,100]);
 const readonly=new Set([17,25,50,52,53,63,78,90,91,100]);
 const routeFor={17:51,50:51,52:45,53:51,63:65,73:74,98:65};
 let dialogEl,returnFocus;
 function closeDialog(){if(dialogEl?.open)dialogEl.close()}
 function dialog(title,body,onSave){
  closeDialog();returnFocus=document.activeElement;
  if(!dialogEl){dialogEl=document.createElement("dialog");dialogEl.className="mock-dialog";dialogEl.addEventListener("close",()=>returnFocus?.isConnected&&returnFocus.focus({preventScroll:true}));document.body.append(dialogEl)}
  dialogEl.innerHTML='<div class="mock-dialog-head"><h2>'+esc(title)+'</h2><button type="button" class="iconbtn" data-mock-close aria-label="ปิด">×</button></div><div class="mock-dialog-body">'+(onSave?'<form id="mock-dialog-form">'+body+'<div class="mock-actions" style="margin-top:15px"><button type="submit" class="primary">บันทึก</button><button type="button" class="ghost" data-mock-close>ยกเลิก</button></div></form>':body+'<button type="button" class="primary" data-mock-close>ปิด</button>')+'</div>';
  if(onSave)dialogEl.querySelector("form").addEventListener("submit",e=>{e.preventDefault();e.stopPropagation();if(onSave(values(e.target),e.target)!==false)closeDialog()});
  dialogEl.showModal();return dialogEl;
 }
 const result=(msg)=>'<div class="mock-result">'+esc(msg)+'</div>';
 function editField(label,val=""){return '<div class="field"><label>'+esc(label)+'</label><input data-label="'+esc(label)+'" value="'+esc(val)+'" aria-label="'+esc(label)+'" required></div>'}
 function confirm(title,msg,fn){dialog(title,result(msg)+'<div class="mock-actions"><button type="button" class="primary" data-mock-confirm>ยืนยัน</button></div>');dialogEl.querySelector("[data-mock-confirm]").onclick=()=>{closeDialog();fn()}}
 function recordTable(s){
  let rows=D.records(s),editable=s.type==="admin"&&!readonly.has(s.id)&&![73,98].includes(s.id),cols=s.items;
  return panel('<div class="mock-records">'+toolbar("ค้นหาในรายการ",editable)+'<div class="tablewrap"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join("")+'<th>จัดการ</th></tr></thead><tbody>'+rows.map((row,i)=>'<tr class="filteritem" data-name="'+esc(cols.map(c=>row[c]||"").join(" "))+'">'+cols.map(c=>'<td>'+(/สถานะ|ผลลัพธ์|ผลตรวจ/.test(c)?status(row[c]||"—",/รอ|กำลัง/.test(row[c])?1:0):esc(row[c]||"—"))+'</td>').join("")+'<td>'+button(editable?"แก้ไข":"ดูรายละเอียด","record:"+row._id,"ghost")+(editable?button("ลบ","delete:"+row._id,"ghost mock-danger"):"")+'</td></tr>').join("")+'</tbody></table></div>'+(rows.length?"":'<div class="mock-empty">ยังไม่มีรายการ · เริ่มใช้งานจากเมนูที่เกี่ยวข้อง</div>')+'<p class="muted mini" style="margin-top:10px">ทั้งหมด '+rows.length+' รายการจำลอง</p></div>')+(s.id===63?go(64,"สร้างคำร้อง"):s.id===50?go(6,"เลือกเกม"):s.id===52?go(46,"เติมเครดิตทดสอบ"):s.id===17?go(13,"เลือกบริการ"):s.id===78?go(77,"จัดการ Provider"):"");
 }
 function editRecord(s,row){
  dialog(row?"แก้ไขรายการ":"เพิ่มรายการ",s.items.map(c=>editField(c,row?.[c]||"")).join(""),v=>{D.write(s,{...row,...v,_id:row?._id||D.uid("REC")});refresh();toast("บันทึกรายการจำลองแล้ว")});
 }
 function recordDetail(s,row){
  if(!row)return;
  if(s.id===50||s.id===73||s.id===53||s.id===91){D.data.selection.order=row._id;D.save()}
  if(s.id===63||s.id===98){D.data.selection.ticket=row._id;D.save()}
  if(routeFor[s.id]){navigate(routeFor[s.id]);return}
  info(s.title,s.items.map(c=>kv(c,row[c]||"—")).join("")+(s.id===25?note("ข้อเสนอจำลอง ยังไม่มีลิงก์ร้านค้าจริง"):""));
 }
 function recordAction(kind,b,arg){const s=screens[state.id-1],row=D.records(s).find(x=>x._id===arg);
  if(kind==="add")editRecord(s);else if(kind==="delete"&&row)confirm("ลบรายการ","ต้องการลบ "+(row[s.items[0]]||arg)+" จากข้อมูลจำลองหรือไม่",()=>{D.remove(s,arg);refresh();toast("ลบรายการแล้ว")});else if(row){if(s.type==="admin"&&!readonly.has(s.id)&&![73,98].includes(s.id))editRecord(s,row);else recordDetail(s,row)}
 }
 function selectUid(){let el=$("#uid");let value=el?.value.trim()||D.data.selection.uid||"DEMO-UID";D.data.selection.uid=value;D.save();return value}
 function item(){return {game:state.game,package:state.package,price:state.price,uid:selectUid()}}
 function amountDue(){return Math.max(0,total()-(D.data.coupon==="SO-DEMO"?Math.min(10,total()):0))}
 const mark=(kind,detail)=>D.log(kind,detail);
 function finish(stage){let o=D.currentOrder();if(!o||o.stage!=="กำลังดำเนินการ"){o=D.order([item()],stage,0)}else{o.stage=stage;D.save()}mark("อัปเดตสถานะ",stage);navigate(stage==="สำเร็จ"?11:12)}
 register("logout",()=>{D.commit("session",false);navigate(29);toast("ออกจากระบบทดลองแล้ว")});
 register("theme",()=>{state.theme=state.theme==="dark"?"light":"dark";set("so-theme",state.theme);refresh()});
 register("menu",()=>$("#sidebar").classList.toggle("open"));
 register("fav",(b,name)=>{state.favorites=state.favorites.includes(name)?state.favorites.filter(x=>x!==name):[...state.favorites,name];let dest=Number(b.closest("article")?.querySelector("a[href^='#']")?.getAttribute("href")?.slice(1));(D.data.favoriteRoutes??={})[name]=dest||7;persist();b.innerHTML=state.favorites.includes(name)?"♥":b.classList.contains("heart-button")?ico("heart",19):"♡";b.setAttribute("aria-pressed",String(state.favorites.includes(name)));if(state.id===38)refresh();if(state.id===6)applyFacets();toast("อัปเดตรายการโปรดแล้ว")});
 register("addcart",()=>{state.cart.push(item());persist();header();toast("เพิ่มลงตะกร้าแล้ว")});
 register("remove",(b,n)=>{state.cart.splice(Number(n),1);persist();refresh();toast("ลบสินค้าออกจากตะกร้าแล้ว")});
 register("checkin",()=>{if(!state.checkin){state.checkin=true;D.data.points+=10;persist();mark("เช็กอิน","+10 คะแนน")};refresh();toast("เช็กอินแล้ว · "+D.data.points+" คะแนน")});
 register("copy",(b,x)=>{if(!qaMode)navigator.clipboard?.writeText(x).catch(()=>{});info("รหัสสำหรับคัดลอก",'<input readonly aria-label="รหัส" value="'+esc(x)+'">'+result("เลือกข้อความหรือใช้คำสั่งคัดลอกของอุปกรณ์"))});
 register("read",b=>{let text=b.closest(".kv")?.querySelector("strong")?.textContent;D.commit("notifications",D.data.notifications.filter(x=>x!==text));refresh();toast("อ่านการแจ้งเตือนแล้ว")});
 register("language",()=>{dialog("ภาษาและภูมิภาค",'<div class="field"><label>ภาษาที่ต้องการ</label><select data-label="ภาษา">'+["ไทย","English","日本語","한국어","中文","Bahasa Indonesia","Tiếng Việt","العربية","Español","Français","Deutsch","Português","हिन्दी","Русский"].map(x=>'<option '+(D.data.settings.ภาษา===x?"selected":"")+'>'+x+'</option>').join("")+'</select></div>'+note("บันทึกภาษาที่ต้องการได้ใน Mockup · เนื้อหา UI หลักยังเป็นภาษาไทย"),v=>{D.data.settings={...D.data.settings,...v};D.save();toast("บันทึกภาษาแล้ว")})});
 register("settings",(b,key)=>{dialog(key,editField("ค่า",D.data.settings[key]||"เปิดใช้งาน"),v=>{D.data.settings[key]=v.ค่า;D.save();toast("บันทึกการตั้งค่าแล้ว")})});
 register("add",b=>recordAction("add",b));
 register("record",(b,arg)=>recordAction("record",b,arg));
 register("delete",(b,arg)=>recordAction("delete",b,arg));
 register("sync",b=>{const provider=b.closest(".panel")?.querySelector("h2")?.textContent||"Provider";D.write(screens[77],{_id:D.uid("SYNC"),"รหัสงาน":D.uid("SYNC"),Provider:provider,"จำนวนรายการ":"0","ผลลัพธ์":"สำเร็จ (Mock)"});b.closest(".panel")?.querySelectorAll(".kv").forEach(n=>{if(n.textContent.includes("ข้อมูลล่าสุด"))n.querySelector("strong").textContent=D.now()});toast("บันทึก Sync จำลองแล้ว — ไม่เรียก API")});
 register("pay",()=>{if(!state.cart.length){info("ตะกร้าว่าง",result("โปรดเลือกสินค้าทดสอบก่อนชำระเงิน")+go(6,"เลือกเกม"));return}if($('input[name="pay"]:checked')===$$('input[name="pay"]')[1]||amountDue()>state.balance){navigate(46);toast("เพิ่มเครดิตทดสอบก่อนชำระเงิน");return}let due=amountDue();state.balance-=due;let o=D.order(state.cart,"สำเร็จ",due);D.transaction("ชำระเงิน",due,o.id);state.cart=[];D.data.coupon="";persist();navigate(11);toast("จำลองชำระเงินสำเร็จ")});
 const $$=q=>[...document.querySelectorAll(q)];
 register("coupon",()=>{const code=$("#mock-coupon")?.value.trim().toUpperCase();D.commit("coupon",code==="SO-DEMO"?"SO-DEMO":"");refresh();toast(code==="SO-DEMO"?"ใช้ส่วนลด 10 บาท (ทดสอบ)":"ไม่พบคูปองนี้")});
 register("refund",()=>{const o=D.currentOrder();if(!o||o.stage==="คืนเครดิตแล้ว"||!o.paid){info("คืนเครดิต",result("ไม่มีรายการที่คืนเครดิตได้"));return}confirm("คืนเครดิตทดสอบ","คืน "+money(o.paid)+" ให้ Test Wallet",()=>{state.balance+=o.paid;o.stage="คืนเครดิตแล้ว";D.transaction("คืนเครดิต",o.paid,o.id);persist();refresh();toast("คืนเครดิตทดสอบแล้ว")})});
 register("filter-search",()=>{const allowed=$$(".filters input[type=checkbox]").map((x,i)=>x.checked?i:-1),max=Number($("#search-max")?.value||500);$$("#main article.filteritem").forEach(x=>{let g=catalogGames.find(g=>g[0]===x.dataset.name);x.classList.toggle("hidden",!allowed.includes(1)||Number(g?.[3]||0)>max)});$$('[data-result-group]').forEach(x=>x.classList.toggle("hidden",!allowed.includes(Number(x.dataset.resultGroup))));toast("ปรับผลการค้นหาแล้ว")});
 register("demo",b=>{info(b.textContent.trim()||"รายละเอียด",result(b.closest(".kv,.card,.panel")?.querySelector("h2,h3,strong,span")?.textContent||screens[state.id-1].title)+note("รายละเอียดนี้ใช้เฉพาะข้อมูลจำลอง"))});
 // Renderer extensions: local records, stateful flows, no placeholder action buttons.
 render=function(s){
  let id=s.id;
  if(s.type==="table"||s.type==="admin")return recordTable(s);
  if(id===9)return panel('<h2>ตรวจสอบข้อมูลก่อนยืนยัน</h2>'+kv("เกม",state.game)+kv("UID",D.data.selection.uid||"DEMO-UID")+kv("แพ็กเกจ",state.package)+kv("ยอดชำระ (ทดสอบ)",money(state.price))+'<div class="mock-actions">'+button("ยืนยันรายการทดสอบ","topup-confirm")+go(7,"แก้ไข","ghost")+'</div>');
  if(id===38){return state.favorites.length?'<div class="grid four">'+state.favorites.map((name,i)=>card(name,i,D.data.favoriteRoutes?.[name]||7,(D.data.favoriteRoutes?.[name]||7)===7?"game":"")).join("")+'</div>':baseRender(s)}
  if(id===39){let recent=D.data.recent;return recent.length?cards(recent,7,"game","grid four"):panel('<div class="mock-empty">ยังไม่มีเกมที่ดูล่าสุด</div>'+go(6,"เลือกเกม"))}
  if(id===40)return panel(D.data.notifications.length?D.data.notifications.map(x=>'<div class="kv"><strong>'+esc(x)+'</strong>'+button("อ่านแล้ว","read","ghost")+'</div>').join(""):'<div class="mock-empty">อ่านการแจ้งเตือนทั้งหมดแล้ว</div>');
  if(id===41)return baseRender(s).replace(stat("คะแนนสะสม","0"),stat("คะแนนสะสม",D.data.points));
  if(id===24||id===28){const opts=id===24?gearData.slice(0,3).map((n,i)=>[n,[1290,890,1490][i]]):memberPlans().slice(0,3);return panel('<div class="tablewrap"><table><thead><tr><th>เปรียบเทียบ</th>'+opts.map(x=>"<th>"+esc(x[0])+"</th>").join("")+'</tr></thead><tbody>'+s.items.map((c,j)=>"<tr><th>"+esc(c)+"</th>"+opts.map((x,i)=>"<td>"+esc(j===0?money(x[1]):id===24?[["Mechanical","Wireless","Gaming"],["USB","Bluetooth","USB"],["12 เดือน","12 เดือน","24 เดือน"]][j-1]?.[i]||"ตัวอย่าง":j===1?[1,2,4][i]:j===2?["Standard","Premium","Plus"][i]:"ตามเงื่อนไขร้านค้า")+"</td>").join("")+"</tr>").join("")+'<tr><th>เลือก</th>'+opts.map((x,i)=>'<td><a href="#'+(id===24?23:27)+'" class="ghost" '+(id===24?'data-gear-pick="'+i+'"':'data-plan-link="'+i+'"')+'>ดูรายละเอียด</a></td>').join("")+'</tr></tbody></table></div>')}
  if(id===49)return '<div class="split">'+panel('<h2>รายการสินค้า</h2>'+ (state.cart.length?state.cart.map(x=>kv(x.game+" · "+x.package,money(x.price))).join(""):"<p class='muted'>ยังไม่มีสินค้าในตะกร้า</p>")+'<div class="field"><label for="mock-coupon">คูปองส่วนลด (SO-DEMO)</label><input id="mock-coupon" value="'+esc(D.data.coupon)+'"></div>'+button("ใช้คูปอง","coupon","ghost"))+panel('<h2>ยอดชำระทดสอบ</h2>'+kv("ยอดรวม",money(total()))+kv("ส่วนลด",money(total()-amountDue()))+kv("ยอดสุทธิ",money(amountDue()))+go(47,"ชำระเงินทดสอบ"))+'</div>';
  if(id===51){let o=D.currentOrder();return panel(o?'<span class="tag">'+esc(o.id)+'</span><h2>ติดตามคำสั่งซื้อ</h2>'+kv("สถานะ",o.stage)+o.items.map(x=>kv(x.game+" · "+x.package,money(x.price))).join("")+kv("ยอดชำระ",money(o.paid))+go(64,"แจ้งปัญหา","ghost")+' '+button("ขอคืนเครดิตทดสอบ","refund","ghost"):result("ยังไม่มีคำสั่งซื้อ")+go(6,"เลือกเกม"))}
  if(id===65){let t=D.data.tickets.find(t=>t._id===D.data.selection.ticket)||D.data.tickets[0];let k=t?._id||"SO-TICKET-DEMO";return panel('<h2>'+esc(t?.หัวข้อ||"คำร้องตัวอย่าง")+'</h2>'+status(t?.stage||"เปิดคำร้อง",1)+'<div id="messages"><div class="chatbubble">สวัสดีครับ มีอะไรให้ช่วยเหลือครับ</div>'+ (D.data.messages[k]||[]).map(x=>'<div class="chatbubble mine">'+esc(x)+'</div>').join("")+'</div><form data-form="chat"><div class="fieldrow"><input name="msg" placeholder="พิมพ์ข้อความตัวอย่าง" required><button class="primary">ส่ง</button></div></form>')}
  if(id===74){const o=D.currentOrder();return panel(o?kv("คำสั่งซื้อ",o.id)+kv("ยอดชำระ",money(o.paid))+'<form data-form="74"><div class="field"><label>สถานะ</label><select data-label="สถานะ">'+["กำลังดำเนินการ","สำเร็จ","ไม่สำเร็จ","คืนเครดิตแล้ว"].filter(x=>x!=="คืนเครดิตแล้ว"||o.stage===x).map(x=>'<option '+(x===o.stage?"selected":"")+'>'+x+'</option>').join("")+'</select></div><button class="primary">บันทึกสถานะ</button></form>'+button("คืนเครดิตทดสอบ","refund","ghost"):result("ยังไม่มีคำสั่งซื้อ")+go(73,"กลับรายการ"))}
  if(id===37){return baseRender(s).replace(/data-action="demo"/g,(_,offset)=>'data-action="settings:'+ (offset%2?"การตั้งค่าบัญชี":"ความเป็นส่วนตัว")+'"')}
  if(id===2){let html=baseRender(s).replace('data-action="demo"','data-action="filter-search"').replace('<input type="range">','<input type="range" min="0" max="500" value="500" id="search-max"><small class="muted">ราคาเกมเริ่มต้นไม่เกิน 500 บาท</small>');return html.replace(/<div class="kv"><div><strong>(.*?)<\/strong><div class="muted mini">(.*?)<\/div><\/div><a href="#(\d+)"/g,(m,a,b,i)=>m.replace('class="kv"','class="kv" data-result-group="'+screens[Number(i)-1].group+'"'))}
  return baseRender(s);
 };
 register("topup-confirm",()=>{D.order([item()]);navigate(10)});
 // All internal navigation carries selection context, including cards that share templates.
 document.addEventListener("click",e=>{
  let b=e.target.closest("[data-mock-close]");if(b){closeDialog();return}
  let a=e.target.closest('a[href^="#"]');
  if(a){let to=Number(a.getAttribute("href").slice(1));if(!screens[to-1])return;let card=a.closest(".filteritem,.market-product");if(card?.dataset.name){D.data.selection.item=card.dataset.name;D.save()}
   if(a.dataset.game){D.data.recent=[a.dataset.game,...D.data.recent.filter(x=>x!==a.dataset.game)].slice(0,12);D.save()}
   if(a.dataset.planLink!=null)selectedPlan=Number(a.dataset.planLink);
   if(state.id===7&&to===9)selectUid();
   if(state.id===10&&[11,12].includes(to)){e.preventDefault();finish(to===11?"สำเร็จ":"ไม่สำเร็จ");return}
   if(qaMode){e.preventDefault();navigate(to)}
  }
  b=e.target.closest("[data-action]");if(b){let [key,...rest]=b.dataset.action.split(":");let fn=R.get(key);if(fn){fn(b,rest.join(":"));return}}
  let chip=e.target.closest("[data-filter]");if(chip){let label=chip.dataset.filter;chip.parentNode.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b===chip));let items=$$("#main .filteritem,#main .kv");if(state.id===2){items=$$("#main [data-result-group]");items.forEach(x=>x.classList.toggle("hidden",label!=="ทั้งหมด"&&!(label==="เกม"?Number(x.dataset.resultGroup)===1:label==="บริการ"?Number(x.dataset.resultGroup)===2:Number(x.dataset.resultGroup)===9)))}else if(state.id===5){$$("#main .kv").slice(-3).forEach((x,i)=>x.classList.toggle("hidden",label!=="ทั้งหมด"&&i%2!==(label==="เติมเกม"?0:1)))}else {items.forEach((x,i)=>x.classList.toggle("hidden",label!=="ทั้งหมด"&&(label==="ล่าสุด"?i===0:label==="รายการโปรด"?!state.favorites.includes(x.dataset.name):i%2!==0)))}
  }
  let promo=e.target.closest("[data-type-filter]");if(promo&&state.id===3){let idx=["ทั้งหมด","เติมเกม","สมาชิก","คูปอง"].indexOf(promo.dataset.typeFilter);$$(".listing-grid .market-product").forEach((x,i)=>x.classList.toggle("hidden",idx!==0&&i!==[0,0,2,1][idx]))}
 });
 document.addEventListener("input",e=>{if(e.target.id==="search-max"){const s=e.target.nextElementSibling;if(s)s.textContent="ราคาเกมเริ่มต้นไม่เกิน "+e.target.value+" บาท"}if(e.target.id==="uid"){D.data.selection.uid=e.target.value;D.save()}if(state.id===61&&e.target.matches('input[placeholder="ค้นหาวิธีแก้ไขปัญหา"]'))$$('#main .marketcard').forEach(x=>x.classList.toggle("hidden",!x.textContent.toLowerCase().includes(e.target.value.toLowerCase())))});
 document.addEventListener("submit",e=>{
  const f=e.target;if(f.id==="mock-dialog-form"||f.id==="hero-search")return;e.preventDefault();
  if(f.id==="global-search"){state.search=new FormData(f).get("q")||"";navigate(2);return}
  let id=Number(f.dataset.form)||state.id,v=values(f),next=Number(f.dataset.next)||0;
  if(f.dataset.form==="chat"){let t=D.data.tickets.find(t=>t._id===D.data.selection.ticket)||D.data.tickets[0];let k=t?._id||"SO-TICKET-DEMO";let msg=String(new FormData(f).get("msg")||"").trim();if(!msg)return;(D.data.messages[k]??=[]).push(msg);D.save();refresh();toast("บันทึกข้อความแล้ว");return}
  if(id===46){let n=Number(f.querySelector('input[type=number]')?.value||100);if(!Number.isFinite(n)||n<=0||n>100000){toast("กรอกเครดิต 1–100,000 บาท");return}state.balance+=n;D.transaction("เติมเครดิต",n);persist();navigate(45);toast("เพิ่มเครดิตทดสอบแล้ว");return}
  if(id===29||id===34){D.commit("session",true);D.commit("profile",{...D.data.profile,...v});next=36}
  else if(id===30){D.commit("profile",{...D.data.profile,...v});next=33}
  else if(id===33){D.data.session=true;D.save();next=29}
  else if(id===31||id===32){D.data.settings["password-flow"]=id===31?"ส่งคำขอจำลอง":"ตั้งรหัสผ่านจำลองสำเร็จ";D.save()}
  else if(id===16){D.data.requests.unshift({...v,_id:D.uid("REQ")});D.save()}
  else if(id===64||id===67){let t={...v,_id:D.uid("TKT"),date:D.now(),stage:"เปิดคำร้อง"};D.data.tickets.unshift(t);D.data.selection.ticket=t._id;D.save()}
  else if(id===20||id===21){D.data.reports.unshift({...v,kind:id===20?"ติดต่อผู้ลงประกาศ":"รายงานประกาศ",listing:selectedListing,date:D.now()});D.save()}
  else if(id===37){D.commit("profile",{...D.data.profile,...v})}
  else if(id===74){let o=D.currentOrder();if(o){o.stage=v.สถานะ||o.stage;D.save()}}
  else if(id>=72){D.data.settings["screen-"+id]=v;D.save()}
  mark("บันทึก "+screens[id-1].title,"ข้อมูลจำลอง");if(next)navigate(next);else refresh();toast("บันทึกข้อมูลจำลองแล้ว");
 });
 function enhance(){
  // Add semantic names and restore stored values. Sensitive fields never persisted.
  $$("#main .field").forEach((wrap,i)=>{let el=wrap.querySelector("input,select,textarea"),label=wrap.querySelector("label");if(!el||!label)return;let name=label.textContent.trim();el.dataset.label=name;if(!el.id)el.id="mock-field-"+state.id+"-"+i;label.htmlFor=el.id;if(el.type!=="password"&&el.type!=="file"&&!/รหัสยืนยัน|รหัส 6 หลัก/.test(name)){let vals=state.id===37?D.data.profile:D.data.settings["screen-"+state.id]||{};if(state.id===7&&el.id==="uid")el.value=D.data.selection.uid||"";else if(vals[name]!=null&&!el.value)el.value=vals[name];if(state.id===46&&el.type==="number"){el.min="1";el.max="100000";el.value||="100"}}});
  if(state.id===37)$$('#main [data-action^="settings:"]').forEach(b=>b.dataset.action="settings:"+b.closest(".kv").querySelector("span").textContent);
  if(state.id===44&&state.checkin){const b=$('[data-action="checkin"]');if(b)b.disabled=true}
  if(state.id===2){$("#main .filters input[type=range]")?.setAttribute("aria-label","ช่วงราคา");} if([15,57,59].includes(state.id)&&D.data.selection.item){const h=$("#main .split h2");if(h)h.textContent=D.data.selection.item}
  if(state.id===16){let el=$('#main [data-label="บริการที่เลือก"]');if(el&&!el.value)el.value=D.data.selection.item||""}
  if(state.id===20){let el=$('#main [data-label="ชื่อผู้ลงประกาศ"]');if(el)el.value||="ผู้ลงประกาศ "+selectedListing+" (ตัวอย่าง)"}
  if(state.id===7&&$("#uid"))$("#uid").value=D.data.selection.uid||""; if(D.data.session){const sign=$(".shell-signin");if(sign){sign.textContent="จัดการบัญชี";sign.href="#37"}const intro=$(".shell-account-intro strong");if(intro)intro.textContent=D.data.profile["ชื่อที่แสดง"]||D.data.profile["ชื่อผู้ใช้"]||"สมาชิกทดลอง"; const pop=$(".account-popover");if(pop&&!pop.querySelector("[data-action=logout]"))pop.insertAdjacentHTML("beforeend",button("ออกจากระบบ","logout","ghost"))}
  if(state.id===77)$$('#main .panel').forEach(p=>{let provider=p.querySelector("h2")?.textContent;if(D.records(screens[77]).some(x=>x.Provider===provider))p.querySelectorAll(".kv").forEach(n=>{if(n.textContent.includes("ข้อมูลล่าสุด"))n.querySelector("strong").textContent="มีประวัติ Sync จำลอง"})});
 }
 show=function(id){baseShow(id);enhance()};
 register("reset-filters",()=>{toast("ล้างตัวกรองแล้ว")});
 window.SocialOneMock={registry:R,store:D,navigate,refresh,closeDialog,dialog,info,show:()=>show(state.id),get route(){return state.id}};
 show(state.id);
})();

;
/* SocialOne service desk — offline mock catalogue; no provider calls. */
(() => {
 const app=window.SocialOneMock,D=app.store,oldRender=render;
 const platforms=[
 ["ทั้งหมด","☰","#175da9",[]],["Facebook","f","#1877f2",["facebook.com","fb.com","fb.watch"]],["TikTok","♪","#152c48",["tiktok.com"]],["Instagram","◎","#d84c8e",["instagram.com"]],["YouTube","▶","#e52d3b",["youtube.com","youtu.be"]],["X / Twitter","𝕏","#29374a",["x.com","twitter.com"]],["Shopee","S","#f05b31",["shopee.co.th","shopee.com"]],["Twitch","T","#7543d4",["twitch.tv"]],["Kick","K","#30a42c",["kick.com"]],["LINE","L","#12b45a",["line.me"]],["เว็บไซต์ / Traffic","◎","#3369a9",[]],["อื่น ๆ","+","#64748b",[]]
 ];
 const cats=[
 ["content","วางแผนคอนเทนต์","รายการวางแผนและเตรียมเนื้อหาสำหรับแคมเปญ"],["campaign","โปรโมตคอนเทนต์ / โฆษณา","ตัวอย่างคำขอแคมเปญโปรโมตผ่านช่องทางที่ได้รับอนุญาต"],["report","รายงานและวิเคราะห์","รายการตัวอย่างสำหรับวัดผลและรายงานแคมเปญ"],["creative","ออกแบบสื่อคอนเทนต์","สร้างแนวทางสื่อและชิ้นงานสำหรับช่องทางของคุณ"]
 ];
 const options=[
 ["content","01","แพ็กเกจวางแผนคอนเทนต์",18,100,10000,"1–2 วัน"],["content","02","แพ็กเกจจัดการคอนเทนต์",35,100,5000,"2–3 วัน"],
 ["campaign","03","แคมเปญโปรโมตวิดีโอ",29,100,6000,"1–3 วัน"],["campaign","04","แคมเปญโฆษณาแบบกำหนดเป้าหมาย",58,100,10000,"2–5 วัน"],
 ["report","05","รายงานสถิติคอนเทนต์",27,100,10000,"1–2 วัน"],["report","06","รายงานผลแคมเปญ",45,100,6000,"2–3 วัน"],
 ["creative","07","เตรียมสื่อสำหรับแคมเปญ",49,100,10000,"2–4 วัน"],["creative","08","ออกแบบชุดคอนเทนต์",79,100,5000,"3–5 วัน"]
 ];
 const defaults=()=>({platform:"ทั้งหมด",cat:"content",service:"01",query:"",link:"",qty:1000,mode:"single",batch:"",check:[],accepted:false,checkerMessage:"",historyQuery:"",historyDone:""});
 const getDraft=()=>D.data.selection.social??(D.data.selection.social=defaults());
 const save=()=>D.save();
 const lookup=name=>platforms.find(p=>p[0]===name)||platforms[0];
 const service=()=>options.find(o=>o[1]===getDraft().service)||options[0];
 const match=(o,q)=>!q||[o[2],cats.find(c=>c[0]===o[0])?.[1],o[1],"SO-"+o[1],getDraft().platform].join(" ").toLowerCase().includes(q.toLowerCase());
 const labels={ok:"รูปแบบผ่าน",risk:"ควรตรวจเพิ่ม",bad:"ลิงก์ไม่ถูกต้อง",unknown:"ตรวจไม่ได้"};
 const plname=()=>getDraft().platform==="ทั้งหมด"?"ไม่จำกัดแพลตฟอร์ม":getDraft().platform;
 const icon=(label,c)=>'<span class="so-platform-icon" style="--platform-color:'+c+'">'+esc(label)+'</span>';
 const activeService=()=>{const d=getDraft();return d.platform==="ทั้งหมด"?"ทุกแพลตฟอร์ม":d.platform};
 const selectOptions=(list,value)=>list.map(x=>'<option value="'+esc(x[0])+'" '+(x[0]===value?'selected':'')+'>'+esc(x[1])+'</option>').join("");
 const distinct=lines=>[...new Set(String(lines||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
 const hostMatch=(host,domains)=>domains.some(domain=>host===domain||host.endsWith("."+domain));
 function checkOne(raw){
  try{
   const url=new URL(raw);
   if(!["https:","http:"].includes(url.protocol)||!url.hostname.includes(".")||url.username||url.password)return {raw,status:"bad",msg:"ใช้ URL เว็บ HTTP/HTTPS ที่ไม่มีข้อมูลเข้าสู่ระบบ"};
   if(url.protocol!=="https:")return {raw,status:"risk",msg:"แนะนำให้ใช้ HTTPS"};
   const p=lookup(getDraft().platform);
   if(p[3].length&&!hostMatch(url.hostname,p[3]))return {raw,status:"risk",msg:"โดเมนไม่ตรงกับแพลตฟอร์มที่เลือก"};
   if(p[0]==="ทั้งหมด"&&!platforms.some(x=>hostMatch(url.hostname,x[3])))return {raw,status:"unknown",msg:"ไม่มีตัวตรวจโดเมนสำหรับเว็บไซต์นี้"};
   if(url.pathname==="/"||!url.pathname)return {raw,status:"risk",msg:"อาจเป็นลิงก์หน้าแรก เลือกลิงก์เนื้อหาที่ต้องการ"};
   return {raw,status:"ok",msg:"ตรงตามรูปแบบ URL เท่านั้น ไม่ได้ตรวจสถานะออนไลน์"};
  }catch{return {raw,status:"bad",msg:"ไม่ใช่ URL ที่มีรูปแบบถูกต้อง"}}
 }
 function linkList(){const d=getDraft();return distinct(d.link)}
 function costs(){const d=getDraft(),o=service(),links=linkList().length,qty=Number(d.qty)||0;return {links,qty,rate:o[3],total:Math.max(0,qty)*links*o[3]/1000}}
 function example(){const p=lookup(getDraft().platform),host=p[3][0]||"tiktok.com";const path=host==="tiktok.com"?"/@socialone_demo/video/123456789":host==="youtube.com"?"/watch?v=demo123":"/socialone_demo/post/example";return "https://www."+host+path}
 const step=(label,body,cls="")=>'<section class="so-service-panel '+cls+'"><h2>'+label+'</h2>'+body+'</section>';
 function selectedOptions(){const d=getDraft(),q=d.query.trim();const matches=options.filter(o=>match(o,q));let filteredCats=cats.filter(c=>matches.some(o=>o[0]===c[0]));if(!filteredCats.length)return {groups:[],items:[]};if(!filteredCats.some(c=>c[0]===d.cat))d.cat=filteredCats[0][0];let items=matches.filter(o=>o[0]===d.cat);if(!items.some(o=>o[1]===d.service))d.service=items[0]?.[1]||"";return {groups:filteredCats,items}}
 function selectionFields(){
  let d=getDraft(),{groups,items}=selectedOptions(),o=service();
  return '<div class="so-field"><label for="so-category">หมวดหมู่บริการ</label><select id="so-category" '+(!groups.length?"disabled":"")+'>'+ (groups.length?selectOptions(groups.map(c=>[c[0],plname()+" · "+c[1]]),d.cat):'<option>ไม่พบหมวดหมู่</option>')+'</select></div>'+
  '<div class="so-field"><label for="so-service">รายการบริการ <small>'+items.length+' รายการ</small></label><select id="so-service" '+(!items.length?"disabled":"")+'>'+(items.length?selectOptions(items.map(a=>[a[1],"SO-"+a[1]+" · "+a[2]+" · "+money(a[3])+" / 1,000 หน่วย"]),d.service):'<option>ไม่พบรายการ ลองค้นหาคำอื่น</option>')+'</select></div>';
 }
 function description(){let d=getDraft();if(!options.some(x=>match(x,d.query.trim())))return '<div class="so-check-empty">ไม่พบบริการที่ตรงกับคำค้น</div>';let o=service(),c=cats.find(c=>c[0]===o[0]);return '<div class="so-description"><div class="so-description-top"><span class="so-service-code">SO-'+o[1]+'</span><span class="so-state">บริการตัวอย่าง</span></div><h3>'+esc(activeService()+" · "+o[2])+'</h3><p>'+esc(c[2])+' — ราคาและเวลาเป็นข้อมูลสมมติสำหรับทดสอบหน้าจอ</p><div class="so-facts"><div><small>ราคาต่อ 1,000 หน่วย</small><strong>'+money(o[3])+'</strong></div><div><small>จำนวนขั้นต่ำ – สูงสุด</small><strong>'+o[4].toLocaleString("th-TH")+' – '+o[5].toLocaleString("th-TH")+'</strong></div><div><small>เวลาประมาณการ</small><strong>'+o[6]+'</strong></div></div><details class="so-terms"><summary>รายละเอียดและเงื่อนไขบริการ</summary><ul><li>ใช้ข้อมูลจำลองเท่านั้น ไม่ส่งคำสั่งไปยังผู้ให้บริการ</li><li>โปรดระบุลิงก์ที่มีสิทธิ์ใช้และตรวจสอบเงื่อนไขของแพลตฟอร์ม</li><li>ราคาคำนวณตัวอย่าง ไม่รับประกันผลลัพธ์หรือระยะเวลา</li></ul></details></div>'}
 function checkerHTML(){
  const d=getDraft(),rs=d.check||[],counts=Object.fromEntries(Object.keys(labels).map(s=>[s,rs.filter(r=>r.status===s).length]));
  return '<div class="so-status-grid">'+Object.keys(labels).map(s=>'<div class="so-check-stat '+s+'"><strong>'+counts[s]+'</strong><span>'+labels[s]+'</span></div>').join("")+'</div><div class="so-check-results" aria-live="polite">'+(rs.length?rs.map(r=>'<div class="so-result-row"><span class="so-result-badge '+r.status+'">'+labels[r.status]+'</span><div><strong>'+esc(r.raw)+'</strong><small>'+esc(r.msg)+'</small></div></div>').join(""):'<div class="so-check-empty">'+ico("search",26)+'<span>'+esc(d.checkerMessage||"วางลิงก์แล้วกดตรวจรูปแบบเพื่อดูผล")+'</span></div>')+'</div><div class="so-controls">'+button("คัดลอกทั้งหมด","social-copy:all","ghost")+button("คัดลอกที่ผ่าน","social-copy:ok","ghost")+button("ใช้ลิงก์ที่ผ่าน","social-transfer","primary")+'</div>';
 }
 function checker(){let d=getDraft();return '<div class="so-tools-grid"><article class="so-tool"><div class="so-tool-icon">'+ico("order",23)+'</div><div><h3>ชุดลิงก์ตัวอย่าง</h3><p>เพิ่มชุดข้อมูลสมมติเพื่อทดสอบผลตรวจหลายสถานะ</p></div>'+button("โหลดตัวอย่าง","social-example","ghost")+'</article><article class="so-tool"><div class="so-tool-icon">'+ico("help",23)+'</div><div><h3>เตรียมลิงก์คอนเทนต์</h3><p>วิธีคัดลอกลิงก์และตรวจโดเมนก่อนส่งคำขอ</p></div>'+button("ดูคำแนะนำ","social-guide","ghost")+'</article></div><div class="so-checker"><div class="so-checker-head"><div><h3>'+ico("shield",22)+' ตรวจรูปแบบลิงก์ '+esc(d.platform==="ทั้งหมด"?"ทุกแพลตฟอร์ม":d.platform)+'</h3><p>ตรวจ URL ภายในเบราว์เซอร์ ไม่ได้ตรวจยอดวิวหรือสถานะบัญชีจริง</p></div><span class="so-state" id="so-link-count">'+distinct(d.batch).length+' ลิงก์</span></div><div class="so-checker-grid"><div><label for="so-batch">วางลิงก์ (1 ลิงก์ต่อบรรทัด)</label><textarea id="so-batch" placeholder="'+esc(example())+'\n...">'+esc(d.batch)+'</textarea>'+button("ตรวจรูปแบบลิงก์","social-check","primary")+'</div><div><label>ผลการตรวจรูปแบบ</label><div id="so-check-output">'+checkerHTML()+'</div></div></div></div>'}
 function summary(){const d=getDraft(),o=service(),c=costs();return '<div class="so-summary-top"><div class="so-tool-icon">'+ico("cart",25)+'</div><h2>สรุปคำขอ</h2></div><span class="so-state">ทดสอบเท่านั้น</span><dl><div><dt>แพลตฟอร์ม</dt><dd id="so-summary-platform">'+esc(plname())+'</dd></div><div><dt>บริการ</dt><dd id="so-summary-service">'+esc(o[2])+'</dd></div><div><dt>ราคาต่อ 1,000 หน่วย</dt><dd id="so-summary-rate">'+money(c.rate)+'</dd></div><div><dt>จำนวนหน่วยต่อรายการ</dt><dd id="so-summary-qty">'+c.qty.toLocaleString("th-TH")+'</dd></div><div><dt>ลิงก์</dt><dd id="so-summary-links">'+c.links+'</dd></div><div><dt>เวลาโดยประมาณ</dt><dd id="so-summary-time">'+o[6]+'</dd></div></dl><div class="so-summary-total"><span>ยอดประมาณการ</span><strong id="so-summary-total">'+money(c.total)+'</strong></div><p class="so-small">ไม่หักเครดิต ไม่เรียก API และไม่ส่งคำขอออกจากเว็บไซต์</p><a href="#17" class="ghost so-full">'+ico("order",19)+' ประวัติคำขอ</a>'}
 function workspace(s){
  let d=getDraft();const found=selectedOptions().items.length;let o=service();
  return '<div class="so-service-workspace"><div class="so-service-top"><div class="so-service-intro"><div class="so-service-symbol">'+ico("social",28)+'</div><div><h2>ศูนย์บริการโซเชียล</h2><p>เลือกบริการ เตรียมข้อมูล และสร้างคำขอในที่เดียว</p></div></div><a class="ghost" href="#17">'+ico("order",20)+' ประวัติคำขอ</a></div><div class="so-service-alert">'+ico("shield",20)+' <span><strong>โหมดทดลอง</strong> · แค็ตตาล็อกจำลอง ไม่มีการซื้อหรือเพิ่มยอดจริง</span></div><div class="so-service-layout"><div class="so-service-main">'+
  step("เลือกแพลตฟอร์ม",'<div class="so-platform-grid" role="group" aria-label="แพลตฟอร์ม">'+platforms.map(p=>'<button type="button" data-action="social-platform:'+esc(p[0])+'" class="so-platform '+(d.platform===p[0]?"active":"")+'" aria-pressed="'+(d.platform===p[0])+'">'+icon(p[1],p[2])+'<span>'+esc(p[0])+'</span>'+(d.platform===p[0]?'<span class="so-selected-mark">✓</span>':'')+'</button>').join("")+'</div><div class="so-search">'+ico("search",21)+'<input id="so-search" aria-label="ค้นหาบริการ" placeholder="ค้นหาชื่อบริการ หรือรหัส SO-..." value="'+esc(d.query)+'"><button type="button" data-action="social-clear-search" class="ghost" aria-label="ล้างการค้นหา">ล้าง</button></div><div id="so-choice-fields">'+selectionFields()+'</div>')+
  step("คำอธิบายบริการ",'<div id="so-description">'+description()+'</div>')+
  step("เครื่องมือเตรียมคำขอ",checker(),"so-tools-section")+
  step("ข้อมูลคำขอ",'<form id="so-order"><div class="so-mode" role="group" aria-label="ประเภทคำขอ"><button type="button" class="'+(d.mode==="single"?"active":"")+'" data-action="social-mode:single">ลิงก์เดียว</button><button type="button" class="'+(d.mode==="multi"?"active":"")+'" data-action="social-mode:multi">หลายลิงก์</button></div><div class="so-field"><label for="so-order-link">ลิงก์คอนเทนต์ <span class="so-required">*</span></label><div class="so-order-link-row">'+(d.mode==="multi"?'<textarea id="so-order-link" required placeholder="1 ลิงก์ต่อบรรทัด">'+esc(d.link)+'</textarea>':'<input type="text" id="so-order-link" required value="'+esc(d.link)+'" placeholder="'+esc(example())+'">')+button("ใช้ตัวอย่าง","social-use-example","ghost")+'</div><p class="so-small">ลิงก์ต้องเป็นของเนื้อหาที่คุณมีสิทธิ์ใช้</p></div><div class="so-field"><label for="so-qty">จำนวนหน่วยต่อรายการ <span class="so-required">*</span></label><input id="so-qty" type="number" required min="'+o[4]+'" max="'+o[5]+'" step="1" value="'+esc(d.qty)+'"><p class="so-small" id="so-limit">ขั้นต่ำ '+o[4].toLocaleString("th-TH")+' · สูงสุด '+o[5].toLocaleString("th-TH")+'</p></div><div class="so-order-price"><span>ยอดประมาณการ</span><strong id="so-order-total">'+money(costs().total)+'</strong></div><label class="so-consent"><input type="checkbox" id="so-accept" '+(d.accepted?"checked":"")+' required> ฉันเข้าใจว่าเป็นคำขอจำลอง ไม่มีการชำระเงินจริง</label><div id="so-feedback" aria-live="polite"></div><button type="submit" class="primary so-submit" '+(found?"":"disabled")+'>'+ico("order",20)+' สร้างคำขอจำลอง</button></form>')+
  '</div><aside class="so-service-summary" id="so-summary">'+summary()+'</aside></div></div>';
 }
 function historyPage(){
  let d=getDraft(),rows=D.data.requests;
  let visible=rows.filter(r=>[r._id,r["แพลตฟอร์ม"],r["บริการ"],r["บริการที่เลือก"],r.link].join(" ").toLowerCase().includes(d.historyQuery.toLowerCase()));
  return '<div class="so-service-workspace"><div class="so-service-top"><div class="so-service-intro"><div class="so-service-symbol">'+ico("order",28)+'</div><div><h2>ประวัติคำขอโซเชียล</h2><p>รายการที่บันทึกในเครื่องสำหรับทดสอบ</p></div></div><a class="primary" href="#13">สร้างคำขอใหม่</a></div>'+(d.historyDone?'<div class="so-service-alert"><span>✓ บันทึกคำขอ '+esc(d.historyDone)+' สำเร็จ · ไม่มีธุรกรรมจริง</span></div>':'')+'<section class="so-service-panel"><div class="so-search">'+ico("search",21)+'<input id="so-history-search" aria-label="ค้นหาคำขอ" placeholder="ค้นหาเลขคำขอ แพลตฟอร์ม หรือบริการ" value="'+esc(d.historyQuery)+'"></div><div id="so-history-list">'+historyRows(visible)+'</div></section></div>';
 }
 function historyRows(rows){return rows.length?'<div class="so-history-list">'+rows.map(r=>'<article class="so-history-row"><div class="so-history-icon">'+ico("order",22)+'</div><div><strong>'+esc(r["บริการ"]||r["บริการที่เลือก"]||"คำขอบริการ")+'</strong><p>'+esc(r._id)+' · '+esc(r["แพลตฟอร์ม"]||"ตัวอย่าง")+'</p></div><div class="so-history-meta"><span class="so-state">บันทึกจำลอง</span><strong>'+money(Number(r.total)||0)+'</strong></div>'+button("ดูรายละเอียด","social-history:"+r._id,"ghost")+'</article>').join("")+'</div>':'<div class="so-check-empty">'+ico("order",32)+'<span>ไม่พบคำขอบริการ</span><a href="#13" class="primary">เลือกบริการ</a></div>'}
 function refreshSummary(){const d=getDraft(),o=service(),c=costs();const setText=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v};setText("so-summary-platform",plname());setText("so-summary-service",o[2]);setText("so-summary-rate",money(c.rate));setText("so-summary-qty",c.qty.toLocaleString("th-TH"));setText("so-summary-links",c.links);setText("so-summary-time",o[6]);setText("so-summary-total",money(c.total));setText("so-order-total",money(c.total));setText("so-limit","ขั้นต่ำ "+o[4].toLocaleString("th-TH")+" · สูงสุด "+o[5].toLocaleString("th-TH"));let qty=$("#so-qty");if(qty){qty.min=o[4];qty.max=o[5]}}
 function refreshFields(){let el=$("#so-choice-fields");if(!el)return;el.innerHTML=selectionFields();$("#so-description").innerHTML=description();refreshSummary();let submit=$("#so-order button[type=submit]");if(submit)submit.disabled=!options.some(o=>match(o,getDraft().query.trim()))}
 function refreshChecker(){let x=$("#so-check-output");if(x)x.innerHTML=checkerHTML();let c=$("#so-link-count");if(c)c.textContent=distinct(getDraft().batch).length+" ลิงก์"}
 function pickPlatform(name){const d=getDraft();d.platform=lookup(name)[0];d.query="";d.check=[];d.checkerMessage="";save();app.refresh();toast("เลือก "+name)}
 function action(key,handler){app.registry.set("social-"+key,handler)}
 action("platform",(_,name)=>pickPlatform(name));
 action("clear-search",()=>{getDraft().query="";save();if($("#so-search"))$("#so-search").value="";refreshFields();toast("ล้างการค้นหาแล้ว")});
 action("example",()=>{let d=getDraft();d.batch=[example(),"http://www.example.invalid/demo","not-a-url","https://www.example.invalid/test"].join("\n");d.check=[];d.checkerMessage="เพิ่มชุดลิงก์ตัวอย่างแล้ว";save();$("#so-batch").value=d.batch;refreshChecker();toast("โหลดชุดตัวอย่างแล้ว")});
 action("guide",()=>app.info("เตรียมลิงก์คอนเทนต์",'<p>คัดลอกลิงก์เนื้อหาจากแพลตฟอร์มของคุณที่ได้รับอนุญาตให้ใช้</p><p>ใช้ HTTPS และวาง 1 ลิงก์ต่อบรรทัด ระบบตรวจเฉพาะรูปแบบ URL และโดเมน ไม่เปิดเว็บภายนอก</p><div class="mock-result">ตัวอย่าง: '+esc(example())+'</div>'));
 action("check",()=>{let d=getDraft(),lines=distinct(d.batch);d.check=lines.slice(0,50).map(checkOne);d.checkerMessage=lines.length?"":"กรุณาวางลิงก์ก่อนตรวจสอบ";save();refreshChecker();toast(lines.length?"ตรวจรูปแบบ "+d.check.length+" ลิงก์แล้ว"+(lines.length>50?" (จำกัด 50)":""):"กรุณาวางลิงก์ก่อน")});
 action("copy",(_,kind)=>{let d=getDraft(),rs=kind==="ok"?d.check.filter(r=>r.status==="ok"):d.check;let value=rs.map(r=>r.raw).join("\n");if(!value){app.info("ยังไม่มีลิงก์ให้คัดลอก","<p>ตรวจรูปแบบลิงก์ก่อนคัดลอก</p>");return}if(!qaMode)navigator.clipboard?.writeText(value).catch(()=>{});app.info("คัดลอกลิงก์",'<textarea readonly aria-label="ลิงก์สำหรับคัดลอก">'+esc(value)+'</textarea><p class="so-small">เลือกข้อความและคัดลอกด้วยอุปกรณ์ได้</p>')});
 action("transfer",()=>{let d=getDraft(),valid=d.check.filter(r=>r.status==="ok");if(!valid.length){app.info("ไม่มีลิงก์ที่ผ่านรูปแบบ","<p>ตรวจสอบลิงก์และลองอีกครั้ง</p>");return}d.link=valid.map(r=>r.raw).join("\n");d.mode=valid.length>1?"multi":"single";save();app.refresh();$("#so-order-link")?.scrollIntoView({block:"center",behavior:"smooth"});toast("ส่งลิงก์ที่ผ่านไปยังแบบฟอร์มแล้ว")});
 action("mode",(_,mode)=>{let d=getDraft();d.mode=mode==="multi"?"multi":"single";if(d.mode==="single")d.link=distinct(d.link)[0]||"";save();app.refresh();toast(d.mode==="multi"?"โหมดหลายลิงก์":"โหมดลิงก์เดียว")});
 action("use-example",()=>{let d=getDraft();d.link=example();save();$("#so-order-link").value=d.link;refreshSummary();toast("ใช้ลิงก์ตัวอย่างแล้ว")});
 action("history",(_,id)=>{const r=D.data.requests.find(x=>x._id===id);if(r)app.info("รายละเอียดคำขอ "+id,'<dl class="so-detail-list"><dt>แพลตฟอร์ม</dt><dd>'+esc(r["แพลตฟอร์ม"]||"ตัวอย่าง")+'</dd><dt>บริการ</dt><dd>'+esc(r["บริการ"]||r["บริการที่เลือก"]||"—")+'</dd><dt>จำนวน</dt><dd>'+esc(r.qty||"—")+'</dd><dt>ลิงก์</dt><dd>'+esc(r.link||r["URL คอนเทนต์"]||"—")+'</dd><dt>ยอดประมาณการ</dt><dd>'+money(Number(r.total)||0)+'</dd><dt>สถานะ</dt><dd>บันทึกจำลอง</dd></dl>')});
 document.addEventListener("input",e=>{
  const d=getDraftIfVisible();if(!d)return;let t=e.target;
  if(t.id==="so-search"){d.query=t.value;refreshFields();save()}
  if(t.id==="so-batch"){d.batch=t.value;d.check=[];d.checkerMessage="";refreshChecker();save()}
  if(t.id==="so-order-link"){d.link=t.value;save();refreshSummary()}
  if(t.id==="so-qty"){d.qty=t.value;save();refreshSummary()}
  if(t.id==="so-history-search"){d.historyQuery=t.value;save();$("#so-history-list").innerHTML=historyRows(D.data.requests.filter(r=>[r._id,r["แพลตฟอร์ม"],r["บริการ"],r["บริการที่เลือก"],r.link].join(" ").toLowerCase().includes(d.historyQuery.toLowerCase())))}
 });
 function getDraftIfVisible(){return state.id>=13&&state.id<=17?getDraft():null}
 document.addEventListener("change",e=>{const d=getDraftIfVisible();if(!d)return;const t=e.target;if(t.id==="so-category"){d.cat=t.value;d.service=options.find(o=>o[0]===d.cat&&match(o,d.query.trim()))?.[1]||"";d.accepted=false;refreshFields();$("#so-accept").checked=false;save()}if(t.id==="so-service"){d.service=t.value;d.accepted=false;refreshFields();$("#so-accept").checked=false;save()}if(t.id==="so-accept"){d.accepted=t.checked;save()}});
 document.addEventListener("submit",e=>{
  if(e.target.id!=="so-order")return;
  e.preventDefault();e.stopImmediatePropagation();
  let d=getDraft(),c=costs(),o=service(),links=linkList(),feedback=$("#so-feedback");
  const fail=msg=>{feedback.innerHTML='<div class="mock-result" role="alert">'+esc(msg)+'</div>';toast(msg)};
  if(!d.accepted||!links.length||!Number.isInteger(c.qty)||c.qty<o[4]||c.qty>o[5])return fail("กรุณาตรวจสอบจำนวน ลิงก์ และยอมรับเงื่อนไข");
  if(links.length>50||(d.mode==="single"&&links.length!==1)||links.some(x=>checkOne(x).status!=="ok"))return fail("กรุณาใช้ลิงก์ HTTPS ที่ผ่านการตรวจรูปแบบและตรงแพลตฟอร์ม");
  if(!options.some(x=>match(x,d.query.trim())))return fail("กรุณาเลือกรายการบริการ");
  const id=D.uid("SOC");D.data.requests.unshift({_id:id,"แพลตฟอร์ม":plname(),"บริการ":o[2],"หมวดหมู่":cats.find(c=>c[0]===o[0])[1],link:links.join("\n"),qty:c.qty,rate:c.rate,total:c.total,date:D.now()});D.log("สร้างคำขอโซเชียลจำลอง",id);d.historyDone=id;d.link="";d.accepted=false;d.historyQuery="";save();app.navigate(17);toast("สร้างคำขอจำลองสำเร็จ");
 },true);
 render=function(s){return s.id>=13&&s.id<=16?workspace(s):s.id===17?historyPage():oldRender(s)};
 // Handle entry from the home platform strip before other route handlers run.
 document.addEventListener("click",e=>{const a=e.target.closest("[data-platform-pick]");if(a&&platforms.some(p=>p[0]===a.dataset.platformPick)){const d=getDraft();d.platform=a.dataset.platformPick;d.query="";d.check=[];save()}},true);
  if(state.id>=13&&state.id<=17)app.refresh();
})();

;
/* Browser-side action audit. Isolated memory store, synthetic fixtures, actual DOM
   click/submit/change. No network, clipboard writes or production data changes. */
if(qaMode) (() => {
 const app=window.SocialOneMock,D=app.store;
 const initial=D.snapshot();
 D.data.tickets.push({_id:"QA-TICKET",หัวข้อ:"คำร้องทดสอบ",stage:"เปิดคำร้อง",date:"วันนี้"});
 D.data.requests.push({_id:"QA-REQ",แพลตฟอร์ม:"YouTube",บริการ:"Content support"});
 D.data.selection.ticket="QA-TICKET"; D.data.recent=["RoV"];D.data.points=20;
 D.order([{game:"RoV",package:"100 เครดิต",price:49}], "สำเร็จ",49);
 D.transaction("เติมเครดิต",500);
 D.data.orders.push({id:"QA-REFUND",items:[{game:"RoV",package:"100 เครดิต",price:49}],stage:"คืนเครดิตแล้ว",paid:49,date:"วันนี้"});
 for(let s of screens)if(s.type==="admin"||s.type==="table") D.records(s);
 const baseline=D.snapshot(),stateBase={...state,balance:500,cart:[{game:"RoV",package:"100 เครดิต",price:49,uid:"123456789"}],favorites:["RoV"],checkin:false,game:"RoV",price:49,package:"100 เครดิต",search:""};
 function reset(id){app.closeDialog();D.restore(baseline);Object.assign(state,structuredClone(stateBase));selectedPlatform="HBO Max";selectedPlan=0;selectedGear=0;selectedListing="RoV";selectedService="ทั้งหมด";app.navigate(id);$("#toast").classList.remove("show");$("#toast").textContent=""}
 const label=e=>(e.getAttribute("aria-label")||e.textContent?.trim()||e.placeholder||e.name||e.tagName).replace(/\s+/g," ").slice(0,85);
 const list=(selector)=>Array.from(document.querySelectorAll(selector));
 const effects=()=>JSON.stringify({route:state.id,cart:state.cart,balance:state.balance,theme:state.theme,game:state.game,price:state.price,fav:state.favorites,record:D.snapshot(),selected:[selectedPlatform,selectedPlan,selectedGear,selectedListing,gamePageNum],dialog:!!document.querySelector("dialog[open]"),focus:document.activeElement?.id,menu:$("#sidebar").classList.contains("open"),toast:$("#toast").textContent,main:$("#main").innerHTML.replace(/ style="[^"]*"/g,""),active:[...document.querySelectorAll(".active,.selected,[open],.hidden,[aria-expanded=true]")].map(x=>x.className+":"+label(x)).join("|")});
 const errors=[];addEventListener("error",e=>errors.push(e.message));addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));
 const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
 function sample(el){if(el.type==="checkbox"||el.type==="radio"){el.click();return}if(el.tagName==="SELECT"){el.selectedIndex=el.options.length>1?1:0;el.dispatchEvent(new Event("change",{bubbles:true}));return}if(el.type==="file")return;if(el.type==="range")el.value=String((Number(el.max)||100)/3);else if(el.type==="email")el.value="qa@example.invalid";else if(el.type==="number")el.value="125";else if(el.type==="password")el.value="DemoPass123!";else if(/uid|รหัส 6 หลัก|รหัสยืนยัน/i.test(el.id+" "+el.dataset.label))el.value="123456";else if(el.id==="so-order-link")el.value="https://www.tiktok.com/@socialone_demo/video/123456789";else if(el.id==="mock-coupon")el.value="SO-DEMO";else el.value=el.matches(".localfilter,#membersearch")?"Ro":"QA Mock";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))}
 function controls(scope){return list(scope+" button,"+scope+" a[href^='#'],"+scope+" summary,"+scope+" input,"+scope+" select,"+scope+" textarea").filter(x=>!x.disabled&&x.type!=="hidden"&&x.type!=="file")}
 async function runScreen(id,includeShell=false){
  const issues=[],stats={buttons:0,links:0,forms:0,inputs:0,other:0,disabled:0,motion:0},startErr=errors.length;
  reset(id);
  const scope=includeShell?"#header, #market-navigation, #sidebar, #bottom, #site-footer":"#main";
  // Query each root separately so selectors stay properly scoped.
  const all=()=>scope.split(",").flatMap(q=>controls(q.trim()));
  const entries=all().map((e,i)=>({i,name:label(e),tag:e.tagName,type:e.type,action:e.dataset.action||"",href:e.getAttribute("href")||""}));
  stats.disabled=list("#main button:disabled,#main input[type=file]").length;
  for(const entry of entries){
   const {i,name,tag,type,href,action}=entry;
   try{
    reset(id);const el=all()[i];if(!el)throw Error("ไม่พบ control หลังคืนค่า");
    if(el.closest("details:not([open])")&&tag!=="SUMMARY")el.closest("details").open=true;
    if(el.closest(".market-filters")&&!el.matches("[data-filter-toggle]"))el.closest(".market-filters").classList.add("expanded");
    if(tag==="A"){stats.links++;const target=Number(href.slice(1));if(!screens[target-1])throw Error("Route ไม่ถูกต้อง");el.click();if(state.id!==target && !(id===10&&(target===11||target===12)))throw Error("Route ไม่เปลี่ยนเป็น "+target);continue}
    if(["INPUT","SELECT","TEXTAREA"].includes(tag)){stats.inputs++;sample(el);if(el.type==="checkbox"||el.type==="radio"||el.type==="range"||el.tagName==="SELECT"||el.value){}else throw Error("ค่าควบคุมไม่เปลี่ยน");continue}
    if(tag==="BUTTON"||tag==="SUMMARY"){
      stats[tag==="BUTTON"?"buttons":"other"]++;
      if(tag==="BUTTON"&&type==="submit"&&el.form){stats.forms++;[...el.form.querySelectorAll("input,textarea,select")].forEach(sample)}
      const before=effects(),wasOpen=tag==="SUMMARY"?el.parentElement.open:null;el.click();
      if(tag==="SUMMARY") {if(el.parentElement.open===wasOpen)throw Error("ไม่สามารถสลับเปิด/ปิดเมนู");continue}
      if(action==="reset-filters"||el.matches("[data-type-filter],[data-page],[data-filter],[data-plan],[data-member],[data-package]")&&el.matches(".active")||el.matches("[data-listing-filter].selected"))continue;
      if(effects()===before && !el.matches("[data-shell-search]"))throw Error("ไม่พบการเปลี่ยนแปลงสถานะ");
      const win=document.querySelector("dialog[open]");
      if(win){
        const form=win.querySelector("form"),confirm=win.querySelector("[data-mock-confirm]");
        if(form){const oldData=JSON.stringify(D.snapshot());form.querySelectorAll("input,textarea,select").forEach(sample);form.querySelector("button[type=submit]").click();stats.buttons++;stats.forms++;if(JSON.stringify(D.snapshot())===oldData&&!win.open)throw Error("บันทึกแล้วแต่ไม่พบการเปลี่ยนแปลงข้อมูล");if(win.open)throw Error("แบบฟอร์ม Modal ยังไม่ปิด")}
        else if(confirm){confirm.click();stats.buttons++;if(win.open)throw Error("ยืนยันแล้ว Modal ไม่ปิด")}
        else{win.querySelector("[data-mock-close]").click();stats.buttons++;if(win.open)throw Error("ปิด Modal ไม่สำเร็จ")}
      }
      if(el.matches("[data-shell-search]")&&!$("#global-search").classList.contains("search-open"))throw Error("ไม่เปิดช่องค้นหา");
    }
   }catch(e){issues.push({name,problem:e.message})}
  }
  reset(id);await nextFrame();
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.querySelector("#main")?.getAnimations().length>0||getComputedStyle(document.querySelector("#main")).transitionDuration!=="0s"||!!document.querySelector("#back-to-top");
  stats.motion=motion?1:0;if(!motion)issues.push({name:"Motion",problem:"ไม่พบ motion controller"});
  errors.slice(startErr).forEach(e=>issues.push({name:"JavaScript",problem:e}));
  return {id,includeShell,stats,issues};
 }
 async function scenarios(){
  const tests=[], run=(name,fn)=>{try{fn();tests.push({name,ok:true})}catch(e){tests.push({name,ok:false,error:e.message})}};
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const click=q=>{let e=document.querySelector(q);assert(e,"ไม่พบ "+q);e.click()};
  const submit=()=>{let f=document.querySelector("#main form");assert(f,"ไม่พบฟอร์ม");[...f.querySelectorAll("input,textarea,select")].forEach(sample);(f.querySelector("button[type=submit]")||f.querySelector("button")).click()};
  run("Top-up: UID → แพ็กเกจ → สรุป → สถานะ",()=>{reset(7);const uid=$("#uid");uid.value="123456789";uid.dispatchEvent(new Event("input",{bubbles:true}));click("[data-package='200 เครดิต']");click('#main a[href="#9"]');assert($("#main").textContent.includes("123456789"),"UID ไม่ถูกส่งต่อ");click('[data-action="topup-confirm"]');assert(state.id===10&&D.currentOrder().stage==="กำลังดำเนินการ","ไม่สร้างคำสั่งซื้อ");click('#main a[href="#11"]');assert(state.id===11&&D.currentOrder().stage==="สำเร็จ","สถานะไม่อัปเดต")});
  run("Wallet → เติมเครดิต → ตะกร้า → คูปอง → จ่าย → คืนเครดิต",()=>{reset(46);submit();assert(state.id===45&&state.balance===625,"เติมเครดิตไม่ตรง");app.navigate(7);click('[data-action="addcart"]');assert(state.cart.length===2,"ตะกร้าไม่เพิ่ม");app.navigate(49);$("#mock-coupon").value="SO-DEMO";click('[data-action="coupon"]');assert(D.data.coupon==="SO-DEMO","คูปองไม่บันทึก");app.navigate(47);const before=state.balance;click('[data-action="pay"]');assert(state.id===11&&state.cart.length===0&&state.balance===before-88,"การชำระเงินไม่ตรง");app.navigate(51);click('[data-action="refund"]');click("[data-mock-confirm]");assert(state.balance===before&&D.currentOrder().stage==="คืนเครดิตแล้ว","ยอดคืนเครดิตไม่ตรง")});
  run("คำร้อง → แชท → ประวัติ",()=>{reset(64);submit();assert(state.id===65&&D.data.tickets.length>baseline.tickets.length,"ไม่สร้างคำร้อง");$("#main input[name=msg]").value="QA conversation";click("#main form button");assert($("#messages").textContent.includes("QA conversation"),"แชทไม่บันทึก");app.navigate(63);assert($("#main").textContent.includes("QA Mock"),"ประวัติคำร้องไม่อัปเดต")});
  run("Admin CRUD → รายการใหม่ → แก้ไข → ลบ",()=>{reset(79);let initial=D.records(screens[78]).length;click('[data-action="add"]');let f=$("dialog form");f.querySelectorAll("input").forEach(sample);click("dialog button[type=submit]");assert(D.records(screens[78]).length===initial+1,"เพิ่มไม่สำเร็จ");let r=D.records(screens[78])[0];click('[data-action="record:'+r._id+'"]');$("dialog input").value="QA Edited";click("dialog button[type=submit]");assert(D.records(screens[78])[0]["ชื่อเกม"]==="QA Edited","แก้ไขไม่สำเร็จ");click('[data-action="delete:'+r._id+'"]');click("[data-mock-confirm]");assert(D.records(screens[78]).length===initial,"ลบไม่สำเร็จ")});
  run("บัญชีจำลอง → แก้โปรไฟล์ → ออกจากระบบ",()=>{reset(29);submit();assert(state.id===36&&D.data.session,"Login mock ไม่สำเร็จ");app.navigate(37);submit();assert(D.data.profile["ชื่อที่แสดง"]==="QA Mock","โปรไฟล์ไม่บันทึก");click('[data-action="logout"]');assert(state.id===29&&!D.data.session,"Logout ไม่สำเร็จ")});
  run("บริการ Social → คำขอ → ประวัติ",()=>{reset(16);submit();assert(state.id===17&&D.data.requests.length>baseline.requests.length,"ไม่สร้างคำขอ")});
  run("Social workspace → แพลตฟอร์ม → ตรวจลิงก์ → คำนวณราคา",()=>{reset(13);click('[data-action="social-platform:TikTok"]');assert($("#so-summary-platform").textContent==="TikTok","เลือกแพลตฟอร์มไม่สำเร็จ");click('[data-action="social-example"]');click('[data-action="social-check"]');assert(D.data.selection.social.check.length===4&&D.data.selection.social.check.some(r=>r.status==="ok"),"ตรวจรูปแบบลิงก์ไม่สำเร็จ");click('[data-action="social-transfer"]');assert($("#so-order-link").value.includes("tiktok.com"),"ไม่ได้ส่งลิงก์ไปแบบฟอร์ม");const before=D.data.requests.length;submit();assert(state.id===17&&D.data.requests.length===before+1,"คำขอไม่บันทึก");assert(D.data.requests[0]["แพลตฟอร์ม"]==="TikTok"&&D.data.requests[0].total>0,"ข้อมูลคำขอหรือราคาไม่ถูกต้อง")});
  return tests;
 }
 function clickPress(){document.querySelector("[data-package]")?.click()}
 window.SocialOneQA={runScreen,reset,scenarios, async motionSample(){
   reset(6);app.navigate(7);const routeAnimations=$("#main").getAnimations().length;clickPress();const buttonAnimations=$("[data-package]").getAnimations().length;const times=[];let last=performance.now();for(let i=0;i<25;i++){await nextFrame();const now=performance.now();times.push(now-last);last=now}
   return {routeAnimations,buttonAnimations,frames:times.length,median:Math.round(times.sort((a,b)=>a-b)[12]),max:Math.round(Math.max(...times)),reduced:matchMedia("(prefers-reduced-motion: reduce)").matches};
 }};
})();
