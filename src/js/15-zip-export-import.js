/* ---------- export everything / import (zip, stored without compression) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zipMake(files){const enc=new TextEncoder(),parts=[],cen=[],nw=new Date(),dd=((nw.getFullYear()-1980)<<9)|((nw.getMonth()+1)<<5)|nw.getDate(),dt=(nw.getHours()<<11)|(nw.getMinutes()<<5);let off=0;
 for(const f of files){const nm=enc.encode(f.name),d=f.data,c=crc32(d),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(h.buffer),nm,d);const e=new DataView(new ArrayBuffer(46));e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint16(12,dt,true);e.setUint16(14,dd,true);e.setUint32(16,c,true);e.setUint32(20,d.length,true);e.setUint32(24,d.length,true);e.setUint16(28,nm.length,true);e.setUint32(42,off,true);cen.push(new Uint8Array(e.buffer),nm);off+=30+nm.length+d.length}
 const cl=cen.reduce((a,x)=>a+x.length,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cl,true);end.setUint32(16,off,true);
 const all=[...parts,...cen,new Uint8Array(end.buffer)],out=new Uint8Array(all.reduce((a,x)=>a+x.length,0));let p=0;for(const x of all){out.set(x,p);p+=x.length}return out}
async function zipRead(u){const v=new DataView(u.buffer,u.byteOffset,u.byteLength),dec=new TextDecoder();let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('not a zip file');
 const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
 for(let i=0;i<n;i++){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(name.endsWith('/'))continue;const s=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);let d=u.subarray(s,s+cs);
  if(m===8){d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}else if(m!==0)continue;out.push({name,data:d})}return out}
const EXP_AT=['invoices','receipts','quotations','gst','expenses'],EXP_MAC=['statements','reports','staff-payments','expense-vouchers','originals'];
$('#sexp').addEventListener('click',async()=>{const b=$('#sexp');b.disabled=true;b.textContent='Exporting…';
 try{const files=[],seen=new Set(),enc=new TextEncoder();const put=(name,data)=>{if(seen.has(name))return;seen.add(name);files.push({name,data})};
  put('shoots.json',enc.encode(JSON.stringify(lastRaw,null,1)));
  for(const f of ['logo.png','signature.enc'])for(const d of [at(''),lp('')])try{if(await fs.exists(d+'/'+f)){put(f,b64d(await fs.readFile(d+'/'+f,'base64')));break}}catch(e){}
  for(const sub of [...EXP_AT,...EXP_MAC])for(const d of [...new Set([at(sub),lp(sub)])]){let es=[];try{es=await fs.readdir(d)}catch(e){}for(const e of es)if(e.isFile&&!e.name.startsWith('.'))try{put(sub+'/'+e.name,b64d(await fs.readFile(d+'/'+e.name,'base64')))}catch(x){}}
  const nt=await ntZipFiles();for(const f of nt)put(f.name,f.data);if(!agHOn)await agHLoad();for(const f of agHZip())put(f.name,f.data);
  put('README.txt',enc.encode('StoryCraft Creatives export, '+new Date().toLocaleString()+'.\nTo use it: open StoryCraft Creatives, Settings › Export and import › Import an export or backup file, and choose this zip file.\n'));
  const z=zipMake(files),name='StoryCraft-Creatives-export-'+today()+'.zip',dir='~/Downloads';await fs.mkdir(dir,{recursive:true});await fs.writeFile(dir+'/'+name,b64e(z),'base64');
  toast(`Exported ${files.length-2} files and all records to Downloads › ${name}`);desk.shell.showItemInFolder(dir+'/'+name).catch(()=>{})}
 catch(err){toast('Could not export: '+err.message)}b.disabled=false;b.textContent='Export everything'});
async function importZip(u){const fl=await zipRead(u),dec=new TextDecoder(),main=fl.find(f=>f.name==='shoots.json');if(!main)throw new Error('no StoryCraft data in this file');
 const J=JSON.parse(dec.decode(main.data));let nf=0;
 for(const f of fl){const[sub,...rest]=f.name.split('/');const nm=rest.join('/');let to=null;
  if(!nm&&['logo.png','signature.enc'].includes(sub))to=at('')+'/'+sub;else if(nm&&!nm.includes('/')&&EXP_AT.includes(sub))to=at(sub)+'/'+nm;else if(nm&&!nm.includes('/')&&EXP_MAC.includes(sub))to=lp(sub)+'/'+nm;if(!to)continue;
  try{if(await fs.exists(to))continue;await fs.mkdir(dirOf(to),{recursive:true});await fs.writeFile(to,b64e(f.data),'base64');nf++}catch(e){}}
 logoCache=null;
 const ok=await commit({imp:J});if(!ok)return null;const nt=await ntUnzip(fl);await agHUnzip(fl);return {jobs:(J.shoots||[]).length,files:nf+nt.files,notes:nt.notes}}

