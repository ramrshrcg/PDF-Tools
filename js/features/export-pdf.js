/* Build final PDF from the buffer + download helpers */
async function buildPdf(){
  const out=await PDFDocument.create();
  const loaded={},embedded={};
  const sizes={a4:[595.28,841.89],letter:[612,792]};const imgSize=$('imgSize').value;
  for(let i=0;i<pages.length;i++){
    const p=pages[i],s=sources[p.src];
    status(`Building page ${i+1}/${pages.length}…`);prog(Math.round(i/pages.length*60));
    let page;
    if(s.kind==='pdf'){
      if(!loaded[p.src])loaded[p.src]=await PDFDocument.load(s.bytes,{ignoreEncryption:true});
      [page]=await out.copyPages(loaded[p.src],[p.index]);out.addPage(page);
    }else{
      if(!embedded[p.src])embedded[p.src]=s.type==='image/png'?await out.embedPng(s.bytes):await out.embedJpg(s.bytes);
      const emb=embedded[p.src];
      let pw,ph;
      if(imgSize==='fit'){pw=emb.width;ph=emb.height}else{[pw,ph]=sizes[imgSize];if(emb.width>emb.height)[pw,ph]=[ph,pw]}
      const sc=Math.min(pw/emb.width,ph/emb.height),w=emb.width*sc,h=emb.height*sc;
      page=out.addPage([pw,ph]);page.drawImage(emb,{x:(pw-w)/2,y:(ph-h)/2,width:w,height:h});
    }
    if(p.rot)page.setRotation(degrees((page.getRotation().angle+p.rot)%360));
  }
  return await out.save();
}
function offer(blob,name,label){
  const a=document.createElement('a');a.className='dl';a.href=URL.createObjectURL(blob);a.download=name;
  a.textContent=`⬇ ${label||name} (${fmt(blob.size)})`;$('result').appendChild(a);a.click();
}
function busy(on){['exPdf','exCmp','exImg','delSel','rotSel'].forEach(b=>$(b).disabled=on||(!pages.length));if(!on)render()}

$('exPdf').onclick=async()=>{
  $('result').innerHTML='';busy(true);
  try{const bytes=await buildPdf();prog(100);status(`✅ PDF ready — ${pages.length} pages.`);offer(new Blob([bytes],{type:'application/pdf'}),outName()+'.pdf')}
  catch(e){console.error(e);status('❌ '+e.message)}finally{prog(null);busy(false)}
};
