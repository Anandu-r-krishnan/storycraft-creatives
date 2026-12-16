// the exchange rate can be left off a bill or receipt; a PDF can be made later for a receipt or a staff payment; the side menu and the boxes take a colour
const d=T.today(),U='Dollar Client';
await T.commit({prof:{id:'u1',mine:{id:'u1',name:U,bill:'reel',rate:'100',cur:'USD'}}});
const setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(30)};
const texts=doc=>pdfText(doc).map(x=>x.t).join(' | '),has=doc=>/Exchange rate/.test(texts(doc));
await T.libs();
const bl=o=>bill('x','SC/X',U,100,{cur:'USD',fx:90,export:true,from:{...T.B},...o});
ok('a bill prints the rate as before',has(T.invoicePdf(bl(),null,[])),texts(T.invoicePdf(bl(),null,[])));
const off=T.invoicePdf(bl({fxp:'0'}),null,[]);ok('not when this bill says so, and it still says export',!has(off)&&/export of services/i.test(texts(off)),texts(off));
ok('not when the client says so',!has(T.invoicePdf(bl({to:{name:U,fxp:'0'}}),null,[])));
ok('not when Settings said so',!has(T.invoicePdf(bl({from:{...T.B,lFx:'0'}}),null,[])));
ok('the bill comes before the client, the client before Settings',has(T.invoicePdf(bl({fxp:'1',to:{name:U,fxp:'0'}}),null,[]))&&has(T.invoicePdf(bl({to:{name:U,fxp:'1'},from:{...T.B,lFx:'0'}}),null,[])));
const rc={id:'r1',no:'RC-X',date:d,client:U,amount:10,cur:'USD',fx:90,mode:'UPI',allocs:[],from:{...T.B},to:{name:U},biz:'Test Studio'};
ok('the same for receipts',has(T.receiptPdf(rc,null))&&!has(T.receiptPdf({...rc,fxp:'0'},null))&&!has(T.receiptPdf({...rc,from:{...T.B,lFxR:'0'}},null)));

// a receipt saved without a PDF keeps the balance, shows Make PDF, and the PDF is made then
await T.commit({add:[job(U,d,2,{rate:'100',amount:'200'})]});
await setB({lFxR:'0'});T.openReceipt(U);await Z(100);ok('the tick follows Settings',!$('#rcfxp').checked&&!$('#rcfxpl').classList.contains('hide'));
$('#rcfxp').click();set('#rcfx','90');set('#rcamt','50');$('#rcpdf').checked=false;$('#rcfrm').requestSubmit();await Z(600);
const r=T.receipts.at(-1);eq('saved without a file, with the balance and the choice',[!r.file,r.balance,r.fxp],[true,150,'1']);
$('#pays').click();await Z(100);const mk=$(`#rclist [data-redo="${r.id}"]`);ok('the list offers Make PDF',mk?.textContent==='Make PDF',$('#rclist').textContent);
mk.click();for(let i=0;i<60&&!T.receipts.at(-1).file;i++)await Z(100);await Z(200);
ok('the PDF is made and kept with it',!!T.receipts.at(-1).file&&Object.keys(T.files).some(k=>k.endsWith('/receipts/'+T.receipts.at(-1).file)),T.receipts.at(-1));

// a staff payment with no document
{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,staff:['Helper']}}})}$('#pinew').click();await Z(100);set('#spname','Helper');set('#spamt','500');set('#spdoc','');$('#spgo').click();await Z(600);
const v=T.staffPays.at(-1);ok('saved without a document, what is owed is kept',!!v&&!v.file&&v.owed===0,v);
T.render();await Z(100);ok('the list offers Make PDF for it',$$('#spays button').some(b=>b.textContent==='Make PDF'),$('#spays').textContent);

// colours of the side menu and the boxes
const bg=s=>getComputedStyle($(s)).backgroundColor,was=[bg('.side'),bg('#q'),bg('#sfrm fieldset')];
set('#sideany','#ffe8c2');set('#boxany','#1d3b5c');await Z(400);
eq('side menu and boxes take the colours',[bg('.side'),bg('#q'),bg('#sfrm fieldset')],['rgb(255, 232, 194)','rgb(29, 59, 92)','rgb(29, 59, 92)']);
const col=getComputedStyle($('.nav button')).color;ok('the menu text is dark on a light menu',+/\d+/.exec(col)[0]<90,col);
$('#sides [data-own]').click();$('#boxs [data-own]').click();await Z(400);eq('Standard brings the first colours back',[bg('.side'),bg('#q'),bg('#sfrm fieldset')],was);
set('#bgany','#203040');await Z(400);$('#pinew').click();await Z(400);ok('with only a background chosen, boxes are no longer black',bg('#q')!==was[1]&&bg('#sfrm fieldset')!==was[2],[bg('#q'),bg('#sfrm fieldset')]);
// nothing outside the side menu stays near black once a background is chosen
const dark=$$('body *').filter(e=>!e.closest('.side,#toast')).filter(e=>{const m=(getComputedStyle(e).backgroundColor.match(/[\d.]+/g)||[]).map(Number);return m.length>2&&(m[3]??1)>.5&&Math.max(m[0],m[1],m[2])<32});
eq('no near-black boxes are left',[...new Set(dark.map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+getComputedStyle(e).backgroundColor+' '+getComputedStyle(e).colorScheme+' '+e.closest('dialog')?.id+e.closest('dialog')?.open))],[]);
$('#bgs [data-own]').click();
const shut=()=>$$('dialog[open]').forEach(x=>x.close());shut();

// the tick on the bill, and the rule of the client, go with the bill
await setB({lFxR:'1'});await T.commit({add:[job(U,d,3,{rate:'100',amount:'300'})]});
T.openBill(U);await Z(300);set('#bfx','90');ok('the bill starts ticked',$('#bfxp').checked&&!$('#bfxpl').classList.contains('hide'));$('#bfxp').click();
let b1=await make();eq('the bill is saved with the choice',b1.fxp,'0');ok('and its PDF has no rate',!has(T.invoicePdf(b1,null,[])));await Z(500);shut();
const p=T.profiles.find(x=>x.name===U);T.openProfile(p);await Z(100);ok('the client’s choice is offered for a dollar client',!$('#c_fxpl').classList.contains('hide'));shut();
await T.commit({prof:{id:p.id,base:p,mine:{...p,fxp:'0'}}});
await T.commit({add:[job(U,d,1,{rate:'100',amount:'100'})]});T.openBill(U);await Z(300);set('#bfx','90');ok('a new bill follows the client',!$('#bfxp').checked);
b1=await make();ok('and prints no rate',!b1.fxp&&b1.to.fxp==='0'&&!has(T.invoicePdf(b1,null,[])),b1);await Z(500);shut();

// the voucher that was saved without a document is made now
const makeBtn=()=>$$('#spays button').find(b=>b.textContent==='Make PDF');T.render();await Z(100);makeBtn().click();
for(let i=0;i<5&&!$('#pvdlg').open;i++){await Z(900);if(!$('#pvdlg').open)$('#exdlg[open] .primary, #exdlg[open] [type=submit]')?.click()}
ok('the voucher opens in the preview',$('#pvdlg').open,$$('dialog[open]').map(x=>x.id));$('#pvsave').click();await Z(1500);T.render();await Z(100);
ok('it is kept, and the button goes',!!T.staffPays.find(x=>x.id===v.id).file&&!makeBtn(),T.staffPays.find(x=>x.id===v.id));shut();

// every text can be read on a white box in the dark theme, and on dark colours in the light theme
// (a window that is never shown does not move transitions on, so they are turned off to read the colours)
{const st=document.createElement('style');st.textContent='*{animation:none!important;transition:none!important}';document.head.append(st)}
const rgb=c=>(c.match(/[\d.]+/g)||[]).map(Number),lum=a=>a.slice(0,3).reduce((n,x,i)=>{x/=255;return n+[.2126,.7152,.0722][i]*(x<=.03928?x/12.92:((x+.055)/1.055)**2.4)},0);
const solid=e=>{for(;e;e=e.parentElement){const m=rgb(getComputedStyle(e).backgroundColor);if(m.length&&(m[3]??1)>.9)return m}return null};
const poor=()=>$$('body *').filter(e=>e.offsetParent&&!e.disabled&&!e.matches('.primary,[aria-pressed=true]')&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).flatMap(e=>{const bk=solid(e),f=rgb(getComputedStyle(e).color);if(!bk||(f[3]??1)<.9)return[];const x=lum(f),y=lum(bk),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);return r<3?[e.tagName+'#'+e.id+'.'+e.className+' '+r.toFixed(1)+' '+getComputedStyle(e).color+' on '+bk.join()+' '+getComputedStyle(e).colorScheme+' '+e.textContent.slice(0,20)+' < '+(e.closest('[id]:not(button)')?.id)]:[]});
const look=async()=>{const bad=new Set(),see=async()=>{await Z(350);poor().forEach(x=>bad.add(x))};
 for(const q of['.nav [data-view="dash"]','.nav [data-grp="work"]','.nav [data-grp="money"]']){$(q)?.click();await see();shut()}
 T.openClientPage(U);await see();shut();$('#set').click();await Z(100);$('#snav [data-sk="look"]').click();await see();shut();$('#pinew').click();await see();shut();return[...bad]};
const std={dark:await look()};$('#themes [data-th="light"]').click();std.light=await look();
$('#themes [data-th="dark"]').click();set('#boxany','#ffffff');eq('white boxes on the dark theme can be read',(await look()).filter(x=>!std.dark.includes(x)),[]);
$('#themes [data-th="light"]').click();set('#boxany','#1d3b5c');set('#sideany','#0f1216');eq('dark boxes and menu on the light theme can be read',(await look()).filter(x=>!std.light.includes(x)),[]);
$('#boxs [data-own]').click();$('#sides [data-own]').click();$('#themes [data-th="dark"]').click();
