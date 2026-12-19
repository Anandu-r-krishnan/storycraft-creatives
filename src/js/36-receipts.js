/* ---------- payment receipts ---------- */
const MODES=['UPI','Bank transfer','Cash','Cheque','Card','Other'];
const rcDue=(s,x,kind)=>kind==='reel'?r2(reelVal(s,x)-num(x.paidAmt)):r2(num(x.amount)-num(x.paidAmt));
function nextRc(){return nextSer(B().rcPrefix||'RC-',receipts)}
let rcTouched=false;
function openReceipt(client,edit){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 const cs=clients();if(!cs.length){toast('Add a job or a client first.');return}
 $('#rcclient').innerHTML=cs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
 if(client)$('#rcclient').value=client;
 $('#rcfx').value='';$('#rcfx').dataset.t='';rcfxFor='';$('#rcfxp').dataset.t='';
 $('#rcdate').value=today();$('#rctds').value='';$('#rcamt').value='';$('#rcref').value='';$('#rcnote').value='';$('#rcno').value=nextRc();$('#rcpdf').checked=true;rcTouched=false;rcTdsAuto=false;$('#rcusecr').checked=false;rcEdit=null;
 $('#rcdlg h3').textContent=edit?'Edit receipt '+edit.no:'Record receipt';
 if(edit){const u=applyAlloc(edit,-1);rcEdit={r:edit,ov:{jobs:new Map(u.jobs.map(x=>[x.id,x.mine])),months:u.months}};
  $('#rcclient').value=edit.client;$('#rcdate').value=edit.date;if(edit.fx){$('#rcfx').value=String(edit.fx);$('#rcfx').dataset.t='1'}if(edit.fxp){$('#rcfxp').checked=edit.fxp==='1';$('#rcfxp').dataset.t='1'}$('#rcref').value=edit.ref||'';$('#rcnote').value=edit.note||'';$('#rcno').value=edit.no;$('#rcpdf').checked=!!edit.file;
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
const pickRow=(attrs,text,sub,t)=>`<div class="pick${sub?' sub':''}"${t?` data-t="${esc(t)}"`:''}><label><input type="checkbox" ${attrs}><span>${text}</span></label><input class="pamt" inputmode="decimal" aria-label="Amount for this item" placeholder="0"></div>`;
function nextMonth(m){let[y,mm]=m.split('-').map(Number);if(++mm>12){mm=1;y++}return y+'-'+pad(mm)}
/* one line for a bill or a job, with its items folded in it */
const rcGroup=(t,title,sub,due,inner)=>`<div class="bg" data-t="${esc(t)}"><div class="bgh"><label><input type="checkbox" class="bgc"><span><span>${title}</span><small class="hint">${sub}</small></span></label><button type="button" class="sm ghost bgt" aria-expanded="false">Show items</button><b class="amt">${esc(inr(due))}</b><input class="gamt" inputmode="decimal" aria-label="Amount for ${esc(t)}" placeholder="0"></div><div class="bgi" hidden>${inner}</div></div>`;
function rcitems(){
 const name=$('#rcclient').value,c=name.toLowerCase(),pl=planOf(c),{J,M}=rcView(),now=today().slice(0,7),jobs=jobsOf(name).map(J).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 /* Everything that is still to pay, under the bill it is on. An amount fills the oldest bill first. Inside a bill it covers the plan months, then the jobs, then the GST of that bill, and only then goes on to the next bill */
 const bills=new Map(),loose=[],put=(b,p)=>{if(!p.rows.length)return;const g=b&&bills.get(b.id);b?g?g.parts.push(p):bills.set(b.id,{b,parts:[p]}):loose.push(p)},due=rows=>r2(rows.reduce((a,x)=>a+x.d,0));
 const row=(b,attrs,d,t,o={})=>({d,h:pickRow(`${attrs}${b?` data-b="${esc(b.id)}"`:''} data-due="${d}"`,t,!o.t,o.t)});
 rcLine=false;
 if(pl){const ms=monthsOf(pl),nx=nextMonth(now),by=new Map();
  if((!pl.to||pl.to>=nx)&&!(pl.pause||'').split(',').includes(nx)&&!ms.includes(nx))ms.push(nx);
  for(const m of ms){const k=mkey(pl.client,m),v=M(k),fee=feeDue(pl,m),got=v?.paid?fee:num(v?.got),d=r2(fee-got);if(!(d>0.009))continue;
   const b=monthBilled(k),owed=planOwed(pl,m),key=b?.id||'';if(!by.has(key))by.set(key,{b,rows:[]});
   by.get(key).rows.push(row(b,`data-k="m" data-id="${esc(k)}" data-owed="${owed?1:0}"`,d,`${esc(mLabel(m))}${b?'':m>now?' (advance)':owed?'':' (not billed yet)'} · due ${esc(inr(d))}${got?` (part paid ${esc(inr(got))})`:''}`,{t:'Monthly plan – '+mLabel(m)}))}
  for(const{b,rows}of by.values())put(b,{m:rows.length,head:`<b>Monthly plan</b> · ${esc(inr(pl.fee))} a month`,rows})}
 for(const s of jobs){const by=new Map(),t=`${fmt(s.date)} · ${s.project||workLabel(s)}`;
  for(const p of jobParts(s)){if(!(p.left>0.009))continue;const j=`data-j="${esc(s.id)}"`,
    items=p.k==='sv'?(s.reels||[]).filter(r=>!r.paid).map(r=>({a:`data-k="reel" ${j} data-id="${esc(r.id)}"`,d:rcDue(s,r,'reel'),t:esc(r.name),x:(num(r.paidAmt)?` (part paid ${esc(inr(r.paidAmt))})`:''),y:r.delivered?' · delivered '+esc(fmt(r.delivered)):''}))
     :(s.expenses||[]).filter(e=>!e.paid).map(e=>({a:`data-k="exp" ${j} data-id="${esc(e.id)}"`,d:rcDue(s,e,'exp'),t:`Expense: ${esc(e.type)}${e.desc?' – '+esc(e.desc):''}`,x:'',y:''})),l=items.filter(x=>x.d>0.009);
   /* money received on the job but not on an item (an advance) covers the first items, so a receipt never asks for more than the balance. A difference below one rupee comes from dividing the amount over the items, and goes on the last one */
   let adv=r2(l.reduce((a,x)=>a+x.d,0)-p.left);if(Math.abs(adv)<1){if(l.length)l[l.length-1].d=r2(l[l.length-1].d-adv);adv=0}
   const key=p.b?.id||'',rows=by.get(key)?.rows||[];if(!by.has(key))by.set(key,{b:p.b,rows});
   for(const x of l){const u=Math.min(Math.max(0,adv),x.d),d=r2(x.d-u);adv=r2(adv-u);if(d>0.009)rows.push(row(p.b,x.a,d,`${x.t} · ${esc(inr(d))}${x.x}${u>0.009?` (advance covers ${esc(inr(u))})`:''}${x.y}`))}
   const rest=r2(p.left-l.reduce((a,x)=>a+x.d,0)+Math.max(0,r2(l.reduce((a,x)=>a+x.d,0)-p.left)));if(rest>0.009)rows.push(row(p.b,`data-k="adv" ${j} data-id=""`,rest,`${l.length?'Rest of the job':'Job balance'} · ${esc(inr(rest))}`))}
  for(const{b,rows}of by.values())put(b,{j:s.id,t,head:`<b>${esc(fmt(s.date))}</b> · ${esc(s.project||workLabel(s))} · balance ${esc(inr(due(rows)))} <button type="button" class="jall" data-j="${esc(s.id)}">Pay whole job</button>`,rows})}
 for(const{i,due:d,got}of gstOpen(c,rcEdit?.r.id))put(i,{g:1,head:'',rows:[row(i,`data-k="gst" data-id="${esc(i.id)}"`,d,`GST · ${esc(inr(d))}${got?` (part paid ${esc(inr(got))})`:''}`)]});
 const block=p=>`<div class="jg">${p.head?`<div class="jh">${p.head}</div>`:''}${p.rows.map(x=>x.h).join('')}</div>`,cnt=(n,w)=>n?`${n} ${w}${n===1?'':'s'}`:'';
 const out=[...bills.values()].sort((x,y)=>(x.b.date||'').localeCompare(y.b.date||'')||String(x.b.no).localeCompare(String(y.b.no))).map(({b,parts})=>{const l=daysBetween(billDue(b),today());
   return rcGroup('Bill '+b.no,`<b>Bill ${billNo(b)}</b> · ${esc(fmt(b.date))}`,`${[cnt(parts.filter(p=>p.j).length,'job'),cnt(parts.reduce((a,p)=>a+(p.m||0),0),'plan month'),parts.some(p=>p.g)&&'GST'].filter(Boolean).join(', ')} · <span class="${l>0?'owe':''}">${l>0?`${l} day${l===1?'':'s'} overdue`:'due '+esc(fmt(billDue(b)))}</span>`,due(parts.flatMap(p=>p.rows)),parts.map(block).join(''))});
 /* work that is on no bill: a job is one line too, and a job with one item needs no folding */
 for(const p of loose)out.push(p.m?block(p):p.rows.length===1?p.rows[0].h.replace('class="pick sub"','class="pick"').replace('<div ',`<div data-t="${esc(p.t)}" `).replace('<span>',`<span><b>${esc(p.t)}</b> · `):rcGroup(p.t,`<b>${esc(fmt(p.t?jobById(p.j)?.date:''))}</b> · ${esc(p.t.split(' · ').slice(1).join(' · '))}`,`${p.rows.length} items · not on a bill`,due(p.rows),block(p)));
 raiseSlot('#rcrb',rcEdit?'':name);
 $('#rcitems').innerHTML=out.join('')||'<p class="hint">Nothing unpaid for this client. The amount will be kept as client credit, or as an advance on the job you choose below.</p>';
 $('#rcadv').innerHTML='<option value="">Client credit (use on a later job, bill or month)</option>'+jobs.map(s=>`<option value="${esc(s.id)}">Advance on ${esc(fmt(s.date))} · ${esc(s.project||workLabel(s))}</option>`).join('');
 const cr=clientCredit(c)+(rcEdit?-(rcEdit.r.allocs||[]).filter(a=>a.k==='cr').reduce((a,x)=>a+Number(x.amt||0),0):0);
 $('#rccrrow').classList.toggle('hide',!(cr>0.009));$('#rccrtxt').textContent=`Pay from client credit (${cmoney(cr,name)} available, no new money received)`;$('#rccrrow').dataset.cr=cr;
 rcplan();rcfxSync();
}
/* the list again, after a bill was made from this window: what was ticked or typed is kept */
function rcAgain(){const key=i=>[i.dataset.k,i.dataset.j,i.dataset.id].join('|'),box=p=>p.querySelector('input[type=checkbox]'),was=new Map(rcPicks().filter(p=>box(p).checked).map(p=>[key(box(p)),num(p.querySelector('.pamt').value)])),typed=rcTouched,a=$('#rcamt').value,t=$('#rctds').value,line=rcLine;
 rcitems();$('#rctds').value=t;if(typed){rcTouched=true;$('#rcamt').value=a}
 if(typed&&!line)rcSpread(r2(num(a)+num(t)),false);else{for(const p of rcPicks())if(was.has(key(box(p))))rcFill(p,true,was.get(key(box(p))));rcLine=was.size>0}rcplan()}
const rcPicks=()=>[...document.querySelectorAll('#rcitems .pick')];
const rcBox=pk=>pk.querySelector('input[type=checkbox]'),rcLater=pk=>rcBox(pk).dataset.owed==='0';
function rcFill(pk,on,amt){const i=rcBox(pk),a=pk.querySelector('.pamt');i.checked=on;a.value=on?String(r2(amt??+i.dataset.due)):''}
/* an amount over some items, in their order */
function rcShare(pks,amt){let left=r2(amt);for(const pk of pks){const a=r2(Math.min(left,+rcBox(pk).dataset.due));rcFill(pk,a>0.009,a);left=r2(left-a)}}
/* the list as you see it: a bill or a job is one line, with its items in it */
const rcLines=()=>[...document.querySelectorAll('#rcitems .bg,#rcitems .pick')].filter(e=>!e.parentElement.closest('.bg')).map(e=>{const g=e.classList.contains('bg'),pks=g?[...e.querySelectorAll('.pick')]:[e],v=pks.map(rcVal).filter(Boolean);
 return {e,g,pks,due:r2(pks.reduce((a,p)=>a+ +rcBox(p).dataset.due,0)),amt:r2(v.reduce((a,x)=>a+x.amt,0)),t:e.dataset.t||e.querySelector('span').textContent.split(' · ')[0]}});
function rcPick(test){for(const pk of rcPicks()){const i=pk.querySelector('input[type=checkbox]');if(test(i))rcFill(pk,true)}rcTouched=false;rcLine=rcsel().length>0;rcplan()}
function rcVal(pk){const e=rcBox(pk),a=num(pk.querySelector('.pamt').value);return e.checked&&a>0?{k:e.dataset.k,j:e.dataset.j||undefined,id:e.dataset.id||undefined,due:+e.dataset.due,amt:r2(Math.min(a,+e.dataset.due)),over:a>+e.dataset.due+0.009}:null}
const rcsel=()=>rcPicks().map(rcVal).filter(Boolean);
/* receipts in another currency: the INR value uses that day's rate (editable, e.g. to match what your bank credited) */
let rcfxFor='';
function rcfxSync(){const c=$('#rcclient').value,k=curOf(c),on=k!=='INR';$('#rcfxrow').classList.toggle('hide',!on);$('#rcfxpl').classList.toggle('hide',!on);if(!on)return;if(!$('#rcfxp').dataset.t)$('#rcfxp').checked=fxDef(c,'lFxR');
 $('#rcfxl').textContent=`Exchange rate on the receipt date (1 ${k} in INR)`;const r=num($('#rcfx').value),a=num($('#rcamt').value);
 $('#rcfxh').textContent=r?(a?`${k} ${fmtIn(a,k)} = ₹${inr(a*r)} received in INR`:`1 ${k} = ₹${r}`):'Getting the rate… you can also type it.';
 const want=k+'|'+($('#rcdate').value||today());if(rcfxFor!==want&&!$('#rcfx').dataset.t){rcfxFor=want;fxGet(k,$('#rcdate').value||today()).then(v=>{if(rcfxFor!==want||$('#rcfx').dataset.t)return;$('#rcfx').value=v?String(v):'';if(!v)$('#rcfxh').textContent='Couldn’t get the rate (offline?). Type it from your bank statement.';else rcfxSync()})}}
function rcplan(){
 const sel=rcsel(),sum=r2(sel.reduce((a,x)=>a+x.amt,0));
 if(rcTdsAuto){const t=tdsOn(sel);$('#rctds').value=t?String(t):''}
 if(!rcTouched)$('#rcamt').value=sum?String(r2(sum-num($('#rctds').value))):'';
 const total=r2(num($('#rcamt').value)+num($('#rctds').value)),left=r2(total-sum),cr=$('#rcusecr').checked;
 const cur=curOf($('#rcclient').value),fin=r2(rcPicks().filter(pk=>!rcLater(pk)).reduce((a,pk)=>a+(+pk.querySelector('input[type=checkbox]').dataset.due||0),0)),ahead=r2(rcPicks().filter(rcLater).reduce((a,pk)=>a+num(pk.querySelector('.pamt').value),0)),tds=num($('#rctds').value);
 paySum('#rcsum',[['All that is due',fin,cur],...(rcLine&&sel.length?[['Ticked for this receipt',r2(sel.reduce((a,x)=>a+x.due,0)),cur]]:[]),...(tds?[['TDS',tds,cur]]:[]),[cr?'From client credit':'Received now',num($('#rcamt').value),cur],['Left to pay',Math.max(0,r2(fin-Math.max(0,total-ahead))),cur]]);
 $('#rcadvrow').classList.toggle('hide',!(left>0.009)||cr);
 const ls=rcLines(),full=ls.filter(x=>x.amt&&x.amt>=x.due-0.009).map(x=>x.t),part=ls.filter(x=>x.amt&&x.amt<x.due-0.009).map(x=>`${x.t} (${inr(x.amt)} of ${inr(x.due)})`);
 for(const l of ls)if(l.g){const c=l.e.querySelector('.bgc'),a=l.e.querySelector('.gamt');c.checked=l.amt>0;c.indeterminate=l.amt>0&&l.amt<l.due-0.009;if(document.activeElement!==a)a.value=l.amt?String(l.amt):''}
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
  if(a.k==='m'){const pl=planOf(rc.client),v={...(months[a.id]||{})},got=r2(num(v.got&&!v.paid?v.got:v.paid?feeDue(pl,a.id.split('|')[1]):0)+sign*a.amt);
   mset[a.id]=got>=feeDue(pl,a.id.split('|')[1])-0.009?{paid:true,paidOn:rc.date,got:String(got),by:me,receipt:rc.no}:got>0.009?{paid:false,got:String(got),by:me}:null;continue}
  const s=job(a.j);if(!s)continue;
  s.got=String(Math.max(0,r2(num(s.got)+sign*a.amt)));
  if(a.k==='reel'||a.k==='exp'){const list=a.k==='reel'?s.reels:s.expenses,x=(list||[]).find(y=>y.id===a.id);
   if(x){x.paidAmt=String(Math.max(0,r2(num(x.paidAmt)+sign*a.amt)));const due=a.k==='reel'?reelVal(s,x):num(x.amount);x.paid=num(x.paidAmt)>=due-0.009?(sign>0?rc.date:x.paid||rc.date):''}}
  s.pay=statusOf(num(s.got),jobTotal(s));if(sign>0)s.paidOn=rc.date;
 }
 return {jobs:[...changes.entries()].map(([id,c])=>({id,base:c.base,mine:c.mine})),months:mset};
}
function receiptPdf(rc,logo){
 const b={...LDEF,...rc.from},doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),p=rc.to||{},tc=hexRgb(b.color),tint=pdfTint(b);
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95);
 let y=pdfTop(doc,b,logo,{title:'PAYMENT RECEIPT',size:22,y:52,h:86,ry:72,end:124,biz:rc.biz,rows:[{l:'Receipt no',v:T(rc.no)},{l:'Date',v:T(fmt(rc.date))}]});doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...inkCol(tc));doc.text('RECEIVED FROM',40,y);doc.text('RECEIVED BY',W/2+10,y);
 doc.setFontSize(10);ink();doc.text(T(p.billName||p.name||rc.client),40,y+15);doc.text(T(b.legal||rc.biz),W/2+10,y+15);
 doc.setFont('helvetica','normal');grey();[p.gstin&&'GSTIN: '+p.gstin,p.pan&&'PAN: '+p.pan].filter(Boolean).forEach((l,i)=>doc.text(T(l),40,y+29+i*13));[b.gstin&&'GSTIN: '+b.gstin,b.pan&&'PAN: '+b.pan].filter(Boolean).forEach((l,i)=>doc.text(T(l),W/2+10,y+29+i*13));
 y+=70;doc.setFillColor(...tint);doc.roundedRect(40,y,W-80,62,6,6,'F');
 const K=rc.cur||'INR',fm=v=>fmtIn(v,K);
 doc.setFont('helvetica','bold');doc.setFontSize(18);ink();doc.text(K+' '+fm(rc.amount),56,y+26);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();doc.text(doc.splitTextToSize(T(amountWords(rc.amount,K)),W-130)[0],56,y+44);
 doc.text(T(`Paid by ${rc.mode}${rc.ref?' · Ref: '+rc.ref:''}`),W-56,y+26,{align:'right'});
 y+=82;
 const rows=itemRuns(rc.allocs||[],a=>a.label||'Advance',a=>[a.k,a.j,num(a.amt)].join('|')).map(({x:a,label,items})=>[T(label+(items.length>1?` (${items.length} × ${fm(a.amt)})`:'')),T(a.jobLabel||''),fm(r2(items.reduce((t,i)=>t+num(i.amt),0)))]);
 doc.autoTable({startY:y,head:[['Payment towards','Job','Amount']],body:rows,margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:6},headStyles:headCol(b,tc),columnStyles:{2:{halign:'right',cellWidth:90}},didParseCell:c=>{if(c.section==='head'&&c.column.index===2)c.cell.styles.halign='right'},
  foot:[['Total received','',fm(rc.amount)]],footStyles:{fillColor:tint,textColor:[21,22,26],fontStyle:'bold',halign:'right'}});
 y=doc.lastAutoTable.finalY+20;doc.setFontSize(10);ink();
 if(rc.balance!=null){doc.setFont('helvetica','bold');doc.text(T(`Balance still due from ${rc.client}: ${K} ${fm(rc.balance)}`),40,y);y+=18}
 if(K!=='INR'&&num(rc.fx)&&fxOn(rc,'lFxR')){doc.setFont('helvetica','normal');grey();doc.text(T(`Exchange rate on ${fmt(rc.date)}: 1 ${K} = INR ${num(rc.fx)} · value INR ${inr(rc.amount*num(rc.fx))}`),40,y);y+=18}
 if(rc.note){doc.setFont('helvetica','normal');grey();doc.splitTextToSize(T(rc.note),W-80).forEach(s=>{doc.text(s,40,y);y+=13});y+=6}
 doc.setFont('helvetica','bolditalic');doc.setFontSize(11);ink();doc.text(T(`Thank you for your payment!`),40,y+20);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.text(T('For '+(b.legal||rc.biz)),W-40,y+20,{align:'right'});sigDraw(doc,W-40,y+24,130,28);doc.text('Authorised signatory',W-40,y+60,{align:'right'});
 doc.setFontSize(8);doc.setTextColor(150);doc.text(`${T(rc.no)} · This is a computer-generated receipt.`,W/2,H-24,{align:'center'});
 return doc;
}
const clientBalance=c=>r2(shoots.filter(s=>(s.client||'').trim().toLowerCase()===c.toLowerCase()).reduce((a,s)=>a+Math.max(0,jobTotal(s)-num(s.got)),0)+dueMonths().filter(x=>x.p.client.toLowerCase()===c.toLowerCase()).reduce((a,x)=>a+feeDue(x.p,x.m)-num(months[mkey(x.p.client,x.m)]?.got),0)+gstOpen(c).reduce((a,x)=>a+x.due,0));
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
  const rc={...(rk!=='INR'?{cur:rk,fx:rfx||fxLast(rk),...($('#rcfxp').dataset.t?{fxp:$('#rcfxp').checked?'1':'0'}:{})}:{}),id:old?.id||uid(),no,date:$('#rcdate').value||today(),client:c,amount:r2(amount-tds),tds:tds||undefined,mode:useCr?'Client credit':$('#rcmode').value,ref:$('#rcref').value.trim(),note:[$('#rcnote').value.trim().replace(/\s*·?\s*TDS deducted by client: Rs\. [\d,.]+$/,''),tds?`TDS deducted by client: Rs. ${inr(tds)}`:''].filter(Boolean).join(' · '),allocs,from:bizNow(),to:profOf(c)?{...profOf(c)}:{name:c},biz,by:me,created:old?.created||Date.now(),...(old?{edited:Date.now(),editedBy:me,history:[...(old.history||[]),{at:Date.now(),by:me,amount:old.amount,date:old.date,mode:old.mode,allocs:old.allocs}]}:{})};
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
  /* kept without a PDF too, so that one made later says what was due that day */
  else await commit({rcpt:{patch:{id:rc.id,balance:rc.balance}}});
  $('#rcdlg').close();toast(old?`Receipt ${rc.no} updated`:`Receipt ${rc.no} of ${money(amount,rc.cur)} recorded`);rcEdit=null;
 }catch(err){toast('Could not save the receipt: '+err.message)}
 finally{$('#rcgo').disabled=false}
});
$('#bfxp').addEventListener('change',()=>$('#bfxp').dataset.t='1');
$('#rcclient').addEventListener('change',()=>{rcTouched=false;rcTdsAuto=false;$('#rctds').value='';$('#rcfx').value='';$('#rcfx').dataset.t='';$('#rcfxp').dataset.t='';rcitems()});
$('#rcdate').addEventListener('change',()=>{if(!$('#rcfx').dataset.t)$('#rcfx').value='';rcfxSync()});
$('#rcfx').addEventListener('input',()=>{$('#rcfx').dataset.t=$('#rcfx').value?'1':'';rcfxSync()});
$('#rcamt').addEventListener('input',rcfxSync);
$('#rcfxp').addEventListener('change',()=>$('#rcfxp').dataset.t='1');
$('#rcitems').addEventListener('change',e=>{const i=e.target;if(i.classList.contains('gamt'))return setTimeout(rcplan);if(i.type!=='checkbox')return;
 const own=i.classList.contains('bgc')?[...i.closest('.bg').querySelectorAll('.pick')]:[i.closest('.pick')];
 if(i.checked){let amt=r2(own.reduce((a,p)=>a+ +rcBox(p).dataset.due,0));if(rcTouched){const others=r2(rcPicks().filter(p=>!own.includes(p)).map(rcVal).reduce((a,x)=>a+(x?x.amt:0),0)),room=r2(num($('#rcamt').value)+num($('#rctds').value)-others);if(room>0.009)amt=Math.min(amt,room);else rcTouched=false/* typed amount used up: the amount grows with the new line */}rcShare(own,amt)}else own.forEach(p=>rcFill(p,false));
 rcLine=true;rcplan()});
$('#rcitems').addEventListener('input',e=>{if(e.target.classList.contains('gamt'))rcShare(e.target.closest('.bg').querySelectorAll('.pick'),num(e.target.value));else if(e.target.classList.contains('pamt'))rcBox(e.target.closest('.pick')).checked=num(e.target.value)>0;else return;rcLine=true;rcplan()});
$('#rcitems').addEventListener('click',e=>{const t=e.target.closest('.bgt');if(t){const x=t.closest('.bg').querySelector('.bgi');x.hidden=!x.hidden;t.setAttribute('aria-expanded',!x.hidden);t.textContent=x.hidden?'Show items':'Hide items';return}
 const b=e.target.closest('.jall');if(!b)return;rcPicks().forEach(pk=>{if(rcBox(pk).dataset.j===b.dataset.j)rcFill(pk,true)});rcLine=true;if(rcTouched){const s=r2(rcsel().reduce((a,x)=>a+x.amt,0));if(s>num($('#rcamt').value)+num($('#rctds').value))rcTouched=false}rcplan()});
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
 $('#pilist').innerHTML=l.length?l.slice(0,400).map(x=>{const v=sp.get(x.label);return `<li${x.id?` data-id="${esc(x.id)}"`:''}><div><b>${esc(x.label)}</b><span class="hint">${esc(fmt(x.date))} · ${esc(x.cat)}</span></div><span class="amt">₹${esc(inr(x.amt))}</span>${v?`<span class="acts">${v.file?'':`<button type="button" class="sm primary" data-vk="${v.doc||'voucher'}" data-id="${esc(v.id)}">Make PDF</button>`}<button type="button" class="sm" data-vk="voucher" data-id="${esc(v.id)}">Voucher</button><button type="button" class="sm" data-vk="slip" data-id="${esc(v.id)}">Salary slip</button></span>`:x.cat==='Business expenses'?`<span class="acts"><button type="button" class="sm" data-cv="${esc(x.id)}">Voucher</button><button type="button" class="sm" data-ce="${esc(x.id)}">Edit</button></span>`:''}</li>`}).join('')+(l.length>400?`<li><span class="hint">Showing the latest 400 of ${l.length}. Pick a month to see the rest.</span></li>`:''):'<li><span class="hint">No payments for this choice.</span></li>';
}
/* the Paid page at one payment: its month is chosen, so it is on the list however long that is */
function showPaid(id,date){$('#paid').click();$('#piq').value='';$('#picat').value='';$('#pimon').value=mOf(date);drawPaid();focusRow(`#pilist [data-id="${CSS.escape(id)}"]`)}
$('#paid').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawPaid();$('#pidlg').showModal()});
['#pimon','#picat'].forEach(id=>$(id).addEventListener('change',drawPaid));$('#piq').addEventListener('input',drawPaid);
$('#pinew').addEventListener('click',()=>openStaffPay());
$('#pilist').addEventListener('click',async e=>{const cv=e.target.closest('[data-cv]');if(cv){try{await costVoucher(costs.find(x=>x.id===cv.dataset.cv))}catch(err){toast('Could not make the PDF: '+err.message)}return}const c=e.target.closest('[data-ce]');if(c)return editCost(costs.find(x=>x.id===c.dataset.ce));const b=e.target.closest('button[data-vk]');if(!b)return;const v=staffPays.find(x=>x.id===b.dataset.id);if(v){try{await printPay(v,b.dataset.vk)}catch(err){toast('Could not make the PDF: '+err.message)}}});
function drawReceipts(){
 const fy=fyOf(today()),tds=r2(receipts.filter(r=>r.tds&&fyOf(r.date)===fy).reduce((a,r)=>a+num(r.tds),0));
 setTimeout(()=>{const h=$('#rclist');if(tds&&h&&!h.querySelector('.tdsl'))h.insertAdjacentHTML('afterbegin',`<li class="tdsl"><span class="hint">TDS deducted by clients in FY 20${fy}: <b>₹${esc(inr(tds))}</b>. Claim it in your income tax return (check Form 26AS).</span></li>`)},0);
 const l=receipts.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
 $('#rclist').innerHTML=l.length?l.map(r=>`<li><div><span><b>${esc(r.no)}</b> · ${clientLink(r.client)} · ${esc(money(r.amount,r.cur))}${r.cur?` <small class="hint">(₹${esc(inr(toInr(r.amount,r.cur,r.fx)))})</small>`:''} ${raiseChip(r.client)}</span><span class="hint">${esc(fmt(r.date))} · ${esc(r.mode)}${r.ref?' · '+esc(r.ref):''} · ${strike((r.allocs||[]).map(a=>a.label).join(', '))}</span></div><span class="acts">${r.file?`<button type="button" data-open="${esc(r.id)}">Open PDF</button>`:`<button type="button"${r.redo?' class="primary"':''} data-redo="${esc(r.id)}">Make PDF</button>`}<button type="button" data-view="${esc(r.id)}">View</button><button type="button" data-edit="${esc(r.id)}">Edit</button><button type="button" data-del="${esc(r.id)}">${rArmed===r.id?'Tap again to undo':'Undo receipt'}</button></span></li>`).join(''):'<li><span class="hint">No receipts recorded yet.</span></li>';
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

