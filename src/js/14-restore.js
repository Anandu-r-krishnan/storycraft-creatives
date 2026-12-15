/* ---------- restore from a backup ---------- */
const RS=[['shoots','Jobs',x=>`${fmt(x.date)} · ${x.client||''} · ${x.project||workLabel(norm(x))}`],['invoices','Bills and credit notes',x=>`${x.no} · ${x.client||''} · ${money(x.total,x.cur)}`],['receipts','Receipts',x=>`${x.no} · ${x.client||''} · ${money(x.amount,x.cur)}`],
 ['staffPays','Staff payments',x=>`${x.no} · ${x.name||''} · ₹${inr(num(x.amount))}`],['costs','Business expenses',x=>`${fmt(x.date)} · ${x.cat||''}${x.desc?' – '+x.desc:''} · ₹${inr(num(x.amount))}`],['payables','Bills to pay',x=>`${x.due?fmt(x.due)+' · ':''}${x.name||x.to||x.desc||x.cat||''} · ₹${inr(num(x.amount))}`],
 ['quotes','Quotations',x=>`${x.no} · ${x.client||''} · ${money(x.total,x.cur)}`],['clients','Clients',x=>x.name||''],['leads','Leads',x=>x.name||x.client||'']];
const rsNow=k=>({shoots,invoices,receipts,staffPays,costs,payables,quotes,clients:profiles,leads})[k];
let rsList=[],rsData=null;
async function rsFiles(){const out=[],add=async(p,w)=>{try{const st=await fs.stat(p);if(st.isFile!==false)out.push({p,w,t:st.mtimeMs})}catch(e){}},ls=async d=>{try{return await fs.readdir(d)}catch(e){return []}},L=lp('backups');
 for(const[d,w]of [[L+'/Daily','This Mac, daily'],[L+'/Monthly','This Mac, monthly'],[L+'/Before deleting','Safety copy before a delete or restore'],...(driveDir&&!macOnly?[[driveDir+'/backups','Google Drive']]:[])])for(const e of await ls(d))if(e.isFile&&/^shoots.*\.json$/.test(e.name))await add(d+'/'+e.name,w);
 for(const e of await ls(L+'/Before updates'))if(e.isDirectory)await add(L+'/Before updates/'+e.name+'/Data/shoots.json','Before an app update');
 return out.sort((a,b)=>b.t-a.t)}
/* a copy of everything as it is now, so a delete or a restore can be taken back */
async function safeCopy(){const d=lp('backups')+'/Before deleting';await fs.mkdir(d,{recursive:true});await fs.writeFile(d+'/shoots-'+today()+'-'+Date.now().toString(36)+'.json',JSON.stringify(lastRaw,null,1),'utf8')}
async function rsOpen(){$('#rssel').innerHTML='<option value="">Looking for backups…</option>';$('#rsinfo').innerHTML='';$('#rshint').textContent='';$('#rsmiss').classList.add('hide');$('#rsgo').disabled=$('#rsall').disabled=true;rsData=null;if(!$('#rsdlg').open)$('#rsdlg').showModal();
 rsList=await rsFiles();$('#rssel').innerHTML=rsList.length?'<option value="">Choose a date</option>'+rsList.map((f,i)=>`<option value="${i}">${esc(new Date(f.t).toLocaleString([],{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${esc(f.w)}</option>`).join(''):'<option value="">No backups found</option>'}
async function rsShow(){const f=rsList[+$('#rssel').value];rsData=null;$('#rsgo').disabled=$('#rsall').disabled=true;$('#rsmiss').classList.add('hide');$('#rsinfo').innerHTML='';$('#rshint').textContent='';if($('#rssel').value===''||!f)return;
 let d;try{d=JSON.parse(await fs.readFile(f.p,'utf8'));if(!Array.isArray(d.shoots))throw new Error('no jobs list in it')}catch(e){$('#rshint').textContent='This backup can’t be read: '+e.message;return}
 if(rsList[+$('#rssel').value]!==f)return;rsData={f,d,miss:{}};const rows=[];let miss='',n=0;
 for(const[k,l,txt]of RS){const was=(Array.isArray(d[k])?d[k]:[]).filter(x=>x&&x.id),cur=new Map(rsNow(k).map(x=>[x.id,x])),wi=new Set(was.map(x=>x.id)),gone=was.filter(x=>!cur.has(x.id));
  const str=x=>JSON.stringify(k==='shoots'?norm(x):x),ch=was.filter(x=>cur.has(x.id)&&str(x)!==str(cur.get(x.id))).length,nw=[...cur.keys()].filter(i=>!wi.has(i)).length;rsData.miss[k]=gone;
  if(was.length||cur.size)rows.push([l,was.length,cur.size,gone.length,nw,ch]);
  if(gone.length){n+=gone.length;miss+=`<p class="hint"><b>${esc(l)}</b></p>`+gone.map(x=>`<label class="chk"><input type="checkbox" data-k="${k}" data-id="${esc(x.id)}"> ${esc(txt(x))}</label>`).join('')}}
 $('#rsinfo').innerHTML=`<div class="scroll"><table class="stor"><thead><tr><th></th><th class="n">In the backup</th><th class="n">Now</th><th class="n">Deleted since</th><th class="n">Added since</th><th class="n">Changed since</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r[0])}</td>${r.slice(1).map(v=>`<td class="n">${v||'–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 $('#rsmiss').innerHTML=miss;$('#rsmiss').classList.toggle('hide',!n);$('#rshint').textContent=n?'Tick what to bring back. Payments that belong to a ticked job are ticked with it. Nothing you have now is changed or removed.':'Nothing from this backup has been deleted since.';$('#rsall').disabled=false;rsSum()}
const rsTicks=()=>[...document.querySelectorAll('#rsmiss input:checked')];
function rsSum(){const n=rsTicks().length;$('#rsgo').disabled=!n;$('#rsgo').textContent=n?`Bring back ${n} selected`:'Bring back selected'}
/* Which deleted payments are still counted on their job or plan month? Undoing a payment takes its money off, deleting it as an old record does not.
   The money there now, less the payments still listed and less what was typed in by hand, is made up of exactly those. Returns their id|key */
function rsCounted(miss,live,was,keyOf,gotNow,gotWas){const tot=l=>{const m=new Map();for(const r of l)for(const a of r.allocs||r.items||[]){const k=keyOf(a);if(k)m.set(k,r2((m.get(k)||0)+num(a.amt)))}return m},L=tot(live),W=tot(was),G=new Map(),out=new Set();
 for(const r of miss)for(const[k,amt]of tot([r])){if(!G.has(k))G.set(k,[]);G.get(k).push({id:r.id,amt,r})}
 for(const[k,g]of G){const left=r2(gotNow(k,g[0].r)-(L.get(k)||0)-Math.max(0,r2(gotWas(k,g[0].r)-(W.get(k)||0))));if(left<=0.009)continue;
  let hit=null;const n=Math.min(g.length,14);for(let b=1;b<1<<n&&!hit;b++){const q=g.filter((_,x)=>b>>x&1);if(Math.abs(q.reduce((a,x)=>a+x.amt,0)-left)<0.01)hit=q}
  if(!hit){let l=left;hit=g.slice().sort((a,b)=>b.amt-a.amt).filter(x=>x.amt<=l+0.009&&((l=r2(l-x.amt)),true))}
  for(const x of hit)out.add(x.id+'|'+k)}
 return out}
async function rsBring(){const pick={};for(const i of rsTicks())(pick[i.dataset.k]||(pick[i.dataset.k]=new Set())).add(i.dataset.id);const sel=k=>rsData.miss[k].filter(x=>pick[k]?.has(x.id)).map(x=>JSON.parse(JSON.stringify(x)));
 const N=rsTicks().length;$('#rsgo').disabled=$('#rsall').disabled=true;let done=0;
 try{await safeCopy();const must=async(ch,n=1)=>{if(!await commit(ch))throw new Error('a change was not saved');done+=n};
  const oth={};let on=0;for(const k of ['clients','costs','quotes','payables','leads']){oth[k]=sel(k);on+=oth[k].length}if(on)await must({imp:oth},on);
  const jobs=sel('shoots'),back=new Set(jobs.map(x=>x.id));if(jobs.length)await must({add:jobs.map(norm)},jobs.length);
  const noPdf=async(x,sub)=>{if(!x.file||!await fs.exists(at(sub)+'/'+x.file).catch(()=>false)){x.file='';x.redo=true}return x};
  for(const x of sel('invoices').sort((a,b)=>(a.kind==='cn')-(b.kind==='cn')||(a.date||'').localeCompare(b.date||'')))await must({inv:{add:await noPdf(x,'invoices')}});
  const D=rsData.d,bj=id=>(D.shoots||[]).find(x=>x.id===id),nj=id=>shoots.find(x=>x.id===id),bm=D.months||{},mGot=(M,k,r)=>{const v=M[k];return num(v?.got)||(v?.paid?feeAt(planOf(r.client),k.split('|')[1]):0)};
  const rk=a=>a.k==='m'?'m:'+a.id:a.j?'j:'+a.j:'',rc=rsCounted(rsData.miss.receipts,receipts,D.receipts||[],rk,(k,r)=>k[0]==='m'?mGot(months,k.slice(2),r):num(nj(k.slice(2))?.got),(k,r)=>k[0]==='m'?mGot(bm,k.slice(2),r):num(bj(k.slice(2))?.got));
  const fk=a=>a.k==='sal'?'s:'+a.id:a.j?a.k+':'+a.j:'',fg=(M,f)=>k=>{const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1);return t==='s'?num(M[id]?.got):feePaid(f(id)||{},t)},sc=rsCounted(rsData.miss.staffPays,staffPays,D.staffPays||[],fk,fg(months,nj),fg(bm,bj));
  const todo=(x,l,keyOf,cnt)=>(l||[]).filter(a=>!back.has(a.j)&&!cnt.has(x.id+'|'+keyOf(a)));
  for(const x of sel('receipts')){const ap=applyAlloc({...x,allocs:todo(x,x.allocs,rk,rc)},1);await must({jobs:ap.jobs,monthsSet:ap.months,rcpt:{add:await noPdf(x,'receipts')}})}
  for(const x of sel('staffPays')){const ap=staffApply({...x,items:todo(x,x.items,fk,sc)},1);await must({jobs:ap.jobs,monthsSet:ap.months,spay:{add:x}})}
  toast(`${N} record${N===1?'':'s'} brought back`)}
 catch(e){toast(`Stopped after ${done} of ${N}: ${e.message}`)}
 await rsShow()}
async function rsBack(){if(pending.length||(mode!=='drive'&&!macOnly)){toast('Google Drive is not connected right now. Going back completely needs it, so both Macs get the same data.');return}
 const {d,f}=rsData,gone=RS.map(([k,l])=>{const w=new Set((d[k]||[]).map(x=>x.id)),n=rsNow(k).filter(x=>!w.has(x.id)).length;return n?`${n} ${l.toLowerCase()}`:''}).filter(Boolean);
 const a=await askScope({title:'Go back to '+new Date(f.t).toLocaleString()+'?',text:`All jobs, bills, payments, clients and plans become as they were in this backup, on every Mac.${gone.length?` This removes what was added since: ${gone.join(', ')}.`:''} Changes made since then are lost too. Your settings and PDF files stay. A copy of everything as it is now is saved first and shows at the top of this list, so you can go back to it.`,opts:[['no','Keep what I have now'],['yes','Go back to this backup']],kind:'text',label:''});
 if(a?.mode!=='yes')return;
 try{await safeCopy()}catch(e){toast('Could not save the safety copy, so nothing was changed: '+e.message);return}
 const arr=k=>Array.isArray(d[k])?d[k]:[];
 if(await commit({full:{shoots:arr('shoots'),invoices:arr('invoices'),receipts:arr('receipts'),staffPays:arr('staffPays'),costs:arr('costs'),quotes:arr('quotes'),payables:arr('payables'),leads:arr('leads'),touches:arr('touches'),clients:arr('clients'),plans:arr('plans'),salaries:arr('salaries'),months:d.months||{},staff:arr('staff'),purgedNos:arr('purgedNos')}})){toast('Your data is as it was in the backup');await rsOpen()}}
$('#rsopen').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}rsOpen()});
$('#rssel').addEventListener('change',rsShow);$('#rsgo').addEventListener('click',rsBring);$('#rsall').addEventListener('click',rsBack);
$('#rsmiss').addEventListener('change',e=>{const i=e.target;if(i.dataset.k==='shoots'){const at0=(k,f)=>{for(const x of rsData.miss[k])if((x[f]||[]).some(a=>a.j===i.dataset.id)){const c=document.querySelector(`#rsmiss input[data-k="${k}"][data-id="${CSS.escape(x.id)}"]`);if(c)c.checked=i.checked}};at0('receipts','allocs');at0('staffPays','items')}rsSum()});
$('#stdel').addEventListener('click',()=>{$('#delwhere').innerHTML=`<option value="mac">This Mac</option>${driveDir&&!macOnly?'<option value="drive">Google Drive</option>':''}`;$('#delold').value=addDays(today(),-90);$('#drbefore').value=addMonths(today(),-24);
 document.querySelectorAll('#deldlg [data-dt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dt==='files'));$('#delfiles').classList.remove('hide');$('#delrecs').classList.add('hide');$('#deldlg').showModal();drawDelFiles();drawDelRecs()});
$('#deldlg').addEventListener('click',e=>{const b=e.target.closest('[data-dt]');if(!b)return;document.querySelectorAll('#deldlg [data-dt]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#delfiles').classList.toggle('hide',b.dataset.dt!=='files');$('#delrecs').classList.toggle('hide',b.dataset.dt!=='recs')});
$('#delwhere').addEventListener('change',drawDelFiles);$('#dellist').addEventListener('change',delSum);$('#drbefore').addEventListener('change',drawDelRecs);
$('#delsel').addEventListener('click',()=>{const c=pd($('#delold').value)?.getTime()||0;document.querySelectorAll('#dellist input').forEach(i=>i.checked=delFiles[+i.dataset.i].t&&delFiles[+i.dataset.i].t<c);delSum()});
$('#delnone').addEventListener('click',()=>{document.querySelectorAll('#dellist input').forEach(i=>i.checked=false);delSum()});
$('#delgo').addEventListener('click',async()=>{const s=[...document.querySelectorAll('#dellist input:checked')].map(i=>delFiles[+i.dataset.i]);if(!s.length)return;const rm=fsRm();if(!rm){toast('This version of the app can’t delete files.');return}
 const a=await askScope({title:`Move ${s.length} file${s.length===1?'':'s'} to the Bin?`,text:`${kb(s.reduce((x,f)=>x+f.size,0))} in ${$('#delwhere').selectedOptions[0].text}. You can get them back from the Bin${$('#delwhere').value==='drive'?' (Google Drive’s trash)':''} for a while.`,opts:[['yes','Move them to the Bin'],['no','Keep them']],kind:'text',label:''});if(a?.mode!=='yes')return;
 let n=0;$('#delgo').disabled=true;try{for(const f of s){await rm.call(fs,f.p);n++}toast(`Moved ${n} file${n===1?'':'s'} to the Bin`)}catch(err){toast((n?`Moved ${n}, then stopped: `:'')+err.message)}drawDelFiles()});
$('#drgo').addEventListener('click',async()=>{const c=drRows(),ks=[...document.querySelectorAll('#drlist input:checked')].map(i=>i.dataset.k);const P={nos:[]};let n=0;
 for(const k of ks){P[k]=c[k][1].map(x=>x.id);n+=P[k].length;for(const x of c[k][1])if(x.no&&['invoices','receipts','staffPays','quotes'].includes(k))P.nos.push(x.no)}
 if(!n){toast('Tick what to delete first');return}
 const a=await askScope({title:`Delete ${n} record${n===1?'':'s'}?`,text:`Everything ticked, dated before ${fmt($('#drbefore').value)}, is removed from the app on every Mac. A full copy is saved first in Backups › Before deleting on this Mac.`,opts:[['yes','Delete them'],['no','Keep them']],kind:'text',label:''});if(a?.mode!=='yes')return;
 try{const d=lp('backups')+'/Before deleting';await fs.mkdir(d,{recursive:true});await fs.writeFile(d+'/shoots-'+today()+'-'+Date.now().toString(36)+'.json',JSON.stringify(lastRaw,null,1),'utf8')}catch(err){toast('Could not save the safety copy, so nothing was deleted: '+err.message);return}
 if(await commit({purge:P})){toast(`Deleted ${n} record${n===1?'':'s'}. A copy is in Backups › Before deleting.`);drawDelRecs()}});

