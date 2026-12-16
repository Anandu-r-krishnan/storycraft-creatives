{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const pd=s=>{const[y,m,d]=(s||'').split('-').map(Number);return y?new Date(y,m-1,d):null};
const fmtSeen=new Map();
const fmt=s=>{let t=fmtSeen.get(s);if(t===undefined){const d=pd(s);t=d?d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';fmtSeen.set(s,t)}return t};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>parseFloat(String(v||'').replace(/[^\d.]/g,''))||0;
const payOf=s=>s.pay||'Unpaid';
const payCls={'Paid':'paid','Advance paid':'part','Unpaid':'unpaid'};
const isEdit=s=>s.work==='edit';
const isShootOnly=s=>s.work==='shootonly';
const shotOf=s=>isEdit(s)?'Client':((s.shotBy||'').trim()||'Me');
const editOf=s=>isShootOnly(s)?'':((s.editedBy||'').trim()||'Me');
const staffShot=s=>!['Me','Client'].includes(shotOf(s));
const staffEdit=s=>!['','Me'].includes(editOf(s));
const basis=(s,k)=>s[k+'Basis']||'fixed';
const feePaid=(s,k)=>num(s[k+'PaidAmt'])||(s[k+'Paid']?num(s[k+'Fee']):0);
const feeOwed=(s,k)=>basis(s,k)==='salary'?0:Math.max(0,Math.round((num(s[k+'Fee'])-feePaid(s,k))*100)/100);
const salRem=(n,m)=>{const v=months[skey(n,m)],f=salAt(n,m);return v?.paid?0:Math.max(0,f-num(v?.got))};
const staffOwed=s=>(staffShot(s)?feeOwed(s,'shoot'):0)+(staffEdit(s)?feeOwed(s,'edit'):0);
function payDesc(s,k){const b=basis(s,k),r=s[k+'Rate'];if(b==='salary')return 'monthly salary';if(b==='dayreel')return `${r||0} × ${s[k+'Days']||1} days + ${s[k+'ReelRate']||0} × ${(s.reels||[]).length} ${itemWord(s.reels)} = ${s[k+'Fee']}`;if(b==='reel'&&r)return `${r} × ${(s.reels||[]).length} ${itemWord(s.reels)} = ${s[k+'Fee']}`;if(b==='day'&&r)return `${r} × ${s[k+'Days']||1} days = ${s[k+'Fee']}`;return s[k+'Fee']?'fee '+s[k+'Fee']:''}
const salOf=n=>salaries.find(x=>x.name.toLowerCase()===(n||'').toLowerCase());
/* salary type (employee settings): fixed every month, or the rate × days present that month (attendance register) */
const salPerDay=n=>empInfo(n).sb==='days';
const salRate=n=>{const s=salOf(n);return s?feeAt(s,today().slice(0,7)):0};
const salDiv=n=>empInfo(n).sb==='div';
/* working days of a month: every day except the weekly off (Sunday by default) and days marked Week off */
function workDays(n,m){const[y,mo]=m.split('-').map(Number),wo=empInfo(n).wo||'sun',mk=attOf(n);let c=0;
 for(let i=1;i<=new Date(y,mo,0).getDate();i++){const g=new Date(y,mo-1,i).getDay(),off=wo==='sun'?g===0:wo==='satsun'?g===0||g===6:false;if(!off&&mk[m+'-'+pad(i)]!=='O')c++}return c}
const otOn=n=>empInfo(n).otp!=='no';
const salAt=(n,m)=>{m=m||today().slice(0,7);const f=feeAt(salOf(n),m);const fixed=!salPerDay(n)&&!salDiv(n);if(fixed&&!otOn(n))return f;const s=empDays(n,m).sum,ot=otOn(n)?s.ot:0;if(fixed)return r2(f+f/Math.max(1,workDays(n,m))*ot);return salPerDay(n)?r2(f*(s.present+ot)):r2(Math.min(f,f/Math.max(1,workDays(n,m))*s.present)+f/Math.max(1,workDays(n,m))*ot)};
const skey=(n,m)=>'staff:'+n.toLowerCase()+'|'+m;
const bill=s=>s.bill||'fixed';
const isMonthly=s=>bill(s)==='monthly';
const expTotal=s=>(s.expenses||[]).reduce((a,e)=>a+num(e.amount),0);
/* A discount belongs to a bill, not to a job: bill.disc={k:'pct' or 'amt',v:what was typed,amt:the discount before GST,by:{job or plan month: its share}}.
   What a client owes is worked out from jobs and plan months, so the share is taken off there, as long as that bill counts. A cancelled bill gives the full price back */
const discAt=(b,k)=>num(b?.disc?.by?.[k]);
const jobDisc=s=>isMonthly(s)?0:Math.min(num(s.amount),discAt(billedIn(s.id,'services'),s.id));
const jobTotal=s=>(isMonthly(s)?0:r2(num(s.amount)-jobDisc(s)))+expTotal(s);
const reelVal=(s,r)=>isMonthly(s)?0:jobDisc(s)?r2((num(s.amount)-jobDisc(s))/Math.max(1,(s.reels||[]).length)):bill(s)==='reel'&&num(s.rate)?num(s.rate):Math.round(num(s.amount)/Math.max(1,(s.reels||[]).length)*100)/100;
const statusOf=(got,total)=>total>0&&got>=total-0.009?'Paid':got>0.009?'Advance paid':'Unpaid';
const jobDue=s=>jobTotal(s)>0&&payOf(s)!=='Paid';
/* the jobs of each client, looked up many times in one redraw. Made again when the list of jobs changes */
let jix=null;
function jobIx(){if(jix&&jix.of===shoots&&jix.n===shoots.length)return jix;const m=new Map(),id=new Map();for(const s of shoots){id.set(s.id,s);const k=(s.client||'').trim().toLowerCase(),l=m.get(k);if(l)l.push(s);else m.set(k,[s])}return jix={of:shoots,n:shoots.length,m,id}}
const jobsOf=c=>jobIx().m.get((c||'').trim().toLowerCase())||[];
/* every bill a job is or was on, the one that counts first */
const billsOf=id=>invoices.filter(i=>(i.jobIds||[]).includes(id)).sort((a,b)=>live(b)-live(a)||(b.date+b.no).localeCompare(a.date+a.no));
const jobById=id=>jobIx().id.get(id);
let pix=null;
const profOf=c=>{if(!pix||pix.of!==profiles||pix.n!==profiles.length){pix={of:profiles,n:profiles.length,m:new Map()};for(const p of profiles){const k=(p.name||'').trim().toLowerCase();if(!pix.m.has(k))pix.m.set(k,p)}}return pix.m.get((c||'').trim().toLowerCase())};
function allPlans(){const out=[],seen=new Set();for(const p of profiles)if(p.bill==='monthly'&&p.name){out.push({client:p.name,fee:p.fee||'',from:p.from||today().slice(0,7),to:p.to||'',pause:p.pause||'',fees:p.fees||'',pid:p.id});seen.add(p.name.toLowerCase())}for(const p of plans)if(!seen.has(p.client.toLowerCase()))out.push(p);return out}
const parseFees=t=>(t||'').split(';').filter(Boolean).map(x=>x.split(':')).filter(x=>x.length===2).sort((a,b)=>a[0].localeCompare(b[0]));
function feeAt(p,m){if(!p)return 0;const h=parseFees(p.fees);if(!h.length)return num(p.fee);let f=h[0][1];for(const[a,v]of h)if(a<=m)f=v;return num(f)}
/* the fee of a client's plan month after the discount of its bill. Bills are made from feeAt, and salaries use it too */
const feeDue=(p,m)=>{const k=mkey(p.client,m);return r2(Math.max(0,feeAt(p,m)-discAt(monthBilled(k),k)))};
const planOf=c=>allPlans().find(p=>p.client.toLowerCase()===(c||'').trim().toLowerCase());
const mkey=(c,m)=>c.toLowerCase()+'|'+m;
const mLabel=m=>pd(m+'-01').toLocaleDateString(undefined,{month:'long',year:'numeric'});
function monthsOf(p){const out=[],now=today().slice(0,7),end=p.to&&p.to<now?p.to:now,ps=(p.pause||'').split(',');let [y,m]=(p.from||now).split('-').map(Number);for(let i=0;i<240;i++){const k=y+'-'+pad(m);if(k>end)break;if(!ps.includes(k))out.push(k);if(++m>12){m=1;y++}}
 if(p.client)for(const k of billedAhead(p.client,end))if((!p.to||k<=p.to)&&k>=(p.from||'')&&!ps.includes(k))out.push(k);return out}
/* months after m that are already on a bill (billed in advance) */
const billedAhead=(c,m)=>[...new Set(invoices.filter(live).flatMap(i=>i.monthKeys||[]))].filter(k=>k.startsWith(mkey(c,''))).map(k=>k.split('|')[1]).filter(k=>k>m).sort();
/* a plan month is owed from the day its bill is due to be made (client's setting, else Settings), or from the bill once there is one.
   With "No reminder" there is no such day, so it is owed from the 1st */
const planOwedFrom=(p,m)=>monthBilled(mkey(p.client,m))?.date||planBillDay(profOf(p.client),m)||m+'-01';
/* a plan month is receivable only once its bill exists (or money was already taken for it). Until then the Due page reminds you to create the bill */
const planOwed=(p,m)=>{const k=mkey(p.client,m),v=months[k];return monthBilled(k)||v?.paid||num(v?.got)>0?planOwedFrom(p,m)<=today():false};
const dueMonths=()=>allPlans().flatMap(p=>monthsOf(p).filter(m=>!months[mkey(p.client,m)]?.paid&&planOwed(p,m)).map(m=>({p,m})));
function billText(s){const r=num(s.rate);if(isMonthly(s))return 'Monthly plan';if(bill(s)==='reel'&&r)return `Per ${itemWord(s.reels,1)} ${s.rate} × ${(s.reels||[]).length} = ${s.amount}`;if(num(s.extra)&&(bill(s)==='day'||bill(s)==='fixed'))return `${bill(s)==='day'?`Per day ${s.rate} × ${s.days||1}`:`Package ${s.rate}`} for ${num(s.incl)} ${itemWord(s.reels,num(s.incl))} + ${s.extra} per extra ${itemWord(s.reels,1)} = ${s.amount}`;if(bill(s)==='day'&&r)return `Per day ${s.rate} × ${s.days||1} = ${s.amount}`;return s.amount?'Amount '+s.amount:''}
const addDays=(d,n)=>{const x=pd(d);if(!x)return '';x.setDate(x.getDate()+(+n||0));return iso(x)};
const daysBetween=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const dueOf=s=>s.due||(s.date?addDays(s.date,B().dueDays):'');
const reelDue=(s,r)=>r.due||dueOf(s);
const revCount=r=>{const n=(r.revs||[]).length,f=num(B().revFree);return {n,charge:Math.max(0,n-f),pend:(r.revs||[]).filter(v=>!v.done).length}};
const revOnFor=c=>!!B().revOn&&!profOf(c)?.noRevs;
const revWords=r=>{const c=revCount(r);return c.n?`, ${c.n} revision${c.n===1?'':'s'}${c.charge?` (${c.charge} chargeable)`:''}`:''};
const nextDue=s=>(s.reels||[]).filter(r=>!r.delivered).map(r=>reelDue(s,r)).sort()[0]||dueOf(s);
const doneOf=s=>{const r=s.reels||[];if(s.doneOn)return s.doneOn;if(r.length&&r.every(x=>x.delivered))return r.map(x=>x.delivered).sort().pop();return ''};
const isDone=s=>!!doneOf(s);
/* GST paid on a bill that was cancelled, credited or deleted later goes back to being client credit */
const clientCredit=c=>r2(receipts.filter(r=>(r.client||'').toLowerCase()===(c||'').toLowerCase()).flatMap(r=>r.allocs||[]).filter(a=>a.k==='cr'||a.k==='gst'&&!invoices.some(i=>i.id===a.id&&live(i))).reduce((a,x)=>a+Number(x.amt||0),0));
/* GST (and round-off) on tax invoices that the client still owes, when Settings says you are registered. Jobs and plan months hold
   amounts before GST, so it is kept per bill and settled by receipt lines {k:'gst',id:<bill id>}. skip: a receipt being edited */
const billGst=i=>r2(num(i.cgst)+num(i.sgst)+num(i.igst)+(Number(i.round)||0));
let gix=null;
function gstIx(skip){const on=!!B().gstReg;if(!skip&&gix&&gix.i===invoices&&gix.r===receipts&&gix.n===invoices.length+receipts.length&&gix.on===on)return gix;
 const paid={},m=new Map(),by=new Map();
 if(on){for(const r of receipts)if(r.id!==skip)for(const a of r.allocs||[])if(a.k==='gst')paid[a.id]=(paid[a.id]||0)+num(a.amt);
  /* a bill with no job or month in the app (imported) has no GST left to pay once what it says is still due is covered */
  for(const i of invoices)if(live(i)&&i.tax){const own=(i.jobIds||[]).length+(i.monthKeys||[]).length,g=own?billGst(i):Math.min(billGst(i),num(i.balance)),x={i,due:r2(g-(paid[i.id]||0)),got:r2(paid[i.id]||0)},k=(i.client||'').trim().toLowerCase();m.set(i.id,x);if(by.has(k))by.get(k).push(x);else by.set(k,[x])}}
 const x={i:invoices,r:receipts,n:invoices.length+receipts.length,on,m,by};if(!skip)gix=x;return x}
function gstOpen(c,skip){const x=gstIx(skip);return (c?x.by.get(c.trim().toLowerCase())||[]:[...x.m.values()]).filter(y=>y.due>0.009)}
const lst=k=>(B()[k]||'').split('\n').map(x=>x.trim()).filter(Boolean);
const optList=(k,cur)=>{const l=lst(k);if(cur&&!l.includes(cur))l.push(cur);return l.map(o=>`<option>${esc(o)}</option>`).join('')};
const workLabel=s=>isEdit(s)?'Edit only':isShootOnly(s)?'Shoot only':'Shoot + edit';
const LS='pp.folder',BIZ='StoryCraft Creatives';
let quotes=[],payables=[];
let leads=[],touches=[];
let desk=null,fs=null,folder=null,ready=false,lastM=0,shoots=[],staff=[],biz='StoryCraft Creatives',queue=Promise.resolve(),me='This Mac',notes=[],formBase=null,lastRaw={},receipts=[],staffPays=[],costs=[],view='dash',plans=[],salaries=[],profiles=[],invoices=[],business={},months={},filter='all',editId=null,armed=null,busy=false;

/* act: [button text, what it does]. With a button the message stays 10 seconds */
function toast(t,act){const e=$('#toast');e.innerHTML=strike(String(t));if(act){const b=document.createElement('button');b.type='button';b.className='sm';b.textContent=act[0];b.addEventListener('click',()=>{e.style.display='none';act[1]()});e.append(b)}toastUp(e);clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',act?10000:3500)}
/* a window makes everything outside it unreachable, so the message goes into the window on top, and back to the page when that window closes */
function toastUp(e){let l=[];try{l=[...document.querySelectorAll('dialog:modal')]}catch(x){}const to=l.find(d=>d.contains(document.activeElement))||l.pop()||document.body;if(e.parentElement!==to)to.append(e);e.style.display='block';if(e.showPopover)try{if(e.matches(':popover-open'))e.hidePopover();e.showPopover()}catch(x){}}
document.addEventListener('close',ev=>{const e=$('#toast');if(e.parentElement===ev.target){document.body.append(e);if(e.style.display==='block')toastUp(e)}},true);
const status=t=>$('#status').textContent=t;
/* month fields show "December 2026" (two drop-downs) instead of 2026-12; the input keeps the YYYY-MM value */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const VDESC=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
function monthUI(el){
 if(!el)return;
 if(!el._mw){
  const w=document.createElement('span');w.className='mpick';
  const ms=document.createElement('select'),ys=document.createElement('select');
  const lab=el.getAttribute('aria-label')||el.closest('label')?.firstChild?.textContent?.trim()||'Month';
  ms.setAttribute('aria-label',lab+' – month');ys.setAttribute('aria-label',lab+' – year');
  ms.innerHTML='<option value="">Month</option>'+MONTHS.map((m,i)=>`<option value="${pad(i+1)}">${m}</option>`).join('');
  w.append(ms,ys);el.after(w);el._mw={w,ms,ys};
  const paint=()=>{const v=VDESC.get.call(el)||'',[y,m]=/^\d{4}-\d{2}$/.test(v)?v.split('-'):['',''],cy=new Date().getFullYear(),lo=Math.min(cy-6,+y||cy),hi=Math.max(cy+3,+y||cy),keep=ys.value;
   let o='<option value="">Year</option>';for(let i=hi;i>=lo;i--)o+=`<option>${i}</option>`;ys.innerHTML=o;ms.value=m;ys.value=y||(m?'':keep)};
  el._mw.paint=paint;
  Object.defineProperty(el,'value',{configurable:true,get(){return VDESC.get.call(el)},set(v){VDESC.set.call(el,v??'');paint()}});
  const ch=()=>{let y=ys.value,m=ms.value;if(m&&!y){y=String(new Date().getFullYear());ys.value=y}VDESC.set.call(el,y&&m?y+'-'+m:'');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
  ms.addEventListener('change',ch);ys.addEventListener('change',ch);
 }
 const on=(el.getAttribute('type')||'').toLowerCase()==='month';el._mw.w.hidden=!on;el.style.display=on?'none':'';el._mw.paint();
}

