// The bill reminder of a client shows in every place where that client shows, and its button opens that client's bill.
// Nothing for clients set to “No reminder”, nothing in what is sent to a client, and it goes away once the bill is made.
// The plain “Create bill” of Outstanding by client (data-rbj) is not a reminder: owed-bill.js tests it.
const d=T.today(),ago=n=>T.addDays(d,-n),A='Local Client',P='Far Client',Q='Registered',N='No State';
const prof=(name,o)=>{const p=T.profiles.find(x=>x.name===name);return T.commit({prof:{id:p.id,base:p,mine:{...p,...o}}})};
const j1=job(A,ago(70),2),j2=job(A,ago(45),3),j3=job(A,d,1,{doneOn:''}),q1=job(Q,ago(60),2),due=[j1.id,j2.id].sort();j3.reels[0].delivered='';
await prof(Q,{jobWhen:'none'});await T.commit({add:[j1,j2,j3,q1]});
const rc=c=>({id:T.uid(),no:'RC-T-'+c.length,client:c,date:d,amount:'10',mode:'UPI',allocs:[]}),qu=c=>({...bill(T.uid(),'QT-T-'+c.length,c,500),kind:'quote',status:'Sent',due:d});
for(const c of [A,Q]){await T.commit({rcpt:{add:rc(c)}});await T.commit({quote:{add:qu(c)}})}

const name=c=>e=>e.textContent.includes(c),R='[data-rbill]:not([data-rbj])',btns=(sel,c)=>$$(sel).filter(name(c)).map(e=>e.querySelectorAll(R).length),ticked=()=>$$('#bjobs input:checked').map(i=>i.dataset.m||i.dataset.j).sort();
const page=async(b,q)=>{$(b).click();await Z(120);if(q){set('#srq',q);await Z(60)}};
const opens=async(where,b,c,want)=>{if(!b)return ok(where+': has the button',false,'no button');b.click();await Z(120);eq(where+': the button opens the bill with the right items',[$('#bdlg').open,$('#bclient').value,ticked()],[true,c,want])};
const shut=async()=>{$('#bdlg').close();await Z(40)};

// 1. pages: one reminder for each place the client has there, none for the “No reminder” client; gone after the bill is made
const pages=[['job cards',()=>{T.showView('jobs');T.render()},'#list .shoot',[1,1,1]],['outstanding by client',()=>{T.showView('jobs');T.render();$('#stats [data-t="owed"]').click()},'#owed>details',[2]],
 ['clients list',()=>page('#cli'),'#clist>li',[1]],['received',()=>page('#pays'),'#rclist>li',[1]],['quotations',()=>page('#quo'),'#qlist>li',[1]],['profit',()=>page('#pfb'),'#pftab tbody tr',[1]],
 ['search, on the first result only',()=>page('#srb',A),'#srlist>li',null],['client report',()=>{$('#rep').click();set('#rclient',A)},'#rdlg',[1]]];
for(const[where,go,sel,want]of pages){await go();await Z(120);
 const has=btns(sel,A);if(want)eq(where+': the reminder shows',has,want);else eq(where,[has[0],has.reduce((a,x)=>a+x,0)],[1,1]);
 if(where!=='client report'&&want)eq(where+': none for “No reminder”',btns(sel,Q).reduce((a,x)=>a+x,0),0);
 const row=$$(sel).find(name(A)),fold=row.querySelector('details')||row,was=fold.open;await opens(where,row.querySelector('[data-rbill]'),A,due);ok(where+': the row itself stays as it was',fold.open===was&&!row.classList.contains('open'));
 const inv=await make();eq(where+': gone once the bill is made',$$(sel).filter(name(A)).reduce((a,e)=>a+e.querySelectorAll(R).length,0),0);
 await T.commit({inv:{del:inv.id}});await Z(60)}
await page('#srb',j1.date.slice(0,4));ok('search with the client in many results: still one',$$(`#srlist [data-rbill="${A}"]`).length===1,$$(`#srlist [data-rbill="${A}"]`).length);
await page('#bills');eq('bills page: the clients waiting for a bill come first',$$('#ilist .rbl').map(e=>e.querySelector('[data-rbill]').dataset.rbill).sort(),[P,A].sort());await opens('bills page',$(`#ilist [data-rbill="${A}"]`),A,due);await shut();
await page('#cpb');ok('collect payments: the amount with GST and the days late',/To bill ₹5,900\.00 · 2 items · oldest \d+ days late/.test($$('#cplist>li').find(name(A)).innerText),$$('#cplist>li').find(name(A)).innerText);
await page('#rmb');eq('reminders page: still one entry for each client',[$$('#rmlist .rmc').filter(name(A)).length,$$('#rmlist .rmc').filter(name(P)).length],[1,1]);
T.showView('jobs');T.render();$('#list .shoot[data-id="'+j1.id+'"] .jsum').click();await Z(100);{const c=$('#list .shoot[data-id="'+j1.id+'"]');ok('opened job card lists the items and the GST',/Bill to create/.test(c.innerText)&&c.querySelectorAll('.rbar li:not(.rgst)').length===2&&/GST 18%/.test(c.querySelector('.rgst').textContent),c.innerText)}
await page('#dub');eq('due soon has the same reminders',$$('#dulist [data-rbill]').map(b=>b.dataset.rbill).sort(),[P,A].sort());

// 2. windows: the bill opens on top, and the window below keeps what was typed
T.openClientPage(A);await Z(100);await opens('client page',$('#cpbody [data-rbill]'),A,due);ok('the client page stays open below',$('#cpdlg').open);await shut();
T.openClientPage(Q);await Z(60);ok('client page of a “No reminder” client has none',!$('#cpbody [data-rbill]'));
T.openProfile(T.profiles.find(p=>p.name===A));await Z(80);await opens('client profile',$('#c_rb [data-rbill]'),A,due);await shut();$('#pdlg').close();
T.openTouch({client:A});await Z(60);await opens('log contact',$('#trb [data-rbill]'),A,due);await shut();$('#tdlg').close();
T.openStatement(A);await Z(60);await opens('statement',$('#scrb [data-rbill]'),A,due);await shut();$('#scdlg').close();
T.openQuote(null,A);await Z(60);await opens('quotation',$('#qrb [data-rbill]'),A,due);await shut();set('#qclient',Q);ok('quotation: follows the client',!$('#qrb [data-rbill]'));$('#qfdlg').close();
let asked=0,say=false;window.confirm=()=>{asked++;return say};
T.showView('jobs');$('#add').click();await Z(80);set('#fcsel',Q);ok('job form: none for the “No reminder” client',!$('#frb [data-rbill]'));set('#fcsel',A);set('#fproj','Made-up project');
$('#frb [data-rbill]').click();await Z(60);ok('job form: asks first, because the job is not saved',asked===1&&!$('#bdlg').open,asked);
say=true;await opens('job form',$('#frb [data-rbill]'),A,due);await shut();ok('job form: what was typed is kept',$('#dlg').open&&$('#fproj').value==='Made-up project');$('#dlg').close();
T.openReceipt(A);await Z(80);set('#rcamt','1500');await opens('record receipt',$('#rcrb [data-rbill]'),A,due);
let inv=await make();ok('record receipt: open again after the bill, with the amount typed',$('#rcdlg').open&&$('#rcamt').value==='1500'&&!$('#rcrb [data-rbill]'),[$('#rcdlg').open,$('#rcamt').value]);
ok('and the amount is still set against the oldest items',/1,500/.test($('#rcdlg').innerText)&&$$('#rcitems input[type=checkbox]:checked').length>0,$('#rcdlg').innerText.slice(0,600));$('#rcdlg').close();
await T.commit({inv:{del:inv.id}});T.openReceipt(A);await Z(80);const on=()=>$$('#rcitems .pick').filter(p=>p.querySelector('input[type=checkbox]').checked).map(p=>[p.querySelector('input[type=checkbox]').dataset.id,p.querySelector('.pamt').value]);
$$('#rcitems input[type=checkbox][data-k="reel"]')[2].click();await Z(40);const was=on();await opens('record receipt, one line ticked',$('#rcrb [data-rbill]'),A,due);inv=await make();eq('that line is still ticked, with its amount',[was.length,on()],[1,was]);$('#rcdlg').close();

// 3. what goes to the client says nothing about it, and the box at the top lets go of a line once its bill is made
ok('not in the payment reminder to the client',!/create|not billed/i.test(T.reminderText(A)),T.reminderText(A));
await T.commit({inv:{del:inv.id}});localStorage.removeItem('sc.reminded');T.remindNow();localStorage.removeItem('sc.reminded');T.remindNow();await Z(60);const lines=()=>$$('#notice [data-rbill]').map(b=>b.dataset.rbill).sort();
eq('the box at the top has a button for each client',lines(),[P,A].sort());const line=c=>$$('#notice li').find(name(c))?.innerText||'';ok('its line counts the items',/Local Client: 2 items not billed yet/.test(line(A)),line(A));
await opens('box at the top',$(`#notice [data-rbill="${A}"]`),A,due);$(`#bjobs input[data-j="${j2.id}"]`).click();await make();ok('a bill for a part: the line stays, with what is left',/Local Client: .*Shoot/.test(line(A))&&!/2 items/.test(line(A)),line(A));
await opens('box at the top, the rest',$(`#notice [data-rbill="${A}"]`),A,[j2.id]);await make();eq('the line goes once all is billed',lines(),[P]);

// 4. a bill day in the next days: listed on the client's own page, not in the lists
const next=T.addDays(d,1);await prof(N,{state:'Kerala',bill:'monthly',fee:'5000',from:next.slice(0,7),invWhen:'day',invDay:String(+next.slice(8))});
await page('#cli');ok('coming up: no button in the list row',!$$('#clist>li').find(name(N)).querySelector('.rbc'));
T.openClientPage(N);await Z(60);ok('coming up: shown on the client page',/Bill coming up/.test($('#cpbody').innerText),$('#cpbody').innerText.slice(0,200));await opens('coming up',$('#cpbody [data-rbill]'),N,[next.slice(0,7)]);await shut();
const n1=job(N,ago(70),2);await T.commit({add:[n1]});localStorage.removeItem('sc.reminded');T.remindNow();await Z(60);await opens('late work and a month coming up',$(`#notice [data-rbill="${N}"]`),N,[n1.id]);await make();
ok('the line goes when only the month coming up is left',!lines().includes(N)&&T.raiseOf(N)&&!T.raiseOf(N).ready,lines());

// 5. monthly clients: “Create bill” on every month that has no bill and is not paid, for that month only
const cm=d.slice(0,7),key=m=>P.toLowerCase()+'|'+m,row=m=>$$('#plans tbody tr').find(e=>e.querySelector(`[data-pm="${key(m)}"]`)),mb=m=>row(m)?.querySelector('[data-rbm]');
await T.commit({month:{key:key('2026-02'),val:{paid:true,paidOn:d,got:'100000'}}});await T.commit({month:{key:key('2026-04'),val:{paid:false,got:'400'}}});T.showView('jobs');T.render();await Z(80);
await opens('an old month',mb('2026-01'),P,['2026-01']);const iv=await make();eq('its bill has that month only',iv.monthKeys,[key('2026-01')]);
ok('then the button goes and the bill number shows',!mb('2026-01')&&row('2026-01').innerText.includes(iv.no),row('2026-01').innerText);
ok('a paid month has no button',!mb('2026-02'));await opens('a part paid month',mb('2026-04'),P,['2026-04']);await shut();
await opens('this month, also before its bill day',mb(cm),P,[cm]);ok('other months are listed, not ticked',$$('#bjobs input').length>1);await shut();
await prof(P,{invWhen:'none'});ok('“No reminder”: no reminder for the plan',T.raiseOf(P)===null);T.showView('jobs');T.render();await Z(60);await opens('“No reminder”: the month still has its button',mb('2026-03'),P,['2026-03']);await shut();
eq('balances agree',balances(),[]);
