// Details corrected after a bill was made: a bill that was not sent yet can take them over, and nothing else of it changes
const d=T.today(),A='Local Client',inv=no=>T.invoices.find(x=>x.no===no);
const own=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}})},more=async no=>{$('#bills').click();await Z(60);return [...$$('#ilist .brow').find(e=>e.textContent.includes(no)).querySelectorAll('.more button')].map(e=>e.textContent)},keep=x=>[x.no,x.date,x.due,x.total,x.lines.length,x.jobIds.length];
await T.commit({add:[job(A,d,3)]});T.openBill(A);const i=await make();$('#snddlg').close();

T.openSend(inv(i.no));ok('the window to send it says what is wrong with the details on the bill',/Check your own details on this bill/.test($('#sndw').textContent)&&/Correct them in Settings/.test($('#sndw').textContent)&&$('#sndup').classList.contains('hide'),$('#sndw').textContent);$('#snddlg').close();
await own({legal:'Test Studio LLP',address:'12 Beach Road'});T.openSend(inv(i.no));ok('corrected in Settings: it offers to update the bill',/were changed after this bill was made/.test($('#sndw').textContent)&&!$('#sndup').classList.contains('hide'),$('#sndw').textContent);
const was=keep(inv(i.no));$('#sndup').click();for(let n=0;n<60&&inv(i.no).from.legal!=='Test Studio LLP';n++)await Z(50);await Z(500);
eq('the bill has the new details; its number, dates and amounts are the same',[inv(i.no).from.legal,inv(i.no).from.address,keep(inv(i.no))],['Test Studio LLP','12 Beach Road',was]);
ok('its PDF was made again, and nothing is left to update',!!inv(i.no).file&&!inv(i.no).redo&&!T.oldDetails(inv(i.no))&&$('#sndup').classList.contains('hide'),$('#sndw').textContent);ok('the message has the new name',/Test Studio LLP/.test($('#sndmsg').value),$('#sndmsg').value);$('#snddlg').close();

// what would change the tax is not taken over
await own({state:'Goa',gstin:'30AAAAA0000A1ZM'});eq('another state would split the GST in another way: refused, nothing changes',[await T.renewBill(inv(i.no)),inv(i.no).from.state],[false,'Kerala']);ok('and it says what to do',/Cancel bill .* and create it again/.test($('#toast').innerText),$('#toast').innerText);
await own({gstReg:'',state:'Kerala',gstin:''});eq('GST turned off: refused as well',[await T.renewBill(inv(i.no)),inv(i.no).tax],[false,true]);await own({gstReg:'1'});

// the client's profile counts too
{const p=T.profiles.find(x=>x.name===A);await T.commit({prof:{id:p.id,base:p,mine:{...p,billName:'Local Client Private Limited'}}});ok('a change in the client’s profile',T.oldDetails(inv(i.no)));await T.renewBill(inv(i.no));eq('is taken over',inv(i.no).to.billName,'Local Client Private Limited')}
ok('also under More, for a bill that was not sent',(await more(i.no)).includes('Update details'),await more(i.no));
await T.commit({inv:{patch:{id:i.id,sent:{on:d,via:''}}}});ok('a bill that was sent keeps what the client has',!(await more(i.no)).includes('Update details'),await more(i.no));
eq('balances agree',balances(),[]);
