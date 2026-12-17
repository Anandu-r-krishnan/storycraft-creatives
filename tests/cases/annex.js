// Reimbursed expenses on a bill: the annexure page that lists them, and their documents (photos and PDFs) as pages of the bill
const d=T.today(),A='Local Client',E=__drive+'/expenses/',texts=doc=>pdfText(doc).map(x=>x.t),setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(50)},inv=id=>T.invoices.find(i=>i.id===id);
await setB({gstReg:'',fyNum:'',billOpen:'',billSend:''});await T.libs();
const cv=document.createElement('canvas');cv.width=300;cv.height=200;cv.getContext('2d').fillRect(20,20,100,60);await T.fs.writeFile(E+'taxi.jpg',cv.toDataURL('image/jpeg').split(',')[1],'base64');
const p=new jspdf.jsPDF({unit:'pt',format:'a4'});p.text('Hotel bill, first page',40,60);p.addPage();p.text('Hotel bill, second page',40,60);await T.fs.writeFile(E+'hotel.pdf',p.output('datauristring').split(',')[1],'base64');
const exps=[{id:'e1',type:'Travel',desc:'Taxi to Munnar',amount:'500.50',date:d,docs:[{name:'taxi.jpg',file:'taxi.jpg',type:'image/jpeg'}]},{id:'e2',type:'Accommodation',desc:'Hotel',amount:'2000',date:d,docs:[{name:'hotel.pdf',file:'hotel.pdf',type:'application/pdf'}]},{id:'e3',type:'Food',desc:'',amount:'300',date:d,docs:[]}];
const a=job(A,d,2,{project:'Launch film',expenses:exps}),b=job('No State',d,1);await T.commit({add:[a,b]});
const hid=id=>!!$(id).closest('.hide');
T.openBill('No State');ok('no expenses: nothing about them in the window',hid('#bannex'));$('#bdlg').close();
T.openBill(A);ok('with expenses: both choices',!hid('#bannex')&&!hid('#bdocs'));eq('as before until you choose: no annexure, documents on',[$('#bannex').checked,$('#bdocs').checked],[false,true]);
let r=await make();eq('a bill without it has no annexure',[r.annex,r.attach,texts(T.invoicePdf(r,null)).some(t=>/Annexure/.test(t))],[undefined,1,false]);
await T.commit({inv:{del:r.id}});

T.openBill(A);$('#bannex').click();const i=await make();eq('each expense is a row, with its documents',i.annex.map(x=>[x.type,x.amount,x.docs]),[['Travel',500.5,[1]],['Accommodation',2000,[2]],['Food',300,[]]]);
eq('a detailed bill has one line for all expenses, with the total',[i.mode,i.lines.filter(x=>x.reimb).map(x=>[x.qty,x.amount])],['detail',[[1,2800.5]]]);ok('which points to the annexure',/annexure/.test(i.lines.at(-1).detail),i.lines);
eq('the rows add up to the expenses on the bill',r2(i.annex.reduce((s,x)=>s+x.amount,0)),i.reimb);
const pics=await T.billImages(i);eq('a photo, and both pages of the PDF',[pics.map(x=>x.file),pics.miss.length],[['taxi.jpg','hotel.pdf','hotel.pdf'],0]);
const dark=async u=>{const im=new Image();await new Promise(k=>{im.onload=k;im.src=u});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const q=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<q.length;k+=4)if(q[k]<90)n++;return [n,q.length/4]};
for(const x of pics.slice(1)){const [n,all]=await dark(x.url);ok('a page of the PDF has its text on white',n>50&&n<all/10,[n,all])}
let doc=T.invoicePdf(i,null,pics),l=texts(doc);ok('the annexure has its total and the job',l.includes('Annexure: Reimbursable Expenses')&&l.includes('2,800.50')&&l.includes('Launch film')&&l.includes('Travel - Taxi to Munnar'),l);
eq('bill, annexure and three pages',doc.getNumberOfPages(),T.invoicePdf({...i,annex:null},null,[]).getNumberOfPages()+4);ok('the pages have the number of their document',l.some(t=>t.startsWith('Supporting document 2: Accommodation')&&t.endsWith('(page 2 of 2)')),l);eq('nothing on top of anything',pdfClash(doc),[]);
// many expenses, and every look
for(const n of [1,20,45,90])for(const look of [{},...Object.values(T.LOOKS)]){const m=Array.from({length:n},(_,k)=>({date:d,type:'Travel',desc:'A long description of where the taxi went '+k,job:'Launch film in the hills',amount:100,docs:[]}));const bad=pdfClash(T.invoicePdf({...i,annex:m,from:{...i.from,...look}},null,[]));if(bad.length)eq(n+' expenses: nothing on top of anything',bad.slice(0,3),[])}
// the saved PDF, read back
const saved=async x=>(await T.pdfPics(T.files[__drive+'/invoices/'+x.file].d)).length;eq('the saved file has all pages',await saved(i),doc.getNumberOfPages());

// a change of the bill keeps the choices
const save=async()=>{$('#bgo').click();for(let k=0;k<80&&($('#bdlg').open||inv(i.id).redo);k++)await Z(100);await Z(200)};
T.openBillEdit(i);await Z(60);eq('Edit opens with them',[$('#bannex').checked,$('#bdocs').checked],[true,true]);$('#bdocs').click();await save();
let x=inv(i.id);eq('documents off: also in the file that was made again',[x.attach,x.annex.length,await saved(x)],[0,3,doc.getNumberOfPages()-3]);ok('and no document numbers in the annexure',!texts(T.invoicePdf(x,null,[])).includes('Document'));
T.openBillEdit(x);await Z(60);eq('still off the next time',$('#bdocs').checked,false);$('#bannex').click();$('#bdocs').click();
// a document added to the bill itself
T.bxSet([{name:'extra.jpg',file:'taxi.jpg',type:'image/jpeg'}]);fire($('#bannex'),'change');await save();x=inv(i.id);eq('annexure off, and a document of the bill itself',[x.annex??null,x.attach,x.docs.map(q=>[q.name,q.own||0])],[null,1,[['taxi.jpg',0],['hotel.pdf',0],['extra.jpg',1]]]);
T.openBillEdit(x);await Z(60);eq('it is there the next time, once',[$('#bxdocs').textContent.includes('extra.jpg'),T.bState.docs.length],[true,3]);$('#bdlg').close();T.openBill(A);eq('but not on the next bill',$('#bxdocs').dataset.docs,'[]');$('#bdlg').close();
// a file that is gone or broken is named, the rest is attached
delete T.files[E+'taxi.jpg'];for(const k of Object.keys(T.files))if(k.endsWith('/taxi.jpg'))delete T.files[k];const left=await T.billImages(i);eq('a missing file is reported',[left.length,left.miss.map(q=>q.name)],[2,['taxi.jpg']]);await T.fs.writeFile(E+'hotel.pdf',btoa('not a pdf'),'base64');eq('a broken PDF too',(await T.billImages(i)).miss.length,2);
// a bill from before: its photos as always, and no PDFs
eq('an older bill is made as it always was',(await T.billImages({docs:[{name:'x',file:'gone.jpg'},{name:'h',file:'hotel.pdf'}]})).miss.map(q=>q.file),['gone.jpg']);
// another client: the documents of this bill do not go along
T.openBill(A);T.bxSet([{name:'extra.jpg',file:'taxi.jpg'}]);set('#bclient','No State');eq('another client starts without them',$('#bxdocs').dataset.docs,'[]');$('#bdlg').close();
// Settings
await setB({billAnnex:'1',billDocs:''});await T.commit({add:[job(A,d,1,{expenses:exps})]});T.openBill(A);eq('a new bill starts as Settings say',[$('#bannex').checked,$('#bdocs').checked],[true,false]);set('#bkind','reimb');set('#bmode','summary');ok('the short bill points to the annexure',/annexure/.test(T.bState.lines[0].detail),T.bState.lines);
