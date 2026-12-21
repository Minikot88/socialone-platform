(()=>{"use strict";
const $=s=>document.querySelector(s),sizes=[[320,720],[360,800],[390,844],[430,932],[640,900],[641,900],[768,1024],[820,1024],[844,390],[960,720],[961,720],[1024,768],[1180,820],[1181,820],[1440,900],[1920,1080],[2560,1440]],inlineIds=[1,3,6,7,13,17,18,21,22,26,54,61],release="44",storeKey="socialone-full-regression-v"+release;
const entries=[...Array.from({length:110},(_,i)=>[i+1,false,false]),...inlineIds.map(id=>[id,true,false]),[1,false,true],[72,false,true]],priority=[320,820,1440,390,844],ordered=[...sizes].sort((a,b)=>(priority.indexOf(a[0])<0?99:priority.indexOf(a[0]))-(priority.indexOf(b[0])<0?99:priority.indexOf(b[0])));
const matrix=ordered.flatMap(([w,h])=>["light","dark"].map(theme=>({theme,w,h,key:theme+"-"+w}))),keyOf=r=>r.theme+"-"+r.w;
let stopped=false,running=false,records={},active={};try{records=JSON.parse(localStorage.getItem(storeKey)||"{}")}catch{}
const targets=()=>matrix.filter(d=>($("#theme").value==="all"||$("#theme").value===d.theme)&&($("#size").value==="all"||($("#size").value==="smoke"?[320,844,1440].includes(d.w):String(d.w)===$("#size").value)));
const ready=r=>r&&r.done===entries.length&&!r.issues.length&&r.layout===110&&r.motion===110&&r.workflowComplete===true&&r.flow>0&&r.flowPass===r.flow;
function totals(list){return list.reduce((a,r)=>({done:a.done+r.done,passed:a.passed+r.passed,controls:a.controls+r.controls,layout:a.layout+r.layout,motion:a.motion+r.motion,flow:a.flow+r.flow,flowPass:a.flowPass+r.flowPass,issues:a.issues.concat(r.issues)}),{done:0,passed:0,controls:0,layout:0,motion:0,flow:0,flowPass:0,issues:[]})}
function checkpoint(){try{localStorage.setItem(storeKey,JSON.stringify(records));return true}catch{return false}}
function renderReport(){
 const dims=targets(),list=dims.map(d=>active[d.key]||records[d.key]).filter(Boolean),a=totals(list),complete=dims.filter(d=>ready(records[d.key])).length,selected=dims.length*entries.length;
 $("#progress").textContent="Action "+a.done+"/"+selected+" · ผ่าน "+a.passed+" · controls "+a.controls+" · layout "+a.layout+" · route motion "+a.motion+" · workflow "+a.flowPass+"/"+a.flow+" · ปัญหา "+a.issues.length;
 $("#issues").textContent=a.issues.slice(0,1000).join("\n");$("#rows").replaceChildren();
 for(const d of dims){const r=active[d.key]||records[d.key];if(!r)continue;const tr=document.createElement("tr");for(const v of [r.theme,r.w+"×"+r.h,r.passed+"/"+entries.length,r.controls,r.layout+"/110",r.motion+"/110",r.flowPass+"/"+r.flow,r.med,r.issues.length,active[d.key]?"กำลังตรวจ":ready(r)?"PASS":"ตรวจซ้ำ"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}$("#rows").append(tr)}
 const frameNotVerified=list.filter(r=>!String(r.med).endsWith(" ms")).length;
 $("#summary").textContent=(complete===dims.length?"PASS · ขอบเขตที่วัดได้":running?"กำลังตรวจ":stopped?"หยุดชั่วคราว / ตรวจต่อได้":"พร้อมตรวจต่อ")+" · "+complete+"/"+dims.length+" ชุดเสร็จและผ่าน · Frame p50 ไม่ยืนยัน "+frameNotVerified+" ชุด · บันทึกผลตาม Version "+release;
 window.fullRegressionReport={version:release,summary:list,issues:a.issues,total:selected,...a,complete,expected:dims.length,frameNotVerified,scope:"DOM controls and workflows, responsive layout, route and sampled press/carousel animation; real device FPS not certified"};
 $("#export").disabled=!list.length;
}
$("#export").onclick=()=>{renderReport();const blob=new Blob([JSON.stringify(window.fullRegressionReport,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="socialone-v"+release+"-full-regression.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("#stop").onclick=()=>{stopped=true;$("#stop").disabled=true};
$("#clear").onclick=()=>{if(running)return;records={};active={};checkpoint();renderReport()};
for(const [w,h] of sizes){const option=document.createElement("option");option.value=String(w);option.textContent=w+" × "+h;$("#size").append(option)}
for(const e of [$("#size"),$("#theme")])e.onchange=renderReport;
let rafTimer=0;function reportSoon(){if(!rafTimer)rafTimer=setTimeout(()=>{rafTimer=0;renderReport()},250)}
async function runOne(d){
 const {theme,w,h,key}=d,prefix=theme+" "+w+"×"+h,fr=document.createElement("iframe"),holder=document.createElement("div");holder.className="qa-frame";holder.title=prefix;fr.title=prefix;fr.style.width=w+"px";fr.style.height=h+"px";fr.style.transform="scale("+Math.min(1,($("#live-frame").clientWidth/3-12)/w,115/h)+")";holder.append(fr);$("#live-frame").append(holder);
 let r={theme,w,h,done:0,passed:0,controls:0,layout:0,motion:0,flow:0,flowPass:0,med:"—",issues:[],cases:[],workflows:[]};active[key]=r;
 try{
  await new Promise((res,rej)=>{let t=setTimeout(()=>rej(Error("โหลด QA ไม่สำเร็จ")),30000);fr.onload=()=>{clearTimeout(t);res()};fr.src="/?v="+release+"&qa=1&previewTheme="+theme+"#1"});
  const qa=fr.contentWindow.SocialOneQA;if(!qa?.routeMotionCheck)throw Error("QA controller missing");await fr.contentDocument.fonts.ready;
  for(const [id,inline,shell] of entries){
   if(stopped)break;
   const result=await qa.runScreen(id,shell,inline,true);const n=result.stats.buttons+result.stats.links+result.stats.inputs+result.stats.other;r.done++;r.controls+=n;
   if(!result.issues.length)r.passed++;else r.issues.push(...result.issues.map(x=>prefix+" / "+id+(inline?" inline":"")+(shell?" shell":"")+" · "+x.name+" — "+x.problem));
   const item={id,inline,shell,controls:n,issues:result.issues};
   if(!inline&&!shell){const lr=window.SocialOneLayoutInspect(fr,id,{w,h,label:prefix},[]);item.layout=lr.issues;if(!lr.issues.length)r.layout++;else r.issues.push(...lr.issues.map(x=>prefix+" / "+id+" · layout: "+x));const a=qa.routeMotionCheck(id);item.motion=a.ok;if(a.ok)r.motion++;else r.issues.push(prefix+" / "+id+" · route motion: "+a.detail)}
   r.cases.push(item);reportSoon();
   if(r.done%3===0)await new Promise(res=>setTimeout(res,0));
  }
  if(!stopped){const tests=[...await qa.scenarios(),...qa.uxScenarios(),...await fr.contentWindow.SocialOneActivityAudit.run(w,[390,820,1440].includes(w))];r.workflows=tests;r.flow=tests.length;r.flowPass=tests.filter(t=>t.ok).length;r.issues.push(...tests.filter(t=>!t.ok).map(t=>prefix+" · "+t.name+" — "+t.error));
   const ms=await qa.motionSample();r.workflowComplete=true;r.med=ms.frames>=8&&ms.median<=50?ms.median+" ms":"NOT_VERIFIED (frame throttle)";if(!ms.reduced&&(!ms.routeAnimations||!ms.buttonAnimations))r.issues.push(prefix+" · motion sample: no route/press animation");
  }
 }catch(e){r.issues.push(prefix+" · fatal: "+e.message)}finally{holder.remove();delete active[key];records[key]=r;checkpoint();renderReport()}
}
$("#run").onclick=async()=>{if(running)return;stopped=false;running=true;$("#run").disabled=true;$("#stop").disabled=false;$("#clear").disabled=true;$("#size").disabled=true;$("#theme").disabled=true;
 const queue=targets().filter(d=>!ready(records[d.key]));renderReport();
 // Three independent fixtures overlap asynchronous workflow/animation timers; each clicks every discovered control.
 await Promise.all(Array.from({length:3},async()=>{while(!stopped&&queue.length)await runOne(queue.shift())}));
 running=false;$("#run").disabled=false;$("#stop").disabled=true;$("#clear").disabled=false;$("#size").disabled=false;$("#theme").disabled=false;renderReport();
};
renderReport();
})();
