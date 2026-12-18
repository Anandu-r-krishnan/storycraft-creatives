// The AI history stays quick to open when it is long: files in Google Drive are read again only when they changed.
const H=__drive+'/ai-history';for(let i=0;i<10&&!T.ready;i++)await Z(100);
for(let i=0;i<2000;i++)await T.fs.writeFile(`${H}/hs${i}.json`,JSON.stringify({id:'hs'+i,at:Date.now()-i*60000,upd:1,by:'Claude',op:'job.add',state:'done',t:'added a job '+i,kind:'Job',client:'Speed '+(i%40),recs:[]}),'utf8');
let t=performance.now();await T.agHLoad();const first=performance.now()-t;eq('2000 entries are read',[...T.agH.values()].filter(e=>e.id.startsWith('hs')).length,2000);
t=performance.now();await T.agHLoad();const again=performance.now()-t;ok('the second time is quicker, nothing is read again',again<first/2,[first,again]);
$('#set').click();await Z(100);t=performance.now();$('#snav [data-sk="agent"]').click();await Z(50);const draw=performance.now()-t;ok('the page shows them at once',draw<1500&&$$('#aghrows tr').length===300,[draw,$$('#aghrows tr').length]);$('#sdlg').close();
