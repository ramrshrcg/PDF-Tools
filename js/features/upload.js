/* Adding PDFs/images via click or drag & drop */
const drop=$('drop');
drop.onclick=()=>$('file').click();
$('file').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
['dragover','dragenter'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}));
drop.addEventListener('drop',e=>addFiles([...e.dataTransfer.files]));

async function addFiles(files){
  if(!files.length)return;
  snapshot();
  // insert after the last selected page, else at the end
  let insertAt=pages.length;
  if(selected.size){const idx=pages.map((p,i)=>selected.has(p.id)?i:-1).filter(i=>i>=0);insertAt=Math.max(...idx)+1}
  const added=[];
  for(const f of files){
    try{
      if(f.type==='application/pdf'){
        status(`Reading ${f.name}…`);
        const bytes=new Uint8Array(await f.arrayBuffer());
        const id=++srcId;sources[id]={kind:'pdf',bytes,name:f.name};
        const pdf=await pdfjsLib.getDocument({data:bytes.slice()}).promise;
        for(let i=1;i<=pdf.numPages;i++){
          status(`Loading ${f.name} — page ${i}/${pdf.numPages}`);
          const p=await pdf.getPage(i);const v0=p.getViewport({scale:1});const vp=p.getViewport({scale:220/Math.max(v0.width,v0.height)});
          const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
          const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
          await p.render({canvasContext:ctx,viewport:vp}).promise;
          added.push({id:++pgId,src:id,index:i-1,rot:0,thumb:c.toDataURL('image/jpeg',0.7),label:`${f.name} · p${i}`});
        }
      }else if(f.type.startsWith('image/')){
        status(`Converting image ${f.name} to page…`);
        const url=URL.createObjectURL(f);const im=await loadImg(url);
        let bytes,type=f.type;
        if(type!=='image/jpeg'&&type!=='image/png'){ // convert webp/gif/etc to jpeg
          const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
          const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0);
          bytes=new Uint8Array(await (await toBlob(c,0.92)).arrayBuffer());type='image/jpeg';
        }else bytes=new Uint8Array(await f.arrayBuffer());
        const id=++srcId;sources[id]={kind:'img',bytes,type,name:f.name,w:im.naturalWidth,h:im.naturalHeight};
        added.push({id:++pgId,src:id,index:0,rot:0,thumb:url,label:f.name});
      }
    }catch(e){console.error(e);alert(`Could not load ${f.name}: ${e.message}`)}
  }
  if(!$('fname').value.trim()&&files[0])$('fname').value=files[0].name.replace(/\.[^.]+$/,'');
  pages.splice(insertAt,0,...added);
  status(`Added ${added.length} page(s).`);render();
}
