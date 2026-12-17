/* ---------- employees (managed from Team & pay) ---------- */
let eCur=null,eArm=null;
/* business['emp:<name>'] holds a JSON {doc,des,eid,pan,bank,uan}: what a salary slip prints, and which document the person gets */
const EK=['doc','des','eid','pan','bank','uan','pay','payd','sb','wo','otp','pl'];
/* job fees (per reel, per day, per job) can be due once a month on a fixed day: the month after the work */
const payDue=(n,d)=>{const i=empInfo(n);if(!['month','sal'].includes(i.pay)||!d)return '';const day=Math.min(28,Math.max(1,+i.payd||5));return addMonths(d.slice(0,7)+'-01',1).slice(0,7)+'-'+pad(day)};
const empInfo=n=>{try{return JSON.parse(business['emp:'+(n||'').toLowerCase()]||'{}')||{}}catch(e){return {}}};
function drawEmps(){const ns=staff.slice().sort((a,b)=>a.localeCompare(b));
 $('#emps').innerHTML=ns.length?ns.map(n=>{const r=ratesText(empRates(n)),sl=salOf(n),h=empHist(n).length+Math.max(0,parseFees(sl?.fees).length-1);
  return `<li><span><b>${esc(n)}</b> <span class="hint">${esc([r,sl&&(salPerDay(n)?`${inr(salRate(n))} per day present`:salDiv(n)?`salary ${inr(salRate(n))} a month, by days present`:`salary ${inr(salAt(n))} a month`)].filter(Boolean).join(' · ')||'No rates yet')}${h>1?` · ${h} rate changes kept`:''}${dedOf(n).length?' · deducts '+esc(dedText(n)):''}${advTxt(n)}${(lv=>lv?` · leave left ${lv.left} of ${lv.pl}`:'')(leaveOf(n))}</span></span><span class="acts"><button type="button" data-ee="${esc(n)}">Edit</button></span></li>`}).join(''):'<li><span class="hint">No employees yet. Add the people who shoot or edit for you, with their rates.</span></li>'}
function editEmp(n){eCur=n||'';eArm=null;const r=n?empRates(n):{},sl=n?salOf(n):null;
 /* switching to another employee with unsaved changes asks first */
 if(dirty($('#edlg'))&&!confirm(ASK))return;
 queueMicrotask(()=>rebase($('#edlg')));
 $('#efrm').classList.remove('hide');$('#eleg').textContent=n?'Edit '+n:'New employee';
 $('#enew').value=n||'';$('#eday').value=r.day||'';$('#ereel').value=r.reel||'';$('#efix').value=r.fixed||'';
 $('#esal').value=sl?String(salRate(n)):'';$('#efrom').value=sl?.from||today().slice(0,7);$('#efroml').classList.toggle('hide',!!sl);
 {const i=n?empInfo(n):{};for(const k of EK)$('#e'+k).value=i[k]||(k==='doc'?'voucher':'');$('#eded').innerHTML=(Array.isArray(i.ded)?i.ded:[]).map(dedRow).join('');$('#epaydl').classList.toggle('hide',!$('#epay').value);esbLabel()}
 $('#edel').hidden=!n;$('#edel').textContent='Remove employee';
 const h=n?empHist(n):[],sh=parseFees(sl?.fees);
 $('#ehist').innerHTML=h.length>1||sh.length>1?`<p class="hint"><b>Rate history</b> — each job uses the rate of its date</p><ul class="ehist">${h.map(x=>`<li>${x.from?'From '+esc(fmt(x.from)):'From the start'}: ${esc(ratesText(x)||'no rates')}</li>`).join('')}${sh.length>1?sh.map(([m,f])=>`<li>Salary from ${esc(mLabel(m))}: ${esc(inr(f))} a month</li>`).join(''):''}</ul>`:'';
 setTimeout(()=>$('#enew').focus(),0)}
function openEmployees(n){if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 drawEmps();$('#efrm').classList.add('hide');eCur=null;if(!$('#edlg').open)$('#edlg').showModal();if(typeof n==='string')editEmp(n)}
$('#eaddb').addEventListener('click',()=>editEmp(''));
/* fixed deductions from salary, one row each */
const dedRow=x=>`<div class="adjl dedl"><input class="dn" aria-label="Deduction" placeholder="e.g. PF, TDS, Loan" value="${esc(x?.name||'')}"><select class="dt" aria-label="How much"><option value="amt"${x?.type==='pct'?'':' selected'}>₹ a month</option><option value="pct"${x?.type==='pct'?' selected':''}>% of salary</option></select><input class="dv" inputmode="decimal" aria-label="Amount or percent" placeholder="Amount" value="${esc(x?.v||'')}"><input class="dm" inputmode="decimal" aria-label="Most in a month" placeholder="Max (optional)" value="${esc(x?.max||'')}"><button type="button" class="adx" aria-label="Remove this deduction">×</button></div>`;
const DEDP={pf:{name:'PF',type:'pct',v:'12',max:'1800'},esi:{name:'ESI',type:'pct',v:'0.75'},pt:{name:'Professional tax',type:'amt',v:'200'},tds:{name:'TDS',type:'amt',v:''},'':null};
$('#ededb').addEventListener('click',e=>{const b=e.target.closest('button[data-dp]');if(!b)return;$('#eded').insertAdjacentHTML('beforeend',dedRow(DEDP[b.dataset.dp]));$('#eded .dedl:last-child .'+(b.dataset.dp&&b.dataset.dp!=='tds'?'dn':'dv')).focus()});
$('#eded').addEventListener('click',e=>{const b=e.target.closest('.adx');if(b)b.closest('.dedl').remove()});
const dedRead=()=>[...document.querySelectorAll('#eded .dedl')].map(r=>({name:r.querySelector('.dn').value.trim(),type:r.querySelector('.dt').value,v:r.querySelector('.dv').value.trim(),max:r.querySelector('.dm').value.trim()})).filter(x=>x.name||x.v);
const esbLabel=()=>{$('#esall').textContent=$('#esb').value==='days'?'Rate per day present':'Monthly salary (optional)';$('#ewo').closest('label').classList.toggle('hide',$('#esb').value!=='div')};$('#esb').addEventListener('change',esbLabel);
$('#epay').addEventListener('change',()=>$('#epaydl').classList.toggle('hide',!$('#epay').value));
$('#ecan').addEventListener('click',()=>{$('#efrm').classList.add('hide');eCur=null});
$('#emps').addEventListener('click',e=>{const b=e.target.closest('button[data-ee]');if(b)editEmp(b.dataset.ee)});
const metaBase=()=>({business:{...business},staff:[...staff],biz,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))});
$('#efrm').addEventListener('submit',async e=>{e.preventDefault();
 const old=eCur||'',ol=old.toLowerCase(),n=$('#enew').value.trim(),nl=n.toLowerCase();
 if(!n){toast('Type the employee’s name');return}
 {const dd=dedRead(),bad=dd.find(x=>!x.name||!(num(x.v)>0)||(x.type==='pct'&&num(x.v)>100)),nm=dd.map(x=>x.name.toLowerCase());
  if(bad){toast(!bad.name?'Give each deduction a name':bad.type==='pct'&&num(bad.v)>100?bad.name+': a percentage can’t be more than 100':bad.name+': type the amount');return}
  if(new Set(nm).size<nm.length){toast('Two deductions have the same name');return}}
 if(['me','client'].includes(nl)){toast('Pick a different name');return}
 if(staff.some(x=>x.toLowerCase()===nl&&x.toLowerCase()!==ol)){toast(n+' already exists');return}
 const rt={day:$('#eday').value.trim(),reel:$('#ereel').value.trim(),fixed:$('#efix').value.trim()},sv=$('#esal').value.trim();
 const oh=old?empHist(old):[],or=old?empRates(old):{day:'',reel:'',fixed:''},rChanged=RK.some(k=>(rt[k]||'')!==(or[k]||''));
 let hist=oh,scope=null,from='';
 if(rChanged&&oh.some(x=>ratesText(x))){
  const a=await askScope({title:`From when do ${n}’s new rates apply?`,text:`New rates: ${ratesText(rt)||'none'} (before: ${ratesText(or)||'none'}). Jobs dated before this keep the old rates.`,always:true,def:today(),label:'Applies from',
   opts:[['new','Only jobs added from now on (existing jobs keep their fees)'],['unpaid','Also existing jobs from this date whose fee isn’t paid yet'],['paid','Also jobs from this date that are already paid','Staff payments and vouchers already made don’t change. If a fee goes up, the difference shows as unpaid; if it goes down, nothing is taken back.']]});
  if(!a)return;from=a.from||today();scope=a.mode;hist=[...oh.filter(x=>(x.from||'')<from),{from,...rt}]}
 else if(rChanged)hist=[{from:'',...rt}];
 const sl=old?salOf(old):null,cm=today().slice(0,7);let ns=null;
 if(sv){if(sl&&num(sv)!==salRate(old)){
   const a=await askScope({title:`From which month is ${n}’s new salary?`,text:`Salary changes from ${inr(salRate(old))} to ${inr(sv)} ${$('#esb').value==='days'?'per day present':'a month'}. Months already paid stay paid.`,kind:'month',def:cm,label:'From month',
    opts:[['from','From a month onwards — it can be an earlier month (months before it keep the old salary)'],['all','Every month, including past months','Unpaid past months will show the new salary.']]});
   if(!a)return;const fm=a.from||cm,ohs=parseFees(sl.fees),hs=ohs.length?ohs:[[sl.from||'2000-01',sl.fee]];
   ns={...sl,name:n,fee:sv,fees:a.mode==='all'?'':[...hs.filter(([f])=>f<fm),[fm,sv]].map(x=>x.join(':')).join(';')}}
  else ns=sl?{...sl,name:n}:{name:n,fee:sv,from:$('#efrom').value||cm}}
 const nb={...business};
 if(old&&ol!==nl){nb['rate:'+ol]='';nb['rates:'+ol]='';nb['emp:'+ol]='';if(business['att:'+ol]){nb['att:'+nl]=business['att:'+ol];nb['att:'+ol]=''}}
 {const i={};for(const k of EK){const x=$('#e'+k).value.trim();if(x&&!(k==='doc'&&x==='voucher'))i[k]=k==='pan'?x.toUpperCase():x}if(!i.pay)delete i.payd;if(i.sb!=='div')delete i.wo;{const dd=dedRead().map(x=>num(x.max)>0?{name:x.name,type:x.type,v:x.v,max:x.max}:{name:x.name,type:x.type,v:x.v});if(dd.length)i.ded=dd}nb['emp:'+nl]=Object.keys(i).length?JSON.stringify(i):''}
 if(rChanged||ol!==nl){const live=hist.some(x=>ratesText(x)),c=ratesAt(hist,today()),pb=RK.find(k=>c[k]);nb['rates:'+nl]=live?JSON.stringify(hist):'';nb['rate:'+nl]=pb?pb+':'+c[pb]:''}
 const nsal=[...salaries.filter(x=>![ol,nl].includes(x.name.toLowerCase())).map(x=>({...x})),...(ns?[ns]:[])];
 const nst=old?staff.map(x=>x===old?n:x):[...staff,n];
 const ok=await commit({staffRename:old&&old!==n?[{from:old,to:n}]:[],meta:{base:metaBase(),mine:{business:nb,staff:nst,biz,plans:plans.map(p=>({...p})),salaries:nsal}}});
 if(!ok)return;if(old&&old!==n)ntRename(old,n,'person');
 let nj=0;
 if(scope==='unpaid'||scope==='paid'){const jc=shoots.filter(s=>(s.date||'')>=from).map(s=>({s,m:restaff(s,n,rt,scope==='paid')})).filter(x=>x.m).map(x=>({id:x.s.id,base:x.s,mine:x.m}));if(jc.length&&await commit({jobs:jc}))nj=jc.length}
 setTimeout(saveSettingsBackup,500);$('#efrm').classList.add('hide');eCur=null;drawEmps();
 toast((old?(old!==n?`Renamed ${old} to ${n} on all jobs and payments`:n+' saved'):n+' added')+(nj?` · ${nj} job fee${nj===1?'':'s'} updated`:''));
});
$('#edel').addEventListener('click',async()=>{const n=eCur;if(!n)return;
 if(eArm!==n){eArm=n;$('#edel').textContent='Click again to remove '+n;setTimeout(()=>{if(eArm===n){eArm=null;$('#edel').textContent='Remove employee'}},4000);return}
 eArm=null;const l=n.toLowerCase(),nb={...business,['rate:'+l]:'',['rates:'+l]:'',['emp:'+l]:'',['att:'+l]:''};
 if(await commit({meta:{base:metaBase(),mine:{business:nb,staff:staff.filter(x=>x!==n),biz,plans:plans.map(p=>({...p})),salaries:salaries.filter(x=>x.name.toLowerCase()!==l).map(x=>({...x}))}}})){setTimeout(saveSettingsBackup,500);$('#efrm').classList.add('hide');eCur=null;drawEmps();toast(n+' removed. Their past jobs and payments are kept.')}
});

