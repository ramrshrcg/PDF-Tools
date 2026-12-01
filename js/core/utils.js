/* Shared helpers: DOM lookup, formatting, status/progress, canvas/image helpers */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const {PDFDocument,degrees}=PDFLib;
const $=id=>document.getElementById(id);
const fmt=b=>b>=1048576?(b/1048576).toFixed(2)+' MB':(b/1024).toFixed(1)+' KB';
const outName=()=>($('fname').value.trim()||'document').replace(/\.pdf$/i,'').replace(/[\\/:*?"<>|]/g,'_');
const status=t=>$('status').textContent=t;
const prog=v=>{$('prog').style.display=v==null?'none':'block';if(v!=null)$('prog').value=v};
const toBlob=(c,q,t='image/jpeg')=>new Promise(r=>c.toBlob(r,t,q));
function loadImg(url){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Cannot read image'));i.src=url})}
function scaled(c,f){const o=document.createElement('canvas');o.width=Math.max(1,Math.round(c.width*f));o.height=Math.max(1,Math.round(c.height*f));
  const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);return o}
