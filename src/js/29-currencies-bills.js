/* ---------- currencies: each client has one (INR unless set); that client's jobs, bills and receipts are in it; totals are in INR ---------- */
const CURS={INR:['₹','Rupees','Paise','Indian Rupee'],USD:['$','US Dollars','Cents','US Dollar'],EUR:['€','Euros','Cents','Euro'],GBP:['£','British Pounds','Pence','British Pound'],AUD:['A$','Australian Dollars','Cents','Australian Dollar'],CAD:['C$','Canadian Dollars','Cents','Canadian Dollar'],NZD:['NZ$','New Zealand Dollars','Cents','New Zealand Dollar'],SGD:['S$','Singapore Dollars','Cents','Singapore Dollar'],AED:['AED ','UAE Dirhams','Fils','UAE Dirham'],SAR:['SAR ','Saudi Riyals','Halalas','Saudi Riyal'],QAR:['QAR ','Qatari Riyals','Dirhams','Qatari Riyal'],CHF:['CHF ','Swiss Francs','Centimes','Swiss Franc'],JPY:['¥','Japanese Yen','','Japanese Yen'],HKD:['HK$','Hong Kong Dollars','Cents','Hong Kong Dollar'],MYR:['RM ','Malaysian Ringgit','Sen','Malaysian Ringgit'],THB:['฿','Thai Baht','Satang','Thai Baht'],SEK:['SEK ','Swedish Kronor','Öre','Swedish Krona'],NOK:['NOK ','Norwegian Kroner','Øre','Norwegian Krone'],DKK:['DKK ','Danish Kroner','Øre','Danish Krone'],ZAR:['R ','South African Rand','Cents','South African Rand']};
const PEG={AED:3.6725,SAR:3.75,QAR:3.64};/* tied to the US dollar; the daily rate service has no rate for them */
const curOf=c=>{const k=String(profOf(c)?.cur||'').toUpperCase();return CURS[k]?k:'INR'};
const fx2=v=>(Math.round(num(v)*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtIn=(v,k)=>k&&k!=='INR'?fx2(v):inr(v);
const payMoney=(v,k)=>k&&k!=='INR'?k+' '+fmtIn(v,k):'₹'+inr(v);
const paySum=(el,rows)=>{$(el).innerHTML=rows.map(([l,v,k])=>`<div><span>${esc(l)}</span><b>${esc(payMoney(v,k))}</b></div>`).join('')};
const money=(v,k)=>(CURS[k||'INR']||CURS.INR)[0]+fmtIn(v,k);
const cmoney=(v,c)=>money(v,curOf(c));
const pdfMoney=(v,k)=>(k&&k!=='INR'?k:'Rs.')+' '+fmtIn(v,k);
let fxCache={};try{fxCache=JSON.parse(localStorage.getItem('sc.fx')||'{}')}catch(e){}
function fxLast(k){if(!k||k==='INR')return 1;let best=0,bd='';
 for(const[key,v]of Object.entries(fxCache)){const[c,d]=key.split('|');if(c===k&&d>bd&&v>0){bd=d;best=v}}
 for(const r of [...invoices,...receipts])if(r.cur===k&&num(r.fx)>0&&(r.date||'')>bd){bd=r.date;best=num(r.fx)}
 return best}
const toInr=(v,k,rate)=>!k||k==='INR'?num(v):r2(num(v)*(num(rate)||fxLast(k)));
const cInr=(v,c)=>toInr(v,curOf(c));
async function fxGet(k,date){
 if(!k||k==='INR')return 1;const d=date&&date<today()?date:today(),key=k+'|'+d;if(fxCache[key])return fxCache[key];
 const base=PEG[k]?'USD':k;
 try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);const r=await fetch(`https://api.frankfurter.dev/v1/${d===today()?'latest':d}?from=${base}&to=INR`,{signal:ctl.signal,cache:'no-store'});const j=await r.json();let v=num(j?.rates?.INR);
  if(v>0){if(PEG[k])v=v/PEG[k];v=Math.round(v*10000)/10000;fxCache[key]=v;try{localStorage.setItem('sc.fx',JSON.stringify(fxCache))}catch(e){}return v}}catch(e){}
 return null}
/* whether a paper in another currency shows the exchange rate and the INR value (k: 'lFx' bills, 'lFxR' receipts): what was chosen for that paper, else for its client, else in Settings. Kept with the paper */
const fxOn=(r,k)=>(r.fxp||r.to?.fxp||{...LDEF,...r.from}[k])!=='0';
const fxDef=(c,k)=>(profOf(c)?.fxp||B()[k]||'1')!=='0';
/* fetch today's rate once a day for every currency in use, so Dashboard totals in INR stay current */
async function fxWarm(){const ks=[...new Set(profiles.map(p=>String(p.cur||'').toUpperCase()).filter(k=>CURS[k]&&k!=='INR'))].filter(k=>!fxCache[k+'|'+today()]);if(!ks.length||fxWarm.busy)return;fxWarm.busy=true;let got=false;for(const k of ks)if(await fxGet(k,today()))got=true;fxWarm.busy=false;if(got)render()}
const curOpts=sel=>Object.entries(CURS).map(([k,v])=>`<option value="${k==='INR'?'':k}"${(sel||'INR')===k?' selected':''}>${k} – ${v[3]}${k==='INR'?' (default)':''}</option>`).join('');
const kOver=(a,b)=>a==='all'||b==='all'||a===b;
/* which bills each job and plan month is on, looked up many times in one redraw. Made again when the list of bills changes */
let bix=null;
function billIx(){if(bix&&bix.of===invoices&&bix.n===invoices.length)return bix;const j=new Map(),m=new Map(),put=(M,k,i)=>{const l=M.get(k);if(l)l.push(i);else M.set(k,[i])};
 for(const i of invoices)if(live(i)){for(const k of new Set(i.jobIds||[]))put(j,k,i);for(const k of new Set(i.monthKeys||[]))put(m,k,i)}return bix={of:invoices,n:invoices.length,j,m}}
const billedIn=(id,k='all')=>billIx().j.get(id)?.find(i=>kOver(i.kind||'all',k));
const live=i=>!i.cancelled&&i.kind!=='cn'&&!i.creditedFull;
const monthBilled=k=>billIx().m.get(k)?.[0];
function words(n){
 const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');
 const three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');
 if(!n)return 'Zero';
 let s='';const cr=Math.floor(n/1e7);n%=1e7;const l=Math.floor(n/1e5);n%=1e5;const t=Math.floor(n/1e3);n%=1e3;
 if(cr)s+=words(cr)+' Crore ';if(l)s+=two(l)+' Lakh ';if(t)s+=two(t)+' Thousand ';if(n)s+=three(n);
 return s.trim();
}
function wordsIntl(n){if(!n)return 'Zero';let s='';for(const[v,w]of [[1e9,'Billion'],[1e6,'Million'],[1e3,'Thousand']]){const q=Math.floor(n/v);if(q){s+=wordsIntl(q)+' '+w+' ';n%=v}}if(n)s+=words(n);return s.trim()}
const amountWords=(x,k)=>{const r=Math.floor(x),p=Math.round((x-r)*100);if(k&&k!=='INR'){const c=CURS[k]||[k,k,''];return c[1]+' '+wordsIntl(r)+(p&&c[2]?' and '+wordsIntl(p)+' '+c[2]:'')+' Only'}return 'Rupees '+words(r)+(p?' and '+words(p)+' Paise':'')+' Only'};
const fyOf=d=>{const x=pd(d||today()),y=x.getMonth()>=3?x.getFullYear():x.getFullYear()-1;return String(y%100).padStart(2,'0')+'-'+String((y+1)%100).padStart(2,'0')};
function seriesPrefix(kind,date){const b=B(),base=kind==='reimb'?b.rbPrefix||'RB-':kind==='cn'?b.cnPrefix||'CN-':kind==='quote'?(b.quotePrefix||'QT-'):(b.prefix||'');if(!b.fyNum)return base;return base.replace(/[-\/\s]+$/,'')+'/'+fyOf(date)+'/'}
function nextNo(kind,date){
 kind=kind||($('#bkind')?.value==='reimb'?'reimb':'bill');date=date||$('#bdate')?.value||today();
 const b=B(),pre=seriesPrefix(kind,date),list=[...(kind==='quote'?quotes:invoices).map(i=>i.no||''),...purgedNos()],nums=list.filter(n=>n.startsWith(pre)).map(n=>parseInt(n.slice(pre.length),10)).filter(n=>!isNaN(n));
 return pre+pad3(Math.max(nums.length?Math.max(...nums)+1:0,kind==='bill'&&!b.fyNum?parseInt(b.start,10)||1:1));
}
/* the next number of receipts and vouchers: one more than the highest, also after the letters before it were changed in Settings */
const nextSer=(p,list)=>{const n=[...list.map(r=>r.no||''),...purgedNos().filter(x=>x.startsWith(p))].map(x=>parseInt(x.startsWith(p)?x.slice(p.length):x.replace(/^\D+/,''),10)).filter(x=>!isNaN(x));return p+pad3(n.length?Math.max(...n)+1:1)};
const purgedNos=()=>Array.isArray(lastRaw.purgedNos)?lastRaw.purgedNos:[];
const pad3=n=>String(n).padStart(3,'0');
/* the 2-digit GST state code, from the GSTIN or else from the state's name. '' when it can't be told */
const ST_ALIAS={'new delhi':'07','nct of delhi':'07','orissa':'21','pondicherry':'34','uttaranchal':'05','jammu & kashmir':'01','j&k':'01','andaman & nicobar islands':'35','andaman and nicobar':'35','dadra & nagar haveli and daman & diu':'26','daman and diu':'26','dadra and nagar haveli':'26','tamilnadu':'33','chattisgarh':'22','up':'09','mp':'23','ap':'37','tn':'33','wb':'19'};
function stCode(gstin,state){const g=(gstin||'').trim().slice(0,2);if(GST_STATES[g])return g;const n=(state||'').trim().toLowerCase().replace(/\s+/g,' ');if(!n)return '';
 return Object.keys(GST_STATES).find(k=>GST_STATES[k].toLowerCase()===n)||ST_ALIAS[n]||(GST_STATES[n.slice(0,2)]?n.slice(0,2):'')}
/* same state: CGST + SGST. Different states: IGST */
function isIntra(b,p){const x=stCode(b?.gstin,b?.state),y=stCode(p?.gstin,p?.state);return !x||!y||x===y}

/* a discount {k:'pct' or 'amt',v} on the services of a bill, before GST. Expenses at cost have none. whole: a bill in rupees without GST is rounded to whole rupees, so a percentage is too, and the bill and its jobs agree */
function discAmt(gross,d,whole){const v=num(d?.v);if(!v)return 0;const x=d.k==='amt'?r2(v):whole?r2(gross-Math.round(gross-gross*v/100)):r2(gross*v/100);return Math.max(0,Math.min(gross,x))}
const discWord=d=>d?.k==='pct'?`Discount (${num(d.v)}%)`:'Discount';
/* the discount over the work of a bill, in proportion to what is still to be paid of it: work that is paid already can't take a share. The shares add up exactly */
function discSplit(amt,on){const all=on.reduce((a,x)=>a+x.free,0),by={};let sum=0,done=0;if(!(all>0))return by;for(const x of on){sum+=x.free;const to=r2(amt*sum/all),a=r2(to-done);done=to;if(a>0)by[x.id]=a}return by}
/* the totals of a bill, from its services and its expenses at cost. GST and the round-off are worked out only here: the bill window and every “To bill” figure use it, so they always agree */
function billMath(c,sv,ex,o={}){const cur=curOf(c),exp=cur!=='INR',b=B(),tax=o.kind!=='reimb'&&!exp&&(o.tax===undefined?!!b.gstReg:o.tax),g=tax?num(o.g===undefined?b.gstRate||'18':o.g):0,intra=!tax||isIntra(b,profOf(c)),gross=r2(sv),disc=o.kind==='reimb'?0:discAmt(gross,o.disc,!tax&&!exp),sub=r2(gross-disc),reimb=r2(ex);
 const cgst=tax&&intra?r2(sub*g/200):0,sgst=cgst,igst=tax&&!intra?r2(sub*g/100):0,raw=sub+cgst+sgst+igst+reimb,total=exp?r2(raw):Math.round(raw);
 return {cur,exp,tax,g,intra,gross,disc,sub,reimb,cgst,sgst,igst,total,round:r2(total-raw)}}
/* the bills that a client's unbilled work needs, in order: nearly always one. A job with only its services or only its expenses on a bill needs a bill of the other kind, and what does not fit goes on the next one */
function billPlan(c,items){const out=[],sum=(l,k)=>l.reduce((a,x)=>a+num(x[k]),0);let l=items;
 while(l.length&&out.length<4){
  const kind=l.some(x=>x.part==='services')?'services':l.every(x=>x.part==='reimb'||!x.m&&!x.sv)?'reimb':'all',on=l.filter(x=>kind==='services'?x.m||x.sv>0:kind==='reimb'?x.ex>0:!x.part);
  if(!on.length)break;
  out.push({...billMath(c,kind==='reimb'?0:sum(on.filter(x=>x.m),'amt')+sum(on,'sv'),kind==='services'?0:sum(on,'ex'),{kind}),kind,on});
  l=l.map(x=>!on.includes(x)?x:kind==='services'&&x.ex>0?{...x,sv:0,part:'reimb'}:kind==='reimb'&&x.sv>0?{...x,ex:0,part:'services'}:null).filter(Boolean)}
 return out}

/* the bill being prepared. bEdit: the saved bill that is being changed, bKeep: its work is not in the app any more, so its lines stay as they are */
let bState=null,bEdit=null,bKeep=false;
/* “Create bill”, wherever the button is, fills in the same bill for a client (bfill). job: the job whose own button was clicked, it is always on the bill.
   upto: a later bill day, clicked in the calendar. bare: not filled in, for a bill of one plan month. ids: jobs to tick when nothing has a bill day */
function openBill(client,o={}){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 const cs=clients();if(!cs.length){toast('Add a job or a client first.');return}
 bForm(null);const same=n=>cs.find(x=>x.toLowerCase()===(n||'').trim().toLowerCase());
 $('#bclient').innerHTML=cs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');$('#bclient').value=client&&cs.includes(client)?client:same(client)||same(raiseAll().l.find(r=>r.ready)?.c)||cs[0];
 const b=B();
 draftQ=null;$('#bdraft').classList.add('hide');$('#bkind').value='all';$('#bno').value=nextNo();$('#bfx').value='';$('#bfx').dataset.t='';bfxFor='';$('#bfxp').dataset.t='';$('#bdate').value=today();$('#bnotes').value=b.billNote||'';$('#bdisc').value='';$('#bdisct').value='pct';
 $('#bmode').value=b.billMode;$('#bshow').checked=!!b.billShow;$('#bdocs').checked=!!b.billDocs;$('#bannex').checked=!!b.billAnnex;$('#bwork').checked=!!b.billWork;bDocOff=new Set();bxSet([]);
 $('#btype').value=b.gstReg?'tax':'invoice';$('#bgst').value=b.gstRate||'18';
 $('#bgo').textContent='Create bill (PDF)';
 o.bare?bpreset('this'):bfill(o);
 $('#ldlg').close();$('#bdlg').showModal();
}
/* the window is for a new bill, or for changing one */
function bForm(i){bEdit=i;bKeep=!!i&&!bOwn(i);bPicShow(!!i);$('#bdt').textContent=i?'Edit bill '+i.no:'Create bill';$('#bclient').disabled=$('#bkind').disabled=bKeep;$('#bedh').classList.toggle('hide',!i);
 $('#bannex').disabled=bKeep&&!i.annex?.length;for(const id of ['#bwork','#bmode','#bshow','#bfrom','#bto','#btype','#bgst','#bfx','#bdisc','#bdisct'])$(id).disabled=bKeep;for(const b of document.querySelectorAll('#bpre button'))b.disabled=bKeep;
 if(i)$('#bedh').textContent=i.sent?`This bill was ${sentWords(i)}. Saving makes version ${(i.rev||1)+1} of it: the earlier version is kept, and it has to be sent again.`:'Not sent yet, so it can be changed freely. The PDF is made again.'+(bKeep?' Its jobs are not in the app any more, so only its number, dates and notes can be changed.':' Amounts come from its jobs as they are now: to change a price, change it in the job.')}
/* the expense documents of the bill: each one with its own tick. bDocOff has the files left out of this bill */
let bDocOff=new Set();
function bDocsDraw(x){const l=(x.all||[]).filter(d=>!d.own),on=$('#bdocs').checked;$('#bdocsl').classList.toggle('hide',!x.all?.length);
 $('#bdocsp').innerHTML=l.map((d,k)=>`<label class="chk"><input type="checkbox" data-k="${k}"${bDocOff.has(d.file)?'':' checked'}${on?'':' disabled'}> <span>${esc(d.label?d.label+': ':'')}${esc(d.name)}</span></label>`).join('');$('#bdocsp').dataset.f=JSON.stringify(l.map(d=>d.file));
 $('#bdocsh').textContent=!x.all?.length?'No documents yet. Add them here, or to the expense in its job.':on&&l.length?`${x.docs.filter(d=>!d.own).length} of ${l.length} documents from the jobs attached`:''}
$('#bdocsp').addEventListener('change',e=>{const i=e.target.closest('input[data-k]');if(!i)return;const f=JSON.parse($('#bdocsp').dataset.f||'[]')[+i.dataset.k];if(f===undefined)return;i.checked?bDocOff.delete(f):bDocOff.add(f);bcalc()});
/* the number after “Bill for” or the client was changed. A bill that exists keeps its own, also when it was typed, unless it was not sent yet and moves to the other series (bills, reimbursement bills) */
let bNoAuto='';
function bNoSet(){const e=$('#bno'),rb=k=>k==='reimb';if(bEdit&&(bEdit.sent||e.value!==bNoAuto))return;e.value=bNoAuto=bEdit&&rb(bEdit.kind)===rb($('#bkind').value)?bEdit.no:nextNo()}
/* what is chosen for the bill that is being changed, also work that the present “Bill for” does not list */
let bSel=new Set();
const bSelRead=()=>{for(const e of document.querySelectorAll('#bjobs input')){const k=e.dataset.m||e.dataset.j;e.checked?bSel.add(k):bSel.delete(k)}};
/* “Bill for” was changed. While a bill is being changed, only its own work stays ticked, and nothing that another bill has */
function bKindSet(){if(!bEdit){$('#bno').value=nextNo();bpicks();return}
 bSelRead();bNoSet();bpicks();const on=[...document.querySelectorAll('#bjobs input[data-on]')].map(e=>e.dataset.m||e.dataset.j),two=on.filter(k=>bSel.has(k)),keep=new Set(bSel);btick(k=>keep.has(k)&&!two.includes(k));
 if(two.length)toast('Work that is on another bill too was not ticked, so that nothing is billed twice.')}
/* the client was changed. Back to the bill’s own client: its own work again */
function bClientSet(){$('#bdisc').value='';bxSet([]);bDocOff=new Set();$('#bfx').value='';$('#bfx').dataset.t='';bfxFor='';$('#bfxp').dataset.t='';
 if(bEdit&&$('#bclient').value===bEdit.client){$('#bkind').value=bEdit.kind||'all';bNoSet();bOwnWork();return}bfill();bSel=new Set();bSelRead()}
/* the work, dates, discount, documents and exchange rate that the bill has now */
function bOwnWork(){const i=bEdit;bxSet((i.docs||[]).filter(d=>d.own));$('#bdisc').value=i.disc?String(i.disc.v):'';$('#bdisct').value=i.disc?.k||'pct';$('#bfx').value=i.fx?String(i.fx):'';$('#bfx').dataset.t=i.fx?'1':'';bfxFor='';$('#bfxp').dataset.t=i.fxp?'1':'';if(i.fxp)$('#bfxp').checked=i.fxp==='1';
 const on=new Set([...(i.jobIds||[]),...(i.monthKeys||[]).map(k=>k.split('|')[1])]),ds=[...(i.jobIds||[]).map(id=>jobById(id)?.date),...(i.monthKeys||[]).map(k=>mEnd(k.split('|')[1]))].filter(Boolean).sort();
 $('#bfrom').value=i.period?.from||ds[0]||i.date;$('#bto').value=[i.period?.to||i.date,ds.at(-1)||''].sort()[1];bSel=new Set(on);bpicks();btick(k=>on.has(k));
 /* a bill made since documents can be chosen one by one: the expense documents it does not have were left out */
 bDocOff=new Set();if(i.attach!==undefined&&bOwn(i)){const have=new Set((i.docs||[]).map(d=>d.file));for(const d of bbuild().all)if(!have.has(d.file))bDocOff.add(d.file)}bcalc()}
const bGo=()=>bEdit?'Save changes (PDF)':'Create bill (PDF)';
/* all the work of a bill is still in the app */
function bOwn(i){const p=planOf(i.client),j=i.jobIds||[],m=i.monthKeys||[];return j.length+m.length>0&&j.every(id=>{const s=jobById(id);return s&&sameName(s.client,i.client)})&&(!m.length||!!p)}
/* why a bill can't be changed, or ''. A tax invoice that the client has, and one in a filed return, may only be corrected with a credit note */
function bLocked(i){if(i.cancelled)return `Bill ${i.no} is cancelled, so it can’t be changed.`;if(i.kind==='cn')return 'A credit note can’t be changed. Delete it and make a new one.';
 if(i.creditedFull||num(i.credited))return `Bill ${i.no} has a credit note against it, so it can’t be changed.`;if(i.tax&&i.filed)return `${i.no} is in a filed GSTR-1 return, so it can’t be changed. Use Credit note instead.`;
 if(i.tax&&i.sent)return `${i.no} is a tax invoice that was sent already. GST rules want a credit note for a correction: use Credit note, or cancel it and create it again.`;
 if(curOf(i.client)!==(i.cur||'INR'))return `The currency of ${i.client} is a different one now. Cancel bill ${i.no} and create it again.`;return ''}
function openBillEdit(i){if(!ready){toast('Connect to Google Drive first — see the box at the top.');return false}const no=bLocked(i);if(no){toast(no);return false}
 draftQ=null;$('#bdraft').classList.add('hide');$('#bclient').innerHTML=[i.client,...clients().filter(n=>!sameName(n,i.client))].sort((a,b)=>a.localeCompare(b)).map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');$('#bclient').value=i.client;bForm(i);
 $('#bkind').value=i.kind||'all';$('#bmode').value=i.mode||'detail';$('#bshow').checked=i.show===undefined?!!B().billShow:!!i.show;$('#bdocs').checked=i.attach===undefined?!!B().billDocs:!!i.attach;$('#bannex').checked=!!i.annex?.length;$('#bwork').checked=!!i.work?.length;$('#btype').value=i.tax?'tax':'invoice';$('#bgst').value=String(i.tax?i.g:B().gstRate||'18');
 $('#bno').value=bNoAuto=i.no;$('#bdate').value=i.date;$('#bnotes').value=i.notes||'';$('#bdue').value=i.due||'';
 bOwnWork();$('#bgo').textContent=bGo();if($('#snddlg').open)$('#snddlg').close();$('#bdlg').showModal();return true}
/* the bill as it will be, drawn beside the form: for a change, and when an AI agent asks for a bill */
let bPicOn=false,bPicT=0,bPicN=0;
function bPicShow(on){bPicOn=on;$('#bpic').classList.toggle('hide',!on);$('#bpicp').innerHTML=''}
function bPic(){if(!bPicOn)return;clearTimeout(bPicT);bPicT=setTimeout(async()=>{const n=++bPicN;if(!$('#bdlg').open)return;try{await libs();const r=billRecord();if(!r.lines.length){$('#bpicp').innerHTML='<p class="hint">Nothing is ticked yet.</p>';return}r.draft=true;
  const doc=invoicePdf(r,await logoData(),[]),l=[];for(let i=1,all=doc.getNumberOfPages();i<=all;i++){const c=document.createElement('canvas');await pdfPaint(doc,c,i,640);if(n!==bPicN)return;c.setAttribute('role','img');c.setAttribute('aria-label',`The bill, page ${i} of ${all}`);l.push(c)}$('#bpicp').replaceChildren(...l)}catch(e){if(n===bPicN)$('#bpicp').textContent='Could not draw the bill: '+e.message}},200)}
const mEnd=m=>m+'-'+pad(new Date(+m.slice(0,4),+m.slice(5,7),0).getDate());
/* ticks the work whose bill day has come; when there is none, what is coming up in the next days. This is what the reminder shows, so its amount is the total of this bill.
   A client with neither: all delivered work that was never billed. The client's other work in these dates is listed too, not ticked */
function bfill({job,upto,ids}={}){
 const c=$('#bclient').value,t=today(),cut=upto>t?upto:t,lim=raiseLim(),r=raiseBy(cut>lim?cut:lim,cut).find(x=>x.c.toLowerCase()===c.toLowerCase()),s=job&&jobById(job),x=s&&raiseItem(s),now=r?r.now.slice():[],list=r?r.items.slice():[];
 const setKind=k=>{if($('#bkind').value!==k){$('#bkind').value=k;bEdit?bNoSet():$('#bno').value=nextNo()}};
 if(x&&(r||x.part)&&!now.some(y=>y.id===job)){now.push(x);if(!list.some(y=>y.id===job))list.push(x)}
 /* ids: jobs not billed yet that have no bill day, from Outstanding by client. Only when no reminder fills the bill, so every “Create bill” of a reminder makes the same bill */
 if(!now.length&&ids?.length)for(const s of ids.map(jobById).filter(s=>s&&sameName(s.client,c))){const y=raiseItem(s);if(y){now.push(y);list.push(y)}}
 if(!now.length){setKind('all');bpreset('this');if(x)btick((k,on)=>on||k===job);return}
 const plan=billPlan(c,now),p=x&&plan.find(q=>q.on.some(y=>y.id===job))||plan[0],on=new Set(p.on.map(y=>y.m||y.id));setKind(p.kind);
 $('#bfrom').value=list.map(y=>y.m?y.m+'-01':y.sd).sort()[0];$('#bto').value=list.map(y=>y.m?mEnd(y.m):y.sd).sort().pop();bpicks();btick(k=>on.has(k))}
/* chosen: you picked the dates yourself */
function bpreset(p,chosen){
 const n=new Date();let a,b;
 if(p==='next'){a=new Date(n.getFullYear(),n.getMonth()+1,1);b=new Date(n.getFullYear(),n.getMonth()+2,0)}
 if(p==='this'){a=new Date(n.getFullYear(),n.getMonth(),1);b=new Date(n.getFullYear(),n.getMonth()+1,0)}
 if(p==='last'){a=new Date(n.getFullYear(),n.getMonth()-1,1);b=new Date(n.getFullYear(),n.getMonth(),0)}
 if(p==='year'){a=new Date(n.getFullYear(),0,1);b=new Date(n.getFullYear(),11,31)}
 if(p==='all'){const ds=shoots.map(s=>s.date).filter(Boolean).sort();a=pd(ds[0]||today());b=pd(ds.pop()||today())}
 $('#bfrom').value=iso(a);$('#bto').value=iso(b);bpicks(chosen);
}
function bpicks(chosen){
 const c=$('#bclient').value,f=$('#bfrom').value,t=$('#bto').value,pl=planOf(c),prof=profOf(c);
 const kind=$('#bkind').value,inK=s=>kind==='reimb'?expTotal(s)>0:kind==='services'?!isMonthly(s):(!isMonthly(s)||expTotal(s)>0);
 /* jobs and plan months from before this period that were never billed (and are not paid) are listed too, so nothing gets missed */
 const early=s=>s.date<f&&!billedIn(s.id,kind)&&payOf(s)!=='Paid'&&(kind==='reimb'||num(s.amount)>0||kind==='all'&&expTotal(s)>0);
 /* the bill that is being changed: its own work is always in the list, and is not “already on” a bill */
 const own=new Set([...(bEdit?.jobIds||[]),...(bEdit?.monthKeys||[])]),on1=id=>billIx().j.get(id)?.find(i=>i!==bEdit&&i.id!==bEdit?.id&&kOver(i.kind||'all',kind)),onM=k=>billIx().m.get(k)?.find(i=>i.id!==bEdit?.id);
 const jobs=jobsOf(c).filter(s=>own.has(s.id)&&(kind===(bEdit.kind||'all')||inK(s))||s.date<=t&&(s.date>=f||early(s))&&inK(s)).sort((a,b)=>a.date.localeCompare(b.date));
 const cm=today().slice(0,7),ahead=[];if(pl)for(let m=nextMonth(cm),i=0;i<12;i++,m=nextMonth(m))if(m>=(pl.from||'')&&(!pl.to||m<=pl.to)&&!(pl.pause||'').split(',').includes(m))ahead.push(m);
 const ms=pl&&kind!=='reimb'?[...new Set([...monthsOf(pl),...ahead])].sort().filter(m=>own.has(mkey(pl.client,m))||m<=t.slice(0,7)&&(m>=f.slice(0,7)||(m<=cm&&!monthBilled(mkey(pl.client,m))&&!months[mkey(pl.client,m)]?.paid))):[];
 /* ticked at first: delivered work, and plan months that are over or whose bill day has come. This month or a month ahead only when you chose those dates yourself */
 const wd=m=>planBillDay(prof,m),tick=m=>m<cm||!!wd(m)&&wd(m)<=today()||!!chosen&&f.slice(0,7)>=cm;
 const note=s=>{if(billedIn(s.id,kind))return '';if(!doneOf(s))return ' <i>(not delivered yet)</i>';const x=jobBillDay(s);return x>today()?` <i>(bill day ${esc(fmt(x))})</i>`:s.date<f?' <i>(earlier, not billed yet)</i>':''};
 const terms=parseInt(prof?.terms||B().billDays,10);
 const d=pd($('#bdate').value||today());if(bEdit){}else if(!isNaN(terms)){d.setDate(d.getDate()+terms);$('#bdue').value=iso(d)}else $('#bdue').value='';
 $('#bjobs').innerHTML=bKeep?`<ul class="led">${bEdit.lines.map(l=>`<li><span><b>${esc(l.desc)}</b>${l.detail?`<small>${esc(l.detail)}</small>`:''}</span><span class="amt">${esc(fmtIn(l.amount,bEdit.cur))}</span></li>`).join('')}</ul>`:(jobs.length||ms.length)?[
  ...ms.map(m=>{const k=mkey(pl.client,m),bi=onM(k);return `<label class="pick"><input type="checkbox" data-m="${esc(m)}"${bi?' data-on="1"':''}${bi||!tick(m)?'':' checked'}><span><b>Monthly plan – ${esc(mLabel(m))}</b>${m>cm?' (in advance)':!bi&&wd(m)>today()?` <i>(bill day ${esc(fmt(wd(m)))})</i>`:m<f.slice(0,7)?' <i>(earlier, not billed yet)</i>':''} · ${esc(inr(feeAt(pl,m)))}${bi?` · <i>already on ${esc(bi.no)}</i>`:''}</span></label>`}),
  ...jobs.map(s=>{const bi=on1(s.id);return `<label class="pick"><input type="checkbox" data-j="${esc(s.id)}"${bi?' data-on="1"':''}${bi||!doneOf(s)?'':' checked'}><span><b>${esc(fmt(s.date))}</b>${note(s)} · ${esc(s.project||workLabel(s))} · ${esc(kind==='reimb'?'Expenses '+inr(expTotal(s))+' ('+(s.expenses||[]).map(e=>e.type).join(', ')+')':billText(s)||'no amount')}${bi?` · <i>already on ${esc(bi.no)}</i>`:''}</span></label>`})
 ].join(''):'<p class="hint">No billable jobs for this client in this period. Jobs on a monthly plan are billed through the plan months.</p>';
 bcalc();
}
function bbuild(){
 if(bKeep){const i=bEdit,all=[...(i.docs||[]).filter(d=>!d.own),...bxDocs().map(d=>({...d,label:'',own:1}))];return {cur:i.cur||'INR',exp:!!i.cur,kind:i.kind||'all',all,docs:all.filter(d=>d.own||!bDocOff.has(d.file)),work:i.work?.length?i.work:null,annex:$('#bannex').checked&&i.annex?.length?i.annex:null,c:i.client,prof:profOf(i.client),mode:i.mode,tax:i.tax,g:i.g,intra:i.intra,lines:i.lines||[],gross:r2(num(i.sub)+num(i.disc?.amt)),disc:i.disc||null,sub:i.sub,reimb:i.reimb,cgst:i.cgst,sgst:i.sgst,igst:i.igst,round:i.round,total:i.total,received:i.received,balance:i.balance,jobIds:i.jobIds||[],monthKeys:i.monthKeys||[]}}
 const c=$('#bclient').value,prof=profOf(c),pl=planOf(c),mode=$('#bmode').value,showR=$('#bshow').checked,kind=$('#bkind').value;
 const jobs=[...document.querySelectorAll('#bjobs [data-j]:checked')].map(e=>shoots.find(s=>s.id===e.dataset.j)).filter(Boolean);
 const ms=[...document.querySelectorAll('#bjobs [data-m]:checked')].map(e=>e.dataset.m);
 /* items delivered on the same date are one line, worded like the customer report: Reels 1–3 · English, Reels 1–3 · Hindi. Only a different date (or revision) gives a separate line */
 const grpTxt=g=>{if(g.length===1)return g[0].name;
  const ks=[...new Set(g.map(kindOf))],ls=[...new Set(g.map(r=>r.lang||''))];
  const ord=g.map((r,i)=>[r,i]).sort((a,b)=>ks.indexOf(kindOf(a[0]))-ks.indexOf(kindOf(b[0]))||ls.indexOf(a[0].lang||'')-ls.indexOf(b[0].lang||'')||a[1]-b[1]).map(x=>x[0]);
  return itemRuns(ord,r=>r.name,r=>kindOf(r),true).map(x=>x.label).join(', ')};
 const grpRuns=g=>g.length===1?[g[0].name]:grpTxt(g).split(', ');
 /* detailed bill: one block per delivery date, one tidy line per run: "Delivered Dec 12, 2026" then "– Reels 1–3 · English" */
 const blockTxt=grps=>grps.map(g=>(g[0].delivered?['Delivered '+fmt(g[0].delivered)]:[]).concat(grpRuns(g).map(x=>'– '+x)).join('\n')).join('\n');
 const reelTxt=(s,blk)=>{const rv=B().revInBills&&revOnFor(s.client),grp=new Map();
  for(const x of s.reels||[]){const k=(x.delivered||'')+(rv&&(x.revs||[]).length?'|'+x.id:'');if(!grp.has(k))grp.set(k,[]);grp.get(k).push(x)}
  if(blk)return blockTxt([...grp.values()]);
  return [...grp.values()].map(g=>grpTxt(g)+(g[0].delivered?' (delivered '+fmt(g[0].delivered)+')':'')+(rv&&g.length===1&&(g[0].revs||[]).length?revWords(g[0]):'')).join(', ')};
 const delTxt=(rs,blk)=>{const grp=new Map();for(const x of [...rs].sort((a,b)=>(a.delivered||'').localeCompare(b.delivered||''))){const k=x.delivered||'';if(!grp.has(k))grp.set(k,[]);grp.get(k).push(x)}if(blk)return blockTxt([...grp.values()]);return [...grp.values()].map(g=>grpTxt(g)+(g[0].delivered?' (delivered '+fmt(g[0].delivered)+')':'')).join(', ')};
 const noVideo=rs=>rs.length&&rs.every(r=>kPre(kindOf(r))&&kindOf(r)!=='reel'); /* carousels, slides, photos, other */
 const monthReels=m=>shoots.filter(s=>(s.client||'').trim().toLowerCase()===c.toLowerCase()).flatMap(s=>s.reels||[]).filter(r=>(r.delivered||'').startsWith(m));
 const ex=kind==='services'?[]:jobs.flatMap(s=>(s.expenses||[]).filter(e=>num(e.amount)).map(e=>({s,e})));
 /* the work details can go to an annexure page of a detailed bill. With the expenses annexure as well, they are Annexure A and B */
 const wk=mode==='detail'&&kind!=='reimb'&&$('#bwork').checked,ab=wk&&ex.length>0&&$('#bannex').checked,refW=ab?'Annexure A':'the annexure',refE=ab?'Annexure B':'the annexure',work=[];
 let lines=[];
 if(kind==='reimb'){}
 else{
  /* months run in order. A month with a plan and per-reel work shows the plan line, then that month's work */
  const sj=jobs.filter(s=>!isMonthly(s)),jm=s=>mOf(s.date),allM=[...new Set([...ms,...sj.map(jm)])].sort(),multi=allM.length>1;
  const jobDesc=s=>(s.project?s.project+' – ':'')+(isShootOnly(s)?(noVideo(s.reels||[])?'Shoot':'Videography – shoot'):noVideo(s.reels||[])?(isEdit(s)?'Editing (client material)':'Shoot and edit'):isEdit(s)?'Video editing (client footage)':'Videography – shoot and edit');
  const xrOf=s=>{const bl=bill(s);return bl==='day'||bl==='fixed'?tierExtra(s.incl,s.extra,(s.reels||[]).length):0};
  const planLine=m=>{const rs=monthReels(m);if(wk&&rs.length)work.push({month:m,job:'Monthly plan – '+mLabel(m),place:'',details:`${rs.length} ${itemWord(rs)} delivered\n`+delTxt(rs,true),amount:feeAt(pl,m)});lines.push({desc:'Monthly plan – '+mLabel(m),detail:mode==='detail'?(wk&&rs.length?`${rs.length} ${itemWord(rs)} delivered · details in ${refW}`:showR&&rs.length?`${rs.length} ${itemWord(rs)} delivered\n`+delTxt(rs,true):m>today().slice(0,7)||(m===today().slice(0,7)&&isAdv(prof))?'Billed in advance':''):mode==='summary'&&showR&&rs.length?`${rs.length} ${itemWord(rs)} delivered`:'',qty:1,unit:'month',rate:feeAt(pl,m),amount:feeAt(pl,m)})};
  const lump=(mj,tail)=>{ /* one line for the month's per-reel work, plus one amount-only line for items beyond a package */
   const ar=mj.flatMap(s=>s.reels||[]),xs=r2(mj.reduce((a,s)=>a+xrOf(s),0)),amt=r2(mj.reduce((a,s)=>a+num(s.amount),0)-xs),nm=noVideo(ar)?'Shoot and editing':'Videography and editing';
   lines.push({desc:nm+tail,detail:mode==='summary'?`${mj.length} job${mj.length===1?'':'s'}${showR?` · ${ar.length} ${itemWord(ar)}`:''}`:'',qty:1,unit:'lot',rate:amt,amount:amt});
   if(xs>0.009)lines.push({desc:'Additional '+itemWord(ar,2)+tail,detail:'',qty:1,unit:'lot',rate:xs,amount:xs})};
  for(const m of allM){
   if(ms.includes(m))planLine(m);
   const mj=sj.filter(s=>jm(s)===m);if(!mj.length)continue;
   if(mode==='detail')for(const s of mj){
    const bl=bill(s),q=bl==='reel'?(s.reels||[]).length:bl==='day'?(num(s.days)||1):1,amt=num(s.amount);
    if(wk)work.push({date:s.date,job:jobDesc(s),place:s.location||'',details:reelTxt(s,true),amount:amt});
    lines.push({desc:jobDesc(s),detail:wk?fmt(s.date)+' · details in '+refW:[fmt(s.date)+(s.location?', '+s.location:''),showR&&reelTxt(s,true)].filter(Boolean).join('\n'),
     qty:q,unit:bl==='reel'?itemWord(s.reels,1):bl==='day'?'day':'job',rate:bl==='reel'||bl==='day'?num(s.rate):amt,amount:amt});
    const xr=xrOf(s);
    if(xr>0.009){const L=lines[lines.length-1],nx=(s.reels||[]).length-num(s.incl);L.amount=r2(amt-xr);if(bl==='fixed')L.rate=L.amount;L.detail+=`\nPackage covers ${num(s.incl)} ${itemWord(s.reels,num(s.incl))}`;lines.push({desc:'Additional '+itemWord(s.reels,2),detail:`${nx} ${itemWord(s.reels,nx)} beyond the ${num(s.incl)} included`,qty:nx,unit:itemWord(s.reels,1),rate:num(s.extra),amount:xr})}
   }
   else if(multi)lump(mj,' – '+mLabel(m));
   else if(mode==='amount')for(const s of mj){
    const amt=num(s.amount),xr=xrOf(s);
    lines.push({desc:jobDesc(s),detail:fmt(s.date)+(s.location?', '+s.location:''),qty:1,unit:'job',rate:amt,amount:r2(amt-xr)});
    if(xr>0.009)lines.push({desc:'Additional '+itemWord(s.reels,2),detail:'',qty:1,unit:'lot',rate:xr,amount:xr})}
   else{const ar=mj.flatMap(s=>s.reels||[]),amt=mj.reduce((a,s)=>a+num(s.amount),0);
    /* the dates chosen above, but only those of the month on this bill: other work in the list must not stretch them */
    const ds=mj.map(x=>x.date).sort(),a=$('#bfrom').value,z=$('#bto').value,fr=[a>m+'-01'?a:m+'-01',ds[0]].sort()[0],to=[z<mEnd(m)?z:mEnd(m),ds.at(-1)].sort()[1];
    lines.push({desc:noVideo(ar)?'Shoot and editing services':'Videography and editing services',detail:`${fmt(fr)} to ${fmt(to)} · ${mj.length} job${mj.length===1?'':'s'}${showR?` · ${ar.length} ${itemWord(ar)}`:''}`,qty:1,unit:'lot',rate:amt,amount:amt})}
  }
 }
 /* one line with the total, in every layout: what it is made of is in the annexure, if that was chosen */
 if(ex.length){const t=r2(ex.reduce((a,x)=>a+num(x.e.amount),0));lines.push({desc:'Reimbursable expenses (at actual)',detail:[...new Set(ex.map(x=>x.e.type))].join(', ')+($('#bannex').checked?'\nEach expense is listed in '+refE:''),qty:1,unit:'lot',rate:t,amount:t,reimb:true})}
 const dq={k:$('#bdisct').value,v:num($('#bdisc').value)},{cur,exp,tax,g,intra,gross,disc:dAmt,sub,reimb,cgst,sgst,igst,total,round}=billMath(c,lines.filter(l=>!l.reimb).reduce((a,l)=>a+l.amount,0),lines.filter(l=>l.reimb).reduce((a,l)=>a+l.amount,0),{kind,tax:$('#btype').value==='tax',g:$('#bgst').value,disc:dq});
 /* what can still take a discount: the part of the services that is not paid yet, before the discount that this bill has already */
 let disc=null,discBad='';if(kind!=='reimb'&&dq.v){const on=[...ms.map(m=>{const k=mkey(pl.client,m),v=months[k],f=feeAt(pl,m);return {id:k,free:Math.max(0,r2(f-(v?.paid?num(v.got)||f:num(v?.got))))}}),...jobs.filter(s=>!isMonthly(s)).map(s=>({id:s.id,free:Math.min(num(s.amount),r2((jobParts(s).find(p=>p.k==='sv')?.left||0)+jobDisc(s)))}))],free=r2(on.reduce((a,x)=>a+x.free,0));
  if(dq.k==='pct'&&dq.v>100)discBad='The discount can’t be more than 100%.';else if(dq.k==='amt'&&dq.v>gross+0.009)discBad=`The discount can’t be more than the services on this bill, ${money(gross,cur)}.`;
  else if(dAmt>free+0.009)discBad=`Part of this work is paid already, so the discount can be at most ${money(free,cur)}. For money to give back, create the bill without it and then use Credit note.`;
  if(dAmt)disc={k:dq.k,v:dq.v,amt:dAmt,by:discSplit(dAmt,on)}}
 const expPaid=s=>(s.expenses||[]).reduce((a,e)=>a+num(e.paidAmt),0);
 const rec0=s=>num(s.got)||(payOf(s)==='Paid'?num(s.amount):0),rec=s=>kind==='reimb'?expPaid(s):kind==='services'?Math.max(0,rec0(s)-expPaid(s)):rec0(s);
 const received=r2(jobs.reduce((a,s)=>a+rec(s),0)+(kind==='reimb'?0:ms.length)*0+ms.reduce((a,m)=>{const v=months[mkey(pl.client,m)];return a+(v?.paid?num(v.got||pl.fee):num(v?.got))},0)+(bEdit?num(gstIx().m.get(bEdit.id)?.got):0));
 /* the supporting documents saved with the expenses in the jobs. Each can be left out of this bill (bDocOff) */
 const lab=(s,e)=>e.type+(e.desc?' – '+e.desc:'')+' · '+fmt(e.date||s.date),all=ex.flatMap(({s,e})=>(e.docs||[]).map(d=>({...d,label:lab(s,e)}))),docs=all.filter(d=>!bDocOff.has(d.file));
 /* the annexure: one row for each expense. docs: which of the attached documents belong to it, counted from 1 */
 let nd=0;const annex=ex.length&&$('#bannex').checked?ex.map(({s,e})=>({date:e.date||s.date,type:e.type,desc:e.desc||'',job:s.project||workLabel(s),amount:num(e.amount),docs:(e.docs||[]).filter(d=>!bDocOff.has(d.file)).map(()=>++nd)})):null;
 /* documents added to the bill itself */
 if(ex.length){const own=bxDocs().map(d=>({...d,label:'',own:1}));docs.push(...own);all.push(...own)}
 return {cur,exp,kind,all,docs,work:wk&&work.length?work:null,annex,c,prof,mode,tax,g,intra,lines,gross,disc,discBad,sub,reimb,cgst,sgst,igst,round,total,received,balance:Math.max(0,r2(total-received)),jobIds:jobs.map(s=>s.id),monthKeys:pl?ms.map(m=>mkey(pl.client,m)):[]};
}
/* exchange rate for a bill in another currency: that day's rate, which you can change (for example to your bank's rate) */
let bfxFor='';
function bfxShow(x){$('#bfxrow').classList.toggle('hide',!x.exp);$('#bfxpl').classList.toggle('hide',!x.exp);if(!x.exp)return;if(!$('#bfxp').dataset.t)$('#bfxp').checked=fxDef(x.c,'lFx');$('#bfxl').textContent=`Exchange rate on the bill date (1 ${x.cur} in INR)`;const r=num($('#bfx').value);$('#bfxh').textContent=r?`${x.cur} ${fmtIn(x.total,x.cur)} ≈ ₹${inr(x.total*r)}`:'Getting the rate… you can also type it.';
 const want=x.cur+'|'+($('#bdate').value||today());if(bfxFor!==want&&!$('#bfx').dataset.t){bfxFor=want;fxGet(x.cur,$('#bdate').value||today()).then(v=>{if(bfxFor!==want||$('#bfx').dataset.t)return;$('#bfx').value=v?String(v):'';if(!v)$('#bfxh').textContent='Couldn’t get the rate (offline?). Type it from your bank or Google.';else bfxShow(bbuild())})}}
function bcalc(){
 const rk=$('#bkind').value==='reimb',ex=curOf($('#bclient').value)!=='INR';$('#btypel').classList.toggle('hide',rk||ex);$('#bgstl').classList.toggle('hide',rk||ex||$('#btype').value!=='tax');$('#bdiscl').classList.toggle('hide',rk);$('#bdisct').options[1].textContent=`Amount (${CURS[curOf($('#bclient').value)][0].trim()})`;
 const x=bbuild();bState=x;bfxShow(x);bPic();$('#brei').classList.toggle('hide',!(x.reimb>0));bDocsDraw(x);$('#bworkl').classList.toggle('hide',!($('#bmode').value==='detail'&&x.kind!=='reimb'&&x.lines.length));
 const rows=[...(x.kind==='reimb'?[]:[['Subtotal',x.gross],...(x.disc?[[discWord(x.disc),-x.disc.amt],...(x.tax?[['Taxable value',x.sub]]:[])]:[])]),...(x.tax?(x.intra?[[`CGST ${x.g/2}%`,x.cgst],[`SGST ${x.g/2}%`,x.sgst]]:[[`IGST ${x.g}%`,x.igst]]):[]),...(x.reimb?[['Reimbursable expenses',x.reimb]]:[]),...(x.round?[['Round off',x.round]]:[]),['Total',x.total],...(x.received?[['Less: already received',-x.received],['Balance due',x.balance]]:[]),...(bEdit&&r2(bEdit.total-x.total)?[['Total before this change',bEdit.total]]:[])];
 $('#bdisch').textContent=x.discBad||'';$('#bsum').innerHTML=`<table>${rows.map(([l,v])=>`<tr><td>${esc(l)}</td><td class="n">${esc(fmtIn(Math.abs(v),x.cur))}${v<0?' −':''}</td></tr>`).join('')}</table>${x.exp?`<p class="hint">Export of services: no GST.${B().gstReg?(B().lut?' The bill shows your LUT number.':' Add your LUT ARN in Settings › Bank and UPI.'):''}</p>`:''}${x.tax?[['Check your own details in Settings before you send this tax invoice.',ownWarn()],[`Check the GSTIN and PAN in the profile of ${x.c}.`,idWarn(x.prof?.gstin,x.prof?.pan)]].filter(l=>l[1].length).map(([h,l])=>`<p class="owe">${esc(h)} ${esc(l.join(' '))}</p>`).join(''):''}`;
 const ns=needState(x);$('#bstbox').classList.toggle('hide',!ns);if(ns){$('#bstt').textContent=`State of ${x.c}`;if(!$('#bstsel').options.length)$('#bstsel').innerHTML='<option value="">Choose the state</option>'+Object.values(GST_STATES).filter(n=>n!=='Other Territory').sort().map(n=>`<option>${esc(n)}</option>`).join('');$('#bstsel').value=''}
 $('#bgo').disabled=!x.lines.length;
}
const needState=x=>x.tax&&!bKeep&&!stCode(x.prof?.gstin,x.prof?.state);
$('#bstsel').addEventListener('change',async()=>{const v=$('#bstsel').value,c=$('#bclient').value,p=profOf(c);if(!v)return;
 const on=new Set([...document.querySelectorAll('#bjobs input:checked')].map(i=>i.dataset.m||i.dataset.j));
 if(await commit({prof:p?{id:p.id,base:{state:p.state},mine:{state:v}}:(id=>({id,mine:{id,name:c,state:v}}))(uid())})){bpicks();btick(k=>on.has(k));toast(`State of ${c} saved: ${v}`)}});
let logoCache=null;
async function logoData(){
 if(logoCache!==null)return logoCache;
 try{
  if(!await fs.exists(at('')+'/logo.png'))return logoCache='';
  const b64=await fs.readFile(at('')+'/logo.png','base64');
  const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src='data:image/png;base64,'+b64});
  const s=360,k=Math.min(s/img.width,s/img.height),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return logoCache={url:c.toDataURL('image/png'),w:c.width,h:c.height};
 }catch(e){return logoCache=''}
}
function stamp(doc,t){if(!t)return;try{const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();doc.saveGraphicsState();doc.setGState(new doc.GState({opacity:.14}));doc.setFont('helvetica','bold');doc.setFontSize(t.length>6?78:110);doc.setTextColor(200,30,30);doc.text(t,W/2,H/2,{align:'center',angle:35});doc.restoreGraphicsState()}catch(e){}}
function hexRgb(h){const m=/^#?([0-9a-f]{6})$/i.exec(h||'');const n=parseInt(m?m[1]:'4DB6C4',16);return [n>>16&255,n>>8&255,n&255]}
