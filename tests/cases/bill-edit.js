// A bill that exists can be changed: freely before it is sent, as a new version after that, and not at all when GST rules or a credit note forbid it.
const d=T.today(),ago=n=>T.addDays(d,-n),C='Edit Client',inv=id=>T.invoices.find(i=>i.id===id),setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(50)};
await setB({gstReg:'',fyNum:'',billOpen:'',billSend:''});
const a=job(C,ago(9),2),b=job(C,ago(8),1);await T.commit({add:[a,b]});
T.openBill(C);T.btick(k=>k===a.id);const n=await make();eq('a bill for one job',[n.total,n.jobIds],[2000,[a.id]]);
const save=async()=>{$('#bgo').click();for(let i=0;i<60&&($('#bdlg').open||inv(n.id).redo);i++)await Z(100);await Z(200)};
$('#bills').click();await Z(60);$(`#ilist [data-ed="${n.id}"]`).click();await Z(700);
eq('Edit opens it as it is',[$('#bdt').textContent,$('#bno').value,$('#bdate').value,$('#bclient').value,$('#bclient').disabled||$('#bkind').disabled,[...$$('#bjobs input:checked')].map(e=>e.dataset.j),T.bState.total],['Edit bill '+n.no,n.no,n.date,C,false,[a.id],2000]);
ok('its own job is not “already on” a bill',!$('#bjobs').textContent.includes('already on'));ok('the invoice is drawn',!!$('#bpicp canvas'),$('#bpicp').innerHTML.slice(0,200));
$(`#bjobs [data-j="${b.id}"]`).click();set('#bnotes','New note');set('#bdue',T.addDays(d,5));await save();
let x=inv(n.id);eq('saved in the same bill',[T.invoices.filter(i=>i.client===C).length,x.no,x.total,x.jobIds.length,x.notes,x.due,x.rev,x.created===n.created],[1,n.no,3000,2,'New note',T.addDays(d,5),undefined,true]);eq('its PDF is there again',[!!x.redo,x.file,!!T.files[__drive+'/invoices/'+x.file]],[false,n.file,true]);
eq('what it was is remembered',x.versions.map(v=>[v.total,!!v.was]),[[2000,false]]);eq('the money follows',T.clientMoney(C).due,3000);
// a price comes from the job
{const s=T.shoots.find(s=>s.id===a.id);await T.commit({id:s.id,base:s,mine:{...s,rate:'1500',amount:'3000'}})}
T.openBillEdit(inv(n.id));await Z(60);eq('a changed price of a job',T.bState.total,4000);ok('says what it was',$('#bsum').textContent.includes('before this change'));await save();eq('is on the bill',inv(n.id).total,4000);
// sent: a new version
await T.commit({inv:{patch:{id:n.id,sent:{on:d,via:'WhatsApp',by:'t'}}}});T.openBillEdit(inv(n.id));await Z(60);ok('a bill that was sent says so',/makes version 2/.test($('#bedh').textContent),$('#bedh').textContent);eq('and keeps its number',$('#bno').value,n.no);
set('#bnotes','Second');await save();x=inv(n.id);eq('version 2, not sent yet',[x.rev,x.sent,x.no,x.notes,T.billStep(x)[0]],[2,null,n.no,'Second','send']);ok('its PDF has its own name',/version-2/.test(x.file),x.file);
ok('the PDF that the client has is put aside',!T.files[__drive+'/invoices/'+n.file]&&!!T.files[__drive+'/invoices/Old versions/'+n.file],Object.keys(T.files).filter(f=>/invoices/.test(f)));
eq('the version that was sent is kept whole',[x.versions.at(-1).was.notes,x.versions.at(-1).was.total,x.versions.at(-1).was.lines.length>0],['New note',4000,true]);ok('the paper says Version',pdfText(T.invoicePdf(x,'',[])).some(t=>/^Version/.test(t.t)),pdfText(T.invoicePdf(x,'',[])).map(t=>t.t).slice(0,20));
$('#bills').click();await Z(60);$(`#ilist [data-old="${n.id}"]`).click();await Z(300);ok('the earlier version can be seen',$('#pvdlg').open&&/version 1/.test($('#pvt').textContent),$('#pvt').textContent);$('#pvdlg').close();
// part paid: the receipt stays
T.payBill(inv(n.id));await Z(60);set('#rcamt','1500');$('#rcpdf').checked=false;$('#rcgo').click();await Z(400);T.openBillEdit(inv(n.id));await Z(60);eq('received money is taken off',[T.bState.received,T.bState.balance],[1500,2500]);await save();eq('and what is left is right',T.billState(inv(n.id)).left,2500);
// the same number as another bill, and a change of the other Mac
const o=job('Other One',ago(3),1);await T.commit({add:[o]});T.openBill('Other One');const m=await make();T.openBillEdit(m);await Z(40);set('#bno',n.no);$('#bgo').click();await Z(200);ok('a number that is used is refused',$('#bdlg').open&&/already used/.test($('#toast').textContent),$('#toast').textContent);
await T.commit({inv:{patch:{id:m.id,notes:'from elsewhere'}}});set('#bno',m.no);$('#bgo').click();await Z(300);ok('a bill that changed meanwhile is not overwritten',$('#bdlg').open&&inv(m.id).notes==='from elsewhere',$('#toast').textContent);$('#bdlg').close();
// not allowed
const no=async(p,t)=>{await T.commit({inv:{patch:{id:m.id,...p}}});const r=T.bLocked(inv(m.id));ok(t,!!r&&!T.openBillEdit(inv(m.id))&&!$('#bdlg').open,r)};
await no({tax:true,sent:{on:d}},'a tax invoice that was sent');await no({tax:false,sent:null,credited:100},'a bill with a credit note');await no({credited:0,cancelled:{date:d,reason:'x'}},'a cancelled bill');
// a bill whose work is not in the app
await T.commit({inv:{add:bill('OLDB','OLD/77','Other One',500,{date:ago(60)})}});T.openBillEdit(inv('OLDB'));await Z(60);eq('its lines stay',[T.bState.total,T.bState.lines.length,$('#bjobs').textContent.includes('Work')],[500,1,true]);set('#bnotes','Kept');$('#bgo').click();for(let i=0;i<40&&$('#bdlg').open;i++)await Z(100);await Z(300);eq('only the note changed',[inv('OLDB').notes,inv('OLDB').total,inv('OLDB').lines[0].desc],['Kept',500,'Work']);
T.openBill(C);ok('afterwards Create bill is for a new bill again',$('#bdt').textContent==='Create bill'&&!$('#bclient').disabled&&$('#bpic').classList.contains('hide')&&$('#bno').value!==n.no);$('#bdlg').close();eq('balances agree',balances().filter(x=>x[0]===C),[]);
