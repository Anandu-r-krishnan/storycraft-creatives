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
