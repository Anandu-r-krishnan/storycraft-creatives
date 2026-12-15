// The user decided this: work that is not billed yet stays in Outstanding and in client statements,
// but it is never overdue and never in a payment reminder. A plan month counts only once it is billed.
const d=T.today(),old=job('Local Client',T.addDays(d,-90),3),undone=job('Local Client',d,1,{doneOn:''});undone.reels[0].delivered='';
await T.commit({add:[job('Local Client',d,2),old,undone]});
const tiles=async()=>{const v=s=>Number($(s).textContent.replace(/[^\d.]/g,''));T.showView('jobs');T.render();await Z(100);const a=v('#stats [data-t="owed"] b');T.showView('dash');T.render();await Z(100);return [a,v('#dkpi [data-go="owed"] b')]};
const statement=c=>r2(T.statementRows(c).reduce((a,r)=>a+r.dr-r.cr,0));
eq('nothing is billed: both Outstanding tiles have all of it',await tiles(),[6000,6000]);
eq('and so does the statement',statement('Local Client'),6000);
eq('not overdue, although one job is 90 days old',T.overdueOf('Local Client'),0);
ok('a reminder does not ask for it',!/3,000|6,000/.test(T.reminderText('Local Client')),T.reminderText('Local Client'));
eq('plan months without a bill do not count',[T.clientBalance('Far Client'),statement('Far Client')],[0,0]);

await T.commit({inv:{add:bill('b1','SC/T/001','Local Client',3000,{date:T.addDays(d,-60),jobIds:[old.id]})}});
eq('a bill does not change the totals',[...await tiles(),statement('Local Client')],[6000,6000,6000]);
ok('now the billed part is overdue',T.overdueOf('Local Client')>0,T.overdueOf('Local Client'));
ok('and the reminder asks for the billed part only',/3,000/.test(T.reminderText('Local Client'))&&!/6,000/.test(T.reminderText('Local Client')),T.reminderText('Local Client'));

await T.commit({inv:{add:bill('b2','SC/T/002','Far Client',100000,{monthKeys:['far client|2026-01']})}});
eq('a billed plan month counts',[...await tiles(),statement('Far Client')],[106000,106000,100000]);
eq('balances agree',balances(),[]);
