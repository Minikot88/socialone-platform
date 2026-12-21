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
