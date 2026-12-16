/* ---------- profit by client and job ---------- */
function profitData(fy){const inP=d=>!fy||fyOf(d)===fy,per=new Map(),get=c=>{if(!per.has(c))per.set(c,{c,rev:0,staff:0,exp:0,jobs:[]});return per.get(c)};
 for(const s of shoots){if(!inP(s.date||today()))continue;const c=(s.client||'').trim()||'(no client)',o=get(c),rev=cInr(jobTotal(s),c);let st=0;
  for(const k of ['shoot','edit']){const isS=k==='shoot'?staffShot(s)&&!isEdit(s):staffEdit(s);if(isS&&basis(s,k)!=='salary')st+=num(s[k+'Fee'])}
  const ex=cInr(expTotal(s),c);o.rev+=rev;o.staff+=st;o.exp+=ex;o.jobs.push({d:s.date,t:s.project||workLabel(s),rev,staff:st,exp:ex})}
 for(const p of allPlans())for(const m of monthsOf(p)){if(!inP(m+'-01'))continue;const v=cInr(feeDue(p,m),p.client),o=get(p.client);o.rev+=v;o.jobs.push({d:m+'-01',t:'Monthly plan – '+mLabel(m),rev:v,staff:0,exp:0,plan:true})}
 const rows=[...per.values()].map(o=>({...o,rev:r2(o.rev),staff:r2(o.staff),exp:r2(o.exp),profit:r2(o.rev-o.staff-o.exp)})).sort((a,b)=>b.profit-a.profit);
 let sal=0;for(const s of salaries)for(const m of monthsOf(s))if(inP(m+'-01'))sal+=salAt(s.name,m);
 const biz2=r2(costs.filter(c=>inP(c.date||today())).reduce((a,c)=>a+num(c.amount),0)),gross=r2(rows.reduce((a,o)=>a+o.profit,0)),rev=r2(rows.reduce((a,o)=>a+o.rev,0));
 return {rows,rev,gross,sal:r2(sal),biz:biz2,net:r2(gross-sal-biz2)}}
const fyList=()=>[...new Set([...shoots.map(s=>s.date),...invoices.map(i=>i.date),...receipts.map(r=>r.date),today()].filter(Boolean).map(fyOf))].sort().reverse();
const fyFill=(sel,all)=>{const cur=$(sel).value;$(sel).innerHTML=(all?'<option value="">All years</option>':'')+fyList().map(f=>`<option value="${f}">FY ${fyName(f)}</option>`).join('');$(sel).value=[...$(sel).options].some(o=>o.value===cur)?cur:(all?'':fyOf(today()))};
function drawProfit(){
 if(!$('#pftab'))return;fyFill('#pffy',true);const D=profitData($('#pffy').value),pc=(a,b)=>b>0?Math.round(a/b*100)+'%':'–';
 $('#pfsum').innerHTML=[['Fees earned',inr(D.rev)],['Profit on jobs',inr(D.gross)],['Salaries',inr(D.sal)],['Business expenses',inr(D.biz)],['Net profit',inr(D.net)]].map(([l,v])=>`<div><span>${esc(l)}</span><b class="${l==='Net profit'&&D.net<0?'owe':''}">${esc(v)}</b></div>`).join('');
 $('#pftab').innerHTML=D.rows.length?`<table><thead><tr><th>Client</th><th class="n">Fees</th><th class="n">Staff fees</th><th class="n">Expenses</th><th class="n">Profit</th><th class="n">Margin</th></tr></thead><tbody>${D.rows.map(o=>`<tr><td><details><summary><b>${esc(o.c)}</b> <small class="hint">${[[o.jobs.filter(j=>!j.plan).length,'job'],[o.jobs.filter(j=>j.plan).length,'plan month']].filter(x=>x[0]).map(x=>nOf(...x)).join(' · ')}</small> ${raiseChip(o.c)}</summary><ul class="led">${o.jobs.sort((a,b)=>(b.d||'').localeCompare(a.d||'')).map(j=>`<li><span>${esc(fmt(j.d))} · ${esc(j.t)}</span><span class="amt">${esc(inr(r2(j.rev-j.staff-j.exp)))}</span></li>`).join('')}</ul></details></td><td class="n">${esc(inr(o.rev))}</td><td class="n">${esc(inr(o.staff))}</td><td class="n">${esc(inr(o.exp))}</td><td class="n ${o.profit<0?'owe':''}">${esc(inr(o.profit))}</td><td class="n">${pc(o.profit,o.rev)}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">No jobs in this period yet.</p>'}
$('#pfb').addEventListener('click',()=>{drawProfit();$('#pfdlg').showModal()});$('#pffy').addEventListener('change',drawProfit);

