/* Shared SocialOne navigation and footer. Storefront and administration share the same shell. */
const shellChevron=()=>'<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const shellLink=(id,label,icon,extra='')=>`<a class="shell-menu-item" href="#${id}">${ico(icon,19)}<span>${esc(label)}</span>${extra}</a>`;
const shellAction=(action,label,icon)=>`<button type="button" class="shell-menu-item" data-action="${action}">${ico(icon,19)}<span>${esc(label)}</span></button>`;
function renderAppBar(){
  const admin=(state.id>=72&&state.id<=102||state.id===109||state.id===110);
  const accountActive=state.id>=29&&state.id<=53;
  const moreActive=(state.id>=54&&state.id<=71)||admin;
  $("#header").innerHTML=`<div class="appbar"><div class="appbar-inner">
    <div class="appbar-identity">${brand()}${admin?'<span class="appbar-admin-name">ศูนย์จัดการ</span>':''}</div>
    <form id="global-search" class="appbar-search" role="search">
      ${ico("search",20)}<input name="q" aria-label="ค้นหาทั่วทั้งเว็บไซต์" placeholder="ค้นหาเกม บริการ และสินค้า" value="${esc(state.search)}" autocomplete="off"><button type="submit" aria-label="ค้นหา">ค้นหา</button>
    </form>
    <div class="appbar-actions">
      <button type="button" class="appbar-icon appbar-mobile-search" data-shell-search aria-label="เปิดช่องค้นหา">${ico("search",22)}</button>
      ${admin?'<button class="appbar-admin-nav" type="button" data-action="menu" aria-label="เปิดเมนูจัดการระบบ">'+ico("grid",20)+'<span>จัดการ</span></button><a class="appbar-return" href="#1">'+ico("home",19)+'<span>กลับหน้าร้าน</span></a>':'<a class="appbar-icon appbar-cart'+(state.id===48?' current':'')+'" href="#48" aria-label="ตะกร้าสินค้า">'+ico("cart",22)+(state.cart.length?'<span class="appbar-count">'+state.cart.length+'</span>':'')+'</a>'}
      <details class="appbar-menu account-menu">
        <summary class="appbar-account ${accountActive?"current":""}" aria-label="เมนูบัญชี">${ico("user",20)}<span>บัญชี</span>${shellChevron()}</summary>
        <div class="shell-popover account-popover">
          <div class="shell-account-intro"><div class="shell-avatar">${ico("user",24)}</div><div><strong>บัญชีของฉัน</strong><small>พื้นที่ทดลองใช้งาน</small></div></div>
          <a class="shell-signin" href="#29">เข้าสู่ระบบ</a>
          <div class="shell-menu-group">${shellLink(36,"ภาพรวมบัญชี","user")}${shellLink(50,"คำสั่งซื้อ","order")}${shellLink(45,"กระเป๋าเงิน","wallet",'<b class="shell-amount">'+money(state.balance)+'</b>')}${shellLink(38,"รายการโปรด","heart")}${shellLink(40,"การแจ้งเตือน","bell")}</div>
        </div>
      </details>
      <span class="appbar-separator"></span>
      <details class="appbar-menu more-menu">
        <summary class="appbar-more ${moreActive?"current":""}" aria-label="เมนูเพิ่มเติม">${ico("menu",22)}<span>เมนู</span></summary>
        <div class="shell-popover more-popover">
          <div class="shell-menu-group"><div class="shell-menu-heading">ข้อมูลและช่วยเหลือ</div>${shellLink(54,"ข่าวสารและกิจกรรม","news")}${shellLink(61,"ศูนย์ช่วยเหลือ","help")}${shellLink(67,"ติดต่อเรา","social")}</div>
          <div class="shell-menu-group"><div class="shell-menu-heading">การตั้งค่า</div>${shellAction("language","ภาษาไทย","globe")}${shellAction("theme",state.theme==="dark"?"โหมดสว่าง":"โหมดมืด",state.theme==="dark"?"sun":"moon")}</div>
          <div class="shell-menu-group"><div class="shell-menu-heading">พื้นที่ทดลอง</div>${shellLink(72,"ศูนย์จัดการระบบ","shield")}${shellAction("menu","ทะเบียน 110 หน้าจอ","grid")}<a class="shell-menu-item" href="ui-review.html?screen=${state.id}">${ico("gear",19)}<span>ตรวจหน้าจอทุกขนาด</span></a></div>
        </div>
      </details>
    </div>
  </div></div>`;
  // Main navigation is an independent bar, never a second dark utility toolbar.
  $("#market-navigation").innerHTML=admin?'':`<nav class="market-dock" aria-label="เมนูหลัก"><div class="market-dock-inner">
      ${navItems.slice(0,9).map(([id,label,icon])=>`<a class="market-dock-link ${navActive(id)?"active":""} ${id===1?"dock-home":""} ${id===3?"dock-promo":""}" href="#${id}" ${navActive(id)?'aria-current="page"':''}>${id===1?ico("home",18):id===3?ico("news",18):''}<span>${esc(label)}</span></a>`).join("")}
    </div></nav>`;
}
function renderBottomBar(){
  const list=[[1,"home","หน้าแรก"],[6,"game","เติมเกม"],[50,"order","คำสั่งซื้อ"],[38,"heart","รายการโปรด"],[37,"user","บัญชี"]];
  const active=(id)=>id===1?state.id===1:id===6?state.id>=6&&state.id<=12:id===50?state.id>=48&&state.id<=53:id===38?state.id===38:id===37?(state.id>=29&&state.id<=44&&state.id!==38):false;
  $("#bottom").innerHTML=list.map(([id,icon,label])=>`<a href="#${id}" class="${active(id)?"active":""}" ${active(id)?'aria-current="page"':''}>${ico(icon,22)}<span>${label}</span></a>`).join("");
}
const footLink=(id,label)=>`<a href="#${id}">${esc(label)}</a>`;
function renderSiteFooter(){
  const admin=(state.id>=72&&state.id<=102||state.id===109||state.id===110);
  $("#site-footer").innerHTML=admin?`<div class="footer-compact">${brand(72,"SocialOne Admin")}<span>พื้นที่ทดลอง · ไม่เชื่อมต่อ API</span>${footLink(1,"กลับหน้าร้าน")}</div>`:
  `<div class="footer-inner">
    <div class="footer-content">
      <div class="footer-brand">${brand()}<p>ศูนย์รวมเกมและบริการดิจิทัล</p><a class="footer-contact" href="#67">${ico("help",19)} ติดต่อทีมงาน</a></div>
      <div class="footer-links"><h2>บริการ</h2>${footLink(6,"เติมเกม")}${footLink(13,"บริการโซเชียล")}${footLink(18,"ตลาดไอดีเกม")}${footLink(22,"อุปกรณ์เกมมิ่ง")}${footLink(26,"สมาชิกดิจิทัล")}${footLink(107,"เติมเงินมือถือ")}${footLink(108,"บัตรเติมเงิน")}</div>
      <div class="footer-links"><h2>ช่วยเหลือ</h2>${footLink(61,"ศูนย์ช่วยเหลือ")}${footLink(62,"คำถามที่พบบ่อย")}${footLink(50,"ประวัติคำสั่งซื้อ")}${footLink(54,"ข่าวสารและกิจกรรม")}</div>
      <div class="footer-links"><h2>เกี่ยวกับเรา</h2>${footLink(66,"เกี่ยวกับ SocialOne")}${footLink(68,"ข้อกำหนดการใช้งาน")}${footLink(69,"นโยบายความเป็นส่วนตัว")}${footLink(70,"นโยบายคืนเงิน")}${footLink(71,"การเปิดเผย Affiliate")}</div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} SocialOne</span><span class="footer-demo">${ico("shield",16)} Mockup · ข้อมูลจำลอง ไม่มีธุรกรรมจริง</span></div>
  </div>`;
}
// Close popovers when the user selects an item, clicks outside, or presses Escape.
// Native details/summary still supports keyboard and touch without dependencies.
document.addEventListener("click",e=>{
  const search=e.target.closest("[data-shell-search]");
  if(search){
    const form=$("#global-search");
    const isOpen=form.classList.toggle("search-open");
    search.setAttribute("aria-expanded",String(isOpen));
    if(isOpen) form.querySelector("input").focus();
  }
  const selected=e.target.closest(".appbar-menu");
  document.querySelectorAll(".appbar-menu[open]").forEach(d=>{
    if(d!==selected||e.target.closest(".shell-menu-item,.shell-signin")) d.open=false;
  });
});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape")return;
  document.querySelectorAll(".appbar-menu[open]").forEach(d=>{d.open=false;d.querySelector("summary")?.focus()});
  const form=$("#global-search");if(form?.classList.contains("search-open")){form.classList.remove("search-open");document.querySelector("[data-shell-search]")?.setAttribute("aria-expanded","false");document.querySelector("[data-shell-search]")?.focus()}
});
