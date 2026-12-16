// The messages to clients: the standard texts say exactly what the app said before they could be changed, and own texts are filled in
const d=T.today(),A='Local Client',nl='\n';try{localStorage.setItem('sc.reminded',d)}catch(e){}
const setB=async o=>{const b=T.metaBase();return T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}})};
await setB({legal:'Test Studio LLP',upi:'test@example',accNo:'000000000000',bankName:'Test Studio',ifsc:'TEST0000001',swift:'TESTINBB'});
const F=T.fmt,bank=`UPI: test@example${nl}Bank: Test Studio · A/c 000000000000 · IFSC TEST0000001`,hi=c=>`Hi ${T.profOf(c)?.contact||c},`;
const b1=bill('m1','SC-801',A,10000,{due:T.addDays(d,15)}),b2=bill('m2','SC-802',A,10000,{due:T.addDays(d,15),received:4000,balance:6000}),b3=bill('m3','SC-803',A,10000,{due:d,received:10000,balance:0}),cn=bill('m4','CN-801',A,2500,{kind:'cn',ref:'SC-801'}),us=bill('m5','SC-804','Abroad Client',500,{cur:'USD',fx:84,due:T.addDays(d,15)});
await T.commit({inv:{add:b1}});await T.commit({inv:{add:b2}});await T.commit({inv:{add:b3}});await T.commit({inv:{add:cn}});await T.commit({inv:{add:us}});
const end=`Thank you!${nl}Test Studio LLP`,due=F(T.addDays(d,15)),on=F(d);
eq('a bill that is open',T.billMsg(b1),[hi(A),'',`Please find bill SC-801 dated ${on} for ₹10,000.00.`,`It is to be paid by ${due}.`,'',bank,'',end].join(nl));
eq('a bill paid in part',T.billMsg(b2),[hi(A),'',`Please find bill SC-802 dated ${on} for ₹10,000.00.`,`₹6,000.00 of it is still to be paid, by ${due}.`,'',bank,'',end].join(nl));
eq('a paid bill: nothing about paying',T.billMsg(b3),[hi(A),'',`Please find bill SC-803 dated ${on} for ₹10,000.00.`,'',end].join(nl));
eq('a credit note',T.billMsg(cn),[hi(A),'',`Please find credit note CN-801 dated ${on} for ₹2,500.00, against bill SC-801.`,'',end].join(nl));
{const t=T.billMsg(us);ok('a bill in dollars: no UPI, with the SWIFT code',t.includes('$500')&&!t.includes('UPI:')&&t.includes('SWIFT TESTINBB'),t)}
// the reminder, by how late the payment is
await T.commit({prof:{id:'pr',base:null,mine:{id:'pr',name:'Reminder Client',email:'client@example.test',created:1}}});const R='Reminder Client',ask=async days=>{const x=job(R,T.addDays(d,-days-7),2);await T.commit({add:[x]});await T.commit({inv:{add:bill('r'+days,'SC-9'+days,R,2000,{jobIds:[x.id],date:T.addDays(d,-days-7),due:T.addDays(d,-days)})}});return T.reminderText(R)};
for(const [days,how] of [[3,'A gentle reminder from'],[20,'A reminder from'],[45,'This is a follow-up from']]){const t=await ask(days),o=T.owedItems(R).filter(x=>!x.ub),l=o.map(x=>`• ${x.label}: ₹${T.inr(x.amt)}`);
 eq(days+' days late',t,[`Hi ${R},`,'',`${how} Test Studio LLP: ₹${T.inr(r2(o.reduce((a,x)=>a+x.amt,0)))} is due for:`,...l,'',bank,'','Please ignore this if you’ve already paid. Thank you!'].join(nl))}
// subjects of the emails
const su=e=>new URL($(e).href).searchParams.get('su');T.openSend(b1);eq('subject with a bill',su('#sndem'),'Bill SC-801 from Test Studio LLP');T.openSend(cn);eq('subject with a credit note',su('#sndem'),'Credit note CN-801 from Test Studio LLP');$('#snddlg').close();
ok('subject of a reminder',T.remBtns(R).includes(encodeURIComponent('Payment reminder from Test Studio LLP')),T.remBtns(R));

// own texts, written in Settings
$('#set').click();await Z(80);$('#snav [data-sk="msgs"]').click();const box=k=>$('#s_'+k);
eq('the boxes show the standard texts',Object.keys(T.TXT).filter(k=>box(k).value!==T.TXT[k]),[]);
box('mBill').focus();box('mBill').value='Dear , here is ';box('mBill').setSelectionRange(5,5);$('[data-msg="mBill"] [data-ph="{contact}"]').click();eq('a click puts a word in at the cursor',box('mBill').value,'Dear {contact}, here is ');
set('#s_mBill','Dear {Contact},\n{number} for {amount}, {balance} left until {due date}. {colour}\n{to pay}');ok('a word that is not known is pointed out',$('[data-msg="mBill"] [data-bad]').textContent.startsWith('{colour} is not known'),$('[data-msg="mBill"] [data-bad]').textContent);
set('#s_mBill','Dear {Contact},\n{number} for {amount}, {balance} left until {due date}.\n\n\n{bank details}\n\n');eq('and not when all are known',$('[data-msg="mBill"] [data-bad]').textContent,'');ok('the example is filled in',/^Dear Asha,\nSC-.*007 for ₹17,700\.00, ₹17,700\.00 left until /.test($('[data-msg="mBill"] .msgx').textContent),$('[data-msg="mBill"] .msgx').textContent);
set('#s_mRem1','Friendly hello from');set('#s_mRem','{opening} {business} ({days late} days): {amount}');set('#s_mBillS','{number} · {amount}');set('#s_mRemS','Please pay {amount}');
$('#sfrm').requestSubmit();await Z(300);
eq('a bill in own words',T.billMsg(b2),`Dear ${hi(A).slice(3,-1)},${nl}SC-802 for ₹10,000.00, ₹6,000.00 left until ${due}.${nl}${nl}${bank}`);T.openSend(b1);eq('own subject',su('#sndem'),'SC-801 · ₹10,000.00');$('#snddlg').close();
ok('the reminder in own words',/^This is a follow-up from Test Studio LLP \(45 days\): ₹[\d,.]+$/.test(T.reminderText(R)),T.reminderText(R));ok('its subject',T.remBtns(R).includes(encodeURIComponent('Please pay ₹')));
eq('a text that was not changed is not stored',['mCn','mRem2','mRem3'].filter(k=>T.business[k]),[]);
$('#set').click();await Z(80);$('#snav [data-sk="msgs"]').click();$('[data-sp="msgs"] [data-std]').click();$('#sfrm').requestSubmit();await Z(300);eq('back to the standard texts',Object.keys(T.TXT).filter(k=>T.business[k]),[]);ok('and the message is the old one again',T.billMsg(b1).includes('Please find bill SC-801'));
