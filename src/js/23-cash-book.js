/* ---------- cash and bank book: every receipt and payment with a running balance ---------- */
const CBACC=['Cash','Bank and UPI','Not specified'];
const cbAcc=m=>!m?'Not specified':/cash/i.test(m)?'Cash':'Bank and UPI';
const cbOpen=a=>a==='Cash'?num(business.cbCash):a==='Bank and UPI'?num(business.cbBank):0;
const cbR=v=>(v<0?'−':'')+inr(Math.abs(v));
function cbRows(){const L=ledger(true),from=business.cbFrom||'';
 return [...perReceipt(L.inc).map(x=>({...x,i:x.amt,o:0})),...L.out.map(x=>({...x,i:0,o:x.amt}))].map(x=>({...x,acc:cbAcc(x.mode)})).filter(x=>!from||(x.date||'')>=from).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(b.i>0)-(a.i>0)||a.label.localeCompare(b.label))}
function cbCalc(){
 const all=cbRows(),as=$('#cbacc').value,mon=$('#cbmon').value,q=$('#cbq').value.trim().toLowerCase();
 const accs=as?[as]:CBACC,rows=all.filter(x=>accs.includes(x.acc));
 let run=r2(accs.reduce((a,c)=>a+cbOpen(c),0)),open=run;
 for(const x of rows){run=r2(run+x.i-x.o);x.bal=run;if(mon&&mOf(x.date)<mon)open=x.bal}
 const inMon=rows.filter(x=>!mon||mOf(x.date)===mon),shown=inMon.filter(x=>!q||(x.label+' '+x.cat+' '+x.acc).toLowerCase().includes(q));
 const tin=r2(inMon.reduce((a,x)=>a+x.i,0)),tout=r2(inMon.reduce((a,x)=>a+x.o,0));
 const upto=all.filter(x=>!mon||mOf(x.date)<=mon),bals=CBACC.map(c=>[c,r2(cbOpen(c)+upto.filter(x=>x.acc===c).reduce((a,x)=>a+x.i-x.o,0))]);
 return {all,rows,shown,open,tin,tout,close:r2(open+tin-tout),bals,as,mon}}
function drawBook(){
 if(!ready)return;
 const ms=$('#cbmon'),as=$('#cbacc'),mv=ms.value,av=as.value,all=cbRows(),mons=[...new Set(all.map(x=>mOf(x.date)))].sort().reverse();
 as.innerHTML='<option value="">All accounts</option>'+CBACC.map(c=>`<option>${c}</option>`).join('');as.value=CBACC.includes(av)?av:'';
 ms.innerHTML='<option value="">All months</option>'+mons.map(m=>`<option value="${esc(m)}">${esc(mLabel(m))}</option>`).join('');ms.value=mons.includes(mv)?mv:'';
 for(const[id,k]of [['#cbo_cash','cbCash'],['#cbo_bank','cbBank'],['#cbo_from','cbFrom']])if(document.activeElement!==$(id))$(id).value=business[k]||'';
 const C=cbCalc();
 $('#cbsum').innerHTML=[['Opening',C.open],['Money in',C.tin],['Money out',C.tout],['Closing',C.close],...(C.as?[]:C.bals.filter(([c,v])=>c!=='Not specified'||Math.abs(v)>0.009).map(([c,v])=>[c+' balance',v]))].map(([l,v])=>`<div><span>${esc(l)}</span><b>${esc((v<0?'−':'')+'₹'+inr(Math.abs(v)))}</b></div>`).join('');
 const cols=C.as?5:6;
 $('#cbtab').innerHTML=C.shown.length||C.open?`<table><thead><tr><th>Date</th><th>Details</th><th>Account</th><th class="n">In</th><th class="n">Out</th><th class="n">Balance</th></tr></thead><tbody><tr class="tot"><td colspan="5">Opening balance</td><td class="n">${esc(cbR(C.open))}</td></tr>${C.shown.slice(-800).map(x=>`<tr><td>${esc(fmt(x.date))}</td><td>${strike(x.label)}<br><span class="hint">${esc(x.cat)}</span></td><td>${esc(x.acc)}</td><td class="n in">${x.i?esc(inr(x.i)):''}</td><td class="n out">${x.o?esc(inr(x.o)):''}</td><td class="n">${esc(cbR(x.bal))}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Closing balance</td><td class="n">${esc(inr(C.tin))}</td><td class="n">${esc(inr(C.tout))}</td><td class="n">${esc(cbR(C.close))}</td></tr></tbody></table>`:'<p class="hint">Nothing recorded yet.</p>'}
const cbSave=async(k,v)=>{const nb={...business,[k]:v};await commit({meta:{base:metaBase(),mine:{business:nb,staff:[...staff],biz,plans:plans.map(x=>({...x})),salaries:salaries.map(x=>({...x}))}}});if(view==='book')drawBook()};
$('#cbb').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawBook();$('#cbdlg').showModal()});
['#cbacc','#cbmon'].forEach(id=>$(id).addEventListener('change',drawBook));$('#cbq').addEventListener('input',drawBook);
$('#cbo_cash').addEventListener('change',()=>cbSave('cbCash',String(num($('#cbo_cash').value)||'')));
$('#cbo_bank').addEventListener('change',()=>cbSave('cbBank',String(num($('#cbo_bank').value)||'')));
$('#cbo_from').addEventListener('change',()=>cbSave('cbFrom',$('#cbo_from').value));
$('#cbx').addEventListener('click',async()=>{try{const C=cbCalc();
 await ieSave(`Cash and bank ${C.as||'all accounts'} ${C.mon||'all months'} ${today()}.xlsx`,[{name:'Cash and bank',w:[13,52,16,14,14,15],head:1,last:C.shown.length+2,rows:[xhead(['Date','Details','Account','In','Out','Balance']),['','Opening balance','','','',C.open],...C.shown.map(x=>[{d:x.date},x.label,x.acc,x.i||'',x.o||'',x.bal]),[],['','Closing balance','',{b:C.tin},{b:C.tout},{b:C.close}]]}]);
 toast('Exported to Documents › Spreadsheets on this Mac')}catch(err){toast('Could not export: '+err.message)}});

