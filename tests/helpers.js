/* put before every test. T = the app's own functions and data */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],Z=ms=>new Promise(r=>setTimeout(r,ms));
window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason&&e.reason.message||e.reason)));
for(let i=0;i<60&&!(window.__t&&__t.ready);i++)await Z(100);
const T=window.__t,out=[],r2=x=>Math.round(x*100)/100;
const ok=(name,cond,got)=>out.push((cond?'ok ':'FAIL ')+name+(cond?'':' | got '+JSON.stringify(got)));
const eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),a);
const fire=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));const set=(id,v)=>{$(id).value=v;fire($(id),'input');fire($(id),'change')};
const job=(client,date,n,o={})=>({id:T.uid(),work:'shoot',client,date,project:'',bill:'reel',rate:'1000',amount:String(n*1000),custom:false,pay:'Unpaid',got:'',paidOn:'',expenses:[],doneOn:date,reels:Array.from({length:n},(_,k)=>({id:T.uid(),kind:'reel',name:'Reel '+(k+1),delivered:date})),...o});
const bill=(id,no,client,total,o={})=>({id,no,date:T.today(),client,kind:'all',jobIds:[],monthKeys:[],lines:[{desc:'Work',detail:'',qty:1,unit:'lot',rate:total,amount:total}],mode:'summary',from:{...T.B},to:{name:client},biz:'Test Studio',sub:total,reimb:0,cgst:0,sgst:0,igst:0,round:0,total,received:0,balance:total,file:no.replace(/\W+/g,'')+'.pdf',...o});
const driveFile=()=>JSON.parse(T.files[__drive+'/shoots.json'].d);
const otherMac=async f=>{const d=driveFile();f(d);await T.fs.writeFile(__drive+'/shoots.json',JSON.stringify(d),'utf8')};
// the client's statement has only what is charged so far; the app also counts the GST that work not billed yet will have (est)
const balances=()=>T.clients().map(n=>[n,r2(T.owedItems(n).filter(x=>!x.est).reduce((a,x)=>a+x.amt,0)),T.clientBalance(n)]).filter(x=>Math.abs(x[1]-x[2])>.01);
const make=async()=>{const n=T.invoices.length;$('#bgo').click();for(let i=0;i<60&&T.invoices.length===n;i++)await Z(100);await Z(250);return T.invoices[T.invoices.length-1]};
/* the texts of a PDF made by the page with their place, y counted from the top: {p:page,x,y,w:width,s:size,t:text} */
const pdfText=doc=>{const H=doc.internal.pageSize.getHeight(),F=['','normal','bold','italic','bolditalic'],l=[];
 doc.internal.pages.forEach((pg,p)=>{if(!pg)return;for(const m of pg.join('\n').matchAll(/BT\n\/F(\d+) ([\d.]+) Tf\n([\d.]+) TL\n(?:[^\n]*\n)*?([\d.-]+) ([\d.-]+) Td\n([\s\S]*?)\nET/g))m[6].split('\n').forEach((q,i)=>{const t=(q.match(/\((.*)\) Tj/)||['',''])[1].replace(/\\([()\\])/g,'$1');if(!t.trim())return;doc.setFont('helvetica',F[m[1]]||'normal');doc.setFontSize(+m[2]);l.push({p,x:+m[4],y:r2(H-m[5]+i*m[3]),w:doc.getTextWidth(t),s:+m[2],t})})});return l};
/* the black squares of the QR code as one box for each page, or nothing */
const pdfQr=doc=>{const H=doc.internal.pageSize.getHeight();return doc.internal.pages.map((pg,p)=>{if(!pg)return null;const r=[...pg.join('\n').matchAll(/([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re\nf/g)].map(m=>m.slice(1).map(Number)).filter(q=>Math.abs(q[2])<6&&Math.abs(q[3])<6);if(r.length<100)return null;const xs=r.map(q=>q[0]),ys=r.map(q=>H-q[1]);return {p,x:Math.min(...xs),x2:Math.max(...xs)+4,y:Math.min(...ys),y2:Math.max(...ys)+4}}).filter(Boolean)};
/* texts that stand on each other, on the QR code, or outside the page */
const pdfClash=doc=>{const l=pdfText(doc).filter(a=>!/^(CANCELLED|DRAFT)$/.test(a.t)),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),bad=[];
 l.forEach((a,i)=>{if(a.x<20||a.x+a.w>W-20||a.y>H-10||a.y-a.s*.7<8)bad.push('outside: '+a.t);for(const b of l.slice(i+1))if(a.p===b.p&&a.x<b.x+b.w-1&&b.x<a.x+a.w-1&&Math.abs(a.y-b.y)<Math.min(a.s,b.s)*.75)bad.push(a.t+' / '+b.t);for(const q of pdfQr(doc))if(q.p===a.p&&a.x<q.x2&&a.x+a.w>q.x&&a.y>q.y&&a.y-a.s*.7<q.y2)bad.push('on the QR code: '+a.t)});return bad};
