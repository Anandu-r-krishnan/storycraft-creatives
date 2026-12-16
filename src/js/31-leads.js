/* ---------- leads (CRM): enquiries, follow-ups, contact history and where work comes from ---------- */
const STAGES=[['new','New enquiry'],['contacted','Contacted'],['quoted','Quoted'],['won','Won'],['lost','Lost']];
const stageName=k=>(STAGES.find(s=>s[0]===k)||STAGES[0])[1];
const leadOpen=l=>l.stage!=='won'&&l.stage!=='lost';
const leadInr=l=>toInr(l.value,l.cur||'INR');
const lmoney=l=>num(l.value)?money(l.value,l.cur||'INR'):'';
const leadOf=id=>leads.find(l=>l.id===id);
/* every stage change is kept with its date, so each lead (and the client it became) has its journey */
const stagesOf=l=>l.stages?.length?l.stages:[{s:'new',d:l.date||''},...((l.stage||'new')!=='new'?[{s:l.stage,d:l.wonOn||''}]:[])];
const stageCh=(l,st)=>({stage:st,stages:[...stagesOf(l),{s:st,d:today(),by:me}]});
function stageHtml(l){const ss=stagesOf(l);return `<h4 style="margin:12px 0 4px">Stage history</h4><ol class="shist">${ss.map((x,i)=>{const nx=ss[i+1],days=x.d&&(nx?.d||(i===ss.length-1&&leadOpen(l)?today():''))?daysBetween(x.d,nx?.d||today()):null;return `<li class="st-${esc(x.s)}"><b>${esc(stageName(x.s))}</b><small>${x.d?esc(fmt(x.d)):'date not recorded'}${x.by?' · '+esc(x.by):''}${days!=null&&days>0?` · ${days} day${days===1?'':'s'}${nx?'':' so far'}`:''}${x.s==='lost'&&l.lost?' · '+esc(l.lost):''}</small></li>`}).join('')}</ol>`}
const tSort=(a,b)=>(b.date||'').localeCompare(a.date||'')||(b.created||0)-(a.created||0);
function touchesFor(c,lid){const lc=(c||'').trim().toLowerCase(),ids=new Set(leads.filter(l=>lid?l.id===lid:lc&&(l.client||'').toLowerCase()===lc).map(l=>l.id));return touches.filter(t=>(lc&&(t.client||'').toLowerCase()===lc)||(t.lead&&ids.has(t.lead))).sort(tSort)}
function clientFollow(c){const t=touchesFor(c)[0];return t&&t.next?{d:t.next,note:t.nnote||'',t}:null}
function followItems(lim){const out=[];for(const l of leads)if(leadOpen(l)&&l.follow&&(!lim||l.follow<=lim))out.push({d:l.follow,t:l.name,note:l.fnote||'',lead:l.id});
 for(const c of clients()){const f=clientFollow(c);if(f&&(!lim||f.d<=lim))out.push({d:f.d,t:c,note:f.note,client:c})}return out}
let ldrag=null;
function drawLeads(){
 const e=$('#lboard');if(!e)return;const q=$('#lq').value.trim().toLowerCase(),showLost=$('#llost').checked,t=today(),mo=t.slice(0,7);
 const list=leads.filter(l=>!q||[l.name,l.contact,l.phone,l.email,l.need,l.source,l.city].join(' ').toLowerCase().includes(q));
 const open=leads.filter(leadOpen),due=open.filter(l=>l.follow&&l.follow<=t),wonM=leads.filter(l=>l.stage==='won'&&(l.wonOn||'').startsWith(mo)),closed=leads.filter(l=>!leadOpen(l)),won=leads.filter(l=>l.stage==='won');
 $('#lstats').innerHTML=[['Open leads',open.length,'worth ₹'+inr(open.reduce((a,l)=>a+leadInr(l),0))],['Follow-ups due',due.length,due.length?'today or overdue':'nothing overdue',due.length>0],['Won this month',wonM.length,'₹'+inr(wonM.reduce((a,l)=>a+leadInr(l),0))],['Win rate',closed.length?Math.round(won.length/closed.length*100)+'%':'—',`${won.length} won · ${closed.length-won.length} lost`]].map(([l,v,s,hot])=>`<div class="${hot?'hot':''}"><span>${l}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join('');
 const cols=STAGES.filter(s=>showLost||s[0]!=='lost');e.style.setProperty('--cols',cols.length);
 e.innerHTML=cols.map(([k,n])=>{const ls=list.filter(l=>(l.stage||'new')===k).sort((a,b)=>(a.follow||'9').localeCompare(b.follow||'9')||(b.date||'').localeCompare(a.date||''));const tot=ls.reduce((a,l)=>a+leadInr(l),0);
  return `<div class="lcol" data-st="${k}"><h4><span>${esc(n)} <b>${ls.length}</b></span>${tot?`<span>₹${esc(inr(tot))}</span>`:''}</h4>${ls.map(l=>`<button type="button" class="lcard" draggable="true" data-lid="${esc(l.id)}"><b>${esc(l.name)}</b>${l.need?`<small>${esc(l.need)}</small>`:''}<span class="tags">${l.source?`<span class="pay">${esc(l.source)}</span>`:''}${lmoney(l)?`<span class="lv">${esc(lmoney(l))}</span>`:''}</span>${l.follow&&leadOpen(l)?`<span class="fu${l.follow<t?' late':''}">Follow up ${esc(l.follow===t?'today':fmt(l.follow))}${l.fnote?' · '+esc(l.fnote):''}</span>`:''}${k==='won'&&l.client?`<small>Client: ${esc(l.client)}</small>`:''}${leadOpen(l)&&stagesOf(l).slice(-1)[0].d?`<small>${(n=>n>0?n+' day'+(n===1?'':'s')+' in this stage':'Moved here today')(daysBetween(stagesOf(l).slice(-1)[0].d,t))}</small>`:''}${k==='lost'&&l.lost?`<small>${esc(l.lost)}</small>`:''}</button>`).join('')||'<small class="hint" style="padding:6px">Drag a lead here</small>'}</div>`}).join('');
 $('#lsrc').innerHTML=srcTable();
}
function srcStats(){const m={};for(const l of leads){const k=l.source||'Not recorded';const x=m[k]=m[k]||{n:0,won:0,lost:0,val:0};x.n++;if(l.stage==='won'){x.won++;x.val+=leadInr(l)}if(l.stage==='lost')x.lost++}return Object.entries(m).sort((a,b)=>b[1].val-a[1].val||b[1].n-a[1].n)}
const srcRows=s=>s.map(([k,x])=>`<tr><td>${esc(k)}</td><td class="n">${x.n}</td><td class="n">${x.won}</td><td class="n">${x.lost}</td><td class="n">${x.won+x.lost?Math.round(x.won/(x.won+x.lost)*100)+'%':'—'}</td><td class="n">₹${esc(inr(x.val))}</td></tr>`).join('');
const srcHead='<thead><tr><th>Source</th><th class="n">Leads</th><th class="n">Won</th><th class="n">Lost</th><th class="n">Win rate</th><th class="n">Value won</th></tr></thead>';
function srcTable(){const s=srcStats();return `<div class="ch"><h2>Where your leads come from</h2><span class="hint">Win rate counts won and lost leads</span></div>${s.length?`<div class="scroll"><table class="stack">${srcHead}<tbody>${srcRows(s)}</tbody></table></div>`:'<p class="hint">No leads yet. Add one with “+ New lead”.</p>'}`}
function drawDashLeads(){const e=$('#dleads');if(!e)return;e.hidden=!leads.length;if(!leads.length)return;const open=leads.filter(leadOpen);
 e.innerHTML=`<div class="ch"><h2>Leads by source</h2><button type="button" class="sm" id="dleadsb">Open leads (${open.length})</button></div><div class="scroll"><table class="stack">${srcHead}<tbody>${srcRows(srcStats().slice(0,6))}</tbody></table></div>`}
let leadEdit=null;
const LK=['name','contact','phone','email','city','source','stage','date','need','value','cur','event','lost','follow','fnote','notes'];
function openLead(l,pre){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 leadEdit=l||null;$('#leadt').textContent=l?'Lead · '+l.name:'New lead';
 $('#l_source').innerHTML='<option value="">Choose…</option>'+optList('leadSources',l?.source);$('#l_stage').innerHTML=STAGES.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');$('#l_cur').innerHTML=curOpts(l?.cur);
 const v={name:'',contact:'',phone:'',email:'',city:'',source:'',stage:'new',date:today(),need:'',value:'',cur:'',event:'',lost:'',follow:addDays(today(),1),fnote:'',notes:'',...(pre||{}),...(l||{})};
 for(const k of LK)$('#l_'+k).value=v[k]??'';
 raiseSlot('#l_rb',l?.client);lsync();$('#ldel').hidden=!l;$('#lwon').hidden=!l||l.stage==='won';$('#lquo').hidden=!l;
 $('#lhist').innerHTML=l?stageHtml(l)+histHtml(touches.filter(t=>t.lead===l.id).sort(tSort),`<button type="button" class="sm" data-tlead="${esc(l.id)}">+ Log contact</button>`):'';
 $('#leaddlg').showModal();
}
function lsync(){$('#l_lostl').classList.toggle('hide',$('#l_stage').value!=='lost')}
const histList=ts=>ts.length?`<ul class="thist">${ts.map(t=>`<li><b>${esc(t.type)} · ${esc(fmt(t.date))}</b><small>${esc(t.note||'')}${t.next?` · next: ${esc(fmt(t.next))}${t.nnote?' – '+esc(t.nnote):''}`:''}${t.by?' · '+esc(t.by):''}</small></li>`).join('')}</ul>`:'<p class="hint">No contact logged yet.</p>';
function histHtml(ts,btn){return `<div class="ch"><h4 style="margin:12px 0 4px">Contact history <span class="hint">(${ts.length})</span></h4>${btn}</div>${histList(ts)}`}
function leadRead(){const o={};for(const k of LK)o[k]=$('#l_'+k).value.trim();return o}
$('#l_stage').addEventListener('change',lsync);
$('#leadfrm').addEventListener('submit',async e=>{e.preventDefault();const o=leadRead();if(!o.name){toast('Enter a name');return}
 const l=leadEdit,id=l?.id||uid();if(o.stage==='won'&&(!l||l.stage!=='won'))o.wonOn=today();if(o.stage!=='lost')o.lost='';
 if(l&&o.stage!==(l.stage||'new'))Object.assign(o,stageCh(l,o.stage));if(!l)o.stages=[{s:'new',d:o.date||today(),by:me},...(o.stage!=='new'?[{s:o.stage,d:today(),by:me}]:[])];
 const ok=l?await commit({lead:{patch:{id,...o,updated:Date.now(),updatedBy:me}}}):await commit({lead:{add:{id,...o,created:Date.now(),by:me}}});
 if(ok){$('#leaddlg').close();drawLeads();toast(l?'Lead saved':'Lead added');const n=leadOf(id);if(n?.stage==='won'&&!n.client)leadWon(n)}});
$('#ldel').addEventListener('click',async()=>{const l=leadEdit;if(!l)return;const a=await askScope({title:'Delete lead '+l.name+'?',text:'The lead and its contact history are removed. A client made from it stays.',opts:[['yes','Delete it']],kind:'text',label:''});if(!a)return;
 if(await commit({lead:{del:l.id},touch:touches.filter(t=>t.lead===l.id&&!t.client).map(t=>({del:t.id}))})){$('#leaddlg').close();drawLeads();toast('Lead deleted')}});
$('#lquo').addEventListener('click',()=>{const l=leadEdit;if(!l)return;$('#leaddlg').close();if(l.stage==='new'||l.stage==='contacted')commit({lead:{patch:{id:l.id,...stageCh(l,'quoted')}}});openQuote(null,l.client||l.name)});
$('#lwon').addEventListener('click',async()=>{const l=leadEdit;if(!l)return;$('#leaddlg').close();if(await commit({lead:{patch:{id:l.id,...stageCh(l,'won'),wonOn:today()}}}))leadWon(leadOf(l.id))});
/* a won lead becomes a client: the profile gets its details and currency; its contact history shows on the client page */
async function leadWon(l){if(!l)return;const ex=profOf(l.name);
 if(!ex){const id=uid(),mine={id,name:l.name,contact:l.contact||'',phone:l.phone||'',email:l.email||'',city:l.city||'',cur:l.cur||'',notes:[l.need&&'Enquiry: '+l.need,l.source&&'Source: '+l.source].filter(Boolean).join(' · ')};
  if(!await commit({prof:{id,mine},lead:{patch:{id:l.id,client:l.name}}}))return;toast(`${l.name} is now a client. Fill in their billing details when you have them.`);openProfile(profOf(l.name))}
 else{await commit({lead:{patch:{id:l.id,client:ex.name}}});toast(`Linked to the existing client ${ex.name}`)}
 drawLeads()}
$('#lnew').addEventListener('click',()=>openLead(null));
$('#crm').addEventListener('click',()=>{if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}drawLeads();$('#leadsdlg').showModal()});
$('#lq').addEventListener('input',drawLeads);$('#llost').addEventListener('change',drawLeads);
$('#lboard').addEventListener('click',e=>{const b=e.target.closest('[data-lid]');if(b)openLead(leadOf(b.dataset.lid))});
$('#lboard').addEventListener('dragstart',e=>{const b=e.target.closest('[data-lid]');if(!b)return;ldrag=b.dataset.lid;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',ldrag)});
$('#lboard').addEventListener('dragover',e=>{const c=e.target.closest('.lcol');if(!c||!ldrag)return;e.preventDefault();document.querySelectorAll('.lcol.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')});
$('#lboard').addEventListener('dragleave',e=>{const c=e.target.closest('.lcol');if(c&&!c.contains(e.relatedTarget))c.classList.remove('over')});
$('#lboard').addEventListener('drop',async e=>{const c=e.target.closest('.lcol');document.querySelectorAll('.lcol.over').forEach(x=>x.classList.remove('over'));if(!c||!ldrag)return;e.preventDefault();const l=leadOf(ldrag),st=c.dataset.st;ldrag=null;if(!l||l.stage===st)return;
 const extra={};if(st==='lost'){const a=await askScope({title:'Why was '+l.name+' lost?',opts:[['Budget','Budget'],['Chose someone else','Chose someone else'],['No reply','No reply'],['Dates not available','Dates not available'],['from','Other (type below)']],kind:'text',label:'Reason'});if(!a)return;extra.lost=a.mode==='from'?a.from||'Other':a.mode}
 if(st==='won')extra.wonOn=today();
 if(await commit({lead:{patch:{id:l.id,...stageCh(l,st),...extra}}})){drawLeads();toast(`${l.name}: ${stageName(st)}`);if(st==='won'&&!l.client)leadWon(leadOf(l.id))}});
document.addEventListener('dragend',()=>{ldrag=null;document.querySelectorAll('.lcol.over').forEach(x=>x.classList.remove('over'))});
$('#dleads').addEventListener('click',e=>{if(e.target.closest('#dleadsb'))$('#crm').click()});
/* contact log, for a lead or a client */
let tFor=null;
function openTouch(f){tFor=f;$('#tt').textContent='Log contact · '+(f.lead?leadOf(f.lead)?.name:f.client);$('#t_date').value=today();$('#t_type').value='Call';$('#t_note').value='';$('#t_next').value='';$('#t_nnote').value='';raiseSlot('#trb',f.lead?leadOf(f.lead)?.client:f.client);$('#tdlg').showModal()}
$('#tfrm').addEventListener('submit',async e=>{e.preventDefault();if(!tFor)return;const l=tFor.lead&&leadOf(tFor.lead);
 const t={id:uid(),date:$('#t_date').value||today(),type:$('#t_type').value,note:$('#t_note').value.trim(),next:$('#t_next').value,nnote:$('#t_nnote').value.trim(),by:me,created:Date.now(),...(l?{lead:l.id,...(l.client?{client:l.client}:{})}:{client:tFor.client})};
 const ch={touch:{add:t}};if(l&&!l.client)ch.lead={patch:{id:l.id,follow:t.next,fnote:t.next?t.nnote:'',...(l.stage==='new'?stageCh(l,'contacted'):{})}};
 if(await commit(ch)){$('#tdlg').close();toast('Contact logged'+(t.next?' · follow up '+fmt(t.next):''));if($('#leaddlg').open&&l)openLead(leadOf(l.id));if($('#leadsdlg').open)drawLeads();if($('#cpdlg').open)drawClientPage()}});
$('#lhist').addEventListener('click',e=>{const b=e.target.closest('[data-tlead]');if(b)openTouch({lead:b.dataset.tlead})});

