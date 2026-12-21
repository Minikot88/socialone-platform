(() => {
 const $=s=>document.querySelector(s),button=$("#run-actions"),out=$("#action-result");
 if(!button)return;
 async function run(mode="all"){
  const onlyActivity=mode==="activity",onlyShell=mode==="shell",onlySocial=mode==="social",onlyAdmin=mode==="admin",inline=mode==="inline",topup=mode==="topup",ids=mode==="ops"?[3,77,83,85]:onlyActivity?[92]:topup?[7,9,24,26,27,28,45,46,47,48,49,50,51]:inline?[1,3,6,7,13,17,18,21,22,26,54,61]:(onlySocial?Array.from({length:5},(_,i)=>i+13):onlyAdmin?[...Array.from({length:31},(_,i)=>i+72),109,110]:Array.from({length:110},(_,i)=>i+1)),expected=ids.length*3;
  button.disabled=true;$("#run-ops").disabled=true;$("#run-activity-actions").disabled=true;$("#run-topup").disabled=true;$("#run-admin-actions").disabled=true;$("#run-admin-layout").disabled=true;$("#run-inline-layout").disabled=true;$("#run-inline-actions").disabled=true;$("#run-social").disabled=true;$("#run-shell").disabled=true;$("#theme").disabled=true;$("#run").disabled=true;$("#action-issues").replaceChildren();$("#action-details").hidden=true;
  let done=0,issues=[],pageResults=[],totals={buttons:0,links:0,forms:0,inputs:0,other:0,disabled:0,motion:0},motion=[],scenarioCount=0,scenarioPass=0;
  try{
   for(const dev of [{name:"Desktop",w:1440,h:900},{name:"Tablet",w:820,h:1024},{name:"Mobile",w:390,h:844}]){
    const frame=document.createElement("iframe");Object.assign(frame.style,{position:"fixed",left:"-150vw",top:"0",width:dev.w+"px",height:dev.h+"px",border:"0"});frame.title="QA "+dev.name;document.body.append(frame);
    try{
     await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("โหลด QA ไม่สำเร็จ")),15000);frame.onload=()=>{clearTimeout(t);r()};frame.src="/?v=44&qa=1&previewTheme="+$("#theme").value+"#1"});
     const qa=frame.contentWindow.SocialOneQA;if(!qa)throw Error("ไม่พบ QA controller");
     for(const id of onlyShell?[]:ids){
      const report=await qa.runScreen(id,false,inline);pageResults.push({id,ok:report.issues.length===0});Object.keys(totals).forEach(k=>totals[k]+=report.stats[k]);report.issues.forEach(x=>issues.push(dev.name+" / "+id+" "+x.name+" — "+x.problem));done++;out.textContent="กำลังตรวจ "+done+"/"+expected+" · "+(totals.buttons+totals.links+totals.inputs+totals.other)+" controls · "+issues.length+" จุดต้องตรวจสอบ";
     }
     for(const id of onlySocial||inline||topup||onlyActivity?[]:onlyAdmin?[72]:[1,72]){const report=await qa.runScreen(id,true);Object.keys(totals).forEach(k=>totals[k]+=report.stats[k]);report.issues.forEach(x=>issues.push(dev.name+" / Shell "+id+" "+x.name+" — "+x.problem))}
     const tests=onlyShell?[]:(await qa.scenarios()).filter(x=>onlyActivity?x.name.startsWith("Admin #92:"):!topup||/^(Top-up:|Commerce:)/.test(x.name));scenarioCount+=tests.length;scenarioPass+=tests.filter(x=>x.ok).length;tests.filter(x=>!x.ok).forEach(x=>issues.push(dev.name+" / Flow "+x.name+" — "+x.error));const m=await qa.motionSample();motion.push(dev.name+": "+m.median+" ms/frame · route "+m.routeAnimations+" / press "+m.buttonAnimations);
    }finally{frame.remove()}
   }
   out.textContent=(onlyShell?"ตรวจเมนูส่วนกลางครบ 6/6 กรณี":"ตรวจครบ "+done+"/"+expected+" กรณี")+" · "+totals.buttons+" ปุ่ม · "+totals.links+" ลิงก์ · "+totals.inputs+" ช่องควบคุม · "+totals.forms+" การส่งฟอร์ม · "+totals.other+" เมนู · Flow "+scenarioPass+"/"+scenarioCount+" · "+issues.length+" จุดต้องตรวจสอบ · ไม่ทดสอบไฟล์/ปุ่มปิดใช้งาน "+totals.disabled+" จุด · "+motion.join(" / ");
   if(mode==="all")window.SocialOnePageReport?.record("action",$("#theme").value,pageResults);
   window.socialOneActionReport={done,totals,issues,motion,scenarioCount,scenarioPass};
  }catch(e){out.textContent="ตรวจไม่ครบ "+done+"/"+expected+" — "+e.message}
  finally{if(issues.length){$("#action-details").hidden=false;issues.slice(0,500).forEach(x=>{const li=document.createElement("li");li.textContent=x;$("#action-issues").append(li)})}button.disabled=false;$("#run-ops").disabled=false;$("#run-activity-actions").disabled=false;$("#run-topup").disabled=false;$("#run-admin-actions").disabled=false;$("#run-admin-layout").disabled=false;$("#run-inline-layout").disabled=false;$("#run-inline-actions").disabled=false;$("#run-social").disabled=false;$("#run-shell").disabled=false;$("#theme").disabled=false;$("#run").disabled=false}
 }
 $("#run-ops").addEventListener("click",()=>run("ops"));
 $("#run-activity-actions").addEventListener("click",()=>run("activity"));
 $("#run-topup").addEventListener("click",()=>run("topup"));
 button.addEventListener("click",()=>run("all"));$("#run-admin-actions").addEventListener("click",()=>run("admin"));$("#run-shell").addEventListener("click",()=>run("shell"));$("#run-social").addEventListener("click",()=>run("social"));$("#run-inline-actions").addEventListener("click",()=>run("inline"));
})();
