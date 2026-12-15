/* ---------- leads to and from Excel ---------- */
const LXC=[['name','Name',26,'leadname|fullname|client|clientname|customer|customername|company|companyname|lead'],['contact','Contact person',20,'contact|contactname'],['phone','Phone',17,'mobile|phonenumber|phoneno|mobilenumber|mobileno|contactnumber|contactno|whatsapp|whatsappnumber|telephone'],['email','Email',26,'emailaddress|emailid|mail'],['city','City / country',16,'city|location|place|address|country'],['source','Source',14,'leadsource|platform|channel'],['stage','Stage',14,'status|leadstatus|leadstage'],['date','Enquiry date',14,'date|createdtime|createddate|createdon|leaddate|enquiredon'],['need','What they want',34,'requirement|requirements|service|services|need|enquiry|inquiry|interestedin|project|lookingfor'],['value','Expected value',15,'value|budget|amount|dealvalue|estimate|price'],['cur','Currency',10,''],['event','Shoot / event date',16,'eventdate|shootdate|weddingdate'],['follow','Follow up on',14,'followup|followupdate|nextfollowup|followupon'],['fnote','What to do',24,'nextstep|nextaction|todo|action'],['lost','Why it was lost',20,'lostreason|reason'],['notes','Notes',36,'note|remarks|remark|comments|comment|message|description']];
const LXD=['date','event','follow'],hkey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const LXSKIP=['stagehistory','lastcontact','clientinapp','appid'];
const leadFile=async(name,sheets)=>{const p=await saveLocal('leads',name,b64e(xlsxMake(sheets)));desk.shell.showItemInFolder(p).catch(()=>{});return p};
$('#lexp').addEventListener('click',async()=>{try{
 if(!leads.length){toast('There are no leads to export yet. Use “Blank sheet” to get one to fill in.');return}
 const l=leads.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')),sn=k=>STAGES.find(s=>s[0]===(k||'new'))?.[1]||k;
 const rows=[xhead([...LXC.map(c=>c[1]),'Stage history','Last contact','Client in app','App ID']),...l.map(x=>{const t=touches.filter(t=>t.lead===x.id).sort(tSort)[0];return [...LXC.map(([k])=>LXD.includes(k)?{d:x[k]}:k==='stage'?sn(x.stage):k==='value'?(x.value?num(x.value):''):k==='cur'?x.cur||'INR':x[k]||''),stagesOf(x).map(s=>`${sn(s.s)} ${s.d?fmt(s.d):''}`.trim()).join(' → '),t?{d:t.date}:'',x.client||'',x.id]})];
 const hist=touches.filter(t=>t.lead&&leadOf(t.lead)).sort(tSort).map(t=>[{d:t.date},leadOf(t.lead).name,t.type,t.note||'',{d:t.next},t.nnote||'',t.by||'']);
 await leadFile(`Leads ${today()}.xlsx`,[{name:'Leads',w:[...LXC.map(c=>c[2]),44,14,20,16],rows,head:1},{name:'Contact history',w:[14,26,14,50,14,30,14],rows:[xhead(['Date','Lead','How','Notes','Next follow-up','What to do','By']),...hist],head:1}]);
 toast(`Exported ${l.length} lead${l.length===1?'':'s'} to Documents › Leads on this Mac`)}catch(err){toast('Could not export: '+err.message)}});
$('#lblank').addEventListener('click',async()=>{try{await leadFile('Leads to import (blank).xlsx',[{name:'Leads',w:LXC.map(c=>c[2]),rows:[xhead(LXC.map(c=>c[1]))],head:1},{name:'How to fill it in',w:[22,80],rows:[xhead(['Column','What to type']),['Name','Needed. One lead on each row.'],['Stage',STAGES.map(s=>s[1]).join(', ')+'. Empty means New enquiry.'],['Dates','Like 25/12/2026 (day first) or 25 Dec 2026.'],['Currency',Object.keys(CURS).join(', ')+'. Empty means INR.'],['Source','Any source; new ones are kept as typed.'],['Other columns','You can add your own. They are kept in the lead’s notes.']],head:1}]);toast('Blank sheet saved in Documents › Leads. Fill it in, save it, then use Import.')}catch(err){toast('Could not save: '+err.message)}});
$('#limp').addEventListener('click',()=>$('#limpf').click());
$('#limpf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)try{await importLeads(f)}catch(err){toast('Could not import: '+err.message)}});
function leadStageOf(v){const h=hkey(v);if(!h)return 'new';for(const[k,n]of STAGES)if(h===k||h===hkey(n))return k;
 if(/lost|drop|notinterested|reject|dead/.test(h))return 'lost';if(/won|convert|booked|confirmed/.test(h))return 'won';if(/quot|proposal|negotiat/.test(h))return 'quoted';if(/contacted|called|followup|progress|talk/.test(h))return 'contacted';if(/new|fresh|open/.test(h))return 'new';return ''}
async function importLeads(f){
 if(/\.xls$/i.test(f.name))throw new Error('this is the old .xls format. Open it in Excel or Numbers, save it as .xlsx, then import that.');
 const u=new Uint8Array(await f.arrayBuffer()),rows=u[0]===0x50&&u[1]===0x4b?await xlsxRead(u):csvRead(new TextDecoder().decode(u));
 const map=r=>{const hs=r.map(hkey),m={};for(const[k,n]of LXC){const i=hs.indexOf(hkey(n));if(i>=0)m[k]=i}for(const[k,,,al]of LXC)if(m[k]===undefined)for(const a of al.split('|')){const i=a?hs.indexOf(a):-1;if(i>=0&&!Object.values(m).includes(i)){m[k]=i;break}}return m};
 let hi=-1,m={};for(let i=0;i<Math.min(rows.length,15);i++){const x=map(rows[i]);if(x.name!==undefined&&Object.keys(x).length>Object.keys(m).length){m=x;hi=i}}
 if(hi<0)throw new Error('no “Name” column was found. The first row should have column headings; “Blank sheet” gives you one.');
 const H=rows[hi],idc=H.map(hkey).indexOf('appid'),used=new Set(Object.values(m)),xtra=H.map((h,i)=>[h,i]).filter(([h,i])=>h&&!used.has(i)&&!LXSKIP.includes(hkey(h)));
 const ph=v=>{const d=String(v||'').replace(/\D/g,'');return d.length>=7?d.slice(-10):''},lc=v=>String(v||'').trim().toLowerCase(),known=leads.slice(),add=[],pat=[];let same=0,noName=0,twice=0,badD=0;
 for(const r of rows.slice(hi+1)){if(!r.some(Boolean))continue;const o={};for(const[k]of LXC)o[k]=m[k]===undefined?'':r[m[k]]||'';
  if(!o.name)o.name=o.contact||o.phone||o.email;if(!o.name){noName++;continue}
  const ns=[o.notes];for(const k of LXD)if(o[k]){const d=xdate(o[k]);if(!d){badD++;ns.push(`${LXC.find(c=>c[0]===k)[1]}: ${o[k]}`)}o[k]=d}
  const stT=o.stage;o.stage=leadStageOf(stT);if(!o.stage){o.stage='new';ns.push('Stage: '+stT)}
  o.cur=o.cur.toUpperCase();if(o.cur==='INR'||!CURS[o.cur])o.cur='';const vt=o.value;o.value=num(vt)?String(num(vt)):'';if(vt&&!o.value&&vt!=='0')ns.push('Expected value: '+vt);
  for(const[h,i]of xtra)if(r[i])ns.push(`${h}: ${r[i]}`);o.notes=ns.filter(Boolean).join('\n');if(o.stage!=='lost')o.lost='';
  const id=idc>=0?r[idc]:'',hit=l=>(id&&l.id===id)||(!id||!leads.some(x=>x.id===id))&&(ph(o.phone)?ph(l.phone)===ph(o.phone):o.email?lc(l.email)===lc(o.email):lc(l.name)===lc(o.name)&&(!o.need||!l.need||lc(l.need)===lc(o.need)));
  const ex=known.find(hit);
  if(ex){if(add.includes(ex)){twice++;continue}const p={};for(const[k]of LXC)if(o[k]&&String(ex[k]||(k==='stage'?'new':''))!==String(o[k])&&!(k==='stage'&&!stT)&&!(k==='value'&&num(ex.value)===num(o.value)))p[k]=o[k];if(Object.keys(p).length)pat.push({ex,p});else same++;continue}
  const d=o.date||today(),l={id:uid(),...o,date:d,stages:[{s:'new',d,by:me},...(o.stage!=='new'?[{s:o.stage,d:today(),by:me}]:[])],...(o.stage==='won'?{wonOn:today()}:{}),created:Date.now(),by:me};add.push(l);known.push(l)}
 const n=(x,w)=>`${x} ${w}${x===1?'':'s'}`,info=[`${n(add.length,'new lead')}.`,pat.length+same?`${n(pat.length+same,'row')} already in the app (same phone, email or name)${pat.length?`, ${pat.length} with different details`:', with nothing changed'}.`:'',twice?`${n(twice,'repeated row')} in the file left out.`:'',noName?`${n(noName,'row')} without a name left out.`:'',badD?`${n(badD,'date')} could not be read; kept in the notes.`:'','Columns found: '+LXC.filter(c=>m[c[0]]!==undefined).map(c=>c[1]).join(', ')+'.',xtra.length?'Kept in notes: '+xtra.map(x=>x[0]).join(', ')+'.':''].filter(Boolean).join(' ');
 if(!add.length&&!pat.length){toast('Nothing new to import. '+info);return}
 const a=await askScope({title:'Import leads from '+f.name,text:info,opts:[...(add.length?[['add','Add the new leads only']]:[]),...(pat.length?[['both',add.length?'Add the new leads and update the ones already here':'Update the leads already here','Only filled-in boxes are copied; empty ones in the file don’t erase anything.']]:[]),['no','Don’t import']],kind:'text',label:''});
 if(!a||a.mode==='no')return;
 const ch=add.map(l=>({add:l}));if(a.mode==='both')for(const{ex,p}of pat)ch.push({patch:{id:ex.id,...p,...(p.stage?{...stageCh(ex,p.stage),...(p.stage==='won'?{wonOn:today()}:{})}:{}),updated:Date.now(),updatedBy:me}});
 if(await commit({lead:ch})){drawLeads();toast(`${add.length} added${a.mode==='both'?`, ${pat.length} updated`:''}`)}
}

