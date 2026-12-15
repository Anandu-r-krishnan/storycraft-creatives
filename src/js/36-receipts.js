/* ---------- payment receipts ---------- */
const MODES=['UPI','Bank transfer','Cash','Cheque','Card','Other'];
const rcDue=(s,x,kind)=>kind==='reel'?r2(reelVal(s,x)-num(x.paidAmt)):r2(num(x.amount)-num(x.paidAmt));
function nextRc(){const nums=[...receipts.map(r=>r.no||''),...purgedNos().filter(n=>/^RC-/.test(n))].map(n=>parseInt(n.replace(/^\D+/,''),10)).filter(n=>!isNaN(n));return 'RC-'+pad3(nums.length?Math.max(...nums)+1:1)}
let rcTouched=false;
function openReceipt(client,edit){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 const cs=clients();if(!cs.length){toast('Add a job or a client first.');return}
 $('#rcclient').innerHTML=cs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
 if(client)$('#rcclient').value=client;
 $('#rcfx').value='';$('#rcfx').dataset.t='';rcfxFor='';
 $('#rcdate').value=today();$('#rctds').value='';$('#rcamt').value='';$('#rcref').value='';$('#rcnote').value='';$('#rcno').value=nextRc();$('#rcpdf').checked=true;rcTouched=false;rcTdsAuto=false;$('#rcusecr').checked=false;rcEdit=null;
 $('#rcdlg h3').textContent=edit?'Edit receipt '+edit.no:'Record receipt';
 if(edit){const u=applyAlloc(edit,-1);rcEdit={r:edit,ov:{jobs:new Map(u.jobs.map(x=>[x.id,x.mine])),months:u.months}};
  $('#rcclient').value=edit.client;$('#rcdate').value=edit.date;if(edit.fx){$('#rcfx').value=String(edit.fx);$('#rcfx').dataset.t='1'}$('#rcref').value=edit.ref||'';$('#rcnote').value=edit.note||'';$('#rcno').value=edit.no;$('#rcpdf').checked=!!edit.file;
  if(edit.mode!=='Client credit')$('#rcmode').value=edit.mode;}
 rcitems();
 if(edit){$('#rcusecr').checked=edit.mode==='Client credit';rcTouched=true;$('#rcamt').value=String(edit.amount);$('#rctds').value=edit.tds?String(edit.tds):'';$('#rcnote').value=(edit.note||'').replace(/\s*·?\s*TDS deducted by client: Rs\. [\d,.]+$/,'');
  for(const a of edit.allocs||[]){if(a.k==='cr'){continue}const pk=rcPicks().find(pk=>{const i=pk.querySelector('input[type=checkbox]');return i.dataset.k===a.k&&(i.dataset.j||undefined)==a.j&&(i.dataset.id||undefined)==(a.id||undefined)});
   if(pk){const cur=num(pk.querySelector('.pamt').value);rcFill(pk,true,r2(cur+num(a.amt)))}else if(a.k==='adv'&&a.j)$('#rcadv').value=a.j}
  rcLine=true;rcplan()}
 $('#pldlg').close();$('#rcdlg').showModal();
}
let rcEdit=null,rcLine=false,rcTdsAuto=false;
const tdsOn=sel=>r2(sel.filter(x=>x.k!=='exp'&&x.k!=='gst').reduce((a,x)=>a+x.amt,0)*num(B().tdsRate||10)/100);
function rcView(){const ov=rcEdit?.ov;return {J:s=>ov?.jobs.get(s.id)||s,M:k=>ov&&(k in ov.months)?(ov.months[k]||undefined):months[k]}}
const pickRow=(attrs,text,sub)=>`<div class="pick${sub?' sub':''}"><label><input type="checkbox" ${attrs}><span>${text}</span></label><input class="pamt" inputmode="decimal" aria-label="Amount for this item" placeholder="0"></div>`;
function nextMonth(m){let[y,mm]=m.split('-').map(Number);if(++mm>12){mm=1;y++}return y+'-'+pad(mm)}
function rcitems(){
 const c=$('#rcclient').value.toLowerCase(),pl=planOf(c),{J,M}=rcView();
 const jobs=shoots.filter(s=>(s.client||'').trim().toLowerCase()===c).map(J).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const out=[];rcLine=false;
 if(pl){
  const ms=monthsOf(pl),nx=nextMonth(today().slice(0,7));
  if((!pl.to||pl.to>=nx)&&!(pl.pause||'').split(',').includes(nx)&&!ms.includes(nx))ms.push(nx);
  const rows=ms.map(m=>{const k=mkey(pl.client,m),v=M(k),due=r2(feeAt(pl,m)-(v?.paid?feeAt(pl,m):num(v?.got)));return {m,k,due,got:v?.paid?0:num(v?.got)}}).filter(x=>x.due>0.009);
  if(rows.length)out.push(`<div class="jg"><div class="jh"><b>Monthly plan</b> · ${esc(inr(pl.fee))} a month</div>${rows.map(x=>pickRow(`data-k="m" data-id="${esc(x.k)}" data-due="${x.due}" data-owed="${planOwed(pl,x.m)?1:0}"`,`${esc(mLabel(x.m))}${x.m>today().slice(0,7)?' (advance)':planOwed(pl,x.m)?'':' (not billed yet)'} · due ${esc(inr(x.due))}${x.got?` (part paid ${esc(inr(x.got))})`:''}`,true)).join('')}</div>`);
 }
 for(const s of jobs){
  const items=[],bal=r2(Math.max(0,jobTotal(s)-num(s.got)));
  /* money already received on the job but not on an item (an advance) covers the first items, so a receipt never asks for more than the balance */
  const open=[...(s.reels||[]).filter(r=>!r.paid).map(r=>rcDue(s,r,'reel')),...(s.expenses||[]).filter(e=>!e.paid).map(e=>rcDue(s,e,'exp'))].reduce((a,d)=>a+Math.max(0,d),0);
  let adv=r2(open-bal);if(adv<1)adv=0;
  const less=d=>{const u=Math.min(adv,Math.max(0,d));adv=r2(adv-u);return [r2(d-u),u>0.009?` (advance covers ${esc(inr(u))})`:'']};
  for(const r of s.reels||[]){if(r.paid)continue;const [d,an]=less(rcDue(s,r,'reel'));if(d>0.009)items.push(pickRow(`data-k="reel" data-j="${esc(s.id)}" data-id="${esc(r.id)}" data-due="${d}"`,`${esc(r.name)} · ${esc(inr(d))}${num(r.paidAmt)?` (part paid ${esc(inr(r.paidAmt))})`:''}${an}${r.delivered?' · delivered '+esc(fmt(r.delivered)):''}`,true))}
  for(const e of s.expenses||[]){if(e.paid)continue;const [d,an]=less(rcDue(s,e,'exp'));if(d>0.009)items.push(pickRow(`data-k="exp" data-j="${esc(s.id)}" data-id="${esc(e.id)}" data-due="${d}"`,`Expense: ${esc(e.type)}${e.desc?' – '+esc(e.desc):''} · ${esc(inr(d))}${an}`,true))}
  if(!items.length&&bal>0.009)items.push(pickRow(`data-k="adv" data-j="${esc(s.id)}" data-id="" data-due="${bal}"`,`Job balance · ${esc(inr(bal))}`,true));
  if(items.length)out.push(`<div class="jg"><div class="jh"><b>${esc(fmt(s.date))}</b> · ${esc(s.project||workLabel(s))} · balance ${esc(inr(bal))}${billedIn(s.id)?' · on '+esc(billedIn(s.id).no):''} <button type="button" class="jall" data-j="${esc(s.id)}">Pay whole job</button></div>${items.join('')}</div>`);
 }
 {const g=gstOpen(c,rcEdit?.r.id);if(g.length)out.push(`<div class="jg"><div class="jh"><b>GST on bills</b></div>${g.map(({i,due,got})=>{const one=[...(i.jobIds||[]),...(i.monthKeys||[])];return pickRow(`data-k="gst" data-id="${esc(i.id)}"${one.length===1?` data-for="${esc(one[0])}"`:''} data-due="${due}"`,`GST on ${esc(i.no)} · ${esc(inr(due))}${got?` (part paid ${esc(inr(got))})`:''} · bill of ${esc(fmt(i.date))}`,true)}).join('')}</div>`)}
 raiseSlot('#rcrb',rcEdit?'':$('#rcclient').value);
 $('#rcitems').innerHTML=out.join('')||'<p class="hint">Nothing unpaid for this client. The amount will be kept as client credit, or as an advance on the job you choose below.</p>';
 $('#rcadv').innerHTML='<option value="">Client credit (use on a later job, bill or month)</option>'+jobs.map(s=>`<option value="${esc(s.id)}">Advance on ${esc(fmt(s.date))} · ${esc(s.project||workLabel(s))}</option>`).join('');
 const cr=clientCredit(c)+(rcEdit?-(rcEdit.r.allocs||[]).filter(a=>a.k==='cr').reduce((a,x)=>a+Number(x.amt||0),0):0);
 $('#rccrrow').classList.toggle('hide',!(cr>0.009));$('#rccrtxt').textContent=`Pay from client credit (${cmoney(cr,$('#rcclient').value)} available, no new money received)`;$('#rccrrow').dataset.cr=cr;
 rcplan();rcfxSync();
}
/* the list again, after a bill was made from this window: what was ticked or typed is kept */
function rcAgain(){const key=i=>[i.dataset.k,i.dataset.j,i.dataset.id].join('|'),box=p=>p.querySelector('input[type=checkbox]'),was=new Map(rcPicks().filter(p=>box(p).checked).map(p=>[key(box(p)),num(p.querySelector('.pamt').value)])),typed=rcTouched,a=$('#rcamt').value,t=$('#rctds').value,line=rcLine;
 rcitems();$('#rctds').value=t;if(typed){rcTouched=true;$('#rcamt').value=a}
 if(typed&&!line)rcSpread(r2(num(a)+num(t)),false);else{for(const p of rcPicks())if(was.has(key(box(p))))rcFill(p,true,was.get(key(box(p))));rcLine=was.size>0}rcplan()}
const rcPicks=()=>[...document.querySelectorAll('#rcitems .pick')];
const rcLater=pk=>pk.querySelector('input[type=checkbox]').dataset.owed==='0';
function rcFill(pk,on,amt){const i=pk.querySelector('input[type=checkbox]'),a=pk.querySelector('.pamt');i.checked=on;a.value=on?String(r2(amt??+i.dataset.due)):''}
function rcPick(test){for(const pk of rcPicks()){const i=pk.querySelector('input[type=checkbox]');if(test(i))rcFill(pk,true)}rcTouched=false;rcLine=rcsel().length>0;rcplan()}
function rcsel(){return rcPicks().map(pk=>{const e=pk.querySelector('input[type=checkbox]'),a=num(pk.querySelector('.pamt').value);return e.checked&&a>0?{k:e.dataset.k,j:e.dataset.j||undefined,id:e.dataset.id||undefined,due:+e.dataset.due,amt:r2(Math.min(a,+e.dataset.due)),over:a>+e.dataset.due+0.009,label:pk.querySelector('span').textContent.split(' · ')[0]}:null}).filter(Boolean)}
/* receipts in another currency: the INR value uses that day's rate (editable, e.g. to match what your bank credited) */
let rcfxFor='';
function rcfxSync(){const c=$('#rcclient').value,k=curOf(c),on=k!=='INR';$('#rcfxrow').classList.toggle('hide',!on);if(!on)return;
 $('#rcfxl').textContent=`Exchange rate on the receipt date (1 ${k} in INR)`;const r=num($('#rcfx').value),a=num($('#rcamt').value);
 $('#rcfxh').textContent=r?(a?`${k} ${fmtIn(a,k)} = ₹${inr(a*r)} received in INR`:`1 ${k} = ₹${r}`):'Getting the rate… you can also type it.';
 const want=k+'|'+($('#rcdate').value||today());if(rcfxFor!==want&&!$('#rcfx').dataset.t){rcfxFor=want;fxGet(k,$('#rcdate').value||today()).then(v=>{if(rcfxFor!==want||$('#rcfx').dataset.t)return;$('#rcfx').value=v?String(v):'';if(!v)$('#rcfxh').textContent='Couldn’t get the rate (offline?). Type it from your bank statement.';else rcfxSync()})}}
function rcplan(){
 const sel=rcsel(),sum=r2(sel.reduce((a,x)=>a+x.amt,0));
 if(rcTdsAuto){const t=tdsOn(sel);$('#rctds').value=t?String(t):''}
 if(!rcTouched)$('#rcamt').value=sum?String(r2(sum-num($('#rctds').value))):'';
 const total=r2(num($('#rcamt').value)+num($('#rctds').value)),left=r2(total-sum),cr=$('#rcusecr').checked;
 const cur=curOf($('#rcclient').value),fin=r2(rcPicks().filter(pk=>!rcLater(pk)).reduce((a,pk)=>a+(+pk.querySelector('input[type=checkbox]').dataset.due||0),0)),ahead=r2(rcPicks().filter(rcLater).reduce((a,pk)=>a+num(pk.querySelector('.pamt').value),0)),tds=num($('#rctds').value);
 paySum('#rcsum',[['Final amount (all due)',fin,cur],...(rcLine&&sel.length?[['Ticked for this receipt',r2(sel.reduce((a,x)=>a+x.due,0)),cur]]:[]),...(tds?[['TDS',tds,cur]]:[]),[cr?'From client credit':'Paying now',num($('#rcamt').value),cur],['Left to pay',Math.max(0,r2(fin-Math.max(0,total-ahead))),cur]]);
 $('#rcadvrow').classList.toggle('hide',!(left>0.009)||cr);
 const full=sel.filter(x=>x.amt>=x.due-0.009).map(x=>x.label),part=sel.filter(x=>x.amt<x.due-0.009).map(x=>`${x.label} (${inr(x.amt)} of ${inr(x.due)})`);
 const adv=$('#rcadv');
 $('#rcinfo').textContent=[full.length&&'Fully pays: '+full.join(', '),part.length&&'Part pays: '+part.join(', '),sel.some(x=>x.over)&&'An item amount was more than its balance, so only the balance is used.',left>0.009&&(cr?'When paying from client credit, choose items for the whole amount.':`${inr(left)} extra goes to: ${adv.options[adv.selectedIndex]?.text||'client credit'}.`),left<-0.009&&`The items add up to ${inr(sum)}, which is more than the amount received.`].filter(Boolean).join(' · ')||'Choose what this receipt is for, or type the amount received.';
}
/* spread an amount over all items, oldest first */
function rcSpread(total,onlyChecked){let left=r2(total);for(const pk of rcPicks().sort((a,b)=>rcLater(a)-rcLater(b))){if(onlyChecked&&!pk.querySelector('input[type=checkbox]').checked)continue;const d=+pk.querySelector('input[type=checkbox]').dataset.due,a=r2(Math.min(left,d));rcFill(pk,onlyChecked||a>0.009,a);left=r2(left-a)}}
/* apply (sign 1) or undo (sign -1) a receipt's allocations to jobs and months */
function applyAlloc(rc,sign){
 const changes=new Map(),mset={};
 const job=id=>{if(!changes.has(id)){const s=shoots.find(x=>x.id===id);if(s)changes.set(id,{base:s,mine:JSON.parse(JSON.stringify(s))})}return changes.get(id)?.mine};
 for(const a of rc.allocs||[]){
  if(a.k==='m'){const pl=planOf(rc.client),v={...(months[a.id]||{})},got=r2(num(v.got&&!v.paid?v.got:v.paid?feeAt(pl,a.id.split('|')[1]):0)+sign*a.amt);
   mset[a.id]=got>=num(feeAt(pl,a.id.split('|')[1]))-0.009?{paid:true,paidOn:rc.date,got:String(got),by:me,receipt:rc.no}:got>0.009?{paid:false,got:String(got),by:me}:null;continue}
  const s=job(a.j);if(!s)continue;
  s.got=String(Math.max(0,r2(num(s.got)+sign*a.amt)));
  if(a.k==='reel'||a.k==='exp'){const list=a.k==='reel'?s.reels:s.expenses,x=(list||[]).find(y=>y.id===a.id);
   if(x){x.paidAmt=String(Math.max(0,r2(num(x.paidAmt)+sign*a.amt)));const due=a.k==='reel'?reelVal(s,x):num(x.amount);x.paid=num(x.paidAmt)>=due-0.009?(sign>0?rc.date:x.paid||rc.date):''}}
  s.pay=statusOf(num(s.got),jobTotal(s));if(sign>0)s.paidOn=rc.date;
 }
 return {jobs:[...changes.entries()].map(([id,c])=>({id,base:c.base,mine:c.mine})),months:mset};
}
function receiptPdf(rc,logo){
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),b=rc.from,p=rc.to||{},tc=hexRgb(b.color);
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95);
 if(logo){const h=86,w=logo.w/logo.h*h;doc.addImage(logo.url,'PNG',34,20,w,h)}
 doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(...tc);doc.text('PAYMENT RECEIPT',W-40,52,{align:'right'});
 doc.setFontSize(10);[['Receipt no',rc.no],['Date',fmt(rc.date)]].forEach(([l,v],i)=>{doc.setFont('helvetica','normal');grey();doc.text(l+':',W-140,72+i*14,{align:'right'});doc.setFont('helvetica','bold');ink();doc.text(T(v),W-40,72+i*14,{align:'right'})});
 let y=124;doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...tc);doc.text('RECEIVED FROM',40,y);doc.text('RECEIVED BY',W/2+10,y);
 doc.setFontSize(10);ink();doc.text(T(p.billName||p.name||rc.client),40,y+15);doc.text(T(b.legal||rc.biz),W/2+10,y+15);
 doc.setFont('helvetica','normal');grey();[p.gstin&&'GSTIN: '+p.gstin,p.pan&&'PAN: '+p.pan].filter(Boolean).forEach((l,i)=>doc.text(T(l),40,y+29+i*13));[b.gstin&&'GSTIN: '+b.gstin,b.pan&&'PAN: '+b.pan].filter(Boolean).forEach((l,i)=>doc.text(T(l),W/2+10,y+29+i*13));
 y+=70;doc.setFillColor(240,248,249);doc.roundedRect(40,y,W-80,62,6,6,'F');
 const K=rc.cur||'INR',fm=v=>fmtIn(v,K);
 doc.setFont('helvetica','bold');doc.setFontSize(18);ink();doc.text(K+' '+fm(rc.amount),56,y+26);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();doc.text(doc.splitTextToSize(T(amountWords(rc.amount,K)),W-130)[0],56,y+44);
 doc.text(T(`Paid by ${rc.mode}${rc.ref?' · Ref: '+rc.ref:''}`),W-56,y+26,{align:'right'});
 y+=82;
 const rows=itemRuns(rc.allocs||[],a=>a.label||'Advance',a=>[a.k,a.j,num(a.amt)].join('|')).map(({x:a,label,items})=>[T(label+(items.length>1?` (${items.length} × ${fm(a.amt)})`:'')),T(a.jobLabel||''),fm(r2(items.reduce((t,i)=>t+num(i.amt),0)))]);
 doc.autoTable({startY:y,head:[['Payment towards','Job','Amount']],body:rows,margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:6},headStyles:{fillColor:tc,textColor:255,fontStyle:'bold'},columnStyles:{2:{halign:'right',cellWidth:90}},didParseCell:c=>{if(c.section==='head'&&c.column.index===2)c.cell.styles.halign='right'},
  foot:[['Total received','',fm(rc.amount)]],footStyles:{fillColor:[240,248,249],textColor:[21,22,26],fontStyle:'bold',halign:'right'}});
 y=doc.lastAutoTable.finalY+20;doc.setFontSize(10);ink();
 if(rc.balance!=null){doc.setFont('helvetica','bold');doc.text(T(`Balance still due from ${rc.client}: ${K} ${fm(rc.balance)}`),40,y);y+=18}
 if(K!=='INR'&&num(rc.fx)){doc.setFont('helvetica','normal');grey();doc.text(T(`Exchange rate on ${fmt(rc.date)}: 1 ${K} = INR ${num(rc.fx)} · value INR ${inr(rc.amount*num(rc.fx))}`),40,y);y+=18}
 if(rc.note){doc.setFont('helvetica','normal');grey();doc.splitTextToSize(T(rc.note),W-80).forEach(s=>{doc.text(s,40,y);y+=13});y+=6}
 doc.setFont('helvetica','bolditalic');doc.setFontSize(11);ink();doc.text(T(`Thank you for your payment!`),40,y+20);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.text(T('For '+(b.legal||rc.biz)),W-40,y+20,{align:'right'});sigDraw(doc,W-40,y+24,130,28);doc.text('Authorised signatory',W-40,y+60,{align:'right'});
 doc.setFontSize(8);doc.setTextColor(150);doc.text(`${T(rc.no)} · This is a computer-generated receipt.`,W/2,H-24,{align:'center'});
 return doc;
}
const clientBalance=c=>r2(shoots.filter(s=>(s.client||'').trim().toLowerCase()===c.toLowerCase()).reduce((a,s)=>a+Math.max(0,jobTotal(s)-num(s.got)),0)+dueMonths().filter(x=>x.p.client.toLowerCase()===c.toLowerCase()).reduce((a,x)=>a+feeAt(x.p,x.m)-num(months[mkey(x.p.client,x.m)]?.got),0)+gstOpen(c).reduce((a,x)=>a+x.due,0));
$('#rcfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const useCr=$('#rcusecr').checked&&!$('#rccrrow').classList.contains('hide');
 const tds=num($('#rctds').value),amount=r2(num($('#rcamt').value)+tds),sel=rcsel(),sum=r2(sel.reduce((a,x)=>a+x.amt,0)),left=r2(amount-sum),adv=$('#rcadv').value,c=$('#rcclient').value,old=rcEdit?.r;
 const no=$('#rcno').value.trim()||nextRc();
 if(!(amount>0)){toast('Enter the amount received');return}
 if(tds&&$('#rcusecr').checked){toast('TDS can’t be used when paying from client credit');return}
 if(left<-0.009){toast('The item amounts add up to more than the amount received');return}
 if(useCr){const cr=+$('#rccrrow').dataset.cr||0;if(amount>cr+0.009){toast('Only '+inr(cr)+' client credit is available');return}if(left>0.009){toast('When paying from client credit, choose items for the whole amount');return}}
 if(receipts.some(r=>r.no===no&&r.id!==old?.id)){toast('Receipt number '+no+' is already used');return}
 const rk=curOf(c),rfx=num($('#rcfx').value);if(rk!=='INR'&&!useCr&&!(rfx>0)){toast('Enter the exchange rate for '+rk+' first');$('#rcfx').focus();return}
 const raw=sel.map(x=>({k:x.k,j:x.j,id:x.id,amt:x.amt}));
 if(left>0.009)raw.push(adv?{k:'adv',j:adv,amt:left}:{k:'cr',amt:left});
 if(useCr)raw.push({k:'cr',amt:-r2(amount)});
 $('#rcgo').disabled=true;
 try{
  if(old){const u=applyAlloc(old,-1);if(!await commit({jobs:u.jobs,monthsSet:u.months,rcpt:{del:old.id}}))return}
  const allocs=raw.map(a=>{const s=shoots.find(x=>x.id===a.j),it=a.k==='reel'?s?.reels?.find(r=>r.id===a.id):a.k==='exp'?s?.expenses?.find(x=>x.id===a.id):null;
   return {...a,label:a.k==='m'?'Monthly plan – '+mLabel(a.id.split('|')[1]):a.k==='reel'?it?.name:a.k==='exp'?'Expense: '+it?.type+(it?.desc?' – '+it.desc:''):a.k==='gst'?'GST on bill '+(invoices.find(i=>i.id===a.id)?.no||''):a.k==='cr'?(a.amt>0?'Client credit (kept for later)':'Paid from client credit'):s&&a.amt>=jobTotal(s)-num(s.got)-0.009?'Job balance':'Advance',jobLabel:s?fmt(s.date)+' · '+(s.project||workLabel(s)):''}});
  const rc={...(rk!=='INR'?{cur:rk,fx:rfx||fxLast(rk)}:{}),id:old?.id||uid(),no,date:$('#rcdate').value||today(),client:c,amount:r2(amount-tds),tds:tds||undefined,mode:useCr?'Client credit':$('#rcmode').value,ref:$('#rcref').value.trim(),note:[$('#rcnote').value.trim().replace(/\s*·?\s*TDS deducted by client: Rs\. [\d,.]+$/,''),tds?`TDS deducted by client: Rs. ${inr(tds)}`:''].filter(Boolean).join(' · '),allocs,from:{...B()},to:profOf(c)?{...profOf(c)}:{name:c},biz,by:me,created:old?.created||Date.now(),...(old?{edited:Date.now(),editedBy:me,history:[...(old.history||[]),{at:Date.now(),by:me,amount:old.amount,date:old.date,mode:old.mode,allocs:old.allocs}]}:{})};
  const ap=applyAlloc(rc,1);
  if(!await commit({jobs:ap.jobs,monthsSet:ap.months,rcpt:{add:rc}}))return;
  rc.balance=clientBalance(c);
  if($('#rcpdf').checked){
   await libs();rc.file=(rc.no+' '+c).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
    {const sg=await askSig('receipt '+rc.no);pdfSig=sg||null;if(sg)rc.signed=true}
    let path;try{path=await saveFile('receipts',rc.file,receiptPdf(rc,await logoData()).output('datauristring').split(',')[1])}finally{pdfSig=null}
   await commit({rcpt:{patch:{id:rc.id,file:rc.file,balance:rc.balance,redo:false}}});
   desk.shell.openPath(path).catch(()=>{});
  }
  $('#rcdlg').close();toast(old?`Receipt ${rc.no} updated`:`Receipt ${rc.no} of ${money(amount,rc.cur)} recorded`);rcEdit=null;
 }catch(err){toast('Could not save the receipt: '+err.message)}
 finally{$('#rcgo').disabled=false}
});
$('#rcclient').addEventListener('change',()=>{rcTouched=false;rcTdsAuto=false;$('#rctds').value='';$('#rcfx').value='';$('#rcfx').dataset.t='';rcitems()});
$('#rcdate').addEventListener('change',()=>{if(!$('#rcfx').dataset.t)$('#rcfx').value='';rcfxSync()});
$('#rcfx').addEventListener('input',()=>{$('#rcfx').dataset.t=$('#rcfx').value?'1':'';rcfxSync()});
$('#rcamt').addEventListener('input',rcfxSync);
$('#rcitems').addEventListener('change',e=>{const i=e.target;if(i.type!=='checkbox')return;const pk=i.closest('.pick');
 if(i.checked){let amt=+i.dataset.due;if(rcTouched){const others=r2(rcsel().filter(x=>!(x.k===i.dataset.k&&x.id==(i.dataset.id||undefined)&&x.j==(i.dataset.j||undefined))).reduce((a,x)=>a+x.amt,0));const room=r2(num($('#rcamt').value)+num($('#rctds').value)-others);if(room>0.009)amt=Math.min(amt,room);else rcTouched=false/* typed amount used up: the amount grows with the new line */}rcFill(pk,amt>0.009,amt)}else rcFill(pk,false);
 rcLine=true;rcplan()});
$('#rcitems').addEventListener('input',e=>{if(!e.target.classList.contains('pamt'))return;const pk=e.target.closest('.pick');pk.querySelector('input[type=checkbox]').checked=num(e.target.value)>0;rcLine=true;rcplan()});
$('#rcitems').addEventListener('click',e=>{const b=e.target.closest('.jall');if(!b)return;rcPicks().forEach(pk=>{const i=pk.querySelector('input[type=checkbox]');if(i.dataset.j===b.dataset.j||i.dataset.for===b.dataset.j)rcFill(pk,true)});rcLine=true;if(rcTouched){const s=r2(rcsel().reduce((a,x)=>a+x.amt,0));if(s>num($('#rcamt').value)+num($('#rctds').value))rcTouched=false}rcplan()});
$('#rcamt').addEventListener('input',()=>{rcTouched=true;rcTdsAuto=false;rcSpread(r2(num($('#rcamt').value)+num($('#rctds').value)),rcLine&&rcsel().length>0);rcplan()});
$('#rctds').addEventListener('input',()=>{rcTdsAuto=false;if(rcTouched)rcSpread(r2(num($('#rcamt').value)+num($('#rctds').value)),rcLine&&rcsel().length>0);rcplan()});
$('#rcfull').addEventListener('click',()=>{const on=rcPicks().filter(pk=>pk.querySelector('input[type=checkbox]').checked);for(const pk of on)rcFill(pk,true);rcTouched=false;rcLine=on.length>0;rcplan();rcfxSync()});
$('#rctdsb').addEventListener('click',()=>{
 if(rcsel().length){rcTdsAuto=true;rcTouched=false;rcLine=true}
 else{const a=r2(num($('#rcamt').value)+num($('#rctds').value)),t=r2(a*num(B().tdsRate||10)/100);$('#rctds').value=t?String(t):'';$('#rcamt').value=a?String(r2(a-t)):'';rcTouched=!!a}
 rcplan();rcfxSync()});
$('#rcadv').addEventListener('change',rcplan);
$('#rcusecr').addEventListener('change',()=>{if($('#rcusecr').checked){$('#rcpdf').checked=false;const cr=+$('#rccrrow').dataset.cr||0;if(!rcLine){rcTouched=true;$('#rcamt').value=String(cr);rcSpread(cr)}}rcplan()});
let rArmed=null;
function drawPaid(){
 if(!ready)return;
 const L=ledger(true).out.slice(),sp=new Map(staffPays.map(v=>[`${v.no} · ${v.name}`,v]));
 const ms=$('#pimon'),cs=$('#picat'),mv=ms.value,cv=cs.value,mons=[...new Set(L.map(x=>x.m))].sort().reverse(),cats=[...new Set(L.map(x=>x.cat))].sort();
 ms.innerHTML='<option value="">All months</option>'+mons.map(m=>`<option value="${esc(m)}">${esc(mLabel(m))}</option>`).join('');ms.value=mons.includes(mv)?mv:'';
 cs.innerHTML='<option value="">All payments</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');cs.value=cats.includes(cv)?cv:'';
 const q=$('#piq').value.trim().toLowerCase();
 const l=L.filter(x=>(!ms.value||x.m===ms.value)&&(!cs.value||x.cat===cs.value)&&(!q||(x.label+' '+x.cat).toLowerCase().includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.label.localeCompare(b.label));
 const by={};for(const x of l)by[x.cat]=r2((by[x.cat]||0)+x.amt);
 paySum('#pisum',[['Total paid',r2(l.reduce((a,x)=>a+x.amt,0))],...Object.entries(by).map(([c,v])=>[c,v])]);
 $('#pilist').innerHTML=l.length?l.slice(0,400).map(x=>{const v=sp.get(x.label);return `<li><div><b>${esc(x.label)}</b><span class="hint">${esc(fmt(x.date))} · ${esc(x.cat)}</span></div><span class="amt">₹${esc(inr(x.amt))}</span>${v?`<span class="acts"><button type="button" class="sm" data-vk="voucher" data-id="${esc(v.id)}">Voucher</button><button type="button" class="sm" data-vk="slip" data-id="${esc(v.id)}">Salary slip</button></span>`:''}</li>`}).join('')+(l.length>400?`<li><span class="hint">Showing the latest 400 of ${l.length}. Pick a month to see the rest.</span></li>`:''):'<li><span class="hint">No payments for this choice.</span></li>';
}
$('#paid').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawPaid();$('#pidlg').showModal()});
['#pimon','#picat'].forEach(id=>$(id).addEventListener('change',drawPaid));$('#piq').addEventListener('input',drawPaid);
$('#pinew').addEventListener('click',()=>openStaffPay());
$('#pilist').addEventListener('click',async e=>{const b=e.target.closest('button[data-vk]');if(!b)return;const v=staffPays.find(x=>x.id===b.dataset.id);if(v){try{await printPay(v,b.dataset.vk)}catch(err){toast('Could not make the PDF: '+err.message)}}});
function drawReceipts(){
 const fy=fyOf(today()),tds=r2(receipts.filter(r=>r.tds&&fyOf(r.date)===fy).reduce((a,r)=>a+num(r.tds),0));
 setTimeout(()=>{const h=$('#rclist');if(tds&&h&&!h.querySelector('.tdsl'))h.insertAdjacentHTML('afterbegin',`<li class="tdsl"><span class="hint">TDS deducted by clients in FY 20${fy}: <b>₹${esc(inr(tds))}</b>. Claim it in your income tax return (check Form 26AS).</span></li>`)},0);
 const l=receipts.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
 $('#rclist').innerHTML=l.length?l.map(r=>`<li><div><span><b>${esc(r.no)}</b> · ${esc(r.client)} · ${esc(money(r.amount,r.cur))}${r.cur?` <small class="hint">(₹${esc(inr(toInr(r.amount,r.cur,r.fx)))})</small>`:''} ${raiseChip(r.client)}</span><span class="hint">${esc(fmt(r.date))} · ${esc(r.mode)}${r.ref?' · '+esc(r.ref):''} · ${esc((r.allocs||[]).map(a=>a.label).join(', '))}</span></div><span class="acts">${r.file?`<button type="button" data-open="${esc(r.id)}">Open PDF</button>`:r.redo?`<button type="button" class="primary" data-redo="${esc(r.id)}">Make PDF</button>`:''}<button type="button" data-view="${esc(r.id)}">View</button><button type="button" data-edit="${esc(r.id)}">Edit</button><button type="button" data-del="${esc(r.id)}">${rArmed===r.id?'Tap again to undo':'Undo receipt'}</button></span></li>`).join(''):'<li><span class="hint">No receipts recorded yet.</span></li>';
}
$('#pays').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawReceipts();$('#pldlg').showModal()});
$('#rcnew').addEventListener('click',()=>openReceipt());
$('#rclist').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;if(b.dataset.redo)return makePdf('rcpt',b.dataset.redo);const r=receipts.find(x=>x.id===(b.dataset.open||b.dataset.del||b.dataset.edit||b.dataset.view));if(!r)return;
 if(b.dataset.view){await libs();return showPreview(receiptPdf(r,await logoData()),`${r.no} · ${r.client}`,null,'Recreated from the details saved in Google Drive.')}
 if(b.dataset.edit){openReceipt(r.client,r);return}
 if(b.dataset.open){desk.shell.openPath(at('receipts')+'/'+r.file).catch(()=>toast('PDF not found in the receipts folder'));return}
 if(rArmed!==r.id){rArmed=r.id;drawReceipts();setTimeout(()=>{if(rArmed===r.id){rArmed=null;drawReceipts()}},4000);return}
 rArmed=null;const ap=applyAlloc(r,-1);
 if(await commit({jobs:ap.jobs,monthsSet:ap.months,rcpt:{del:r.id}})){drawReceipts();toast('Receipt undone. Jobs and reels are updated; the PDF stays in the receipts folder.')}
});

