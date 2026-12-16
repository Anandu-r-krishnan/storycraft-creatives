/* ---------- search everything: a result opens the record itself; “Back” returns to the results ---------- */
const srNorm=s=>String(s??'').toLowerCase();
function srFind(q){const t=srNorm(q).trim();if(!t)return [];const words=t.split(/\s+/),amt=num(t.replace(/[₹,]/g,''));
 const hit=(...f)=>{const h=srNorm(f.join(' '));return words.every(w=>h.includes(w))||(amt>0&&f.some(x=>typeof x==='number'||/^[\d.,]+$/.test(String(x))?num(x)===amt:false))};
 const out=[],add=(type,title,sub,go,client,more)=>out.push({type,title,sub,go,client,more});
 /* the list the record is in, at its row */
 const row=(name,nav,sel)=>['Show in '+name,()=>{$(nav).click();focusRow(sel)}],at=(list,d,id)=>`${list} [data-${d}="${CSS.escape(id)}"]`;
 for(const n of clients()){const p=profOf(n);if(hit(n,p?.billName,p?.contact,p?.phone,p?.email,p?.city,p?.gstin,p?.pan,p?.notes))add('Client',n,p?[p.contact,p.phone,p.city].filter(Boolean).join(' · '):'No profile yet',()=>openClientPage(n),n)}
 /* the newest first */
 const byD=(l,k='date')=>l.slice().sort((a,b)=>String(b[k]||'').localeCompare(String(a[k]||'')));
 for(const s of byD(shoots))if(hit(s.client,s.project,s.location,s.notes,s.date,fmt(s.date),s.amount,s.shotBy,s.editedBy,...(s.reels||[]).map(r=>r.name)))add('Job',`${s.client||''}${s.project?' – '+s.project:''}`,`${fmt(s.date)} · ${workLabel(s)}${num(s.amount)?' · '+cmoney(num(s.amount),s.client):''}${s.location?' · '+s.location:''}`,()=>openJob(s.id),s.client);
 for(const i of byD(invoices))if(hit(i.no,i.client,i.to?.name,i.total,i.date,fmt(i.date),i.notes))add(i.kind==='cn'?'Credit note':'Bill',`${i.no} · ${i.client||''}`,`${fmt(i.date)} · ${money(i.total,i.cur)} · ${billState(i).w}`,()=>showBill(i),i.client,row('Bills','#bills',at('#ilist','view',i.id)));
 for(const r of byD(receipts))if(hit(r.no,r.client,r.amount,r.ref,r.note,r.date,fmt(r.date),r.mode))add('Receipt',`${r.no} · ${r.client||''}`,`${fmt(r.date)} · ${money(r.amount,r.cur)}${r.tds?' + TDS '+inr(r.tds):''}`,async()=>{await libs();showPreview(receiptPdf(r,await logoData()),`${r.no} · ${r.client}`,null)},r.client,row('Received','#pays',at('#rclist','view',r.id)));
 for(const q of byD(quotes))if(hit(q.no,q.client,q.project,q.total,q.date))add('Quotation',`${q.no} · ${q.client||''}`,`${fmt(q.date)} · ${money(q.total,q.cur)} · ${q.status||''}`,async()=>{await libs();showPreview(invoicePdf(q,await logoData()),`${q.no} · ${q.client}`,null)},q.client,row('Quotations','#quo',at('#qlist','qv',q.id)));
 for(const l of leads)if(hit(l.name,l.contact,l.phone,l.email,l.city,l.need,l.source,l.notes))add('Lead',l.name,[l.phone,l.need].filter(Boolean).join(' · '),()=>openLead(leadOf(l.id)));
 for(const x of byD(payables,'due'))if(hit(x.vendor,x.desc,x.cat,x.no,x.amount,x.due,fmt(x.due)))add('Bill to pay',`${x.vendor}${x.desc?' – '+x.desc:''}`,`₹${inr(num(x.amount))} · ${x.paid?'paid '+fmt(x.paid.date):'due '+fmt(x.due)}`,()=>openPb(x),'',x.paid?null:row('Bills to pay','#pbl',at('#pblist','pe',x.id)));
 for(const c of byD(costs))if(hit(c.desc,c.cat,c.amount,c.date,fmt(c.date),c.mode))add('Expense',`${c.cat||'Expense'}${c.desc?' – '+c.desc:''}`,`${fmt(c.date)} · ₹${inr(num(c.amount))}`,()=>editCost(costs.find(x=>x.id===c.id)),'',['Show in Paid',()=>showPaid(c.id,c.date)]);
 for(const v of byD(staffPays))if(hit(v.no,v.name,v.amount,v.ref,v.note,v.date,fmt(v.date)))add('Staff payment',`${v.no} · ${v.name}`,`${fmt(v.date)} · ₹${inr(num(v.amount))}`,()=>showPaid(v.id,v.date));
 for(const p of ntReady&&menuHas('notion')?ntLive():[])if(hit(ntName(p),p.link?.client,...p.blocks.map(b=>ntTxt(b.x))))add('Note',ntName(p),ntPath(p).slice(0,-1).map(ntName).join(' / '),()=>ntGo(p.id));
 for(const n of staff)if(hit(n))add('Employee',n,'',()=>openEmployees(n));
 /* what was typed stands in the name or number: those results come first */
 const rank=x=>(i=>i<0?2:i?1:0)(srNorm(x.title).indexOf(t));return out.map(x=>[rank(x),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
let srRes=[];
/* the bill reminder is on the first result of each client only */
function drawSearch(){const q=$('#srq').value,had=new Set(),chip=c=>{const k=(c||'').trim().toLowerCase();if(!k||had.has(k))return '';had.add(k);return raiseChip(c)};srRes=srFind(q);$('#srhint').hidden=!!q.trim();
 $('#srlist').innerHTML=q.trim()?(srRes.length?srRes.slice(0,60).map((x,i)=>`<li class="cli" data-sg="${i}"><button type="button" class="clb" data-sg="${i}"><span><span class="hint">${esc(x.type)}</span> <b>${strike(x.title)}</b></span><span class="hint">${esc(x.sub)}</span></button><span class="acts">${chip(x.client)}${x.more?`<button type="button" class="sm ghost" data-sm="${i}">${esc(x.more[0])}</button>`:''}</span></li>`).join('')+(srRes.length>60?`<li><span class="hint">${srRes.length-60} more. Type a little more to narrow it down.</span></li>`:''):'<li><span class="hint">Nothing found.</span></li>'):''}
const srOpen=()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}ntWarm();$('#srdlg').open?$('#srq').focus():($('#srdlg').showModal(),$('#srq').value='',drawSearch(),setTimeout(()=>$('#srq').focus(),50))};
$('#srb').addEventListener('click',srOpen);$('#srq').addEventListener('input',drawSearch);
$('#srq').addEventListener('keydown',e=>{if(e.key==='Enter'&&srRes.length){e.preventDefault();srRes[0].go()}});
$('#srlist').addEventListener('click',e=>{const m=e.target.closest('[data-sm]');if(m)return srRes[+m.dataset.sm]?.more[1]();const b=e.target.closest('[data-sg]');if(b)srRes[+b.dataset.sg]?.go()});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();srOpen()}});
