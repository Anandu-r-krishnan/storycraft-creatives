// The PDF of a bill, read back: every line of a job's details on its own line, nothing on top of anything else
const d=T.today(),A='Local Client',P='Far Client',texts=doc=>pdfText(doc).map(x=>x.t);
await T.commit({add:[job(A,d,3,{project:'Launch film',location:'Munnar',expenses:[{id:'e1',type:'Travel',desc:'Taxi',amount:'500',date:d,docs:[]}]})]});await T.libs();
T.openBill(A);const i=await make();$('#snddlg').close();let doc=T.invoicePdf(i,null),l=texts(doc);
const k=l.indexOf('Launch film - Videography - shoot and edit');ok('the job is on the bill',k>0,l);ok('its date, its delivery and its reels: a line for each',/^\w+ \d+, \d{4}, Munnar$/.test(l[k+1])&&/^Delivered \w+ \d+, \d{4}$/.test(l[k+2])&&l[k+3]==='- Reels 1-3',l.slice(k,k+5));
ok('GST in two halves, and the total',l.includes('CGST @ 9%')&&l.includes('SGST @ 9%')&&l.includes('4,040.00'),l);
eq('one QR code to pay',pdfQr(doc).length,1);eq('nothing stands on anything else',pdfClash(doc),[]);
const at=t=>pdfText(doc).find(x=>x.t.startsWith(t));ok('the signature is below the QR code',at('For Test Studio').y>at('Scan to pay').y+8,[at('For Test Studio'),at('Scan to pay')]);

// the QR code near the end of a page: everything still has its place
const many=n=>({...i,lines:Array.from({length:n},(_,x)=>({desc:'Line '+(x+1),detail:'Delivered\n– Reel '+(x+1),qty:1,unit:'reel',rate:1000,amount:1000}))});
for(const n of [8,9,10,11,12,13,14,20,40]){doc=T.invoicePdf(many(n),null);eq(n+' lines: nothing on top of anything, nothing outside the page',pdfClash(doc),[])}
// a long bank block beside the code, and long notes
doc=T.invoicePdf({...i,notes:'A note for the client, in more words than fit on one line of the page. '.repeat(6),from:{...i.from,bankName:'Test Studio',accNo:'000000000000',bank:'Bank of Tests, Main Branch',ifsc:'TEST0000001',upi:'test@example'}},null);eq('long bank details and notes',pdfClash(doc),[]);
// a cancelled one, a month plan, a bill in another currency
doc=T.invoicePdf({...i,cancelled:{date:d,reason:'Duplicate bill'}},null);eq('cancelled: no code to pay',[pdfQr(doc).length,pdfClash(doc)],[0,[]]);
T.openBill(P);const m=await make();$('#snddlg').open&&$('#snddlg').close();doc=T.invoicePdf(m,null);l=texts(doc);ok('a plan bill has a line for each month, and IGST',l.filter(x=>/^Monthly plan - /.test(x)).length===m.lines.length&&l.includes('IGST @ 18%'),l);eq('and nothing on top of anything',pdfClash(doc),[]);
