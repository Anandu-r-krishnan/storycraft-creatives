// One page for each client: its windows open on top of it, “Back” returns to where you came from, and search opens the record itself.
const d=T.today(),ago=n=>T.addDays(d,-n),A='Local Client',P='Far Client',R='Registered',ttl=()=>$('#vtitle').textContent,back=()=>$('#vback').hidden?'':$('#vback span').textContent;
const at=()=>[document.querySelector('#vpage dialog[open]')?.id||['dash','jobs','team'].find(v=>!$('#v'+v).hidden),ttl()],tab=()=>$('#vtabs [aria-selected="true"]')?.textContent,win=()=>$$('dialog:modal').map(e=>e.id);
const j=Array.from({length:12},(_,i)=>job(A,ago(100-i),1,{project:'Project '+(i+1)}));await T.commit({add:j});
await T.commit({inv:{add:bill('b1','SC/T/001',A,1180,{jobIds:[j[0].id]})}});await T.commit({inv:{add:bill('b2','SC/T/002',A,1180,{jobIds:[j[1].id],cancelled:{date:d,reason:'Wrong'}})}});
await T.commit({rcpt:{add:{id:'r1',no:'RC-T-1',client:A,date:d,amount:'777',mode:'UPI',allocs:[]}}});await T.commit({quote:{add:{...bill('q1','QT-T-1',A,500),kind:'quote',status:'Sent',due:d}}});
await T.commit({lead:{add:{id:'l1',name:'Curious Cafe',stage:'new',date:d}}});await T.commit({pb:{add:{id:'p1',vendor:'Landlord',cat:'Rent',desc:'Studio',amount:'9000',date:d,due:T.addDays(d,3)}}});
for(const id of ['c1','c2'])await T.commit({cost:{add:{id,date:d,cat:'Fuel',desc:'Petrol',amount:'500',mode:'UPI',docs:[],by:'t',created:1}}});
await T.commit({spay:{add:{id:'v1',no:'PV-T-1',name:'Sam',date:ago(40),amount:1200,items:[]}}});

// 1. from the list to the client and back
$('.nav [data-grp="work"]').click();$('#vtabs [data-tab="clients"]').click();await Z(80);eq('the sidebar and the tabs start afresh: no Back',[at()[0],back()],['cdlg','']);set('#cq','local');await Z(40);eq('one short row for each client',$$('#clist>li').map(e=>e.querySelectorAll('button').length),[2]);
$('#clist>li').click();await Z(80);eq('a click on the row opens the client page',[...at(),tab(),back()],['cpdlg',A,'Clients','Clients']);
$('#vback').click();await Z(80);eq('Back: the list, with the search as it was',[...at(),$('#cq').value,$$('#clist>li').length,back()],['cdlg','Clients','local',1,'']);
$('#clist .clb').click();await Z(60);$('#vtabs [data-tab="clients"]').click();await Z(60);eq('a tab clears Back',[at()[0],back()],['cdlg','']);

// 2. every window opens on top of the client page, which stays
T.openClientPage(A);await Z(60);for(const[k,w]of Object.entries({job:'dlg',bill:'bdlg',pay:'rcdlg',st:'scdlg',log:'tdlg',prof:'pdlg'})){$(`#cpacts [data-cx="${k}"]`).click();await Z(100);const on=[win()[0],$('#cpdlg').open,ttl()];$('#'+w).close();await Z(40);eq(k+': on top, and the client page is still there after it',[on,at()],[[w,true,A],['cpdlg',A]])}
$('#cpacts [data-cx="job"]').click();await Z(60);eq('a new job has the client filled in',$('#fclient').value,A);$('#dlg').close();
const rows=s=>$$(`#cpbody [data-s="${s}"] tbody tr`);eq('the latest jobs first, eight of them',[rows('jobs').length,rows('jobs')[0].cells[1].textContent],[8,'Project 12']);$('#cpbody [data-ca="jobs"]').click();eq('then all of them',rows('jobs').length,12);$('#cpbody [data-ca="jobs"]').click();
window.scrollTo(0,400);await Z(60);const y=Math.round(window.scrollY);rows('jobs')[3].querySelector('[data-cj1]').click();await Z(120);const card=$(`.shoot[data-id="${j[8].id}"]`);eq('Open on a job shows that job, opened',[at()[0],card.classList.contains('hit'),card.classList.contains('open'),back()],['jobs',true,true,A]);
$('#vback').click();await Z(120);eq('Back: the same client, at the same place on the page',[at(),Math.abs(window.scrollY-y)<3],[['cpdlg',A],true]);
eq('bills: paid or not, and a cancelled number is struck through',rows('bills').map(r=>[r.cells[0].querySelector('.bno').classList.contains('x'),r.cells[3].textContent.trim()]).sort(),[[false,'Unpaid'],[true,'Cancelled']].sort());
$('#bills').click();await Z(60);$('#ilist .cln').click();await Z(60);eq('a client’s name in a list opens the client page',[at(),back()],[['cpdlg',A],'Bills']);
document.dispatchEvent(new KeyboardEvent('keydown',{key:'[',metaKey:true,bubbles:true}));await Z(60);eq('⌘[ is Back too',at()[0],'ldlg');

// 3. monthly plan on the client page
T.openClientPage(P);await Z(60);const pm=$$('#cpbody [data-s="plan"] tbody tr');ok('the months of the plan, without a column for the client',pm.length>=3&&pm[0].cells.length===5,[pm.length,pm[0]?.cells.length]);
pm[pm.length-1].querySelector('[data-rbill]').click();await Z(100);eq('Create bill there: that month only',[$('#bclient').value,$$('#bjobs input:checked').map(i=>i.dataset.m)],[P,['2026-01']]);$('#bdlg').close();await Z(40);
pm[pm.length-1].querySelector('[data-pm]').click();await Z(100);eq('Record receipt there: that month is ticked',[$('#rcdlg').open,$$('#rcitems input[type=checkbox]:checked').map(i=>i.dataset.id)],[true,['far client|2026-01']]);$('#rcdlg').close();await Z(40);

// 4. a new name, and a client that is deleted
const pr=()=>T.profiles.find(p=>p.name===R);T.openClientPage(R);await Z(60);$('#cpacts [data-cx="prof"]').click();await Z(60);set('#c_name','Renamed Client');$('#pfrm').requestSubmit();await Z(200);eq('a new name shows at once',[ttl(),!pr()],['Renamed Client',true]);
$('#cpacts [data-cx="prof"]').click();await Z(60);$('#pdel').click();$('#pdel').click();await Z(200);eq('a deleted client without any work: back to the list, and Back does not lead to it',[at()[0],back()],['cdlg','']);

// 5. search opens the record itself
const find=async q=>{$('#srb').click();await Z(80);set('#srq',q);await Z(40)},res=t=>$$('#srlist>li').find(e=>e.querySelector('.hint')?.textContent===t),go=async(q,t,more)=>{await find(q);const e=res(t);if(!e)return ok(`search: ${t} is found`,false,$('#srlist').innerText.slice(0,300));(more?e.querySelector('[data-sm]'):e).click();await Z(150)};
await go('local client','Client');eq('client: the client page',[at(),back()],[['cpdlg',A],'Search everything']);$('#vback').click();await Z(80);eq('Back: the results again',[at()[0],$('#srq').value,$$('#srlist>li').length>3],['srdlg','local client',true]);
await go('project 7','Job');eq('job: the job',[at()[0],$('.shoot.hit')?.dataset.id],['jobs',j[6].id]);
__log.length=0;T.files[__drive+'/invoices/SCT001.pdf']={d:'x',enc:'utf8',m:1};await go('sc/t/001','Bill');ok('bill: its PDF',__log.some(x=>/^open .*SCT001\.pdf/.test(x)),__log);
const hit=()=>$('.hit')?.textContent||'';await go('sc/t/001','Bill',true);ok('bill: its row in Bills',at()[0]==='ldlg'&&/SC\/T\/001/.test(hit()),[at(),hit()]);
await go('rc-t-1','Receipt',true);ok('receipt: its row in Received',at()[0]==='pldlg'&&/RC-T-1/.test(hit()),[at(),hit()]);await go('qt-t-1','Quotation',true);ok('quotation: its row',at()[0]==='qdlg'&&/QT-T-1/.test(hit()),[at(),hit()]);
await go('curious','Lead');eq('lead: the lead',[win(),$('#l_name').value],[['leaddlg'],'Curious Cafe']);$('#leaddlg').close();await go('landlord','Bill to pay');eq('bill to pay: the bill',[win(),$('#pbv').value],[['pbfdlg'],'Landlord']);$('#pbfdlg').close();
await go('landlord','Bill to pay',true);ok('bill to pay: its row',at()[0]==='pbdlg'&&/Landlord/.test(hit()),[at(),hit()]);
await go('petrol','Expense');eq('expense: the expense',[win(),$('#xdesc').value],[['xdlg'],'Petrol']);$('#xdlg').close();await go('petrol','Expense',true);ok('expense: its row in Paid',at()[0]==='pidlg'&&/Petrol/.test(hit()),[at(),hit()]);
await go('pv-t-1','Staff payment');ok('staff payment: its row in Paid, in its month',at()[0]==='pidlg'&&/PV-T-1/.test(hit())&&$('#pimon').value===ago(40).slice(0,7),[at(),hit(),$('#pimon').value]);
await find('project 7');$('#srq').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await Z(120);eq('Return opens the first result',at()[0],'jobs');

// 6. two expenses that look the same: Edit changes the one that was clicked
$('[data-view="dash"]').click();await Z(80);$$('#dout [data-ce="c2"]')[0].click();await Z(60);set('#xamt','650');$('#xfrm').requestSubmit();await Z(200);eq('the right expense is changed',T.costs.filter(c=>c.desc==='Petrol').map(c=>c.amount).sort(),['500','650']);ok('the first one is still there',T.costs.some(c=>c.id==='c1'&&c.amount==='500'));
eq('balances agree',balances(),[]);
