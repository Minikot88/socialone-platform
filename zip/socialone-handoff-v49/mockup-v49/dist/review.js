(()=>{
 const sizes={
  desktop:{w:1440,h:900,label:"Desktop 1440"},tablet:{w:820,h:1024,label:"Tablet 820"},mobile:{w:390,h:844,label:"Mobile 390"},
  m320:{w:320,h:720,label:"Mobile 320"},m360:{w:360,h:800,label:"Mobile 360"},m430:{w:430,h:932,label:"Mobile 430"},
  edge640:{w:640,h:900,label:"Breakpoint 640"},edge641:{w:641,h:900,label:"Breakpoint 641"},t768:{w:768,h:1024,label:"Tablet 768"},
  landscape:{w:844,h:390,label:"Mobile landscape 844"},edge960:{w:960,h:720,label:"Breakpoint 960"},edge961:{w:961,h:720,label:"Breakpoint 961"},
  laptop:{w:1024,h:768,label:"Laptop 1024"},edge1180:{w:1180,h:820,label:"Breakpoint 1180"},edge1181:{w:1181,h:820,label:"Breakpoint 1181"},
  wide:{w:1920,h:1080,label:"Desktop 1920"},ultra:{w:2560,h:1440,label:"Wide 2560"}
 };
 const auditSizes=Object.values(sizes),total=screens.length*auditSizes.length;
 const $=q=>document.querySelector(q),select=$("#screen"),theme=$("#theme"),frame=$("#preview"),stage=$("#stage"),box=$("#framebox");
 let selected="desktop",running=false;
 const groupLabels=groups.map(g=>g[0]);
 groupLabels.forEach((g,i)=>{const og=document.createElement("optgroup");og.label=g;screens.filter(s=>s.group===i).forEach(s=>{const o=document.createElement("option");o.value=s.id;o.textContent=s.id+". "+s.title;og.append(o)});select.append(og)});
 const params=new URLSearchParams(location.search),requested=Number(params.get("screen"));if(requested>=1&&requested<=screens.length)select.value=String(requested);
 theme.value=localStorage.getItem("so-theme")==='"dark"'?"dark":"light";
 const src=(id,inline=false)=>"/?v=44&previewTheme="+theme.value+(inline?"&adminPreview=1":"")+"#"+id;
 function fit(){const {w,h}=sizes[selected],available=stage.clientWidth-24,scale=Math.max(.1,Math.min(1,available/w));frame.style.width=w+"px";frame.style.height=h+"px";frame.style.transform="scale("+scale+")";box.style.width=w*scale+2+"px";box.style.height=h*scale+2+"px";$("#dimension").textContent=w+" × "+h+" px"+(scale<.995?" · "+Math.round(scale*100)+"%":"")}
 function update(){const id=Number(select.value)||1;const url=src(id);frame.src=url;$("#screen-name").textContent=screens[id-1].title;$("#open").href=url;fit()}
 const sizeSelect=$("#viewport-size");
 Object.entries(sizes).sort((a,b)=>a[1].w-b[1].w).forEach(([key,dim])=>{const opt=document.createElement("option");opt.value=key;opt.textContent=dim.w+" × "+dim.h+" · "+dim.label;sizeSelect.append(opt)});
 function pickSize(key){selected=key;sizeSelect.value=key;document.querySelectorAll("[data-device]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.device===key)));fit()}
 document.querySelectorAll("[data-device]").forEach(b=>b.addEventListener("click",()=>pickSize(b.dataset.device)));
 sizeSelect.addEventListener("change",()=>pickSize(sizeSelect.value));sizeSelect.value=selected;
 select.addEventListener("change",update);theme.addEventListener("change",update);new ResizeObserver(fit).observe(stage);update();
 const inspect=window.SocialOneLayoutInspect;
 async function run(scope="all"){
  const inline=scope==="inline",ids=inline?[1,3,6,7,13,17,18,21,22,26,54,61]:(scope==="admin"?[...Array.from({length:31},(_,i)=>i+72),109,110]:screens.map(s=>s.id));
  if(running)return;running=true;$("#run").disabled=true;$("#theme").disabled=true;for(const b of document.querySelectorAll(".audit-actions button"))b.disabled=true;$("#details").hidden=true;$("#issues").replaceChildren();const out=$("#result"),all=[];let done=0;const expected=ids.length*auditSizes.length;
  out.textContent="กำลังตรวจ 0 / "+expected;
  try{
   for(let batch=0;batch<auditSizes.length;batch+=6) await Promise.all(auditSizes.slice(batch,batch+6).map(async dim=>{
    const fr=document.createElement("iframe");fr.className="audit-frame";fr.title="ทดสอบ "+dim.label;fr.style.width=dim.w+"px";fr.style.height=dim.h+"px";
    document.body.append(fr);
    try{
     await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("โหลดหน้าทดสอบไม่สำเร็จ")),12000);fr.onload=()=>{clearTimeout(timeout);resolve()};fr.src=src(ids[0],inline)});
     const win=fr.contentWindow,errors=[];win.addEventListener("error",e=>errors.push(e.message));win.addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));
     await win.document.fonts.ready;
     for(const id of ids){
      if(win.location.hash!=="#"+id)await new Promise(resolve=>{win.addEventListener("hashchange",resolve,{once:true});win.location.hash=String(id)});
      const report=inspect(fr,id,dim,errors);if(inline&&(!win.document.querySelector(".inline-admin-bar")||win.document.body.dataset.admin!=="yes"))report.issues.push("ไม่อยู่ในบริบท Admin");all.push(report);done++;out.textContent="กำลังตรวจ "+done+" / "+expected;
      if(id%8===0)await new Promise(resolve=>setTimeout(resolve,0));
     }
    }finally{fr.remove()}
   }));
   if(scope==="all")window.SocialOnePageReport?.record("layout",theme.value,all.map(x=>({id:x.id,ok:x.issues.length===0})));
   const issues=all.filter(x=>x.issues.length);out.textContent="ตรวจแล้ว "+all.length+" กรณี · ผ่าน "+(all.length-issues.length)+" · ต้องตรวจสอบ "+issues.length+" · "+theme.value;
   if(issues.length){$("#details").hidden=false;issues.forEach(x=>{const li=document.createElement("li");li.textContent=x.device+" · "+x.id+" "+screens[x.id-1].title+" — "+x.issues.join("; ");$("#issues").append(li)})}
  }catch(e){out.textContent="ตรวจไม่ครบ: "+e.message+" ("+done+"/"+expected+")"}
  finally{running=false;$("#run").disabled=false;$("#theme").disabled=false;for(const b of document.querySelectorAll(".audit-actions button"))b.disabled=false}
 }
 $("#run").addEventListener("click",()=>run("all"));$("#run-admin-layout").addEventListener("click",()=>run("admin"));$("#run-inline-layout").addEventListener("click",()=>run("inline"));
})();
