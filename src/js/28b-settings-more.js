/* ---------- Settings: lists with ticks and arrows, finding a setting, examples, the picture of a bill ---------- */
const setBox=k=>$('#s_'+k);
function drawOrd(id){const e=$(`#sfrm [data-ord="${id}"]`),l=ordRead(id,setBox(id).value),fix=ORD[id].fix;
 e.innerHTML=l.map((x,i)=>`<div class="ordr" data-k="${x.k}"><label class="chk"><input type="checkbox"${x.on?' checked':''}${x.lock?' disabled':''}> ${esc(x.n)}</label>${fix?'':`<span><button type="button" class="sm" data-mv="-1" aria-label="${esc(x.n)}: move up"${i?'':' disabled'}>▲</button><button type="button" class="sm" data-mv="1" aria-label="${esc(x.n)}: move down"${i<l.length-1?'':' disabled'}>▼</button></span>`}</div>`).join('')}
const drawOrds=()=>Object.keys(ORD).forEach(drawOrd);
/* the standard is kept as empty, so that a later version can add a line to it */
function saveOrd(e){const id=e.dataset.ord,t=[...e.children].map(r=>(r.querySelector('input').checked?'':'-')+r.dataset.k).join(',');setBox(id).value=t===ordStd(id)?'':t}
$('#sfrm').addEventListener('change',e=>{const o=e.target.closest('[data-ord]');if(o)saveOrd(o);setChanged()});
$('#sfrm').addEventListener('input',()=>setChanged());
$('#sfrm').addEventListener('click',e=>{
 const m=e.target.closest('[data-mv]');
 if(m){const r=m.closest('.ordr'),o=r.parentElement,d=m.dataset.mv,k=r.dataset.k;d<0?r.previousElementSibling?.before(r):r.nextElementSibling?.after(r);saveOrd(o);drawOrd(o.dataset.ord);
  const n=o.querySelector(`[data-k="${k}"]`);(n.querySelector(`[data-mv="${d}"]:not(:disabled)`)||n.querySelector('[data-mv]:not(:disabled)'))?.focus();setChanged();return}
 const p=e.target.closest('[data-ph]');
 if(p){const t=p.closest('[data-msg]').querySelector('textarea,input');t.setRangeText(p.dataset.ph,t.selectionStart,t.selectionEnd,'end');t.focus();setChanged();return}
 const l=e.target.closest('[data-look]');
 if(l){const v=LOOKS[l.dataset.look];for(const k of LOOKK)setBox(k).value=v[k]||BDEF[k];setChanged();return}
 const s=e.target.closest('[data-std]');
 if(s){const f=s.closest('[data-sp]'),look=f.dataset.sp==='look';for(const i of f.querySelectorAll('[id^="s_"]')){const k=i.id.slice(2);if(i.type==='checkbox')i.checked=!!BDEF[k];else i.value=LONGT.includes(k)?TXT[k]:BDEF[k]}
  if(look){setTheme('dark');setLook('accent','');setLook('bg','');setLook('ink','');setLook('size','')}drawOrds();setChanged();toast('Back to the standard. Save the settings to keep it.')}});
/* the texts of messages are shown in full in their box, also while they are the standard ones */
const LONGT=Object.keys(TXT);
/* the settings as they stand in the form, saved or not */
const setNow=()=>{const b={...B()};for(const k of BF){const e=setBox(k);if(e&&!(e.tagName==='SELECT'&&e.selectedIndex<0))b[k]=e.type==='checkbox'?(e.checked?'1':''):e.value.trim()}return b};
/* what follows a change in the form: examples and the picture */
function setChanged(){if(setSec==='layout'){drawLooks();picSoon()}if(setSec==='bills'||setSec==='tax')noEx();if(setSec==='msgs')msgEx()}

/* ---------- find a setting: in the names of the settings, then in their choices and explanations ---------- */
function findSets(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean),hit=t=>w.every(x=>t.toLowerCase().includes(x)),A=[],C=[];
 const own=e=>[...e.childNodes].filter(n=>n.nodeType===3||n.nodeType===1&&/^(SPAN|B)$/.test(n.tagName)).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim();
 for(const [,l] of SETS)for(const [k,n] of l){const f=$(`#sfrm [data-sp="${k}"]`);let c=0;if(hit(n)){A.push({k,n,t:n});c++}
  for(const e of f.querySelectorAll('label,summary,.sub,.opt,.acts>button,.fil>button')){if(c>5)break;const t=own(e);if(!t||e.closest('.hide'))continue;
   if(hit(t)){A.push({k,n,t,e});c++}else if(hit(t+' '+e.textContent+' '+[...e.querySelectorAll('[placeholder]')].map(i=>i.placeholder).join(' '))){C.push({k,n,t,e});c++}}
  if(!c&&hit(f.textContent))C.push({k,n,t:n})}
 return [...A,...C].slice(0,14)}
let sfl=[];
function drawFound(){const q=$('#sfind').value.trim();sfl=q?findSets(q):[];$('#snav').classList.toggle('hide',!!q);$('#sfound').classList.toggle('hide',!q);
 $('#sfound').innerHTML=sfl.map((x,i)=>`<button type="button" data-fi="${i}"><b>${esc(x.t.length>64?x.t.slice(0,62)+'…':x.t)}</b><small>${esc(x.n)}</small></button>`).join('')||'<p class="hint">No setting has these words.</p>'}
function openFound(x){if(!x)return;showSet(x.k);const e=x.e;if(!e)return;for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
 document.querySelectorAll('.hit').forEach(h=>h.classList.remove('hit'));e.scrollIntoView({block:'center'});e.classList.add('hit');setTimeout(()=>e.classList.remove('hit'),2500);(e.matches('button,summary')?e:e.querySelector('input:not([type=hidden]),select,textarea,button'))?.focus({preventScroll:true})}
['input','search'].forEach(t=>$('#sfind').addEventListener(t,drawFound));
$('#sfind').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();openFound(sfl[0])}});
$('#sfound').addEventListener('click',e=>{const b=e.target.closest('[data-fi]');if(b)openFound(sfl[+b.dataset.fi])});

/* ---------- examples below the settings ---------- */
/* how the numbers look. GST allows at most 16 characters in the number of a bill: letters, digits, - and / */
function noEx(){const v=(k,d)=>setBox(k).value.trim()||d||'',fy=setBox('fyNum').checked,ser=p=>fy?p.replace(/[-\/\s]+$/,'')+'/'+fyOf(today())+'/001':p+'001';
 const l=[['Bill',ser(v('prefix'))],['Reimbursement bill',ser(v('rbPrefix','RB-'))],['Credit note',ser(v('cnPrefix','CN-'))],['Receipt',v('rcPrefix','RC-')+'001'],['Voucher',v('pvPrefix','PV-')+'001']];
 $('#noex').innerHTML='They look like this: '+l.map(x=>`<span class="nb">${esc(x.join(' '))}</span>`).join(' · ');
 const bad=setBox('gstReg').checked?l.slice(0,3).filter(x=>x[1].length>16||/[^a-z0-9\/-]/i.test(x[1])):[];
 $('#nowarn').textContent=bad.length?`GST allows at most 16 characters in a bill number, and only letters, digits, - and /. Please change: ${bad.map(x=>x.join(' ')).join(', ')}.`:''}
/* messages: a button for each word that can be used in the text, an example, and a note when a word is not known there */
const msgW=e=>e.dataset.w.split(',').filter(Boolean);
for(const e of document.querySelectorAll('#sfrm [data-msg]'))e.insertAdjacentHTML('beforeend',(msgW(e).length?`<div class="phs">${msgW(e).map(w=>`<button type="button" class="sm" data-ph="{${w}}">{${w}}</button>`).join('')}</div>`:'')+'<p class="owe" data-bad></p>'+(e.querySelector('textarea')?'<details class="fold"><summary><span class="hint">See an example</span></summary><pre class="msgx"></pre></details>':''));
/* the example is filled in with made-up work and your own details */
function msgEx(){const b=setNow(),t=today(),no=b.prefix+(b.fyNum?fyOf(t)+'/':'')+'007',amt='₹'+inr(17700),due=fmt(addDays(t,15)),all={contact:'Asha',client:'Sample Client',number:no,date:fmt(t),amount:amt,against:no,kind:'Bill',balance:amt,'due date':due,'to pay':`It is to be paid by ${due}.`,'bank details':payLines('INR',b).join('\n'),business:b.legal||biz,opening:b.mRem1||TXT.mRem1,list:`• Bill ${no} · ${fmt(addDays(t,-12))}: ${amt}`,'days late':'5'};
 for(const e of document.querySelectorAll('#sfrm [data-msg]')){const k=e.dataset.msg,w=msgW(e),x=e.querySelector('.msgx'),bad=[...new Set([...(b[k]||TXT[k]).matchAll(/\{([^{}]*)\}/g)].filter(m=>!w.includes(m[1].trim().toLowerCase())).map(m=>m[0]))];
  e.querySelector('[data-bad]').textContent=bad.length?`${bad.join(', ')} ${bad.length===1?'is':'are'} not known here, so ${bad.length===1?'it':'they'} would stay in the message like this.`:'';
  if(x)x.textContent=msgText(k,Object.fromEntries(w.map(y=>[y,all[y]])),b[k])}}

/* ---------- the picture of a bill in the layout that is chosen now, saved or not ---------- */
const LOOKK=['lHead','lLogo','lLogoH','lFont','lSize','lTable'],LOOKS={classic:{},modern:{lHead:'band',lTable:'rows'},minimal:{lLogoH:'small',lTable:'plain'},elegant:{lHead:'line',lLogo:'center',lFont:'times',lTable:'plain'},compact:{lLogoH:'small',lSize:'small',lTable:'rows'}};
const drawLooks=()=>document.querySelectorAll('#looks [data-look]').forEach(e=>e.setAttribute('aria-pressed',LOOKK.every(k=>setBox(k).value===(LOOKS[e.dataset.look][k]||BDEF[k]))));
async function sampleDoc(){await libs();const b=setNow(),k=$('#lshow').value,t=today(),quote=k==='quote',cn=k==='cn',tax=k==='tax'||cn&&!!b.gstReg,nm=$('#sbiz').value.trim()||biz,g=tax?num(b.gstRate||18):0;
 const to={name:'Sample Client',billName:'Sample Client Private Limited',contact:'Asha',address:'1 Beach Road',city:'Kochi',state:'Kerala',pin:'682001',phone:'00000 00000',email:'client@example.com',gstin:'32AAAAA0000A1ZK',pan:'AAAAA0000A'},no=(b.prefix+(b.fyNum?fyOf(t)+'/':''))+'007';
 const ln=(desc,detail,qty,unit,rate)=>({desc,detail:quote?'':detail,qty,unit,rate,amount:qty*rate}),lines=cn?[ln(`Credit against invoice ${no} dated ${fmt(addDays(t,-9))}`,'Work reduced',1,'lot',4000)]:[ln('Launch film – Videography – shoot and edit',`${fmt(addDays(t,-20))}, Munnar\nDelivered ${fmt(addDays(t,-9))}\n– Reels 1–3 · English`,3,'reel',4000),ln('Product photos – Shoot and edit',fmt(addDays(t,-12)),1,'day',3000)];
 const sub=lines.reduce((a,l)=>a+l.amount,0),intra=isIntra(b,to),gst=r2(sub*g/100),total=sub+gst,doc={from:b,to,biz:nm,client:to.name,date:t};
 if(k==='rc')return receiptPdf({...doc,no:(b.rcPrefix||'RC-')+'007',amount:7000,mode:'UPI',ref:'',allocs:[{k:'reel',j:'x',amt:4000,label:'Reel 1',jobLabel:'Launch film'},{k:'adv',j:'y',amt:3000,label:'Job balance',jobLabel:'Product photos'}],balance:8000},await logoData());
 return invoicePdf({...doc,no:quote?(b.quotePrefix||'QT-')+'007':cn?(b.cnPrefix||'CN-')+'001':no,kind:quote?'quote':cn?'cn':'all',due:cn?'':addDays(t,15),ref:cn?no:'',adv:quote?b.quoteAdv||'50':'',mode:cn?'summary':'detail',tax,g,intra,lines,sub,reimb:0,cgst:intra?gst/2:0,sgst:intra?gst/2:0,igst:intra?0:gst,round:0,total,received:0,balance:total,notes:cn?'':(quote?b.quoteNote:b.billNote)||'Files stay on the link for 30 days.'},await logoData())}
let picT=0,picN=0;
const picSoon=()=>{clearTimeout(picT);picT=setTimeout(drawPic,150)};
async function drawPic(){if(setSec!=='layout'||!$('#sdlg').open)return;const n=++picN,h=$('#lpich');try{const d=await sampleDoc();if(n!==picN)return;await pdfPaint(d,$('#lpic'));const p=d.getNumberOfPages();h.textContent=`A sample with made-up work, in the layout chosen here${p>1?`. It has ${p} pages, this is the first one`:''}. Save the settings to use it.`}catch(e){h.textContent='The picture could not be drawn: '+e.message}}
$('#lshow').addEventListener('change',picSoon);
$('#lopen').addEventListener('click',async()=>{try{showPreview(await sampleDoc(),'Sample in the chosen layout',null,'A sample with made-up work. Nothing is saved.')}catch(e){toast('Could not make the sample: '+e.message)}});
