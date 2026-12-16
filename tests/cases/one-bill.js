// “Create bill” makes the same bill for a client wherever the button is, and its total is the “To bill” amount that every page showed before.
const d=T.today(),cm=d.slice(0,7),ago=n=>T.addDays(d,-n),over=T.mEnd(cm)===d,A='Local Client',P='Far Client',Q='Registered',N='No State',U='Dollar Client';
const prof=(name,o)=>{const p=T.profiles.find(x=>x.name===name);return T.commit({prof:{id:p.id,base:p,mine:{...p,...o}}})},ex=(amount,o)=>[{id:T.uid(),type:'Travel',desc:'',amount:String(amount),date:d,docs:[],...o}];
await T.commit({prof:{id:'u1',mine:{id:'u1',name:U,bill:'reel',rate:'100',cur:'USD'}}});await prof(N,{state:'Goa'});
const a1=job(A,ago(70),2,{expenses:ex(333.5)}),a2=job(A,ago(45),3),a3=job(A,d,1,{doneOn:''}),q1=job(Q,ago(60),2),n1=job(N,ago(64),1,{amount:'1234.5',custom:true}),u1=job(U,ago(50),2,{amount:'200.5',custom:true}),p1=job(P,ago(40),1,{expenses:ex(22000)});
a3.reels[0].delivered='';await T.commit({add:[a1,a2,a3,q1,n1,u1,p1]});
const ticked=()=>$$('#bjobs input:checked').map(i=>i.dataset.m||i.dataset.j).sort(),listed=()=>$$('#bjobs input').map(i=>i.dataset.m||i.dataset.j),shut=async()=>{$('#bdlg').close();await Z(40)};
const row=(sel,c)=>$$(sel).find(e=>e.textContent.includes(c)),first=e=>e.querySelector('[data-rbill]'),num=t=>Number(String(t).replace(/[^\d.]/g,''));

// 1. the same items from every button
const past=T.monthsOf(T.planOf(P)).filter(m=>m<cm||over),from={
 'the Bills page':async c=>{$('#bills').click();await Z(60);$('#bnew').click();set('#bclient',c)},
 'the clients list':async c=>{$('#cli').click();await Z(60);row('#clist>li',c).querySelector('[data-cb]').click()},
 'the client page':async c=>{T.openClientPage(c);await Z(60);$('#cpacts [data-cx="bill"]').click()},
 'the reminder on the client page':async c=>{T.openClientPage(c);await Z(60);first($('#cpbody')).click()},
 'Reminders':async c=>{$('#rmb').click();await Z(60);row('#rmlist .rmc',c).querySelector('[data-rb]').click()}};
for(const[c,want]of [[A,[a1.id,a2.id]],[P,[...past,p1.id]],[Q,[q1.id]],[N,[n1.id]],[U,[u1.id]]]){const got=[];
 for(const[w,go]of Object.entries(from)){await go(c);await Z(80);got.push([w,$('#bclient').value===c&&$('#bdlg').open,ticked().join(),T.bState.total]);await shut();if($('#cpdlg').open)$('#cpdlg').close()}
 ok(`${c}: the same bill from all five buttons`,got.every(g=>g[1]&&g[2]===[...want].sort().join()&&g[3]===got[0][3]),got)}
T.openBill(A);ok('work not delivered yet is listed, not ticked, and says so',listed().includes(a3.id)===(T.raiseOf(A).items.length>2)&&!ticked().includes(a3.id));await shut();
T.openBill();eq('without a client: it starts with a client who waits for a bill',!!T.raiseOf($('#bclient').value)?.ready,true);await shut();

// 2. “To bill” is the total of that bill, and all pages show that amount
const pages={'clients list':async c=>{$('#cli').click();await Z(60);return row('#clist>li',c).querySelector('summary .rbc').textContent.split(' · ')[1]},'client page':async c=>{T.openClientPage(c);await Z(60);const x=[...$('#cpbody').querySelectorAll('.cgrid>div')].find(e=>/^To bill/.test(e.textContent)).querySelector('dd').textContent;$('#cpdlg').close();return x},
 'reminders':async c=>{$('#rmb').click();await Z(60);return row('#rmlist .rmc',c).querySelector('.rma').textContent},'collect':async c=>{$('#cpb').click();await Z(60);const t=row('#cplist>li',c)?.textContent||'';return (/To bill (\S+)/.exec(t)||[])[1]},
 'bills page':async c=>{$('#bills').click();await Z(60);return row('#ilist .rbl',c)?.querySelector('.rma').textContent}};
for(const c of [A,P,Q,N,U]){const t=T.raiseOf(c).amt,got={};for(const[w,f]of Object.entries(pages)){const x=await f(c);if(x!==undefined)got[w]=num(x)}
 ok(`${c}: “To bill” is the same on every page`,Object.values(got).length>=3&&Object.values(got).every(x=>Math.abs(x-t)<.01),[t,got]);
 const before=T.owedAll().all;T.openBill(c);const iv=await make();ok(`${c}: the bill has exactly that total`,Math.abs(iv.total-t)<.001&&iv.total>0,[iv.total,t]);
 if(c!==P&&c!==U)ok(`${c}: Outstanding is the same before and after the bill`,Math.abs(T.owedAll().all-before)<=1,[before,T.owedAll().all]);
 if(c===P){const m=T.clientMoney(P);eq('after its bill nothing is left to bill, and the bill is all that is due',[m.bill,m.due],[0,iv.total])}}
eq('other state: IGST; own state: CGST and SGST; other currency: no GST',[P,A,U].map(c=>{const i=T.invoices.find(x=>x.client===c);return [i.igst>0,i.cgst>0,i.total]}).map(x=>x.slice(0,2)),[[true,false],[false,true],[false,false]]);
eq('balances agree',balances(),[]);

// 3. services billed alone: the expenses wait for a bill of their own, and “To bill” covers just those
const b1=job(Q,ago(50),2,{expenses:ex(500)}),b2=job(Q,ago(41),1);await T.commit({add:[b1,b2]});await T.commit({inv:{add:bill('sv','SC/T/900',Q,2360,{kind:'services',jobIds:[b1.id],tax:true,g:18,igst:360,sub:2000})}});
eq('two bills are needed: one for the job, one for the expenses',[T.raiseOf(Q).plan.map(p=>[p.kind,p.total]),T.raiseOf(Q).amt],[[['all',1180],['reimb',500]],1680]);
T.openBill(Q);let iv=await make();eq('the first bill',[iv.kind,iv.total],['all',1180]);T.openBill(Q);iv=await make();eq('the second one',[iv.kind,iv.total,T.raiseOf(Q)],['reimb',500,null]);

// 4. dates you choose yourself, and a job's own button
T.openBill(P);ok('a month that is not over is not on the bill',over||!ticked().includes(cm),ticked());$('#bpre [data-p="this"]').click();await Z(40);ok('“This month” puts it on',ticked().includes(cm),ticked());await shut();
const c1=job(A,ago(0),2),c2=job(A,ago(80),1);await T.commit({add:[c1,c2]});T.openBill(A,{job:c1.id});ok('a job’s own button: that job is on the bill, with the older work',ticked().includes(c1.id)&&ticked().includes(c2.id),ticked());await shut();
T.openBill(A,{job:a3.id});ok('also a job that is not delivered yet',ticked().includes(a3.id),ticked());await shut();

// 5. summary bill: the dates on it are those of the month that is billed
await T.commit({inv:{del:T.invoices.find(i=>i.client===Q&&i.jobIds.includes(q1.id)).id}});T.openBill(Q);$('#bto').value=d;fire($('#bto'),'change');T.btick(k=>k===q1.id);set('#bmode','summary');await Z(40);
{const t=T.bState.lines[0].detail,y=new Date(T.mEnd(q1.date.slice(0,7))+'T00:00');ok('it ends with that month, not today',t.split(' · ')[0].endsWith('to '+y.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})),t)}await shut();

// 6. drafts one after another: the button of the next draft is ready to use
await T.commit({add:[job(N,ago(64),1),job(A,ago(64),1)]});$('#rmb').click();$('#rmgo').click();await Z(200);const c0=$('#bclient').value;await make();for(let i=0;i<20&&$('#bclient').value===c0;i++)await Z(100);
ok('the next draft is open',$('#bdlg').open&&$('#bclient').value!==c0,[c0,$('#bclient').value]);eq('and its button can be used',[$('#bgo').textContent,$('#bgo').disabled],['Create bill (PDF)',false]);await shut();
