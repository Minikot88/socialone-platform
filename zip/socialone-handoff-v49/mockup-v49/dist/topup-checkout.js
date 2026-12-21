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
