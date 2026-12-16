// Story Notes: a calendar also shows what the StoryCraft calendar shows, as Settings says. The dates stay in the jobs and bills.
const t=T.today(),setB=async o=>{const b=T.metaBase(),r=await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(60);return r};
const evs=()=>[...$$('#ntpage .ntcal .ev')],has=re=>evs().some(e=>re.test(e.textContent)),one=re=>evs().find(e=>re.test(e.textContent));
await T.commit({add:[job('Cal Client',t,1,{id:'cj1',project:'Shoot one'}),job('Cal Client',t,1,{id:'cj2',work:'edit',project:'Edit one'}),job('Due Client',T.addDays(t,-2),1,{id:'cj3',reels:[{id:'cr1',kind:'reel',name:'R',delivered:'',due:t}],doneOn:''})]});
await T.commit({lead:{add:{id:'cl1',name:'Cal Lead',stage:'new',follow:t,fnote:'',created:Date.now()}}});
await T.commit({pb:{add:{id:'cp1',vendor:'Cal Landlord',amount:'500',due:t,desc:'',created:Date.now()}}});
await T.commit({inv:{add:bill('ci1','SC-901','Cal Client',5000,{jobIds:['cj1'],due:t})}});
$('#ntb').click();await Z(300);
const other=T.ntNew({title:'Diary',blocks:[T.ntBlk('todo','Call the studio',{due:t})]}),d=T.ntNewDb('calendar',{title:'Plan'});d.db.props=[{id:'du',n:'Day',t:'date'}];d.db.views=[{id:'v1',n:'Calendar',t:'calendar',date:'du'}];T.ntTouch(d);const r=T.ntNewRow(d,{title:'Own page',p:{du:{s:t}}});T.ntGo(d.id);await Z(80);

for(const [n,re] of [['a shoot',/● Cal Client – Shoot one/],['an edit job',/✂ Cal Client – Edit one/],['a delivery',/Due · Due Client/],['a payment',/Collect · Cal Client/],['a bill to pay',/Pay · Cal Landlord/],['a follow-up',/Follow up · Cal Lead/],['a line of another note',/⏰ Call the studio/]])ok('shows '+n,has(re),evs().map(e=>e.textContent));
eq('its own page is there once',[$$('#ntpage .ntcal [data-row="'+r.id+'"]').length,has(/Own page/)],[1,false]);ok('all on their day',evs().filter(e=>/Shoot one|Cal Lead|Cal Landlord/.test(e.textContent)).every(e=>e.closest('[data-day]').dataset.day===t),'');
const from=T.addDays(t,-400),to=T.addDays(t,400),bills=T.calItems(from,to,['bill']);ok('bills to create are in the list',bills.length>0&&bills.length===new Set(T.raiseItems().filter(x=>!x.quiet&&x.d>=from&&x.d<=to).map(x=>x.c+'|'+x.d)).size,bills.length);

// the StoryCraft calendar shows the same things and the notes
$('#calb').click();await Z(80);const big=[...$$('#cal .ev')].map(e=>e.textContent);ok('the StoryCraft calendar has them too, with the notes once',[/Shoot one/,/Edit one/,/Due · Due Client/,/Cal Landlord/,/Cal Lead/].every(x=>big.some(y=>x.test(y)))&&big.filter(x=>/Own page/.test(x)).length===1,big);$('#ntb').click();await Z(150);

// the search of the database
const q=$('#ntpage .ntdq');q.value='landlord';fire(q,'input');await Z(40);eq('the search also looks in them',evs().map(e=>e.textContent),['Pay · Cal Landlord']);const q2=$('#ntpage .ntdq');q2.value='';fire(q2,'input');await Z(40);

// a change in a job shows at once
await T.commit({add:[job('Cal Client',t,1,{id:'cj4',project:'Came later'})]});T.render();await Z(80);ok('a new job shows without opening the page again',has(/Came later/),'');

// Settings
$('#set').click();await Z(60);$('#snav [data-sk=ntcal]').click();const box=k=>$(`#sfrm [data-ord="ntCalKinds"] [data-k="${k}"] input`);ok('Settings has a tick for each kind',['shoot','edit','work','bill','pay','pb','fu','note'].every(k=>box(k)?.checked),$('#sfrm [data-ord="ntCalKinds"]').textContent);
for(const k of ['pay','pb','note'])box(k).click();$('#sfrm').requestSubmit();await Z(400);eq('and they are saved',T.B.ntCalKinds,'shoot,edit,work,bill,-pay,-pb,fu,-note');$('#ntb').click();await Z(150);
ok('what has no tick is not shown',!has(/Collect ·|Pay ·|⏰/)&&has(/Shoot one/)&&has(/Cal Lead/),evs().map(e=>e.textContent));$('#calb').click();await Z(80);ok('the StoryCraft calendar still shows all',[...$$('#cal .ev')].some(e=>/Cal Landlord/.test(e.textContent)),'');$('#ntb').click();await Z(150);
await setB({ntCalKinds:T.ORD.ntCalKinds.l.map(x=>'-'+x[0]).join()});T.render();await Z(40);eq('all off leaves only the own pages',[evs().length,$$('#ntpage .ntcal [data-row]').length],[0,1]);await setB({ntCalKinds:''});T.render();await Z(40);ok('and back',has(/Collect ·/),'');

// a click opens the thing and adds no page
const n=T.ntRows(d).length;one(/Shoot one/).click();await Z(120);eq('a click opens the job, and adds no page',[!$('#vjobs').hidden,T.ntRows(d).length,!!$('#list .shoot[data-id="cj1"]')],[true,n,true]);$('#vback').click();await Z(150);eq('Back leads to the same calendar',[$('#ntdlg').open,T.ntOpen,has(/Shoot one/)],[true,d.id,true]);
one(/Cal Landlord/).click();await Z(120);eq('a bill to pay opens',[T.ntRows(d).length,$('#xdlg').open],[n,true]);$('#xdlg').close();if(!$('#ntdlg').open){$('#ntb').click();await Z(120)}
d.lock=true;T.ntDraw();await Z(40);one(/Call the studio/).click();await Z(80);eq('also in a locked database, and a note opens',T.ntOpen,other.id);d.lock=false;
T.ntGo(d.id);await Z(60);$(`#ntpage [data-day="${t}"]`).click();await Z(80);eq('a click on the empty part of a day asks what to add',[...$$('#calpop button')].map(e=>e.textContent.trim().replace(/^\S+ /,'')),['Page in this calendar','Job','Reminder','Follow-up','Bill to pay','Business expense']);$('#calpop button').click();await Z(80);eq('and can still add a page',T.ntRows(d).length,n+1);
eq('nothing went wrong',__err,[]);
await T.ntFlushAll();
