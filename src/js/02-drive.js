/* ---------- Google Drive file storage ---------- */
const file=()=>at('')+'/shoots.json';
async function findDrive(){
 const root='~/Library/CloudStorage';
 if(!await fs.exists(root))return null;
 const g=(await fs.readdir(root)).find(e=>e.isDirectory&&e.name.startsWith('GoogleDrive'));
 if(!g)return null;
 const inner=(await fs.readdir(root+'/'+g.name)).filter(e=>e.isDirectory&&!e.name.startsWith('.'));
 const my=inner.find(e=>e.name==='My Drive')||inner[0];
 if(!my)return null;
 const base=`${root}/${g.name}/${my.name}/`;
 return await fs.exists(base+'Project Priyanka/shoots.json')?base+'Project Priyanka':base+'StoryCraft Creatives';
}
function norm(s){
 s={...s};
 if(s.staffFee!==undefined&&s.shootFee===undefined){s.shootFee=s.staffFee;s.shootPaid=!!s.staffPaid}
 delete s.staffFee;delete s.staffPaid;
 return s;
}
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const jobName=s=>(s.client||'a job')+(s.project?' – '+s.project:'');
function readJson(t){
 const j=JSON.parse(t);
 return {leads:Array.isArray(j.leads)?j.leads.filter(x=>x&&x.id):[],touches:Array.isArray(j.touches)?j.touches.filter(x=>x&&x.id):[],payables:Array.isArray(j.payables)?j.payables.filter(x=>x&&x.id):[],quotes:Array.isArray(j.quotes)?j.quotes.filter(x=>x&&x.id):[],costs:Array.isArray(j.costs)?j.costs.filter(x=>x&&x.id):[],staffPays:Array.isArray(j.staffPays)?j.staffPays.filter(x=>x&&x.id):[],receipts:Array.isArray(j.receipts)?j.receipts.filter(x=>x&&x.id):[],profiles:Array.isArray(j.clients)?j.clients.filter(x=>x&&x.id):[],invoices:Array.isArray(j.invoices)?j.invoices.filter(x=>x&&x.id):[],business:j.business&&typeof j.business==='object'?j.business:{},salaries:Array.isArray(j.salaries)?j.salaries.filter(x=>x&&x.name):[],plans:Array.isArray(j.plans)?j.plans.filter(p=>p&&p.client):[],months:j.months&&typeof j.months==='object'?j.months:{},shoots:(Array.isArray(j.shoots)?j.shoots:[]).map(norm),staff:Array.isArray(j.staff)?j.staff.filter(n=>typeof n==='string'):[],biz:j.biz&&j.biz!=='Project Priyanka'?String(j.biz):BIZ};
}
/* What the other Mac changed, in words */
function describe(prev,next){
 const out=[],pm=new Map(prev.map(s=>[s.id,s])),nm=new Map(next.map(s=>[s.id,s]));
 for(const n of next){
  const p=pm.get(n.id),who=n.updatedBy||'Another Mac';
  if(!p){out.push(`${who} added ${jobName(n)}`);continue}
  if(same(p,n))continue;
  const bits=[],pr=new Map((p.reels||[]).map(r=>[r.id,r]));
  for(const r of n.reels||[]){const o=pr.get(r.id);
   if(r.delivered&&!o?.delivered)bits.push(`${r.name} delivered`);
   else if(r.stage==='editing'&&o?.stage!=='editing'&&!r.delivered)bits.push(`${r.name} editing started`);
   else if(r.stage==='completed'&&o?.stage!=='completed'&&!r.delivered)bits.push(`${r.name} completed`);
   else if(!o)bits.push(`${r.name} added`)}
  if(p.pay!==n.pay)bits.push(`payment now ${payOf(n)}`);
  if((!p.shootPaid&&n.shootPaid)||(!p.editPaid&&n.editPaid))bits.push('staff paid');
  if(shotOf(p)!==shotOf(n))bits.push(`shot by ${shotOf(n)}`);
  if(editOf(p)!==editOf(n))bits.push(`edited by ${editOf(n)||'no one'}`);
  out.push(`${who} changed ${jobName(n)}: ${bits.length?bits.join(', '):'details edited'}`);
 }
 for(const p of prev)if(!nm.has(p.id))out.push(`A job was deleted on another Mac: ${jobName(p)}`);
 return out;
}
function notice(msgs){
 if(!msgs.length)return;
 notes=[...msgs,...notes].slice(0,8);drawNotes('Updated from another Mac');
 toast(msgs[0]+(msgs.length>1?` (+${msgs.length-1} more)`:''));
}
async function load(notify){
 if(!await fs.exists(file())){shoots=[];lastM=0;return}
 const txt=await fs.readFile(file(),'utf8'),d=readJson(txt),prev=shoots;try{lastRaw=JSON.parse(txt)}catch(e){lastRaw={}}
 shoots=d.shoots;staff=d.staff;biz=d.biz;plans=d.plans;months=d.months;salaries=d.salaries;profiles=d.profiles;invoices=d.invoices;business=d.business;receipts=d.receipts;staffPays=d.staffPays;costs=d.costs;quotes=d.quotes||[];payables=d.payables||[];leads=d.leads||[];touches=d.touches||[];
 lastM=(await fs.stat(file())).mtimeMs;
 if(notify)notice(describe(prev,shoots));
}
function csv(){
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const out=[['Date','Client','Project','Work','Location','Shot by','Shoot fee','Shoot fee paid','Edited by','Edit fee','Edit fee paid','Expenses','Billing','Rate','Days','Amount','Payment status','Amount received','Last payment on','Reel','Reel stage','Delivered on','Notes'].map(q).join(',')];
 shoots.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).forEach(s=>{
  (s.reels?.length?s.reels:[{name:'',delivered:''}]).forEach(r=>out.push([s.date,s.client,s.project,workLabel(s),s.location,shotOf(s),staffShot(s)?payDesc(s,'shoot'):'',staffShot(s)&&basis(s,'shoot')!=='salary'?(s.shootPaid?'Yes':'No'):'',editOf(s),staffEdit(s)?payDesc(s,'edit'):'',staffEdit(s)&&basis(s,'edit')!=='salary'?(s.editPaid?'Yes':'No'):'',expTotal(s)||'',bill(s),s.rate,s.days,s.amount,isMonthly(s)?'Monthly plan':payOf(s),s.got,s.paidOn,r.name,r.name?iStageName(r):'',r.delivered,s.notes].map(q).join(',')));
 });
 return out.join('\n');
}
/* Three-way merge: keep what this Mac changed, keep everything else from the latest file */
function merge3(base,mine,theirs){
 const out={...theirs};
 for(const k of new Set([...Object.keys(base||{}),...Object.keys(mine)])){
  if(k==='reels')continue;
  if(!same(mine[k],base?.[k])){if(mine[k]===undefined)delete out[k];else out[k]=mine[k]}
 }
 const B=new Map((base?.reels||[]).map(r=>[r.id,r])),T=new Map((theirs.reels||[]).map(r=>[r.id,r])),seen=new Set(),reels=[];
 for(const r of mine.reels||[]){
  seen.add(r.id);const t=T.get(r.id),b=B.get(r.id);
  if(!t){if(!b||!same(r,b))reels.push(r);continue}
  const m={...t};for(const k of new Set([...Object.keys(b||{}),...Object.keys(r)]))if(!same(r[k],b?.[k]))m[k]=r[k];
  reels.push(m);
 }
 for(const t of theirs.reels||[])if(!seen.has(t.id)&&!B.has(t.id))reels.push(t);
 out.reels=reels;
 return out;
}
/* Saves run one at a time. Each re-reads the file if the other Mac changed it, then applies only this Mac's change on top. */
/* an AI action notes each save it makes, so it can be looked up and undone later (39k-agent-history.js) */
let agCaps=new Set();
function commit(ch){
 for(const c of agCaps)c.chs.push(ch);
 if(!ready){toast('Not connected to Google Drive yet — see the box at the top.');return Promise.resolve(false)}
 const run=queue.then(()=>apply(ch));
 queue=run.catch(()=>false);
 return run;
}
/* Two Macs can give the same number to two different records, for example when one of them was offline.
   Both are kept: the one saved second gets the next free number. Its PDF has the old number, so it is marked to be made again (redo). */
const NUMBERED={quote:'Quotation',inv:'Bill',rcpt:'Receipt',spay:'Staff payment'};
const fileNo=n=>String(n||'').replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-');
function renumber(ch,L,replay){
 /* kept on the change itself, so nothing is forgotten when saving fails and is tried again */
 const {msgs,stale}=ch._clash||(ch._clash={msgs:[],stale:[]}),say=m=>{if(!msgs.includes(m))msgs.push(m)},SUB={inv:'invoices',rcpt:'receipts'};
 for(const k of Object.keys(NUMBERED)){const q=ch[k];
  /* a later change made while offline still has the old number and its PDF */
  for(const u of [].concat(q?.patch||[])){const r=L[k].find(x=>x.id===u.id);if(!r?.wasNo||r.no===r.wasNo)continue;
   if(u.no===r.wasNo)u.no=r.no;
   if(u.file&&!u.file.includes(fileNo(r.no))&&u.file.includes(fileNo(r.wasNo))){if(SUB[k])stale.push([SUB[k],u.file,L[k].some(x=>x.file===u.file)]);u.file='';u.redo=true}}
  const a=q&&!Array.isArray(q)?q.add:null;if(!a||!a.no)continue;
  if(a.kind==='cn'&&a.refId){const o=L.inv.find(i=>i.id===a.refId);if(o&&o.no!==a.ref)a.ref=o.no}
  const l=L[k].filter(x=>x.id!==q.del);if(l.some(x=>x.id===a.id))continue; /* already saved by an earlier try */
  const who=a.client||a.name||'';
  if(k==='inv'){const o=l.find(i=>live(i)&&a.kind!=='cn'&&kOver(i.kind||'all',a.kind||'all')&&((a.jobIds||[]).some(j=>(i.jobIds||[]).includes(j))||(a.monthKeys||[]).some(m=>(i.monthKeys||[]).includes(m))));
   if(o)say(`Some work for ${who} is on two bills, because both Macs billed it: ${o.no} and the one just saved from this Mac. Cancel one of them`)}
  if(!l.some(x=>x.no===a.no))continue;
  const old=a.no,used=new Set([...l.map(x=>x.no),...purgedNos()]),m=/^(.*?)(\d+)$/.exec(old),pre=m?m[1]:old+'-',w=m?m[2].length:1;let n=m?+m[2]:1,no;
  do{n++;no=pre+String(n).padStart(w,'0')}while(used.has(no));
  if(a.file&&SUB[k]){const o=L[k].find(x=>x.file===a.file);stale.push([SUB[k],a.file,!!o]);
   if(o&&!replay)L[k][L[k].indexOf(o)]={...o,file:'',redo:true} /* same client and number: the PDF just saved replaced the other one */}
  Object.assign(a,{no,wasNo:old,file:'',redo:true});
  /* the number is also written on what this record paid or credited */
  const sw=o=>{if(o&&typeof o==='object')for(const f of Object.keys(o)){if(o[f]===old&&/voucher|receipt|creditedFull|^ref$/i.test(f))o[f]=no;else sw(o[f])}};
  for(const j of ch.jobs||[])sw(j.mine);sw(ch.monthsSet);
  if(k==='inv'){sw(ch.inv.patch);const r=ch.rcpt?.add;if(r&&r.ref===old){r.ref=no;r.note=(r.note||'').split(old).join(no)}}
  say(`${a.kind==='cn'?'Credit note':NUMBERED[k]} for ${who} is now ${no}: the other Mac had already used ${old}.${k==='spay'?'':' If you already sent it, send it again with the new number'}`)}
 return {msgs,stale}}
async function apply(ch,replay){
 busy=true;
 try{
  if(mode==='drive'){try{await withTimeout((async()=>{await fs.mkdir(at('backups'),{recursive:true});if(await fs.exists(file())&&(await fs.stat(file())).mtimeMs>lastM+1)await load(true)})(),10000)}catch(e){if(replay)return false;await goOffline()}}
  let ns=shoots.slice(),nst=staff.slice(),nb=biz,np=plans.slice(),nsal=salaries.slice(),nm={...months},npr=profiles.slice(),niv=invoices.slice(),nbz={...business},nrc=receipts.slice(),nsp=staffPays.slice(),ncs=costs.slice(),nq=quotes.slice(),npb=payables.slice();let nld=leads.slice(),nto=touches.slice();
  const clash=renumber(ch,{quote:nq,inv:niv,rcpt:nrc,spay:nsp},replay);
  const lst3=(l,q)=>{for(const x of [].concat(q||[])){if(x.add&&!l.some(y=>y.id===x.add.id))l.push(x.add);if(x.del)l=l.filter(y=>y.id!==x.del);if(x.patch){const i=l.findIndex(y=>y.id===x.patch.id);if(i>=0)l[i]={...l[i],...x.patch}}}return l};
  if(ch.lead)nld=lst3(nld,ch.lead);if(ch.touch)nto=lst3(nto,ch.touch);
  if(ch.pb)for(const q of [].concat(ch.pb)){if(q.add&&!npb.some(x=>x.id===q.add.id))npb.push(q.add);if(q.del)npb=npb.filter(x=>x.id!==q.del);if(q.patch){const i=npb.findIndex(x=>x.id===q.patch.id);if(i>=0)npb[i]={...npb[i],...q.patch}}}
  if(ch.quote){const q=ch.quote;if(q.add&&!nq.some(x=>x.id===q.add.id))nq.push(q.add);if(q.del)nq=nq.filter(x=>x.id!==q.del);if(q.patch){const i=nq.findIndex(x=>x.id===q.patch.id);if(i>=0)nq[i]={...nq[i],...q.patch}}}
  let npn=Array.isArray(lastRaw.purgedNos)?lastRaw.purgedNos.slice():[];
  if(ch.purge){const P=ch.purge,f=(l,k)=>P[k]?.length?l.filter(x=>!P[k].includes(x.id)):l;ns=f(ns,'shoots');nq=f(nq,'quotes');ncs=f(ncs,'costs');npb=f(npb,'payables');nsp=f(nsp,'staffPays');nrc=f(nrc,'receipts');niv=f(niv,'invoices');npn=[...new Set([...npn,...(P.nos||[])])]}
  /* go back to a backup. Numbers of bills and receipts made since stay used, because they may have been sent */
  if(ch.full){const F=ch.full,nos=new Set([...F.invoices,...F.receipts,...F.staffPays,...F.quotes].map(x=>x.no)),lost=[...niv,...nrc,...nsp,...nq].map(x=>x.no).filter(x=>x&&!nos.has(x));
   ns=F.shoots.map(norm);niv=F.invoices;nrc=F.receipts;nsp=F.staffPays;ncs=F.costs;nq=F.quotes;npb=F.payables;nld=F.leads;nto=F.touches;npr=F.clients;np=F.plans;nsal=F.salaries;nm={...F.months};nst=F.staff.slice();npn=[...new Set([...npn,...F.purgedNos,...lost])]}
  if(ch.imp){const J=ch.imp,add=(l,src,k='id')=>{const have=new Set(l.map(x=>x[k]));return [...l,...(Array.isArray(src)?src:[]).filter(x=>x&&x[k]&&!have.has(x[k]))]};
   ns=add(ns,(J.shoots||[]).map(norm));nq=add(nq,J.quotes);nld=add(nld,J.leads);nto=add(nto,J.touches);ncs=add(ncs,J.costs);npb=add(npb,J.payables);nsp=add(nsp,J.staffPays);nrc=add(nrc,J.receipts);niv=add(niv,J.invoices);npr=add(npr,J.clients);
   const hs=new Set(nsal.map(x=>x.name.toLowerCase()));nsal=[...nsal,...(J.salaries||[]).filter(x=>x&&x.name&&!hs.has(x.name.toLowerCase()))];
   const hp=new Set(np.map(x=>x.client.toLowerCase()));np=[...np,...(J.plans||[]).filter(x=>x&&x.client&&!hp.has(x.client.toLowerCase()))];
   for(const n of J.staff||[])if(typeof n==='string'&&!nst.includes(n))nst.push(n);
   for(const[k,v]of Object.entries(J.months||{}))if(!(k in nm))nm[k]=v;
   for(const[k,v]of Object.entries(J.business||{}))if(nbz[k]===undefined||nbz[k]==='')nbz[k]=v;
   if((nb===BIZ||!nb)&&J.biz)nb=J.biz;npn=[...new Set([...npn,...(J.purgedNos||[])])]}
  if(ch.cost){if(ch.cost.add&&!ncs.some(x=>x.id===ch.cost.add.id))ncs.push(ch.cost.add);if(ch.cost.del){const gone=[].concat(ch.cost.del);ncs=ncs.filter(x=>!gone.includes(x.id))}if(ch.cost.patch){const i=ncs.findIndex(x=>x.id===ch.cost.patch.id);if(i>=0)ncs[i]={...ncs[i],...ch.cost.patch}}}
  if(ch.staffRename)for(const r of ch.staffRename){const f=r.from.toLowerCase(),eq=x=>(x||'').trim().toLowerCase()===f;
   ns=ns.map(s=>eq(s.shotBy)||eq(s.editedBy)?{...s,shotBy:eq(s.shotBy)?r.to:s.shotBy,editedBy:eq(s.editedBy)?r.to:s.editedBy,updatedBy:me,updated:Date.now()}:s);
   nsp=nsp.map(v=>eq(v.name)?{...v,name:r.to}:v);
   for(const k of Object.keys(nm))if(k.startsWith('staff:'+f+'|')){nm['staff:'+r.to.toLowerCase()+'|'+k.split('|')[1]]=nm[k];delete nm[k]}}
  if(ch.spay){const q=ch.spay;if(q.del)nsp=nsp.filter(x=>x.id!==q.del);if(q.add&&!nsp.some(x=>x.id===q.add.id))nsp.push(q.add);if(q.patch){const i=nsp.findIndex(x=>x.id===q.patch.id);if(i>=0)nsp[i]={...nsp[i],...q.patch}}}
  if(ch.rcpt){const q=ch.rcpt;if(q.add&&!nrc.some(x=>x.id===q.add.id))nrc.push(q.add);if(q.del)nrc=nrc.filter(x=>x.id!==q.del);if(q.patch){const i=nrc.findIndex(x=>x.id===q.patch.id);if(i>=0)nrc[i]={...nrc[i],...q.patch}}}
  if(ch.monthsSet)for(const[k,v]of Object.entries(ch.monthsSet)){if(v)nm[k]=v;else delete nm[k]}
  if(ch.prof){const q=ch.prof;
   if(q.del)npr=npr.filter(x=>x.id!==q.id);
   else{const i=npr.findIndex(x=>x.id===q.id),cur=i<0?null:npr[i];let o=q.mine;if(cur){o={...cur};for(const k of new Set([...Object.keys(q.base||{}),...Object.keys(q.mine)]))if(!same(q.mine[k],q.base?.[k]))o[k]=q.mine[k]}if(i<0)npr.push(o);else npr[i]=o}
   if(q.rename)ns=ns.map(s=>(s.client||'').trim().toLowerCase()===q.rename.from.toLowerCase()?{...s,client:q.rename.to,updatedBy:me,updated:Date.now()}:s)}
  if(ch.inv){if(ch.inv.add&&!niv.some(x=>x.id===ch.inv.add.id))niv.push(ch.inv.add);if(ch.inv.del)niv=niv.filter(x=>x.id!==ch.inv.del);for(const q of [].concat(ch.inv.patch||[])){const i=niv.findIndex(x=>x.id===q.id);if(i>=0)niv[i]={...niv[i],...q}}}
  /* a discount that comes or goes with a bill changes what is left of its work, so “Paid” is looked at again */
  if(ch.inv){const ids=new Set([ch.inv.add?.id,ch.inv.del,...[].concat(ch.inv.patch||[]).map(x=>x.id)]),ks=new Set([...invoices,...niv].filter(i=>ids.has(i.id)).flatMap(i=>Object.keys(i.disc?.by||{})));
   if(ks.size){const on=(l,k)=>niv.find(i=>live(i)&&i.kind!=='reimb'&&(i[l]||[]).includes(k));
    ns=ns.map(s=>{if(!ks.has(s.id)||!num(s.got))return s;const pay=statusOf(num(s.got),r2((isMonthly(s)?0:Math.max(0,num(s.amount)-discAt(on('jobIds',s.id),s.id)))+expTotal(s)));return pay===payOf(s)?s:{...s,pay}});
    for(const k of ks){const v=nm[k];if(!v||!num(v.got))continue;const[c,m]=k.split('|'),pl=planOf(c);if(!pl)continue;const full=num(v.got)>=feeAt(pl,m)-discAt(on('monthKeys',k),k)-0.009;if(full!==!!v.paid)nm[k]={...v,paid:full,...(full?{paidOn:v.paidOn||today()}:{})}}}}
  if(ch.month){if(ch.month.val)nm[ch.month.key]=ch.month.val;else delete nm[ch.month.key]}
  const stamp=o=>({...o,updatedBy:me,updated:Date.now()});
  if(ch.add)for(const s of ch.add)if(!ns.some(x=>x.id===s.id))ns.push(s);
  if(ch.jobs)for(const c of ch.jobs){const i=ns.findIndex(x=>x.id===c.id);if(i>=0)ns[i]=stamp(merge3(c.base,c.mine,ns[i]))}
  if(ch.del)ns=ns.filter(x=>x.id!==ch.id);
  else if(ch.mine){
   const i=ns.findIndex(x=>x.id===ch.id);
   if(i<0)ns.push(stamp(ch.mine));
   else ns[i]=stamp(merge3(ch.base,ch.mine,ns[i]));
  }
  if(ch.meta){
   const{base,mine}=ch.meta;
   nst=nst.filter(n=>!base.staff.includes(n)||mine.staff.includes(n));
   for(const n of mine.staff)if(!nst.includes(n))nst.push(n);
   if(mine.biz!==base.biz)nb=mine.biz;
   const ml=(cur,b,m,k)=>{const bm=new Map(b.map(x=>[k(x),x])),mm=new Map(m.map(x=>[k(x),x]));cur=cur.filter(x=>!bm.has(k(x))||mm.has(k(x)));for(const x of m)if(!same(x,bm.get(k(x)))){cur=cur.filter(y=>k(y)!==k(x));cur.push(x)}return cur};
   if(mine.plans)np=ml(np,base.plans,mine.plans,x=>x.client.toLowerCase());
   if(mine.business)for(const k of new Set([...Object.keys(base.business||{}),...Object.keys(mine.business)]))if(!same(mine.business[k],base.business?.[k]))nbz[k]=mine.business[k];
   if(mine.salaries)nsal=ml(nsal,base.salaries,mine.salaries,x=>x.name.toLowerCase());
  }
  const body=JSON.stringify({...lastRaw,version:3,updated:new Date().toISOString(),biz:nb,staff:nst,plans:np,salaries:nsal,months:nm,clients:npr,invoices:niv,business:nbz,receipts:nrc,staffPays:nsp,costs:ncs,quotes:nq,payables:npb,leads:nld,touches:nto,purgedNos:npn,shoots:ns},null,1);
  const writeAll=async()=>{await fs.mkdir(at('backups'),{recursive:true});await fs.writeFile(file()+'.tmp',body,'utf8');await fs.rename(file()+'.tmp',file());if(!macOnly)await fs.writeFile(at('backups')+'/shoots-'+today()+'.json',body,'utf8')};
  try{await withTimeout(writeAll(),15000)}catch(e){if(replay||mode==='local')throw e;await goOffline();await writeAll()}
  if(macOnly)localBackup(body);else if(mode==='local'&&!replay){pending.push(ch);await savePending()}else await mirror(body);
  if(mode==='drive'){clearTimeout(mirrorFiles.t);mirrorFiles.t=setTimeout(mirrorFiles,2000)}
  shoots=ns;staff=nst;biz=nb;plans=np;salaries=nsal;months=nm;profiles=npr;invoices=niv;business=nbz;receipts=nrc;staffPays=nsp;costs=ncs;quotes=nq;payables=npb;leads=nld;touches=nto;
  if(mode==='drive'&&today()!==apply.pruned){apply.pruned=today();setTimeout(()=>pruneBackups(true),5000)}
  try{lastRaw=JSON.parse(body)}catch(e){}
  lastM=(await fs.stat(file())).mtimeMs;
  if(mode==='local')showMode();else status('Saved to Google Drive · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
  /* PDFs with the old number are put aside, so they are not sent by mistake */
  for(const[sub,f,theirs]of clash.stale)for(const d of new Set(replay&&theirs?[lp(sub)]:[at(sub),lp(sub)]))try{if(await fs.exists(d+'/'+f)){await fs.mkdir(d+'/Old numbers',{recursive:true});await fs.rename(d+'/'+f,d+'/Old numbers/'+f)}}catch(e){}
  render();delete ch._clash;if(clash.msgs.length)setTimeout(()=>notice(clash.msgs));return true;
 }catch(e){if(!replay)toast('Could not save: '+e.message);return false}
 finally{busy=false}
}

