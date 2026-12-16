/* ---------- client profiles ---------- */
const BILL_NAMES={fixed:'Fixed amount',reel:'Per reel',day:'Per day',monthly:'Monthly plan'};
function defText(p){
 if(!p||!p.bill)return '';
 if(p.bill2)return defText({...p,bill2:''})+' + '+defText(sec2(p));
 if(p.bill==='monthly')return `Monthly plan${p.fee?' '+p.fee+' a month':''}`;
 return BILL_NAMES[p.bill]+(p.rate?' '+p.rate:'')+((p.bill==='fixed'||p.bill==='day')&&num(p.extra)?`, ${num(p.incl)} reel${num(p.incl)===1?'':'s'} included, then ${p.extra} per extra reel`:'');
}
const PF=['cur','name','contact','phone','email','address','city','state','pin','country','billName','gstin','pan','tan','cin','udyam','terms','bill','rate','incl','extra','fee','from','to','pause','invWhen','invDay','bill2','rate2','incl2','extra2','jobWhen','jobDay','notes'];
/* the second way a client is charged (e.g. per reel on top of a monthly plan), in the shape of a profile's default payment */
const sec2=p=>p?.bill2?{bill:p.bill2,rate:p.rate2||'',incl:p.incl2||'',extra:p.extra2||''}:null;
/* when a monthly plan's bill is raised. Profiles saved before 1.0.13 have only a day: that is a day within the month */
const PWHEN={start:['In advance, on the 1st of the month',0],prev:['In advance, on a day of the month before',1],end:['At month end, on the last day',0],day:['During the month, on a day',1],after:['After the month ends, on a day of the next month',1],none:['No reminder',0]};
const planWhen=p=>{const w=p?.invWhen||(num(p?.invDay)?'day':B().planBill||'none');return PWHEN[w]?w:'none'};
const planBillDay=(p,m)=>{const w=planWhen(p),last=x=>new Date(+x.slice(0,4),+x.slice(5,7),0).getDate();if(w==='none')return '';if(w==='start')return m+'-01';if(w==='end')return m+'-'+pad(last(m));
 const x=w==='day'?m:addMonths(m+'-01',w==='prev'?-1:1).slice(0,7);return x+'-'+pad(Math.min(num(p?.invDay)||(w==='prev'?25:1),last(x)))};
const isAdv=p=>['start','prev'].includes(planWhen(p));
function jobWhenSync(){$('#c_jobDayl').classList.toggle('hide',!JWHEN[$('#c_jobWhen').value]?.[1])}
function invWhenSync(){const w=$('#c_invWhen').value;$('#c_invDayl').classList.toggle('hide',!PWHEN[w]?.[1])}
let pBase=null,pArmed=false,clientQ='';
function clientSum(n){
 const lc=n.toLowerCase(),js=shoots.filter(s=>(s.client||'').trim().toLowerCase()===lc),rs=js.flatMap(s=>s.reels||[]),dn=rs.filter(r=>r.delivered).length,mine=receipts.filter(r=>(r.client||'').toLowerCase()===lc);
 const al={},am={};for(const r of mine)for(const a of r.allocs||[]){if(a.k==='m')am[a.id]=(am[a.id]||0)+num(a.amt);else if(a.j)al[a.j]=(al[a.j]||0)+num(a.amt)}
 const pl=planOf(n);let manual=js.reduce((a,s)=>a+Math.max(0,num(s.got)-(al[s.id]||0)),0),work=js.reduce((a,s)=>a+jobTotal(s),0);
 if(pl)for(const m of monthsOf(pl)){const k=mkey(pl.client,m),v=months[k];work+=feeAt(pl,m);manual+=Math.max(0,(v?.paid?num(v.got||feeAt(pl,m)):num(v?.got))-(am[k]||0))}
 const billed=invoices.filter(i=>(i.client||i.to?.name||'').toLowerCase()===lc&&!i.cancelled).reduce((a,i)=>a+num(i.total),0);
 return {jobs:js.length,reels:rs.length,done:dn,pend:rs.length-dn,work:r2(work),billed:r2(billed),rcvd:r2(mine.filter(r=>r.mode!=='Client credit').reduce((a,r)=>a+num(r.amount),0)+manual),m:clientMoney(n),cr:clientCredit(n),pl,last:js.map(s=>s.date||'').sort().pop()};
}
function drawClients(){
 const q=clientQ.toLowerCase(),seen=new Set(profiles.map(p=>(p.name||'').trim().toLowerCase()));
 const loose=[...new Set(shoots.map(s=>(s.client||'').trim()).filter(n=>n&&!seen.has(n.toLowerCase())))];
 const cnt=n=>shoots.filter(s=>(s.client||'').trim().toLowerCase()===(n||'').trim().toLowerCase()).length;
 const rows=[...profiles.slice().sort((a,b)=>(a.name||'').localeCompare(b.name||'')).map(p=>({p,n:p.name||'Unnamed client'})),...loose.sort().map(n=>({n}))]
  .filter(r=>!q||[r.n,r.p?.contact,r.p?.phone,r.p?.gstin,r.p?.pan,r.p?.city].join(' ').toLowerCase().includes(q));
 $('#clist').innerHTML=rows.length?rows.map(({p,n})=>{const x=clientSum(n);return `<li class="cli"><details><summary><div><b>${esc(n)}</b><span class="hint">${p?esc([p.contact,p.phone,p.gstin&&'GSTIN '+p.gstin,defText(p)&&'Default: '+defText(p)].filter(Boolean).join(' · ')||'Profile saved'):'No profile yet'} · ${x.jobs} job${x.jobs===1?'':'s'}</span></div><span class="cdue ${x.m.due>0.009?'owe':'hint'}">${raiseChip(n)} ${curOf(n)!=='INR'?`<span class="pay">${curOf(n)}</span> `:''}${x.m.due>0.009?dueWord(n)+' '+esc(cmoney(x.m.due,n)):x.m.r?.ready?'':x.m.open>0.009?'Not billed yet '+esc(cmoney(x.m.open,n)):'Nothing due'}</span></summary>
  ${raiseBar(n)}<dl class="cgrid">${[['Jobs done',x.jobs],['Items delivered',`${x.done} of ${x.reels}`],['Items pending',x.pend],['Work value',cmoney(x.work,n)],['Billed',cmoney(x.billed,n)],['Received',cmoney(x.rcvd,n)],...moneyCards(n),['Client credit',cmoney(x.cr,n)],x.pl&&['Monthly plan',`${cmoney(x.pl.fee,n)} · from ${mLabel(x.pl.from)}${x.pl.to?' to '+mLabel(x.pl.to):''}`],x.last&&['Last job',fmt(x.last)]].filter(Boolean).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  <div class="acts">${p?`<button type="button" data-pid="${esc(p.id)}">Edit profile</button>`:`<button type="button" data-new="${esc(n)}">Add profile</button>`}<button type="button" data-cj="${esc(n)}">Show jobs</button><button type="button" data-crc="${esc(n)}">Record receipt</button><button type="button" class="primary" data-cpg="${esc(n)}">Client page</button><button type="button" data-cb="${esc(n)}">Create bill</button><button type="button" data-st="${esc(n)}">Statement</button>${x.m.due>0.009?`<button type="button" data-rm="${esc(n)}">Copy reminder</button>`:''}</div></details></li>`}).join(''):'<li><span class="hint">No clients yet. Add one with “+ New client”.</span></li>';
}
function openProfile(p,name){
 pBase=p?JSON.parse(JSON.stringify(p)):null;pArmed=false;
 $('#pt').textContent=p?'Edit client':'New client';
 $('#c_cur').innerHTML=curOpts(p?.cur);$('#c_invWhen').innerHTML=`<option value="">As in Settings (${esc(PWHEN[B().planBill]?.[0]||PWHEN.none[0])})</option>`+Object.entries(PWHEN).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
 $('#c_jobWhen').innerHTML=`<option value="">As in Settings (${esc((JWHEN[B().jobBill]||JWHEN.none)[0])})</option>`+Object.entries(JWHEN).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
 $('#c_bill2').innerHTML='<option value="">None</option><option value="reel">Per reel / item</option><option value="day">Per day</option><option value="fixed">Fixed amount</option>';
 for(const k of PF){const el=$('#c_'+k);if(el)el.value=p?.[k]??''}
 if(p&&!p.invWhen&&num(p.invDay))$('#c_invWhen').value='day';
 if(!p&&name)$('#c_name').value=name;
 if(!p)$('#c_from').value=today().slice(0,7);
 $('#c_revs').checked=!p?.noRevs;$('#c_revl').classList.toggle('hide',!B().revOn);
 $('#pdel').hidden=!p;$('#pdel').textContent='Delete client';
 {const h=cHist(p),fh=parseFees(p?.fees);$('#c_hist').textContent=[h.length>1&&'Rate history: '+h.map(x=>`${x.from?'from '+fmt(x.from):'at first'} ${defText(x)}`).join(' · '),fh.length>1&&'Fee history: '+fh.map(([m,f])=>`from ${mLabel(m)} ${inr(f)}`).join(' · ')].filter(Boolean).join(' — ')}
 psync();checkIds();raiseSlot('#c_rb',p?.name||name);
 $('#pdlg').showModal();
}
$('#c_invWhen').addEventListener('change',invWhenSync);$('#c_jobWhen').addEventListener('change',jobWhenSync);
function psync(){
 const b=$('#c_bill').value;
 $('#c_ratel').classList.toggle('hide',!b||b==='monthly');
 $('#c_ratet').textContent=b==='reel'?'Rate per reel':b==='day'?'Rate per day':'Amount per job';
 ['#c_feel','#c_froml','#c_tol','#c_pausel','#c_invl'].forEach(id=>$(id).classList.toggle('hide',b!=='monthly'));invWhenSync();
 document.querySelectorAll('.c_tier').forEach(e=>e.classList.toggle('hide',b!=='fixed'&&b!=='day'));pchips();
 const t=$('#c_bill2');[...t.options].forEach(o=>o.disabled=!!o.value&&o.value===b);if(!b||t.value===b)t.value='';const b2=t.value;
 $('#c_two').classList.toggle('hide',!b);$('#c_twoh').classList.toggle('hide',!b);$('#c_rate2l').classList.toggle('hide',!b2);
 $('#c_rate2t').textContent=b2==='reel'?'Rate per reel':b2==='day'?'Rate per day':'Amount per job';
 document.querySelectorAll('.c_tier2').forEach(e=>e.classList.toggle('hide',b2!=='fixed'&&b2!=='day'));
 $('#c_jobWhent').textContent=b==='monthly'?'When work outside the plan is billed':'When the bill is made';jobWhenSync();
}
/* What looks wrong in a GSTIN and a PAN, in words. The last character of a GSTIN is worked out from the other 14, so one wrong character is found */
const gstCheck=g=>{const A='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';let t=0;for(let i=0;i<14;i++){const v=A.indexOf(g[i])*(i%2+1);t+=Math.floor(v/36)+v%36}return A[(36-t%36)%36]};
function idWarn(g,p){g=(g||'').trim().toUpperCase();p=(p||'').trim().toUpperCase();const w=[],pan=/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(p);
 if(p&&!pan)w.push('PAN is usually 10 characters, like ABCDE1234F.');
 if(g&&!/^[0-9]{2}[A-Z0-9]{13}$/.test(g))w.push('GSTIN is usually 15 characters, starting with the 2-digit state code.');
 else if(g){if(gstCheck(g)!==g[14])w.push('The last character of this GSTIN does not fit the others, so one character is probably wrong. Compare it with the GST certificate.');if(pan&&g.slice(2,12)!==p)w.push('The PAN inside this GSTIN doesn’t match the PAN entered.')}
 return w}
function checkIds(){$('#cwarn').textContent=idWarn($('#c_gstin').value,$('#c_pan').value).join(' ')}
/* your own details, checked before a tax bill goes out */
function ownWarn(b=B()){const w=b.gstin?idWarn(b.gstin,b.pan):['Your GSTIN is missing.'],a=(b.address||'').trim().split('\n')[0].trim();if(!a||/^address\W*$/i.test(a))w.push('Your address is not filled in.');return w}
['#c_gstin','#c_pan','#c_tan','#c_cin'].forEach(id=>$(id).addEventListener('input',e=>{const el=e.target,pos=el.selectionStart;el.value=el.value.toUpperCase();el.setSelectionRange(pos,pos);checkIds()}));
['#c_bill','#c_bill2'].forEach(id=>$(id).addEventListener('change',psync));
function pchips(){const v=($('#c_pause').value||'').split(',').filter(Boolean).sort();$('#c_pchips').innerHTML=v.length?v.map(m=>`<button type="button" data-m="${esc(m)}" aria-label="Resume ${esc(mLabel(m))}">${esc(mLabel(m))} ×</button>`).join(''):'<span class="hint">None</span>'}
$('#c_pbtn').addEventListener('click',()=>{const m=$('#c_pm').value;if(!m)return;const v=new Set(($('#c_pause').value||'').split(',').filter(Boolean));v.add(m);$('#c_pause').value=[...v].sort().join(',');pchips()});
$('#c_pchips').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;$('#c_pause').value=($('#c_pause').value||'').split(',').filter(x=>x&&x!==b.dataset.m).join(',');pchips()});
$('#cli').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}clientQ='';$('#cq').value='';drawClients();$('#cdlg').showModal()});
$('#cq').addEventListener('input',e=>{clientQ=e.target.value.trim();drawClients()});
$('#cnew').addEventListener('click',()=>openProfile(null,''));
$('#clist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.cpg)return openClientPage(b.dataset.cpg);if(b.dataset.cj)return showClientJobs(b.dataset.cj);if(b.dataset.st)return openStatement(b.dataset.st);if(b.dataset.rm)return copyReminder(b.dataset.rm);if(b.dataset.crc)return openReceipt(b.dataset.crc);if(b.dataset.cb)return openBill(b.dataset.cb);if(b.dataset.pid)openProfile(profiles.find(p=>p.id===b.dataset.pid));else if(b.dataset.new!==undefined)openProfile(null,b.dataset.new)});
$('#pdel').addEventListener('click',async()=>{
 if(!pArmed){pArmed=true;$('#pdel').textContent='Tap again to delete';setTimeout(()=>{pArmed=false;$('#pdel').textContent='Delete client'},4000);return}
 if(await commit({prof:{id:pBase.id,del:true}})){$('#pdlg').close();drawClients();toast('Client profile deleted. Their jobs are kept.')}
});
$('#pfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const mine={...(pBase||{}),id:pBase?.id||uid()};/* keep fields this screen doesn't show */
 for(const k of PF){const el=$('#c_'+k);if(el)mine[k]=el.value.trim()}
 if(B().revOn)mine.noRevs=$('#c_revs').checked?'':'1';
 if(!PWHEN[mine.invWhen]?.[1])mine.invDay='';
 if(mine.invDay)mine.invDay=String(Math.min(31,Math.max(1,Math.round(num(mine.invDay)))));
 if(mine.bill==='monthly'&&!mine.from)mine.from=today().slice(0,7);
 if(!JWHEN[mine.jobWhen]?.[1])mine.jobDay='';
 if(mine.jobDay)mine.jobDay=String(Math.min(31,Math.max(1,Math.round(num(mine.jobDay)))));
 if(!mine.bill2)mine.rate2='';if(!['fixed','day'].includes(mine.bill2))mine.incl2=mine.extra2='';
 if(!mine.name)mine.name='Unnamed client';
 const clash=profiles.find(p=>p.id!==mine.id&&(p.name||'').toLowerCase()===mine.name.toLowerCase());
 if(clash){toast('A client called '+mine.name+' already exists.');return}
 const rename=pBase&&pBase.name&&pBase.name!==mine.name?{from:pBase.name,to:mine.name}:null;
 if(pBase?.fees)mine.fees=pBase.fees;
 if(pBase?.rateHist)mine.rateHist=pBase.rateHist;
 let jobsCh=[];
 if(pBase&&mine.bill&&mine.bill!=='monthly'&&mine.rate&&(pBase.rate!==mine.rate||pBase.bill!==mine.bill||(pBase.incl||'')!==mine.incl||(pBase.extra||'')!==mine.extra)){
  const js=shoots.filter(s=>(s.client||'').trim().toLowerCase()===(pBase.name||'').toLowerCase()&&!s.custom&&!isMonthly(s)&&(!pBase.bill2||bill(s)!==pBase.bill2)); /* jobs charged the second way keep their own rate */
  const had=pBase.bill&&pBase.bill!=='monthly'&&pBase.rate;
  if(js.length||had){const a=await askScope({title:'From when does the new rate apply?',text:`${mine.name}’s default is now ${defText(mine)}${had?` (before: ${defText(pBase)})`:''}. Jobs dated before this keep the old rate. Jobs with a separate payment are never changed.`,always:true,def:today(),label:'Applies from',
    opts:[['new','Only jobs added from now on (existing jobs keep their price)'],['from','Also existing jobs from this date that aren’t billed yet'],['all','Also jobs from this date that are already billed','Bills already issued don’t change. Use Revise on the bill (or a credit note once GST registered) to correct them.']]});
   if(!a)return;const fd=a.from||today();
   if(had){const oh=cHist(pBase),hs=oh.length?oh:[{from:'',bill:pBase.bill,rate:pBase.rate||'',incl:pBase.incl||'',extra:pBase.extra||''}];mine.rateHist=JSON.stringify([...hs.filter(x=>(x.from||'')<fd),{from:fd,bill:mine.bill,rate:mine.rate,incl:mine.incl||'',extra:mine.extra||''}])}
   if(a.mode==='all')a.mode='from',a.billed=true;
   if(a.mode==='from')jobsCh=js.filter(s=>(s.date||'')>=fd&&(a.billed||!billedIn(s.id))).map(s=>({id:s.id,base:s,mine:reprice(s,mine)}))}}
 if(pBase&&mine.bill==='monthly'&&pBase.bill==='monthly'&&pBase.fee&&num(pBase.fee)!==num(mine.fee)){
  const cm=today().slice(0,7),bw='Bills already issued for those months don’t change. Use Revise on the bill (or a credit note once GST registered) to correct them.';
  const a=await askScope({title:'From which month is the new fee?',text:`Monthly fee changes from ${inr(pBase.fee)} to ${inr(mine.fee)}. Months already paid stay paid.`,opts:[['now',`From this month (${mLabel(cm)}) onwards`],['from','From a month you choose — it can be an earlier month (months before it keep the old fee)',bw],['all','Every month, including past months',bw]],kind:'month',def:cm,label:'From month'});
  if(!a)return;const fm=a.mode==='now'?cm:(a.from||cm);
  if(a.mode==='all')mine.fees='';else{const old=parseFees(pBase.fees);const hist=old.length?old:[[pBase.from||'2000-01',pBase.fee]];mine.fees=[...hist.filter(([f])=>f<fm),[fm,mine.fee]].map(x=>x.join(':')).join(';')}}
 if(await commit({prof:{id:mine.id,base:pBase,mine,rename},jobs:jobsCh})){$('#pdlg').close();if($('#cdlg').open)drawClients();toast((rename?'Client saved and their jobs renamed':'Client saved')+(jobsCh.length?` · ${jobsCh.length} job${jobsCh.length===1?'':'s'} repriced`:''))}
});

/* the job form uses the client's default payment unless "separate payment" is chosen */
function useDefault(apply=true){
 const p0=profAt(profOf($('#fclient').value),$('#fdate').value),has=!!(p0&&p0.bill),s2=has?sec2(p0):null,p=s2&&$('#fwhich').value==='2'?s2:p0;
 if(s2){$('#fwhich').options[0].textContent=defText({...p0,bill2:''});$('#fwhich').options[1].textContent=defText(s2)}
 $('#fuserow').classList.toggle('hide',!has);
 $('#fusetext').textContent=has?defText(p===s2?p:{...p,bill2:''}):'';
 const on=has&&$('#fuse').checked;$('#fwhichl').classList.toggle('hide',!s2||!on);
 ['#fbill','#frate','#fdays','#fincl','#fextra'].forEach(id=>$(id).disabled=on);
 if(on&&apply){
  $('#fbill').value=p.bill;
  $('#fincl').value=p.incl||'';$('#fextra').value=p.extra||'';const tier=!!(num(p.incl)||num(p.extra));
  if(p.bill==='fixed'){$('#famt').value=p.rate||$('#famt').value;$('#frate').value=tier?p.rate||'':''}
  else if(p.bill==='reel'||p.bill==='day')$('#frate').value=p.rate||'';
 }
 sync();
}
$('#fuse').addEventListener('change',()=>useDefault(true));$('#fwhich').addEventListener('change',()=>useDefault(true));
$('#fclient').addEventListener('change',()=>{$('#fuse').checked=true;$('#fwhich').value='1';useDefault();fcurSync()});
function fcurSync(){const k=curOf($('#fclient').value.trim());raiseSlot('#frb',$('#fclient').value);const t=$('#famtl').firstChild;if(t&&t.nodeType===3)t.nodeValue=k==='INR'?'Amount (client pays)':`Amount (client pays, ${k})`;$('#fcurh').textContent=k==='INR'?'':`Amounts for this client are in ${k} (${CURS[k][3]}). Staff fees stay in rupees.`}
$('#fclient').addEventListener('input',fcurSync);$('#fcsel').addEventListener('change',()=>setTimeout(fcurSync,0));
function fcFill(){
 const cur=$('#fclient').value.trim(),pn=profiles.map(p=>p.name).filter(Boolean).sort((a,b)=>a.localeCompare(b)),has=new Set(pn.map(n=>n.toLowerCase()));
 const past=clients().filter(n=>!has.has(n.toLowerCase())),o=n=>`<option value="${esc(n)}">${esc(n)}</option>`;
 $('#fcsel').innerHTML='<option value="">Choose a client…</option>'+(pn.length?`<optgroup label="Client profiles">${pn.map(o).join('')}</optgroup>`:'')+(past.length?`<optgroup label="Earlier clients (no profile yet)">${past.map(o).join('')}</optgroup>`:'')+'<option value="__new">+ New client…</option>';
 const all=[...pn,...past],m=all.find(n=>n.toLowerCase()===cur.toLowerCase());
 fcShow(m?m:cur?'__new':'');if(m)$('#fclient').value=m;
}
function fcShow(v){$('#fcsel').value=v;const n=v==='__new';$('#fclient').classList.toggle('hide',!n);$('#fclient').required=n}
$('#fcsel').addEventListener('change',()=>{const v=$('#fcsel').value;fcShow(v);
 if(v==='__new'){$('#fclient').value='';$('#fclient').focus()}else $('#fclient').value=v;
 $('#fclient').dispatchEvent(new Event('change'))});

