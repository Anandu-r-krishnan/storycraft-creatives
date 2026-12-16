/* ---------- client page: everything about one client ---------- */
let cpName='';
function openClientPage(n){cpName=n;drawClientPage();if(!$('#cpdlg').open)$('#cpdlg').showModal()}
function drawClientPage(){const n=cpName;if(!n)return;const lc=n.toLowerCase(),p=profOf(n),x=clientSum(n),t=today();
 const js=shoots.filter(s=>(s.client||'').trim().toLowerCase()===lc).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const iv=invoices.filter(i=>(i.client||'').toLowerCase()===lc).sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no)),rc=receipts.filter(r=>(r.client||'').toLowerCase()===lc).sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no)),qs=quotes.filter(q=>(q.client||'').toLowerCase()===lc);
 $('#cpt').textContent=n;
 $('#cpacts').innerHTML=`<button type="button" data-cx="job">+ New job</button><button type="button" data-cx="pay">Record receipt</button><button type="button" data-cx="bill">Create bill</button><button type="button" data-cx="st">Statement</button><button type="button" data-cx="log">Log contact</button>${x.m.due>0.009?'<button type="button" data-cx="rm">Copy reminder</button>':''}<button type="button" data-cx="prof">${p?'Edit profile':'Add profile'}</button>`;
 const card=(k,v,c='')=>`<div><dt>${k}</dt><dd${c?` class="${c}"`:''}>${esc(v)}</dd></div>`;
 const rv=js.flatMap(s=>s.reels||[]).reduce((a,r)=>a+revCount(r).n,0);
 const sec=(t2,c,body)=>`<h4 style="margin:18px 0 6px">${t2} <span class="hint">(${c})</span></h4>${body}`;
 const tbl=(hd,rows)=>rows.length?`<div class="scroll"><table class="stack"><thead><tr>${hd.map(x=>`<th${x.startsWith('#')?' class="n"':''}>${x.replace('#','')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<p class="hint">None yet.</p>';
 const fu=clientFollow(n),fromLead=leads.find(l=>(l.client||'').toLowerCase()===lc);
 const hist=`${fu?`<p class="${fu.d<=t?'owe':'hint'}">Next follow-up: <b>${esc(fmt(fu.d))}</b>${fu.note?' · '+esc(fu.note):''}</p>`:''}${histHtml(touchesFor(n),'')}${fromLead?`<p class="hint">Came in as a lead on ${esc(fmt(fromLead.date))}${fromLead.source?' from '+esc(fromLead.source):''}. <button type="button" class="sm ghost" data-cplead="${esc(fromLead.id)}">Open lead</button></p>${stageHtml(fromLead)}`:''}`;
 $('#cpbody').innerHTML=`${p?`<p class="hint">${esc([p.contact,p.phone,p.email,[p.city,p.state].filter(Boolean).join(', '),p.gstin&&'GSTIN '+p.gstin,defText(p)&&'Default: '+defText(p)].filter(Boolean).join(' · '))}</p>`:'<p class="hint">No profile yet. Add one for billing details and a default rate.</p>'}
 ${raiseBar(n)}<dl class="cgrid">${card('Jobs',x.jobs)}${card('Items delivered',`${x.done} of ${x.reels}`)}${card('Items pending',x.pend,x.pend?'owe':'')}${rv?card('Revisions',rv):''}${card('Work value',cmoney(x.work,cpName))}${card('Billed',cmoney(x.billed,cpName))}${card('Received',cmoney(x.rcvd,cpName))}${moneyCards(n).map(k=>card(...k)).join('')}${x.cr?card('Client credit',cmoney(x.cr,cpName)):''}${curOf(cpName)!=='INR'?card('Currency',curOf(cpName)+(fxLast(curOf(cpName))?' · 1 = ₹'+fxLast(curOf(cpName)):'')):''}${card('Last job',x.last?fmt(x.last):'—')}</dl>
 ${sec('Jobs',js.length,tbl(['Date','Project','Items','Next due','#Amount','Payment',''],js.map(s=>{const r=s.reels||[],d=r.filter(z=>z.delivered).length,nd=isDone(s)?'Delivered':fmt(nextDue(s));return `<tr><td>${esc(fmt(s.date))}</td><td>${esc(s.project||workLabel(s))}</td><td>${d} of ${r.length}</td><td class="${!isDone(s)&&nextDue(s)<t?'owe':''}">${esc(nd)}</td><td class="n">${isMonthly(s)?'Plan':esc(inr(jobTotal(s)))}</td><td>${(([w,c])=>`<span class="pay ${c}">${esc(w)}</span>`)(payWord(s))}</td><td class="ta"><button type="button" class="sm" data-cj1="${esc(s.id)}">Open</button></td></tr>`})))}
 ${sec('Bills',iv.length,tbl(['Number','Date','#Total','Status',''],iv.map(i=>{const st=billState(i),go=billStep(i,st);return `<tr><td>${billNo(i)}</td><td>${esc(fmt(i.date))}</td><td class="n">${esc(inr(i.total))}</td><td><span class="pay ${st.c}">${esc(st.w)}</span>${st.left>0.009&&st.got>0.009?` <span class="hint">${esc(inr(st.left))} left</span>`:''}</td><td class="ta">${go?`<button type="button" class="sm" data-cb="${go[0]}" data-id="${esc(i.id)}">${go[1]}</button>`:''}<button type="button" class="sm" data-ci="${esc(i.id)}">Open</button></td></tr>`})))}
 ${sec('Amount received',rc.length,tbl(['Receipt','Date','Mode','#Amount',''],rc.map(r=>`<tr><td>${esc(r.no)}</td><td>${esc(fmt(r.date))}</td><td>${esc(r.mode)}${r.tds?' + TDS '+esc(inr(r.tds)):''}</td><td class="n">${esc(inr(r.amount))}</td><td class="ta"><button type="button" class="sm" data-cr="${esc(r.id)}">View</button></td></tr>`)))}
 ${qs.length?sec('Quotations',qs.length,tbl(['Number','Date','#Total','Status'],qs.map(q=>`<tr><td>${esc(q.no)}</td><td>${esc(fmt(q.date))}</td><td class="n">${esc(inr(q.total))}</td><td>${esc(q.status)}</td></tr>`))):''}${hist}`;
}
$('#cpdlg').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('close'))return;const n=cpName;
 const a=b.dataset.cx;if(a){if(a==='job'){$('#cpdlg').close();openForm(null);$('#fclient').value=n;fcFill();$('#fclient').dispatchEvent(new Event('change'));return}
  if(a==='pay')return openReceipt(n);if(a==='log')return openTouch({client:n});if(a==='bill'){$('#cpdlg').close();return openBill(n)}if(a==='st')return openStatement(n);if(a==='rm')return copyReminder(n);
  if(a==='prof'){const p=profOf(n);$('#cpdlg').close();return p?openProfile(p):openProfile(null,n)}}
 if(b.dataset.cplead)return openLead(leadOf(b.dataset.cplead));
 if(b.dataset.cj1){$('#cpdlg').close();return openJob(b.dataset.cj1)}
 if(b.dataset.ci){const i=invoices.find(x=>x.id===b.dataset.ci);if(i)showBill(i);return}
 if(b.dataset.cb){const i=invoices.find(x=>x.id===b.dataset.id);return i&&(b.dataset.cb==='redo'?makePdf('inv',i.id):b.dataset.cb==='send'?openSend(i):payBill(i))}
 if(b.dataset.cr){const r=receipts.find(x=>x.id===b.dataset.cr);if(r){await libs();showPreview(receiptPdf(r,await logoData()),`${r.no} · ${r.client}`,null)}}});

