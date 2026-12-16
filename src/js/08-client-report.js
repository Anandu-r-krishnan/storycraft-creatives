/* ---------- client report (PDF) ---------- */
function preset(p){
 const n=new Date();let a,b;
 if(p==='this'){a=new Date(n.getFullYear(),n.getMonth(),1);b=new Date(n.getFullYear(),n.getMonth()+1,0)}
 if(p==='last'){a=new Date(n.getFullYear(),n.getMonth()-1,1);b=new Date(n.getFullYear(),n.getMonth(),0)}
 if(p==='year'){a=new Date(n.getFullYear(),0,1);b=new Date(n.getFullYear(),11,31)}
 if(p==='all'){const ds=shoots.map(s=>s.date).filter(Boolean).sort();a=pd(ds[0]||today());b=pd(ds.pop()||today())}
 $('#rfrom').value=iso(a);$('#rto').value=iso(b);rinfo();
}
const inRange=()=>{const c=$('#rclient').value.toLowerCase(),f=$('#rfrom').value,t=$('#rto').value;return shoots.filter(s=>(s.client||'').trim().toLowerCase()===c&&s.date>=f&&s.date<=t).sort((a,b)=>a.date.localeCompare(b.date))};
function rinfo(){raiseSlot('#rrb',$('#rclient').value);const l=inRange(),n=l.flatMap(s=>s.reels||[]).length;$('#rinfo').textContent=`${l.length} job${l.length===1?'':'s'} and ${n} ${itemWord(l.flatMap(s=>s.reels||[]))} in this period.`;$('#rgo').disabled=!l.length}
$('#rep').addEventListener('click',()=>{
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 const cs=clients();if(!cs.length){toast('Add a job first.');return}
 $('#rclient').innerHTML=cs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
 const w=$('#who').value;preset('this');$('#rrev').checked=!!B().revInReport;$('#rdlg').showModal();
});
$('#presets').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b)preset(b.dataset.p)});
['#rclient','#rfrom','#rto'].forEach(id=>$(id).addEventListener('change',rinfo));
function script(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('could not load '+src.split('/').pop()));document.head.appendChild(s)})}
async function libs(){
 if(!window.jspdf)await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
 if(!window.jspdf.jsPDF.API.autoTable)await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
}
const T=v=>String(v??'').replace(/₹/g,'Rs. ').replace(/[–—]/g,'-').replace(/[^\x20-\xFF]/g,'');
/* the same for a text of several lines: T alone takes the line ends out */
const TL=v=>String(v??'').split('\n').map(T).join('\n');
function buildPdf(client,from,to,list,withPay,withRev){
 const b=B(),doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),rc=hexRgb(b.repColor);
 const reels=list.flatMap(s=>s.reels||[]),done=reels.filter(r=>r.delivered).length;
 doc.setFillColor(...rc);doc.rect(0,0,W,64,'F');
 lumOf(rc)>.5?doc.setTextColor(21,22,26):doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text(T(biz),40,40);
 doc.setTextColor(21,22,26);doc.setFontSize(16);doc.text('Work summary for '+T(client),40,100);
 doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(90);
 doc.text(`Period: ${T(fmt(from))} to ${T(fmt(to))}     Prepared on ${T(fmt(today()))}`,40,118);
 const pf=profOf(client),cl=pf?[pf.billName&&pf.billName!==client&&pf.billName,[pf.city,pf.state].filter(Boolean).join(', '),[pf.gstin&&'GSTIN '+pf.gstin,pf.pan&&'PAN '+pf.pan].filter(Boolean).join('   ')].filter(Boolean):[];
 cl.forEach((l,i)=>doc.text(T(l),40,133+i*13));const dy=cl.length*13;
 const box=[['Jobs',list.length],[oneKind(reels)==='reel'?'Reels':'Items',reels.length],['Delivered',done],['Pending',reels.length-done]];
 box.forEach(([l,v],i)=>{const x=40+i*((W-80)/4);doc.setDrawColor(227,228,232);doc.roundedRect(x,134+dy,(W-80)/4-8,52,6,6);doc.setTextColor(21,22,26);doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text(String(v),x+10,158+dy);doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(90);doc.text(l,x+10,176+dy)});
 const head={fillColor:[21,22,26],textColor:255,fontStyle:'bold'},st={fontSize:9.5,cellPadding:5};
 doc.autoTable({startY:206+dy,head:[['Date','Project','Work','Location','Items','Delivered','Pending']],
  body:list.map(s=>{const r=s.reels||[],d=r.filter(x=>x.delivered).length;return [fmt(s.date),s.project||'-',isEdit(s)?'Editing (your footage)':workLabel(s),s.location||'-',r.length,d,r.length-d].map(T)}),
  headStyles:head,styles:st,margin:{left:40,right:40}});
 doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(21,22,26);
 let y=doc.lastAutoTable.finalY+26;doc.text('Deliveries',40,y);
 doc.autoTable({startY:y+8,head:[['Job date','Project','Item','Status','Delivered on']],
  body:list.flatMap(s=>itemRuns(s.reels||[],r=>r.name,r=>(r.delivered||'')+'|'+(r.stage||'')).map(({x:r,label})=>[fmt(s.date),s.project||'-',label,({delivered:'Delivered',completed:'Completed',editing:'In editing'})[iStage(r)]||'To be edited',r.delivered?fmt(r.delivered):'-'].map(T))),
  headStyles:head,styles:st,margin:{left:40,right:40},
  didParseCell:c=>{if(c.section==='body'&&c.column.index===3)c.cell.styles.textColor=c.cell.raw==='Delivered'?[29,122,70]:c.cell.raw==='Completed'?[38,110,122]:[224,50,43]}});
 const jn=list.filter(s=>s.notesInReport&&(s.notes||'').trim());
 if(jn.length){y=doc.lastAutoTable.finalY+26;if(y>doc.internal.pageSize.getHeight()-120){doc.addPage();y=50}
  doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(21,22,26);doc.text('Notes',40,y);
  doc.autoTable({startY:y+8,head:[['Job date','Project','Notes']],body:jn.map(s=>[fmt(s.date),s.project||workLabel(s),s.notes].map(T)),headStyles:head,styles:st,margin:{left:40,right:40},columnStyles:{0:{cellWidth:80},1:{cellWidth:110}}})}
 const rv=list.flatMap(s=>(s.reels||[]).map(r=>({s,r,c:revCount(r)}))).filter(x=>x.c.n);
 if(withRev&&revOnFor(client)&&rv.length){
  const tot=rv.reduce((a,x)=>a+x.c.n,0),ch=rv.reduce((a,x)=>a+x.c.charge,0),pend=rv.reduce((a,x)=>a+x.c.pend,0),free=num(B().revFree);
  y=doc.lastAutoTable.finalY+26;if(y>doc.internal.pageSize.getHeight()-120){doc.addPage();y=50}
  doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(21,22,26);doc.text('Revisions',40,y);
  doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(90);doc.text(T(`${tot} revision${tot===1?'':'s'} on ${rv.length} ${itemWord(rv.map(x=>x.r))}${pend?` · ${pend} in progress`:''} · ${free} free per reel${ch?` · ${ch} beyond the free limit`:''}`),40,y+14);
  doc.autoTable({startY:y+22,head:[['Item','Job','Revisions','Requested on','Latest feedback','Last delivered']],
   body:rv.map(({s,r,c})=>{const l=r.revs[r.revs.length-1],dn=r.revs.filter(v=>v.done).map(v=>v.done).sort().pop();return [r.name,(s.project||fmt(s.date)),`${c.n}${c.charge?` (${c.charge} extra)`:''}${c.pend?' · 1 in progress':''}`,r.revs.map(v=>fmt(v.req)).join(', '),l?.note||'-',dn?fmt(dn):'-'].map(T)}),
   headStyles:head,styles:st,margin:{left:40,right:40},columnStyles:{4:{cellWidth:150}}});
 }
 if(withPay){
  y=doc.lastAutoTable.finalY+26;if(y>doc.internal.pageSize.getHeight()-120){doc.addPage();y=50}doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('Payments',40,y);
  const jobs=list.filter(s=>jobTotal(s)>0),pl=planOf(client),fm=from.slice(0,7),tm=to.slice(0,7);
  const mrows=pl?monthsOf(pl).filter(m=>m>=fm&&m<=tm).map(m=>{const v=months[mkey(pl.client,m)];return {m,v}}):[];
  const rec=s=>num(s.got)||(payOf(s)==='Paid'?num(s.amount):0);
  const tA=jobs.reduce((a,s)=>a+jobTotal(s),0)+mrows.reduce((a,r)=>a+feeDue(pl,r.m),0),tG=jobs.reduce((a,s)=>a+rec(s),0)+mrows.reduce((a,r)=>a+(r.v?.paid?num(r.v.got||pl.fee):0),0);
  doc.autoTable({startY:y+8,head:[['Date','Item','Billing','Amount','Received','Status','Paid on']],
   body:[...mrows.map(r=>[mLabel(r.m),'Monthly plan','Monthly',feeDue(pl,r.m),r.v?.paid?(r.v.got||feeDue(pl,r.m)):'-',r.v?.paid?'Paid':'Unpaid',r.v?.paidOn?fmt(r.v.paidOn):'-']),
    ...jobs.map(s=>[fmt(s.date),s.project||workLabel(s),bill(s)==='reel'?`Per ${itemWord(s.reels,1)} (${s.rate} x ${(s.reels||[]).length})`:bill(s)==='day'?`Per day (${s.rate} x ${s.days||1})`:isMonthly(s)?'Expenses only':'Fixed',(expTotal(s)||jobDisc(s)?inr(jobTotal(s))+(expTotal(s)?' incl. expenses':'')+(jobDisc(s)?' after discount':''):s.amount)||'-',s.got||(payOf(s)==='Paid'?s.amount:'')||'-',payOf(s),s.paidOn?fmt(s.paidOn):'-'])].map(r=>r.map(T)),
   foot:[['Total','','',String(tA),String(tG),'Balance: '+String(Math.max(0,tA-tG)),'']],
   headStyles:head,footStyles:{fillColor:[246,246,248],textColor:[21,22,26],fontStyle:'bold'},styles:st,margin:{left:40,right:40}});
 }
 const pages=doc.getNumberOfPages();
 for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(140);doc.text(`${T(biz)} · ${T(client)} · page ${i} of ${pages}`,40,doc.internal.pageSize.getHeight()-24)}
 return doc;
}
$('#rprev').addEventListener('click',async()=>{const list=inRange();if(!list.length){toast('No jobs in this period');return}try{await libs();showPreview(buildPdf($('#rclient').value,$('#rfrom').value,$('#rto').value,list,$('#rpay').checked,$('#rrev').checked),'Client report preview',()=>$('#rfrm').requestSubmit(),'Nothing is saved until you choose Save PDF.')}catch(err){toast('Could not preview: '+err.message)}});
$('#rfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const list=inRange();if(!list.length)return;
 const client=$('#rclient').value,from=$('#rfrom').value,to=$('#rto').value;
 $('#rgo').disabled=true;$('#rgo').textContent='Creating…';
 try{
  await libs();
  const doc=buildPdf(client,from,to,list,$('#rpay').checked,$('#rrev').checked);
  const name=(client+' '+from+' to '+to).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
  const path=await saveLocal('reports',name,doc.output('datauristring').split(',')[1]);
  $('#rdlg').close();toast('Report saved on this Mac. Use Preview to see it again any time.');
  desk.shell.openPath(path).catch(()=>desk.shell.showItemInFolder(path).catch(()=>{}));
 }catch(err){toast('Could not create the PDF: '+err.message)}
 $('#rgo').disabled=false;$('#rgo').textContent='Create PDF';
});

