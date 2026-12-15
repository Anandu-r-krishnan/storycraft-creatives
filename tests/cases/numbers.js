// two Macs use the same number while both are online: the other Mac's bill is already in Drive
const a=bill('A','SC/T/005','Local Client',5000),b=bill('B','SC/T/005','Far Client',9000);
await otherMac(d=>d.invoices.push(a));
ok('second bill saved',await T.commit({inv:{add:b}}));
eq('both bills kept, next number given',T.invoices.map(x=>[x.id,x.no]),[['A','SC/T/005'],['B','SC/T/006']]);
ok('file on Drive has both',driveFile().invoices.length===2);
ok('marked to make its PDF again',T.invoices[1].redo===true&&T.invoices[1].file==='');
await Z(50);ok('the user is told',/SC\/T\/006/.test($('#notice').innerText),$('#notice').innerText);
// same for a receipt: the number on the paid month follows
await otherMac(d=>d.receipts.push({id:'R1',no:'RC-001',date:T.today(),client:'Local Client',amount:10,mode:'UPI',allocs:[]}));
await T.commit({rcpt:{add:{id:'R2',no:'RC-001',date:T.today(),client:'Far Client',amount:100000,mode:'UPI',allocs:[]}},monthsSet:{'far client|2026-01':{paid:true,got:'100000',receipt:'RC-001'}}});
eq('both receipts kept',T.receipts.map(x=>x.no),['RC-001','RC-002']);eq('paid month points to the new number',T.months['far client|2026-01'].receipt,'RC-002');
// staff payment
await otherMac(d=>d.staffPays.push({id:'P1',no:'PV-001',name:'Sam',date:T.today(),amount:1,items:[]}));
await T.commit({spay:{add:{id:'P2',no:'PV-001',name:'Sam',date:T.today(),amount:2,items:[]}}});eq('both staff payments kept',T.staffPays.map(x=>x.no),['PV-001','PV-002']);
// offline: this Mac works alone, the other one saves the same number meanwhile
window.__offline=true;await T.goOffline();
const j=job('Local Client',T.today(),2);await T.commit({add:[j]});
await T.commit({inv:{add:bill('C','SC/T/007','Local Client',2000,{jobIds:[j.id]})}});
await T.commit({rcpt:{add:{id:'R3',no:'RC-003',date:T.today(),client:'Local Client',amount:5,mode:'UPI',allocs:[]}}});
eq('three changes wait',T.pending.length,3);
window.__offline=false;await otherMac(d=>{d.invoices.push(bill('D','SC/T/007','Far Client',7000));d.receipts.push({id:'R4',no:'RC-003',date:T.today(),client:'Far Client',amount:6,mode:'UPI',allocs:[]})});
await T.syncNow();
eq('after syncing nothing waits',T.pending.length,0);
eq('offline bill kept with a free number',T.invoices.map(x=>x.id+x.no),['ASC/T/005','BSC/T/006','DSC/T/007','CSC/T/008']);
eq('offline receipt kept',T.receipts.map(x=>x.id+x.no),['R1RC-001','R2RC-002','R4RC-003','R3RC-004']);
// a retried save does not add it twice
await T.commit({inv:{add:bill('C','SC/T/008','Local Client',2000)}});eq('no double',T.invoices.filter(x=>x.id==='C').length,1);
// offline receipt with its PDF: the old-number PDF must not be attached, or replace the other Mac's PDF
window.__offline=true;await T.goOffline();
await T.commit({rcpt:{add:{id:'R5',no:'RC-005',date:T.today(),client:'Local Client',amount:5,mode:'UPI',allocs:[]}}});
const pf='RC-005-Local-Client.pdf';
const lrec=T.lp('receipts');await T.fs.writeFile(lrec+'/'+pf,btoa('mine'),'base64');
await T.commit({rcpt:{patch:{id:'R5',file:pf,redo:false}}});
window.__offline=false;await T.fs.writeFile(__drive+'/receipts/'+pf,btoa('theirs'),'base64');
await otherMac(d=>d.receipts.push({id:'R6',no:'RC-005',date:T.today(),client:'Local Client',amount:6,mode:'UPI',allocs:[],file:pf}));
await T.syncNow();const r5=T.receipts.find(x=>x.id==='R5');
eq('offline receipt renumbered and needs its PDF',[r5.no,r5.file,r5.redo],['RC-006','',true]);
eq('the other PDF is untouched',atob(T.files[__drive+'/receipts/'+pf].d),'theirs');
ok('old PDF is put aside',Object.keys(T.files).some(k=>k.endsWith('/Old numbers/'+pf)));
// saving fails once while syncing: the message still comes
window.__offline=true;await T.goOffline();await T.commit({inv:{add:bill('E','SC/T/020','Local Client',1)}});window.__offline=false;
await otherMac(d=>d.invoices.push(bill('F','SC/T/020','Far Client',2)));
const w=T.fs.writeFile;let failed=0;T.fs.writeFile=async(p,...a)=>{if(!failed&&p.endsWith('shoots.json.tmp')&&p.startsWith(__drive)){failed=1;throw new Error('EIO')}return w(p,...a)};
await T.syncNow();eq('failed once, still waiting',[failed,T.pending.length],[1,1]);T.fs.writeFile=w;
await T.syncNow();await Z(50);eq('saved at the next try',T.invoices.filter(x=>/T\/02/.test(x.no)).map(x=>x.id+x.no),['FSC/T/020','ESC/T/021']);
ok('the user is still told',/SC\/T\/021/.test($('#notice').innerText),$('#notice').innerText);
