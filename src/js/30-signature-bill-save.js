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
function invoicePdf(inv,logo,imgs){
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),b=inv.from,p=inv.to||{},tc=hexRgb(b.color);
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95);
 let y=40;
 if(logo){const h=86,w=logo.w/logo.h*h;doc.addImage(logo.url,'PNG',34,20,w,h);}
 doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(...tc);doc.text(inv.kind==='quote'?'QUOTATION':inv.kind==='cn'?'CREDIT NOTE':inv.kind==='reimb'?'REIMBURSEMENT BILL':inv.tax?'TAX INVOICE':'INVOICE',W-40,52,{align:'right'});
 doc.setFontSize(10);ink();
 [[inv.kind==='quote'?'Quote no':inv.kind==='cn'?'Credit note no':inv.kind==='reimb'?'Bill no':'Invoice no',inv.no],['Date',fmt(inv.date)],...(inv.ref?[['Against invoice',inv.ref]]:[]),...(inv.due?[[inv.kind==='quote'?'Valid till':'Due date',fmt(inv.due)]]:[])].forEach(([l,v],i)=>{doc.setFont('helvetica','normal');grey();doc.text(T(l)+':',W-140,72+i*14,{align:'right'});doc.setFont('helvetica','bold');ink();doc.text(T(v),W-40,72+i*14,{align:'right'});
  if(!i&&inv.cancelled){doc.setDrawColor(21,22,26);doc.setLineWidth(1);doc.line(W-41-doc.getTextWidth(T(v)),68.7,W-39,68.7)}});
 y=118;
 const block=(x,title,lines)=>{doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...tc);doc.text(title.toUpperCase(),x,y);let yy=y+15;doc.setFontSize(10);
  lines.filter(l=>l&&String(l[1]??l).trim()).forEach((l,i)=>{const [t,bold]=Array.isArray(l)?l:[l,i===0];doc.setFont('helvetica',bold?'bold':'normal');bold?ink():grey();doc.splitTextToSize(T(t),W/2-60).forEach(s=>{doc.text(s,x,yy);yy+=13})});return yy};
 const addr=o=>[...(o.address||'').split('\n'),[o.city,o.state,o.pin].filter(Boolean).join(', '),o.country];
 const y1=block(40,'From',[[b.legal||inv.biz,true],...addr(b),b.phone&&'Phone: '+b.phone,b.email&&'Email: '+b.email,b.pan&&'PAN: '+b.pan,b.gstin&&'GSTIN: '+b.gstin]);
 const y2=block(W/2+10,'Bill to',[[p.billName||p.name||inv.client,true],p.contact&&'Attn: '+p.contact,...addr(p),p.phone&&'Phone: '+p.phone,p.email&&'Email: '+p.email,p.gstin&&'GSTIN: '+p.gstin,p.pan&&'PAN: '+p.pan,inv.tax&&p.state&&'Place of supply: '+p.state+(/^[0-9]{2}/.test(p.gstin||'')?' ('+p.gstin.slice(0,2)+')':'')]);
 y=Math.max(y1,y2)+10;
 const am=inv.mode==='amount',head=am?(inv.tax?[['#','Description','SAC','Amount']]:[['#','Description','Amount']]):inv.tax?[['#','Description','SAC','Qty','Rate','Amount']]:[['#','Description','Qty','Rate','Amount']];
 const K=inv.cur||'INR',fm=v=>fmtIn(v,K);
 const body=inv.lines.map((l,i)=>{const d=T(l.desc)+(l.detail?'\n'+TL(l.detail):'');const q=`${l.qty} ${l.qty==1||l.unit==='lot'?l.unit:kMany(l.unit)}`;return am?(inv.tax?[i+1,d,l.reimb?'':b.sac||'',fm(l.amount)]:[i+1,d,fm(l.amount)]):inv.tax?[i+1,d,l.reimb?'':b.sac||'',q,fm(l.rate),fm(l.amount)]:[i+1,d,q,fm(l.rate),fm(l.amount)]});
 const amtCol=am?(inv.tax?3:2):inv.tax?5:4;
 doc.autoTable({startY:y,head,body,margin:{left:40,right:40},styles:{fontSize:9,cellPadding:6,valign:'top',lineColor:[220,220,224],lineWidth:.5},headStyles:{fillColor:tc,textColor:255,fontStyle:'bold'},
  columnStyles:{0:{cellWidth:22},[amtCol]:{halign:'right',cellWidth:78},...(am?{}:{[amtCol-1]:{halign:'right',cellWidth:70},[amtCol-2]:{cellWidth:52}}),...(inv.tax?{2:{cellWidth:50}}:{})},
  didParseCell:c=>{if(c.section==='head'&&c.column.index>=(am?amtCol:amtCol-1))c.cell.styles.halign='right'}});
 y=doc.lastAutoTable.finalY+8;
 const rows=[...(inv.kind==='reimb'?[]:[[inv.reimb?'Subtotal (services)':'Subtotal',fm(inv.sub)]]),...(inv.tax?(inv.intra?[[`CGST @ ${inv.g/2}%`,fm(inv.cgst)],[`SGST @ ${inv.g/2}%`,fm(inv.sgst)]]:[[`IGST @ ${inv.g}%`,fm(inv.igst)]]):[]),...(inv.reimb?[[inv.kind==='reimb'?'Expenses at actual':'Reimbursements (no GST)',fm(inv.reimb)]]:[]),...(inv.round?[['Round off',(inv.round>0?'+':'')+fm(inv.round)]]:[]),[`Total (${K})`,fm(inv.total)],...(inv.received?[['Less: already received',fm(inv.received)],[`Balance due (${K})`,fm(inv.balance)]]:[])];
 doc.autoTable({startY:y,body:rows,theme:'plain',margin:{left:W/2+20,right:40},styles:{fontSize:10,cellPadding:4},columnStyles:{1:{halign:'right'}},
  didParseCell:c=>{if(/^Total|^Balance/.test(c.row.raw[0])){c.cell.styles.fontStyle='bold';c.cell.styles.fillColor=[240,248,249]}}});
 y=doc.lastAutoTable.finalY+16;
 const need=n=>{if(y+n>H-60){doc.addPage();y=50}};
 doc.setFont('helvetica','bold');doc.setFontSize(9.5);ink();doc.text('Amount in words: ',40,y);doc.setFont('helvetica','normal');
 doc.text(doc.splitTextToSize(T(amountWords(inv.received?inv.balance:inv.total,K)),W-180),130,y);y+=26;
 const sec=(t,lines)=>{lines=lines.filter(Boolean);if(!lines.length)return;need(18+lines.length*13);doc.setFont('helvetica','bolditalic');doc.setFontSize(10);ink();doc.text(t,40,y);y+=15;doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();lines.forEach(l=>doc.splitTextToSize(T(l),W-80).forEach(s=>{doc.text(s,40,y);y+=13}));y+=10};
 const due=inv.kind==='quote'?r2(inv.total*num(inv.adv)/100):inv.received?inv.balance:inv.total;let qrEnd=null;
 if(K==='INR'&&inv.kind!=='cn'&&!inv.cancelled&&b.upiQr&&b.upi&&due>0.009&&window.qrcode){try{need(130);const q=qrcode(0,'M');q.addData(`upi://pay?pa=${encodeURIComponent(b.upi)}&pn=${encodeURIComponent(b.legal||inv.biz)}&am=${due.toFixed(2)}&cu=INR&tn=${encodeURIComponent(inv.no)}`);q.make();const n=q.getModuleCount(),sz=104,c=sz/n,x0=W-40-sz;doc.setFillColor(21,22,26);for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))doc.rect(x0+k*c,y+r*c,c,c,'F');doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(95);doc.text(T(`Scan to pay ${inv.kind==='quote'?'advance ':''}Rs. ${inr(due)} by UPI`),W-40,y+sz+11,{align:'right'});qrEnd={p:doc.getNumberOfPages(),y:y+sz+22}}catch(e){}}
 if(K!=='INR'&&inv.kind!=='quote')sec('Export of services',[b.gstReg?`Supply meant for export of services under LUT without payment of IGST${b.lut?' (LUT ARN '+b.lut+')':''}.`:'Export of services.',num(inv.fx)?`Exchange rate on ${fmt(inv.date)}: 1 ${K} = INR ${num(inv.fx)} · value INR ${inr(inv.total*num(inv.fx))}`:'']);
 if(inv.kind!=='cn')sec('Bank details',[b.bankName&&'Name: '+b.bankName,b.accNo&&'Account number: '+b.accNo,b.bank&&'Bank: '+b.bank,b.ifsc&&'IFSC: '+b.ifsc,K!=='INR'&&b.swift&&'SWIFT / BIC: '+b.swift,K==='INR'&&b.upi&&'UPI: '+b.upi]);
 if(inv.kind!=='cn')sec('Payment terms',inv.kind==='quote'?[num(inv.adv)?`${num(inv.adv)}% advance (${pdfMoney(r2(inv.total*num(inv.adv)/100),K)}) to confirm the booking.`:'',...(b.terms||'').split('\n').filter(t=>!/advance/i.test(t)||!num(inv.adv))]:(b.terms||'').split('\n'));
 sec('Notes',(inv.notes||'').split('\n'));
 if(inv.docs?.length)sec('Supporting documents',inv.docs.map((d,i)=>`${i+1}. ${d.label} – ${d.name}${isImg(d)&&imgs?.length?' (attached)':''}`));
 /* the closing words and the signature stand below the QR code, never on it */
 if(qrEnd?.p===doc.getNumberOfPages()&&y<qrEnd.y&&(inv.tax||pdfSig))y=qrEnd.y;
 need(60);
 doc.setFont('helvetica','bolditalic');doc.setFontSize(11);ink();doc.text(T(`Thank you for choosing ${inv.biz}!`),40,y+6);
 if(inv.tax||(pdfSig&&!inv.draft&&inv.kind!=='quote')){doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.text(T('For '+(b.legal||inv.biz)),W-40,y+6,{align:'right'});if(!inv.draft&&inv.kind!=='quote')sigDraw(doc,W-40,y+10,130,28);doc.text('Authorised signatory',W-40,y+46,{align:'right'})}
 for(const im of imgs||[]){doc.addPage();doc.setFont('helvetica','bold');doc.setFontSize(11);ink();doc.text(T('Supporting document: '+im.label),40,50);const s=Math.min((W-80)/im.w,(H-130)/im.h);doc.addImage(im.url,'JPEG',40,64,im.w*s,im.h*s)}
 const pages=doc.getNumberOfPages();
 for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(150);const ft=`${T(inv.no)} · This is a computer-generated ${inv.kind==='quote'?'quotation':inv.kind==='cn'?'credit note':inv.kind==='reimb'?'bill':'invoice'}.${pages>1?` · Page ${i} of ${pages}`:''}`;doc.text(ft,W/2,H-24,{align:'center'});if(inv.cancelled){const x=W/2-doc.getTextWidth(ft)/2;doc.setDrawColor(150);doc.setLineWidth(.7);doc.line(x,H-26.7,x+doc.getTextWidth(T(inv.no)),H-26.7)}stamp(doc,inv.draft?'DRAFT':inv.cancelled?'CANCELLED':'')}
 return doc;
}
function billRecord(){
 const x=bbuild(),no=$('#bno').value.trim(),b=B();
 const inv={kind:x.kind,docs:x.docs.map(({name,file,type,label})=>({name,file,type,label})),id:uid(),no,date:$('#bdate').value||today(),due:$('#bdue').value,client:x.c,from:{...b},to:x.prof?{...x.prof}:{name:x.c},biz,
  ...(x.exp?{cur:x.cur,fx:num($('#bfx').value)||fxLast(x.cur)||0,export:true}:{}),mode:x.mode,tax:x.tax,g:x.g,intra:x.intra,lines:x.lines,sub:x.sub,reimb:x.reimb,cgst:x.cgst,sgst:x.sgst,igst:x.igst,round:x.round,total:x.total,received:x.received,balance:x.balance,
  jobIds:x.jobIds,monthKeys:x.monthKeys,period:{from:$('#bfrom').value,to:$('#bto').value},notes:$('#bnotes').value.trim(),created:Date.now(),by:me};
 inv.file=(no+' '+x.c).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
 return inv;
}
async function billImages(inv,on){const imgs=[];if(!on)return imgs;for(const d of (inv.docs||[]).filter(isImg)){try{const b64=await fs.readFile(at('expenses')+'/'+d.file,'base64');const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=`data:${/png$/i.test(d.file)?'image/png':'image/jpeg'};base64,${b64}`});const k=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);imgs.push({url:c.toDataURL('image/jpeg',.82),w:c.width,h:c.height,label:d.label})}catch(e){}}return imgs}
$('#bprev').addEventListener('click',async()=>{const inv=billRecord();if(!inv.lines.length)return;inv.draft=true;try{await libs();showPreview(invoicePdf(inv,await logoData(),await billImages(inv,$('#bdocs').checked&&!$('#bdocsl').classList.contains('hide'))),`Preview · ${inv.no} (draft)`,()=>$('#bfrm').requestSubmit(),'Nothing is saved yet, and the bill number is not used up until you save.')}catch(err){toast('Could not preview: '+err.message)}});
const sendNext=id=>{const i=invoices.find(x=>x.id===id),d=document.querySelector('dialog[open]:not(.page):not(#snddlg)');if(i&&!d)openSend(i)};
$('#bfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const inv=billRecord(),no=inv.no;
 if(!inv.lines.length)return;
 if(!no){toast('Enter a bill number');return}
 if(invoices.some(i=>i.no===no)){toast('Bill number '+no+' is already used');return}
 if(inv.tax&&!stCode(inv.from.gstin,inv.from.state)){toast('Add your GSTIN or state in Settings › Business details first');return}
 if(needState(bState)){toast(`Choose the state of ${inv.client} first`);$('#bstsel').focus();return}
 if(inv.cur&&!(inv.fx>0)){toast('Enter the exchange rate for '+inv.cur+' first');$('#bfx').focus();return}
 const free=()=>{$('#bgo').disabled=!bState?.lines.length;$('#bgo').textContent='Create bill (PDF)'};$('#bgo').disabled=true;$('#bgo').textContent='Creating…';
 try{
  await libs();
  const sg=await askSig('bill '+no);if(sg===false)return free();pdfSig=sg;if(sg)inv.signed=true;
  let doc;try{doc=invoicePdf(inv,await logoData(),await billImages(inv,$('#bdocs').checked&&!$('#bdocsl').classList.contains('hide')))}finally{pdfSig=null}
  const path=await saveFile('invoices',inv.file,doc.output('datauristring').split(',')[1]);
  const dq=draftQ;if(await commit({inv:{add:inv}})){$('#bdlg').close();free();if($('#rcdlg').open)rcAgain();if(inv.redo){drawBills();const ok=await makePdf('inv',inv.id);if(dq){dq.made++;return draftNext(dq)}if(ok)return sendNext(inv.id);toast('Bill '+inv.no+' is saved. Use Make PDF in the bills list.');return}if(dq){dq.made++;return draftNext(dq)}toast('Bill '+no+(mode==='local'?' saved on this Mac (syncs to Google Drive later)':' saved in Google Drive › invoices'));desk.shell.openPath(path).catch(()=>{});sendNext(inv.id)}
 }catch(err){toast('Could not create the bill: '+err.message)}
 free();
});
$('#bclient').addEventListener('change',()=>bfill());['#bfrom','#bto'].forEach(id=>$(id).addEventListener('change',()=>bpicks(true)));
$('#bdate').addEventListener('change',()=>{const on=new Set([...document.querySelectorAll('#bjobs input:checked')].map(i=>i.dataset.m||i.dataset.j));bpicks();btick(k=>on.has(k))});
$('#bdate').addEventListener('change',()=>{if(B().fyNum)$('#bno').value=nextNo()});
['#bmode','#btype','#bgst','#bshow'].forEach(id=>$(id).addEventListener('change',bcalc));
$('#bfx').addEventListener('input',()=>{$('#bfx').dataset.t=$('#bfx').value?'1':'';bfxShow(bbuild())});
$('#bkind').addEventListener('change',()=>{$('#bno').value=nextNo();bpicks()});
$('#bgst').addEventListener('input',bcalc);
$('#bjobs').addEventListener('change',bcalc);
$('#bpre').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b)bpreset(b.dataset.p,true)});

