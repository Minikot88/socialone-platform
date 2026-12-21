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
