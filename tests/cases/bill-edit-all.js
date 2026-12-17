// Everything of a bill that exists can be changed: what it is for, its client, and its number also after it was sent
const d=T.today(),ago=n=>T.addDays(d,-n),C='Kind Client',inv=id=>T.invoices.find(i=>i.id===id),setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(50)};
await setB({gstReg:'',fyNum:'',billOpen:'',billSend:''});
const a=job(C,ago(9),2,{expenses:[{id:'x1',type:'Travel',desc:'Taxi',amount:'300',date:ago(9),docs:[]},{id:'x2',type:'Food',desc:'',amount:'200',date:ago(9),docs:[]}]}),b=job(C,ago(8),1),o=job('New Client',ago(5),3);await T.commit({add:[a,b,o]});
const on=()=>[...$$('#bjobs input:checked')].map(e=>e.dataset.j),save=async id=>{$('#bgo').click();for(let k=0;k<80&&($('#bdlg').open||inv(id).redo);k++)await Z(100);await Z(200)};
T.openBill(C);T.btick(k=>k===a.id);const n=await make();eq('services and expenses',[n.kind,n.total],['all',2500]);
// what the bill is for
T.openBillEdit(n);await Z(60);eq('nothing is locked',['#bclient','#bkind','#bmode','#bno','#btype','#bdate'].filter(q=>$(q).disabled||$(q).readOnly),[]);
set('#bkind','services');eq('services only: same number, and no other job comes along',[$('#bno').value,on(),T.bState.total],[n.no,[a.id],2000]);
set('#bkind','reimb');eq('expenses only: a number of that series',[/^RB/.test($('#bno').value),on(),T.bState.total],[true,[a.id],500]);
set('#bkind','all');eq('and back',[$('#bno').value,on(),T.bState.total],[n.no,[a.id],2500]);
set('#bno','OWN-7');set('#bkind','services');eq('a number that was typed stays',$('#bno').value,'OWN-7');await save(n.id);
let x=inv(n.id);eq('saved',[x.kind,x.no,x.total,x.reimb,x.jobIds],['services','OWN-7',2000,0,[a.id]]);
T.openBill(C);set('#bkind','reimb');T.btick(k=>k===a.id);const rb=await make();eq('the expenses can go on their own bill now',[rb.kind,rb.total],['reimb',500]);
T.openBillEdit(inv(n.id));await Z(60);set('#bkind','all');eq('but then not on both bills',on(),[]);ok('it says why',/another bill/.test($('#toast').textContent),$('#toast').textContent);$('#bdlg').close();eq('closing changes nothing',inv(n.id).total,2000);
// the number of a bill that was sent
await T.commit({inv:{patch:{id:n.id,sent:{on:d,via:'WhatsApp',by:'t'}}}});T.openBillEdit(inv(n.id));await Z(60);set('#bno','OWN-8');await save(n.id);x=inv(n.id);eq('a sent bill can get another number, as version 2',[x.no,x.rev,x.versions.at(-1).was.no],['OWN-8',2,'OWN-7']);ok('its old number is not used again',driveFile().purgedNos.includes('OWN-7'),driveFile().purgedNos);
T.openBillEdit(x);await Z(60);set('#bno','OWN-7');await save(n.id);eq('but the bill itself can have it back',inv(n.id).no,'OWN-7');
// the client
T.openBillEdit(inv(n.id));await Z(60);set('#bclient','New Client');eq('another client brings its own work',[on(),T.bState.total],[[o.id],3000]);
set('#bclient',C);eq('back to the first client: its own work again',[on(),T.bState.total,$('#bno').value],[[a.id],2000,'OWN-7']);
set('#bclient','New Client');await save(n.id);x=inv(n.id);eq('saved for the other client',[x.client,x.to.name,x.jobIds,x.total,x.no],['New Client','New Client',[o.id],3000,'OWN-7']);
eq('the money is owed by the other client',[T.clientMoney('New Client').due,T.billState(x).left],[3000,3000]);
T.openBill(C);set('#bkind','services');ok('the work of the first client can be billed again',on().includes(a.id),$('#bjobs').textContent);$('#bdlg').close();
eq('balances agree',balances().filter(q=>[C,'New Client'].includes(q[0])),[]);
// a bill with a receipt: the number may change, the client may not
await T.commit({inv:{patch:{id:n.id,sent:{on:d,via:'email',by:'t'}}}});T.payBill(inv(n.id));await Z(60);set('#rcamt','1200');$('#rcpdf').checked=false;$('#rcgo').click();await Z(400);const rc=()=>JSON.stringify(T.receipts.filter(r=>r.client==='New Client'));eq('part paid',T.billState(inv(n.id)).got,1200);
T.openBillEdit(inv(n.id));await Z(60);set('#bno','OWN-9');await save(n.id);eq('a new number keeps what was received',[inv(n.id).no,T.billState(inv(n.id)).got,T.billState(inv(n.id)).left],['OWN-9',1200,1800]);ok('no receipt names the old number',!rc().includes('OWN-7'),rc());
T.openBillEdit(inv(n.id));await Z(60);set('#bclient',C);set('#bkind','services');T.btick(k=>k===a.id);$('#bgo').click();await Z(400);ok('a bill with money received stays with its client',$('#bdlg').open&&inv(n.id).client==='New Client'&&/received/.test($('#toast').textContent),[inv(n.id).client,$('#toast').textContent]);$('#bdlg').close();
eq('balances still agree',balances().filter(q=>[C,'New Client'].includes(q[0])),[]);
