/* ---------- quotations ---------- */
let qEdit=null;
const qRow=x=>`<div class="ql"><input class="qd" aria-label="Item" placeholder="e.g. Wedding highlight film" value="${esc(x.desc||'')}"><input class="qq" aria-label="Quantity" inputmode="decimal" value="${esc(x.qty??1)}"><input class="qr" aria-label="Rate" inputmode="decimal" placeholder="Rate" value="${esc(x.rate||'')}"><button type="button" class="qx" aria-label="Remove item">×</button></div>`;
function qRead(){return [...document.querySelectorAll('#qitems .ql')].map(r=>({desc:r.querySelector('.qd').value.trim(),qty:num(r.querySelector('.qq').value)||1,rate:num(r.querySelector('.qr').value)})).filter(x=>x.desc||x.rate)}
function qRecord(){
 const items=qRead(),b=B(),c=$('#qclient').value.trim(),prof=profOf(c),K=curOf(c),sub=r2(items.reduce((a,x)=>a+x.qty*x.rate,0)),tax=K==='INR'&&$('#qgst').checked,g=tax?num(b.gstRate||18):0;
 const intra=!tax||isIntra(b,prof);
 const cgst=tax&&intra?r2(sub*g/200):0,igst=tax&&!intra?r2(sub*g/100):0,raw=sub+2*cgst+igst,total=K==='INR'?Math.round(raw):r2(raw);
 return {...(K!=='INR'?{cur:K}:{}),kind:'quote',id:qEdit?.id||uid(),no:$('#qno').value.trim()||nextNo('quote',$('#qdate').value),date:$('#qdate').value||today(),due:$('#qvalid').value,client:c,project:$('#qproj').value.trim(),from:{...b},to:prof?{...prof}:{name:c},biz,mode:'detail',tax,g,intra,
  lines:items.map(x=>({desc:x.desc,detail:'',qty:x.qty,unit:'item',rate:x.rate,amount:r2(x.qty*x.rate)})),sub,reimb:0,cgst,sgst:cgst,igst,round:r2(total-raw),total,received:0,balance:total,adv:$('#qadv').value,status:$('#qstatus').value,notes:$('#qnotes').value.trim(),created:qEdit?.created||Date.now(),by:me,jobId:qEdit?.jobId};
}
function qcalc(){const q=qRecord(),K=q.cur||'INR';if($('#qrb').dataset.rc!==q.client)raiseSlot('#qrb',q.client);$('#qtotal').textContent=money(q.total,K)+(q.tax?` incl. GST ${q.g}%`:K!=='INR'?' (no GST: export)':'')+(num(q.adv)?` · advance ${money(r2(q.total*num(q.adv)/100),K)}`:'')}
function openQuote(q,client){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 qEdit=q||null;const b=B();$('#qft').textContent=q?'Edit quotation '+q.no:'New quotation';
 $('#qclient').value=q?.client||client||'';$('#qproj').value=q?.project||'';$('#qdate').value=q?.date||today();$('#qvalid').value=q?.due||addDays(today(),b.quoteValid||15);$('#qno').value=q?.no||nextNo('quote',today());
 $('#qadv').value=q?q.adv:(b.quoteAdv||'50');$('#qstatus').value=q?.status||'Draft';$('#qgst').checked=q?!!q.tax:!!b.gstReg;$('#qnotes').value=q?.notes||'';
 $('#qitems').innerHTML=(q?.lines?.length?q.lines:[{qty:1}]).map(qRow).join('');qcalc();$('#qfdlg').showModal();
}
function drawQuotes(){
 const l=quotes.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no)),cls={Accepted:'paid',Declined:'unpaid',Sent:'part',Draft:''};
 $('#qlist').innerHTML=l.length?l.map(q=>`<li><div><span><b>${esc(q.no)}</b> · ${esc(q.client)}${q.project?' – '+esc(q.project):''} <span class="pay ${cls[q.status]||''}">${esc(q.status)}</span> ${raiseChip(q.client)}</span><span class="hint">${esc(fmt(q.date))} · valid till ${esc(fmt(q.due))} · ${esc(money(q.total,q.cur))}${num(q.adv)?` · ${esc(q.adv)}% advance`:''}${q.jobId?' · job created':''}</span></div><span class="acts"><button type="button" data-qv="${esc(q.id)}">View</button><button type="button" data-qe="${esc(q.id)}">Edit</button>${q.jobId?'':`<button type="button" data-qj="${esc(q.id)}">Make job</button>`}<button type="button" data-qd="${esc(q.id)}">${qArmed===q.id?'Tap again':'Delete'}</button></span></li>`).join(''):'<li><span class="hint">No quotations yet. Make one with “+ New quotation”.</span></li>';
}
let qArmed=null;
$('#quo').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawQuotes();$('#qdlg').showModal()});
$('#qnew').addEventListener('click',()=>openQuote());
$('#qadd').addEventListener('click',()=>{$('#qitems').insertAdjacentHTML('beforeend',qRow({qty:1}));$('#qitems .ql:last-child .qd').focus()});
$('#qitems').addEventListener('click',e=>{if(e.target.closest('.qx')){e.target.closest('.ql').remove();qcalc()}});
['#qitems','#qadv','#qgst','#qclient'].forEach(id=>$(id).addEventListener('input',qcalc));$('#qgst').addEventListener('change',qcalc);
$('#qprev').addEventListener('click',async()=>{const q=qRecord();if(!q.lines.length){toast('Add at least one item');return}await libs();showPreview(invoicePdf(q,await logoData()),'Quotation preview',()=>$('#qfrm').requestSubmit(),'Nothing is saved until you choose Save PDF.')});
$('#qfrm').addEventListener('submit',async e=>{e.preventDefault();
 const q=qRecord();if(!q.client){toast('Enter the client');return}if(!q.lines.length){toast('Add at least one item');return}
 if(quotes.some(x=>x.no===q.no&&x.id!==q.id)){toast('Quote number '+q.no+' is already used');return}
 try{await libs();q.file=(q.no+' '+q.client).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';const path=await saveFile('quotations',q.file,invoicePdf(q,await logoData()).output('datauristring').split(',')[1]);
  if(await commit({quote:qEdit?{patch:q}:{add:q}})){$('#qfdlg').close();let pth=path;if(q.redo){q.file=fileNo(q.no+' '+q.client)+'.pdf';q.redo=false;pth=await saveFile('quotations',q.file,invoicePdf(q,await logoData()).output('datauristring').split(',')[1]);await commit({quote:{patch:{id:q.id,file:q.file,redo:false}}})}drawQuotes();toast('Quotation '+q.no+' saved');desk.shell.openPath(pth).catch(()=>{})}}catch(err){toast('Could not save the quotation: '+err.message)}
});
$('#qlist').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const q=quotes.find(x=>x.id===(b.dataset.qv||b.dataset.qe||b.dataset.qj||b.dataset.qd));if(!q)return;
 if(b.dataset.qv){await libs();return showPreview(invoicePdf(q,await logoData()),`${q.no} · ${q.client}`,null)}
 if(b.dataset.qe)return openQuote(q);
 if(b.dataset.qd){if(qArmed!==q.id){qArmed=q.id;drawQuotes();setTimeout(()=>{if(qArmed===q.id){qArmed=null;drawQuotes()}},4000);return}qArmed=null;if(await commit({quote:{del:q.id}}))drawQuotes();return}
 if(b.dataset.qj){
  openForm(null);$('#fclient').value=q.client;fcFill();$('#fclient').dispatchEvent(new Event('change'));$('#fuse').checked=false;useDefault(false);$('#fbill').value='fixed';$('#famt').value=String(q.sub);$('#fproj').value=q.project||q.lines[0]?.desc||'';
  $('#fnotes').value=[`From quotation ${q.no}`,...q.lines.map(l=>`• ${l.desc}${l.qty!=1?' × '+l.qty:''}: ${inr(l.amount)}`),q.notes].filter(Boolean).join('\n');sync();
  quoteForJob=q;toast('Check the job details and save. The quotation will be marked Accepted.')}
});
let quoteForJob=null;
$('#dlg').addEventListener('close',()=>{setTimeout(()=>{quoteForJob=null},0)});

/* list of bills */
let iArmed=null;
/* clients whose bill day has come, one line each, above the bills made so far */
function billsDue(){const l=raiseAll().l.filter(r=>r.ready),n=l.length-3;return l.slice(0,3).map(r=>`<li class="rbl">${raiseBar(r.c,true)}</li>`).join('')+(n>0?`<li><span class="hint">${n} more client${n===1?' is':'s are'} waiting for a bill.</span><span class="acts"><button type="button" id="ilrem">Open Reminders</button></span></li>`:'')}
function drawBills(){
 const l=invoices.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
 const kindTxt=i=>i.kind==='cn'?'Credit note against '+(i.ref||''):i.kind==='reimb'?'Reimbursement bill':i.tax?'Tax invoice':'Invoice';
 $('#ilist').innerHTML=(B().gstReg?'<li><span class="hint">Monthly GST return</span><span class="acts"><button type="button" id="gstr1">GSTR-1 export</button></span></li>':'')+billsDue()+(l.length?l.map(i=>`<li><div><span><b>${esc(i.no)}</b> · ${esc(i.client)} ${i.cancelled?'<span class="pay cxl">Cancelled</span>':''}${i.creditedFull?'<span class="pay cn">Fully credited</span>':''}${i.filed?`<span class="pay">GSTR-1 ${esc(i.filed)}</span>`:''}</span><span class="hint">${esc(fmt(i.date))} · ${esc(kindTxt(i))} · ${i.mode==='detail'?'detailed':'summary'} · total ${esc(money(i.total,i.cur))}${i.cur?' (₹'+esc(inr(toInr(i.total,i.cur,i.fx)))+')':''}${i.received&&i.kind!=='cn'?' · balance '+esc(money(i.balance,i.cur)):''}${i.cancelled?` · cancelled ${esc(fmt(i.cancelled.date))}: ${esc(i.cancelled.reason)}`:''}</span></div><span class="acts"><button type="button" data-view="${esc(i.id)}">View</button>${i.file?`<button type="button" data-open="${esc(i.id)}">Open PDF</button>`:i.redo?`<button type="button" class="primary" data-redo="${esc(i.id)}">Make PDF</button>`:''}${!i.cancelled&&i.kind!=='cn'&&!i.creditedFull?`<button type="button" data-cn="${esc(i.id)}">Credit note</button><button type="button" data-cx="${esc(i.id)}">Cancel bill</button>`:''}<button type="button" data-bdel="${esc(i.id)}">Delete</button></span></li>`).join(''):'<li><span class="hint">No bills yet. Create one with “+ New bill”.</span></li>');
}
$('#bills').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawBills();$('#ldlg').showModal()});
$('#bnew').addEventListener('click',()=>openBill());
async function makeCreditNote(i,amount,reason,full){
 const k=r2(amount/i.total),b=B(),scale=v=>r2(num(v)*k);
 const cn={...(i.cur?{cur:i.cur,fx:i.fx,export:true}:{}),kind:'cn',id:uid(),no:nextNo('cn',today()),date:today(),ref:i.no,refId:i.id,client:i.client,from:{...b},to:i.to,biz,mode:'summary',tax:i.tax,g:i.g,intra:i.intra,
  lines:[{desc:`Credit against invoice ${i.no} dated ${fmt(i.date)}`,detail:reason,qty:1,unit:'lot',rate:scale(i.sub),amount:scale(i.sub)},...(i.reimb?[{desc:'Reimbursable expenses credited',detail:'',qty:1,unit:'lot',rate:scale(i.reimb),amount:scale(i.reimb),reimb:true}]:[])],
  sub:scale(i.sub),reimb:scale(i.reimb),cgst:scale(i.cgst),sgst:scale(i.sgst),igst:scale(i.igst),round:0,total:r2(amount),received:0,balance:0,jobIds:[],monthKeys:[],notes:reason,created:Date.now(),by:me};
 cn.file=(cn.no+' '+i.client).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
  await libs();{const sg=await askSig('credit note '+cn.no);pdfSig=sg||null;if(sg)cn.signed=true}try{await saveFile('invoices',cn.file,invoicePdf(cn,await logoData()).output('datauristring').split(',')[1])}finally{pdfSig=null}
 const ch={inv:{add:cn,patch:full?{id:i.id,creditedFull:cn.no}:{id:i.id,credited:r2(num(i.credited)+amount)}}};
  if(!full){const rc={...(i.cur?{cur:i.cur,fx:i.fx}:{}),id:uid(),no:nextRc(),date:today(),client:i.client,amount:r2(amount),mode:'Credit note',ref:cn.no,note:'Credit note '+cn.no+' against '+i.no,allocs:[],from:{...b},to:i.to,biz,by:me,created:Date.now()};
  let left=r2(amount);{const d=gstOpen(i.client).find(x=>x.i.id===i.id)?.due||0,a=r2(Math.min(left,d,billGst(cn)));if(a>0.009){rc.allocs.push({k:'gst',id:i.id,amt:a,label:'GST on credit note '+cn.no});left=r2(left-a)}}for(const id of i.jobIds||[]){const s=shoots.find(x=>x.id===id);if(!s)continue;const d=r2(Math.max(0,jobTotal(s)-num(s.got))),a=r2(Math.min(left,d));if(a>0.009){rc.allocs.push({k:'adv',j:id,amt:a,label:'Credit note '+cn.no,jobLabel:fmt(s.date)+' · '+(s.project||workLabel(s))});left=r2(left-a)}}
  if(left>0.009)rc.allocs.push({k:'cr',amt:left,label:'Client credit from '+cn.no});
  const ap=applyAlloc(rc,1);ch.jobs=ap.jobs;ch.monthsSet=ap.months;ch.rcpt={add:rc}}
 return await commit(ch)?cn:null;
}
/* makes the PDF of a saved bill, credit note or receipt again, with its present number */
async function makePdf(k,id){const bill=k==='inv',r=(bill?invoices:receipts).find(x=>x.id===id);if(!r)return false;
 try{await libs();const sg=await askSig((bill?r.kind==='cn'?'credit note ':'bill ':'receipt ')+r.no);if(sg===false)return false;pdfSig=sg||null;
  const name=(r.no+' '+r.client).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';let path;
  try{const logo=await logoData();path=await saveFile(bill?'invoices':'receipts',name,(bill?invoicePdf(r,logo,await billImages(r,true)):receiptPdf(r,logo)).output('datauristring').split(',')[1])}finally{pdfSig=null}
  if(!await commit({[k]:{patch:{id:r.id,file:name,redo:false,signed:!!sg}}}))return false;
  bill?drawBills():drawReceipts();toast(`PDF saved as ${r.no}`);desk.shell.openPath(path).catch(()=>{});return true}catch(err){toast('Could not make the PDF: '+err.message);return false}}
$('#ilist').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;if(b.dataset.redo)return makePdf('inv',b.dataset.redo);
 if(b.id==='gstr1')return gstr1();if(b.id==='ilrem')return $('#rmb').click();
 const i=invoices.find(x=>x.id===(b.dataset.open||b.dataset.view||b.dataset.cn||b.dataset.cx||b.dataset.bdel));if(!i)return;
 if(b.dataset.open){desk.shell.openPath(at('invoices')+'/'+i.file).catch(()=>toast('PDF not found in the invoices folder'));return}
 if(b.dataset.view){await libs();return showPreview(invoicePdf(i,await logoData(),[]),`${i.no} · ${i.client}`,null,'Recreated from the details saved in Google Drive.'+(i.cancelled?' Stamped CANCELLED.':''))}
 if(b.dataset.cn){
  const a=await askScope({title:'Credit note against '+i.no,text:'Use this when the client was overcharged or part of the work was dropped. The credit lowers what the client owes, or becomes client credit if they already paid.',opts:[['from','Part amount (enter below, including GST)'],['full','The whole bill (works like cancelling it)']],kind:'text',def:'',label:'Amount'});
  if(!a)return;const full=a.mode==='full',amt=full?num(i.total):num(a.from);
  if(!(amt>0)||amt>num(i.total)-num(i.credited)+0.009){toast('Enter an amount up to '+inr(num(i.total)-num(i.credited)));return}
  const r=await askScope({title:'Reason for the credit note',opts:[['Discount after billing','Discount after billing'],['Work reduced or dropped','Work reduced or dropped'],['Billing mistake','Billing mistake'],['from','Other (type below)']],kind:'text',label:'Reason'});if(!r)return;
  const cn=await makeCreditNote(i,amt,r.mode==='from'?r.from||'Other':r.mode,full);if(cn){drawBills();toast('Credit note '+cn.no+' created');showPreview(invoicePdf(cn,await logoData()),cn.no,null)}
  return}
 if(b.dataset.bdel){
  if(i.tax&&i.filed){toast(i.no+' is in a filed GSTR-1 return, so it can’t be deleted. Use Credit note instead.');return}
  const cns=invoices.filter(x=>x.kind==='cn'&&x.ref===i.no);
  const pre=seriesPrefix(i.kind==='cn'?'cn':i.kind==='reimb'?'reimb':'bill',i.date),last=(i.no||'').startsWith(pre)&&nextNo(i.kind==='cn'?'cn':i.kind==='reimb'?'reimb':'bill',i.date)===pre+pad3(parseInt(i.no.slice(pre.length),10)+1);
  const a=await askScope({title:'Delete bill '+i.no+' completely?',text:`It’s removed from the app on every Mac and its PDF goes to the Bin. Its jobs and plan months become unbilled, so they can go on a new bill. Receipts already recorded stay on the jobs.${cns.length?` Its credit note${cns.length>1?'s':''} ${cns.map(x=>x.no).join(', ')} stay${cns.length>1?'':'s'} in the list; delete ${cns.length>1?'them':'it'} too if needed.`:''} A copy of your data is saved first in Backups › Before deleting.`,
   opts:last?[['reuse',`Delete it, and let the next bill use ${i.no} again`],['keep',`Delete it, but don’t reuse ${i.no}`]]:[['keep',`Delete it (${i.no} won’t be reused, because later bills already have higher numbers)`]],kind:'text',label:''});
  if(!a)return;
  try{const d=lp('backups')+'/Before deleting';await fs.mkdir(d,{recursive:true});await fs.writeFile(d+'/shoots-'+today()+'-'+Date.now().toString(36)+'.json',JSON.stringify(lastRaw,null,1),'utf8')}catch(err){toast('Could not save the safety copy, so nothing was deleted: '+err.message);return}
  const ch={inv:{del:i.id}};if(a.mode==='keep')ch.purge={nos:[i.no]};
  if(await commit(ch)){
   const rm=fsRm();let binned=false;if(rm&&i.file)for(const p of [...new Set([at('invoices')+'/'+i.file,lp('invoices')+'/'+i.file])])try{if(await fs.exists(p)){await rm.call(fs,p);binned=true}}catch(e){}
   drawBills();toast(`Bill ${i.no} deleted${binned?' and its PDF moved to the Bin':i.file?'. Its PDF is still in the invoices folder (this version of the Mac app can’t delete files)':''}`)}
  return}
 if(b.dataset.cx){
  if(i.tax&&i.filed){toast(i.no+' is already in a filed GSTR-1, so it can’t be cancelled. Making a full credit note instead.');const cn=await makeCreditNote(i,num(i.total)-num(i.credited),'Bill cancelled after GSTR-1 filing',true);if(cn)drawBills();return}
  const a=await askScope({title:'Cancel bill '+i.no+'?',text:'The bill keeps its number and stays in the list marked Cancelled. Its jobs can go on a new bill. Payments stay on the jobs.',opts:[['Wrong client','Wrong client'],['Duplicate bill','Duplicate bill'],['Wrong amount or details','Wrong amount or details'],['Job called off','Job called off'],['from','Other (type below)']],kind:'text',label:'Reason'});
  if(!a)return;
  if(await commit({inv:{patch:{id:i.id,cancelled:{date:today(),reason:a.mode==='from'?a.from||'Other':a.mode,by:me}}}})){drawBills();toast('Bill '+i.no+' cancelled')}
 }
});

