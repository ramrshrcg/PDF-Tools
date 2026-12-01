/* Export pages as images, with optional size / width limits */
$('exImg').onclick=async()=>{
  $('result').innerHTML='';busy(true);
  try{
    const bytes=await buildPdf();
    const pdf=await pdfjsLib.getDocument({data:bytes}).promise;
    const type=$('imgFmt').value,ext=type==='image/png'?'png':'jpg',scale=+$('imgDpi').value;
    for(let i=1;i<=pdf.numPages;i++){
      status(`Rendering image ${i}/${pdf.numPages}…`);prog(60+Math.round(i/pdf.numPages*40));
      const p=await pdf.getPage(i);const vp=p.getViewport({scale});
      const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
      const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
      await p.render({canvasContext:ctx,viewport:vp}).promise;
      const {blob:b,ext:e2}=await fitImage(c,type,ext);
      const a=document.createElement('a');
      a.className='dl';a.href=URL.createObjectURL(b);a.download=`${outName()}-page${i}.${e2}`;a.textContent=`⬇ Page ${i} (${fmt(b.size)})`;$('result').appendChild(a);
    }
    status(`✅ ${pdf.numPages} images ready — click to download each.`);
  }catch(e){console.error(e);status('❌ '+e.message)}finally{prog(null);busy(false)}
};


async function fitImage(c,type,ext){
  const maxW=+$('imgMaxW').value;if(maxW>0&&c.width>maxW)c=scaled(c,maxW/c.width);
  const limit=(+$('imgTarget').value)*(+$('imgUnit').value);
  if(!(limit>0))return{blob:await toBlob(c,0.92,type),ext};
  // binary search JPEG quality; if still too big, shrink dimensions and retry
  let cur=c,best=null;
  for(let round=0;round<12;round++){
    let lo=0.1,hi=0.95;
    const top=await toBlob(cur,hi);
    if(top.size<=limit){best=top;break}
    for(let k=0;k<7;k++){const mid=(lo+hi)/2,b=await toBlob(cur,mid);if(b.size<=limit){best=b;lo=mid}else hi=mid}
    if(best&&lo>=0.4)break;        // good enough quality
    if(best&&cur.width<300)break;
    const low=await toBlob(cur,0.1);
    cur=scaled(cur,Math.max(0.5,Math.min(0.9,Math.sqrt(limit/low.size)*1.6)));  // shrink and try again
    if(cur.width<40)break;
  }
  if(!best)best=await toBlob(cur,0.1);
  return{blob:best,ext:'jpg'};
}
