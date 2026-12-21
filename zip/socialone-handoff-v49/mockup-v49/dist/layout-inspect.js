/* Shared layout assertions for regression and UI Review. */
(()=>{
 function intentionalClip(el,win){
  for(let p=el.parentElement;p&&p!==win.document.body&&p!==win.document.documentElement;p=p.parentElement){
   if(/auto|scroll|hidden|clip/.test(win.getComputedStyle(p).overflowX)&&p.scrollWidth>p.clientWidth+2)return true
  }return false
 }
 function inspect(fr,id,dim,errors){
  const win=fr.contentWindow,d=win.document,m=d.querySelector("#main"),html=d.documentElement,viewport=html.clientWidth,issues=[];
  if(d.body.dataset.screen!==String(id)||!m?.innerText.trim())issues.push("ไม่พบเนื้อหาหน้าจอ");
  if(html.scrollWidth>viewport+3)issues.push("หน้าเว็บล้นขอบ "+(html.scrollWidth-viewport)+"px");
  if(m&&m.scrollWidth>m.clientWidth+3)issues.push("เนื้อหาล้นขอบ "+(m.scrollWidth-m.clientWidth)+"px");
  const footer=d.querySelector("#site-footer"),layout=d.querySelector("#layout");
  if(!footer?.innerText.trim()||footer.getBoundingClientRect().top<layout.getBoundingClientRect().bottom-2)issues.push("ตำแหน่ง Footer");
  if(!d.querySelector(".appbar-progress")||!d.querySelector("#back-to-top"))issues.push("ไม่พบระบบ Motion");
  // Brand identity is shared across all 106 routes and both shells.
  for(const container of ["#header","#site-footer"]){
   const a=d.querySelector(container+" .cyberbrand"),img=a?.querySelector(".brand-art");
   if(!img||!img.getAttribute("src")?.includes("socialone-logo-")){issues.push("ไม่พบโลโก้ใหม่ "+container);continue}
   if(!a.classList.contains("brand-custom")){
    const r=img.getBoundingClientRect(),ar=a.getBoundingClientRect();
    if(!r.width||!r.height||r.left<ar.left-1||r.right>ar.right+1||r.right>viewport+1||Math.abs(r.width/r.height-750/157)>.08)issues.push("โลโก้ผิดสัดส่วน "+container);
    if(img.complete&&!img.naturalWidth)issues.push("ไฟล์โลโก้โหลดไม่ได้ "+container);
   }
  }
  if(!d.querySelector('link[rel="icon"][href*="favicon.ico"]'))issues.push("ไม่พบ Favicon");
  const authHero=d.querySelector(".auth-illustration");
  if(viewport<=640&&authHero&&authHero.getBoundingClientRect().height>150)issues.push("แบนเนอร์เข้าสู่ระบบสูงเกินไป");
  const overflow=[];
  for(const e of d.querySelectorAll("#main :is(button,a,input,select,textarea,h1,h2,h3,p,.panel,.stat,.tablewrap,.kv),#header :is(button,a,input,summary),#bottom a")){
   const r=e.getBoundingClientRect(),style=win.getComputedStyle(e);
   if(!r.width||!r.height||style.visibility==="hidden"||intentionalClip(e,win))continue;
   if(r.left<-3||r.right>viewport+3)overflow.push(e.tagName.toLowerCase()+": "+(e.textContent.trim()||e.getAttribute("aria-label")||e.className).toString().slice(0,40))
  }
  if(overflow.length)issues.push("องค์ประกอบล้นขอบ: "+overflow.slice(0,3).join(" | "));
  // Ordinary text actions must stay compact, excluding purpose-built tile cards.
  const oversized=[],clipped=[],undersized=[];
  for(const e of d.querySelectorAll("#main :is(button,a).primary,#main :is(button,a).ghost,#main :is(button,a).contact-btn,#main :is(button,a).hero-cta")){
   const r=e.getBoundingClientRect(),cs=win.getComputedStyle(e);
   if(!r.width||!r.height||cs.visibility==="hidden")continue;
   if(r.height<28)undersized.push((e.textContent.trim()||e.getAttribute("aria-label")||"ปุ่ม").slice(0,36)+" "+Math.round(r.height)+"px");
   if((e.scrollWidth>e.clientWidth+3||e.scrollHeight>e.clientHeight+3)&&e.textContent.trim())clipped.push(e.textContent.trim().slice(0,36));
   if(r.height>59)oversized.push((e.textContent.trim()||e.getAttribute("aria-label")||"ปุ่ม").slice(0,36)+" "+Math.round(r.height)+"px");
  }
  if(oversized.length)issues.push("ปุ่มขนาดสูงผิดปกติ: "+oversized.slice(0,4).join(" | "));
  if(clipped.length)issues.push("ข้อความในปุ่มไม่พอดี: "+clipped.slice(0,4).join(" | "));
  if(undersized.length)issues.push("ปุ่มเล็กผิดปกติ: "+undersized.slice(0,4).join(" | "));
  // Layout and symmetry: test actual card geometry, not just page-level overflow.
  const uneven=[],artClips=[],bottomRows=[];
  const visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&win.getComputedStyle(e).visibility!=="hidden";
  for(const grid of d.querySelectorAll("#main :is(.game-grid,.listing-grid,.social-grid,.stats,.package-grid,.so-platform-grid,.compare-grid,.member-plan-grid,.member-rail-grid)")){
   const rows=[];
   for(const child of Array.from(grid.children).filter(visible)){
    const r=child.getBoundingClientRect(),row=rows.find(item=>Math.abs(item.top-r.top)<3);
    if(row)row.cells.push({e:child,r});else rows.push({top:r.top,cells:[{e:child,r}]});
   }
   for(const row of rows){
    if(row.cells.length<2)continue;
    const a=row.cells[0],aligned=row.cells.every(x=>Math.abs(x.e.offsetWidth-a.e.offsetWidth)<2&&Math.abs(x.e.offsetHeight-a.e.offsetHeight)<2);
    if(!aligned)uneven.push(grid.className);
    if(grid.classList.contains("game-grid")){
     const priceBottoms=row.cells.map(x=>x.e.querySelector(".game-info p")?.getBoundingClientRect().bottom).filter(x=>x!=null);
     if(priceBottoms.length>1&&Math.max(...priceBottoms)-Math.min(...priceBottoms)>3)bottomRows.push("ราคาเกม");
    }
   }
  }
  for(const art of d.querySelectorAll("#main .signature-art")){
   if(!visible(art))continue;
   const title=art.querySelector("strong"),line=art.querySelector(".doodle-line");
   if(!title||!line)continue;
   const r=art.getBoundingClientRect(),t=title.getBoundingClientRect(),l=line.getBoundingClientRect();
   if(t.left<r.left-1||t.right>r.right+1||t.top<r.top-1||t.bottom>r.bottom+1||l.bottom>r.bottom+1||l.top<t.bottom-3)artClips.push(title.textContent.trim());
  }
  if(d.body.dataset.admin==="yes"){for(const g of d.querySelectorAll(".admin-shortcuts,.admin-price-grid,.admin-metric-grid")){const children=[...g.children].filter(visible);for(const c of children){if(c.scrollWidth>c.clientWidth+4)issues.push("Admin card overflow: "+c.textContent.slice(0,35));}}}if(uneven.length)issues.push("ขนาดการ์ดในแถวไม่เท่ากัน: "+[...new Set(uneven)].slice(0,3).join(" | "));
  if(bottomRows.length)issues.push("แนวราคาไม่เสมอกัน");
  if(artClips.length)issues.push("ชื่อเกมหรือลวดลายทับกัน: "+artClips.slice(0,3).join(" | "));
  if(footer&&html.scrollHeight<=win.innerHeight+3){
   const padding=parseFloat(win.getComputedStyle(d.body).paddingBottom)||0;
   if(footer.getBoundingClientRect().bottom+padding<win.innerHeight-3)issues.push("Footer ไม่ชิดพื้นที่ด้านล่าง");
  }
  if(errors.length)issues.push(...errors.splice(0));
  return {id,width:dim.w,device:dim.label,issues};
 }

 window.SocialOneLayoutInspect=inspect;
})();
