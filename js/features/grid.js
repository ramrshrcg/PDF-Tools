/* Page grid: render, select, reorder, rotate, delete, shortcuts */
let dragId=null;
function render(){
  const g=$('grid');g.innerHTML='';
  if(!pages.length)g.innerHTML='<div class="empty">No pages yet — add a PDF or images above.</div>';
  pages.forEach((p,i)=>{
    const s=sources[p.src];
    const d=document.createElement('div');d.className='pg'+(selected.has(p.id)?' sel':'');d.draggable=true;d.dataset.id=p.id;
    d.innerHTML=`<span class="num">${i+1}</span><span class="tag ${s.kind}">${s.kind==='pdf'?'PDF':'IMG'}</span>
      <img src="${p.thumb}" style="transform:rotate(${p.rot}deg)"><div class="lbl" title="${p.label}">${p.label}</div>
      <button class="r" title="Rotate">⟳</button><button class="e" title="Crop / Split">✂ Edit</button><button class="x" title="Remove">✕</button>`;
    d.onclick=e=>{
      if(e.target.classList.contains('x')){snapshot();pages=pages.filter(q=>q.id!==p.id);selected.delete(p.id);render();return}
      if(e.target.classList.contains('e')){openEditor(p);return}
      if(e.target.classList.contains('r')){snapshot();p.rot=(p.rot+90)%360;render();return}
      if(e.shiftKey&&lastClick!=null){
        const a=pages.findIndex(q=>q.id===lastClick),b=i;
        for(let k=Math.min(a,b);k<=Math.max(a,b);k++)selected.add(pages[k].id);
      }else if(e.metaKey||e.ctrlKey){selected.has(p.id)?selected.delete(p.id):selected.add(p.id)}
      else{const only=selected.size===1&&selected.has(p.id);selected.clear();if(!only)selected.add(p.id)}
      lastClick=p.id;render();
    };
    d.ondragstart=e=>{dragId=p.id;d.classList.add('dragging');e.dataTransfer.effectAllowed='move'};
    d.ondragend=()=>{dragId=null;render()};
    d.ondragover=e=>{if(dragId==null)return;e.preventDefault();const r=d.getBoundingClientRect();const right=e.clientX>r.left+r.width/2;
      d.classList.toggle('dropR',right);d.classList.toggle('dropL',!right)};
    d.ondragleave=()=>d.classList.remove('dropL','dropR');
    d.ondrop=e=>{
      if(dragId==null)return;e.preventDefault();e.stopPropagation();
      const right=d.classList.contains('dropR');
      // move all selected pages if the dragged page is selected, else just it
      const moving=selected.has(dragId)?pages.filter(q=>selected.has(q.id)):pages.filter(q=>q.id===dragId);
      if(moving.some(q=>q.id===p.id))return render();
      snapshot();
      const rest=pages.filter(q=>!moving.includes(q));
      let at=rest.findIndex(q=>q.id===p.id)+(right?1:0);
      rest.splice(at,0,...moving);pages=rest;render();
    };
    g.appendChild(d);
  });
  const n=pages.length;
  $('count').textContent=n?`${n} page(s)${selected.size?` · ${selected.size} selected`:''}`:'';
  $('delSel').disabled=$('rotSel').disabled=!selected.size;
  ['exPdf','exCmp','exImg'].forEach(b=>$(b).disabled=!n);
}
$('selAll').onclick=()=>{pages.forEach(p=>selected.add(p.id));render()};
$('selNone').onclick=()=>{selected.clear();render()};
$('delSel').onclick=()=>{snapshot();pages=pages.filter(p=>!selected.has(p.id));selected.clear();render()};
$('rotSel').onclick=()=>{snapshot();pages.forEach(p=>{if(selected.has(p.id))p.rot=(p.rot+90)%360});render()};
document.addEventListener('keydown',e=>{
  if((e.key==='Delete'||e.key==='Backspace')&&selected.size&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('delSel').click()}
  if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();$('undo').click()}
});
