/* ---------- AI history: every action of an AI, kept for good, so it can be looked up and undone later, on both Macs ----------
   One file for each action in <Drive folder>/ai-history (and a copy on this Mac in Agent/history), so the two Macs never write the same file at once.
   An entry: {id,at,upd,by,mac,op,a,state,t,client,job,work,kind,money,amount,recs,undo}
   state: waiting (for the person's yes), done, declined, failed, undone. recs: [{k,id,b,a}], the record before and after, which is what Undo puts back. */
let agH=new Map(),agHM={},agHOn=false,agHSort={k:'at',up:false};
const AGHL=()=>LOCALDIR+'/Agent/history',AGHD=()=>!macOnly&&mode==='drive'&&driveDir?driveDir+'/ai-history':null;
const agHDirty=()=>{try{return JSON.parse(localStorage.getItem('sc.agHDirty')||'[]')}catch(e){return []}},agHMark=(id,on)=>{const l=agHDirty().filter(x=>x!==id);if(on)l.push(id);try{localStorage.setItem('sc.agHDirty',JSON.stringify(l))}catch(e){}};
const agHRead=async f=>{try{const e=JSON.parse(await fs.readFile(f,'utf8'));return e&&/^[\w-]+$/.test(e.id||'')?e:null}catch(x){return null}};
async function agHFiles(d){try{if(!await fs.exists(d))return [];return (await fs.readdir(d)).filter(e=>e.isFile&&/^[\w-]+\.json$/.test(e.name)).map(e=>d+'/'+e.name)}catch(x){return []}}
const agHMt=async f=>{try{return (await fs.stat(f)).mtimeMs}catch(x){return 0}};
/* the newer copy of an entry wins */
const agHKeep=e=>{const o=agH.get(e.id);if(!o||(e.upd||0)>(o.upd||0))agH.set(e.id,e)};
async function agHLoad(){if(!fs||desk?.platform==='web')return;if(!agHOn)for(const f of await agHFiles(AGHL())){const e=await agHRead(f);if(e)agHKeep(e)}
 const D=AGHD();if(D)try{for(const f of await withTimeout(agHFiles(D),10000)){const m=await agHMt(f);if(m&&agHM[f]===m)continue;const e=await withTimeout(agHRead(f),10000);agHM[f]=m;if(!e)continue;const o=agH.get(e.id);if(!o||(e.upd||0)>(o.upd||0)){agH.set(e.id,e);try{await fs.mkdir(AGHL(),{recursive:true});await fs.writeFile(AGHL()+'/'+e.id+'.json',JSON.stringify(e),'utf8')}catch(x){}}}}catch(x){}
 /* what was written in the short list of older versions */
 if(!localStorage.getItem('sc.agLogMoved')){let l=[];try{l=JSON.parse(localStorage.getItem('sc.agLog')||'[]')}catch(x){}try{localStorage.setItem('sc.agLogMoved','1')}catch(x){}
  for(const x of l){const id='old'+x.at+String(x.t).length;if(!agH.has(id))await agHPut({id,at:x.at,by:x.by,mac:me,op:'',state:'done',t:x.t,old:1,recs:[]},true)}}
 agHOn=true;await agHPush()}
async function agHPut(e,quiet){e.upd=Date.now();agH.set(e.id,e);if(!fs||desk?.platform==='web')return;
 try{await fs.mkdir(AGHL(),{recursive:true});await fs.writeFile(AGHL()+'/'+e.id+'.json',JSON.stringify(e),'utf8')}catch(x){console.error(x)}
 agHMark(e.id,true);if(!quiet){agHPush();agHDraw()}}
/* to Google Drive. What could not go now goes with the next try */
let agHPushing=false;
async function agHPush(){const D=AGHD(),l=agHDirty();if(!D||!l.length||agHPushing)return;agHPushing=true;
 try{await withTimeout(fs.mkdir(D,{recursive:true}),10000);for(const id of l){const e=agH.get(id);if(!e){agHMark(id,false);continue}const f=D+'/'+id+'.json',o=await withTimeout(fs.exists(f),10000)?await withTimeout(agHRead(f),10000):null;
   if(o&&(o.upd||0)>(e.upd||0))agH.set(id,o);else await withTimeout(fs.writeFile(f,JSON.stringify(e),'utf8'),15000);agHMark(id,false)}}
 catch(x){}finally{agHPushing=false}}
/* an entry as the other Mac may have changed it, for example undone there */
async function agHFresh(e){const D=AGHD();if(D)try{const o=await withTimeout(agHRead(D+'/'+e.id+'.json'),8000);if(o)agHKeep(o)}catch(x){}return agH.get(e.id)||e}

/* ---------- what an action changed: the saves it made, with the records before and after ---------- */
const AGC={job:()=>shoots,prof:()=>profiles,lead:()=>leads,touch:()=>touches,pb:()=>payables,quote:()=>quotes,inv:()=>invoices,rcpt:()=>receipts,spay:()=>staffPays,cost:()=>costs};
const agSnap=()=>({L:Object.fromEntries(Object.entries(AGC).map(([k,f])=>[k,f()])),biz:business,staff:staff.slice()});
const agCapture=()=>{const c={snap:agSnap(),chs:[]};agCaps.add(c);return c},agCapEnd=c=>{agCaps.delete(c);return agRecsOf(c.snap,c.chs)};
function agIds(chs){const s=new Map(),put=(k,id)=>{if(typeof id!=='string'||!id)return;if(!s.has(k))s.set(k,new Set());s.get(k).add(id)};
 for(const ch of chs){for(const x of ch.add||[])put('job',x.id);if(ch.id)put('job',ch.id);for(const x of ch.jobs||[])put('job',x.id);if(ch.prof)put('prof',ch.prof.id);
  for(const k of ['lead','touch','pb','quote','inv','rcpt','spay','cost'])for(const q of [].concat(ch[k]||[]))if(q)for(const v of [q.add?.id,...[].concat(q.del||[]),...[].concat(q.patch||[]).map(p=>p?.id)])put(k,v);
  if(ch.meta){const b=ch.meta.base?.business||{},m=ch.meta.mine?.business||{};for(const k of new Set([...Object.keys(b),...Object.keys(m)]))if(!same(b[k],m[k]))put('biz',k);if(ch.meta.mine?.staff&&!same(ch.meta.base?.staff,ch.meta.mine.staff))put('staff','list')}}
 return s}
const agCopy=x=>x==null?null:structuredClone(x);
function agRecsOf(snap,chs){const out=[];
 for(const[k,set]of agIds(chs))for(const id of set){const b=k==='biz'?snap.biz[id]??'':k==='staff'?snap.staff:snap.L[k].find(x=>x.id===id)||null,a=k==='biz'?business[id]??'':k==='staff'?staff.slice():AGC[k]().find(x=>x.id===id)||null;if(!same(b,a))out.push({k,id,b:agCopy(b),a:agCopy(a)})}
 /* money is undone in its own way, which also takes back what it paid on jobs and months */
 const m=out.find(r=>['inv','rcpt','spay','cost'].includes(r.k));return m?[m]:out}
/* a page of Story Notes as Undo needs it */
const agNoteSnap=p=>p?agCopy({title:p.title,icon:p.icon,blocks:p.blocks,link:p.link,parent:p.parent,trash:p.trash||0,p:p.p}):null;

/* ---------- making and finding entries ---------- */
const AGK={job:'Job',bill:'Bill',receipt:'Receipt',staff:'Employee',att:'Attendance',lead:'Lead',followup:'Follow-up',reminder:'Reminder',note:'Story Notes',client:'Client',quote:'Quotation',topay:'Bill to pay',expense:'Expense',setting:'Setting',revision:'Revision'};
const agKind=op=>AGK[String(op||'').split('.')[0]]||'Other';
const agHA=a=>{const o={...a};delete o.do;for(const k of ['text','markdown'])if(typeof o[k]==='string'&&o[k].length>1500)o[k]=o[k].slice(0,1500)+' …';return o};
function agHOf(R,i){const s=R.steps[i],a=s.a||{},id='h'+agOpt(R,i).id;return agH.get(id)||{id,at:Date.now(),by:R.by,mac:me,op:a.do||'',a:agHA(a),state:'',t:'',recs:[]}}
/* the client, job and type of work of an entry, for the filters */
function agHMeta(e){const a=e.a||{},r=k=>e.recs.find(x=>x.k===k),v=x=>x&&(x.a||x.b),j=v(r('job')),n=e.recs.find(x=>x.k==='note'),p=v(r('prof')),l=v(r('lead')),m=v(r('inv'))||v(r('rcpt'))||v(r('quote'));
 let c=j?.client||m?.client||p?.name||n?.a?.link?.client||n?.b?.link?.client||'';if(!c&&a.client)c=String(a.client);if(!c&&l)c=l.name;
 const jb=j||(a.job&&jobById(typeof a.job==='object'?a.job.id:a.job));
 const amt=v(r('inv'))?.total??v(r('rcpt'))?.amount??v(r('spay'))?.amount??v(r('cost'))?.amount??v(r('quote'))?.total??(jb&&jobTotal(jb))??a.amount;
 Object.assign(e,{client:c||'',job:jb?.id||'',jobT:jb?jobName(jb):'',work:jb?workLabel(jb):'',kind:agKind(e.op),amount:num(amt)||0,cur:m?.cur||''})}
const agHSave=(e,state,t,recs)=>{e.state=state;if(t)e.t=t;if(recs)e.recs=recs;if(state==='done')e.doneAt=Date.now();agHMeta(e);return agHPut(e)};

/* ---------- Undo: only when everything is still as the AI left it ---------- */
const AGNOCMP=new Set(['updated','updatedBy','file','redo','rev','sent','sentOn','by','created']);
const agStrip=x=>JSON.stringify(x??null,(k,v)=>AGNOCMP.has(k)?undefined:v);
const agCur=r=>r.k==='biz'?business[r.id]??'':r.k==='staff'?staff.slice():r.k==='note'?agNoteSnap(ntGet(r.id)):AGC[r.k]?.().find(x=>x.id===r.id)||null;
/* why an entry can not be undone, or '' */
function agWhyNot(e){if(e.state!=='done')return e.state==='undone'?'This was undone already.':'Only what was done can be undone.';if(e.old)return 'Older versions of the app did not keep what is needed to undo this.';if(!e.recs?.length)return 'This can’t be undone from here. Open it and change it yourself.';
 for(const r of e.recs){const c=agCur(r);
  if(r.k==='inv'){if(!c)return 'The bill is not in the app any more.';if(r.b){const lk=bLocked(c);if(lk)return lk;if(c.sent&&!r.b.sent&&!r.a?.sent)return 'The bill was sent since. Open it and change it yourself.';if(c.no!==r.b.no&&c.no!==r.a?.no)return 'The bill has another number since.';if(agStrip(c)!==agStrip(r.a))return 'The bill was changed since. Open it and change it yourself.';continue}
   if(!live(c))return 'The bill is cancelled already.';if(billState(c).got>0.009)return 'Money was received on this bill. Cancel it in the app.';if(c.tax&&c.filed)return 'This bill is in a filed GSTR-1 return. It needs a credit note, in the app.';continue}
  if(['rcpt','spay','cost'].includes(r.k)){if(r.b)return 'A change of a payment is undone in the app.';if(!c)return 'It is not in the app any more.';continue}
  if(r.k==='note'&&r.a&&!ntGet(r.id))return 'The note is not in Story Notes any more.';
  if(agStrip(c)!==agStrip(r.a))return `${{job:'The job',prof:'The client',lead:'The lead',touch:'The follow-up',pb:'The bill to pay',quote:'The quotation',biz:'This setting',staff:'The list of employees',note:'The note'}[r.k]||'It'} was changed since. Open it and change it yourself.`;
  if(r.k==='job'&&r.b&&r.a&&billedIn(r.id)&&AGJOBM.some(k=>!same(r.b[k],r.a[k])))return `The job is on bill ${billedIn(r.id).no} since, so its price is changed in the app.`;
  if(r.k==='job'&&!r.b&&billedIn(r.id))return 'The job is on bill '+billedIn(r.id).no+' since.';
  if(r.k==='job'&&!r.b&&num(c?.got))return 'Money was received for this job since.';
  if(r.k==='prof'&&!r.b&&jobsOf(r.a.name).some(s=>!e.recs.some(x=>x.k==='job'&&x.id===s.id)))return `${r.a.name} has jobs now. Undo them first.`;
  if(r.k==='quote'&&!r.b&&c?.jobId)return 'A job was made from this quotation since.';
  if(r.k==='staff'){const gone=r.a.filter(n=>!r.b.includes(n));if(gone.some(n=>shoots.some(j=>[j.shotBy,j.editedBy].includes(n))||staffPays.some(v=>v.name===n)))return 'The employee has jobs or payments now.'}}
 return ''}
const AGJOBM=['amount','rate','bill','days','incl','extra','reels','expenses','shootFee','editFee','client','custom'];
const agPatch=(cur,b)=>({...Object.fromEntries(Object.keys(cur).map(x=>[x,undefined])),...agCopy(b)});
async function agUndoRec(r,e){const c=agCur(r),id=r.id,b=agCopy(r.b),L={lead:1,touch:1,pb:1,quote:1};
 if(r.k==='job')return commit(!b?{id,del:true}:!c?{add:[b]}:{id,base:c,mine:b});
 if(r.k==='prof')return commit({prof:!b?{id,del:true}:{id,base:c||undefined,mine:b}});
 if(L[r.k])return commit({[r.k]:!b?{del:id}:!c?{add:b}:{patch:agPatch(c,b)}});
 if(r.k==='biz'||r.k==='staff'){const m=metaBase();return commit({meta:{base:metaBase(),mine:r.k==='staff'?{...m,staff:b}:{...m,business:{...m.business,[id]:b}}}})}
 if(r.k==='note'){const p=ntGet(id);if(!p)return false;if(!b){ntBin(p);ntOut();return true}for(const k of Object.keys(b))p[k]=b[k];if(!b.link)delete p.link;ntTouch(p,true);ntOut();return true}
 if(r.k==='inv')return commit({inv:{patch:b?{...agPatch(c,b),sent:c.sent,sentOn:c.sentOn,filed:c.filed,file:'',redo:true}:{id,cancelled:{date:today(),reason:'Undone: it was made by '+e.by,by:me}}}});
 if(r.k==='rcpt'){const ap=applyAlloc(c,-1);return commit({jobs:ap.jobs,monthsSet:ap.months,rcpt:{del:id}})}
 if(r.k==='spay'){const ap=staffApply(c,-1);return commit({jobs:ap.jobs,monthsSet:ap.months,spay:{del:id}})}
 if(r.k==='cost'){const pbl=c.payable&&payables.find(x=>x.id===c.payable),reopen=pbl?.paid&&r2(pbPaid(pbl)-num(c.amount))<num(pbl.amount)-0.009;return commit({cost:{del:id},...(reopen?{pb:{patch:{id:pbl.id,paid:null}}}:{})})}
 return false}
async function agUndo(e){e=await agHFresh(e);if(['note','reminder'].some(x=>e.op.startsWith(x)))await agLoad();const no=agWhyNot(e);if(no){toast(no);agHDraw();return false}
 for(const r of e.recs.slice().reverse())if(await agUndoRec(r,e)===false){toast('Could not undo all of it. Look at what is left in the app.');break}
 e.undo={at:Date.now(),by:me};await agHSave(e,'undone');render();if(['note','reminder'].some(x=>e.op.startsWith(x)))agDraw();toast('Undone: '+e.t);return true}
/* where an entry is shown in the app */
function agHGo(e){const r=k=>e.recs?.find(x=>x.k===k),v=x=>x&&(x.a||x.b),n=r('note'),i=v(r('inv')),l=v(r('lead'));
 if(n&&ntGet(n.id))return ()=>ntGo(n.id);if(i&&invoices.some(x=>x.id===i.id))return ()=>showBill(invoices.find(x=>x.id===i.id)).catch(()=>{});
 if(e.job&&jobById(e.job))return ()=>openJob(e.job);if(l&&leadOf(l.id))return ()=>openLead(leadOf(l.id));if(e.client&&clients().some(c=>sameName(c,e.client)))return ()=>openClientPage(e.client);return null}

/* ---------- Settings › AI agents: waiting for approval, and the whole history ---------- */
const AGST={waiting:'Waiting',done:'Done',declined:'You said no',failed:'Failed',undone:'Undone'};
const agHCols=[['at','Date'],['t','What'],['kind','Kind'],['client','Client'],['amount','Amount'],['state','State']],AGHSORT=[['at','Date'],['by','AI'],['t','What'],['kind','Kind'],['client','Client'],['work','Job type'],['amount','Amount'],['state','State'],['mac','Mac']];
function agHList(){const q=$('#aghq').value.trim().toLowerCase().split(/\s+/).filter(Boolean),f=id=>$('#'+id).value,fr=f('aghfrom'),to=f('aghto'),day=e=>new Date(e.at).toISOString().slice(0,10);
 const l=[...agH.values()].filter(e=>(!f('aghkind')||e.kind===f('aghkind'))&&(!f('aghcli')||sameName(e.client,f('aghcli')))&&(!f('aghwork')||e.work===f('aghwork'))&&(!f('aghst')||e.state===f('aghst'))&&(!f('aghby')||e.by===f('aghby'))&&(!f('aghmon')||f('aghmon')==='money'===!!e.money)&&(!fr||day(e)>=fr)&&(!to||day(e)<=to)&&(!q.length||q.every(w=>[e.t,e.client,e.jobT,e.kind,e.by,e.work,e.op,AGST[e.state]].join(' ').toLowerCase().includes(w))));
 const k=agHSort.k,s=e=>k==='amount'?e.amount||0:k==='at'?e.at||0:String(e[k]||'').toLowerCase();return l.sort((a,b)=>{const x=s(a),y=s(b),c=x<y?-1:x>y?1:(b.at||0)-(a.at||0);return agHSort.up?c:-c})}
function agHOpts(id,vals,all){const e=$('#'+id),v=e.value;e.innerHTML=`<option value="">${all}</option>`+[...new Set(vals.filter(Boolean))].sort().map(x=>`<option>${esc(x)}</option>`).join('');e.value=[...e.options].some(o=>o.value===v)?v:''}
function agHDraw(){if(!$('#aghrows')||!$('#sdlg')?.open)return;const all=[...agH.values()];
 agHOpts('aghkind',all.map(e=>e.kind),'All kinds');agHOpts('aghcli',all.map(e=>e.client),'All clients');agHOpts('aghwork',all.map(e=>e.work),'All job types');agHOpts('aghby',all.map(e=>e.by),'Every AI');
 $('#agwait').innerHTML=agAsks.length?agAsks.map((x,i)=>`<li><span><b>${esc(x.R.steps[x.i].text)}</b><small> · asked by ${esc(x.R.by)}</small></span><span class="acts"><button type="button" class="sm primary" data-agc="${i}">Check and approve</button><button type="button" class="sm" data-agn="${i}">No</button></span></li>`).join(''):'<li><span class="hint">Nothing is waiting.</span></li>';
 $('#aghhead').innerHTML='<tr>'+agHCols.map(([k,n])=>`<th${k==='amount'?' class="n"':''}><button type="button" class="aghs" data-hs="${k}">${n}${agHSort.k===k?(agHSort.up?' ▲':' ▼'):''}</button></th>`).join('')+'</tr>';$('#aghsort').innerHTML=AGHSORT.map(([k,n])=>`<option value="${k}">Sort by ${n.toLowerCase()}</option>`).join('');$('#aghsort').value=agHSort.k;
 const l=agHList();$('#aghn').textContent=`${l.length} of ${all.length}`;
 $('#aghrows').innerHTML=l.slice(0,300).map(e=>{const go=agHGo(e),why=e.state==='done'?agWhyNot(e):'x',w=agAsks.findIndex(x=>'h'+agOpt(x.R,x.i).id===e.id),acts=[w>=0&&`<button type="button" class="sm primary" data-agc="${w}">Check</button>`,go&&`<button type="button" class="sm" data-hgo="${esc(e.id)}">Open</button>`,e.state==='done'&&`<button type="button" class="sm" data-hun="${esc(e.id)}"${why?` title="${esc(why)}"`:''}>Undo</button>`].filter(Boolean).join('');
  return `<tr><td class="agd">${esc(new Date(e.at).toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'}))}<br><small class="hint">${esc(new Date(e.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))} · ${esc(e.by||'AI')}${e.mac&&e.mac!==me?' · '+esc(e.mac):''}</small></td><td>${esc(e.t||e.op)}${e.undo?`<small class="hint"><br>undone ${esc(new Date(e.undo.at).toLocaleDateString())} by ${esc(e.undo.by)}</small>`:''}${acts?`<span class="aga">${acts}</span>`:''}</td><td>${esc(e.kind||'')}${e.money?' <span class="pay part">money</span>':''}${e.work?`<br><small class="hint">${esc(e.work)}</small>`:''}</td><td>${esc(e.client||'')}</td><td class="n">${e.amount?esc(e.cur?money(e.amount,e.cur):'₹'+inr(e.amount)):''}</td><td><span class="pay ${{done:'paid',waiting:'part',failed:'late'}[e.state]||''}">${esc(AGST[e.state]||e.state||'')}</span></td></tr>`}).join('')||`<tr><td colspan="6" class="hint">${all.length?'Nothing fits these filters.':'Nothing yet.'}</td></tr>`}
{const box=$('#aghbox');if(box){
 box.addEventListener('input',e=>{if(e.target.id==='aghsort'){const k=e.target.value;agHSort={k,up:k!=='at'&&k!=='amount'}}if(e.target.closest('#aghbar'))agHDraw()});
 box.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.hs){agHSort=agHSort.k===d.hs?{k:d.hs,up:!agHSort.up}:{k:d.hs,up:d.hs!=='at'&&d.hs!=='amount'};return agHDraw()}
  if(b.id==='aghclr'){for(const x of box.querySelectorAll('#aghbar input,#aghbar select'))x.value='';agHSort={k:'at',up:false};return agHDraw()}
  if(d.agc){$('#sdlg').close();return agOpen(agAsks[d.agc])}if(d.agn){await agSettle(agAsks[d.agn],'declined');return agHDraw()}
  const x=agH.get(d.hgo||d.hun);if(!x)return;if(d.hgo){const go=agHGo(x);if(go){$('#sdlg').close();go()}return}
  if(d.hun){const why=agWhyNot(await agHFresh(x));if(why)return toast(why);b.disabled=true;await agUndo(x);agHDraw()}})}}
async function agHShow(){agHDraw();await agHLoad();agHDraw()}
/* in an export, and back from it: only what is missing is added */
const agHZip=()=>{const enc=new TextEncoder();return [...agH.values()].map(e=>({name:'ai-history/'+e.id+'.json',data:enc.encode(JSON.stringify(e))}))};
async function agHUnzip(fl){const dec=new TextDecoder();let n=0;for(const f of fl){const m=f.name.match(/^ai-history\/([\w-]+)\.json$/);if(!m||agH.has(m[1]))continue;try{const e=JSON.parse(dec.decode(f.data));if(e?.id===m[1]){await agHPut(e,true);n++}}catch(x){}}if(n)agHPush();return n}
