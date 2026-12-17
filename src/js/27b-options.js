/* ---------- what can be chosen in Settings ----------
   Each choice is one key of the business details, so both Macs share it, and a change on one Mac does not undo a change on the other.
   l…: how bills look. A bill keeps a copy of these, so it always looks as it did when it was made. A bill from before these choices has none of them and gets the standard look below, never the one of today. */
const LDEF={lFx:'1',lFxR:'1',lHead:'plain',lLogo:'left',lLogoH:'normal',lFont:'helvetica',lSize:'normal',lTable:'grid',lCols:'',lMine:'',lTheirs:'',lFirst:'from',lBlocks:'',lSign:'',lFootOn:'1',lFoot:'',lTitle:'',lRTitle:'',lQTitle:'',lNoT:'',lFromT:'',lToT:'',lDescT:'',lBankT:'',lTermsT:'',lNotesT:'',lThanks:'',lSignT:''};
/* choices about the app itself. No bill or receipt keeps them */
const ADEF={billMode:'detail',billShow:'1',billDocs:'1',billAnnex:'',billWork:'',billDays:'',billNote:'',quoteNote:'',billOpen:'1',billSend:'1',rcPrefix:'RC-',pvPrefix:'PV-',cnPrefix:'CN-',rbPrefix:'RB-',
 mBill:'',mBillS:'',mCn:'',mRem:'',mRemS:'',mRem1:'',mRem2:'',mRem3:'',
 paise:'1',weekStart:'mon',startPage:'dash',menuPages:'',dashParts:'',dashTiles:'',dueOpen:'',jobTiles:'',jobFacts:'',jobSort:'added',jobOpen:'',planOpen:'',formParts:'',remKinds:'',soonKinds:'',ntCalKinds:'',dayMsg:'1',agent:'money'};
const KINDN=[['bill','Bills to create'],['pay','Payments to collect'],['work','Work to deliver'],['shoot','Shoots and edits'],['rev','Revisions'],['pb','Bills to pay'],['staff','Staff to pay'],['fu','Follow-ups'],['note','Reminders in Story Notes']];
/* Lists with a tick for each line, and arrows when the order counts. Stored as 'a,-b,c' (- is off); empty is the standard: all in this order, without those marked off.
   l: [key, name, 'off' at first or 'lock' for always on]. fix: the order can't be changed */
const ORD={
 lCols:{fix:1,l:[['no','Row number'],['qty','Quantity'],['rate','Rate']]},
 lMine:{fix:1,l:[['address','Address'],['phone','Phone'],['email','Email'],['pan','PAN'],['gstin','GSTIN']]},
 lTheirs:{fix:1,l:[['contact','Contact person'],['address','Address'],['phone','Phone'],['email','Email'],['gstin','GSTIN'],['pan','PAN']]},
 lBlocks:{l:[['words','Amount in words'],['bank','Bank details'],['terms','Payment terms'],['notes','Notes'],['docs','List of supporting documents'],['thanks','Closing line']]},
 menuPages:{fix:1,l:[['search','Search everything'],['dash','Dashboard'],['remind','Reminders'],['jobs','Work › Jobs','lock'],['due','Work › Due soon'],['cal','Work › Calendar'],['clients','Work › Clients'],['leads','Work › Leads'],['quotes','Work › Quotations'],['bills','Money › Bills'],['collect','Money › Collect payments'],['pays','Money › Received'],['payables','Money › Bills to pay'],['paid','Money › Paid'],['book','Money › Cash & bank'],['team','Team & pay'],['profit','Insights › Profit'],['taxsum','Insights › Tax summary'],['rep','Insights › Client reports'],['notion','Story Notes'],['iex','Import & export']]},
 dashParts:{l:[['due','Due soon'],['bar','Month, calendar and expense buttons'],['tiles','The four amounts of the month'],['chart','Chart of the last 12 months'],['lists','Income and expenses of the month'],['leads','Leads'],['table','Monthly summary']]},
 dashTiles:{l:[['inc','Income received'],['exp','Expenses'],['left','Cash left'],['out','Outstanding from clients']]},
 jobTiles:{l:[['all','Jobs'],['done','Items delivered'],['pending','Items pending'],['owed','Outstanding']]},
 jobFacts:{l:[['Shoot','Who shot it'],['Editing','Who edited it'],['Billing','Billing'],['Delivery','Delivery'],['Footage','Footage'],['Expenses','Expenses'],['Received','Amount received']]},
 formParts:{fix:1,l:[['items','Items in detail: names, languages, stages and dates','off'],['package','Package: items included and the price of each extra one','off'],['people','Shoot and editing: who did it and their pay','off'],['exps','Reimbursable expenses','off'],['place','Place and files','off'],['dates','Reminder and delivery','off'],['paid','Already paid, without a receipt','off'],['notes','Notes','off']]},
 ntCalKinds:{fix:1,l:[['shoot','Shoots'],['edit','Edit jobs'],['work','Deliveries'],['bill','Bills to create'],['pay','Payments to collect'],['pb','Bills to pay'],['fu','Follow-ups'],['note','Dates and reminders of other notes']]},
 remKinds:{l:KINDN},soonKinds:{fix:1,l:KINDN}};
/* all lines of a list, in order: {k, n, on, lock}. A line that a later version adds comes at its standard place */
function ordRead(id,v){const d=ORD[id].l,by=new Map(d.map(x=>[x[0],x])),row=(k,on)=>({k,n:by.get(k)[1],on:by.get(k)[2]==='lock'||on,lock:by.get(k)[2]==='lock'}),out=[];
 for(const x of (v||'').split(',')){const k=x.replace(/^-/,'');if(by.has(k)&&!out.some(y=>y.k===k))out.push(row(k,x[0]!=='-'))}
 d.forEach(([k,,s],i)=>{if(!out.some(y=>y.k===k))out.splice(i?out.findIndex(y=>y.k===d[i-1][0])+1:0,0,row(k,s!=='off'))});
 return ORD[id].fix?d.map(x=>out.find(y=>y.k===x[0])):out}
const ordText=l=>l.map(x=>(x.on?'':'-')+x.k).join(','),ordStd=id=>ordText(ordRead(id,''));
/* only the lines that are on, in order */
const ordOn=(id,v)=>ordRead(id,v===undefined?B()[id]:v).filter(x=>x.on).map(x=>x.k);
/* words in curly brackets stand for something else; what is not known stays as it is written */
const fillIn=(t,o)=>String(t??'').replace(/\{([^{}]+)\}/g,(m,k)=>{const v=o[k.trim().toLowerCase()];return v===undefined?m:v});

/* ---------- messages to clients: the standard texts ---------- */
const TXT={
 mBill:'Hi {contact},\n\nPlease find bill {number} dated {date} for {amount}.\n{to pay}\n\n{bank details}\n\nThank you!\n{business}',
 mCn:'Hi {contact},\n\nPlease find credit note {number} dated {date} for {amount}, against bill {against}.\n\nThank you!\n{business}',
 mRem:'Hi {contact},\n\n{opening} {business}: {amount} is due for:\n{list}\n\n{bank details}\n\nPlease ignore this if you’ve already paid. Thank you!',
 mBillS:'{kind} {number} from {business}',mRemS:'Payment reminder from {business}',mRem1:'A gentle reminder from',mRem2:'A reminder from',mRem3:'This is a follow-up from'};
/* a message with its words filled in. Where that leaves an empty line, it goes */
const msgText=(k,o,t=B()[k])=>fillIn((t||'').trim()||TXT[k],o).split('\n').map(l=>l.trim()?l:'').filter((l,i,a)=>l!==''||a[i-1]!=='').join('\n').trim();
