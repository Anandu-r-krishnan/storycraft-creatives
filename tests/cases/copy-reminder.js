// “Copy reminder” asks the client to pay, so it is offered only when there is a billed amount to pay.
// Work of a “No reminder” client counts as due at once, so it has the button without a bill.
const d=T.today(),A='Local Client',Q='Registered',a1=job(A,T.addDays(d,-70),2),q1=job(Q,T.addDays(d,-70),2),q=T.profiles.find(p=>p.name===Q);
await T.commit({prof:{id:q.id,base:q,mine:{...q,jobWhen:'none'}}});await T.commit({add:[a1,q1]});
const row=(sel,c)=>$$(sel).find(e=>e.textContent.includes(c));
const where=async c=>{T.showView('jobs');T.render();if($('#owed').hidden)$('#stats [data-t="owed"]').click();await Z(80);const o=!!row('#owed>details',c).querySelector('[data-rm]');
 $('#cli').click();await Z(80);const l=!!row('#clist>li',c).querySelector('[data-rm]');T.openClientPage(c);await Z(80);const p=!!$('#cpacts [data-cx="rm"]');$('#cpdlg').close();return [o,l,p]};
eq('nothing is billed: not in Outstanding, the Clients list or the client page',await where(A),[false,false,false]);
eq('“No reminder” client: in all three',await where(Q),[true,true,true]);
await T.commit({inv:{add:bill('b1','SC/T/001',A,2000,{jobIds:[a1.id]})}});
eq('once it is billed: in all three',await where(A),[true,true,true]);
