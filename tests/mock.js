/* A pretend desktop for tests: Google Drive and the Mac folder are kept in memory. __offline=true makes Drive unreachable. */
(()=>{
const D='~/Library/CloudStorage/GoogleDrive-me/My Drive/StoryCraft Creatives';
const K='mockfs3';let st=JSON.parse(localStorage.getItem(K)||'null');
const nodrive=location.hash.includes('nodrive');
if(!st){st={files:{},dirs:['~/Library/CloudStorage','~/Library/CloudStorage/GoogleDrive-me','~/Library/CloudStorage/GoogleDrive-me/My Drive',D,'~/Downloads'],t:1}}
if(nodrive)st.dirs=st.dirs.filter(d=>!d.startsWith('~/Library/CloudStorage'));
const dirs=new Set(st.dirs);const files=st.files;window.__files=files;window.__log=[];
const save=()=>{st.dirs=[...dirs];try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}};
const b2u=s=>{const b=atob(s);return decodeURIComponent(escape(b))};const u2b=s=>btoa(unescape(encodeURIComponent(s)));
const get=(p,enc)=>{const f=files[p];if(!f)throw new Error('ENOENT: '+p);if(f.enc===enc)return f.d;return enc==='base64'?u2b(f.d):b2u(f.d)};
const kids=p=>[...new Set([...dirs,...Object.keys(files)].filter(k=>k.startsWith(p+'/')).map(k=>k.slice(p.length+1).split('/')[0]))].map(n=>({name:n,isDirectory:dirs.has(p+'/'+n),isFile:!!files[p+'/'+n]}));
const mkd=p=>{let s='';p.split('/').forEach((x,i)=>{s=i?s+'/'+x:x;dirs.add(s)})};
const fs0={exists:async p=>dirs.has(p)||p in files,readdir:async p=>{if(!dirs.has(p))throw new Error('ENOENT');return kids(p)},
 readFile:async(p,enc)=>get(p,enc||'utf8'),
 writeFile:async(p,d,enc)=>{mkd(p.replace(/\/[^/]+$/,''));files[p]={d:String(d),enc:enc||'utf8',m:++st.t*1000};save()},
 mkdir:async p=>{mkd(p);save()},stat:async p=>{const f=files[p];if(!f&&!dirs.has(p))throw new Error('ENOENT');return {mtimeMs:f?f.m:0,size:f?(f.enc==='base64'?Math.round(f.d.length*.75):f.d.length):0,isFile:!!f,isDirectory:!f}},
 rename:async(a,b)=>{files[b]={...files[a],m:++st.t*1000};delete files[a];save()},copyFile:async(a,b)=>{files[b]={...files[a],m:++st.t*1000};save()},
 rm:async p=>{window.__log.push('rm '+p);delete files[p];save()}};
const fs={};for(const k of Object.keys(fs0))fs[k]=async(...a)=>{if(window.__offline&&a.some(x=>typeof x==='string'&&x.startsWith('~/Library/CloudStorage')))throw new Error('EIO: offline');return fs0[k](...a)};
window.__drive=D;
const desk={fs,shell:{openPath:async p=>{window.__log.push('open '+p)},showItemInFolder:async p=>{window.__log.push('show '+p)}},os:{username:async()=>'tester'},permissions:{state:async()=>'granted',request:async()=>'granted'},app:{dock:{setIcon:async()=>{}}}};
window.claude={use:async n=>{if(n!=='desktop')throw 0;if(!files[D+'/shoots.json']&&!nodrive&&!st.seeded){st.seeded=1;files[D+'/shoots.json']={d:await fetch('seed.json').then(r=>r.text()),enc:'utf8',m:1000};save()}return desk}};
window.__reset=()=>{localStorage.removeItem(K);localStorage.removeItem('sc.store');localStorage.removeItem('pp.folder')};
})();
