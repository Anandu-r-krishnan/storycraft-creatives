eq('GSTIN gives the code',T.stCode('32AAAAA0000A1Z5',''),'32');eq('state name gives the code',T.stCode('',' kerala '),'32');eq('short name',T.stCode('','Orissa'),'21');eq('unknown',T.stCode('','Dubai'),'');
const own=T.B;ok('same state without client GSTIN is CGST+SGST',T.isIntra(own,{state:'Kerala'}));ok('other state is IGST',!T.isIntra(own,{state:'Karnataka'}));ok('other state by GSTIN',!T.isIntra(own,{gstin:'29BBBBB0000B1Z5'}));
const d=T.today();await T.commit({add:[job('Local Client',d,2),job('No State',d,3),job('Registered',d,4)]});
const open=async c=>{T.openBill(c);await Z(200);set('#btype','tax');await Z(100);$('#bmode').value='summary';fire($('#bmode'),'change');await Z(100)};
await open('Local Client');let x=await make();eq('local bill tax',[x.sub,x.cgst,x.sgst,x.igst,x.total],[2000,180,180,0,2360]);
await open('No State');ok('asks for the state',!$('#bstbox').classList.contains('hide'));
const n=T.invoices.length;$('#bgo').click();await Z(600);eq('not created without a state',T.invoices.length,n);
const was={...T.profiles.find(p=>p.id==='c3')};set('#bstsel','Tamil Nadu');await Z(500);{const{state:_a,...n1}=T.profiles.find(p=>p.id==='c3'),{state:_b,...w1}=was;eq('rest of the profile is kept',n1,w1)}eq('state saved in the profile',T.profiles.find(p=>p.id==='c3').state,'Tamil Nadu');ok('box gone',$('#bstbox').classList.contains('hide'));
x=await make();eq('out of state bill tax',[x.sub,x.cgst,x.igst,x.total],[3000,0,540,3540]);
await open('Registered');x=await make();eq('registered bill tax',[x.sub,x.igst],[4000,720]);
// GSTR-1: a large bill to another state without GSTIN goes bill by bill in B2C large
const T0={tax:true,g:18,to:{name:'Far Client',state:'Karnataka'}};
await T.commit({inv:{add:bill('L','SC/26-27/900','Far Client',118000,{...T0,sub:100000,igst:18000,intra:false})}});
await T.commit({inv:{add:bill('S','SC/26-27/901','Far Client',100000,{...T0,sub:84745.76,igst:15254.24,intra:false})}});
await T.commit({inv:{add:bill('N','CN/26-27/001','Far Client',11800,{...T0,kind:'cn',refId:'L',ref:'SC/26-27/900',sub:10000,igst:1800,intra:false})}});
await T.commit({inv:{add:bill('M','CN/26-27/002','Local Client',1180,{...T0,to:{state:'Kerala'},kind:'cn',refId:T.invoices[0].id,ref:T.invoices[0].no,sub:1000,cgst:90,sgst:90,intra:true})}});
T.gstr1();await Z(300);const dg=$$('dialog[open]').pop();
for(const e of dg.querySelectorAll('select'))for(const v of [d.slice(0,4),d.slice(5,7)])if([...e.options].some(o=>o.value===v)){e.value=v;fire(e,'change')}
for(const e of dg.querySelectorAll('input[type=month]')){e.value=d.slice(0,7);fire(e,'change')}
[...dg.querySelectorAll('button')].filter(x=>x.classList.contains('primary')||x.type==='submit').pop().click();for(let i=0;i<40&&!Object.keys(T.files).some(k=>/GSTR1-.*docs/.test(k));i++)await Z(100);
await Z(300);const csv=k=>{const f=Object.keys(T.files).find(x=>x.endsWith('-'+k+'.csv'));return f?decodeURIComponent(escape(atob(T.files[f].d))).split('\n').slice(1).map(l=>l.slice(1,-1).split('","')):null};
out.push('ok files '+Object.keys(T.files).filter(k=>/GSTR1/.test(k)).map(k=>k.split('/').pop()).join(' '));
eq('B2C large',csv('b2cl')?.map(r=>[r[0],r[2],r[3],r[6]]),[['SC/26-27/900','118000','29-Karnataka','100000']]);
eq('credit note on a large bill',csv('cdnur')?.map(r=>[r[0],r[1],r[8]]),[['B2CL','CN/26-27/001','10000']]);
eq('B2C small is net of credit notes',csv('b2cs')?.map(r=>[r[1],r[4]]).sort(),[['29-Karnataka','84745.76'],['32-Kerala','1000'],['33-Tamil Nadu','3000']]);
eq('B2B',csv('b2b')?.map(r=>[r[0],r[11]]),[['29BBBBB0000B1Z5','4000']]);
eq('SAC summary split adds up',r2(+csv('hsn-b2b')[0][5]+ +csv('hsn-b2c')[0][5]),+csv('hsn')[0][5]);
