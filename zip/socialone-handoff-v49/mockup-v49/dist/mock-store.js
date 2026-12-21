/* Local, versioned prototype data. All modules share this adapter; no provider calls. */
const Mock = (() => {
 const key="so-mock-v1", blank=()=>({version:1,profile:{},settings:{},records:{},orders:[],transactions:[],tickets:[],requests:[],reports:[],messages:{},notifications:["รายการทดสอบ","แจ้งเตือนกิจกรรม","อัปเดตระบบ"],recent:[],audit:[],coupon:"",points:0,selection:{},session:false});
 let data={...blank(),...get(key,{})};
 const save=()=>set(key,data);
 const uid=prefix=>prefix+"-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
 const now=()=>new Date().toLocaleString("th-TH");
 const log=(action,detail="")=>{data.audit.unshift({เวลา:now(),ผู้ใช้งาน:"demo_user",การกระทำ:action,รายละเอียด:String(detail)});data.audit=data.audit.slice(0,150);save()};
 const commit=(key,value)=>{data[key]=value;save();return value};
 const list=(key)=>data[key]??[];
 function transaction(type,amount,ref=""){data.transactions.unshift({รหัสธุรกรรม:uid("TX"),ประเภท:type,ยอดเครดิต:money(amount),วันที่:now(),สถานะ:"สำเร็จ",ref});save()}
 function order(items,stage="กำลังดำเนินการ",paid=0){let order={id:uid("SO"),items:structuredClone(items),stage,paid,date:now()};data.orders.unshift(order);data.selection.order=order.id;save();log("สร้างคำสั่งซื้อ",order.id);return order}
 function currentOrder(){return data.orders.find(x=>x.id===data.selection.order)||data.orders[0]}
 function records(s){
  if(s.id===50||s.id===73)return data.orders.map(o=>({"เลขคำสั่งซื้อ":o.id,"รายการ":o.items.map(x=>x.game+" · "+x.package).join(", "),"ลูกค้า":"demo_user","ยอดรวม":money(o.paid),"สถานะ":o.stage,_id:o.id}));
  if(s.id===52||s.id===90)return data.transactions.map(x=>({...x,"รหัสรายการ":x.รหัสธุรกรรม,"บัญชี":"Test Wallet",Debits:x.ประเภท==="ชำระเงิน"?x.ยอดเครดิต:"฿0.00",Credits:x.ประเภท!=="ชำระเงิน"?x.ยอดเครดิต:"฿0.00",_id:x.รหัสธุรกรรม}));
  if(s.id===53||s.id===91)return data.orders.filter(x=>x.stage==="คืนเครดิตแล้ว").map(x=>({"รหัสคืนเครดิต":"RF-"+x.id,"เลขคืนเครดิต":"RF-"+x.id,"คำสั่งซื้อ":x.id,"ลูกค้า":"demo_user","จำนวนเครดิต":money(x.paid),"สถานะ":x.stage,_id:x.id}));
  if(s.id===17)return data.requests.map(x=>({...x,"เลขรายการ":x._id,"สถานะ":"รอตรวจสอบ"}));
  if(s.id===63||s.id===98)return data.tickets.map(t=>({...t,"เลขคำร้อง":t._id,"อัปเดตล่าสุด":t.date,"ผู้รับผิดชอบ":"Support (Mock)","สถานะ":t.stage}));
  if(s.id===100)return data.audit.map((o,i)=>({...o,_id:"audit-"+i}));
  if(!data.records[s.id]){
   const names={25:["ร้านค้าตัวอย่าง A","ร้านค้าตัวอย่าง B","ร้านค้าตัวอย่าง C"],75:["demo_user","sample_member"],76:["Admin","Customer","Support"],77:["24term","24Social"],78:[],79:[...games],80:["100 เครดิต","200 เครดิต","300 เครดิต"],81:["Content support","Creator Campaign"],82:["Content support","Platform service"],83:["ประกาศ RoV","ประกาศ Free Fire"],84:["Keyboard","Gaming mouse","Headset"],85:["Streaming","AI","Productivity"],86:["พันธมิตร A","พันธมิตร B"],87:["Gaming Feed","Membership Feed"],92:["WELCOME","GAME DAY","MEMBER"],93:["Basic","Silver","Gold"],94:["ข่าวเกม","ประกาศระบบ","กิจกรรม"],97:["รายการทดสอบ","อัปเดตระบบ"]};
   data.records[s.id]=(names[s.id]||["รายการตัวอย่าง A","รายการตัวอย่าง B"]).map((n,i)=>Object.fromEntries([["_id",s.id+"-"+i],...s.items.map((c,j)=>[c,j===0?n:/สถานะ|ผลตรวจ|ผลลัพธ์/.test(c)?"พร้อมใช้งาน":/ราคา|ยอด|เครดิต/.test(c)?money(49+i*30):"ข้อมูลตัวอย่าง"])]));save();
  }
  return data.records[s.id];
 }
 const write=(s,row)=>{let rows=records(s);let old=rows.findIndex(x=>x._id===row._id);if(old>=0)rows[old]=row;else rows.unshift(row);data.records[s.id]=rows;save();log("บันทึก "+s.title,row[s.items[0]]||row._id)};
 const remove=(s,id)=>{data.records[s.id]=records(s).filter(x=>x._id!==id);save();log("ลบ "+s.title,id)};
 const snapshot=()=>structuredClone(data);
 const restore=value=>{data=structuredClone(value);save()};
 return {get data(){return data},save,commit,log,list,records,write,remove,transaction,order,currentOrder,snapshot,restore,uid,now};
})();

/* Local-only attachment store. Ticket IDs are keys; no network or provider upload.
   QA uses an isolated in-memory adapter. IndexedDB holds Blob content, not localStorage. */
const TicketFiles=(()=>{
 const maxSize=5*1024*1024, memory=new Map(),pending=new Map();
 let dbPromise;
 function db(){return dbPromise??=new Promise((resolve,reject)=>{
  const request=indexedDB.open("so-ticket-files-v1",1);
  request.onupgradeneeded=()=>request.result.createObjectStore("files");
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 })}
 async function operation(mode,fn){
  const database=await db();return new Promise((resolve,reject)=>{
   const tx=database.transaction("files",mode),r=fn(tx.objectStore("files"));
   tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 }
 function put(id,file){
  if(qaMode){memory.set(id,file);return Promise.resolve()}
  const task=operation("readwrite",s=>s.put(file,id));pending.set(id,task);
  task.then(()=>pending.delete(id),()=>pending.delete(id));return task;
 }
 async function get(id){if(qaMode)return memory.get(id);await pending.get(id);return operation("readonly",s=>s.get(id))}
 async function remove(id){if(qaMode){memory.delete(id);return}try{await pending.get(id)}catch{}await operation("readwrite",s=>s.delete(id))}
 return {maxSize,put,get,remove};
})();
