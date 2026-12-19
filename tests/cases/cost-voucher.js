// a business expense (not salary) gets a payment voucher with its own number, kept with it
const d=T.today();
await T.commit({cost:{add:{id:'cv1',date:d,cat:'Rent',desc:'Studio rent',amount:'12000',mode:'UPI',docs:[],by:'t',created:1}}});
await T.commit({cost:{add:{id:'cv2',date:d,cat:'Software',desc:'Editing app',amount:'900',mode:'Cash',docs:[],by:'t',created:2}}});
await T.libs();
$('#paid').click();await Z(150);
const btn=id=>$(`#pilist [data-cv="${id}"]`);
ok('the Paid list offers a Voucher for a business expense',!!btn('cv1')&&!!btn('cv2'),$('#pilist').textContent);
btn('cv1').click();for(let i=0;i<30&&!$('#pvdlg').open;i++){await Z(150);$('#sgdlg[open] [type=submit], #sgdlg[open] .primary')?.click()}
ok('the voucher opens in the preview',$('#pvdlg').open,$$('dialog[open]').map(x=>x.id));$('#pvsave').click();await Z(1200);
const c1=T.costs.find(x=>x.id==='cv1');
ok('the expense keeps the voucher number and file',/^PV-\d+$/.test(c1.vno||'')&&!!c1.vfile,c1);
ok('the file is saved',Object.keys(T.files).some(k=>k.endsWith('/Documents/Expense vouchers/'+c1.vfile)),Object.keys(T.files));
eq('the next voucher number goes on, shared with staff vouchers',T.nextPv(),'PV-'+String(parseInt(c1.vno.slice(3),10)+1).padStart(3,'0'));

// opening it again uses the saved file: no preview, no new number
const opened=[];const op=T.desk.shell.openPath;T.desk.shell.openPath=async p=>{opened.push(p)};
const before=T.nextPv();$('#pvdlg').open&&$('#pvdlg').close();
btn('cv1').click();await Z(600);
ok('the saved voucher opens again without a preview',!$('#pvdlg').open&&opened.some(p=>p.endsWith('/'+c1.vfile)),opened);
eq('and uses no new number',T.nextPv(),before);
ok('the file is in its own folder',opened.some(p=>p.includes('Documents/Expense vouchers/')),opened);
T.desk.shell.openPath=op;
