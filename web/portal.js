const portal = (() => {
  let customer, operations, orderFilter = '', orderPage = 0, draftPage = 0, openOrder, quoteSequence = 0;
  const detailRoutes = ['orders','admin-orders'];
  const labels = {refunded:'คืนเครดิตแล้ว',pending:'รอดำเนินการ',completed:'สำเร็จ',processing:'กำลังดำเนินการ',cancelled:'ยกเลิก'};
  const val = v => e(v ?? '—');
  const options = (items) => items.map(([value,label]) => `<option value="${e(value)}">${e(label)}</option>`).join('');
  const field = (label,body) => `<label class="field">${e(label)}${
    body.startsWith('<select') ? body.replace('<select','<select aria-label="'+e(label)+'"') : body
  }</label>`;
  const empty = '<div class="empty">ยังไม่มีรายการ</div>';
  const rows = (headers, data) => data.length ? table(headers, data.map(row =>
    `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')) : empty;
  const textRows = (headers, data) => rows(headers, data.map(row => row.map(val)));
  const button = (name, action, value='') => `<button class="btn small" data-portal="${e(action)}" data-value="${e(value)}">${e(name)}</button>`;
  const form = (route,body,label='บันทึก',key='') => `<form data-portal-form="${e(route)}" data-key="${e(key)}">${body}<p class="error" role="alert"></p><button type="submit" class="btn">${e(label)}</button></form>`;
  const platforms = [
    {key:'',label:'ทั้งหมด',icon:'▦',aliases:[]},
    {key:'facebook',label:'แอปฟ้า',icon:'F',aliases:['facebook','fb','แอปฟ้า']},
    {key:'tiktok',label:'TikTok',icon:'♪',aliases:['tiktok','tt']},
    {key:'instagram',label:'แอปชมพู',icon:'◎',aliases:['instagram','ig','แอปชมพู']},
    {key:'youtube',label:'YouTube',icon:'▷',aliases:['youtube','yt']},
    {key:'twitter',label:'Twitter',icon:'X',aliases:['twitter','x']},
    {key:'shopee',label:'Shopee',icon:'S',aliases:['shopee']},
    {key:'twitch',label:'Twitch',icon:'T',aliases:['twitch']},
    {key:'kick',label:'Kick',icon:'K',aliases:['kick']},
    {key:'traffic',label:'Traffic',icon:'↗',aliases:['traffic','website traffic']},
    {key:'other',label:'อื่น ๆ',icon:'⋯',aliases:[]}
  ];
  // The stored service platform is the only source of categorization.
  function platformKey(value) {
    const normalized=String(value??'').trim().toLowerCase();
    return platforms.find(item=>item.aliases.includes(normalized))?.key || 'other';
  }
  let catalogPageIndex=0, quoteTimer;
  const input = (name, props='') => `<input name="${name}" ${props}>`;
  const details = (title, body) => `<details><summary>${e(title)}</summary>${body}</details>`;

  async function load() {
    customer = user?.role === 'customer' ? await api('portal') : null;
    operations = user?.role === 'admin' ? await api('admin/operations') : null;
  }

  function home() {
    if (!customer) return '';
    const cards = [
      ['ชื่อผู้ใช้งาน',user.name], ['ระดับสมาชิก',customer.membership.label],
      ['คำสั่งซื้อทั้งหมดของ SocialOne',customer.total_orders], ['ยอดเครดิตคงเหลือ',money(wallet.balance)],
      ['ยอดเครดิตที่ใช้ไป',money(customer.spent)], ['คำสั่งซื้อของคุณ',orders.length]
    ];
    return heading('ภาพรวม',`สวัสดี ${user.name}`) +
      `<div class="metrics">${cards.map(([k,v]) => metric(k,v)).join('')}</div>` +
      customer.announcements.map(a => `<aside class="notice theme-announcement"><strong>${val(a.title)}</strong><div>${val(a.message)}</div></aside>`).join('') +
      orderPageView(true) + panel('เติมเกม','<p>'+customer.game_count+' เกมพร้อมทดลอง · '+catalog.length+' บริการโซเชียล</p><button class="btn" data-page="game-store">เลือกเกม</button>') + panel('คำสั่งซื้อล่าสุด', history(orders.slice(0,5), false, true),
        '<button class="btn small" data-page="new-order">สั่งซื้อใหม่</button>');
  }

  function filters() {
    const grid = `<div class="platform-grid" role="group" aria-label="ตัวกรองแพลตฟอร์ม">${platforms.map(({key,label,icon})=>
      `<button type="button" class="platform-choice" data-portal="platform-choice" data-value="${e(key)}" aria-pressed="${key===''?'true':'false'}">
        <span class="platform-icon" aria-hidden="true">${e(icon)}</span><span>${e(label)}</span>
      </button>`).join('')}</div>`;
    const nativeOptions=[...platforms.map(p=>[p.key,p.label])];
    const rawPlatforms=[...new Set(catalog.map(s=>s.platform))].sort();
    for (const value of rawPlatforms) {
      if (!nativeOptions.some(([key])=>key===value)) nativeOptions.push([value,value]);
    }
    return grid + `<div class="filters">${field('แพลตฟอร์ม',`<select name="platform">${options(nativeOptions)}</select>`)}
      ${field('ค้นหาบริการ',input('search','type="search" placeholder="ชื่อบริการหรือ ID"'))}
      ${field('หมวดหมู่','<select name="category"></select>')}</div>`;
  }

  function catalogPage() {
    return heading('รายการบริการ','ค้นหาตามแพลตฟอร์ม หมวดหมู่ หรือชื่อบริการ') +
      panel('ค้นหา',`<section id="catalog-filters">${filters()}</section><div id="catalog-results"></div>`);
  }

  function orderPageView(embedded=false) {
    const bulk = page === 'bulk';
    return (embedded ? '' : heading(bulk ? 'สั่งซื้อหลายลิงก์' : 'สั่งซื้อใหม่','TEST MODE · ใช้เครดิตทดสอบ')) +
      `<div class="order-grid">${panel('เลือกบริการ',`<form id="mock-order-form" data-request="${id()}">${filters()}
      ${field('บริการ','<select name="service" required></select>')}
      <p id="service-description" class="notice"></p>
      ${bulk ? field('URL แยกบรรทัดละรายการ','<textarea name="target" rows="5" required></textarea>') :
        field('URL',input('target','type="url" maxlength="500" required placeholder="https://example.com/demo"'))}
      <div class="formrow">${field('จำนวนต่อลิงก์',input('quantity','type="number" min="1" value="1" required'))}
      ${field('คูปอง',input('coupon','maxlength="30"'))}</div>
      <p class="error" role="alert"></p><button type="submit" class="btn">ตรวจสอบและยืนยัน</button></form>`)}
      ${panel('ตัวอย่างคำสั่งซื้อ','<dl class="order-preview" id="order-preview" aria-live="polite"></dl>')}</div>`;
  }

  function filtered(root) {
    const platform = root.querySelector('[name=platform]').value;
    const grouped = platforms.some(item=>item.key===platform);
    for (const button of root.querySelectorAll('.platform-choice')) {
      button.setAttribute('aria-pressed',String(button.dataset.value===(grouped?platform:platformKey(platform))));
    }
    const query = root.querySelector('[name=search]').value.trim().toLowerCase();
    const selector = root.querySelector('[name=category]');
    const source = catalog.filter(s => !platform || (grouped ? platformKey(s.platform)===platform : s.platform===platform));
    const categories = [...new Set(source.map(s => s.category))].sort();
    const category = categories.includes(selector.value) ? selector.value : '';
    selector.innerHTML = options([['','ทั้งหมด'],...categories.map(x=>[x,x])]);
    selector.value = category;
    return source.filter(s => (!category || s.category === category) &&
      (!query || `${s.id} ${s.name} ${s.description}`.toLowerCase().includes(query)));
  }

  function renderFilters(root, reset=true) {
    const list = filtered(root);
    const selector = root.querySelector('[name=service]');
    if (!selector) {
      if (reset) catalogPageIndex=0;
      const pageCount=Math.max(1,Math.ceil(list.length/20));
      catalogPageIndex=Math.min(catalogPageIndex,pageCount-1);
      const pager=pageCount>1 ? `<div class="actions pages">${catalogPageIndex?button('ก่อนหน้า','catalog-page',catalogPageIndex-1):''}
        <span aria-live="polite">หน้า ${catalogPageIndex+1} / ${pageCount}</span>
        ${catalogPageIndex+1<pageCount?button('ถัดไป','catalog-page',catalogPageIndex+1):''}</div>` : '';
      document.querySelector('#catalog-results').innerHTML = rows(
        ['ID','แพลตฟอร์ม','หมวดหมู่','ชื่อบริการ','ราคา','ขั้นต่ำ–สูงสุด','เติมซ้ำ','ยกเลิก',''],
        list.slice(catalogPageIndex*20,(catalogPageIndex+1)*20).map(s => [s.id,val(s.platform),val(s.category),val(s.name),money(s.price)+` / ${val(s.unit)}`,
          `${s.minimum}–${s.maximum}`,s.refill?'รองรับ':'—',s.cancel?'รองรับ':'—',button('เลือก','pick',s.id)]))+pager;
      return;
    }
    const prior = selector.value || openOrder;
    selector.innerHTML = options(list.length ? list.map(s => [s.id,`#${s.id} ${s.name} · ${money(s.price)} / ${s.unit}`]) : [['','ไม่มีบริการที่ตรงกับตัวกรอง']]);
    selector.disabled=!list.length;
    if (list.some(s => String(s.id) === prior)) selector.value = prior;
    openOrder = null;
    updatePreview(root);
  }

  function targets(root) {
    return root.elements.target.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  }

  function payload(root) {
    return {service_id:Number(root.elements.service.value),quantity:Number(root.elements.quantity.value),
            coupon:root.elements.coupon.value.trim()};
  }

  function validTarget(value) {
    try {
      const url=new URL(value);
      return ['http:','https:'].includes(url.protocol) && value.toLowerCase().startsWith(url.protocol+'//') &&
        !url.username && !url.password && !/\s/.test(value);
    } catch (_) { return false; }
  }

  function updatePreview(root) {
    const sequence=++quoteSequence;
    clearTimeout(quoteTimer);
    const service=catalog.find(s=>s.id===Number(root.elements.service.value));
    const preview=root.closest('.order-grid').querySelector('#order-preview');
    const description=root.querySelector('#service-description');
    const quantity=root.elements.quantity;
    const send=root.querySelector('button[type=submit]');
    const links=targets(root);
    send.disabled=true;
    if (!service) {
      description.textContent='ไม่มีบริการตรงกับตัวกรอง';
      preview.innerHTML='<dt>สถานะ</dt><dd data-order-total>เลือกบริการเพื่อดูตัวอย่าง</dd>';
      return;
    }
    if (root.dataset.previewService!==String(service.id)) {
      root.dataset.previewService=service.id;
      if (Number(quantity.value)<service.minimum || Number(quantity.value)>service.maximum) quantity.value=service.minimum;
    }
    quantity.min=service.minimum;
    quantity.max=service.maximum;
    description.innerHTML=`<strong>รายละเอียดบริการ</strong><span>${e(service.description)}</span>
      <small>จำนวน ${service.minimum}–${service.maximum} ${val(service.unit)} · ${service.cancel?'รองรับยกเลิก':'ยกเลิกไม่ได้'} · ${service.refill?'รองรับเติมซ้ำ':'เติมซ้ำไม่ได้'}</small>`;
    const data=payload(root);
    const entries=[['แพลตฟอร์ม',val(service.platform)],['หมวดหมู่',val(service.category)],['บริการ',val(service.name)],
      ['URL',links.map(e).join('<br>')||'—'],['จำนวน',val(data.quantity)],['เครดิตทดสอบ',money(wallet.balance)]];
    preview.innerHTML=entries.map(([key,value])=>`<dt>${key}</dt><dd>${value}</dd>`).join('')+
      '<dt>ยอดรวม</dt><dd data-order-total>กำลังตรวจราคา…</dd>';
    const total=preview.querySelector('[data-order-total]');
    if (!quantity.validity.valid) {
      total.textContent=`จำนวนต้องอยู่ระหว่าง ${service.minimum}–${service.maximum}`;
      return;
    }
    if (links.length>25 || links.some(url=>!validTarget(url))) {
      total.textContent='กรอก URL แบบ HTTP หรือ HTTPS ไม่เกิน 25 ลิงก์';
      return;
    }
    quoteTimer=setTimeout(async () => {
      if (sequence!==quoteSequence || !root.isConnected) return;
      try {
        const result=await api('quote',data);
        if (sequence!==quoteSequence || !root.isConnected) return;
        total.textContent=`${money(result.total*Math.max(1,links.length))} (ส่วนลด ${result.discount}%${result.minimum_applied?', ใช้ราคาขั้นต่ำ':''})`;
        send.disabled=!links.length || busy;
      } catch(error) {
        if (sequence===quoteSequence && root.isConnected) total.textContent=error.message;
      }
    },140);
  }

  function confirmOrder(service, data, links, total) {
    const modal=document.createElement('dialog');
    modal.className='order-confirm';
    modal.setAttribute('aria-labelledby','order-confirm-title');
    modal.innerHTML=`<form method="dialog"><h2 id="order-confirm-title">ยืนยันคำสั่งซื้อจำลอง</h2>
      <dl class="order-preview"><dt>บริการ</dt><dd>${val(service.name)}</dd>
      <dt>URL</dt><dd>${links.map(e).join('<br>')}</dd>
      <dt>จำนวนต่อลิงก์</dt><dd>${data.quantity}</dd><dt>ยอด TEST WALLET</dt><dd>${money(total)}</dd></dl>
      <div class="actions"><button class="btn secondary" value="cancel" autofocus>กลับไปแก้ไข</button>
      <button class="btn" value="confirm">ยืนยัน Mock Order</button></div></form>`;
    document.body.appendChild(modal);
    return new Promise(resolve => {
      modal.addEventListener('close',()=>{
        const accepted=modal.returnValue==='confirm';
        modal.remove();
        resolve(accepted);
      },{once:true});
      modal.showModal();
    });
  }

  function history(list, isAdmin, compact=false) {
    const needle = orderFilter.toLowerCase();
    const matches = compact ? list : list.filter(o =>
      `${o.id} ${o.service_name} ${o.target || o.email || ''} ${o.status} ${labels[o.status]}`.toLowerCase().includes(needle));
    const pages = Math.max(1, Math.ceil(matches.length/10));
    const current = Math.min(orderPage,pages-1);
    const body = rows(['ID','บริการ',isAdmin?'ลูกค้า':'URL','จำนวน','ยอด','สถานะ',''],
      matches.slice(compact?0:current*10,compact?5:(current+1)*10).map(o =>
        [`#${o.id}`,val(o.service_name),val(isAdmin?o.email:o.target),o.quantity,money(o.total),tag(o.status),
        button('รายละเอียด','detail',o.id)]));
    return body + (compact || pages < 2 ? '' :
      `<div class="actions pages">${current ? button('ก่อนหน้า','paginate',current-1) : ''} หน้า ${current+1} / ${pages}
      ${current+1<pages ? button('ถัดไป','paginate',current+1) : ''}</div>`);
  }

  function orderHistory() {
    const isAdmin = user.role === 'admin';
    return heading(isAdmin?'จัดการคำสั่งซื้อ':'ประวัติการสั่งซื้อ','ดูรายละเอียด สถานะ และประวัติการเปลี่ยนแปลง') +
      panel('คำสั่งซื้อ',`${field('ค้นหาคำสั่งซื้อ',input('order-filter',`type="search" value="${e(orderFilter)}"`))}
      <div id="order-results">${history(isAdmin?admin.orders:orders,isAdmin)}</div>`);
  }

  function historyDetails(kind) {
    if (kind==='payments') return heading('ประวัติการเติมเงิน','รายการเติม TEST WALLET') +
      panel('รายการเติมเครดิต',textRows(['ช่องทาง','ยอด','วันที่ (UTC)'],customer.payments.map(p=>[p.channel,money(p.amount),p.created])));
    if (kind==='refunds') return heading('ประวัติการคืนเครดิต','รายการคืนเครดิตเข้า TEST WALLET') +
      panel('รายการคืนเครดิต',textRows(['รหัสอ้างอิง','ยอด','วันที่ (UTC)'],wallet.ledger.filter(p=>p.kind==='refund').map(p=>[p.reference,money(p.amount),p.created])));
    return heading('ประวัติการขอเติมยอด','สถานะคำขอเติมซ้ำใน TEST MODE') +
      panel('รายการขอเติมยอด',textRows(['คำสั่งซื้อ','สถานะ','วันที่ (UTC)'],customer.refills.map(p=>['#'+p.order_id,labels[p.status]||p.status,p.created])));
  }

  function apiHelp() {
    return heading('API Documentation','ข้อมูลสำหรับการใช้งาน SocialOne Local') +
      panel('โหมดการทำงาน','<dl class="order-preview"><dt>TEST MODE</dt><dd>คำสั่งซื้อและเครดิตจำลองภายในเครื่อง</dd><dt>LIVE READ-ONLY</dt><dd>ผู้ดูแลอ่าน Catalog และยอด Provider เมื่อได้รับอนุญาต</dd><dt>CONTROLLED LIVE TEST</dt><dd>DISABLED</dd></dl>');
  }

  function credits() {
    return walletPage() + panel('รายการเติมเครดิต',textRows(['ช่องทาง','ยอด','วันที่ (UTC)'],
      customer.payments.map(p=>[p.channel,money(p.amount),p.created])));
  }

  function profile() {
    return heading('บัญชีผู้ใช้',user.email) + panel('โปรไฟล์',form('profile',field('ชื่อ',input('name',`required value="${e(user.name)}"`)))) +
      panel('เปลี่ยนรหัสผ่าน',form('password',field('รหัสผ่านปัจจุบัน',input('current','type="password" autocomplete="current-password" required')) +
        field('รหัสผ่านใหม่',input('password','type="password" autocomplete="new-password" minlength="10" required')),
        'เปลี่ยนรหัสผ่านและออกจากระบบ'));
  }

  function membership() {
    return heading('ระดับสมาชิกและกิจกรรม','สิทธิ์ของบัญชีในระบบจำลอง') +
      panel('แนะนำเพื่อน',`<p>โค้ด: ${val(customer.referral_code)} · สมัครด้วยโค้ดของคุณ ${customer.referred} คน</p>`,'','theme-reward') +
      panel('ระดับสมาชิก',`<p>${val(customer.membership.label)} · ส่วนลด ${customer.membership.discount}%</p>`,'','theme-reward') +
      panel('เช็กอินรายวัน',form('checkin','','เช็กอิน') + textRows(['วันที่ (เวลาไทย)'],customer.checkins.map(x=>[x.day])),'','theme-reward') +
      panel('การแจ้งเตือน',textRows(['คำสั่งซื้อ','สถานะ','เวลา (UTC)'],
        customer.notifications.map(n=>[`#${n.order_id}`,labels[n.status],n.created]))) +
      panel('ผลการเติมเกม',textRows(['รายการเติมเกม','เกม','สถานะ','เวลา (UTC)'],
        customer.game_notifications.map(n=>['#'+n.order_id,n.game_name,n.status==='success'?'สำเร็จ':'ยกเลิกและคืนเครดิต',n.created])));
  }

  function support() {
    return heading('ศูนย์ช่วยเหลือ','คำถามที่พบบ่อยและคำร้องของคุณ') +
      panel('คำถามที่พบบ่อย',customer.faq.map(f=>details(f.question,`<p>${val(f.answer)}</p>`)).join('') || empty) +
      panel('ส่งคำร้อง',form('ticket',field('หัวข้อ',input('subject','required maxlength="120"')) +
        field('รายละเอียด','<textarea name="message" minlength="3" maxlength="2000" required></textarea>'),'ส่งคำร้อง')) +
      panel('คำร้องของคุณ',textRows(['หัวข้อ','ข้อความ','สถานะ','คำตอบ'],
        customer.tickets.map(t=>[t.subject,t.message,t.status,t.reply])));
  }

  function adminDashboard() {
    const s=admin.stats;
    if (!user.is_owner) return heading('Admin Dashboard',user.staff_role) + panel('ข้อมูลระบบ','<p id="system-health">กำลังตรวจสุขภาพระบบ…</p>');
    return adminHome() + panel('ข้อมูลระบบ','<p>ผู้ใช้ทั้งหมด '+s.total_users+' · ใช้งาน '+s.active_users+
      ' · บริการทั้งหมด '+admin.services.length+'</p><p id="system-health">กำลังตรวจสุขภาพระบบ…</p>') +
      panel('สรุปสถานะคำสั่งซื้อ',textRows(['สถานะ','จำนวน'],s.status_summary.map(x=>[labels[x.current_status],x.total]))) +
      panel('กิจกรรมล่าสุด',textRows(['การดำเนินการ','รายการ','เวลา'],operations.audit.slice(0,5).map(x=>[x.action,x.subject,x.created])));
  }
  function adminUsers() {
    return heading('จัดการผู้ใช้','ตรวจข้อมูลลูกค้า สถานะ และระดับสมาชิก') +
      panel('ผู้ใช้',field('ค้นหาชื่อหรืออีเมล',input('user-search','type="search"')) +
      `<div id="user-list">${userList('')}</div>`);
  }
  function userList(query) {
    const users = operations.users.filter(u=>`${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()));
    return users.map(u => details(`${u.name} · ${u.email}`,
      `<p>${e(u.role)} · ${money(u.balance)}</p>` + (u.role === 'admin' ? '' :
      form('admin/user',field('ระดับสมาชิก',`<select name="membership">${operations.memberships.map(m =>
        `<option value="${val(m.id)}" ${u.membership===m.id?'selected':''}>${val(m.label)}</option>`).join('')}</select>`) +
        field('สถานะ',`<select name="suspended"><option value="0">ใช้งาน</option><option value="1" ${u.suspended?'selected':''}>ระงับ</option></select>`),
        'บันทึกผู้ใช้',u.id) + textRows(['คำสั่งซื้อ','บริการ','สถานะ'],
          admin.orders.filter(o=>o.email===u.email).map(o=>[o.id,o.service_name,labels[o.status]])) +
        textRows(['ธุรกรรม','ยอด','เวลา'],operations.ledger.filter(l=>l.email===u.email).map(l=>[l.kind,money(l.amount),l.created]))
      ))).join('') || empty;
  }

  function catalogAdmin() {
    const editor = (s={}) => {
      const description = '<textarea name="description" required maxlength="1000">'+e(s.description||'')+'</textarea>';
      const main = [['platform','แพลตฟอร์ม',50],['category','หมวดหมู่',80],['name','ชื่อบริการ',120],['unit','หน่วย',40]];
      const figures = [['cost','ต้นทุน (บาท)',0],['price','ราคาขาย (บาท)',0.01],['minimum','ขั้นต่ำ',1],['maximum','ขั้นสูง',1]];
      const flags = [['active','เผยแพร่'],['refill','เติมซ้ำ'],['cancel','ยกเลิก']];
      const textFields = main.map(([n,label,max]) => field(label,input(n,'required maxlength="'+max+'" value="'+e(s[n]||'')+'"'))).join('');
      const numeric = figures.map(([n,label,min]) => {
        const currency = n==='cost'||n==='price';
        const value = currency ? (s[n]||0)/100 : s[n]||1;
        return field(label,input(n,'type="number" '+(n==='price'?'':'required')+' min="'+min+'" step="'+(currency?'0.01':'1')+'" value="'+(n==='price'&&!s.price?'':value)+'"'));
      }).join('');
      const toggles = flags.map(([n,label]) => field(label,'<select name="'+n+'"><option value="0">ปิด</option><option value="1" '+(s[n]?'selected':'')+'>เปิด</option></select>')).join('');
      const policy=field('รูปแบบราคา','<select name="pricing_mode"><option value="fixed">กำหนดเอง</option><option value="markup">ต้นทุน + Markup (%)</option><option value="fixed_markup">ต้นทุน + ส่วนต่างคงที่</option></select>') +
        field('Markup (%)',input('markup','type="number" min="0" max="1000" step="0.01" value="0" required')) +
        field('ส่วนต่างคงที่ (บาท)',input('fixed_markup','type="number" min="0" step="0.01" value="0" required')) +
        field('ราคาขายขั้นต่ำ (บาท)',input('minimum_price','type="number" min="0" step="0.01" value="'+((s.minimum_price||0)/100)+'" required')) +
        field('สถานะตรวจสอบ','<select name="review">'+['mock','review','approved'].map((value,index)=>
          '<option '+(s.review===value?'selected':'')+' value="'+value+'">'+['จำลอง','รอตรวจสอบ','ตรวจแล้ว'][index]+'</option>').join('')+'</select>') +
        field('เชื่อมโยง Provider Draft','<select name="external_id"><option value="">ไม่มี</option>'+operations.drafts.map(d=>
          '<option '+(s.external_id===d.external_id?'selected':'')+' value="'+e(d.external_id)+'">'+e(d.external_id+' '+d.name)+'</option>').join('')+'</select>');
      return form('admin/catalog','<div class="formrow">'+textFields+numeric+toggles+policy+'</div>'+field('รายละเอียด',description),'บันทึกบริการ',s.id||'');
    };
    return heading('จัดการบริการ','จัดการหมวดหมู่ ข้อมูลบริการ ราคาขาย และการเผยแพร่') +
      panel('เพิ่มบริการจำลอง',details('เปิดฟอร์มเพิ่มบริการ',editor())) +
      panel('บริการ Local',admin.services.map(s=>details('#'+s.id+' '+s.name+' · '+(s.active?'เผยแพร่':'ปิด'),editor(s))).join(''));
  }
  function finances() {
    return heading('การเงินจำลอง','ยอดขายนับรายการที่สำเร็จและยังไม่ได้คืนเครดิต') +
      `<div class="metrics">${metric('รายได้',money(admin.stats.revenue))}
      ${metric('ต้นทุน',money(admin.stats.revenue-admin.stats.gross_profit))}
      ${metric('กำไรขั้นต้น',money(admin.stats.gross_profit))}</div>` +
      panel('ธุรกรรมล่าสุด',textRows(['ผู้ใช้','ประเภท','อ้างอิง','ยอด','วันที่ (UTC)'],
        operations.ledger.map(l=>[l.email,l.kind,l.reference,money(l.amount),l.created]))) +
      panel('ประวัติราคา',textRows(['บริการ','ราคาเดิม','ราคาใหม่','วันที่ (UTC)'],
        operations.prices.map(p=>[p.service_id,money(p.previous),money(p.current),p.created]))) +
      panel('ปรับ TEST WALLET',form('admin/wallet-adjust',
        field('บัญชีลูกค้า','<select name="customer_id" required>'+options(operations.wallet_customers.map(u=>[u.id,u.email+' · '+money(u.balance)]))+'</select>')+
        field('ยอดปรับ (บาท)',input('amount','type="number" min="-10000" max="10000" step="0.01" required'))+
        field('เหตุผล',input('reason','required minlength="3" maxlength="240"')),
        'บันทึกการปรับเครดิต',id())) +
      panel('คูปอง',textRows(['รหัส','ส่วนลด','สถานะ'],operations.coupons.map(c=>[c.code,`${c.discount}%`,c.active?'ใช้ได้':'ปิด'])) +
        form('admin/coupon',field('รหัส',input('code','required maxlength="30"')) +
          field('ส่วนลด (%)',input('discount','type="number" min="1" max="50" required')) +
          field('สถานะ','<select name="active"><option value="1">เปิด</option><option value="0">ปิด</option></select>')));
  }

  function provider() {
    const balance=operations.provider_balance;
    const recent=operations.sync.find(s=>s.outcome!=='ok');
    const drafts=operations.drafts;
    const pages=Math.max(1,Math.ceil(drafts.length/25));
    draftPage=Math.min(draftPage,pages-1);
    const entries=drafts.slice(draftPage*25,(draftPage+1)*25).map(d => {
      const fields=Object.entries(d.fields).map(([key,value])=>[key,String(value)]);
      const review=(user.is_owner && d.available) ? form('admin/draft-review',
        '<input type="hidden" name="external_id" value="'+e(d.external_id)+'">'+
        field('ผลตรวจสอบ','<select name="decision"><option value="approved">อนุญาตให้เผยแพร่เพื่อจำลอง</option><option value="rejected">ไม่อนุญาต</option></select>')+
        field('หลักฐานอ้างอิง',input('note','required minlength="10" maxlength="500"')),
        'บันทึกผลตรวจสอบ') : '';
      return details('#'+d.external_id+' '+d.name+' · '+(d.available?d.review_status:'ไม่พบในข้อมูลล่าสุด'),
        '<p>'+val(d.category)+'</p>'+textRows(['ข้อมูล Provider','ค่า'],fields)+review);
    }).join('');
    const pager=(pages>1 ? '<div class="actions pages">'+(draftPage?button('ก่อนหน้า','draft-page',draftPage-1):'')+
      ' หน้า '+(draftPage+1)+' / '+pages+' '+(draftPage+1<pages?button('ถัดไป','draft-page',draftPage+1):'')+'</div>' : '');
    return providerPage() +
      panel('24Social · LIVE READ-ONLY','<dl class="order-preview">'+
        '<dt>การเชื่อมต่อ</dt><dd>'+(admin.provider_configured?'พร้อมให้ตรวจ':'ยังไม่เปิดใช้งาน')+'</dd>'+
        '<dt>ยอด Provider</dt><dd>'+(balance?val(balance.balance)+' '+val(balance.currency):'ยังไม่ได้ตรวจจาก API')+'</dd>'+
        '<dt>ตรวจยอดล่าสุด (UTC)</dt><dd>'+val(balance?.checked)+'</dd>'+
        '<dt>Sync ล่าสุด (UTC)</dt><dd>'+val(operations.provider_sync_completed)+'</dd>'+
        '<dt>ข้อผิดพลาดล่าสุด</dt><dd>'+(recent?val(recent.action)+' · HTTP '+val(recent.outcome)+' · '+val(recent.created):'—')+'</dd></dl>') +
      panel('CONTROLLED LIVE TEST','<p>DISABLED · วงเงินจริง 0 · คำสั่งซื้อใช้ TEST MODE และ TEST WALLET</p>') +
      panel('อนุญาตการอ่าน Provider',form('admin/settings',field('สถานะ',
        '<select name="provider_allowed"><option value="1">อนุญาตเมื่อเปิดผ่าน environment</option><option value="0" '+
        (operations.provider_allowed?'':'selected')+'>ระงับการอ่านจาก Local</option></select>'))) +
      panel('Provider จำลอง','<p>MOCK · แยกจากยอด Provider จริง</p>') +
      panel('รายการนำเข้าและรอรีวิว',
        (admin.provider_configured ? button('อ่านบริการเข้า Draft','import-provider') : '<p class="muted">ยังไม่ได้เปิด 24Social Read-Only</p>') +
        (entries||empty)+pager) +
      panel('ประวัติการเชื่อมต่อ',textRows(['Action','ผล','เวลา (UTC)','สรุป Sync'],operations.sync.map(x=>{
        const summary=x.summary ? JSON.parse(x.summary) : null;
        return [x.action,x.outcome,x.created,summary ? 'ใหม่ '+summary.new+' · เปลี่ยน '+summary.changed+' · หาย '+summary.removed+
          (summary.complete?'':' · ข้อมูลไม่ครบ') : '—'];
      })));
  }

  function rolesView() {
    const data = operations.role_data;
    if (!data) return '';
    const editor = (role={}) => form('admin/role',
      field('ชื่อบทบาท',input('name','required maxlength="60" value="'+e(role.name||'')+'"')) +
      '<fieldset><legend>สิทธิ์ที่อนุญาต</legend>'+data.permissions.map(p=>
        '<label class="permission-choice"><input name="permissions" type="checkbox" value="'+e(p.code)+'" '+
        (role.permissions?.includes(p.code)?'checked':'')+'>'+e(p.label)+'</label>').join('')+'</fieldset>',
        'บันทึกบทบาท',role.id||'');
    const assignment = data.assignments.map(a => details(a.name+' · '+a.email,form('admin/role-assignment',
      field('บทบาท','<select name="role_id"><option value="">ลูกค้า</option>'+data.roles.map(r=>
        '<option value="'+r.id+'" '+(a.role_id===r.id?'selected':'')+'>'+e(r.name)+'</option>').join('')+'</select>'),
      'บันทึกการมอบหมาย',a.id))).join('');
    return heading('สิทธิ์ผู้ดูแล','กำหนดบทบาท สิทธิ์ และบัญชีเจ้าหน้าที่') +
      panel('สร้างบทบาท',editor()) +
      panel('บทบาทที่มอบหมายได้',data.roles.map(r=>details(r.name,editor(r)+button('ลบบทบาท','delete-role',r.id))).join('')||empty) +
      panel('มอบหมายบทบาท',assignment||empty);
  }
  function system() {
    const publish = (kind,title) => panel(title,form(`admin/${kind}`,field('หัวข้อ',input('title','required maxlength="120"')) +
      field('เนื้อหา','<textarea name="message" required maxlength="2000"></textarea>'),'เผยแพร่'));
    return heading('จัดการระบบ','คำร้อง ประกาศ และบันทึกกิจกรรม') +
      panel('คำร้อง',operations.tickets.map(t=>details(`#${t.id} ${t.subject}`,
        `<p>${val(t.message)}</p>` + (t.status==='open' ? form('admin/ticket',
          field('คำตอบ','<textarea name="reply" required maxlength="2000"></textarea>'),'ตอบและปิดคำร้อง',t.id) : val(t.reply)))).join('') || empty) +
      publish('announcement','ประกาศ') + publish('faq','คำถามที่พบบ่อย') +
      (hasPermission('backup') ? panel('สำรอง SQLite',form('admin/backup','','สำรองฐานข้อมูล')) : '') +
      panel('Audit log',textRows(['ผู้ดำเนินการ','การดำเนินการ','รายการ','เวลา (UTC)'],
        operations.audit.map(a=>[a.actor_id,a.action,a.subject,a.created])));
  }

  async function orderDialogView(orderId) {
    const {order:o,events,refills} = await api(`order-detail?id=${encodeURIComponent(orderId)}`);
    const isAdmin = user.role==='admin';
    const commands = [];
    if (o.status==='pending' && o.cancel) commands.push(button('ยกเลิกและคืนเครดิต','cancel-order',o.id));
    if (o.status==='completed' && !o.refunded) {
      if (o.refill && !refills.length) commands.push(button('ขอเติมซ้ำ','refill',o.id));
      if (isAdmin && refills[0]?.status==='pending') commands.push(button('จำลองเติมซ้ำสำเร็จ','complete-refill',o.id));
      if (isAdmin && hasPermission('finance')) commands.push(button('คืนเครดิตทดลอง','refund',o.id));
    }
    if (isAdmin && ['pending','processing'].includes(o.status))
      commands.push(`<button class="btn small" data-portal="advance-order" data-value="${o.id}" data-status="${e(o.status)}">อัปเดตสถานะ</button>`);
    dialog(`<h2>คำสั่งซื้อ #${o.id}</h2><p>${val(o.service_name)}</p><p class="breakable">${val(o.target)}</p>
      <p>${val(labels[o.refunded?'refunded':o.status])} · ${money(o.total)} · จำนวน ${o.quantity}</p>
      ${textRows(['สถานะ','เวลา (UTC)'],events.map(x=>[labels[x.status],x.created]))}
      ${refills.length?`<p>เติมซ้ำ: ${val(labels[refills[0].status])}</p>`:''}
      <div class="actions">${commands.join('')}<button class="btn secondary small" data-action="close">ปิด</button></div>`);
  }

  function view() {
    if (customer) {
      const views={home,services:catalogPage,'new-order':orderPageView,bulk:orderPageView,orders:orderHistory,
        wallet:credits,profile,membership,support, 'payment-history':()=>historyDetails('payments'), refunds:()=>historyDetails('refunds'), refills:()=>historyDetails('refills'), 'api-help':apiHelp};
      return views[page]?.();
    }
    if (operations) {
      const views={home:adminDashboard,'admin-services':catalogAdmin,'admin-orders':orderHistory,users:adminUsers,finances,provider,system,roles:rolesView,profile};
      return views[page]?.();
    }
  }

  function bind() {
    const root = document.querySelector('#catalog-filters, #mock-order-form');
    if (root) renderFilters(root);
    const health=document.querySelector('#system-health');
    if (health) api('health').then(result=>health.textContent='สถานะระบบ: '+result.status)
      .catch(()=>health.textContent='ตรวจสุขภาพระบบไม่ได้');
  }

  document.addEventListener('input', event => {
    const el = event.target;
    if (el.name === 'order-filter') {
      orderFilter = el.value; orderPage = 0;
      const isAdmin = user.role==='admin';
      document.querySelector('#order-results').innerHTML=history(isAdmin?admin.orders:orders,isAdmin);
    }
    if (el.name === 'user-search') document.querySelector('#user-list').innerHTML=userList(el.value);
    const root = el.closest('#catalog-filters,#mock-order-form');
    if (!root) return;
    if (['platform','category','search'].includes(el.name)) renderFilters(root);
    else if (root.id==='mock-order-form') updatePreview(root);
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('button[data-portal], button[data-action="topup"],button[data-page]');
    if (!button || busy || !user) return;
    if (button.dataset.page) {
      if (detailRoutes.includes(button.dataset.page)) { orderFilter=''; orderPage=0; }
      if (page !== button.dataset.page) ++quoteSequence;
      return;
    }
    event.stopImmediatePropagation();
    const {portal:action,value}=button.dataset;
    if (button.dataset.action==='topup') {
      dialog(`<h2>เติมเครดิตทดลอง</h2>${form('payment',field('ช่องทางจำลอง',
        '<select name="channel"><option value="demo-transfer">โอนจำลอง</option><option value="demo-wallet">กระเป๋าจำลอง</option></select>') +
        field('จำนวนบาท',input('amount','type="number" min="1" max="10000" step="0.01" required value="100"')),
        'ยืนยันการเติมเครดิต',id())}<button class="textbtn" data-action="close">ปิด</button>`);
      return;
    }
    if (action==='platform-choice') {
      const root=button.closest('#catalog-filters,#mock-order-form');
      root.querySelector('[name=platform]').value=value;
      renderFilters(root);
      return;
    }
    if (action==='theme') {
      const dark=document.documentElement.classList.toggle('dark-theme');
      localStorage.setItem('socialone-theme',dark?'dark':'light');
      button.setAttribute('aria-pressed',String(dark));
      return;
    }
    if (action==='pick') { openOrder=value; page='new-order'; render(); return; }
    if (action==='catalog-page') {
      catalogPageIndex=Number(value);
      renderFilters(document.querySelector('#catalog-filters'),false);
      return;
    }
    if (action==='draft-page') { draftPage=Number(value); render(); return; }
    if (action==='paginate') {
      orderPage=Number(value);
      const isAdmin=user.role==='admin';
      document.querySelector('#order-results').innerHTML=history(isAdmin?admin.orders:orders,isAdmin);
      return;
    }
    busy=true; button.disabled=true;
    try {
      if (action==='detail') await orderDialogView(Number(value));
      else if (action==='delete-role') {
        if (!confirm('ลบบทบาทนี้?')) return;
        await api('admin/role',{id:Number(value),delete:true});
        await refresh();
        toast('ลบบทบาทแล้ว');
      }
      else if (action==='import-provider') {
        const {sync}=await api('admin/provider',{action:'services', import_drafts:true});
        await refresh();
        toast('Sync สำเร็จ · ใหม่ '+sync.new+' · เปลี่ยน '+sync.changed+' · หาย '+sync.removed);
      } else {
        if (['cancel-order','refund'].includes(action) && !confirm('ยืนยันการคืนเครดิตทดลอง?')) return;
        if (action==='advance-order') await api('admin/advance',{order_id:Number(value),expected_status:button.dataset.status});
        else await api('order-action',{order_id:Number(value),action:action==='cancel-order'?'cancel':action});
        await refresh(); toast('อัปเดตคำสั่งซื้อแล้ว');
      }
    } catch(error) { toast(error.message); }
    finally { busy=false; button.disabled=false; }
  }, true);

  document.addEventListener('submit', async event => {
    const root=event.target;
    if (!root.matches('#mock-order-form, form[data-portal-form]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy) return;
    busy=true;
    const submit=root.querySelector('button[type=submit]');
    const errorNode=root.querySelector('.error');
    submit.disabled=true;
    errorNode.textContent='';
    try {
      if (root.id==='mock-order-form') {
        const list=targets(root);
        const data=payload(root);
        if (!list.length || list.length>25 || list.some(url=>!validTarget(url)))
          throw new Error('กรอก URL แบบ HTTP หรือ HTTPS ไม่เกิน 25 ลิงก์');
        const service=catalog.find(item=>item.id===data.service_id);
        if (!service) throw new Error('กรุณาเลือกบริการ');
        const quote=await api('quote',data);
        const total=quote.total*list.length;
        if (!(await confirmOrder(service,data,list,total))) {
          submit.disabled=false;
          submit.focus();
          return;
        }
        const response=await api('mock-orders',{...data,targets:list,request_id:root.dataset.request,expected_total:total});
        page='orders'; orderFilter=''; orderPage=0;
        await refresh(); toast(`สร้างคำสั่งซื้อ ${response.orders.map(x=>'#'+x).join(', ')} แล้ว`);
        return;
      }
      const route=root.dataset.portalForm;
      const data=Object.fromEntries(new FormData(root));
      for (const key of ['suspended','discount','active','provider_allowed']) if (key in data) data[key]=Number(data[key]);
      if (route==='admin/catalog') {
        for (const key of ['minimum','maximum','refill','cancel']) data[key]=Number(data[key]);
        for (const key of ['cost','price','markup','fixed_markup','minimum_price']) data[key]=Math.round(Number(data[key])*100);
        if (root.dataset.key) data.id=Number(root.dataset.key);
      }
      if (route==='admin/wallet-adjust') data.customer_id=Number(data.customer_id);
      if (route==='payment'||route==='admin/wallet-adjust') {
        data.amount=Math.round(Number(data.amount)*100); data.request_id=root.dataset.key;
      }
      if (['admin/user','admin/ticket','admin/role-assignment'].includes(route)) data.id=Number(root.dataset.key);
      if (route==='admin/role') {
        data.permissions=new FormData(root).getAll('permissions');
        if (root.dataset.key) data.id=Number(root.dataset.key);
      }
      if (route==='admin/role-assignment') data.role_id=data.role_id ? Number(data.role_id) : null;
      const saved = await api(route,data);
      if (route==='password') {
        user=null; authMode='login'; auth(); toast('เปลี่ยนรหัสผ่านแล้ว กรุณาเข้าสู่ระบบอีกครั้ง'); return;
      }
      user=(await api('me')).user;
      await refresh();
      toast(saved.backup ? 'สำรองแล้ว: '+saved.backup : 'บันทึกแล้ว');
    } catch(error) { errorNode.textContent=error.message; }
    finally { busy=false; if (root.isConnected) submit.disabled=false; }
  }, true);
  return {load, view, bind};
})();
