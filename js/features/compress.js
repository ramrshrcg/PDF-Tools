/* Compress to a target size (JPEG quality + DPI search) */
async function renderAt(pdf,scale){
  const arr=[];
  for(let i=1;i<=pdf.numPages;i++){
    const p=await pdf.getPage(i);const vp=p.getViewport({scale});
    const c=document.createElement('canvas');c.width=Math.max(1,Math.floor(vp.width));c.height=Math.max(1,Math.floor(vp.height));
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
    await p.render({canvasContext:ctx,viewport:vp}).promise;
    const b=p.getViewport({scale:1});arr.push({canvas:c,w:b.width,h:b.height});
  }return arr;
}
async function encodeAll(arr,q){let blobs=[],total=0;for(const p of arr){const b=await toBlob(p.canvas,q);blobs.push(b);total+=b.size}return{blobs,total}}

$('exCmp').onclick=async()=>{
  const target=parseFloat($('target').value)*parseFloat($('unit').value);
  if(!(target>0))return alert('Enter a valid target size');
  $('result').innerHTML='';busy(true);
  try{
    const bytes=await buildPdf();
    if(bytes.length<=target){status(`✅ Already under target (${fmt(bytes.length)}).`);offer(new Blob([bytes],{type:'application/pdf'}),outName()+'.pdf');return}
    const pdf=await pdfjsLib.getDocument({data:bytes}).promise;
    const budget=target-(3000+pdf.numPages*600);
    const scales=[2.5,2,1.5,1.25,1,0.8,0.6,0.45,0.3,0.2];let best=null;
    for(let si=0;si<scales.length;si++){
      const s=scales[si];status(`Compressing: trying ${Math.round(s*72)} DPI…`);prog(60+si*3);
      const arr=await renderAt(pdf,s);
      let lo=0.05,hi=0.92,found=null;const top=await encodeAll(arr,hi);
      if(top.total<=budget)found={q:hi,enc:top};
      else for(let k=0;k<7;k++){const mid=(lo+hi)/2,e=await encodeAll(arr,mid);if(e.total<=budget){found={q:mid,enc:e};lo=mid}else hi=mid}
      if(found){best={arr,scale:s,...found};if(found.q>=0.45||(found.q>=0.3&&s<=1))break}
    }
    if(!best){status('❌ Target too small for these pages. Try a bigger size.');return}
    let doc=null;
    for(let i=0;i<best.arr.length;i++){
      const pg=best.arr[i],o=pg.w>pg.h?'l':'p';
      if(!doc)doc=new jspdf.jsPDF({orientation:o,unit:'pt',format:[pg.w,pg.h],compress:true});else doc.addPage([pg.w,pg.h],o);
      doc.addImage(new Uint8Array(await best.enc.blobs[i].arrayBuffer()),'JPEG',0,0,pg.w,pg.h,undefined,'NONE');
    }
    const out=doc.output('blob');prog(100);
    status(`✅ ${fmt(bytes.length)} → ${fmt(out.size)} (${Math.round(best.scale*72)} DPI, quality ${Math.round(best.q*100)}%)`);
    offer(out,outName()+'-compressed.pdf');
  }catch(e){console.error(e);status('❌ '+e.message)}finally{prog(null);busy(false)}
};
