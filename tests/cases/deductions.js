// Fixed deductions (PF as % with a cap, a fixed professional tax) are taken once from each salary month, and the month is still paid in full.
const m=T.today().slice(0,7),k=T.skey('Sam',m),put=async(info)=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,'emp:sam':JSON.stringify(info)},salaries:[{name:'Sam',fee:'20000',from:m}]}}});await Z(50)};
await put({doc:'slip',ded:[{name:'PF',type:'pct',v:'12',max:'1800'},{name:'Professional tax',type:'amt',v:'200'}]});
const lines=()=>$$('#spadjs .adjl[data-ded]').map(r=>[r.dataset.ded,r.querySelector('.ada').value,r.querySelector('.adk').value]);
const pay=async(amt)=>{if(amt)set('#spamt',String(amt));$('#spdoc').value='';const n=T.staffPays.length;$('#spgo').click();for(let i=0;i<60&&T.staffPays.length===n;i++)await Z(100);await Z(300);return T.staffPays.at(-1)};
T.openStaffPay('Sam');await Z(60);
eq('the deductions are added for the month',lines(),[['PF','1800','-'],['Professional tax','200','-']]);
eq('net pay is the salary less the deductions',T.spcalc(),18000);
const v1=await pay(10000);
eq('a part payment counts the deductions against the month',[T.months[k].paid,T.months[k].got],[false,'12000']);
eq('the payment keeps the tagged lines',v1.adjs.map(a=>[a.ded,a.m,a.amt]),[['PF',m,-1800],['Professional tax',m,-200]]);
T.openStaffPay('Sam');await Z(60);
eq('the next payment does not deduct again',[lines(),T.spcalc()],[[],8000]);
await pay();eq('then the month is paid in full',[T.months[k].paid,T.months[k].got],[true,'20000']);
T.openStaffPay('Sam',T.staffPays.find(x=>x.id===v1.id));await Z(60);
eq('editing keeps the lines once',lines(),[['PF','1800','-'],['Professional tax','200','-']]);$('#spdlg').close();
const tx=pdfText(T.slipPdf({...v1,doc:'slip'},'',{})).map(t=>t.t);
ok('the slip lists the deductions',tx.some(t=>t.startsWith('PF'))&&tx.some(t=>t.startsWith('Professional tax'))&&tx.includes('Total deductions'),tx);
// a small salary: the percentage gives less than the cap
{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,staff:[...b.staff,'Ava'],business:{...b.business,'emp:ava':JSON.stringify({ded:[{name:'PF',type:'pct',v:'12',max:'1800'}]})},salaries:[...b.salaries,{name:'Ava',fee:'10000',from:m}]}}});await Z(50)}
T.openStaffPay('Ava');await Z(60);eq('12% of 10,000',lines(),[['PF','1200','-']]);
// a line taken off by hand stays off
$('#spadjs .adjl[data-ded] .adx').click();await Z(30);eq('removed by hand',[lines(),T.spcalc()],[[],10000]);$('#spdlg').close();
// the employee form keeps them
T.openEmployees('Sam');await Z(60);eq('the form shows them',$$('#eded .dedl').map(r=>r.querySelector('.dn').value),['PF','Professional tax']);
$('#ededb [data-dp="esi"]').click();$('#efrm').requestSubmit();for(let i=0;i<40&&(T.empInfo('Sam').ded||[]).length<3;i++)await Z(100);
eq('saved with the new one, the rest kept',[(T.empInfo('Sam').ded||[]).map(x=>x.name),T.empInfo('Sam').doc],[['PF','Professional tax','ESI'],'slip']);$('#edlg').close();
