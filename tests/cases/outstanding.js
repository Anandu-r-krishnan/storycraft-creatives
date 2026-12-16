// The user decided this: work that is not billed yet stays in Outstanding and in client statements,
// but it is never overdue and never in a payment reminder. A plan month counts only once it is billed.
// The app counts the work with the GST that its bill will have, so the total stays the same when the bill is made. The client's statement has only what is charged so far.
const d=T.today(),old=job('Local Client',T.addDays(d,-90),3),undone=job('Local Client',d,1,{doneOn:''});undone.reels[0].delivered='';
await T.commit({add:[job('Local Client',d,2),old,undone]});
const tiles=async()=>{const v=s=>Number($(s).textContent.replace(/[^\d.]/g,''));T.showView('jobs');T.render();await Z(100);const a=v('#stats [data-t="owed"] b');T.showView('dash');T.render();await Z(100);return [a,v('#dkpi [data-go="owed"] b')]};
const statement=c=>r2(T.statementRows(c).reduce((a,r)=>a+r.dr-r.cr,0));
eq('nothing is billed: both Outstanding tiles have all of it, with GST',await tiles(),[7080,7080]);
eq('and so does the statement, before GST',statement('Local Client'),6000);
eq('not overdue, although one job is 90 days old',T.overdueOf('Local Client'),0);
ok('a reminder does not ask for it',!/3,000|6,000/.test(T.reminderText('Local Client')),T.reminderText('Local Client'));
eq('plan months without a bill do not count',[T.clientBalance('Far Client'),statement('Far Client')],[0,0]);

await T.commit({inv:{add:bill('b1','SC/T/001','Local Client',3540,{date:T.addDays(d,-60),jobIds:[old.id],tax:true,g:18,intra:true,sub:3000,cgst:270,sgst:270})}});
eq('a bill does not change the totals; the statement gets its GST',[...await tiles(),statement('Local Client')],[7080,7080,6540]);
{const o=T.owedAll();eq('the two parts add up to the tile',[o.due,o.open,o.all],[3540,3540,7080]);for(const s of ['#stats [data-t="owed"] small','#dkpi [data-go="owed"] small'])ok('the tile says how much is billed',/₹3,540\.00 billed, ₹3,540\.00 not billed yet/.test($(s).textContent),$(s).textContent)}
ok('now the billed part is overdue',T.overdueOf('Local Client')>0,T.overdueOf('Local Client'));
ok('and the reminder asks for the billed part only',/3,540/.test(T.reminderText('Local Client'))&&!/6,000|7,080|6,540/.test(T.reminderText('Local Client')),T.reminderText('Local Client'));

await T.commit({inv:{add:bill('b2','SC/T/002','Far Client',100000,{monthKeys:['far client|2026-01']})}});
eq('a billed plan month counts',[...await tiles(),statement('Far Client')],[107080,107080,100000]);
eq('balances agree',balances(),[]);
