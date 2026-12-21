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
