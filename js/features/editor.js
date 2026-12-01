/* Crop / split editor modal */
let edPage=null,edCanvas=null,mode='crop',crop=null,dragStart=null,dispScale=1;
async function pageToCanvas(p){
  const s=sources[p.src];let c=document.createElement('canvas'),ctx;
  if(s.kind==='img'){
    const im=await loadImg(URL.createObjectURL(new Blob([s.bytes],{type:s.type})));
    c.width=im.naturalWidth;c.height=im.naturalHeight;ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0);
  }else{
    const pdf=await pdfjsLib.getDocument({data:s.bytes.slice()}).promise;const pg=await pdf.getPage(p.index+1);
    const vp=pg.getViewport({scale:2.5});c.width=vp.width;c.height=vp.height;ctx=c.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:ctx,viewport:vp}).promise;
  }
  if(p.rot){ // bake rotation
    const r=document.createElement('canvas'),sw=p.rot%180!==0;r.width=sw?c.height:c.width;r.height=sw?c.width:c.height;
    const rc=r.getContext('2d');rc.translate(r.width/2,r.height/2);rc.rotate(p.rot*Math.PI/180);rc.drawImage(c,-c.width/2,-c.height/2);c=r;
  }
  return c;
}
async function openEditor(p){
  status('Opening editor…');edPage=p;edCanvas=await pageToCanvas(p);crop=null;
  const b=$('base'),ov=$('ov');
  dispScale=Math.min(1,(Math.min(860,innerWidth*0.9))/edCanvas.width,(innerHeight*0.62)/edCanvas.height);
  b.width=ov.width=Math.round(edCanvas.width*dispScale);b.height=ov.height=Math.round(edCanvas.height*dispScale);
  b.getContext('2d').drawImage(edCanvas,0,0,b.width,b.height);
  setMode('crop');$('modal').classList.add('open');status('Ready.');
}
function setMode(m){mode=m;document.querySelectorAll('.mtabs [data-m]').forEach(x=>x.classList.toggle('active',x.dataset.m===m));
  $('cropOpts').style.display=m==='crop'?'flex':'none';$('splitOpts').style.display=m==='split'?'flex':'none';drawOv()}
document.querySelectorAll('.mtabs [data-m]').forEach(x=>x.onclick=()=>setMode(x.dataset.m));
$('sParts').onchange=$('sDir').onchange=drawOv;
$('cReset').onclick=()=>{crop=null;drawOv()};
$('mClose').onclick=()=>$('modal').classList.remove('open');
function grid(){const n=+$('sParts').value,d=$('sDir').value;
  if(d==='v')return[n,1];if(d==='h')return[1,n];return n===4?[2,2]:n===3?[3,1]:[2,1]}
function drawOv(){
  const ov=$('ov'),c=ov.getContext('2d');c.clearRect(0,0,ov.width,ov.height);
  if(mode==='crop'&&crop){
    c.fillStyle='rgba(0,0,0,.5)';c.fillRect(0,0,ov.width,ov.height);c.clearRect(crop.x,crop.y,crop.w,crop.h);
    c.strokeStyle='#e5322d';c.lineWidth=2;c.setLineDash([6,4]);c.strokeRect(crop.x,crop.y,crop.w,crop.h);
  }
  if(mode==='split'){
    const [cols,rows]=grid();c.strokeStyle='#e5322d';c.lineWidth=2;c.setLineDash([8,5]);
    for(let i=1;i<cols;i++){const x=ov.width*i/cols;c.beginPath();c.moveTo(x,0);c.lineTo(x,ov.height);c.stroke()}
    for(let i=1;i<rows;i++){const y=ov.height*i/rows;c.beginPath();c.moveTo(0,y);c.lineTo(ov.width,y);c.stroke()}
    c.setLineDash([]);c.fillStyle='#e5322d';c.font='bold 20px system-ui';let k=1;
    for(let r=0;r<rows;r++)for(let q=0;q<cols;q++)c.fillText(k++,ov.width*(q+.5)/cols-6,ov.height*(r+.5)/rows+7);
  }
}
const pos=e=>{const r=$('ov').getBoundingClientRect(),k=$('ov').width/r.width;
  return{x:Math.max(0,Math.min($('ov').width,(e.clientX-r.left)*k)),y:Math.max(0,Math.min($('ov').height,(e.clientY-r.top)*k))}};
$('ov').onpointerdown=e=>{if(mode!=='crop')return;$('ov').setPointerCapture(e.pointerId);dragStart=pos(e);crop=null};
$('ov').onpointermove=e=>{if(!dragStart)return;const q=pos(e);
  crop={x:Math.min(dragStart.x,q.x),y:Math.min(dragStart.y,q.y),w:Math.abs(q.x-dragStart.x),h:Math.abs(q.y-dragStart.y)};drawOv()};
$('ov').onpointerup=()=>{dragStart=null;if(crop&&(crop.w<5||crop.h<5)){crop=null;drawOv()}};

async function canvasToPage(c,label){
  const png=sources[edPage.src].type==='image/png';
  const blob=await toBlob(c,0.92,png?'image/png':'image/jpeg');
  const id=++srcId;sources[id]={kind:'img',bytes:new Uint8Array(await blob.arrayBuffer()),type:png?'image/png':'image/jpeg',name:label,w:c.width,h:c.height};
  return{id:++pgId,src:id,index:0,rot:0,thumb:URL.createObjectURL(blob),label};
}
function cut(x,y,w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
  c.getContext('2d').drawImage(edCanvas,x,y,w,h,0,0,c.width,c.height);return c}
$('mApply').onclick=async()=>{
  const base=edPage.label;let newPages=[];
  if(mode==='crop'){
    if(!crop)return alert('Drag on the image to choose the crop area.');
    const k=1/dispScale;newPages=[await canvasToPage(cut(crop.x*k,crop.y*k,crop.w*k,crop.h*k),base+' (cropped)')];
    if($('cKeep').checked)newPages.unshift({...edPage});
  }else{
    const [cols,rows]=grid(),W=edCanvas.width/cols,H=edCanvas.height/rows;let k=1;
    for(let r=0;r<rows;r++)for(let q=0;q<cols;q++)newPages.push(await canvasToPage(cut(q*W,r*H,W,H),`${base} (part ${k++})`));
  }
  snapshot();const i=pages.findIndex(q=>q.id===edPage.id);
  pages.splice(i,1,...newPages);selected.clear();
  $('modal').classList.remove('open');status(mode==='crop'?'✅ Cropped.':`✅ Split into ${newPages.length} pages.`);render();
};
