/* Isolated QA only: exercises actual controls, file decoding and storefront renderers. */
if(qaMode) (() => {
 const app=window.SocialOneMock,D=app.store,C=window.SocialOneCatalog,qa=window.SocialOneQA;
 const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],assert=(b,m)=>{if(!b)throw Error(m)};
 const click=s=>{const e=q(s);assert(e,"ไม่พบ "+s);e.click();return e};
 const change=(s,v)=>{const e=q(s);assert(e,"ไม่พบ "+s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return e};
 const fill=(k,v)=>change('dialog [data-label="'+k+'"]',v);
 const save=()=>click('dialog button[type="submit"]');
 const close=()=>click('dialog [data-mock-close]');
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const fmt=d=>new Date(d-Date.now()+Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
 const games=()=>C.live(79).map(x=>x.name);
 const key=id=>CSS.escape(id);
 const action=(type,id)=>click('[data-action="'+type+(id?':'+id:'')+'"]');
 const admin=()=>{window.SocialOneAdminPreview.set(true);app.navigate(92)};
 const user=(g)=>{window.SocialOneAdminPreview.set(false);state.game=g;app.navigate(7)};
 const row=id=>q('[data-event-row="'+key(id)+'"]');
 const tile=id=>q('.game-activity-tile[data-event-id="'+key(id)+'"]');
 const img=el=>el?.querySelector('img');
 const src=el=>img(el)?.getAttribute('src');
 const eid=el=>el.dataset.eventId;
 const visibleRows=()=>all('[data-event-row]:not([hidden])').map(e=>e.dataset.eventRow);
 const expected=(g)=>C.live(92).filter(x=>x.market==="เติมเกม"&&x.subject===g&&x.type!=="คูปอง"&&!x.code);
 const equal=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
 const checkLayout=(name,dialog=false)=>{
  const d=document.documentElement,m=q('#main');assert(d.scrollWidth<=d.clientWidth+3,name+" page overflow "+(d.scrollWidth-d.clientWidth));
  assert(m.scrollWidth<=m.clientWidth+3,name+" main overflow "+(m.scrollWidth-m.clientWidth));
  if(dialog){const el=q("dialog[open]");assert(el,name+" no dialog");const r=el.getBoundingClientRect();assert(r.left>=-2&&r.right<=innerWidth+2&&r.top>=-2&&r.bottom<=innerHeight+2,name+" modal outside viewport");assert(el.scrollWidth<=el.clientWidth+3,name+" modal overflow")}
  for(const el of all((dialog?"dialog[open]":"#main")+" :is(button.primary,button.ghost,a.primary,a.ghost)")){const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;assert(el.scrollWidth<=el.clientWidth+4&&el.scrollHeight<=el.clientHeight+4,name+" button clipped: "+el.textContent.trim());}
 };
 const ratio=(e)=>{const r=e?.getBoundingClientRect();return r&&r.height>0&&Math.abs(r.width/r.height-16/9)<.025};
 const inputFile=async(file,ready=true)=>{const dt=new DataTransfer();dt.items.add(file);const el=q("#event-upload");el.files=dt.files;el.dispatchEvent(new Event("change",{bubbles:true}));for(let i=0;i<100&&q("#event-upload-status")?.textContent.includes("กำลังเตรียม");i++)await delay(15);if(ready){assert(q("#event-upload-status").textContent.includes("พร้อมบันทึก"),"โหลดรูปไม่สำเร็จ: "+q("#event-upload-status").textContent);const im=q("#event-editor-preview img");await im.decode();assert(im.naturalWidth===640&&im.naturalHeight===360,"ภาพไม่ได้ 640×360");return im.getAttribute("src")}return q("#event-upload-status").textContent};
 let imageFiles;
 async function files(){if(imageFiles)return imageFiles;
  const webp=await fetch("assets/activity-rov-skin.webp").then(r=>r.blob()),png=await fetch("assets/gear-atlas.png").then(r=>r.blob());
  const bitmap=await createImageBitmap(webp),cv=document.createElement("canvas");cv.width=640;cv.height=360;cv.getContext("2d").drawImage(bitmap,0,0,640,360);bitmap.close();const jpeg=await new Promise(r=>cv.toBlob(r,"image/jpeg",.85));
  return imageFiles=[new File([webp],"qa-poster.webp",{type:"image/webp"}),new File([png],"qa-poster.png",{type:"image/png"}),new File([jpeg],"qa-poster.jpg",{type:"image/jpeg"})];
 }
 function create(game,name="QA Activity"){action("add");fill("name",name);fill("market","เติมเกม");fill("subject",game);fill("status","เผยแพร่");fill("description","QA content");fill("link","https://example.com/activity");}
 function checkGame(g){const records=expected(g),actual=all(".game-activity-tile");assert(equal(actual.map(eid),records.map(x=>x._id)),g+" IDs mismatch");assert(actual.every(x=>x.dataset.activityGameName===g),g+" wrong game");for(const x of actual){const r=records.find(y=>y._id===eid(x));assert(x.getAttribute("aria-label")==="ดูรายละเอียด "+r.name,g+" title mismatch");assert(ratio(x.querySelector(".activity-poster")),g+" ratio mismatch");if(r.photo)assert(src(x)===r.photo,g+" photo mismatch")}
 checkLayout("เติม "+g);return actual.length;}
 async function runHome(full=false){
  const report=[],test=async(name,fn)=>{try{qa.reset(1);const count=await fn();report.push({name,ok:true,count:count??1})}catch(e){report.push({name,ok:false,error:e.message});app.closeDialog()}};
  const home=()=>{window.SocialOneAdminPreview.set(false);app.navigate(1)};
  const cards=()=>all("#main .home-activities [data-event-id]");
  const find=id=>cards().find(a=>eid(a)===id);
  await test("หน้าแรก: โปสเตอร์ 16:9 และข้อมูลเผยแพร่",()=>{
   const live=C.live(92).filter(r=>r.type!=="คูปอง"&&!r.code),actual=cards();
   assert(actual.length===Math.min(6,live.length),"จำนวนการ์ดไม่ถูกต้อง");
   assert(actual.every(a=>live.some(r=>r._id===eid(a))&&ratio(a.querySelector(".activity-poster"))),"การ์ดผิดรายการหรือสัดส่วน");
   assert(new Set(actual.map(eid)).size===actual.length,"กิจกรรมซ้ำ");
   if(live.some(r=>r.market==="เติมเกม"))assert(live.find(r=>r._id===eid(actual[0])).market==="เติมเกม","กิจกรรมเกมไม่ได้ขึ้นก่อน");
   if(live.some(r=>r.market!=="เติมเกม"))assert(actual.some(a=>live.find(r=>r._id===eid(a)).market!=="เติมเกม"),"ไม่แสดงอีเวนต์หมวดอื่น");
   checkLayout("หน้าแรก");
   for(const first of actual){const id=eid(first),photo=src(first);find(id).click();assert(state.id===4&&src(q(".activity-article"))===photo&&D.data.selection.activity===id,"ลิงก์รายละเอียดผิด "+id);home()}
   home();click(".home-activity-all");assert(state.id===3&&q("#activity-results"),"ดูกิจกรรมทั้งหมดไม่ทำงาน");return actual.length;
  });
  await test("หน้าแรก: Carousel ซ้ายขวา + คีย์บอร์ด",()=>{
   const rail=q("#home-activity-rail"),prev=q('#home-activity-title')?.closest(".home-activities").querySelector('[data-home-activity-scroll="-1"]'),next=q('#home-activity-title')?.closest(".home-activities").querySelector('[data-home-activity-scroll="1"]');
   assert(rail&&prev&&next,"ไม่พบ Carousel หรือปุ่ม");
   assert(getComputedStyle(rail).scrollBehavior==="smooth"||matchMedia("(prefers-reduced-motion: reduce)").matches,"ไม่มี smooth scroll");
   assert(prev.disabled,"ปุ่มซ้ายต้องปิดที่จุดเริ่มต้น");
   assert(rail.scrollWidth>rail.clientWidth,"โปสเตอร์ไม่อยู่ในรางเลื่อน");
   rail.style.scrollBehavior="auto";next.click();assert(rail.scrollLeft>0&&!prev.disabled,"ปุ่มขวาไม่เลื่อน");
   prev.click();assert(rail.scrollLeft<=2&&prev.disabled,"ปุ่มซ้ายไม่กลับจุดเริ่ม");
   rail.dispatchEvent(new KeyboardEvent("keydown",{key:"End",bubbles:true}));assert(next.disabled,"จุดสิ้นสุดไม่ปิดปุ่มขวา");
   rail.dispatchEvent(new KeyboardEvent("keydown",{key:"Home",bubbles:true}));assert(prev.disabled&&rail.scrollLeft<=2,"Home ไม่กลับจุดเริ่ม");
   checkLayout("Carousel");return 0;
  });
  await test("Auto-play: ไม่มีปุ่มหยุด และพักเมื่อลากหรือชี้",()=>{
   const rail=q("#home-activity-rail"),section=rail.closest(".home-activities"),toggle=q("[data-home-activity-autoplay]");
   const isOn=()=>section.dataset.autoplayEnabled==="true",isActive=()=>section.dataset.autoplayActive==="true";
   assert(!toggle&&isOn()===!matchMedia("(prefers-reduced-motion: reduce)").matches,"ค่าเริ่มต้นผิดหรือยังมีปุ่มหยุด");
   if(!isOn())return 0;
   assert(isActive(),"ไม่เริ่มตัวจับเวลา");
   section.dispatchEvent(new PointerEvent("pointerenter",{pointerType:"mouse"}));assert(!isActive(),"ชี้แล้วไม่พัก");
   section.dispatchEvent(new PointerEvent("pointerleave",{pointerType:"mouse"}));assert(isActive(),"ออกจากสไลด์แล้วไม่เล่นต่อ");
   rail.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch"}));assert(!isActive(),"ลากแล้วไม่พัก");
   window.dispatchEvent(new PointerEvent("pointerup",{pointerType:"touch"}));assert(isActive(),"ปล่อยแล้วไม่ตั้งเวลาใหม่");
   checkLayout("Auto-play");return 0;
  });
  if(full)await test("Auto-play: ตัวจับเวลาจริงและพักเมื่อชี้",async()=>{
   const rail=q("#home-activity-rail"),section=rail.closest(".home-activities"),toggle=q("[data-home-activity-autoplay]");
   assert(!toggle,"ยังมีปุ่มหยุด");if(section.dataset.autoplayEnabled!=="true")return 0;
   rail.style.scrollBehavior="auto";const before=rail.scrollLeft;for(let i=0;i<35&&rail.scrollLeft<=before+2;i++)await delay(200);
   assert(rail.scrollLeft>before+2,"ครบเวลาแต่สไลด์ไม่เลื่อน");
   section.dispatchEvent(new PointerEvent("pointerenter",{pointerType:"mouse"}));await delay(150);const paused=rail.scrollLeft;await delay(4400);
   assert(Math.abs(rail.scrollLeft-paused)<=2,"หยุดแล้วสไลด์ยังเลื่อน");return 0;
  });
  await test("หน้าแรก: ตลาดเกม ไอดีเกม อุปกรณ์ และปุ่มทุกสไลด์",()=>{
   for(const [id,records,route,allRoute] of [["home-games",C.live(79),7,6],["home-listings",C.live(83),19,18],["home-gear",C.live(84),23,22]]){
    home();const rail=q("#"+id+"-rail");assert(rail&&rail.children.length===records.length,id+" จำนวนสินค้าผิด");
    const section=rail.closest(".home-activities"),buttons=section.querySelectorAll("[data-home-activity-scroll]"),toggle=section.querySelector("[data-home-activity-autoplay]");
    if(rail.scrollWidth>rail.clientWidth+2){rail.style.scrollBehavior="auto";buttons[1].click();assert(rail.scrollLeft>0,id+" ปุ่มขวาไม่เลื่อน");buttons[0].click();assert(rail.scrollLeft<=2,id+" ปุ่มซ้ายไม่เลื่อน");assert(!toggle,id+" ยังมีปุ่มหยุด")}
    for(let i=0;i<records.length;i++){home();const card=q("#"+id+"-rail").children[i];card.querySelector("a").click();assert(state.id===route,id+" ลิงก์สินค้า "+i+" ผิด")}
    home();q("#"+id+"-title").closest(".home-activities").querySelector(".home-activity-all").click();assert(state.id===allRoute,id+" ดูทั้งหมดไม่ทำงาน");
   }
   home();checkLayout("สไลด์ทุกตลาด");return 0;
  });
  await test("แค็ตตาล็อกเกม: เลื่อนต่อเนื่อง ค้นหา กรอง เรียง และเปิดเกม",()=>{
   app.navigate(6);const names=games(),visible=()=>all(".market-results .game-card:not(.hidden):not(.page-hidden)"),tabs=all("[data-type-filter]"),search=q(".localfilter");
   assert(equal(visible().map(x=>x.dataset.name),names),"เกมไม่ครบในหน้าเดียว");
   assert(!q("#game-pagination")&&!q(".test-notice"),"ยังมีแบ่งหน้าหรือแถบทดลอง");
   checkLayout("แค็ตตาล็อกเกม");
   change(".sorter","ชื่อ A–Z");const sorted=names.slice().sort((a,b)=>a.localeCompare(b,"en"));assert(JSON.stringify(visible().map(x=>x.dataset.name))===JSON.stringify(sorted),"เรียง A-Z ไม่ถูก");
   change(".sorter","เรียงตาม: ยอดนิยม");assert(JSON.stringify(visible().map(x=>x.dataset.name))===JSON.stringify(names),"เรียงยอดนิยมไม่ถูก");
   for(const tab of tabs.slice(1)){tab.click();const label=tab.dataset.typeFilter;const expected=label==="เกมยอดนิยม"?names.slice(0,6):label==="รายการโปรด"?names.filter(n=>state.favorites.includes(n)):C.live(79).filter(r=>r.platform===label).map(r=>r.name);assert(equal(visible().map(x=>x.dataset.name),expected),"ตัวกรองแท็บ "+label);}
   tabs[0].click();for(const facet of all("[data-facet]")){facet.click();const k=facet.dataset.facet;assert(visible().every(n=>n.dataset[k]===facet.value),"ตัวกรองไม่ตรง "+facet.value);facet.click()}
   for(const name of names){change(".localfilter",name);const card=visible().find(x=>x.dataset.name===name);assert(card,"ค้นหาไม่พบ "+name);card.querySelector("a[data-game]").click();assert(state.id===7&&state.game===name,"เปิดเกมผิด "+name);app.navigate(6)}
   change(".localfilter","QA-NO-MATCH");assert(visible().length===0&&!q("#catalog-empty").classList.contains("hidden"),"หน้าว่างไม่ถูกต้อง");
   click("[data-action='reset-filters']");assert(visible().length===names.length,"ล้างตัวกรองไม่คืนรายการ");
   const fav=visible()[0].querySelector(".heart-button"),name=visible()[0].dataset.name,was=state.favorites.includes(name);fav.click();assert(state.favorites.includes(name)!==was,"รายการโปรดไม่เปลี่ยน");q('.game-card[data-name="'+CSS.escape(name)+'"] .heart-button').click();assert(state.favorites.includes(name)===was,"รายการโปรดไม่คืนค่า");return 0;
  });
  await test("แพ็กเกจเติมเกม: เครดิต ราคา และยอดสรุป",()=>{
   user(games()[0]);const cards=all(".topup-package");assert(cards.length>0,"ไม่มีแพ็กเกจ");
   for(const card of cards){assert(card.querySelector(".topup-pack-amount b").textContent===card.dataset.package,"เครดิตไม่ตรง");assert(card.querySelector(".topup-pack-payment strong").textContent===money(Number(card.dataset.price)),"ราคาไม่ตรง");card.click();assert(card.getAttribute("aria-pressed")==="true"&&all('.topup-package[aria-pressed="true"]').length===1,"เลือกแพ็กเกจไม่ถูก");assert(q("#selected-package").textContent===card.dataset.package&&q("#game-price").textContent===money(Number(card.dataset.price)),"ยอดสรุปไม่ตรง");}
   checkLayout("แพ็กเกจเติมเกม");return 0;
  });
  await test("คำสั่งซื้อเติมเกม: ไม่แสดงกล่องคืนเครดิต",()=>{
   const o=D.order([{game:games()[0],package:"100 เครดิต",price:49,uid:"QA-UID"}],"สำเร็จ",49);app.navigate(51);
   assert(!q('[data-action="refund"]')&&!q(".order-card-actions"),"ยังแสดงกล่องขอคืนเครดิตในรายการเติมเกม");
   assert(o.stage==="สำเร็จ","สถานะคำสั่งซื้อผิด");checkLayout("ติดตามคำสั่งซื้อ");return 0;
  });
  await test("ประวัติคำสั่งซื้อ: ตาราง ค้นหา กรอง และดูรายละเอียด",()=>{
   app.navigate(50);const orders=D.data.orders.slice();const visible=()=>all(".history-row:not(.hidden)");
   assert(visible().length===orders.length&&q(".history-table"),"ตารางแสดงรายการไม่ครบ");
   checkLayout("ประวัติคำสั่งซื้อ");
   change("#history-query",orders[0].id);assert(visible().length===1,"ค้นหาเลขคำสั่งซื้อไม่ตรง");change("#history-query","");
   for(const opt of [...q("#history-status").options].slice(1)){change("#history-status",opt.value);assert(visible().length===orders.filter(o=>o.stage===opt.value).length,"กรองสถานะไม่ตรง")}
   change("#history-status","");change("#history-query","QA-NO-MATCH");assert(!visible().length&&!q("#history-empty").hidden,"ผลค้นหาว่างผิด");change("#history-query","");
   for(const order of orders){q('[data-order-pick="'+CSS.escape(order.id)+'"]').click();assert(state.id===51&&D.data.selection.order===order.id,"รายละเอียดผิด");app.navigate(50)}return 0;
  });
  await test("บริการโซเชียล: หักเครดิต ตรวจยอดไม่พอ บันทึกธุรกรรม",()=>{
   app.navigate(13);const fillOrder=()=>{change("#so-order-link","https://example.com/content");change("#so-qty","1000")};
   const n=D.data.requests.length,tx=D.data.transactions.length;state.balance=0;app.refresh();fillOrder();
   q("#so-order").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
   assert(D.data.requests.length===n&&D.data.transactions.length===tx&&state.balance===0&&state.id===13&&q("#so-feedback").textContent.includes("เครดิตไม่เพียงพอ"),"เครดิตไม่พอแต่สร้างคำขอ");
   state.balance=500;app.refresh();fillOrder();const total=Number(q("#so-summary-total").textContent.replace(/[^0-9.]/g,""));assert(total>0,"คำนวณราคาไม่ถูก");
   q("#so-order").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
   const request=D.data.requests[0],entry=D.data.transactions[0];
   assert(state.id===17&&request.paid&&request.total===total&&D.data.requests.length===n+1,"ไม่บันทึกคำขอที่ชำระแล้ว");
   assert(Math.round(state.balance*100)===50000-Math.round(total*100)&&D.data.transactions.length===tx+1&&entry.ref===request._id&&entry.ประเภท==="ชำระเงิน","ยอด Wallet หรือธุรกรรมผิด");
   checkLayout("ประวัติโซเชียล");return 0;
  });
  await test("Admin → หน้าแรก: เพิ่มภาพ/ลำดับ/ซ่อน/เผยแพร่/ลบ",()=>{
   admin();create(games()[0],"QA Home event");fill("priority",1000000);fill("photo","assets/activity-esports-arena.webp");save();
   const r=C.rows(92).find(x=>x.name==="QA Home event");assert(r,"บันทึกกิจกรรมไม่สำเร็จ");home();assert(eid(cards()[0])===r._id&&src(find(r._id))===r.photo,"กิจกรรมหรือภาพไม่อัปเดตหน้าแรก");checkLayout("หน้าแรกหลังเพิ่ม");
   admin();action("catalog-status",r._id);home();assert(!find(r._id),"กิจกรรมซ่อนยังแสดง");
   admin();action("catalog-status",r._id);home();assert(find(r._id),"เผยแพร่แล้วไม่แสดง");
   admin();action("delete",r._id);click("[data-mock-confirm]");home();assert(!find(r._id),"กิจกรรมที่ลบยังแสดง");
  });
  qa.reset(1);return report;
 }
 async function run(index=0,full=false){
  const results=[],test=async(name,fn)=>{try{const n=await fn();results.push({name,ok:true,count:typeof n==="number"?n:1})}catch(e){results.push({name,ok:false,error:e.message});app.closeDialog();}};
  qa.reset(92);const names=games(),g=names[index%names.length],next=names[(index+1)%names.length];
  await test("Admin layout + filter + modal",()=>{checkLayout("Admin");const base=C.rows(92);assert(equal(visibleRows(),base.map(x=>x._id)),"wrong initial rows");
   for(const market of [...q("#event-filter-market").options].map(o=>o.value)){change("#event-filter-market",market);assert(equal(visibleRows(),base.filter(r=>!market||r.market===market).map(r=>r._id)),"filter market "+market)}
   change("#event-filter-market","เติมเกม");change("#event-filter-subject",g);assert(equal(visibleRows(),base.filter(r=>r.market==="เติมเกม"&&r.subject===g).map(r=>r._id)),"filter game");
   change("#event-filter-type","สกินใหม่");assert(equal(visibleRows(),base.filter(r=>r.market==="เติมเกม"&&r.subject===g&&r.type==="สกินใหม่").map(r=>r._id)),"filter type");
   change("#event-filter-status","ฉบับร่าง");assert(visibleRows().length===0&&!q("#event-empty").hidden,"empty filter");action("event-clear");
   change("#event-filter-q",base[0]._id);assert(visibleRows().includes(base[0]._id),"search ID");change("#event-filter-q","NOT-FOUND-TEST");assert(!visibleRows().length,"search empty");action("event-clear");assert(visibleRows().length===base.length,"clear filters");
   action("add");checkLayout("Add",true);assert(ratio(q("#event-editor-preview .activity-poster")),"preview ratio");click('dialog button[data-mock-close]:last-child');assert(!q("dialog[open]"),"cancel fail");action("add");close();assert(!q("dialog[open]"),"close fail");
  });
  await test("เกม 12 เกม × เทียบ ID, ชื่อ, ภาพ, สัดส่วน และกิจกรรมรวม",()=>{user(names[0]);let checked=0;
   for(const name of names){const rail=all('.game-rail [data-game]').find(a=>a.dataset.game===name);assert(rail,"no rail "+name);rail.click();checked+=checkGame(name);
    const rec=expected(name)[0];if(rec){const source=src(tile(rec._id));tile(rec._id).click();assert(q(".activity-article")&&q(".activity-description").textContent===(rec.description||"ยังไม่มีรายละเอียด"),name+" detail mismatch");assert(src(q(".activity-article"))===source,name+" detail photo mismatch");checkLayout("รายละเอียด "+name);click(".activity-actions [data-activity-game]");assert(state.game===name&&tile(rec._id),name+" return link");click(".game-activity-head [data-activity-market]");assert(equal(all(".activity-poster-link").map(eid),expected(name).map(r=>r._id)),name+" center IDs mismatch");checkLayout("กิจกรรมรวม "+name);user(name);}
   }return checked;
  });
  await test("สร้าง/อัปโหลดจริง/ดู/แก้ไข/เปลี่ยนเกม/ซ่อน/เผยแพร่/ลบ",async()=>{admin();action("event-clear");const len=C.rows(92).length;create(g,"QA Uploaded");const file=(await files())[index%3],data=await inputFile(file);save();assert(!q("dialog[open]")&&C.rows(92).length===len+1,"create failed");const r=C.rows(92).find(x=>x.name==="QA Uploaded"),id=r._id;assert(r.photo===data&&src(row(id))===data,"stored photo differs");
   action("event-detail",id);assert(src(q("dialog .event-detail-poster"))===data&&q("dialog").textContent.includes("QA content"),"Admin read disagree");checkLayout("Read",true);action("inline-edit","92:"+id);assert(src(q("#event-editor-preview"))===data,"edit lost uploaded image");fill("name","QA Updated");fill("subject",next);fill("description","QA changed");save();assert(!q("dialog[open]"),"edit failed");
   user(g);assert(!tile(id),"old game still shows moved activity");user(next);assert(tile(id)&&src(tile(id))===data,"new game image missing");tile(id).click();assert(q(".activity-description").textContent==="QA changed"&&src(q(".activity-article"))===data,"detail edit mismatch");
   admin();action("catalog-status",id);user(next);assert(!tile(id),"hidden event visible");admin();action("catalog-status",id);user(next);assert(tile(id),"published event missing");
   admin();action("delete",id);close();assert(row(id),"cancel delete removed");action("delete",id);click("[data-mock-confirm]");assert(!row(id)&&C.rows(92).length===len,"delete failed");user(next);assert(!tile(id),"deleted event visible");return 1;
  });
  await test("กำหนดเวลาและสถานะ (ร่าง/หยุด/รอ/หมดอายุ)",()=>{admin();action("event-clear");create(g,"QA Schedule");fill("start",fmt(Date.now()+86400000));fill("end",fmt(Date.now()-86400000));save();assert(q("dialog[open]")&&q(".admin-form-error").textContent.includes("สิ้นสุด"),"invalid dates accepted");fill("end",fmt(Date.now()+172800000));save();const r=C.rows(92).find(x=>x.name==="QA Schedule"),id=r._id;assert(row(id).textContent.includes("รอเผยแพร่"),"future status mismatch");user(g);assert(!tile(id),"future visible");
   admin();action("record",id);fill("start",fmt(Date.now()-172800000));fill("end",fmt(Date.now()-86400000));save();assert(row(id).textContent.includes("สิ้นสุดแล้ว"),"expired status mismatch");user(g);assert(!tile(id),"expired visible");
   admin();action("record",id);fill("start",fmt(Date.now()-86400000));fill("end",fmt(Date.now()+86400000));save();user(g);assert(tile(id),"active not visible");tile(id).click();assert(q(".activity-article").textContent.includes("สิ้นสุด"),"user detail missing end time");
   for(const status of ["ฉบับร่าง","หยุดแสดง"]){admin();action("record",id);fill("status",status);save();user(g);assert(!tile(id),status+" visible")}
   admin();action("delete",id);click("[data-mock-confirm]");
  });
  await test("ข้อผิดพลาดฟอร์ม/ไฟล์ผิดชนิด/ไฟล์เสีย/ไฟล์ใหญ่/ล้างรูป/คลังสื่อ/URL",async()=>{admin();action("event-clear");create(g,"QA Image Validation");fill("subject","NOT A GAME");save();assert(q("dialog[open]")&&q(".admin-form-error").textContent.includes("เกม"),"invalid game accepted");fill("subject",g);fill("photo","javascript:alert(1)");save();assert(q("dialog[open]")&&q(".admin-form-error").textContent.includes("รูป"),"invalid image URL accepted");fill("photo","");
   for(const file of [new File(["not image"],"bad.txt",{type:"text/plain"}),new File(["bad bytes"],"corrupt.png",{type:"image/png"}),new File([new Uint8Array(8*1024*1024+1)],"large.png",{type:"image/png"})]){await inputFile(file,false);save();assert(q("dialog[open]"),"บันทึกไฟล์ไม่ถูกต้องได้ "+file.name);click("#event-remove-image");}
   const file=(await files())[(index+1)%3];await inputFile(file);click("#event-remove-image");assert(!src(q("#event-editor-preview")).startsWith("data:"),"remove upload failed");const option=q("#event-media-library option:nth-child(2)").value;change("#event-media-library",option);assert(src(q("#event-editor-preview"))===option,"media library failed");fill("photo","assets/activity-esports-arena.webp");assert(src(q("#event-editor-preview"))==="assets/activity-esports-arena.webp","URL preview failed");close();assert(!C.rows(92).some(x=>x.name==="QA Image Validation"),"cancel saved");
  });
  await test("คูปอง: ตรวจรหัสซ้ำ, ส่วนลด, หมดอายุ, ไม่ปนกิจกรรม",()=>{admin();action("event-clear");create(g,"QA Coupon");fill("type","คูปอง");assert(!q(".event-coupon-fields").hidden&&q(".event-poster-fields").hidden,"coupon fields");
   fill("code","QA-COUPON");fill("discount",0);save();assert(q("dialog[open]"),"zero coupon accepted");fill("discount",20);fill("expiry",fmt(Date.now()-86400000*2).slice(0,10));save();const r=C.rows(92).find(x=>x.name==="QA Coupon");assert(r,"coupon missing");assert(row(r._id).textContent.includes("สิ้นสุดแล้ว"),"expired coupon status mismatch");assert(C.coupon("QA-COUPON")===0,"expired coupon redeemable");user(g);assert(!tile(r._id),"coupon in poster");admin();create(g,"QA Duplicate");fill("type","คูปอง");fill("code","QA-COUPON");fill("discount",20);save();assert(q("dialog[open]")&&q(".admin-form-error").textContent.includes("มีอยู่แล้ว"),"duplicate code accepted");close();action("delete",r._id);click("[data-mock-confirm]");
  });
  if(full)await test("ทุกแถว: ดู/แก้ไข/ซ่อน/เผยแพร่/ลบ/ยกเลิก",()=>{qa.reset(92);const base=C.rows(92).map(r=>r._id);let count=0;for(const id of base){action("event-detail",id);assert(q("dialog[open]"),"read "+id);close();action("record",id);assert(q("dialog[open]"),"edit "+id);close();action("catalog-status",id);assert(!C.live(92).some(r=>r._id===id),"hide "+id);action("catalog-status",id);assert(C.live(92).some(r=>r._id===id),"publish "+id);action("delete",id);close();assert(row(id),"cancel delete "+id);action("delete",id);click("[data-mock-confirm]");assert(!row(id),"delete "+id);count+=6}return count;});
  qa.reset(92);return results;
 }
 window.SocialOneActivityAudit={run,runHome};
})();
