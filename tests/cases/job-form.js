// New job: a short form, everything else under “More”. Editing a job shows all of it.
const d=T.today(),A='Local Client',R='Registered',seen=()=>$$('#dlg input,#dlg select,#dlg textarea').filter(e=>e.checkVisibility()&&e.type!=='file').map(e=>e.id||e.className.split(' ')[0]),msg=()=>$('#toast').style.display==='block'?$('#toast').innerText:'';
const prof=(name,o)=>{const p=T.profiles.find(x=>x.name===name);return T.commit({prof:{id:p.id,base:p,mine:{...p,...o}}})},open=async()=>{$('#add').click();await Z(80)},save=async()=>{const n=T.shoots.length;$('#frm').requestSubmit();for(let i=0;i<30&&T.shoots.length===n;i++)await Z(50);await Z(80);return T.shoots[T.shoots.length-1]};
localStorage.setItem('sc.reminded',d);$('.nav [data-view="dash"]').click();await open();
eq('a new job without a client: the short form',[$('#fmore').open,seen()],[false,['fcsel','fproj','fwork','fdate','fdue','fn','fk','famt','fbill','fadv']]);
set('#fcsel',A);await Z(40);eq('with the client’s default payment: no billing boxes',seen(),['fcsel','fproj','fwork','fdate','fdue','fn','fk','famt','fuse','fadv']);
set('#fn','4');eq('the number of items gives the amount',[$$('#rows .rr').length,$('#famt').value,$('#famt').readOnly],[4,'4000',true]);set('#fk','photo');eq('the type goes to every item',[...new Set($$('#rows .rr').map(e=>e.dataset.kind+' '+e.querySelector('.rname').value.split(' ')[0]))],['photo Photo']);
ok('“More” says what is in it',/expenses/.test($('#fmoreh').textContent),$('#fmoreh').textContent);set('#fproj','Short form job');let s=await save();
eq('saved with four photos at the client’s rate',[s.client,s.project,s.reels.map(r=>r.kind).join(),s.amount,s.bill,s.custom],[A,'Short form job','photo,photo,photo,photo','4000','reel',false]);
ok('the message offers the job',/Job saved/.test(msg()),msg());$('#toast button').click();await Z(120);eq('Open job: that job, opened',[$('.shoot.hit')?.dataset.id,$('#vback span').textContent],[s.id,'Dashboard']);

// another type among them, and the line that tells it
await open();set('#fcsel',A);set('#gn','2');set('#gk','carousel');$('#gadd').click();set('#gn','3');set('#gk','reel');$('#gadd').click();await Z(40);eq('two types: Mixed, and the line says which',[$('#fk').value,$('#fk').selectedOptions[0].textContent,$('#fmoreh').textContent],['','Mixed','2 carousels, 3 reels']);
set('#fk','reel');eq('a type for all again',[$$('#rows .rr').every(e=>e.dataset.kind==='reel'),$('#fk').value],[true,'reel']);$('#dlg').close();

// nothing that is wrong stays out of sight, and the message is above the window
await open();$('#frm').requestSubmit();await Z(60);eq('without a client: said so, above the window',[msg(),$('#toast').parentElement.id,$('#toast').matches(':popover-open')],['Choose a client before saving the job','dlg',true]);
set('#fcsel','No State');$('#fuse').checked=false;fire($('#fuse'),'change');set('#fbill','fixed');set('#famt','500');set('#fincl','-1');$('#fmore').open=false;$('#frm').requestSubmit();await Z(60);eq('a wrong box under “More”: it opens there',[$('#fmore').open,document.activeElement.id],[true,'fincl']);
$('#dlg').close();await Z(40);eq('the window closes: the message stays on the page',[$('#toast').parentElement===document.body,$('#toast').style.display],[true,'block']);

// per day: the number of days belongs to the job, also with the default payment
await prof(R,{bill:'day',rate:'10000',incl:'5',extra:'2000'});await open();set('#fcsel',R);await Z(40);ok('days can be typed, the rate not',seen().includes('fdays')&&!seen().includes('frate')&&!$('#fdays').disabled,seen());
set('#fdays','2');set('#fn','7');eq('two days and two extra items',[$('#famt').value,$('#fxs').textContent],['24000','2 extra reels: +4,000.00']);s=await save();eq('saved as the default payment',[s.days,s.amount,s.custom,s.incl],['2','24000',false,'5']);
await open();set('#fcsel',R);eq('the next one starts with one day',$('#fdays').value,'1');$('#dlg').close();

// editing: everything is open, and items that were worked on are not dropped without a question
const e=job(A,d,3,{notes:'Call first',location:'Munnar'});e.reels[1].delivered='';e.reels[2].delivered='';e.doneOn='';e.reels[2].stage='completed';await T.commit({add:[e]});T.showView('jobs');T.render();
$(`.shoot[data-id="${e.id}"] .jtog`).click();$(`.shoot[data-id="${e.id}"] [data-a="edit"]`).click();await Z(100);eq('all of it is open, and the line sums it up',[$('#fmore').open,$('#fmoreh').textContent],[true,'1 of 3 delivered · Munnar · notes']);
let asked=0,say=false;window.confirm=()=>{asked++;return say};set('#fn','1');eq('fewer items: asks first, and No keeps them',[asked,$('#fn').value,$$('#rows .rr').length],[1,'3',3]);say=true;set('#fn','1');eq('Yes removes them',[asked,$$('#rows .rr').length],[2,1]);
set('#fn','5');set('#fn','2');eq('new ones that nobody worked on go without a question',[asked,$$('#rows .rr').length],[2,2]);$('#frm').requestSubmit();await Z(200);eq('saved',[T.shoots.find(x=>x.id===e.id).reels.length,msg()],[2,'Saved']);
$(`.shoot[data-id="${e.id}"] [data-a="dup"]`).click();await Z(100);eq('a copy starts short',[$('#fmore').open,$('#fclient').value],[false,A]);$('#dlg').close();
eq('balances agree',balances(),[]);
