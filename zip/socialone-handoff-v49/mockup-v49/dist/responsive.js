/* Shared presentation and accessibility enhancements for all 106 registered screens. */
(()=>{
  const groupIcons=['home','game','social','user','gear','crown','login','user','wallet','news','shield','help'];
  const statusIcons={10:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',11:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-5"/>',12:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',35:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',103:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 6V4h8v2M9 12h6"/>',104:'<path d="M12 3 2 20h20L12 3Zm0 6v4m0 3h.01"/>',105:'<path d="m3 3 18 18M4 9a14 14 0 0 1 16 0M7 12a8 8 0 0 1 6-1m-3 5 2-1m0 5h.01"/>',106:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'};
  const main=document.querySelector('#main');
  if(!main)return;
  function enhance(){
    const screen=screens[state.id-1];if(!screen)return;
    const head=main.querySelector('.pagehead>div:first-child');
    if(head&&!head.querySelector('.pagehead-icon')){
      const copy=document.createElement('div');copy.className='pagehead-copy';copy.append(...head.childNodes);
      const mark=document.createElement('span');mark.className='pagehead-icon';mark.setAttribute('aria-hidden','true');mark.innerHTML=ico(groupIcons[screen.group]||'grid',26);head.append(mark,copy);
    }
    main.querySelectorAll('.tablewrap').forEach(wrap=>{
      const table=wrap.querySelector('table');if(!table)return;
      const headers=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
      const isRecord=screen.type!=='compare' && headers.length && headers.at(-1)==='จัดการ';
      if(isRecord){
        wrap.classList.add('record-list');table.setAttribute('role','table');
        table.querySelectorAll('thead,tbody').forEach(e=>e.setAttribute('role','rowgroup'));
        table.querySelectorAll('tr').forEach(e=>e.setAttribute('role','row'));
        table.querySelectorAll('thead th').forEach(e=>{e.setAttribute('scope','col');e.setAttribute('role','columnheader')});
        table.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((cell,i)=>{cell.dataset.label=headers[i]||'';cell.setAttribute('role','cell')}));
      }else{
        wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','ตาราง '+screen.title+' เลื่อนแนวนอนเพื่อดูข้อมูลเพิ่มเติม');
      }
    });
    const status=main.querySelector('.empty .big');
    if(status&&!status.querySelector('svg')){
      if(statusIcons[state.id])status.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+statusIcons[state.id]+'</svg>';
      else status.innerHTML=ico(state.id===38?'heart':'grid',42);
      status.setAttribute('aria-hidden','true');
    }
    main.querySelectorAll('.heart-button').forEach(b=>b.setAttribute('aria-pressed',String(state.favorites.includes(b.dataset.action?.slice(4)))));
    main.querySelectorAll('.type-tabs button,.chips button,.pkg,.member-option,.plan-row').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.classList.contains('active')||b.classList.contains('selected')))});
    main.querySelectorAll('.field').forEach((field,i)=>{
      const label=field.querySelector('label'),input=field.querySelector('input,select,textarea');
      if(label&&input&&!label.contains(input)){if(!input.id)input.id='field-'+state.id+'-'+i;label.htmlFor=input.id}
    });
    main.querySelectorAll('img').forEach(img=>{img.decoding='async'});
  }
  const old=show;
  show=function(id){old(id);enhance()};
  const previewTheme=new URLSearchParams(location.search||'').get('previewTheme');
  if(['light','dark'].includes(previewTheme)&&previewTheme!==state.theme){state.theme=previewTheme;show(state.id)}else enhance();
  document.addEventListener('click',e=>{
    const button=e.target.closest('.heart-button,.type-tabs button,.chips button,.pkg,.member-option,.plan-row');
    if(!button)return;
    // The existing handlers update the mock state. Reflect it in accessible UI after the event.
    queueMicrotask(()=>{main.querySelectorAll('.heart-button').forEach(b=>b.setAttribute('aria-pressed',String(state.favorites.includes(b.dataset.action?.slice(4)))));main.querySelectorAll('.type-tabs button,.chips button,.pkg,.member-option,.plan-row').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.classList.contains('active')||b.classList.contains('selected')))})});
  });
})();
