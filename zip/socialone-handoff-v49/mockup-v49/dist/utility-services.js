/* Mobile recharge / prepaid card sandbox. Catalog and checkout share existing local storage. */
(()=>{
 const app=window.SocialOneMock,D=app.store,R=app.registry,base=render;
 const selected={107:{service:"",product:"",phone:""},108:{service:"",product:"",phone:""}};
 const category=id=>id===107?109:110, kind=id=>id===107?"mobile":"prepaid";
 const C=()=>window.SocialOneCatalog;
 const products=id=>C()?.live(category(id))||[];
 const price=(r,id)=>C().sale(r,category(id));
 const title=id=>id===107?"เติมเงินมือถือ":"บัตรเติมเงิน";
 const brands=id=>[...new Set(products(id).map(r=>r.service).filter(Boolean))];
 // Original hand-drawn brand illustrations packed into a locally served sprite.
 const brandInfo=n=>{
  n=String(n||"");
  if(n.includes("ดีแทค"))return "dtac";
  if(n.includes("ทรูมูฟ"))return "true";
  if(n.includes("เอไอเอส"))return "ais";
  if(n.includes("my by NT"))return "nt";
  if(n.includes("ทรูมันนี่"))return "truemoney";
  return ({
   "Battle.net Gift Card":"battle",
   "@CASH":"acash",
   "LINE PREPAID CARD":"line",
   "PlayStation Store":"ps",
   "Razer Gold":"razer",
   "Riot Prepaid Card":"riot",
   "Roblox Gift Card":"roblox",
   "Starbucks e-Coupon":"starbucks",
   "Steam Wallet Code":"steam"
  })[n]||"generic";
 };
 const wordmark=(n,id,cl="")=>{
  const key=brandInfo(n);
  return `<span class="utility-wordmark utility-logo-art brand-${key==="generic"?(id===107?"phone":"card"):key} ${cl}" aria-hidden="true"></span>`;
 };
 window.SocialOneUtilityBrand=wordmark;
 const serviceIcon=id=>ico(id===107?"phone":"card",25);
 const choice=id=>{
  const s=selected[id],list=products(id);
  if(!list.some(r=>r.service===s.service))s.service=list[0]?.service||"";
  const rows=list.filter(r=>r.service===s.service);
  if(!rows.some(r=>r._id===s.product))s.product=rows[0]?._id||"";
  return {s,rows,current:rows.find(r=>r._id===s.product)};
 };
 function page(id){
  const mobile=id===107,{s,rows,current}=choice(id),all=brands(id);
  return `<div class="utility-view ${mobile?"utility-mobile":"utility-prepaid"}"><section class="utility-hero"><div class="utility-hero-icon">${serviceIcon(id)}</div><div><h1>${title(id)}</h1><p>${mobile?"เติมเงินและซื้อโปรเสริมให้หมายเลขมือถือ":"เลือกบัตรดิจิทัลและมูลค่าที่ต้องการ"}</p></div><a href="#50" class="ghost">${ico("order",17)} ประวัติคำสั่งซื้อ</a></section>
  <section class="panel utility-panel utility-catalog"><div class="utility-catalog-head"><div class="utility-title"><h2>เลือก${mobile?"บริการ / เครือข่าย":"ประเภทบัตร"}</h2><span class="muted">${all.length} รายการ</span></div><div class="utility-search">${ico("search",18)}<input id="utility-query" aria-label="ค้นหาบริการ" placeholder="ค้นหา${mobile?"เครือข่ายหรือโปรเสริม":"บัตรเติมเงิน"}" autocomplete="off"></div></div><div class="utility-brands" id="utility-brands">${all.map(n=>`<button type="button" class="utility-brand ${n===s.service?"selected":""}" data-utility-service="${esc(n)}" aria-pressed="${n===s.service}">${wordmark(n,id)}<strong>${esc(n)}</strong><span class="utility-tick">${n===s.service?ico("check",15):""}</span></button>`).join("")||"<p class='muted'>ยังไม่มีบริการที่เผยแพร่</p>"}</div><p id="utility-no-results" class="muted" hidden>ไม่พบรายการ</p></section>
  <div class="utility-layout"><div class="utility-main">
  ${mobile?`<section class="panel utility-panel utility-phone-panel"><h2>หมายเลขมือถือ</h2><label for="utility-phone">เบอร์โทรศัพท์ที่ต้องการเติม</label><div class="utility-phone-input">${ico("phone",19)}<input id="utility-phone" type="tel" inputmode="numeric" maxlength="10" autocomplete="off" pattern="0[0-9]{9}" placeholder="0XXXXXXXXX" value="${esc(s.phone)}"></div><p class="muted">กรอกหมายเลข 10 หลักและตรวจสอบเครือข่ายก่อนสั่งซื้อ</p></section>`:""}
  <section class="panel utility-panel utility-package-panel"><div class="utility-title"><h2>เลือก${mobile?"แพ็กเกจ":"มูลค่าบัตร"}</h2><span class="muted">${rows.length} แพ็กเกจ</span></div><div class="utility-selected-header">${wordmark(s.service,id)}<strong>${esc(s.service||"ยังไม่ได้เลือก")}</strong></div><div class="utility-packages">${rows.map(r=>`<button type="button" class="utility-package ${r._id===s.product?"selected":""}" data-utility-product="${esc(r._id)}" aria-pressed="${r._id===s.product}"><span class="utility-pack-value"><small>${mobile?"แพ็กเกจ":"มูลค่าบัตร"}</small><strong>${esc(r.name)}</strong><span class="utility-pack-check">${r._id===s.product?ico("check",14):""}</span></span><span class="utility-pack-price"><small>ราคาขาย</small><b>${money(price(r,id))}</b></span></button>`).join("")||"<p class='muted'>ยังไม่มีแพ็กเกจ</p>"}</div></section></div>
  <aside class="panel utility-panel utility-summary"><h2>สรุปรายการ</h2><div class="utility-summary-brand">${wordmark(s.service,id)}<div><strong>${esc(s.service||"ยังไม่ได้เลือก")}</strong><p class="muted">${esc(current?.name||"—")}</p></div></div>
  ${mobile?`<div class="kv"><span>หมายเลขมือถือ</span><strong id="utility-phone-summary">${esc(s.phone||"—")}</strong></div>`:""}<div class="kv"><span>มูลค่า</span><strong>${current?money(current.amount):"—"}</strong></div><div class="utility-total"><span>ยอดชำระ</span><strong>${current?money(price(current,id)):"—"}</strong></div><p id="utility-error" role="alert" class="utility-error" hidden></p><div class="utility-actions"><button type="button" class="primary" data-action="utility-buy" ${current?"":"disabled"}>เพิ่มและไปชำระเงิน</button><button type="button" class="ghost" data-action="utility-cart" ${current?"":"disabled"}>${ico("cart",18)} เพิ่มลงตะกร้า</button></div><p class="utility-note">${ico("shield",17)} แพ็กเกจและราคาเป็นตัวอย่าง · ไม่มีการเติมเงินจริงหรือจำหน่ายรหัสจริง</p></aside></div></div>`;
 }
 function error(msg){const e=$("#utility-error");if(e){e.hidden=false;e.textContent=msg} $("#utility-phone")?.focus();toast(msg)}
 function add(b,buy){
  if(![107,108].includes(state.id))return;
  const id=state.id,{s,current}=choice(id);
  const phone=String(s.phone||"").trim();
  if(id===107&&!/^0\d{9}$/.test(phone))return error("กรุณากรอกหมายเลขมือถือ 10 หลักให้ถูกต้อง");
  if(!current)return error("กรุณาเลือกแพ็กเกจ");
  const item={kind:kind(id),productId:current._id,game:current.service,package:current.name,amount:Number(current.amount),price:price(current,id),...(id===107?{phone}:{})};
  state.cart.push(item);set("so-cart",state.cart);D.data.cartCheckout={method:"qr",orderId:null};D.save();toast("เพิ่มลงตะกร้าแล้ว");if(buy)app.navigate(49);else app.refresh();
 }
 R.set("utility-buy",b=>add(b,true));R.set("utility-cart",b=>add(b,false));
 function validateCart(items){
  for(const x of items.filter(x=>["mobile","prepaid"].includes(x.kind))){
   const id=x.kind==="mobile"?107:108,r=products(id).find(r=>r._id===x.productId);
   if(!r)return "แพ็กเกจ "+x.game+" ไม่เปิดจำหน่ายแล้ว กรุณาลบจากตะกร้า";
   if(price(r,id)!==Number(x.price)||r.service!==x.game||r.name!==x.package||Number(r.amount)!==Number(x.amount))return "ข้อมูลแพ็กเกจมีการเปลี่ยนแปลง กรุณาเลือกใหม่";
   if(id===107&&!/^0\d{9}$/.test(x.phone||""))return "หมายเลขมือถือไม่ถูกต้อง";
  }
  return "";
 }
 window.SocialOneUtility={validateCart};
 render=function(s){return [107,108].includes(s.id)?page(s.id):base(s)};
 document.addEventListener("click",e=>{
  const pick=e.target.closest("[data-utility-pick]");if(pick){for(const id of [107,108]){const r=products(id).find(r=>r._id===pick.dataset.utilityPick);if(r){selected[id].service=r.service;selected[id].product=r._id}}}
  if(![107,108].includes(state.id))return;
  const svc=e.target.closest("[data-utility-service]"),pack=e.target.closest("[data-utility-product]");
  if(svc){selected[state.id].service=svc.dataset.utilityService;selected[state.id].product="";app.refresh();document.querySelector(".utility-brand.selected")?.focus({preventScroll:true})}
  if(pack){selected[state.id].product=pack.dataset.utilityProduct;app.refresh();document.querySelector(".utility-package.selected")?.focus({preventScroll:true})}
 },true);
 document.addEventListener("input",e=>{
  if(![107,108].includes(state.id))return;
  if(e.target.id==="utility-phone"){e.target.value=e.target.value.replace(/\D/g,"").slice(0,10);selected[state.id].phone=e.target.value;$("#utility-phone-summary").textContent=e.target.value||"—";$("#utility-error").hidden=true}
  if(e.target.id==="utility-query"){const q=e.target.value.toLowerCase().trim();let n=0;for(const b of document.querySelectorAll(".utility-brand")){b.hidden=!b.dataset.utilityService.toLowerCase().includes(q);if(!b.hidden)n++}$("#utility-no-results").hidden=!!n}
 });
})();
