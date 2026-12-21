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
function sidebar(){const current=screens[state.id-1];$("#sidebar").innerHTML=`<div class="sidehead"><strong>รายการหน้าจอ</strong><span class="tag">110 หน้า</span><button class="iconbtn mobilemenu" data-action="menu" aria-label="ปิดเมนู">×</button></div><input class="sidefilter" id="screen-search" placeholder="ค้นหาหน้าจอ / ID" aria-label="ค้นหาหน้าจอ">${groups.map((g,i)=>`<details class="group" ${current.group===i?"open":""}><summary>${esc(g[4])} ${esc(g[0])} <span class="muted mini">(${g[3]-g[2]+1})</span></summary>${screens.slice(g[2]-1,g[3]).map(s=>`<a class="sidelink ${s.id===state.id?"active":""}" href="#${s.id}" data-screen="${esc(s.id+" "+s.title+" "+s.en)}"><span>${String(s.id).padStart(3,"0")}</span>${esc(s.title)}</a>`).join("")}</details>`).join("")}<div class="sidefoot">Master V4 · HTML/CSS Mockup<br>ข้อมูลทดสอบ · ไม่เชื่อมต่อ API</div>`}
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
case "reviews":return panel(`<div class="split"><div><span class="muted">คะแนนเฉลี่ยตัวอย่าง</span><div class="price" style="font-size:45px">— / 5</div><span class="review-stars" style="font-size:24px">☆☆☆☆☆</span><p class="muted">ยังไม่มีรีวิวจริง</p></div><div>${[5,4,3,2,1].map(n=>kv(n+" ดาว","—")).join("")}</div></div>${section("รีวิวจากลูกค้า",chips(["ทั้งหมด","เติมเกม","บริการโซเชียล"])+[1,2,3].map(n=>'<div class="kv"><div><strong>ผู้ใช้ตัวอย่าง '+n+'</strong><p class="muted mini">ข้อความรีวิวตัวอย่างสำหรับทดสอบการแสดงผล</p></div><span class="review-stars">☆☆☆☆☆</span></div>').join(""))}`);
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
function show(id){const previous=state.id;$("#sidebar").classList.remove("open");state.id=Number(id)||1;if(state.id<1||state.id>screens.length)state.id=104;const s=screens[state.id-1],g=groups[s.group];document.title=s.title+" | SocialOne";document.documentElement.dataset.theme=state.theme;header();sidebar();bottom();$("#main").innerHTML=`<div class="crumb"><a href="#1">SocialOne</a> / ${esc(g[0])} / ${esc(s.title)}</div>${[1,107,108].includes(s.id)?"":`<div class="pagehead"><div><h1>${esc(s.title)}</h1><p class="muted">${esc(s.en)}</p></div><span class="tag">หน้า ${String(s.id).padStart(3,"0")} / ${screens.length}</span></div>`}${render(s)}`;if(previous!==state.id)window.scrollTo({top:0,left:0,behavior:"instant"})}
function toast(msg){const e=$("#toast");e.textContent=msg;e.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.classList.remove("show"),2400)}
function route(){show(location.hash.slice(1)||1)}window.addEventListener("hashchange",route);
document.addEventListener("click",e=>{const a=e.target.closest("[data-game]");if(a){state.game=a.dataset.game;set("so-game",state.game)}const p=e.target.closest("[data-package]");if(p){state.package=p.dataset.package;state.price=Number(p.dataset.price);document.querySelectorAll(".pkg").forEach(n=>{n.classList.remove("active");if(n.hasAttribute("aria-pressed"))n.setAttribute("aria-pressed","false")});p.classList.add("active");if(p.hasAttribute("aria-pressed"))p.setAttribute("aria-pressed","true");const pack=$("#selected-package");if(pack)pack.textContent=state.package;const el=$("#game-price");if(el)el.textContent=money(state.price)}});

document.addEventListener("input",e=>{if(e.target.id==="screen-search"){let v=e.target.value.toLowerCase();document.querySelectorAll("#sidebar .group").forEach(g=>{let matched=0;g.querySelectorAll(".sidelink").forEach(a=>{let ok=a.dataset.screen.toLowerCase().includes(v);a.classList.toggle("hidden",!ok);if(ok)matched++});g.classList.toggle("hidden",!!v&&!matched);if(v&&matched)g.open=true})}if(e.target.classList.contains("localfilter")){let q=e.target.value.toLowerCase();document.querySelectorAll(".filteritem").forEach(n=>n.classList.toggle("hidden",!n.dataset.name.toLowerCase().includes(q)))}});
document.addEventListener("change",e=>{if(e.target.classList.contains("sorter")){const items=[...document.querySelectorAll(".filteritem")];if(e.target.selectedIndex===1)items.sort((a,b)=>a.dataset.name.localeCompare(b.dataset.name));items.forEach(n=>n.parentNode.appendChild(n))}});
route();

;
/* Shared SocialOne navigation and footer. Storefront and administration share the same shell. */
const shellChevron=()=>'<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const shellLink=(id,label,icon,extra='')=>`<a class="shell-menu-item" href="#${id}">${ico(icon,19)}<span>${esc(label)}</span>${extra}</a>`;
const shellAction=(action,label,icon)=>`<button type="button" class="shell-menu-item" data-action="${action}">${ico(icon,19)}<span>${esc(label)}</span></button>`;
function renderAppBar(){
  const admin=(state.id>=72&&state.id<=102||state.id===109||state.id===110);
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
          <div class="shell-menu-group"><div class="shell-menu-heading">พื้นที่ทดลอง</div>${shellLink(72,"ศูนย์จัดการระบบ","shield")}${shellAction("menu","ทะเบียน 110 หน้าจอ","grid")}<a class="shell-menu-item" href="ui-review.html?screen=${state.id}">${ico("gear",19)}<span>ตรวจหน้าจอทุกขนาด</span></a></div>
        </div>
      </details>
    </div>
  </div></div>`;
  // Main navigation is an independent bar, never a second dark utility toolbar.
  $("#market-navigation").innerHTML=admin?'':`<nav class="market-dock" aria-label="เมนูหลัก"><div class="market-dock-inner">
      ${navItems.slice(0,9).map(([id,label,icon])=>`<a class="market-dock-link ${navActive(id)?"active":""} ${id===1?"dock-home":""} ${id===3?"dock-promo":""}" href="#${id}" ${navActive(id)?'aria-current="page"':''}>${id===1?ico("home",18):id===3?ico("news",18):''}<span>${esc(label)}</span></a>`).join("")}
    </div></nav>`;
}
function renderBottomBar(){
  const list=[[1,"home","หน้าแรก"],[6,"game","เติมเกม"],[50,"order","คำสั่งซื้อ"],[38,"heart","รายการโปรด"],[37,"user","บัญชี"]];
  const active=(id)=>id===1?state.id===1:id===6?state.id>=6&&state.id<=12:id===50?state.id>=48&&state.id<=53:id===38?state.id===38:id===37?(state.id>=29&&state.id<=44&&state.id!==38):false;
  $("#bottom").innerHTML=list.map(([id,icon,label])=>`<a href="#${id}" class="${active(id)?"active":""}" ${active(id)?'aria-current="page"':''}>${ico(icon,22)}<span>${label}</span></a>`).join("");
}
const footLink=(id,label)=>`<a href="#${id}">${esc(label)}</a>`;
function renderSiteFooter(){
  const admin=(state.id>=72&&state.id<=102||state.id===109||state.id===110);
  $("#site-footer").innerHTML=admin?`<div class="footer-compact">${brand(72,"SocialOne Admin")}<span>พื้นที่ทดลอง · ไม่เชื่อมต่อ API</span>${footLink(1,"กลับหน้าร้าน")}</div>`:
  `<div class="footer-inner">
    <div class="footer-content">
      <div class="footer-brand">${brand()}<p>ศูนย์รวมเกมและบริการดิจิทัล</p><a class="footer-contact" href="#67">${ico("help",19)} ติดต่อทีมงาน</a></div>
      <div class="footer-links"><h2>บริการ</h2>${footLink(6,"เติมเกม")}${footLink(13,"บริการโซเชียล")}${footLink(18,"ตลาดไอดีเกม")}${footLink(22,"อุปกรณ์เกมมิ่ง")}${footLink(26,"สมาชิกดิจิทัล")}${footLink(107,"เติมเงินมือถือ")}${footLink(108,"บัตรเติมเงิน")}</div>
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
const ico=(name,size=22)=>{const paths={phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',card:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 9h20M6 15h5"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v6m4-6v6"/>',game:'<path d="M6 8h12a4 4 0 0 1 4 4l-1 6a3 3 0 0 1-5 1l-2-3h-4l-2 3a3 3 0 0 1-5-1l-1-6a4 4 0 0 1 4-4Z"/><path d="M6 11v5m-2.5-2.5h5M16 12h.01M19 15h.01"/>',
home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',search:'<circle cx="10.8" cy="10.8" r="7.5"/><path d="m16 16 5 5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 21h4"/>',cart:'<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 6V4h14m4 7h-6v5h6"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/>',moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18"/>',social:'<path d="m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',gear:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/>',crown:'<path d="m3 6 5 6 4-8 4 8 5-6-2 14H5Z"/>',tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="8" cy="8" r="1"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h5v5H7Zm8 0h3m-3 5h3M7 16h11"/>',help:'<circle cx="12" cy="12" r="10"/><path d="M9 8a3 3 0 1 1 5 2.5c-2 1-2 2.5-2 3.5m0 3h.01"/>',heart:'<path d="M20.8 8.6c0 5-8.8 10.6-8.8 10.6S3.2 13.5 3.2 8.6a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/>',order:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM8 10h8m-8 4h8m-8 4h5"/>',shield:'<path d="m12 2 9 4v7c0 4-4.5 7.5-9 9-4.5-1.5-9-5-9-9V6z"/><path d="m8 12 3 3 5-5"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',filter:'<path d="M3 5h18M6 12h12M10 19h4"/><circle cx="7" cy="5" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/>',diamond:'<path d="m3 8 4-5h10l4 5-9 13zM3 8h18M7 3l5 18 5-18"/>',check:'<path d="m5 12 4 4 10-10"/>',login:'<path d="M14 3h7v18h-7M3 12h14m-5-5 5 5-5 5"/>',compare:'<path d="M5 3v18M18 3v18M2 7h6m7 10h6"/>'
};return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.grid)+'</svg>'};
const brandMark=(tone="dark")=>`<img class="brand-art" src="assets/brand/socialone-logo-${tone}.png" width="${tone==="dark"?750:900}" height="${tone==="dark"?157:184}" alt="" aria-hidden="true">`;
const brand=(id=1,label="SocialOne หน้าแรก",tone="dark")=>`<a class="brand cyberbrand" href="#${id}" aria-label="${esc(label)}">${brandMark(tone)}<img class="brand-symbol" src="assets/brand/socialone-icon.png" width="256" height="256" alt="" aria-hidden="true"><span class="brand-custom-name">SocialOne</span></a>`;
const navItems=[[1,"หน้าแรก","home"],[6,"เติมเกม","game"],[13,"โซเชียลมีเดีย","social"],[18,"ตลาดไอดีเกม","user"],[22,"อุปกรณ์เกมมิ่ง","gear"],[26,"สมาชิกดิจิทัล","crown"],[107,"เติมเงินมือถือ","phone"],[108,"บัตรเติมเงิน","card"],[3,"กิจกรรม","news"],[54,"ข่าวสาร","news"],[61,"ช่วยเหลือ","help"]];
const oldRender=render,oldShow=show,oldSidebar=sidebar;
const catalogGames=[
 ["Magic Chess: Go Go","มือถือ","Moonton",3.08],["Blood Strike","มือถือ","อื่น ๆ",29.69],["Valorant","PC","Riot Games",141.50],["Free Fire","มือถือ","Garena",7.33],["RoV","มือถือ","Garena",11.06],["Genshin Impact","มือถือ","HoYoverse",187.54],["PUBG Mobile","มือถือ","อื่น ๆ",36.09],["Mobile Legends: Bang Bang","มือถือ","Moonton",33.35],["Dragon Raja","มือถือ","อื่น ๆ",28.99],["EOS RED","มือถือ","อื่น ๆ",53.26],["Honkai: Star Rail","PC","HoYoverse",39.00],["Call of Duty Mobile","มือถือ","อื่น ๆ",35.00]
];
const platformData=[["TikTok","♪","#111827","#ee3267"],["YouTube","▶","#ef2228","#a20d28"],["Facebook","f","#2586f6","#0750c7"],["Instagram","◎","#8c39ca","#f78c32"],["LINE","LINE","#09b74b","#018b3f"],["X","𝕏","#111827","#485163"],["Twitch","T","#6b35d9","#915afa"],["Discord","D","#5865f2","#3738a6"]];
const membershipData=[["Netflix","N","#141414","#c60a21"],["YouTube","▶","#ef101f","#9b0611"],["Disney+","D+","#153a78","#0772cf"],["HBO Max","max","#171a5c","#5c35e8"],["Canva","C","#12cfc3","#a344cc"],["CapCut","CC","#111827","#667085"],["ChatGPT","AI","#0b8e80","#065f56"],["Gemini","✦","#4579ff","#9b5cf1"]];
const gearData=["คีย์บอร์ด Mechanical","เมาส์ไร้สาย","หูฟัง Gaming","จอ Gaming","Game Controller","Mouse Pad"];
let gamePageNum=1;
let selectedPlatform="HBO Max",selectedPlan=0,selectedService="ทั้งหมด",selectedGear=0,selectedListing="RoV";
/* Hand-drawn icon family: irregular Bézier curves, rounded ink strokes and
   warm orange details. Drawn as original vector sketches, not brand assets. */
const socialGlyphs={
 "TikTok":'<path d="M15.2 4.4c.1 4.8-.7 10.1-.6 14.1.1 5-6.4 6.5-8.6 2.9-2.1-3.3 1.4-6.8 4.6-5.6"/><path class="social-accent" d="M15 4.6c1.4 3.9 3.4 5.8 7.7 6.2M18 9.1c1 1.4 2.7 2.4 4.9 2.7"/>',
 "YouTube":'<path d="M4.5 7.5C7 5.6 21 5.8 23.3 7.6c2.6 2.4 2.1 11.5.3 13.3-3 2.1-16.5 1.7-19.2-.1-2.1-2.5-2-10.6.1-13.3Z"/><path class="social-accent" d="m11.5 10 7 4.3-7.1 4.1z"/>',
 "Facebook":'<path d="M12 24.4V15H8.1l.1-3.6H12V8.6c0-4.5 2.1-6.3 6.2-6.1l2.7.2-.1 3.5-2.5.1c-1.7.2-2.3.8-2.4 2.5l.1 2.6h4.4l-.5 3.6H16v9.5"/><path class="social-accent" d="M8.4 11.4h3.4m4.7 3.6h3.3"/>',
 "Instagram":'<path d="M4.5 8.6c.2-3.6 2.1-4.8 5.7-4.8h8.5c4.4.2 5.7 2.4 5.5 6.6l-.2 8.3c-.3 4-2.2 5.5-6.1 5.5l-8.9-.3c-3.9-.1-5.3-2.3-5.1-6.3Z"/><path d="M14 9.1c3.1-.1 5.4 2 5.3 5.1-.1 3.3-2.3 5-5.2 4.9-2.9 0-5.1-2-5-4.8.1-3 2.2-5 4.9-5.2Z"/><path class="social-accent" d="m20.5 7.4.1 1.2"/>',
 "LINE":'<path d="M24.1 12.2c.4 4.7-4.5 9.4-10.4 9.6l-5.6 3.3.8-4.3c-4.5-1.3-6.7-4.7-6.4-8.8.3-5.4 5.7-9.5 11.2-9.1 6.3.2 10.4 3.8 10.4 9.3Z"/><path class="social-accent" d="m8 12 2 .1m3.1-.2 2.1.1m3.2.1 1.6-.1"/>',
 "X":'<path d="m4.8 4.2 5.7.2 12.9 19.2-5.2-.4Z"/><path class="social-accent" d="M23 4.3 5.1 23.7"/>',
 "Twitch":'<path d="m4 4.6 20-.3-.3 13-6 5.7h-5l-4.3 3 .2-5H4Z"/><path class="social-accent" d="m12.8 9.1.1 6.1m6.2-6.4-.1 6.1"/>',
 "Discord":'<path d="M6.5 7.5c2.3-1.4 4.1-2.1 6-2.1l.9 2 1.3.1 1.3-2.2c2.4.3 4 .8 5.5 2.1 3.1 4.6 4.6 9 3.9 13-2 1.6-4 2.7-6.1 2.8l-1.9-3m-6.5.1-1.8 3.1c-2.4-.4-4.9-1.8-6.1-3.3C2.5 15.6 3.8 11 6.5 7.5Z"/><path d="M9.3 13.7h.1m9.1.2h.1" stroke-width="3"/><path class="social-accent" d="M7.9 17.8q6.3 4 12.4.1"/>',
 "Shopee":'<path d="m5.2 9.5 17.8-.4 1 15.4-20-.3z"/><path class="social-accent" d="M9.8 9.1V6.7c.1-5 8.5-5.3 8.5.2v2.3"/><path d="M17.4 14c-5.2-3.2-9 2-2.9 4.2 4.6 1.8 1.2 6-3.5 3"/>',
 "Kick":'<path d="m7.1 4.4 5.2.1.1 8 7-8 5.4-.2-8.5 9.5 8.6 9.6-6.1.1-6.5-7.4v7.6l-5.2-.2z"/><path class="social-accent" d="m12.4 12.4 6.9-8"/>',
 "เว็บไซต์ / Traffic":'<path d="M14.2 3.1c6.6.1 10.9 5 10.5 11.4-.1 6.1-5.3 10.7-11.2 10.5C7 24.7 3 19.9 3 13.9 3 7.5 7.5 2.9 14.2 3.1Z"/><path d="M13.9 3.4C7.2 11 7.2 17.6 14 24.5m.2-21.1c6.3 7.2 6.6 14.1-.2 21.1"/><path class="social-accent" d="M3.3 14.3q11.1-.9 21.3-.1"/>',
 "ทั้งหมด":'<path d="m4 4.4 8.2-.3-.2 8.1-8.1.2Zm12-.1 8.1.2.2 7.7-8.4-.1ZM4.2 16.1l8.1.1-.3 8L4 24Z"/><path class="social-accent" d="m16 16.2 7.9-.2.2 8.2h-8.1Z"/>',
 "อื่น ๆ":'<path d="M14 3.1c6.8-.1 11.2 4.6 10.9 11.1-.3 6.5-5 10.7-11.2 10.7C7.5 24.9 2.7 20 3 13.8 3.3 7.3 7.5 3.1 14 3.1Z"/><path class="social-accent" d="m14 8.2-.1 11.7m-5.7-5.7 11.6-.3"/>'
};
function socialLineIcon(name,cls="platform-mark"){const key=name==="X / Twitter"?"X":name,path=socialGlyphs[key]||socialGlyphs["อื่น ๆ"];return `<span class="${cls} social-line-mark social-sketch" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" focusable="false" aria-hidden="true"><g opacity=".15" transform="translate(.5 -.35)">${path}</g><g>${path}</g></svg></span>`}
const membershipSketchKeys={"Netflix":"netflix","YouTube":"youtube","Disney+":"disney","HBO Max":"max","Canva":"canva","CapCut":"capcut","ChatGPT":"chatgpt","Gemini":"gemini","Bilibili":"bilibili","Spotify":"spotify","Apple TV":"appletv","Prime Video":"prime"};
function logoTile(entry){const key=membershipSketchKeys[entry?.[0]];return key?`<span class="platform-mark membership-sketch membership-sketch-${key}" aria-hidden="true"></span>`:`<span class="platform-mark" style="--p1:${entry?.[2]||"#204e80"};--p2:${entry?.[3]||"#286bb0"}">${esc(entry?.[1]||"◇")}</span>` }
function navActive(id){if(state.id===9&&window.SocialOneMock?.store.data.topupCheckout?.kind==="membership")return id===26;let s=screens[state.id-1];return id===1?state.id===1:id===3?state.id===3||state.id===4:id===54?s.id>=54&&s.id<=60:id===61?s.id>=61&&s.id<=71:s.group===screens[id-1].group}
header=renderAppBar;
sidebar=function(){oldSidebar();$("#sidebar").classList.add("cyber-sidebar")};
bottom=renderBottomBar;
show=function(id){let n=Number(id)||1;document.body.dataset.screen=String(n);document.body.dataset.admin=(n>=72&&n<=102||n===109||n===110)?"yes":"no";oldShow(id);renderSiteFooter();if(n===6){gamePageNum=1;updateCount()}};
function hero(title,sub,cta=0,buttonLabel="",kind="default"){return `<section class="cyber-hero ${kind}"><div class="hero-copy"><div class="hero-label">${ico("game",22)} <span>SocialOne Marketplace</span></div><h1>${title}</h1><p>${esc(sub)}</p>${cta?go(cta,buttonLabel||"ดูรายละเอียด","hero-cta"):""}<div class="hero-features"><span>${ico("shield",19)} โหมดทดลอง</span><a href="#61">${ico("help",19)} ศูนย์ช่วยเหลือ</a></div></div></section>`};
function titleBand(title,sub,icon="game"){return `<div class="title-band"><div>${ico(icon,36)}<div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div></div><div class="band-symbol" aria-hidden="true">${ico(icon,94)}</div></div>`};
function gameArt(name){let words=name.split(" ");return `<div class="signature-art"><span class="doodle d1">✧</span><span class="doodle d2">✦</span><span class="doodle d3">✧</span><strong class="${name.length>20?"long-name":""}">${esc(name)}</strong><span class="doodle-line"></span><span class="art-icon">${ico("game",37)}</span></div>`};
function gCard(g,i,compact=false){let [n,platform,provider,p]=g;return `<article class="game-card filteritem" data-name="${esc(n)}" data-platform="${esc(platform)}" data-provider="${esc(provider)}" data-cat="game"><a href="#7" data-game="${esc(n)}">${gameArt(n)}</a><div class="game-info"><a href="#7" data-game="${esc(n)}"><h3>${esc(n)}</h3><p>เริ่มต้น <strong>${money(p)}</strong></p></a><button class="heart-button" data-action="fav:${esc(n)}" aria-label="บันทึก ${esc(n)}">${state.favorites.includes(n)?"♥":ico("heart",19)}</button></div></article>`};
function gameCards(gs,cls="") {return `<div class="game-grid ${cls}">${gs.map((g,i)=>gCard(g,i)).join("")}</div>`};
function platformStrip(arr=platformData,link=14){return `<div class="platform-strip">${arr.map(e=>`<a href="#${link}" data-platform-pick="${esc(e[0])}" class="platform-tile">${socialLineIcon(e[0])}<strong>${esc(e[0])}</strong></a>`).join("")}</div>`};
function marketShortcuts(){return `<div class="market-shortcuts">${navItems.slice(1,8).map(x=>`<a href="#${x[0]}"><span>${ico(x[2],29)}</span><div><strong>${esc(x[1])}</strong><small>${esc(["เลือกเกมและแพ็กเกจ","บริการคอนเทนต์","ค้นหาประกาศ","ค้นหาและเปรียบเทียบ","ค้นหาแพ็กเกจ","เติมเงินและโปรเสริม","เลือกบัตรและมูลค่า"][navItems.indexOf(x)-1])}</small></div></a>`).join("")}</div>`};
function filterBox(kind){let game=kind==="game",listing=kind==="listing",social=kind==="social";let h=game?"ประเภทแพลตฟอร์ม":listing?"เกม / แพลตฟอร์ม":social?"แพลตฟอร์ม":"หมวดหมู่";let labels=game?["มือถือ","PC","คอนโซล"]:listing?["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"]:social?platformData.map(x=>x[0]):gearData;const expanded=matchMedia("(min-width: 961px)").matches;return `<aside class="market-filters panel${expanded?" expanded":""}"><div class="sectionhead"><button class="filter-toggle" data-filter-toggle aria-controls="catalog-filter-options" aria-expanded="${expanded}">${ico("filter",20)} ตัวกรอง <span class="chev" aria-hidden="true">⌄</span></button></div><div class="filter-inner" id="catalog-filter-options"><div class="filter-section"><strong>${h}</strong>${labels.map(x=>`<label class="checkline"><input type="checkbox" data-facet="${game?"platform":listing?"listing":social?"social":"gear"}" value="${esc(x)}"> ${esc(x)}</label>`).join("")}</div>${game?`<div class="filter-section"><strong>ผู้ให้บริการ</strong>${["Garena","Riot Games","HoYoverse","Moonton","อื่น ๆ"].map(x=>`<label class="checkline"><input type="checkbox" data-facet="provider" value="${x}"> ${x}</label>`).join("")}</div>`:''}${!game?'<div class="filter-section"><strong>ช่วงราคา (ตัวอย่าง)</strong><div class="amount-range"><input type="number" min="0" data-min-price placeholder="ต่ำสุด" aria-label="ราคาต่ำสุด"><input type="number" min="0" data-max-price placeholder="สูงสุด" aria-label="ราคาสูงสุด"></div></div>':''}<button class="ghost full" data-action="reset-filters">ล้างตัวกรอง</button></div></aside>`};
function marketCatalog(kind,content,heading,placeholder){return `<div class="market-layout">${filterBox(kind)}<div class="market-results"><div class="catalog-tools"><div class="catalog-input">${ico("search",21)}<input class="localfilter" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}"></div><select class="sorter" aria-label="เรียงตาม"><option>เรียงตาม: ยอดนิยม</option><option>ชื่อ A–Z</option></select></div><div class="sectionhead result-title"><h2>${esc(heading)}</h2><span class="muted mini" id="resultcount"></span></div>${content}<div id="catalog-empty" class="panel catalog-empty hidden">${ico("search",30)}<h3>ไม่พบรายการที่ตรงกับการค้นหา</h3><p>ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</p><button class="ghost" data-action="reset-filters">ล้างตัวกรอง</button></div></div></div>`};
function typeTabs(items){return `<div class="type-tabs">${items.map((x,i)=>`<button data-type-filter="${esc(x[0])}" class="${i===0?"active":""}">${ico(x[1],21)}${esc(x[0])}</button>`).join("")}</div>`};
function gameCatalog(){return titleBand("เติมเกม","เลือกเกมที่ต้องการเติม และแพ็กเกจตัวอย่าง","game")+typeTabs([["ทั้งหมด ("+catalogGames.length+")","grid"],["เกมยอดนิยม","bolt"],["มือถือ","game"],["PC","gear"],["คอนโซล","game"],["รายการโปรด","heart"]])+marketCatalog("game",gameCards(catalogGames),"เกมทั้งหมด","ค้นหาเกม เช่น RoV, Free Fire, Valorant")};
function topup(){return hero("ตลาดเติมเกมออนไลน์","เลือกเกม กรอกข้อมูล และเลือกแพ็กเกจสำหรับทดสอบ",0,"","short-hero")+section("เลือกเกมที่ต้องการเติม",`<div class="game-rail">${catalogGames.map(g=>`<a href="#7" data-game="${esc(g[0])}" class="${g[0]===state.game?"selected":""}">${gameArt(g[0])}<span>${esc(g[0])}</span></a>`).join("")}</div>`,6)+`<div class="topup-layout"><div class="steps panel"><h3>${ico("order",23)} ขั้นตอนการเติมเกม</h3>${["เลือกเกม","กรอกข้อมูล","เลือกแพ็กเกจ","ตรวจสอบรายการ"].map((x,i)=>`<div class="step"><b>${i+1}</b><div><strong>${x}</strong><small>${["เลือกเกมที่ต้องการ","ระบุ UID ผู้เล่น","เลือกเครดิตทดสอบ","ยืนยันรายการจำลอง"][i]}</small></div></div>`).join("")}${note("ไม่มีการเรียก API หรือส่งคำสั่งเติมเกมจริง")}</div><div class="topup-main panel"><div class="game-banner">${gameArt(state.game)}<div><h2>${esc(state.game)}</h2><p class="muted">แพ็กเกจเครดิตตัวอย่าง</p><a href="#8" class="ghost">${ico("help",17)} วิธีหา UID</a></div></div><div class="step-title"><b>1</b><h2>กรอกข้อมูลการเติม</h2></div><div class="field"><label for="uid">UID ผู้เล่น</label><input id="uid" placeholder="กรอก UID สำหรับทดสอบ" inputmode="numeric"></div><div class="step-title"><b>2</b><h2>เลือกแพ็กเกจเติม</h2></div><div class="package-grid">${[49,99,199,299,499,999].map((p,i)=>`<button class="pkg package-card ${state.price===p?"active":""}" data-package="${(i+1)*100} เครดิต" data-price="${p}"><div class="gem-art">${ico("diamond",52)}</div><b>${(i+1)*100}</b><span>เครดิต</span><strong>${money(p)}</strong></button>`).join("")}</div><div class="step-title"><b>3</b><h2>ตรวจสอบและดำเนินการ</h2></div><div class="checkout-mini"><div class="payment-choice">${ico("wallet",24)} <span><strong>QR Payment / Test Wallet</strong><small>เลือกวิธีชำระในหน้าถัดไป</small></span> ${ico("check",20)}</div><div class="summary-mini"><span id="selected-package">${esc(state.package)}</span> <strong class="price" id="game-price">${money(state.price)}</strong></div></div><div class="cta-row">${button("เพิ่มลงตะกร้า","addcart","ghost")}${go(9,"ตรวจสอบรายการเติมเกม","primary")}</div></div></div>`};
function socialCards(){return `<div class="social-grid">${platformData.map((p,i)=>`<article class="market-product filteritem" data-name="${esc(p[0]+" "+["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","คอนเทนต์สร้างสรรค์"][i%4])}" data-social="${esc(p[0])}" data-price="${29+i*10}"><div class="social-art" style="--p1:${p[2]};--p2:${p[3]}">${socialLineIcon(p[0])}<span>${esc(p[0])}</span><div class="social-glow">${ico(i%2?"bolt":"social",62)}</div></div><div class="product-info"><h3>${esc(["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","คอนเทนต์สร้างสรรค์"][i%4]+" "+p[0])}</h3><p>บริการตัวอย่างสำหรับตรวจสอบ UI</p><div class="card-meta"><span>${ico("shield",15)} ตรวจสอบก่อนเผยแพร่</span></div><div class="product-bottom"><strong class="price">${money(29+i*10)}</strong>${go(15,"รายละเอียด","primary")}</div></div></article>`).join("")}</div>`};
function socialPage(){return hero("บริการโซเชียลมีเดีย","เลือกแพลตฟอร์มและบริการที่เหมาะกับคอนเทนต์ของคุณ",0,"","short-hero")+section("เลือกแพลตฟอร์ม",platformStrip(platformData,14))+marketCatalog("social",socialCards(),"บริการยอดนิยม","ค้นหาบริการหรือแพลตฟอร์ม")+section("ประเภทบริการ",`<div class="market-shortcuts services-categories">${["โปรโมตคอนเทนต์","แคมเปญวิดีโอ","จัดการเพจ","วางแผนคอนเทนต์","งานออกแบบ"].map((x,i)=>`<a href="#14" data-platform-pick="${esc(x)}"><span>${ico(["social","gear","order","tag","crown"][i],25)}</span><strong>${x}</strong></a>`).join("")}</div>`)+note("รายการจำลอง · ไม่เชื่อมต่อ 24Social และไม่รับคำสั่งซื้อจริง")};
function listingCards(){let names=["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"];return `<div class="listing-grid">${names.map((x,i)=>`<article class="market-product filteritem" data-name="${esc(x+" ประกาศไอดีเกม")}" data-listing="${esc(x)}" data-price="${[2900,5500,1890,3990,4200,2500][i]}"><div class="listing-art">${gameArt(x)}</div><div class="product-info"><h3>ไอดี ${esc(x)}</h3><div class="card-meta"><span>${ico("crown",15)} ${["Conqueror","AR 60","Lv. 75","Diamond","Lv. 70","Lv. 68"][i]}</span></div><strong class="price">${money([2900,5500,1890,3990,4200,2500][i])}</strong><div class="listing-actions"><a class="ghost" href="#19" data-listing-pick="${esc(x)}">รายละเอียด</a><a href="#20" class="contact-btn" data-listing-pick="${esc(x)}">ติดต่อผู้ลงประกาศ</a></div></div></article>`).join("")}</div>`};
function listingPage(){return hero("ตลาดไอดีเกม","รวมประกาศไอดีเกมตัวอย่าง ค้นหาง่าย และติดต่อผู้ขายโดยตรง",0,"","short-hero")+section("เลือกเกมที่คุณสนใจ",`<div class="game-rail listing-rail"><button data-listing-filter=""><span class="rail-all">${ico("grid",36)}</span><span>ทั้งหมด</span></button>${catalogGames.filter(g=>["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"].includes(g[0])).map(g=>`<button data-listing-filter="${esc(g[0])}">${gameArt(g[0])}<span>${esc(g[0])}</span></button>`).join("")}</div>`)+note("ประกาศตัวอย่างเท่านั้น ควรตรวจสอบสิทธิ์การโอนบัญชีและผู้ขายก่อนติดต่อ · SocialOne ไม่มีระบบรับชำระเงินสำหรับซื้อขายบัญชี")+marketCatalog("listing",listingCards(),"ประกาศล่าสุด","ค้นหาเกม ไอดี หรือรายละเอียดประกาศ")};
function gearArt(i){return `<div class="gear-art" style="background-position:${[0,50,100][i%3]}% ${i<3?0:100}%"></div>`};
function gearPage(){return titleBand("อุปกรณ์เกมมิ่ง","เลือกอุปกรณ์ที่เหมาะกับสไตล์การเล่นของคุณ","gear")+typeTabs([["ทั้งหมด","grid"],["คีย์บอร์ด","gear"],["เมาส์","gear"],["หูฟัง","help"],["จอภาพ","gear"]])+marketCatalog("gear",`<div class="listing-grid">${gearData.map((x,i)=>`<article class="market-product filteritem" data-name="${esc(x)}" data-gear="${esc(x)}" data-price="${[1290,890,1490,4990,1290,390][i]}">${gearArt(i)}<div class="product-info"><h3>${esc(x)}</h3><p>ภาพประกอบและข้อมูลตัวอย่าง</p><div class="product-bottom"><strong class="price">${money([1290,890,1490,4990,1290,390][i])}</strong><a class="primary" href="#23" data-gear-pick="${i}">ดูรายละเอียด</a></div></div></article>`).join("")}</div>`,"อุปกรณ์แนะนำ","ค้นหาอุปกรณ์เกมมิ่ง")+note("Affiliate / Referral · ภาพประกอบสร้างขึ้นใหม่ ไม่ใช่สินค้าจริงจากร้านค้า")};
function gearDetail(){return `<div class="split">${panel(gearArt(selectedGear))}${panel(`<h2>${esc(gearData[selectedGear])}</h2><div class="spacer"></div><span class="tag">Affiliate / Referral</span><p class="muted" style="margin:10px 0">ข้อมูลและภาพประกอบเป็นตัวอย่างสำหรับออกแบบ UI</p>${kv("ประเภท","Gaming Gear")}${kv("สถานะ","ตัวอย่างสินค้า")}${go(25,"ดูข้อเสนอจากร้านค้า")} ${go(24,"เปรียบเทียบสินค้า","ghost")}`)}</div>`};
function memberPlans(){let base=selectedPlatform==="HBO Max"?["4K / 30 วัน","HD / 30 วัน","รายเดือน","แพ็กเกจครอบครัว"]:["Standard / 30 วัน","Premium / 30 วัน","รายเดือน","รายปี"];return base.map((x,i)=>[selectedPlatform+" "+x,[99,59,149,189][i]])}
function membershipPage(){let selected=membershipData.find(x=>x[0]===selectedPlatform)||membershipData[3],p=memberPlans(),plan=p[selectedPlan]||p[0];return titleBand("บริการแพลตฟอร์มสมาชิกดิจิทัล","เลือกแพลตฟอร์มและเปรียบเทียบแพ็กเกจจากพันธมิตร","crown")+ `<div class="membership-layout"><div class="panel membership-list"><div class="step-title"><b>1</b><h2>เลือกแพลตฟอร์ม</h2></div><input id="membersearch" placeholder="ค้นหาแพลตฟอร์ม"><div class="member-options">${membershipData.map(x=>`<button class="member-option ${x[0]===selectedPlatform?"active":""}" data-member="${esc(x[0])}">${logoTile(x)}<strong>${esc(x[0])}</strong>${x[0]===selectedPlatform?ico("check",19):""}</button>`).join("")}</div></div><div class="panel membership-plans"><div class="step-title"><b>2</b><h2>เลือกแพ็กเกจ</h2></div><p class="muted">แพ็กเกจของ ${esc(selectedPlatform)} (ตัวอย่าง)</p><div class="spacer"></div>${p.map((x,i)=>`<button data-plan="${i}" class="plan-row ${i===selectedPlan?"active":""}">${logoTile(selected)}<div><strong>${esc(x[0])}</strong><small>รายละเอียดแพ็กเกจตัวอย่าง</small></div><b>${money(x[1])}</b><span class="radio-mark">${i===selectedPlan?ico("check",17):""}</span></button>`).join("")}</div><div class="panel membership-summary"><div class="step-title"><b>3</b><h2>สรุปข้อเสนอ</h2></div><div class="selected-member">${logoTile(selected)}<div><small>แพ็กเกจที่เลือก</small><strong>${esc(plan[0])}</strong></div></div>${kv("รูปแบบ","Affiliate / Referral")}${kv("ราคาตัวอย่าง",money(plan[1]))}<div class="summary-total"><span>ราคาแพ็กเกจ</span><strong>${money(plan[1])}</strong></div><div class="cta-stack">${go(27,"ดูรายละเอียดแพ็กเกจ","primary")}${go(28,"เปรียบเทียบแพ็กเกจ","ghost")}</div><p class="muted mini">การสั่งซื้อดำเนินการผ่านเว็บไซต์พันธมิตรเท่านั้น ไม่มีการรับชำระเงินภายใน SocialOne</p></div></div>`};
function memberDetail(){let x=membershipData.find(x=>x[0]===selectedPlatform),plan=memberPlans()[selectedPlan];return `<div class="split">${panel('<div class="membership-detail-logo">'+logoTile(x)+'</div><h2>'+esc(plan[0])+'</h2><p class="muted">รายละเอียดแพ็กเกจสำหรับทดสอบการจัดวาง UI</p>'+kv("แพลตฟอร์ม",selectedPlatform)+kv("ราคา (ตัวอย่าง)",money(plan[1]))+kv("เงื่อนไข","ตรวจสอบกับร้านค้าพันธมิตร"))}${panel('<h2>รายละเอียดข้อเสนอ</h2>'+note("ยังไม่มีลิงก์ร้านค้าจริงใน Mockup")+'<div class="cta-stack">'+go(28,"เปรียบเทียบแพ็กเกจ")+go(26,"กลับไปเลือกแพ็กเกจ","ghost")+'</div>')}</div>`};
function authPage(s){return `<section class="auth-cyber"><div class="auth-illustration"><div class="auth-intro">${brand()}<h1>${esc(s.title)}<br><span>SocialOne</span></h1><p>ศูนย์รวมบริการเกมและดิจิทัล<br>ครบทั้ง 5 ตลาดในที่เดียว</p><div class="auth-benefits"><span>${ico("bolt",25)} ขั้นตอนเรียบง่าย</span><span>${ico("game",25)} บริการหลากหลาย</span><span>${ico("shield",25)} โหมดทดสอบ</span></div></div></div><div class="auth-form-wrap">${form(s,true)}<div class="auth-note">${ico("shield",18)} ต้นแบบ UI — ไม่สร้างบัญชีหรือส่งรหัสผ่านจริง</div></div></section>`};
function homePage(){return hero("โลกแห่งเกมและ<br><em>ไลฟ์สไตล์ดิจิทัล</em>","เติมเกม ค้นหาสินค้า และบริการดิจิทัลในที่เดียว",6,"เริ่มเติมเกม","home-hero")+`<div class="home-search"><form id="hero-search" class="catalog-input">${ico("search",24)}<input name="q" placeholder="ค้นหาเกม บริการ หรือกิจกรรม..." aria-label="ค้นหาในหน้าร้าน"><button class="primary">ค้นหา</button></form></div>`+section("เลือกบริการที่ต้องการ",marketShortcuts())+section("เติมเกมยอดนิยม",gameCards(catalogGames.slice(0,6),"home-games"),6)+section("บริการโซเชียลมีเดีย",platformStrip(platformData,14),13)+`<div class="promo-strip"><div><span>${ico("tag",22)} กิจกรรมและข่าวอัปเดต</span><h2>กิจกรรมจากทุกตลาด Social<span>One</span></h2><p>ติดตามข่าวเกม สกินใหม่ และอัปเดตบริการ</p></div>${go(3,"ดูกิจกรรมทั้งหมด","hero-cta")}</div>`+section("อัปเดตและสินค้าแนะนำ",`<div class="listing-grid">${[["ข่าวสารเกม",54,"news"],["อุปกรณ์เกมมิ่ง",22,"gear"],["สมาชิกดิจิทัล",26,"crown"]].map(x=>`<a href="#${x[1]}" class="feature-tile"><span>${ico(x[2],34)}</span><div><h3>${x[0]}</h3><p>ดูรายการทั้งหมด</p></div></a>`).join("")}</div>`,54)};
function promotions(){return hero("โปรโมชั่นทั้งหมด","สำรวจโปรโมชั่นและคูปองตัวอย่างของ SocialOne",0,"","short-hero")+typeTabs([["ทั้งหมด","grid"],["เติมเกม","game"],["สมาชิก","crown"],["คูปอง","tag"]])+`<div class="promo-strip big-promo"><div><span>ดีลตัวอย่างประจำสัปดาห์</span><h2>โปรโมชั่นสำหรับผู้เล่น</h2><p>ตรวจสอบเงื่อนไขก่อนใช้งานจริง</p></div>${go(4,"ดูรายละเอียด","hero-cta")}</div>`+section("โปรโมชั่นแนะนำ",`<div class="listing-grid">${["เกมยอดนิยม","คูปองสมาชิก","กิจกรรมพิเศษ"].map((x,i)=>`<a href="#4" class="market-product"><div class="promo-card-art"><span>${ico(["game","tag","crown"][i],56)}</span><h2>${esc(x)}</h2></div><div class="product-info"><h3>${esc(x)}</h3><p>รายละเอียดโปรโมชั่นจำลอง</p><span class="tag">ดูเงื่อนไข</span></div></a>`).join("")}</div>`)+`<div class="coupon-band"><div>${ico("tag",30)} <strong>โค้ดส่วนลดตัวอย่าง</strong></div><strong>SO-DEMO</strong>${button("คัดลอกโค้ด","copy:SO-DEMO")}</div>`};
function promoDetail(){return `<div class="split">${panel('<div class="promo-detail-art"><div><span>โปรโมชั่นตัวอย่าง</span><h1>เติมเกม<br>รับสิทธิพิเศษ</h1><p>SocialOne</p></div></div>')}${panel('<h2>โปรโมชั่นเติมเกม</h2><div class="spacer"></div>'+note("รายละเอียดจำลอง ไม่ใช่ส่วนลดที่ใช้งานจริง")+'<p class="muted">ตรวจสอบเงื่อนไขและรายการที่ร่วมโปรโมชั่น</p>'+kv("สิทธิ์","สำหรับสมาชิก")+kv("ระยะเวลา","กำหนดภายหลัง")+'<div class="spacer"></div>'+go(6,"ดูเกมที่ร่วมโปรโมชั่น"))}</div>`+section("เงื่อนไข",panel('<ul><li>เฉพาะรายการที่ได้รับอนุญาต</li><li>รายละเอียดและส่วนลดต้องตรวจสอบก่อนเผยแพร่จริง</li></ul>'))+section("โปรโมชั่นอื่น ๆ",cards(["โปรโมชั่นเกม","คูปอง","กิจกรรม"],3))};
render=function(s){switch(s.id){case 1:return homePage();case 3:return promotions();case 4:return promoDetail();case 6:return gameCatalog();case 7:return topup();case 13:case 14:return socialPage();case 18:return listingPage();case 19:return panel('<div class="split">'+gameArt(selectedListing)+'<div><h2>ประกาศไอดี '+esc(selectedListing)+'</h2>'+note("ประกาศจำลอง · ติดต่อนอกระบบ")+kv("รายละเอียด","ข้อมูลตัวอย่าง")+kv("ราคาเสนอขาย","ยังไม่ยืนยัน")+'<div class="cta-row">'+go(20,"ติดต่อผู้ลงประกาศ")+go(21,"รายงานประกาศ","ghost")+'</div></div></div>');case 22:return gearPage();case 23:return gearDetail();case 26:return membershipPage();case 27:return memberDetail();case 29:case 30:case 31:case 32:case 33:case 34:return authPage(s);case 5:return titleBand("รีวิวจากลูกค้า SocialOne","ตัวอย่างหน้าสรุปความพึงพอใจ","heart")+oldRender(s);default:return oldRender(s)}};
function updateCount(){let el=$("#resultcount");let items=[...document.querySelectorAll(".market-results .filteritem:not(.hidden)")];if(el)el.textContent=items.length+" รายการตัวอย่าง";let empty=$("#catalog-empty");if(empty)empty.classList.toggle("hidden",items.length!==0);
 if(state.id===6){const grid=$(".market-results .game-grid");if(!grid)return;const cards=[...grid.children],byName=$(".sorter")?.selectedIndex===1;const rank=new Map(catalogGames.map((g,i)=>[g[0],i]));cards.sort((a,b)=>byName?a.dataset.name.localeCompare(b.dataset.name,"en"):rank.get(a.dataset.name)-rank.get(b.dataset.name));cards.forEach(n=>{n.classList.remove("page-hidden");grid.append(n)})}
}
function applyFacets(){gamePageNum=1;let checks=[...document.querySelectorAll("[data-facet]:checked")];let buckets={};checks.forEach(x=>(buckets[x.dataset.facet]??=[]).push(x.value));let q=($(".localfilter")?.value||"").toLowerCase();let platform=document.querySelector(".type-tabs .active")?.dataset.typeFilter;document.querySelectorAll(".market-results .filteritem").forEach((n,i)=>{let ok=n.dataset.name.toLowerCase().includes(q)&&Object.entries(buckets).every(([k,v])=>v.includes(n.dataset[k]));if(platform&&["มือถือ","PC","คอนโซล"].includes(platform))ok=ok&&n.dataset.platform===platform;if(platform==="เกมยอดนิยม")ok=ok&&catalogGames.slice(0,6).some(g=>g[0]===n.dataset.name);if(platform==="รายการโปรด")ok=ok&&state.favorites.includes(n.dataset.name);if(platform&&["คีย์บอร์ด","เมาส์","หูฟัง","จอภาพ"].includes(platform))ok=ok&&n.dataset.name.includes(platform==="จอภาพ"?"จอ":platform);let lo=$("[data-min-price]"),hi=$("[data-max-price]");if(lo?.value)ok=ok&&Number(n.dataset.price)>=Number(lo.value);if(hi?.value)ok=ok&&Number(n.dataset.price)<=Number(hi.value);n.classList.toggle("hidden",!ok)});updateCount()}
document.addEventListener("click",e=>{let el=e.target.closest("[data-page]");if(el){return}el=e.target.closest("[data-filter-toggle]");if(el){const f=el.closest(".market-filters");let open=f.classList.toggle("expanded");el.setAttribute("aria-expanded",String(open));return}el=e.target.closest("[data-platform-pick]");if(el){selectedService=el.dataset.platformPick;if(state.id===14){let f=$(".localfilter");if(f){f.value=selectedService;applyFacets()}}return}el=e.target.closest("[data-type-filter]");if(el){el.parentNode.querySelectorAll("button").forEach(b=>b.classList.remove("active"));el.classList.add("active");applyFacets();return}el=e.target.closest(".heart-button");if(el){if(state.id===6)applyFacets();return}el=e.target.closest("[data-member]");if(el){selectedPlatform=el.dataset.member;selectedPlan=0;show(26);return}el=e.target.closest("[data-plan]");if(el){selectedPlan=Number(el.dataset.plan);show(26);return}el=e.target.closest("[data-gear-pick]");if(el){selectedGear=Number(el.dataset.gearPick);return}el=e.target.closest("[data-listing-pick]");if(el){selectedListing=el.dataset.listingPick;return}el=e.target.closest("[data-listing-filter]");if(el){const q=el.dataset.listingFilter;el.closest(".game-rail")?.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b===el));let f=$(".localfilter");if(f){f.value=q;applyFacets()}return}el=e.target.closest("[data-game]");if(el&&state.id===7){show(7);return}el=e.target.closest("[data-action='reset-filters']");if(el){document.querySelectorAll("[data-facet]").forEach(c=>c.checked=false);document.querySelectorAll("[data-min-price],[data-max-price]").forEach(c=>c.value="");const f=$(".localfilter");if(f)f.value="";document.querySelectorAll(".type-tabs button").forEach((b,i)=>b.classList.toggle("active",i===0));applyFacets();return}});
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

/* Local-only attachment store. Ticket IDs are keys; no network or provider upload.
   QA uses an isolated in-memory adapter. IndexedDB holds Blob content, not localStorage. */
const TicketFiles=(()=>{
 const maxSize=5*1024*1024, memory=new Map(),pending=new Map();
 let dbPromise;
 function db(){return dbPromise??=new Promise((resolve,reject)=>{
  const request=indexedDB.open("so-ticket-files-v1",1);
  request.onupgradeneeded=()=>request.result.createObjectStore("files");
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 })}
 async function operation(mode,fn){
  const database=await db();return new Promise((resolve,reject)=>{
   const tx=database.transaction("files",mode),r=fn(tx.objectStore("files"));
   tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 }
 function put(id,file){
  if(qaMode){memory.set(id,file);return Promise.resolve()}
  const task=operation("readwrite",s=>s.put(file,id));pending.set(id,task);
  task.then(()=>pending.delete(id),()=>pending.delete(id));return task;
 }
 async function get(id){if(qaMode)return memory.get(id);await pending.get(id);return operation("readonly",s=>s.get(id))}
 async function remove(id){if(qaMode){memory.delete(id);return}try{await pending.get(id)}catch{}await operation("readwrite",s=>s.delete(id))}
 return {maxSize,put,get,remove};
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
 function ticketAttachments(ticket){
  const filename=typeof ticket?.["ไฟล์แนบ"]==="string"?ticket["ไฟล์แนบ"]:"";
  return '<section class="ticket-attachments" aria-labelledby="ticket-attachment-title"><h3 id="ticket-attachment-title">ไฟล์แนบ</h3>'+(filename?'<div class="ticket-file"><span class="ticket-file-name">'+esc(filename)+'</span><span class="ticket-file-status">แนบแล้ว</span></div><p class="muted mini">'+(ticket?.attachmentLocal?'จัดเก็บไฟล์ในเบราว์เซอร์นี้เท่านั้น':'บันทึกเฉพาะชื่อไฟล์ใน Mockup ไม่มีเนื้อหาไฟล์')+'</p>':'<p class="muted mini">ไม่มีไฟล์แนบ</p>')+'</section>';
 }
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
 register("refund",()=>{const o=D.currentOrder();if(!o||o.stage==="คืนเครดิตแล้ว"||!o.paid||o.items.some(x=>!x.kind||x.kind==="game"||x.kind==="topup")){info("คืนเครดิต",result("รายการนี้ไม่รองรับการคืนเครดิต"));return}confirm("คืนเครดิตทดสอบ","คืน "+money(o.paid)+" ให้ Test Wallet",()=>{state.balance+=o.paid;o.stage="คืนเครดิตแล้ว";D.transaction("คืนเครดิต",o.paid,o.id);persist();refresh();toast("คืนเครดิตทดสอบแล้ว")})});
 register("filter-search",()=>{const allowed=$$(".filters input[type=checkbox]").map((x,i)=>x.checked?i:-1),max=Number($("#search-max")?.value||500);$$("#main article.filteritem").forEach(x=>{let g=catalogGames.find(g=>g[0]===x.dataset.name);x.classList.toggle("hidden",!allowed.includes(1)||Number(g?.[3]||0)>max)});$$('[data-result-group]').forEach(x=>x.classList.toggle("hidden",!allowed.includes(Number(x.dataset.resultGroup))));toast("ปรับผลการค้นหาแล้ว")});
 register("demo",b=>{info(b.textContent.trim()||"รายละเอียด",result(b.closest(".kv,.card,.panel")?.querySelector("h2,h3,strong,span")?.textContent||screens[state.id-1].title)+note("รายละเอียดนี้ใช้เฉพาะข้อมูลจำลอง"))});
 // Renderer extensions: local records, stateful flows, no placeholder action buttons.
 render=function(s){
  let id=s.id;
  if(s.type==="table"||s.type==="admin")return recordTable(s);
  if(id===38){return state.favorites.length?'<div class="grid four">'+state.favorites.map((name,i)=>card(name,i,D.data.favoriteRoutes?.[name]||7,(D.data.favoriteRoutes?.[name]||7)===7?"game":"")).join("")+'</div>':baseRender(s)}
  if(id===39){let recent=D.data.recent;return recent.length?cards(recent,7,"game","grid four"):panel('<div class="mock-empty">ยังไม่มีเกมที่ดูล่าสุด</div>'+go(6,"เลือกเกม"))}
  if(id===40)return panel(D.data.notifications.length?D.data.notifications.map(x=>'<div class="kv"><strong>'+esc(x)+'</strong>'+button("อ่านแล้ว","read","ghost")+'</div>').join(""):'<div class="mock-empty">อ่านการแจ้งเตือนทั้งหมดแล้ว</div>');
  if(id===41)return baseRender(s).replace(stat("คะแนนสะสม","0"),stat("คะแนนสะสม",D.data.points));
  if(id===24||id===28){const opts=id===24?gearData.slice(0,3).map((n,i)=>[n,[1290,890,1490][i]]):memberPlans().slice(0,3);return panel('<div class="tablewrap"><table><thead><tr><th>เปรียบเทียบ</th>'+opts.map(x=>"<th>"+esc(x[0])+"</th>").join("")+'</tr></thead><tbody>'+s.items.map((c,j)=>"<tr><th>"+esc(c)+"</th>"+opts.map((x,i)=>"<td>"+esc(j===0?money(x[1]):id===24?[["Mechanical","Wireless","Gaming"],["USB","Bluetooth","USB"],["12 เดือน","12 เดือน","24 เดือน"]][j-1]?.[i]||"ตัวอย่าง":j===1?[1,2,4][i]:j===2?["Standard","Premium","Plus"][i]:"ตามเงื่อนไขร้านค้า")+"</td>").join("")+"</tr>").join("")+'<tr><th>เลือก</th>'+opts.map((x,i)=>'<td><a href="#'+(id===24?23:27)+'" class="ghost" '+(id===24?'data-gear-pick="'+i+'"':'data-plan-link="'+i+'"')+'>ดูรายละเอียด</a></td>').join("")+'</tr></tbody></table></div>')}
  if(id===49)return '<div class="split">'+panel('<h2>รายการสินค้า</h2>'+ (state.cart.length?state.cart.map(x=>kv(x.game+" · "+x.package,money(x.price))).join(""):"<p class='muted'>ยังไม่มีสินค้าในตะกร้า</p>")+'<div class="field"><label for="mock-coupon">คูปองส่วนลด (SO-DEMO)</label><input id="mock-coupon" value="'+esc(D.data.coupon)+'"></div>'+button("ใช้คูปอง","coupon","ghost"))+panel('<h2>ยอดชำระทดสอบ</h2>'+kv("ยอดรวม",money(total()))+kv("ส่วนลด",money(total()-amountDue()))+kv("ยอดสุทธิ",money(amountDue()))+go(47,"ชำระเงินทดสอบ"))+'</div>';
  if(id===51){let o=D.currentOrder();return panel(o?'<span class="tag">'+esc(o.id)+'</span><h2>ติดตามคำสั่งซื้อ</h2>'+kv("สถานะ",o.stage)+o.items.map(x=>kv(x.game+" · "+x.package,money(x.price))).join("")+kv("ยอดชำระ",money(o.paid))+(o.items.some(x=>!x.kind||x.kind==="game"||x.kind==="topup")?"":go(64,"แจ้งปัญหา","ghost")+' '+button("ขอคืนเครดิตทดสอบ","refund","ghost")):result("ยังไม่มีคำสั่งซื้อ")+go(6,"เลือกเกม"))}
  if(id===65){let t=D.data.tickets.find(t=>t._id===D.data.selection.ticket)||D.data.tickets[0];let k=t?._id||"SO-TICKET-DEMO";return panel('<h2>'+esc(t?.หัวข้อ||"คำร้องตัวอย่าง")+'</h2>'+status(t?.stage||"เปิดคำร้อง",1)+ticketAttachments(t)+'<div id="messages"><div class="chatbubble">สวัสดีครับ มีอะไรให้ช่วยเหลือครับ</div>'+ (D.data.messages[k]||[]).map(x=>'<div class="chatbubble mine">'+esc(x)+'</div>').join("")+'</div><form data-form="chat"><div class="fieldrow"><input name="msg" placeholder="พิมพ์ข้อความตัวอย่าง" required><button class="primary">ส่ง</button></div></form>')}
  if(id===74){const o=D.currentOrder();return panel(o?kv("คำสั่งซื้อ",o.id)+kv("ยอดชำระ",money(o.paid))+'<form data-form="74"><div class="field"><label>สถานะ</label><select data-label="สถานะ">'+["กำลังดำเนินการ","สำเร็จ","ไม่สำเร็จ","คืนเครดิตแล้ว"].filter(x=>x!=="คืนเครดิตแล้ว"||o.stage===x).map(x=>'<option '+(x===o.stage?"selected":"")+'>'+x+'</option>').join("")+'</select></div><button class="primary">บันทึกสถานะ</button></form>'+button("คืนเครดิตทดสอบ","refund","ghost"):result("ยังไม่มีคำสั่งซื้อ")+go(73,"กลับรายการ"))}
  if(id===37){return baseRender(s).replace(/data-action="demo"/g,(_,offset)=>'data-action="settings:'+ (offset%2?"การตั้งค่าบัญชี":"ความเป็นส่วนตัว")+'"')}
  if(id===2){let html=baseRender(s).replace('data-action="demo"','data-action="filter-search"').replace('<input type="range">','<input type="range" min="0" max="500" value="500" id="search-max"><small class="muted">ราคาเกมเริ่มต้นไม่เกิน 500 บาท</small>');return html.replace(/<div class="kv"><div><strong>(.*?)<\/strong><div class="muted mini">(.*?)<\/div><\/div><a href="#(\d+)"/g,(m,a,b,i)=>m.replace('class="kv"','class="kv" data-result-group="'+screens[Number(i)-1].group+'"'))}
  return baseRender(s);
 };
 // All internal navigation carries selection context, including cards that share templates.
 document.addEventListener("click",e=>{
  let b=e.target.closest("[data-mock-close]");if(b){closeDialog();return}
  let a=e.target.closest('a[href^="#"]');
  if(a){let to=Number(a.getAttribute("href").slice(1));if(!screens[to-1])return;let card=a.closest(".filteritem,.market-product");if(card?.dataset.name){D.data.selection.item=card.dataset.name;D.save()}
   if(a.dataset.game){D.data.recent=[a.dataset.game,...D.data.recent.filter(x=>x!==a.dataset.game)].slice(0,12);D.save()}
   if(a.dataset.planLink!=null)selectedPlan=Number(a.dataset.planLink);
   if(state.id===7&&to===9){const selected=item();D.data.topupCheckout={...selected,method:"qr",orderId:null};D.save()}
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
  else if(id===64||id===67){
   const file=f.querySelector('input[type=file]')?.files?.[0];
   if(file&&file.size>TicketFiles.maxSize){toast("ไฟล์แนบต้องมีขนาดไม่เกิน 5 MB (Mockup)");return}
   let t={...v,_id:D.uid("TKT"),date:D.now(),stage:"เปิดคำร้อง"};
   if(file){t.attachmentLocal=true;t.attachmentSize=file.size;t.attachmentType=file.type;
    TicketFiles.put(t._id,file).catch(()=>{const current=D.data.tickets.find(x=>x._id===t._id);if(current){current.attachmentLocal=false;D.save();if(state.id===65&&D.data.selection.ticket===t._id)refresh();toast("ไม่สามารถจัดเก็บเนื้อหาไฟล์ในเบราว์เซอร์ได้")}})
   }
   D.data.tickets.unshift(t);D.data.selection.ticket=t._id;D.save()
  }
  else if(id===20||id===21){D.data.reports.unshift({...v,kind:id===20?"ติดต่อผู้ลงประกาศ":"รายงานประกาศ",listing:selectedListing,date:D.now()});D.save()}
  else if(id===37){D.commit("profile",{...D.data.profile,...v})}
  else if(id===74){let o=D.currentOrder();if(o){o.stage=v.สถานะ||o.stage;D.save()}}
  else if(id>=72){D.data.settings["screen-"+id]=v;D.save()}
  mark("บันทึก "+screens[id-1].title,"ข้อมูลจำลอง");if(next)navigate(next);else refresh();toast("บันทึกข้อมูลจำลองแล้ว");
 });
 function enhance(){
  // Add semantic names and restore stored values. Sensitive fields never persisted.
  $$("#main .field").forEach((wrap,i)=>{let el=wrap.querySelector("input,select,textarea"),label=wrap.querySelector("label");if(!el||!label)return;let name=label.textContent.trim();el.dataset.label=name;if(!el.id)el.id="mock-field-"+state.id+"-"+i;label.htmlFor=el.id;if(el.type!=="password"&&el.type!=="file"&&!/รหัสยืนยัน|รหัส 6 หลัก/.test(name)){let vals=state.id===37?D.data.profile:D.data.settings["screen-"+state.id]||{};if(state.id===7&&el.id==="uid")el.value=D.data.selection.uid||"";else if(vals[name]!=null&&!el.value)el.value=vals[name];if(state.id===46&&el.type==="number"){el.min="1";el.max="100000";el.value||="100"}}});
  if(state.id===64){const f=$('#main input[type=file]');if(f){f.setAttribute("aria-describedby","ticket-file-help");f.insertAdjacentHTML("afterend",'<small id="ticket-file-help" class="muted mini">สูงสุด 5 MB · เก็บเฉพาะในเบราว์เซอร์นี้</small>')}}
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
 ["ทั้งหมด","☰","#175da9",[]],["Facebook","f","#145db8",["facebook.com","fb.com","fb.watch"]],["TikTok","♪","#152c48",["tiktok.com"]],["Instagram","◎","#ae306e",["instagram.com"]],["YouTube","▶","#c22330",["youtube.com","youtu.be"]],["X / Twitter","𝕏","#29374a",["x.com","twitter.com"]],["Shopee","S","#bd3b19",["shopee.co.th","shopee.com"]],["Twitch","T","#7543d4",["twitch.tv"]],["Kick","K","#247a21",["kick.com"]],["LINE","L","#097e40",["line.me"]],["Discord","D","#5865f2",["discord.com","discord.gg"]],["เว็บไซต์ / Traffic","◎","#3369a9",[]],["อื่น ๆ","+","#64748b",[]]
 ];
 const cats=[
 ["content","วางแผนคอนเทนต์","รายการวางแผนและเตรียมเนื้อหาสำหรับแคมเปญ"],["campaign","โปรโมตคอนเทนต์ / โฆษณา","ตัวอย่างคำขอแคมเปญโปรโมตผ่านช่องทางที่ได้รับอนุญาต"],["report","รายงานและวิเคราะห์","รายการตัวอย่างสำหรับวัดผลและรายงานแคมเปญ"],["creative","ออกแบบสื่อคอนเทนต์","สร้างแนวทางสื่อและชิ้นงานสำหรับช่องทางของคุณ"]
 ];
 let options=[
 ["content","01","แพ็กเกจวางแผนคอนเทนต์",18,100,10000,"1–2 วัน"],["content","02","แพ็กเกจจัดการคอนเทนต์",35,100,5000,"2–3 วัน"],
 ["campaign","03","แคมเปญโปรโมตวิดีโอ",29,100,6000,"1–3 วัน"],["campaign","04","แคมเปญโฆษณาแบบกำหนดเป้าหมาย",58,100,10000,"2–5 วัน"],
 ["report","05","รายงานสถิติคอนเทนต์",27,100,10000,"1–2 วัน"],["report","06","รายงานผลแคมเปญ",45,100,6000,"2–3 วัน"],
 ["creative","07","เตรียมสื่อสำหรับแคมเปญ",49,100,10000,"2–4 วัน"],["creative","08","ออกแบบชุดคอนเทนต์",79,100,5000,"3–5 วัน"]
 ];
 const defaults=()=>({platform:"ทั้งหมด",cat:"content",service:"01",query:"",link:"",qty:1000,mode:"single",historyQuery:"",historyDone:""});
 const getDraft=()=>D.data.selection.social??(D.data.selection.social=defaults());
 const save=()=>D.save();
 window.SocialOneSocialSearch={platforms:()=>platforms.slice(1).map(p=>p[0]),select:(platform,service)=>{const d=getDraft();d.platform=platform?lookup(platform)[0]:"ทั้งหมด";d.query=service||"";save()}};
 const lookup=name=>platforms.find(p=>p[0]===(name==="X"?"X / Twitter":name))||platforms[0];
 const service=()=>options.find(o=>o[1]===getDraft().service)||options[0];
 const match=(o,q)=>!q||[o[2],cats.find(c=>c[0]===o[0])?.[1],o[1],"SO-"+o[1],getDraft().platform].join(" ").toLowerCase().includes(q.toLowerCase());
 const plname=()=>getDraft().platform==="ทั้งหมด"?"ไม่จำกัดแพลตฟอร์ม":getDraft().platform;
 const icon=name=>socialLineIcon(name,"so-platform-icon");
 const selectOptions=(list,value)=>list.map(x=>'<option value="'+esc(x[0])+'" '+(x[0]===value?'selected':'')+'>'+esc(x[1])+'</option>').join("");
 const distinct=lines=>[...new Set(String(lines||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
 const linkList=()=>distinct(getDraft().link);
 function costs(){const d=getDraft(),o=service(),links=linkList().length,qty=Number(d.qty)||0;return {links,qty,rate:o[3],total:Math.round(Math.max(0,qty)*links*o[3]/10)/100}}
 function selectedOptions(){const d=getDraft(),q=d.query.trim();const matches=options.filter(o=>match(o,q));let groups=cats.filter(c=>matches.some(o=>o[0]===c[0]));if(!groups.length)return {groups:[],items:[]};if(!groups.some(c=>c[0]===d.cat))d.cat=groups[0][0];let items=matches.filter(o=>o[0]===d.cat);if(!items.some(o=>o[1]===d.service))d.service=items[0]?.[1]||"";return {groups,items}}
 function selectionFields(){
  let d=getDraft(),{groups,items}=selectedOptions();
  return '<div class="so-field"><label for="so-category">หมวดหมู่บริการ</label><select id="so-category" '+(!groups.length?"disabled":"")+'>'+ (groups.length?selectOptions(groups.map(c=>[c[0],c[1]]),d.cat):'<option>ไม่พบหมวดหมู่</option>')+'</select></div>'+
  '<div class="so-field"><label for="so-service">บริการ <small>'+items.length+' รายการ</small></label><select id="so-service" '+(!items.length?"disabled":"")+'>'+(items.length?selectOptions(items.map(a=>[a[1],a[2]]),d.service):'<option>ไม่พบรายการ</option>')+'</select></div>';
 }
 function workspace(){
  const catalog=window.SocialOneCatalog;
  if(catalog)options=catalog.live(81).map(r=>[r.category,r._id,r.name,catalog.sale(r,81),Number(r.min)||100,Number(r.max)||10000,r.eta||"—"]);
  if(!options.length)return panel('<h2>บริการไม่พร้อมใช้งาน</h2><p class="muted">ยังไม่มีบริการที่เผยแพร่ในขณะนี้</p>'+go(17,"ดูประวัติคำขอ","ghost"));
  let d=getDraft(),found=selectedOptions().items.length,o=service(),c=costs();
  return '<div class="so-service-workspace"><div class="so-service-top"><h1>'+ico("social",24)+' บริการโซเชียล</h1><div class="so-heading-actions"><span class="so-state">ทดลอง</span><a class="ghost" href="#17">'+ico("order",17)+' ประวัติ</a></div></div>'+
  '<section class="so-service-panel so-order-panel"><form id="so-order"><div class="so-choice"><label class="so-label">แพลตฟอร์ม</label><div class="so-platform-grid" role="group" aria-label="แพลตฟอร์ม">'+platforms.map(p=>'<button type="button" data-action="social-platform:'+esc(p[0])+'" class="so-platform '+(d.platform===p[0]?"active":"")+'" aria-pressed="'+(d.platform===p[0])+'">'+icon(p[0])+'<span>'+(p[0]==='เว็บไซต์ / Traffic'?'Traffic':esc(p[0]))+'</span></button>').join("")+'</div>'+
  '<div class="so-search">'+ico("search",18)+'<input id="so-search" aria-label="ค้นหาบริการ" placeholder="ค้นหาบริการ / รหัส" value="'+esc(d.query)+'"><button type="button" data-action="social-clear-search" class="ghost" aria-label="ล้างการค้นหา">ล้าง</button></div><div id="so-choice-fields">'+selectionFields()+'</div></div>'+
  '<div class="so-order-fields"><div class="so-field"><div class="so-link-label"><label for="so-order-link">ลิงก์คอนเทนต์</label><div class="so-mode" role="group" aria-label="ประเภทคำขอ"><button type="button" class="'+(d.mode==="single"?"active":"")+'" aria-pressed="'+(d.mode==="single")+'" data-action="social-mode:single">ลิงก์เดียว</button><button type="button" class="'+(d.mode==="multi"?"active":"")+'" aria-pressed="'+(d.mode==="multi")+'" data-action="social-mode:multi">หลายลิงก์</button></div></div>'+
  (d.mode==="multi"?'<textarea id="so-order-link" required placeholder="วาง 1 ลิงก์ต่อบรรทัด">'+esc(d.link)+'</textarea>':'<input type="url" id="so-order-link" required value="'+esc(d.link)+'" placeholder="https://...">')+'</div>'+
  '<div class="so-field"><label for="so-qty">จำนวนหน่วยต่อรายการ <small id="so-limit">'+o[4].toLocaleString("th-TH")+' – '+o[5].toLocaleString("th-TH")+'</small></label><input id="so-qty" type="number" required min="'+o[4]+'" max="'+o[5]+'" step="1" value="'+esc(d.qty)+'"></div></div>'+
  '<section class="so-summary" aria-label="สรุปคำขอ"><div class="so-summary-heading"><h2>สรุปรายการ</h2><span id="so-summary-platform">'+esc(plname())+'</span></div><dl><div><dt>บริการ</dt><dd id="so-summary-service">'+esc(found?o[2]:"—")+'</dd></div><div><dt>ราคา / 1,000 หน่วย</dt><dd id="so-summary-rate">'+(found?money(c.rate):"—")+'</dd></div><div><dt>จำนวนหน่วย</dt><dd id="so-summary-qty">'+c.qty.toLocaleString("th-TH")+'</dd></div><div><dt>ลิงก์</dt><dd id="so-summary-links">'+c.links+'</dd></div><div><dt>เวลาประมาณการ</dt><dd id="so-summary-time">'+o[6]+'</dd></div></dl><div class="so-summary-total"><span>ยอดชำระ</span><strong id="so-summary-total" aria-live="polite">'+money(found?c.total:0)+'</strong></div><div class="so-wallet-summary"><div><span>เครดิตในกระเป๋า</span><strong id="so-wallet-available">'+money(state.balance)+'</strong></div><div><span>เครดิตหลังชำระ</span><strong id="so-wallet-after">'+(state.balance>=c.total?money(state.balance-c.total):"เครดิตไม่เพียงพอ")+'</strong></div><a class="so-wallet-add" href="#46">เติมเครดิต</a></div><div id="so-feedback" aria-live="polite"></div><button type="submit" class="primary so-submit" '+(found?"":"disabled")+'>'+ico("order",18)+' สร้างคำขอและชำระ</button></section></form></section></div>';
 }
 function historyPage(){
  let d=getDraft(),rows=D.data.requests;
  let visible=rows.filter(r=>[r._id,r["แพลตฟอร์ม"],r["บริการ"],r["บริการที่เลือก"],r.link].join(" ").toLowerCase().includes(d.historyQuery.toLowerCase()));
  return '<div class="so-service-workspace"><div class="so-service-top"><h1>ประวัติคำขอโซเชียล</h1><a class="primary" href="#13">สร้างคำขอใหม่</a></div>'+(d.historyDone?'<div class="so-service-alert"><span>✓ สร้างคำขอ '+esc(d.historyDone)+' และหักเครดิตสำเร็จ</span></div>':'')+'<section class="so-service-panel"><div class="so-search">'+ico("search",21)+'<input id="so-history-search" aria-label="ค้นหาคำขอ" placeholder="ค้นหาเลขคำขอ แพลตฟอร์ม หรือบริการ" value="'+esc(d.historyQuery)+'"></div><div id="so-history-list">'+historyRows(visible)+'</div></section></div>';
 }
 function historyRows(rows){return rows.length?'<div class="so-history-list">'+rows.map(r=>'<article class="so-history-row"><div class="so-history-icon">'+ico("order",22)+'</div><div><strong>'+esc(r["บริการ"]||r["บริการที่เลือก"]||"คำขอบริการ")+'</strong><p>'+esc(r._id)+' · '+esc(r["แพลตฟอร์ม"]||"ตัวอย่าง")+'</p></div><div class="so-history-meta"><span class="so-state">'+(r.paid===true?"ชำระแล้ว":"บันทึกจำลอง")+'</span><strong>'+money(Number(r.total)||0)+'</strong></div>'+button("ดูรายละเอียด","social-history:"+r._id,"ghost")+'</article>').join("")+'</div>':'<div class="so-check-empty">'+ico("order",32)+'<span>ไม่พบคำขอบริการ</span><a href="#13" class="primary">เลือกบริการ</a></div>'}
 function refreshSummary(){const o=service(),c=costs(),found=options.some(x=>match(x,getDraft().query.trim()));const setText=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v};setText("so-summary-platform",plname());setText("so-summary-service",found?o[2]:"—");setText("so-summary-rate",found?money(c.rate):"—");setText("so-summary-qty",c.qty.toLocaleString("th-TH"));setText("so-summary-links",c.links);setText("so-summary-time",found?o[6]:"—");setText("so-summary-total",money(found?c.total:0));setText("so-wallet-available",money(state.balance));setText("so-wallet-after",state.balance>=(found?c.total:0)?money(state.balance-(found?c.total:0)):"เครดิตไม่เพียงพอ");setText("so-limit",o[4].toLocaleString("th-TH")+" – "+o[5].toLocaleString("th-TH"));const qty=$("#so-qty");if(qty){qty.min=o[4];qty.max=o[5]}}
 function refreshFields(){const el=$("#so-choice-fields");if(!el)return;el.innerHTML=selectionFields();refreshSummary();const submit=$("#so-order button[type=submit]");if(submit)submit.disabled=!options.some(o=>match(o,getDraft().query.trim()))}
 function pickPlatform(name){const d=getDraft();d.platform=lookup(name)[0];d.query="";save();app.refresh();toast("เลือก "+name)}
 function action(key,handler){app.registry.set("social-"+key,handler)}
 action("platform",(_,name)=>pickPlatform(name));
 action("clear-search",()=>{getDraft().query="";save();if($("#so-search"))$("#so-search").value="";refreshFields();toast("ล้างการค้นหาแล้ว")});
 action("mode",(_,mode)=>{let d=getDraft();d.mode=mode==="multi"?"multi":"single";if(d.mode==="single")d.link=distinct(d.link)[0]||"";save();app.refresh();toast(d.mode==="multi"?"โหมดหลายลิงก์":"โหมดลิงก์เดียว")});
 action("history",(_,id)=>{const r=D.data.requests.find(x=>x._id===id);if(r)app.info("รายละเอียดคำขอ "+id,'<dl class="so-detail-list"><dt>แพลตฟอร์ม</dt><dd>'+esc(r["แพลตฟอร์ม"]||"ตัวอย่าง")+'</dd><dt>บริการ</dt><dd>'+esc(r["บริการ"]||r["บริการที่เลือก"]||"—")+'</dd><dt>จำนวน</dt><dd>'+esc(r.qty||"—")+'</dd><dt>ลิงก์</dt><dd>'+esc(r.link||r["URL คอนเทนต์"]||"—")+'</dd><dt>ยอดชำระ</dt><dd>'+money(Number(r.total)||0)+'</dd><dt>สถานะ</dt><dd>'+(r.paid===true?"ชำระจากเครดิตแล้ว":"บันทึกจำลอง")+'</dd></dl>')});
 document.addEventListener("input",e=>{
  const d=getDraftIfVisible();if(!d)return;let t=e.target;
  if(t.id==="so-search"){d.query=t.value;refreshFields();save()}
  if(t.id==="so-order-link"){d.link=t.value;save();refreshSummary()}
  if(t.id==="so-qty"){d.qty=t.value;save();refreshSummary()}
  if(t.id==="so-history-search"){d.historyQuery=t.value;save();$("#so-history-list").innerHTML=historyRows(D.data.requests.filter(r=>[r._id,r["แพลตฟอร์ม"],r["บริการ"],r["บริการที่เลือก"],r.link].join(" ").toLowerCase().includes(d.historyQuery.toLowerCase())))}
 });
 function getDraftIfVisible(){return state.id>=13&&state.id<=17?getDraft():null}
 document.addEventListener("change",e=>{const d=getDraftIfVisible();if(!d)return;const t=e.target;if(t.id==="so-category"){d.cat=t.value;d.service=options.find(o=>o[0]===d.cat&&match(o,d.query.trim()))?.[1]||"";refreshFields();save()}if(t.id==="so-service"){d.service=t.value;refreshFields();save()}});
 document.addEventListener("keydown",e=>{if(e.target.id==="so-search"&&e.key==="Enter")e.preventDefault()});
 document.addEventListener("submit",e=>{
  if(e.target.id!=="so-order")return;
  e.preventDefault();e.stopImmediatePropagation();
  let d=getDraft(),c=costs(),o=service(),links=linkList(),feedback=$("#so-feedback");
  const fail=msg=>{feedback.innerHTML='<div class="mock-result" role="alert">'+esc(msg)+'</div>';toast(msg)};
  if(!links.length||!Number.isInteger(c.qty)||c.qty<o[4]||c.qty>o[5])return fail("กรุณากรอกลิงก์และจำนวนในช่วงที่กำหนด");
  if(links.length>50||(d.mode==="single"&&links.length!==1))return fail("ระบุ 1–50 ลิงก์ตามโหมดที่เลือก");
  if(links.some(x=>{try{const u=new URL(x);return !["https:","http:"].includes(u.protocol)||!!u.username||!!u.password}catch{return true}}))return fail("กรุณากรอก URL ให้ถูกต้อง");
  if(!options.some(x=>match(x,d.query.trim())))return fail("กรุณาเลือกรายการบริการ");
  const cents=Math.round(c.total*100), balanceCents=Math.round(Number(state.balance)*100);
  if(!Number.isSafeInteger(cents)||cents<=0)return fail("ยอดชำระไม่ถูกต้อง");
  if(!Number.isSafeInteger(balanceCents)||balanceCents<cents)return fail("เครดิตไม่เพียงพอ กรุณาเติมเครดิตก่อนสร้างคำขอ");
  const id=D.uid("SOC");state.balance=(balanceCents-cents)/100;set("so-wallet",state.balance);
  D.data.requests.unshift({_id:id,"แพลตฟอร์ม":plname(),"บริการ":o[2],"หมวดหมู่":cats.find(c=>c[0]===o[0])[1],link:links.join("\n"),qty:c.qty,rate:c.rate,total:cents/100,paid:true,paymentMethod:"wallet",date:D.now()});D.transaction("ชำระเงิน",cents/100,id);D.log("สร้างคำขอโซเชียลและหักเครดิต",id);d.historyDone=id;d.link="";d.historyQuery="";save();app.navigate(17);toast("สร้างคำขอและหักเครดิตสำเร็จ");
 },true);
 render=function(s){return s.id>=13&&s.id<=16?workspace(s):s.id===17?historyPage():oldRender(s)};
 // Handle entry from the home platform strip before other route handlers run.
 document.addEventListener("click",e=>{const a=e.target.closest("[data-platform-pick]");if(a&&lookup(a.dataset.platformPick)!==platforms[0]){const d=getDraft();d.platform=lookup(a.dataset.platformPick)[0];d.query="";save()}},true);
  if(state.id>=13&&state.id<=17)app.refresh();
})();

;
/* One-page top-up checkout — QR payload is harmless demo text, no payment API. */
(() => {
  const app=window.SocialOneMock,D=app.store,R=app.registry,previousRender=render;
  const createDraft=()=>({game:state.game,package:state.package,price:Number(state.price)||0,uid:D.data.selection.uid||"DEMO-UID",method:"qr",orderId:null});
  const draft=()=>D.data.topupCheckout??(D.data.topupCheckout=createDraft());
  const member=d=>d.kind==="membership";
  const completed=d=>d.orderId&&D.data.orders.find(o=>o.id===d.orderId);
  const paymentName=m=>m==="wallet"?"Test Wallet":"QR Payment (จำลอง)";
  const paymentOption=(d,method,title,subtitle,icon)=>`<label class="checkout-method ${d.method===method?"is-selected":""}"><span class="checkout-method-icon">${icon}</span><span class="checkout-method-copy"><strong>${title}</strong><small>${subtitle}</small></span><input type="radio" name="topup-method" value="${method}" aria-label="${title}" ${d.method===method?"checked":""}></label>`;
  const qrIcon='<span class="checkout-qr-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  const totalRows=d=>`<div class="checkout-amounts"><div><span>ยอดสินค้า</span><strong>${money(d.price)}</strong></div><div><span>ค่าธรรมเนียม</span><strong>${money(0)}</strong></div><div class="checkout-total"><span>ยอดชำระทั้งหมด</span><strong>${money(d.price)}</strong></div></div>`;
  function checkoutResult(d,o){
    const refunded=o.stage==="คืนเครดิตแล้ว";
    return `<section class="panel checkout-result" role="status"><span class="checkout-result-icon">${ico(refunded?"wallet":"check",34)}</span><div><h2>${refunded?"คืนเครดิตแล้ว":"ชำระเงินจำลองสำเร็จ"}</h2><p>${refunded?"รายการนี้ถูกคืนเครดิตทดสอบแล้ว":(member(d)?"บันทึกคำสั่งซื้อสมาชิกดิจิทัลในระบบทดสอบแล้ว":"บันทึกคำสั่งซื้อเติมเกมในระบบทดสอบแล้ว")}</p></div><div class="checkout-receipt"><div><span>เลขคำสั่งซื้อ</span><strong>${esc(o.id)}</strong></div><div><span>วิธีชำระเงิน</span><strong>${esc(paymentName(d.method))}</strong></div><div><span>ยอดชำระ</span><strong>${money(o.paid)}</strong></div><div><span>สถานะ</span><strong>${esc(o.stage)}</strong></div></div><div class="checkout-result-actions">${go(51,!member(d)&&!refunded&&o.stage==="สำเร็จ"?"ดูใบเสร็จและรายละเอียด":"ดูรายละเอียดคำสั่งซื้อ")}${go(member(d)?26:7,member(d)?"เลือกแพ็กเกจเพิ่มเติม":"เติมเกมอีกครั้ง","ghost")}</div><small>รายการทดสอบ · ไม่ได้ส่งบริการหรือโอนเงินจริง</small></section>`;
  }
  function checkoutView() {
    const d=draft(),o=completed(d);
    const product=`<section class="panel checkout-card"><div class="checkout-card-title"><span>${ico(member(d)?"crown":"game",20)} <h2>${member(d)?"รายการสมาชิกดิจิทัล":"รายการเติมเกม"}</h2></span>${o?"":go(member(d)?26:7,"แก้ไขแพ็กเกจ","checkout-edit")}</div><div class="checkout-product"><div class="checkout-thumb" aria-hidden="true">${ico(member(d)?"crown":"game",34)}</div><div class="checkout-product-info"><h3>${esc(d.game)}</h3><p>${esc(d.package)} <span class="checkout-qty">× 1</span></p></div><strong class="checkout-item-price">${money(d.price)}</strong></div><div class="checkout-uid"><div class="checkout-uid-label"><span class="checkout-user-icon">${ico("user",19)}</span><label for="checkout-uid">${member(d)?"อีเมลหรือชื่อบัญชีสำหรับรับบริการ":"UID ผู้เล่น"}</label></div>${o?`<strong class="checkout-uid-value">${esc(member(d)?d.recipient:d.uid)}</strong>`:`<input id="checkout-uid" aria-label="${member(d)?"บัญชีสำหรับรับบริการ":"UID ผู้เล่น"}" placeholder="${member(d)?"ระบุอีเมลหรือชื่อบัญชี":"กรอก UID"}" value="${esc(member(d)?d.recipient:d.uid)}" autocomplete="off" maxlength="${member(d)?150:100}">`}</div></section>`;
    const left=`<div class="checkout-main">${product}${o?`<section class="panel checkout-card checkout-completed-info"><div class="checkout-card-title"><span>${ico("order",20)} <h2>ข้อมูลการสั่งซื้อ</h2></span></div>${totalRows(d)}<div class="checkout-safe">${ico("shield",17)} <span>รายการซื้อจำลอง ไม่มีการเรียกผู้ให้บริการจริง</span></div></section>`:`<section class="panel checkout-card"><div class="checkout-card-title"><span>${ico("wallet",20)} <h2>วิธีชำระเงิน</h2></span></div><div class="checkout-methods">${paymentOption(d,"qr","QR Payment","สแกน QR จำลอง · ไม่รับเงินจริง",qrIcon)}${paymentOption(d,"wallet","Test Wallet","เครดิตทดสอบคงเหลือ "+money(state.balance),ico("wallet",22))}</div></section>`}</div>`;
    const payBody=d.method==="wallet"?`<div class="checkout-wallet-box"><span class="checkout-wallet-icon">${ico("wallet",30)}</span><span>เครดิตทดสอบคงเหลือ</span><strong>${money(state.balance)}</strong><small>${state.balance>=d.price?"ใช้เครดิตทดสอบชำระได้":"เครดิตไม่พอ · เลือก QR เพื่อจำลองชำระ"}</small></div>`:`<div class="checkout-qr-box"><div class="checkout-qr-label"><span class="checkout-qr-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>QR PAYMENT</strong><span>DEMO</span></div><div class="checkout-code"><img src="assets/topup-demo-qr.png" width="180" height="180" alt="QR Code จำลอง ข้อมูล SocialOne Demo Only – No Payment"></div><p>QR ตัวอย่างเท่านั้น</p><small>ไม่ต้องสแกนหรือโอนเงินจริง</small></div>`;
    const right=o?checkoutResult(d,o):`<section class="panel checkout-card checkout-payment"><div class="checkout-card-title"><span>${ico("order",20)} <h2>สรุปการชำระเงิน</h2></span><span class="checkout-test-label">ทดสอบ</span></div>${totalRows(d)}${payBody}<p id="checkout-error" class="checkout-error" role="alert" hidden></p><button class="primary checkout-pay-btn" type="button" data-action="topup-confirm">${ico("check",19)} จำลองชำระเงิน <span>${money(d.price)}</span></button><div class="checkout-safe">${ico("shield",17)} <span>ไม่เชื่อมต่อระบบชำระเงินจริง</span></div></section>`;
    return `<div class="checkout-page"><div class="checkout-flow" aria-label="ขั้นตอนการสั่งซื้อ"><span class="checkout-flow-done">${ico("check",15)} เลือกแพ็กเกจ</span><i></i><span class="${o?"checkout-flow-done":"checkout-flow-current"}">${o?ico("check",15):ico("wallet",16)} ชำระเงิน</span><i></i><span class="${o?"checkout-flow-done":""}">${o?ico("check",15):ico("order",16)} เสร็จสิ้น</span></div><div class="checkout-layout">${left}<div class="checkout-aside">${right}</div></div></div>`;
  }
  render=function(s){return s.id===9?checkoutView():previousRender(s)};
  const priorShow=show;show=function(id){priorShow(id);if(state.id!==9||!member(draft()))return;
    const h=$("#main .pagehead h1"),p=$("#main .pagehead .muted"),crumb=$("#main .crumb");
    if(h)h.textContent="ตรวจสอบคำสั่งซื้อสมาชิกดิจิทัล";if(p)p.textContent="Membership Checkout";
    if(crumb)crumb.innerHTML='<a href="#1">SocialOne</a> / <a href="#26">สมาชิกดิจิทัล</a> / ชำระเงิน';
    document.title="ชำระเงินสมาชิกดิจิทัล | SocialOne";
  };
  document.addEventListener("input",e=>{
    if(state.id===9&&e.target.id==="checkout-uid"){
      if(member(draft())){draft().recipient=e.target.value;D.data.selection.memberRecipient=e.target.value}else{draft().uid=e.target.value;D.data.selection.uid=e.target.value}D.save();
      $("#checkout-error")?.setAttribute("hidden","");
    }
  });
  document.addEventListener("change",e=>{
    if(state.id===9&&e.target.name==="topup-method"&&["qr","wallet"].includes(e.target.value)&&!completed(draft())){
      const method=e.target.value;draft().method=method;D.save();app.refresh();
      document.querySelector('input[name="topup-method"][value="'+method+'"]')?.focus({preventScroll:true});
    }
  });
  document.addEventListener("click",e=>{
    if(state.id===9&&member(draft())&&e.target.closest('a[href="#26"]')){
      const d=draft(),plans=window.SocialOneCatalog?.live(85)||[];selectedPlatform=d.game;selectedPlan=Math.max(0,plans.filter(r=>r.platform===d.game).findIndex(r=>r._id===d.productId));
    }
    if(state.id===9&&e.target.closest('.checkout-result-actions a[href="#51"]')){
      const o=completed(draft());if(o){D.data.selection.order=o.id;D.save()}
    }
  },true);
  function error(msg){const el=$("#checkout-error");if(el){el.hidden=false;el.textContent=msg}toast(msg)}
  R.set("topup-confirm",()=>{
    const d=draft();if(completed(d))return;
    const field=member(d)?"recipient":"uid";d[field]=String($("#checkout-uid")?.value??d[field]??"").trim();
    if(!d[field]||d[field].length>(member(d)?150:100)){error(member(d)?"กรุณาระบุบัญชีสำหรับรับบริการ":"กรุณากรอก UID ผู้เล่น");$("#checkout-uid")?.focus();return}
    if(member(d)){const msg=window.SocialOneMembership?.validate(d);if(msg){error(msg);return}}
    if(!Number.isFinite(d.price)||d.price<0){error("ราคาสินค้าไม่ถูกต้อง");return}
    if(d.method==="wallet"&&state.balance<d.price){error("เครดิตทดสอบไม่เพียงพอ กรุณาเลือก QR Payment");return}
    const item=member(d)?{kind:"membership",productId:d.productId,game:d.game,package:d.package,price:d.price,recipient:d.recipient}:{game:d.game,package:d.package,price:d.price,uid:d.uid};
    const order=D.order([item],"สำเร็จ",d.price);
    order.paymentMethod=paymentName(d.method);
    if(d.method==="wallet"){state.balance-=d.price;set("so-wallet",state.balance);D.transaction("ชำระเงิน",d.price,order.id)}
    d.orderId=order.id;if(member(d))D.data.selection.memberRecipient=d.recipient;else D.data.selection.uid=d.uid;D.save();D.log(member(d)?"ชำระเงินสมาชิกดิจิทัลจำลอง":"ชำระเงินเติมเกมจำลอง",order.id);
    app.refresh();toast("ชำระเงินจำลองสำเร็จ");
  });
  app.refresh();
})();

;
/* Customer commerce views — shared data and action registry, no provider API. */
(() => {
 const app=window.SocialOneMock,D=app.store,R=app.registry,base=render,oldPay=R.get("pay");
 const checkoutIds=[47,49],isCheckout=()=>checkoutIds.includes(state.id);
 const sum=items=>items.reduce((n,x)=>n+(Number(x.price)||0),0);
 const discount=()=>Math.max(0,Math.min(window.SocialOneOffer?.amount(D.data.coupon)??(D.data.coupon==="SO-DEMO"?10:0),sum(state.cart)));
 const due=()=>Math.max(0,sum(state.cart)-discount());
 const draft=()=>D.data.cartCheckout??(D.data.cartCheckout={method:"qr",orderId:null});
 const savedOrder=()=>!state.cart.length&&draft().orderId?D.data.orders.find(o=>o.id===draft().orderId):null;
 const qrIcon='<span class="checkout-qr-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
 const iconButton=(name,label,action,cl="ghost")=>`<button type="button" class="${cl}" data-action="${esc(action)}">${ico(name,16)}<span>${esc(label)}</span></button>`;
 const link=(id,title,cl="primary",icon="")=>`<a href="#${id}" class="${cl}">${icon?ico(icon,17):""}<span>${esc(title)}</span></a>`;
 const head=(icon,title,action="")=>`<div class="checkout-card-title"><span>${ico(icon,20)}<h2>${title}</h2></span>${action}</div>`;
 const card=(body,cl="")=>`<section class="panel checkout-card order-card ${cl}">${body}</section>`;
 const row=(label,val,cl="")=>`<div class="${cl}"><span>${esc(label)}</span><strong>${esc(val)}</strong></div>`;
 const thumb=x=>`<div class="checkout-thumb order-thumb" aria-hidden="true">${["mobile","prepaid"].includes(x.kind)&&window.SocialOneUtilityBrand?window.SocialOneUtilityBrand(x.game,x.kind==="mobile"?107:108):x.kind==="membership"&&membershipSketchKeys[x.game]?logoTile([x.game]):ico(x.kind==="membership"?"crown":x.kind==="mobile"?"phone":x.kind==="prepaid"?"card":"game",32)}</div>`;
 const items=(list,removable=false)=>`<div class="order-items">${list.map((x,i)=>`<div class="order-item">${thumb(x)}<div class="order-item-copy"><h3>${esc(x.game||"สินค้า")}</h3><p>${esc(x.package||"—")} <span class="checkout-qty">× 1</span></p>${x.kind==="membership"?`<small class="order-uid">${ico("user",14)} บัญชี: ${esc(x.recipient||"—")}</small>`:x.kind==="mobile"?`<small class="order-uid">${ico("phone",14)} หมายเลข: ${esc(x.phone||"—")}</small>`:x.kind==="prepaid"&&x.demoCode?`<small class="order-uid">รหัสตัวอย่าง: ${esc(x.demoCode)}</small>`:x.uid?`<small class="order-uid">${ico("user",14)} UID: ${esc(x.uid)}</small>`:""}</div><div class="order-item-end"><strong>${money(x.price)}</strong>${removable?iconButton("trash","ลบ","remove:"+i,"ghost order-remove"):""}</div></div>`).join("")}</div>`;
 const empty=(icon,title,desc,buttons)=>`<div class="order-empty">${ico(icon,44)}<h2>${esc(title)}</h2><p>${esc(desc)}</p><div class="order-empty-actions">${buttons}</div></div>`;
 const page=content=>`<div class="checkout-page order-page">${content}</div>`;
 const layout=(main,aside)=>`<div class="checkout-layout"><div class="checkout-main">${main}</div><div class="checkout-aside">${aside}</div></div>`;
 const flow=step=>`<div class="checkout-flow order-flow" aria-label="ขั้นตอนสั่งซื้อ">${["ตะกร้าสินค้า","ชำระเงิน","เสร็จสิ้น"].map((label,i)=>`${i?"<i></i>":""}<span class="${i<step?"checkout-flow-done":i===step?"checkout-flow-current":""}">${ico(i<step?"check":["cart","wallet","order"][i],16)}${label}</span>`).join("")}</div>`;
 const noMoney=`<div class="checkout-safe">${ico("shield",17)}<span>โหมดทดลอง · ไม่มีการชำระเงินจริง</span></div>`;
 const totals=(subtotal,saving,paid,count)=>`<div class="checkout-amounts order-totals">${count!=null?row("จำนวนรายการ",count+" รายการ"):""}${row("ยอดสินค้า",money(subtotal))}${saving?row("ส่วนลด","−"+money(saving),"order-saving"):row("ส่วนลด",money(0))}${row("ค่าธรรมเนียม",money(0))}${row("ยอดสุทธิ",money(paid),"checkout-total")}</div>`;
 const methodLabel=o=>o.paymentMethod||(D.data.transactions.some(t=>t.ref===o.id&&t.ประเภท==="ชำระเงิน")?"Test Wallet":"ไม่ระบุ (รายการเดิม)");
 function cart(){
  if(!state.cart.length)return page(flow(0)+card(empty("cart","ตะกร้าของคุณว่าง","เลือกเกมหรือสมาชิกดิจิทัลเพื่อเริ่มต้น",link(6,"เลือกเกม","primary","game")+link(26,"เลือกสมาชิกดิจิทัล","ghost","crown"))));
  return page(flow(0)+layout(card(head("cart",`สินค้าในตะกร้า (${state.cart.length})`,link(6,"เลือกเกมเพิ่ม","checkout-edit")+link(26,"เลือกสมาชิกเพิ่ม","checkout-edit"))+items(state.cart,true)),card(head("order","สรุปคำสั่งซื้อ")+totals(sum(state.cart),discount(),due(),state.cart.length)+`<div class="order-card-actions">${link(49,"ดำเนินการชำระเงิน","primary","wallet")}${o.items.some(x=>x.kind==="mobile")?link(107,"เติมเงินมือถืออีกครั้ง","ghost"):o.items.some(x=>x.kind==="prepaid")?link(108,"ซื้อบัตรเพิ่มเติม","ghost"):link(6,"เลือกเกมเพิ่มเติม","ghost")+link(26,"เลือกสมาชิกเพิ่มเติม","ghost")}</div>`+noMoney,"order-summary")));
 }
 const option=(method,title,desc,icon)=>`<label class="checkout-method ${draft().method===method?"is-selected":""}"><span class="checkout-method-icon">${icon}</span><span class="checkout-method-copy"><strong>${title}</strong><small>${desc}</small></span><input type="radio" name="cart-payment" aria-label="${title}" value="${method}" ${draft().method===method?"checked":""}></label>`;
 const coupon=()=>card(head("tag","คูปองส่วนลด")+`<div class="order-coupon"><label for="mock-coupon">รหัสคูปอง</label><div class="order-coupon-field"><input id="mock-coupon" value="${esc(D.data.coupon)}" placeholder="SO-DEMO" autocomplete="off" maxlength="40">${button("ใช้คูปอง","coupon","ghost")}</div>${discount()>0?`<p class="order-coupon-feedback">${ico("check",15)} ใช้ส่วนลด ${money(discount())} แล้ว ${button("ยกเลิก","cart-coupon-clear","order-text-button")}</p>`:`<small>ทดลองใช้ SO-DEMO ลดสูงสุด ฿10.00</small>`}</div>`);
 function paymentBox(){
  return draft().method==="wallet"?`<div class="checkout-wallet-box"><span class="checkout-wallet-icon">${ico("wallet",32)}</span><span>เครดิตทดสอบคงเหลือ</span><strong>${money(state.balance)}</strong><small>${state.balance>=due()?"เครดิตเพียงพอ":"เครดิตไม่พอสำหรับคำสั่งซื้อนี้"}</small>${state.balance<due()?link(46,"เติมเครดิตทดสอบ","ghost"):""}</div>`:`<div class="checkout-qr-box"><div class="checkout-qr-label">${qrIcon}<strong>QR PAYMENT</strong><span>DEMO</span></div><div class="checkout-code"><img src="assets/topup-demo-qr.png" width="180" height="180" alt="QR Code จำลอง ไม่รับชำระเงินจริง"></div><p>QR ตัวอย่างเท่านั้น</p><small>กดจำลองชำระเงินด้านล่างได้เลย</small></div>`;
 }
 function checkout(){
  const o=savedOrder();
  if(o)return page(flow(3)+layout(card(head("cart","รายการที่สั่งซื้อ")+items(o.items)+noMoney),receipt(o)));
  if(!state.cart.length)return page(flow(1)+card(empty("cart","ยังไม่มีสินค้าให้ชำระ","เพิ่มสินค้าในตะกร้าก่อนดำเนินการต่อ",link(6,"เลือกเกม","primary","game")+link(26,"เลือกสมาชิกดิจิทัล","ghost","crown")+link(48,"กลับตะกร้า","ghost"))));
  const main=card(head("cart",`รายการสินค้า (${state.cart.length})`,link(48,"แก้ไขตะกร้า","checkout-edit"))+items(state.cart))+coupon()+card(head("wallet","วิธีชำระเงิน")+`<div class="checkout-methods">${option("qr","QR Payment","ชำระเงินผ่าน QR จำลอง",qrIcon)}${option("wallet","Test Wallet","เครดิตคงเหลือ "+money(state.balance),ico("wallet",22))}</div>`);
  const right=card(head("order","สรุปการชำระเงิน",'<span class="checkout-test-label">ทดสอบ</span>')+totals(sum(state.cart),discount(),due())+paymentBox()+`<p class="checkout-error" id="cart-pay-error" role="alert" hidden></p><button class="primary checkout-pay-btn" type="button" data-action="pay">${ico("check",19)} จำลองชำระเงิน <span>${money(due())}</span></button>`+noMoney,"checkout-payment order-summary");
  return page(flow(1)+layout(main,right));
 }
 function receipt(o){
  return `<section class="panel checkout-result" role="status"><span class="checkout-result-icon">${ico(o.stage==="คืนเครดิตแล้ว"?"wallet":"check",34)}</span><div><h2>${o.stage==="คืนเครดิตแล้ว"?"คืนเครดิตแล้ว":"ชำระเงินจำลองสำเร็จ"}</h2><p>บันทึกคำสั่งซื้อของคุณแล้ว</p></div><div class="checkout-receipt">${row("เลขคำสั่งซื้อ",o.id)}${row("วิธีชำระเงิน",methodLabel(o))}${row("ยอดชำระ",money(o.paid))}${row("สถานะ",o.stage)}</div><div class="checkout-result-actions"><a href="#51" class="primary" data-order-pick="${esc(o.id)}">ดูรายละเอียดคำสั่งซื้อ</a>${o.items.some(x=>x.kind==="mobile")?link(107,"เติมเงินมือถืออีกครั้ง","ghost"):o.items.some(x=>x.kind==="prepaid")?link(108,"ซื้อบัตรเพิ่มเติม","ghost"):link(6,"เลือกเกมเพิ่มเติม","ghost")+link(26,"เลือกสมาชิกเพิ่มเติม","ghost")}</div><small>ไม่มีการโอนเงินหรือส่งคำสั่งซื้อจริง</small></section>`;
 }
 // A store-issued demo receipt uses the saved order, never mutable checkout fields.
 const gameItem=x=>!x.kind||x.kind==="game"||x.kind==="topup";
 const utilityItem=x=>["mobile","prepaid"].includes(x.kind);
 const canReceipt=o=>!!o&&o.stage==="สำเร็จ"&&o.items.some(x=>gameItem(x)||utilityItem(x));
 const receiptTitle=o=>o.items.some(utilityItem)?"ใบเสร็จการสั่งซื้อ":"ใบเสร็จการเติมเกม";
 const receiptRows=o=>[["เลขคำสั่งซื้อ",o.id],["วันที่",o.date||"—"],["วิธีชำระเงิน",methodLabel(o)],...o.items.flatMap((x,i)=>[["รายการ "+(i+1),x.game||"สินค้า"],["แพ็กเกจ",x.package||"—"],...(x.uid?[["UID ผู้เล่น",x.uid]]:[]),...(x.recipient?[[x.kind==="mobile"?"หมายเลขมือถือ":"บัญชี",x.recipient]]:[]),["ราคา",money(x.price)] ]),...(Number(o.discount)>0?[["ส่วนลด","−"+money(o.discount)]]:[]),["ยอดชำระ",money(o.paid)]];
 const receiptPanel=o=>card('<div class="store-receipt-heading"><span class="store-receipt-brand" aria-label="SocialOne">'+brandMark("dark")+'</span><span class="store-receipt-success">'+ico("check",16)+' สำเร็จ</span></div><div class="store-receipt-content"><h2>'+esc(receiptTitle(o))+'</h2><p>ใบเสร็จจาก SocialOne</p><dl>'+receiptRows(o).slice(0,-1).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl><div class="store-receipt-total"><span>ยอดชำระทั้งหมด</span><strong>'+money(o.paid)+'</strong></div><div class="store-receipt-demo">ใบเสร็จจำลอง · ไม่ใช่หลักฐานการชำระเงินจริง</div><button type="button" class="primary store-receipt-download" data-action="download-receipt">'+ico("order",18)+' ดาวน์โหลดใบเสร็จ (PNG)</button></div>','store-receipt');
 function receiptCanvas(o){
  const c=document.createElement("canvas"),ctx=c.getContext("2d");c.width=960;
  const font=(n,b=false)=>ctx.font=(b?"700 ":"400 ")+n+'px "SocialThai", "Noto Sans Thai", sans-serif';
  const wrap=(value,max,size,bold=false)=>{font(size,bold);let line="",out=[];for(const char of String(value??"—")){if(line&&ctx.measureText(line+char).width>max){out.push(line);line=char}else line+=char}out.push(line);return out};
  const rows=receiptRows(o).slice(0,-1).map(([k,v])=>[k,wrap(v,550,30,true)]);
  c.height=470+rows.reduce((n,[,lines])=>n+Math.max(58,lines.length*42+18),0);
  ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#132c4a";ctx.fillRect(0,0,c.width,150);const logo=document.querySelector(".store-receipt-brand .brand-art")||document.querySelector("#header .brand-art");if(logo?.complete&&logo.naturalWidth)ctx.drawImage(logo,48,22,290,290*logo.naturalHeight/logo.naturalWidth);else{font(48,true);ctx.fillStyle="#fff";ctx.fillText("SocialOne",48,76);}font(26);ctx.fillStyle="#cce7ff";ctx.fillText(receiptTitle(o),48,123);
  ctx.fillStyle="#067a56";font(36,true);ctx.fillText("✓  คำสั่งซื้อสำเร็จ",48,216);let y=284;
  for(const [k,lines] of rows){font(26);ctx.fillStyle="#42566c";ctx.fillText(k,48,y);font(30,true);ctx.fillStyle="#152e49";for(const line of lines){ctx.fillText(line,360,y);y+=42}y+=16}
  ctx.strokeStyle="#cbd7e5";ctx.beginPath();ctx.moveTo(48,y);ctx.lineTo(912,y);ctx.stroke();y+=66;
  font(30,true);ctx.fillStyle="#152e49";ctx.fillText("ยอดชำระทั้งหมด",48,y);font(45,true);ctx.fillStyle="#175a9f";ctx.textAlign="right";ctx.fillText(money(o.paid),912,y);ctx.textAlign="left";
  font(26,true);ctx.fillStyle="#42566c";ctx.fillText("ใบเสร็จจำลอง · ไม่ใช่หลักฐานการชำระเงินจริง",48,c.height-36);
  return c;
 }
 R.set("download-receipt",()=>{const o=D.currentOrder();if(!canReceipt(o)){toast("ไม่พบใบเสร็จสำหรับรายการนี้");return}try{const c=receiptCanvas(o),url=c.toDataURL("image/png");if(!qaMode){const a=document.createElement("a");const raw=atob(url.slice(url.indexOf(",")+1)),bytes=Uint8Array.from(raw,x=>x.charCodeAt(0)),blobURL=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));a.href=blobURL;a.download="SocialOne-"+String(o.id).replace(/[^a-zA-Z0-9_-]/g,"_")+".png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blobURL),30000)}else window.SocialOneReceipt.lastPreview={width:c.width,height:c.height,url};toast(qaMode?"สร้างใบเสร็จ PNG (QA)":"สร้างไฟล์ใบเสร็จแล้ว")}catch(e){toast("ไม่สามารถสร้างใบเสร็จได้ กรุณาลองใหม่")}});
 window.SocialOneReceipt={canReceipt,receiptRows,receiptCanvas};
 function tracking(){
  const o=D.currentOrder();
  if(!o)return page(card(empty("order","ยังไม่มีคำสั่งซื้อ","เมื่อชำระเงินแล้ว รายละเอียดรายการจะแสดงที่นี่",link(6,"เลือกเกม","primary","game")+link(26,"เลือกสมาชิกดิจิทัล","ghost","crown")+link(50,"ประวัติคำสั่งซื้อ","ghost"))));
  const success=o.stage==="สำเร็จ",refund=o.stage==="คืนเครดิตแล้ว",failed=o.stage==="ไม่สำเร็จ",processing=!success&&!refund&&!failed;
  const mode=refund?"refunded":failed?"failed":success?"completed":"pending",name=refund?"คืนเครดิตแล้ว":failed?"ไม่สำเร็จ":success?"คำสั่งซื้อสำเร็จ":"กำลังดำเนินการ";
  const desc=refund?"คืนเครดิตเข้าสู่ Test Wallet แล้ว":failed?"ตรวจสอบรายละเอียดและติดต่อทีมช่วยเหลือ":success?"รายการของคุณบันทึกสำเร็จในระบบทดลอง":"ตรวจสอบสถานะคำสั่งซื้อจำลอง";
  const steps=[["รับคำสั่งซื้อ",true,"order"],["ชำระเงิน",Number(o.paid)>0,"wallet"],[refund?"คืนเครดิตแล้ว":failed?"ไม่สำเร็จ":"ดำเนินการเสร็จสิ้น",!processing,refund?"wallet":failed?"help":"check"]];
  const timeline=`<div class="order-timeline" aria-label="สถานะการดำเนินการ">${steps.map(([label,done,icon],i)=>`${i?'<span class="order-timeline-line '+(done?'done':'')+'"></span>':""}<div class="order-timeline-step ${done?"done":""} ${i===2?mode:""}"><span class="order-step-icon">${ico(done&&i!==2?"check":icon,21)}</span><strong>${label}</strong></div>`).join("")}</div>`;
  const status=`<section class="order-status-banner ${mode}"><div class="order-status-main"><span class="order-status-mark">${ico(refund?"wallet":failed?"help":success?"check":"order",32)}</span><div><h2>${name}</h2><p>${desc}</p></div></div><div class="order-reference"><span>เลขคำสั่งซื้อ</span><div><strong>${esc(o.id)}</strong>${iconButton("order","คัดลอก","copy:"+o.id,"ghost order-copy")}</div><small>${esc(o.date||"—")}</small></div></section>`;
  const main=card(head("order","สถานะการดำเนินการ")+timeline)+card(head("game",`รายการสินค้า (${o.items.length})`)+items(o.items));
  const total=sum(o.items),saving=Number.isFinite(o.discount)?o.discount:(Number(o.paid)>0?Math.max(0,total-o.paid):0);
  const pay=card(head("wallet","รายละเอียดการชำระเงิน")+ `<div class="checkout-amounts">${row("ช่องทางชำระเงิน",methodLabel(o))}${row("ยอดสินค้า",money(total))}${saving?row("ส่วนลด","−"+money(saving),"order-saving"):""}${row("ยอดชำระ",money(o.paid),"checkout-total")}${refund?row("เครดิตที่คืน",money(o.paid),"order-saving"):""}</div>`+noMoney);
  const gameOrder=o.items.some(x=>!x.kind||x.kind==="game"||x.kind==="topup");
  const support=gameOrder?"":card(head("help","ต้องการความช่วยเหลือ?")+`<div class="order-card-actions">${link(64,"แจ้งปัญหา","ghost","help")}${o.paid&&!refund&&!o.items.some(utilityItem)?iconButton("wallet","ขอคืนเครดิตทดสอบ","refund","ghost"):""}</div>`);
  return page('<div class="order-history-return">'+link(50,"กลับประวัติการสั่งซื้อ","ghost","order")+'</div>'+status+layout(main,(canReceipt(o)?receiptPanel(o):pay)+support));
 }
 render=function(s){return s.id===48?cart():checkoutIds.includes(s.id)?checkout():s.id===51?tracking():base(s)};
 document.addEventListener("click",e=>{
  const pick=e.target.closest("[data-order-pick]");if(pick){D.data.selection.order=pick.dataset.orderPick;D.save()}
  if(e.target.closest('[data-action="addcart"]')||(state.id===48&&e.target.closest('a[href="#49"]'))){D.data.cartCheckout={method:"qr",orderId:null};D.save()}
 },true);
 document.addEventListener("change",e=>{
  if(isCheckout()&&e.target.name==="cart-payment"&&["qr","wallet"].includes(e.target.value)){draft().method=e.target.value;D.save();app.refresh();document.querySelector('input[name="cart-payment"][value="'+draft().method+'"]')?.focus({preventScroll:true})}
 });
 R.set("cart-coupon-clear",()=>{D.commit("coupon","");app.refresh();toast("นำคูปองออกแล้ว")});
 R.set("pay",(b,arg)=>{
  if(!isCheckout()){oldPay?.(b,arg);return}
  if(savedOrder()||!state.cart.length)return;
  const problem=state.cart.map(x=>window.SocialOneMembership?.validate(x)).find(Boolean)||window.SocialOneOperations?.validateCart(state.cart)||window.SocialOneUtility?.validateCart(state.cart);
  if(problem){const err=$("#cart-pay-error");if(err){err.textContent=problem;err.hidden=false}toast(problem);return}
  const method=draft().method,amount=due(),save=discount();
  if(method==="wallet"&&state.balance<amount){const err=$("#cart-pay-error");if(err){err.textContent="เครดิตทดสอบไม่เพียงพอ กรุณาเลือก QR Payment หรือเติมเครดิต";err.hidden=false}toast("เครดิตทดสอบไม่เพียงพอ");return}
  if(!Number.isFinite(amount)||amount<0){toast("ยอดชำระไม่ถูกต้อง");return}
  const o=D.order(state.cart.map(x=>x.kind==="prepaid"?{...x,demoCode:"DEMO-"+D.uid("CARD")}:x),"สำเร็จ",amount);o.paymentMethod=method==="wallet"?"Test Wallet":"QR Payment (จำลอง)";o.discount=save;
  if(method==="wallet"){state.balance-=amount;D.transaction("ชำระเงิน",amount,o.id);set("so-wallet",state.balance)}
  state.cart=[];set("so-cart",[]);D.data.coupon="";draft().orderId=o.id;D.save();D.log("ชำระตะกร้าจำลอง",o.id);app.refresh();toast("ชำระเงินจำลองสำเร็จ");
 });
 app.refresh();
})();

;
/* Shared presentation for secondary customer pages. Keep admin and data actions independent. */
(() => {
 const app=window.SocialOneMock,D=app.store,base=render,previousShow=show;
 const link=(id,label,cl="primary",attrs="")=>`<a href="#${id}" class="${cl}" ${attrs}>${esc(label)}</a>`;
 const iconTitle=(icon,name,aside="")=>`<div class="polish-card-title"><span>${ico(icon,20)}<h2>${esc(name)}</h2></span>${aside}</div>`;
 const box=(content,cl="")=>`<section class="panel polish-card ${cl}">${content}</section>`;
 const layout=(a,b)=>`<div class="polish-split"><div>${a}</div><div>${b}</div></div>`;
 const page=html=>`<div class="polish-page">${html}</div>`;
 const price=n=>`<strong class="polish-price">${money(n)}</strong>`;
 const partnerNote=`<div class="polish-note">${ico("shield",17)}<span>ข้อเสนอจำลอง · การซื้อจริงจะดำเนินการผ่านเว็บไซต์พันธมิตรเท่านั้น</span></div>`;
 const memberNote='<div class="polish-note">'+ico("shield",17)+'<span>ระบบทดลอง · ไม่เรียกเก็บเงินจริงหรือเปิดสมาชิกจริง</span></div>';
 const memberPurchase=()=>'<div class="member-purchase">'+(window.SocialOneOperations?.planInfo(records(85).filter(r=>r.platform===selectedPlatform)[selectedPlan])||"")+'<div class="field"><label for="member-recipient">อีเมลหรือชื่อบัญชีสำหรับรับบริการ</label><input id="member-recipient" autocomplete="off" maxlength="150" placeholder="เช่น demo@example.com" value="'+esc(D.data.selection.memberRecipient||"")+'"><small class="muted">ไม่ต้องระบุรหัสผ่าน</small></div><p id="member-buy-error" class="checkout-error" role="alert" hidden></p><div class="polish-actions"><button type="button" class="primary" data-action="member-buy">'+ico("wallet",18)+' ซื้อทันที</button><button type="button" class="ghost" data-action="member-cart">'+ico("cart",18)+' เพิ่มลงตะกร้า</button></div></div>';
 const platform=()=>membershipData.find(x=>x[0]===selectedPlatform)||membershipData[3];
 const planName=p=>p[0].startsWith(selectedPlatform+" ")?p[0].slice(selectedPlatform.length+1):p[0];
 const gearPrices=[1290,890,1490,4990,1290,390];
 const catalog=()=>window.SocialOneCatalog;
 const records=id=>catalog()?.live(id)||[];
 const blank=(id,label)=>page(box('<div class="order-empty">'+ico("grid",40)+'<h2>ยังไม่มีรายการที่เผยแพร่</h2>'+link(id,label)+'</div>'));
 const photo=r=>{const src=r&&catalog()?.photo(r);return src?'<img class="product-photo" src="'+esc(src)+'" alt="'+esc(r.name)+'">':""};
 const outgoing=r=>{const href=r&&catalog()?.linkFor(r);return href?'<a class="primary" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">ไปยังเว็บไซต์พันธมิตร</a>':""};
 function membership(){
  const x=platform(),plans=memberPlans(),p=plans[selectedPlan]||plans[0];if(!p||!x)return blank(1,"กลับหน้าแรก");
  const r=records(85).filter(r=>r.platform===selectedPlatform)[selectedPlan];
  return `<div class="utility-view utility-mobile utility-member">
  <section class="utility-hero"><div class="utility-hero-icon">${ico("crown",25)}</div><div><h1>บริการแพลตฟอร์มสมาชิกดิจิทัล</h1><p>เลือกแพลตฟอร์มและแพ็กเกจเพื่อสั่งซื้อบริการ</p></div>${link(50,"ประวัติคำสั่งซื้อ","ghost")}</section>
  <section class="panel utility-panel utility-catalog"><div class="utility-catalog-head"><div class="utility-title"><h2>เลือกแพลตฟอร์ม</h2><span class="muted" id="member-count" aria-live="polite">${membershipData.length} รายการ</span></div><div class="utility-search">${ico("search",18)}<input id="membersearch" aria-label="ค้นหาแพลตฟอร์ม" placeholder="ค้นหาแพลตฟอร์ม" autocomplete="off"></div></div><div class="utility-brands member-rail-grid">${membershipData.map(m=>`<button type="button" class="utility-brand member-option member-choice ${m[0]===selectedPlatform?"selected active":""}" aria-pressed="${m[0]===selectedPlatform}" data-member="${esc(m[0])}">${logoTile(m)}<strong>${esc(m[0])}</strong><span class="utility-tick">${m[0]===selectedPlatform?ico("check",15):""}</span></button>`).join("")}</div><p id="member-no-results" class="muted" hidden>ไม่พบแพลตฟอร์ม</p></section>
  <div class="utility-layout"><div class="utility-main"><section class="panel utility-panel member-recipient-panel"><h2>บัญชีสำหรับรับบริการ</h2><label for="member-recipient">อีเมลหรือชื่อบัญชีสำหรับรับบริการ</label><div class="member-recipient-input">${ico("user",19)}<input id="member-recipient" autocomplete="off" maxlength="150" placeholder="เช่น demo@example.com" value="${esc(D.data.selection.memberRecipient||"")}"></div><p class="muted">ไม่ต้องระบุรหัสผ่าน</p><p id="member-buy-error" role="alert" class="utility-error" hidden></p></section>
  <section class="panel utility-panel utility-package-panel"><div class="utility-title"><h2>เลือกแพ็กเกจ</h2><span class="muted">${plans.length} แพ็กเกจ</span></div><div class="utility-selected-header member-plan-header">${logoTile(x)}<strong>${esc(selectedPlatform)}</strong></div><div class="utility-packages member-plan-grid">${plans.map((plan,i)=>`<button type="button" class="utility-package plan-row ${i===selectedPlan?"selected active":""}" data-plan="${i}" aria-pressed="${i===selectedPlan}"><span class="utility-pack-value"><small>แพ็กเกจ</small><strong>${esc(planName(plan))}</strong><span class="utility-pack-check">${i===selectedPlan?ico("check",14):""}</span></span><span class="utility-pack-price"><small>ราคาขาย (บาท)</small><b>${money(plan[1])}</b></span></button>`).join("")}</div></section></div>
  <aside class="panel utility-panel utility-summary member-summary"><h2>สรุปคำสั่งซื้อ</h2><div class="utility-summary-brand member-selected">${logoTile(x)}<div><strong>${esc(selectedPlatform)}</strong><p class="muted">${esc(planName(p))}</p></div></div>${kv("ระยะเวลา",r?.period||planName(p))}${kv("ราคาแพ็กเกจ",money(p[1]))}<div class="utility-total"><span>ยอดชำระ</span><strong>${money(p[1])}</strong></div>${window.SocialOneOperations?.planInfo(r)||""}<div class="utility-actions"><button type="button" class="primary" data-action="member-buy">${ico("wallet",18)} ซื้อทันที</button><button type="button" class="ghost" data-action="member-cart">${ico("cart",18)} เพิ่มลงตะกร้า</button></div><div class="utility-actions member-secondary">${link(27,"ดูรายละเอียดแพ็กเกจ","ghost")}${link(28,"เปรียบเทียบแพ็กเกจ","ghost")}</div><p class="utility-note">${ico("shield",17)} ระบบทดลอง · ไม่เรียกเก็บเงินจริงหรือเปิดสมาชิกจริง</p></aside></div></div>`;
 }
 window.SocialOneMembership={validate:item=>{
  if(item?.kind!=="membership")return "";
  const r=records(85).find(x=>x._id===item.productId);
  if(!r)return "แพ็กเกจสมาชิกนี้ไม่พร้อมขาย กรุณาเลือกใหม่";
  if(Number(catalog().sale(r,85))!==Number(item.price)||r.name!==item.package||r.platform!==item.game)return "ข้อมูลหรือราคาแพ็กเกจเปลี่ยนแปลง กรุณาเลือกแพ็กเกจใหม่";
  if(!String(item.recipient||"").trim()||String(item.recipient).length>150)return "กรุณาระบุบัญชีสำหรับรับบริการ";
  const error=window.SocialOneOperations?.validate(item,r);if(error)return error;
  return "";
 }};
 function memberItem(){
  const r=records(85).filter(x=>x.platform===selectedPlatform)[selectedPlan];
  const recipient=String($("#member-recipient")?.value||"").trim();
  const err=$("#member-buy-error");
  const fail=msg=>{if(err){err.hidden=false;err.textContent=msg}$("#member-recipient")?.focus();return null};
  if(!r)return fail("แพ็กเกจนี้ไม่พร้อมขาย");
  if(!recipient||recipient.length>150)return fail("กรุณาระบุอีเมลหรือชื่อบัญชีสำหรับรับบริการ");
  const price=Number(catalog().sale(r,85));if(!Number.isFinite(price)||price<=0)return fail("ราคาแพ็กเกจไม่ถูกต้อง");
  const item={kind:"membership",productId:r._id,game:r.platform,package:r.name,price,recipient};
  const problem=window.SocialOneMembership.validate(item);if(problem)return fail(problem);
  D.data.selection.memberRecipient=recipient;D.save();return item;
 }
 app.registry.set("member-buy",()=>{const item=memberItem();if(!item)return;D.data.topupCheckout={...item,method:"qr",orderId:null};D.save();app.navigate(9)});
 app.registry.set("member-cart",()=>{const item=memberItem();if(!item)return;if(state.cart.length>=50){const err=$("#member-buy-error");err.hidden=false;err.textContent="ตะกร้ารองรับสูงสุด 50 รายการ";return}state.cart.push(item);set("so-cart",state.cart);D.data.cartCheckout={method:"qr",orderId:null};D.save();header();toast("เพิ่มแพ็กเกจลงตะกร้าแล้ว")});
 document.addEventListener("input",e=>{if(e.target.id==="membersearch"){const count=document.querySelectorAll(".member-rail-grid .member-choice:not(.hidden)").length;const total=$("#member-count");if(total)total.textContent=count+" รายการ";const empty=$("#member-no-results");if(empty)empty.hidden=!!count}if(e.target.id==="member-recipient"){D.data.selection.memberRecipient=e.target.value;D.save();$("#member-buy-error")?.setAttribute("hidden","")}});
 function comparison(id){
  const member=id===28,x=platform(),rows=member?records(85).filter(r=>r.platform===selectedPlatform):records(84).slice(0,3),plans=member?memberPlans():rows.length?rows.map(r=>[r.name,catalog().sale(r,84)]):gearData.slice(0,3).map((n,i)=>[n,gearPrices[i]]);
  if(!plans.length||member&&!x)return blank(member?26:22,"กลับรายการ");
  return page(`<div class="polish-toolbar"><div class="polish-platform">${member?logoTile(x):`<span class="polish-square-icon">${ico("gear",26)}</span>`}<div><strong>${esc(member?selectedPlatform:"อุปกรณ์เกมมิ่ง")}</strong><p>${plans.length} ตัวเลือกเปรียบเทียบ</p></div></div>${link(member?26:22,"กลับไปเลือก","ghost")}</div><div class="compare-grid ${member?"compare-four":""}">${plans.map((p,i)=>`<article class="panel compare-card ${member&&i===selectedPlan?"chosen":""}"><div class="compare-art">${member?logoTile(x):photo(rows[i])||gearArt(i)}</div><div class="compare-card-body"><div class="compare-copy"><h2>${esc(member?planName(p):p[0])}</h2><small>${esc(member?selectedPlatform:"สินค้าอุปกรณ์เกมมิ่งตัวอย่าง")}</small></div><div class="compare-price">${price(p[1])}<small>ราคาตัวอย่าง</small></div><dl class="compare-features">${(member?[["แพ็กเกจ",planName(p)],["การซื้อ","สั่งซื้อผ่าน SocialOne"],["ระยะเวลา",rows[i]?.period||planName(p)]]:[["ประเภท",rows[i]?.category||"Gaming Gear"],["รายละเอียด",rows[i]?.description||"ตรวจสอบกับร้านค้า"],["การรับประกัน","ตรวจสอบกับร้านค้า"]]).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${link(member?27:23,"ดูรายละเอียด",member&&i===selectedPlan?"primary":"ghost",member?`data-plan-link="${i}"`:`data-gear-pick="${i}"`)}</div></article>`).join("")}</div>${member?memberNote:partnerNote}`);
 }
 const detailFields=(pairs)=>`<dl class="polish-detail-list">${pairs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
 function productDetail(s){
  const member=s.id===27,i=selectedGear,x=platform(),plan=memberPlans()[selectedPlan]||memberPlans()[0],r=member?records(85).filter(x=>x.platform===selectedPlatform)[selectedPlan]:records(84)[i];
  if(member&&(!plan||!x)||!member&&!gearData[i])return blank(member?26:22,"กลับรายการ");
  const name=member?plan[0]:gearData[i],amount=member?plan[1]:r?catalog().sale(r,84):gearPrices[i];
  const art=photo(r)||(member?`<div class="polish-member-hero" style="--pm-color:${x[2]};--pm-end:${x[3]}">${logoTile(x)}<div><h2>${esc(selectedPlatform)}</h2><p>${esc(planName(plan))}</p></div></div>`:gearArt(i));
  return page(layout(box(art+iconTitle(member?"crown":"gear","รายละเอียด")+detailFields(member?[["แพลตฟอร์ม",selectedPlatform],["แพ็กเกจ",r?.period||planName(plan)],["รายละเอียด",r?.description||"แพ็กเกจบริการสมาชิกตัวอย่าง"]]:[["หมวดหมู่",r?.category||"Gaming Gear"],["สินค้า",name],["รายละเอียด",r?.description||"ตัวอย่างสินค้า"]]),"product-detail-card"),box(iconTitle("order",member?"สรุปคำสั่งซื้อ":"ข้อเสนอสินค้า")+`<div class="polish-detail-main"><h2>${esc(name)}</h2><small>ราคาตัวอย่าง</small>${price(amount)}</div>`+(member?detailFields([["ระยะเวลา",r?.period||planName(plan)]])+memberPurchase()+`<div class="polish-actions">${link(26,"กลับไปเลือกแพ็กเกจ","ghost")}${link(28,"เปรียบเทียบแพ็กเกจ","ghost")}</div>`+memberNote:detailFields([["รูปแบบ","Affiliate / Referral"],["ลิงก์ร้านค้า",catalog()?.linkFor(r)?"ตั้งค่าแล้ว":"ยังไม่กำหนด"]])+`<div class="polish-actions">${outgoing(r)||link(25,"ดูข้อเสนอจากร้านค้า")}${link(24,"เปรียบเทียบสินค้า","ghost")}</div>`+partnerNote))));
 }
 function listingDetail(){
  const r=records(83).find(x=>x._id===selectedListing||x.game===selectedListing)||records(83)[0];if(!r)return blank(18,"กลับตลาดไอดีเกม");
  const game=r.game||r.name,p=catalog().sale(r,83),val=v=>String(v||"ยังไม่ระบุ"),lines=v=>String(v||"ยังไม่ระบุ").split(/\n/).filter(Boolean).map(x=>'<li>'+esc(x)+'</li>').join("");
  const fields=[["เกม",game],["เซิร์ฟเวอร์",val(r.server)],["เลเวล",val(r.level)],["แรงก์",val(r.rank)],["ช่องทางเข้าสู่ระบบ",val(r.loginMethod)],["การกู้คืนบัญชี",val(r.recovery)]];
  const urls=[...new Set([r.photo,...String(r.gallery||"").split(/\n/)].map(x=>catalog().photo({photo:String(x||"").trim()})).filter(Boolean))].slice(0,8);
  const slides=urls.length?urls.map((u,i)=>({label:"ภาพประกาศ "+(i+1),body:'<img src="'+esc(u)+'" alt="'+esc(r.name+" — ภาพ "+(i+1))+'">'})):[
   {label:"ภาพปก",body:'<div class="listing-preview-cover">'+gameArt(game)+'<div class="listing-preview-foot"><span>ภาพประกอบตัวอย่าง</span><strong>'+esc(r.name)+'</strong></div></div>'},
   {label:"ข้อมูลบัญชี",body:'<div class="listing-preview-info"><span>'+ico("game",32)+'</span><h3>'+esc(game)+'</h3><p>ข้อมูลบัญชี · ภาพประกอบ</p>'+detailFields(fields.slice(1,4))+'</div>'},
   {label:"ไอเทมและจุดเด่น",body:'<div class="listing-preview-info"><span>'+ico("crown",32)+'</span><h3>ไอเทมภายในบัญชี</h3><p>ข้อมูลตามประกาศ · ภาพประกอบ</p><ul>'+lines(r.inventory)+'</ul></div>'}];
  const gallery=box('<div class="listing-gallery-top"><strong>ภาพประกาศ</strong><span class="muted">'+(urls.length?"รูปจากผู้ลงประกาศ":"ยังไม่มีภาพบัญชีจริง")+'</span></div><div class="listing-stage" data-listing-stage>'+slides.map((s,i)=>'<div class="listing-slide" data-listing-slide="'+i+'" '+(i?"hidden":"")+'>'+s.body+'</div>').join("")+'<span class="listing-count" data-listing-count>1 / '+slides.length+'</span><button type="button" class="ghost listing-enlarge" data-listing-enlarge aria-label="ขยายภาพ">'+ico("search",20)+'</button></div><div class="listing-gallery-nav"><button type="button" class="ghost" data-listing-step="-1" aria-label="ภาพก่อนหน้า" disabled>‹</button><div class="listing-thumbs">'+slides.map((s,i)=>'<button type="button" class="listing-thumb '+(!i?"active":"")+'" data-listing-gallery="'+i+'" aria-pressed="'+(!i)+'" aria-label="'+esc(s.label)+'">'+(urls.length?'<img src="'+esc(urls[i])+'" alt="">':ico(i===0?"game":i===1?"user":"crown",22)+'<small>'+esc(s.label)+'</small>')+'</button>').join("")+'</div><button type="button" class="ghost" data-listing-step="1" aria-label="ภาพถัดไป" '+(slides.length<2?"disabled":"")+'>›</button></div>',"listing-gallery");
  const summary=box('<div class="listing-category"><span>'+ico("game",16)+' '+esc(game)+'</span><span class="listing-available">เปิดรับการติดต่อ</span></div><h1 class="listing-title">'+esc(r.name)+'</h1><div class="listing-id">รหัสประกาศ <strong>'+esc(r._id)+'</strong> <button class="ghost" type="button" data-action="copy:'+esc(r._id)+'">คัดลอก</button></div><div class="listing-price"><span>ราคาเสนอขาย (บาท)</span><strong>'+money(p)+'</strong></div><div class="listing-facts">'+[["game","เลเวล",val(r.level)],["crown","แรงก์",val(r.rank)],["globe","เซิร์ฟเวอร์",val(r.server)],["user","เข้าสู่ระบบ",val(r.loginMethod)]].map(([i,k,v])=>'<div>'+ico(i,20)+'<small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join("")+'</div><div class="listing-seller">'+ico("user",27)+'<div><small>ผู้ลงประกาศ</small><strong>'+esc(r.seller||"ยังไม่ระบุ")+'</strong></div></div><div class="listing-cta">'+(outgoing(r)||link(20,"ติดต่อผู้ลงประกาศ"))+link(21,"รายงานประกาศ","ghost")+'</div><div class="polish-note">'+ico("shield",17)+'<span>ตรวจสอบสิทธิ์การโอนและข้อมูลผู้ขายก่อนตกลงซื้อขาย SocialOne ไม่รับชำระเงินแทนผู้ลงประกาศ</span></div>',"listing-summary");
  const details='<div class="listing-detail-panels">'+box(iconTitle("user","ข้อมูลบัญชี")+detailFields(fields),"listing-detail-card")+box(iconTitle("crown","ไอเทมและจุดเด่น")+'<h3>ไอเทมในบัญชี</h3><ul>'+lines(r.inventory)+'</ul><h3>จุดเด่น</h3><ul>'+lines(r.highlights)+'</ul>',"listing-detail-card")+box(iconTitle("shield","การส่งมอบและเงื่อนไข")+'<h3>วิธีส่งมอบ</h3><p>'+esc(val(r.transfer))+'</p><h3>การรับประกัน</h3><p>'+esc(val(r.warranty))+'</p><h3>รายละเอียดเพิ่มเติม</h3><p>'+esc(val(r.description))+'</p>',"listing-detail-card")+'</div>';
  const related=records(83).filter(x=>x._id!==r._id).slice(0,4);
  return page('<div class="listing-detail-v40" data-listing-index="0"><div class="listing-back">'+link(18,"‹ กลับตลาดไอดีเกม","ghost")+'</div><div class="listing-top">'+gallery+summary+'</div>'+details+(related.length?'<section class="section"><div class="sectionhead"><h2>ประกาศอื่นที่น่าสนใจ</h2>'+link(18,"ดูทั้งหมด","ghost")+'</div><div class="listing-related">'+related.map(x=>'<a class="panel listing-related-card" href="#19" data-listing-pick="'+esc(x._id)+'">'+(photo(x)||gameArt(x.game||x.name))+'<div><strong>'+esc(x.name)+'</strong><span>'+money(catalog().sale(x,83))+'</span></div></a>').join("")+'</div></section>':"")+'</div>');
 }
 document.addEventListener("click",e=>{
  const related=e.target.closest(".listing-related-card");if(related){e.preventDefault();selectedListing=related.dataset.listingPick;app.refresh();window.scrollTo({top:0,behavior:"auto"});return}
  const btn=e.target.closest("[data-listing-gallery],[data-listing-step],[data-listing-enlarge]");if(!btn)return;
  const root=btn.closest(".listing-detail-v40");if(!root)return;
  const slides=[...root.querySelectorAll("[data-listing-slide]")],old=Number(root.dataset.listingIndex)||0;
  if(btn.hasAttribute("data-listing-enlarge")){app.info("ภาพประกาศ",'<div class="listing-image-modal">'+slides[old].innerHTML+'</div>');return}
  const i=btn.hasAttribute("data-listing-gallery")?Number(btn.dataset.listingGallery):old+Number(btn.dataset.listingStep);
  if(i<0||i>=slides.length)return;root.dataset.listingIndex=i;
  slides.forEach((s,j)=>s.hidden=j!==i);root.querySelectorAll("[data-listing-gallery]").forEach((b,j)=>{b.classList.toggle("active",j===i);b.setAttribute("aria-pressed",String(j===i))});
  root.querySelector("[data-listing-count]").textContent=(i+1)+" / "+slides.length;
  root.querySelector('[data-listing-step="-1"]').disabled=i===0;root.querySelector('[data-listing-step="1"]').disabled=i===slides.length-1;
 });
 const stateInfo={
  10:["order","กำลังตรวจสอบรายการ","รายการของคุณอยู่ในคิวประมวลผล (จำลอง)","pending",51,"ติดตามคำสั่งซื้อ"],
  11:["check","เติมเกมสำเร็จ","บันทึกสถานะสำเร็จในระบบจำลอง","success",50,"ดูประวัติคำสั่งซื้อ"],
  12:["help","ไม่สามารถดำเนินการรายการ","ตรวจสอบข้อมูลหรือติดต่อเจ้าหน้าที่","error",64,"แจ้งปัญหา"],
  35:["login","เซสชันหมดอายุ","เข้าสู่ระบบใหม่เพื่อดำเนินการต่อ","pending",29,"เข้าสู่ระบบใหม่"],
  103:["grid","ยังไม่มีข้อมูล","รายการที่คุณต้องการยังไม่พร้อมแสดง","neutral",1,"กลับหน้าแรก"],
  104:["help","เกิดข้อผิดพลาด","ลองกลับไปหน้าแรกหรือติดต่อทีมช่วยเหลือ","error",1,"กลับหน้าแรก"],
  105:["globe","ไม่มีอินเทอร์เน็ต","ตรวจสอบการเชื่อมต่อก่อนลองอีกครั้ง","neutral",1,"กลับหน้าแรก"],
  106:["shield","ไม่มีสิทธิ์เข้าถึง","ตรวจสอบบัญชีและสิทธิ์ของคุณ","error",29,"เข้าสู่ระบบ"]
 };
 function statePage(s){
  const [icon,title,desc,tone,target,cta]=stateInfo[s.id];
  return page(`<section class="panel polish-status ${tone}"><span class="polish-state-symbol">${ico(icon,42)}</span><h2>${esc(title)}</h2><p>${esc(desc)}</p><div class="polish-state-actions">${s.id===105?'<button type="button" id="retry-offline" class="primary">ลองอีกครั้ง</button>'+link(1,"กลับหน้าแรก","ghost"):link(target,cta)}${s.id===10?link(11,"จำลองสำเร็จ","ghost")+link(12,"จำลองล้มเหลว","ghost"):s.id===11?link(6,"เติมเกมอีกครั้ง","ghost"):s.id===12?link(7,"กลับไปแก้ไข","ghost"):s.id===104?link(61,"ศูนย์ช่วยเหลือ","ghost"):""}</div>${s.id===105?'<p id="offline-feedback" role="status" aria-live="polite" hidden></p>':""}${s.id<=12?'<small>ข้อมูลทดสอบ · ไม่มีการเรียกผู้ให้บริการจริง</small>':""}</section>`);
 }
 function wallet(){
  const links=[[52,"ประวัติธุรกรรม","order"],[53,"ประวัติการคืนเครดิต","wallet"],[50,"ประวัติคำสั่งซื้อ","cart"]];
  return page(`<div class="wallet-overview"><div class="wallet-balance-card"><div class="wallet-card-top"><span>${ico("wallet",24)} Test Wallet</span><span class="wallet-demo">ทดลอง</span></div><span>เครดิตคงเหลือ</span><strong>${money(state.balance)}</strong><div><a href="#46" class="wallet-cta">${ico("wallet",20)} เติมเครดิตทดสอบ</a></div><small>เครดิตจำลอง · ไม่ใช่เงินจริง</small></div><div class="wallet-shortcuts">${links.map(([id,t,icon])=>`<a class="panel wallet-shortcut" href="#${id}"><span class="wallet-shortcut-icon">${ico(icon,23)}</span><strong>${t}</strong></a>`).join("")}</div></div>`);
 }
 function deposit(s){
  const f=form(s).replace('<form ',iconTitle("wallet","จำนวนเครดิตที่ต้องการเติม")+'<div class="polish-form-body"><form ').replace('</form>','</form></div>');
  return page(layout(f,box(iconTitle("wallet","เครดิตปัจจุบัน")+`<div class="deposit-balance">${price(state.balance)}<p>Test Wallet</p></div><div class="checkout-qr-box"><div class="checkout-qr-label"><strong>QR PAYMENT</strong><span>DEMO</span></div><div class="checkout-code"><img src="assets/topup-demo-qr.png" alt="QR Code ทดสอบ ไม่รับเงินจริง" width="180" height="180"></div><p>QR จำลองเท่านั้น</p></div><div class="polish-note">${ico("shield",17)}<span>ระบบจะเพิ่มเครดิตจำลองเมื่อยืนยันฟอร์ม ไม่ต้องโอนเงินจริง</span></div>`)));
 }
 function history(){
  const orders=D.data.orders;
  if(!orders.length)return page(box(`<div class="order-empty">${ico("order",44)}<h2>ยังไม่มีคำสั่งซื้อ</h2><p>รายการที่สั่งซื้อจะแสดงที่นี่หลังชำระเงิน</p>${link(6,"เลือกเกม")}</div>`));
  return page(`<div class="polish-toolbar order-history-tools"><div class="catalog-input">${ico("search",19)}<input id="history-query" class="localfilter" aria-label="ค้นหาคำสั่งซื้อ" placeholder="ค้นหาเลขคำสั่งซื้อหรือเกม"></div><select id="history-status" aria-label="กรองสถานะ"><option value="">ทุกสถานะ</option>${[...new Set(orders.map(o=>o.stage))].map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select><span id="history-count" class="muted" aria-live="polite">${orders.length} คำสั่งซื้อ</span></div><section class="history-table-panel panel"><table class="history-table" aria-label="ประวัติคำสั่งซื้อ"><thead><tr><th>เลขคำสั่งซื้อ / วันที่</th><th>รายการ</th><th>แพ็กเกจ</th><th class="history-amount">ยอดชำระ</th><th>สถานะ</th><th>รายละเอียด</th></tr></thead><tbody>${orders.map(o=>`<tr class="history-row filteritem" data-history-status="${esc(o.stage)}" data-name="${esc(o.id+" "+o.items.map(x=>x.game+" "+x.package).join(" ")+" "+o.stage)}"><td class="history-id"><strong>${esc(o.id)}</strong><small>${esc(o.date||"—")}</small></td><td class="history-product"><div class="history-product-inner"><span class="history-game-icon">${ico(o.items[0]?.kind==="membership"?"crown":"game",20)}</span><strong>${esc(o.items[0]?.game||"คำสั่งซื้อ")}${o.items.length>1?`<small>+ ${o.items.length-1} รายการ</small>`:""}</strong></div></td><td class="history-package" data-label="แพ็กเกจ">${esc(o.items[0]?.package||"—")}</td><td class="history-amount" data-label="ยอดชำระ">${price(o.paid)}</td><td class="history-state" data-label="สถานะ">${status(o.stage,o.stage==="สำเร็จ"||o.stage==="คืนเครดิตแล้ว"?0:o.stage==="ไม่สำเร็จ"?2:1)}</td><td class="history-detail">${link(51,"ดูรายละเอียด","ghost",`data-order-pick="${esc(o.id)}"`)}</td></tr>`).join("")}</tbody></table><div id="history-empty" class="history-empty" hidden>ไม่พบคำสั่งซื้อที่ตรงกับการค้นหา</div></section>`);
 }
 function filterHistory(){
  if(state.id!==50)return;const query=$("#history-query")?.value.trim().toLocaleLowerCase()||"",stage=$("#history-status")?.value||"";
  let count=0;document.querySelectorAll(".history-row").forEach(row=>{const match=row.dataset.name.toLocaleLowerCase().includes(query)&&(!stage||row.dataset.historyStatus===stage);row.classList.toggle("hidden",!match);if(match)count++});
  if($("#history-count"))$("#history-count").textContent=count+" คำสั่งซื้อ";if($("#history-empty"))$("#history-empty").hidden=count!==0;
 }
 document.addEventListener("input",e=>{if(e.target.id==="history-query")filterHistory()});
 document.addEventListener("change",e=>{if(e.target.id==="history-status")filterHistory()});
 const faqAnswers=["เลือกเกมในตลาดเติมเกม กรอก UID เลือกแพ็กเกจ แล้วตรวจสอบและจำลองชำระเงิน","เปิดหน้าโปรไฟล์ในเกม คัดลอก UID แล้วตรวจสอบก่อนยืนยันรายการ","เปิดเมนูคำสั่งซื้อ แล้วเลือกรายการที่ต้องการดูรายละเอียดและติดตาม","รายการเติมเกมผ่าน OpenID ไม่รองรับการขอคืนเครดิตหลังสั่งซื้อ ติดต่อศูนย์ช่วยเหลือหากพบปัญหา","ไปที่ศูนย์ช่วยเหลือและเลือกสร้างคำร้อง เพื่อบันทึกปัญหาในระบบจำลอง"];
 function helpPage(){return page(`<div class="polish-help-hero"><div><h2>วันนี้ให้เราช่วยอะไรคุณ?</h2><div class="catalog-input">${ico("search",22)}<input aria-label="ค้นหาวิธีแก้ไขปัญหา" placeholder="ค้นหาวิธีแก้ไขปัญหา"></div></div><span aria-hidden="true">${ico("help",68)}</span></div><div class="polish-help-grid">${[[8,"วิธีค้นหา UID","game"],[62,"คำถามที่พบบ่อย","help"],[50,"ตรวจสอบคำสั่งซื้อ","order"],[45,"กระเป๋าเงิน","wallet"],[64,"สร้างคำร้อง","news"],[63,"คำร้องของฉัน","user"]].map(([id,t,icon])=>`<a href="#${id}" class="panel marketcard help-tile"><span>${ico(icon,27)}</span><strong>${t}</strong></a>`).join("")}</div>`)}
 function faq(){return page(`<div class="polish-reading">${["เติมเกมอย่างไร","ตรวจสอบ UID อย่างไร","ตรวจสอบคำสั่งซื้อได้ที่ไหน","ขอคืนเครดิตอย่างไร","ติดต่อเจ้าหน้าที่อย่างไร"].map((q,i)=>`<details class="panel polish-faq"><summary>${ico("help",19)}<strong>${q}</strong><span class="polish-chevron">⌄</span></summary><p>${faqAnswers[i]}</p></details>`).join("")}<div class="polish-faq-footer">${link(64,"สร้างคำร้อง","primary")} ${link(61,"กลับศูนย์ช่วยเหลือ","ghost")}</div></div>`)}
 const articleText={
  8:["เปิดเกมและไปที่หน้าโปรไฟล์ของบัญชีที่ต้องการเติม","คัดลอกหมายเลข UID ที่แสดงในโปรไฟล์ บางเกมอาจเรียก Player ID หรือ User ID","กลับมาที่ SocialOne วาง UID และตรวจสอบให้ตรงกับบัญชีเกมก่อนจำลองชำระเงิน"],
  55:["ตัวอย่างหน้าแสดงข่าวอัปเดตเกม","พื้นที่สำหรับรายละเอียดข่าวและข้อมูลจากผู้เผยแพร่","ค้นหาข่าวอื่น ๆ ได้จากหน้ารวมข่าวสารเกม"],
  66:["SocialOne เป็นต้นแบบศูนย์รวมเกมและบริการดิจิทัล","เติมเกม บริการโซเชียล ตลาดประกาศไอดีเกม อุปกรณ์เกมมิ่ง และสมาชิกดิจิทัล","ต้นแบบนี้ให้ทดลองใช้งานและจัดการข้อมูลโดยไม่มีการซื้อขายเงินจริง"],
  68:["ใช้งานข้อมูลตัวอย่างเท่านั้น ไม่ต้องกรอกข้อมูลบัญชีจริงเพื่อทดลอง","เว็บไซต์นี้ไม่ส่งคำสั่งซื้อไปยัง Provider และไม่มีการรับเงินจริง","รายละเอียดข้อกำหนดจริงต้องได้รับการตรวจสอบก่อนเปิดให้บริการ"],
  69:["ต้นแบบบันทึกการตั้งค่าและรายการจำลองไว้ในเบราว์เซอร์","ข้อมูลใช้สำหรับทดสอบขั้นตอนการใช้งาน UI","ผู้ใช้สามารถล้างข้อมูลเว็บไซต์ของเบราว์เซอร์ได้"],
  70:["รายการเติมเกมผ่าน OpenID ไม่รองรับการคืนเงินหรือคืนเครดิต","รายการสมาชิกดิจิทัลที่มีสิทธิ์คืนเครดิตสามารถตรวจสอบในรายละเอียดคำสั่งซื้อ","ติดต่อศูนย์ช่วยเหลือเมื่อคำสั่งซื้อมีปัญหา"],
  71:["อุปกรณ์เกมมิ่งเป็นตัวอย่างข้อเสนอจากพันธมิตร ส่วนสมาชิกดิจิทัลสั่งซื้อในระบบจำลอง SocialOne","ระบบจริงจะส่งต่อลูกค้าไปยังเว็บไซต์ร้านค้าพันธมิตรเมื่อกำหนดลิงก์แล้ว","ราคาและรายละเอียดปัจจุบันเป็นข้อมูลจำลอง ไม่ใช่ข้อเสนอจริง"]
 };
 function reading(s){
  const text=articleText[s.id]||[];
  return page(`<article class="panel polish-reading article-reading"><div class="reading-head"><span class="polish-square-icon">${ico(s.id===8?"game":s.id===55?"news":"shield",28)}</span><div><small>${s.id===8?"คู่มือใช้งาน":s.id===55?"ตัวอย่างบทความ":"เอกสารต้นแบบ"}</small><strong>${esc(s.title)}</strong></div></div><div class="reading-body">${s.items.map((name,i)=>`<section><h2>${esc(name)}</h2><p>${esc(text[i]||"ข้อมูลตัวอย่างสำหรับทดสอบการแสดงผล")}</p></section>`).join("")}</div><div class="polish-reading-actions">${link(s.next||1,s.id===8?"กลับไปเติมเกม":s.id===55?"กลับข่าวสาร":"กลับหน้าที่เกี่ยวข้อง","ghost")}</div></article>`);
 }
 render=function(s){
  if(s.id===26)return membership();
  if([24,28].includes(s.id))return comparison(s.id);
  if([23,27].includes(s.id))return productDetail(s);
  if(s.id===19)return listingDetail();
  if(stateInfo[s.id])return statePage(s);
  if(s.id===45)return wallet();
  if(s.id===46)return deposit(s);
  if(s.id===50)return history();
  if(s.id===61)return helpPage();
  if(s.id===62)return faq();
  if(s.type==="article")return reading(s);
  const result=base(s);
  // Keep each existing form, data grid, and action intact; improve their shared frame.
  return s.type==="form"?page(result):result;
 };
 show=function(id){previousShow(id);const s=screens[state.id-1];if(s)document.body.dataset.pageType=s.type};
 app.refresh();
})();

;
/* Search results share the published marketplace catalog, not the route registry. */
(() => {
 const previousRender=render, previousShow=show;
 const kinds={all:"ทั้งหมด",game:"เติมเกม",social:"บริการโซเชียล",listing:"ตลาดไอดีเกม",gear:"อุปกรณ์เกมมิ่ง",member:"สมาชิกดิจิทัล",mobile:"เติมเงินมือถือ",prepaid:"บัตรเติมเงิน",content:"ข่าวสารและกิจกรรม",help:"ช่วยเหลือ",admin:"จัดการระบบ"};
 const normal=s=>String(s??"").normalize("NFKC").toLocaleLowerCase().trim().replace(/\s+/g," ");
 const matches=(r,q)=>normal(q).split(" ").every(word=>normal(r.name+" "+(r.keywords||"")).includes(word));
 const score=(r,q)=>normal(r.name)===normal(q)?0:normal(r.name).startsWith(normal(q))?1:r.kind==="game"?2:3;
 const adminMode=()=>Boolean(window.SocialOneAdminPreview?.active);
 const safeRoutes=[3,5,6,8,13,18,22,26,54,61,62,66,67,68,69,70,71];
 let category="all", maxPrice="", lastQuery=null, lastAdmin=false, lastRoute=1;
 function index(){
  if(adminMode())return screens.filter(s=>(s.id>=72&&s.id<=102||s.id===109||s.id===110)).map(s=>({kind:"admin",name:s.title,keywords:s.en,route:s.id,detail:s.en,icon:"gear"}));
  const c=window.SocialOneCatalog;
  const rows=id=>c?.live(id)||[];
  const price=(r,id)=>c.sale(r,id);
  const result=catalogGames.map((g,i)=>({kind:"game",name:g[0],keywords:g[1]+" "+g[2],game:g,i,price:g[3]}));
  rows(83).forEach(r=>result.push({kind:"listing",name:r.name,keywords:r.game+" "+r.rank,detail:r.rank,route:19,attrs:'data-listing-pick="'+esc(r._id)+'"',price:price(r,83),icon:"game"}));
  rows(84).forEach((r,i)=>result.push({kind:"gear",name:r.name,keywords:r.category,detail:r.category,route:23,attrs:'data-gear-pick="'+i+'"',price:price(r,84),icon:"gear"}));
  rows(85).forEach(r=>result.push({kind:"member",name:r.name,keywords:r.platform+" "+r.period,detail:r.period,route:27,attrs:'data-search-member="'+esc(r.platform)+'" data-search-plan="'+rows(85).filter(x=>x.platform===r.platform).indexOf(r)+'"',price:price(r,85),icon:"crown"}));
  (window.SocialOneSocialSearch?.platforms()||[]).forEach(name=>result.push({kind:"social",name,keywords:"บริการโซเชียล",route:14,detail:"เลือกบริการ",icon:"social",attrs:'data-search-social="'+esc(name)+'"'}));
  rows(81).forEach(r=>result.push({kind:"social",name:r.name,keywords:r.category,route:14,detail:"บริการโซเชียล",icon:"social",attrs:'data-search-social-service="'+esc(r.name)+'"'}));
  [[92,3],[94,54]].forEach(([id,route])=>rows(id).filter(r=>id!==92||r.type!=="คูปอง"&&!r.code).forEach(r=>result.push({kind:"content",name:r.name,keywords:(r.category||"")+" "+(r.market||"")+" "+(r.subject||"")+" "+(r.code||""),route:id===92?4:route,attrs:id===92?'data-event-id="'+esc(r._id)+'"':"",detail:id===92?"กิจกรรม · "+(r.market||"ทั่วไป"):"ข่าวสาร",icon:"news"})));
  [[109,107,"mobile","phone"],[110,108,"prepaid","card"]].forEach(([id,route,kind,icon])=>rows(id).forEach(r=>result.push({kind,name:r.service+" · "+r.name,keywords:r.description,detail:r.service,route,attrs:'data-utility-pick="'+esc(r._id)+'"',price:price(r,id),icon})));
  safeRoutes.forEach(id=>{const s=screens[id-1];if(s)result.push({kind:id===3||id===54?"content":id===6?"game":id===13?"social":id===18?"listing":id===22?"gear":id===26?"member":"help",name:s.title,keywords:s.en,route:id,detail:"หน้าบริการ",icon:"search"})});
  return result;
 }
 const card=r=>r.game?gCard(r.game,r.i):'<article class="search-link-card"><a href="#'+r.route+'" '+(r.attrs||"")+'><span class="search-link-icon">'+ico(r.icon,24)+'</span><div><span class="search-kind">'+esc(kinds[r.kind])+'</span><h3>'+esc(r.name)+'</h3><p>'+esc(r.detail||"")+(r.price==null?"":" · "+money(r.price))+'</p></div><span class="search-arrow" aria-hidden="true">›</span></a></article>';
 function results(){
  const q=String(state.search||"").trim();
  const found=q?index().filter(r=>matches(r,q)&&(category==="all"||r.kind===category)&&(!maxPrice||r.price!=null&&Number(r.price)<=Number(maxPrice))).sort((a,b)=>score(a,q)-score(b,q)):[];
  if(!q)return '<div class="search-empty"><h2>ค้นหา'+(adminMode()?"หน้าจอจัดการ":"เกมและบริการ")+'</h2><p>กรอกชื่อที่ต้องการค้นหา</p></div>';
  if(!found.length)return '<div class="search-empty"><h2>ไม่พบผลการค้นหา</h2><p>ลองใช้ชื่ออื่นหรือเลือกประเภททั้งหมด</p></div>';
  return '<div class="search-results-grid">'+found.map(r=>'<div data-search-result data-search-kind="'+r.kind+'">'+card(r)+'</div>').join("")+'</div>';
 }
 function searchPage(){
  const q=String(state.search||"").trim(),mode=adminMode();
  if(q!==lastQuery||mode!==lastAdmin){category="all";maxPrice="";lastQuery=q;lastAdmin=mode}
  const opts=Object.entries(kinds).filter(([k])=>mode?["all","admin"].includes(k):k!=="admin");
  return '<section class="panel search-ux"><form id="market-search-form" class="search-ux-form" role="search"><div class="catalog-input">'+ico("search",20)+'<input name="q" aria-label="คำค้นหา" value="'+esc(q)+'" placeholder="ค้นหาเกมหรือบริการ" autocomplete="off"></div><button type="submit" class="primary">ค้นหา</button></form><div class="search-ux-tools"><label>ประเภทผลลัพธ์ <select id="search-category">'+opts.map(([k,v])=>'<option value="'+k+'" '+(category===k?"selected":"")+'>'+v+'</option>').join("")+'</select></label>'+(mode?"":'<label>ราคาไม่เกิน <input id="search-price" type="number" min="0" step="0.01" value="'+esc(maxPrice)+'" placeholder="ไม่จำกัด" aria-label="ราคาสูงสุด (บาท)"></label>')+'<p id="search-result-count" role="status" aria-live="polite"></p></div><div id="search-results">'+results()+'</div></section>';
 }
 function updateCount(){
  const target=$("#search-result-count");if(target)target.textContent=state.search.trim()?$("#search-results").querySelectorAll("[data-search-result]").length+" ผลลัพธ์ · “"+state.search.trim()+"”":"";
 }
 render=function(s){return s.id===2?searchPage():previousRender(s)};
 show=function(id){if(Number(id)===105&&state.id!==105)lastRoute=state.id;previousShow(id);updateCount()};
 document.addEventListener("submit",e=>{if(e.target.id==="market-search-form"){e.preventDefault();e.stopImmediatePropagation();state.search=String(new FormData(e.target).get("q")||"").trim();category="all";maxPrice="";window.SocialOneMock.navigate(2)}},true);
 document.addEventListener("change",e=>{if(e.target.id==="search-category"||e.target.id==="search-price"){if(e.target.id==="search-category")category=e.target.value;else maxPrice=e.target.value;$("#search-results").innerHTML=results();updateCount()}});
 document.addEventListener("click",e=>{
  const soc=e.target.closest("[data-search-social],[data-search-social-service]");if(soc)window.SocialOneSocialSearch?.select(soc.dataset.searchSocial,soc.dataset.searchSocialService);
  const m=e.target.closest("[data-search-member]");if(m){selectedPlatform=m.dataset.searchMember;selectedPlan=Number(m.dataset.searchPlan)||0}
  if(e.target.closest("#retry-offline")){e.preventDefault();const target=retryRoute(navigator.onLine,lastRoute);if(target===105){$("#offline-feedback").textContent="ยังไม่พบการเชื่อมต่ออินเทอร์เน็ต กรุณาลองอีกครั้ง";$("#offline-feedback").hidden=false}else window.SocialOneMock.navigate(target)}
 },true);
 function retryRoute(online,route){return !online?105:route>=1&&route<=screens.length&&route!==105?route:1}
 window.SocialOneSearch={index,matches,retryRoute};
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
 function reset(id,inline=false){app.closeDialog();window.SocialOneTicketAdminQA?.reset();window.SocialOneActivityAdminQA?.reset();window.SocialOneActivityQA?.reset();window.SocialOneAdminPreview?.set(inline||id>=72&&id<=102||id===109||id===110);D.restore(baseline);Object.assign(state,structuredClone(stateBase));selectedPlatform="HBO Max";selectedPlan=0;selectedGear=0;selectedListing="RoV";selectedService="ทั้งหมด";app.navigate(id);$("#toast").classList.remove("show");$("#toast").textContent=""}
 const label=e=>(e.getAttribute("aria-label")||e.textContent?.trim()||e.placeholder||e.name||e.tagName).replace(/\s+/g," ").slice(0,85);
 const list=(selector)=>Array.from(document.querySelectorAll(selector));
 const effects=()=>JSON.stringify({route:state.id,cart:state.cart,balance:state.balance,theme:state.theme,game:state.game,price:state.price,fav:state.favorites,record:D.snapshot(),selected:[selectedPlatform,selectedPlan,selectedGear,selectedListing,gamePageNum],dialog:!!document.querySelector("dialog[open]"),focus:document.activeElement?.id,menu:$("#sidebar").classList.contains("open"),toast:$("#toast").textContent,main:$("#main").innerHTML.replace(/ style="[^"]*"/g,""),active:[...document.querySelectorAll(".active,.selected,[open],.hidden,[aria-expanded=true]")].map(x=>x.className+":"+label(x)).join("|")});
 const errors=[];addEventListener("error",e=>errors.push(e.message));addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));
 const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
 function sample(el){if(el.type==="checkbox"||el.type==="radio"){el.click();return}if(el.tagName==="SELECT"){el.selectedIndex=el.options.length>1?1:0;el.dispatchEvent(new Event("change",{bubbles:true}));return}if(el.type==="file")return;if(el.type==="range")el.value=String((Number(el.max)||100)/3);else if(el.type==="url"||["asset","background","ctaLink","gallery"].includes(el.dataset.label))el.value="https://example.invalid/qa";else if(el.type==="date")el.value=new Date(Date.now()+86400000*30).toISOString().slice(0,10);else if(el.type==="email")el.value="qa@example.invalid";else if(el.type==="number")el.value=el.dataset.label==="days"?"7":"125";else if(el.type==="password")el.value="DemoPass123!";else if(/uid|รหัส 6 หลัก|รหัสยืนยัน/i.test(el.id+" "+el.dataset.label))el.value="123456";else if(el.id==="so-order-link")el.value="https://www.tiktok.com/@socialone_demo/video/123456789";else if(el.id==="mock-coupon")el.value="SO-DEMO";else el.value=el.matches(".localfilter,#membersearch")?"Ro":"QA Mock";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))}
 function sampleForm(f){if(f.querySelector(".event-editor")){const setValue=(key,value)=>{const el=f.querySelector('[data-label="'+key+'"]');el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))};setValue("name","QA Activity");setValue("market","เติมเกม");setValue("subject",window.SocialOneCatalog.rows(79)[0].name);setValue("type","กิจกรรม");setValue("status","เผยแพร่");setValue("description","QA Activity details");return}[...f.querySelectorAll("input,textarea,select")].filter(el=>f.id!=="so-order"||["so-order-link","so-qty"].includes(el.id)).forEach(sample)}
 function controls(scope){return list(scope+" button,"+scope+" a[href^='#'],"+scope+" summary,"+scope+" input,"+scope+" select,"+scope+" textarea").filter(x=>!x.disabled&&x.type!=="hidden"&&x.type!=="file")}
 async function runScreen(id,includeShell=false,inline=false,fast=false){
  const issues=[],stats={buttons:0,links:0,forms:0,inputs:0,other:0,disabled:0,motion:0},startErr=errors.length;
  reset(id,inline);
  const scope=includeShell?"#header, #market-navigation, #sidebar, #bottom, #site-footer":"#main";
  // Query each root separately so selectors stay properly scoped.
  const all=()=>scope.split(",").flatMap(q=>controls(q.trim()));
  const entries=all().map((e,i)=>({i,name:label(e),tag:e.tagName,type:e.type,action:e.dataset.action||"",href:e.getAttribute("href")||""}));
  stats.disabled=list("#main button:disabled,#main input[type=file]").length;
  for(const entry of entries){
   const {i,name,tag,type,href,action}=entry;
   try{
    reset(id,inline);const el=all()[i];if(!el)throw Error("ไม่พบ control หลังคืนค่า");
    if(el.closest("details:not([open])")&&tag!=="SUMMARY")el.closest("details").open=true;
    if(el.closest(".market-filters")&&!el.matches("[data-filter-toggle]"))el.closest(".market-filters").classList.add("expanded");
    if(tag==="A"){stats.links++;const target=Number(href.slice(1));if(!screens[target-1])throw Error("Route ไม่ถูกต้อง");el.click();if(state.id!==target && !(id===10&&(target===11||target===12)))throw Error("Route ไม่เปลี่ยนเป็น "+target);continue}
    if(["INPUT","SELECT","TEXTAREA"].includes(tag)){stats.inputs++;sample(el);if(el.type==="checkbox"||el.type==="radio"||el.type==="range"||el.tagName==="SELECT"||el.value){}else throw Error("ค่าควบคุมไม่เปลี่ยน");continue}
    if(tag==="BUTTON"||tag==="SUMMARY"){
      stats[tag==="BUTTON"?"buttons":"other"]++;
      if(tag==="BUTTON"&&type==="submit"&&el.form){stats.forms++;sampleForm(el.form)}
      if(["member-buy","member-cart"].includes(action)&&$("#member-recipient"))sample($("#member-recipient"));
      if(el.matches("[data-listing-gallery],[data-listing-step]")){const root=el.closest(".listing-detail-v40"),before=Number(root.dataset.listingIndex),target=el.hasAttribute("data-listing-gallery")?Number(el.dataset.listingGallery):before+Number(el.dataset.listingStep);el.click();if(Number(root.dataset.listingIndex)!==target||root.querySelector("[data-listing-slide]:not([hidden])")?.dataset.listingSlide!==String(target))throw Error("ภาพประกาศไม่เปลี่ยนตามที่เลือก");continue}
      if(el.matches("[data-home-activity-scroll]")){const rail=el.closest(".home-activities").querySelector(".home-activity-rail"),left=rail.scrollLeft;rail.style.scrollBehavior="auto";el.click();if(Math.abs(rail.scrollLeft-left)<1)throw Error("Carousel ไม่เลื่อน");continue}
      const before=effects(),wasOpen=tag==="SUMMARY"?el.parentElement.open:null;el.click();
      if(tag==="SUMMARY") {if(el.parentElement.open===wasOpen)throw Error("ไม่สามารถสลับเปิด/ปิดเมนู");continue}
      if(["reset-filters","event-clear"].includes(action)||el.matches("[data-activity-filter],[data-type-filter],[data-page],[data-filter],[data-plan],[data-member],[data-package]")&&el.matches(".active")||el.matches("[data-listing-filter].selected"))continue;
      if(effects()===before && !el.matches("[data-shell-search]"))throw Error("ไม่พบการเปลี่ยนแปลงสถานะ");
      const win=document.querySelector("dialog[open]");
      if(win){
        const form=win.querySelector("form"),confirm=win.querySelector("[data-mock-confirm]");
        if(form){const oldData=JSON.stringify(D.snapshot());sampleForm(form);form.querySelector("button[type=submit]").click();stats.buttons++;stats.forms++;if(JSON.stringify(D.snapshot())===oldData&&!win.open)throw Error("บันทึกแล้วแต่ไม่พบการเปลี่ยนแปลงข้อมูล");if(win.open)throw Error("แบบฟอร์ม Modal ยังไม่ปิด")}
        else if(confirm){confirm.click();stats.buttons++;if(win.open)throw Error("ยืนยันแล้ว Modal ไม่ปิด")}
        else{win.querySelector("[data-mock-close]").click();stats.buttons++;if(win.open)throw Error("ปิด Modal ไม่สำเร็จ")}
      }
      if(el.matches("[data-shell-search]")&&!$("#global-search").classList.contains("search-open"))throw Error("ไม่เปิดช่องค้นหา");
    }
   }catch(e){issues.push({name,problem:e.message})}
  }
  reset(id,inline);if(!fast)await nextFrame();
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.querySelector("#main")?.getAnimations().length>0||getComputedStyle(document.querySelector("#main")).transitionDuration!=="0s"||!!document.querySelector("#back-to-top");
  stats.motion=motion?1:0;if(!motion)issues.push({name:"Motion",problem:"ไม่พบ motion controller"});
  errors.slice(startErr).forEach(e=>issues.push({name:"JavaScript",problem:e}));
  return {id,includeShell,stats,issues};
 }
 function ticketScenarios(){
  const tests=[],test=(name,fn)=>{try{fn();tests.push({name,ok:true})}catch(e){tests.push({name,ok:false,error:e.message})}};
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  function create(filename){
   reset(64);const f=$('#main form[data-form="64"]');sampleForm(f);
   if(filename){const dt=new DataTransfer();dt.items.add(new File(["QA only"],filename,{type:"text/plain"}));const input=f.querySelector('input[type=file]');input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}))}
   f.querySelector('button[type=submit],button:not([type])').click();
   assert(state.id===65,"ไม่เปิดรายละเอียดคำร้อง");return D.data.tickets[0];
  }
  test("UX-012: แนบไฟล์ → รายละเอียด → เปิดจากประวัติ",()=>{
   const t=create("socialone-qa.txt");
   assert(t["ไฟล์แนบ"]==="socialone-qa.txt","ชื่อไฟล์ไม่บันทึก");
   function verify(){assert($("#main .ticket-file-name")?.textContent==="socialone-qa.txt"&&$("#main .ticket-file-status")?.textContent==="แนบแล้ว","ชื่อไฟล์หรือสถานะไม่แสดง")}
   verify();app.refresh();verify();app.navigate(63);const link=$('[data-action="record:'+t._id+'"]');assert(link,"ไม่พบคำร้องในประวัติ");link.click();assert(state.id===65,"เปิดคำร้องไม่สำเร็จ");verify();
  });
  test("UX-012: ไม่มีไฟล์แนบ → ไม่แสดงสถานะแนบแล้ว",()=>{create("");assert(!$("#main .ticket-file-status")&&$("#main .ticket-attachments")?.textContent.includes("ไม่มีไฟล์แนบ"),"สถานะไฟล์แนบไม่ตรง")});
  test("UX-012: ชื่อไฟล์ยาวและอักขระพิเศษ",()=>{const name="qa<&"+ "longfilename".repeat(12)+".txt";create(name);assert($("#main .ticket-file-name")?.textContent===name,"ชื่อไฟล์ไม่ตรง");assert(document.documentElement.scrollWidth<=innerWidth+1,"ชื่อไฟล์ทำให้หน้าล้น")});
  return tests;
 }
 async function adminTicketScenarios(){
  const tests=[],assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const test=async(name,fn)=>{try{await fn();tests.push({name,ok:true})}catch(e){tests.push({name,ok:false,error:e.message})}};
  const waitFor=async fn=>{for(let i=0;i<30;i++){if(fn())return;await new Promise(r=>setTimeout(r,10))}throw Error("ไม่พบผลของ Action")};
  function create(name="socialone-qa.txt"){
   reset(64);const f=$('#main form[data-form="64"]');sampleForm(f);
   if(name){const dt=new DataTransfer();dt.items.add(new File(["SocialOne QA attachment content"],name,{type:"text/plain"}));f.querySelector('input[type=file]').files=dt.files}
   f.querySelector('button[type=submit],button:not([type])').click();
   assert(state.id===65,"สร้างคำร้องไม่สำเร็จ");return D.data.tickets[0];
  }
  const goAdmin=()=>app.navigate(98);
  function detail(t){const b=$('[data-action="ticket-detail:'+t._id+'"]');assert(b,"ไม่พบปุ่มรายละเอียด");b.click();assert($("dialog[open]"),"ไม่เปิดรายละเอียด")}
  const role=v=>{const select=$("#ticket-role");select.value=v;select.dispatchEvent(new Event("change",{bubbles:true}))};
  await test("Admin #98: แสดงชื่อไฟล์ในตารางและรายละเอียด → เปิดเนื้อหา → ดาวน์โหลด",async()=>{
   const t=create();goAdmin();assert($("#main .admin-attachment-cell")?.textContent==="socialone-qa.txt","ชื่อไฟล์ไม่แสดงในตาราง");detail(t);
   assert($("dialog .ticket-attachments .ticket-file-name")?.textContent==="socialone-qa.txt","ชื่อไฟล์ในรายละเอียดไม่ตรง");
   $('[data-action="ticket-file-open:'+t._id+'"]').click();await waitFor(()=>$(".admin-file-preview pre")?.textContent==="SocialOne QA attachment content");
   $('[data-action="ticket-file-download:'+t._id+'"]').click();await waitFor(()=>$("#toast").textContent.includes("ดาวน์โหลดไฟล์ (QA จำลอง)"));
   assert((await TicketFiles.get(t._id)).size===new Blob(["SocialOne QA attachment content"]).size,"เนื้อหาไฟล์ไม่ตรง");
   assert(document.documentElement.scrollWidth<=innerWidth+1,"หน้าเว็บล้น");
  });
  await test("Admin #98: สิทธิ์ Support / Admin และปฏิเสธลูกค้า",async()=>{
   const t=create();goAdmin();role("customer");assert(!$("#main .admin-attachment-cell")&&!$("#main [data-action^=ticket-detail]")&&$("#main").textContent.includes("ไม่มีสิทธิ์เข้าถึง"),"ลูกค้าเห็นข้อมูลเจ้าหน้าที่");
   app.registry.get("ticket-detail")(document.body,t._id);assert(!$("dialog[open]")&&$("#toast").textContent.includes("ไม่มีสิทธิ์"),"ข้ามสิทธิ์ได้");
   role("admin");detail(t);assert($("dialog .ticket-attachments .ticket-file-name")?.textContent==="socialone-qa.txt","Admin ไม่เห็นไฟล์");app.closeDialog();role("support");detail(t);assert($("dialog .ticket-attachments .ticket-file-name")?.textContent==="socialone-qa.txt","Support ไม่เห็นไฟล์")
  });
  await test("Admin #98: คำร้องไม่มีไฟล์ และไฟล์รุ่นเดิมมีแต่ชื่อ",async()=>{
   const t=create("");goAdmin();detail(t);assert($("dialog .ticket-attachments").textContent.includes("ไม่มีไฟล์แนบ")&&!$("dialog [data-action^=ticket-file]"),"สถานะไม่มีไฟล์ผิด");app.closeDialog();
   t["ไฟล์แนบ"]="legacy.txt";D.save();app.refresh();detail(t);assert($("dialog .ticket-attachments .ticket-file-name")?.textContent==="legacy.txt"&&$("dialog .ticket-attachments").textContent.includes("มีเฉพาะชื่อไฟล์")&&!$("dialog [data-action^=ticket-file]"),"แสดงไฟล์เดิมผิด");
  });
  app.closeDialog();reset(98);return tests;
 }
 async function scenarios(){
  const tests=[], run=(name,fn)=>{try{fn();tests.push({name,ok:true})}catch(e){tests.push({name,ok:false,error:e.message})}};
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const click=q=>{let e=document.querySelector(q);assert(e,"ไม่พบ "+q);e.click()};
  const submit=()=>{let f=document.querySelector("#main form");assert(f,"ไม่พบฟอร์ม");sampleForm(f);(f.querySelector("button[type=submit]")||f.querySelector("button")).click()};
  run("Top-up: UID → แพ็กเกจ → QR → สำเร็จในหน้าเดียว",()=>{reset(7);const uid=$("#uid");uid.value="123456789";uid.dispatchEvent(new Event("input",{bubbles:true}));click("[data-package='200 เครดิต']");click('#main a[href="#9"]');assert($("#checkout-uid")?.value==="123456789","UID ไม่ถูกส่งต่อ");assert($(".checkout-code img"),"ไม่พบ QR จำลอง");const before=D.data.orders.length,balance=state.balance;click('[data-action="topup-confirm"]');assert(state.id===9&&D.currentOrder().stage==="สำเร็จ"&&D.data.orders.length===before+1,"ไม่สร้างคำสั่งซื้อในหน้าเดียว");assert(D.currentOrder().items[0].uid==="123456789"&&D.currentOrder().paid===99&&state.balance===balance,"ข้อมูลคำสั่งซื้อหรือเครดิตไม่ถูกต้อง");assert($(".checkout-result")&&!$("[data-action=topup-confirm]"),"ไม่แสดงผลสำเร็จหรือยังสั่งซ้ำได้");app.refresh();assert(D.data.orders.length===before+1,"เกิดรายการซ้ำ")});
  run("Top-up: UID ว่าง → ตรวจสอบ → Test Wallet",()=>{reset(9);const uid=$("#checkout-uid");uid.value="";uid.dispatchEvent(new Event("input",{bubbles:true}));const count=D.data.orders.length;click('[data-action="topup-confirm"]');assert(D.data.orders.length===count&&!$("#checkout-error").hidden,"ไม่ตรวจ UID ว่าง");uid.value="98765";uid.dispatchEvent(new Event("input",{bubbles:true}));click('input[name="topup-method"][value="wallet"]');const before=state.balance;click('[data-action="topup-confirm"]');assert(state.id===9&&D.currentOrder().paymentMethod==="Test Wallet"&&state.balance===before-D.currentOrder().paid,"Wallet ไม่หักเครดิตถูกต้อง")});
  run("Commerce: Wallet → เติมเครดิต → ตะกร้า → คูปอง → จ่าย → ไม่คืนเครดิตเกม",()=>{reset(46);submit();assert(state.id===45&&state.balance===625,"เติมเครดิตไม่ตรง");app.navigate(7);click('[data-action="addcart"]');assert(state.cart.length===2,"ตะกร้าไม่เพิ่ม");app.navigate(48);click('#main a[href="#49"]');$("#mock-coupon").value="SO-DEMO";click('[data-action="coupon"]');assert(D.data.coupon==="SO-DEMO","คูปองไม่บันทึก");click('input[name="cart-payment"][value="wallet"]');const before=state.balance;click('[data-action="pay"]');assert(state.id===49&&state.cart.length===0&&state.balance===before-88&&D.currentOrder().paid===88,"การชำระเงินไม่ตรง");click('#main a[href="#51"]');assert($(".order-status-banner.completed"),"ไม่แสดงสถานะสำเร็จ");assert(!$("[data-action=refund]")&&state.balance===before-88&&D.currentOrder().stage==="สำเร็จ","รายการเติมเกมมีทางคืนเครดิตหรือยอดไม่ถูกต้อง")});
  run("V38: ไอคอนลายเส้นทุกแพลตฟอร์มและปลายทาง",()=>{reset(1);const links=list("#main .platform-strip [data-platform-pick]");assert(links.length===8,"ไอคอนหน้าร้านไม่ครบ");const names=links.map(e=>e.dataset.platformPick);for(const name of names){reset(1);const a=list("#main .platform-strip [data-platform-pick]").find(e=>e.dataset.platformPick===name);assert(a?.querySelector(".social-line-mark svg")&&!a.querySelector("svg title"),"ไม่พบภาพลายเส้น "+name);a.click();assert(state.id===14&&$("#so-summary-platform").textContent===(name==="X"?"X / Twitter":name),"เปิดแพลตฟอร์มไม่ตรง "+name);assert(list(".so-platform").every(e=>e.querySelector(".social-line-mark svg")),"ไอคอนในหน้าบริการไม่ครบ");assert(document.documentElement.scrollWidth<=innerWidth+3,"หน้าบริการล้นขอบ")}});
  run("V37: ใบเสร็จเกม → PNG → ประวัติ → ไม่คืนเครดิต",()=>{reset(9);const uid=$("#checkout-uid");uid.value="QA-123456";uid.dispatchEvent(new Event("input",{bubbles:true}));click('[data-action="topup-confirm"]');const order=D.currentOrder();click('#main a[href="#51"]');assert($(".store-receipt")?.textContent.includes(order.id)&&$(".store-receipt").textContent.includes("QA-123456")&&$(".store-receipt").textContent.includes(money(order.paid)),"ใบเสร็จไม่ตรงรายการ");click('[data-action="download-receipt"]');assert(window.SocialOneReceipt.lastPreview?.url.startsWith("data:image/png")&&window.SocialOneReceipt.lastPreview.height>500,"PNG ไม่ถูกสร้าง");assert(!$('[data-action="refund"]'),"พบปุ่มคืนเครดิตเกม");click('.order-history-return a');assert(state.id===50,"กลับประวัติไม่ได้");reset(51);D.currentOrder().stage="กำลังดำเนินการ";app.refresh();assert(!$(".store-receipt"),"ออกใบเสร็จก่อนสำเร็จ")});
  run("V37: ตัวอักษรเครดิตชัดเจน และรางสไลด์ไม่แสดง scrollbar",()=>{reset(7);for(const b of list(".topup-pack-value b"))assert(getComputedStyle(b).color==="rgb(255, 255, 255)","ตัวอักษรเครดิตไม่เป็นสีขาว");reset(1);for(const rail of list(".home-activity-rail"))assert(getComputedStyle(rail).scrollbarWidth==="none"||getComputedStyle(rail,"::-webkit-scrollbar").display==="none","ยังมี scrollbar")});
  run("Commerce: QR → สำเร็จในหน้าเดียว → ประวัติ",()=>{reset(47);const count=D.data.orders.length,balance=state.balance;assert($(".checkout-code img"),"ไม่พบ QR");click('[data-action="pay"]');assert(state.id===47&&D.data.orders.length===count+1&&state.cart.length===0&&state.balance===balance,"QR ไม่ถูกต้อง");const id=D.currentOrder().id;app.refresh();assert($(".checkout-result")&&!$('[data-action="pay"]'),"เกิดจ่ายซ้ำได้");click('#main a[href="#51"]');assert($("#main").textContent.includes(id)&&$("#main").textContent.includes("QR Payment (จำลอง)"),"รายละเอียดไม่ตรง");app.navigate(50);click('#main a[data-order-pick="'+id+'"]');assert(D.currentOrder().id===id&&state.id===51,"เปิดรายละเอียดผิดรายการ")});
  run("Commerce: สมาชิกดิจิทัล → แพ็กเกจ → เปรียบเทียบ",()=>{reset(26);click('[data-member="Netflix"]');click('[data-plan="1"]');assert(selectedPlatform==="Netflix"&&selectedPlan===1&&$(".member-summary").textContent.includes("฿59.00"),"เลือกแพ็กเกจไม่ถูก");click('#main a[href="#28"]');assert(state.id===28&&$(".compare-grid").children.length===4,"เปรียบเทียบไม่ครบ");click('#main [data-plan-link="2"]');assert(state.id===27&&selectedPlan===2&&$("#main").textContent.includes("Netflix รายเดือน"),"เลือกดูแพ็กเกจไม่ตรง")});
  const memberContact=(value="qa@example.com")=>{const field=$("#member-recipient");field.value=value;field.dispatchEvent(new Event("input",{bubbles:true}))};
  run("Commerce: สมาชิกดิจิทัล → ซื้อทันที → QR → Admin",()=>{reset(26);click('[data-member="YouTube"]');click('[data-plan="1"]');memberContact("");click('[data-action="member-buy"]');assert(state.id===26&&!$("#member-buy-error").hidden,"ยอมรับบัญชีว่าง");memberContact();const before=D.data.orders.length,cart=JSON.stringify(state.cart),balance=state.balance;click('[data-action="member-buy"]');assert(state.id===9&&$("#checkout-uid").value==="qa@example.com"&&$(".checkout-code img"),"ไม่ได้เปิดชำระเงิน");click('[data-action="topup-confirm"]');const o=D.currentOrder();assert(o.items[0].kind==="membership"&&o.items[0].productId&&o.items[0].recipient==="qa@example.com"&&o.paid===59&&o.stage==="กำลังดำเนินการ","ข้อมูลคำสั่งซื้อไม่ตรง");assert(D.data.orders.length===before+1&&JSON.stringify(state.cart)===cart&&state.balance===balance,"ยอดหรือตะกร้าเปลี่ยน");app.refresh();assert(!$('[data-action="topup-confirm"]')&&D.data.orders.length===before+1,"เกิดการสั่งซ้ำ");click('#main a[href="#51"]');assert($("#main").textContent.includes("qa@example.com")&&$("#main").textContent.includes("YouTube"),"ติดตามไม่ตรง");app.navigate(50);assert($("#main").textContent.includes(o.id),"ประวัติไม่พบ");window.SocialOneAdminPreview.set(true);app.navigate(73);assert($("#main").textContent.includes(o.id)&&$("#main").textContent.includes("YouTube"),"Admin ไม่พบคำสั่งซื้อ")});
  run("Commerce: สมาชิกดิจิทัล → Wallet → กลับแก้ไข",()=>{reset(26);click('[data-member="Netflix"]');click('[data-plan="2"]');memberContact();click('[data-action="member-buy"]');click('#main a[href="#26"]');assert(state.id===26&&selectedPlatform==="Netflix"&&selectedPlan===2,"กลับแก้ไขผิดแพ็กเกจ");click('[data-action="member-buy"]');click('input[name="topup-method"][value="wallet"]');const before=state.balance;click('[data-action="topup-confirm"]');assert(D.currentOrder().paid===149&&state.balance===before-149,"หัก Wallet ไม่ตรง")});
  run("Commerce: สมาชิกดิจิทัล → ตะกร้ารวม → ชำระเงิน",()=>{reset(26);click('[data-member="Netflix"]');memberContact();const existing=state.cart.length;click('[data-action="member-cart"]');assert(state.cart.length===existing+1&&state.cart.at(-1).kind==="membership","เพิ่มตะกร้าไม่สำเร็จ");app.navigate(48);assert($("#main").textContent.includes("qa@example.com"),"บัญชีไม่ได้แสดงในตะกร้า");click('#main a[href="#49"]');const sum=state.cart.reduce((n,x)=>n+x.price,0);click('[data-action="pay"]');assert(D.currentOrder().items.some(x=>x.kind==="membership")&&D.currentOrder().paid===sum&&state.cart.length===0,"ชำระรายการรวมผิด")});
  run("Commerce: สมาชิกดิจิทัล → ตรวจราคาและปิดขาย",()=>{reset(26);click('[data-member="Netflix"]');memberContact();click('[data-action="member-buy"]');const d=D.data.topupCheckout,r=window.SocialOneCatalog.rows(85).find(x=>x._id===d.productId),n=D.data.orders.length;r.price+=10;click('[data-action="topup-confirm"]');assert(D.data.orders.length===n&&!$("#checkout-error").hidden,"ซื้อด้วยราคาเดิมได้");r.price-=10;r.status="ฉบับร่าง";click('[data-action="topup-confirm"]');assert(D.data.orders.length===n&&!$("#checkout-error").hidden,"ซื้อแพ็กเกจซ่อนได้")});
  run("Commerce: สมาชิกดิจิทัล → ทุกแพลตฟอร์มและแพ็กเกจ",()=>{reset(26);const C=window.SocialOneCatalog;for(const platform of [...new Set(C.live(85).map(r=>r.platform))]){click('[data-member="'+CSS.escape(platform)+'"]');const pack=C.live(85).filter(r=>r.platform===platform);for(let i=0;i<pack.length;i++){click('[data-plan="'+i+'"]');assert($(".member-summary").textContent.includes(money(C.sale(pack[i],85))),"ราคาไม่ตรง "+pack[i].name);memberContact();click('[data-action="member-buy"]');assert(D.data.topupCheckout.productId===pack[i]._id&&D.data.topupCheckout.price===C.sale(pack[i],85),"เลือกแพ็กเกจผิด");click('#main a[href="#26"]')}}});
  run("Commerce: สมาชิกดิจิทัล → สั่งซื้อซ้ำ",()=>{reset(26);click('[data-member="Netflix"]');memberContact();click('[data-action="member-buy"]');click('[data-action="topup-confirm"]');const o=D.currentOrder();click('#main a[href="#51"]');click('[data-action="owner-repeat:'+o.id+'"]');click('dialog button[type="submit"]');assert(state.id===48&&state.cart.at(-1).productId===o.items[0].productId&&state.cart.at(-1).recipient==="qa@example.com","สั่งซื้อซ้ำไม่ถูกต้อง")});
  run("Commerce: สต็อก → บัญชี → ส่งมอบ → ลองใหม่ → วันหมดอายุ",()=>{reset(26);const C=window.SocialOneCatalog,O=window.SocialOneOperations,r=C.live(85).find(x=>x.platform==="Netflix");Object.assign(r,{stockMode:"จำกัดจำนวน",stock:1,duration:30,recipientType:"อีเมล",cost:40});click('[data-member="Netflix"]');memberContact("bad");click('[data-action="member-buy"]');assert(state.id===26,"ยอมรับอีเมลไม่ถูกต้อง");memberContact();click('[data-action="member-buy"]');click('[data-action="topup-confirm"]');const o=D.currentOrder();assert(o.stage==="กำลังดำเนินการ"&&O.stock(r)===0,"ไม่จองสต็อก");assert(O.validateCart([o.items[0]]),"ยอมรับสต็อกหมด");window.SocialOneAdminPreview.set(true);app.navigate(73);const step=n=>click('[data-action="ops-fulfill:'+o.id+':0:'+n+'"]');step("ไม่สำเร็จ");assert(o.stage==="ไม่สำเร็จ","ไม่บันทึกล้มเหลว");step("รอจัดเตรียม");step("กำลังจัดเตรียม");step("ส่งมอบแล้ว");assert(o.stage==="สำเร็จ"&&o.items[0].fulfillment.expiresAt,"ไม่บันทึกวันหมดอายุ");window.SocialOneAdminPreview.set(false);app.navigate(51);assert($(".ops-panel").textContent.includes("ส่งมอบแล้ว"),"สถานะลูกค้าไม่ตรง")});
  run("Admin: Provider สำรองประเภทเดียวกัน → เส้นทางจำลอง",()=>{reset(77);const C=window.SocialOneCatalog,O=window.SocialOneOperations;const main=C.rows(77)[0];const backup={_id:"QA-BACKUP",name:"QA Backup",category:main.category,status:"หยุดแสดง"};C.rows(77).push(backup);app.refresh();click('[data-action="ops-fallback:'+main.name+'"]');const f=$('dialog [data-label="fallback"]');f.value=backup.name;click('dialog button[type=submit]');(D.data.ownerTools.providerStates??={})[main.name]="unavailable";assert(O.provider(main.name)===backup.name,"ไม่ใช้เส้นทางสำรอง");D.data.ownerTools.providerStates[backup.name]="unavailable";assert(!O.provider(main.name),"ใช้ Provider ที่ไม่พร้อม")});
  run("คำร้อง → แชท → ประวัติ",()=>{reset(64);submit();assert(state.id===65&&D.data.tickets.length>baseline.tickets.length,"ไม่สร้างคำร้อง");$("#main input[name=msg]").value="QA conversation";click("#main form button");assert($("#messages").textContent.includes("QA conversation"),"แชทไม่บันทึก");app.navigate(63);assert($("#main").textContent.includes("QA Mock"),"ประวัติคำร้องไม่อัปเดต")});
  run("Admin CRUD → รายการใหม่ → แก้ไข → ลบ",()=>{reset(79);let initial=D.records(screens[78]).length;click('[data-action="add"]');let f=$("dialog form");f.querySelectorAll("input").forEach(sample);click("dialog button[type=submit]");assert(D.records(screens[78]).length===initial+1,"เพิ่มไม่สำเร็จ");let r=D.records(screens[78])[0];click('[data-action="record:'+r._id+'"]');$("dialog input").value="QA Edited";click("dialog button[type=submit]");assert(D.records(screens[78])[0]["ชื่อเกม"]==="QA Edited","แก้ไขไม่สำเร็จ");click('[data-action="delete:'+r._id+'"]');click("[data-mock-confirm]");assert(D.records(screens[78]).length===initial,"ลบไม่สำเร็จ")});
  run("Admin #92: CRUD กิจกรรม → โปสเตอร์หน้าเติมเกม",()=>{reset(92);const C=window.SocialOneCatalog,initial=C.rows(92).length;click('[data-action="add"]');const f=$("dialog form");sampleForm(f);const game=f.querySelector('[data-label="subject"]').value;click('dialog button[type=submit]');assert(C.rows(92).length===initial+1,"เพิ่มกิจกรรมไม่สำเร็จ");const r=C.rows(92)[0],key=r._id;click('[data-action="event-detail:'+key+'"]');assert($("dialog").textContent.includes("QA Activity details"),"รายละเอียดไม่ถูกต้อง");app.closeDialog();click('[data-action="record:'+key+'"]');$("dialog [data-label=name]").value="QA Edited Activity";click("dialog button[type=submit]");assert(C.rows(92)[0].name==="QA Edited Activity","แก้ไขไม่สำเร็จ");window.SocialOneAdminPreview.set(false);state.game=game;app.navigate(7);assert($('.game-activity-tile[data-event-id="'+key+'"]'),"โปสเตอร์ไม่ปรากฏ");app.navigate(92);click('[data-action="catalog-status:'+key+'"]');assert(!C.live(92).some(x=>x._id===key),"ซ่อนไม่สำเร็จ");click('[data-action="delete:'+key+'"]');click("[data-mock-confirm]");assert(C.rows(92).length===initial,"ลบไม่สำเร็จ")});
  run("บัญชีจำลอง → แก้โปรไฟล์ → ออกจากระบบ",()=>{reset(29);submit();assert(state.id===36&&D.data.session,"Login mock ไม่สำเร็จ");app.navigate(37);submit();assert(D.data.profile["ชื่อที่แสดง"]==="QA Mock","โปรไฟล์ไม่บันทึก");click('[data-action="logout"]');assert(state.id===29&&!D.data.session,"Logout ไม่สำเร็จ")});
  run("บริการ Social → คำขอ → ประวัติ",()=>{reset(16);submit();assert(state.id===17&&D.data.requests.length>baseline.requests.length,"ไม่สร้างคำขอ")});
  run("Social workspace → แพลตฟอร์ม → หลายลิงก์ → คำนวณราคา",()=>{reset(13);click('[data-action="social-platform:TikTok"]');assert($("#so-summary-platform").textContent==="TikTok","เลือกแพลตฟอร์มไม่สำเร็จ");click('[data-action="social-mode:multi"]');const link=$("#so-order-link");link.value="https://www.tiktok.com/@socialone_demo/video/123456789\nhttps://www.tiktok.com/@socialone_demo/video/987654321";link.dispatchEvent(new Event("input",{bubbles:true}));assert($("#so-summary-links").textContent==="2","จำนวนลิงก์ไม่ถูกต้อง");$("#so-qty").value="1000";$("#so-qty").dispatchEvent(new Event("input",{bubbles:true}));assert($("#so-summary-total").textContent===money(36),"ราคาไม่ถูกต้อง");const before=D.data.requests.length;click("#so-order button[type=submit]");assert(state.id===17&&D.data.requests.length===before+1,"คำขอไม่บันทึก");assert(D.data.requests[0]["แพลตฟอร์ม"]==="TikTok"&&D.data.requests[0].total===36,"ข้อมูลคำขอหรือราคาไม่ถูกต้อง")});
  return [...tests,...ticketScenarios(),...await adminTicketScenarios()];
 }
 function uxScenarios(){
  const tests=[],test=(name,fn)=>{try{fn();tests.push({name,ok:true})}catch(e){tests.push({name,ok:false,error:e.message})}};
  const assert=(v,m)=>{if(!v)throw Error(m)};
  function search(q,entry="#global-search"){const f=$(entry);assert(f,"ไม่พบช่องค้นหา");f.querySelector("input").value=q;f.requestSubmit();assert(state.id===2,"ไม่เข้าสู่หน้าค้นหา")}
  function consistent(){const n=list("#search-results [data-search-result]").length;assert(Number($("#search-result-count").textContent.match(/^\d+/)?.[0])===n,"จำนวนผลค้นหาไม่ตรง");assert(!!$(".search-empty")===(n===0),"แสดงสถานะว่างขัดกับผลค้นหา");assert(!list("#search-results a").some(a=>(Number(a.hash.slice(1))>=72&&Number(a.hash.slice(1))<=102||[109,110].includes(Number(a.hash.slice(1))))),"ผลลัพธ์ลูกค้าปน Admin");assert(document.documentElement.scrollWidth<=innerWidth+2,"หน้าค้นหาล้นขอบ")}
  reset(1);const names=catalogGames.map(g=>g[0]);
  for(const name of names)for(const entry of ["#hero-search","#global-search"])test(name+" / "+entry,()=>{reset(1);search(name,entry);consistent();const a=list("#search-results [data-game]").find(a=>a.dataset.game===name);assert(a,"ไม่พบเกม");a.click();assert(state.id===7&&state.game===name,"เปิดเกมผิด")});
  test("ไม่พบผลลัพธ์จริง",()=>{reset(1);search("ZZZ-NONEXIST-UX");consistent();assert($(".search-empty"),"ไม่มี empty state")});
  test("ผลค้นหาและตัวกรอง",()=>{reset(1);search("Free Fire");consistent();const s=$("#search-category");s.value="game";s.dispatchEvent(new Event("change",{bubbles:true}));consistent();assert(list("[data-search-result]").every(e=>e.dataset.searchKind==="game"),"กรองผิด");s.value="member";s.dispatchEvent(new Event("change",{bubbles:true}));consistent();assert($(".search-empty"),"กรองว่างไม่ตรง")});
  test("Admin search แยกจากลูกค้า",()=>{reset(72);search("Admin");assert(list("#search-results a").length>0&&list("#search-results a").every(a=>(Number(a.hash.slice(1))>=72&&Number(a.hash.slice(1))<=102||[109,110].includes(Number(a.hash.slice(1))))),"ปนหน้าลูกค้า")});
  test("คำค้นหาไม่แยกพิมพ์ใหญ่เล็กและช่องว่าง",()=>{reset(1);search("  VALORANT  ");consistent();assert(list("#search-results [data-game]").some(a=>a.dataset.game.toLowerCase().includes("valorant")),"ไม่พบ Valorant")});
  test("ค้นหาสมาชิกและเปิดแพ็กเกจ",()=>{reset(1);search("Netflix Premium");consistent();const a=$("[data-search-member]");assert(a,"ไม่พบแพ็กเกจ");a.click();assert(state.id===27&&selectedPlatform==="Netflix"&&$("#main").textContent.includes("Netflix Premium"),"เปิดแพ็กเกจผิด")});
  test("ค้นหาแพลตฟอร์มโซเชียล",()=>{reset(1);search("TikTok");consistent();const a=$("[data-search-social]");assert(a,"ไม่พบแพลตฟอร์ม");a.click();assert(state.id===14&&$("#so-summary-platform").textContent==="TikTok","เปิดแพลตฟอร์มผิด")});
  test("ตัวกรองราคา",()=>{reset(1);search("Valorant");const p=$("#search-price");p.value="0.01";p.dispatchEvent(new Event("change",{bubbles:true}));consistent();assert($(".search-empty"),"ไม่กรองราคา")});
  test("Offline retry กลับหน้าก่อนหน้า",()=>{reset(6);app.navigate(105);assert($("#retry-offline"),"ไม่มีปุ่มลองใหม่");$("#retry-offline").click();assert(state.id===6,"ไม่กลับหน้าก่อนหน้า");assert(window.SocialOneSearch.retryRoute(false,6)===105,"ไม่ได้อยู่หน้าออฟไลน์เมื่อไม่มีเครือข่าย")});
  return tests;
 }
 function emptyState(id){reset(id);state.cart=[];D.data.orders=[];D.data.transactions=[];D.data.requests=[];D.data.tickets=[];app.refresh()}
 function clickPress(){document.querySelector("[data-package]")?.click()}
 function routeMotionCheck(id){
  reset(id===1?2:1);app.navigate(id);const main=$("#main"),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const running=main.getAnimations().filter(a=>a.effect?.target===main),ok=reduced?!running.length:running.some(a=>{const t=a.effect.getTiming(),k=a.effect.getKeyframes();return t.duration>0&&t.duration<=500&&k.length>=2&&k[0].opacity!==k.at(-1).opacity});
  return {ok,detail:reduced?"reduced motion":running.map(a=>a.effect.getTiming().duration).join(",")};
 }
 window.SocialOneQA={runScreen,routeMotionCheck,reset,scenarios,uxScenarios,ticketScenarios,adminTicketScenarios,emptyState, async motionSample(){
   reset(6);app.navigate(7);const routeAnimations=$("#main").getAnimations().length;clickPress();const buttonAnimations=$("[data-package]").getAnimations().length;const times=[];let last=performance.now();for(let i=0;i<12;i++){const got=await Promise.race([nextFrame().then(()=>true),new Promise(r=>setTimeout(()=>r(false),280))]);if(!got)break;const now=performance.now();times.push(now-last);last=now;if(times.at(-1)>100)break}
   return {routeAnimations,buttonAnimations,frames:times.length,median:times.length?Math.round(times.sort((a,b)=>a-b)[Math.floor(times.length/2)]):null,max:times.length?Math.round(Math.max(...times)):null,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches};
 }};
})();

// Keep the disclosure state synchronized when the catalog crosses the sidebar breakpoint.
matchMedia("(min-width: 961px)").addEventListener("change",({matches})=>{const f=document.querySelector(".market-filters");if(f){f.classList.toggle("expanded",matches);f.querySelector("[data-filter-toggle]")?.setAttribute("aria-expanded",String(matches));}});
