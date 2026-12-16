/* ---------- client statement (kept on this Mac; recreate any time) ---------- */
function statementRows(c,allGst){
 const lc=c.toLowerCase(),rows=[],mine=receipts.filter(r=>(r.client||'').toLowerCase()===lc),al={};
 for(const r of mine)for(const a of r.allocs||[])if(a.j)al[a.j]=(al[a.j]||0)+num(a.amt);
 for(const s of shoots.filter(s=>(s.client||'').trim().toLowerCase()===lc)){const t=jobTotal(s);if(t>0)rows.push({d:s.date,t:`${s.project||workLabel(s)}${billedIn(s.id)?' · bill '+billedIn(s.id).no:''}`,dr:t,cr:0});const ex=r2(num(s.got)-(al[s.id]||0));if(ex>0.009)rows.push({d:s.paidOn||s.date,t:'Payment recorded on the job',dr:0,cr:ex})}
 const pl=planOf(c);if(pl)for(const m of monthsOf(pl)){const v=months[mkey(pl.client,m)];if(v?.paid||planOwed(pl,m))rows.push({d:planOwed(pl,m)?planOwedFrom(pl,m):m+'-01',t:'Monthly plan – '+mLabel(m),dr:feeAt(pl,m),cr:0});const got=v?.paid?num(v.got||feeAt(pl,m)):num(v?.got),viaR=mine.flatMap(r=>r.allocs||[]).filter(a=>a.k==='m'&&a.id===mkey(pl.client,m)).reduce((a,x)=>a+num(x.amt),0);if(got-viaR>0.009)rows.push({d:v?.paidOn||m+'-01',t:'Amount received, marked on '+mLabel(m),dr:0,cr:r2(got-viaR)})}
 if(allGst||B().gstReg)for(const i of invoices)if(live(i)&&i.tax&&(i.client||'').trim().toLowerCase()===lc&&Math.abs(billGst(i))>0.009)rows.push({d:i.date,t:'GST on bill '+i.no,dr:billGst(i),cr:0});
 for(const r of mine){if(r.mode==='Client credit')continue;rows.push({d:r.date,t:r.mode==='Credit note'?`Credit note ${r.ref||''}`:`Receipt ${r.no} · ${r.mode}${r.ref?' '+r.ref:''}`,dr:0,cr:num(r.amount)});if(r.tds)rows.push({d:r.date,t:`TDS deducted on ${r.no}`,dr:0,cr:num(r.tds)})}
 return rows.sort((a,b)=>(a.d||'').localeCompare(b.d||'')||b.dr-a.dr);
}
function statementPdf(c,from,to,logo){
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth(),b=B(),p=profOf(c)||{name:c},tc=hexRgb(b.color),all=statementRows(c);
 let open=0;for(const r of all)if((r.d||'')<from)open=r2(open+r.dr-r.cr);
 const K=curOf(c),fm=v=>fmtIn(v,K);let bal=open;const body=[['',T('Opening balance'),'','',fm(open)]];
 for(const r of all.filter(r=>(r.d||'')>=from&&(r.d||'')<=to)){bal=r2(bal+r.dr-r.cr);body.push([fmt(r.d),T(r.t),r.dr?fm(r.dr):'',r.cr?fm(r.cr):'',(bal<0?'-':'')+fm(Math.abs(bal))])}
 if(logo){const hh=70,w=logo.w/logo.h*hh;doc.addImage(logo.url,'PNG',34,20,w,hh)}
 doc.setFont('helvetica','bold');doc.setFontSize(20);doc.setTextColor(...tc);doc.text('STATEMENT OF ACCOUNT',W-40,50,{align:'right'});
 doc.setFontSize(10);doc.setTextColor(21,22,26);doc.text(T(p.billName||p.name||c),W-40,70,{align:'right'});doc.setFont('helvetica','normal');doc.setTextColor(95);doc.text(T(`${fmt(from)} to ${fmt(to)}`),W-40,84,{align:'right'});doc.text(T(b.legal||biz),40,108);
 doc.autoTable({startY:120,head:[['Date','Particulars',`Charged${K!=='INR'?' ('+K+')':''}`,'Received','Balance']],body,margin:{left:40,right:40},styles:{fontSize:9,cellPadding:5},headStyles:{fillColor:tc,textColor:255},columnStyles:{0:{cellWidth:72},2:{halign:'right',cellWidth:72},3:{halign:'right',cellWidth:72},4:{halign:'right',cellWidth:80}}});
 let y=doc.lastAutoTable.finalY+20;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(21,22,26);doc.text(T(bal>0.009?`Balance due: ${pdfMoney(bal,K)}`:bal<-0.009?`Advance with us (client credit): ${pdfMoney(-bal,K)}`:'Nothing due. Thank you!'),W-40,y,{align:'right'});
 /* the app counts this work with the GST of its bill; a statement has only what is charged so far */
 const un=r2(clientMoney(c).it.filter(x=>x.ub&&!x.est&&(x.date||'')<=to).reduce((a,x)=>a+x.amt,0));if(un>0.009&&bal>0.009){doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(95);doc.text(T(`Includes ${pdfMoney(un,K)} of work not billed yet${b.gstReg&&K==='INR'?', before GST':''}`),W-40,y+16,{align:'right'});y+=14}
 if(bal>0.009&&b.upi&&K==='INR'){doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(95);doc.text(T(`Pay by UPI: ${b.upi}`),W-40,y+16,{align:'right'})}
 doc.setFontSize(8);doc.setTextColor(150);doc.text('This is a computer-generated statement.',W/2,doc.internal.pageSize.getHeight()-24,{align:'center'});
 return {doc,bal};
}
async function openStatement(c){
 const a=await askScope({client:c,title:'Statement for '+c,text:'Every charge and payment with a running balance. Statements are kept on this Mac; you can recreate one any time.',opts:[['fy','This financial year'],['all','All time'],['from','From a date']],def:today()});if(!a)return;
 const y=fyOf(today()),from=a.mode==='all'?'2000-01-01':a.mode==='fy'?'20'+y.slice(0,2)+'-04-01':(a.from||today()),to=today();
 await libs();const {doc}=statementPdf(c,from,to,await logoData());
 showPreview(doc,'Statement · '+c,async()=>{try{const path=await saveLocal('statements',('Statement '+c+' '+to).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf',doc.output('datauristring').split(',')[1]);toast('Statement saved on this Mac');desk.shell.openPath(path).catch(()=>{})}catch(err){toast('Could not save: '+err.message)}},'Not saved yet.');
}
async function saveLocal(sub,name,b64){const dir=lp(sub);await fs.mkdir(dir,{recursive:true});await fs.writeFile(dir+'/'+name,b64,'base64');return dir+'/'+name}
async function docPath(sub,name){for(const d of [lp(sub),driveDir&&driveDir+'/'+sub])if(d&&await fs.exists(d+'/'+name).catch(()=>false))return d+'/'+name;return null}

