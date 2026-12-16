// The Story Notes page: blocks, databases, formulas, saving in Drive, and the same page changed on two Macs.
const dir=__drive+'/notion/',inDrive=id=>T.files[dir+id+'.json']&&JSON.parse(T.files[dir+id+'.json'].d),cur=()=>T.ntGet(T.ntOpen),flush=async()=>{await T.ntFlushAll();await Z(60)};
const key=(k,o={})=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...o})),type=s=>{for(const c of s)document.execCommand('insertText',false,c)},xs=()=>cur().blocks.map(b=>b.t+(b.i||'')+':'+b.x);
const before=T.files[__drive+'/shoots.json'].d;
$('#ntb').click();await Z(300);eq('the menu opens the page',[$('#ntdlg').open,$('#vtitle').textContent],[true,'Story Notes']);

// 1. typing
$('#nttree [data-tx="new"]').click();await Z(50);eq('the title has the cursor',document.activeElement.id,'nttitle');type('Plan');key('Enter');
type('# ');type('Goal');key('Enter');type('- ');type('one');key('Enter');type('two');key('Tab');key('Enter');key('Enter');key('Enter');type('[] ');type('call');eq('shortcuts, Return and Tab',xs().slice(0,4),['h1:Goal','ul:one','ul1:two','todo:call']);
$('.ntk').click();eq('a tick is kept',cur().blocks[3].done,true);
let e=$$('.ntx')[3];e.focus();getSelection().selectAllChildren(e);getSelection().collapseToStart();key('Backspace');eq('Backspace at the start: plain text first',xs()[3],'p:call');key('Backspace');eq('then joined to the line above',xs()[2],'ul1:twocall');
key('z',{metaKey:true});eq('undo',xs()[3],'p:call');key('z',{metaKey:true,shiftKey:true});eq('redo',xs()[2],'ul1:twocall');
e=$$('.ntx')[2];e.focus();getSelection().selectAllChildren(e);getSelection().collapseToEnd();key('Enter');type('/quo');ok('“/” shows the menu',!$('#ntpop').hidden&&/Quote/.test($('#ntpop').textContent),$('#ntpop').textContent);key('Enter');type('said');ok('a block from the menu',xs().some(x=>/^quote\d?:said$/.test(x)),xs());
key('Enter');type('**bold** ');ok('**bold** while typing',cur().blocks.some(b=>b.x.includes('<b>bold</b>')),xs());await flush();eq('saved in Drive in its own file',inDrive(T.ntOpen)?.title,'Plan');eq('shoots.json is untouched',T.files[__drive+'/shoots.json'].d===before,true);
const a=T.ntOpen;

// 2. nothing harmful comes in
eq('scripts and handlers are taken out',T.ntClean('<b onclick="x()">a</b><script>x()</script><img src=x onerror=x()><a href="javascript:x()">l</a><a href="https://a.in">k</a>'),'<b>a</b>l<a href="https://a.in">k</a>');
const md='# T\n\n## A\n\n- x\n  - y\n- [x] done\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n';const bl=T.ntFromMd(md);eq('Markdown in',bl.map(b=>b.t+b.i),['h10','h20','ul0','ul1','todo0','table0']);ok('Markdown out',/- \[x\] done/.test(T.ntToMd({title:'T',blocks:bl})),T.ntToMd({title:'T',blocks:bl}));

// 3. formulas
const P=x=>({Price:1000,Days:3,Due:'2026-01-10',Name:'Reel'})[x];for(const[f,w]of [['prop("Price")*prop("Days")+500',3500],['2+3*4^2',50],['if(prop("Days")>2,"long","short")','long'],['concat(prop("Name")," x")','Reel x'],['dateBetween(prop("Due"),"2026-01-01")',9],['dateAdd("2026-01-31",1,"days")','2026-02-01'],['-2+5',3],['not(1>2) and true',true]])eq('formula '+f,T.ntCalc(f,P),w);
for(const f of ['constructor("x")','1/0','prop(','fetch("x")']){let m='';try{T.ntCalc(f,P)}catch(x){m=x.message}ok('refused: '+f,!!m,m)}

// 4. database
const cl=T.ntNewDb('board',{title:'Work'}),d=T.ntGet(cl.id);T.ntCsvAdd(d,'Name,Price,Day,Note\nAlpha,100,2026-01-05,"a, ""b"""\nBeta,250,2026-01-06,=1+1\n');const q=n=>d.db.props.find(p=>p.n===n);eq('CSV: kinds are found',[q('Price').t,q('Day').t,q('Note').t],['number','date','text']);
d.db.props.push({id:'f1',n:'Double',t:'formula',f:'prop("Price")*2'});const [r1,r2]=T.ntRows(d);eq('a formula in a row',T.ntVal(r2,q('Double'),d),500);ok('CSV out: a text like a formula is made harmless',/'=1\+1/.test(T.ntCsvText(d,d.db.views[1])),T.ntCsvText(d,d.db.views[1]));
const v={filters:[{p:q('Price').id,op:'gt',v:'150'}]};eq('filter',T.ntShown(d,v).map(r=>r.title),['Beta']);eq('sort',T.ntShown(d,{sorts:[{p:q('Price').id,d:'1'}]}).map(r=>r.title),['Beta','Alpha']);
const o=T.ntNewDb('table',{title:'Other'});o.db.props.push({id:'rl',n:'Rel',t:'rel',db:d.id},{id:'ro',n:'Total',t:'roll',rel:'rl',of:q('Price').id,fn:'sum'});const r3=T.ntNew({parent:o.id,title:'R',p:{rl:[r1.id,r2.id]}});eq('relation and rollup',T.ntVal(r3,o.db.props.find(p=>p.id==='ro'),o),350);
T.ntGo(d.id);await Z(60);eq('board: one column for each state, and one for none',$$('.ntcol').length,4);T.ntDrop(d,r1,{gq:q('Status').id,gv:q('Status').opts[2].id});eq('a card moved to Done',T.ntPlain(r1,q('Status'),d),'Done');
for(const t of ['table','list','gallery','calendar','timeline','chart']){d.db.views[0].t=t;T.ntDraw();await Z(20);ok('view '+t,$('.ntvw').children.length>0&&!/undefined|NaN/.test($('.ntvw').textContent),$('.ntvw').textContent.slice(0,200))}
for(let i=0;i<7;i++){T.ntFromTpl(i);await Z(20)}ok('every template opens',T.ntLive().length===13,T.ntLive().length);

// 5. copy, bin and delete
const cp=T.ntCopy(d);eq('a copy has its own rows',[T.ntRows(cp).length,T.ntRows(cp)[0].id!==r1.id,T.ntRows(d).length],[2,true,2]);T.ntBin(cp);ok('the bin hides the rows too',!T.ntLive().some(p=>p.parent===cp.id),0);T.ntPurge(cp);await flush();eq('deleted for good: an empty marker stays',[inDrive(cp.id).gone,inDrive(cp.id).blocks],[true,[]]);

// 6. two Macs
await flush();let f=inDrive(a);f.title='Plan B';f.rev='other1';f.by='Brother';await T.fs.writeFile(dir+a+'.json',JSON.stringify(f),'utf8');await T.ntPull();eq('a change of the other Mac comes in',T.ntGet(a).title,'Plan B');
T.ntGo(a);window.__offline=true;T.ntGet(a).title='Mine';T.ntTouch(T.ntGet(a));await flush();ok('offline: it waits',T.ntDirty.has(a),[...T.ntDirty]);window.__offline=false;f=inDrive(a);f.title='Theirs';f.rev='other2';await T.fs.writeFile(dir+a+'.json',JSON.stringify(f),'utf8');await T.ntPull();await flush();
const names=T.ntLive().map(p=>p.title);eq('changed on both: both are kept',[T.ntGet(a).title,names.some(n=>/^Mine \(copy of/.test(n)),inDrive(a).title],['Theirs',true,'Theirs']);
T.ntGet(a).title='Again';T.ntTouch(T.ntGet(a));await flush();await T.ntLoad();eq('after a new start everything is there',[T.ntGet(a).title,T.ntDirty.size],['Again',0]);
eq('search in the text',T.ntFind('said').length>0,true);eq('shoots.json is still untouched',T.files[__drive+'/shoots.json'].d===before,true);

// 7. Export everything and Import
const loc=T.lp('notion')+'/',att=__drive+'/notion-files/';await T.fs.mkdir(__drive+'/notion-files',{recursive:true});await T.fs.writeFile(att+'x1-pic.png','AQID','base64');
const ex=await T.ntZipFiles(),zn=ex.map(f=>f.name),z=T.zipMake([{name:'shoots.json',data:new TextEncoder().encode(before)},...ex,{name:'notion-files/..',data:new Uint8Array([1])}]);
ok('export: notes and a file that is only in Drive',zn.includes('notion/'+a+'.json')&&zn.includes('notion-files/x1-pic.png'),zn);ok('export: no working files, history or deleted notes',!zn.some(n=>/_sync|History/.test(n))&&!zn.includes('notion/'+cp.id+'.json'),zn);
const gone={name:'notion/'+cp.id+'.json',data:new TextEncoder().encode(JSON.stringify({id:cp.id,title:'Back',blocks:[]}))};T.ntGet(d.id).title='Newer';T.ntTouch(T.ntGet(d.id));await flush();
for(const p of [loc+a+'.json',dir+a+'.json',att+'x1-pic.png',T.lp('notion-files')+'/x1-pic.png'])delete T.files[p];await T.ntLoad();eq('the note is lost',T.ntGet(a),null);
const im=await T.importZip(z);await flush();eq('import: only the lost note and file come back',[im?.notes,im?.files,T.ntGet(a)?.title],[1,1,'Again']);eq('import: both are in Drive again',[inDrive(a)?.title,T.files[att+'x1-pic.png']?.d],['Again','AQID']);
eq('import: a newer note is kept',[T.ntGet(d.id).title,inDrive(d.id).title],['Newer','Newer']);await T.ntUnzip([gone]);eq('import: a note deleted for good stays deleted',T.ntGet(cp.id),null);

// 8. Notes on the client and the job, and in the search
await T.commit({add:[job('Local Client',T.today(),2)]});const jb=T.shoots[0],C=jb.client,nj=T.ntNew({title:'For the job',link:{job:jb.id}}),nm=T.ntNew({title:'Mention',blocks:[T.ntBlk('p','with <a data-cl="'+C+'" contenteditable="false">'+C+'</a> and plain '+C),T.ntBlk('table','',{rows:[['<a data-cl="'+C+'" contenteditable="false">'+C+'</a>','x']]})]}),nl=T.ntNew({title:'Linked',link:{client:C.toUpperCase()}});
const db2=T.ntNewDb('table',{title:'By client'});db2.db.props.push({id:'cc',n:'Client',t:'client'});db2.db.views[0].filters=[{p:'cc',op:'is',v:C}];const rw=T.ntNew({parent:db2.id,title:'Row',p:{cc:C}}),oth=T.ntNew({title:'Other client',link:{client:'Nobody At All'}});await flush();
eq('notes of a client: link, mention, job and table',T.ntOfClient(C).map(p=>p.title).sort(),['For the job','Linked','Mention','Row']);eq('notes of a job',T.ntOfJob(jb.id).map(p=>p.title),['For the job']);
T.openClientPage(C);await Z(60);eq('the client page lists them',$$('#cpbody [data-s=notes] tbody tr').length,4);$('#cpbody [data-s=notes] [data-ntnew]').click();await Z(60);eq('a new note from the client page',[$('#ntdlg').open,cur().link.client],[true,C]);const nn=T.ntOpen;
T.openJob(jb.id);await Z(60);let jc=$('.shoot[data-id="'+jb.id+'"]');if(!jc.classList.contains('open')){jc.querySelector('.jtog').click();await Z(60);jc=$('.shoot[data-id="'+jb.id+'"]')}ok('the job card lists its note',/For the job/.test(jc.querySelector('.jnt').textContent),jc.textContent);
jc.querySelector('[data-ntgo]').click();await Z(60);eq('it opens from the job card',cur().title,'For the job');$('#ntprops [data-hx=job]').click();await Z(60);ok('and the note opens the job',!!$('.shoot[data-id="'+jb.id+'"]')&&!$('#ntdlg').open,'');

// 9. a client gets a new name
const N2='New & "Co"';await T.fs.writeFile(dir+'x9.json',JSON.stringify({id:'x9',title:'From the brother',rev:'b1',updated:1,link:{client:C},blocks:[]}),'utf8');await T.ntRename(C,N2);await flush();eq('rename: also a note the other Mac just added',[T.ntGet('x9')?.link.client,inDrive('x9').link.client],[N2,N2]);
eq('rename: links, table values and filters',[nl.link.client,T.ntGet(nn).link.client,rw.p.cc,db2.db.views[0].filters[0].v,oth.link.client],[N2,N2,N2,N2,'Nobody At All']);
const mt=new DOMParser().parseFromString(nm.blocks[0].x,'text/html').body;eq('rename: the mention shows and opens the new name, typed text stays',[mt.querySelector('a').dataset.cl,mt.textContent],[N2,'with '+N2+' and plain '+C]);ok('rename: also in a table of a page',nm.blocks[1].rows[0][0].includes('New &amp;'),nm.blocks[1].rows);
eq('rename: saved in Drive, and nothing is left to do',[inDrive(nl.id).link.client,inDrive(rw.id).p.cc,localStorage.getItem('pp.ntRen')],[N2,N2,'[]']);await T.ntRename(N2,C);await flush();eq('rename back',T.ntOfClient(C).length,6);
const pf=T.profiles.find(p=>T.shoots.some(s=>s.client===p.name));const on=pf.name,nr=T.ntNew({title:'Real rename',link:{client:on}});await flush();T.openProfile(pf);await Z(60);$('#c_name').value='Renamed Client';$('#c_name').dispatchEvent(new Event('input',{bubbles:true}));$('#pfrm').requestSubmit();await Z(300);await flush();
eq('saving the client form renames the notes too',[T.shoots.some(s=>s.client==='Renamed Client'),T.ntGet(nr.id).link.client],[true,'Renamed Client']);

// 10. Story Notes is taken out of the menu in Settings: it also leaves the client, the job and the search
const setB=async o=>{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,business:{...b.business,...o}}}});await Z(40)},found=()=>T.srFind('Linked').some(x=>x.type==='Note');
T.openClientPage('Local Client');await Z(60);const was=[!!$('[data-s=notes]'),found()];await setB({menuPages:'-notion'});const off=[!!$('[data-s=notes]'),found()];T.openJob(jb.id);await Z(60);eq('hidden in Settings: hidden everywhere',[was,off,!!$('[data-ntnew=job]')],[[true,true],[false,false],false]);await setB({menuPages:''});
