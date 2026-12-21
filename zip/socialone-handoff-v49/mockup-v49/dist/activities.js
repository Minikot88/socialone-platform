/* Activity center, using the same editable catalogue as Admin #92. */
(()=>{
"use strict";
const app=window.SocialOneMock,D=app.store,C=window.SocialOneCatalog;
const markets=[["ทั้งหมด","grid",3],["เติมเกม","game",6],["บริการโซเชียล","social",13],["ตลาดไอดีเกม","user",18],["อุปกรณ์เกมมิ่ง","gear",22],["สมาชิกดิจิทัล","crown",26],["ทั่วไป","news",1]];
const activities=()=>C.live(92).filter(r=>r.type!=="คูปอง"&&!r.code).sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0));
const market=r=>r.market||"ทั่วไป";
const subject=r=>r.subject||"ทั่วไป";
let selectedMarket="ทั้งหมด",selectedSubject="",query="";
if(qaMode)window.SocialOneActivityQA={reset(){selectedMarket="ทั้งหมด";selectedSubject="";query=""}};
const active=()=>activities().filter(r=>(selectedMarket==="ทั้งหมด"||market(r)===selectedMarket)&&(!selectedSubject||subject(r)===selectedSubject)&&(!query||[r.name,market(r),subject(r),r.type,r.description].join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase())));
const link=(label,m,s="")=>'<a class="ghost activity-link" href="#3" data-activity-market="'+esc(m)+'" data-activity-subject="'+esc(s)+'">'+ico("news",17)+esc(label)+'</a>';
const fallbackArt={
 "EV-ROV-SKIN":"assets/activity-rov-skin.webp",
 "EV-ROV-EVENT":"assets/socialone-market-games.webp",
 "EV-VAL":"assets/socialone-hero-controller.webp",
 "EV-TT":"assets/socialone-market-social.webp",
 "EV-ACCOUNT":"assets/socialone-service-game-codes.webp",
 "EV-GEAR":"assets/socialone-gaming-hero.webp",
 "EV-MEMBER":"assets/socialone-service-social-media.webp",
 "PR-0":"assets/socialone-controller-banner.webp",
 "PR-2":"assets/fantasy-hero.webp"
};
const marketArt={"เติมเกม":"assets/socialone-market-games.webp","บริการโซเชียล":"assets/socialone-market-social.webp","ตลาดไอดีเกม":"assets/socialone-service-game-codes.webp","อุปกรณ์เกมมิ่ง":"assets/socialone-gaming-hero.webp","สมาชิกดิจิทัล":"assets/socialone-service-social-media.webp"};
function posterUrl(value){const v=String(value||"");if(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=160000)return v;if(/^assets\/[a-z0-9_.-]+\.(webp|png|jpg|jpeg|gif)$/i.test(v))return v;try{const u=new URL(v);if(/^https?:$/.test(u.protocol)&&!u.username&&!u.password)return u.href}catch{}return ""}
function gameExampleArt(r){
 if(market(r)!=="เติมเกม"||subject(r)==="ทั่วไป")return "";
 const game=subject(r),shooter=/Blood Strike|Valorant|Free Fire|PUBG|Call of Duty/i.test(game);
 if(shooter)return r.type==="สกินใหม่"?"assets/activity-esports-arena.webp":"assets/socialone-hero-controller.webp";
 if(r.type==="สกินใหม่")return "assets/activity-rov-skin.webp";
 if(/Genshin|Honkai|Dragon Raja|EOS RED/i.test(game))return "assets/fantasy-hero.webp";
 return "assets/socialone-market-games.webp";
}
function poster(r,detail=false){
 const custom=posterUrl(r.photo),fallback=posterUrl(r.exampleArt)||gameExampleArt(r)||fallbackArt[r._id]||marketArt[market(r)]||"assets/socialone-signature-background.webp";
 const name=String(r.name||""),label=subject(r)==="ทั่วไป"?market(r):subject(r),headline=name.startsWith(label+" · ")?name.slice(label.length+3):name;
 const img='<img class="activity-poster-image" src="'+esc(custom||fallback)+'" data-poster-fallback="'+esc(fallback)+'" alt="'+(custom?esc("โปสเตอร์ "+r.name):"")+'" '+(detail?'fetchpriority="high"':'loading="lazy"')+' decoding="async">';
 return '<div class="activity-poster'+(custom?' activity-poster-custom':'')+'">'+img+(custom?'':'<div class="activity-poster-overlay"><span class="activity-poster-type">'+esc(label)+" · "+esc(r.type||"กิจกรรม")+'</span><strong>'+esc(headline)+'</strong></div>')+'</div>';
}
window.SocialOneActivityPoster=poster;
const schedule=r=>D.data.ownerTools?.schedules?.[r._id]||{};
const dateLabel=v=>String(v||"").replace("T"," ");
const card=r=>'<article class="activity-card"><a class="activity-poster-link" href="#4" data-event-id="'+esc(r._id)+'" aria-label="'+esc("ดูรายละเอียด "+r.name)+'">'+poster(r)+'<div class="activity-copy"><div class="activity-meta">'+esc(market(r))+' · '+esc(r.type||"กิจกรรม")+'</div><h3>'+esc(r.name)+'</h3>'+((schedule(r).end||r.expiry)?'<span class="activity-date">สิ้นสุด '+esc(dateLabel(schedule(r).end||r.expiry))+'</span>':'')+'<span class="activity-detail">ดูรายละเอียด</span></div></a></article>';
document.addEventListener("error",e=>{const img=e.target;if(!img.matches?.(".activity-poster-image")||img.dataset.fallbackApplied)return;img.dataset.fallbackApplied="1";const fallback=img.dataset.posterFallback;img.src=img.getAttribute("src")===fallback?"assets/socialone-signature-background.webp":fallback;},true);
function results(){const a=active();if(!a.length)return '<div class="panel activity-empty">ไม่มีกิจกรรมในหมวดนี้</div>';if(selectedSubject)return '<div class="activity-grid">'+a.map(card).join("")+'</div>';const by=selectedMarket==="ทั้งหมด"?market:subject;return [...new Set(a.map(by))].map(k=>'<section class="activity-group"><h3 class="activity-group-title">'+esc(k)+'</h3><div class="activity-grid">'+a.filter(r=>by(r)===k).map(card).join("")+'</div></section>').join("")}
function subjects(){return [...new Set([...(selectedSubject?[selectedSubject]:[]),...activities().filter(r=>selectedMarket==="ทั้งหมด"||market(r)===selectedMarket).map(subject)])].sort((a,b)=>a.localeCompare(b,"th"))}
function filters(){return '<div class="activity-filters"><div class="activity-tabs" role="group" aria-label="เลือกตลาด">'+markets.map(([m,i])=>'<button type="button" class="'+(m===selectedMarket?"active":"")+'" aria-pressed="'+(m===selectedMarket)+'" data-activity-filter="'+esc(m)+'">'+ico(i,18)+esc(m)+'</button>').join("")+'</div><div class="activity-controls"><label><span>'+ (selectedMarket==="เติมเกม"||selectedMarket==="ตลาดไอดีเกม"?"เกม":"เกม / แพลตฟอร์ม / สินค้า")+'</span><select id="activity-subject"><option value="">ทั้งหมด</option>'+subjects().map(s=>'<option value="'+esc(s)+'" '+(s===selectedSubject?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select></label><label><span>ค้นหากิจกรรม</span><input id="activity-search" type="search" value="'+esc(query)+'" placeholder="เช่น RoV, สกินใหม่"></label></div></div>'}
function center(){return titleBand("กิจกรรม","ข่าวอัปเดตและกิจกรรมของแต่ละตลาด","news")+filters()+'<div class="activity-heading"><h2>'+esc(selectedSubject||selectedMarket==="ทั้งหมด"&&"กิจกรรมทั้งหมด"||selectedMarket)+'</h2><span id="activity-count" class="muted">'+active().length+' รายการตัวอย่าง</span></div><div id="activity-results">'+results()+'</div>'}
function detail(){const a=activities(),r=a.find(x=>x._id===D.data.selection.activity)||(!D.data.selection.activity?a[0]:null);if(!r)return titleBand("ไม่พบกิจกรรม","กิจกรรมนี้อาจสิ้นสุดหรือถูกซ่อน","news")+link("กลับกิจกรรม","ทั้งหมด");
const m=market(r),s=subject(r),route=markets.find(x=>x[0]===m)?.[2]||1,game=m==="เติมเกม"&&C.live(79).find(x=>x.name===r.subject);
let website="";try{const u=new URL(r.link);if(/^https?:$/.test(u.protocol)&&!u.username&&!u.password)website='<a class="ghost" href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">ข้อมูลเพิ่มเติม</a>'}catch{}
return titleBand(r.name,m+" · "+s+" · "+(r.type||"กิจกรรม"),"news")+'<section class="panel activity-article">'+poster(r,true)+'<div class="activity-article-copy"><p class="activity-meta">'+esc(r.type||"กิจกรรม")+' · ข้อมูลตัวอย่าง</p><h2>รายละเอียดกิจกรรม</h2><p class="activity-description">'+esc(r.description||"ยังไม่มีรายละเอียด")+'</p>'+(schedule(r).start?'<p>เริ่ม: '+esc(dateLabel(schedule(r).start))+'</p>':'')+((schedule(r).end||r.expiry)?'<p>สิ้นสุด: '+esc(dateLabel(schedule(r).end||r.expiry))+'</p>':'')+'<div class="activity-actions">'+link("ดูทั้งหมดใน "+s,m,s==="ทั่วไป"?"":s)+(game?'<a class="primary" href="#7" data-activity-game="'+esc(game.name)+'">เติมเกม '+esc(game.name)+'</a>':'<a class="primary" href="#'+route+'">ไปยัง'+esc(m)+'</a>')+website+'</div></div></section>'}
// The homepage is a curated preview of the same published, in-schedule records.
function homeActivities(){
 const all=activities(),games=all.filter(r=>market(r)==="เติมเกม").sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0)||Number(subject(a)==="ทั่วไป")-Number(subject(b)==="ทั่วไป")),other=all.filter(r=>market(r)!=="เติมเกม");
 const chosen=[...games.slice(0,4),...other.slice(0,2)];
 for(const r of all)if(chosen.length<6&&!chosen.includes(r))chosen.push(r);
 const tiles=chosen.map(r=>'<article class="activity-card home-activity-card"><a class="activity-poster-link" href="#4" data-event-id="'+esc(r._id)+'" aria-label="'+esc("ดูรายละเอียด "+r.name)+'">'+poster(r)+'<div class="home-activity-copy"><span class="activity-meta">'+esc(market(r))+' · '+esc(r.type||"กิจกรรม")+'</span><h3>'+esc(r.name)+'</h3>'+((schedule(r).end||r.expiry)?'<span class="activity-date">สิ้นสุด '+esc(dateLabel(schedule(r).end||r.expiry))+'</span>':'')+'</div></a></article>').join("");
 return homeCarousel("home-activity","กิจกรรมเกมและอีเวนต์",3,tiles);
}
function homeCarousel(key,title,route,tiles){
 return '<section class="section home-activities '+(key==="home-activity"?"":"home-market-carousel")+'" aria-labelledby="'+key+'-title"><div class="sectionhead"><div><h2 id="'+key+'-title">'+esc(title)+'</h2></div><div class="home-activity-tools"><a href="#'+route+'" class="home-activity-all">ดูทั้งหมด</a>'+(tiles?'<button type="button" class="home-activity-arrow" data-home-activity-scroll="-1" aria-label="เลื่อนกิจกรรมไปทางซ้าย" aria-controls="'+key+'-rail" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" class="home-activity-arrow" data-home-activity-scroll="1" aria-label="เลื่อนกิจกรรมไปทางขวา" aria-controls="'+key+'-rail"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>':'')+'</div></div>'+(tiles?'<div id="'+key+'-rail" class="home-activity-rail" tabindex="0" role="region" aria-label="'+esc(title)+' เลื่อนซ้ายขวาได้">'+tiles+'</div>':'<div class="panel activity-empty">ยังไม่มีรายการที่เผยแพร่ในขณะนี้</div>')+'</section>';
}
function homeMarketCarousels(){
 const games=catalogGames.map((g,i)=>gCard(g,i)).join("");
 const art=(r,fallback)=>{const u=C.photo(r);return u?'<img class="home-market-image" src="'+esc(u)+'" loading="lazy" alt="'+esc(r.name)+'">':fallback};
 const listings=C.live(83).map(r=>'<article class="game-card home-market-card"><a href="#19" data-listing-pick="'+esc(r._id)+'" aria-label="'+esc("ดูประกาศ "+r.name)+'">'+art(r,gameArt(r.game||r.name))+'<div class="home-market-info"><h3>'+esc(r.name)+'</h3><strong>'+money(C.sale(r,83))+'</strong></div></a></article>').join("");
 const gear=C.live(84).map((r,i)=>'<article class="game-card home-market-card"><a href="#23" data-gear-pick="'+i+'" aria-label="'+esc("ดูสินค้า "+r.name)+'">'+art(r,gearArt(i))+'<div class="home-market-info"><h3>'+esc(r.name)+'</h3><strong>'+money(C.sale(r,84))+'</strong></div></a></article>').join("");
 return {games:homeCarousel("home-games","เติมเกมยอดนิยม",6,games),markets:homeCarousel("home-listings","ตลาดไอดีเกม",18,listings)+homeCarousel("home-gear","อุปกรณ์เกมมิ่ง",22,gear)};
}
// Single carousel controller: disposed before any page render.
let homeCarouselDisposers=[];
function disposeHomeCarousel(){homeCarouselDisposers.splice(0).forEach(fn=>fn())}
function initHomeCarousel(rail){
 if(!rail)return;
 const section=rail.closest(".home-activities"),prev=section.querySelector('[data-home-activity-scroll="-1"]'),next=section.querySelector('[data-home-activity-scroll="1"]');
 const controller=new AbortController(),signal=controller.signal,reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const interval=4200;
 let enabled=!reduce.matches,visible=qaMode,hover=false,pressed=false,holdUntil=0,dir=1,timer=0,observer;
 const max=()=>Math.max(0,rail.scrollWidth-rail.clientWidth);
 function sync(){
  prev.disabled=rail.scrollLeft<=2;next.disabled=rail.scrollLeft>=max()-2;
  section.dataset.autoplayEnabled=String(enabled);
 }
 const move=n=>{
  const card=rail.firstElementChild;if(!card)return;
  const step=card.getBoundingClientRect().width+(parseFloat(getComputedStyle(rail).columnGap)||0);
  rail.scrollBy({left:n*step,behavior:"auto"});sync();
 };
 function schedule(){
  clearTimeout(timer);timer=0;
  const focused=section.contains(document.activeElement)&&document.activeElement.matches(":focus-visible");
  const can=enabled&&visible&&!document.hidden&&!hover&&!pressed&&!focused&&max()>2;
  section.dataset.autoplayActive=String(can);
  if(!can||signal.aborted)return;
  timer=setTimeout(()=>{
   if(!rail.isConnected||signal.aborted)return;
   if(rail.scrollLeft>=max()-2)dir=-1;
   else if(rail.scrollLeft<=2)dir=1;
   move(dir);schedule();
  },Math.max(interval,holdUntil-Date.now()));
 }
 function manual(n){dir=n;holdUntil=Date.now()+6000;move(n);schedule()}
 function listen(el,event,fn,options={}){el.addEventListener(event,fn,{...options,signal})}
 listen(prev,"click",()=>manual(-1));listen(next,"click",()=>manual(1));

 listen(rail,"scroll",sync,{passive:true});
 listen(section,"pointerenter",e=>{if(e.pointerType==="mouse"){hover=true;schedule()}});
 listen(section,"pointerleave",e=>{if(e.pointerType==="mouse"){hover=false;schedule()}});
 listen(rail,"pointerdown",()=>{pressed=true;schedule()},{passive:true});
 const release=()=>{if(pressed){pressed=false;holdUntil=Date.now()+6000;schedule()}};
 listen(window,"pointerup",release,{passive:true});listen(window,"pointercancel",release,{passive:true});
 listen(rail,"wheel",()=>{holdUntil=Date.now()+6000;schedule()},{passive:true});
 listen(section,"focusin",schedule);listen(section,"focusout",()=>queueMicrotask(schedule));
 listen(rail,"keydown",e=>{if(e.target===rail&&["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();if(e.key==="Home"||e.key==="End"){rail.scrollTo({left:e.key==="Home"?0:rail.scrollWidth,behavior:"auto"});holdUntil=Date.now()+6000;sync();schedule()}else manual(e.key==="ArrowLeft"?-1:1)}});
 listen(window,"resize",()=>{sync();schedule()},{passive:true});
 listen(document,"visibilitychange",schedule);
 listen(reduce,"change",()=>{enabled=!reduce.matches;sync();schedule()});
 if(!qaMode&&"IntersectionObserver" in window){observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()},{threshold:.15});observer.observe(rail)}else visible=true;
 homeCarouselDisposers.push(()=>{controller.abort();observer?.disconnect();clearTimeout(timer)});
 sync();schedule();
}
function gameActivityStrip(game){
 const events=activities().filter(r=>market(r)==="เติมเกม"&&subject(r)===game);
 if(!events.length)return "";
 const tiles=events.map(r=>'<a class="game-activity-tile" href="#4" data-event-id="'+esc(r._id)+'" data-activity-game-name="'+esc(game)+'" aria-label="'+esc("ดูรายละเอียด "+r.name)+'">'+poster(r)+(r.photo?'<span class="game-activity-caption">'+esc(r.name)+'</span>':'')+'</a>').join("");
 return '<section class="game-activity-section" data-game-subject="'+esc(game)+'" aria-label="'+esc("กิจกรรมของ "+game)+'"><div class="game-activity-head"><div><h2>กิจกรรมและสกินใหม่ <span>'+esc(game)+'</span></h2><p class="muted">ตัวอย่างกิจกรรม</p></div>'+link("ดูทั้งหมด ("+events.length+")","เติมเกม",game)+'</div><div class="game-activity-rail">'+tiles+'</div></section>';
}
const prev=render;render=function(s){if(!window.SocialOneAdminPreview.active){if(s.id===3)return center();if(s.id===4)return detail()}return prev(s)};
const prevShow=show;show=function(id){disposeHomeCarousel();prevShow(id);if(document.body.dataset.admin==="yes")return;if(state.id===4)$("#main > .pagehead")?.remove();
 if(state.id===1){const main=$("#main"),old=main.querySelector(".promo-strip"),popular=main.querySelector(".home-games")?.closest(".section");if(old){old.remove();if(popular)popular.insertAdjacentHTML("beforebegin",homeActivities());else main.insertAdjacentHTML("beforeend",homeActivities());const blocks=homeMarketCarousels();if(popular)popular.outerHTML=blocks.games;else main.insertAdjacentHTML("beforeend",blocks.games);const social=[...main.querySelectorAll(".section")].find(x=>x.querySelector(".platform-strip"));if(social)social.insertAdjacentHTML("afterend",blocks.markets);else main.insertAdjacentHTML("beforeend",blocks.markets);main.querySelectorAll(".home-activity-rail").forEach(initHomeCarousel)}return;}
 const m=({6:"เติมเกม",7:"เติมเกม",13:"บริการโซเชียล",14:"บริการโซเชียล",18:"ตลาดไอดีเกม",19:"ตลาดไอดีเกม",22:"อุปกรณ์เกมมิ่ง",23:"อุปกรณ์เกมมิ่ง",26:"สมาชิกดิจิทัล",27:"สมาชิกดิจิทัล"})[state.id];if(!m)return;
 const s=state.id===7?state.game:state.id===19?(C.live(83).find(r=>r._id===selectedListing)?.game||selectedListing):state.id===27?selectedPlatform:"";
 if(state.id===7){const html=gameActivityStrip(s),main=$("#main"),banner=main.querySelector(".topup-main .game-banner");if(html){if(banner)banner.insertAdjacentHTML("afterend",html);else main.insertAdjacentHTML("afterbegin",html)}return;}
 const n=activities().filter(r=>market(r)===m&&(!s||subject(r)===s)).length;
 const bar=document.createElement("div");bar.className="activity-market-bar";bar.innerHTML=link("กิจกรรม"+(s?"ของ "+s:"ในตลาดนี้")+(n?" ("+n+")":""),m,s);
 const main=$("#main"),header=main.querySelector(".title-band,.cyber-hero,.pagehead,.so-service-top");if(header)header.after(bar);else main.prepend(bar);
};
function refreshResults(){const el=$("#activity-results");if(!el)return;el.innerHTML=results();$("#activity-count").textContent=active().length+" รายการตัวอย่าง"}
document.addEventListener("click",e=>{
 const tab=e.target.closest("[data-activity-filter]");if(tab){selectedMarket=tab.dataset.activityFilter;selectedSubject="";query="";app.refresh();return}
 const ev=e.target.closest("[data-event-id]");if(ev){D.data.selection.activity=ev.dataset.eventId;D.save();if(state.id===4){e.preventDefault();app.refresh()}return}
 const game=e.target.closest("[data-activity-game]");if(game){state.game=game.dataset.activityGame;set("so-game",state.game);return}
 const a=e.target.closest("[data-activity-market]");if(a){selectedMarket=a.dataset.activityMarket;selectedSubject=a.dataset.activitySubject||"";query="";if(state.id===3){e.preventDefault();app.refresh()}return}
 const global=e.target.closest('a[href="#3"]');if(global){selectedMarket="ทั้งหมด";selectedSubject="";query="";if(state.id===3){e.preventDefault();app.refresh()}}
},true);
document.addEventListener("change",e=>{if(e.target.id==="activity-subject"){selectedSubject=e.target.value;app.refresh()}});
document.addEventListener("input",e=>{if(e.target.id==="activity-search"){query=e.target.value;refreshResults()}});
show(state.id);
})();
