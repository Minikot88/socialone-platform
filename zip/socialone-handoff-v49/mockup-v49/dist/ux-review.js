(() => {
 const $=s=>document.querySelector(s),out=$("#ux-result"),log=$("#ux-log");
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function frame(theme,w=1440,h=900){
  const f=document.createElement("iframe");
  Object.assign(f.style,{position:"fixed",left:"-200vw",top:"0",width:w+"px",height:h+"px",border:"0"});
  f.title="UX QA "+theme;document.body.append(f);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("โหลด QA ไม่สำเร็จ")),15000);f.onload=()=>{clearTimeout(timer);resolve()};f.src="/?v=44&qa=1&previewTheme="+theme+"#1"});
  return f;
 }
 const rgb=s=>{const n=String(s).match(/[\d.]+/g)?.map(Number);const factor=String(s).startsWith("color(srgb ")?255:1;return n&&n.length>=3?[n[0]*factor,n[1]*factor,n[2]*factor,n[3]??1]:null};
 const blend=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
 const lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 function scan(f){
  const w=f.contentWindow,d=f.contentDocument,main=d.querySelector("#main"),walker=d.createTreeWalker(main,w.NodeFilter.SHOW_TEXT),seen=new Set(),issues=[];let checked=0,skipped=0;
  function check(el,txt,placeholder=false){
   if(!el||!txt.trim()||!el.getClientRects().length||el.closest("[hidden],.hidden,[aria-hidden=true],script,style,svg"))return;
   const s=w.getComputedStyle(el,placeholder?"::placeholder":null);if(s.visibility!=="visible")return;
   const token=el.tagName+"."+(typeof el.className==="string"?el.className.trim().replace(/\s+/g,"."):"")+(placeholder?"::placeholder":"");
   const fg=rgb(s.color);if(!fg)return;
   let chain=[],bg=[255,255,255,1],node=el;
   while(node){const a=w.getComputedStyle(node);if(a.visibility==="hidden"||a.display==="none")return;if(a.backgroundImage!=="none"){skipped++;return}const c=rgb(a.backgroundColor);if(c){chain.push(c);if(c[3]===1)break}node=node.parentElement}
   for(const c of chain.reverse())bg=blend(c,bg);
   const color=blend(fg,bg),ratio=contrast(color,bg),large=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.667&&Number(s.fontWeight)>=700),min=large?3:4.5;
   const key=[token,s.color,bg.map(Math.round).join(","),min].join("|");if(seen.has(key))return;seen.add(key);checked++;
   if(ratio<min-.005)issues.push({key,ratio:ratio.toFixed(2),min,txt:txt.trim().slice(0,65)});
  }
  let node;while(node=walker.nextNode())check(node.parentElement,node.textContent);
  for(const i of main.querySelectorAll("input[placeholder],textarea[placeholder]"))if(!i.value)check(i,i.placeholder,true);
  return {issues,checked,skipped};
 }
 async function run(type){
  const buttons=[$("#run-ux"),$("#run-contrast"),$("#run-ticket")];buttons.forEach(b=>b.disabled=true);log.textContent="";$("#ux-details").hidden=true;
  try{
   if(type==="search"||type==="ticket"){
    let tests=[];for(const theme of ["light","dark"])for(const [name,w,h] of [["Desktop",type==="ticket"?1280:1440,900],["Tablet",820,1024],["Mobile",390,844]]){
     const f=await frame(theme,w,h);try{const qa=f.contentWindow.SocialOneQA;if(!qa)throw Error("ไม่พบ QA");tests.push(...(type==="ticket"?[...qa.ticketScenarios(),...await qa.adminTicketScenarios()]:qa.uxScenarios()).map(t=>({...t,name:theme+" "+name+" · "+t.name})));out.textContent=tests.filter(t=>t.ok).length+"/"+tests.length+" PASS"}finally{f.remove()}
    }
    log.textContent=tests.map(t=>(t.ok?"PASS":"FAIL")+" "+t.name+(t.error?" · "+t.error:"")).join("\n");
    out.textContent=(type==="ticket"?"Ticket #64/#65/#98: ":"Search / Offline: ")+tests.filter(t=>t.ok).length+"/"+tests.length+" PASS";
   }else{
    let checked=0,skipped=0,groups=new Map(),done=0;
    for(const theme of ["light","dark"]){const f=await frame(theme);try{const qa=f.contentWindow.SocialOneQA;if(!qa)throw Error("ไม่พบ QA");
     for(const [id,empty] of [...Array.from({length:110},(_,i)=>[i+1,false]),...[47,48,49,50,51,52,53,63,17].map(id=>[id,true])]){
      empty?qa.emptyState(id):qa.reset(id);const r=scan(f);checked+=r.checked;skipped+=r.skipped;r.issues.forEach(x=>{const key=theme+" "+x.key;let g=groups.get(key);if(!g)groups.set(key,g={...x,pages:[],theme});g.pages.push(id+(empty?" empty":""))});done++;if(done%5===0){out.textContent="กำลังตรวจ "+done+"/230";await delay(0)}
     }
    }finally{f.remove()}}
    log.textContent=[...groups.values()].map(g=>g.theme+" "+g.ratio+"/"+g.min+" "+g.key+" | "+g.txt+" | หน้า "+g.pages.join(",")).join("\n")||"ไม่พบคู่สีต่ำกว่าเกณฑ์ในขอบเขตที่ตรวจ";
    out.textContent="Contrast: "+done+" กรณี · "+checked+" คู่สี · "+groups.size+" กลุ่มสีต่ำกว่าเกณฑ์ · ข้ามพื้นหลังภาพ/ไล่สี "+skipped+" จุด";
   }
  }catch(e){out.textContent="ตรวจไม่สำเร็จ: "+e.message}finally{$("#ux-details").hidden=false;buttons.forEach(b=>b.disabled=false)}
 }
 $("#run-ux").onclick=()=>run("search");$("#run-contrast").onclick=()=>run("contrast");$("#run-ticket").onclick=()=>run("ticket");
})();
