/* ---------- bills: what each one stands at, its next step, sending it ---------- */
/* What was paid of a bill and what is left of it, from its own jobs, plan months and GST as they are now.
   null: nothing in the app belongs to it (a bill brought in from a sheet), so only what was stored with it is known */
function billMoney(i){let got=0,left=0,n=0;const p=planOf(i.client),ms=p&&(i.monthKeys||[]).length?new Set(monthsOf(p)):null;
 for(const id of new Set(i.jobIds||[])){const s=jobById(id);if(s)for(const x of jobParts(s))if(x.b===i){n++;got+=x.paid;left+=x.left}}
 for(const k of new Set(i.monthKeys||[])){const m=k.split('|')[1];if(!ms?.has(m)||monthBilled(k)!==i)continue;const v=months[k],f=feeDue(p,m),g=v?.paid?f:Math.min(num(v?.got),f);n++;got+=g;left+=f-g}
 const g=n?gstIx().m.get(i.id):null;if(g){got+=g.got;left+=Math.max(0,g.due)}
 return n?{got:r2(got),left:r2(left)}:null}
/* the state of a bill today. w: the word, c: its colour, left: still to pay, late: days past its due date, own: its work is in the app */
function billState(i){const x={left:0,got:0,late:0,own:false};
 if(i.cancelled)return {...x,w:'Cancelled',c:'cxl'};if(i.kind==='cn')return {...x,w:'Credit note',c:'cn'};if(i.creditedFull)return {...x,w:'Fully credited',c:'cn'};
 const m=billMoney(i),left=m?m.left:num(i.balance),got=r2(Math.max(0,(m?m.got:num(i.received))-num(i.credited))),late=m?Math.max(0,daysBetween(billDue(i),today())):0;
 if(left<=0.009)return {...x,w:'Paid',c:'paid',got,own:!!m};
 return {w:late?`Overdue ${late} day${late===1?'':'s'}`:got>0.009?'Part paid':'Unpaid',c:late?'unpaid':'part',left,got,late,own:!!m}}

/* The number of a bill, wherever it is shown: a click opens the bill, and the number of a cancelled bill is struck through */
const billNo=(i,cls='',pre='')=>`<button type="button" class="bno ${cls}${i.cancelled?' x':''}" data-bopen="${esc(i.id)}" title="${i.cancelled?'Cancelled. ':''}Open bill ${esc(i.no)}">${pre}<span>${esc(i.no)}</span></button>`;
/* text made safe for the page, with the number of every cancelled bill in it struck through. A number that is digits only counts just after “bill” or “against” */
let xix=null;
function strike(t){if(!xix||xix.of!==invoices||xix.n!==invoices.length){const l=invoices.filter(i=>i.cancelled&&i.no).map(i=>[/^\d+$/.test(i.no),esc(i.no).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')]),re=(a,p)=>a.length?new RegExp(p+'('+a.join('|')+')(?![\\w/-])','gi'):null;
  xix={of:invoices,n:invoices.length,r:[re(l.filter(x=>!x[0]).map(x=>x[1]),'(^|[^\\w/-])'),re(l.filter(x=>x[0]).map(x=>x[1]),'((?:bill|against) )')].filter(Boolean)}}
 return xix.r.reduce((s,r)=>s.replace(r,'$1<s>$2</s>'),esc(t))}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bopen]');if(!b)return;e.preventDefault();e.stopPropagation();const i=invoices.find(x=>x.id===b.dataset.bopen);if(i)showBill(i).catch(err=>toast('Could not open the bill: '+err.message))},true);
/* opens the PDF that was saved, else one made again from the saved details. A cancelled bill is always made again, so that it says CANCELLED */
async function showBill(i){if(i.file&&!i.cancelled&&!i.redo)for(const d of new Set([at('invoices'),lp('invoices')]))try{await desk.shell.openPath(d+'/'+i.file);return}catch(e){}
 await libs();const pics=await billImages(i);missSay(pics);showPreview(invoicePdf(i,await logoData(),pics),`${i.no} · ${i.client}`,null,'Made again from the saved details.'+(i.cancelled?' Stamped CANCELLED.':i.file?' The saved PDF was not found in the invoices folder.':''))}

/* the next thing to do with a bill: [what, text of its button], or null */
const billStep=(i,st=billState(i))=>i.redo&&!i.file?['redo','Make PDF']:!live(i)||!st.own||!(st.left>0.009)?null:i.sent?['rc','Record receipt']:['send','Send bill'];
const billKind=i=>i.kind==='cn'?'Credit note against '+(i.ref||''):i.kind==='reimb'?'Reimbursement bill':i.tax?'Tax invoice':'Invoice';
const sentWords=i=>i.sent?`sent ${fmt(i.sent.on)}${i.sent.via?' by '+i.sent.via:''}`:'';
function billRow(i){const st=billState(i),go=billStep(i,st),on=live(i),b=(k,t,c='')=>`<button type="button"${c?` class="${c}"`:''} data-${k}="${esc(i.id)}">${t}</button>`;
 const sub=[esc(fmt(i.date)),strike(billKind(i)),esc(money(i.total,i.cur))+(i.cur?` (₹${esc(inr(toInr(i.total,i.cur,i.fx)))})`:''),i.disc&&esc(`${discWord(i.disc).toLowerCase()} ${money(i.disc.amt,i.cur)}`),st.own&&st.left>0.009&&`${st.late?'was due':'due'} ${esc(fmt(billDue(i)))}`,st.left>0.009&&st.got>0.009&&`<b>${esc(money(st.left,i.cur))} left</b>`,esc(sentWords(i)),i.cancelled&&esc(`cancelled ${fmt(i.cancelled.date)}: ${i.cancelled.reason}`)].filter(Boolean).join(' · ');
 const more=[go?.[0]!=='rc'&&on&&st.own&&st.left>0.009&&b('rc','Record receipt'),go?.[0]!=='send'&&!i.cancelled&&b('send',i.sent?'Send again':'Send'),canRenew(i)&&b('upd','Update details'),i.versions?.some(v=>v.was)&&b('old','Earlier version'),on&&b('cn','Credit note'),on&&b('cx','Cancel bill'),b('bdel','Delete')].filter(Boolean).join('');
 return `<li class="brow"><div><span>${billNo(i)} · ${clientLink(i.client)} <span class="pay ${st.c}">${esc(st.w)}</span>${i.rev>1?` <span class="pay">Version ${esc(i.rev)}</span>`:''}${i.filed?` <span class="pay">GSTR-1 ${esc(i.filed)}</span>`:''}</span><span class="hint">${sub}</span></div><span class="acts">${go?b(go[0],go[1],'primary'):''}${b('view','Open')}${on?b('ed','Edit'):''}<details class="more"><summary aria-label="More for ${esc(i.no)}">More</summary><div>${more}</div></details></span></li>`}
/* a “More” menu closes after a choice and after a click anywhere else */
document.addEventListener('click',e=>document.querySelectorAll('details.more[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.more>div'))d.open=false}));

/* Details that were corrected after a bill was made. A bill that was not sent yet can take them over: its number, dates, work and amounts stay, the PDF is made again */
const OWNK=['legal','address','city','state','pin','country','phone','email','pan','gstin','bankName','accNo','bank','ifsc','swift','upi'],TOK=['billName','contact','address','city','state','pin','country','phone','email','gstin','pan','fxp'];
const canRenew=i=>live(i)&&!i.sent&&!i.filed&&!!i.from&&!!(i.jobIds?.length||i.monthKeys?.length);
const oldDetails=i=>{const b=B(),p=profOf(i.client),ne=(x,y,k)=>String(x?.[k]||'').trim()!==String(y?.[k]||'').trim();return OWNK.some(k=>ne(i.from,b,k))||!!p&&TOK.some(k=>ne(i.to,p,k))};
/* the same for the layout. A bill from before there was a choice has the standard one */
const oldLook=i=>{const b=B(),f={...LDEF,...i.from},low=x=>String(x||'').trim().toLowerCase();return low(f.color)!==low(b.color)||['terms',...Object.keys(LDEF)].some(k=>String(f[k]||'').trim()!==String(b[k]||'').trim())};
async function renewBill(i){const p=profOf(i.client),from=bizNow(),to=p?{...p}:i.to;
 if(i.tax&&!i.export&&(!from.gstReg||isIntra(from,to)!==!!i.intra)){toast(`${from.gstReg?'The state is a different one now, so the GST of this bill would be split differently':'GST is turned off in Settings now, and this bill has GST'}. Cancel bill ${i.no} and create it again.`);return false}
 return await commit({inv:{patch:{id:i.id,from,to}}})&&makePdf('inv',i.id)}

let iArmed=null;
/* clients whose bill day has come, one line each, above the bills made so far */
function billsDue(){const l=raiseAll().l.filter(r=>r.ready),n=l.length-3;return l.slice(0,3).map(r=>`<li class="rbl">${raiseBar(r.c,true)}</li>`).join('')+(n>0?`<li><span class="hint">${n} more client${n===1?' is':'s are'} waiting for a bill.</span><span class="acts"><button type="button" id="ilrem">Open Reminders</button></span></li>`:'')}
function drawBills(){
 const l=invoices.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
 $('#gstr1').hidden=!B().gstReg;$('#ilist').innerHTML=billsDue()+(l.length?l.map(billRow).join(''):'<li><span class="hint">No bills yet. Make one with “Create bill”.</span></li>');
}
$('#bills').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawBills();$('#ldlg').showModal()});
$('#bnew').addEventListener('click',()=>openBill());$('#gstr1').addEventListener('click',()=>gstr1());

/* ---------- sending a bill: the message is ready, the PDF is one click away, and the bill remembers when it was sent ---------- */
let sndId=null;
const sndBill=()=>invoices.find(x=>x.id===sndId);
/* how the client can pay, for every message that asks for money */
const payLines=(k,b=B())=>{const fx=k&&k!=='INR';return [b.upi&&!fx?`UPI: ${b.upi}`:'',b.accNo?`Bank: ${b.bankName||''} · A/c ${b.accNo}${b.ifsc?' · IFSC '+b.ifsc:''}${fx&&b.swift?' · SWIFT '+b.swift:''}`:''].filter(Boolean)};
/* what the words in curly brackets stand for, in the message and the subject of a bill */
function billWords(i){const st=billState(i),m=v=>money(v,i.cur),left=i.kind!=='cn'&&st.left>0.009,due=fmt(billDue(i));
 return {contact:profOf(i.client)?.contact||i.client,client:i.client,number:i.no,date:fmt(i.date),amount:m(i.total),against:i.ref||'',kind:i.kind==='cn'?'Credit note':'Bill',balance:m(st.left),'due date':due,
  'to pay':left?st.got>0.009?`${m(st.left)} of it is still to be paid, by ${due}.`:`It is to be paid by ${due}.`:'','bank details':left?payLines(i.cur).join('\n'):'',business:B().legal||biz}}
function billMsg(i){return msgText(i.kind==='cn'?'mCn':'mBill',billWords(i))}
function openSend(i){sndId=i.id;$('#sndt').textContent=`Send ${i.kind==='cn'?'credit note':'bill'} ${i.no}`;$('#sndmsg').value=billMsg(i);sndDraw();if(!$('#snddlg').open)$('#snddlg').showModal()}
function sndDraw(){const i=sndBill();if(!i)return;const p=profOf(i.client)||i.to||{},wa=waNum(p.phone),em=(p.email||'').trim(),t=encodeURIComponent($('#sndmsg').value);
 $('#sndh').innerHTML=`${esc(i.client)} · ${esc(money(i.total,i.cur))} · ${i.sent?`<b class="done">${esc(sentWords(i))}</b>`:'not sent yet'}`;
 $('#sndwa').href=`https://wa.me/${wa}?text=${t}`;$('#sndem').href=`https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(em)}&su=${encodeURIComponent(msgText('mBillS',billWords(i)))}&body=${t}`;
 $('#sndno').textContent=[!wa&&'There is no phone number in the client’s profile, so choose the chat in WhatsApp.',!em&&'There is no email address in the profile, so type it in the email.'].filter(Boolean).join(' ');
 {const w=i.tax&&!i.sent&&live(i)?ownWarn(i.from||{}):[],re=canRenew(i),old=re&&oldDetails(i),lk=re&&oldLook(i);$('#sndup').classList.toggle('hide',!old&&!lk);
  $('#sndw').textContent=[w.length&&`Check your own details on this bill before you send it. ${w.join(' ')}${ownWarn().length?' Correct them in Settings, then come back to this bill.':''}`,(old||lk)&&`${old?'Details in Settings or in the client’s profile were':'The bill layout or the payment terms in Settings were'} changed after this bill was made.`].filter(Boolean).join(' ')}
 $('#snded').classList.toggle('hide',!!bLocked(i));$('#sndok').textContent=i.sent?'Mark as not sent':'Mark as sent';$('#sndok').classList.toggle('primary',!i.sent)}
async function sndMark(via){const i=sndBill();if(i&&await commit({inv:{patch:{id:i.id,sent:via===null?null:{on:today(),via,by:me}}}}))sndDraw()}
$('#sndmsg').addEventListener('input',sndDraw);$('#sndup').addEventListener('click',async()=>{const i=sndBill();if(i&&await renewBill(i)){$('#sndmsg').value=billMsg(sndBill());sndDraw()}});
$('#snded').addEventListener('click',()=>{const i=sndBill();if(i)openBillEdit(i)});
$('#sndwa').addEventListener('click',()=>sndMark('WhatsApp'));$('#sndem').addEventListener('click',()=>sndMark('email'));
$('#sndcp').addEventListener('click',async()=>{const t=$('#sndmsg').value;try{await navigator.clipboard.writeText(t);toast('Message copied. Paste it where you send the bill.')}catch(e){showPreviewText('Message for '+(sndBill()?.client||''),t)}});
$('#sndpdf').addEventListener('click',async()=>{const i=sndBill();if(!i)return;if(!i.file||i.redo){if(!await makePdf('inv',i.id))return}
 const f=sndBill().file;for(const d of new Set([at('invoices'),lp('invoices')]))try{if(await fs.exists(d+'/'+f))return await desk.shell.showItemInFolder(d+'/'+f)}catch(e){}
 toast('The PDF is not in the invoices folder. Use Open on the bill to make it again.')});
$('#sndok').addEventListener('click',async()=>{const was=sndBill()?.sent;await sndMark(was?null:'');if(!was){$('#snddlg').close();toast(`Bill ${sndBill()?.no||''} marked as sent`)}});

async function makeCreditNote(i,amount,reason,full){
 const k=r2(amount/i.total),b=B(),scale=v=>r2(num(v)*k);
 const cn={...(i.cur?{cur:i.cur,fx:i.fx,export:true}:{}),...(i.fxp?{fxp:i.fxp}:{}),kind:'cn',id:uid(),no:nextNo('cn',today()),date:today(),ref:i.no,refId:i.id,client:i.client,from:bizNow(),to:i.to,biz,mode:'summary',tax:i.tax,g:i.g,intra:i.intra,
  lines:[{desc:`Credit against invoice ${i.no} dated ${fmt(i.date)}`,detail:reason,qty:1,unit:'lot',rate:scale(i.sub),amount:scale(i.sub)},...(i.reimb?[{desc:'Reimbursable expenses credited',detail:'',qty:1,unit:'lot',rate:scale(i.reimb),amount:scale(i.reimb),reimb:true}]:[])],
  sub:scale(i.sub),reimb:scale(i.reimb),cgst:scale(i.cgst),sgst:scale(i.sgst),igst:scale(i.igst),round:0,total:r2(amount),received:0,balance:0,jobIds:[],monthKeys:[],notes:reason,created:Date.now(),by:me};
 cn.file=(cn.no+' '+i.client).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
  await libs();{const sg=await askSig('credit note '+cn.no);pdfSig=sg||null;if(sg)cn.signed=true}try{await saveFile('invoices',cn.file,invoicePdf(cn,await logoData()).output('datauristring').split(',')[1])}finally{pdfSig=null}
 const ch={inv:{add:cn,patch:full?{id:i.id,creditedFull:cn.no}:{id:i.id,credited:r2(num(i.credited)+amount)}}};
  if(!full){const rc={...(i.cur?{cur:i.cur,fx:i.fx}:{}),...(i.fxp?{fxp:i.fxp}:{}),id:uid(),no:nextRc(),date:today(),client:i.client,amount:r2(amount),mode:'Credit note',ref:cn.no,note:'Credit note '+cn.no+' against '+i.no,allocs:[],from:bizNow(),to:i.to,biz,by:me,created:Date.now()};
  let left=r2(amount);{const d=gstOpen(i.client).find(x=>x.i.id===i.id)?.due||0,a=r2(Math.min(left,d,billGst(cn)));if(a>0.009){rc.allocs.push({k:'gst',id:i.id,amt:a,label:'GST on credit note '+cn.no});left=r2(left-a)}}for(const id of i.jobIds||[]){const s=shoots.find(x=>x.id===id);if(!s)continue;const d=r2(Math.max(0,jobTotal(s)-num(s.got))),a=r2(Math.min(left,d));if(a>0.009){rc.allocs.push({k:'adv',j:id,amt:a,label:'Credit note '+cn.no,jobLabel:fmt(s.date)+' · '+(s.project||workLabel(s))});left=r2(left-a)}}
  if(left>0.009)rc.allocs.push({k:'cr',amt:left,label:'Client credit from '+cn.no});
  const ap=applyAlloc(rc,1);ch.jobs=ap.jobs;ch.monthsSet=ap.months;ch.rcpt={add:rc}}
 return await commit(ch)?cn:null;
}
/* makes the PDF of a saved bill, credit note or receipt again, with its present number */
async function makePdf(k,id,show=true){const bill=k==='inv',r=(bill?invoices:receipts).find(x=>x.id===id);if(!r)return false;
 try{await libs();const sg=await askSig((bill?r.kind==='cn'?'credit note ':'bill ':'receipt ')+r.no);if(sg===false)return false;pdfSig=sg||null;
  const name=billFile(bill?r:{no:r.no,client:r.client});let path,pics;
  try{const logo=await logoData();path=await saveFile(bill?'invoices':'receipts',name,(bill?invoicePdf(r,logo,pics=await billImages(r)):receiptPdf(r,logo)).output('datauristring').split(',')[1])}finally{pdfSig=null}
  if(!await commit({[k]:{patch:{id:r.id,file:name,redo:false,signed:!!sg}}}))return false;
  bill?drawBills():drawReceipts();toast(`PDF saved as ${r.no}`);missSay(pics);if(show)desk.shell.openPath(path).catch(()=>{});return true}catch(err){toast('Could not make the PDF: '+err.message);return false}}
$('#ilist').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;if(b.dataset.redo)return makePdf('inv',b.dataset.redo);
 if(b.id==='ilrem')return $('#rmb').click();
 const i=invoices.find(x=>x.id===(b.dataset.view||b.dataset.send||b.dataset.rc||b.dataset.cn||b.dataset.cx||b.dataset.bdel||b.dataset.upd||b.dataset.ed||b.dataset.old));if(!i)return;
 if(b.dataset.ed)return openBillEdit(i);
 if(b.dataset.old){const v=i.versions.filter(x=>x.was).at(-1);await libs();return showPreview(invoicePdf(v.was,await logoData(),await billImages(v.was)),`${v.no} · version ${v.rev} · ${i.client}`,null,`The version that was ${sentWords(v.was)}, before the change on ${fmt(iso(new Date(v.at)))}.`)}
 if(b.dataset.upd)return oldDetails(i)||oldLook(i)?renewBill(i):toast('This bill already has the details and the layout that are in Settings, and the details in the client’s profile.');
 if(b.dataset.view)return showBill(i);
 if(b.dataset.send)return openSend(i);
 if(b.dataset.rc)return payBill(i);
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

