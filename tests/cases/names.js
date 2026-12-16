// One name for one figure, money in and money out apart, one income row for each receipt
const d=T.today(),A='Local Client',F='Far Client',txt=s=>$(s).innerText.replace(/\s+/g,' ').trim(),page=async v=>{$(`.nav [data-grp="money"]`).click();if(v)$(`#vtabs [data-tab="${v}"]`).click();await Z(80)};
localStorage.setItem('sc.reminded',d);
const j1=job(A,d,3,{amount:'3000',bill:'reel',rate:'1000',project:'Names one'}),j2=job(A,d,2,{amount:'2000',bill:'reel',rate:'1000',project:'Names two'});await T.commit({add:[j1,j2]});
await T.commit({rcpt:{add:{id:'RN1',no:'RC-N1',date:d,client:A,amount:3540,mode:'UPI',allocs:[...[1,2,3].map(n=>({k:'reel',j:j1.id,id:j1.reels[n-1].id,label:`Names one, reel ${n}`,amt:1000})),{k:'gst',j:'',label:'GST on the bill',amt:540}]}}});
await T.commit({rcpt:{add:{id:'RN2',no:'RC-N2',date:d,client:A,amount:200,mode:'UPI',allocs:[{k:'job',j:j2.id,label:'Names two',amt:200}]}}});
await T.commit({rcpt:{add:{id:'RN3',no:'RC-N3',date:d,client:'No State',amount:100,cur:'USD',fx:'90',mode:'Bank transfer',allocs:[1,2].map(n=>({k:'exp',j:'',label:'Part '+n,amt:50}))}}});
$('.nav [data-view="dash"]').click();T.render();await Z(80);
const tiles=$$('#dkpi>*').map(e=>e.querySelector('span').textContent);eq('the Dashboard says Cash left',tiles,['Income received','Expenses','Cash left','Outstanding from clients']);
ok('and says what that is',/income received less expenses paid/.test(txt('#dkpi')),txt('#dkpi'));ok('Net profit is not on the Dashboard',!/net profit/i.test($('#vdash').innerText+$('#vsub').textContent));
eq('the summary has the same name',$$('#dtable th').at(-1).textContent,'Cash left');
const order=[...$('#vdash').children].map(e=>e.id||e.className.split(' ')[0]);eq('what is due stands first, then the month with its figures',order.slice(0,3),['ddue','dbar','dkpi']);
const rows=$$('#dinc li').map(e=>e.innerText.replace(/\s+/g,' ').trim()),row=no=>rows.filter(x=>x.includes(no));
eq('one row for a receipt with four lines',row('RC-N1').length,1);ok('with its total and its parts',/Services 3,000\.00 \+ GST collected 540\.00 · 4 lines 3,540\.00$/.test(row('RC-N1')[0]),row('RC-N1'));
ok('a receipt for one thing says what it was for',/RC-N2 · Local Client · Names two/.test(row('RC-N2')[0]),row('RC-N2'));ok('in dollars: the sum, the rate and the rupees',/RC-N3 · No State \(USD 100\.00 at 90\).*9,000\.00$/.test(row('RC-N3')[0])&&row('RC-N3').length===1,row('RC-N3'));
eq('the rows add up to the tile',rows.reduce((a,x)=>a+Number(x.match(/[\d,]+\.\d\d$/)[0].replace(/,/g,'')),0),Number($('#dkpi b').textContent.replace(/[^\d.]/g,'')));

// Profit: all work done, and plan months are not jobs
$('.nav [data-grp="insights"]').click();await Z(80);ok('Profit keeps Net profit, and leads to the other figure',/Net profit/.test(txt('#pfsum'))&&/Cash left/.test(txt('#pfdlg')));
const pr=n=>$$('#pftab tr').find(e=>e.innerText.includes(n)).querySelector('summary .hint').textContent;eq('two jobs',pr(A),'2 jobs');ok('plan months by their own name',/^\d+ plan months?$/.test(pr(F)),pr(F));

// Money: in, out, both
await page();eq('the tabs, in and out apart',[...$('#vtabs').children].map(e=>e.textContent),['Money in','Bills','Collect payments','Received','Money out','Bills to pay','Paid','Both','Cash & bank']);

// Bills to pay: every button says what it does
await T.commit({pb:[{add:{id:'PBN',vendor:'Landlord',cat:'Rent',desc:'Studio',amount:'5000',date:d,due:d,repeat:'',docs:[]}},{add:{id:'PBP',vendor:'Adobe',cat:'Software and subscriptions',desc:'Yearly',amount:'900',date:d,due:d,repeat:'',docs:[]}}]});
await page('payables');eq('the add button',$('#pbnew').textContent,'+ Add a bill to pay');
$('#pblist [data-pp="PBP"]').click();await Z(60);eq('paying a bill: Save payment',[$('#xdlg h3').textContent,$('#xsave').textContent],['Pay bill: Adobe','Save payment']);$('#xfrm').requestSubmit();for(let i=0;i<30&&$('#xdlg').open;i++)await Z(50);await Z(60);
const paid=$$('#pblist li').find(e=>/Adobe/.test(e.innerText)),chip=paid.querySelector('.pay.paid');ok('the Paid chip is as wide as its words',chip.getBoundingClientRect().width<160,chip.getBoundingClientRect().width);
$('.nav [data-view="dash"]').click();$('#dadd').click();await Z(60);eq('a business expense: Save expense',$('#xsave').textContent,'Save expense');set('#xwhen','later');eq('paid later: it goes to Bills to pay',$('#xsave').textContent,'Add to Bills to pay');$('#xdlg').close();await Z(40);
eq('balances agree',balances(),[]);
