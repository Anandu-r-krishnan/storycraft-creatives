// Story Notes was never opened since the start: the search finds notes all the same, and a rename that was cut short is finished.
const dir=__drive+'/notion/',f='n1.json';await T.fs.mkdir(__drive+'/notion',{recursive:true});await T.fs.writeFile(dir+f,JSON.stringify({id:'n1',title:'Zebra idea',rev:'r1',updated:1,link:{client:'Local Client'},blocks:[{id:'b',t:'p',x:'stripes'}]}),'utf8');
eq('nothing is loaded yet',T.ntReady,false);$('#srb').click();await Z(80);$('#srq').value='stripes';$('#srq').dispatchEvent(new Event('input',{bubbles:true}));await Z(400);
ok('the search finds the note',/Zebra idea/.test($('#srlist').textContent),$('#srlist').textContent);$('#srlist [data-sg]').click();await Z(80);eq('and opens it',[$('#ntdlg').open,T.ntOpen],[true,'n1']);
window.__offline=true;await T.ntRename('Local Client','Later Client');await Z(80);eq('offline: renamed on this Mac, and waiting for Drive',[T.ntGet('n1').link.client,T.ntDirty.has('n1'),JSON.parse(T.files[dir+f].d).link.client],['Later Client',true,'Local Client']);
window.__offline=false;await T.ntPull();eq('online again: Drive has the new name',JSON.parse(T.files[dir+f].d).link.client,'Later Client');

// Undo and Redo buttons
const btn=()=>[$('#ntundo').disabled,$('#ntredo').disabled],txt=s=>{for(const c of s)document.execCommand('insertText',false,c)},cur=()=>T.ntGet(T.ntOpen);
T.ntGo(T.ntNew({title:'First'}).id);await Z(50);eq('a page just opened: both are grey',btn(),[true,true]);
$('.ntx').focus();txt('hello');eq('after typing: Undo is ready',btn(),[false,true]);$('#ntundo').click();eq('Undo takes the text out',[cur().blocks[0].x,...btn()],['',true,false]);$('#ntredo').click();eq('Redo puts it back',[cur().blocks[0].x,$('.ntx').textContent,...btn()],['hello','hello',false,true]);
await Z(950);const h=$('#nttitle');h.focus();getSelection().selectAllChildren(h);txt('Second');eq('a new title',cur().title,'Second');$('#ntundo').click();eq('Undo also brings back the title, and leaves the text',[cur().title,$('#nttitle').textContent,cur().blocks[0].x],['First','First','hello']);
$('#nttitle').dispatchEvent(new KeyboardEvent('keydown',{key:'z',metaKey:true,shiftKey:true,bubbles:true,cancelable:true}));eq('the keys work in the title too',cur().title,'Second');
await Z(950);h.focus();getSelection().selectAllChildren(h);txt('Third');h.dispatchEvent(new KeyboardEvent('keydown',{key:'z',metaKey:true,bubbles:true,cancelable:true}));eq('one press is one step',cur().title,'Second');
cur().lock=true;T.ntDraw();eq('a locked page: both are grey',btn(),[true,true]);
