// deleted records come back from a backup, and money is never counted twice
const d=T.today();
const pick=async re=>{const o=[...$('#rssel').options].find(o=>re.test(o.textContent));ok('backup is listed '+re,!!o);if(!o)return;set('#rssel',o.value);await Z(300)};
const a=job('Local Client',d,2),b=job('Local Client',d,3),c=job('Far Client',d,1,{shootBasis:'fixed',shootFee:'500',shotBy:'Sam'});
await T.commit({add:[a,b,c]});
const pay=async(id,no,jid,amt)=>{const r={id,no,date:d,client:'Local Client',amount:amt,mode:'UPI',allocs:[{k:'adv',j:jid,amt}]},ap=T.applyAlloc(r,1);await T.commit({jobs:ap.jobs,monthsSet:ap.months,rcpt:{add:r}})};
await pay('r1','RC-001',a.id,500);await pay('r2','RC-002',b.id,3000);await pay('r3','RC-003',a.id,700);
const v={id:'p1',no:'PV-001',name:'Sam',date:d,amount:500,items:[{k:'shoot',j:c.id,amt:500,label:'x'}]};
{const ap=T.staffApply(v,1);await T.commit({jobs:ap.jobs,monthsSet:ap.months,spay:{add:v}})}
await T.commit({inv:{add:bill('i1','SC/T/001','Local Client',2000,{jobIds:[a.id]})}});
const got=id=>+(T.shoots.find(s=>s.id===id)?.got||0),all=()=>JSON.stringify([T.shoots,T.invoices,T.receipts,T.staffPays,T.months]),snap=all();
await T.fs.writeFile(T.lp('backups')+'/Before updates/2020-01-01 v1 to v2/Data/shoots.json',JSON.stringify(driveFile()),'utf8');

// now delete: r1 and the staff payment by undoing them, r3 only as an old record (its money stays on the job), and job b with its receipt
{const ap=T.applyAlloc(T.receipts.find(r=>r.id==='r1'),-1);await T.commit({jobs:ap.jobs,monthsSet:ap.months,rcpt:{del:'r1'}})}
{const ap=T.staffApply(v,-1);await T.commit({jobs:ap.jobs,monthsSet:ap.months,spay:{del:'p1'}})}
await T.commit({purge:{receipts:['r3']}});await T.commit({purge:{shoots:[b.id],receipts:['r2']}});
await T.commit({inv:{del:'i1'}});await T.commit({inv:{add:bill('i2','SC/T/001','Far Client',10)}});
eq('after deleting',[got(a.id),T.receipts.length,T.shoots.length],[700,0,2]);

await T.rsOpen();await Z(300);await pick(/app update/);
eq('deleted records are listed',$$('#rsmiss input').map(i=>i.dataset.id).sort(),[b.id,'i1','p1','r1','r2','r3'].sort());
const tick=id=>{const i=$(`#rsmiss input[data-id="${id}"]`);i.checked=true;fire(i,'change')};
tick(b.id);eq('receipt of the job is ticked with it',$$('#rsmiss input:checked').map(i=>i.dataset.id).sort(),[b.id,'r2'].sort());
['i1','p1','r1','r3'].forEach(tick);$('#rsgo').click();
for(let i=0;i<60&&T.staffPays.length<1;i++)await Z(100);await Z(400);
eq('money is right, nothing twice',[got(a.id),got(b.id)],[1200,3000]);
eq('receipts are back',T.receipts.map(r=>r.no).sort(),['RC-001','RC-002','RC-003']);
eq('staff fee is paid again',[T.shoots.find(s=>s.id===c.id).shootPaid,T.staffPays.length],[true,1]);
eq('bill is back with a free number, the new one kept',T.invoices.map(x=>x.id+x.no),['i2SC/T/001','i1SC/T/002']);
eq('nothing left to bring back',$$('#rsmiss input').length,0);eq('balances agree',balances(),[]);
ok('safety copy was made',Object.keys(T.files).some(k=>k.includes('Before deleting')));

// go back completely, and back again
const goBack=async()=>{$('#rsall').click();await Z(200);$$('#sco input,#sco button').find(x=>x.value==='yes'||/Go back/.test(x.textContent)).click();await Z(50);if($('#scdlg').open)$('#scfrm').requestSubmit();await Z(900)};
const before=JSON.stringify(T.invoices.map(x=>x.no));await T.commit({add:[job('New One',d,1)]});const n=T.shoots.length;
await pick(/app update/);await goBack();
eq('data is as in the backup',all(),snap);eq('also on Drive',driveFile().shoots.length,3);
ok('a later number is not used again',driveFile().purgedNos.includes('SC/T/002'),driveFile().purgedNos);
await pick(/Safety copy/);await goBack();
eq('the safety copy brings it all back',[T.shoots.length,JSON.stringify(T.invoices.map(x=>x.no))],[n,before]);

// a broken backup changes nothing
await T.fs.writeFile(T.lp('backups')+'/Monthly/shoots-2019-01.json','{"x":1','utf8');await T.rsOpen();await Z(300);set('#rssel','0');await Z(300);
ok('broken file is refused',/can’t be read/.test($('#rshint').textContent)&&$('#rsall').disabled,$('#rshint').textContent);
$('#rsdlg').close();
