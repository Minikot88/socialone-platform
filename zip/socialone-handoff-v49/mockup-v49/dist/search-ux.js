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
