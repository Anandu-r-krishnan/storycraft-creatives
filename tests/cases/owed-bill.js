// Outstanding by client: a client with work on no bill can create the bill from there, also when no bill day has come (“No reminder”, or a bill day later on).
const d=T.today(),A='Local Client',Q='Registered',q=T.profiles.find(p=>p.name===Q),q1=job(Q,T.addDays(d,-70),2),q2=job(Q,T.addDays(d,-40),1),q3=job(Q,T.addDays(d,-20),1);
await T.commit({prof:{id:q.id,base:q,mine:{...q,jobWhen:'none'}}});await T.commit({add:[q1,q2,q3]});
await T.commit({inv:{add:bill('b1','SC/T/001',Q,1000,{jobIds:[q3.id]})}});
const row=c=>$$('#owed>details').find(e=>e.textContent.includes(c)),open=async()=>{T.showView('jobs');T.render();if($('#owed').hidden)$('#stats [data-t="owed"]').click();await Z(80)};
const btn=c=>row(c)?.querySelector('.acts [data-rbj]');
await open();ok('“No reminder” client with work on no bill: Create bill is there',!!btn(Q),row(Q)?.innerHTML);
eq('it lists only the jobs on no bill',btn(Q).dataset.rbj.split(',').sort(),[q1.id,q2.id].sort());
btn(Q).click();await Z(120);
eq('the bill window opens for that client with those jobs ticked',[$('#bdlg').open,$('#bclient').value,$$('#bjobs input:checked').map(i=>i.dataset.j).sort().join()],[true,Q,[q1.id,q2.id].sort().join()]);
const iv=await make();eq('the bill has both jobs',(iv.jobIds||[]).sort(),[q1.id,q2.id].sort());
await open();ok('once billed, the button is gone',!btn(Q),row(Q)?.innerHTML);
// a client whose bill day has come keeps the reminder's own button, and no second one
const a1=job(A,T.addDays(d,-70),2);await T.commit({add:[a1]});await open();
ok('a client with a bill reminder: only the reminder button',!!T.raiseOf(A)&&!btn(A)&&!!row(A).querySelector('[data-rbill]'),row(A)?.innerHTML);
eq('no errors',__err,[]);
