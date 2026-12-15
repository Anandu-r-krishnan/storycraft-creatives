// the real bill window, while the other Mac has just used the same number for the same client
const d=T.today();await T.commit({add:[job('Local Client',d,2)]});
T.openBill('Local Client');await Z(300);set('#btype','tax');await Z(100);const no=$('#bno').value;
const name=(no+' Local Client').replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
await otherMac(x=>x.invoices.push(bill('X',no,'Local Client',50,{file:name})));
$('#bgo').click();for(let i=0;i<80&&!T.invoices.some(i=>i.id!=='X'&&i.file&&!i.redo);i++)await Z(100);
const me=T.invoices.find(i=>i.id!=='X'),x=T.invoices.find(i=>i.id==='X');
ok('two bills, two numbers',me&&x&&me.no!==x.no,[me?.no,x?.no]);
ok('new PDF has the new number',!!T.files[__drive+'/invoices/'+me.file]&&me.file!==name,me);
ok('old-number PDF is put aside',!T.files[__drive+'/invoices/'+name]&&Object.keys(T.files).some(k=>k.endsWith('/Old numbers/'+name)));
eq('the other bill can make its PDF again',[x.file,x.redo],['',true]);
// commit gives the final number back to the window that saved
const b=bill('Y',me.no,'Far Client',5);await T.commit({inv:{add:b}});ok('caller sees the new number',b.no!==me.no&&b.redo===true,b.no);
// the receipt window
await T.commit({rcpt:{add:{id:'R0',no:'RC-001',date:d,client:'Far Client',amount:1,mode:'UPI',allocs:[]}}});
