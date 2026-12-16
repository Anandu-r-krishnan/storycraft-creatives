// overdue by age adds up to what each client owes, and draft bills open one after another
const ago=n=>T.addDays(T.today(),-n);
const js=[[0,1],[20,2],[50,3],[200,4]].map(([n,q])=>job('Local Client',ago(n),q));await T.commit({add:js});
for(const[i,n]of [0,20,50,200].entries())if(i)await T.commit({inv:{add:bill('b'+i,'SC/T/00'+i,'Local Client',(i+1)*1000,{date:ago(n),jobIds:[js[i].id]})}});
eq('ages: 7 days to pay; bills are 20, 50 and 200 days old; work not billed yet with its GST',T.ageOf('Local Client'),[0,2000,3000,4000,1180]);
for(const c of T.clients())ok('ages add up for '+c,Math.abs(T.ageOf(c).reduce((a,x)=>a+x,0)-T.clientMoney(c).all)<.01,T.ageOf(c));
T.showView('collect');T.render();await Z(200);
ok('table is shown',/31–60 days late/i.test($('#cpage').innerText)&&/Total/i.test($('#cpage').innerText),$('#cpage').innerText);

// drafts
await T.commit({add:[job('No State',ago(40),2),job('Registered',ago(40),2)]});
const l=T.drafts();ok('drafts for the clients with work to bill',l.length>=3,l.map(x=>x.c));
T.showView('remind');T.render();await Z(200);ok('button shows the number',$('#rmgo').textContent.includes(String(l.length)),$('#rmgo').textContent);
$('#rmgo').click();await Z(400);ok('first draft is open and filled in',$('#bdlg').open&&!$('#bdraft').classList.contains('hide')&&$$('#bjobs input:checked').length>0);
const c1=$('#bclient').value,n0=T.invoices.length;$('#bskip').click();await Z(400);
ok('skip opens the next one',$('#bdlg').open&&$('#bclient').value!==c1,$('#bclient').value);eq('skip saves nothing',T.invoices.length,n0);
const c2=$('#bclient').value;
if(!$('#bstbox').classList.contains('hide')){set('#bstsel','Goa');await Z(500);ok('ticks are kept after choosing the state',$$('#bjobs input:checked').length>0&&!$('#bdraft').classList.contains('hide'))}
await make();await Z(300);eq('bill is made for the one checked',T.invoices.at(-1).client,c2);
ok('then the next draft opens',!$('#bdlg').open||$('#bclient').value!==c2);
for(let i=0;i<6&&$('#bdlg').open;i++){$('#bskip').click();await Z(300)}ok('ends after the last one',!$('#bdlg').open);
T.openBill('Local Client');await Z(200);ok('a normal bill has no draft bar',$('#bdraft').classList.contains('hide'));$('#bdlg').close();

// notice for an old Mac app
const m=document.createElement('meta');m.name='storycraft-shell';m.content='3';document.head.append(m);
T.desk.platform='mac';T.desk.app.version=async()=>({shell:1});await T.shellCheck();ok('old Mac app is told',!$('#shellbox').hidden&&/Bin/.test($('#shellbox').innerText));
T.desk.app.version=async()=>({shell:3});await T.shellCheck();ok('newest Mac app is not',$('#shellbox').hidden);
T.desk.app.version=async()=>({shell:1});await T.shellCheck();T.showView('collect');await Z(200);
