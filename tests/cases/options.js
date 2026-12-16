// Settings: every choice can be reached, is saved, gets along with the other Mac, and does what it says
const d=T.today(),A='Local Client',P='Far Client';try{localStorage.setItem('sc.reminded',d)}catch(e){}
const setB=async o=>{const b=T.metaBase(),r=await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(30);return r};
const open=async k=>{$('#set').click();await Z(60);$(`#snav [data-sk="${k}"]`).click()},save=async()=>{$('#sfrm').requestSubmit();await Z(300)},val=k=>{const e=$('#s_'+k);return e.type==='checkbox'?(e.checked?'1':''):e.value.trim()};
const shown=e=>!!e&&!e.closest('.hide,[hidden]'),go=(g,t)=>{$(`.nav [data-grp="${g}"]`).click();if(t)$(`#vtabs [data-tab="${t}"]`).click()},tabs=()=>$$('#vtabs [data-tab]').map(e=>e.dataset.tab);
const std=k=>T.BDEF[k],back=async(...ks)=>setB(Object.fromEntries(ks.map(k=>[k,std(k)])));

// the pages of Settings
eq('every setting has its place in Settings',T.BF.filter(k=>!$('#s_'+k)),[]);eq('every section is in the menu of Settings, and the other way round',$$('#sfrm [data-sp]').map(e=>e.dataset.sp).sort(),T.SETS.flatMap(g=>g[1].map(x=>x[0])).sort());
eq('every list has its place, and its standard is stored as empty',Object.keys(T.ORD).filter(k=>!$(`[data-ord="${k}"]`)||std(k)!==''),[]);
const first=JSON.stringify(T.business);await open('biz');await save();eq('saving without a change stores nothing new',JSON.stringify(T.business),first);

// every choice: change it in the form, save, read it back from Google Drive
await open('biz');const want={},own={gstin:'32AAAAA0000A1ZK',pan:'AAAAA0000A',email:'studio@example.test',itemTypes:'Reel\nFilm',terms:'Pay soon.'};
for(const k of T.BF){const e=$('#s_'+k);
 if(T.ORD[k]){$$(`[data-ord="${k}"] .ordr input`).find(x=>!x.disabled).click();$(`[data-ord="${k}"] .ordr:last-child [data-mv="-1"]`)?.click()}
 else if(k==='newItems')$('#defadd').click();else if(e.type==='checkbox')e.click();else if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;fire(e,'change')}
 else set('#s_'+k,e.type==='color'?'#123456':e.type==='number'?'3':own[k]||'Own '+k);
 want[k]=val(k)}
eq('every choice can be changed',T.BF.filter(k=>want[k]===T.B[k]),[]);await save();eq('and is saved',T.BF.filter(k=>T.B[k]!==want[k]),[]);eq('also in the file in Google Drive',T.BF.filter(k=>driveFile().business[k]!==want[k]),[]);
await T.load(true);T.render();await open('biz');eq('Settings shows it again',T.BF.filter(k=>val(k)!==want[k]),[]);
for(const v of ['dash','jobs','remind']){(v==='jobs'?$('.navhid [data-view="jobs"]'):v==='dash'?$('.nav [data-view="dash"]'):$('#rmb')).click();await Z(60)}ok('the pages open with all choices changed',$('#vtitle').textContent==='Reminders');
{const s=JSON.parse(first);await setB(Object.fromEntries(T.BF.map(k=>[k,s[k]??std(k)])))}

// two Macs: each changes something else. An older app on the other Mac has none of the new choices
await open('layout');set('#s_lHead','band');await otherMac(x=>{x.business={...x.business,billMode:'amount',color:'#aa3355'}});await save();eq('both changes are kept',[T.B.lHead,T.B.billMode,T.B.color],['band','amount','#aa3355']);
await otherMac(x=>{for(const k of Object.keys({...T.LDEF}))delete x.business[k];delete x.business.billMode;x.business.color='#4db6c4'});await T.load(true);T.render();eq('data without the choices: the standard',[T.B.lHead,T.B.billMode],['plain','detail']);

// find a setting, lists with arrows, back to standard
await open('biz');set('#sfind','paise');ok('finds a setting by its words',$('#sfound button b')?.textContent.includes('paise')&&$('#snav').classList.contains('hide'),$('#sfound').textContent);$('#sfound button').click();ok('and opens it',shown($('#s_paise'))&&$('[data-sp="look"]').hidden===false&&document.activeElement.id==='s_paise',document.activeElement.id);
set('#sfind','modern');ok('a choice is found too',$('#sfound').textContent.includes('Modern'),$('#sfound').textContent);set('#sfind','zzzz');ok('nothing found is said',$('#sfound').textContent.startsWith('No setting'));set('#sfind','');ok('and the menu is back',!$('#snav').classList.contains('hide'));
$('#snav [data-sk="dash"]').click();const keys=()=>$$('[data-ord="dashTiles"] .ordr').map(e=>e.dataset.k),mv=(k,n)=>$(`[data-ord="dashTiles"] [data-k="${k}"] [data-mv="${n}"]`).click();
mv('out',-1);mv('out',-1);mv('out',-1);eq('a line is moved to the top',keys(),['out','inc','exp','left']);ok('the arrow keeps the focus',document.activeElement.closest('.ordr')?.dataset.k==='out');eq('stored in this order',$('#s_dashTiles').value,'out,inc,exp,left');$('[data-sp="dash"] [data-std]').click();eq('back to standard: empty, in the first order',[$('#s_dashTiles').value,keys()],['',['inc','exp','left','out']]);await save();
eq('a line that a later version adds comes at its place',T.ordRead('dashTiles','out,-exp').map(x=>x.k+(x.on?'':' off')),['inc','out','exp off','left']);

// menu and first page
await setB({menuPages:'-search,-remind,-leads,-profit,-taxsum,-rep,-iex,-collect'});ok('pages without a tick leave the menu',!shown($('#srb'))&&!shown($('#rmb'))&&!shown($('#iex'))&&!shown($('.nav [data-grp="insights"]'))&&shown($('#set'))&&shown($('.nav [data-view="dash"]')));
go('work');ok('and the tabs',!tabs().includes('leads')&&tabs().includes('jobs'),tabs());go('money');ok('also in Money, where the names of the two halves stay',!tabs().includes('collect')&&/^Money in.*Money out/.test($('#vtabs').textContent),$('#vtabs').textContent);$('#crm').click();ok('a button elsewhere still opens the page, with its tab',tabs().includes('leads')&&$('#vtitle').textContent.startsWith('Leads'));await back('menuPages');ok('all are back',shown($('#srb'))&&shown($('.nav [data-grp="insights"]')));
$('.nav [data-view="dash"]').click();await setB({startPage:'collect'});T.startAt(true);ok('the app opens on the chosen page, without a way back',$('#vtitle').textContent==='Collect payments'&&$('#vback').hidden,$('#vtitle').textContent);go('work','jobs');T.startAt(true);ok('not when you already went to another page',$('#vtitle').textContent==='Jobs');await back('startPage');

// Dashboard
$('.nav [data-view="dash"]').click();await setB({dashParts:'table,-chart,due,bar,tiles,lists,-leads',dashTiles:'out,-exp,inc,left',dueOpen:'1'});await Z(60);
eq('the parts stand in the chosen order',$$('#vdash>*').filter(shown).map(e=>e.dataset.dp).filter(k=>k!=='leads'),['table','due','bar','tiles','lists']);eq('the amounts too',$$('#dkpi>*').map(e=>e.querySelector('span').textContent),['Outstanding from clients','Income received','Cash left']);ok('Due soon is open',$('#ddue details').open);
$('#ddue summary').click();await Z(60);T.render();ok('closed by hand it stays closed',!$('#ddue details').open);await back('dashParts','dashTiles','dueOpen');eq('back in the first order',$$('#vdash>*').map(e=>e.dataset.dp),['due','bar','tiles','chart','lists','leads','table']);

// Jobs page
await T.commit({add:[job(A,d,2,{id:'o1',project:'Film one'}),job(P,T.addDays(d,-3),1,{id:'o2',project:'Film two'})]});go('work','jobs');
await setB({jobTiles:'owed,-all,pending,-done',jobFacts:'Delivery,-Shoot,Billing,-Editing',jobSort:'client',jobOpen:'1',planOpen:'1'});await Z(60);
eq('the figures',$$('#stats .tile').map(e=>e.dataset.t),['owed','pending']);ok('every job is open, with the chosen details first',$$('#list .shoot').every(e=>e.querySelector('.facts'))&&$$('#list .shoot .facts')[0].querySelector('dt').textContent==='Delivery'&&!$$('#list .facts dt').some(e=>/Shoot|Editing/.test(e.textContent)),$$('#list .facts')[0]?.textContent);
ok('sorted by client, Monthly clients open',$('#sort').value==='client'&&$('#plans details').open);const row=id=>$(`#list .shoot[data-id="${id}"]`);row('o1').querySelector('.jtog').click();await Z(60);ok('a job can be closed',!row('o1').querySelector('.facts')&&!!row('o2').querySelector('.facts'));T.openJob('o1');await Z(60);ok('and a link opens it again',!!row('o1').querySelector('.facts'));
set('#sort','date');$('#jclr').click();ok('Clear goes back to the chosen order',$('#sort').value==='client');await back('jobTiles','jobFacts','jobSort','jobOpen','planOpen');await Z(60);ok('closed again',!row('o1').querySelector('.facts')&&$('#sort').value==='added'&&!$('#plans details').open);

// the job form: parts on the form itself
await setB({formParts:'notes,people'});$('#add').click();await Z(60);ok('the ticked parts stand on the form',!!$('#fnotes').closest('#fshort')&&!!$('#fby').closest('#fshort')&&!!$('#floc').closest('#fmore')&&!$('#fmoreh').textContent.includes('notes'),$('#fmoreh').textContent);
set('#fcsel',A);set('#fnotes','A note on the form');set('#fproj','Film three');$('#frm').requestSubmit();await Z(300);const n3=T.shoots.find(s=>s.project==='Film three');eq('and are saved',n3?.notes,'A note on the form');T.openJob(n3.id);
await setB({formParts:T.ORD.formParts.l.map(x=>x[0]).join()});$('#add').click();await Z(60);ok('with all parts on the form there is no More',!shown($('#fmore')));$('#dlg').close();await back('formParts');$('#add').click();await Z(60);ok('the standard: all under More',shown($('#fmore'))&&!$('#fshort').children.length&&!!$('#fnotes').closest('#fmore'));$('#dlg').close();

// Reminders and Due soon
await T.commit({add:[job(A,T.addDays(d,-20),5,{id:'lp1'})]});await T.commit({inv:{add:bill('late1','SC-701',A,5000,{jobIds:['lp1'],due:T.addDays(d,-5),date:T.addDays(d,-20)})}});const kinds=f=>[...new Set(f().map(x=>x.k))];ok('a late payment is in both',kinds(T.remItems).includes('pay')&&kinds(T.soonItems).includes('pay'));const n=+$('#rmn').textContent,pays=T.remItems().filter(x=>x.k==='pay').length;
await setB({remKinds:'-pay',soonKinds:'-pay'});$('#rmb').click();await Z(60);ok('a kind without a tick is in neither, nor in the number in the menu',!kinds(T.remItems).includes('pay')&&!kinds(T.soonItems).includes('pay')&&(+$('#rmn').textContent||0)===n-pays,$('#rmn').textContent);
ok('the page says what is left out',$('#rmlist').textContent.includes('Not shown on this page: Payments to collect.')&&!$('#rmsum').textContent.includes('To collect'),$('#rmlist').textContent.slice(-160));$('#dub').click();await Z(60);ok('Due soon too',$('#dulist').textContent.includes('Not shown on this page: Payments to collect.'));
await setB({remKinds:'pay,bill,work',soonKinds:''});$('#rmb').click();await Z(60);ok('in the chosen order',$('#rmlist .dsec').dataset.k==='pay');await back('remKinds','soonKinds');ok('nothing is left out in the standard',!$('#rmlist').textContent.includes('Not shown'));
const tst=$('#toast');tst.textContent='';try{localStorage.removeItem('sc.reminded')}catch(e){}await T.commit({add:[job(A,T.addDays(d,-40),2)]});await setB({dayMsg:''});T.remindNow();ok('no message when the app opens',tst.textContent===''&&!localStorage.getItem('sc.reminded'),tst.textContent);await back('dayMsg');localStorage.setItem('sc.reminded',d);

// amounts without .00, weeks from Sunday
await setB({paise:''});eq('amounts without paise that are zero',[T.inr(12000),T.inr(12000.5),T.inr(0)],['12,000','12,000.50','0']);
await setB({weekStart:'sun'});$('#calb').click();await Z(60);const c1=()=>{const e=$('#vcal .cal,#caldlg .cal,.cal');return [e.querySelector('.dh').textContent,+e.querySelector('.dn').textContent]};const f=new Date(+d.slice(0,4),+d.slice(5,7)-1,1),sun=new Date(f);sun.setDate(1-f.getDay());eq('a week starts on Sunday',c1(),['Sun',sun.getDate()]);await back('weekStart');$('#calb').click();await Z(60);const mon=new Date(f);mon.setDate(1-(f.getDay()+6)%7);eq('or on Monday',c1(),['Mon',mon.getDate()]);
await T.libs();const i0=T.invoices.find(x=>x.no==='SC-701'),docs=()=>[T.invoicePdf({...i0,received:1000,balance:4000},null),T.receiptPdf({id:'r',no:'RC-9',date:d,client:A,amount:2500,mode:'UPI',allocs:[{k:'adv',amt:2500}],balance:700,from:T.bizNow(),to:{name:A},biz:'Test Studio'},null),T.statementPdf(A,T.addDays(d,-60),d,null).doc,T.buildPdf(A,T.addDays(d,-60),d,T.shoots.filter(s=>s.client===A),true,true),T.caPdf(T.caBook('2026-04-01','2027-03-31'),null),
 ...[{},{doc:'slip'}].map(x=>T.staffPdf({id:'v',no:'PV-3',date:d,name:'Asha',amount:3000,mode:'Cash',from:T.bizNow(),biz:'Test Studio',items:[{k:'shoot',j:'a',label:'Shoot fee',amt:3000,due:3000}],adjs:[],owed:500,emp:{},...x},null,{}))].map(x=>pdfText(x).map(t=>t.t).join('|'));
const without=docs();await back('paise');const with0=docs();eq('a PDF always has them',without.map((x,n)=>x===with0[n]),without.map(()=>true));ok('12,000.00 again',T.inr(12000)==='12,000.00');

// numbers
const rc0=T.nextRc(),pv0=T.nextPv();await setB({rcPrefix:'R26-',pvPrefix:'V-',cnPrefix:'C-',rbPrefix:'EXP-',fyNum:''});eq('receipts and vouchers count on with the new letters',[T.nextRc(),T.nextPv()],['R26-'+rc0.slice(3),'V-'+pv0.slice(3)]);eq('reimbursement bills and credit notes',[T.nextNo('reimb',d).slice(0,4),T.nextNo('cn',d).slice(0,2)],['EXP-','C-']);await setB({fyNum:'1'});ok('also by financial year',/^EXP\/\d\d-\d\d\/001$/.test(T.nextNo('reimb',d))&&/^C\/\d\d-\d\d\/001$/.test(T.nextNo('cn',d)),[T.nextNo('reimb',d),T.nextNo('cn',d)]);
await open('bills');set('#s_prefix','STORYCRAFT-LONG-');$('#s_gstReg').checked=true;fire($('#s_gstReg'),'change');set('#s_prefix','STORYCRAFT-LONG-');ok('a number that is too long for GST is pointed out',$('#nowarn').textContent.includes('16 characters')&&$('#noex').textContent.includes('Receipt R26-001'),[$('#nowarn').textContent,$('#noex').textContent]);set('#s_prefix','SC-');eq('a good one is not',$('#nowarn').textContent,'');await save();await back('rcPrefix','pvPrefix','cnPrefix','rbPrefix','fyNum');

// a new bill, and what opens after it
let opened=0;const op=T.desk.shell.openPath;T.desk.shell.openPath=async(...a)=>{opened++;return op.apply(T.desk.shell,a)};
await setB({billMode:'summary',billShow:'',billDocs:'',billNote:'Own note',billDays:'10',quoteNote:'Own quote note',billOpen:'',billSend:'',['emp:asha']:'{}'});
T.openBill(A);eq('a new bill starts as chosen',[$('#bmode').value,$('#bshow').checked,$('#bdocs').checked,$('#bnotes').value,$('#bdue').value],['summary',false,false,'Own note',T.addDays(d,10)]);const i=await make();eq('nothing opens after it',[opened,$('#snddlg').open],[0,false]);eq('what the bill keeps has no choices about the app, no lists, nothing about staff',Object.keys(i.from).filter(k=>k in T.BDEF?!T.KEEPB.includes(k):/:/.test(k)),[]);ok('but its layout and the terms',i.from.lHead==='plain'&&!!i.from.terms&&!('billMode' in i.from));eq('and the note',i.notes,'Own note');
T.openQuote(null,A);eq('a new quotation has its note',$('#qnotes').value,'Own quote note');$('#qfdlg').close();eq('days to pay count for what is late',T.billDue({date:d,client:A}),T.addDays(d,10));
await back('billMode','billShow','billDocs','billNote','billDays','quoteNote','billOpen','billSend');await T.commit({add:[job(A,d,1)]});T.openBill(A);eq('the standard again',[$('#bmode').value,$('#bshow').checked,$('#bdocs').checked,$('#bnotes').value],['detail',true,true,'']);await make();ok('the PDF and the Send window open',opened===1&&$('#snddlg').open,opened);$('#snddlg').close();

// the look of the app on this Mac
await open('look');$('#accs [data-ac="blue"]').click();$('#sizes [data-sz="large"]').click();const R=document.documentElement;ok('colour and text size at once',R.dataset.accent==='blue'&&R.dataset.size==='large'&&getComputedStyle(R).getPropertyValue('--brand').trim()==='#64a2f4'&&localStorage.getItem('pp.accent')==='blue');ok('the menu still fills the window, and no more',Math.abs($('.side').getBoundingClientRect().height-innerHeight)<2,[$('.side').getBoundingClientRect().height,innerHeight]);$('[data-sp="look"] [data-std]').click();ok('back to the standard look',!R.dataset.accent&&!R.dataset.size&&localStorage.getItem('pp.accent')===null);$('.nav [data-view="dash"]').click();
