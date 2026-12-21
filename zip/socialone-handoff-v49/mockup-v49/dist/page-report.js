/* A per-screen record of the actual tests performed in the current review session. */
(()=>{
 const results=new Map(),panel=document.getElementById("page-report"),list=document.getElementById("page-report-list");
 const columns=[["layout:light","Layout Light",17],["layout:dark","Layout Dark",17],["action:light","Action Light",3],["action:dark","Action Dark",3]];
 function render(){
  const frag=document.createDocumentFragment();
  for(const screen of screens){
   const row=document.createElement("div");row.className="page-report-row";
   const name=document.createElement("a");name.href="/#"+screen.id;name.target="_blank";name.rel="noopener";name.textContent=screen.id+". "+screen.title;row.append(name);
   for(const [key,label,expected] of columns){
    const cell=document.createElement("span"),data=results.get(key)?.get(screen.id);
    cell.className="page-result";cell.dataset.state=data?(data.passed===expected&&data.total===expected?"pass":"review"):"pending";
    cell.textContent=label+" · "+(data?data.passed+"/"+expected:"—");row.append(cell);
   }
   frag.append(row);
  }
  list.replaceChildren(frag);panel.hidden=false;
 }
 window.SocialOnePageReport={record(kind,theme,rows){
  const map=new Map();for(const {id,ok} of rows){const item=map.get(id)||{passed:0,total:0};item.total++;item.passed+=ok?1:0;map.set(id,item)}
  results.set(kind+":"+theme,map);render();
 }};
})();
