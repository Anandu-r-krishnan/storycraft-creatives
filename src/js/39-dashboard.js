/* ---------- dashboard: money in and out by month ---------- */
const COSTCATS=['Rent','Equipment','Software and subscriptions','Travel','Marketing','Internet and phone','Repairs','Fuel','Other'];
const mOf=d=>(d||'').slice(0,7);
function ledger(cash){ /* cash: everything by the date it was paid, whatever the Settings say about plan months */
 const inc=[],out=[],add=(a,m,cat,label,amt,date,src,mode,id,more)=>{amt=r2(num(amt));if(m&&Math.abs(amt)>0.009)a.push({m,cat,label,amt,date:date||m+'-01',src,mode,id,...more})};
 const rcJob={},rcMon={};
 const byPlan=!cash&&B().planIncome!=='received';
 for(const r of receipts)for(const a of r.allocs||[]){
  if(a.k==='m')rcMon[a.id]=(rcMon[a.id]||0)+num(a.amt);else if(a.j)rcJob[a.j]=(rcJob[a.j]||0)+num(a.amt);
  if(r.mode==='Client credit'||r.mode==='Credit note')continue;
  const pm=a.k==='m'&&byPlan?a.id.split('|')[1]:mOf(r.date);
  const fx=r.cur&&r.cur!=='INR';add(inc,pm,a.k==='exp'?'Reimbursements':a.k==='gst'?'GST collected':'Services',`${r.no} · ${r.client} · ${a.label||'Advance'}${fx?` (${r.cur} ${fmtIn(a.amt,r.cur)} at ${num(r.fx)||fxLast(r.cur)})`:''}`,toInr(a.amt,r.cur,r.fx),pm===mOf(r.date)?r.date:pm+'-01',undefined,r.mode,r.id,{head:`${r.no} · ${r.client}`,fx:fx?[r.cur,num(a.amt),num(r.fx)||fxLast(r.cur)]:null});
 }
 for(const s of shoots){
  const extra=num(s.got)-(rcJob[s.id]||0);
  if(extra>0.009){const d=s.paidOn||s.date;add(inc,mOf(d),'Services',`${s.client}${s.project?' – '+s.project:''} (marked paid)`,cInr(extra,s.client),d,'man')}
  for(const e of s.expenses||[])add(out,mOf(e.date||s.date),'Job expenses',`${e.type}${e.desc?' – '+e.desc:''} · ${s.client}`,cInr(e.amount,s.client),e.date||s.date);
  for(const k of ['shoot','edit']){
   const who=k==='shoot'?shotOf(s):editOf(s),isStaff=k==='shoot'?staffShot(s)&&!isEdit(s):staffEdit(s);
   if(isStaff&&s[k+'Paid']&&!s[k+'Voucher']&&!num(s[k+'PaidAmt'])&&basis(s,k)!=='salary'){const d=s[k+'PaidOn']||s.date;add(out,mOf(d),'Staff pay',`${who} · ${k==='shoot'?'shoot':'editing'} fee · ${s.client}`,s[k+'Fee'],d,'fee')}
  }
 }
 for(const[k,v]of Object.entries(months)){
  if(!v)continue;
  if(k.startsWith('staff:')){if(v.paid&&!v.voucher){const[n,m]=k.slice(6).split('|');add(out,mOf(v.paidOn||m),'Staff pay',`Salary ${mLabel(m)} · ${salOf(n)?.name||n}`,v.got||salAt(n,m),v.paidOn,'fee')}continue}
  const extra=num(v.got||(v.paid?0:0))-(rcMon[k]||0);
  if(extra>0.009){const[c,m]=k.split('|'),pl=planOf(c);add(inc,byPlan?m:mOf(v.paidOn||m+'-01'),'Services',`Monthly plan ${mLabel(m)} · ${pl?.client||c}`,cInr(extra,pl?.client||c),v.paidOn,'man')}
 }
 for(const v of staffPays)add(out,mOf(v.date),'Staff pay',`${v.no} · ${v.name}`,v.amount,v.date,undefined,v.mode,v.id);
 for(const c of costs)add(out,mOf(c.date),'Business expenses',`${c.cat}${c.desc?' – '+c.desc:''}${(c.docs||[]).length?' · 📎'+c.docs.length:''}`,c.amount,c.date,undefined,c.mode,c.id);
 /* trail: where the work of each month went, on the same basis as “Work done” (services before GST): ub not billed yet, np paid without a bill, on {bill id: {i: the bill, amt}}.
    It stays under the month of the work, so a bill made later lowers the unbilled amount of that month */
 const work={},trail={},put=(m,amt,b,paid)=>{work[m]=(work[m]||0)+amt;const t=trail[m]||={ub:0,np:0,on:{}};if(b)(t.on[b.id]||={i:b,amt:0}).amt+=amt;else t[paid?'np':'ub']+=amt};
 for(const s of shoots)if(!isMonthly(s)&&num(s.amount))put(mOf(s.date),cInr(r2(num(s.amount)-jobDisc(s)),s.client),billedIn(s.id,'services'),payOf(s)==='Paid');
 for(const p of allPlans())for(const m of monthsOf(p)){const k=mkey(p.client,m);put(m,cInr(feeDue(p,m),p.client),monthBilled(k),months[k]?.paid)}
 const billed={};for(const i of invoices){if(i.cancelled)continue;billed[mOf(i.date)]=(billed[mOf(i.date)]||0)+(i.kind==='cn'?-1:1)*toInr(i.total,i.cur,i.fx)}
 return {inc,out,work,billed,trail};
}
/* the “Unbilled” cell of a month: what is not billed yet, under it the other months whose bills have work of this month, and all of it with the bill numbers as a hover note */
function unbCell(m,t){
 if(!t)return '<td class="n">—</td>';
 const ub=r2(t.ub),np=r2(t.np),on=Object.values(t.on).filter(x=>x.amt>0.009).sort((a,b)=>(a.i.date+a.i.no).localeCompare(b.i.date+b.i.no)),by=new Map();
 for(const x of on){const k=mOf(x.i.date),g=by.get(k)||{amt:0,nos:[]};g.amt=r2(g.amt+x.amt);g.nos.push(x.i.no);by.set(k,g)}
 const sh=k=>pd(k+'-01').toLocaleDateString(undefined,k.slice(0,4)===m.slice(0,4)?{month:'short'}:{month:'short',year:'numeric'}),other=[...by].filter(([k])=>k!==m);
 const tip=[`Work of ${mLabel(m)}, before GST`,...[...by].map(([k,g])=>`Billed in ${mLabel(k)}: ₹${inr(g.amt)} (${g.nos.join(', ')})`),np>0.009&&`Paid without a bill: ₹${inr(np)}`,ub>0.009?`Not billed yet: ₹${inr(ub)}`:'Nothing left to bill'].filter(Boolean).join('\n');
 return `<td class="n ubc" title="${esc(tip)}">${ub>0.009?esc(inr(ub)):'—'}${other.map(([k,g])=>`<small>${esc(inr(g.amt))} billed in ${esc(sh(k))}</small>`).join('')}</td>`}
function lastMonths(end,n){const out=[];let[y,m]=end.split('-').map(Number);for(let i=0;i<n;i++){out.unshift(y+'-'+pad(m));if(--m<1){m=12;y--}}return out}
const sumBy=(l,m,cat)=>r2(l.filter(x=>x.m===m&&(!cat||x.cat===cat)).reduce((a,x)=>a+x.amt,0));
/* one row for each receipt, however many items or months it paid for */
function perReceipt(l){const by=new Map(),out=[];
 for(const x of l){const g=x.id&&by.get(x.id);if(g){g.parts.push(x);g.amt=r2(g.amt+x.amt)}else{const n={...x,parts:[x]};if(x.id)by.set(x.id,n);out.push(n)}}
 return out.map(x=>{if(x.parts.length<2)return x;const c={};for(const p of x.parts)c[p.cat]=r2((c[p.cat]||0)+p.amt);const k=Object.entries(c),f=x.fx;
  return {...x,label:x.head+(f?` (${f[0]} ${fmtIn(r2(x.parts.reduce((a,p)=>a+(p.fx?.[1]||0),0)),f[0])} at ${f[2]})`:''),cat:(k.length>1?k.map(([n,v])=>`${n} ${inr(v)}`).join(' + '):k[0][0])+` · ${x.parts.length} lines`}})}
let dsel=null;
function drawDash(){
 if(!$('#vdash')||$('#vdash').hidden)return;drawDashLeads();
 drawDueCard();
 const L=ledger(),cur=today().slice(0,7);if(!dsel)dsel=cur;$('#dmon').value=dsel;
 const ms=lastMonths(dsel>cur?dsel:cur,12);
 const rows=ms.map(m=>{const i=sumBy(L.inc,m),o=sumBy(L.out,m);return {m,work:r2(L.work[m]||0),ub:r2(L.trail[m]?.ub||0),billed:r2(L.billed[m]||0),i,svc:sumBy(L.inc,m,'Services'),rb:sumBy(L.inc,m,'Reimbursements'),st:sumBy(L.out,m,'Staff pay'),je:sumBy(L.out,m,'Job expenses'),be:sumBy(L.out,m,'Business expenses'),o,net:r2(i-o)}});
 const sel=rows.find(r=>r.m===dsel)||{m:dsel,work:r2(L.work[dsel]||0),billed:r2(L.billed[dsel]||0),i:sumBy(L.inc,dsel),o:sumBy(L.out,dsel),st:sumBy(L.out,dsel,'Staff pay'),je:sumBy(L.out,dsel,'Job expenses'),be:sumBy(L.out,dsel,'Business expenses'),svc:sumBy(L.inc,dsel,'Services'),rb:sumBy(L.inc,dsel,'Reimbursements')};sel.net=r2(sel.i-sel.o);
 const prevM=lastMonths(dsel,2)[0],prev={i:sumBy(L.inc,prevM),o:sumBy(L.out,prevM)};prev.net=r2(prev.i-prev.o);
 const ow=owedAll(),out=ow.all;
 const sinr=v=>(v<0?'−':'')+inr(Math.abs(v)),R=v=>(v<0?'−':'')+'₹'+inr(Math.abs(v)),chg=(a,b)=>{if(!b)return '';const p=Math.round((a-b)/Math.abs(b)*100);return `${p>=0?'▲':'▼'} ${Math.abs(p)}% vs ${pd(prevM+'-01').toLocaleDateString(undefined,{month:'short'})}`};
 const K4=[['Income received',R(sel.i),chg(sel.i,prev.i)||['Services','GST collected','Reimbursements'].map(k=>[k,sumBy(L.inc,dsel,k)]).filter(x=>x[1]).map(([k,v])=>`${k} ${R(v)}`).join(' · ')],['Expenses',R(sel.o),chg(sel.o,prev.o)||`Staff ${R(sel.st)} · Other ${R(r2(sel.je+sel.be))}`],['Cash left',R(sel.net),'income received less expenses paid',sel.net<0?'neg':'pos'],['Outstanding from clients',R(out),'all unpaid jobs and plan months',out>0?'hot':'']];
 $('#dkpi').innerHTML=ordOn('dashTiles').map(k=>K4[['inc','exp','left','out'].indexOf(k)]).map(([l,v,s,c])=>{const o=l.startsWith('Outstanding');return `<${o?'button type="button" data-go="owed"':'div'} class="${c||''}${o?' tile':''}"><span>${l}</span><b style="--n:${String(v).length}">${esc(v)}</b><small>${esc(o?ow.words+' · see by client':s)}</small></${o?'button':'div'}>`}).join('');
 const mx=Math.max(1,...rows.map(r=>Math.max(r.i,r.o)));
 $('#dchart').innerHTML=rows.map(r=>`<button type="button" class="col${r.m===dsel?' on':''}" data-m="${r.m}" title="${esc(mLabel(r.m))}: income ${esc(R(r.i))}, expenses ${esc(R(r.o))}"><span class="bars"><i class="bi" style="height:${r.i/mx*100}%"></i><i class="bo" style="height:${r.o/mx*100}%"></i></span><span class="ml">${esc(pd(r.m+'-01').toLocaleDateString(undefined,{month:'short'}))}</span></button>`).join('');
 const T2=k=>r2(rows.reduce((a,r)=>a+r[k],0));
 $('#dtable').innerHTML=`<table class="stack"><thead><tr><th>Month</th><th class="n">Work done</th><th class="n" title="Work of the month that is not on a bill yet, before GST and without expenses. It goes down when the bill is made, also in a later month">Unbilled</th><th class="n">Billed</th><th class="n">Received</th><th class="n">Staff pay</th><th class="n">Job expenses</th><th class="n">Business exp.</th><th class="n">Cash left</th></tr></thead><tbody>${rows.slice().reverse().map(r=>`<tr class="${r.m===dsel?'on':''}" data-m="${r.m}"><td>${esc(pd(r.m+'-01').toLocaleDateString(undefined,{month:'short',year:'numeric'}))}</td>${['work','ub','billed','i','st','je','be'].map(k=>k==='ub'?unbCell(r.m,L.trail[r.m]):`<td class="n">${r[k]?esc(inr(r[k])):'—'}</td>`).join('')}<td class="n ${r.net<0?'owe':'pos'}">${r.i||r.o?esc(sinr(r.net)):'—'}</td></tr>`).join('')}</tbody><tfoot><tr><td>12 months</td>${['work','ub','billed','i','st','je','be'].map(k=>`<td class="n">${esc(inr(T2(k)))}</td>`).join('')}<td class="n ${T2('net')<0?'owe':'pos'}">${esc(sinr(T2('net')))}</td></tr></tfoot></table>`;
 const li=(l,del)=>l.length?`<ul class="led">${l.sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<li><span><b>${strike(x.label)}</b><small>${esc(fmt(x.date))} · ${esc(x.cat)}</small></span><span class="amt">${esc(inr(x.amt))}${del&&x.cat==='Business expenses'?`<button type="button" class="sm ghost" data-cv="${esc(x.id)}">Voucher</button><button type="button" class="sm ghost" data-ce="${esc(x.id)}">Edit</button><button type="button" class="sm ghost" data-cd="${esc(x.id)}">${cArmed===x.id?'Tap again':'Remove'}</button>`:''}</span></li>`).join('')}</ul>`:'<p class="hint">Nothing recorded this month.</p>';
 const ci=L.out.filter(x=>x.m===dsel);
 $('#dml').textContent=mLabel(dsel);$('#dml2').textContent=mLabel(dsel);
 $('#dinc').innerHTML=li(perReceipt(L.inc.filter(x=>x.m===dsel)));
 {const g={};for(const x of ci)g[x.cat]=r2((g[x.cat]||0)+x.amt);const bc={};for(const c of costs)if(mOf(c.date)===dsel)bc[c.cat]=r2((bc[c.cat]||0)+num(c.amount));
  const owe=pbOpen().filter(x=>mOf(x.due)===dsel),ow=r2(owe.reduce((a,x)=>a+pbLeft(x),0));
  const sum=Object.keys(g).length?`<div class="xsum">${Object.entries(g).map(([k,v])=>`<span><b>₹${esc(inr(v))}</b> ${esc(k)}</span>`).join('')}</div>${Object.keys(bc).length?`<p class="hint">Business expenses by category: ${Object.entries(bc).sort((a,b)=>b[1]-a[1]).map(([k,v])=>esc(k)+' ₹'+esc(inr(v))).join(' · ')}</p>`:''}`:'';
  $('#dout').innerHTML=sum+li(ci,true)+(owe.length?`<p class="hint">Still to pay this month (Bills to pay): ₹${esc(inr(ow))} on ${owe.length} bill${owe.length===1?'':'s'}.</p>`:'')}
}
let cArmed=null,xEdit=null;
$('#dkpi').addEventListener('click',e=>{if(!e.target.closest('[data-go]'))return;owedOpen=true;setFilter('unpaid');$('#q').value='';resetJF();showView('jobs');render();$('#owed').scrollIntoView({block:'start'})});
$('#dmon').addEventListener('change',()=>{dsel=$('#dmon').value||today().slice(0,7);drawDash()});
$('#dchart').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){dsel=b.dataset.m;drawDash()}});
$('#dtable').addEventListener('click',e=>{const b=e.target.closest('tr[data-m]');if(b){dsel=b.dataset.m;drawDash()}});
$('#dprev').addEventListener('click',()=>{dsel=lastMonths(dsel,2)[0];drawDash()});
$('#dnext').addEventListener('click',()=>{let[y,m]=dsel.split('-').map(Number);if(++m>12){m=1;y++}dsel=y+'-'+pad(m);drawDash()});
function editCost(c){if(!c)return;xEdit=c;$('#xcat').innerHTML=optList('costCats');$('#xdate').value=c.date;$('#xcat').value=c.cat;$('#xdesc').value=c.desc||'';$('#xamt').value=c.amount;$('#xmode').value=c.mode||$('#xmode').value;$('#xdocs').dataset.docs=JSON.stringify(c.docs||[]);docChips($('#xdocs'));$('#xdlg h3').textContent='Edit business expense';xWhen(false);$('#xdlg').showModal()}
$('#dout').addEventListener('click',async e=>{const cv=e.target.closest('[data-cv]');if(cv){try{await costVoucher(costs.find(x=>x.id===cv.dataset.cv))}catch(err){toast('Could not make the PDF: '+err.message)}return}const eb=e.target.closest('[data-ce]');if(eb)return editCost(costs.find(x=>x.id===eb.dataset.ce));
 const b=e.target.closest('[data-cd]');if(!b)return;const id=b.dataset.cd;
 if(cArmed!==id){cArmed=id;drawDash();setTimeout(()=>{if(cArmed===id){cArmed=null;drawDash()}},4000);return}
 cArmed=null;const c=costs.find(x=>x.id===id),pbl=c?.payable&&payables.find(x=>x.id===c.payable),reopen=pbl?.paid&&r2(pbPaid(pbl)-num(c.amount))<num(pbl.amount)-0.009;
  if(await commit({cost:{del:id},...(reopen?{pb:{patch:{id:pbl.id,paid:null}}}:{})}))toast(reopen?'Expense removed; the bill is open again in Bills to pay':'Expense removed')});
$('#dadd').addEventListener('click',()=>{
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 $('#xcat').innerHTML=optList('costCats');
 const d=dsel===today().slice(0,7)?today():dsel+'-01';$('#xdate').value=d;$('#xamt').value='';$('#xdesc').value='';xEdit=null;$('#xdocs').dataset.docs='[]';docChips($('#xdocs'));$('#xdlg h3').textContent='Business expense';xWhen(true);$('#xdlg').showModal();
});
/* "Pay later" turns a business expense into a bill to pay */
function xWhen(show){const l=$('#xwhen').value==='later';$('#xwhenl').classList.toggle('hide',!show);if(!show){$('#xwhen').value='now'}const later=show&&l;
 $('#xlater').classList.toggle('hide',!later);$('#xmodel').classList.toggle('hide',later);$('#xdatel').textContent=later?'Bill date':'Date';$('#xdue').required=later;$('#xsave').textContent=payingPb?'Save payment':later?'Add to Bills to pay':'Save expense';
 if(later){$('#pbvl').innerHTML=[...new Set(payables.map(p=>p.vendor).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join('');if(!$('#xdue').value)$('#xdue').value=addDays($('#xdate').value||today(),7)}}
$('#xwhen').addEventListener('change',()=>xWhen(true));
$('#dpb').addEventListener('click',()=>$('#pbl').click());
$('#dcal').addEventListener('click',()=>$('#calb').click());
$('#xfrm').addEventListener('submit',async e=>{e.preventDefault();
 const amount=num($('#xamt').value);if(!(amount>0)){toast('Enter the amount');return}
 if(!xEdit&&!payingPb&&$('#xwhen').value==='later'&&!$('#xwhenl').classList.contains('hide')){
  const x={id:uid(),vendor:$('#xvend').value.trim()||$('#xdesc').value.trim()||$('#xcat').value,cat:$('#xcat').value,desc:$('#xdesc').value.trim(),amount:String(amount),date:$('#xdate').value||today(),due:$('#xdue').value||addDays(today(),7),repeat:'',no:'',docs:JSON.parse($('#xdocs').dataset.docs||'[]'),by:me,created:Date.now()};
  if(await commit({pb:{add:x}})){$('#xdlg').close();$('#xwhen').value='now';$('#xvend').value='';$('#xdue').value='';render();toast(`Added to Bills to pay, due ${fmt(x.due)}. It becomes a business expense when you pay it.`)}
  return}
 const c={id:uid(),date:$('#xdate').value||today(),cat:$('#xcat').value,desc:$('#xdesc').value.trim(),amount:String(amount),mode:$('#xmode').value,docs:JSON.parse($('#xdocs').dataset.docs||'[]'),by:me,created:xEdit?.created||Date.now(),...(xEdit?.vno?{vno:xEdit.vno}:{}),...(xEdit?{edited:Date.now(),editedBy:me}:{})};
 const ch={cost:{add:c,del:xEdit?.id}};const pp=payingPb;let left=0;
 if(!pp&&xEdit?.payable){c.payable=xEdit.payable;const b=payables.find(x=>x.id===c.payable);if(b){const all=r2(pbPaid(b)-num(xEdit.amount)+amount);ch.pb=[{patch:{id:b.id,paid:all>=num(b.amount)-0.009?{date:c.date,costId:c.id,mode:c.mode,amount:String(all)}:null}}]}}
 if(pp){c.payable=pp.id;const all=r2(pbPaid(pp)+amount);left=Math.max(0,r2(num(pp.amount)-all));
  if(!left)ch.pb=[{patch:{id:pp.id,paid:{date:c.date,costId:c.id,mode:c.mode,amount:String(all)}}}];
  if(!left&&pp.repeat&&!payables.some(x=>x.prev===pp.id||(x.id!==pp.id&&x.vendor===pp.vendor&&x.repeat===pp.repeat&&x.due===addMonths(pp.due,+pp.repeat)))){const nx={...pp,id:uid(),date:addMonths(pp.date||pp.due,+pp.repeat),due:addMonths(pp.due,+pp.repeat),docs:[],no:'',created:Date.now(),prev:pp.id,paid:undefined};delete nx.paid;ch.pb.push({add:nx})}}
 if(await commit(ch)){$('#xdlg').close();dsel=mOf(c.date);drawDash();if(pp&&$('#pbdlg').open)drawPb();toast(pp?left?`Part payment to ${pp.vendor} saved; ₹${inr(left)} still to pay`:`Paid ${pp.vendor}; added to business expenses${pp.repeat?' and the next one is scheduled':''}`:xEdit?'Business expense updated':'Business expense added');xEdit=null}
});

const PAGES={notion:['Story Notes','Notes, plans and lists for you and your team'],remind:['Reminders','Only what is due today or overdue'],due:['Due soon','What is late, what is due today and what comes next'],cal:['Calendar','Shoots, deliveries, bills and follow-ups, day by day'],book:['Cash & bank','Every rupee in and out, with a running balance'],search:['Search everything','Find any client, job, bill, receipt or lead'],collect:['Collect payments','Who owes you money, with one-click reminders'],profit:['Profit','What each client and job earns you after staff and expenses'],taxsum:['Tax summary','GST by month, a rough income tax estimate and your TDS credit'],iex:['Import & export','Excel sheets for each part of your records, or everything at once'],dash:['Dashboard','What needs you now, and the money of each month'],jobs:['Jobs','Shoots, editing, deliveries and payments'],team:['Team & pay','Staff work, salaries and staff payments'],clients:['Clients','Client profiles, compliance details and default payments'],client:['Client',''],bills:['Bills','Invoices, tax invoices and reimbursement bills'],pays:['Amount received','Amounts received from clients, with receipts'],paid:['Amount paid','Staff payments, job expenses and business bills you have paid'],payables:['Bills to pay','Rent, equipment, software and other bills you owe'],quotes:['Quotations','Quotes that turn into jobs and bills'],rep:['Client reports','Work summaries to send to clients'],leads:['Leads (CRM)','Enquiries, follow-ups, contact history and where your work comes from'],set:['Settings','Your business, bills and messages, how the app looks and works, and your data']};
const PD={notion:'#ntdlg',due:'#dudlg',cal:'#caldlg',leads:'#leadsdlg',payables:'#pbdlg',quotes:'#qdlg',clients:'#cdlg',client:'#cpdlg',bills:'#ldlg',pays:'#pldlg',paid:'#pidlg',iex:'#iedlg',search:'#srdlg',collect:'#colldlg',profit:'#pfdlg',book:'#cbdlg',remind:'#rmdlg',taxsum:'#txdlg',rep:'#rdlg',set:'#sdlg'};
const GRP=[
 {k:'work',tabs:[['jobs','Jobs','[data-view="jobs"]'],['due','Due soon','#dub'],['cal','Calendar','#calb'],['clients','Clients','#cli'],['leads','Leads','#crm'],['quotes','Quotations','#quo']]},
 {k:'money',tabs:[['bills','Bills','#bills','Money in'],['collect','Collect payments','#cpb'],['pays','Received','#pays'],['payables','Bills to pay','#pbl','Money out'],['paid','Paid','#paid'],['book','Cash & bank','#cbb','Both']]},
 {k:'insights',tabs:[['profit','Profit','#pfb'],['taxsum','Tax summary','#txb'],['rep','Client reports','#rep']]}];
const lastTab={};
/* a page that was taken out of the menu still opens from a button elsewhere; its tab shows while it is open */
const menuHas=k=>ordOn('menuPages').includes(k);
const goTab=sel=>document.querySelector('.navhid '+sel)?.click();
const TTABS=[['staff','Staff and calendar'],['pay','Pay and salaries']];let teamTab='staff';
function drawTabs(v){if(v==='client')v='clients';const g=GRP.find(x=>x.tabs.some(t=>t[0]===v));if(g)lastTab[g.k]=v;
 document.querySelectorAll('.nav [data-grp]').forEach(b=>b.setAttribute('aria-current',g&&b.dataset.grp===g.k?'page':'false'));
 const e=$('#vtabs'),tt=v==='team';e.hidden=!g&&!tt;let lab='',was='';e.innerHTML=g?g.tabs.map(t=>[t[0],t[1],lab=t[3]||lab]).filter(t=>t[0]===v||menuHas(t[0])).map(t=>{const h=t[2]!==was?`<span class="tgl" role="presentation">${esc(t[2])}</span>`:'';was=t[2];return `${h}<button type="button" role="tab" data-tab="${t[0]}" aria-selected="${t[0]===v}">${esc(t[1])}</button>`}).join(''):tt?TTABS.map(([k,l])=>`<button type="button" role="tab" data-tt="${k}" aria-selected="${k===teamTab}">${l}</button>`).join(''):'';$('#vteam').dataset.t=teamTab}
$('#vtabs').addEventListener('click',e=>{const tb=e.target.closest('[data-tt]');if(tb){teamTab=tb.dataset.tt;drawTabs('team');return}const b=e.target.closest('[data-tab]');if(!b||b.dataset.tab===view)return;navFresh();const t=GRP.flatMap(g=>g.tabs).find(x=>x[0]===b.dataset.tab);goTab(t[2])});
document.querySelectorAll('.nav [data-grp]').forEach(b=>b.addEventListener('click',()=>{const g=GRP.find(x=>x.k===b.dataset.grp),l=g.tabs.filter(x=>menuHas(x[0])),t=l.find(x=>x[0]===lastTab[g.k])||l[0]||g.tabs[0];goTab(t[2])}));
/* “Back”: a page that was opened from inside another page leads back to it, to the same client and the same place on the page.
   A click in the sidebar or on a tab starts afresh */
let trail=[],navNew=false,navBack=false;
const navFresh=()=>{navNew=true;setTimeout(()=>navNew=false)};
document.querySelector('.nav').addEventListener('click',e=>{if(!e.target.closest('.navhid'))navFresh()},true);
function stepAway(){if(navBack)return;if(navNew)trail=[];else trail.push({v:view,c:view==='client'?cpName:'',y:window.scrollY});if(trail.length>30)trail.shift()}
function drawBack(){const p=trail[trail.length-1],b=$('#vback');b.hidden=!p;if(p)b.lastElementChild.textContent=p.c||PAGES[p.v][0]}
function goBack(){const p=trail.pop();if(!p)return;navBack=true;try{if(p.c)cpName=p.c;if(PD[p.v])$(PD[p.v]).showModal();else showView(p.v);render();window.scrollTo(0,p.y)}finally{navBack=false}}
$('#vback').addEventListener('click',goBack);
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='['&&trail.length&&!document.querySelector('dialog:modal')){e.preventDefault();goBack()}});
function showView(v){
 if(v!==view)stepAway();else if(navNew)trail=[];
 view=v;drawTabs(v);drawBack();
 $('#vdash').hidden=v!=='dash';$('#vjobs').hidden=v!=='jobs';$('#vteam').hidden=v!=='team';
 for(const[k,s]of Object.entries(PD)){const d=$(s);if(k!==v&&d.open)HTMLDialogElement.prototype.close.call(d)}
 document.querySelectorAll('.nav [data-view],.nav [data-pg]').forEach(b=>b.setAttribute('aria-current',(b.dataset.view||b.dataset.pg)===v?'page':'false'));
 $('#vtitle').textContent=PAGES[v][0];$('#vsub').textContent=PAGES[v][1];
 $('#tpay').classList.toggle('hide',v!=='team');$('#add').classList.toggle('hide',v!=='jobs'&&v!=='dash');
 if(v==='dash')drawDash();if(v==='jobs'){drawOwed();if(listOld)drawList();else ntOut()}if(v==='team')drawEcal();
 window.scrollTo(0,0);
}
for(const[k,s]of Object.entries(PD)){const d=$(s);d.classList.add('page');d.classList.remove('wide');$('#vpage').appendChild(d);
 d.showModal=function(){showView(k);if(!this.open)HTMLDialogElement.prototype.show.call(this)};
 d.close=function(){if(view!==k)HTMLDialogElement.prototype.close.call(this)}}
document.querySelectorAll('.nav [data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$('#tpay').addEventListener('click',()=>openStaffPay());
