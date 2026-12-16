// a preview is drawn in the window and makes no PDF file; Print makes one, which is removed when the preview is closed
const d=T.today();await T.commit({add:[job('Local Client',d,2),...Array.from({length:60},(_,i)=>job('Local Client',d,1,{project:'Work '+i}))]});
const pdfs=()=>Object.keys(T.files).filter(k=>/Preview[^/]*\.pdf$/.test(k));
T.openBill('Local Client');window.__log.length=0;$('#bprev').click();
for(let i=0;i<100&&!$('#pvdlg').open;i++)await Z(100);await Z(1500);
ok('the pages are in the window',$('#pvdlg').open&&$$('#pvpages img').length>=2&&$$('#pvpages img').every(i=>i.alt.endsWith('of '+$$('#pvpages img').length)),$$('#pvpages img').map(i=>i.alt));
ok('no PDF file is made or opened',!pdfs().length&&!window.__log.some(x=>x.startsWith('open ')),[pdfs(),window.__log]);
$('#pvprint').click();await Z(600);ok('Print makes one and opens it',pdfs().length===1&&window.__log.some(x=>/^open .*Preview\.pdf$/.test(x)),[pdfs(),window.__log]);
$('#pvdlg .close').click();await Z(600);ok('closing takes it away, and the pages',!pdfs().length&&!$$('#pvpages img').length,[pdfs(),$$('#pvpages img').length]);
$('#bdlg').close();
// previews left by an earlier version are cleared when the app starts, and nothing else
const dir=T.lp('preview');for(const n of['Preview 1 – old.pdf','Preview.pdf','mine.txt'])await T.fs.writeFile(dir+'/'+n,'eA==','base64');
await T.cleanPreviews();eq('old previews are cleared, other files stay',Object.keys(T.files).filter(k=>k.startsWith(dir+'/')),[dir+'/mine.txt']);
ok('no script errors',!__err.length,__err);
return out.join('\n');
