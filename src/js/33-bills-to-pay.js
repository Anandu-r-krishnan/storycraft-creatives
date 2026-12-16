/* ---------- bills to pay ---------- */
let pbEdit=null,pbArmed=null,payingPb=null;
const addMonths=(d,n)=>{const x=pd(d);if(!x)return '';const day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(day,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return iso(x)};
const pbOpen=()=>payables.filter(x=>!x.paid);
/* what has been paid on a bill is the business expenses linked to it */
const pbPaid=(x,upto)=>r2(costs.filter(c=>c.payable===x.id&&(!upto||c.date<=upto)).reduce((a,c)=>a+num(c.amount),0));
const pbLeft=x=>x.paid?0:Math.max(0,r2(num(x.amount)-pbPaid(x)));
function openPb(x){if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}pbEdit=x||null;$('#pbft').textContent=x?'Edit bill to pay':'Add a bill to pay';
 $('#pbcat').innerHTML=optList('costCats',x?.cat);$('#pbv').value=x?.vendor||'';$('#pbdesc').value=x?.desc||'';$('#pbamt').value=x?.amount||'';$('#pbdate').value=x?.date||today();$('#pbdue').value=x?.due||addDays(today(),7);$('#pbrep').value=x?.repeat||'';$('#pbno').value=x?.no||'';if(x)$('#pbcat').value=x.cat;
 $('#pbvl').innerHTML=[...new Set(payables.map(p=>p.vendor).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join('');
 $('#pbdocs').dataset.docs=JSON.stringify(x?.docs||[]);docChips($('#pbdocs'));$('#pbfdlg').showModal()}
$('#pbfrm').addEventListener('submit',async e=>{e.preventDefault();const amount=num($('#pbamt').value);if(!(amount>0)){toast('Enter the amount');return}
 const x={...(pbEdit||{}),id:pbEdit?.id||uid(),vendor:$('#pbv').value.trim(),cat:$('#pbcat').value,desc:$('#pbdesc').value.trim(),amount:String(amount),date:$('#pbdate').value||today(),due:$('#pbdue').value||today(),repeat:$('#pbrep').value,no:$('#pbno').value.trim(),docs:JSON.parse($('#pbdocs').dataset.docs||'[]'),by:me,created:pbEdit?.created||Date.now()};
 /* amount lowered to what is already paid: the bill is settled */
 const got=pbPaid(x);if(!x.paid&&got&&got>=amount-0.009){const c=costs.filter(c=>c.payable===x.id).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);x.paid={date:c.date,costId:c.id,mode:c.mode,amount:String(got)}}
 if(await commit({pb:pbEdit?{patch:x}:{add:x}})){$('#pbfdlg').close();drawPb();render();toast(pbEdit?'Bill updated':'Bill added. It will show in Due soon before it’s due.')}});
function payPb(x){if(!x)return;payingPb=x;$('#xcat').innerHTML=optList('costCats',x.cat);$('#xdate').value=today();$('#xcat').value=x.cat;$('#xdesc').value=[x.vendor,x.desc,x.no?'bill '+x.no:''].filter(Boolean).join(' – ');$('#xamt').value=String(pbLeft(x));xEdit=null;$('#xdocs').dataset.docs=JSON.stringify(pbPaid(x)?[]:x.docs||[]);docChips($('#xdocs'));$('#xdlg h3').textContent='Pay bill: '+x.vendor;xWhen(false);xPay();$('#xdlg').showModal()}
function xPay(){const x=payingPb;$('#xamtl').textContent=x?'Paying now (lower it for a part payment)':'Amount';if(!x){$('#xsum').innerHTML='';return}
 const before=pbPaid(x),now=num($('#xamt').value);paySum('#xsum',[['Bill amount',num(x.amount)],...(before?[['Paid before',before]]:[]),['Paying now',now],['Left to pay',Math.max(0,r2(num(x.amount)-before-now))]])}
$('#xamt').addEventListener('input',xPay);
$('#xdlg').addEventListener('close',()=>setTimeout(()=>{payingPb=null;xPay()},0));
function drawPb(){
 const t=today(),N=+B().soonDays||7,lim=addDays(t,N),open=pbOpen().sort((a,b)=>a.due.localeCompare(b.due)),paid=payables.filter(x=>x.paid).sort((a,b)=>b.paid.date.localeCompare(a.paid.date)),sum=l=>r2(l.reduce((a,x)=>a+pbLeft(x),0));
 const over=open.filter(x=>x.due<t),soon=open.filter(x=>x.due>=t&&x.due<=lim),later=open.filter(x=>x.due>lim),pm=paid.filter(x=>x.paid.date.slice(0,7)===t.slice(0,7));
 $('#pbsum').innerHTML=`Overdue <b class="${over.length?'owe':''}">₹${inr(sum(over))}</b> · due in ${N} days <b>₹${inr(sum(soon))}</b> · later <b>₹${inr(sum(later))}</b> · paid this month <b>₹${inr(r2(costs.filter(c=>c.payable&&(c.date||'').slice(0,7)===t.slice(0,7)).reduce((a,c)=>a+num(c.amount),0)))}</b>`;
 const rep={'1':'monthly','3':'every 3 months','12':'yearly'};
 const li=(x,tone)=>`<li><div><span><b>${esc(x.vendor)}</b>${x.desc?' – '+esc(x.desc):''} ${x.paid?`<span class="pay paid">Paid ${esc(fmt(x.paid.date))}</span>`:tone==='bad'?`<span class="pay unpaid">${daysBetween(x.due,t)} day${daysBetween(x.due,t)===1?'':'s'} overdue</span>`:''}${!x.paid&&pbPaid(x)?` <span class="pay">Part paid ₹${esc(inr(pbPaid(x)))} · left ₹${esc(inr(pbLeft(x)))}</span>`:''}</span><span class="hint">₹${esc(inr(x.amount))} · ${esc(x.cat)} · due ${esc(fmt(x.due))}${x.repeat?' · repeats '+rep[x.repeat]:''}${x.no?' · bill '+esc(x.no):''}${(x.docs||[]).length?' · 📎 '+x.docs.length:''}</span></div><span class="acts">${x.paid?'':`<button type="button" class="primary" data-pp="${esc(x.id)}">Pay</button>`}<button type="button" data-pe="${esc(x.id)}">Edit</button><button type="button" data-pd="${esc(x.id)}">${pbArmed===x.id?'Tap again':'Delete'}</button></span></li>`;
 const grp=(t2,l,tone)=>l.length?`<li class="tdsl"><b>${t2}</b></li>`+l.map(x=>li(x,tone)).join(''):'';
 $('#pblist').innerHTML=(grp('Overdue',over,'bad')+grp('Due soon',soon,'warn')+grp('Later',later,'')+grp('Paid',paid.slice(0,30),''))||'<li><span class="hint">No bills yet. Add rent, equipment EMIs, subscriptions or a freelancer’s invoice, with its due date.</span></li>';
}
$('#pbl').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawPb();$('#pbdlg').showModal()});
$('#pbnew').addEventListener('click',()=>openPb());
$('#pblist').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const x=payables.find(p=>p.id===(b.dataset.pp||b.dataset.pe||b.dataset.pd));if(!x)return;
 if(b.dataset.pp)return payPb(x);if(b.dataset.pe)return openPb(x);
 if(pbArmed!==x.id){pbArmed=x.id;drawPb();setTimeout(()=>{if(pbArmed===x.id){pbArmed=null;drawPb()}},4000);return}
 pbArmed=null;const ch={pb:{del:x.id}};const ids=[...new Set([x.paid?.costId,...costs.filter(c=>c.payable===x.id).map(c=>c.id)].filter(Boolean))];if(ids.length){const a=await askScope({title:'Also remove the expense?',text:'Payments on this bill were added to your business expenses.',opts:[['keep','Keep the expenses'],['del','Remove them too']],kind:'text',label:''});if(!a)return;if(a.mode==='del')ch.cost={del:ids}}
 if(await commit(ch)){drawPb();toast('Bill deleted')}});
let pbToldToday=false;
function pbNudge(){if(pbToldToday||!ready)return;const t=today(),od=pbOpen().filter(x=>x.due<=t);if(!od.length)return;pbToldToday=true;toast(`${od.length} bill${od.length===1?'':'s'} to pay ${od.some(x=>x.due<t)?'overdue':'due today'}: ₹${inr(r2(od.reduce((a,x)=>a+pbLeft(x),0)))}. See Bills to pay.`)}

