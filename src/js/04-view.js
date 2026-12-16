/* ---------- view ---------- */
function names(){return [...new Set([...staff,...shoots.flatMap(s=>[shotOf(s),editOf(s)])])].filter(n=>n&&n!=='Me'&&n!=='Client')}
function clients(){return [...new Set([...shoots.map(s=>(s.client||'').trim()),...allPlans().map(p=>p.client),...profiles.map(p=>p.name)].filter(Boolean))].sort((a,b)=>a.localeCompare(b))}
let owedOpen=false,dueAll=false;
function stats(){
 const reels=shoots.flatMap(s=>s.reels||[]),done=reels.filter(r=>r.delivered).length;
 const o=owedAll(),out=o.all;
 const mo=today().slice(0,7),thisM=shoots.filter(s=>(s.date||'').startsWith(mo)).length;
 $('#stats').innerHTML=[['all','Jobs',shoots.length,thisM+' this month · show all'],['done','Items delivered',done,'of '+reels.length+' total · show delivered jobs'],['pending','Items pending',reels.length-done,'to edit or deliver · show them',reels.length-done>0],['owed','Outstanding','₹'+inr(out),o.words+' · see by client',out>0]]
  .map(([t,l,v,s,hot])=>`<button type="button" class="tile${hot?' hot':''}${(t==='owed'?owedOpen:!owedOpen&&filter===t)?' on':''}" data-t="${t}"><span>${l}</span><b style="--n:${String(v).length}">${esc(v)}</b><small>${esc(s)}</small></button>`).join('');
}
function setFilter(f){filter=f;document.querySelectorAll('.fil button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===f))}
/* a job's money in two parts, services and expenses: the bill each part is on (none: not billed yet), what was paid of it and what is left. Money put on a reel or an expense counts for its own part; the rest covers the older bill first, and work without a bill last */
function jobParts(s){const own=(l,f)=>(l||[]).reduce((a,x)=>a+(x.paid?Math.max(0,f(x)):Math.min(Math.max(0,f(x)),num(x.paidAmt))),0);let got=num(s.got);
 const ps=[{k:'sv',a:isMonthly(s)?0:num(s.amount),b:billedIn(s.id,'services'),x:' (services)',own:own(s.reels,r=>reelVal(s,r))},{k:'ex',a:expTotal(s),b:billedIn(s.id,'reimb'),x:' (expenses)',own:own(s.expenses,x=>num(x.amount))}].filter(p=>p.a>0).sort((x,y)=>(x.b?.date||'9999').localeCompare(y.b?.date||'9999'));
 for(const p of ps){p.paid=r2(Math.min(got,p.a,p.own));got=r2(got-p.paid)}
 for(const p of ps){const x=r2(Math.min(got,p.a-p.paid));p.paid=r2(p.paid+x);got=r2(got-x);p.left=r2(p.a-p.paid)}return ps}
/* the day a bill is to be paid: its due date, else the client's payment terms from the bill date */
const payDays=c=>num(profOf(c)?.terms)||num(B().dueDays)||7,billDue=i=>i.due||addDays(i.date,payDays(i.client)),owedDue=(c,x)=>x.due||(x.date?addDays(x.date,payDays(c)):'');
/* all that a client still has to pay, oldest first. Work on a bill is under that bill, with its GST. ub: job work waiting for its bill, so it is in Reminders and not overdue;
   it is counted with the GST that its bill will have (est), so the amount does not change when the bill is made */
/* The word on a job card: how far its money is. The stored status (Paid, Advance paid, Unpaid) stays as it is in exports and sheets */
function payWord(s){const ps=jobParts(s);if(!ps.length)return isMonthly(s)?['Monthly plan','mon']:['No amount',''];const left=ps.filter(p=>p.left>0.009);if(!left.length)return ['Paid','paid'];
 const bs=left.filter(p=>p.b).map(p=>billDue(p.b)),none=jobWhen(profOf(s.client))==='none',got=num(s.got)>0.009,due=(bs.length?bs:none&&isDone(s)?[owedDue(s.client,{date:s.date})]:[]).filter(Boolean).sort()[0];
 if(due&&due<today())return ['Overdue','unpaid'];if(got)return [bs.length||ps.some(p=>p.b)?'Part paid':'Advance paid','part'];return bs.length||none?['Unpaid','part']:['Not billed','']}
/* The one next step of a job: [what, text of its button, bill]. No button: the text only says when its bill day comes.
   When the client has a bill reminder, that button is on the card already and makes the bill */
function nextStep(s){if(!isDone(s))return (s.date||'')<=today()?['all',(s.reels||[]).length>1?'All delivered':'Delivered']:null;
 const left=jobParts(s).filter(p=>p.left>0.009);if(!left.length)return null;
 if(left.some(p=>!p.b)&&jobWhen(profOf(s.client))!=='none'){const r=raiseOf(s.client);if(!r?.ready)return ['bill','Create bill'];if(r.now.some(x=>x.id===s.id))return null;const d=jobBillDay(s);return d?['','Bill on '+fmt(d)]:null}
 const b=left.map(p=>p.b).find(b=>b&&!b.sent);return b?['send','Send bill',b.id]:['receipt','Record receipt']}
function owedItems(c){
 const out=[],byBill=new Map(),pl=planOf(c),wait=jobWhen(profOf(c))!=='none',un={sv:0,ex:0,d:''};
 const put=(b,it)=>{if(!b){out.push(it);return}let g=byBill.get(b.id);if(!g)byBill.set(b.id,g={label:'Bill '+b.no+' · '+fmt(b.date),amt:0,date:b.date||'',due:billDue(b),bill:b.id,sub:[]});g.amt=r2(g.amt+it.amt);g.sub.push(it)};
 if(pl)for(const m of monthsOf(pl))if(planOwed(pl,m)){const k=mkey(pl.client,m),v=months[k],d=v?.paid?0:r2(feeAt(pl,m)-num(v?.got));if(d>0.009)put(monthBilled(k),{label:'Monthly plan – '+mLabel(m),amt:d,date:planOwedFrom(pl,m),m})}
 for(const s of jobsOf(c)){const ps=jobParts(s),left=ps.filter(x=>x.left>0.009);if(!left.length)continue;
  const it=(amt,x,ub)=>({label:`${fmt(s.date)} · ${s.project||workLabel(s)}${x}`,amt,date:s.date||'',id:s.id,ub});
  if(ps.length<2||ps[0].b===ps[1].b)put(ps[0].b,it(r2(left.reduce((a,x)=>a+x.left,0)),'',!ps[0].b&&wait));else for(const x of left)put(x.b,it(x.left,x.x,!x.b&&wait));
  if(wait)for(const x of ps)if(!x.b){un[x.k]+=x.a;if((s.date||'')>un.d)un.d=s.date}}
 for(const{i,due}of gstOpen(c))if(byBill.has(i.id))put(i,{label:'GST',amt:due,date:i.date||''});else out.push({label:'GST on bill '+i.no+' · '+fmt(i.date),amt:due,date:i.date||'',due:billDue(i),bill:i.id});
 if(un.sv){const M=billMath(c,un.sv,un.ex),x=r2(M.total-M.sub-M.reimb);if(M.tax&&Math.abs(x)>0.009)out.push({label:`GST ${M.g}% on work not billed yet`,amt:x,date:un.d,ub:true,est:true})}
 return [...out,...byBill.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
/* The figures of a client, worked out only here and shown the same on every page.
   bill: “To bill”, the total of the bill that “Create bill” makes now. due: “Billed, not received”. open: job work not billed yet, with its GST (a plan month counts only once it is billed) */
let mix=null;
function moneyIx(){const k=[shoots,invoices,receipts,months,profiles,plans,business,ready,today()];if(!mix||mix.k.some((x,i)=>x!==k[i])||mix.n!==shoots.length+invoices.length+receipts.length)mix={k,n:shoots.length+invoices.length+receipts.length,m:new Map()};return mix}
function clientMoney(c){const M=moneyIx().m,k=(c||'').trim().toLowerCase();let m=M.get(k);if(m)return m;
 const it=owedItems(c),r=raiseOf(c),sum=f=>r2(it.reduce((a,x)=>a+(f(x)?x.amt:0),0));m={c,it,r,bill:r?r.amt:0,due:sum(x=>!x.ub),open:sum(x=>x.ub),od:overdueOf(c,it)};m.all=r2(m.due+m.open);M.set(k,m);return m}
/* all clients together, in INR. The two parts add up to the total, and the list by client adds up to them */
function owedAll(){const X=moneyIx();if(X.all)return X.all;let due=0,open=0;for(const c of clients()){const m=clientMoney(c);due+=cInr(m.due,c);open+=cInr(m.open,c)}for(const s of jobsOf(''))open+=Math.max(0,jobTotal(s)-num(s.got));
 due=r2(due);open=r2(open);return X.all={due,open,all:r2(due+open),words:due>0.009&&open>0.009?`₹${inr(due)} billed, ₹${inr(open)} not billed yet`:due>0.009?'all of it is billed':open>0.009?'not billed yet':'nothing due'}}
/* “Billed, not received”; clients set to “No reminder” are not billed for their jobs, so there it is simply what they have to pay */
const dueWord=c=>jobWhen(profOf(c))==='none'?'To receive':'Billed, not received';
const short=v=>v.replace(/\.00$/,'');
/* the two figures as [name, amount, colour]. A bill that is not due yet comes with its day */
function moneyCards(c){const m=clientMoney(c),r=m.r;return [r?['To bill'+(r.ready?'':' on '+fmt(r.first.d)),cmoney(r.amt,c),r.ready?'owe':'']:m.open>0.009?['Not billed yet',cmoney(m.open,c),'']:['To bill',cmoney(0,c),''],[dueWord(c),cmoney(m.due,c),m.due>0.009?'owe':'']]}
/* a client is never asked to pay for work that is still waiting for its bill */
function reminderText(c){const it=owedItems(c).filter(x=>!x.ub),t=r2(it.reduce((a,x)=>a+x.amt,0)),b=B(),p=profOf(c);
 const k=curOf(c),fx=k!=='INR';return [`Hi ${p?.contact||c},`,'',`${(od=>od>30?'This is a follow-up from':od>7?'A reminder from':'A gentle reminder from')(overdueOf(c,it))} ${b.legal||biz}: ${fx?k+' '+fmtIn(t,k):'₹'+inr(t)} is due for:`,...it.map(x=>`• ${x.label}: ${fx?k+' '+fmtIn(x.amt,k):'₹'+inr(x.amt)}`),'',...payLines(k),'','Please ignore this if you’ve already paid. Thank you!'].filter((l,i,a)=>l!==''||a[i-1]!=='').join('\n').trim()}
async function copyReminder(c){const all=owedItems(c);if(all.every(x=>x.ub)){toast(all.length?`${c} has no billed amount to pay yet. Create the bill first.`:`Nothing is due from ${c}.`);return}
 const t=reminderText(c);try{await navigator.clipboard.writeText(t);toast('Reminder for '+c+' copied. Paste it into WhatsApp or email.')}catch(e){showPreviewText('Reminder for '+c,t)}}
function showPreviewText(title,t){$('#pvt').textContent=title;$('#pvh').textContent='Select the text and copy it.';$('#pvsave').classList.add('hide');$('#pvmsg').classList.add('hide');$('#pvprint').classList.add('hide');$('#pvf').classList.remove('hide');$('#pvf').srcdoc=`<pre style="font:15px system-ui;white-space:pre-wrap;padding:16px">${esc(t)}</pre>`;$('#pvdlg').showModal()}
function drawOwed(){
 const e=$('#owed');e.hidden=!owedOpen;if(!owedOpen)return;
 const rows=clients().map(clientMoney).filter(x=>x.all>0.009).sort((a,b)=>cInr(b.all,b.c)-cInr(a.all,a.c)),cnt=(n,w)=>n?`${n} ${w}${n===1?'':'s'}`:'';let cc='';
 const on=g=>[cnt(g.filter(y=>y.id).length,'job'),cnt(g.filter(y=>y.m).length,'plan month'),g.some(y=>!y.id&&!y.m)&&'GST'].filter(Boolean).join(', ');
 const bn=x=>{const b=x.bill&&invoices.find(i=>i.id===x.bill);return b?x.sub?`Bill ${billNo(b)} · ${esc(fmt(b.date))}`:`GST on bill ${billNo(b)} · ${esc(fmt(b.date))}`:esc(x.label)};
 const li=x=>x.sub?`<li><details><summary><span><b>${bn(x)}</b><small> · ${on(x.sub)}</small></span><span class="amt">${esc(cmoney(x.amt,cc))}</span></summary><ul class="led">${x.sub.map(li).join('')}</ul></details></li>`:`<li><span><b>${bn(x)}</b>${x.ub&&!x.est?'<small>not billed yet</small>':''}</span><span class="amt">${esc(cmoney(x.amt,cc))}</span></li>`;
 /* which part of the amount is billed */
 const split=m=>m.due>0.009&&m.open>0.009?`${dueWord(m.c)} ${cmoney(m.due,m.c)} · not billed yet ${cmoney(m.open,m.c)}`:m.due>0.009?dueWord(m.c):'Not billed yet',wait=rows.length&&raiseAll().l.some(r=>r.now.some(x=>x.m));
 e.innerHTML=`<div class="ch"><h2>Outstanding by client</h2><button type="button" class="sm ghost" id="owedx">Close</button></div>${wait?'<p class="hint">A plan month is counted here once its bill is created.</p>':''}${rows.length?rows.map(r=>`<details><summary><span><b>${esc(r.c)}</b> <small class="hint">${esc(split(r))}${clientCredit(r.c)>0.009?' · credit '+esc(cmoney(clientCredit(r.c),r.c)):''}${curOf(r.c)!=='INR'?' · ≈ ₹'+esc(inr(cInr(r.all,r.c))):''}</small> ${raiseChip(r.c)}</span><span class="amt owe">${esc(cmoney(r.all,r.c))}</span></summary>${raiseBar(r.c)}<ul class="led">${(cc=r.c,r.it.map(li).join(''))}</ul><div class="acts"><button type="button" class="sm" data-dr="${esc(r.c)}">Record receipt</button>${r.due>0.009?`<button type="button" class="sm" data-rm="${esc(r.c)}">Copy reminder</button>`:''}<button type="button" class="sm" data-st="${esc(r.c)}">Statement</button><button type="button" class="sm" data-cpg="${esc(r.c)}">Client page</button><button type="button" class="sm ghost" data-cj="${esc(r.c)}">Show jobs</button></div></details>`).join(''):'<p class="hint">Nothing outstanding. Every client is paid up.</p>'}`;
}
/* planned jobs: remind this many days before (s.remind); monthly plans: invoice day (profile invDay) */
const remAt=s=>s.remind===undefined||s.remind===''?'':addDays(s.date,-num(s.remind));
/* once a day, on opening: a short list of planned jobs whose reminder day has come, and plan invoices to raise */
function remindNow(){const t=today();let seen='';try{seen=localStorage.getItem('sc.reminded')||''}catch(e){}if(seen===t)return;
 const js=shoots.filter(s=>(s.date||'')>=t&&remAt(s)&&remAt(s)<=t).sort((a,b)=>a.date.localeCompare(b.date)),iv=raiseBy(t).filter(r=>!r.first.quiet);if(!js.length&&!iv.length)return;
 try{localStorage.setItem('sc.reminded',t)}catch(e){}
 const l=[...js.map(s=>`${isEdit(s)?'Editing for':'Shoot for'} ${s.client}${s.project?' – '+s.project:''} ${s.date===t?'today':daysBetween(t,s.date)===1?'tomorrow':'on '+fmt(s.date)}${s.location?' at '+s.location:''}`),...iv.map(r=>({c:r.c}))];
 notes=[...l,...notes.filter(m=>!m.c)].slice(0,8);drawNotes('Reminders');toast(noteText(l[0])+(l.length>1?` (+${l.length-1} more)`:''))}
/* the box at the top: today's reminders and changes from the other Mac. A line about a bill ({c: client}) follows the data: it counts what is still to be billed,
   and it goes once nothing is left whose bill day has come (more may be coming up) */
let noteT='';
const noteText=m=>{const r=m.c&&raiseOf(m.c);if(r)m.t=`Create a bill for ${r.c}: ${r.now.length===1?r.now[0].label:r.now.length+' items not billed yet'} (the draft is ready in Reminders)`;return m.t||m};
function drawNotes(t){if(t)noteT=t;if(ready)notes=notes.filter(m=>!m.c||raiseOf(m.c)?.ready);const e=$('#notice');e.hidden=!notes.length;
 e.innerHTML=`<div class="nh"><b>${esc(noteT)}</b><button id="ndis">Dismiss</button></div><ul>${notes.map(m=>`<li>${strike(noteText(m))}${m.c?` <button type="button" class="sm" data-rbill="${esc(m.c)}">Create bill</button>`:''}</li>`).join('')}</ul>`;
 $('#ndis').addEventListener('click',()=>{notes=[];e.hidden=true})}
function invRemind(){const out=[],t=today(),cm=t.slice(0,7);
 const ms0=[addMonths(cm+'-01',-2),addMonths(cm+'-01',-1),cm+'-01',addMonths(cm+'-01',1),addMonths(cm+'-01',2)].map(d=>d.slice(0,7));
 for(const p of allPlans()){const pr=profOf(p.client),quiet=planWhen(pr)==='none';const ps=(p.pause||'').split(','),ms=[...new Set([...monthsOf(p),...ms0])].sort(); /* every older month with no bill too, so none is forgotten */
  for(const m of ms){if(m<(p.from||'')||(p.to&&m>p.to)||ps.includes(m))continue;const k=mkey(p.client,m);if(monthBilled(k)||months[k]?.paid||(quiet&&m>cm))continue;
   /* quiet: “No reminder” clients. The month is listed as not billed once it ends, but never counted late, announced or put on the calendar */
   out.push({client:p.client,m,d:quiet?m+'-'+pad(new Date(+m.slice(0,4),+m.slice(5,7),0).getDate()):planBillDay(pr,m),quiet,adv:isAdv(pr),fee:feeAt(p,m)})}}
 return out}
/* work outside a plan (per reel, per day, fixed) is ready to bill once it is delivered; this is the day its bill is due to be made */
const JWHEN={done:['As soon as the job is delivered',0],end:['At month end, on the last day',0],after:['After the month ends, on a day of the next month',1],none:['No reminder',0]};
const jobWhen=p=>{const w=p?.jobWhen||B().jobBill;return JWHEN[w]?w:'none'};
function jobBillDay(s){const p=profOf(s.client),w=jobWhen(p),dn=doneOf(s);if(w==='none'||!dn)return '';if(w==='done')return dn;
 const m=w==='end'?dn.slice(0,7):addMonths(dn.slice(0,7)+'-01',1).slice(0,7),last=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();return m+'-'+pad(w==='end'?last:Math.min(num(p?.jobDay)||1,last))}
/* what a job still has to be billed for, or null. Services and expenses can be on separate bills. part: one of them is billed already, so only the other is left */
function raiseItem(s){if(payOf(s)==='Paid'||!(s.client||'').trim())return null;
 const sv=isMonthly(s)||billedIn(s.id,'services')?0:num(s.amount),ex=billedIn(s.id,'reimb')?0:expTotal(s),amt=r2(sv+ex);if(!(amt>0))return null;
 return {c:s.client.trim(),d:jobBillDay(s),id:s.id,sd:s.date,amt,sv,ex,part:billedIn(s.id)?(sv?'services':'reimb'):'',label:`${fmt(s.date)} · ${s.project||workLabel(s)}`,sub:[sv&&billText(s),ex&&(sv?'expenses '+inr(ex):'Expenses to reimburse')].filter(Boolean).join(' + ')}}
/* everything not billed yet that has a bill day: plan months and delivered jobs */
function raiseItems(){const out=invRemind().map(r=>({c:r.client,d:r.d,m:r.m,quiet:r.quiet,amt:r.fee,label:'Monthly plan – '+mLabel(r.m)+(r.adv?' (in advance)':''),sub:''}));
 for(const s of shoots){const x=raiseItem(s);if(x?.d)out.push(x)}
 return out}
/* one entry per client with all that is to be billed by lim. now: items whose bill day has come (by cut); only when there are none, the ones coming up.
   amt: the total of the bill that “Create bill” makes for them, with GST and round-off (of both bills, when the work needs two). net: before GST */
function raiseBy(lim,cut=today()){const g=new Map(),day=x=>x.m?x.m+'-01':x.sd;
 for(const x of raiseItems()){if(x.d>lim)continue;const k=x.c.toLowerCase();if(!g.has(k))g.set(k,{c:x.c,items:[]});g.get(k).items.push(x)}
 return [...g.values()].map(r=>{r.items.sort((a,b)=>day(a).localeCompare(day(b))||(a.m?0:1)-(b.m?0:1));const due=r.items.filter(x=>x.d<=cut);r.ready=due.length>0;r.now=r.ready?due:r.items;
  r.plan=billPlan(r.c,r.now);r.net=r2(r.now.reduce((a,x)=>a+x.amt,0));r.amt=r2(r.plan.reduce((a,x)=>a+x.total,0));r.first=r.now.filter(x=>!x.quiet).sort((a,b)=>a.d.localeCompare(b.d))[0]||r.now[0];r.late=!r.first.quiet&&r.first.d<today();return r})
  .sort((a,b)=>(a.first.quiet?1:0)-(b.first.quiet?1:0)||a.first.d.localeCompare(b.first.d)||a.c.localeCompare(b.c))}
const raiseLim=()=>addDays(today(),+B().soonDays||7);
const dayWords=x=>{if(x.quiet)return 'not billed yet';const l=daysBetween(x.d,today());return l>0?`${l} day${l===1?'':'s'} late`:l===0?'due today':'due '+fmt(x.d)};
/* The bill reminder of one client, for every place where that client shows: the same entry as on the Reminders page. Worked out once per redraw, because lists can be long.
   Nothing for “No reminder” clients. It is only for you: never put it in a PDF or a message to the client */
let rix=null;
function raiseAll(){const k=[today(),ready,shoots,invoices,months,profiles,plans,business];if(!rix||rix.k.some((x,i)=>x!==k[i])){const l=(ready?raiseBy(raiseLim()):[]).filter(r=>!r.first.quiet);rix={k,l,m:new Map(l.map(r=>[r.c.toLowerCase(),r]))}}return rix}
const raiseOf=c=>raiseAll().m.get((c||'').trim().toLowerCase())||null;
const raiseWords=(r,w='')=>`${r.now.length} item${r.now.length===1?'':'s'}${w} · <span class="${r.late?'owe':''}">${r.late&&r.now.length>1?'oldest ':''}${esc(dayWords(r.first))}</span>`;
const raiseLines=r=>{const li=(x,later)=>`<li class="${later?'rmnext':''}"><span><b>${esc(x.label)}</b>${x.sub?`<small class="hint">${esc(x.sub)}</small>`:''}</span><span class="rmr"><span class="${!x.quiet&&x.d<today()?'owe':'hint'}">${esc(dayWords(x))}</span><span class="amt">${esc(cmoney(x.amt,r.c))}</span></span></li>`,g=r2(r.amt-r.net),tx=r.plan.find(p=>p.tax&&p.sub);
 return `<ul class="led">${r.now.map(x=>li(x)).join('')}${Math.abs(g)>0.009?`<li class="rgst"><span><b>${tx?`GST ${tx.g}%`:'Round off'}</b></span><span class="rmr"><span class="amt">${esc(cmoney(g,r.c))}</span></span></li>`:''}${r.items.filter(x=>!r.now.includes(x)).map(x=>li(x,true)).join('')}</ul>`};
/* small, next to the client's name in a list: only when the bill day has come. The amount is the total of the bill it makes */
const raiseChip=c=>{const r=raiseOf(c);return r?.ready?`<button type="button" class="pay part rbc" data-rbill="${esc(r.c)}" title="${esc(`${r.c}: ${r.now.length} item${r.now.length===1?'':'s'} not billed yet`)}">Create bill · ${esc(short(cmoney(r.amt,r.c)))} · ${esc(dayWords(r.first))}</button>`:''};
/* in full, on the client's own page and windows: a click on it lists the items */
const raiseBar=(c,named)=>{const r=raiseOf(c);return r?`<details class="rbar"><summary><span class="rbt"><b>${named?esc(r.c)+': ':''}${named?r.ready?'bill to create':'bill coming up':r.ready?'Bill to create':'Bill coming up'}</b><span class="hint">${raiseWords(r)}${r.plan.length>1?` · ${r.plan.length} bills`:''}${r.plan.some(p=>p.tax&&p.sub)?' · with GST':''}</span></span><b class="rma">${esc(cmoney(r.amt,r.c))}</b><button type="button" class="primary sm" data-rbill="${esc(r.c)}">Create bill</button></summary>${raiseLines(r)}</details>`:''};
/* a fixed place for it in a window; it follows every change of the data */
const raiseSlot=(id,c)=>{const e=$(id);e.dataset.rc=c||'';e.innerHTML=raiseBar(c)};
const raiseSlots=()=>document.querySelectorAll('[data-rc]').forEach(e=>{const was=e.querySelector('details')?.open;e.innerHTML=raiseBar(e.dataset.rc);if(was&&e.firstElementChild)e.firstElementChild.open=true});
/* “Create bill” on a reminder, wherever it is. A window that is open stays open under the bill, with what was typed in it */
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rbill]');if(!b)return;e.preventDefault();e.stopPropagation();const d=b.closest('#dlg,#pdlg');
 if(d&&dirty(d)&&!confirm('Some changes here are not saved yet, and the bill is made from what is saved. Create the bill anyway?'))return;
 b.dataset.rbm?billMonth(b.dataset.rbill,b.dataset.rbm):openRaise(b.dataset.rbill)},true);
function raiseBadge(){const e=$('#rmn'),n=raiseAll().l.filter(r=>r.ready).length;e.hidden=!n;e.textContent=n;e.title=n?`${n} client${n===1?' has':'s have'} bills to create`:''}
function drawRaise(){{const k=drafts().length;$('#rmall').classList.toggle('hide',!k);$('#rmgo').textContent=k===1?'Check the draft bill':`Check ${k} draft bills`}
 const rs=raiseBy(raiseLim()),t=today(),rd=rs.filter(r=>r.ready),n=x=>`${x} item${x===1?'':'s'}`;
 $('#rmsum').innerHTML=[['Clients to bill',rd.length],[B().gstReg?'To bill, with GST':'To bill','₹'+inr(r2(rd.reduce((a,r)=>a+cInr(r.amt,r.c),0)))],['Clients late',rd.filter(r=>r.late).length],['Coming up, next '+(+B().soonDays||7)+' days',n(rs.reduce((a,r)=>a+r.items.filter(x=>x.d>t).length,0))]].map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('');
 $('#rmlist').innerHTML=rs.length?rs.map(r=>`<li class="rmc"><div class="rmh"><div><b>${esc(r.c)}</b><span class="hint">${raiseWords(r,r.ready?' to bill':' coming up')}</span></div><b class="rma">${esc(cmoney(r.amt,r.c))}</b><button type="button" class="primary" data-rb="${esc(r.c+'|'+t)}">Create bill</button></div>${raiseLines(r)}</li>`).join(''):'<li><span class="hint">No bills waiting to be created.</span></li>'}
/* the bill of a reminder. upto: the bill day that was clicked in the calendar */
const openRaise=(c,upto)=>openBill(c,{upto});
/* a bill for one plan month, from Monthly clients. The client's other work is in the list too, not ticked */
function billMonth(c,m){openBill(c,{bare:true});if(!$('#bdlg').open)return;$('#bfrom').value=m+'-01';$('#bto').value=mEnd(m);bpicks();btick(k=>k===m)}
/* draft bills: on the bill day, one for every client with work to bill, opened one after another for your check. Nothing is saved until you create it */
let draftQ=null;
const draftSig=r=>r.c.toLowerCase()+'|'+r.now.map(x=>(x.m||x.id)+(x.part||'')).join();
const drafts=()=>raiseBy(today()).filter(r=>r.ready&&!r.first.quiet);
function draftNext(q){draftQ=null;const l=drafts().filter(r=>!q.seen.has(draftSig(r)));
 if(!l.length){if(view==='remind'||$('#rmdlg').open)drawRaise();q.made?toast(`${q.made} bill${q.made===1?'':'s'} created, not sent yet.`,['Open Bills',()=>$('#bills').click()]):toast('No more drafts');return}
 q.seen.add(draftSig(l[0]));openRaise(l[0].c);if(!$('#bdlg').open)return;draftQ=q;$('#bdraft').classList.remove('hide');$('#bdraft span').innerHTML=`<b>Draft for ${esc(l[0].c)}</b>${l.length>1?` · ${l.length-1} more after this`:' · the last one'}`}
$('#rmgo').addEventListener('click',()=>draftNext({seen:new Set(),made:0}));
$('#bskip').addEventListener('click',()=>{const q=draftQ;$('#bdlg').close();if(q)draftNext(q)});
const btick=f=>{document.querySelectorAll('#bjobs input').forEach(i=>i.checked=f(i.dataset.m||i.dataset.j,i.checked));bcalc()};
/* “Due soon” looks ahead by the Settings number of days. Clicking its heading peeks 1 to 7 days or later, for this session only */
let peek=null;
const soonN=()=>peek==null?(+B().soonDays||7):peek,soonLim=()=>peek==='all'?'9999-12-31':addDays(today(),+soonN());
const soonWords=()=>peek==='all'?'everything coming up':'next '+soonN()+' day'+(soonN()===1?'':'s');
function dueItems(){
 const t=today(),lim=soonLim(),out=[],nm=s=>`${s.client}${s.project?' – '+s.project:''}`;
 for(const s of shoots){
  if(!isDone(s)&&(s.date||'')<=t){const open=(s.reels||[]).filter(r=>!r.delivered),own=open.some(r=>r.due),groups={};
   if(!open.length||!own){const du=dueOf(s);if(du)groups[du]=open}else for(const r of open)(groups[reelDue(s,r)]=groups[reelDue(s,r)]||[]).push(r);
   for(const[du,rs]of Object.entries(groups)){if(du>lim)continue;const l=daysBetween(du,t),who=own?(rs.length>4?itemSum(rs):rs.map(r=>r.name).join(', '))+': ':'';out.push({p:l>0?0:1,d:du,tone:l>0?'bad':'warn',t:nm(s),s:`${who}${l>0?`delivery ${l} day${l===1?'':'s'} late`:l===0?'delivery due today':`delivery due ${fmt(du)}`}${!own&&rs.length?` · ${rs.length} ${itemWord(rs)} to go`:''}`.replace(/^d/,'D'),act:`<button type="button" data-dj="${esc(s.id)}">Open job</button>`})}}
  if(revOnFor(s.client))for(const r of s.reels||[])(r.revs||[]).forEach((v,i)=>{if(!v.done)out.push({p:1,d:v.req||'',tone:'warn',t:nm(s),s:`${r.name}: revision ${i+1} pending${v.note?' · '+v.note:''}`,act:`<button type="button" data-dj="${esc(s.id)}">Open job</button>`})});
  if((s.date||'')>t&&(s.date<=lim||remAt(s)&&remAt(s)<=t))out.push({p:2,d:s.date,tone:remAt(s)&&remAt(s)<=t?'warn':'',t:nm(s),s:`${isEdit(s)?'Editing starts':'Shoot'} ${fmt(s.date)}${staffShot(s)?' · '+shotOf(s):''}${s.location?' · '+s.location:''}`,act:`<button type="button" data-dj="${esc(s.id)}">Open job</button>`});
 }
 for(const c of clients()){const due=clientMoney(c).it.filter(x=>!x.ub&&owedDue(c,x)<=lim);if(!due.length)continue;
  const amt=r2(due.reduce((a,x)=>a+x.amt,0)),dd=due.map(x=>owedDue(c,x)).sort()[0],l=daysBetween(dd,t);
  out.push({p:3,d:dd,tone:l>0?'bad':'',t:c,s:`${cmoney(amt,c)} to collect${l>0?` · oldest ${l} day${l===1?'':'s'} overdue`:''}`,act:`<button type="button" data-rm="${esc(c)}">Remind</button><button type="button" data-dr="${esc(c)}">Record receipt</button>`})}
 for(const x of pbOpen()){if(x.due>lim)continue;const l=daysBetween(x.due,t);out.push({p:l>0?0:3,d:x.due,tone:l>0?'bad':x.due===t?'warn':'',t:x.vendor+' (bill to pay)',s:`₹${inr(pbLeft(x))}${pbPaid(x)?' left of ₹'+inr(x.amount):''}${x.desc?' · '+x.desc:''} · ${l>0?`${l} day${l===1?'':'s'} overdue`:l===0?'due today':'due '+fmt(x.due)}`,act:`<button type="button" data-pbp="${esc(x.id)}">Pay</button>`})}
 for(const f of followItems(lim)){const l=daysBetween(f.d,t);out.push({p:l>0?0:2,d:f.d,tone:l>0?'bad':l===0?'warn':'',t:f.t+(f.lead?' (lead)':''),s:`Follow up${f.note?': '+f.note:''} · ${l>0?`${l} day${l===1?'':'s'} late`:l===0?'today':fmt(f.d)}`,act:f.lead?`<button type="button" data-dl="${esc(f.lead)}">Open lead</button>`:`<button type="button" data-tl="${esc(f.client)}">Log contact</button><button type="button" data-cpg="${esc(f.client)}">Client page</button>`})}
 for(const n of names()){const d=staffDue(n).filter(x=>!x.due||x.due<=lim),a=r2(d.reduce((x,y)=>x+y.amt,0)),dd=d.map(x=>x.due).filter(Boolean).sort()[0]||'';if(a>0.009)out.push({p:dd&&dd<t?0:4,d:dd,tone:dd&&dd<t?'bad':'',t:n,s:`₹${inr(a)} to pay · ${d.length} item${d.length===1?'':'s'}${dd?' · due '+fmt(dd):''}`,act:`<button type="button" data-ds="${esc(n)}">Pay</button>`})}
 return out.sort((a,b)=>a.p-b.p||(a.d||'').localeCompare(b.d||''));
}
function drawDue(sel){
 const e=$(sel);if(!e||!ready){if(e)e.hidden=true;return}
 const it=dueItems();e.hidden=false;
 e.innerHTML=`<div class="ch"><h2>Due soon <button type="button" class="sm ghost" data-peek title="Click to look 1 to 7 days ahead, or later. This is only for now and goes back when you refresh.">${esc(soonWords())}${peek==null?'':' · peek'} ⟳</button></h2>${it.length>6?`<button type="button" class="sm ghost" data-dall>${dueAll?'Show less':'Show all '+it.length}</button>`:''}</div>${it.length?`<ul class="led duel">${(dueAll?it:it.slice(0,6)).map(x=>`<li class="${x.tone||''}"><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><span class="amt">${x.act}</span></li>`).join('')}</ul>`:`<p class="hint">Nothing due ${peek==='all'?'later':'in the '+esc(soonWords())}.</p>`}`;
}
let calOn=false,calM=null;
function drawCal(){const e=$('#cal');e.hidden=!calOn;if(!calOn)return;if(!calM)calM=today().slice(0,7);
 const [y,m]=calM.split('-').map(Number),first=new Date(y,m-1,1),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));const t=today(),ev={};
 const push=(d,x)=>{(ev[d]=ev[d]||[]).push(x)};
 {const cd=new Set();for(const r of raiseItems()){const k=r.c+'|'+r.d;if(r.quiet||cd.has(k))continue;cd.add(k);push(r.d,{c:r.d<t?'late':'plan',t:'Invoice · '+r.c,rb:k})}}
 for(const x of pbOpen())push(x.due,{c:x.due<t?'late':'pay',t:'Pay · '+x.vendor,pb:x.id});
 for(const f of followItems())push(f.d,{c:f.d<t?'late':'plan',t:'Follow up · '+f.t,dl:f.lead,tl:f.client});
 for(const s of shoots){if(s.date)push(s.date,{c:s.date>t?'up':'',t:(isEdit(s)?'✂ ':'● ')+s.client+(s.project?' – '+s.project:''),id:s.id});if(!isDone(s)){const ds=new Set((s.reels||[]).filter(r=>!r.delivered).map(r=>reelDue(s,r)));if(!ds.size&&dueOf(s))ds.add(dueOf(s));for(const du of ds)push(du,{c:du<t?'late':'due',t:'Due · '+s.client,id:s.id})}}
 let cells='';for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const k=iso(d);cells+=`<div class="dc${d.getMonth()!==m-1?' out':''}${k===t?' td':''}"><span class="dn">${d.getDate()}</span>${(ev[k]||[]).map(x=>`<button type="button" class="ev ${x.c}" ${x.rb?`data-rb="${esc(x.rb)}"`:x.pb?`data-pbp="${esc(x.pb)}"`:x.dl?`data-dl="${esc(x.dl)}"`:x.tl?`data-tl="${esc(x.tl)}"`:`data-dj="${esc(x.id)}"`} title="${esc(x.t)}">${esc(x.t)}</button>`).join('')}${k>=t?`<button type="button" class="evadd" data-nd="${k}" aria-label="Add a job on ${esc(fmt(k))}">+</button>`:''}</div>`}
 e.innerHTML=`<div class="ch"><div class="mnav"><button type="button" data-cm="-1" aria-label="Previous month">‹</button><h2>${esc(mLabel(calM))}</h2><button type="button" data-cm="1" aria-label="Next month">›</button></div><span class="hint">● shoot · ✂ edit job · Due = delivery · Invoice = bill to raise · Pay = bill to pay · Follow up = lead or client · + adds a job on that day</span></div><div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="dh">${d}</div>`).join('')}${cells}</div>`}
$('#calt').addEventListener('click',()=>{calOn=!calOn;$('#calt').setAttribute('aria-pressed',calOn);drawCal()});
$('#cal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.cm){let[y,m]=calM.split('-').map(Number);m+=+b.dataset.cm;if(m<1){m=12;y--}if(m>12){m=1;y++}calM=y+'-'+pad(m);drawCal();return}if(b.dataset.nd){openForm(null);$('#fdate').value=b.dataset.nd;$('#fdate').dispatchEvent(new Event('change'));return}if(b.dataset.rb||b.dataset.pbp||b.dataset.dl||b.dataset.tl)return dueClick(e);if(b.dataset.dj)openJob(b.dataset.dj)});
function resetJF(){for(const id of ['#fcl','#fwt','#jfrom','#jto'])$(id).value=''}
function openJob(id){openJobs.add(id);listJob=id;owedOpen=false;setFilter('all');$('#q').value='';$('#who').value='';resetJF();showView('jobs');render();const el=document.querySelector(`.shoot[data-id="${CSS.escape(id)}"]`);if(el){el.scrollIntoView({block:'center'});el.style.outline='2px solid var(--brand)';setTimeout(()=>el.style.outline='',2500)}}
function showClientJobs(c){owedOpen=false;setFilter('all');$('#q').value=c;resetJF();showView('jobs');render()}
async function dueClick(e){
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-dall')){dueAll=!dueAll;render();return}
 if(b.hasAttribute('data-peek')){const ring=[1,2,3,4,5,6,7,'all'];peek=ring[(ring.indexOf(peek==null?soonN():peek)+1)%ring.length];render();return}
 if(b.id==='owedx'){owedOpen=false;setFilter('all');render();return}
 if(b.dataset.dj)return openJob(b.dataset.dj);
 if(b.dataset.dl)return openLead(leadOf(b.dataset.dl));
 if(b.dataset.tl)return openTouch({client:b.dataset.tl});
 if(b.dataset.dr)return openReceipt(b.dataset.dr);
 if(b.dataset.rb){const i=b.dataset.rb.lastIndexOf('|');return openRaise(b.dataset.rb.slice(0,i),b.dataset.rb.slice(i+1))}
 if(b.dataset.ds)return openStaffPay(b.dataset.ds);
 if(b.dataset.cj)return showClientJobs(b.dataset.cj);
 if(b.dataset.rm)return copyReminder(b.dataset.rm);
 if(b.dataset.st)return openStatement(b.dataset.st);
 if(b.dataset.cpg)return openClientPage(b.dataset.cpg);
 if(b.dataset.pbp)return payPb(payables.find(x=>x.id===b.dataset.pbp));
}
['#due','#ddue','#owed'].forEach(id=>$(id).addEventListener('click',dueClick));
$('#stats').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t;
 if(t==='owed'){owedOpen=!owedOpen;setFilter(owedOpen?'unpaid':'all')}else{owedOpen=false;setFilter(t)}render();if(owedOpen)$('#owed').scrollIntoView({block:'nearest'})});
function team(){
 const ns=names();
 if(!ns.length){$('#team').hidden=false;$('#team').innerHTML=`<div class="ch"><h2>Staff work</h2><button type="button" class="primary" data-emp="">+ Add employee</button></div><p class="hint">No employees yet. Add the people who shoot or edit for you, with their usual rate.</p>`;return}
 const rows=ns.map(n=>{
  const sh=shoots.filter(s=>shotOf(s)===n),ed=shoots.filter(s=>editOf(s)===n);
  const fee=sh.reduce((a,s)=>a+(basis(s,'shoot')==='salary'?0:num(s.shootFee)),0)+ed.reduce((a,s)=>a+(basis(s,'edit')==='salary'?0:num(s.editFee)),0);
  const sal=salOf(n),salDue=sal?monthsOf(sal).reduce((a,m)=>a+salRem(n,m),0):0;
  const owed=sh.reduce((a,s)=>a+feeOwed(s,'shoot'),0)+ed.reduce((a,s)=>a+feeOwed(s,'edit'),0)+salDue;
  const last=[...sh,...ed].map(s=>s.date||'').sort().pop()||'';
  return {n,sh:sh.length,ed:ed.length,er:ed.reduce((a,s)=>a+(s.reels||[]).length,0),fee,owed,last,sal:sal?String(salPerDay(n)?salRate(n):salAt(n)):''};
 });
 $('#team').hidden=false;
 $('#team').innerHTML=`<div class="ch"><h2>Staff work</h2><button type="button" class="primary" data-emp="">+ Add employee</button></div><div class="scroll"><table class="stack"><thead><tr><th>Employee</th><th class="n">Shoots</th><th class="n">Edits (reels)</th><th class="n">Job fees</th><th class="n">Salary / month</th><th class="n">Unpaid</th><th>Last job</th><th></th></tr></thead><tbody>${rows.sort((a,b)=>(b.sh+b.ed)-(a.sh+a.ed)).map(o=>`<tr><td>${esc(o.n)}</td><td class="n">${o.sh}</td><td class="n">${o.ed} (${o.er})</td><td class="n">${o.fee?esc(inr(o.fee)):'—'}</td><td class="n">${o.sal?esc(inr(num(o.sal))):'—'}</td><td class="n${o.owed?' owe':''}">${o.owed?esc(inr(o.owed)):'—'}</td><td>${esc(fmt(o.last))}</td><td class="ta">${o.owed?`<button type="button" class="sm" data-pay="${esc(o.n)}">Pay</button>`:''}${staff.includes(o.n)?`<button type="button" class="sm" data-emp="${esc(o.n)}">Edit</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
}
function planView(){
 const e=$('#plans');
 const plans=allPlans();
 if(!plans.length){e.hidden=true;return}
 const now=today().slice(0,7),rows=[];
 for(const p of plans){
  const ms=monthsOf(p).reverse();
  ms.forEach((m,i)=>{const v=months[mkey(p.client,m)];if(i<3||!v?.paid)rows.push({p,m,v})});
 }
 const dayCome=(p,m)=>{const d=planBillDay(profOf(p.client),m);return d?d<=today():m<now};
 const del=(c,m)=>shoots.filter(s=>(s.client||'').trim().toLowerCase()===c.toLowerCase()).flatMap(s=>s.reels||[]).filter(r=>(r.delivered||'').startsWith(m)).length;
 e.hidden=false;
 e.innerHTML=`<h2>Monthly clients</h2><div class="scroll"><table><thead><tr><th>Client</th><th>Month</th><th class="n">Fee</th><th class="n">Items delivered</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(({p,m,v})=>`<tr><td>${esc(p.client)}</td><td>${esc(mLabel(m))}${m===now?' (this month)':''}</td><td class="n">${esc(inr(feeAt(p,m)))}</td><td class="n">${del(p.client,m)}</td><td class="${v?.paid||!planOwed(p,m)?'':'owe'}">${v?.paid?'Paid '+esc(fmt(v.paidOn)):num(v?.got)?'Part paid '+esc(inr(v.got)):planOwed(p,m)?'Unpaid'+(b=>b?' '+billNo(b,'hint'):'')(monthBilled(mkey(p.client,m))):monthBilled(mkey(p.client,m))||planBillDay(profOf(p.client),m)>today()?'Bill on '+esc(fmt(planOwedFrom(p,m))):'Not billed yet'}</td><td class="ta">${!v?.paid&&!monthBilled(mkey(p.client,m))?`<button type="button" class="${dayCome(p,m)?'primary':''}" data-rbill="${esc(p.client)}" data-rbm="${esc(m)}">Create bill</button> `:''}<button data-pm="${esc(mkey(p.client,m))}" data-fee="${esc(feeAt(p,m))}" data-paid="${v?.paid?1:''}">${v?.paid?'Undo':'Record receipt'}</button>${!v?.paid&&!num(v?.got)&&p.pid?`<button data-pause="${esc(p.pid)}" data-m="${esc(m)}">Pause month</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
}
function salView(){
 const e=$('#sal');
 if(!salaries.length){e.hidden=true;return}
 const now=today().slice(0,7),rows=[];
 for(const p of salaries)monthsOf(p).reverse().forEach((m,i)=>{const v=months[skey(p.name,m)];if(i<3||!v?.paid)rows.push({p,m,v})});
 const jobs=(n,m)=>shoots.filter(s=>(s.date||'').startsWith(m)&&(shotOf(s)===n||editOf(s)===n)).length;
 e.hidden=false;
 e.innerHTML=`<h2>Monthly salaries</h2><div class="scroll"><table><thead><tr><th>Employee</th><th>Month</th><th class="n">Salary</th><th class="n">Jobs that month</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(({p,m,v})=>`<tr><td>${esc(p.name)}</td><td>${esc(mLabel(m))}${m===now?' (this month)':''}</td><td class="n">${esc(salPerDay(p.name)?inr(salAt(p.name,m))+' ('+inr(feeAt(p,m))+' a day)':salDiv(p.name)?inr(salAt(p.name,m))+' (of '+inr(feeAt(p,m))+')':salAt(p.name,m)!==feeAt(p,m)?inr(salAt(p.name,m))+' (with overtime)':p.fee)}</td><td class="n">${jobs(p.name,m)}</td><td class="${v?.paid?'':'owe'}">${v?.paid?'Paid '+esc(fmt(v.paidOn)):num(v?.got)?'Part paid '+esc(inr(v.got)):'Unpaid'}</td><td><button data-pm="${esc(skey(p.name,m))}" data-fee="${esc(salPerDay(p.name)||salDiv(p.name)||salAt(p.name,m)!==feeAt(p,m)?salAt(p.name,m):p.fee)}" data-paid="${v?.paid?1:''}">${v?.paid?'Undo':'Mark paid'}</button></td></tr>`).join('')}</tbody></table></div>`;
}
$('#sal').addEventListener('click',e=>monthClick(e));
$('#plans').addEventListener('click',e=>monthClick(e));
async function monthClick(e){
 const pb=e.target.closest('button[data-pause]');
 if(pb){const pr=profiles.find(x=>x.id===pb.dataset.pause);if(!pr)return;const mine={...pr,pause:[...new Set([...(pr.pause||'').split(',').filter(Boolean),pb.dataset.m])].sort().join(',')};
  if(await commit({prof:{id:pr.id,base:pr,mine}}))toast(mLabel(pb.dataset.m)+' paused for '+pr.name+'. Resume it in the client profile.');return}
 const b=e.target.closest('button[data-pm]');if(!b)return;
 const k=b.dataset.pm,v=months[k];
 if(!b.dataset.paid){
  if(k.startsWith('staff:')){const n=salOf(k.slice(6).split('|')[0])?.name;openStaffPay(n);const d=JSON.parse($('#spitems').dataset.due||'[]');document.querySelectorAll('#spitems input').forEach(i=>i.checked=d[+i.dataset.i]?.id===k);$('#spamt').value='';spcalc();return}
  const pl=allPlans().find(x=>x.client.toLowerCase()===k.split('|')[0]);if(!pl)return;
  const mb=monthBilled(k);if(mb)return payBill(mb);openReceipt(pl.client);rcPick(i=>i.dataset.k==='m'&&i.dataset.id===k);return;
 }
 if(v?.receipt){toast('This month was paid with receipt '+v.receipt+'. To undo it, use Undo or Edit on that receipt under Amount received.');return}
 if(v?.voucher){toast('This salary was paid with voucher '+v.voucher+'. Undo that voucher under Staff payments.');return}
 if(await commit({month:{key:b.dataset.pm,val:b.dataset.paid?null:{paid:true,paidOn:today(),got:b.dataset.fee,by:me}}}))toast(b.dataset.paid?'Marked unpaid':'Month marked paid');
}
function render(){
 bix=pix=rix=jix=gix=mix=null;if(!$('#notice').hidden)drawNotes();raiseSlots();
 $('#biz').textContent=biz;if($('#leadsdlg')?.open)drawLeads();setTimeout(fxWarm,1500);
 if(view==='quotes')drawQuotes();
 if($('#pbdlg').open)drawPb();pbNudge();if($('#cpdlg').open)drawClientPage();
 for(const id of ['#rcmode','#spmode','#xmode']){const el=$(id);if(!el||el.closest('dialog')?.open)continue;const v=el.value;el.innerHTML=optList('payModes',v);if(v)el.value=v}
 stats();team();if(view==='team')drawEcal();planView();salView();drawStaffPays();drawDash();if(view==='jobs'){drawDue('#due');drawOwed();drawCal()}if(view==='bills')drawBills();if(view==='collect')drawCollect();if(view==='remind')drawRaise();raiseBadge();if(view==='profit')drawProfit();if(view==='taxsum')drawTax();if(view==='pays')drawReceipts();if(view==='paid')drawPaid();if(view==='clients')drawClients();if(view==='search')drawSearch();
 const w=$('#who'),cur=w.value,ns=names();
 w.innerHTML='<option value="">Everyone</option><option value="Me">Me</option>'+ns.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
 w.value=['','Me',...ns].includes(cur)?cur:'';
 $('#clients').innerHTML=clients().map(n=>`<option value="${esc(n)}">`).join('');fcFill();
 {const f=$('#fcl'),v=f.value,cs=clients();f.innerHTML='<option value="">All clients</option>'+cs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');f.value=cs.includes(v)?v:''}
 if(view==='jobs')drawList();else listOld=true;
}
/* the job cards are drawn only on the Jobs page, 100 at a time */
var listOld=true,listN=100,listSig='',listJob=null;
function drawList(){
 listOld=false;const w=$('#who'),q=$('#q').value.trim().toLowerCase();
 {const sig=['#fcl','#fwt','#jfrom','#jto','#sort','#who'].map(i=>$(i).value).join('|')+'|'+filter+'|'+q;if(sig!==listSig){listSig=sig;listN=100}}
 /* the job added last comes first, unless another order is chosen */
 const added=s=>+s.created||Date.parse(s.date)||0,wk=s=>isEdit(s)?'edit':isShootOnly(s)?'shootonly':'shoot',sk=$('#sort').value,byC=(a,b)=>(a.client||'').localeCompare(b.client||'',undefined,{sensitivity:'base'});
 const CMP={added:(a,b)=>added(b)-added(a)||(b.date||'').localeCompare(a.date||''),addedo:(a,b)=>added(a)-added(b),date:(a,b)=>(b.date||'').localeCompare(a.date||'')||added(b)-added(a),dateo:(a,b)=>(a.date||'').localeCompare(b.date||'')||added(a)-added(b),client:(a,b)=>byC(a,b)||(b.date||'').localeCompare(a.date||''),work:(a,b)=>['shoot','shootonly','edit'].indexOf(wk(a))-['shoot','shootonly','edit'].indexOf(wk(b))||(b.date||'').localeCompare(a.date||''),due:(a,b)=>(dueOf(a)||'9').localeCompare(dueOf(b)||'9')};
 let list=shoots.slice().sort(CMP[sk]||CMP.added);
 {const fc=$('#fcl').value,fw=$('#fwt').value,jf=$('#jfrom').value,jt=$('#jto').value;
  if(fc)list=list.filter(s=>(s.client||'').trim().toLowerCase()===fc.toLowerCase());
  if(fw)list=list.filter(s=>wk(s)===fw);
  if(jf)list=list.filter(s=>(s.date||'')>=jf);
  if(jt)list=list.filter(s=>(s.date||'')<=jt)}
 if(w.value)list=list.filter(s=>shotOf(s)===w.value||editOf(s)===w.value);
 if(filter==='pending')list=list.filter(s=>(s.reels||[]).some(r=>!r.delivered));
 if(filter==='unpaid')list=list.filter(jobDue);
 if(filter==='done')list=list.filter(isDone);
 if(filter==='up'){list=list.filter(s=>(s.date||'')>today());if(sk==='added')list.sort((a,b)=>a.date.localeCompare(b.date))}
 if(q)list=list.filter(s=>[s.client,s.project,s.location,s.notes,s.footage,s.footPath,payOf(s),...(q.length>2?payWord(s):[]),shotOf(s),editOf(s),workLabel(s),...(s.reels||[]).map(r=>r.name)].join(' ').toLowerCase().includes(q));
 if(!list.length){$('#list').innerHTML=`<div class="empty">${shoots.length?'No jobs match.':ready?'No jobs yet. Add your first one with “+ New job”.':''}</div>`;return}
 if(listJob){const i=list.findIndex(s=>s.id===listJob);if(i>=listN)listN=i+20;listJob=null}
 const more=list.length-listN;if(more>0)list=list.slice(0,listN);
 $('#list').innerHTML=list.map(s=>{
  const r=s.reels||[],d=r.filter(x=>x.delivered).length,dt=pd(s.date),p=payOf(s);
  const ex=s.expenses||[],exT=expTotal(s);
  const _m=[billText(s)+(s.custom?' (separate payment)':''),exT&&`expenses ${inr(exT)} (${ex.map(e=>e.type).join(', ')})`,exT&&!isMonthly(s)&&num(s.amount)&&'total '+inr(jobTotal(s)),!isMonthly(s)&&s.got&&'received '+s.got,!isMonthly(s)&&s.paidOn&&'last paid '+fmt(s.paidOn)].filter(Boolean).join(' · ');
  const pt=k=>{const d=payDesc(s,k);return d?` · ${d}${basis(s,k)==='salary'?'':', '+(s[k+'Paid']?'paid':feePaid(s,k)?'part paid '+inr(feePaid(s,k)):'unpaid')}`:''};
  const sh=isEdit(s)?'Client footage':staffShot(s)?`${shotOf(s)}${pt('shoot')}`:'Me';
  const ed=staffEdit(s)?`${editOf(s)}${pt('edit')}`:'Me';
  const bills=invoices.filter(i=>(i.jobIds||[]).includes(s.id));
  const docs=ex.reduce((a,e)=>a+(e.docs||[]).length,0),tot=jobTotal(s);
  const facts=[['Shoot',sh,staffShot(s)&&feeOwed(s,'shoot')],...(isShootOnly(s)?[]:[['Editing',ed,staffEdit(s)&&feeOwed(s,'edit')]]),['Billing',billText(s)+(s.custom?' (separate)':'')],
   (()=>{const du=dueOf(s),dn=doneOf(s),t=today();if(dn){const l=du?daysBetween(du,dn):0;return ['Delivery',`Delivered ${fmt(dn)}${du?l>0?` · ${l} day${l===1?'':'s'} late`:' · on time':''}`]}if(!du)return null;const l=daysBetween(du,t);return ['Delivery',`Due ${fmt(du)}${l>0?` · ${l} day${l===1?'':'s'} late`:l===0?' · today':-l<=(+B().soonDays||7)?` · in ${-l} day${l===-1?'':'s'}`:''}`,l>0?'late':-l<=(+B().soonDays||7)?'soon':'']})(),
   s.footage&&['Footage',s.footage+(s.footPath?' · '+s.footPath:'')],
   exT&&['Expenses',`${inr(exT)} · ${[...new Set(ex.map(e=>e.type))].join(', ')}${docs?` · ${docs} doc${docs===1?'':'s'}`:''}`],
   !isMonthly(s)&&tot&&['Received',`${inr(num(s.got))} of ${inr(tot)}${num(s.got)<tot-0.009?` · balance ${inr(tot-num(s.got))}`:''}`]].filter(Boolean);
  const ph=receipts.filter(r=>(r.allocs||[]).some(a=>a.j===s.id)).map(r=>({d:r.date,a:r2((r.allocs||[]).filter(a=>a.j===s.id).reduce((x,a)=>x+num(a.amt),0)),t:`${r.mode}${r.ref?' '+r.ref:''} · ${r.no}`})).sort((a,b)=>a.d.localeCompare(b.d));
  const early=r2(num(s.got)-ph.reduce((x,p)=>x+p.a,0));if(early>0.009)ph.unshift({d:s.paidOn||'',a:early,t:'recorded on the job'});
  const owe=staffOwed(s)?(staffShot(s)&&feeOwed(s,'shoot')?shotOf(s):editOf(s)):'';
  /* the one-line summary a closed card shows */
  const open=openJobs.has(s.id),cur=curOf(s.client),due=facts.find(f=>f[0]==='Delivery'),bal=r2(tot-num(s.got));
  const brief=[`<span>${d} of ${r.length} ${esc(itemWord(r))} delivered</span>`,due&&`<span class="${due[2]||''}">${esc(due[1])}</span>`,!isMonthly(s)&&tot?`<span class="${bal>0.009?'owe':''}">${bal>0.009?'Balance '+esc(payMoney(bal,cur)):esc(payMoney(tot,cur))+' received'}</span>`:''].filter(Boolean).join('');
  const [pw,pc]=payWord(s),go=nextStep(s),step=go?(go[0]?`<button type="button" class="sm next" data-a="${go[0]}"${go[2]?` data-b="${esc(go[2])}"`:''}>${esc(go[1])}</button>`:`<span class="stepw">${esc(go[1])}</span>`):'';
  const bl=bills.find(b=>live(b)&&!b.sent),more=(k,t,x='')=>go?.[0]===k?'':`<button data-a="${k}"${x}>${t}</button>`;
  return `<article class="shoot${open?' open':''}" data-id="${esc(s.id)}">
   <div class="date"><b>${dt?dt.getDate():'?'}</b><span>${dt?esc(dt.toLocaleDateString(undefined,{month:'short',year:'numeric'})):''}</span></div>
   <div>
    <div class="jsum"><div class="hd"><div><h2>${esc(s.client)}${s.project?`<span class="proj"> – ${esc(s.project)}</span>`:''}</h2><p class="meta">${esc(workLabel(s))} · ${esc(fmt(s.date))}${s.location?' · '+esc(s.location):''}</p></div>
     <div class="tags">${curOf(s.client)!=='INR'?`<span class="pay">${curOf(s.client)}</span>`:''}${isMonthly(s)&&pc!=='mon'?'<span class="pay mon">Monthly plan</span>':''}<span class="pay ${pc}">${isMonthly(s)&&pc!=='mon'?'Expenses: ':''}${esc(pw)}</span>${bills.map(b=>billNo(b,'pay bill',b.cancelled?'':b.kind==='reimb'?'Reimb. ':'Billed ')).join('')}${raiseChip(s.client)}</div></div>
     <div class="brief">${brief}<span class="steps">${step}<button type="button" class="sm ghost jtog" aria-expanded="${open}">${open?'Hide details ▴':'View details ▾'}</button></span></div></div>
    ${open?`
    ${raiseBar(s.client)}
    <dl class="facts">${facts.map(([k,v,o])=>`<div><dt>${k}</dt><dd${o?` class="${o==='late'||o==='soon'?o:'owe'}"`:''}>${esc(v)}</dd></div>`).join('')}</dl>
    ${ph.length?`<div class="phist"><b>Amount received</b>${ph.map((x,i)=>`<span>${i+1}. ${esc(x.d?fmt(x.d):'Earlier')} · ₹${esc(inr(x.a))} · ${esc(x.t)}</span>`).join('')}</div>`:''}
    <div class="progrow"><div class="prog"><i style="width:${r.length?Math.round(d/r.length*100):0}%"></i></div><span class="pl">${d} of ${r.length} ${itemWord(r)} delivered${oneKind(r)?'':` (${itemSum(r)})`}</span></div>
    ${r.length?`<ul class="reels">${r.map(x=>`<li><span class="rn">${esc(x.name)}${x.paid?'<span class="rp">paid</span>':num(x.paidAmt)?`<span class="rp part">part paid ${esc(x.paidAmt)}</span>`:''}</span>${!x.delivered&&x.due?`<span class="${x.due<today()?'owe':'hint'}">due ${esc(fmt(x.due))}</span>`:''}${x.delivered?`<span class="done">Delivered ${esc(fmt(x.delivered))}</span>`:iStage(x)==='completed'?`<span><span class="edit cmp">Completed</span> <button data-a="deliver" data-r="${esc(x.id)}">Delivered today</button></span>`:x.stage==='editing'?`<span><span class="edit">Editing</span> <button data-a="completed" data-r="${esc(x.id)}">Completed</button> <button data-a="deliver" data-r="${esc(x.id)}">Delivered today</button></span>`:`<span><span class="pend">${isShootOnly(s)?'Pending':'To edit'}</span> ${isShootOnly(s)?'':`<button data-a="editing" data-r="${esc(x.id)}">Start editing</button> `}<button data-a="deliver" data-r="${esc(x.id)}">Delivered today</button></span>`}${revHtml(x,s)}</li>`).join('')}</ul>`:''}
    ${s.notes?`<p class="notes">${esc(s.notes)}</p>`:''}
    <div class="sa"><button data-a="edit">Edit</button><button data-a="dup">Duplicate</button>${raiseItem(s)?more('bill','Create bill'):''}${bl?more('send','Send bill',` data-b="${esc(bl.id)}"`):''}${jobDue(s)?more('receipt','Record receipt'):''}${owe?`<button data-a="staffpay" data-n="${esc(owe)}">Pay ${esc(owe)}</button>`:''}<button data-a="del" class="danger">${armed===s.id?'Tap again to delete':'Delete'}</button></div>`:''}
   </div></article>`}).join('')+(more>0?`<button type="button" id="lmore">Show ${Math.min(100,more)} more (${more} not shown)</button>`:'');
}

/* ids of the job cards that are open on the Jobs page */
var openJobs=new Set();
