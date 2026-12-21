/* Administration workspace and shared mock catalog. Product changes are local to this browser.
   No live payment, provider, authentication or upload calls. */
(()=>{
"use strict";
const app=window.SocialOneMock,D=app.store,R=app.registry;
const published="เผยแพร่",draft="ฉบับร่าง",paused="หยุดแสดง";
const admin=id=>id>=72&&id<=102||id===109||id===110;
const QA_PREVIEW=new URLSearchParams(location.search).has("previewTheme")||qaMode;
let previewScreen=0;
let ticketRole="support";
let previewAdmin=!QA_PREVIEW&&sessionStorage.getItem("so-admin-preview")==="1";
if(new URLSearchParams(location.search).get("adminPreview")==="1")previewAdmin=true;
const context=id=>admin(id)||previewAdmin;
function setPreview(v){previewScreen=0;previewAdmin=!!v;if(!QA_PREVIEW)sessionStorage.setItem("so-admin-preview",v?"1":"0")}
window.SocialOneAdminPreview={set:setPreview,get active(){return previewAdmin}};
const originals={render,show,sidebar,header,bottom,records:D.records,game:catalogGames.map(x=>[...x]),gear:gearData.slice(),member:membershipData.map(x=>[...x])};
const price=n=>Math.round((Number(n)||0)*100)/100;
const uri=s=>{try{const u=new URL(String(s));return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:""}catch{return ""}};
const row=(id,name,extra={})=>({_id:id,name,status:published,description:"",link:"",...extra});
const adminRouteLabels={107:"เติมเงินมือถือ",108:"บัตรเติมเงิน",1:"หน้าแรก",3:"กิจกรรม",6:"เติมเกม",7:"แพ็กเกจเติมเกม",13:"บริการโซเชียล",17:"คำขอบริการโซเชียล",18:"ตลาดไอดีเกม",21:"รายงานและติดต่อผู้ขาย",22:"อุปกรณ์เกมมิ่ง",26:"สมาชิกดิจิทัล",54:"ข่าวสารและกิจกรรม",61:"ศูนย์ช่วยเหลือ"};
const adminRouteName=id=>adminRouteLabels[id]||screens[id-1].title;
const groupsAdmin=[
 ["ภาพรวม","grid",[72]],["จัดการหน้าร้าน","home",[1,3,6,7,13,17,18,21,22,26,107,108,54,61]],["การขายและลูกค้า","order",[73,74,75,76,98]],
 ["แค็ตตาล็อกและราคา","game",[79,80,81,82,83,84,85,109,110,88]],
 ["ผู้ให้บริการและพันธมิตร","social",[77,78,86,87]],
 ["การเงินและสิทธิพิเศษ","wallet",[89,90,91,93,99]],
 ["เนื้อหาและการตั้งค่า","news",[92,94,95,96,97,100,101,102]]
];
const mobileServices=["ดีแทคเติมเงิน","ดีแทคเติมเงิน - เติมเงิน ไม่เติมวัน","ทรูมูฟเอช","โปรเสริมดีแทคเติมเงิน","โปรเสริมทรูมูฟเอช","โปรเสริม my by NT","เอไอเอสแพ็กเกจ","เอไอเอส วัน-ทู-คอล!","my by NT"];
const cardServices=["บัตรเงินสดทรูมันนี่","Battle.net Gift Card","@CASH","LINE PREPAID CARD","PlayStation Store","Razer Gold","Riot Prepaid Card","Roblox Gift Card","Starbucks e-Coupon","Steam Wallet Code"];
const utilitySeed=(id)=> (id===109?mobileServices:cardServices).flatMap((service,i)=>{
 const bonus=id===109&&/โปรเสริม|แพ็กเกจ/.test(service);
 return (bonus?[59,99,199]:id===109?[20,50,100,200,300,500]:[100,300,500,1000]).map((amount,j)=>row("UTILITY-"+id+"-"+i+"-"+j,bonus?"แพ็กเกจทดลอง "+amount+" บาท":amount+" บาท",{service,amount,price:amount,cost:amount,providerCode:"",description:bonus?"รายละเอียดแพ็กเกจตัวอย่าง ยังไม่ยืนยันโปรจริง":"มูลค่าตัวอย่าง ไม่เชื่อมต่อผู้ให้บริการ"}))
});
const schemas={
 109:{title:"แพ็กเกจมือถือ",name:"ชื่อแพ็กเกจ",price:"ราคาขาย",fields:[["service","บริการ / เครือข่าย","select",mobileServices],["amount","มูลค่า (บาท)","number"],["cost","ราคาทุน (บาท)","number"],["providerCode","รหัสสินค้าจาก Provider","text"]],front:107,icon:"phone"},
 110:{title:"บัตรเติมเงิน",name:"ชื่อบัตร / มูลค่า",price:"ราคาขาย",fields:[["service","ประเภทบัตร","select",cardServices],["amount","มูลค่า (บาท)","number"],["cost","ราคาทุน (บาท)","number"],["providerCode","รหัสสินค้าจาก Provider","text"]],front:108,icon:"card"},
 77:{title:"Provider",name:"ชื่อผู้ให้บริการ",fields:[["category","ประเภท","select",["เติมเกม","บริการโซเชียล","อื่น ๆ"]],["endpoint","API endpoint ตัวอย่าง","url"]],front:77,icon:"social"},
 79:{title:"เกม",name:"ชื่อเกม",price:"ราคาเริ่มต้น",fields:[["platform","แพลตฟอร์ม","select",["มือถือ","PC","คอนโซล"]],["provider","ผู้ให้บริการ","text"]],front:6,icon:"game"},
 80:{title:"แพ็กเกจเกม",name:"ชื่อแพ็กเกจ",price:"ราคาขาย",fields:[["game","ชื่อเกม (ตรงกับแค็ตตาล็อก หรือ ทั้งหมด)","text"],["cost","ราคาทุน (บาท)","number"]],front:7,icon:"diamond"},
 81:{title:"บริการโซเชียล",name:"ชื่อบริการ",price:"ราคา / 1,000 หน่วย",fields:[["category","หมวดหมู่","select",["content","campaign","report","creative"]],["min","จำนวนขั้นต่ำ","number"],["max","จำนวนสูงสุด","number"],["eta","ระยะเวลา","text"]],front:13,icon:"social"},
 83:{title:"ประกาศไอดีเกม",name:"ชื่อประกาศ",price:"ราคาเสนอขาย",fields:[["game","เกม","text"],["rank","รายละเอียดอันดับ","text"],["seller","ผู้ลงประกาศ","text"],["server","เซิร์ฟเวอร์","text"],["level","เลเวล","text"],["loginMethod","ช่องทางเข้าสู่ระบบ (ไม่ใส่รหัสผ่าน)","text"],["recovery","การกู้คืนบัญชี","text"],["inventory","ไอเทมในบัญชี (หนึ่งรายการต่อบรรทัด)","textarea"],["highlights","จุดเด่น (หนึ่งรายการต่อบรรทัด)","textarea"],["transfer","วิธีส่งมอบ","textarea"],["warranty","เงื่อนไขรับประกัน","textarea"],["gallery","ลิงก์ภาพเพิ่มเติม (หนึ่ง URL ต่อบรรทัด สูงสุด 8 ภาพ)","textarea"]],front:18,icon:"user",link:true},
 84:{title:"สินค้าเกมมิ่ง",name:"ชื่อสินค้า",price:"ราคาขาย",fields:[["category","หมวดหมู่","text"],["partner","ร้านค้าพันธมิตร","text"]],front:22,icon:"gear",link:true},
 85:{title:"สมาชิกดิจิทัล",name:"ชื่อแพ็กเกจ",price:"ราคาขาย",fields:[["platform","แพลตฟอร์ม","text"],["period","ระยะเวลา","text"],["cost","ต้นทุน (บาท)","number"],["stockMode","ประเภทสต็อก","select",["ไม่จำกัด","จำกัดจำนวน"]],["stock","สต็อกรวม","number"],["duration","อายุสมาชิก (วัน)","number"],["recipientType","ข้อมูลผู้รับ","select",["อีเมลหรือชื่อบัญชี","อีเมล","ชื่อบัญชี"]]],front:26,icon:"crown",link:true},
 86:{title:"พันธมิตร",name:"ชื่อร้านค้า",fields:[["category","ประเภท","text"]],front:22,icon:"social",link:true},
 87:{title:"ลิงก์สินค้า",name:"ชื่อ Feed / ลิงก์",fields:[["source","ชื่อสินค้าอ้างอิง","text"]],front:22,icon:"globe",link:true},
 92:{title:"กิจกรรมและคูปอง",name:"ชื่อกิจกรรม",fields:[["market","ตลาด","select",["เติมเกม","บริการโซเชียล","ตลาดไอดีเกม","อุปกรณ์เกมมิ่ง","สมาชิกดิจิทัล","ทั่วไป"]],["subject","เกม / แพลตฟอร์ม / สินค้า","text"],["type","ประเภท","select",["กิจกรรม","อัปเดต","สกินใหม่","ข่าวสินค้า","คูปอง"]],["code","รหัสคูปอง (ถ้ามี)","text"],["discount","ส่วนลด (บาท)","number"],["expiry","วันหมดอายุ","text"]],front:3,icon:"news",link:true},
 95:{title:"สื่อและรูปภาพ",name:"ชื่อสื่อ",fields:[["asset","URL รูปภาพ หรือเส้นทาง assets/","text"],["category","ประเภท","text"]],front:1,icon:"news"},
 94:{title:"เนื้อหาเว็บไซต์",name:"หัวข้อเนื้อหา",fields:[["category","ประเภท","select",["ข่าวสาร","กิจกรรม","ประกาศ","ช่วยเหลือ"]]],front:54,icon:"news",link:true}
};
const socialSeed=[["content","01","แพ็กเกจวางแผนคอนเทนต์",18,100,10000,"1–2 วัน"],["content","02","แพ็กเกจจัดการคอนเทนต์",35,100,5000,"2–3 วัน"],["campaign","03","แคมเปญโปรโมตวิดีโอ",29,100,6000,"1–3 วัน"],["campaign","04","แคมเปญโฆษณาแบบกำหนดเป้าหมาย",58,100,10000,"2–5 วัน"],["report","05","รายงานสถิติคอนเทนต์",27,100,10000,"1–2 วัน"],["report","06","รายงานผลแคมเปญ",45,100,6000,"2–3 วัน"],["creative","07","เตรียมสื่อสำหรับแคมเปญ",49,100,10000,"2–4 วัน"],["creative","08","ออกแบบชุดคอนเทนต์",79,100,5000,"3–5 วัน"]];
const seed=()=>({
 109:utilitySeed(109),110:utilitySeed(110),
 77:[row("DEMO-PROV-01","24term",{category:"เติมเกม",endpoint:"https://example.invalid/24term",status:paused}),row("DEMO-PROV-02","24Social",{category:"บริการโซเชียล",endpoint:"https://example.invalid/24social",status:paused})],
 79:originals.game.map((g,i)=>row("G-"+i,g[0],{platform:g[1],provider:g[2],price:g[3]})),
 80:[49,99,199,299,499,999].map((p,i)=>row("P-"+i,(i+1)*100+" เครดิต",{game:"ทั้งหมด",cost:p,price:p})),
 81:socialSeed.map(x=>row(x[1],x[2],{category:x[0],price:x[3],min:x[4],max:x[5],eta:x[6]})),
 83:["RoV","Genshin Impact","Free Fire","Valorant","Honkai: Star Rail","PUBG Mobile"].map((g,i)=>row("L-"+i,"ไอดี "+g,{game:g,rank:["Conqueror","AR 60","Lv. 75","Diamond","Lv. 70","Lv. 68"][i],price:[2900,5500,1890,3990,4200,2500][i]})),
 84:originals.gear.map((g,i)=>row("GE-"+i,g,{category:"Gaming Gear",partner:"",price:[1290,890,1490,4990,1290,390][i]})),
 85:originals.member.flatMap((x,i)=>(x[0]==="HBO Max"?["4K / 30 วัน","HD / 30 วัน","รายเดือน","แพ็กเกจครอบครัว"]:["Standard / 30 วัน","Premium / 30 วัน","รายเดือน","รายปี"]).map((n,j)=>row("M-"+i+"-"+j,x[0]+" "+n,{platform:x[0],period:n,price:[99,59,149,189][j]}))),
 86:["พันธมิตร A","พันธมิตร B"].map((n,i)=>row("PART-"+i,n,{category:"Affiliate"})),
 87:[],92:[row("EV-ROV-SKIN","RoV · เปิดตัวสกินใหม่",{market:"เติมเกม",subject:"RoV",type:"สกินใหม่",description:"ตัวอย่างการแสดงข่าวสกินใหม่ในเกม RoV ไม่ใช่ประกาศจริง"}),row("EV-ROV-EVENT","RoV · กิจกรรมประจำเกม",{market:"เติมเกม",subject:"RoV",type:"กิจกรรม",description:"ตัวอย่างอีเวนต์สะสมรางวัลภายในเกม"}),row("EV-VAL","Valorant · อัปเดตกิจกรรม",{market:"เติมเกม",subject:"Valorant",type:"อัปเดต",description:"ตัวอย่างข่าวอัปเดตสำหรับผู้เล่น Valorant"}),row("EV-TT","TikTok · กิจกรรมครีเอเตอร์",{market:"บริการโซเชียล",subject:"TikTok",type:"กิจกรรม",description:"ตัวอย่างข่าวกิจกรรมสำหรับครีเอเตอร์"}),row("EV-ACCOUNT","RoV · ข่าวตลาดไอดีเกม",{market:"ตลาดไอดีเกม",subject:"RoV",type:"กิจกรรม",description:"ตัวอย่างข่าวในหมวดประกาศไอดีเกม"}),row("EV-GEAR","อุปกรณ์เกมมิ่ง · สินค้าใหม่",{market:"อุปกรณ์เกมมิ่ง",subject:"อุปกรณ์เกมมิ่ง",type:"ข่าวสินค้า",description:"ตัวอย่างการเปิดตัวอุปกรณ์รุ่นใหม่"}),row("EV-MEMBER","Netflix · อัปเดตแพ็กเกจ",{market:"สมาชิกดิจิทัล",subject:"Netflix",type:"อัปเดต",description:"ตัวอย่างข่าวแพ็กเกจสมาชิก"}),row("PR-1","คูปองสมาชิก",{market:"สมาชิกดิจิทัล",subject:"",type:"คูปอง",code:"SO-DEMO",discount:10,expiry:""})],
 95:[row("MEDIA-1","ภาพหน้าร้าน",{asset:"assets/socialone-gaming-hero.webp",category:"แบนเนอร์"}),row("MEDIA-2","ภาพบริการโซเชียล",{asset:"assets/socialone-service-social-media.webp",category:"แบนเนอร์"}),row("MEDIA-3","ภาพพื้นหลังเกม",{asset:"assets/socialone-signature-background.webp",category:"แค็ตตาล็อก"})],
 94:["ข่าวเกม","ประกาศระบบ","กิจกรรม"].map((n,i)=>row("CMS-"+i,n,{category:["ข่าวสาร","ประกาศ","กิจกรรม"][i]}))
});
function seedAdminExamples(){
 if(D.data.adminExamplesV2)return;
 const exampleDate="17/12/2569";
 if(!D.data.orders.length)D.data.orders.push(...[
 ["DEMO-SO-1001","RoV","300 เครดิต",99,"สำเร็จ"],["DEMO-SO-1002","Genshin Impact","980 เครดิต",529,"กำลังดำเนินการ"],["DEMO-SO-1003","Free Fire","100 เครดิต",49,"สำเร็จ"],["DEMO-SO-1004","Valorant","500 เครดิต",299,"ไม่สำเร็จ"],["DEMO-SO-1005","HBO Max","4K / 30 วัน",99,"คืนเครดิตแล้ว"]
 ].map(([id,game,pack,paid,stage])=>({id,items:[{game,package:pack,price:paid}],stage,paid,date:exampleDate,example:true})));
 if(!D.data.transactions.length)D.data.transactions.push(...[["DEMO-TX-01","เติมเครดิต",1000],["DEMO-TX-02","ชำระเงิน",99],["DEMO-TX-03","ชำระเงิน",49],["DEMO-TX-04","คืนเครดิต",99]].map(([id,type,n])=>({รหัสธุรกรรม:id,ประเภท:type,ยอดเครดิต:money(n),วันที่:exampleDate,สถานะ:"สำเร็จ",example:true})));
 if(!D.data.tickets.length)D.data.tickets.push(...[["DEMO-TKT-01","สอบถามสถานะเติมเกม","เปิดคำร้อง"],["DEMO-TKT-02","ขอเปลี่ยนแพ็กเกจ","กำลังดำเนินการ"],["DEMO-TKT-03","สอบถามวิธีใช้งานคูปอง","ปิดคำร้อง"]].map(([_id,หัวข้อ,stage])=>({_id,หัวข้อ,stage,date:exampleDate,example:true})));
 const exampleRows={75:[["demo_user","demo@example.invalid","Gold","พร้อมใช้งาน"],["sample_member","member@example.invalid","Silver","พร้อมใช้งาน"],["test_customer","customer@example.invalid","Basic","รอตรวจสอบ"]],76:[["Admin","จัดการระบบทั้งหมด","1","พร้อมใช้งาน"],["Support","ดูคำร้องและคำสั่งซื้อ","2","พร้อมใช้งาน"],["Customer","ใช้งานหน้าร้าน","3","พร้อมใช้งาน"]],78:[["DEMO-SYNC-01","24term","12","จำลองสำเร็จ"],["DEMO-SYNC-02","24Social","8","จำลองสำเร็จ"],["DEMO-SYNC-03","24term","0","รอตรวจสอบ"]],93:[["Basic","0","สิทธิ์ทั่วไป","พร้อมใช้งาน"],["Silver","500","ส่วนลด 2%","พร้อมใช้งาน"],["Gold","2000","ส่วนลด 5%","พร้อมใช้งาน"]],97:[["โปรโมชันประจำสัปดาห์","ในเว็บไซต์","สมาชิกทั้งหมด","ฉบับร่าง"],["ระบบทดสอบ","ในเว็บไซต์","ผู้ดูแล","เผยแพร่"]]};
 Object.entries(exampleRows).forEach(([id,list])=>{if(!D.data.records[id]?.length)D.data.records[id]=list.map((r,i)=>Object.fromEntries([["_id","DEMO-"+id+"-"+i],...screens[id-1].items.map((c,j)=>[c,r[j]])]))});
 if(!D.data.requests.length)D.data.requests.push(...[["DEMO-SOC-01","YouTube","แคมเปญโปรโมตวิดีโอ",1000,"รอตรวจสอบ"],["DEMO-SOC-02","Facebook","วางแผนคอนเทนต์",2000,"สำเร็จ"]].map(([_id,platform,service,qty,stage])=>({_id,แพลตฟอร์ม:platform,บริการ:service,qty,stage,example:true})));
 if(!D.data.reports.length)D.data.reports.push({_id:"DEMO-RPT-01",listing:"ไอดี RoV",kind:"รายงานประกาศ",reason:"ขอตรวจสอบรายละเอียดประกาศตัวอย่าง",stage:"รอตรวจสอบ",example:true},{_id:"DEMO-RPT-02",listing:"ไอดี Genshin Impact",kind:"ติดต่อผู้ลงประกาศ",reason:"สอบถามข้อมูลเพิ่มเติม",stage:"ปิดรายการ",example:true});
 if(!D.data.audit.length)D.data.audit.push({เวลา:exampleDate,ผู้ใช้งาน:"demo_admin",การกระทำ:"สร้างข้อมูลตัวอย่าง",รายละเอียด:"Mockup เท่านั้น"});
 const c=catalog();for(const [i,r] of c[83].entries()){if(/^L-\d+$/.test(r._id)&&!r.seller)r.seller="ผู้ขายตัวอย่าง "+String(i+1).padStart(2,"0")}
 if(!c[87]?.length)c[87]=[row("DEMO-FEED-01","ลิงก์คีย์บอร์ดตัวอย่าง",{source:"คีย์บอร์ด Mechanical",link:"https://example.com/",status:draft}),row("DEMO-FEED-02","ลิงก์สมาชิกตัวอย่าง",{source:"แพ็กเกจสมาชิก",link:"https://example.com/",status:draft})];
 D.data.adminExamplesV1=true;D.data.adminExamplesV2=true;D.save();
}
function catalog(){if(!D.data.catalogV1){D.data.catalogV1=seed();D.save()}else{let modified=false;for(const id of [77,95,109,110])if(!D.data.catalogV1[id]){D.data.catalogV1[id]=seed()[id];modified=true}if(modified)D.save()}if(!D.data.eventCatalogV1){const a=D.data.catalogV1[92]??(D.data.catalogV1[92]=[]);for(const r of a){r.market??=(r._id==="PR-0"?"เติมเกม":r._id==="PR-1"?"สมาชิกดิจิทัล":"ทั่วไป");r.type??=(r.code?"คูปอง":"กิจกรรม");r.subject??=""}for(const r of seed()[92])if(r._id.startsWith("EV-")&&!a.some(x=>x._id===r._id))a.push(r);D.data.eventCatalogV1=true;D.save()}// Seed the existing game catalogue once. Subsequent admin edits, deletions and visibility changes stay authoritative.
if(!D.data.gameActivityExamplesV1){
 const a=D.data.catalogV1[92]??(D.data.catalogV1[92]=[]);
 const games=D.data.catalogV1[79]||[];
 for(const g of games){
  const existing=a.filter(r=>r.market==="เติมเกม"&&r.subject===g.name&&!r.code&&r.type!=="คูปอง");
  const specs=[["EVENT","กิจกรรม","กิจกรรมประจำเกม"],["SKIN","สกินใหม่","สกินใหม่"]];
  for(const [key,type,title] of specs){
   if(existing.some(r=>key==="SKIN"?r.type==="สกินใหม่":r.type!=="สกินใหม่"))continue;
   const id="EV-GAME-"+g._id+"-"+key;if(a.some(r=>r._id===id))continue;
   a.push(row(id,g.name+" · "+title,{market:"เติมเกม",subject:g.name,type,description:"ตัวอย่าง"+title+"สำหรับ "+g.name+" เพื่อทดสอบหน้ากิจกรรมเท่านั้น ไม่ใช่ประกาศจริงจากผู้พัฒนาเกม",example:true}));
  }
 }
 D.data.gameActivityExamplesV1=true;D.save();
}if(!D.data.listingDetailsV1){
 for(const r of D.data.catalogV1[83]||[]){const i=Number(String(r._id).match(/^L-(\d+)$/)?.[1]);if(!Number.isInteger(i)||i>5)continue;const sample={server:["TH","Asia","TH","AP","Asia","Asia"][i],level:["30","60","75","150","70","68"][i],loginMethod:["Garena","HoYoverse","Facebook","Riot Account","HoYoverse","บัญชีอีเมล"][i],recovery:"สอบถามผู้ขายก่อนซื้อ",inventory:["สกินฮีโร่ 24 ชุด\nฮีโร่ 38 ตัว","ตัวละคร 18 ตัว\nอาวุธ 5 ดาว 6 ชิ้น","ชุดแฟชั่น 125 ชุด\nสกินอุปกรณ์ 42 รายการ","สกินอุปกรณ์ 22 รายการ\nการ์ดผู้เล่น 14 รายการ","ตัวละคร 16 ตัว\nLight Cone 8 ชิ้น","ชุดแฟชั่น 36 ชุด\nสกินอุปกรณ์ 18 รายการ"][i],highlights:"ข้อมูลตัวอย่างสำหรับประกอบการจัดวาง\nสอบถามรายละเอียดล่าสุดกับผู้ขาย",transfer:"ติดต่อผู้ลงประกาศและตรวจสอบสิทธิ์การโอน",warranty:"ยังไม่ระบุ — สอบถามผู้ขาย",gallery:""};for(const [k,v] of Object.entries(sample))r[k]??=v;}
 D.data.listingDetailsV1=true;D.save();
}return D.data.catalogV1}
const rows=id=>catalog()[id]||[];
const availableProvider=name=>!D.data.ownerTools?.autoHide||D.data.ownerTools?.providerStates?.[name]!=="unavailable"||!!window.SocialOneOperations?.provider(name);
const couponExpired=r=>{if(!r.code||!r.expiry)return false;const value=String(r.expiry);let end;if(/^\d{4}-\d{2}-\d{2}$/.test(value)){const [y,m,d]=value.split("-").map(Number);end=new Date(y,m-1,d+1).getTime()}else end=Date.parse(value);return Number.isFinite(end)&&end<=Date.now()};
const withinSchedule=r=>{const rule=D.data.ownerTools?.schedules?.[r._id]||{},now=Date.now();return !couponExpired(r)&&(!rule.start||Date.parse(rule.start)<=now)&&(!rule.end||Date.parse(rule.end)>now)};
const live=id=>rows(id).filter(r=>r.status===published&&(id!==92||withinSchedule(r))&&(id!==79||availableProvider(r.provider))&&(id!==81||availableProvider(r.provider||"24Social")));
window.SocialOneCatalog={rows,live,sale,save:D.save};
const config=()=>D.data.pricingV1||{};
function sale(r,id){const c=config()[id];return c?.enabled?price(Math.max(Number(c.min)||0,(id===80||([85,109,110].includes(id)&&r.cost!==undefined&&r.cost!=="")?Number(r.cost)||0:Number(r.price)||0)*(1+(Number(c.markup)||0)/100))):price(r.price)}
function assetUri(s){const v=String(s||"");if(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=160000)return v;return /^assets\/[a-z0-9_.-]+\.(webp|png|jpg|jpeg|gif)$/i.test(v)?v:uri(v)}
function photo(r){return assetUri(r?.photo)}
function image(r,cls="admin-product-photo"){const u=photo(r);return u?'<img class="'+cls+'" src="'+esc(u)+'" alt="'+esc(r.name)+'" loading="lazy">':""}
function linkFor(r){if(!r)return "";return uri(r.link)||uri(live(87).find(x=>x.source===r.name)?.link)||uri(live(86).find(x=>x.name===r.partner)?.link)}
function extLink(r,label="เปิดเว็บไซต์ร้านค้า"){const u=linkFor(r);return u?'<a class="primary" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':""}
const categoryName={content:"วางแผนคอนเทนต์",campaign:"โปรโมตคอนเทนต์ / โฆษณา",report:"รายงานและวิเคราะห์",creative:"ออกแบบสื่อคอนเทนต์"};
window.SocialOneCatalog={rows,live,sale,linkFor,photo,coupon:code=>{const r=live(92).find(x=>x.code&&String(x.code).toUpperCase()===String(code).toUpperCase());return r?Math.max(0,Number(r.discount??(r.code==="SO-DEMO"?10:0))):0},socialOptions:()=>live(81).map(r=>[r.category,r._id,r.name,sale(r,81),Number(r.min)||100,Math.max(Number(r.min)||100,Number(r.max)||10000),esc(r.eta||"ตามแพ็กเกจ")])};
function commitEventChange(record,key,schedule){
 const copy=D.snapshot(),a=copy.catalogV1[92],i=a.findIndex(x=>x._id===key);
 if(record){if(i<0)a.unshift(record);else a[i]=record}else if(i>=0)a.splice(i,1);
 const rules=(copy.ownerTools??={}).schedules??={};
 if(!record)delete rules[key];else if(schedule!==undefined){if(schedule.start||schedule.end)rules[key]=schedule;else delete rules[key]}
 copy.catalogContentEdited=true;
 copy.audit.unshift({เวลา:D.now(),ผู้ใช้งาน:"demo_user",การกระทำ:(record?"บันทึก ":"ลบ ")+schemas[92].title,รายละเอียด:record?.name||key});copy.audit=copy.audit.slice(0,150);
 if(!qaMode){try{localStorage.setItem("so-mock-v1",JSON.stringify(copy))}catch{return false}}
 D.restore(copy);return true;
}
function setRow(id,r){if(id===92)return commitEventChange(r,r._id);let a=rows(id),i=a.findIndex(x=>x._id===r._id);if(i<0)a.unshift(r);else a[i]=r;D.save();D.log("บันทึก "+schemas[id].title,r.name);if(id===94)touchContent();return true}
function deleteRow(id,key){if(id===92)return commitEventChange(null,key);catalog()[id]=rows(id).filter(x=>x._id!==key);D.save();D.log("ลบ "+schemas[id].title,key);if(id===94)touchContent();return true}
D.records=function(s){if(schemas[s.id])return rows(s.id).map(r=>({...r,[schemas[s.id].name]:r.name,"สถานะ":r.status}));return originals.records(s)};
const field=(key,label,type,value,opts=[])=>{
 const base=' data-label="'+esc(key)+'" aria-label="'+esc(label)+'"';
 return '<div class="field"><label>'+esc(label)+'</label>'+(type==="select"?'<select'+base+'>'+opts.map(v=>'<option '+(v===value?"selected":"")+' value="'+esc(v)+'">'+esc(categoryName[v]||v)+'</option>').join("")+'</select>':type==="textarea"?'<textarea'+base+' rows="3">'+esc(value||"")+'</textarea>':'<input'+base+' type="'+type+'" '+(type==="number"?'min="0" step="any" ':'')+'value="'+esc(value??"")+'" '+(key==="name"?'required':'')+'>')+'</div>';
};
function edit(id,r){
 if(id===92)return eventEdit(r);
 const s=schemas[id],v=r||{name:"",status:draft,price:0};
 const body='<div class="admin-dialog-grid">'+field("name",s.name,"text",v.name)+field("status","สถานะการเผยแพร่","select",v.status,[draft,published,paused])+(s.price?field("price",s.price+" (บาท)","number",v.price):"")+s.fields.map(([k,l,t,o])=>field(k,l,t,v[k]??(t==="number"?k==="min"?100:k==="max"?10000:k==="duration"?(/รายปี/.test(v.period||"")?365:30):k==="cost"&&id===85?"":0:""),o)).join("")+(s.link?field("link",id===85?"ลิงก์ข้อมูลแพ็กเกจ (ไม่ใช้ชำระเงิน)":"ลิงก์สินค้า / เว็บไซต์ (https://)","url",v.link):"")+([83,84,85,92,94].includes(id)?field("photo",id===92?"รูปโปสเตอร์ (URL หรือ assets/)":"ลิงก์รูปภาพ (ไม่บังคับ)",id===92?"text":"url",v.photo):"")+'<div class="admin-field-wide">'+field("description","รายละเอียด","textarea",v.description)+'</div></div><p class="admin-form-error" role="alert"></p>';
 app.dialog((r?"แก้ไข":"เพิ่ม")+s.title,body,(data,form)=>{
  const fail=msg=>{form.querySelector(".admin-form-error").textContent=msg;return false};
  const name=String(data.name||"").trim();if(!name)return fail("กรุณาระบุชื่อ");
  if(id===77&&data.endpoint&&!uri(data.endpoint))return fail("ลิงก์ API ต้องเป็น HTTP หรือ HTTPS");if(data.link&&!uri(data.link))return fail("ลิงก์ต้องเป็น HTTP หรือ HTTPS ที่ถูกต้อง"); if(data.photo&&!(id===92?assetUri(data.photo):uri(data.photo)))return fail("ลิงก์รูปภาพไม่ถูกต้อง");if(id===95&&data.asset&&!assetUri(data.asset))return fail("ระบุ HTTPS หรือไฟล์ภาพใน assets/");
  if(id===83&&data.gallery){const urls=String(data.gallery).split(/\n/).map(x=>x.trim()).filter(Boolean);if(urls.length>8||urls.some(x=>!assetUri(x)))return fail("กรุณาระบุ URL รูปภาพที่ถูกต้อง ไม่เกิน 8 ภาพ");data.gallery=urls.join("\n")}
  if(id===81&&Number(data.max)<Number(data.min))return fail("จำนวนสูงสุดต้องไม่น้อยกว่าจำนวนขั้นต่ำ");
  if(id===85&&(!Number.isInteger(+data.stock)||+data.stock<0||!Number.isInteger(+data.duration)||+data.duration<1||+data.duration>3650))return fail("สต็อกต้องเป็นจำนวนเต็ม และอายุสมาชิก 1–3650 วัน");
  if([109,110].includes(id)&&(!data.service||!Number.isFinite(+data.amount)||+data.amount<=0||!Number.isFinite(+data.price)||+data.price<0||!Number.isFinite(+data.cost)||+data.cost<0))return fail("กรุณาระบุบริการ มูลค่า และราคาที่ถูกต้อง");
  if(id===79&&rows(id).some(x=>x._id!==r?._id&&x.name===name))return fail("ชื่อเกมนี้มีอยู่แล้ว");
  const record={...v,...data,name,_id:r?._id||D.uid("CAT")};if(s.price)record.price=price(data.price);if(data.cost!=null)record.cost=data.cost===""&&id===85?"":price(data.cost);if(data.link)record.link=uri(data.link);
  setRow(id,record);app.refresh();toast("บันทึก "+s.title+" แล้ว");
 });
}
function confirmDelete(id,r){const dialog=app.dialog("ลบ "+schemas[id].title,'<p>ต้องการลบ <strong>'+esc(r.name)+'</strong> ออกจากแค็ตตาล็อกใช่หรือไม่?</p><p class="muted mini">รายการจะไม่ปรากฏบนหน้าร้านในเบราว์เซอร์นี้</p><div class="mock-actions"><button type="button" class="primary" data-mock-confirm>ยืนยันลบ</button></div>');dialog.querySelector("[data-mock-confirm]").onclick=()=>{if(!deleteRow(id,r._id)){toast("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");return}app.closeDialog();app.refresh();toast("ลบรายการแล้ว")}}
const oldHandlers={add:R.get("add"),record:R.get("record"),delete:R.get("delete")};
R.set("add",(b,a)=>schemas[state.id]?edit(state.id):oldHandlers.add(b,a));
R.set("record",(b,a)=>schemas[state.id]?(()=>{const r=rows(state.id).find(x=>x._id===a);if(r)edit(state.id,r)})():oldHandlers.record(b,a));
R.set("delete",(b,a)=>schemas[state.id]?(()=>{const r=rows(state.id).find(x=>x._id===a);if(r)confirmDelete(state.id,r)})():oldHandlers.delete(b,a));
R.set("catalog-status",(b,a)=>{const id=state.id===82?81:state.id,r=rows(id).find(x=>x._id===a);if(!r)return;if(!setRow(id,{...r,status:r.status===published?draft:published})){toast("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");return}app.refresh();toast("เปลี่ยนสถานะเผยแพร่แล้ว")});
R.set("catalog-filter",()=>{const q=$("#admin-status-filter")?.value||"",term=($("#main .localfilter")?.value||"").toLowerCase();document.querySelectorAll("#main tr[data-publish]").forEach(x=>x.classList.toggle("hidden",!!(q&&x.dataset.publish!==q)||!x.dataset.name.toLowerCase().includes(term)));const count=$("#admin-filter-count");if(count)count.textContent=document.querySelectorAll("#main tr[data-publish]:not(.hidden)").length+" รายการ"});
document.addEventListener("change",e=>{if(e.target.id==="admin-status-filter")R.get("catalog-filter")()});document.addEventListener("input",e=>{if(e.target.matches(".admin-list-tools .localfilter"))R.get("catalog-filter")()});
const statusPill=s=>'<span class="admin-state '+(s===published?"published":s===paused?"paused":"draft")+'">'+esc(s)+'</span>';
const tableFields=id=>schemas[id].fields.slice(0,id===83||id===92?3:2);
const columns=id=>{const s=schemas[id];return [s.name,...tableFields(id).map(x=>x[1]),...(s.price?[s.price]:[]),...(s.link?["ลิงก์"]:[]),"สถานะ","จัดการ"]};
function catalogTable(id,approval=false,embedded=false){
 if(id===92)return activityAdminTable(embedded);
 const s=schemas[id],a=rows(id),heads=columns(id);
 const actions=approval?'<a href="#81" class="ghost">จัดการบริการ</a>':button(id===77?"เพิ่ม Provider":"เพิ่ม"+s.title,embedded?"inline-add:"+id:"add","primary");
 return '<div class="admin-catalog-meta"><span>'+ico(s.icon,19)+' <strong>'+a.length+'</strong> รายการ</span><span>'+statusPill(published)+' <strong>'+live(id).length+'</strong></span><span>'+statusPill(draft)+' <strong>'+a.filter(x=>x.status===draft).length+'</strong></span>'+(embedded?"":'<a class="ghost" href="#'+(id===77?78:s.front)+'">'+(id===77?"ประวัติ Sync":"จัดการหน้าร้าน")+'</a>')+'</div><section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>'+esc(approval?"อนุมัติรายการบริการ":s.title)+'</h2><p class="muted">ข้อมูลในเบราว์เซอร์นี้</p></div>'+actions+'</div><div class="admin-list-tools"><div class="catalog-input">'+ico("search",18)+'<input class="localfilter" placeholder="ค้นหา'+esc(s.title)+'" aria-label="ค้นหารายการ"></div><select id="admin-status-filter" aria-label="ตัวกรองสถานะ"><option value="">ทุกสถานะ</option>'+[published,draft,paused].map(x=>'<option>'+x+'</option>').join("")+'</select></div><div class="tablewrap"><table><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+a.map(r=>'<tr class="filteritem" data-name="'+esc([r.name,r.status,...Object.values(r)].join(" "))+'" data-publish="'+esc(r.status)+'"><td><div class="admin-table-name"><strong>'+esc(r.name)+'</strong><small>'+esc(r._id)+'</small></div></td>'+tableFields(id).map(([key])=>'<td>'+esc(categoryName[r[key]]||r[key]||"—")+'</td>').join("")+(s.price?'<td class="admin-money">'+money(sale(r,id))+'</td>':"")+(s.link?'<td><span class="admin-link-state">'+(linkFor(r)?"ตั้งค่าแล้ว":"ยังไม่กำหนด")+'</span></td>':"")+'<td>'+statusPill(r.status)+'</td><td><div class="admin-row-actions">'+(id===77?button("Sync","provider-sync:"+r._id,"ghost"):"")+button(r.status===published?"ซ่อน":"เผยแพร่",embedded?"inline-status:"+id+":"+r._id:"catalog-status:"+r._id,"ghost")+(approval?"":button("แก้ไข",embedded?"inline-edit:"+id+":"+r._id:"record:"+r._id,"ghost")+button("ลบ",embedded?"inline-delete:"+id+":"+r._id:"delete:"+r._id,"ghost mock-danger"))+'</div></td></tr>').join("")+'</tbody></table></div>'+(a.length?'':'<div class="admin-empty">ยังไม่มีรายการ</div>')+'<div class="admin-table-foot"><span id="admin-filter-count">'+a.length+' รายการ</span><span>จัดการแบบจำลอง · ไม่เชื่อมต่อ Provider</span></div></section>';
}
/* Dedicated activity editor: the existing #92 catalogue is the single source for all markets. */
const eventMarkets=schemas[92].fields[0][3],eventTypes=schemas[92].fields[2][3];
const eventFilters={market:"",subject:"",type:"",status:"",q:""};
if(qaMode)window.SocialOneActivityAdminQA={reset:()=>Object.keys(eventFilters).forEach(k=>eventFilters[k]="")};
const eventSchedule=r=>D.data.ownerTools?.schedules?.[r._id]||{};
const eventIsCoupon=r=>r.type==="คูปอง"||!!r.code;
const eventState=r=>r.status!==published?r.status:withinSchedule(r)?"เผยแพร่":(couponExpired(r)||eventSchedule(r).end&&Date.parse(eventSchedule(r).end)<=Date.now())?"สิ้นสุดแล้ว":"รอเผยแพร่";
function eventSubjects(m){
 let list=m==="เติมเกม"||m==="ตลาดไอดีเกม"?rows(79).map(r=>r.name):m==="สมาชิกดิจิทัล"?rows(85).map(r=>r.platform):m==="อุปกรณ์เกมมิ่ง"?rows(84).map(r=>r.name):m==="บริการโซเชียล"?["TikTok","Facebook","Instagram","YouTube","X","Twitch","Shopee","Kick"]:["ทั่วไป"];
 return [...new Set([...list,...rows(92).filter(r=>!m||r.market===m).map(r=>r.subject)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,"th"));
}
const eventOptions=(list,selected,placeholder)=> (placeholder?'<option value="">'+esc(placeholder)+'</option>':"")+list.map(x=>'<option value="'+esc(x)+'" '+(x===selected?"selected":"")+'>'+esc(x)+'</option>').join("");
function eventPoster(r,detail=false){return window.SocialOneActivityPoster?.(r,detail)||'<div class="event-poster-placeholder">'+ico("news",24)+'</div>'}
const eventDate=s=>s?String(s).replace("T"," "):"—";
function eventDetail(r){
 const sch=eventSchedule(r);
 app.info("รายละเอียดกิจกรรม",'<div class="event-detail-poster">'+(eventIsCoupon(r)?'':eventPoster(r,true))+'</div><h3>'+esc(r.name)+'</h3>'+kv("ตลาด",r.market||"ทั่วไป")+kv("เกม / แพลตฟอร์ม / สินค้า",r.subject||"ทั่วไป")+kv("ประเภท",r.type)+kv("สถานะ",eventState(r))+kv("เริ่มแสดง",eventDate(sch.start))+kv("สิ้นสุด",eventDate(sch.end))+(eventIsCoupon(r)?kv("รหัสคูปอง",r.code)+kv("ส่วนลด",money(r.discount))+kv("หมดอายุ",r.expiry||"—"):"")+'<p class="event-description">'+esc(r.description||"—")+'</p>'+extLink(r,"เปิดลิงก์กิจกรรม")+'<div class="mock-actions">'+button("แก้ไข","inline-edit:92:"+r._id,"ghost")+'</div>');
}
function eventEdit(r){
 const v=r||{name:"",status:draft,market:eventFilters.market||"เติมเกม",subject:eventFilters.subject||"",type:eventFilters.type&&eventTypes.includes(eventFilters.type)?eventFilters.type:"กิจกรรม"};
 const schedule=eventSchedule(v);
 const body='<div class="admin-dialog-grid event-editor">'+
 field("name","ชื่อกิจกรรม","text",v.name)+field("status","สถานะการเผยแพร่","select",v.status,[draft,published,paused])+
 field("market","ตลาด","select",v.market,eventMarkets)+
 '<div class="field"><label>เกม / แพลตฟอร์ม / สินค้า</label><input data-label="subject" aria-label="เกม / แพลตฟอร์ม / สินค้า" list="event-subject-list" value="'+esc(v.subject||"")+'" placeholder="เลือกหรือกรอกชื่อ"><datalist id="event-subject-list"></datalist></div>'+
 field("type","ประเภท","select",v.type,eventTypes)+field("priority","ลำดับแสดง (มากขึ้นก่อน)","number",v.priority||0)+field("link","ลิงก์กิจกรรม (https://)","url",v.link)+
 field("start","เริ่มแสดง (เวลาท้องถิ่น)","datetime-local",schedule.start)+field("end","สิ้นสุด (เวลาท้องถิ่น)","datetime-local",schedule.end)+
 '<div class="admin-field-wide event-coupon-fields" hidden><div class="admin-dialog-grid">'+field("code","รหัสคูปอง","text",v.code)+field("discount","ส่วนลด (บาท)","number",v.discount||0)+field("expiry","วันหมดอายุคูปอง","date",v.expiry)+'</div></div>'+
 '<div class="admin-field-wide event-poster-fields"><h3>โปสเตอร์ 16:9</h3><div class="event-editor-media"><div id="event-editor-preview" class="event-detail-poster"></div><div class="event-media-controls">'+field("photo","รูปโปสเตอร์ (URL หรือ assets/)","text",/^data:image\//.test(v.photo||"")?"":v.photo)+
 '<label class="event-upload-label">เลือกรูปจากเครื่อง<input id="event-upload" type="file" accept="image/png,image/jpeg,image/webp" aria-label="อัปโหลดโปสเตอร์"></label><label class="event-library-label">ภาพจากคลังสื่อ<select id="event-media-library" aria-label="เลือกภาพจากคลังสื่อ"><option value="">เลือกภาพ</option>'+rows(95).filter(x=>assetUri(x.asset)).map(x=>'<option value="'+esc(x.asset)+'">'+esc(x.name)+'</option>').join("")+'</select></label><button type="button" class="ghost" id="event-remove-image">ใช้โปสเตอร์ตัวอย่าง</button><p class="muted mini" id="event-upload-status" role="status">เลือกภาพแนวนอน JPG, PNG, WebP</p></div></div></div>'+
 '<div class="admin-field-wide">'+field("description","รายละเอียดกิจกรรม","textarea",v.description)+'</div></div><p class="admin-form-error" role="alert"></p>';
 let uploaded=/^data:image\//.test(v.photo||"")?v.photo:"",busy=false,uploadError="",uploadGeneration=0;
 const dlg=app.dialog((r?"แก้ไข":"เพิ่ม")+"กิจกรรม",body,(data,form)=>{
  const fail=msg=>{form.querySelector(".admin-form-error").textContent=msg;return false};
  const name=String(data.name||"").trim(),subject=String(data.subject||"").trim(),coupon=data.type==="คูปอง";
  if(!coupon&&busy)return fail("กรุณารอให้โหลดรูปเสร็จ");
  if(!coupon&&uploadError)return fail(uploadError);
  if(!name)return fail("กรุณาระบุชื่อกิจกรรม");
  if(!coupon&&data.market==="เติมเกม"&&!rows(79).some(g=>g.name===subject))return fail("กรุณาเลือกชื่อเกมจากแค็ตตาล็อก");
  if(data.link&&!uri(data.link))return fail("ลิงก์ต้องเป็น HTTP หรือ HTTPS");
  if(!coupon&&data.photo&&!assetUri(data.photo))return fail("ลิงก์รูปภาพไม่ถูกต้อง");
  if(data.start&&data.end&&Date.parse(data.start)>=Date.parse(data.end))return fail("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม");
  if(coupon&&(!String(data.code||"").trim()||!(Number(data.discount)>0)))return fail("ระบุรหัสคูปองและส่วนลดมากกว่า 0");
  if(coupon&&rows(92).some(x=>x._id!==r?._id&&x.code&&String(x.code).toUpperCase()===String(data.code).trim().toUpperCase()))return fail("รหัสคูปองนี้มีอยู่แล้ว");
  const record={...v,_id:r?._id||D.uid("EV"),name,subject,market:data.market,type:data.type,priority:Math.max(0,Math.floor(Number(data.priority)||0)),status:data.status,link:uri(data.link),description:data.description,photo:coupon?"":uploaded||assetUri(data.photo),code:coupon?String(data.code).trim().toUpperCase():"",discount:coupon?price(data.discount):0,expiry:coupon?data.expiry||"":"",example:true};
  if(!commitEventChange(record,record._id,{start:data.start,end:data.end}))return fail("พื้นที่จัดเก็บไม่เพียงพอ กรุณาใช้ URL รูปภาพแทน");
  app.refresh();toast("บันทึกกิจกรรมแล้ว");
 });
 const form=dlg.querySelector("form"),f=k=>form.querySelector('[data-label="'+k+'"]'),preview=()=>{const name=f("name").value||"ชื่อกิจกรรม";form.querySelector("#event-editor-preview").innerHTML=eventPoster({...v,name,market:f("market").value,subject:f("subject").value,type:f("type").value,photo:uploaded||assetUri(f("photo").value)},true)};
 const toggle=()=>{form.querySelector(".event-coupon-fields").hidden=f("type").value!=="คูปอง";form.querySelector(".event-poster-fields").hidden=f("type").value==="คูปอง"};
 const resetImageInput=()=>{uploadGeneration++;busy=false;uploadError="";form.querySelector("#event-upload").value="";form.querySelector(".admin-form-error").textContent="";form.querySelector("#event-upload-status").textContent="พร้อมบันทึก"};
 const choices=()=>{form.querySelector("#event-subject-list").innerHTML=eventOptions(eventSubjects(f("market").value),"","")};
 f("market").addEventListener("change",()=>{f("subject").value="";choices();preview()});
 f("type").addEventListener("change",()=>{toggle();preview()});
 ["name","subject","photo"].forEach(k=>f(k).addEventListener("input",()=>{if(k==="photo"){uploaded="";resetImageInput();form.querySelector("#event-media-library").value=""}preview()}));
 form.querySelector("#event-media-library").addEventListener("change",e=>{if(e.target.value){uploaded="";resetImageInput();f("photo").value=e.target.value;preview()}});
 form.querySelector("#event-remove-image").addEventListener("click",()=>{uploaded="";resetImageInput();f("photo").value="";form.querySelector("#event-upload").value="";form.querySelector("#event-media-library").value="";form.querySelector("#event-upload-status").textContent="ใช้โปสเตอร์ตัวอย่าง";preview()});
 form.querySelector("#event-upload").addEventListener("change",async e=>{
  const file=e.target.files[0],msg=form.querySelector("#event-upload-status"),gen=++uploadGeneration;if(!file){busy=false;return}
  uploadError="";form.querySelector(".admin-form-error").textContent="";
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024){busy=false;msg.textContent=uploadError="รองรับ JPG, PNG, WebP ไม่เกิน 8 MB";e.target.value="";return}
  busy=true;msg.textContent="กำลังเตรียมโปสเตอร์…";const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();if(gen!==uploadGeneration||!form.isConnected)return;
   const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;const ctx=canvas.getContext("2d");ctx.fillStyle="#10233e";ctx.fillRect(0,0,640,360);
   const scale=Math.min(640/img.width,360/img.height);ctx.drawImage(img,(640-img.width*scale)/2,(360-img.height*scale)/2,img.width*scale,img.height*scale);
   let data=canvas.toDataURL("image/jpeg",.8);if(data.length>120000)data=canvas.toDataURL("image/jpeg",.55);if(data.length>160000)throw Error("ภาพใหญ่เกินไป");
   uploaded=data;f("photo").value="";form.querySelector("#event-media-library").value="";msg.textContent=file.name+" · พร้อมบันทึก";preview();
  }catch{if(gen===uploadGeneration){msg.textContent=uploadError="ไม่สามารถอ่านรูปนี้ได้ กรุณาเลือกใหม่";e.target.value=""}}finally{URL.revokeObjectURL(url);if(gen===uploadGeneration)busy=false}
 });
 choices();toggle();preview();
}
function activityAdminTable(embedded){
 const a=rows(92),count=kind=>a.filter(r=>eventState(r)===kind).length;
 const statusOptions=[published,draft,paused,"รอเผยแพร่","สิ้นสุดแล้ว"];
 return '<section class="panel admin-data-panel event-admin"><div class="admin-table-head"><div><h2>จัดการกิจกรรมและโปสเตอร์</h2><p class="muted">จัดการกิจกรรม สกินใหม่ ข่าว และคูปองของแต่ละตลาด</p></div>'+button("เพิ่มกิจกรรม",embedded?"inline-add:92":"add","primary")+'</div><div class="event-stats">'+[["ทั้งหมด",a.length],["เผยแพร่",count(published)],["ฉบับร่าง",count(draft)],["รอเผยแพร่",count("รอเผยแพร่")]].map(([label,n])=>'<div><span>'+label+'</span><strong>'+n+'</strong></div>').join("")+'</div><div class="event-filters"><label>ตลาด<select id="event-filter-market" aria-label="กรองตลาด">'+eventOptions(eventMarkets,eventFilters.market,"ทุกตลาด")+'</select></label><label>เกม / แพลตฟอร์ม<select id="event-filter-subject" aria-label="กรองเกมหรือแพลตฟอร์ม">'+eventOptions(eventSubjects(eventFilters.market),eventFilters.subject,"ทั้งหมด")+'</select></label><label>ประเภท<select id="event-filter-type" aria-label="กรองประเภท">'+eventOptions(eventTypes,eventFilters.type,"ทุกประเภท")+'</select></label><label>สถานะ<select id="event-filter-status" aria-label="กรองสถานะ">'+eventOptions(statusOptions,eventFilters.status,"ทุกสถานะ")+'</select></label><label class="event-search">ค้นหากิจกรรม<input type="search" id="event-filter-q" aria-label="ค้นหากิจกรรมใน Admin" placeholder="ชื่อกิจกรรม เกม หรือรหัส" value="'+esc(eventFilters.q)+'"></label>'+button("ล้างตัวกรอง","event-clear","ghost")+'</div><div class="tablewrap event-table-wrap"><table class="event-table"><thead><tr><th>โปสเตอร์ / กิจกรรม</th><th>ตลาด / เกม</th><th>ประเภท</th><th>ช่วงเวลา</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>'+a.map(r=>{const sch=eventSchedule(r),status=eventState(r),match=eventMatches(r);return '<tr data-event-row="'+esc(r._id)+'" '+(match?"":"hidden")+'><td data-col="กิจกรรม"><div class="event-name">'+(eventIsCoupon(r)?'<span class="event-coupon-thumb">'+ico("news",22)+'</span>':'<div class="event-thumb">'+eventPoster(r)+'</div>')+'<div><strong>'+esc(r.name)+'</strong><small>'+esc(r._id)+'</small></div></div></td><td data-col="ตลาด / เกม">'+esc(r.market||"ทั่วไป")+'<small>'+esc(r.subject||"ทั่วไป")+'</small></td><td data-col="ประเภท">'+esc(r.type||"กิจกรรม")+'</td><td data-col="ช่วงเวลา"><small>'+esc(sch.start?"เริ่ม "+eventDate(sch.start):"เริ่มทันที")+'</small><small>'+esc(sch.end?"ถึง "+eventDate(sch.end):"ไม่กำหนดวันสิ้นสุด")+'</small></td><td data-col="สถานะ">'+statusPill(status)+'</td><td data-col="จัดการ"><div class="admin-row-actions">'+button("ดู","event-detail:"+r._id,"ghost")+button("แก้ไข",embedded?"inline-edit:92:"+r._id:"record:"+r._id,"ghost")+button(r.status===published?"ซ่อน":"เผยแพร่",embedded?"inline-status:92:"+r._id:"catalog-status:"+r._id,"ghost")+button("ลบ",embedded?"inline-delete:92:"+r._id:"delete:"+r._id,"ghost mock-danger")+'</div></td></tr>'}).join("")+'</tbody></table></div><div id="event-empty" class="admin-empty" '+(a.some(eventMatches)?"hidden":"")+'>ไม่พบกิจกรรม</div><div class="admin-table-foot"><span id="event-filter-count">'+a.filter(eventMatches).length+' จาก '+a.length+' รายการ</span><span>ข้อมูลในเบราว์เซอร์นี้</span></div></section>';
}
function eventMatches(r){const f=eventFilters;return (!f.market||r.market===f.market)&&(!f.subject||r.subject===f.subject)&&(!f.type||r.type===f.type)&&(!f.status||eventState(r)===f.status)&&(!f.q||[r.name,r._id,r.subject,r.market,r.type,r.code].join(" ").toLowerCase().includes(f.q.trim().toLowerCase()))}
function eventFilterRefresh(){const a=rows(92),keys=new Set(a.filter(eventMatches).map(r=>r._id));document.querySelectorAll("[data-event-row]").forEach(el=>el.hidden=!keys.has(el.dataset.eventRow));const n=$("#event-filter-count");if(n)n.textContent=keys.size+" จาก "+a.length+" รายการ";const e=$("#event-empty");if(e)e.hidden=keys.size>0}
document.addEventListener("change",e=>{const k=e.target.id.replace("event-filter-","");if(!e.target.id.startsWith("event-filter-")||!(k in eventFilters))return;eventFilters[k]=e.target.value;if(k==="market"){eventFilters.subject="";$("#event-filter-subject").innerHTML=eventOptions(eventSubjects(eventFilters.market),"","ทั้งหมด")}eventFilterRefresh()});
document.addEventListener("input",e=>{if(e.target.id==="event-filter-q"){eventFilters.q=e.target.value;eventFilterRefresh()}});
R.set("event-clear",()=>{Object.keys(eventFilters).forEach(k=>eventFilters[k]="");app.refresh()});
R.set("event-detail",(b,key)=>{const r=rows(92).find(x=>x._id===key);if(r)eventDetail(r)});

const operationRoutes={17:"request",20:"report",21:"report",73:"order",74:"order",98:"ticket",63:"ticket"};
const operationConfig={
 order:{title:"คำสั่งซื้อ",key:"orders",fields:[["game","สินค้า / เกม","text"],["package","แพ็กเกจ","text"],["paid","ยอดทดสอบ (บาท)","number"],["stage","สถานะ","select",["กำลังดำเนินการ","สำเร็จ","ไม่สำเร็จ","คืนเครดิตแล้ว","ยกเลิก"]],["note","หมายเหตุผู้ดูแล","textarea"]]},
 ticket:{title:"คำร้องลูกค้า",key:"tickets",fields:[["หัวข้อ","หัวข้อ","text"],["description","รายละเอียด","textarea"],["stage","สถานะ","select",["เปิดคำร้อง","กำลังดำเนินการ","ปิดคำร้อง"]],["assignee","ผู้รับผิดชอบ","text"]]},
 request:{title:"คำขอบริการโซเชียล",key:"requests",fields:[["แพลตฟอร์ม","แพลตฟอร์ม","text"],["บริการ","บริการ","text"],["link","ลิงก์คอนเทนต์","url"],["qty","จำนวน","number"],["stage","สถานะ","select",["รอตรวจสอบ","กำลังดำเนินการ","สำเร็จ","ยกเลิก"]]]},
 report:{title:"รายการติดต่อและรายงานประกาศ",key:"reports",fields:[["listing","ประกาศ / เกม","text"],["kind","ประเภท","select",["รายงานประกาศ","ติดต่อผู้ลงประกาศ"]],["reason","รายละเอียด","textarea"],["stage","สถานะ","select",["รอตรวจสอบ","กำลังดำเนินการ","ปิดรายการ"]]]}
};
function opList(kind){return D.data[operationConfig[kind].key]||[]}
function opId(kind,r,i=0){return kind==="order"?r.id:r._id||"LEGACY-"+i}
function opView(kind,r,i){const id=opId(kind,r,i);if(kind==="order")return [id,r.items?.map(x=>x.game+" · "+x.package).join(", ")||"—",money(r.paid),r.stage||"กำลังดำเนินการ"];
 if(kind==="ticket")return [id,r.หัวข้อ||"—",r.assignee||"Support (Mock)",fileName(r)||"—",r.stage||"เปิดคำร้อง"];
 if(kind==="request")return [id,r.แพลตฟอร์ม||"—",r.บริการ||r["บริการที่เลือก"]||"—",r.qty||"—",r.stage||"รอตรวจสอบ"];
 return [id,r.listing||"—",r.kind||"รายงานประกาศ",r.reason||r["เหตุผลในการรายงาน"]||r["ข้อความถึงผู้ลงประกาศ"]||"—",r.stage||"รอตรวจสอบ"];}
// Scope attachment actions to authorized mock staff in the ticket workspace.
const ticketWorkspace=()=>state.id===98||(state.id===63&&context(63));
const ticketAllowed=()=>ticketWorkspace()&&["support","admin"].includes(ticketRole);
const ticketRoleControl=()=>'<div class="admin-ticket-role"><label for="ticket-role">สิทธิ์จำลอง</label><select id="ticket-role"><option value="support" '+(ticketRole==="support"?"selected":"")+'>เจ้าหน้าที่ Support</option><option value="admin" '+(ticketRole==="admin"?"selected":"")+'>ผู้ดูแลระบบ</option><option value="customer" '+(ticketRole==="customer"?"selected":"")+'>ลูกค้า (ไม่มีสิทธิ์)</option></select></div>';
document.addEventListener("change",e=>{if(e.target.id==="ticket-role"&&ticketWorkspace()){ticketRole=e.target.value;app.closeDialog();app.refresh()}});
if(qaMode)window.SocialOneTicketAdminQA={reset:()=>{ticketRole="support"},allowed:ticketAllowed};
const fileName=t=>typeof t?.["ไฟล์แนบ"]==="string"?t["ไฟล์แนบ"]:"";
function adminAttachment(t){
 const name=fileName(t);
 return '<section class="ticket-attachments admin-ticket-attachment"><h3>ไฟล์แนบ</h3>'+(name?'<div class="ticket-file"><span class="ticket-file-name">'+esc(name)+'</span><span class="ticket-file-status">'+(t.attachmentLocal?"แนบแล้ว":"มีเฉพาะชื่อไฟล์")+'</span></div>'+(t.attachmentLocal?'<div class="admin-ticket-file-actions">'+button("เปิดไฟล์","ticket-file-open:"+t._id,"ghost")+button("ดาวน์โหลด","ticket-file-download:"+t._id,"primary")+'</div><p class="muted mini">ไฟล์ในเบราว์เซอร์นี้เท่านั้น</p><div class="admin-file-preview" hidden></div>':'<p class="muted mini">ไม่มีเนื้อหาไฟล์จากคำร้องเดิม จึงเปิดหรือดาวน์โหลดไม่ได้</p>'):'<p class="muted mini">ไม่มีไฟล์แนบ</p>')+'</section>';
}
function ticketDetail(key){
 if(!ticketAllowed()){toast("ไม่มีสิทธิ์เข้าถึงไฟล์แนบ");return}
 const t=D.data.tickets.find(x=>x._id===key);if(!t){toast("ไม่พบคำร้อง");return}
 app.info("รายละเอียดคำร้อง",'<div class="admin-ticket-details">'+kv("เลขคำร้อง",t._id)+kv("หัวข้อ",t.หัวข้อ||"—")+kv("สถานะ",t.stage||"เปิดคำร้อง")+kv("ผู้รับผิดชอบ",t.assignee||"Support (Mock)")+'<h3>รายละเอียดปัญหา</h3><p class="ticket-file-name">'+esc(t.description||t["รายละเอียดปัญหา"]||"—")+'</p>'+adminAttachment(t)+'</div>');
}
async function ticketFile(mode,key,b){
 if(!ticketAllowed()){toast("ไม่มีสิทธิ์เข้าถึงไฟล์แนบ");return}
 const t=D.data.tickets.find(x=>x._id===key);if(!t?.attachmentLocal){toast("ไม่มีเนื้อหาไฟล์");return}
 const dialog=b.closest("dialog"),preview=dialog?.querySelector(".admin-file-preview");
 try{
  const file=await TicketFiles.get(key);
  if(!ticketAllowed()||!dialog?.open||!b.isConnected||!D.data.tickets.some(x=>x._id===key))return;
  if(!(file instanceof Blob)){toast("ไม่พบไฟล์ในเบราว์เซอร์นี้");return}
  if(mode==="download"){
   if(!qaMode){const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=fileName(t);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
   toast("ดาวน์โหลดไฟล์"+(qaMode?" (QA จำลอง)":"")+" · "+fileName(t));return
  }
  if(!preview)return;
  preview.replaceChildren();preview.hidden=false;
  if(/^text\//.test(file.type)||/\.(txt|csv|json|log|md)$/i.test(fileName(t))){
   const content=await file.slice(0,65536).text();if(!ticketAllowed()||!preview.isConnected||!dialog.open)return;
   const pre=document.createElement("pre");pre.textContent=content;preview.append(pre);
  }else if(/^image\/(png|jpeg|gif|webp|bmp)$/.test(file.type)){
   const img=document.createElement("img"),url=URL.createObjectURL(file);img.alt=fileName(t);img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;preview.append(img)
  }else preview.textContent="ไฟล์ประเภทนี้ไม่รองรับการแสดงตัวอย่างในเบราว์เซอร์ กรุณาดาวน์โหลดไฟล์";
 }catch{if(ticketAllowed())toast("ไม่สามารถอ่านไฟล์ในเบราว์เซอร์ได้")}
}
R.set("ticket-detail",(b,key)=>ticketDetail(key));
R.set("ticket-file-open",(b,key)=>ticketFile("open",key,b));
R.set("ticket-file-download",(b,key)=>ticketFile("download",key,b));
function operationsTable(kind){
 if(kind==="ticket"&&!ticketAllowed())return panel(ticketRoleControl()+'<h2>ไม่มีสิทธิ์เข้าถึงคำร้องลูกค้า</h2><p class="muted">เฉพาะเจ้าหน้าที่ Support และผู้ดูแลระบบ (จำลอง)</p>');
 const def=operationConfig[kind],a=opList(kind),heads=kind==="order"?["เลขคำสั่งซื้อ","สินค้า / แพ็กเกจ","ยอดทดสอบ","สถานะ"]:kind==="ticket"?["เลขคำร้อง","หัวข้อ","ผู้รับผิดชอบ","ไฟล์แนบ","สถานะ"]:kind==="request"?["เลขคำขอ","แพลตฟอร์ม","บริการ","จำนวน","สถานะ"]:["รหัสรายการ","ประกาศ / เกม","ประเภท","รายละเอียด","สถานะ"];
 return '<section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>'+esc(def.title)+'</h2><p class="muted">ข้อมูลตัวอย่าง · '+a.length+' รายการ</p></div>'+(kind==="ticket"?ticketRoleControl():"")+button("เพิ่มรายการ","op-add:"+kind,"primary")+'</div><div class="admin-list-tools"><div class="catalog-input">'+ico("search",18)+'<input class="localfilter" placeholder="ค้นหารายการ" aria-label="ค้นหารายการ"></div><select id="admin-status-filter" aria-label="ตัวกรองสถานะ"><option value="">ทุกสถานะ</option>'+def.fields.find(f=>f[0]==="stage")[3].map(x=>'<option>'+esc(x)+'</option>').join("")+'</select></div><div class="tablewrap"><table><thead><tr>'+[...heads,"จัดการ"].map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+a.map((r,i)=>{const v=opView(kind,r,i),key=opId(kind,r,i);return '<tr class="filteritem" data-publish="'+esc(v.at(-1))+'" data-name="'+esc(v.join(" "))+'">'+v.map((x,j)=>'<td'+(kind==="ticket"&&j===3?' class="admin-attachment-cell"':'')+'>'+(j===v.length-1?'<span class="admin-state '+(/ไม่สำเร็จ|ยกเลิก/.test(x)?"paused":/สำเร็จ|ปิด|เผยแพร่/.test(x)?"published":"draft")+'">'+esc(x)+'</span>':esc(x))+'</td>').join("")+'<td><div class="admin-row-actions">'+(kind==="ticket"?button("รายละเอียด","ticket-detail:"+key,"ghost"):"")+button("แก้ไข","op-edit:"+kind+":"+key,"ghost")+button("ลบ","op-delete:"+kind+":"+key,"ghost mock-danger")+'</div></td></tr>'}).join("")+'</tbody></table></div>'+(a.length?"":'<div class="admin-empty">ยังไม่มีรายการ · กดเพิ่มรายการได้เลย</div>')+'<div class="admin-table-foot"><span id="admin-filter-count">'+a.length+' รายการ</span><span>ข้อมูลจำลอง · ไม่ทำธุรกรรมเงินจริง</span></div></section>';
}
function opEdit(kind,key){
 if(kind==="ticket"&&!ticketAllowed()){toast("ไม่มีสิทธิ์จัดการคำร้อง");return}
 const def=operationConfig[kind],list=opList(kind),index=list.findIndex((r,i)=>opId(kind,r,i)===key),r=list[index],v=kind==="ticket"&&r?{...r,description:r.description||r["รายละเอียดปัญหา"]}:kind==="order"&&r?{...r,game:r.items?.[0]?.game,package:r.items?.[0]?.package}:r||{};
 if(kind==="order"&&r?.items?.some(x=>x.fulfillment)){app.dialog("หมายเหตุคำสั่งซื้อ",field("note","หมายเหตุผู้ดูแล","textarea",r.note),(data)=>{r.note=data.note;D.save();D.log("แก้หมายเหตุคำสั่งซื้อ",r.id);app.refresh();toast("บันทึกแล้ว")});return}
 const body='<div class="admin-dialog-grid">'+def.fields.map(([k,l,t,o])=>field(k,l,t,v[k]??(t==="select"?o[0]:t==="number"?0:""),o)).join("")+'</div>'+(kind==="order"&&r?.items?.some(x=>x.kind==="membership")?'<div class="panel"><h3>บัญชีสำหรับรับบริการสมาชิกดิจิทัล</h3>'+r.items.filter(x=>x.kind==="membership").map(x=>kv(x.package,x.recipient||"—")).join("")+'</div>':'')+(kind==="order"&&r?.items?.length>1?'<p class="muted mini">แก้รายการหลัก โดยคงรายการอื่น '+(r.items.length-1)+' รายการไว้</p>':'')+'<p class="muted mini">ข้อมูลทดสอบเท่านั้น · ไม่มีการชำระเงินหรือเรียก Provider</p><p class="admin-form-error" role="alert"></p>';
 app.dialog((r?"แก้ไข":"เพิ่ม")+def.title,body,(data,f)=>{
 if(kind==="ticket"&&!ticketAllowed())return false;
 const first=def.fields[0][0];if(!String(data[first]||"").trim()){f.querySelector(".admin-form-error").textContent="กรุณากรอก "+def.fields[0][1];return false}
 if(data.link&&!uri(data.link)){f.querySelector(".admin-form-error").textContent="ลิงก์ไม่ถูกต้อง";return false}
 const remaining=kind==="order"?r?.items?.slice(1)||[]:[],remainingTotal=remaining.reduce((a,x)=>a+Number(x.price||0),0);if(kind==="order"&&Number(data.paid)<remainingTotal){f.querySelector(".admin-form-error").textContent="ยอดทดสอบต้องไม่น้อยกว่ายอดรายการอื่น "+money(remainingTotal);return false}
 const n=kind==="order"?{...r,id:r?.id||D.uid("DEMO-SO"),items:[{...r?.items?.[0],game:data.game,package:data.package,price:price(Number(data.paid)-remainingTotal)},...remaining],paid:price(data.paid),stage:data.stage,note:data.note,date:r?.date||D.now(),example:true}:{...r,...data,_id:r?._id||D.uid("DEMO"),date:D.now(),example:true};
 if(index<0)list.unshift(n);else list[index]=n;D.save();D.log((r?"แก้ไข ":"เพิ่ม ")+def.title,opId(kind,n));app.refresh();toast("บันทึกรายการแล้ว")
 });
}
R.set("op-add",(b,arg)=>opEdit(arg));R.set("op-edit",(b,arg)=>{const [kind,key]=arg.split(":");opEdit(kind,key)});
R.set("op-delete",(b,arg)=>{const [kind,key]=arg.split(":");if(kind==="ticket"&&!ticketAllowed()){toast("ไม่มีสิทธิ์จัดการคำร้อง");return}const a=opList(kind),i=a.findIndex((r,j)=>opId(kind,r,j)===key);if(i<0)return;if(kind==="order"&&a[i].items?.some(x=>x.fulfillment)){toast("คำสั่งซื้อมีประวัติการส่งมอบ ไม่สามารถลบได้");return}const d=app.dialog("ลบรายการจำลอง",'<p>ยืนยันลบรายการ '+esc(key)+'? ประวัติ Audit จะยังคงอยู่</p><button type="button" class="primary" data-mock-confirm>ยืนยันลบ</button>');d.querySelector("[data-mock-confirm]").onclick=()=>{if(kind==="ticket"&&!ticketAllowed())return;a.splice(i,1);if(kind==="ticket")TicketFiles.remove(key).catch(()=>{});D.save();D.log("ลบรายการจำลอง",key);app.closeDialog();app.refresh();toast("ลบรายการแล้ว")}});
R.set("provider-sync",(b,arg)=>{const r=rows(77).find(x=>x._id===arg);if(!r)return;const key=D.uid("DEMO-SYNC");D.write(screens[77],{_id:key,"รหัสงาน":key,Provider:r.name,"จำนวนรายการ":"0","ผลลัพธ์":"สำเร็จ (Mock)"});toast("บันทึก Sync จำลองแล้ว · ไม่เรียก API")});
function pricing(){
 const arr=[79,80,81,83,84,85,109,110],cfg=config();
 return '<section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>กฎราคาขาย</h2><p class="muted">ตั้ง Markup และราคาขั้นต่ำแยกตามหมวด · ราคาแพ็กเกจเกมคำนวณจากราคาทุน</p></div></div><div class="admin-price-grid">'+arr.map(id=>{const c=cfg[id]||{},s=schemas[id],sample=rows(id)[0];return '<div class="admin-price-card"><div class="admin-price-title">'+ico(s.icon,22)+'<h3>'+esc(s.title)+'</h3>'+statusPill(c.enabled?published:paused)+'</div><div class="field"><label>Markup (%)</label><input type="number" min="0" step=".01" aria-label="Markup '+esc(s.title)+'" data-pricing="'+id+'" data-key="markup" value="'+esc(c.markup||0)+'"></div><div class="field"><label>ราคาขั้นต่ำ (บาท)</label><input type="number" min="0" step=".01" aria-label="ราคาขั้นต่ำ '+esc(s.title)+'" data-pricing="'+id+'" data-key="min" value="'+esc(c.min||0)+'"></div><label class="admin-price-toggle"><input type="checkbox" data-pricing="'+id+'" data-key="enabled" '+(c.enabled?"checked":"")+'> ใช้กฎราคาขาย</label><div class="admin-price-example"><span>ตัวอย่างราคาสุทธิ</span><strong data-price-example="'+id+'">'+money(sample?sale(sample,id):0)+'</strong></div></div>'}).join("")+'</div><div class="admin-form-footer">'+button("บันทึกกฎราคาทั้งหมด","save-pricing")+'<a href="#79" class="ghost">กลับจัดการแค็ตตาล็อก</a></div></section>';
}
function pendingPricing(){const result={};document.querySelectorAll("[data-pricing]").forEach(e=>{const c=result[e.dataset.pricing]??={};c[e.dataset.key]=e.type==="checkbox"?e.checked:Math.max(0,Number(e.value)||0)});return result}
document.addEventListener("input",e=>{if(!e.target.matches("[data-pricing]"))return;const cfg=pendingPricing();Object.entries(cfg).forEach(([id,c])=>{const r=rows(id)[0];const n=r?(c.enabled?Math.max(c.min,(Number(+id===80?r.cost:r.price)||0)*(1+c.markup/100)):r.price):0;const el=document.querySelector('[data-price-example="'+id+'"]');if(el)el.textContent=money(n)})});
R.set("save-pricing",()=>{D.data.pricingV1=pendingPricing();D.save();D.log("บันทึกกฎราคาขาย","ทุกหมวด");app.refresh();toast("บันทึกราคาแล้ว · มีผลในหน้าร้านจำลอง")});
function dashboard(){
 const orders=D.data.orders,tx=D.data.transactions,tickets=D.data.tickets,all=Object.keys(schemas).filter(x=>+x>=79&&+x<=85).flatMap(x=>rows(+x)),active=all.filter(x=>x.status===published).length;
 const total=orders.filter(x=>x.stage==="สำเร็จ").reduce((n,x)=>n+Number(x.paid||0),0),counts=["กำลังดำเนินการ","สำเร็จ","ไม่สำเร็จ","คืนเครดิตแล้ว"].map(x=>[x,orders.filter(o=>o.stage===x).length]);
 const metric=(label,val,icoName,link,sub)=>'<a class="stat admin-metric" href="#'+link+'"><div class="admin-metric-top"><span>'+esc(label)+'</span><i>'+ico(icoName,22)+'</i></div><strong>'+esc(val)+'</strong><small>'+esc(sub)+'</small></a>';
 const shortcuts=[79,80,81,83,84,85,109,110,88,87];
 return '<div class="admin-dashboard"><div class="admin-welcome"><div><span>SocialOne Control Center</span><h2>ภาพรวมการบริหารเว็บไซต์</h2><p>จัดการคำสั่งซื้อ แค็ตตาล็อก ราคา และการเผยแพร่จากที่เดียว</p></div><a class="primary" href="#84">'+ico("gear",19)+' จัดการสินค้า</a></div><div class="stats admin-metric-grid">'+metric("คำสั่งซื้อ",orders.length,"order",73,"รายการในระบบจำลอง")+metric("รายรับทดสอบ",money(total),"wallet",89,"เฉพาะสถานะสำเร็จ")+metric("สินค้าที่เผยแพร่",active,"game",79,"จาก "+all.length+" รายการ")+metric("คำร้องลูกค้า",tickets.length,"help",98,"คำร้องทั้งหมด")+metric("Provider",rows(77).length,"social",77,"จำลอง · ยังไม่เชื่อมต่อ")+metric("บริการโซเชียล",live(81).length,"globe",81,"รายการเผยแพร่")+'</div><div class="admin-overview-grid"><section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>สถานะคำสั่งซื้อ</h2><p class="muted">ข้อมูลจำลองปัจจุบัน</p></div><a href="#73" class="ghost">ดูทั้งหมด</a></div><div class="admin-order-chart">'+counts.map(([n,num],i)=>'<div><span>'+n+'</span><div class="admin-bar-track"><i style="--bar:'+Math.max(num?6:0,num/Math.max(1,orders.length)*100)+'%;--tone:'+["#e5a82c","#149873","#d35465","#7488a2"][i]+'"></i></div><strong>'+num+'</strong></div>').join("")+'</div></section><section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>สถานะระบบ</h2><p class="muted">การเชื่อมต่อภายนอก</p></div><a class="ghost" href="#101">รายละเอียด</a></div>'+["Web UI","24term","24Social","ชำระเงิน"].map((x,i)=>'<div class="admin-health-row"><span>'+esc(x)+'</span>'+'<span class="admin-state '+(i===0?"published":"paused")+'">'+(i===0?"พร้อมใช้งาน":"ไม่เชื่อมต่อ")+'</span>'+'</div>').join("")+'</section></div><section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>จัดการแค็ตตาล็อก</h2><p class="muted">เพิ่มและแก้ไขข้อมูลที่แสดงหน้าร้าน</p></div></div><div class="admin-shortcuts">'+shortcuts.map(id=>'<a href="#'+id+'"><span class="admin-shortcut-icon">'+ico(schemas[id]?.icon||"tag",23)+'</span><div><strong>'+esc(screens[id-1].title)+'</strong><small>'+(schemas[id]?rows(id).length+" รายการ":"กฎการคำนวณ")+'</small></div></a>').join("")+'</div></section></div>';
}
function finances(id){
 const orders=D.data.orders,total=orders.filter(o=>o.stage==="สำเร็จ").reduce((n,o)=>n+Number(o.paid||0),0),refund=orders.filter(o=>o.stage==="คืนเครดิตแล้ว").reduce((n,o)=>n+Number(o.paid||0),0);
 return '<div class="stats admin-metric-grid three">'+stat("รายรับทดสอบ",money(total),"คำสั่งซื้อสำเร็จ")+stat("คืนเครดิต",money(refund),"รายการคืนเครดิตแล้ว")+stat("ธุรกรรม",D.data.transactions.length,"ข้อมูลในเบราว์เซอร์")+'</div><section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>'+esc(id===99?"รายงานการดำเนินงาน":"รายการธุรกรรมล่าสุด")+'</h2><p class="muted">ข้อมูลปัจจุบัน · ไม่ใช่บัญชีเงินจริง</p></div><a href="#90" class="ghost">Ledger</a></div>'+ (D.data.transactions.length?D.data.transactions.slice(0,8).map(t=>kv(t.ประเภท||"รายการ",t.ยอดเครดิต||"—")).join(""):'<div class="admin-empty">ยังไม่มีธุรกรรม</div>')+'</section><div class="admin-shortcuts">'+[90,91,73].map(n=>'<a href="#'+n+'">'+ico("order",21)+'<strong>'+esc(screens[n-1].title)+'</strong></a>').join("")+'</div>';
}
const siteSettings=()=>D.data.siteSettingsV1||{};
function siteForm(id){
 const c=siteSettings(),seo=id===96,fields=seo?[["metaTitle","ชื่อเว็บไซต์สำหรับ SEO","text"],["metaDescription","คำอธิบายเว็บไซต์","textarea"],["language","ภาษาหลัก","select",["ไทย","English"]]]:[["siteName","ชื่อเว็บไซต์","text"],["headline","ข้อความหลักหน้าร้าน","text"],["tagline","คำอธิบายหน้าร้าน","textarea"],["banner","URL ภาพแบนเนอร์","text"],["support","ลิงก์ติดต่อทีมงาน","url"]];
 return '<section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>'+(seo?"ตั้งค่า SEO และภาษา":"หน้าร้านและข้อมูลทั่วไป")+'</h2><p class="muted">บันทึกและแสดงผลใน Mockup นี้</p></div><a class="ghost" href="#1">ดูหน้าร้าน</a></div><div class="admin-settings-grid">'+fields.map(([k,l,t,o])=>field(k,l,t,c[k]??(k==="language"?"ไทย":k==="siteName"?"SocialOne":""),o).replace('data-label="','data-setting-key="'+k+'" data-label="')).join("")+'</div><div class="admin-form-footer">'+button("บันทึกการตั้งค่า","save-site")+'</div></section>'+(seo?"":'<section class="panel admin-data-panel"><h2>สื่อและแบนเนอร์</h2><p class="muted">จัดเก็บลิงก์ภาพเพื่อใช้งานบนหน้าร้าน</p>'+go(95,"จัดการคลังภาพ","ghost")+'</section>');
}
R.set("save-site",()=>{const v={...siteSettings()};for(const el of document.querySelectorAll(" #main .admin-settings-grid [data-setting-key]")){v[el.dataset.settingKey]=el.value}if(v.support&&!uri(v.support)){toast("ลิงก์ติดต่อไม่ถูกต้อง");return}if(v.banner&&!assetUri(v.banner)){toast("รูปภาพต้องเป็น URL หรือไฟล์ใน assets/");return}D.data.siteSettingsV1=v;D.save();D.log("บันทึกการตั้งค่าเว็บไซต์","Mockup");app.refresh();toast("บันทึกการตั้งค่าแล้ว")});
function applySettings(){
 const c=siteSettings();
 if(c.siteName&&!context(state.id)){const link=$("#header .cyberbrand");if(link){link.classList.toggle("brand-custom",c.siteName!=="SocialOne");link.querySelector(".brand-custom-name").textContent=c.siteName;link.setAttribute("aria-label",c.siteName+" หน้าแรก");}document.title=screens[state.id-1].title+" | "+c.siteName}
 if(state.id===1){const h=$("#main .cyber-hero h1"),p=$("#main .cyber-hero .hero-copy p");if(h&&c.headline)h.textContent=c.headline;if(p&&c.tagline)p.textContent=c.tagline;const hero=$("#main .cyber-hero"),asset=assetUri(c.banner);if(hero&&asset)hero.style.backgroundImage="linear-gradient(90deg,#071b3bd9,#0b2c5750), url("+JSON.stringify(asset)+")";if(c.metaTitle)document.title=c.metaTitle+" | SocialOne"}
 const meta=document.querySelector('meta[name="description"]')||document.head.appendChild(document.createElement("meta"));meta.name="description";meta.content=c.metaDescription||"SocialOne Marketplace Mockup";
 const support=$("#site-footer .footer-contact");if(support&&uri(c.support)){support.href=uri(c.support);support.target="_blank";support.rel="noopener noreferrer"}
}
function adminSidebar(){
 if(!context(state.id))return originals.sidebar();
 const side=$("#sidebar");
 side.classList.add("cyber-sidebar");
 side.innerHTML='<div class="sidehead admin-sidehead"><span class="admin-nav-brand"><img src="assets/brand/socialone-icon.png" width="36" height="36" alt=""></span><div><strong>แผงควบคุม</strong><small>SocialOne Admin</small></div><button class="iconbtn mobilemenu" data-action="menu" aria-label="ปิดเมนู">×</button></div><div class="admin-side-search">'+ico("search",17)+'<input class="sidefilter" id="screen-search" placeholder="ค้นหาเมนูจัดการ" aria-label="ค้นหาเมนูจัดการ"></div><nav aria-label="เมนูผู้ดูแล">'+groupsAdmin.map(([name,icon,ids])=>'<details class="group admin-group" '+(ids.includes(state.id)||ids.length===1?"open":"")+'><summary>'+ico(icon,18)+'<span>'+esc(name)+'</span>'+shellChevron()+'</summary>'+ids.map(id=>'<a class="sidelink '+(id===state.id?"active":"")+'" href="#'+id+'" data-screen="'+esc(id+" "+screens[id-1].title+" "+screens[id-1].en)+'" '+(id===state.id?'aria-current="page"':'')+'>'+esc(id===72?"Dashboard":adminRouteName(id))+'</a>').join("")+'</details>').join("")+'</nav><div class="admin-side-footer"><a href="#1">'+ico("home",18)+' จัดการหน้าแรก</a><button type="button" class="admin-exit" data-action="leave-admin">ออกจากโหมดผู้ดูแล</button><a href="ui-review.html?screen=72">'+ico("grid",18)+' ตรวจทุกหน้าจอ</a></div>';
}
sidebar=adminSidebar;
header=function(){
 if(!context(state.id))return originals.header();
 document.body.dataset.admin="yes";
 $("#market-navigation").innerHTML="";
 $("#header").innerHTML='<div class="appbar"><div class="appbar-inner"><div class="appbar-identity">'+brand(72,"SocialOne Admin")+'<span class="appbar-admin-name">ศูนย์จัดการ</span></div><form id="global-search" class="appbar-search" role="search">'+ico("search",20)+'<input name="q" aria-label="ค้นหาทั่วทั้งเว็บไซต์" placeholder="ค้นหาทั่วระบบ" value="'+esc(state.search)+'" autocomplete="off"><button type="submit" aria-label="ค้นหา">ค้นหา</button></form><div class="appbar-actions"><button type="button" class="appbar-icon appbar-mobile-search" data-shell-search aria-label="เปิดช่องค้นหา">'+ico("search",20)+'</button><button type="button" class="appbar-admin-nav" data-action="menu" aria-label="เปิดเมนูจัดการระบบ">'+ico("menu",20)+'<span>จัดการ</span></button><button type="button" class="appbar-icon admin-theme-btn" data-action="theme" aria-label="สลับ Light / Dark">'+ico(state.theme==="dark"?"sun":"moon",20)+'</button><details class="appbar-menu more-menu"><summary class="appbar-more" aria-label="เมนูผู้ดูแล">'+ico("shield",20)+'<span>ผู้ดูแล</span></summary><div class="shell-popover more-popover"><div class="shell-menu-group"><div class="shell-menu-heading">Admin Preview · Mockup</div>'+shellLink(72,"Dashboard","grid")+shellLink(102,"ตั้งค่าเว็บไซต์","gear")+shellLink(1,"จัดการหน้าแรก","home")+shellAction("leave-admin","ออกจากโหมดผู้ดูแล","login")+'<a class="shell-menu-item" href="ui-review.html?screen=72">'+ico("grid",19)+'<span>ตรวจ Responsive</span></a></div></div></details></div></div></div>';
};
R.set("leave-admin",()=>{setPreview(false);app.navigate(1);toast("กลับสู่หน้าร้านทั่วไป")});
bottom=function(){if(!context(state.id))return originals.bottom();$("#bottom").innerHTML=[[72,"grid","ภาพรวม"],[73,"order","คำสั่งซื้อ"],[84,"gear","สินค้า"],[88,"tag","ราคา"],[102,"shield","ตั้งค่า"]].map(([id,icon,name])=>'<a href="#'+id+'" class="'+(id===state.id?"active":"")+'">'+ico(icon,22)+'<span>'+name+'</span></a>').join("")};
R.set("admin-page-preview",()=>{previewScreen=previewScreen===state.id?0:state.id;app.refresh()});
function syncCatalog(){
 catalogGames.splice(0,catalogGames.length,...live(79).map(r=>[r.name,r.platform||"มือถือ",r.provider||"อื่น ๆ",sale(r,79)]));
 const g=live(84);gearData.splice(0,gearData.length,...g.map(x=>x.name));selectedGear=Math.min(selectedGear,Math.max(0,g.length-1));
 const m=live(85),names=[...new Set(m.map(x=>x.platform||"อื่น ๆ"))];membershipData.splice(0,membershipData.length,...names.map(n=>originals.member.find(x=>x[0]===n)||[n,n.slice(0,2).toUpperCase(),"#164b83","#347fc5"]));
 if(!names.includes(selectedPlatform))selectedPlatform=names[0]||"";
 selectedPlan=Math.min(selectedPlan,Math.max(0,m.filter(x=>x.platform===selectedPlatform).length-1));
}
memberPlans=function(){return live(85).filter(r=>r.platform===selectedPlatform).map(r=>[r.name,sale(r,85)])};
const blankFront=(title,id)=>panel('<div class="empty"><h2>'+esc(title)+'</h2><p class="muted">ยังไม่มีรายการที่เผยแพร่</p>'+go(id,"กลับรายการ","ghost")+'</div>');
const gearOriginal=gearPage,memberOriginal=membershipPage,memberDetailOriginal=memberDetail,topupOriginal=topup,listingOriginal=listingPage;
gearPage=function(){const a=live(84);if(!a.length)return blankFront("อุปกรณ์เกมมิ่ง",1);let html=gearOriginal();let doc=document.createElement("template");doc.innerHTML=html;doc.content.querySelectorAll(".market-product").forEach((el,i)=>{const r=a[i];if(!r)return;el.dataset.price=sale(r,84);el.querySelector(".price").textContent=money(sale(r,84));el.querySelector(".product-info p").textContent=r.description||"สินค้าในแค็ตตาล็อก";if(photo(r))el.querySelector(".gear-art").outerHTML=image(r)});return doc.innerHTML};
gearDetail=function(){const r=live(84)[selectedGear];if(!r)return blankFront("ไม่พบสินค้า",22);return '<div class="split">'+panel(image(r)||gearArt(selectedGear))+panel('<h2>'+esc(r.name)+'</h2><p class="muted">'+esc(r.description||"ข้อมูลสินค้า")+'</p>'+kv("ราคา",money(sale(r,84)))+kv("ประเภท",r.category||"Gaming Gear")+kv("พันธมิตร",r.partner||"ยังไม่กำหนด")+'<div class="cta-row">'+(extLink(r)||go(25,"ดูข้อเสนอจากร้านค้า"))+go(24,"เปรียบเทียบสินค้า","ghost")+'</div>')+'</div>'};
membershipPage=function(){if(!live(85).length)return blankFront("สมาชิกดิจิทัล",1);return memberOriginal()};
memberDetail=function(){const r=live(85).filter(x=>x.platform===selectedPlatform)[selectedPlan];if(!r)return blankFront("ไม่พบแพ็กเกจ",26);return '<div class="split">'+panel((image(r)||'<div class="membership-detail-logo">'+logoTile(membershipData.find(x=>x[0]===selectedPlatform))+'</div>')+'<h2>'+esc(r.name)+'</h2><p class="muted">'+esc(r.description||"รายละเอียดแพ็กเกจ")+'</p>'+kv("ราคา",money(sale(r,85)))+kv("ระยะเวลา",r.period||"—"))+panel('<h2>รายละเอียดข้อเสนอ</h2>'+note("สั่งซื้อแพ็กเกจภายใน SocialOne (จำลอง)")+'<div class="cta-stack">'+(extLink(r)||go(28,"เปรียบเทียบแพ็กเกจ"))+go(26,"กลับไปเลือกแพ็กเกจ","ghost")+'</div>')+'</div>'};
listingCards=function(){const a=live(83).sort((a,b)=>Number(Date.parse(D.data.ownerTools?.featured?.[b._id]?.until)>Date.now())-Number(Date.parse(D.data.ownerTools?.featured?.[a._id]?.until)>Date.now()));return '<div class="listing-grid">'+a.map((r,i)=>'<article class="market-product filteritem" data-name="'+esc(r.name+" "+r.game)+'" data-listing="'+esc(r.game)+'" data-price="'+sale(r,83)+'"><div class="listing-art">'+(image(r)||gameArt(r.game||r.name))+'</div><div class="product-info">'+(Date.parse(D.data.ownerTools?.featured?.[r._id]?.until)>Date.now()?'<span class="owner-featured">ประกาศแนะนำ</span>':"")+'<h3>'+esc(r.name)+'</h3><p>'+esc(r.rank||r.description||"ประกาศ")+'</p><strong class="price">'+money(sale(r,83))+'</strong><div class="listing-actions"><a class="ghost" href="#19" data-listing-pick="'+esc(r._id)+'">รายละเอียด</a><a class="contact-btn" href="#20" data-listing-pick="'+esc(r._id)+'">ติดต่อผู้ลงประกาศ</a></div></div></article>').join("")+'</div>'};
topup=function(){
 if(!catalogGames.length)return blankFront("ยังไม่มีเกม",6);if(!catalogGames.some(g=>g[0]===state.game))state.game=catalogGames[0][0];
 const specific=live(80).filter(r=>r.game===state.game),a=specific.length?specific:live(80).filter(r=>r.game==="ทั้งหมด"||!r.game);
 if(!a.length)return blankFront("ยังไม่มีแพ็กเกจสำหรับเกมนี้",6);
 const selected=a.find(r=>r.name===state.package)||a[0];state.package=selected.name;state.price=sale(selected,80);
 const t=document.createElement("template");t.innerHTML=topupOriginal();const grid=t.content.querySelector(".package-grid");grid.innerHTML=a.map(r=>{
 const isSelected=r._id===selected._id;
 return '<button type="button" class="pkg package-card topup-package '+(isSelected?"active":"")+'" data-package="'+esc(r.name)+'" data-price="'+sale(r,80)+'" aria-pressed="'+isSelected+'"><span class="topup-pack-amount"><span class="topup-pack-label">ได้รับในเกม</span><span class="topup-pack-value">'+ico("diamond",21)+'<b>'+esc(r.name)+'</b></span></span><span class="topup-pack-payment"><span class="topup-pack-label">ราคาชำระ (บาท)</span><strong>'+money(sale(r,80))+'</strong></span><span class="topup-pack-check" aria-hidden="true">'+ico("check",14)+'</span></button>'
 }).join("");const mini=t.content.querySelector(".summary-mini");if(mini)mini.innerHTML='<span class="topup-summary-units"><small>ได้รับในเกม</small><strong id="selected-package">'+esc(state.package)+'</strong></span><span class="topup-summary-pay"><small>ยอดชำระ (บาท)</small><strong class="price" id="game-price">'+money(state.price)+'</strong></span>' ;return t.innerHTML;
};
function contentPage(s){const a=live(s.id===3?92:94);if(s.id===54||s.id===3)return titleBand(s.id===3?"โปรโมชั่น":"ข่าวสารและกิจกรรม","รายการที่เผยแพร่","news")+(a.length?'<div class="grid three">'+a.map((r,i)=>'<article class="card filteritem" data-name="'+esc(r.name)+'">'+art(r.name,i%6)+'<div class="cardbody"><h3>'+esc(r.name)+'</h3><p>'+esc(r.description||r.code||r.category||"รายละเอียด")+'</p><a class="primary" href="#'+(s.id===3?4:55)+'" data-content-id="'+esc(r._id)+'">ดูรายละเอียด</a></div></article>').join("")+'</div>':blankFront("ยังไม่มีเนื้อหา",1));const r=a.find(x=>x._id===D.data.selection.content)||a[0];return r?panel('<h2>'+esc(r.name)+'</h2><p class="muted">'+esc(r.description||"รายละเอียดตัวอย่าง")+'</p>'+(r.code?kv("คูปอง",r.code):"")+(r.expiry?kv("วันหมดอายุ",r.expiry):"")+(extLink(r,"ดูข้อมูลเพิ่มเติม")||"")+go(s.id===4?3:54,"กลับรายการ","ghost")):blankFront("ไม่มีเนื้อหา",s.id===4?3:54)}
document.addEventListener("click",e=>{const el=e.target.closest("[data-content-id]");if(el){D.data.selection.content=el.dataset.contentId;D.save()}},true);
render=function(s){
 syncCatalog();
 if(context(s.id)&&operationRoutes[s.id])return operationsTable(operationRoutes[s.id]);
 if(context(s.id)&&!admin(s.id)&&editablePages[s.id]&&previewScreen!==s.id){return (s.id===1?'<div class="pagehead"><div><h1>จัดการหน้าแรก</h1><p>ข้อมูลตัวอย่าง · จัดการได้ทันที</p></div></div>':"")+catalogTable(editablePages[s.id],false,true)}
 if(s.id===72)return dashboard();
 if(schemas[s.id])return catalogTable(s.id);
 if(s.id===82)return catalogTable(81,true);
 if(s.id===88)return pricing();
 if(s.id===96||s.id===102)return siteForm(s.id);
 if(s.id===89||s.id===99)return finances(s.id);
 if(s.id===25){const r=live(84)[selectedGear];return r?panel('<h2>ข้อเสนอ '+esc(r.name)+'</h2>'+kv("ราคา",money(sale(r,84)))+kv("ร้านค้า",r.partner||"ยังไม่กำหนด")+(extLink(r)||note("ยังไม่ได้ตั้งค่าลิงก์ร้านค้า"))+go(22,"กลับรายการ","ghost")):blankFront("ไม่พบสินค้า",22)}
 if([3,4,54,55].includes(s.id)&&(D.data.catalogContentEdited||s.id===3&&Object.keys(D.data.ownerTools?.schedules||{}).length))return contentPage(s);
 if(s.id===29)return originals.render(s).replace('class="auth-note"','class="auth-note"')+'<div class="admin-login-access"><span>'+ico("shield",21)+' สำหรับผู้ดูแลระบบ (ตัวอย่าง)</span><a href="#72" class="ghost" data-enter-admin>เปิด Admin Center</a></div>';
 return originals.render(s);
};
// Content edits are reflected by a persisted flag, including delete.
function touchContent(){D.data.catalogContentEdited=true;D.save()}

// Admin editing preserves the administration navigation on storefront routes.
const editablePages={107:109,108:110,1:79,3:92,4:92,6:79,7:80,13:81,14:81,15:81,16:81,18:83,19:83,20:83,22:84,23:84,24:84,25:84,26:85,27:85,28:85,54:94,55:94,56:94,57:94,58:94,59:94,61:94,62:94};
const pageRules=()=>D.data.pageOverridesV1??(D.data.pageOverridesV1={});
function safeLink(value){const x=String(value||"");if(/^#(?:[1-9]|[1-9]\d|10[0-9]|110)$/.test(x))return x;return uri(x)}
function editPage(id){
 const c=pageRules()[id]||{};
 app.dialog("ปรับแต่งหน้า "+screens[id-1].title,'<div class="admin-dialog-grid">'+field("title","ชื่อ / หัวข้อหน้า","text",c.title)+field("subtitle","ข้อความรอง","text",c.subtitle)+field("background","ภาพพื้นหลัง (URL หรือ assets/)","text",c.background)+field("ctaLabel","ข้อความบนปุ่ม","text",c.ctaLabel)+field("ctaLink","ลิงก์ปุ่ม (URL หรือ #หมายเลขหน้า)","text",c.ctaLink)+'</div><p class="admin-form-error" role="alert"></p>',(v,f)=>{
 const err=f.querySelector(".admin-form-error");
 if(v.background&&!assetUri(v.background)){err.textContent="ภาพพื้นหลังต้องเป็น URL หรือไฟล์ใน assets/";return false}
 if(v.ctaLink&&!safeLink(v.ctaLink)){err.textContent="ลิงก์ต้องเป็น HTTP(S) หรือ #หมายเลขหน้า";return false}
 pageRules()[id]=v;D.save();D.log("ปรับแต่งหน้าร้าน",screens[id-1].title);app.refresh();toast("บันทึกการปรับแต่งหน้านี้แล้ว");
 });
}
function applyPageOverride(id){
 const v=pageRules()[id];if(!v)return;
 const root=$("#main"),head=root.querySelector(".cyber-hero")||root.querySelector(".title-band")||root.querySelector(".so-service-top")||root.querySelector(".pagehead");
 if(!head)return;
 const h=head.querySelector("h1,h2");if(v.title&&h)h.textContent=v.title;
 const p=head.querySelector("p");if(p&&v.subtitle)p.textContent=v.subtitle;
 const asset=assetUri(v.background);if(asset){head.style.backgroundImage="linear-gradient(90deg,#10233ed9,#123a6270),url("+JSON.stringify(asset)+")";head.style.backgroundSize="cover";head.style.backgroundPosition="center";head.classList.add("custom-page-banner")}
 const u=safeLink(v.ctaLink);if(u&&v.ctaLabel){const link=head.querySelector(".hero-cta,.custom-page-cta")||document.createElement("a");link.textContent=v.ctaLabel;link.href=u;link.classList.add("primary","custom-page-cta");if(!link.isConnected)head.append(link);if(!u.startsWith("#")){link.target="_blank";link.rel="noopener noreferrer"}}
}
function getInline(id){switch(id){case 79:return rows(id).find(r=>r.name===state.game);case 80:return rows(id).find(r=>r.name===state.package&&(r.game===state.game||r.game==="ทั้งหมด"));case 81:return rows(id).find(r=>r._id===$("#so-service")?.value)||rows(id).find(r=>r._id===D.data.selection.social?.service);case 83:return rows(id).find(r=>r._id===selectedListing||r.game===selectedListing);case 84:return live(id)[selectedGear];case 85:return live(id).filter(r=>r.platform===selectedPlatform)[selectedPlan];case 92:case 94:return rows(id).find(r=>r._id===D.data.selection.content)||rows(id)[0];default:return rows(id)[0]}}
R.set("inline-add",(b,arg)=>edit(Number(arg)));
R.set("inline-edit",(b,arg)=>{const [id,key]=arg.split(":");const r=rows(+id).find(x=>x._id===key);if(r)edit(+id,r)});
R.set("inline-current",(b,arg)=>{const id=Number(arg),r=getInline(id);if(r)edit(id,r);else toast("เลือกรายการก่อนแก้ไข")});
R.set("inline-delete",(b,arg)=>{const [id,key]=arg.split(":");const r=rows(+id).find(x=>x._id===key);if(r)confirmDelete(+id,r)});
R.set("inline-status",(b,arg)=>{const [id,key]=arg.split(":");const r=rows(+id).find(x=>x._id===key);if(r){if(!setRow(+id,{...r,status:r.status===published?draft:published})){toast("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");return}app.closeDialog();app.refresh();toast("อัปเดตการเผยแพร่แล้ว")}});
R.set("page-edit",(b,arg)=>editPage(Number(arg)||state.id));
R.set("page-edit-selected",()=>editPage(Number($("#admin-page-select")?.value||1)));
R.set("page-reset-selected",()=>{const id=Number($("#admin-page-select")?.value||1);const d=app.dialog("คืนค่าหน้าเดิม","<p>ลบการปรับแต่งของหน้านี้หรือไม่?</p><button type='button' class='primary' data-mock-confirm>คืนค่า</button>");d.querySelector("[data-mock-confirm]").onclick=()=>{delete pageRules()[id];D.save();D.log("คืนค่าหน้าเว็บ",id);app.closeDialog();app.refresh();toast("คืนค่าหน้าแล้ว")}});
R.set("inline-list",(b,arg)=>{const id=Number(arg),a=rows(id);app.dialog("จัดการ "+schemas[id].title,'<div class="inline-list-modal">'+button("เพิ่มรายการ","inline-add:"+id,"primary")+a.map(r=>'<div class="inline-list-row"><div><strong>'+esc(r.name)+'</strong>'+statusPill(r.status)+'</div><div class="inline-card-actions">'+button("แก้ไข","inline-edit:"+id+":"+r._id,"ghost")+button(r.status===published?"ซ่อน":"เผยแพร่","inline-status:"+id+":"+r._id,"ghost")+button("ลบ","inline-delete:"+id+":"+r._id,"ghost mock-danger")+'</div></div>').join("")+'</div>')});
document.addEventListener("click",e=>{if(e.target.closest("[data-enter-admin]"))setPreview(true)},true);
function inlineToolbar(){
 const id=editablePages[state.id],main=$("#main");if(main.querySelector(".inline-admin-bar"))return;
 const tableMode=id&&previewScreen!==state.id&&!operationRoutes[state.id];
 const actions='<div class="inline-admin-controls">'+(operationRoutes[state.id]?"":tableMode?button("ดูตัวอย่างหน้าร้าน","admin-page-preview","ghost"):id?button("กลับตารางจัดการ","admin-page-preview","primary")+button("เพิ่ม"+schemas[id].title,"inline-add:"+id,"primary")+button("จัดการทุกรายการ","inline-list:"+id,"ghost")+(getInline(id)?button("แก้ไขรายการที่เลือก","inline-current:"+id,"ghost"):""):"")+button("ปรับแต่งหน้านี้","page-edit:"+state.id,"ghost")+'</div>';
 const bar=document.createElement("div");bar.className="inline-admin-bar";bar.innerHTML='<div class="inline-admin-label">'+ico("shield",21)+'<div><strong>โหมดผู้ดูแล · '+esc(screens[state.id-1].title)+'</strong><small>จัดการรายการทั้งหมดในหน้านี้</small></div></div>'+actions;
 const crumb=main.querySelector(".crumb");if(crumb)crumb.after(bar);else main.prepend(bar);
 main.querySelectorAll(".game-card,.market-product,.card[data-name]").forEach(el=>{
  let record=null,kind=id;
  if(el.classList.contains("game-card")){kind=79;record=rows(79).find(r=>r.name===el.dataset.name)}
  else if(kind===84)record=rows(84).find(r=>r.name===el.dataset.name);
  else if(kind===83)record=rows(83).find(r=>r._id===el.querySelector("[data-listing-pick]")?.dataset.listingPick);
  else if([92,94].includes(kind))record=rows(kind).find(r=>r.name===el.dataset.name);
  if(!record||!kind)return;
  const tools=document.createElement("div");tools.className="inline-card-actions";tools.innerHTML=button("แก้ไข","inline-edit:"+kind+":"+record._id,"ghost")+button("ซ่อน","inline-status:"+kind+":"+record._id,"ghost")+button("ลบ","inline-delete:"+kind+":"+record._id,"ghost mock-danger");el.append(tools);
 });
}
function pageControlPanel(){return '<section class="panel admin-data-panel"><div class="admin-table-head"><div><h2>ปรับแต่งหน้าร้านรายหน้า</h2><p class="muted">ชื่อ ข้อความ พื้นหลัง ภาพ และลิงก์ปุ่ม</p></div></div><div class="admin-page-selector"><select id="admin-page-select" aria-label="เลือกหน้าที่จะปรับแต่ง">'+screens.slice(0,71).map(s=>'<option value="'+s.id+'">'+esc(s.title)+'</option>').join("")+'</select>'+button("แก้ไขหน้า","page-edit-selected","primary")+button("คืนค่าเดิม","page-reset-selected","ghost")+'</div></section>'}
const oldSiteForm=siteForm;siteForm=function(id){return oldSiteForm(id)+(id===102?pageControlPanel():"")};
show=function(id){if(Number(id)!==state.id)previewScreen=0;if(admin(Number(id))&&!QA_PREVIEW)setPreview(true);if(context(Number(id))&&!QA_PREVIEW&&!qaMode)seedAdminExamples();originals.show(id);applySettings();applyPageOverride(state.id);if(context(state.id)){document.body.dataset.admin="yes";document.body.dataset.adminEdit=admin(state.id)?"no":"yes";
 const head=$("#main .pagehead");if(head&&admin(state.id)){head.querySelector(".pagehead-icon")?.remove();head.querySelector(".tag")?.remove();const h=head.querySelector("h1");if(h&&state.id===72)h.textContent="Dashboard";const p=head.querySelector(".pagehead-copy p");if(p)p.textContent=screens[state.id-1].en;}
 const crumb=$("#main .crumb");if(crumb)crumb.innerHTML='<a href="#72">Admin Center</a><span>/</span><span>'+esc(screens[state.id-1].title)+'</span>';
 $("#site-footer").innerHTML='<div class="footer-compact">'+brand(72,"SocialOne Admin")+'<span>Mockup · ข้อมูลในเบราว์เซอร์</span><button class="admin-exit" data-action="leave-admin">ออกจากโหมดผู้ดูแล</button></div>';
 $("#main").querySelectorAll(".mock-records").forEach(x=>x.closest(".panel")?.classList.add("admin-data-panel"));if(!admin(state.id)){inlineToolbar();if(operationRoutes[state.id]||editablePages[state.id]&&previewScreen!==state.id){document.body.dataset.adminTable="yes";const h=$( "#main .pagehead h1");if(h)h.textContent=adminRouteName(state.id);const p=$( "#main .pagehead p");if(p)p.textContent="ข้อมูลตัวอย่าง · จัดการได้ทันที";$( "#main .pagehead .tag")?.remove();}else delete document.body.dataset.adminTable;}else delete document.body.dataset.adminTable;
 }else{delete document.body.dataset.adminEdit;delete document.body.dataset.adminTable}};
show(state.id);
})();
