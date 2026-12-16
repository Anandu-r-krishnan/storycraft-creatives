/* ---------- accounts for the CA: one workbook, with copies of the documents behind it ---------- */
function caPreset(p){const t=today(),y=+t.slice(0,4),m=+t.slice(5,7),fy=m>=4?y:y-1,last=(a,b)=>iso(new Date(a,b,0));let f,o;
 if(p==='fy'){f=fy+'-04-01';o=t}if(p==='lfy'){f=fy-1+'-04-01';o=fy+'-03-31'}if(p==='this'){f=t.slice(0,7)+'-01';o=last(y,m)}
 if(p==='last'){f=iso(new Date(y,m-2,1));o=last(y,m-1)}if(p==='q'){const q=Math.floor((m-1)/3)*3;f=iso(new Date(y,q-3,1));o=last(y,q)}$('#cafrom').value=f;$('#cato').value=o;caInfo()}
const caIn=(d,f,t)=>(d||'')>=f&&(d||'')<=t;
function caInfo(){const f=$('#cafrom').value,t=$('#cato').value;if(!f||!t)return;const n=(x,w)=>`${x} ${w}${x===1?'':'s'}`;$('#cainfo').textContent=f>t?'The From date is after the To date.':[n(invoices.filter(i=>i.kind!=='cn'&&caIn(i.date,f,t)).length,'bill'),n(receipts.filter(r=>caIn(r.date,f,t)).length,'receipt'),n(costs.filter(c=>caIn(c.date,f,t)).length,'business expense'),n(staffPays.filter(v=>caIn(v.date,f,t)).length,'staff payment')].join(' · ')+' in this period.'}
function openCa(){if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}caPreset('fy');$('#cadlg').showModal()}
$('#dca').addEventListener('click',openCa);$('#sca').addEventListener('click',openCa);
$('#capre').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)caPreset(b.dataset.p)});
for(const x of ['#cafrom','#cato'])$(x).addEventListener('change',caInfo);
/* every figure in INR; bills and receipts in another currency also show the original amount and rate */
function caBook(f,t){
 const b=B(),inP=x=>caIn(x.date,f,t),byD=(a,c)=>(a.date||'').localeCompare(c.date||'')||String(a.no||'').localeCompare(String(c.no||'')),S=(l,k)=>r2(l.reduce((a,x)=>a+x[k],0)),sheets=[],docs=[];
 const doc=(type,no,date,party,sub,file,label)=>{if(file)docs.push({type,no,date,party,sub,file,label:label||file})};
 const sheet=(name,cols,rows,tot)=>{sheets.push({name,w:cols.map(c=>c[1]),head:1,last:rows.length+1,rows:[xhead(cols.map(c=>c[0])),...rows,...(rows.length&&tot?[[],cols.map((c,i)=>i===0?{b:'Total'}:c[2]?{b:r2(rows.reduce((a,r)=>a+(typeof r[i]==='number'?r[i]:0),0))}:'')]:[])]})};
 const money=i=>{const K=i.cur,k=v=>toInr(v,K,i.fx),R=Number(i.round)||0;return {sub:k(i.sub),cgst:k(i.cgst),sgst:k(i.sgst),igst:k(i.igst),reimb:k(i.reimb),round:K&&K!=='INR'?r2(R*(num(i.fx)||fxLast(K))):R,total:k(i.total)}};
 const fxC=i=>i.cur&&i.cur!=='INR'?[i.cur,num(i.total??i.amount),num(i.fx)||fxLast(i.cur)]:['INR','',''];
 const desc=i=>(i.lines||[]).map(l=>l.desc).join('; ');
 const bills=invoices.filter(i=>i.kind!=='cn'&&inP(i)).sort(byD),cns=invoices.filter(i=>i.kind==='cn'&&!i.cancelled&&inP(i)).sort(byD),good=bills.filter(i=>!i.cancelled).map(money),cm=cns.map(money);
 const party=i=>[i.client,i.to?.billName||i.to?.name||i.client,i.to?.gstin||'',i.to?.pan||''],Z={sub:0,cgst:0,sgst:0,igst:0,reimb:0,round:0,total:0},mv=m=>[m.sub,m.cgst,m.sgst,m.igst,m.reimb,m.round,m.total];
 const MC=[['Services (taxable value)',15,1],['CGST',12,1],['SGST',12,1],['IGST',12,1],['Reimbursements',15,1],['Round off',10,1],['Total',15,1],['Currency',9],['Total in that currency',14],['Rate to INR',11]];
 sheet('Sales',[['Bill no',16],['Date',13],['Due date',13],['Client',24],['Billed to',28],['GSTIN',19],['PAN',13],['Place of supply',20],['Type',20],['SAC',9],['GST %',8],...MC,['Status',22],['Particulars',50]],bills.map(i=>{doc('Bill',i.no,i.date,i.client,'invoices',i.file);const c=i.cancelled,m=c?Z:money(i);return [c?{s:i.no}:i.no,{d:i.date},{d:i.due},...party(i),i.export?'Outside India':posOf(i.to,b),i.kind==='reimb'?'Reimbursement bill':i.export?'Export (no GST)':i.tax?'Tax invoice':'Invoice (no GST)',i.kind==='reimb'?'':b.sac||'998383',i.tax?{n:num(i.g)}:'',...mv(m),...fxC(i),c?`Cancelled ${fmt(c.date)}${c.reason?': '+c.reason:''}`:i.creditedFull?'Credited in full: '+i.creditedFull:num(i.credited)?'Part credited':'Issued',(c?`(was ${inr(money(i).total)}) `:'')+desc(i)]}),1);
 sheet('Credit notes',[['Credit note no',16],['Date',13],['Against bill',16],['Client',24],['Billed to',28],['GSTIN',19],['PAN',13],...MC,['Reason',40]],cns.map(i=>{doc('Credit note',i.no,i.date,i.client,'invoices',i.file);return [i.no,{d:i.date},i.ref||'',...party(i),...mv(money(i)),...fxC(i),i.lines?.[0]?.detail||'']}),1);
 /* money in: receipts, and amounts marked as paid without one */
 const L=ledger(true),cash=r=>!['Client credit','Credit note'].includes(r.mode),rcs=receipts.filter(inP).sort(byD),man=L.inc.filter(x=>x.src==='man'&&inP(x));
 const rIn=rcs.filter(cash).map(r=>({r,a:toInr(r.amount,r.cur,r.fx),tds:toInr(r.tds,r.cur,r.fx)}));
 sheet('Money received',[['Receipt no',15],['Date',13],['Client',24],['PAN',13],['TAN',13],['Mode',16],['Reference',20],['Received',15,1],['TDS deducted',13,1],['Received + TDS',15,1],['Adjusted (no money)',16,1],['Currency',9],['Amount in that currency',14],['Rate to INR',11],['Against',44],['Note',36]],[...rcs.map(r=>{doc('Receipt',r.no,r.date,r.client,'receipts',r.file);const c=cash(r),a=toInr(r.amount,r.cur,r.fx),td=toInr(r.tds,r.cur,r.fx);return [r.no,{d:r.date},r.client,r.to?.pan||'',r.to?.tan||'',r.mode||'',r.ref||'',c?a:0,c?td:0,c?r2(a+td):0,c?0:a,...fxC(r),(r.allocs||[]).map(x=>x.label||'Advance').join('; '),r.note||'']}),...man.map(x=>['(no receipt)',{d:x.date},x.label.replace(/ \(marked paid\)$/,''),'','','','',x.amt,0,x.amt,0,'INR','','','Marked as paid in the app',''])],1);
 /* money out */
 const jobE=shoots.flatMap(s=>(s.expenses||[]).filter(e=>num(e.amount)).map(e=>({e,s,date:e.date||s.date,amt:cInr(e.amount,s.client)}))).filter(inP),cs=costs.filter(inP),D=(type,no,date,p,l)=>(l||[]).map(d=>{doc(type,no,date,p,'expenses',d.file,d.name);return d.name||d.file}).join('; ');
 sheet('Expenses',[['Date',13],['Kind',20],['Category',24],['Particulars',44],['Client / job',30],['Paid by',14],['Amount',15,1],['Reimbursable',13],['Documents',40],['Entered by',14]],[...cs.map(c=>({date:c.date,row:[{d:c.date},'Business expense',c.cat||'',c.desc||'','',c.mode||'',num(c.amount),'No',D('Business expense','',c.date,[c.cat,c.desc].filter(Boolean).join(' – '),c.docs),c.by||'']})),...jobE.map(({e,s,date,amt})=>({date,row:[{d:date},'Job expense',e.type||'',e.desc||'',s.client+(s.project?' – '+s.project:''),'',amt,'Yes',D('Job expense','',date,s.client+' – '+(e.type||''),e.docs),'']}))].sort(byD).map(x=>x.row),1);
 const sp=staffPays.filter(inP).sort(byD),fee=L.out.filter(x=>x.src==='fee'&&inP(x));
 sheet('Staff payments',[['Voucher no',15],['Date',13],['Paid to',24],['Amount paid',15,1],['Bonus / deduction inside it',16],['Mode',14],['Reference',20],['For',60],['Note',34]],[...sp.map(v=>{doc(v.doc==='slip'?'Salary slip':'Staff payment',v.no,v.date,v.name,'staff-payments',v.file);return [v.no,{d:v.date},v.name,num(v.amount),spAdjSum(adjOf(v))||'',v.mode||'',v.ref||'',[...(v.items||[]).map(i=>`${i.label||'Advance'} ${inr(i.amt)}`),...adjOf(v).map(x=>`${x.note||'Adjustment'} ${x.amt}`)].join('; '),v.note||'']}),...fee.map(x=>['(no voucher)',{d:x.date},x.label.split(' · ').slice(x.label.startsWith('Salary')?1:0)[0],x.amt,'','','',x.label,'Marked as paid in the app'])],1);
 /* what is owed at the end of the period */
 const end=t>today()?today():t,owe=clients().map(c=>{const r=statementRows(c,true).filter(r=>(r.d||'')<=end),dr=r2(r.reduce((a,x)=>a+x.dr,0)),cr=r2(r.reduce((a,x)=>a+x.cr,0));return {c,dr,cr,bal:r2(dr-cr),K:curOf(c)}}).filter(x=>Math.abs(x.bal)>0.009);
 const fxB=x=>x.K==='INR'?x.bal:r2(x.bal*fxLast(x.K));
 sheet('Owed by clients',[['Client',28],['Billed to',28],['GSTIN',19],['Currency',9],['Charged to date',16],['Received to date',16],['Balance',16],['Balance in INR',16,1],['',26]],owe.map(x=>{const p=profOf(x.c);return [x.c,p?.billName||x.c,p?.gstin||'',x.K,x.dr,x.cr,x.bal,fxB(x),x.bal<0?'Advance held from client':'Receivable']}),1);
 const pbDue=x=>r2(num(x.amount)-pbPaid(x,end)),pb=payables.filter(x=>(x.date||x.due||'')<=end&&(!x.paid||(x.paid.date||'')>end)&&pbDue(x)>0.009);
 sheet('Bills to pay',[['Supplier',28],['Category',24],['Their bill no',16],['Bill date',13],['Due date',13],['Still to pay',15,1],['Particulars',40],['Documents',36]],pb.map(x=>[x.vendor||'',x.cat||'',x.no||'',{d:x.date},{d:x.due},pbDue(x),x.desc||'',D('Bill to pay',x.no||'',x.date,x.vendor,x.docs)]),1);
 /* work that has no bill yet, so receipts without a bill can be explained */
 const ub=[...shoots.filter(s=>inP(s)&&!isMonthly(s)&&jobTotal(s)>0&&!billedIn(s.id)).map(s=>[{d:s.date},s.client,s.project||workLabel(s),cInr(jobTotal(s),s.client),payOf(s)]),...allPlans().flatMap(p=>monthsOf(p).filter(m=>caIn(m+'-01',f,t)&&!monthBilled(mkey(p.client,m))).map(m=>[{d:m+'-01'},p.client,'Monthly plan – '+mLabel(m),cInr(feeAt(p,m),p.client),months[mkey(p.client,m)]?.paid?'Paid':'']))];
 sheet('Work without a bill',[['Date',13],['Client',28],['Work',44],['Amount',15,1],['Payment',16]],ub,1);
 /* day book: every rupee in and out in date order */
 const bk=[...rIn.map(({r,a})=>({d:r.date,v:'Receipt',no:r.no,p:r.client,c:'Received from client',m:r.mode||'',in:a,out:0})),...man.map(x=>({d:x.date,v:'Marked paid',no:'',p:x.label,c:'Received from client',m:'',in:x.amt,out:0})),...cs.map(c=>({d:c.date,v:'Business expense',no:'',p:c.desc||c.cat,c:c.cat||'Other',m:c.mode||'',in:0,out:num(c.amount)})),...jobE.map(x=>({d:x.date,v:'Job expense',no:'',p:x.s.client+(x.e.desc?' – '+x.e.desc:''),c:x.e.type||'Other',m:'',in:0,out:x.amt})),...sp.map(v=>({d:v.date,v:'Staff payment',no:v.no,p:v.name,c:'Staff pay',m:v.mode||'',in:0,out:num(v.amount)})),...fee.map(x=>({d:x.date,v:'Marked paid',no:'',p:x.label,c:'Staff pay',m:'',in:0,out:x.amt}))].sort((a,c)=>(a.d||'').localeCompare(c.d||'')||c.in-a.in);
 let run=0;sheet('Day book',[['Date',13],['Voucher',18],['Number',15],['Party / particulars',44],['Account head',26],['Mode',14],['Money in',15,1],['Money out',15,1],['Net so far',15]],bk.map(x=>{run=r2(run+x.in-x.out);return [{d:x.d},x.v,x.no,x.p,x.c,x.m,x.in,x.out,run]}),1);
 /* summary first */
 const net=k=>r2(S(good,k)-S(cm,k)),got=r2(rIn.reduce((a,x)=>a+x.a,0)+S(man,'amt')),tds=S(rIn,'tds'),cat={};for(const c of cs)cat[c.cat||'Other']=r2((cat[c.cat||'Other']||0)+num(c.amount));
 const je=S(jobE,'amt'),st=r2(sp.reduce((a,v)=>a+num(v.amount),0)+S(fee,'amt')),bx=r2(Object.values(cat).reduce((a,x)=>a+x,0)),out=r2(je+st+bx),rec=r2(owe.filter(x=>x.bal>0).reduce((a,x)=>a+fxB(x),0)),adv=r2(-owe.filter(x=>x.bal<0).reduce((a,x)=>a+fxB(x),0)),pay=r2(pb.reduce((a,x)=>a+num(x.amount),0));
 const sum=[['Sales billed'],['Services (taxable value)',S(good,'sub')],['Reimbursements billed',S(good,'reimb')],['CGST',S(good,'cgst')],['SGST',S(good,'sgst')],['IGST',S(good,'igst')],['Round off',S(good,'round')],['Total billed',S(good,'total'),1],['Less credit notes',S(cm,'total')],['Net billed',net('total'),1],
  ['Money received'],['Received from clients',got],['TDS deducted by clients',tds],['Received and TDS',r2(got+tds),1],
  ['Money paid out'],...Object.entries(cat).sort((a,c)=>c[1]-a[1]).map(([k,v])=>[k,v]),['Job expenses (reimbursable)',je],['Staff payments',st],['Total paid out',out,1],['Money received less paid out',r2(got-out),1],
  [`Balances on ${fmt(end)}`],['Owed by clients',rec],['Advances held from clients',adv],['Bills to pay',pay]];
 const who=[['Business',b.legal||biz],['GSTIN',b.gstin||(b.gstReg?'':'Not registered for GST')],['PAN',b.pan||''],['Period',`${fmt(f)} to ${fmt(t)}`],['Prepared on',fmt(today())]].filter(x=>x[1]);
 const notesX=['All amounts are in Indian rupees. Bills and receipts in another currency are converted at the rate saved on each one.','Sales are by bill date. Money received and paid out are by the date of payment.','Cancelled bills are listed with zero amounts so that the numbering is complete.','“Owed by clients” covers all work recorded up to that date, billed or not, and the GST on bills; “Work without a bill” lists the part not billed yet.','GST paid on purchases is not recorded separately in the app; please take it from the suppliers’ bills.'];
 sheets.unshift({name:'Summary',w:[40,20],rows:[[{t:'Statement of accounts'}],[],...who.map(([a,v])=>[{b:a},v]),[],...sum.flatMap(([a,v,x])=>v===undefined?[[],[{h:a},{h:'Amount (INR)'}]]:[x?[{b:a},{b:v}]:[a,v]]),[],[{b:'Notes'}],...notesX.map(x=>[x])]});
 return {sheets,docs,sum,who,notesX}}
function caPdf(k,logo){const b=B(),doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),tc=hexRgb(b.color);
 const y0=pdfTop(doc,b,logo,{title:'STATEMENT OF ACCOUNTS',size:18,y:48,h:60,top:22,ry:66,end:98,biz,rows:[{t:T(k.who.find(x=>x[0]==='Period')[1]),b:1,c:[60]}]});
 doc.autoTable({startY:y0,body:k.who.filter(x=>x[0]!=='Period').map(r=>r.map(T)),theme:'plain',margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:2},columnStyles:{0:{cellWidth:90,fontStyle:'bold'}}});
 const neg=v=>(v<0?'-':'')+inr(Math.abs(v));
 doc.autoTable({startY:doc.lastAutoTable.finalY+12,body:k.sum.map(([a,v,x])=>v===undefined?[{content:T(a),colSpan:2,styles:headCol(b,tc)}]:[{content:T(a),styles:{fontStyle:x?'bold':'normal'}},{content:neg(v),styles:{halign:'right',fontStyle:x?'bold':'normal'}}]),theme:'grid',rowPageBreak:'avoid',margin:{left:40,right:40,bottom:44},styles:{fontSize:9.5,cellPadding:4.5,lineColor:225,textColor:40},columnStyles:{1:{cellWidth:130}}});
 doc.autoTable({startY:doc.lastAutoTable.finalY+14,body:k.notesX.map(x=>[T(x.replace(/[“”]/g,'"').replace(/’/g,"'"))]),theme:'plain',margin:{left:40,right:40,bottom:44},styles:{fontSize:8.5,cellPadding:2,textColor:110}});
 for(let i=1,n=doc.getNumberOfPages();i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(150);doc.text(`All amounts in INR · Page ${i} of ${n}`,W/2,doc.internal.pageSize.getHeight()-22,{align:'center'})}return doc}
$('#cafrm').addEventListener('submit',async e=>{e.preventDefault();const f=$('#cafrom').value,t=$('#cato').value;if(!f||!t||f>t){toast('Check the From and To dates');return}
 const go=$('#cago'),busyT=x=>{go.textContent=x};go.disabled=true;busyT('Preparing…');
 try{const k=caBook(f,t),base=`Accounts ${f} to ${t}`;let path,miss=0,n=0;
  if($('#cadocs').checked){await libs();const files=[],names=new Set(),FD={invoices:'Bills',receipts:'Receipts','staff-payments':'Staff payments',expenses:'Expense documents'},clean=s=>String(s||'').replace(/[–—]/g,'-').replace(/[\/\\:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim(),done={};
   for(const d of k.docs){busyT(`Copying documents… ${++n} of ${k.docs.length}`);const key=d.sub+'/'+d.file;if(done[key]){d.out=done[key];continue}
    let data=null;for(const p of new Set([at(d.sub)+'/'+d.file,lp(d.sub)+'/'+d.file]))try{if(await fs.exists(p)){data=b64d(await fs.readFile(p,'base64'));break}}catch(x){}
    if(!data){miss++;continue}
    const ext=(/\.[a-z0-9]{1,5}$/i.exec(d.file)||[''])[0];let nm=d.sub==='expenses'?clean(`${d.date||''} ${d.party||''} ${d.label.replace(/\.[^.]+$/,'')}`).slice(0,100)+ext:clean(d.file),i=2,o=nm;while(names.has((FD[d.sub]+'/'+o).toLowerCase()))o=nm.slice(0,nm.length-ext.length)+` (${i++})`+ext;
    d.out=done[key]=FD[d.sub]+'/'+o;names.add(d.out.toLowerCase());files.push({name:base+'/'+d.out,data})}
   k.sheets.push({name:'Documents',w:[18,16,13,40,70],head:1,rows:[xhead(['Type','Number','Date','Party','File in this package']),...k.docs.map(d=>[d.type,d.no||'',{d:d.date},d.party||'',d.out||'Not found on this Mac or in Google Drive'])]});
   files.unshift({name:`${base}/${base}.xlsx`,data:xlsxMake(k.sheets)},{name:`${base}/Summary ${f} to ${t}.pdf`,data:new Uint8Array(caPdf(k,await logoData()).output('arraybuffer'))});
   path=await saveLocal('accounts',base+'.zip',b64e(zipMake(files)))}
  else path=await saveLocal('accounts',base+'.xlsx',b64e(xlsxMake(k.sheets)));
  $('#cadlg').close();desk.shell.showItemInFolder(path).catch(()=>{});toast(`Saved in Documents › Accounts for CA${miss?`. ${miss} document${miss===1?' was':'s were'} not found; see the Documents sheet`:''}`)}
 catch(err){toast('Could not make the accounts file: '+err.message)}go.disabled=false;busyT('Create accounts file')});

/* A preview is drawn in the window itself: no PDF file is made. Only "Print" needs one, and it is removed when the preview is closed */
let pvSave=null,pvDoc=null,pvPath='',pvN=0;
function dropPics(){$('#pvpages').querySelectorAll('img').forEach(i=>URL.revokeObjectURL(i.src));$('#pvpages').textContent=''}
/* the file is emptied before it goes to the Bin, so that it takes no space there */
async function dropFile(p){try{await fs.writeFile(p,'','base64')}catch(e){}try{const rm=fsRm();if(rm)await rm.call(fs,p)}catch(e){}}
/* previews left from before, also the ones older versions kept */
async function cleanPreviews(){try{const d=lp('preview');if(!await fs.exists(d))return;for(const e of await fs.readdir(d))if(e.isFile&&/^Preview.*\.pdf$/.test(e.name))await dropFile(d+'/'+e.name)}catch(e){}}
async function showPreview(doc,title,onSave,hint){
 const n=++pvN,box=$('#pvpages');pvSave=onSave||null;pvDoc=doc;dropPics();$('#pvt').innerHTML=strike(title);$('#pvh').textContent=hint||'';$('#pvsave').classList.toggle('hide',!onSave);
 $('#pvf').classList.add('hide');$('#pvmsg').classList.add('hide');box.classList.remove('hide');$('#pvprint').classList.toggle('hide',!desk);
 if(!$('#pvdlg').open)$('#pvdlg').showModal();
 try{for(let i=1,all=doc.getNumberOfPages();i<=all&&n===pvN;i++){const c=document.createElement('canvas');await pdfPaint(doc,c,i,800);
   const blob=await new Promise(ok=>c.toBlob(ok));c.width=c.height=0;if(n!==pvN||!$('#pvdlg').open)return;
   const img=new Image();img.alt=`Page ${i} of ${all}`;img.src=URL.createObjectURL(blob);box.append(img)}}
 catch(e){$('#pvmsg').classList.remove('hide');$('#pvmsg').textContent='Could not draw the preview: '+e.message}
}
$('#pvprint').addEventListener('click',async()=>{if(!pvDoc)return;const n=pvN;
 try{const dir=lp('preview');await fs.mkdir(dir,{recursive:true});pvPath=dir+'/Preview.pdf';await fs.writeFile(pvPath,pvDoc.output('datauristring').split(',')[1],'base64');
  if(n!==pvN||!$('#pvdlg').open)return dropFile(pvPath);await desk.shell.openPath(pvPath)}catch(e){toast('Could not open it: '+e.message)}});
$('#pvdlg').addEventListener('close',()=>{if($('#pvdlg').open)return;pvN++;pvDoc=null;dropPics();const p=pvPath;pvPath='';if(p)dropFile(p)});
$('#pvsave').addEventListener('click',()=>{const f=pvSave;$('#pvdlg').close();f?.()});
