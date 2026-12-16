/* ---------- what is due ----------
   One list for two pages. Reminders: only what is due today or overdue. Due soon: all of that, and what comes in the next days. */
/* the kinds, in the order of the Reminders page: [name of its part, one, more] */
const DK={bill:['Bills to create','bill to create','bills to create'],pay:['Payments to collect','client to collect from','clients to collect from'],work:['Work to deliver','job to deliver','jobs to deliver'],shoot:['Shoots and edits','shoot or edit','shoots and edits'],rev:['Revisions','revision','revisions'],pb:['Bills to pay','bill to pay','bills to pay'],staff:['Staff to pay','person to pay','people to pay'],fu:['Follow-ups','follow-up','follow-ups'],note:['Story Notes','note reminder','note reminders']};
/* Due soon looks ahead by the Settings number of days. Its drop-down changes that for this session only */
let peek=null;
const soonN=()=>peek==null?(+B().soonDays||7):peek,soonLim=()=>peek==='all'?'9999-12-31':addDays(today(),+soonN());
const soonWords=()=>peek==='all'?'everything coming up':+soonN()===1?'next day':'next '+soonN()+' days';
/* a job in a few words: client and project, or the kind of work and its date when there is no project */
const dueName=s=>`${s.client||''} – ${s.project||workLabel(s)+', '+fmt(s.date)}`;
const nDays=(l,w)=>`${l} day${l===1?'':'s'} ${w}`,nOf=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
/* Everything due up to a day. Bills and payments: one entry for each client, with all its items. k: kind, d: its day ('' when it has none), t and s: the two lines, amt: the amount */
function dueItems(lim=soonLim()){
 const t=today(),out=[],ago=d=>daysBetween(d,t),open=id=>`<button type="button" data-dj="${esc(id)}">Open job</button>`,put=x=>out.push({...x,tone:!x.d?'warn':x.d<t?'bad':x.d===t?'warn':''});
 for(const r of raiseBy(lim)){if(r.first.quiet)continue;const more=r.items.length-r.now.length;
  put({k:'bill',d:r.first.d,c:r.c,r,t:r.c,s:`${r.ready?'Create the bill':'Bill coming up'} · ${nOf(r.now.length,'item')} · ${r.late&&r.now.length>1?'oldest ':''}${dayWords(r.first)}${r.ready&&more?` · ${more} more coming up`:''}`,amt:cmoney(r.amt,r.c),act:`<button type="button" data-rbill="${esc(r.c)}">Create bill</button>`})}
 for(const c of clients()){const l=clientMoney(c).it.filter(x=>!x.ub).map(x=>({...x,u:owedDue(c,x)})).filter(x=>x.u&&x.u<=lim).sort((a,b)=>a.u.localeCompare(b.u));if(!l.length)continue;
  const o=ago(l[0].u);put({k:'pay',d:l[0].u,c,its:l,t:c,s:`To collect · ${nOf(l.length,l.every(x=>x.bill)?'bill':'item')} · ${o>0?(l.length>1?'oldest ':'')+nDays(o,'overdue'):o===0?'due today':'due '+fmt(l[0].u)}`,amt:cmoney(r2(l.reduce((a,x)=>a+x.amt,0)),c),act:`<button type="button" data-rm="${esc(c)}">Copy reminder</button><button type="button" data-dr="${esc(c)}">Record receipt</button>`})}
 for(const s of shoots){const nm=dueName(s),who=`${staffShot(s)?' · '+shotOf(s):''}${s.location?' · '+s.location:''}`,word=isEdit(s)?'Editing starts':'Shoot';
  if(!isDone(s)&&(s.date||'')<=t){const left=(s.reels||[]).filter(r=>!r.delivered),own=left.some(r=>r.due),groups={};
   if(!left.length||!own){const du=dueOf(s);if(du)groups[du]=left}else for(const r of left)(groups[reelDue(s,r)]=groups[reelDue(s,r)]||[]).push(r);
   for(const[du,rs]of Object.entries(groups)){if(du>lim)continue;const l=ago(du),first=own?(rs.length>4?itemSum(rs):rs.map(r=>r.name).join(', '))+': delivery ':'Delivery ';
    put({k:'work',d:du,t:nm,s:`${first}${l>0?nDays(l,'late'):l===0?'due today':'due '+fmt(du)}${!own&&rs.length?` · ${rs.length} ${itemWord(rs)} to go`:''}`,act:`${rs.length===left.length?`<button type="button" data-da="${esc(s.id)}">${left.length>1?'All delivered':'Delivered'}</button>`:''}${open(s.id)}`})}
   /* a job that was planned before its day */
   if(s.date===t&&(remAt(s)||s.created&&iso(new Date(+s.created))<s.date)&&!(s.reels||[]).some(r=>r.delivered))put({k:'shoot',d:t,t:nm,s:`${word} today${who}`,act:open(s.id)})}
  /* an upcoming job, also when the day of its own reminder has come */
  if((s.date||'')>t&&(s.date<=lim||remAt(s)&&remAt(s)<=t))put({k:'shoot',d:s.date,t:nm,s:`${word} ${fmt(s.date)}${who}`,act:open(s.id)});
  if(lim>t&&revOnFor(s.client))for(const r of s.reels||[])(r.revs||[]).forEach((v,i)=>{if(!v.done)put({k:'rev',d:'',t:nm,s:`${r.name}: revision ${i+1} to do${v.req?', asked for on '+fmt(v.req):''}${v.note?' · '+v.note:''}`,act:open(s.id)})})}
 for(const x of pbOpen()){if(x.due>lim)continue;const l=ago(x.due);put({k:'pb',d:x.due,t:x.vendor,s:`Bill to pay${x.desc?' · '+x.desc:''}${pbPaid(x)?` · part paid, of ₹${inr(x.amount)}`:''} · ${l>0?nDays(l,'overdue'):l===0?'due today':'due '+fmt(x.due)}`,amt:'₹'+inr(pbLeft(x)),act:`<button type="button" data-pbp="${esc(x.id)}">Pay</button>`})}
 for(const n of names()){const d=staffDue(n).filter(x=>x.due?x.due<=lim:lim>t),a=r2(d.reduce((x,y)=>x+y.amt,0)),u=d.map(x=>x.due).filter(Boolean).sort()[0]||'';if(a>0.009){const l=u?ago(u):0;put({k:'staff',d:u,t:n,s:`Staff pay · ${nOf(d.length,'item')}${u?` · ${l>0?nDays(l,'overdue'):l===0?'due today':'due '+fmt(u)}`:''}`,amt:'₹'+inr(a),act:`<button type="button" data-ds="${esc(n)}">Pay</button>`})}}
 for(const f of followItems(lim)){const l=ago(f.d);put({k:'fu',d:f.d,t:f.t+(f.lead?' (lead)':''),s:`Follow up${f.note?': '+f.note:''} · ${l>0?nDays(l,'late'):l===0?'today':fmt(f.d)}`,act:f.lead?`<button type="button" data-dl="${esc(f.lead)}">Open lead</button>`:`<button type="button" data-tl="${esc(f.client)}">Log contact</button><button type="button" data-cpg="${esc(f.client)}">Client page</button>`})}
 for(const x of ntDue(lim))put(x);
 return out.sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||a.t.localeCompare(b.t))}
/* the kinds that Settings shows in Due soon, and those on the Reminders page */
const soonItems=()=>{const on=new Set(ordOn('soonKinds'));return dueItems().filter(x=>on.has(x.k))},remItems=()=>{const on=new Set(ordOn('remKinds'));return dueItems(today()).filter(x=>on.has(x.k))};
/* says which kinds are switched off, so that nothing seems to be missing */
const offKinds=id=>{const l=ordRead(id,B()[id]).filter(x=>!x.on).map(x=>x.n);return l.length?`<p class="hint">Not shown on this page: ${esc(l.join(', '))}. You can change this in Settings › Reminders and Due soon.</p>`:''};
const dueRow=x=>`<li class="${x.tone}"><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><span class="amt">${x.amt?`<b class="dam">${esc(x.amt)}</b>`:''}${x.act}</span></li>`;
/* late, today, coming up, without a date */
const dueParts=l=>{const t=today();return [['Late',l.filter(x=>x.d&&x.d<t),'late'],['Today',l.filter(x=>x.d===t),'today'],[soonWords().replace(/^./,x=>x.toUpperCase()),l.filter(x=>x.d>t),'in the '+soonWords()],['No date',l.filter(x=>!x.d),'without a date']]};

/* Dashboard: one line that opens */
let dueFold=false;
function drawDueCard(){const e=$('#ddue');if(!ready){e.hidden=true;return}const l=soonItems(),n=8;e.hidden=false;
 e.innerHTML=`<details class="fold"${dueFold?' open':''}><summary><h2>Due soon</h2>${l.length?dueParts(l).filter(p=>p[1].length).map(([,x,w])=>`<span class="pay ${w==='late'?'unpaid':w==='today'?'part':''}">${x.length} ${esc(peek==='all'&&w.startsWith('in the')?'coming up':w)}</span>`).join(''):`<span class="hint">Nothing is due in the ${esc(soonWords())}.</span>`}</summary>${l.length?`<ul class="led duel">${l.slice(0,n).map(dueRow).join('')}</ul>`:''}<div class="acts" style="margin-top:10px"><button type="button" class="sm" data-dupage>${l.length>n?`Open Due soon, with all ${l.length}`:'Open Due soon'}</button></div></details>`}
$('#ddue').addEventListener('toggle',e=>{dueFold=e.target.open},true);

/* Work › Due soon */
let dueKind='';
function drawDuePage(){if(!ready)return;const all=soonItems(),N=String(soonN()),days=[...new Set(['1','2','3','5','7','10','14','30',...(N==='all'?[]:[N])])].sort((a,b)=>a-b);
 $('#dudays').innerHTML=days.map(x=>`<option value="${x}">${nOf(+x,'day')}</option>`).join('')+'<option value="all">Everything</option>';$('#dudays').value=N;
 if(!all.some(x=>x.k===dueKind))dueKind='';$('#dukind').innerHTML=`<option value="">Everything (${all.length})</option>`+Object.entries(DK).map(([k,w])=>[k,w[0],all.filter(x=>x.k===k).length]).filter(x=>x[2]).map(([k,w,n])=>`<option value="${k}">${w} (${n})</option>`).join('');$('#dukind').value=dueKind;
 const l=dueParts(all.filter(x=>!dueKind||x.k===dueKind)).filter(p=>p[1].length);
 $('#dulist').innerHTML=l.map(([h,x])=>`<section class="dsec"><h4>${esc(h)} <span class="hint">(${x.length})</span></h4><ul class="led duel">${x.map(dueRow).join('')}</ul></section>`).join('')||`<p class="hint">Nothing is late, and nothing is due in the ${esc(soonWords())}.</p>`;$('#dulist').insertAdjacentHTML('beforeend',offKinds('soonKinds'))}
$('#dub').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawDuePage();$('#dudlg').showModal()});
$('#dudays').addEventListener('change',e=>{const v=e.target.value;peek=v===String(+B().soonDays||7)?null:v;drawDuePage()});
$('#dukind').addEventListener('change',e=>{dueKind=e.target.value;drawDuePage()});

/* Reminders: what is due today or overdue, by kind. Bills and payments have one card for each client */
function drawReminders(){const t=today(),l=remItems(),kinds=ordOn('remKinds'),has=k=>kinds.includes(k),by=k=>l.filter(x=>x.k===k),sum=(k,f)=>r2(by(k).reduce((a,x)=>a+f(x),0)),n=drafts().length;
 $('#rmall').classList.toggle('hide',n<2);$('#rmgo').textContent=`Check ${n} draft bills`;
 $('#rmsum').innerHTML=[has('bill')&&[B().gstReg?'To bill, with GST':'To bill','₹'+inr(sum('bill',x=>cInr(x.r.amt,x.c)))],has('pay')&&['To collect from clients','₹'+inr(sum('pay',x=>cInr(x.its.reduce((a,y)=>a+y.amt,0),x.c)))],has('work')&&['Jobs to deliver',by('work').length],(has('pb')||has('staff'))&&['To pay','₹'+inr(r2((has('pb')?pbOpen().filter(x=>x.due<=t).reduce((a,x)=>a+pbLeft(x),0):0)+(has('staff')?names().flatMap(staffDue).filter(x=>x.due&&x.due<=t).reduce((a,x)=>a+x.amt,0):0)))]].filter(Boolean).map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
 const bill=({r})=>`<li class="rmc"><div class="rmh"><div><b>${esc(r.c)}</b><span class="hint">${raiseWords(r,' to bill')}</span></div><b class="rma">${esc(cmoney(r.amt,r.c))}</b><button type="button" class="primary" data-rb="${esc(r.c+'|'+t)}">Create bill</button></div>${raiseLines(r)}</li>`;
 const pay=({c,its})=>{const o=daysBetween(its[0].u,t),m=remOf(c),g=m.on?daysBetween(m.on,t):0;return `<li class="rmc"><div class="rmh"><div><b>${esc(c)}</b><span class="hint">${nOf(its.length,its.every(x=>x.bill)?'bill':'item')} to collect · <span class="${o>0?'owe':''}">${o>0?(its.length>1?'oldest ':'')+nDays(o,'overdue'):'due today'}</span>${m.on?` · reminded ${g===0?'today':nDays(g,'ago')}`:''}</span></div><b class="rma">${esc(cmoney(r2(its.reduce((a,x)=>a+x.amt,0)),c))}</b><span class="acts">${remBtns(c)}<button type="button" class="primary" data-dr="${esc(c)}">Record receipt</button></span></div><ul class="led">${its.map(x=>{const d=daysBetween(x.u,t);return `<li><span><b>${owedName(x)}</b></span><span class="rmr"><span class="${d>0?'owe':'hint'}">${d>0?nDays(d,'overdue'):'due today'}</span><span class="amt">${esc(cmoney(x.amt,c))}</span></span></li>`}).join('')}</ul></li>`};
 $('#rmlist').innerHTML=kinds.map(k=>{const w=DK[k],x=by(k);if(!x.length)return '';return `<section class="dsec" data-k="${k}"><h4>${w[0]} <span class="hint">(${x.length})</span></h4>${k==='bill'||k==='pay'?`<ul class="emps clist">${x.map(k==='bill'?bill:pay).join('')}</ul>`:`<ul class="led duel">${x.map(dueRow).join('')}</ul>`}</section>`}).join('')||`<p class="hint">Nothing is due today and nothing is overdue. Due soon shows what comes next.</p><div class="acts"><button type="button" class="sm" data-dupage>Open Due soon</button></div>`;$('#rmlist').insertAdjacentHTML('beforeend',offKinds('remKinds'))}
function raiseBadge(){const e=$('#rmn'),l=ready?remItems():[],c=Object.entries(DK).map(([k,w])=>{const n=l.filter(x=>x.k===k).length;return n&&`${n} ${w[n===1?1:2]}`}).filter(Boolean);e.hidden=!l.length;e.textContent=l.length;e.title=c.join(', ')}

/* ---------- calendar ---------- */
/* What the calendars show from a day to a day, by kind: one list for this calendar and for the ones in Story Notes.
   k: kind, d: day, c: its colour, t: the text, and what a click opens. on: only these kinds */
function calItems(from,to,on){const t=today(),out=[],has=k=>!on||on.includes(k),put=(k,d,x)=>{if(d&&d>=from&&d<=to)out.push({k,d,...x})};
 if(has('bill')){const cd=new Set();for(const r of raiseItems()){const k=r.c+'|'+r.d;if(r.quiet||cd.has(k))continue;cd.add(k);put('bill',r.d,{c:r.d<t?'late':'plan',t:'Bill · '+r.c,rb:k})}}
 if(has('pay'))for(const c of clients())for(const u of new Set(clientMoney(c).it.filter(x=>!x.ub).map(x=>owedDue(c,x)).filter(Boolean)))put('pay',u,{c:u<t?'late':'plan',t:'Collect · '+c,cp:c});
 if(has('pb'))for(const x of pbOpen())put('pb',x.due,{c:x.due<t?'late':'pay',t:'Pay · '+x.vendor,pb:x.id});
 if(has('fu'))for(const f of followItems())put('fu',f.d,{c:f.d<t?'late':'plan',t:'Follow up · '+f.t,dl:f.lead,tl:f.client});
 for(const s of shoots){const w=isEdit(s)?'edit':'shoot';if(has(w))put(w,s.date,{c:s.date>t?'up':'',t:(isEdit(s)?'✂ ':'● ')+s.client+(s.project?' – '+s.project:''),id:s.id});if(has('work')&&!isDone(s)){const ds=new Set((s.reels||[]).filter(r=>!r.delivered).map(r=>reelDue(s,r)));if(!ds.size&&dueOf(s))ds.add(dueOf(s));for(const du of ds)put('work',du,{c:du<t?'late':'due',t:'Due · '+s.client,id:s.id})}}
 if(has('note'))for(const x of ntCalDays(from,to))put('note',x.d,{c:x.late?'late':'plan',t:x.t,ng:x.id});
 return out}
const calBtn=x=>`<button type="button" class="ev ${x.c}" ${x.ng?`data-ntgo="${x.ng}"`:x.rb?`data-rb="${esc(x.rb)}"`:x.pb?`data-pbp="${esc(x.pb)}"`:x.dl?`data-dl="${esc(x.dl)}"`:x.tl?`data-tl="${esc(x.tl)}"`:x.cp?`data-cpg="${esc(x.cp)}"`:`data-dj="${esc(x.id)}"`} title="${esc(x.t)}">${esc(x.t)}</button>`;
let calM=null;
function drawCal(){const e=$('#cal');if(!calM)calM=today().slice(0,7);
 const [y,m]=calM.split('-').map(Number),first=new Date(y,m-1,1),start=new Date(first);start.setDate(1-wkDay(first));const t=today(),ev={};
 for(const x of calItems(iso(start),iso(new Date(y,m,7))))(ev[x.d]=ev[x.d]||[]).push(x);
 let cells='';/* only the weeks that have a day of this month */
 const n=Math.ceil((wkDay(first)+new Date(y,m,0).getDate())/7)*7;for(let i=0;i<n;i++){const d=new Date(start);d.setDate(start.getDate()+i);const k=iso(d);cells+=`<div data-cday="${k}" class="dc${d.getMonth()!==m-1?' out':''}${k===t?' td':''}"><span class="dn">${d.getDate()}</span>${(ev[k]||[]).map(calBtn).join('')}<button type="button" class="evadd" data-nd="${k}" aria-haspopup="menu" aria-label="Add something on ${esc(fmt(k))}">+</button></div>`}
 e.innerHTML=`<div class="ch"><div class="mnav"><button type="button" data-cm="-1" aria-label="Previous month">‹</button><h2>${esc(mLabel(calM))}</h2><button type="button" data-cm="1" aria-label="Next month">›</button></div><span class="hint">● shoot · ✂ edit job · Due = delivery · Bill = bill to create · Collect = payment due · Pay = bill to pay · Follow up = lead or client · 📝 ⏰ = Story Notes · click a day to add something</span></div><div class="cal">${wkHeads().map(d=>`<div class="dh">${d}</div>`).join('')}${cells}</div>`}
$('#calb').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawCal();$('#caldlg').showModal()});
$('#cal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b){const c=e.target.closest('[data-cday]');if(c)calMenu(c.getBoundingClientRect(),c.dataset.cday);return}if(b.dataset.cm){let[y,m]=calM.split('-').map(Number);m+=+b.dataset.cm;if(m<1){m=12;y--}if(m>12){m=1;y++}calM=y+'-'+pad(m);drawCal();return}if(b.dataset.nd)return calMenu(b.getBoundingClientRect(),b.dataset.nd);if(b.dataset.rb||b.dataset.pbp||b.dataset.dl||b.dataset.tl||b.dataset.cpg)return dueClick(e);if(b.dataset.dj)openJob(b.dataset.dj)});

/* the buttons of all these lists */
async function dueClick(e){
 const a=e.target.closest('[data-cr]');if(a){noteRem(a.dataset.cr);return}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.cc){await copyReminder(b.dataset.cc);return noteRem(b.dataset.cc)}
 if(b.dataset.da){const s=shoots.find(x=>x.id===b.dataset.da);return s&&allDelivered(s)}
 if(b.hasAttribute('data-dupage'))return $('#dub').click();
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
['#dulist','#ddue','#owed','#rmlist'].forEach(id=>$(id).addEventListener('click',dueClick));
