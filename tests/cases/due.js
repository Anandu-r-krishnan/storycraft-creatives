// Reminders has only what is due today or overdue. Due soon has all of that and what comes in the next days. Both come from one list.
// On the Jobs page, Monthly clients follows the filter. The calendar shows bills to create and payments due.
const d=T.today(),ago=n=>T.addDays(d,-n),on=n=>T.addDays(d,n),A='Local Client',P='Far Client',N='No State',Q='Registered',gst={tax:true,g:18,intra:true};
const prof=(name,o)=>{const p=T.profiles.find(x=>x.name===name);return T.commit({prof:{id:p.id,base:p,mine:{...p,...o}}})};
const open=(c,date,n,o)=>{const j=job(c,date,n,{doneOn:'',...o});j.reels.forEach(r=>r.delivered='');return j};
const go=async b=>{$(b).click();await Z(100)},rows=sel=>$$(sel).map(e=>e.querySelector('b').textContent+' | '+(e.querySelector('small')||{textContent:''}).textContent);

// a bill past its day, a bill due in 3 days, a bill due in 20 days
const a=job(A,ago(40),2),b=job(Q,ago(5),1),c=job(N,ago(5),1);await T.commit({add:[a,b,c]});
await T.commit({inv:{add:bill('B1','SC/T/001',A,2360,{...gst,date:ago(30),due:ago(10),jobIds:[a.id],sub:2000,cgst:180,sgst:180})}});
await T.commit({inv:{add:bill('B2','SC/T/002',Q,1180,{...gst,date:ago(1),due:on(3),jobIds:[b.id],sub:1000,igst:180})}});
await T.commit({inv:{add:bill('B3','SC/T/003',N,1180,{...gst,date:ago(1),due:on(20),jobIds:[c.id],sub:1000,igst:180})}});
// work: late, due in 3 days, a shoot today that was planned before, one added today, an upcoming one, one whose own reminder day has come
const late=open(A,ago(20),3,{project:'Late one'}),soon=open(Q,ago(4),2),now=open(Q,d,1,{project:'Planned',created:Date.now()-5*864e5}),fresh=open(Q,d,1,{project:'Added today',created:Date.now()}),up=open(N,on(2),1,{project:'Upcoming'}),rem=open(N,on(6),1,{project:'With a reminder',remind:'6'});
await T.commit({add:[late,soon,now,fresh,up,rem]});
{const s=T.shoots.find(x=>x.id===a.id);await T.commit({id:s.id,base:s,mine:{...s,reels:s.reels.map((r,i)=>i?r:{...r,revs:[{id:'v1',req:ago(2),note:'Shorter'}]})}})}
const pb=(id,v,due,amount)=>({id,vendor:v,desc:'Made up',cat:'Rent',amount:String(amount),date:ago(30),due,docs:[]});await T.commit({pb:[{add:pb('p1','Landlord',ago(2),500)},{add:pb('p2','Printer',on(3),700)},{add:pb('p3','Insurer',on(20),900)}]});
await T.commit({lead:{add:{id:'l1',name:'New Lead',stage:'new',follow:ago(1),fnote:'Call again',created:Date.now()}}});
await prof(P,{});

// 1. the list behind both pages
const names=l=>l.map(x=>x.k+': '+x.t),R=()=>names(T.dueItems(d)),S=()=>names(T.dueItems());
eq('due today or overdue',R().sort(),['bill: '+P,'fu: New Lead (lead)','pay: '+A,'pb: Landlord','shoot: '+N+' – With a reminder','shoot: '+Q+' – Planned','work: '+A+' – Late one'].sort());
ok('Due soon has every reminder',R().every(x=>S().includes(x)),[R(),S()]);
eq('and what comes in 7 days, and what has no date',[...new Set(S().filter(x=>!R().includes(x)).map(x=>x.split(' – ')[0]))].sort(),['pay: '+Q,'pb: Printer','rev: '+A,'shoot: '+N,'work: '+Q].sort());
ok('a job without a project is named by its work and date',S().some(x=>x.startsWith('work: '+Q+' – Shoot + edit, ')),S());
ok('a bill that is due in 20 days is in neither',!S().includes('pay: '+N)&&!S().includes('pb: Insurer'));
ok('in the order of their days, without a date last',(l=>l.every((x,i)=>!i||(l[i-1].d||'9')<=(x.d||'9')))(T.dueItems()));

// 2. Reminders page: parts, one card for each client, buttons
await go('#rmb');const parts=()=>$$('#rmlist .dsec').map(e=>e.dataset.k+$$(`#rmlist .dsec[data-k="${e.dataset.k}"]>ul>li`).length),part=k=>$(`#rmlist .dsec[data-k="${k}"]`);
eq('parts of the page',parts(),['bill1','pay1','work1','shoot2','pb1','fu1']);eq('the badge counts them',$('#rmn').textContent,'7');
ok('the payment: the bill, how late, the amount',/Bill SC\/T\/001/.test(part('pay').innerText)&&/10 days overdue/.test(part('pay').innerText)&&/2,360\.00/.test(part('pay').innerText),part('pay').innerText);
ok('its bill number opens the bill',part('pay').querySelector('[data-bopen="B1"]'));
window.__cb='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__cb=t}}});
part('pay').querySelector('[data-cc]').click();await Z(150);ok('Copy message: the text is copied and the day is kept',/2,360\.00/.test(window.__cb)&&/reminded today/.test(part('pay').innerText),[window.__cb.slice(0,80),part('pay').innerText]);
part('pay').querySelector('[data-dr]').click();await Z(80);ok('Record receipt opens for that client',$('#rcdlg').open&&$('#rcclient').value===A);$('#rcdlg').close();
part('work').querySelector('[data-da]').click();await Z(120);ok('All delivered from the list: it leaves the page',!part('work')&&T.shoots.find(x=>x.id===late.id).reels.every(r=>r.delivered===d)&&$('#rmn').textContent!=='7',[parts(),$('#rmn').textContent]);
$('#toast button').click();await Z(120);eq('Undo puts it back',[!!part('work'),T.shoots.find(x=>x.id===late.id).reels.some(r=>r.delivered)],[true,false]);

// 3. Due soon is its own page in Work
await go('#dub');ok('a page with its own tab',$('#dudlg').open&&$('#vtabs [aria-selected="true"]').textContent==='Due soon');
eq('late, coming up, without a date',$$('#dulist h4').map(h=>h.textContent.replace(/ \(.*/,'')).filter(h=>h!=='Today'),['Late','Next 7 days','No date']);
ok('bills to create are in it too',!!$(`#dulist [data-rbill="${P}"]`));const n7=$$('#dulist li').length;
set('#dudays','30');await Z(40);ok('look ahead 30 days: more',$$('#dulist li').length>n7&&rows('#dulist li').some(x=>x.startsWith('Insurer')),rows('#dulist li'));set('#dudays','1');await Z(40);ok('1 day: less',$$('#dulist li').length<n7&&/Next day/.test($('#dulist').innerText+'Next day'));set('#dudays','7');await Z(40);eq('back to 7 days',$$('#dulist li').length,n7);
set('#dukind','pb');await Z(40);eq('only one kind',rows('#dulist li').map(x=>x.split(' |')[0]),['Landlord','Printer']);set('#dukind','');await Z(40);

// 4. Dashboard: folded, and it stays as you leave it
T.showView('dash');T.render();await Z(80);const f=()=>$('#ddue details');ok('folded at first, with the numbers',!f().open&&/late/.test(f().querySelector('summary').textContent)&&/in the next 7 days/.test(f().querySelector('summary').textContent),f().innerText);
f().querySelector('summary').click();await Z(80);T.render();await Z(60);ok('open after a redraw',f().open&&f().querySelectorAll('li').length>0);f().querySelector('summary').click();await Z(80);T.render();ok('and folded again',!f().open);
f().querySelector('summary').click();await Z(60);f().querySelector('[data-dupage]').click();await Z(80);ok('its button opens the page',$('#dudlg').open);

// 5. Jobs page: Monthly clients follows the filter
T.showView('jobs');T.render();await Z(80);const m=()=>$('#plans').hidden?'hidden':($('#plans details').open?'open ':'folded ')+[...new Set($$('#plans tbody tr').map(e=>e.cells[0].textContent))].join(),fil=async v=>{$(`.fil [data-f="${v}"]`).click();await Z(50)};
eq('no filter: one folded line',m(),'folded '+P);await fil('pending');eq('reels pending: no work of that client is in it',m(),'hidden');await fil('up');eq('upcoming',m(),'hidden');await fil('unpaid');eq('amount due: open',m(),'open '+P);await fil('all');
set('#fcl',A);await Z(50);eq('another client is chosen',m(),'hidden');set('#fcl',P);await Z(50);eq('that client is chosen',m(),'open '+P);set('#fcl','');set('#q','far cl');await Z(60);eq('that client is searched for',m(),'open '+P);set('#q','made-up nothing');await Z(60);eq('a search that finds nothing',m(),'hidden');set('#q','');await Z(50);
const pj=open(P,ago(3),1,{bill:'monthly',amount:'',rate:''});await T.commit({add:[pj]});await fil('pending');eq('reels pending, with work of that client in it: folded',m(),'folded '+P);set('#who','Me');await Z(40);eq('the same with a person chosen',m(),'folded '+P);set('#who','');set('#jfrom',d.slice(0,7)+'-01');set('#jto',d);await Z(50);ok('dates: only their months',$$('#plans tbody tr').length<=1,$$('#plans tbody tr').length);set('#jfrom','');set('#jto','');await fil('all');
{const k=P.toLowerCase()+'|2026-01';await T.commit({inv:{add:bill('B4','SC/T/004',P,118000,{...gst,date:ago(20),due:ago(13),monthKeys:[k],sub:100000,igst:18000})}});await fil('unpaid');const r=$$('#plans tbody tr').find(e=>e.textContent.includes('SC/T/004'));
 ok('a month shows the state of its bill',/Overdue 13 days/.test(r.textContent)&&!!r.querySelector('[data-bopen="B4"]'),r.textContent);await fil('all')}

// 6. calendar: its own page, with bills to create and payments due
await go('#calb');ok('a page with its own tab',$('#caldlg').open&&$('#vtabs [aria-selected="true"]').textContent==='Calendar');const seen=[...$$('#cal .ev')].map(e=>e.title);
if(on(3).slice(0,7)===d.slice(0,7))ok('payment due',seen.includes('Collect · '+Q),seen);ok('work and deliveries',seen.includes('● '+Q+' – Planned')&&seen.some(x=>x.startsWith('Due · ')),seen);
$('#dcal').click();await Z(60);ok('also from the Dashboard button',$('#caldlg').open);

// 7. GSTIN and PAN: one wrong character is found (27AAPFU0939F1ZV is the sample number printed in many guides)
eq('a right one',T.idWarn('27AAPFU0939F1ZV','AAPFU0939F'),[]);ok('one wrong character',/last character/.test(T.idWarn('27AAPFU0938F1ZV','')[0]),T.idWarn('27AAPFU0938F1ZV',''));ok('another PAN',/PAN inside/.test(T.idWarn('27AAPFU0939F1ZV','AAAPA0000A')[0]));
ok('your own details: the address too',T.ownWarn({gstin:'27AAPFU0939F1ZV',pan:'AAPFU0939F',address:'address\nRoad 1'}).join()==='Your address is not filled in.'&&!T.ownWarn({gstin:'27AAPFU0939F1ZV',pan:'AAPFU0939F',address:'Road 1'}).length);
await T.commit({add:[job(A,ago(3),1)]});T.openBill(A);await Z(80);set('#btype','tax');await Z(40);ok('the bill window says what to check',/Check your own details in Settings/.test($('#bsum').textContent),$('#bsum').textContent);$('#bdlg').close();
eq('balances agree',balances(),[]);
