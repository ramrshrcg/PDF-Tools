/* Paste images/PDFs from the clipboard */
let pasteN=0;
const stamp=()=>new Date().toISOString().slice(0,19).replace(/[T:]/g,'-');
function named(blob){
  const ext=(blob.type.split('/')[1]||'png').replace('jpeg','jpg');
  return new File([blob],`pasted-${stamp()}-${++pasteN}.${ext}`,{type:blob.type});
}
document.addEventListener('paste',e=>{
  if($('modal').classList.contains('open'))return;
  if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName)&&!e.clipboardData.files.length)return;
  const files=[...e.clipboardData.items].filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(f=>f&&(f.type.startsWith('image/')||f.type==='application/pdf'));
  if(!files.length){status('Clipboard has no image. Copy an image or take a screenshot to clipboard first.');return}
  e.preventDefault();
  addFiles(files.map(f=>f.type.startsWith('image/')&&/^image\.\w+$/i.test(f.name)?named(f):f));
});
$('pasteBtn').onclick=async()=>{
  try{
    const items=await navigator.clipboard.read();const files=[];
    for(const it of items){const t=it.types.find(t=>t.startsWith('image/'));if(t)files.push(named(await it.getType(t)))}
    if(!files.length)return status('Clipboard has no image.');
    addFiles(files);
  }catch(err){status('Browser blocked clipboard access — press ⌘V / Ctrl+V instead.')}
};
