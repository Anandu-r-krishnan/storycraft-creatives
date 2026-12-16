/* ---------- collect payments: who owes, how late, one-click reminders ---------- */
const remKey=c=>'rem:'+c.trim().toLowerCase();
const remOf=c=>{try{return JSON.parse(business[remKey(c)]||'null')||{}}catch(e){return {}}};
const overdueOf=(c,it)=>{const o=(it||owedItems(c)).filter(x=>!x.ub).map(x=>owedDue(c,x)).filter(Boolean).sort()[0];return o?Math.max(0,daysBetween(o,today())):0};
/* what a client owes by how many days it is late: not due yet, 1 to 30, 31 to 60, over 60, and work not billed yet */
const AGES=['Not due yet','1–30 days late','31–60 days late','Over 60 days late','Not billed yet'];
function ageOf(c,it){const o=[0,0,0,0,0];for(const x of it||owedItems(c)){const u=owedDue(c,x),d=u?daysBetween(u,today()):0,i=x.ub?4:d<=0?0:d<=30?1:d<=60?2:3;o[i]=r2(o[i]+x.amt)}return o}
function drawAges(rows){const A=rows.map(x=>({c:x.c,t:x.t,a:ageOf(x.c,x.it)})),ks=AGES.map((_,i)=>i).filter(i=>i<4||A.some(x=>x.a[4]>0.009)),cell=(v,c,i)=>`<td class="n${i>0&&i<4&&v>0.009?' bad':''}">${v>0.009?esc(c?cmoney(v,c):'₹'+inr(v)):'–'}</td>`;
 $('#cpage').innerHTML=A.length?`<table class="ages"><thead><tr><th>Client</th>${ks.map(i=>`<th class="n">${AGES[i]}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${A.map(x=>`<tr><td>${esc(x.c)}</td>${ks.map(i=>cell(x.a[i],x.c,i)).join('')}<td class="n"><b>${esc(cmoney(x.t,x.c))}</b></td></tr>`).join('')}${A.length>1?`<tr><td><b>Total</b></td>${ks.map(i=>cell(r2(A.reduce((a,x)=>a+cInr(x.a[i],x.c),0)),'',i)).join('')}<td class="n"><b>₹${esc(inr(r2(A.reduce((a,x)=>a+cInr(x.t,x.c),0))))}</b></td></tr>`:''}</tbody></table>`:''}
async function noteRem(c){const r=remOf(c),nb={...business,[remKey(c)]:JSON.stringify({on:today(),n:(r.n||0)+1})};
 await commit({meta:{base:metaBase(),mine:{business:nb,staff:[...staff],biz,plans:plans.map(x=>({...x})),salaries:salaries.map(x=>({...x}))}}});if(view==='collect')drawCollect()}
/* the buttons that remind a client: WhatsApp and email with the message filled in, or copy it */
function remBtns(c){const p=profOf(c),txt=encodeURIComponent(reminderText(c)),wa=waNum(p?.phone),em=(p?.email||'').trim();
 return `${wa?`<a class="btn" target="_blank" rel="noopener" data-cr="${esc(c)}" href="https://wa.me/${wa}?text=${txt}">WhatsApp</a>`:''}${em?`<a class="btn" target="_blank" rel="noopener" data-cr="${esc(c)}" href="https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(em)}&su=${encodeURIComponent('Payment reminder from '+(B().legal||biz))}&body=${txt}">Email</a>`:''}<button type="button" data-cc="${esc(c)}">Copy message</button>`}
const waNum=v=>{const d=String(v||'').replace(/\D/g,'');return d.length===10?'91'+d:d.length>=11?d:''};
function drawCollect(){
 if(!$('#cplist'))return;const rows=clients().map(c=>{const m=clientMoney(c);return {c,it:m.it,t:m.all,m,od:m.od,p:profOf(c),r:remOf(c)}}).filter(x=>x.t>0.009).sort((a,b)=>b.od-a.od||cInr(b.m.due,b.c)-cInr(a.m.due,a.c)||cInr(b.t,b.c)-cInr(a.t,a.c));
 const late=r2(rows.reduce((a,x)=>a+cInr(ageOf(x.c,x.it).slice(1,4).reduce((y,z)=>y+z,0),x.c),0)),rd=raiseAll().l.filter(r=>r.ready);
 drawAges(rows);
 $('#cpsum').innerHTML=[['Billed, not received','₹'+inr(owedAll().due)],['Overdue','₹'+inr(late)],['Overdue clients',rows.filter(x=>x.od>0).length],!rd.length&&owedAll().open>0.009?['Not billed yet','₹'+inr(owedAll().open)]:['To bill','₹'+inr(r2(rd.reduce((a,r)=>a+cInr(r.amt,r.c),0)))]].map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('');
 const un=receipts.filter(r=>!['Client credit','Credit note'].includes(r.mode)).map(r=>({r,left:r2(num(r.amount)+num(r.tds)-(r.allocs||[]).reduce((a,x)=>a+num(x.amt),0))})).filter(x=>x.left>0.009).sort((a,b)=>(b.r.date||'').localeCompare(a.r.date||''));
 $('#cpun').innerHTML=un.length?un.map(({r,left})=>`<li><div><span><b>${esc(r.no||'')}</b> · ${esc(r.client||'')}</span><span class="hint">${esc(fmt(r.date))} · ${esc(money(left,r.cur))} not matched${owedItems(r.client||'').length?'':' · nothing is due from this client'}</span></div><span class="acts"><button type="button" data-cm="${esc(r.id)}">Match</button></span></li>`).join(''):'<li><span class="hint">Every receipt is matched.</span></li>';
 $('#cplist').innerHTML=rows.length?rows.map(x=>{if(x.it.every(y=>y.ub))return `<li><div><b>${clientLink(x.c)}</b><span class="hint">${(r=>r?`To bill ${esc(cmoney(r.amt,r.c))} · ${raiseWords(r)}`:`${esc(cmoney(x.t,x.c))} not billed yet`)(x.m.r)}</span></div><span class="acts"><button type="button" data-rb="${esc(x.c+'|'+today())}">Create bill</button></span></li>`;
  const ago=x.r.on?daysBetween(x.r.on,today()):null;
  return `<li><div><span><b>${clientLink(x.c)}</b> ${raiseChip(x.c)}</span><span class="hint">${dueWord(x.c)} ${esc(cmoney(x.m.due,x.c))} · ${x.od>0?`<b class="owe">${x.od} day${x.od===1?'':'s'} overdue</b>`:'not due yet'}${x.m.open>0.009?' · '+esc(cmoney(x.m.open,x.c))+' not billed yet':''} · ${x.r.on?`reminded ${ago===0?'today':ago+' day'+(ago===1?'':'s')+' ago'}${x.r.n>1?' ('+x.r.n+' times)':''}`:'not reminded yet'}</span></div><span class="acts">${remBtns(x.c)}</span></li>`}).join(''):'<li><span class="hint">Nobody owes you anything right now.</span></li>'}
$('#rmb').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawReminders();$('#rmdlg').showModal()});
$('#cpb').addEventListener('click',()=>{drawCollect();$('#colldlg').showModal()});
$('#cpun').addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(!b)return;const r=receipts.find(x=>x.id===b.dataset.cm);if(!r)return;openReceipt(r.client,r);
 let left=r2(num(r.amount)+num(r.tds));for(const pk of rcPicks()){if(left<=0.009)break;const i=pk.querySelector('input[type=checkbox]');if(i.checked)continue;const amt=Math.min(+i.dataset.due||0,left);if(amt>0.009){rcFill(pk,true,amt);left=r2(left-amt)}}rcLine=true;rcplan()});
$('#cplist').addEventListener('click',async e=>{if(e.target.closest('[data-rb]'))return dueClick(e);const a=e.target.closest('[data-cr]');if(a){noteRem(a.dataset.cr);return}const b=e.target.closest('[data-cc]');if(b){await copyReminder(b.dataset.cc);noteRem(b.dataset.cc)}});

