/* ---------- staff payments ---------- */
function nextPv(){return nextSer(B().pvPrefix||'PV-',[...staffPays,...costs.filter(c=>c.vno).map(c=>({no:c.vno}))])}
function staffDue(n){
 const out=[],pp=(s,k)=>feePaid(s,k)?` (part paid ${inr(feePaid(s,k))} of ${inr(s[k+'Fee'])})`:'';
 for(const s of shoots.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''))){
  if(shotOf(s)===n&&staffShot(s)&&feeOwed(s,'shoot'))out.push({k:'shoot',j:s.id,due:basis(s,'shoot')==='salary'?'':payDue(n,s.date),amt:feeOwed(s,'shoot'),label:`Shoot – ${fmt(s.date)} · ${s.client}${s.project?' – '+s.project:''}${pp(s,'shoot')}`});
  if(editOf(s)===n&&staffEdit(s)&&feeOwed(s,'edit'))out.push({k:'edit',j:s.id,due:basis(s,'edit')==='salary'?'':payDue(n,s.date),amt:feeOwed(s,'edit'),label:`Editing – ${fmt(s.date)} · ${s.client}${s.project?' – '+s.project:''} (${(s.reels||[]).length} reels)${pp(s,'edit')}`});
 }
 const sal=salOf(n);if(sal)for(const m of monthsOf(sal)){const r=salRem(n,m),g=num(months[skey(n,m)]?.got);if(r>0.009)out.push({k:'sal',id:skey(n,m),due:empInfo(n).pay==='sal'?payDue(n,m+'-01'):'',amt:r,label:'Salary – '+mLabel(m)+(g?` (part paid ${inr(g)} of ${inr(salAt(n,m))})`:'')})}
 return out;
}
/* Employee calendar: worked out from the job cards each time it is drawn, so nothing extra is saved */
let ecN='',ecM=null,ecOpen=true; /* the calendar is open at first; Close folds it */
/* Attendance: only the days you mark are saved, as business['att:<name>'] = {date: P|L|H|O}. Shoot days count as present on their own */
const ATT=['','P','L','H','O'],ATL={P:'Present',L:'Leave',H:'Half day',O:'Week off'};
const attOf=n=>{try{return JSON.parse(business['att:'+(n||'').toLowerCase()]||'{}')||{}}catch(e){return {}}};
/* Company and public holidays: one list for everyone, business['hol'] = {date: name}. Work on a holiday is overtime */
const holOf=()=>{try{return JSON.parse(business.hol||'{}')||{}}catch(e){return {}}};
async function setHol(h){const nb={...business,hol:Object.keys(h).length?JSON.stringify(h):''};
 await commit({meta:{base:metaBase(),mine:{business:nb,staff:[...staff],biz,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))}}})}
async function setAtt(n,marks){const nb={...business,['att:'+n.toLowerCase()]:Object.keys(marks).length?JSON.stringify(marks):''};
 await commit({meta:{base:metaBase(),mine:{business:nb,staff:[...staff],biz,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))}}})}
function empDays(n,m){
 const days={},away={},sd=[],add=(d,x)=>{if(d&&d.startsWith(m))(days[d]=days[d]||[]).push(x)},jobs=new Set();
 for(const s of shoots){const nm=s.client+(s.project?' – '+s.project:'');
  if(shotOf(s)===n&&!isEdit(s)&&s.date){const k=['day','dayreel'].includes(basis(s,'shoot'))?Math.max(1,Math.ceil(num(s.shootDays)||1)):1;
   for(let i=0;i<k;i++){const d=addDays(s.date,i);sd.push({d,loc:(s.location||'').trim().toLowerCase(),l:s.location||''});add(d,{c:'ecs',t:'● '+nm+(k>1?` (day ${i+1} of ${k})`:''),id:s.id,w:'Shoot',l:s.location||'',nm});if(d.startsWith(m))jobs.add(s.id)}
   for(const e of s.expenses||[])if(/stay|hotel|lodg|room/i.test(e.type+' '+(e.desc||''))&&e.date&&e.date.startsWith(m))away[e.date]=s.location||'Away'}
  if(editOf(s)===n){if(isEdit(s)&&s.date){add(s.date,{c:'ece',t:'✂ Editing starts · '+nm,id:s.id,w:'Editing',l:s.location||'',nm});if(s.date.startsWith(m))jobs.add(s.id)}
   const byD={};for(const r of s.reels||[])if(r.delivered)(byD[r.delivered]=byD[r.delivered]||[]).push(r);
   for(const[d,rs]of Object.entries(byD)){add(d,{c:'ecd',t:`✔ ${rs.length} ${itemWord(rs)} delivered · ${nm}`,id:s.id,w:`${rs.length} ${itemWord(rs)} delivered`,l:'',nm,n:rs.length});if(d.startsWith(m))jobs.add(s.id)}}}
 /* a trip: shoots at the same place a few days apart, so the days between count as away */
 sd.sort((a,b)=>a.d.localeCompare(b.d));
 for(let i=1;i<sd.length;i++){const a=sd[i-1],b=sd[i],g=daysBetween(a.d,b.d);if(a.loc&&a.loc===b.loc&&g>1&&g<=4)for(let k=1;k<g;k++){const d=addDays(a.d,k);if(d.startsWith(m))away[d]=a.l}}
 const sh=Object.keys(days).filter(d=>days[d].some(x=>x.c==='ecs')),ed=Object.keys(days).filter(d=>days[d].some(x=>x.c!=='ecs'));
 const aw=Object.keys(away).filter(d=>!sh.includes(d)),mk=attOf(n),ms=Object.keys(mk).filter(d=>d.startsWith(m));
 const cnt=c=>ms.filter(d=>mk[d]===c).length,auto=sh.filter(d=>!mk[d]).length;
 /* a holiday is paid for everyone (except on the weekly off); a day worked on it is also overtime */
 const hl=holOf(),hd=Object.keys(hl).filter(d=>d.startsWith(m)),wo=empInfo(n).wo||'sun';let hp=0,ot=0;
 for(const d of hd){const g=pd(d).getDay(),off=wo==='sun'?g===0:wo==='satsun'?g===0||g===6:false,c=mk[d]==='P'||(!mk[d]&&sh.includes(d))?1:mk[d]==='H'?.5:0;ot+=c;if(!off)hp+=1-c}
 return {days,away,aw,mk,hl,sum:{present:cnt('P')+auto+cnt('H')*.5+hp,hol:hd.length,ot,leave:cnt('L'),half:cnt('H'),off:cnt('O'),shoot:sh.length,away:aw.length,edit:ed.length,items:Object.values(days).flat().reduce((a,x)=>a+(x.n||0),0),jobs:jobs.size}}}
function drawEcal(){
 const e=$('#ecal'),ns=names();
 if(!ns.length){e.hidden=true;return}
 e.hidden=false;if(!ns.includes(ecN))ecN=ns[0];if(!ecM)ecM=today().slice(0,7);
 if(!ecOpen){e.innerHTML=`<div class="ch"><h2>Employee calendar and attendance</h2><span class="acts"><button type="button" class="sm primary" data-adopen title="Mark Present, Leave, Half day or Week off for everyone on one date">✓ Mark attendance for a day</button><button type="button" class="sm ghost" data-ecopen aria-expanded="false">Open ▾</button></span></div>`;return}
 const {days,away,aw,mk,hl,sum}=empDays(ecN,ecM),t=today(),[y,m]=ecM.split('-').map(Number),first=new Date(y,m-1,1),start=new Date(first);start.setDate(1-wkDay(first));
 const rows=Math.ceil((wkDay(first)+new Date(y,m,0).getDate())/7);let cells='';
 for(let i=0;i<rows*7;i++){const d=new Date(start);d.setDate(start.getDate()+i);const k=iso(d),inM=d.getMonth()===m-1,ev=inM?days[k]||[]:[],ay=inM&&away[k]!==undefined&&!ev.some(x=>x.c==='ecs');
  const c=inM?mk[k]||'':'',hn=inM?hl[k]:undefined,wk=inM&&(c==='P'||(!c&&ev.some(x=>x.c==='ecs')));cells+=`<div class="dc${inM?'':' out'}${k===t?' td':''}${ay?' away':''}${hn!==undefined?' mHol':''}${c?' m'+c:ev.some(x=>x.c==='ecs')?' mP auto':''}"><span class="dn">${d.getDate()}</span>${hn!==undefined?`<span class="awl">Holiday · ${esc(hn)}${wk?' · overtime':''}</span>`:''}${inM?`<button type="button" class="atm hld${hn!==undefined?' on':''}" data-hol="${k}" title="Holiday for everyone: click to ${hn!==undefined?'rename or remove':'mark this day as a public or company holiday'}">${hn!==undefined?'Holiday':'+ Holiday'}</button>`:''}${inM?`<button type="button" class="atm${c?' on '+c:''}" data-at="${k}" title="Click to mark: present, leave, half day, week off">${c?ATL[c]:'Mark'}</button>`:''}${ay?`<span class="awl">Away${away[k]&&away[k]!=='Away'?' · '+esc(away[k]):''}</span>`:''}${ev.map(x=>`<button type="button" class="ev ${x.c}" data-dj="${esc(x.id)}" title="${esc(x.t+(x.l?' · '+x.l:''))}">${esc(x.t)}</button>`).join('')}</div>`}
 const list=Object.keys(days).sort().map(d=>`<li><b>${esc(fmt(d))}</b><span>${days[d].map(x=>esc(x.w+' · '+x.nm+(x.l?' · '+x.l:''))).join('; ')}</span></li>`).join('');
 e.innerHTML=`<div class="ch"><h2>Employee calendar and attendance</h2><span class="acts"><button type="button" class="sm primary" data-adopen title="Mark Present, Leave, Half day or Week off for everyone on one date">✓ Mark attendance for a day</button><button type="button" class="sm ghost" data-ecopen aria-expanded="true">Close ▴</button></span></div><div class="ecbar"><select id="ecn" aria-label="Employee">${ns.map(n=>`<option${n===ecN?' selected':''}>${esc(n)}</option>`).join('')}</select><div class="mnav"><button type="button" data-ecm="-1" aria-label="Previous month">‹</button><b>${esc(mLabel(ecM))}</b><button type="button" data-ecm="1" aria-label="Next month">›</button></div></div>
 <div class="paysum">${[...(leaveOf(ecN)?[['Leave left this year',leaveOf(ecN).left+' of '+leaveOf(ecN).pl]]:[]),['Present',sum.present],['Holidays',sum.hol],['Overtime days',sum.ot],['On leave',sum.leave],['Half days',sum.half],['Week off',sum.off],['Shoot days',sum.shoot],['Days away (no shoot)',sum.away],['Days with editing',sum.edit],['Items delivered',sum.items],['Jobs',sum.jobs]].map(([l,v])=>`<div><span>${esc(l)}</span><b>${v}</b></div>`).join('')}</div>
 <div class="ecbar"><button type="button" class="sm" id="atfill">Mark unmarked days up to today as present (not Sundays)</button><button type="button" class="sm ghost" id="atclr">Clear this month’s marks</button></div>
 <p class="hint">Holidays: click + Holiday on a day to mark a public or company holiday for everyone. A holiday is paid, and a day worked on it counts as overtime. Attendance register: click Mark on a day to cycle Present, Leave, Half day, Week off. Shoot days count as present by themselves. Filled in from the job cards: ● shoot days, ✂ editing, ✔ deliveries. Days between shoots in the same place, and days with a stay expense, show as away. Click an entry to open the job.</p>
 <div class="cal">${wkHeads().map(d=>`<div class="dh">${d}</div>`).join('')}${cells}</div>
 ${list?`<ul class="ecl">${list}</ul>`:`<p class="hint">No work for ${esc(ecN)} in ${esc(mLabel(ecM))}.</p>`}`}
$('#ecal').addEventListener('change',e=>{if(e.target.id==='ecn'){ecN=e.target.value;drawEcal()}});
$('#ecal').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-ecopen')){ecOpen=!ecOpen;drawEcal();return}
 if(b.hasAttribute('data-adopen')){openAttDay();return}
 if(b.dataset.hol){const d=b.dataset.hol,h={...holOf()},cur=h[d],nm=prompt(cur?'Holiday name (clear it to remove this holiday)':'Holiday name, for everyone (e.g. Diwali, Republic Day)',cur||'Holiday');if(nm===null)return;if(nm.trim())h[d]=nm.trim();else delete h[d];await setHol(h);return}
 if(b.dataset.at){const mk={...attOf(ecN)},c=ATT[(ATT.indexOf(mk[b.dataset.at]||'')+1)%ATT.length];if(c)mk[b.dataset.at]=c;else delete mk[b.dataset.at];await setAtt(ecN,mk);return}
 if(b.id==='atfill'||b.id==='atclr'){const mk={...attOf(ecN)},t=today();
  if(b.id==='atclr'){for(const d of Object.keys(mk))if(d.startsWith(ecM))delete mk[d]}
  else{const[y,m]=ecM.split('-').map(Number);for(let i=1;i<=new Date(y,m,0).getDate();i++){const d=ecM+'-'+pad(i);if(d<=t&&!mk[d]&&new Date(y,m-1,i).getDay()!==0)mk[d]='P'}}
  await setAtt(ecN,mk);return}if(b.dataset.ecm){let[y,m]=ecM.split('-').map(Number);m+=+b.dataset.ecm;if(m<1){m=12;y--}if(m>12){m=1;y++}ecM=y+'-'+pad(m);drawEcal();return}if(b.dataset.dj)openJob(b.dataset.dj)});
/* Attendance for one day, for everyone at once: one save for all the people marked */
function adDraw(){const d=$('#adday').value||today(),ns=names(),hl=holOf();
 $('#adhol').textContent=hl[d]!==undefined?'Holiday for everyone: '+hl[d]+'. Anyone marked present works overtime.':'';
 $('#adlist').innerHTML=ns.length?ns.map(n=>{const c=attOf(n)[d]||'',sh=shoots.some(s=>shotOf(s)===n&&!isEdit(s)&&s.date&&(s.date===d||(['day','dayreel'].includes(basis(s,'shoot'))&&s.date<d&&daysBetween(s.date,d)<Math.ceil(num(s.shootDays)||1))));
  return `<label class="adr"><b>${esc(n)}</b><select data-an="${esc(n)}"><option value="">Not marked</option>${['P','L','H','O'].map(k=>`<option value="${k}"${c===k?' selected':''}>${ATL[k]}</option>`).join('')}</select><span class="hint">${sh&&!c?'Shoot day: counts as present already':''}</span></label>`}).join(''):'<p class="hint">No employees yet.</p>'}
function openAttDay(d){if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 $('#adday').value=d||today();adDraw();$('#addlg').showModal()}
$('#adday').addEventListener('change',adDraw);
$('#adall').addEventListener('click',()=>document.querySelectorAll('#adlist select').forEach(s=>s.value='P'));
$('#adnone').addEventListener('click',()=>document.querySelectorAll('#adlist select').forEach(s=>s.value=''));
$('#adfrm').addEventListener('submit',async e=>{e.preventDefault();const d=$('#adday').value;if(!d){toast('Pick a date');return}
 const nb={...business};let n=0;
 for(const s of document.querySelectorAll('#adlist select')){const who=s.dataset.an,mk={...attOf(who)},v=s.value;if((mk[d]||'')===v)continue;if(v)mk[d]=v;else delete mk[d];nb['att:'+who.toLowerCase()]=Object.keys(mk).length?JSON.stringify(mk):'';n++}
 if(!n){$('#addlg').close();toast('Nothing changed');return}
 if(await commit({meta:{base:metaBase(),mine:{business:nb,staff:[...staff],biz,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))}}})){$('#addlg').close();toast(`Attendance saved for ${fmt(d)} (${n} ${n===1?'person':'people'})`)}});
let spEdit=null;
/* work out what is owed as if a payment had not been made, without saving anything */
function withUndone(v,fn){if(!v)return fn(null,shoots,months);const s0=shoots,m0=months,ap=staffApply(v,-1);
 shoots=shoots.map(s=>{const j=ap.jobs.find(x=>x.id===s.id);return j?j.mine:s});months={...months};for(const[k,x]of Object.entries(ap.months)){if(x)months[k]=x;else delete months[k]}
 try{return fn(ap,s0,m0)}finally{shoots=s0;months=m0}}
function openStaffPay(n,edit){
 spEdit=edit||null;spDedOff=new Set();spDedAuto=!edit;$('#spdlg h3').textContent=edit?'Edit staff payment '+edit.no:'Pay staff';
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 const ns=names();if(!ns.length){toast('Add an employee in Settings first.');return}
 $('#spname').innerHTML=ns.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
 if(n&&ns.includes(n))$('#spname').value=n;
 $('#spamt').value='';$('#spdate').value=today();setAdjs([]);$('#spref').value='';$('#spnote').value='';$('#spno').value=nextPv();
 if(edit){$('#spname').value=edit.name;$('#spdate').value=edit.date;setAdjs(adjOf(edit));$('#spref').value=edit.ref||'';$('#spnote').value=edit.note||'';$('#spno').value=edit.no;$('#spmode').value=edit.mode||$('#spmode').value;}
 $('#spdoc').value=edit?(edit.file?edit.doc||'voucher':''):empInfo($('#spname').value).doc||'voucher';spitems();
 if(edit){$('#spamt').value='';if(Math.abs(spcalc()-edit.amount)>0.009){$('#spamt').value=String(edit.amount);spcalc()}}
 $('#spdlg').showModal();
}
/* several bonuses and deductions on one staff payment */
const adjRow=x=>`<div class="adjl"${x?.ded?` data-ded="${esc(x.ded)}" data-m="${esc(x.m||'')}"`:''}><select class="adk" aria-label="Add or deduct"><option value="+"${x&&x.amt<0?'':' selected'}>Add (bonus)</option><option value="-"${x&&x.amt<0?' selected':''}>Deduct</option></select><input class="ada" inputmode="decimal" aria-label="Amount" placeholder="Amount" value="${x&&x.amt?esc(String(Math.abs(x.amt))):''}"><input class="adn" aria-label="What it is for" placeholder="e.g. Festival bonus" value="${esc(x?.note||'')}"><button type="button" class="adx" aria-label="Remove this line">×</button></div>`;
const adjOf=v=>v.adjs?.length?v.adjs:num(v.adj)?[{amt:(/^\s*-/.test(String(v.adj))?-1:1)*num(v.adj),note:v.adjNote||''}]:[];
function spAdjs(){return [...document.querySelectorAll('#spadjs .adjl')].map(r=>({amt:r2(num(r.querySelector('.ada').value)*(r.querySelector('.adk').value==='-'?-1:1)),note:r.querySelector('.adn').value.trim(),...(r.dataset.ded?{ded:r.dataset.ded,m:r.dataset.m}:{})})).filter(x=>x.amt)}
/* Fixed deductions of an employee (PF, ESI, professional tax, TDS, loan…): empInfo(n).ded = [{name,type:'amt'|'pct',v,max}].
   They are taken from salary months only, as deduction lines tagged {ded:name,m:'YYYY-MM'} on the staff payment, once per month */
const dedOf=n=>{const d=empInfo(n).ded;return Array.isArray(d)?d.filter(x=>x&&x.name&&num(x.v)>0):[]};
const dedAmt=(x,base)=>{let a=x.type==='pct'?r2(base*num(x.v)/100):num(x.v);if(num(x.max)>0)a=Math.min(a,num(x.max));return r2(Math.max(0,a))};
const dedText=n=>dedOf(n).map(x=>x.name+' '+(x.type==='pct'?x.v+'%'+(num(x.max)?' up to '+inr(x.max):''):inr(x.v))).join(', ');
const dedDone=(n,m,nm,skip)=>staffPays.some(v=>v.id!==skip&&(v.name||'').toLowerCase()===(n||'').toLowerCase()&&adjOf(v).some(a=>a.ded===nm&&a.m===m));
let spDedOff=new Set(),spDedAuto=true;
/* keeps the deduction lines in step with the salary months that are ticked; other lines are left alone */
function spDedSync(){if(!spDedAuto)return;const n=$('#spname').value,ds=dedOf(n),want=[];
 if(ds.length)for(const x of spsel())if(x.k==='sal'){const m=x.id.split('|')[1],base=salAt(n,m);let left=base;
  for(const d of ds){if(spDedOff.has(d.name+'|'+m)||dedDone(n,m,d.name,spEdit?.id))continue;const a=Math.min(left,dedAmt(d,base));left=r2(left-a);if(a>0)want.push({amt:-a,note:d.name+' – '+mLabel(m),ded:d.name,m})}}
 const have=new Set();
 for(const r of document.querySelectorAll('#spadjs .adjl[data-ded]')){const k=r.dataset.ded+'|'+r.dataset.m;if(want.some(w=>w.ded+'|'+w.m===k))have.add(k);else r.remove()}
 const add=want.filter(w=>!have.has(w.ded+'|'+w.m));
 if(add.length){for(const r of document.querySelectorAll('#spadjs .adjl:not([data-ded])'))if(!r.querySelector('.ada').value&&!r.querySelector('.adn').value)r.remove();$('#spadjs').insertAdjacentHTML('beforeend',add.map(adjRow).join(''))}
 if(!$('#spadjs .adjl'))setAdjs([])}
const spAdjSum=()=>r2(spAdjs().reduce((a,x)=>a+x.amt,0));
function setAdjs(l){$('#spadjs').innerHTML=(l.length?l:[null]).map(adjRow).join('')}
$('#spadd').addEventListener('click',()=>{$('#spadjs').insertAdjacentHTML('beforeend',adjRow(null));$('#spadjs .adjl:last-child .ada').focus()});
$('#spadjs').addEventListener('click',e=>{const b=e.target.closest('.adx');if(!b)return;const rw=b.closest('.adjl');if(rw.dataset.ded)spDedOff.add(rw.dataset.ded+'|'+rw.dataset.m);rw.remove();if(!$('#spadjs .adjl'))setAdjs([]);spcalc()});
$('#spadjs').addEventListener('input',()=>spcalc());$('#spadjs').addEventListener('change',()=>spcalc());
const advBal=n=>r2(staffPays.filter(v=>(v.name||'').toLowerCase()===(n||'').toLowerCase()).flatMap(adjOf).filter(a=>/^advance/i.test(a.note||'')).reduce((a,x)=>a+num(x.amt),0));
const advTxt=n=>advBal(n)>0.009?` · advance ${inr(advBal(n))} to recover`:'';
function spAdvHint(){const n=$('#spname').value,b=advBal(n);$('#spadvh').hidden=!b;$('#spadvh').textContent=b?`${n} has ${inr(b)} of advance still to recover. “Recover advance” deducts it from this payment (change the amount to take only part).`:''}
const spAdvLine=(sign,note,amt)=>{const l=spAdjs().filter(x=>x.amt||x.note);setAdjs([...l,{amt:sign*amt,note}]);$('#spadjs .adjl:last-child .ada').focus();spcalc()};
$('#spadvg').addEventListener('click',()=>spAdvLine(1,'Advance given',0));
$('#spadvr').addEventListener('click',()=>{const b=advBal($('#spname').value);if(b<=0.009){toast('No advance to recover for '+$('#spname').value);return}spAdvLine(-1,'Advance recovered',b)});
const leaveOf=n=>{const pl=num(empInfo(n).pl);if(!pl)return null;const fy=fyOf(today());let t=0;for(const[d,v]of Object.entries(attOf(n)))if(fyOf(d)===fy)t+=v==='L'?1:v==='H'?0.5:0;return {pl,taken:t,left:r2(pl-t)}};
function spitems(){spAdvHint();
 $('#spamt').value='';
 const d=withUndone(spEdit&&spEdit.name===$('#spname').value?spEdit:null,()=>staffDue($('#spname').value)),was=x=>!spEdit||spEdit.items.some(o=>o.k===x.k&&(o.j?o.j===x.j:o.id===x.id));
 $('#spitems').innerHTML=d.length?d.map((x,i)=>`<label class="pick"><input type="checkbox" data-i="${i}"${was(x)?' checked':''}><span>${esc(x.label)}<b class="amt">${esc(inr(x.amt))}</b></span></label>`).join(''):'<p class="hint">Nothing unpaid for this person. You can still pay an advance or bonus using the lines below.</p>';
 $('#spitems').dataset.due=JSON.stringify(d);spcalc();
}
function spsel(){const d=JSON.parse($('#spitems').dataset.due||'[]');return [...document.querySelectorAll('#spitems input:checked')].map(e=>d[+e.dataset.i])}
function spcalc(){
 spDedSync();const s=spsel(),due=r2(s.reduce((a,x)=>a+x.amt,0)),adj=spAdjSum();
 const fin=Math.max(0,r2(due+adj)),part=$('#spamt').value.trim(),A=part?num(part):fin;
 $('#spamt').placeholder=fin?'Full amount: '+inr(fin):'Type the amount';
 paySum('#spsum',[['Final amount',fin],['Paying now',A],['Left to pay',Math.max(0,r2(fin-A))]]);
let left=r2(A-adj);const full=[],some=[];
 for(const x of s){if(left<=0.009)break;const a=Math.min(left,x.amt);left=r2(left-a);(a>=x.amt-0.009?full:some).push(a>=x.amt-0.009?x.label.split(' (')[0]:`${x.label.split(' (')[0]} (${inr(a)} of ${inr(x.amt)})`)}
 $('#spinfo').textContent=[full.length&&'Fully pays: '+full.join(', '),some.length&&'Part pays: '+some.join(', '),left>0.009&&`${inr(left)} more than selected is recorded as an advance.`].filter(Boolean).join(' · ')||(s.length?'':'Nothing selected: the amount is recorded as an advance or bonus.');
 return A;
}

$('#spamt').addEventListener('input',()=>spcalc());
$('#spitems').addEventListener('change',()=>{spDedAuto=true;spcalc()});
$('#spname').addEventListener('change',()=>{spDedAuto=true;spDedOff=new Set();$('#spdoc').value=empInfo($('#spname').value).doc||'voucher';spitems()});
/* which months a payment is for: the salary months in it, or else the month it was paid */
const spMonths=v=>{const m=[...new Set((v.items||[]).filter(x=>x.k==='sal').map(x=>x.id.split('|')[1]))].sort();return m.length?m:[mOf(v.date)]};
function slipPdf(v,logo,o={}){
 const b={...LDEF,...v.from},doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),tc=hexRgb(b.color),tint=pdfTint(b),e=v.emp||empInfo(v.name),ms=spMonths(v);
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95);doc.setFont('helvetica','bold');doc.setFontSize(11);
 let y=pdfTop(doc,b,logo,{title:'SALARY SLIP',size:22,y:52,h:86,ry:70,end:126,biz:v.biz,rows:[{t:doc.splitTextToSize(T(ms.map(mLabel).join(', ')),280),b:1,s:11}]});doc.setFont('helvetica','bold');doc.setFontSize(12);ink();doc.text(T(b.legal||v.biz),40,y);doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();
 doc.splitTextToSize(T((b.address||'').replace(/\s*\n\s*/g,', ')),W-80).slice(0,3).forEach(s=>{if(s){y+=13;doc.text(s,40,y)}});
 const L=[['Employee',v.name],['Designation',e.des],['Employee ID',e.eid],['PAN',e.pan],['Bank account',e.bank],['PF / UAN',e.uan],['Slip no',v.no],['Paid on',fmt(v.date)],['Paid by',v.mode+(v.ref?' · '+v.ref:'')]].filter(x=>x[1]),n=Math.ceil(L.length/2);
 doc.autoTable({startY:y+14,body:Array.from({length:n},(_,i)=>[...(L[i]||['','']),...(L[i+n]||['',''])].map(T)),theme:'grid',margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:5,lineColor:225,textColor:40},columnStyles:{0:{fontStyle:'bold',cellWidth:82},2:{fontStyle:'bold',cellWidth:82}}});
 let ern=(v.items||[]).map(x=>[x.label.split(' (part paid')[0]+(x.due&&x.amt<x.due-0.009?` (part payment, ${inr(r2(x.due-x.amt))} still due)`:''),x.amt,x.k]),ded=[];
 if(o.var){const jf=ern.filter(x=>x[2]==='shoot'||x[2]==='edit');if(jf.length)ern=[...ern.filter(x=>!(x[2]==='shoot'||x[2]==='edit')),[`Variable pay (job fees, ${jf.length} item${jf.length===1?'':'s'})`,r2(jf.reduce((a,x)=>a+x[1],0)),'var']]}
 for(const a of adjOf(v))(a.amt<0?ded:ern).push([a.note||(a.amt<0?'Deduction':'Bonus / other'),Math.abs(a.amt)]);
 const S=l=>r2(l.reduce((a,x)=>a+x[1],0)),c=x=>x?[T(x[0]),inr(x[1])]:['',''];
 doc.autoTable({startY:doc.lastAutoTable.finalY+14,head:[['Earnings','Amount','Deductions','Amount']],body:Array.from({length:Math.max(ern.length,ded.length,1)},(_,i)=>[...c(ern[i]),...c(ded[i])]),foot:[['Total earnings',inr(S(ern)),'Total deductions',inr(S(ded))]],theme:'grid',showFoot:'lastPage',margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:6,lineColor:225,textColor:40},headStyles:headCol(b,tc),footStyles:{fillColor:tint,textColor:[21,22,26],fontStyle:'bold'},columnStyles:{1:{halign:'right',cellWidth:78},2:{cellWidth:140},3:{halign:'right',cellWidth:78}},didParseCell:d=>{if(d.section!=='body'&&d.column.index%2)d.cell.styles.halign='right'}});
 y=doc.lastAutoTable.finalY+14;if(y>H-190){doc.addPage();y=50}
 doc.setFillColor(...tint);doc.roundedRect(40,y,W-80,54,6,6,'F');doc.setFont('helvetica','bold');doc.setFontSize(16);ink();doc.text('Net pay: INR '+inr(v.amount),56,y+24);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();doc.text(doc.splitTextToSize(T(amountWords(v.amount)),W-120)[0],56,y+41);y+=74;
 if(num(v.owed)>0.009){doc.text(T(`Still to be paid to ${v.name}: INR ${inr(v.owed)}`),40,y);y+=16}
 if(v.note)doc.splitTextToSize(T(v.note),W-80).forEach(s=>{doc.text(s,40,y);y+=13});
 y+=50;doc.setDrawColor(180);doc.line(W-200,y,W-40,y);sigDraw(doc,W-40,y-32,150,30);doc.setFontSize(9);grey();doc.text('Authorised signatory',W-40,y+14,{align:'right'});
 doc.setFontSize(8);doc.setTextColor(150);doc.text('This is a computer-generated salary slip.',W/2,H-24,{align:'center'});
 return doc}
/* asked with every export, for new and saved payments alike: what goes in, none of it required */
let exLast={var:false,work:false,att:false},exRes=null;
function askExport(kind,label){
 return new Promise(res=>{exRes=res;$('#exsub').textContent=label;$('#exvarl').classList.toggle('hide',kind!=='slip');
  $('#exvar').checked=exLast.var&&kind==='slip';$('#exwork').checked=exLast.work;$('#exatt').checked=exLast.att;$('#exdlg').showModal()})}
$('#exfrm').addEventListener('submit',e=>{e.preventDefault();const o={var:$('#exvar').checked&&!$('#exvarl').classList.contains('hide'),work:$('#exwork').checked,att:$('#exatt').checked};exLast=o;const r=exRes;exRes=null;$('#exdlg').close();r&&r(o)});
$('#exdlg').addEventListener('close',()=>{if(exRes){const r=exRes;exRes=null;r(null)}});
const exAny=o=>!!(o&&(o.var||o.work||o.att));
/* extra pages: the work done in each month of the payment, and the attendance */
function workPages(doc,v,o){
 const b={...LDEF,...v.from},tc=hexRgb(b.color),H=doc.internal.pageSize.getHeight(),ms=new Set(spMonths(v));
 for(const x of v.items||[])if(x.j){const s=shoots.find(y=>y.id===x.j);if(s?.date)ms.add(mOf(s.date))}
 const mk=attOf(v.name),head=headCol(b,tc),st={fontSize:9,cellPadding:4},tb=(y,h,b,w)=>{doc.autoTable({startY:y,head:[h],body:b,headStyles:head,styles:st,margin:{left:40,right:40},...(w?{tableWidth:w}:{})});return doc.lastAutoTable.finalY};
 doc.addPage();let y=50;doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(21,22,26);doc.text(T((o.work&&o.att?'Work and attendance':o.work?'Work done':'Attendance')+' · '+v.name),40,y);y+=12;
 for(const m of [...ms].sort()){
  const e=empDays(v.name,m),s=e.sum;if(y>H-140){doc.addPage();y=50}y+=18;
  doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(...inkCol(tc));doc.text(T(mLabel(m)),40,y);
  if(o.att){doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(95);doc.text(T(`Present ${s.present} · Leave ${s.leave} · Half days ${s.half} · Week off ${s.off} · Holidays ${s.hol} · Overtime days ${s.ot} · Working days ${workDays(v.name,m)}`),40,y+14);y+=14;
   const dl=[...new Set([...Object.keys(mk).filter(d=>d.startsWith(m)),...Object.keys(e.days).filter(d=>e.days[d].some(x=>x.c==='ecs'))])].sort();
   if(dl.length)y=tb(y+8,['Date','Attendance'],dl.map(d=>[fmt(d),mk[d]?ATL[mk[d]]:'Present (shoot day)'].map(T)),300)}
  if(o.work){const ds=Object.keys(e.days).sort();
   if(ds.length)y=tb(y+10,['Date','Work','Job','Place'],ds.flatMap(d=>e.days[d].map(x=>[fmt(d),x.w,x.nm,x.l||'-'].map(T))));
   else{doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(95);doc.text('No shoots or deliveries recorded this month.',40,y+(o.att?24:14));y+=o.att?24:14}}
  y+=8}
}
const staffPdf=(v,logo,o={})=>{const d=v.doc==='slip'?slipPdf(v,logo,o):voucherPdf(v,logo);if(o.work||o.att)workPages(d,v,o);return d};
function voucherPdf(v,logo){
 const b={...LDEF,...v.from},doc=pdfDoc(b),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),tc=hexRgb(b.color),tint=pdfTint(b);
 const ink=()=>doc.setTextColor(21,22,26),grey=()=>doc.setTextColor(95);
 let y=pdfTop(doc,b,logo,{title:'PAYMENT VOUCHER',size:22,y:52,h:86,ry:72,end:124,biz:v.biz,rows:[{l:'Voucher no',v:T(v.no)},{l:'Date',v:T(fmt(v.date))}]});doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...inkCol(tc));doc.text('PAID TO',40,y);doc.text('PAID BY',W/2+10,y);
 doc.setFontSize(10);ink();doc.text(T(v.name),40,y+15);doc.text(T(b.legal||v.biz),W/2+10,y+15);
 y+=44;doc.setFillColor(...tint);doc.roundedRect(40,y,W-80,62,6,6,'F');
 doc.setFont('helvetica','bold');doc.setFontSize(18);ink();doc.text('INR '+inr(v.amount),56,y+26);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();doc.text(doc.splitTextToSize(T(amountWords(v.amount)),W-200)[0],56,y+44);
 doc.text(T(`${v.mode}${v.ref?' · Ref: '+v.ref:''}`),W-56,y+26,{align:'right'});
 y+=82;
 const rows=v.items.map(x=>[T(x.label.split(' (part paid')[0]+(x.due&&x.amt<x.due-0.009?` (part payment, ${inr(r2(x.due-x.amt))} still due)`:'')),inr(x.amt)]);for(const a of adjOf(v))rows.push([T((a.amt<0?'Less: ':'Add: ')+(a.note||(a.amt>0?'Bonus / other':'Deduction'))),(a.amt<0?'-':'')+inr(Math.abs(a.amt))]);
 doc.autoTable({startY:y,head:[['Towards','Amount']],body:rows,margin:{left:40,right:40},styles:{fontSize:9.5,cellPadding:6},headStyles:headCol(b,tc),columnStyles:{1:{halign:'right',cellWidth:100}},didParseCell:c=>{if(c.section==='head'&&c.column.index===1)c.cell.styles.halign='right'},
  foot:[['Total paid',inr(v.amount)]],footStyles:{fillColor:tint,textColor:[21,22,26],fontStyle:'bold',halign:'right'}});
 y=doc.lastAutoTable.finalY+20;
 if(v.owed!=null){doc.setFont('helvetica','bold');doc.setFontSize(10);ink();doc.text(T(`Balance still owed to ${v.name}: INR ${inr(v.owed)}`),40,y);y+=18}
 if(v.note){doc.setFont('helvetica','normal');doc.setFontSize(9.5);grey();doc.splitTextToSize(T(v.note),W-80).forEach(s=>{doc.text(s,40,y);y+=13});y+=6}
 y+=50;doc.setDrawColor(180);doc.line(40,y,200,y);doc.line(W-200,y,W-40,y);sigDraw(doc,W-40,y-32,150,30);
 doc.setFontSize(9);grey();doc.text("Receiver's signature",40,y+14);doc.text('Authorised signatory',W-40,y+14,{align:'right'});
 doc.setFontSize(8);doc.setTextColor(150);doc.text(`${T(v.no)} · ${v.foot||'Staff payment voucher'}`,W/2,H-24,{align:'center'});
 return doc;
}
function staffApply(v,sign){
 const ch=new Map(),mset={};
 for(const x of v.items){
  if(x.k==='adv')continue;
  if(x.k==='sal'){const cur=months[x.id],f=salAt(v.name,x.id.split('|')[1]),got=r2((cur?.paid?num(cur.got||f):num(cur?.got))+sign*x.amt);
   mset[x.id]=got>=f-0.009?{paid:true,paidOn:v.date,got:String(got),by:me,voucher:v.no}:got>0.009?{paid:false,got:String(got),by:me,voucher:cur?.voucher||v.no}:null;continue}
  if(!ch.has(x.j)){const s=shoots.find(y=>y.id===x.j);if(s)ch.set(x.j,{base:s,mine:{...s}})}
  const c=ch.get(x.j);if(!c)continue;const m=c.mine,k=x.k;
  const paid=Math.max(0,r2(feePaid(m,k)+sign*x.amt)),full=paid>=num(m[k+'Fee'])-0.009;
  m[k+'PaidAmt']=paid?String(paid):'';m[k+'Paid']=full&&paid>0;m[k+'PaidOn']=sign>0?v.date:(paid?m[k+'PaidOn']:'');m[k+'Voucher']=sign>0?v.no:(paid?m[k+'Voucher']:'');
 }
 return {jobs:[...ch.entries()].map(([id,c])=>({id,base:c.base,mine:c.mine})),months:mset};
}
$('#spfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 const sel=spsel(),amount=spcalc(),no=$('#spno').value.trim()||nextPv(),name=$('#spname').value,adjs=spAdjs(),adj=spAdjSum();
 let left=r2(amount-adj);const items=[];
 for(const x of sel){if(left<=0.009)break;const a=r2(Math.min(left,x.amt));left=r2(left-a);items.push({...x,due:x.amt,amt:a})}
 if(left>0.009)items.push({k:'adv',amt:left,label:'Advance'});
 if(!(amount>0)){toast('Enter the amount you are paying');return}
 if(staffPays.some(r=>r.no===no&&r.id!==spEdit?.id)){toast('Voucher number '+no+' is already used');return}
 const v={id:uid(),no,date:$('#spdate').value||today(),name,amount,items,adjs,adj:adj?String(adj):'',adjNote:adjs.map(x=>x.note).filter(Boolean).join(', '),mode:$('#spmode').value,ref:$('#spref').value.trim(),note:$('#spnote').value.trim(),from:bizNow(),biz,by:me,created:Date.now(),...($('#spdoc').value==='slip'?{doc:'slip',emp:empInfo(name)}:{})};
 const old=spEdit;let jobs,mset;
 if(old){v.created=old.created;v.edited=Date.now();v.editedBy=me;v.history=[...(old.history||[]),{at:Date.now(),by:me,amount:old.amount,date:old.date,items:old.items.map(x=>x.label+': '+x.amt).join('; ')}];
  withUndone(old,(ap0,s0)=>{const ap2=staffApply(v,1),ids=new Set([...ap0.jobs.map(j=>j.id),...ap2.jobs.map(j=>j.id)]);jobs=[...ids].map(id=>({id,base:s0.find(s=>s.id===id),mine:(ap2.jobs.find(j=>j.id===id)||ap0.jobs.find(j=>j.id===id)).mine}));mset={...ap0.months,...ap2.months}})}
 else{const ap=staffApply(v,1);jobs=ap.jobs;mset=ap.months}
 $('#spgo').disabled=true;
 try{
  if(!await commit({jobs,monthsSet:mset,spay:{add:v,del:old?.id}}))return;spEdit=null;
  /* a salary slip doesn't list salary for months after its own as still to be paid */
  v.owed=r2(staffDue(name).filter(x=>!(v.doc==='slip'&&x.k==='sal'&&x.id.split('|')[1]>spMonths(v).at(-1))).reduce((a,x)=>a+x.amt,0));
  /* kept without a document too, for one made later */
  await commit({spay:{patch:{id:v.id,owed:v.owed}}});
  if($('#spdoc').value){
   await libs();v.file=((v.doc==='slip'?'Salary slip '+spMonths(v).join(' ')+' ':'')+v.no+' '+name).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
   const ox=await askExport(v.doc==='slip'?'slip':'voucher',(v.doc==='slip'?'Salary slip ':'Payment voucher ')+v.no+' · '+name);if(!ox){$('#spdlg').close();toast(`Paid ${name} ${inr(amount)} (${v.no}). No document made: use Voucher or Salary slip in the list.`);return}
   const sg=await askSig((v.doc==='slip'?'salary slip ':'staff payment ')+v.no);pdfSig=sg||null;
   let path;try{path=await saveLocal('staff-payments',v.file,staffPdf(v,await logoData(),ox).output('datauristring').split(',')[1])}finally{pdfSig=null}
   await commit({spay:{patch:{id:v.id,file:v.file,owed:v.owed,redo:false,...(sg?{signed:true}:{})}}});desk.shell.openPath(path).catch(()=>{});
  }
  $('#spdlg').close();toast(old?`Staff payment ${v.no} updated`:`Paid ${name} ${inr(amount)} (${v.no})`);
 }catch(err){toast('Could not save the payment: '+err.message)}
 finally{$('#spgo').disabled=false}
});
let spArmed=null;
function drawStaffPays(){
 const e=$('#spays'),l=staffPays.slice().sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no)).slice(0,30);
 e.innerHTML=`<div class="ch"><h2>Staff payments</h2><button type="button" class="primary" id="spnew">Pay staff</button></div>`+(l.length?`<div class="scroll"><table class="stack"><thead><tr><th>Voucher</th><th>Date</th><th>Paid to</th><th>For</th><th class="n">Amount</th><th></th></tr></thead><tbody>${l.map(v=>`<tr><td>${esc(v.no)}</td><td>${esc(fmt(v.date))}</td><td>${esc(v.name)}</td><td>${esc(v.items.map(x=>x.label.split(' · ')[0]).join(', ')||v.adjNote||'Adjustment')}</td><td class="n">${esc(inr(v.amount))}</td><td class="ta">${v.file?'':`<button type="button" class="sm primary" data-vk="${v.doc||'voucher'}" data-id="${esc(v.id)}">Make PDF</button>`}<button type="button" class="sm" data-vk="voucher" data-id="${esc(v.id)}">Voucher</button><button type="button" class="sm" data-vk="slip" data-id="${esc(v.id)}">Salary slip</button><button type="button" class="sm" data-ve="${esc(v.id)}">Edit</button><button type="button" class="sm ghost" data-vd="${esc(v.id)}">${spArmed===v.id?'Tap again':'Undo'}</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No staff payments yet.</p>');
}
/* a voucher or a salary slip for any past staff payment, whichever was made at the time */
async function printPay(v,kind){
 const ox=await askExport(kind,(kind==='slip'?'Salary slip ':'Payment voucher ')+v.no+' · '+v.name);if(!ox)return;
 if(!exAny(ox)&&v.file&&(v.doc||'voucher')===kind){const p=await docPath('staff-payments',v.file);if(p){await desk.shell.openPath(p);toast('Opened in Preview. Press ⌘P to print.');return}}
 const slip=kind==='slip',x={...v,doc:slip?'slip':undefined,...(slip?{emp:v.emp||empInfo(v.name)}:{})};
 /* a slip doesn't list salary for months after its own as still to be paid */
 if(slip&&v.doc!=='slip')x.owed=r2(staffDue(v.name).filter(d=>!(d.k==='sal'&&d.id.split('|')[1]>spMonths(v).at(-1))).reduce((a,d)=>a+d.amt,0));
 const what=slip?'salary slip':'payment voucher';
 await libs();const sg=await askSig(what+' '+v.no);if(sg===false)return;pdfSig=sg||null;
 let pdf;try{pdf=staffPdf(x,await logoData(),ox)}finally{pdfSig=null}
 const name=((slip?'Salary slip '+spMonths(v).join(' ')+' ':'')+v.no+' '+v.name+(exAny(ox)?' with details':'')).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
 await showPreview(pdf,`${v.no} · ${v.name} · ${what}`,async()=>{try{const path=await saveLocal('staff-payments',name,pdf.output('datauristring').split(',')[1]);
   if(!v.file&&!exAny(ox))await commit({spay:{patch:{id:v.id,file:name,...(slip?{doc:'slip',emp:x.emp,owed:x.owed}:{}),...(sg?{signed:true}:{})}}});
   if($('#pidlg').open)drawPaid();drawStaffPays();await desk.shell.openPath(path);toast('Saved in staff-payments')}catch(err){toast('Could not save: '+err.message)}},'Print from Preview with ⌘P, or save a copy with your other payment documents.');
}
/* a payment voucher for a business expense (rent, equipment, software...): the number is kept on the expense, the PDF is made on demand */
async function costVoucher(c){
 if(!c)return;
 if(c.vfile){const p=await docPath('expense-vouchers',c.vfile);if(p){await desk.shell.openPath(p);toast('Opened in Preview. Press ⌘P to print.');return}}
 const pbl=c.payable&&payables.find(x=>x.id===c.payable),no=c.vno||nextPv();
 const v={no,date:c.date,name:pbl?.vendor||c.desc||c.cat,biz,from:c.vfrom||bizNow(),amount:c.amount,mode:c.mode||'',ref:'',foot:'Payment voucher',
  items:[{label:c.cat+(c.desc&&c.desc!==(pbl?.vendor||'')?' – '+c.desc:''),amt:num(c.amount)}]};
 await libs();const sg=await askSig('payment voucher '+no);if(sg===false)return;pdfSig=sg||null;
 let pdf;try{pdf=voucherPdf(v,await logoData())}finally{pdfSig=null}
 const name=(no+' '+v.name).replace(/[^\w\- ]+/g,'').replace(/\s+/g,'-')+'.pdf';
 await showPreview(pdf,`${no} · ${v.name} · payment voucher`,async()=>{try{const path=await saveLocal('expense-vouchers',name,pdf.output('datauristring').split(',')[1]);
   if(!c.vfile)await commit({cost:{patch:{id:c.id,vno:no,vfile:name,vfrom:v.from}}});
   if($('#pidlg').open)drawPaid();if(typeof drawDash==='function')drawDash();await desk.shell.openPath(path);toast('Saved in expense-vouchers')}catch(err){toast('Could not save: '+err.message)}},'Print from Preview with ⌘P, or save a copy with your other payment documents.');
}
$('#spays').addEventListener('click',async e=>{
 if(e.target.closest('#spnew'))return openStaffPay();
 const b=e.target.closest('button[data-vk],button[data-vd],button[data-ve]');if(!b)return;const v=staffPays.find(x=>x.id===(b.dataset.id||b.dataset.vd||b.dataset.ve));if(!v)return;
 if(b.dataset.ve)return openStaffPay(v.name,v);
 if(b.dataset.vk){try{await printPay(v,b.dataset.vk)}catch(err){toast('Could not make the PDF: '+err.message)}return}
 if(spArmed!==v.id){spArmed=v.id;drawStaffPays();setTimeout(()=>{if(spArmed===v.id){spArmed=null;drawStaffPays()}},4000);return}
 spArmed=null;const ap=staffApply(v,-1);
 if(await commit({jobs:ap.jobs,monthsSet:ap.months,spay:{del:v.id}}))toast('Staff payment undone');
});
$('#team').addEventListener('click',e=>{const b=e.target.closest('button[data-pay]');if(b)return openStaffPay(b.dataset.pay);const m=e.target.closest('button[data-emp]');if(m)openEmployees(m.dataset.emp)});

