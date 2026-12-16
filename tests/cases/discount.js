// A discount on a bill, as a percentage or an amount: before GST, off what the client owes, and gone again with the bill.
const d=T.today(),ago=n=>T.addDays(d,-n),C='Reduced Client',inv=id=>T.invoices.find(i=>i.id===id),jb=id=>T.shoots.find(s=>s.id===id),setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(50)};
const pay=async(i,amt)=>{T.payBill(i);await Z(60);if(amt)set('#rcamt',String(amt));$('#rcpdf').checked=false;const v=$('#rcamt').value;$('#rcgo').click();await Z(400);return v};
const save=async id=>{$('#bgo').click();for(let i=0;i<60&&($('#bdlg').open||inv(id).redo);i++)await Z(100);await Z(200)},rows=()=>$$('#bsum tr').map(r=>r.innerText.replace(/\s+/g,' ').trim()),txt=i=>pdfText(T.invoicePdf(i,'',[])).map(t=>t.t),only=(c,...l)=>{T.openBill(c);T.btick(k=>l.includes(k))};
await setB({gstReg:'',fyNum:'',billOpen:'',billSend:''});
const a=job(C,ago(9),2),b=job(C,ago(8),1),c=job(C,ago(7),1),e=job(C,ago(6),1,{expenses:[{id:'x1',type:'Travel',desc:'',amount:'300',date:ago(6)}]});await T.commit({add:[a,b,c,e]});
// none: the bill is as it always was
only(C,c.id);const n0=await make();ok('no discount: nothing new on the bill',!('disc' in n0)&&!txt(n0).some(t=>/Discount|Taxable/.test(t)),n0);
// a percentage
only(C,a.id,b.id);set('#bdisc','10');eq('10%: the window shows it',rows(),['Subtotal 3,000.00','Discount (10%) 300.00 −','Total 2,700.00']);
const n=await make();eq('saved with the share of each job',[n.total,n.sub,n.disc],[2700,2700,{k:'pct',v:10,amt:300,by:{[a.id]:200,[b.id]:100}}]);
ok('and on the paper',txt(n).includes('Discount (10%)')&&txt(n).includes('-300.00'),txt(n));eq('the client owes the reduced total',[T.billState(n).left,T.clientMoney(C).due],[2700,3700]);eq('the jobs keep their price',[jb(a.id).amount,jb(b.id).amount],['2000','1000']);eq('balances agree',balances(),[]);
// paid in full with the reduced amount
eq('the receipt asks for the reduced total',await pay(inv(n.id)),'2700');eq('then all of it is paid',[T.billState(inv(n.id)).w,jb(a.id).pay,jb(b.id).pay,T.payWord(jb(a.id))[0],jb(a.id).reels.every(r=>r.paid)],['Paid','Paid','Paid','Paid',true]);eq('nothing is left over as credit',[T.receipts.at(-1).allocs.some(x=>x.k==='cr'),balances()],[false,[]]);
// a bill that is cancelled gives the full price back
await T.commit({inv:{patch:{id:n.id,cancelled:{date:d,reason:'x',by:'t'}}}});eq('cancelled: the rest is owed again',[jb(a.id).pay,jb(b.id).pay,T.payWord(jb(a.id))[0]],['Advance paid','Advance paid','Advance paid']);eq('balances still agree',balances(),[]);
await T.commit({inv:{patch:{id:n.id,cancelled:undefined}}});eq('and back',[jb(a.id).pay,T.billState(inv(n.id)).w],['Paid','Paid']);
// an amount, expenses at cost are left alone; then changed and taken off
only(C,e.id);set('#bdisct','amt');set('#bdisc','250.50');eq('an amount, only off the services',rows().slice(0,3),['Subtotal 1,000.00','Discount 250.50 −','Reimbursable expenses 300.00']);set('#bdisc','250');const m=await make();eq('saved',[m.total,m.sub,m.reimb,m.disc.amt],[1050,750,300,250]);
T.openBillEdit(inv(m.id));await Z(60);eq('Edit shows it',[$('#bdisc').value,$('#bdisct').value,T.bState.total],['250','amt',1050]);set('#bdisct','pct');set('#bdisc','50');await save(m.id);eq('changed to 50%',[inv(m.id).total,inv(m.id).disc.k,T.billState(inv(m.id)).left],[800,'pct',800]);
T.openBillEdit(inv(m.id));await Z(60);set('#bdisc','');await save(m.id);eq('taken off',[inv(m.id).total,inv(m.id).disc,T.billState(inv(m.id)).left],[1300,null,1300]);eq('balances agree again',balances(),[]);
// not more than there is
const f=job(C,ago(5),1),g=job(C,ago(4),1);await T.commit({add:[f,g]});only(C,f.id,g.id);const bad=async()=>{const q=T.invoices.length;$('#bgo').click();await Z(250);return $('#bdlg').open&&T.invoices.length===q&&$('#bdisch').textContent!==''};
set('#bdisc','101');ok('more than 100% is refused',await bad(),$('#bdisch').textContent);set('#bdisct','amt');set('#bdisc','2001');ok('more than the services is refused',await bad(),$('#bdisch').textContent);$('#bdlg').close();
// one job is paid already: the other takes the discount, and no more than its price
{const s=jb(f.id);await T.commit({id:f.id,base:s,mine:{...s,got:'1000',pay:'Paid'}})}only(C,f.id,g.id);set('#bdisct','amt');set('#bdisc','1200');ok('more than what is unpaid is refused',await bad(),$('#bdisch').textContent);
set('#bdisc','400');const h=await make();eq('the unpaid job takes it',[h.disc.by,h.balance,T.billState(h).left],[{[g.id]:400},600,600]);
// the discount is for one bill only
T.openBill(C);eq('the next bill starts without one',[$('#bdisc').value,$('#bdisct').value],['','pct']);$('#bdlg').close();
// a share that does not divide
const l3=[1,2,3].map(i=>job(C,ago(i),1));await T.commit({add:l3});only(C,...l3.map(x=>x.id));set('#bdisct','amt');set('#bdisc','100');const t3=await make();eq('three shares add up exactly',r2(Object.values(t3.disc.by).reduce((x,y)=>x+y,0)),100);await pay(inv(t3.id));eq('and it can be paid to the last paisa',[T.billState(inv(t3.id)).w,balances()],['Paid',[]]);
// GST is on the reduced value
await setB({gstReg:'1',gstRate:'18',state:'Kerala',gstin:''});const G='Reduced GST';await T.commit({prof:{id:'dg',mine:{id:'dg',name:G,state:'Kerala'}}});const q=job(G,ago(3),2);await T.commit({add:[q]});only(G,q.id);set('#btype','tax');set('#bdisc','10');
eq('GST after the discount',rows(),['Subtotal 2,000.00','Discount (10%) 200.00 −','Taxable value 1,800.00','CGST 9% 162.00','SGST 9% 162.00','Total 2,124.00']);const x=await make();eq('the taxable value is what the returns read',[x.sub,x.cgst,x.sgst,x.total,T.billState(x).left],[1800,162,162,2124,2124]);ok('the paper says so',txt(x).includes('Taxable value'),txt(x));eq('balances agree with GST',balances(),[]);
await pay(inv(x.id));eq('paid with GST',[T.billState(inv(x.id)).w,jb(q.id).pay],['Paid','Paid']);
// a plan month
const P='Reduced Plan',mo=T.today().slice(0,7);await T.commit({prof:{id:'dp',mine:{id:'dp',name:P,state:'Kerala',bill:'monthly',fee:'10000',from:mo}}});await setB({gstReg:''});T.openBill(P,{bare:1});T.btick(()=>true);set('#bdisc','20');const y=await make();eq('a plan month with a discount',[y.total,y.monthKeys.length,T.billState(y).left],[8000,1,8000]);
eq('the receipt for it',await pay(inv(y.id)),'8000');const k=y.monthKeys[0];eq('the month is paid',[T.months[k].paid,T.billState(inv(y.id)).w],[true,'Paid']);await T.commit({inv:{patch:{id:y.id,cancelled:{date:d,reason:'x'}}}});eq('cancelled: the month is open again',[T.months[k].paid,T.months[k].got],[false,'8000']);eq('all balances agree',balances(),[]);
eq('no errors',__err,[]);
