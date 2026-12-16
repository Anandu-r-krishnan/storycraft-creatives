/* ---------- client profiles ---------- */
const BILL_NAMES={fixed:'Fixed amount',reel:'Per reel',day:'Per day',monthly:'Monthly plan'};
function defText(p){
 if(!p||!p.bill)return '';
 if(p.bill2)return defText({...p,bill2:''})+' + '+defText(sec2(p));
 if(p.bill==='monthly')return `Monthly plan${p.fee?' '+p.fee+' a month':''}`;
 return BILL_NAMES[p.bill]+(p.rate?' '+p.rate:'')+((p.bill==='fixed'||p.bill==='day')&&num(p.extra)?`, ${num(p.incl)} reel${num(p.incl)===1?'':'s'} included, then ${p.extra} per extra reel`:'');
}
const PF=['cur','fxp','name','contact','phone','email','address','city','state','pin','country','billName','gstin','pan','tan','cin','udyam','terms','bill','rate','incl','extra','fee','from','to','pause','invWhen','invDay','bill2','rate2','incl2','extra2','jobWhen','jobDay','notes'];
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
 if(pl)for(const m of monthsOf(pl)){const k=mkey(pl.client,m),v=months[k];work+=feeDue(pl,m);manual+=Math.max(0,(v?.paid?num(v.got||feeDue(pl,m)):num(v?.got))-(am[k]||0))}
 const billed=invoices.filter(i=>(i.client||i.to?.name||'').toLowerCase()===lc&&!i.cancelled).reduce((a,i)=>a+num(i.total),0);
 return {jobs:js.length,reels:rs.length,done:dn,pend:rs.length-dn,work:r2(work),billed:r2(billed),rcvd:r2(mine.filter(r=>r.mode!=='Client credit').reduce((a,r)=>a+num(r.amount),0)+manual),m:clientMoney(n),cr:clientCredit(n),pl,last:js.map(s=>s.date||'').sort().pop()};
}
function drawClients(){
 const q=clientQ.toLowerCase(),seen=new Set(profiles.map(p=>(p.name||'').trim().toLowerCase()));
 const loose=[...new Set(shoots.map(s=>(s.client||'').trim()).filter(n=>n&&!seen.has(n.toLowerCase())))];
 const rows=[...profiles.slice().sort((a,b)=>(a.name||'').localeCompare(b.name||'')).map(p=>({p,n:p.name||'Unnamed client'})),...loose.sort().map(n=>({n}))]
  .filter(r=>!q||[r.n,r.p?.contact,r.p?.phone,r.p?.gstin,r.p?.pan,r.p?.city].join(' ').toLowerCase().includes(q));
 const jn=new Map();for(const x of shoots){const k=(x.client||'').trim().toLowerCase();jn.set(k,(jn.get(k)||0)+1)}
 $('#clist').innerHTML=rows.length?rows.map(({p,n})=>{const m=clientMoney(n);return `<li class="cli" data-cpg="${esc(n)}"><button type="button" class="clb" data-cpg="${esc(n)}"><b>${esc(n)}</b><span class="hint">${p?esc([p.contact,p.phone,p.gstin&&'GSTIN '+p.gstin,defText(p)&&'Default: '+defText(p)].filter(Boolean).join(' · ')||'Profile saved'):'No profile yet'} · ${nOf(jn.get(n.trim().toLowerCase())||0,'job')}</span></button><span class="cdue ${m.due>0.009?'owe':'hint'}">${raiseChip(n)} ${curOf(n)!=='INR'?`<span class="pay">${curOf(n)}</span> `:''}${m.due>0.009?dueWord(n)+' '+esc(cmoney(m.due,n)):m.r?.ready?'':m.open>0.009?'Not billed yet '+esc(cmoney(m.open,n)):'Nothing due'}</span></li>`}).join(''):`<li><span class="hint">${q?'No client found.':'No clients yet. Add one with “+ New client”.'}</span></li>`;
}
/* the exchange rate is a choice only for a client billed in another currency */
const fxpShow=()=>$('#c_fxpl').classList.toggle('hide',!$('#c_cur').value);
$('#c_cur').addEventListener('change',fxpShow);
function openProfile(p,name){
 pBase=p?JSON.parse(JSON.stringify(p)):null;pArmed=false;
 $('#pt').textContent=p?'Edit client':'New client';
 $('#c_cur').innerHTML=curOpts(p?.cur);$('#c_invWhen').innerHTML=`<option value="">As in Settings (${esc(PWHEN[B().planBill]?.[0]||PWHEN.none[0])})</option>`+Object.entries(PWHEN).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
 $('#c_jobWhen').innerHTML=`<option value="">As in Settings (${esc((JWHEN[B().jobBill]||JWHEN.none)[0])})</option>`+Object.entries(JWHEN).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
 $('#c_bill2').innerHTML='<option value="">None</option><option value="reel">Per reel / item</option><option value="day">Per day</option><option value="fixed">Fixed amount</option>';
 for(const k of PF){const el=$('#c_'+k);if(el)el.value=p?.[k]??''}
 fxpShow();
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
$('#clist').addEventListener('click',e=>{const b=e.target.closest('[data-cpg]');if(b)openClientPage(b.dataset.cpg)});
$('#pdel').addEventListener('click',async()=>{
 if(!pArmed){pArmed=true;$('#pdel').textContent='Tap again to delete';setTimeout(()=>{pArmed=false;$('#pdel').textContent='Delete client'},4000);return}
 const n=pBase.name;if(await commit({prof:{id:pBase.id,del:true}})){$('#pdlg').close();if(!clients().some(c=>sameName(c,n))){trail=trail.filter(t=>!sameName(t.c,n));if(view==='client'){navFresh();$('#cli').click()}}toast('Client profile deleted. Their jobs are kept.')}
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
 if(await commit({prof:{id:mine.id,base:pBase,mine,rename},jobs:jobsCh})){$('#pdlg').close();if(rename){for(const t of trail)if(sameName(t.c,rename.from))t.c=rename.to;if(sameName(cpName,rename.from)){cpName=rename.to;drawClientPage()}drawBack();ntRename(rename.from,rename.to)}toast((rename?'Client saved and their jobs renamed':'Client saved')+(jobsCh.length?` · ${jobsCh.length} job${jobsCh.length===1?'':'s'} repriced`:''),view==='client'?null:['Open client',()=>openClientPage(mine.name)])}
});

/* the job form uses the client's default payment unless "separate payment" is chosen */
function useDefault(apply=true){
 const p0=profAt(profOf($('#fclient').value),$('#fdate').value),has=!!(p0&&p0.bill),s2=has?sec2(p0):null,p=s2&&$('#fwhich').value==='2'?s2:p0;
 if(s2){$('#fwhich').options[0].textContent=defText({...p0,bill2:''});$('#fwhich').options[1].textContent=defText(s2)}
 $('#fuserow').classList.toggle('hide',!has);
 $('#fusetext').textContent=has?defText(p===s2?p:{...p,bill2:''}):'';
 const on=has&&$('#fuse').checked;$('#fwhichl').classList.toggle('hide',!s2||!on);
 ['#fbill','#frate','#fincl','#fextra'].forEach(id=>$(id).disabled=on);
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
/* ---------- the client of a job: type a name, choose from the names like it, or make a new client ----------
   #fcsel is what is typed, #fclient is the client the form works with. A new name that is like one in the app has to be chosen as new, so no client exists twice with two spellings */
let fcList=[],fcAt=-1,fcOk='';
/* how many letters differ between two words. A swap of two letters next to each other counts as one */
function typoDist(a,b){const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
 return d[a.length][b.length]}
/* the names that are like a text, the most alike first: the start of the name, the start of a word in it, inside it, the same words, small typing mistakes */
function nameLike(t,names){const fl=x=>x.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),q=fl(t);if(!q)return [];
 const typo=(a,b)=>a.length>2&&Math.min(typoDist(a,b),b.length>a.length?typoDist(a,b.slice(0,a.length)):99)<=(a.length<6?1:2),qw=q.split(' ');
 const score=n=>{const x=fl(n),w=x.split(' ');if(x===q)return 0;if(x.startsWith(q))return 1;if((' '+x).includes(' '+q))return 2;if(q.length>1&&x.includes(q)||q.length>2&&x.replace(/ /g,'').includes(q.replace(/ /g,'')))return 3;
  const hit=qw.filter(a=>w.some(b=>a.length>2&&b.startsWith(a)||typo(a,b))).length;if(hit)return 5-hit/qw.length;return typo(q.replace(/ /g,''),x.replace(/ /g,''))?5:9};
 return names.map(n=>[score(n),n]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])).map(x=>x[1])}
/* every client once; the spelling in the profile counts */
function fcNames(){const m=new Map();for(const n of [...profiles.map(p=>(p.name||'').trim()),...clients()])if(n&&!m.has(n.toLowerCase()))m.set(n.toLowerCase(),n);return [...m.values()].sort((a,b)=>a.localeCompare(b))}
const fcSame=t=>fcNames().find(n=>sameName(n,t));
/* the form follows the client, and only when it is another one, because that fills in the client's usual payment */
function fcUse(v){const was=$('#fclient').value;$('#fclient').value=v;if(was!==v)$('#fclient').dispatchEvent(new Event('change'))}
function fcCheck(){const t=$('#fcsel').value.trim(),like=t&&!fcSame(t)&&!sameName(t,fcOk)?nameLike(t,fcNames()):[];$('#fcsel').setCustomValidity(like.length?`“${t}” is like ${like.slice(0,2).map(n=>`“${n}”`).join(' and ')}. Choose the client from the list, or choose “New client”`:'')}
function fcDraw(all){const t=$('#fcsel').value.trim(),names=fcNames(),like=t&&!all?nameLike(t,names).slice(0,8):names;
 fcList=like.map(n=>({n}));if(t&&!fcSame(t))fcList.push({n:t,add:true});fcAt=t&&fcList.length?0:-1;
 $('#fclist').innerHTML=(t&&!like.length?'<li class="hint" role="presentation">No client has a name like this.</li>':'')+fcList.map((x,i)=>`<li role="option" id="fco${i}" data-i="${i}">${x.add?`<span>+ New client <b>“${esc(x.n)}”</b></span>`:`<span>${esc(x.n)}</span>${profOf(x.n)?'':'<small class="hint">no profile yet</small>'}`}</li>`).join('');
 const on=fcList.length>0;$('#fclist').hidden=!on;$('#fcsel').setAttribute('aria-expanded',on);fcMark()}
function fcMark(){for(const e of document.querySelectorAll('#fclist [data-i]')){const on=+e.dataset.i===fcAt;e.setAttribute('aria-selected',on);if(on)e.scrollIntoView({block:'nearest'})}fcAt<0?$('#fcsel').removeAttribute('aria-activedescendant'):$('#fcsel').setAttribute('aria-activedescendant','fco'+fcAt)}
function fcHide(){$('#fclist').hidden=true;$('#fcsel').setAttribute('aria-expanded',false);$('#fcsel').removeAttribute('aria-activedescendant')}
function fcPick(x){if(x.add)fcOk=x.n;$('#fcsel').value=x.n;fcUse(x.n);fcCheck();fcHide()}
/* the box shows the client that the form was opened with */
function fcFill(){const v=$('#fclient').value.trim(),n=fcSame(v)||v;fcOk=n;$('#fclient').value=$('#fcsel').value=n;fcCheck();fcHide()}
$('#fcsel').addEventListener('input',()=>{const t=$('#fcsel').value.trim();fcUse(fcSame(t)||t);fcCheck();fcDraw()});
$('#fcsel').addEventListener('change',()=>{const t=$('#fcsel').value.trim(),n=fcSame(t)||t;$('#fcsel').value=n;fcUse(n);fcCheck();if(document.activeElement!==$('#fcsel'))fcHide()});
$('#fcsel').addEventListener('click',()=>{if($('#fclist').hidden)fcDraw(!!fcSame($('#fcsel').value))});
$('#fcsel').addEventListener('blur',fcHide);
$('#fcsel').addEventListener('keydown',e=>{const open=!$('#fclist').hidden;if(e.isComposing)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open)return fcDraw(!!fcSame($('#fcsel').value));const n=fcList.length;fcAt=e.key==='ArrowDown'?(fcAt+1)%n:(fcAt<1?n:fcAt)-1;fcMark()}
 else if(e.key==='Enter'&&open){e.preventDefault();if(fcList[fcAt])fcPick(fcList[fcAt])}
 else if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();fcHide()}});
/* on press, before the box loses the focus and the list closes */
$('#fclist').addEventListener('pointerdown',e=>e.preventDefault());$('#fclist').addEventListener('mousedown',e=>e.preventDefault());
$('#fclist').addEventListener('click',e=>{const l=e.target.closest('[data-i]');if(l)fcPick(fcList[+l.dataset.i])});

