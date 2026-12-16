/* ---------- Story Notes page: storage. One file per page in <data folder>/notion, so notes never touch shoots.json ----------
   Every save goes to this Mac first, then to Google Drive. A page that was changed on both Macs is kept twice.
   A page: {id,title,icon,cover,parent,order,fav,trash,tpl,gone,lock,small,wide,font,link:{client,job},blocks,comments,db,p,created,updated,by,rev}
   A database is a page with db:{props,views}; its rows are pages whose parent is the database, with their values in p. */
let ntPages=new Map(),ntBase={},ntDirty=new Set(),ntM={},ntReady=false,ntQ=Promise.resolve(),ntTimer={},ntWhere='';
const ntDrive=()=>!macOnly&&mode==='drive'&&driveDir?driveDir+'/notion':null;
const ntLoc=()=>lp('notion'),ntFiles='notion-files';
const ntRun=f=>ntQ=ntQ.then(f).catch(e=>{console.error(e);toast('Notes: '+(e.message||e))});
const ntBid=()=>uid()+Math.random().toString(36).slice(2,5);
const ntBlk=(t='p',x='',o={})=>({id:ntBid(),t,x,i:0,...o});
function ntNorm(p){if(!p||typeof p!=='object'||!/^[\w-]+$/.test(p.id||''))return null;p.title=String(p.title??'');p.blocks=(Array.isArray(p.blocks)?p.blocks:[]).filter(b=>b&&b.t);for(const b of p.blocks){b.id=/^[\w-]+$/.test(b.id||'')?b.id:ntBid();b.x=ntClean(b.x);b.i=Math.max(0,Math.min(8,+b.i||0))}
 p.comments=Array.isArray(p.comments)?p.comments:[];p.p=p.p&&typeof p.p==='object'?p.p:{};if(p.db){p.db.props=Array.isArray(p.db.props)?p.db.props:[];p.db.views=Array.isArray(p.db.views)&&p.db.views.length?p.db.views:[{id:ntBid(),n:'Table',t:'table'}]}return p}
/* only plain marks, colours and links survive, whatever was pasted or came from the other Mac */
const NTC=['gray','brown','orange','yellow','green','blue','purple','pink','red'];
function ntClean(h){h=String(h??'');if(!/[<&]/.test(h))return h;const d=new DOMParser().parseFromString('<body>'+h,'text/html'),T={STRONG:'b',B:'b',EM:'i',I:'i',U:'u',S:'s',STRIKE:'s',DEL:'s',CODE:'code'};
 const w=n=>[...n.childNodes].map(c=>{if(c.nodeType===3)return esc(c.data);if(c.nodeType!==1)return '';if(c.tagName==='BR')return '<br>';if(/^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(c.tagName))return '';const s=w(c),t=T[c.tagName];if(t)return s&&`<${t}>${s}</${t}>`;
  if(c.tagName==='A'){const g=c.dataset.pg,k=c.dataset.cl,u=c.getAttribute('href')||'';if(g&&/^[\w-]+$/.test(g))return `<a data-pg="${g}" contenteditable="false">${s}</a>`;if(k)return `<a data-cl="${esc(k)}" contenteditable="false">${s}</a>`;if(c.dataset.pn)return `<a data-pn="${esc(c.dataset.pn)}" contenteditable="false">${s}</a>`;return /^(https?:|mailto:|tel:)/i.test(u)?`<a href="${esc(u)}">${s}</a>`:s}
  if(c.tagName==='SPAN'){const k=(c.className.match(/nt-([fb])-(\w+)/)||[]);if(k[1]&&NTC.includes(k[2]))return `<span class="nt-${k[1]}-${k[2]}">${s}</span>`;if(c.classList.contains('nt-date'))return `<span class="nt-date" contenteditable="false">${s}</span>`}return s}).join('');return w(d.body)}
const ntTxt=h=>{if(!/[<&]/.test(h||''))return h||'';const d=new DOMParser().parseFromString('<body>'+h.replace(/<br>/g,'\n'),'text/html');return d.body.textContent};

async function ntRead(path){try{return ntNorm(JSON.parse(await fs.readFile(path,'utf8')))}catch(e){return null}}
async function ntWrite(dir,p){await fs.mkdir(dir,{recursive:true});await fs.writeFile(dir+'/'+p.id+'.json',JSON.stringify(p),'utf8')}
const ntSaveSync=()=>fs.writeFile(ntLoc()+'/_sync.json',JSON.stringify({base:ntBase,dirty:[...ntDirty]}),'utf8');
const ntList=async dir=>await fs.exists(dir)?(await fs.readdir(dir)).filter(e=>e.isFile&&/^[\w-]+\.json$/.test(e.name)&&e.name!=='_sync.json'):[];
async function ntLoad(){
 ntReady=false;const L=ntLoc();await fs.mkdir(L,{recursive:true});ntPages=new Map();ntM={};ntBase={};ntDirty=new Set();
 try{const s=JSON.parse(await fs.readFile(L+'/_sync.json','utf8'));ntBase=s.base||{};ntDirty=new Set(s.dirty||[])}catch(e){}
 const l=await ntList(L);for(const p of await Promise.all(l.map(e=>ntRead(L+'/'+e.name))))if(p)ntPages.set(p.id,p);
 ntWhere=folder;ntReady=true;await ntPull()}
/* pages the other Mac changed since the last look. A page with changes of my own waits for ntPush, which compares */
async function ntPull(){const D=ntDrive();if(!D)return false;let ch=false;
 try{for(const e of await withTimeout(ntList(D),10000)){const id=e.name.slice(0,-5),m=(await fs.stat(D+'/'+e.name)).mtimeMs;if(ntM[id]===m)continue;if(ntDirty.has(id))continue;
   const p=await withTimeout(ntRead(D+'/'+e.name),10000);if(!p||p.id!==id)continue;if(ntDirty.has(id))continue;ntM[id]=m;if(p.rev!==ntPages.get(id)?.rev){ntPages.set(id,p);await ntWrite(ntLoc(),p);ch=ch||[];ch.push(id)}ntBase[id]=p.rev}
  for(const p of ntPages.values())if(!ntBase[p.id]&&!ntDirty.has(p.id))ntDirty.add(p.id);
  await ntPush();await ntSaveSync();}catch(e){}
 return ch}
async function ntPush(){const D=ntDrive();if(!D||!ntDirty.size)return;
 await withTimeout(fs.mkdir(D,{recursive:true}),10000);
 for(const id of [...ntDirty]){const p=ntPages.get(id);if(!p){ntDirty.delete(id);continue}const f=D+'/'+id+'.json',has=await withTimeout(fs.exists(f),10000),o=has?await withTimeout(ntRead(f),10000):null;
  /* there, but not readable right now: never write over it */
  if(has&&!o)continue;
  if(o&&o.rev!==ntBase[id]&&o.rev!==p.rev&&ntBody(o)!==ntBody(p)){
   const mine={...structuredClone(p),id:ntBid(),title:`${p.title||'Untitled'} (copy of ${me}, ${fmt(today())})`,rev:ntBid(),fav:false};ntPages.set(id,o);ntPages.set(mine.id,mine);ntBase[id]=o.rev;ntDirty.delete(id);
   await ntWrite(ntLoc(),o);await ntWrite(ntLoc(),mine);await ntWrite(D,mine);ntBase[mine.id]=mine.rev;ntM[mine.id]=(await fs.stat(D+'/'+mine.id+'.json')).mtimeMs;await ntSaveSync();
   toast(`“${p.title||'Untitled'}” was changed on both Macs. Both are kept.`);if(ntOpen===id)ntOpen=mine.id;ntDraw();continue}
  const rev=p.rev;await withTimeout(ntWrite(D,p),15000);ntBase[id]=rev;ntM[id]=(await fs.stat(f)).mtimeMs;if(ntPages.get(id)?.rev===rev)ntDirty.delete(id)}
 await ntPushFiles(D);await ntSaveSync()}
const ntBody=p=>JSON.stringify({...p,rev:0,updated:0,by:0});
/* pictures and files that were added offline */
async function ntPushFiles(){const a=lp(ntFiles),b=driveDir+'/'+ntFiles;if(!await fs.exists(a))return;await fs.mkdir(b,{recursive:true});for(const e of await fs.readdir(a))if(e.isFile&&!await fs.exists(b+'/'+e.name))await fs.copyFile(a+'/'+e.name,b+'/'+e.name)}
/* mark a page as changed: written a moment later, so typing stays quick */
function ntTouch(p,now){ntLog(p);const seen=ntWas.has(p.id)||!ntPages.has(p.id);p.updated=Date.now();p.by=me;p.rev=ntBid();ntPages.set(p.id,p);if(seen&&!p.gone)ntPrime(p);ntDirty.add(p.id);clearTimeout(ntTimer[p.id]);ntState('Saving…');if(now)return ntFlush(p.id);ntTimer[p.id]=setTimeout(()=>ntFlush(p.id),700)}
function ntFlush(id){clearTimeout(ntTimer[id]);delete ntTimer[id];return ntRun(async()=>{const p=ntPages.get(id);if(!p)return;await ntKeep(p);await ntWrite(ntLoc(),p);await ntSaveSync();let off=macOnly||!ntDrive();if(!off)try{await ntPush()}catch(e){off=true}
 ntState(macOnly?'Saved on this Mac':off||ntDirty.size?'Saved on this Mac, waiting for Google Drive':'Saved in Google Drive')})}
const ntFlushAll=()=>Promise.all(Object.keys(ntTimer).map(ntFlush));
/* history: at most 24 older states of a page, 10 minutes or more apart, on this Mac */
async function ntKeep(p){const slot=Math.floor(Date.now()/6e5)%24,d=ntLoc()+'/History',f=`${d}/${p.id}.${slot}.json`;try{await fs.mkdir(d,{recursive:true});if(await fs.exists(f)&&Date.now()-(await fs.stat(f)).mtimeMs<6e5)return;const old=await fs.readFile(ntLoc()+'/'+p.id+'.json','utf8');await fs.writeFile(f,old,'utf8')}catch(e){}}
async function ntPast(id){const d=ntLoc()+'/History',l=[];try{for(const e of await fs.readdir(d))if(e.name.startsWith(id+'.')){const p=await ntRead(d+'/'+e.name);if(p)l.push(p)}}catch(e){}return l.sort((a,b)=>b.updated-a.updated)}
async function ntAddFile(f){const n=ntBid()+'-'+f.name.replace(/[^\w.\-]+/g,'_').slice(-60);if(f.size>25e6)throw new Error('Files up to 25 MB can be added');
 const u=await new Promise((y,no)=>{const r=new FileReader();r.onload=()=>y(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(f)});const b=u.slice(u.indexOf(',')+1);
 await fs.mkdir(lp(ntFiles),{recursive:true});await fs.writeFile(lp(ntFiles)+'/'+n,b,'base64');if(ntDrive())ntRun(()=>ntPushFiles().catch(()=>{}));return n}
async function ntFilePath(n){if(!/^[\w.\-]+$/.test(n))throw new Error('Unknown file');const a=lp(ntFiles)+'/'+n;if(await fs.exists(a))return a;if(ntDrive()){const b=driveDir+'/'+ntFiles+'/'+n;if(await fs.exists(b)){await fs.mkdir(lp(ntFiles),{recursive:true});await fs.copyFile(b,a);return a}}throw new Error('The file is not on this Mac yet')}
const ntPic=new Map();
async function ntPicUrl(n){if(ntPic.has(n))return ntPic.get(n);const x=(n.split('.').pop()||'').toLowerCase(),u=`data:image/${({jpg:'jpeg',svg:'svg+xml'})[x]||x};base64,`+await fs.readFile(await ntFilePath(n),'base64');if(ntPic.size>60)ntPic.clear();ntPic.set(n,u);return u}

/* ---------- notes of a client or a job, for the pages outside Story Notes ---------- */
/* the clients that are mentioned with @ in a text */
const ntCls=h=>(h||'').includes('data-cl=')?[...new DOMParser().parseFromString('<body>'+h,'text/html').querySelectorAll('a[data-cl]')].map(a=>a.dataset.cl):[];
const ntVals=(p,t)=>{const d=ntGet(p.parent)?.db;return d?d.props.filter(q=>q.t===t).map(q=>p.p[q.id]).filter(Boolean):[]};
const ntNewest=l=>l.sort((a,b)=>(b.updated||0)-(a.updated||0));
const ntOfJob=id=>ntNewest(ntLive().filter(p=>!p.tpl&&(p.link?.job===id||ntVals(p,'job').includes(id))));
function ntOfClient(n){const js=new Set(shoots.filter(s=>sameName(s.client,n)).map(s=>s.id)),is=c=>sameName(c,n);
 return ntNewest(ntLive().filter(p=>!p.tpl&&(is(p.link?.client)||js.has(p.link?.job)||ntVals(p,'client').some(is)||ntVals(p,'job').some(j=>js.has(j))||p.blocks.some(b=>[b.x,...(b.rows||[]).flat()].some(h=>ntCls(h).some(is))))))}
/* a client has a new name: every link, mention, table value and filter follows. It is remembered until it is done, also after a quit */
let ntRen=[];try{ntRen=JSON.parse(localStorage.getItem('pp.ntRen')||'[]')}catch(e){}
const ntRenKeep=()=>{try{localStorage.setItem('pp.ntRen',JSON.stringify(ntRen))}catch(e){}};
function ntRename(from,to,who='client'){ntRen.push({from,to,who});ntRenKeep();return ntRun(async()=>{/* first what the other Mac wrote, so its new notes are renamed too */if(ntReady&&ntWhere===folder)await ntPull();await ntFresh();if(view==='notion')ntDraw();else ntOut()})}
function ntRenDo(){if(!ntRen.length||!ntReady)return;const l=ntRen,done=[];ntRen=[];
 for(const{from,to,who='client'}of l){const at=who==='person'?'pn':'cl',is=c=>typeof c==='string'&&sameName(c,from),tx=h=>{if(!(h||'').includes(`data-${at}=`))return h;const d=new DOMParser().parseFromString('<body>'+h,'text/html');let hit=false;for(const a of d.querySelectorAll(`a[data-${at}]`))if(is(a.dataset[at])){hit=true;a.dataset[at]=to;if(is(a.textContent))a.textContent=to;else if(is(a.textContent.replace(/^@/,'')))a.textContent='@'+to}if(!hit)return h;return ntClean(d.body.innerHTML)};
  for(const p of ntPages.values()){if(p.gone)continue;const was=JSON.stringify(p),d=ntPages.get(p.parent)?.db;
   if(who==='client'&&is(p.link?.client))p.link.client=to;
   for(const b of p.blocks){b.x=tx(b.x);if(b.rows)b.rows=b.rows.map(r=>r.map(tx))}
   for(const q of d?.props||[])if(q.t===who&&is(p.p[q.id]))p.p[q.id]=to;
   if(p.db)for(const v of p.db.views)for(const f of v.filters||[])if(is(f.v)&&p.db.props.some(q=>q.id===f.p&&q.t===who))f.v=to;if(p.db)for(const a of p.db.auto||[])if(is(a.to)&&p.db.props.some(q=>q.id===a.set&&q.t===who))a.to=to;
   if(JSON.stringify(p)!==was){ntNoLog=true;ntTouch(p);ntNoLog=false;done.push(p.id)}}}
 if(done.includes(ntOpen)){ntUndo=[];ntRedo=[]}
 /* the queue is busy with this very step, so the saving waits its turn; only then is the rename forgotten */
 Promise.all(done.map(ntFlush)).then(()=>{if(!ntRen.length)ntRenKeep()})}
/* loads the notes, or looks for changes of the other Mac once a minute, and shows them where they are listed */
let ntSeen=0,ntWarming=false;
function ntWarm(){const old=!ntReady||ntWhere!==folder;if(!ready||!fs||ntWarming||Date.now()-ntSeen<(old&&!ntSeen?0:old?15000:60000)||old&&Object.keys(ntTimer).length)return;ntWarming=true;
 ntRun(async()=>{try{let ch=true;if(old)await ntFresh();else ch=await ntPull();if(ch){if(view==='notion')ntCame(ch);else ntOut();if($('#srdlg').open)drawSearch()}}finally{ntSeen=Date.now();ntWarming=false}})}
/* buttons that open a note, or start one, from a client or a job */
const ntBtns=l=>l.map(p=>`<button type="button" class="sm ghost" data-ntgo="${p.id}">${esc(ntIcon(p)+' '+ntName(p))}</button>`).join(' ');
const ntJobRow=id=>{if(!menuHas('notion'))return '';if(!ntReady){ntWarm();return ''}return `<b>Story Notes</b>${ntBtns(ntOfJob(id))}<button type="button" class="sm ghost" data-ntnew="job" data-id="${esc(id)}">+ New note</button><button type="button" class="sm ghost" data-ntbrief="${esc(id)}">+ Shoot brief</button>`};
/* only the notes are drawn again, so the place on the page and the outline of an opened job stay */
function ntOut(){ntBadge();raiseBadge();if(view==='dash')drawDueCard();else if(view==='due')drawDuePage();else if(view==='cal')drawCal();else if(view==='remind')drawReminders();if(view==='client')drawClientPage();else if(view==='jobs')for(const e of document.querySelectorAll('[data-jnt]'))e.innerHTML=ntJobRow(e.dataset.jnt)}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ntgo],[data-ntnew]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.ntgo)return ntGo(b.dataset.ntgo);
 const job=b.dataset.ntnew==='job'&&shoots.find(s=>s.id===b.dataset.id);ntGo(ntNew({link:job?{client:job.client||'',job:job.id}:{client:b.dataset.id}}).id)},true);

/* ---------- Export everything and Import ---------- */
const ntFresh=async()=>{if(!ntReady||ntWhere!==folder)await ntLoad();ntRenDo()};
/* every note, also those in the bin, and their pictures and files. Files of the other Mac may be in Drive only */
async function ntZipFiles(){await ntFlushAll();let err=null;await ntRun(()=>ntFresh().catch(e=>{err=e}));if(err)throw err;const enc=new TextEncoder(),out=[],seen=new Set();
 for(const p of ntPages.values())if(!p.gone)out.push({name:'notion/'+p.id+'.json',data:enc.encode(JSON.stringify(p))});
 for(const d of [lp(ntFiles),ntDrive()&&driveDir+'/'+ntFiles]){if(!d)continue;let es=[];try{es=await fs.readdir(d)}catch(e){}for(const e of es)if(e.isFile&&!e.name.startsWith('.')&&!seen.has(e.name))try{const data=b64d(await fs.readFile(d+'/'+e.name,'base64'));seen.add(e.name);out.push({name:ntFiles+'/'+e.name,data})}catch(x){}}
 return out}
/* adds only what is missing: a note that is here, or was deleted for good, stays as it is */
async function ntUnzip(fl){const dec=new TextDecoder(),r={notes:0,files:0},N=[],F=[];for(const f of fl){let m;if((m=f.name.match(/^notion\/([\w-]+)\.json$/))&&m[1]!=='_sync')N.push([m[1],f.data]);else if(m=f.name.match(/^notion-files\/([\w-][\w.\-]*)$/))F.push([m[1],f.data])}
 if(!N.length&&!F.length)return r;await ntFlushAll();
 await ntRun(async()=>{await ntFresh();const D=ntDrive();
  for(const[n,d]of F){const a=lp(ntFiles)+'/'+n;if(await fs.exists(a)||D&&await fs.exists(driveDir+'/'+ntFiles+'/'+n))continue;await fs.mkdir(lp(ntFiles),{recursive:true});await fs.writeFile(a,b64e(d),'base64');r.files++}
  for(const[id,d]of N){if(ntPages.has(id))continue;let p=null;try{p=ntNorm(JSON.parse(dec.decode(d)))}catch(e){}if(!p||p.id!==id||p.gone)continue;p.rev=p.rev||ntBid();await ntWrite(ntLoc(),p);ntPages.set(id,p);ntDirty.add(id);r.notes++}
  await ntSaveSync();if(D)try{await ntPush();await ntPushFiles()}catch(e){}});
 ntDraw();return r}

/* ---------- pages ---------- */
const ntAll=()=>[...ntPages.values()].filter(p=>!p.gone),ntGet=id=>{const p=ntPages.get(id);return p&&!p.gone?p:null};
const ntInBin=p=>{for(let n=0;p&&n<50;n++){if(p.trash)return true;p=ntGet(p.parent)}return false};
const ntLive=()=>ntAll().filter(p=>!ntInBin(p));
const ntKids=id=>ntLive().filter(p=>(p.parent||'')===(id||'')&&!p.tpl).sort((a,b)=>(a.order||0)-(b.order||0));
const ntPath=p=>{const l=[];for(let n=0;p&&n<50;n++){l.unshift(p);p=ntGet(p.parent)}return l};
const ntName=p=>p?p.title||'Untitled':'Missing page',ntIcon=p=>p?.icon||(p?.db?'🗂️':'📄');
function ntNew(o={}){const s=ntKids(o.parent),p=ntNorm({id:ntBid(),title:'',icon:'',parent:'',order:(s.length?s[s.length-1].order||0:0)+1,blocks:[ntBlk()],created:Date.now(),...o}),d=ntGet(p.parent);if(d?.db)ntNum(d,p);ntTouch(p);return p}
/* a copy with everything under it. Links between the copied pages and properties point to the copies */
function ntCopy(p,o={}){const ids=new Map(),all=[],go=(x,parent)=>{const n=structuredClone(x);n.id=ntBid();ids.set(x.id,n.id);n.parent=parent;n.created=Date.now();n.comments=[];all.push(n);ntLive().filter(k=>k.parent===x.id).forEach(k=>go(k,n.id))};go(p,o.parent??p.parent);
 for(const n of all){n.blocks.forEach(b=>{b.id=ntBid();if(ids.has(b.ref))b.ref=ids.get(b.ref)});let s=JSON.stringify(n);for(const[a,b]of ids)s=s.split(a).join(b);const q=ntNorm(JSON.parse(s));if(n===all[0])Object.assign(q,{fav:false,tpl:false,order:(p.order||0)+.5},o);const d=ntGet(q.parent);if(n===all[0]&&d?.db){for(const x of d.db.props)if(x.t==='id')delete q.p[x.id];ntNum(d,q)}ntTouch(q)}return ntGet(ids.get(p.id))}
function ntBin(p){p.trash=Date.now();p.fav=false;ntTouch(p,true)}
/* gone for good: the file stays as an empty marker, so that the other Mac removes the page too */
function ntPurge(p){for(const k of ntAll().filter(x=>x.parent===p.id))ntPurge(k);const g=ntNorm({id:p.id,gone:true,title:'',blocks:[]});ntTouch(g,true)}
const ntLinksTo=id=>ntLive().filter(p=>p.id!==id&&p.blocks.some(b=>b.ref===id||(b.x||'').includes(`data-pg="${id}"`)));

/* ---------- Markdown, both ways ---------- */
const ntInMd=h=>ntTxt(String(h||'').replace(/<a href="([^"]*)">(.*?)<\/a>/g,(m,u,t)=>`[${t}](${u})`).replace(/<\/?b>/g,'**').replace(/<\/?i>/g,'*').replace(/<\/?s>/g,'~~').replace(/<\/?code>/g,'`'));
const ntMdIn=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>');
function ntToMd(p){const o=['# '+ntName(p),''];let n={};for(const b of ntFlat(p.blocks)){const s='  '.repeat(b.i),x=ntInMd(b.x);if(b.t!=='ol')n={};
 if(b.t==='ol'){n[b.i]=(n[b.i]||0)+1;o.push(`${s}${n[b.i]}. ${x}`)}else if(/^h[123]$/.test(b.t))o.push('',('#'.repeat(+b.t[1]+1))+' '+x);else if(b.t==='todo')o.push(`${s}- [${b.done?'x':' '}] ${x}`);else if(b.t==='ul'||b.t==='toggle')o.push(`${s}- ${x}`);else if(b.t==='quote'||b.t==='callout')o.push('> '+(b.icon?b.icon+' ':'')+x.replace(/\n/g,'\n> '));
 else if(b.t==='code')o.push('```'+(b.lang||''),ntTxt(b.x),'```');else if(b.t==='math')o.push('$$',ntTxt(b.x),'$$');else if(b.t==='dia')o.push('```mermaid',ntTxt(b.x),'```');else if(b.t==='btn')continue;else if(b.t==='media')o.push(`[${b.name||'file'}]`);else if(b.t==='embed')o.push(b.url||'');else if(b.t==='sync')o.push(`- ${ntName(ntGet(b.ref))}`);else if(b.t==='hr')o.push('---');else if(b.t==='img'||b.t==='file')o.push(`[${b.name||'file'}]`);else if(b.t==='link')o.push(b.url||'');else if(b.t==='page'||b.t==='db')o.push(`- ${ntName(ntGet(b.ref))}`);
 else if(b.t==='table')o.push('',...b.rows.flatMap((r,i)=>['| '+r.map(c=>ntInMd(c).replace(/\|/g,'\\|').replace(/\n/g,' ')).join(' | ')+' |',...(i?[]:['|'+r.map(()=>' --- ').join('|')+'|'])]),'');else if(b.t!=='toc')o.push(s+x,'')}return o.join('\n').replace(/\n{3,}/g,'\n\n')+'\n'}
function ntFromMd(t){const out=[],L=String(t).replace(/\r/g,'').split('\n');for(let k=0;k<L.length;k++){const l=L[k];let m;if(/^\s*```/.test(l)){const c=[];const lang=l.trim().slice(3);while(++k<L.length&&!/^\s*```/.test(L[k]))c.push(L[k]);out.push(ntBlk(lang==='mermaid'?'dia':'code',esc(c.join('\n')).replace(/\n/g,'<br>'),lang==='mermaid'?{}:{lang}));continue}if(/^\s*\$\$\s*$/.test(l)){const c=[];while(++k<L.length&&!/^\s*\$\$\s*$/.test(L[k]))c.push(L[k]);out.push(ntBlk('math',esc(c.join('\n')).replace(/\n/g,'<br>')));continue}
 if(/^\s*\|.*\|\s*$/.test(l)){const r=[];for(;k<L.length&&/^\s*\|.*\|\s*$/.test(L[k]);k++)if(!/^[\s|:-]+$/.test(L[k]))r.push(L[k].trim().slice(1,-1).split(/(?<!\\)\|/).map(c=>ntMdIn(c.trim().replace(/\\\|/g,'|'))));k--;const w=Math.max(...r.map(x=>x.length));r.forEach(x=>{while(x.length<w)x.push('')});if(r.length)out.push(ntBlk('table','',{rows:r,head:true}));continue}
 if(!l.trim())continue;const i=Math.min(8,Math.floor(l.match(/^\s*/)[0].replace(/\t/g,'  ').length/2)),s=l.trim();
 if(/^(-{3,}|\*{3,})$/.test(s))out.push(ntBlk('hr'));else if(m=s.match(/^(#{1,6})\s+(.*)/))out.push(ntBlk('h'+Math.min(3,m[1].length),ntMdIn(m[2])));else if(m=s.match(/^[-*]?\s*\[([ xX])\]\s+(.*)/))out.push(ntBlk('todo',ntMdIn(m[2]),{i,done:m[1]!==' '}));else if(m=s.match(/^[-*•]\s+(.*)/))out.push(ntBlk('ul',ntMdIn(m[1]),{i}));else if(m=s.match(/^\d+[.)]\s+(.*)/))out.push(ntBlk('ol',ntMdIn(m[1]),{i}));else if(m=s.match(/^>\s?(.*)/))out.push(ntBlk('quote',ntMdIn(m[1])));else out.push(ntBlk('p',ntMdIn(s)))}return out}
