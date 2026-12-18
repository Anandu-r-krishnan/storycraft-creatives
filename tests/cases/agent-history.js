// An AI works like an employee: everyday work at once, money only after the person says yes. Every action is kept in the AI history, on both Macs, and can be undone.
const d=T.today(),A='~/Library/Application Support/StoryCraft Creatives/Agent',C='History Client',H=__drive+'/ai-history';let k=0;
const out=id=>{const f=T.files[A+'/out/'+id+'.txt'];if(!f)return ['',''];const i=f.d.indexOf('\n');return [f.d.slice(0,i),f.d.slice(i+1).trim()]};
const ask=async r=>{const id='h'+(++k);await T.fs.writeFile(`${A}/in/${id}.json`,JSON.stringify(r),'utf8');for(let i=0;i<80&&!out(id)[0];i++){await T.agPoll();await Z(50)}await Z(80);return [...out(id),id]};
const opened=async q=>{for(let i=0;i<30&&!$(q).open;i++)await Z(50);await Z(80);return $(q).open},closed=async q=>{for(let i=0;i<60&&$(q).open;i++)await Z(100);await Z(400)};
const hist=re=>[...T.agH.values()].filter(e=>re.test(e.t||'')).sort((a,b)=>b.at-a.at)[0];
const settle=async()=>{for(let i=0;i<20;i++){await T.agHPush();await Z(60);if(!JSON.parse(localStorage.getItem('sc.agHDirty')||'[]').length)break}};
const num=x=>+x||0;
for(let i=0;i<40&&!T.files[A+'/SKILL.md'];i++)await Z(100);
await T.commit({prof:{id:'hcp',mine:{id:'hcp',name:C,bill:'reel',rate:'1000',state:'Kerala'}}});

// the glitch: a reel script written before the client and the job existed could not be put with them later
let r=await ask({by:'Claude',do:'note.add',title:'Reel script: hills',template:'Reel script'});const p=T.ntLive().find(x=>x.title==='Reel script: hills');
eq('a reel script from the template',[r[0],p.blocks.some(b=>/Hook/.test(b.x)),p.blocks.some(b=>b.t==='table'),!!p.link],['done',true,true,false]);
r=await ask({do:'job.add',client:C,date:T.addDays(d,5),project:'Hills',items:1});const j=T.shoots.find(s=>s.project==='Hills');
r=await ask({do:'note.edit',note:p.id,job:j.id});eq('later it is put with the job and its client',[r[0],T.ntGet(p.id).link],['done',{client:C,job:j.id}]);
r=await ask({do:'get',id:p.id});ok('and it can be read by its id',r[0]==='done'&&/Hook/.test(r[1])&&r[1].includes(j.id),r[1]);
r=await ask({do:'note.add',title:'x',template:'Nope'});ok('a template that is not there is refused, with the ones there are',r[0]==='failed'&&/Reel script/.test(r[1]),r[1]);
r=await ask({do:'note.edit',note:p.id,client:''});eq('and taken away again',T.ntGet(p.id).link,undefined);
{const e=hist(/changed the note Reel script/);eq('a history entry with what was before',[e.state,e.kind,e.recs[0].k,e.recs[0].b.link],['done','Story Notes','note',{client:C,job:j.id}])}

// everyday work is done at once and kept
r=await ask({do:'att.mark',all:true,date:d,mark:'present'});eq('attendance for everyone',[r[0],T.attOf('Sam')[d]],['done','P']);
r=await ask({do:'att.mark',name:'Sam',from:T.addDays(d,1),until:T.addDays(d,2),mark:'leave'});eq('leave for two days',[T.attOf('Sam')[T.addDays(d,1)],T.attOf('Sam')[T.addDays(d,2)]],['L','L']);
r=await ask({do:'attendance',month:d.slice(0,7)});ok('and it can be read',r[0]==='done'&&/Sam: .*Present/.test(r[1]),r[1]);
r=await ask({do:'revision.add',job:j.id,note:'Shorter end'});eq('a revision',T.shoots.find(s=>s.id===j.id).reels[0].revs.map(x=>x.note),['Shorter end']);
r=await ask({do:'staff.edit',name:'Sam',set:{des:'Editor'}});eq('details of an employee',[r[0],T.empInfo('Sam').des],['done','Editor']);
r=await ask({do:'staff.edit',name:'Sam',set:{bank:'000'}});eq('but bank details wait',[r[0],T.empInfo('Sam').bank,await opened('#agdlg')],['waiting',undefined,true]);$('#agno').click();await Z(200);
eq('“no” is kept in the history',hist(/Change the details of Sam/)?.state,'declined');
r=await ask({do:'setting.change',key:'soonDays',value:'10'});eq('a setting of how the app works, at once',[r[0],T.business.soonDays],['done','10']);
r=await ask({do:'setting.change',key:'billMode',value:'summary'});eq('a setting of bills waits',[r[0],await opened('#agdlg')],['waiting',true]);$('#agno').click();await Z(200);
await ask({do:'lead.add',name:'History Lead',need:'Reel'});r=await ask({do:'lead.delete',lead:'History Lead'});eq('a deletion waits',[r[0],T.leads.some(l=>l.name==='History Lead'),await opened('#agdlg')],['waiting',true,true]);$('#agno').click();await Z(200);
r=await ask({do:'lead.won',lead:'History Lead'});eq('a won lead becomes a client',[r[0],!!T.profOf('History Lead'),T.leads.find(l=>l.name==='History Lead').stage],['done',true,'won']);

// money: ready for the person, counted only after the yes
const rn=T.receipts.length,got0=T.shoots.find(s=>s.id===j.id).got;
r=await ask({do:'receipt.add',client:C,amount:1000,mode:'UPI'});eq('a receipt is not made by itself',[r[0],T.receipts.length,T.shoots.find(s=>s.id===j.id).got],['waiting',rn,got0]);
{const e=hist(/received from History Client/);eq('it waits in the history, marked as money',[e?.state,e?.money,e?.kind],['waiting',true,'Receipt'])}
await opened('#rcdlg');$('#rcpdf').checked=false;$('#rcgo').click();await closed('#rcdlg');for(let i=0;i<30&&out(r[2])[0]!=='done';i++)await Z(100);
const rc=T.receipts.at(-1),RC=/^Saved: receipt .*History Client/;{const e=hist(RC);eq('after the yes it counts, and the history knows what was made',[T.receipts.length,e.state,e.recs.map(x=>[x.k,x.id])],[rn+1,'done',[['rcpt',rc.id]]])}
ok('the money went on the job',num(T.shoots.find(s=>s.id===j.id).got)===1000,T.shoots.find(s=>s.id===j.id).got);

// the history is in Google Drive, for both Macs, and is there after a restart
await settle();const files=Object.keys(T.files).filter(f=>f.startsWith(H+'/'));ok('one file for each action in Google Drive',files.length>=10&&files.every(f=>/\/h[\w-]+\.json$/.test(f)),files);
const n0=T.agH.size;T.agH.clear();await T.agHLoad();eq('read again after a restart',T.agH.size,n0);

// Undo, from the history: a receipt goes, and what it paid on the job too
{const e=hist(RC);eq('it can be undone',T.agWhyNot(e),'');await T.agUndo(e);eq('the receipt is undone',[T.receipts.some(x=>x.id===rc.id),num(T.shoots.find(s=>s.id===j.id).got),hist(RC).state],[false,0,'undone']);ok('an undone one can not be undone again',/already/.test(T.agWhyNot(hist(RC))))}
// attendance back as it was
{const e=hist(/marked Sam as leave/);await T.agUndo(e);eq('leave undone, the day before stays',[T.attOf('Sam')[T.addDays(d,1)],T.attOf('Sam')[d]],[undefined,'P'])}
// a job that was changed since stays
{await ask({do:'job.add',client:C,date:d,project:'Keep me',items:1});const x=T.shoots.find(s=>s.project==='Keep me');await ask({do:'job.edit',job:x.id,set:{location:'Goa'}});const e=hist(/added a job: History Client – Keep me/);ok('a job changed since is not undone',/changed since/.test(T.agWhyNot(e)),T.agWhyNot(e));
 await T.agUndo(hist(/changed the job History Client – Keep me/));eq('but the change itself is',T.shoots.find(s=>s.id===x.id).location,'');ok('and then the job can go',T.agWhyNot(hist(/added a job: History Client – Keep me/))==='',T.agWhyNot(hist(/added a job: History Client – Keep me/)));await T.agUndo(hist(/added a job: History Client – Keep me/));ok('gone',!T.shoots.some(s=>s.id===x.id))}
// a bill that is undone is cancelled, and its number stays
{const x=T.shoots.find(s=>s.id===j.id);await T.commit({id:x.id,base:x,mine:{...x,doneOn:d,reels:x.reels.map(q=>({...q,delivered:d}))}});
 r=await ask({do:'job.edit',job:j.id,set:{rate:1500}});await opened('#agdlg');$('#agok').click();await Z(300);eq('a new price after the yes',T.shoots.find(s=>s.id===j.id).amount,'1500');
 r=await ask({do:'bill.create',client:C,jobs:[j.id]});await opened('#bdlg');await Z(400);const b=await make();for(let i=0;i<30&&out(r[2])[0]!=='done';i++)await Z(100);for(let i=0;i<10&&!$('#snddlg').open;i++)await Z(100);$('#snddlg').close();await Z(200);
 ok('the price of a job that is on a bill since is not undone',/on bill/.test(T.agWhyNot(hist(/changed the job History Client – Hills/))),T.agWhyNot(hist(/changed the job History Client – Hills/)));
 r=await ask({do:'bill.edit',bill:b.no,notes:'Thanks'});await opened('#bdlg');$('#bgo').click();await closed('#bdlg');for(let i=0;i<30&&out(r[2])[0]!=='done';i++)await Z(100);
 {const x=hist(/Bill changed/);eq('a change of a bill can be undone while it is not sent',[x?.recs?.length,T.agWhyNot(x)],[1,'']);const i0=T.invoices.find(i=>i.id===b.id);await T.commit({inv:{patch:{id:b.id,sent:{on:d,by:'test'}}}});ok('but not after it was sent',T.agWhyNot(hist(/Bill changed/))!=='',T.agWhyNot(hist(/Bill changed/)))}
 const e=hist(/Bill created/);eq('a bill in the history',[e?.state,e?.recs?.[0]?.k,e?.client],['done','inv',C]);await T.agUndo(e);eq('undone = cancelled, the number stays',[!!T.invoices.find(i=>i.id===b.id)?.cancelled,T.invoices.find(i=>i.id===b.id)?.no],[true,b.no])}
// the other Mac undid it: this Mac sees it before it tries
{await ask({do:'reminder.add',date:T.addDays(d,1),text:'Charge batteries'});await settle();const e=hist(/Charge batteries/),f=H+'/'+e.id+'.json',o=JSON.parse(T.files[f].d);o.state='undone';o.undo={at:Date.now(),by:'Other Mac'};o.upd=Date.now()+5000;await T.fs.writeFile(f,JSON.stringify(o),'utf8');
 ok('undone on the other Mac is not undone twice',!await T.agUndo(e)&&T.agH.get(e.id).state==='undone')}

// a window that waits for the person: another request waits too, so the change of one is never undone with the other
{for(const x of document.querySelectorAll('dialog[open]'))x.close();await Z(300);r=await ask({do:'client.edit',client:C,set:{billName:'History Client Pvt Ltd'}});await opened('#pdlg');const id='hx'+(++k);await T.fs.writeFile(`${A}/in/${id}.json`,JSON.stringify({do:'client.add',name:'Meanwhile Client'}),'utf8');await T.agPoll();await Z(200);
 ok('the other request waits while the window is open',!out(id)[0]&&!T.profOf('Meanwhile Client'),[out(r[2]),!!T.agWin,out(id),[...document.querySelectorAll('dialog[open]')].map(x=>x.id)]);$('#pfrm').requestSubmit();await closed('#pdlg');for(let i=0;i<30&&out(r[2])[0]!=='done';i++)await Z(100);for(let i=0;i<40&&!out(id)[0];i++){await T.agPoll();await Z(50)}
 const e=hist(/Client saved: History Client/);eq('then it runs, and the edit knows only its own client',[out(id)[0],e?.recs?.map(x=>x.id)],['done',['hcp']]);await T.agUndo(e);eq('undo: the billing name goes back, the other client stays',[T.profOf(C).billName||'',!!T.profOf('Meanwhile Client')],['',true])}
// in an export
eq('the history is in an export',T.agHZip().length,T.agH.size);
// Settings › AI agents: waiting, history, filters and sorting
r=await ask({do:'expense.add',amount:300,category:'Travel',desc:'Taxi'});await opened('#xdlg');$('#xdlg').close();await Z(300);
$('#set').click();await Z(100);$('#snav [data-sk="agent"]').click();await Z(400);
ok('what waits is shown with Check',/Add a business expense/.test($('#agwait').textContent)&&!!$('#agwait [data-agc]'),$('#agwait').textContent);
const rows=()=>$$('#aghrows tr').map(t=>t.textContent);ok('the history is shown',rows().length>=10&&rows().some(t=>/Undone/.test(t)),rows().length);
set('#aghcli',C);ok('a filter by client',rows().length>0&&rows().every(t=>t.includes(C)),rows());set('#aghcli','');set('#aghkind','Attendance');ok('by kind',rows().length===2&&rows().every(t=>/Attendance/.test(t)),rows());set('#aghkind','');
set('#aghwork','Shoot + edit');ok('by job type',rows().length>0&&rows().every(t=>/Shoot \+ edit/.test(t)),rows());set('#aghwork','');set('#aghmon','money');ok('money only',rows().length>0&&rows().every(t=>/money/.test(t)),rows());set('#aghmon','');
set('#aghq','batteries');eq('search',rows().length,1);$('#aghclr').click();await Z(50);
$('#aghhead [data-hs="client"]').click();await Z(50);{const c=T.agHList().map(e=>(e.client||'').toLowerCase());ok('sort by client',c.every((x,i)=>!i||c[i-1]<=x),c)}
$('#aghhead [data-hs="at"]').click();await Z(50);{const c=T.agHList().map(e=>e.at);ok('and by date, newest first',c.every((x,i)=>!i||c[i-1]>=x))}
set('#aghsort','work');{const c=T.agHList().map(e=>(e.work||'').toLowerCase());ok('sort by job type from the list',c.every((x,i)=>!i||c[i-1]<=x),c)}set('#aghsort','by');ok('and by AI',T.agHList().length>0&&$('#aghsort').value==='by');
$('#sdlg').close();
eq('balances agree',balances().filter(x=>x[0]===C),[]);
