/* ---------- search everything ---------- */
const srNorm=s=>String(s??'').toLowerCase();
function srFind(q){const t=srNorm(q).trim();if(!t)return [];const words=t.split(/\s+/),amt=num(t.replace(/[₹,]/g,''));
 const hit=(...f)=>{const h=srNorm(f.join(' '));return words.every(w=>h.includes(w))||(amt>0&&f.some(x=>typeof x==='number'||/^[\d.,]+$/.test(String(x))?num(x)===amt:false))};
 const out=[],add=(type,title,sub,go,client)=>out.push({type,title,sub,go,client});
 for(const p of profiles)if(hit(p.name,p.billName,p.contact,p.phone,p.email,p.city,p.gstin,p.pan,p.notes))add('Client',p.name,[p.contact,p.phone,p.city].filter(Boolean).join(' · '),()=>{showView('clients');$('#cdlg').open||$('#cdlg').showModal();const e=$('#cq');e.value=p.name;e.dispatchEvent(new Event('input',{bubbles:true}))},p.name);
 for(const s of shoots)if(hit(s.client,s.project,s.location,s.notes,s.date,fmt(s.date),s.amount,s.shotBy,s.editedBy,...(s.reels||[]).map(r=>r.name)))add('Job',`${s.client||''}${s.project?' – '+s.project:''}`,`${fmt(s.date)} · ${workLabel(s)}${num(s.amount)?' · ₹'+inr(num(s.amount)):''}${s.location?' · '+s.location:''}`,()=>{showView('jobs');const e=$('#q');e.value=s.client||'';e.dispatchEvent(new Event('input',{bubbles:true}))},s.client);
 for(const i of invoices)if(hit(i.no,i.client,i.to?.name,i.total,i.date,fmt(i.date),i.notes))add(i.kind==='cn'?'Credit note':'Bill',`${i.no} · ${i.client||''}`,`${fmt(i.date)} · ₹${inr(num(i.total))}${i.cancelled?' · cancelled':''}`,()=>$('#bills').click(),i.client);
 for(const r of receipts)if(hit(r.no,r.client,r.amount,r.ref,r.note,r.date,fmt(r.date),r.mode))add('Receipt',`${r.no} · ${r.client||''}`,`${fmt(r.date)} · ${money(r.amount,r.cur)}${r.tds?' + TDS '+inr(r.tds):''}`,()=>$('#pays').click(),r.client);
 for(const q of quotes)if(hit(q.no,q.client,q.project,q.total,q.date))add('Quotation',`${q.no} · ${q.client||''}`,`${fmt(q.date)} · ₹${inr(num(q.total))} · ${q.status||''}`,()=>$('#quo').click(),q.client);
 for(const l of leads)if(hit(l.name,l.contact,l.phone,l.email,l.city,l.need,l.source,l.notes))add('Lead',l.name,[l.phone,l.need].filter(Boolean).join(' · '),()=>{showView('leads');const e=$('#lq');e.value=l.name;e.dispatchEvent(new Event('input',{bubbles:true}))});
 for(const c of costs)if(hit(c.desc,c.cat,c.amount,c.date,fmt(c.date),c.mode))add('Expense',`${c.cat||'Expense'}${c.desc?' – '+c.desc:''}`,`${fmt(c.date)} · ₹${inr(num(c.amount))}`,()=>$('#paid').click());
 for(const v of staffPays)if(hit(v.no,v.name,v.amount,v.ref,v.note,v.date,fmt(v.date)))add('Staff payment',`${v.no} · ${v.name}`,`${fmt(v.date)} · ₹${inr(num(v.amount))}`,()=>$('#paid').click());
 for(const n of staff)if(hit(n))add('Employee',n,'',()=>{showView('team')});
 return out}
let srRes=[];
/* the bill reminder is on the first result of each client only */
function drawSearch(){const q=$('#srq').value,had=new Set(),chip=c=>{const k=(c||'').trim().toLowerCase();if(!k||had.has(k))return '';had.add(k);return raiseChip(c)};srRes=srFind(q);$('#srhint').hidden=!!q.trim();
 $('#srlist').innerHTML=q.trim()?(srRes.length?srRes.slice(0,60).map((x,i)=>`<li><span><span class="hint">${esc(x.type)}</span> <b>${strike(x.title)}</b> <span class="hint">${esc(x.sub)}</span> ${chip(x.client)}</span><span class="acts"><button type="button" data-sg="${i}">Open</button></span></li>`).join('')+(srRes.length>60?`<li><span class="hint">${srRes.length-60} more. Type a little more to narrow it down.</span></li>`:''):'<li><span class="hint">Nothing found.</span></li>'):''}
const srOpen=()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}$('#srdlg').open?$('#srq').focus():($('#srdlg').showModal(),$('#srq').value='',drawSearch(),setTimeout(()=>$('#srq').focus(),50))};
$('#srb').addEventListener('click',srOpen);$('#srq').addEventListener('input',drawSearch);
$('#srlist').addEventListener('click',e=>{const b=e.target.closest('[data-sg]');if(!b)return;const x=srRes[+b.dataset.sg];x&&x.go()});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();srOpen()}});

