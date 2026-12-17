// The work details of a detailed bill on an annexure page, and the expense documents chosen one by one
const d=T.today(),A='Local Client',E=__drive+'/expenses/',texts=doc=>pdfText(doc).map(x=>x.t),setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(50)},hid=id=>!!$(id).closest('.hide');
await setB({gstReg:'',fyNum:'',billOpen:'',billSend:''});await T.libs();
const cv=document.createElement('canvas');cv.width=300;cv.height=200;cv.getContext('2d').fillRect(20,20,100,60);const jpg=cv.toDataURL('image/jpeg').split(',')[1];await T.fs.writeFile(E+'inv1.jpg',jpg,'base64');await T.fs.writeFile(E+'proof1.jpg',jpg,'base64');
const exps=[{id:'e1',type:'Travel',desc:'Taxi',amount:'500',date:d,docs:[{name:'inv1.jpg',file:'inv1.jpg',type:'image/jpeg'},{name:'proof1.jpg',file:'proof1.jpg',type:'image/jpeg'}]}];
const a=job(A,d,3,{project:'Wedding teaser',location:'Kochi',expenses:exps});await T.commit({add:[a]});
T.openBill(A);await Z(30);ok('detailed bill: the choice is there',!hid('#bwork'));eq('off until you choose it',$('#bwork').checked,false);
ok('off: the reels are on the bill as before',/Reel/.test(T.bState.lines[0].detail),T.bState.lines[0]);eq('no work annexure',T.bState.work,null);
eq('the upload in the bill window stays',$$('#bxdocs input[type=file]').length,1);eq('each document of the expense has a tick',$$('#bdocsp input').map(i=>i.checked),[true,true]);
$('#bwork').click();$('#bannex').click();await Z(30);
const L=T.bState.lines[0];ok('the line keeps name and date, and points to Annexure A',L.desc.includes('Wedding teaser')&&L.detail.includes(T.fmt(d))&&/details in Annexure A/.test(L.detail)&&!/Reel/.test(L.detail),L);
ok('the expenses point to Annexure B',/Annexure B/.test(T.bState.lines.at(-1).detail),T.bState.lines.at(-1));
eq('the annexure row has the job, place and reels',T.bState.work.map(r=>[r.job.includes('Wedding teaser'),r.place,/Reels 1–3/.test(r.details),r.amount]),[[true,'Kochi',true,3000]]);
$$('#bdocsp input')[1].click();await Z(30);eq('a document left out',[T.bState.docs.map(x=>x.file),T.bState.annex[0].docs],[['inv1.jpg'],[1]]);
const i=await make();eq('saved: work rows and only the chosen document',[i.work.length,i.docs.map(x=>x.file),i.attach],[1,['inv1.jpg'],1]);
const pics=await T.billImages(i),doc=T.invoicePdf(i,null,pics),l=texts(doc);
ok('both annexures, with their letters and capitals',l.includes('Annexure A: Work Details')&&l.includes('Annexure B: Reimbursable Expenses'),l);ok('the annexure has the place',l.some(t=>t.includes('Kochi')),l);
eq('bill, two annexures, one document',doc.getNumberOfPages(),T.invoicePdf({...i,work:null,annex:null},null,[]).getNumberOfPages()+3);eq('nothing on top of anything',pdfClash(doc),[]);
for(const look of [{},...Object.values(T.LOOKS)]){const bad=pdfClash(T.invoicePdf({...i,from:{...i.from,...look}},null,pics));if(bad.length)eq('every look: nothing on top of anything',bad.slice(0,3),[])}
eq('only the work annexure: no letter',texts(T.invoicePdf({...i,annex:null},null,[])).filter(t=>/^Annexure/.test(t)),['Annexure: Work Details']);
T.openBillEdit(i);await Z(80);eq('Edit opens with the same choices',[$('#bwork').checked,$$('#bdocsp input').map(x=>x.checked)],[true,[true,false]]);$('#bdlg').close();
// an older bill (no choice per document) opens with all its expense documents ticked
T.openBillEdit({...i,docs:undefined,attach:undefined});await Z(80);eq('an older bill: all ticked',$$('#bdocsp input').map(x=>x.checked),[true,true]);$('#bdlg').close();
// summary layout and expenses-only bills have no work annexure
T.openBill(A);set('#bmode','summary');ok('summary: no choice',hid('#bwork'));set('#bkind','reimb');set('#bmode','detail');ok('reimbursement bill: no choice',hid('#bwork'));$('#bdlg').close();
await setB({billWork:'1'});T.openBill(A);eq('a new bill starts as Settings say',$('#bwork').checked,true);$('#bdlg').close();
