/* Shared motion controller: one animation frame for scroll, one observer for reveal,
   no layout-forcing animation restarts, and motion never blocks application actions. */
(()=>{
  const header=document.querySelector("#header"),main=document.querySelector("#main");
  if(!header||!main)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const topButton=document.createElement("button");
  topButton.type="button";topButton.id="back-to-top";topButton.tabIndex=-1;
  topButton.setAttribute("aria-label","กลับด้านบน");
  topButton.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6M12 8v13"/></svg>';
  document.body.appendChild(topButton);
  topButton.addEventListener("click",()=>window.scrollTo({top:0,behavior:reduced.matches?"instant":"smooth"}));
  let ticking=false,scanPending=false,lastProgress=-1,routeAnimation=null;
  function progress(){
    const doc=document.documentElement,y=Math.max(window.scrollY,0),full=Math.max(0,doc.scrollHeight-window.innerHeight);
    const value=full?Math.min(1,y/full):0;
    if(Math.abs(value-lastProgress)>.001||value===0||value===1){header.style.setProperty("--page-progress",value);lastProgress=value}
    header.classList.toggle("is-scrolled",y>24);
    const visible=y>Math.min(600,Math.max(240,full*.65));
    if(topButton.classList.contains("visible")!==visible){topButton.classList.toggle("visible",visible);topButton.tabIndex=visible?0:-1}
  }
  function schedule(){if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;progress()})}}
  window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule,{passive:true});
  let seen=new WeakSet(),registered=new WeakSet();
  const selector=".game-card,.market-product,.card,.stat,.feature-tile,.sectionhead,.promo-strip,.title-band,.market-shortcuts,.platform-strip,.chartbars,.record-list tr,.article section";
  const observer="IntersectionObserver" in window?new IntersectionObserver(entries=>{
    let stagger=0;
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      if(reduced.matches||seen.has(entry.target)||!entry.target.isConnected)continue;
      seen.add(entry.target);entry.target.style.setProperty("--reveal-delay",Math.min(stagger++,4)*26+"ms");
      entry.target.classList.add("motion-reveal");
      entry.target.addEventListener("animationend",e=>{if(e.animationName==="reveal-in")entry.target.classList.remove("motion-reveal")},{once:true});
    }
  },{threshold:0.04,rootMargin:"0px 0px -3% 0px"}):null;
  function scan(){
    if(!observer||reduced.matches){observer?.disconnect();return}
    main.querySelectorAll(selector).forEach(el=>{
      if(seen.has(el)||registered.has(el))return;
      // Do not apply two reveal animations to nested targets.
      if(el.parentElement?.closest(selector))return;
      const r=el.getBoundingClientRect();
      if(r.height&&r.top<window.innerHeight*.97&&r.bottom>0){seen.add(el);return}
      registered.add(el);observer.observe(el);
    });
  }
  function queueScan(){if(!scanPending){scanPending=true;requestAnimationFrame(()=>{scanPending=false;scan();schedule()})}}
  function dockIntoView(){
    const dock=document.querySelector(".market-dock"),active=dock?.querySelector(".market-dock-link.active");
    if(!active||!dock||dock.scrollWidth<=dock.clientWidth+2)return;
    const a=active.getBoundingClientRect(),d=dock.getBoundingClientRect();
    if(a.left<d.left||a.right>d.right)dock.scrollTo({left:dock.scrollLeft+a.left-d.left-(d.width-a.width)/2,behavior:reduced.matches?"instant":"smooth"});
  }
  function animateRoute(){
    routeAnimation?.cancel();
    if(reduced.matches)return;
    if(main.animate)routeAnimation=main.animate([{opacity:.66,translate:"0 7px"},{opacity:1,translate:"0 0"}],{duration:250,easing:"cubic-bezier(.22,.75,.28,1)"});
    else{main.classList.remove("route-enter");requestAnimationFrame(()=>main.classList.add("route-enter"))}
  }
  let screen=String(state.id);
  function routeMotion(){
    const next=String(state.id);
    if(next!==screen){
      screen=next;observer?.disconnect();seen=new WeakSet();registered=new WeakSet();animateRoute()
    }
    queueScan();requestAnimationFrame(dockIntoView);
  }
  const existingShow=show;
  show=function(id){existingShow(id);routeMotion()};
  function ensureProgress(){
    if(!header.querySelector(".appbar-progress")){
      const bar=document.createElement("div");bar.className="appbar-progress";bar.setAttribute("aria-hidden","true");header.appendChild(bar);
    }
  }
  new MutationObserver(()=>{ensureProgress();schedule()}).observe(header,{childList:true});
  new MutationObserver(queueScan).observe(main,{subtree:true,childList:true});
  reduced.addEventListener?.("change",()=>{
    if(reduced.matches){observer?.disconnect();routeAnimation?.cancel();main.classList.remove("route-enter");main.querySelectorAll(".motion-reveal").forEach(el=>el.classList.remove("motion-reveal"))}
    else{registered=new WeakSet();queueScan()}
  });
  const presses=new WeakMap();
  document.addEventListener("click",e=>{
    if(reduced.matches)return;
    const target=e.target.closest("button[data-action],button[data-filter],button[data-type-filter],button[data-page],button[data-package],button[data-plan],button[data-member],button[data-filter-toggle]");
    if(!target||!target.isConnected||target.disabled||!target.animate)return;
    presses.get(target)?.cancel();
    presses.set(target,target.animate([{scale:1},{scale:.96,offset:.3},{scale:1}],{duration:210,easing:"cubic-bezier(.22,.75,.28,1)"}));
  });
  main.addEventListener("animationend",e=>{if(e.target===main&&e.animationName==="route-in")main.classList.remove("route-enter")});
  ensureProgress();animateRoute();queueScan();requestAnimationFrame(dockIntoView);
})();
