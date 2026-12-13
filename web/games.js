const games = (() => {
  const prefix='game-';
  const endpoints={
    'game-store':'game-store','game-history':'game-history','game-admin-catalog':'admin/game-catalog',
    'game-admin-provider':'admin/game-provider','game-admin-orders':'admin/game-orders'
  };
  const stateLabel={pending:'กำลังดำเนินการ',success:'สำเร็จ',canceled:'ยกเลิกและคืนเครดิต',
    held_no_spend_guarantee:'พักรายการ · ยังล็อคยอดจ่ายไม่ได้',paid:'ชำระแล้ว · รอตรวจสอบ'};
  const empty='<p class="empty">ยังไม่มีรายการ</p>';
  const textField=(name,label,attributes='')=>'<label class="field">'+e(label)+'<input name="'+name+'" '+attributes+'></label>';
  const options=pairs=>pairs.map(([value,label])=>'<option value="'+e(value)+'">'+e(label)+'</option>').join('');
  const select=(name,label,choices)=>'<label class="field">'+e(label)+'<select name="'+name+'" aria-label="'+e(label)+'">'+options(choices)+'</select></label>';
  const button=(label,attrs='')=>'<button class="btn" '+attrs+'>'+e(label)+'</button>';
  const rows=(headers,data)=>data.length ? table(headers,data.map(items=>'<tr>'+items.map(x=>'<td>'+e(x??'—')+'</td>').join('')+'</tr>').join('')) : empty;
  const form=(route,body,label)=>'<form data-game-api="'+e(route)+'">'+body+'<p class="error" role="alert"></p>'+button(label,'type="submit"')+'</form>';
  const hidden=(name,value)=>'<input type="hidden" name="'+name+'" value="'+e(value)+'">';
  const moneyField=(name,label)=>textField(name,label,'type="number" min="0" max="100000" step="0.01" required');
  const packageName=p=>p.name+' · '+money(p.retail);
  const formTitles={'game-store':'เติมเกม','game-history':'ประวัติเติมเกม','game-admin-catalog':'จัดการเกมและแพ็กเกจ',
    'game-admin-provider':'Provider · 24TERM','game-admin-orders':'จัดการออเดอร์เติมเกม'};

  function open() {
    if (!Object.hasOwn(endpoints,page) || !permittedPage(page)) return false;
    const current=page;
    layout(heading(formTitles[current],current==='game-store'?'TEST MODE · ใช้เครดิตทดสอบ':'')+
      '<section id="game-content"><p class="loading" role="status">กำลังโหลด…</p></section>');
    const root=document.querySelector('#game-content');
    api(endpoints[current]).then(result=>{
      if (!root.isConnected) return;
      if (current==='game-store') catalog(root,result.games);
      if (current==='game-history'||current==='game-admin-orders') history(root,result.orders,result.provider_ledger||[],result.discrepancies||[],result.review_queue||[],result.finance_totals);
      if (current==='game-admin-catalog') root.innerHTML=adminCatalog(result);
      if (current==='game-admin-provider') root.innerHTML=provider(result);
    }).catch(error=>{
      if(root.isConnected)root.innerHTML=panel('โหลดข้อมูลไม่สำเร็จ','<p role="alert">'+e(error.message)+'</p>'+
        button('ลองอีกครั้ง','data-page="'+e(current)+'"'));
    });
    return true;
  }

  function catalog(root,items) {
    const categories=[...new Set(items.map(game=>game.category).filter(Boolean))].sort();
    root.innerHTML=panel('เลือกเกม','<div class="formrow">'+
      textField('game-search','ค้นหาเกม','type="search" placeholder="ชื่อเกม"')+
      select('game-category','หมวดหมู่',[['','ทั้งหมด'],...categories.map(item=>[item,item])])+
      select('game-popular','การแสดงผล',[['','ทุกเกม'],['1','ยอดนิยม']])+'</div>'+
      '<div class="game-grid" data-game-grid></div>')+'<div data-game-detail></div>';
    const search=root.querySelector('[name=game-search]');
    const grid=root.querySelector('[data-game-grid]');
    const draw=()=>{
      const needle=search.value.trim().toLowerCase();
      const category=root.querySelector('[name=game-category]').value;
      const popular=root.querySelector('[name=game-popular]').value;
      grid.innerHTML=items.filter(game=>game.name.toLowerCase().includes(needle)&&
        (!category||game.category===category)&&(!popular||game.popular)).map(game=>'<article class="game-card">'+
        (game.image?'<img class="game-image" loading="lazy" referrerpolicy="no-referrer" src="'+e(game.image)+'" alt="">':
          '<span class="game-symbol" aria-hidden="true">'+e(game.name[0])+'</span>')+'<h3>'+e(game.name)+'</h3><p>'+
        [game.source==='mock'?'เกมตัวอย่าง':null,game.category,game.popular?'ยอดนิยม':null,
          game.packages.length+' แพ็กเกจ'].filter(Boolean).map(e).join(' · ')+'</p>'+
        button('เลือก '+game.name,'type="button" data-game-pick="'+game.id+'"')+'</article>').join('')||empty;
    };
    draw();
    root.addEventListener('input',event=>{if(event.target.name.startsWith('game-'))draw();});
    grid.addEventListener('click',event=>{
      const choice=event.target.closest('[data-game-pick]');
      if (!choice) return;
      const game=items.find(item=>item.id===Number(choice.dataset.gamePick));
      const detail=root.querySelector('[data-game-detail]');
      detail.innerHTML=panel(game.name,'<p>'+e(game.description)+'</p>'+form('game-order',
        select('package_id','แพ็กเกจ',game.packages.map(p=>[p.id,packageName(p)]))+
        textField('uid','UID ผู้เล่น','required maxlength="50" autocomplete="off"')+
        textField('coupon','คูปอง','maxlength="40" autocomplete="off"')+
        hidden('reference',id())+'<p class="notice">ตรวจ UID และยอดเครดิตทดสอบก่อนยืนยัน</p>','ตรวจสอบรายการเติมเกม'));
      detail.querySelector('form').game=game;
      detail.querySelector('select').focus();
    });
  }

  function history(root,items,providerLedger,discrepancies,reviewQueue,finance) {
    root.innerHTML=panel('รายการเติมเกม',textField('history-search','ค้นหาเกมหรือเลขรายการ','type="search"')+
      select('status','สถานะ',[['','ทั้งหมด'],...Object.entries(stateLabel)])+
      textField('since','ตั้งแต่วันที่','type="date"')+'<div data-history-results></div>')+(user.role==='admin'&&hasPermission('finance') ? panel('รายการ Provider ที่สังเกต · QA ทดสอบเท่านั้น',rows(['รายการ','ประเภท','ยอด','สกุลเงิน','เวลา'],providerLedger.map(row=>[row.order_id,row.kind,row.amount,row.currency,row.created]))) + panel('รายการต้องกระทบยอด',rows(['รายการ','เหตุผล','คาดไว้ THB','จริง THB'],discrepancies.map(x=>[x.id,x.reason,x.expected,x.actual]))) : '');
    if(finance)root.insertAdjacentHTML('afterbegin',panel('สรุปการเงินเติมเกม',rows(['รายการ','ยอด'],[
      ['รายได้จำลองจากรายการสำเร็จ',money(finance.demo_revenue)],['กำไรจำลอง',finance.demo_profit_thb+' THB'],
      ['เครดิตทดสอบคืนลูกค้า',money(finance.demo_refunds)],['ต้นทุน Provider ที่สังเกต · QA ทดสอบเท่านั้น',finance.provider_debit_thb+' THB'],
      ['ยอดคืน Provider ที่สังเกต · QA ทดสอบเท่านั้น',finance.provider_refund_thb+' THB']])));
    if(user.role==='admin')root.insertAdjacentHTML('beforeend',panel('คิวตรวจสอบ',
      rows(['รายการ','สถานะคิว','ครั้งที่ตรวจ','เวลาที่ครบกำหนด'],reviewQueue.map(x=>[
        x.order_id,x.state,x.attempts,x.deadline?new Date(x.deadline*1000).toISOString():null]))));
    const results=root.querySelector('[data-history-results]');
    function draw() {
      const query=root.querySelector('[name=history-search]').value.trim().toLowerCase();
      const status=root.querySelector('[name=status]').value;
      const date=root.querySelector('[name=since]').value;
      const filtered=items.filter(row=>(!status||row.status===status)&&(!date||row.created.slice(0,10)>=date)&&
        (!query||String(row.id).includes(query)||row.game_name.toLowerCase().includes(query)));
      results.innerHTML=filtered.length ? table(['เลขรายการ','เกม','แพ็กเกจ','โหมด','ยอด','สถานะ','วันที่',''],
        filtered.map(row=>'<tr>'+[row.id,row.game_name,row.package_name,row.mode,money(row.retail),
          (stateLabel[row.status]||row.status)+(row.poll_state?' · '+row.poll_state:''),row.created].map(value=>'<td>'+e(value)+'</td>').join('')+
          '<td>'+button('รายละเอียด','type="button" data-game-order="'+row.id+'"')+'</td></tr>').join('')) : empty;
    }
    draw();
    root.addEventListener('input',draw);
    results.addEventListener('click',async event=>{
      const selected=event.target.closest('[data-game-order]');
      if(!selected)return;
      try {
        const {order,events,approval=[],provider}=await api('game-order-detail?id='+selected.dataset.gameOrder);
        const operations=user.role==='admin'&&order.mode==='MOCK'&&order.status==='pending' ? form('admin/game-finalize',
          hidden('id',order.id)+select('status','ผลจำลอง',[['success','สำเร็จ'],['canceled','ยกเลิกและคืนเครดิต']]),'บันทึกผลจำลอง') : '';
        const help=user.role==='customer'?button('เปิดคำร้อง','type="button" data-game-support="'+order.id+'"'):'';
        dialog('<h2>รายการเติมเกม #'+order.id+'</h2><p>'+e(order.game_name)+' · '+e(order.package_name)+
          '</p><div class="game-receipt"><p>UID '+e(order.uid)+' · '+e(order.mode)+' · '+money(order.retail)+'</p>'+
          '<p>เลขอ้างอิง '+e(order.reference)+'</p><p>'+e(order.created)+' UTC</p>'+
          (order.coupon?'<p>คูปอง '+e(order.coupon)+'</p>':'')+
          (approval.length?'<p>วงเงินอนุมัติ '+e(approval[0].cap)+' THB · ยอด Provider '+e(approval[0].balance??'—')+' THB</p>':'')+
          (provider?'<p>ต้นทุน Provider '+e(provider.price??'—')+' THB · '+e(provider.provider_status)+'</p>':'')+
          rows(['สถานะ','เวลา (UTC)'],events.map(x=>[stateLabel[x.status]||x.status,x.created]))+
          '</div>'+operations+help+button('พิมพ์สรุปรายการ','type="button" data-game-print')+
          '<button data-action="close" class="btn secondary">ปิด</button>');
      } catch(error) {toast(error.message);}
    });
  }

  function adminCatalog(data) {
    const mayReview=hasPermission('roles');
    const entries=data.packages.map(p=>{
      const pricing=hasPermission('finance')?form('admin/game-price',hidden('id',p.id)+select('mode','วิธีคิดราคา',[
        ['fixed','ราคาคงที่'],['fixed_markup','บวกส่วนต่างเป็นบาท'],['percentage','บวกส่วนต่างเป็นเปอร์เซ็นต์']])+
        moneyField('amount','จำนวนบาทหรือเปอร์เซ็นต์')+
        textField('minimum_profit','กำไรขั้นต่ำ (บาท)','type="number" min="0" max="100000" step="0.01" value="'+(p.minimum_profit/100)+'" required')+
        textField('promotion','ราคาโปรโมชัน (บาท)','type="number" min="0.01" max="100000" step="0.01" value="'+(p.promotion===null?'':p.promotion/100)+'"')+
        (p.promotion?'<p>โปรโมชันปัจจุบัน '+money(p.promotion)+'</p>':''),'บันทึกราคา'):'';
      const review=mayReview?form('admin/game-publish',hidden('id',p.id)+select('publish','สถานะ',[
        ['1','เผยแพร่สำหรับ TEST MODE'],['0','เก็บเป็น Draft']])+textField('note','หลักฐานการตรวจสิทธิ์','required minlength="10" maxlength="500"'),'บันทึกผลตรวจ'): '';
      const intent=mayReview&&p.source==='live'&&p.published?form('admin/game-live-intent',hidden('package_id',p.id)+
        textField('uid','UID ที่อนุมัติ','required maxlength="50"')+moneyField('cap','วงเงินสูงสุด (บาท)')+
        textField('reason','ที่มาและหลักฐานการอนุมัติ','required minlength="10" maxlength="500"'),'บันทึกอนุมัติและพักรายการ'):'';
      const source=p.source==='live'?'LIVE READ-ONLY':'MOCK';
      return '<details><summary>'+e(p.game_name+' · '+p.name+' · '+source+' · '+(!p.available?'Retired':p.published?'Published':'Draft'))+
        '</summary><p>รหัส '+e(p.code)+' / '+e(p.external_id)+' · ต้นทุน '+e(p.cost)+' THB · ขาย '+(p.retail?money(p.retail):'—')+
        '</p>'+pricing+review+intent+'</details>';
    }).join('');
    const metadata=data.games.map(game=>'<details><summary>'+e(game.name)+
      (game.popular?' · ยอดนิยม':'')+'</summary>'+
      form('admin/game-metadata',hidden('id',game.id)+
        textField('category','หมวดหมู่','maxlength="80" value="'+e(game.category??'')+'"'),'บันทึกหมวดหมู่')+
      (mayReview&&game.image_url?'<p class="game-source-url">'+e(game.image_url)+'</p>'+
        form('admin/game-image',hidden('id',game.id)+select('approve','สิทธิ์เผยแพร่รูป',[
          ['1','อนุมัติรูปปัจจุบัน'],['0','ถอดรูปออก']])+textField('note','หลักฐานสิทธิ์ใช้รูป','required minlength="10" maxlength="500"'),
          'บันทึกผลตรวจรูป'):'')+'</details>').join('');
    return panel('หมวดหมู่และรูปภาพเกม',metadata||empty)+panel('เกมและแพ็กเกจ',entries||empty)+panel('เพิ่มแพ็กเกจจำลอง',form('admin/game-fixture',
      '<div class="formrow">'+textField('code','รหัสเกม','required')+textField('external_id','รหัสแพ็กเกจ','required inputmode="numeric"')+
      textField('game_name','ชื่อเกมจำลอง','required')+textField('name','ชื่อแพ็กเกจ','required')+
      textField('description','รายละเอียด','required')+moneyField('cost','ต้นทุนจำลอง (บาท)')+'</div>','เพิ่ม Draft จำลอง'))+
      panel('ประวัติราคา',rows(['แพ็กเกจ','ต้นทุน THB','ราคาขาย','วันที่'],data.prices.map(p=>[
        p.package_id,p.cost,p.retail===null?'—':money(p.retail),p.created])));
  }

  function provider(data) {
    const balance=data.balance[0];
    const choices=[...(data.read_enabled?[
      ['sync','Sync เกมและแพ็กเกจ v1'],['incremental','อัปเดตรายเกม v1'],['balance','อ่านยอด v1'],
      ['v2-services','อ่านรายการ v2'],['v2-balance','อ่านยอด v2']]:[]),
      ...(data.legacy_enabled?[['legacy','ตรวจแค็ตตาล็อก Legacy']]:[])];
    const actions=choices.length?form('admin/game-provider',select('action','คำสั่งอ่าน',choices)+
      (data.read_enabled?textField('code','รหัสเกมสำหรับอัปเดตรายเกม','maxlength="80"'):''),
      'เรียก API แบบอ่านอย่างเดียว'):'<p class="notice">ตั้ง API Key และเปิด opt-in ฝั่งเซิร์ฟเวอร์ก่อนอ่านข้อมูลจริง</p>';
    const status=hasPermission('roles')&&data.read_enabled?form('admin/game-existing-status',
      textField('provider_order_id','เลขคำสั่งซื้อเดิมที่อนุญาต','required inputmode="numeric"')+
      textField('reason','ขอบเขตการอนุญาต','required minlength="10" maxlength="500"')+
      '<label class="permission-choice"><input type="checkbox" name="follow"> ติดตามอัตโนมัติไม่เกิน 10 นาที</label>','อ่านสถานะเดิม'):'';
    const v2Status=hasPermission('roles')&&data.read_enabled?form('admin/game-v2-status',
      textField('orders','เลขออเดอร์ v2 คั่นด้วยจุลภาค','required maxlength="4099"')+
      textField('reason','ขอบเขตการอนุญาต','required minlength="10" maxlength="500"'),'อ่านสถานะ v2'):'';
    return panel('24TERM · LIVE READ-ONLY','<p>API Key '+(data.key_configured?'ตั้งค่าแล้ว':'ยังไม่ได้ตั้งค่า')+
      ' · '+(data.read_enabled?'เปิดอ่านแล้ว':'ปิดอยู่')+'</p><p>ยอด Provider '+(balance?e(balance.balance+' '+balance.currency+' · '+balance.checked):'ยังไม่เคยอ่าน')+
      '</p><p>ขีดจำกัด Local '+e(data.read_limit)+' คำขอ/นาที · Sync ตามเวลา '+e(data.sync_interval||'ปิด')+
      '</p><p>Sync แค็ตตาล็อกล่าสุด '+e(data.warnings.last_catalog_sync||'—')+'</p>'+
      (data.warnings.catalog_stale?'<p class="notice">ยังไม่ได้ซิงก์แค็ตตาล็อกใน 24 ชั่วโมงล่าสุด</p>':'')+
      (data.warnings.low_funds?'<p class="notice">ยอด Provider ต่ำกว่า '+e(data.warnings.threshold)+' THB</p>':'')+
      '<p class="notice">CONTROLLED LIVE GAME TEST · DISABLED · วงเงินส่งจริง 0 THB</p>'+actions+status+v2Status+'<pre class="provider-output" data-game-result role="status"></pre>')+
      panel('แค็ตตาล็อก',rows(['แหล่งข้อมูล','เกม','แพ็กเกจ'],data.counts.map(r=>[r.source,r.games,r.packages])))+
      panel('บันทึก Provider',rows(['คำสั่ง','ผล','เกม','แพ็กเกจ','เวลา ms','เวลา UTC'],
        data.sync.map(r=>[r.action,r.outcome,r.games,r.packages,r.latency_ms,r.created])))+
      (hasPermission('roles')?panel('Audit Log',rows(['ผู้ทำ','การกระทำ','รายการ','เวลา UTC'],
        data.audit.map(row=>[row.actor_id,row.action,row.subject,row.created]))):'');
  }

  async function confirmPurchase(game, item, uid) {
    const modal=document.createElement('dialog');
    modal.className='order-confirm';
    modal.setAttribute('aria-label','ยืนยันเติมเกมจำลอง');
    modal.innerHTML='<form method="dialog"><h2>ยืนยันเติมเกมจำลอง</h2><p>'+e(game.name)+' · '+e(item.name)+
      '</p><p>UID '+e(uid)+'</p><p>ยอด TEST WALLET '+money(item.retail)+'</p><div class="actions">'+
      button('กลับไปแก้','value="back" autofocus')+button('ยืนยัน Mock Top-up','value="confirm"')+'</div></form>';
    document.body.appendChild(modal);
    return new Promise(resolve=>{
      modal.addEventListener('close',()=>{const accepted=modal.returnValue==='confirm';modal.remove();resolve(accepted);},{once:true});
      modal.showModal();
    });
  }

  document.addEventListener('submit',async event=>{
    const element=event.target;
    const route=element.dataset.gameApi;
    if(!route)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(busy)return;
    const submit=element.querySelector('[type=submit]');
    const output=element.querySelector('.error');
    busy=true;submit.disabled=true;output.textContent='';
    try {
      const data=Object.fromEntries(new FormData(element));
      for (const key of ['id','package_id','publish','approve']) if (key in data) data[key]=Number(data[key]);
      if ('follow' in data) data.follow=true;
      for(const key of ['amount','minimum_profit','promotion']) {
        if(key in data&&data[key]!=='')data[key]=Math.round(Number(data[key])*100);
      }
      if(route==='admin/game-price') {
        const modeName={fixed:'fixed price',fixed_markup:'fixed markup',percentage:'percentage markup'}[data.mode]||data.mode;
        if(!window.confirm(`Confirm price change for package ${data.id}: ${modeName}, ${data.amount} satang${data.promotion===''?' and clear promotion':''}?`))return;
        data.confirmed=true;
      }
      if (route==='game-order') {
        const item=element.game.packages.find(p=>p.id===data.package_id);
        if(!item||!/^[!-~]{1,50}$/.test(data.uid)) throw Error('UID ต้องเป็น ASCII 1–50 ตัวอักษรโดยไม่มีช่องว่าง');
        const quote=await api('game-quote',{package_id:data.package_id,coupon:data.coupon});
        if(!await confirmPurchase(element.game,{...item,retail:quote.total},data.uid))return;
        const order=await api(route,{...data,expected_total:quote.total,mode:'MOCK'});
        page='game-history';await refresh();toast('บันทึกรายการเติมเกม #'+order.id);
      } else {
        const result=await api(route,data);
        const providerResult=['admin/game-provider','admin/game-existing-status','admin/game-v2-status'].includes(route);
        if(route==='admin/game-live-intent'){
          dialog('<h2>รายการรออนุมัติส่ง #'+e(result.id)+'</h2>'+
            (result.reference?rows(['เกม','แพ็กเกจ','UID','ต้นทุน THB','ยอด Provider THB','วงเงิน THB','เลขอ้างอิง'],
              [[result.game,result.package,result.uid,result.cost,result.balance,result.cap,result.reference]]):'')+
            '<p>พักรายการเพื่อรอการยืนยันวงเงินจาก Provider</p><button class="btn" data-action="close">ปิด</button>');
          return;
        }
        await refresh();
        if(providerResult){
          const message=result.result ? JSON.stringify(result.result,null,2):
            '#'+result.id+' · '+result.provider_status;
          const current=page;
          const observer=new MutationObserver(()=>{
            const target=document.querySelector('[data-game-result]');
            if(target){target.textContent=message;observer.disconnect();}
            else if(page!==current)observer.disconnect();
          });
          observer.observe(document.getElementById('app'),{childList:true,subtree:true});
          setTimeout(()=>observer.disconnect(),5000);
        }
        toast(route==='admin/game-live-intent'?'บันทึกแล้ว · พักรายการโดยไม่ส่งซื้อ':'บันทึกแล้ว');
      }
    } catch(error){output.textContent=error.message;}
    finally{busy=false;submit.disabled=false;}
  },true);

  document.addEventListener('click',event=>{
    if(event.target.closest('[data-game-print]')) {
      window.print();
      return;
    }
    const action=event.target.closest('[data-game-support]');
    if(!action||busy)return;
    page='support';
    render();
    const subject=document.querySelector('form[data-portal-form="ticket"] [name=subject]');
    if(subject){subject.value='เติมเกม #'+action.dataset.gameSupport;subject.focus();}
  });
  return {open};
})();
