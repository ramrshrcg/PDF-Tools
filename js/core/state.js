/* In-memory workspace buffer + undo history */
// sources: id -> {kind:'pdf', bytes, name} | {kind:'img', bytes, type, name, w, h}
const sources={};let srcId=0,pgId=0;
// pages: ordered list of {id, src, index, rot, thumb, label}
let pages=[];const selected=new Set();let lastClick=null;const history=[];

function snapshot(){history.push(pages.map(p=>({...p})));if(history.length>30)history.shift();$('undo').disabled=false}
$('undo').onclick=()=>{if(!history.length)return;pages=history.pop();selected.clear();render();$('undo').disabled=!history.length};
