/* ---------- signature on bills and receipts, encrypted with a password ---------- */
let pdfSig=null,pwRes=null;
const SIGF=()=>at('')+'/signature.enc';
const b64e=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)};
const b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function sigKey(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:200000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function sigLock(dataUrl,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await sigKey(pw,salt),new TextEncoder().encode(dataUrl));return JSON.stringify({v:1,salt:b64e(salt),iv:b64e(iv),data:b64e(ct)})}
async function sigOpen(pw){const j=JSON.parse(await fs.readFile(SIGF(),'utf8'));const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(j.iv)},await sigKey(pw,b64d(j.salt)),b64d(j.data));return new TextDecoder().decode(pt)}
async function hasSig(){try{return await fs.exists(SIGF())&&(await fs.stat(SIGF())).size>20}catch(e){return false}}
function askPw({title,text,label,confirm,skip,check}){return new Promise(res=>{pwRes=res;$('#pwt').textContent=title;$('#pwx').textContent=text||'';$('#pwl').textContent=label||'Password';$('#pw1').value='';$('#pw2').value='';$('#pwerr').textContent='';
 $('#pw2l').classList.toggle('hide',!confirm);$('#pwskip').classList.toggle('hide',!skip);$('#pwskip').textContent=skip||'';$('#pwdlg')._check=check||null;$('#pwdlg')._confirm=!!confirm;$('#pwdlg').showModal();setTimeout(()=>$('#pw1').focus(),30)})}
$('#pwfrm').addEventListener('submit',async e=>{e.preventDefault();const d=$('#pwdlg'),v=$('#pw1').value;
 if(d._confirm){if(v.length<4){$('#pwerr').textContent='Use at least 4 characters.';return}if(v!==$('#pw2').value){$('#pwerr').textContent='The two passwords don’t match.';return}}
 let out=v;if(d._check){$('#pwok').disabled=true;try{out=await d._check(v)}catch(err){out=undefined}$('#pwok').disabled=false;if(out===undefined){$('#pwerr').textContent='That password isn’t right.';$('#pw1').select();return}}
 const f=pwRes;pwRes=null;d.close();f?.(out)});
$('#pwskip').addEventListener('click',()=>{const f=pwRes;pwRes=null;$('#pwdlg').close();f?.(null)});
$('#pwdlg').addEventListener('close',()=>{if(pwRes&&!$('#pwdlg').open){const f=pwRes;pwRes=null;f(false)}});
const imgSize=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok({url:u,w:i.width,h:i.height});i.onerror=()=>no(new Error('not an image'));i.src=u});
/* returns the signature image, null to go on without it, or false to stop */
async function askSig(what){if(!await hasSig())return null;const r=await askPw({title:'Sign '+what,text:'Type your signature password to sign it. The signature is added only with the right password.',skip:'Without signature',check:async pw=>imgSize(await sigOpen(pw))});return r}
async function showSig(){const on=await hasSig();sigOn=on;sigUnlocked=false;$('#ssig').textContent=on?'Signature added · locked with a password':'No signature yet';$('#ssigb').textContent=on?'Change signature':'Add signature';$('#ssigx').classList.toggle('hide',!on)}
/* the file picker must open straight from the click (the Mac app ignores it after a wait), so the state is known beforehand */
let sigOn=false,sigUnlocked=false;
$('#ssigb').addEventListener('click',async()=>{if(!sigOn||sigUnlocked){sigUnlocked=false;$('#ssigf').click();return}
 const ok=await askPw({title:'Change the signature',text:'Type the current signature password first.',check:sigOpen});if(!ok)return;
 sigUnlocked=true;$('#ssigb').textContent='Choose the new signature image';toast('Now click “Choose the new signature image”')});
$('#ssigf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});const im=await imgSize(url);
  const k=Math.min(1,900/Math.max(im.w,im.h)),c=document.createElement('canvas');c.width=Math.round(im.w*k);c.height=Math.round(im.h*k);c.getContext('2d').drawImage(await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src=url}),0,0,c.width,c.height);
  const pw=await askPw({title:'Choose a signature password',text:'You’ll type this every time a bill or receipt is signed. If it’s forgotten, remove the signature and add it again.',confirm:true});if(!pw)return;
  await fs.writeFile(SIGF(),await sigLock(c.toDataURL('image/png'),pw),'utf8');showSig();toast('Signature saved, locked with your password')}catch(err){toast('Could not add the signature: '+err.message)}});
$('#ssigx').addEventListener('click',async()=>{const ok=await askPw({title:'Remove the signature',text:'Type the signature password to remove it. (Forgot it? Remove the file signature.enc from the data folder in Finder.)',check:sigOpen});if(!ok)return;
 try{const rm=fsRm();if(rm)await rm.call(fs,SIGF());else await fs.writeFile(SIGF(),'','utf8');showSig();toast('Signature removed')}catch(err){toast('Could not remove it: '+err.message)}});
function sigDraw(doc,x,y,maxW,maxH){if(!pdfSig)return;const k=Math.min(maxW/pdfSig.w,maxH/pdfSig.h);const w=pdfSig.w*k,h=pdfSig.h*k;try{doc.addImage(pdfSig.url,'PNG',x-w,y+(maxH-h)/2,w,h)}catch(e){}}
/* A bill, quotation or credit note. Its look is Settings › Bill layout as it was when the bill was made (b.l…). A tax invoice always has what the GST rules ask for, whatever is switched off there:
   its title, the addresses and GSTINs, the place of supply, the SAC code, the tax and the signature */
function invoicePdf(inv,logo,imgs){
 const b={...LDEF,...inv.from},doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),p=inv.to||{},tc=hexRgb(b.color),z={small:.9,large:1.12}[b.lSize]||1,quote=inv.kind==='quote',cn=inv.kind==='cn',rb=inv.kind==='reimb',must=inv.tax&&!quote;
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95),font=(s,n)=>{doc.setFont('helvetica',s);doc.setFontSize(n*z)},own=(k,std)=>(b[k]||'').trim()||std,word=(k,std)=>T(own(k,std)),say=t=>T(fillIn(t,{business:inv.biz,client:inv.client,number:inv.no})),has=k=>{const s=new Set(ordOn(k,b[k]));return x=>s.has(x)};
 /* every text with its right edge, to see later what is still free beside the texts */
 const page=()=>doc.getNumberOfPages(),spots=[],plain=doc.text;doc.text=function(t,x,y,o,...a){const s=doc.getFontSize();[].concat(t).forEach((q,i)=>{const w=doc.getTextWidth(String(q));spots.push({p:page(),y:y+i*s*1.15,s,r:x+(o?.align==='right'?0:o?.align==='center'?w/2:w)})});return plain.call(this,t,x,y,o,...a)};
 let y=pdfTop(doc,b,logo,{title:quote?word('lQTitle','QUOTATION'):cn?'CREDIT NOTE':rb?word('lRTitle','REIMBURSEMENT BILL'):inv.tax?'TAX INVOICE':word('lTitle','INVOICE'),size:22,y:52,h:86,ry:72,end:118,z,cut:!!inv.cancelled,biz:inv.biz,
  rows:[[quote?'Quote no':cn?'Credit note no':rb?'Bill no':own('lNoT','Invoice no'),inv.no],['Date',fmt(inv.date)],...(inv.rev>1?[['Version',String(inv.rev)]]:[]),...(inv.ref?[['Against invoice',inv.ref]]:[]),...(inv.due?[[quote?'Valid till':'Due date',fmt(inv.due)]]:[])].map(([l,v])=>({l:T(l),v:T(v)}))});
 const block=(x,title,lines)=>{font('bold',9);doc.setTextColor(...inkCol(tc));doc.text(title.toUpperCase(),x,y);let yy=y+15*z;font('normal',10);
  lines.filter(l=>l&&String(Array.isArray(l)?l[0]:l).trim()).forEach((l,i)=>{const [t,bold]=Array.isArray(l)?l:[l,i===0];doc.setFont('helvetica',bold?'bold':'normal');bold?ink():grey();doc.splitTextToSize(T(t),W/2-60).forEach(s=>{doc.text(s,x,yy);yy+=13*z})});return yy};
 const addr=o=>[...(o.address||'').split('\n'),[o.city,o.state,o.pin].filter(Boolean).join(', '),o.country],mine=has('lMine'),their=has('lTheirs'),from=b.lFirst!=='to',L=40,R=W/2+10;
 const y1=block(from?L:R,word('lFromT','From'),[[b.legal||inv.biz,true],...(must||mine('address')?addr(b):[]),mine('phone')&&b.phone&&'Phone: '+b.phone,mine('email')&&b.email&&'Email: '+b.email,mine('pan')&&b.pan&&'PAN: '+b.pan,(must||mine('gstin'))&&b.gstin&&'GSTIN: '+b.gstin]);
 const y2=block(from?R:L,word('lToT','Bill to'),[[p.billName||p.name||inv.client,true],their('contact')&&p.contact&&'Attn: '+p.contact,...(must||their('address')?addr(p):[]),their('phone')&&p.phone&&'Phone: '+p.phone,their('email')&&p.email&&'Email: '+p.email,(must||their('gstin'))&&p.gstin&&'GSTIN: '+p.gstin,their('pan')&&p.pan&&'PAN: '+p.pan,inv.tax&&p.state&&'Place of supply: '+p.state+(/^[0-9]{2}/.test(p.gstin||'')?' ('+p.gstin.slice(0,2)+')':'')]);
 y=Math.max(y1,y2)+10;
 const am=inv.mode==='amount',K=inv.cur||'INR',fm=v=>fmtIn(v,K),col=has('lCols');
 /* the columns: name, width, right: figures, what stands in a line */
 const cols=[col('no')&&{h:'#',w:22,v:(l,i)=>i+1},{h:word('lDescT','Description'),v:l=>T(l.desc)+(l.detail?'\n'+TL(l.detail):'')},inv.tax&&{h:'SAC',w:50,v:l=>l.reimb?'':b.sac||''},!am&&col('qty')&&{h:'Qty',w:52,v:l=>`${l.qty} ${l.qty==1||l.unit==='lot'?l.unit:kMany(l.unit)}`},!am&&col('rate')&&{h:'Rate',w:70,right:1,v:l=>fm(l.rate)},{h:'Amount',w:78,right:1,v:l=>fm(l.amount)}].filter(Boolean);
 doc.autoTable({startY:y,head:[cols.map(c=>c.h)],body:inv.lines.map((l,i)=>cols.map(c=>c.v(l,i))),margin:{left:40,right:40},...pdfTable(b,tc,z),
  columnStyles:Object.fromEntries(cols.map((c,i)=>[i,{...(c.w?{cellWidth:c.w*z}:{}),...(c.right?{halign:'right'}:{})}])),
  didParseCell:c=>{if(c.section==='head'&&cols[c.column.index]?.right)c.cell.styles.halign='right'}});
 y=doc.lastAutoTable.finalY+8;
 const rows=[...(rb?[]:[[inv.reimb?'Subtotal (services)':'Subtotal',fm(r2(num(inv.sub)+num(inv.disc?.amt)))],...(inv.disc?[[discWord(inv.disc),'-'+fm(inv.disc.amt)],...(inv.tax?[['Taxable value',fm(inv.sub)]]:[])]:[])]),...(inv.tax?(inv.intra?[[`CGST @ ${inv.g/2}%`,fm(inv.cgst)],[`SGST @ ${inv.g/2}%`,fm(inv.sgst)]]:[[`IGST @ ${inv.g}%`,fm(inv.igst)]]):[]),...(inv.reimb?[[rb?'Expenses at actual':'Reimbursements (no GST)',fm(inv.reimb)]]:[]),...(inv.round?[['Round off',(inv.round>0?'+':'')+fm(inv.round)]]:[]),[`Total (${K})`,fm(inv.total)],...(inv.received?[['Less: already received',fm(inv.received)],[`Balance due (${K})`,fm(inv.balance)]]:[])],tint=pdfTint(b);
 doc.autoTable({startY:y,body:rows,theme:'plain',margin:{left:W/2+20,right:40},styles:{fontSize:10*z,cellPadding:4*z},columnStyles:{1:{halign:'right'}},
  didParseCell:c=>{if(/^Total|^Balance/.test(c.row.raw[0])){c.cell.styles.fontStyle='bold';if(b.lTable==='plain'){c.cell.styles.lineWidth={top:1};c.cell.styles.lineColor=tc}else c.cell.styles.fillColor=tint}}});
 y=doc.lastAutoTable.finalY+16;
 const need=n=>{if(y+n>H-60){doc.addPage();y=50}};
 /* the QR code stands at the right. Texts beside it are narrower, so nothing runs into it */
 const due=quote?r2(inv.total*num(inv.adv)/100):inv.received?inv.balance:inv.total;let qr=null;const wide=()=>W-80-(qr&&qr.p===page()&&y<qr.y?qr.w:0);
 const code=()=>{if(K==='INR'&&!cn&&!inv.cancelled&&b.upiQr&&b.upi&&due>0.009&&window.qrcode)try{need(130);const q=qrcode(0,'M');q.addData(`upi://pay?pa=${encodeURIComponent(b.upi)}&pn=${encodeURIComponent(b.legal||inv.biz)}&am=${due.toFixed(2)}&cu=INR&tn=${encodeURIComponent(inv.no)}`);q.make();const n=q.getModuleCount(),sz=104,c=sz/n,x0=W-40-sz;doc.setFillColor(21,22,26);for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))doc.rect(x0+k*c,y+r*c,c,c,'F');
  const t=T(`Scan to pay ${quote?'advance ':''}Rs. ${inr(due)} by UPI`);doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(95);doc.text(t,W-40,y+sz+11,{align:'right'});qr={p:page(),y:y+sz+22,w:Math.max(sz,doc.getTextWidth(t))+16}}catch(e){}
  if(K!=='INR'&&!quote)sec('Export of services',[b.gstReg?`Supply meant for export of services under LUT without payment of IGST${b.lut?' (LUT ARN '+b.lut+')':''}.`:'Export of services.',num(inv.fx)&&fxOn(inv,'lFx')?`Exchange rate on ${fmt(inv.date)}: 1 ${K} = INR ${num(inv.fx)} · value INR ${inr(inv.total*num(inv.fx))}`:''])};
 /* one text, line by line: narrower beside the QR code, and on to the next page when this one is full */
 const put=(t,x=40,off=0)=>{let l=doc.splitTextToSize(t,wide()-off);while(l.length){if(y>H-52){doc.addPage();y=50}const w=wide();doc.text(l.shift(),x,y);y+=13*z;if(l.length&&wide()!==w)l=doc.splitTextToSize(l.join(' '),wide()-off)}};
 const sec=(t,lines)=>{lines=lines.filter(Boolean);if(!lines.length)return;need((18+lines.length*13)*z);font('bolditalic',10);ink();doc.text(T(t),40,y);y+=15*z;font('normal',9.5);grey();lines.forEach(l=>put(T(l)));y+=10};
 const list=ordOn('lBlocks',b.lBlocks),last=list[list.length-1]==='thanks',thanks=()=>say(own('lThanks','Thank you for choosing {business}!')),terms=(b.terms||'').split('\n');
 const part={
  words:()=>{font('bold',9.5);const t='Amount in words: ',x=Math.max(130,44+doc.getTextWidth(t)),h=11*z,cut=()=>{font('normal',9.5);return doc.splitTextToSize(T(amountWords(inv.received?inv.balance:inv.total,K)),wide()-(x-30))};let l=cut();
   if(y+(l.length-1)*h>H-34){doc.addPage();y=50;l=cut()}font('bold',9.5);ink();doc.text(t,40,y);doc.setFont('helvetica','normal');doc.text(l,x,y);y+=26*z+Math.max(0,l.length-2)*h},
  bank:()=>cn||sec(own('lBankT','Bank details'),[b.bankName&&'Name: '+b.bankName,b.accNo&&'Account number: '+b.accNo,b.bank&&'Bank: '+b.bank,b.ifsc&&'IFSC: '+b.ifsc,K!=='INR'&&b.swift&&'SWIFT / BIC: '+b.swift,K==='INR'&&b.upi&&'UPI: '+b.upi]),
  terms:()=>cn||sec(own('lTermsT','Payment terms'),quote?[num(inv.adv)?`${num(inv.adv)}% advance (${pdfMoney(r2(inv.total*num(inv.adv)/100),K)}) to confirm the booking.`:'',...terms.filter(t=>!/advance/i.test(t)||!num(inv.adv))]:terms),
  notes:()=>sec(own('lNotesT','Notes'),(inv.notes||'').split('\n')),
  docs:()=>inv.docs?.length&&sec('Supporting documents',inv.docs.map((d,i)=>`${i+1}. ${d.label?d.label+' – ':''}${d.name}${imgs?.some(m=>m.file===d.file)?' (attached)':''}`)),
  thanks:()=>{need(24);font('bolditalic',11);ink();y+=4;put(thanks());y+=10}};
 /* the QR code comes before the first part that is not the amount in words */
 let coded=false;for(const k of last?list.slice(0,-1):list){if(k!=='words'&&!coded){coded=true;code()}part[k]()}if(!coded)code();
 /* the closing words and the signature stand below the QR code, never on it */
 const sign=inv.tax||!!b.lSign||(pdfSig&&!inv.draft&&!quote);
 if(qr?.p===page()&&y<qr.y&&sign)y=qr.y;
 /* sy: where the signature starts. No room for it below the texts: then at the bottom of this page beside them, if that place is free. Only otherwise on a new page */
 let sy=y;const own1=T('For '+(b.legal||inv.biz)),own2=word('lSignT','Authorised signatory');
 if(sign&&y+50>H-36&&(!last||y+10<=H-36)){font('normal',9.5);const s=H-86,x=W-52-Math.max(130,doc.getTextWidth(own1),doc.getTextWidth(own2));if((qr?.p!==page()||s>=qr.y)&&!spots.some(t=>t.p===page()&&t.r>x&&t.y>s-8))sy=s}
 if((last||sign)&&sy===y&&y+(sign?50:10)>H-36){doc.addPage();y=sy=50}
 if(last){font('bolditalic',11);ink();const t=thanks(),w=sign?W/2-20:wide();doc.text(doc.getTextWidth(t)>w?doc.splitTextToSize(t,w):t,40,y+6)}
 if(sign){ink();font('normal',9.5);doc.text(own1,W-40,sy+6,{align:'right'});if(!inv.draft&&!quote)sigDraw(doc,W-40,sy+10,130,28);doc.text(own2,W-40,sy+46,{align:'right'})}
 /* annexures. With both, the work details are Annexure A and the expenses Annexure B */
 const ab=!!(inv.work?.length&&inv.annex?.length),annexHead=(t,l)=>{doc.addPage();font('bold',13);doc.setTextColor(...inkCol(tc));doc.text(`Annexure${ab?' '+l:''}: ${t}`,40,50);font('normal',9.5);grey();doc.text(doc.splitTextToSize(T(`To ${rb?'bill':'invoice'} ${inv.no} dated ${fmt(inv.date)}, ${p.billName||p.name||inv.client}`),W-80)[0],40,50+16*z)};
 /* the work details of a detailed bill: each job (or plan month) with its date, place and what was delivered */
 if(inv.work?.length){annexHead('Work Details','A');
  const wc=[{h:'#',w:24,v:(r,i)=>i+1},{h:'Date',w:74,v:r=>T(r.month?mLabel(r.month):fmt(r.date))},{h:'Job',w:130,v:r=>TL([r.job,r.place].filter(Boolean).join('\n'))},{h:'Details',v:r=>TL(r.details||'-')},{h:`Amount (${K})`,w:80,right:1,v:r=>fm(r.amount)}];
  doc.autoTable({startY:50+30*z,head:[wc.map(c=>c.h)],body:inv.work.map((r,i)=>wc.map(c=>c.v(r,i))),foot:[[{content:'Total',colSpan:wc.length-1},fm(r2(inv.work.reduce((a,r)=>a+num(r.amount),0)))]],showFoot:'lastPage',margin:{left:40,right:40},...pdfTable(b,tc,z),footStyles:{fillColor:tint,textColor:[21,22,26],fontStyle:'bold'},
   columnStyles:Object.fromEntries(wc.map((c,i)=>[i,{...(c.w?{cellWidth:c.w*z}:{}),...(c.right?{halign:'right'}:{})}])),
   didParseCell:c=>{if(c.section==='head'&&wc[c.column.index]?.right||c.section==='foot'&&c.column.index===wc.length-1)c.cell.styles.halign='right'}})}
 /* the annexure: every expense that is reimbursed, with the numbers of its documents when they are attached */
 if(inv.annex?.length){const gone=new Set((imgs?.miss||[]).map(d=>d.file)),has1=n=>billAtt(inv)&&inv.docs?.[n-1]&&!gone.has(inv.docs[n-1].file),nos=r=>(r.docs||[]).filter(has1).join(', '),any=inv.annex.some(nos);
  annexHead('Reimbursable Expenses','B');
  const ac=[{h:'#',w:24,v:(r,i)=>i+1},{h:'Date',w:74,v:r=>T(fmt(r.date))},{h:'Expense',v:r=>T([r.type,r.desc].filter(Boolean).join(' – '))},{h:'Job',w:120,v:r=>T(r.job)},any&&{h:'Document',w:60,v:r=>nos(r)||'-'},{h:`Amount (${K})`,w:80,right:1,v:r=>fm(r.amount)}].filter(Boolean);
  doc.autoTable({startY:50+30*z,head:[ac.map(c=>c.h)],body:inv.annex.map((r,i)=>ac.map(c=>c.v(r,i))),foot:[[{content:'Total',colSpan:ac.length-1},fm(r2(inv.annex.reduce((a,r)=>a+num(r.amount),0)))]],showFoot:'lastPage',margin:{left:40,right:40},...pdfTable(b,tc,z),footStyles:{fillColor:tint,textColor:[21,22,26],fontStyle:'bold'},
   columnStyles:Object.fromEntries(ac.map((c,i)=>[i,{...(c.w?{cellWidth:c.w*z}:{}),...(c.right?{halign:'right'}:{})}])),
   didParseCell:c=>{if(c.section==='head'&&ac[c.column.index]?.right||c.section==='foot'&&c.column.index===ac.length-1)c.cell.styles.halign='right'}})}
 for(const im of imgs||[]){doc.addPage();doc.setFont('helvetica','bold');doc.setFontSize(11);ink();const h=doc.splitTextToSize(T(`Supporting document${inv.annex?.length?' '+im.no:''}: ${im.label}`),W-80).slice(0,3),y0=64+(h.length-1)*13,s=Math.min((W-80)/im.w,(H-66-y0)/im.h);doc.text(h,40,50);doc.addImage(im.url,'JPEG',40,y0,im.w*s,im.h*s)}
 const pages=page(),foot=b.lFootOn?say(own('lFoot',`This is a computer-generated ${quote?'quotation':cn?'credit note':rb?'bill':'invoice'}.`)):'';
 for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(150);const ft=`${T(inv.no)}${foot?' · '+foot:''}${pages>1?` · Page ${i} of ${pages}`:''}`;for(let n=8;n>5&&doc.getTextWidth(ft)>W-60;)doc.setFontSize(n-=.5);doc.text(ft,W/2,H-24,{align:'center'});if(inv.cancelled){const x=W/2-doc.getTextWidth(ft)/2;doc.setDrawColor(150);doc.setLineWidth(.7);doc.line(x,H-26.7,x+doc.getTextWidth(T(inv.no)),H-26.7)}stamp(doc,inv.draft?'DRAFT':inv.cancelled?'CANCELLED':'')}
 return doc;
}
function billRecord(){
 const x=bbuild(),no=$('#bno').value.trim(),b=B();
 const inv={kind:x.kind,docs:x.docs.map(({name,file,type,label,own})=>({name,file,type,label,...(own?{own}:{})})),...(x.docs.length?{attach:$('#bdocs').checked?1:0}:{}),...(x.annex?{annex:x.annex}:bEdit?.annex?{annex:null}:{}),...(x.work?{work:x.work}:bEdit?.work?{work:null}:{}),id:uid(),no,date:$('#bdate').value||today(),due:$('#bdue').value,client:x.c,from:bizNow(),to:x.prof?{...x.prof}:{name:x.c},biz,
  ...(x.exp?{cur:x.cur,fx:num($('#bfx').value)||fxLast(x.cur)||0,export:true,...($('#bfxp').dataset.t?{fxp:$('#bfxp').checked?'1':'0'}:{})}:{}),mode:x.mode,tax:x.tax,g:x.g,intra:x.intra,lines:x.lines,...(x.disc?{disc:x.disc}:bEdit?.disc?{disc:null}:{}),sub:x.sub,reimb:x.reimb,cgst:x.cgst,sgst:x.sgst,igst:x.igst,round:x.round,total:x.total,received:x.received,balance:x.balance,
  jobIds:x.jobIds,monthKeys:x.monthKeys,period:{from:$('#bfrom').value,to:$('#bto').value},notes:$('#bnotes').value.trim(),show:$('#bshow').checked?1:0,created:Date.now(),by:me};
 if(bEdit){Object.assign(inv,{id:bEdit.id,created:bEdit.created,by:bEdit.by,...(bKeep&&!bOwn(bEdit)?{to:profOf(bEdit.client)?inv.to:bEdit.to}:{})});const v=(bEdit.rev||1)+(bEdit.sent?1:0);if(v>1)inv.rev=v}
 inv.file=billFile(inv);
 return inv;
}
/* the name of the PDF of a bill */
const billFile=i=>(i.no+(i.rev>1?' version '+i.rev:'')+' '+i.client).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
/* a changed bill. A version that the client has is kept whole in it (was), and its PDF goes to “Old versions”. Then the PDF is made again */
async function saveBillEdit(inv){const i=invoices.find(x=>x.id===bEdit.id);
 if(!i||JSON.stringify(i)!==JSON.stringify(bEdit)){toast('This bill was changed or removed meanwhile. Open Edit again.');return false}
 const stop=bLocked(i);if(stop){toast(stop);return false}
 if(B().fyNum&&!bKeep&&fyOf(inv.date)!==fyOf(i.date)&&inv.no===i.no){toast(`The new date is in another financial year than number ${i.no}. Give the bill a number of that year too.`);return false}
 if(inv.client!==i.client&&billState(i).got>0.009){toast(`Money was already received from ${i.client} for this bill, so its client can’t be changed. Change or delete that receipt first.`);return false}
 if(!inv.tax&&num(gstIx().m.get(i.id)?.got)){toast('GST was already received for this bill, so it has to stay a tax invoice.');return false}
 const{versions,...old}=i,file=i.file,v={at:Date.now(),by:me,no:i.no,date:i.date,total:i.total,rev:i.rev||1,...(i.sent?{was:old}:{})},{created,by,...patch}=inv;
 /* a bill in rupees after one in another currency: nothing of the other currency may stay. A number that the client has seen is not used for another bill */
 const inr0=i.cur&&!inv.cur?{cur:null,fx:null,fxp:null,export:false}:{};
 if(!await commit({...(i.sent&&inv.no!==i.no?{purge:{nos:[i.no]}}:{}),inv:{patch:{...inr0,...patch,id:i.id,file:'',redo:true,signed:false,sent:null,wasNo:undefined,versions:[...(versions||[]),v],edited:Date.now(),editedBy:me}}}))return false;
 if(file&&file!==inv.file)for(const d of new Set([at('invoices'),lp('invoices')]))try{if(await fs.exists(d+'/'+file)){await fs.mkdir(d+'/Old versions',{recursive:true});await fs.rename(d+'/'+file,d+'/Old versions/'+file)}}catch(e){}
 $('#bdlg').close();render();drawBills();
 if(await makePdf('inv',i.id,!!B().billOpen)){toast(`Bill ${inv.no} changed${inv.rev>1?`: this is version ${inv.rev} now`:''}`);sendNext(i.id)}else toast(`Bill ${inv.no} is changed. Use Make PDF in the bills list.`);
 return true}
/* the pages of the supporting documents as pictures: photos, and every page of a PDF. miss: files that could not be read */
let pdfLibOn=null;
const pdfLib=()=>pdfLibOn||(pdfLibOn=(async()=>{for(const id of ['lib-pdfjsw','lib-pdfjs']){const s=document.createElement('script');s.textContent=$('#'+id).textContent;document.head.append(s);s.remove()}if(!window.pdfjsLib||!window.pdfjsWorker)throw new Error('the PDF reader did not start');return window.pdfjsLib})().catch(e=>{pdfLibOn=null;throw e}));
async function docB64(file){let err;for(const d of new Set([at('expenses'),lp('expenses')]))try{return await fs.readFile(d+'/'+file,'base64')}catch(e){err=e}throw err}
const whiteCv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return [c,g]};
/* isEvalSupported off: a PDF from outside must never run code here. intent print: it also draws while the window is hidden */
async function pdfPics(b64){const task=(await pdfLib()).getDocument({data:b64d(b64),isEvalSupported:false});try{const pdf=await task.promise,l=[];
  for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n),v=p.getViewport({scale:1}),vp=p.getViewport({scale:1600/Math.max(v.width,v.height)}),[c,g]=whiteCv(vp.width,vp.height);await p.render({canvasContext:g,viewport:vp,intent:'print'}).promise;l.push({url:c.toDataURL('image/jpeg',.85),w:c.width,h:c.height})}return l}finally{task.destroy()}}
async function photoPic(d,b64){const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('not an image'));i.src=`data:${/png$/i.test(d.file)?'image/png':/jpe?g$/i.test(d.file)?'image/jpeg':d.type||'image/jpeg'};base64,${b64}`}),k=Math.min(1,1400/Math.max(im.width,im.height)),[c,g]=whiteCv(im.width*k,im.height*k);g.drawImage(im,0,0,c.width,c.height);return [{url:c.toDataURL('image/jpeg',.82),w:c.width,h:c.height}]}
/* a bill from before this choice was kept has its photos, as it always did, and no PDFs: it must stay as the client knows it */
const billAtt=i=>i.attach===undefined||!!i.attach;
async function billImages(inv,on=billAtt(inv)){const imgs=[];imgs.miss=[];if(!on)return imgs;
 for(const [k,d] of (inv.docs||[]).entries())if(inv.attach!==undefined||isImg(d))try{const b64=await docB64(d.file),l=isPdf(d)?await pdfPics(b64):await photoPic(d,b64);l.forEach((p,i)=>imgs.push({...p,file:d.file,no:k+1,label:(d.label||d.name)+(l.length>1?` (page ${i+1} of ${l.length})`:'')}))}catch(e){imgs.miss.push(d)}
 return imgs}
/* said last, so that no other message covers it */
const missSay=l=>{if(l?.miss?.length)setTimeout(()=>toast(`Not attached, because the file could not be read: ${l.miss.map(d=>d.name).join(', ')}`),700)};
$('#bprev').addEventListener('click',async()=>{const inv=billRecord();if(!inv.lines.length)return;inv.draft=true;try{await libs();const pics=await billImages(inv);missSay(pics);showPreview(invoicePdf(inv,await logoData(),pics),`Preview · ${inv.no} (draft)`,()=>$('#bfrm').requestSubmit(),'Nothing is saved yet, and the bill number is not used up until you save.')}catch(err){toast('Could not preview: '+err.message)}});
/* what opens after a bill is made: Settings › New bills */
const sendNext=id=>{if(!B().billSend)return;const i=invoices.find(x=>x.id===id),d=document.querySelector('dialog[open]:not(.page):not(#snddlg)');if(i&&!d)openSend(i)};
$('#bfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const inv=billRecord(),no=inv.no;
 if(!inv.lines.length)return;
 if(!no){toast('Enter a bill number');return}
 if(invoices.some(i=>i.no===no&&i.id!==inv.id)||bEdit&&no!==bEdit.no&&purgedNos().includes(no)&&!bEdit.versions?.some(v=>v.no===no)){toast('Bill number '+no+' is already used');return}
 if(bState.discBad){toast(bState.discBad);$('#bdisc').focus();return}
 if(inv.tax&&!bKeep&&!stCode(inv.from.gstin,inv.from.state)){toast('Add your GSTIN or state in Settings › Business details first');return}
 if(needState(bState)){toast(`Choose the state of ${inv.client} first`);$('#bstsel').focus();return}
 if(inv.cur&&!(inv.fx>0)){toast('Enter the exchange rate for '+inv.cur+' first');$('#bfx').focus();return}
 const free=()=>{$('#bgo').disabled=!bState?.lines.length;$('#bgo').textContent=bGo()};$('#bgo').disabled=true;$('#bgo').textContent=bEdit?'Saving…':'Creating…';
 try{
  if(bEdit){await saveBillEdit(inv);return free()}
  await libs();
  const sg=await askSig('bill '+no);if(sg===false)return free();pdfSig=sg;if(sg)inv.signed=true;
  let doc,pics;try{pics=await billImages(inv);doc=invoicePdf(inv,await logoData(),pics)}finally{pdfSig=null}
  const path=await saveFile('invoices',inv.file,doc.output('datauristring').split(',')[1]);
  const dq=draftQ;if(await commit({inv:{add:inv}})){missSay(pics);$('#bdlg').close();free();if($('#rcdlg').open)rcAgain();if(inv.redo){drawBills();const ok=await makePdf('inv',inv.id,B().billOpen);if(dq){dq.made++;return draftNext(dq)}if(ok)return sendNext(inv.id);toast('Bill '+inv.no+' is saved. Use Make PDF in the bills list.');return}if(dq){dq.made++;return draftNext(dq)}toast('Bill '+no+(mode==='local'?' saved on this Mac (syncs to Google Drive later)':' saved in Google Drive › invoices'));if(B().billOpen)desk.shell.openPath(path).catch(()=>{});sendNext(inv.id)}
 }catch(err){toast('Could not create the bill: '+err.message)}
 free();
});
$('#bclient').addEventListener('change',bClientSet);$('#bdisc').addEventListener('input',bcalc);$('#bdisct').addEventListener('change',bcalc);['#bfrom','#bto'].forEach(id=>$(id).addEventListener('change',()=>bpicks(true)));
$('#bdate').addEventListener('change',()=>{const on=new Set([...document.querySelectorAll('#bjobs input:checked')].map(i=>i.dataset.m||i.dataset.j));bpicks();btick(k=>on.has(k))});
$('#bdate').addEventListener('change',()=>{if(B().fyNum&&!bEdit)$('#bno').value=nextNo()});
['#bmode','#btype','#bgst','#bshow','#bwork','#bannex','#bdocs'].forEach(id=>$(id).addEventListener('change',bcalc));
$('#bfx').addEventListener('input',()=>{$('#bfx').dataset.t=$('#bfx').value?'1':'';bfxShow(bbuild())});
$('#bkind').addEventListener('change',bKindSet);
$('#bgst').addEventListener('input',bcalc);['#bno','#bdue','#bnotes'].forEach(id=>$(id).addEventListener('input',bPic));
$('#bjobs').addEventListener('change',bcalc);
$('#bpre').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b)bpreset(b.dataset.p,true)});

