// The client of a new job: type a part of the name, choose from the names like it, or make a new client.
const d=T.today(),list=()=>$$('#fclist [data-i]').map(e=>e.innerText.replace(/\s+/g,' ').trim()),shown=()=>!$('#fclist').hidden,msg=()=>$('#toast').style.display==='block'?$('#toast').innerText:'';
const type=t=>{$('#fcsel').focus();$('#fcsel').value=t;fire($('#fcsel'),'input')},key=k=>$('#fcsel').dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),open=async()=>{$('#add').click();await Z(80)},save=async()=>{const n=T.shoots.length;$('#frm').requestSubmit();for(let i=0;i<20&&T.shoots.length===n;i++)await Z(50);await Z(80);return T.shoots.length>n?T.shoots.at(-1):null};
for(const [id,name,o] of [['q1','Zephyr Fitness',{bill:'reel',rate:'1000'}],['q2','Zephyr Foods',{}],['q3','Café Quillon',{}],['q4','The Quokka Company',{}]])await T.commit({prof:{id,mine:{id,name,...o}}});
T.showView('jobs');await open();
$('#fcsel').click();ok('a click in the empty box shows every client',shown()&&list().length===T.clients().length,[list().length,T.clients().length]);
type('zeph');eq('a part of the name: those like it, then a new client',list(),['Zephyr Fitness','Zephyr Foods','+ New client “zeph”']);
type('food');eq('a word inside the name',list()[0],'Zephyr Foods');type('zehpyr fitnes');eq('typing mistakes',list()[0],'Zephyr Fitness');type('cafe');eq('without the accent',list()[0],'Café Quillon');type('quoka');eq('a word with a letter missing',list()[0],'The Quokka Company');
$('#frm').requestSubmit();await Z(80);ok('a name that is nearly one in the app is not saved by itself',$('#dlg').open&&/is like “The Quokka Company”/.test(msg()),msg());
type('zeph');key('ArrowDown');key('Enter');eq('arrow and Enter choose',[$('#fcsel').value,$('#fclient').value,shown(),$('#dlg').open],['Zephyr Foods','Zephyr Foods',false,true]);
type('zeph');$('#fclist [data-i="0"]').click();await Z(30);eq('a click chooses, and the client’s usual payment is filled in',[$('#fcsel').value,$('#frate').value,shown()],['Zephyr Fitness','1000',false]);
let s=await save();eq('saved on that client',s?.client,'Zephyr Fitness');
await open();set('#fcsel','ZEPHYR FOODS');eq('capitals do not matter: the name as it is in the app',[$('#fcsel').value,$('#fclient').value],['Zephyr Foods','Zephyr Foods']);$('#dlg').close();
// nothing like it: a new client at once
await open();type('Brxwvk Qjmp');eq('nothing like it: only a new client is offered',[list(),/No client has a name like this/.test($('#fclist').textContent)],[['+ New client “Brxwvk Qjmp”'],true]);s=await save();eq('and it is saved without asking',[s?.client,T.clients().includes('Brxwvk Qjmp')],['Brxwvk Qjmp',true]);
// like another one, but chosen as new
await open();type('Zephyr Films');const i=list().findIndex(x=>x.startsWith('+ New'));$(`#fclist [data-i="${i}"]`).click();s=await save();eq('chosen as a new client',s?.client,'Zephyr Films');
// a name is text, and a job that exists keeps its client
await open();type('<img src=x onerror=1>');ok('the name is only text',!$('#fclist img'));type('zeph');key('Escape');eq('Escape closes only the list',[shown(),$('#dlg').open],[false,true]);$('#dlg').close();
T.openForm(s);await Z(60);eq('editing shows the client',[$('#fcsel').value,$('#fcsel').validity.valid,shown()],['Zephyr Films',true,false]);type('zep');T.render();eq('a redraw leaves what is being typed',[$('#fcsel').value,shown()],['zep',true]);$('#dlg').close();
eq('no errors',__err,[]);
