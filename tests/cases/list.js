// only 100 job cards are drawn at a time, and nothing gets hidden by that
const l=Array.from({length:230},(_,i)=>job(i%2?'Local Client':'Registered',T.addDays(T.today(),-i),1,{project:'P'+i,created:1e12-i}));
await T.commit({add:l});const cards=()=>$$('#list .shoot').length;
$('.nav [data-view="dash"]')?.click();T.showView('dash');T.render();
T.showView('jobs');eq('drawn when the page opens',cards(),100);ok('says how many more',/130 not shown/.test($('#lmore').textContent),$('#lmore').textContent);
$('#lmore').click();eq('100 more',cards(),200);$('#lmore').click();eq('all, and no button',[cards(),!!$('#lmore')],[230,false]);
set('#q','P229');await Z(300);eq('search finds one that was not drawn',cards(),1);set('#q','');await Z(300);eq('back to 100',cards(),100);
T.showView('dash');T.openJob(l[180].id);await Z(200);ok('a job far down opens',!!$(`#list .shoot[data-id="${l[180].id}"]`));
// the bill lookup follows every change
const j=l[0].id;ok('not billed',!T.billedIn(j));
await T.commit({inv:{add:bill('i1','SC/T/001','Registered',1000,{jobIds:[j],kind:'services'})}});
eq('billed',[T.billedIn(j)?.no,T.billedIn(j,'reimb')?.no||'',T.billedIn(j,'services')?.no],['SC/T/001','','SC/T/001']);
await T.commit({inv:{patch:{id:'i1',cancelled:{date:T.today()}}}});ok('not after it is cancelled',!T.billedIn(j));
await T.commit({inv:{add:bill('i2','SC/T/002','Far Client',100000,{monthKeys:['far client|2026-02']})}});eq('plan month',T.monthBilled('far client|2026-02')?.no,'SC/T/002');
await T.commit({inv:{del:'i2'}});ok('not after it is deleted',!T.monthBilled('far client|2026-02'));
