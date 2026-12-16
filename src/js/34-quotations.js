/* ---------- quotations ---------- */
let qEdit=null;
const qRow=x=>`<div class="ql"><input class="qd" aria-label="Item" placeholder="e.g. Wedding highlight film" value="${esc(x.desc||'')}"><input class="qq" aria-label="Quantity" inputmode="decimal" value="${esc(x.qty??1)}"><input class="qr" aria-label="Rate" inputmode="decimal" placeholder="Rate" value="${esc(x.rate||'')}"><button type="button" class="qx" aria-label="Remove item">×</button></div>`;
function qRead(){return [...document.querySelectorAll('#qitems .ql')].map(r=>({desc:r.querySelector('.qd').value.trim(),qty:num(r.querySelector('.qq').value)||1,rate:num(r.querySelector('.qr').value)})).filter(x=>x.desc||x.rate)}
function qRecord(){
 const items=qRead(),b=B(),c=$('#qclient').value.trim(),prof=profOf(c),K=curOf(c),sub=r2(items.reduce((a,x)=>a+x.qty*x.rate,0)),tax=K==='INR'&&$('#qgst').checked,g=tax?num(b.gstRate||18):0;
 const intra=!tax||isIntra(b,prof);
 const cgst=tax&&intra?r2(sub*g/200):0,igst=tax&&!intra?r2(sub*g/100):0,raw=sub+2*cgst+igst,total=K==='INR'?Math.round(raw):r2(raw);
 return {...(K!=='INR'?{cur:K}:{}),kind:'quote',id:qEdit?.id||uid(),no:$('#qno').value.trim()||nextNo('quote',$('#qdate').value),date:$('#qdate').value||today(),due:$('#qvalid').value,client:c,project:$('#qproj').value.trim(),from:bizNow(),to:prof?{...prof}:{name:c},biz,mode:'detail',tax,g,intra,
  lines:items.map(x=>({desc:x.desc,detail:'',qty:x.qty,unit:'item',rate:x.rate,amount:r2(x.qty*x.rate)})),sub,reimb:0,cgst,sgst:cgst,igst,round:r2(total-raw),total,received:0,balance:total,adv:$('#qadv').value,status:$('#qstatus').value,notes:$('#qnotes').value.trim(),created:qEdit?.created||Date.now(),by:me,jobId:qEdit?.jobId};
}
function qcalc(){const q=qRecord(),K=q.cur||'INR';if($('#qrb').dataset.rc!==q.client)raiseSlot('#qrb',q.client);$('#qtotal').textContent=money(q.total,K)+(q.tax?` incl. GST ${q.g}%`:K!=='INR'?' (no GST: export)':'')+(num(q.adv)?` · advance ${money(r2(q.total*num(q.adv)/100),K)}`:'')}
function openQuote(q,client){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 qEdit=q||null;const b=B();$('#qft').textContent=q?'Edit quotation '+q.no:'New quotation';
 $('#qclient').value=q?.client||client||'';$('#qproj').value=q?.project||'';$('#qdate').value=q?.date||today();$('#qvalid').value=q?.due||addDays(today(),b.quoteValid||15);$('#qno').value=q?.no||nextNo('quote',today());
 $('#qadv').value=q?q.adv:(b.quoteAdv||'50');$('#qstatus').value=q?.status||'Draft';$('#qgst').checked=q?!!q.tax:!!b.gstReg;$('#qnotes').value=q?q.notes||'':b.quoteNote||'';
 $('#qitems').innerHTML=(q?.lines?.length?q.lines:[{qty:1}]).map(qRow).join('');qcalc();$('#qfdlg').showModal();
}
function drawQuotes(){
 const l=quotes.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no)),cls={Accepted:'paid',Declined:'unpaid',Sent:'part',Draft:''};
 $('#qlist').innerHTML=l.length?l.map(q=>`<li><div><span><b>${esc(q.no)}</b> · ${clientLink(q.client)}${q.project?' – '+esc(q.project):''} <span class="pay ${cls[q.status]||''}">${esc(q.status)}</span> ${raiseChip(q.client)}</span><span class="hint">${esc(fmt(q.date))} · valid till ${esc(fmt(q.due))} · ${esc(money(q.total,q.cur))}${num(q.adv)?` · ${esc(q.adv)}% advance`:''}${q.jobId?' · job created':''}</span></div><span class="acts"><button type="button" data-qv="${esc(q.id)}">View</button><button type="button" data-qe="${esc(q.id)}">Edit</button>${q.jobId?'':`<button type="button" data-qj="${esc(q.id)}">Make job</button>`}<button type="button" data-qd="${esc(q.id)}">${qArmed===q.id?'Tap again':'Delete'}</button></span></li>`).join(''):'<li><span class="hint">No quotations yet. Make one with “+ New quotation”.</span></li>';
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

