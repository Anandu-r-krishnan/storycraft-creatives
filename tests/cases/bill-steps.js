// A bill shows how it stands today, has one next step (send, then record the receipt), opens with a click on its number, and a cancelled one is struck through.
// A receipt shows one line for each bill, with its items folded in it.
const d=T.today(),cm=d.slice(0,7),ago=n=>T.addDays(d,-n),A='Local Client',P='Far Client',Q='Registered',N='No State';
const row=(sel,c)=>$$(sel).find(e=>e.textContent.includes(c)),word=no=>row('#ilist .brow',no).querySelector('.pay').textContent,card=id=>$(`.shoot[data-id="${id}"]`),inv=no=>T.invoices.find(i=>i.no===no);
const bills=async()=>{$('#bills').click();await Z(60)},jobs=async()=>{T.showView('jobs');T.render();await Z(60)},gst={tax:true,g:18,intra:true};
const pay=async v=>{if(v!==undefined)set('#rcamt',String(v));await Z(30);$('#rcpdf').checked=false;const n=T.receipts.length;$('#rcgo').click();for(let i=0;i<40&&T.receipts.length===n;i++)await Z(50);await Z(80);return T.receipts[T.receipts.length-1]};
const g=()=>$$('#rcitems .bg').map(e=>[e.dataset.t,e.querySelector('.bgc').checked,e.querySelector('.gamt').value]);

// 1. status: unpaid, overdue, part paid, paid, cancelled; from what is paid now, not from what was stored with the bill
const a=job(A,ago(40),2),b=job(A,ago(30),1,{expenses:[{id:'x1',type:'Travel',desc:'',amount:'500',date:ago(30),docs:[]}]}),n1=job(N,ago(30),1);await T.commit({add:[a,b,n1]});
await T.commit({inv:{add:bill('B1','SC/T/001',A,2360,{...gst,date:ago(38),due:ago(20),jobIds:[a.id],sub:2000,cgst:180,sgst:180})}});
await T.commit({inv:{add:bill('B2','SC/T/002',A,1680,{...gst,date:ago(5),due:T.addDays(d,5),jobIds:[b.id],sub:1000,reimb:500,cgst:90,sgst:90})}});
await T.commit({inv:{add:bill('B3','SC/T/003',A,999,{jobIds:[a.id],cancelled:{date:d,reason:'Duplicate bill'}})}});
await T.commit({inv:{add:bill('B4','OLD/7',N,5000,{date:ago(90),notes:'Imported from a spreadsheet',received:1000,balance:4000})}});
await bills();eq('status of each bill',['SC/T/001','SC/T/002','SC/T/003','OLD/7'].map(word),['Overdue 20 days','Unpaid','Cancelled','Part paid']);
eq('what is left adds up to “Billed, not received”',T.invoices.filter(i=>i.client===A).reduce((x,i)=>x+T.billState(i).left,0),T.clientMoney(A).due);
{const no=row('#ilist .brow','SC/T/003').querySelector('.bno');ok('the number of a cancelled bill is struck through',no.classList.contains('x')&&getComputedStyle(no.querySelector('span')).textDecorationLine==='line-through');
 ok('a bill that counts is not',!row('#ilist .brow','SC/T/001').querySelector('.bno').classList.contains('x'));eq('also inside a text',[T.strike('GST on bill SC/T/003, SC/T/0031'),T.strike('<b>')],['GST on bill <s>SC/T/003</s>, SC/T/0031','&lt;b&gt;'])}
await jobs();ok('also on the job card',!!card(a.id).querySelector('.bno.x')&&!/Billed\s*SC\/T\/003/.test(card(a.id).textContent));

// 2. a click on the number opens the bill, and the card stays as it is
const opened=f=>window.__log.filter(l=>l.startsWith('open ')&&l.endsWith(f)).length,was=card(a.id).classList.contains('open'),o0=opened('SCT001.pdf');
[...card(a.id).querySelectorAll('.bno')].find(e=>e.textContent.includes('SC/T/001')).click();await Z(120);eq('job page: a click on the bill number opens the bill',[opened('SCT001.pdf')-o0,card(a.id).classList.contains('open')],[1,was]);

// 3. words and one next step on the job cards
const up=job(Q,T.addDays(d,3),1,{doneOn:''}),open=job(Q,ago(2),3,{doneOn:''}),q=job(Q,ago(45),1);for(const j of [up,open])j.reels.forEach(r=>r.delivered='');await T.commit({add:[up,open,q]});await jobs();
const step=id=>{const c=card(id).querySelector('.brief');return c.querySelector('[data-a]')?.textContent||c.querySelector('.stepw')?.textContent||''},tag=id=>[...card(id).querySelectorAll('.tags .pay')][0].textContent;
eq('words',[a,b,open,q].map(x=>tag(x.id)),['Overdue','Unpaid','Not billed','Not billed']);eq('next steps: not delivered, billed and not sent, upcoming',[open,a,up].map(x=>step(x.id)),['All delivered','Send bill','']);
ok('a client with a bill reminder has that button, and only that one',!!card(q.id).querySelector('[data-rbill]')&&!card(q.id).querySelector('.brief [data-a]'));
card(open.id).querySelector('.brief [data-a="all"]').click();await Z(120);let o=T.shoots.find(x=>x.id===open.id);eq('All delivered marks every item',[o.reels.every(r=>r.delivered===d),o.doneOn],[true,d]);
$('#toast button').click();await Z(120);o=T.shoots.find(x=>x.id===open.id);eq('Undo puts them back',[o.reels.some(r=>r.delivered),o.doneOn],[false,'']);

// 4. create, send, record the receipt
T.openBill(Q);const nb=await make();await Z(80);ok('after Create bill the window to send it opens',$('#snddlg').open&&$('#sndt').textContent.includes(nb.no),$('#sndt').textContent);
const msg=$('#sndmsg').value;ok('the message names the bill, its total and the day',msg.includes(nb.no)&&msg.includes('1,180.00')&&/to be paid by/.test(msg),msg);ok('and has no reminder of work that is not billed',!/not billed|to bill|create/i.test(msg),msg);
ok('WhatsApp gets the message',decodeURIComponent($('#sndwa').href.split('text=')[1]).startsWith('Hi '));set('#sndmsg','Other words');ok('also after it is changed',$('#sndwa').href.endsWith('Other%20words'));
$('#sndpdf').click();await Z(100);ok('Show the PDF opens its folder',window.__log.some(l=>l.startsWith('show ')&&l.endsWith(nb.file)),window.__log.slice(-3));
eq('not sent before it is marked',T.billStep(inv(nb.no))[0],'send');$('#sndok').click();await Z(120);eq('marked as sent: the next step is the receipt',[inv(nb.no).sent.on,$('#snddlg').open,T.billStep(inv(nb.no))[0]],[d,false,'rc']);
await bills();const br=row('#ilist .brow',nb.no);ok('the list says when it was sent',/sent /.test(br.textContent)&&br.querySelector('.primary').textContent==='Record receipt',br.textContent);
br.querySelector('.primary').click();await Z(80);eq('its receipt: one line, ticked, with the total; work without a bill is not ticked',g().map(x=>x.slice(1)),[[true,'1180'],[false,'']]);ok('items are folded',$('#rcitems .bgi').hidden&&$$('#rcitems .bg:first-child .pick').length===2);
$('#rcitems .bgt').click();ok('and open with a click',!$('#rcitems .bgi').hidden);await pay();await bills();eq('paid: no next step',[word(nb.no),T.billStep(inv(nb.no))],['Paid',null]);

// 5. an amount fills the oldest bill first, and inside a bill the work before the GST
T.openReceipt(A);await Z(60);eq('one line for each bill, oldest first',g().map(x=>x[0]),['Bill SC/T/001','Bill SC/T/002']);set('#rcamt','2500');await Z(40);
eq('the rest goes to the next bill',g(),[['Bill SC/T/001',true,'2360'],['Bill SC/T/002',true,'140']]);ok('in words',/Fully pays: Bill SC\/T\/001 · Part pays: Bill SC\/T\/002 \(140\.00 of 1,680\.00\)/.test($('#rcinfo').textContent),$('#rcinfo').textContent);
set('#rcamt','2100');await Z(40);eq('work first, then GST',T.rcsel().map(x=>[x.k,x.amt]),[['reel',1000],['reel',1000],['gst',100]]);const r1=await pay();await bills();eq('part paid, but still overdue; 260 left',[word('SC/T/001'),T.billState(inv('SC/T/001')).left],['Overdue 20 days',260]);
eq('client figure follows',T.clientMoney(A).due,r2(2360+1680-2100));
// the amount of a bill line can be typed, and a tick takes it off
T.openReceipt(A);await Z(60);{const l=$$('#rcitems .bg')[1],m=l.querySelector('.gamt');m.focus();m.value='1200';fire(m,'input');await Z(30);eq('typed on the bill line',[T.rcsel().map(x=>[x.k,x.amt]),$('#rcamt').value],[[['reel',1000],['exp',200]],'1200']);
 m.blur();l.querySelector('.bgc').click();await Z(30);eq('a click on its box takes it off, the next one fills it',[T.rcsel().length,(l.querySelector('.bgc').click(),$('#rcamt').value)],[0,'1680'])}
$('#rcdlg').close();
// an old receipt keeps its split when it is opened again
const al=x=>(x.allocs||[]).map(y=>[y.k,y.id||'',y.amt]);T.openReceipt(A,r1);await Z(60);eq('edit: the same split',[T.rcsel().map(x=>[x.k,x.id||'',x.amt]),$('#rcamt').value],[al(r1),'2100']);
$('#rcpdf').checked=false;$('#rcgo').click();await Z(400);{const r=T.receipts.find(x=>x.no===r1.no);eq('saved without a change: nothing moves',[al(r),T.billState(inv('SC/T/001')).left,T.clientMoney(A).due],[al(r1),260,1940])}

// 6. money put on an expense counts for the bill that has the expense
const e1=job(N,ago(44),1,{expenses:[{id:'x9',type:'Travel',desc:'',amount:'700',date:ago(44),docs:[]}]});await T.commit({add:[e1]});
await T.commit({inv:{add:bill('S1','SC/T/010',N,1000,{date:ago(40),kind:'services',jobIds:[e1.id]})}});await T.commit({inv:{add:bill('R1','RB/T/001',N,700,{date:ago(39),kind:'reimb',jobIds:[e1.id],sub:0,reimb:700})}});
T.payBill(inv('RB/T/001'));await Z(60);eq('a receipt for the expense bill ticks only that bill',T.rcsel().map(x=>[x.k,x.amt]),[['exp',700]]);await pay();eq('it is paid, and the other bill is not',['RB/T/001','SC/T/010'].map(no=>T.billState(inv(no)).left),[0,1000]);
eq('balances agree',balances(),[]);

// 7. monthly plan: the receipt of a billed month is for its bill; an amount divided over items leaves no paisa behind
T.openBill(P);const pb=await make();$('#snddlg').close();T.payBill(pb);await Z(60);eq('plan bill: one line with its total',g().map(x=>x.slice(1)),[[true,String(pb.total)]]);await pay();eq('and it is paid',T.billState(inv(pb.no)).w,'Paid');
const f3=job(N,ago(33),3,{bill:'fixed',rate:'',amount:'1000'});await T.commit({add:[f3]});await T.commit({inv:{add:bill('F3','SC/T/011',N,1000,{date:ago(32),jobIds:[f3.id]})}});T.payBill(inv('SC/T/011'));await Z(60);eq('1,000 for 3 items',T.rcsel().reduce((x,y)=>r2(x+y.amt),0),1000);await pay();
eq('is paid in full',[T.billState(inv('SC/T/011')).w,T.shoots.find(x=>x.id===f3.id).pay],['Paid','Paid']);
