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
