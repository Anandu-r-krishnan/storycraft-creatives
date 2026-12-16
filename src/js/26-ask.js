/* ---------- ask how far back a rate change applies ---------- */
let scRes=null;
function askScope({title,text,opts,kind,def,label,always,client}){
 return new Promise(res=>{scRes=res;raiseSlot('#scrb',client);$('#sct').textContent=title;$('#scx').textContent=text||'';
  $('#sco').innerHTML=opts.map(([v,l],i)=>`<label class="chk"><input type="radio" name="scope" value="${v}"${i===0?' checked':''}> ${esc(l)}</label>`).join('');
  $('#scd').type=kind||'date';$('#scd').value=def||'';monthUI($('#scd'));$('#scdt').textContent=label??'From';
  const tg=()=>{const v=document.querySelector('#sco input:checked')?.value,w=opts.find(o=>o[0]===v)?.[2]||'';$('#scw').textContent=w;$('#scw').classList.toggle('hide',!w);$('#scdl').classList.toggle('hide',!always&&v!=='from');if(v==='from')setTimeout(()=>$('#scd').focus(),0)};tg();$('#sco').onchange=tg;
  $('#scdlg').showModal()})}
$('#scfrm').addEventListener('submit',e=>{e.preventDefault();const r={mode:document.querySelector('#sco input:checked')?.value,from:$('#scd').value};const f=scRes;scRes=null;$('#scdlg').close();f?.(r)});
/* the box may already be open again with the next question when this arrives; that question must not be cancelled */
$('#scdlg').addEventListener('close',()=>{if(scRes&&!$('#scdlg').open){const f=scRes;scRes=null;f(null)}});
function reprice(s,p){const b=p.bill,rt=num(p.rate),n=(s.reels||[]).length,x=b==='fixed'||b==='day'?tierExtra(p.incl,p.extra,n):0,tier=!!(num(p.incl)||num(p.extra)),amt=b==='reel'?r2(rt*n):b==='day'?r2(rt*(num(s.days)||1)+x):r2(rt+x);return {...s,bill:b,rate:b==='fixed'&&!tier?'':p.rate,incl:tier?p.incl:'',extra:tier?p.extra:'',amount:String(amt),pay:statusOf(num(s.got),jobTotal({...s,bill:b,amount:String(amt)}))}}
/* Employee rates: business['rates:<name>'] holds a JSON list of {from,day,reel,fixed} (from = YYYY-MM-DD, '' = from the start).
   business['rate:<name>']='basis:rate' is the older single default; it is still read when there is no list, and kept up to date for older copies of the app. */
const RK=['day','reel','fixed'],RNAME={day:'a day',reel:'a reel',fixed:'a job'};
function empHist(n){const k=(n||'').toLowerCase();let h=[];try{h=JSON.parse(business['rates:'+k]||'[]')}catch(e){h=[]}
 if(!Array.isArray(h)||!h.length){const[b,r]=(business['rate:'+k]||'').split(':');h=RK.includes(b)&&r?[{from:'',[b]:r}]:[]}
 return h.filter(x=>x&&typeof x==='object').sort((a,b)=>(a.from||'').localeCompare(b.from||''))}
function ratesAt(h,d){const day=d||today();let o=h[0]||{};for(const x of h)if((x.from||'')<=day)o=x;return {day:o.day||'',reel:o.reel||'',fixed:o.fixed||''}}
const empRates=(n,d)=>ratesAt(empHist(n),d);
const ratesText=r=>RK.filter(k=>r&&r[k]).map(k=>`${r[k]} ${RNAME[k]}`).join(', ');
function pickBasis(n,k,d){const r=empRates(n,d),b=(k==='shoot'?['day','fixed','reel']:['reel','fixed','day']).find(x=>r[x]);return b||(salOf(n)?'salary':'')}
/* reprice an employee's fee on one job with new rates, keeping the job's pay type; paid=true also changes fees already paid */
function restaff(s,n,rt,paid){const m=JSON.parse(JSON.stringify(s));let ch=false;
 for(const k of ['shoot','edit']){const who=k==='shoot'?shotOf(s):editOf(s),on=k==='shoot'?staffShot(s)&&!isEdit(s):staffEdit(s),b=basis(s,k);
  if(!on||who.toLowerCase()!==n.toLowerCase()||b==='salary'||(!paid&&feePaid(s,k)))continue;
  const nr=(s.reels||[]).length,dy=num(s[k+'Days'])||1;let fee=null,rate=s[k+'Rate']||'',rr=s[k+'ReelRate']||'';
  if(b==='fixed'&&rt.fixed)fee=r2(num(rt.fixed));
  else if((b==='day'||b==='reel')&&rt[b]){rate=rt[b];fee=r2(num(rate)*(b==='day'?dy:nr))}
  else if(b==='dayreel'&&(rt.day||rt.reel)){rate=rt.day||rate;rr=rt.reel||rr;fee=r2(num(rate)*dy+num(rr)*nr)}
  if(fee===null||(num(s[k+'Fee'])===fee&&rate===(s[k+'Rate']||'')&&rr===(s[k+'ReelRate']||'')))continue;
  if(b!=='fixed')m[k+'Rate']=rate;if(b==='dayreel')m[k+'ReelRate']=rr;m[k+'Fee']=String(fee);
  const pd=feePaid(s,k);if(pd&&fee>pd+0.009){m[k+'Paid']=false;m[k+'PaidAmt']=String(pd)}
  ch=true}
 return ch?m:null}

/* Client default rates: profile.rateHist holds a JSON list of {from,bill,rate,incl,extra} so jobs keep the rate of their date. */
function cHist(p){let h=[];try{h=JSON.parse(p?.rateHist||'[]')}catch(e){h=[]}return Array.isArray(h)?h.filter(x=>x&&x.bill).sort((a,b)=>(a.from||'').localeCompare(b.from||'')):[]}
function profAt(p,d){const h=cHist(p);if(!p||!h.length||!p.bill||p.bill==='monthly')return p;const day=d||today();let o=h[0];for(const x of h)if((x.from||'')<=day)o=x;return o.bill==='monthly'?p:{...p,bill:o.bill,rate:o.rate||'',incl:o.incl||'',extra:o.extra||''}}

