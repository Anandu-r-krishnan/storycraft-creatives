/* ---------- job form ---------- */
/* Safari's engine can go on treating a date box as invalid after the app clears it, which silently blocked Save.
   So every form is checked here, from each box's current state, instead of by the browser. */
document.querySelectorAll('form').forEach(f=>f.noValidate=true);
document.addEventListener('submit',e=>{
 if(e.submitter?.formNoValidate)return;
 const b=[...e.target.elements].find(x=>x.willValidate&&!x.validity.valid);if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const n=(b.closest('label')?.firstChild?.textContent||b.getAttribute('aria-label')||'').trim();
 {const p=b.closest('[data-sp]');if(p?.hidden)showSet(p.dataset.sp)}for(let d=b.closest('details');d;d=d.parentElement.closest('details'))d.open=true;b.scrollIntoView({block:'center'});b.focus();
 toast(b.id==='fcsel'?b.validity.customError?b.validationMessage:'Choose a client before saving the job':(n?n+': ':'')+(b.validationMessage||'check this box'));
},true);
/* keeps .nodate on every empty date box, whether it is typed in, set by the app or newly drawn */
{const V=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value'),isD=e=>e instanceof HTMLInputElement&&/^(date|month)$/.test(e.getAttribute('type')),mark=e=>e.classList.toggle('nodate',!V.get.call(e));
 Object.defineProperty(HTMLInputElement.prototype,'value',{...V,set(v){V.set.call(this,v);if(isD(this))mark(this)}});
 const scan=n=>{if(n.nodeType!==1)return;if(isD(n))mark(n);n.querySelectorAll('input[type=date],input[type=month]').forEach(mark)};
 for(const t of ['input','change','focusout'])document.addEventListener(t,e=>{if(isD(e.target))mark(e.target)},true);
 new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});scan(document.body)}
/* an item's stage. Delivered always goes with a delivered date, so the date alone decides it */
const ISTAGES=[['','To edit'],['editing','Editing'],['completed','Completed'],['delivered','Delivered']];
const iStage=r=>r?.delivered?'delivered':['editing','completed'].includes(r?.stage)?r.stage:'';
const iStageName=r=>ISTAGES.find(x=>x[0]===iStage(r))[1];
/* stage box and delivered date of one row, or of the bulk bar, follow each other */
function stageSync(st,dt,from){if(from===dt){if(dt.value)st.value='delivered';else if(st.value==='delivered')st.value='completed'}else if(st.value==='delivered'){if(!dt.value)dt.value=today()}else dt.value=''}
/* what a job delivers: reels, carousels, slides or photos. Items saved before 1.0.10 have no kind and are reels */
const KINDS={reel:['Reel','reels','reel'],carousel:['Carousel','carousels','carousel'],slide:['Slide','slides','slide'],photo:['Photo','photos','photo'],other:['Other','other items','other item']};
/* a type typed by hand is stored as it was typed */
const kindOf=r=>r?.kind||'reel';
const kPre=k=>Object.hasOwn(KINDS,k)?KINDS[k]:null;
const kName=k=>kPre(k)?.[0]||k||'Reel';
const plur=k=>/s$/i.test(k)?k:/(x|z|ch|sh)$/i.test(k)?k+'es':/[^aeiou]y$/i.test(k)?k.slice(0,-1)+'ies':k+'s';
/* "Story" reads as "story" inside a sentence; "YouTube video" and "VFX" stay as typed */
const kLow=k=>/^[A-Z][a-z]*( [a-z]+)*$/.test(k)?k[0].toLowerCase()+k.slice(1):k;
const kOne=k=>kPre(k)?.[2]||kLow(k||'reel');
const kMany=k=>kPre(k)?.[1]||plur(kLow(k));
let newKinds=[]; /* typed in this session */
const kindList=()=>{const l=[];for(const k of [...lst('itemTypes').map(x=>normKind(x,l)),...shoots.flatMap(s=>(s.reels||[]).map(r=>r.kind)),...newKinds])if(k&&k!=='other'&&!l.includes(k))l.push(k);return [...l,'other']};
function normKind(t,known){const v=String(t||'').replace(/\s+/g,' ').trim(),lc=v.toLowerCase();if(!v)return 'other';
 return Object.keys(KINDS).find(k=>lc===k||lc===KINDS[k][1])||(known||kindList()).find(k=>k.toLowerCase()===lc||kMany(k).toLowerCase()===lc)||v}
const kindOpts=(k,add=true)=>{const l=kindList();if(k&&!l.includes(k))l.splice(l.length-1,0,k);return l.map(v=>`<option value="${esc(v)}"${v===k?' selected':''}>${esc(kName(v))}</option>`).join('')+(add?'<option value="__new">Type your own…</option>':'')};
/* the type beside the number of items: that of all items, or “Mixed” */
function kindAll(){const rs=readRows(),e=$('#fk'),k=rs.length?oneKind(rs):e.dataset.v||'reel';e.innerHTML=(k?'':'<option value="" selected>Mixed</option>')+kindOpts(k||undefined);if(k)e.value=e.dataset.v=k}
function refreshKinds(){
 kindAll();
 for(const e of document.querySelectorAll('#rows .rkind,#gk')){const v=e.value==='__new'||!e.value?(e.closest('.rr')?.dataset.kind||'reel'):e.value;e.innerHTML=kindOpts(v)}
 const b=$('#bk').value;$('#bk').innerHTML='<option value="">No change</option>'+kindOpts(b==='__new'?'':b);
}
/* asks for a type; resolves to the type, or null when cancelled */
let kindDone=null;
function askKind(){return new Promise(res=>{kindDone=res;$('#kname').value='';$('#kdlg').showModal();$('#kname').focus()})}
$('#kfrm').addEventListener('submit',e=>{e.preventDefault();const k=normKind($('#kname').value);if(!newKinds.includes(k))newKinds.push(k);const f=kindDone;kindDone=null;$('#kdlg').close();f?.(k)});
$('#kdlg').addEventListener('close',()=>{if($('#kdlg').open)return;const f=kindDone;kindDone=null;f?.(null)});
const oneKind=rs=>{const k=new Set((rs||[]).map(kindOf));return k.size===1?[...k][0]:k.size?'':'reel'};
/* "reels" when they are all reels, "items" when mixed */
const itemWord=(rs,n=(rs||[]).length)=>{const k=oneKind(rs);return k?(n===1?kOne(k):kMany(k)):(n===1?'item':'items')};
const itemSum=rs=>[...new Set((rs||[]).map(kindOf))].map(k=>{const l=(rs||[]).filter(r=>kindOf(r)===k);return l.length?l.length+' '+itemWord(l)+langSum(l):''}).filter(Boolean).join(', ');
const langSum=rs=>{const l=[...new Set((rs||[]).map(r=>r.lang).filter(Boolean))];return l.length>1?` in ${l.length} languages`:''};
/* joins numbered items that are alike for PDFs: Slide 1 to Slide 5 become "Slides 1–5". Reels stay one by one */
function itemRuns(list,name,same,joinReels){const out=[];
 for(const x of list){const n=name(x)||'',m=/^(.+?) (\d+)( · .*)?$/.exec(n),p=out[out.length-1],k=same(x);
  if(m&&(m[1]!=='Reel'||joinReels)&&p?.m&&p.m[1]===m[1]&&p.m[3]===m[3]&&p.k===k&&+m[2]===p.to+1){p.to++;p.items.push(x)}else out.push({m,k,n,to:m?+m[2]:0,items:[x]})}
 return out.map(g=>({items:g.items,x:g.items[0],label:g.items.length>1?`${g.m[1]==='Other'?'Other':plur(g.m[1])} ${g.m[2]}–${g.to}${g.m[3]||''}`:g.n}))}
function rowHtml(r){return `<div class="rr" data-id="${esc(r.id)}" data-lang="${esc(r.lang||'')}" data-kind="${esc(kindOf(r))}"><input type="checkbox" class="rsel" aria-label="Select ${esc(r.name)}"><select class="rkind" aria-label="Type">${kindOpts(kindOf(r))}</select><input class="rname" aria-label="Item name" value="${esc(r.name)}"><select class="rstage" aria-label="Stage">${ISTAGES.map(([k,n])=>`<option value="${k}"${k===iStage(r)?' selected':''}>${n}</option>`).join('')}</select><input class="rdue" type="date" aria-label="Due on" title="Leave empty to use the job’s delivery due date" value="${esc(r.due||'')}"><input class="rdate" type="date" aria-label="Delivered on" value="${esc(r.delivered||'')}"><button type="button" class="rdel" aria-label="Remove item">×</button></div>`}
function expRow(x){return `<div class="er" data-id="${esc(x.id)}" data-docs="${esc(JSON.stringify(x.docs||[]))}"><select class="etype" aria-label="Expense type">${optList('expTypes',x.type)}</select><input class="edesc" aria-label="Details" placeholder="Details, e.g. Kochi to Munnar" value="${esc(x.desc||'')}"><input class="edate" type="date" aria-label="Date" value="${esc(x.date||'')}"><input class="eamt" inputmode="decimal" aria-label="Amount" placeholder="Amount" value="${esc(x.amount||'')}"><button type="button" class="edel" aria-label="Remove expense">×</button><div class="edocs"><span class="dl"></span><label class="attach">+ Attach bill / receipt<input type="file" class="efile" multiple accept="image/*,application/pdf" hidden></label></div></div>`}
function setExps(l){$('#exps').innerHTML=l.map(expRow).join('');[...document.querySelectorAll('#exps .er')].forEach((e,i)=>{e.querySelector('.etype').value=l[i].type||'Travel';docChips(e)})}
function readExps(){const old=new Map((formBase?.expenses||[]).map(x=>[x.id,x]));return [...document.querySelectorAll('#exps .er')].map(e=>({...(old.get(e.dataset.id)||{}),id:e.dataset.id,type:e.querySelector('.etype').value,desc:e.querySelector('.edesc').value.trim(),date:e.querySelector('.edate').value,amount:e.querySelector('.eamt').value.trim(),docs:JSON.parse(e.dataset.docs||'[]')})).filter(x=>num(x.amount)||x.desc||x.docs.length)}
$('#expadd').addEventListener('click',()=>{const l=readExps();l.push({id:uid(),type:'Travel',date:$('#fdate').value,docs:[]});setExps(l);const r=[...document.querySelectorAll('#exps .er')].pop();r&&r.querySelector('.edesc').focus()});
$('#exps').addEventListener('click',e=>{if(e.target.closest('.edel'))e.target.closest('.er').remove()});
function readRows(){return [...document.querySelectorAll('#rows .rr')].map(e=>{const old=(formBase?.reels||[]).find(r=>r.id===e.dataset.id)||{};const kind=e.dataset.kind;return {...old,...(old.id&&!old.kind&&kind==='reel'?{}:{kind}),...(e.dataset.lang?{lang:e.dataset.lang}:{}),id:e.dataset.id,name:e.querySelector('.rname').value.trim()||kName(kind),stage:(v=>v==='delivered'?'completed':v)(e.querySelector('.rstage').value),due:e.querySelector('.rdue').value,delivered:e.querySelector('.rdate').value}})}
function setRows(rs){$('#rows').innerHTML=rs.map(rowHtml).join('');rowsChanged()}
let rowsAuto=false; /* true while a new job still has only its untouched starting reel */
const rowEls=()=>[...document.querySelectorAll('#rows .rr')],selRows=()=>rowEls().filter(e=>e.querySelector('.rsel').checked);
function rowsChanged(){
 const rs=readRows(),ks=[...new Set(rs.map(kindOf))],ls=[...new Set(rs.map(r=>r.lang).filter(Boolean))];
 $('#fn').value=rs.length;kindAll();moreSum();$('#bulk').classList.toggle('hide',rs.length<2);
 $('#bsel').innerHTML='<option value="">Choose…</option><option value="all">All</option><option value="none">None</option><option value="open">Not delivered</option>'+(ks.length>1?ks.map(k=>`<option value="k:${esc(k)}">All ${esc(kMany(k))}</option>`).join(''):'')+ls.map(l=>`<option value="l:${esc(l)}">All ${esc(l)}</option>`).join('');
 selChanged();
}
function selChanged(){const n=selRows().length;rowEls().forEach(e=>e.classList.toggle('sel',e.querySelector('.rsel').checked));
 $('#bcount').textContent=n?n+' selected':'Tick items below, or pick a group, to change them together';$('#bulkf').classList.toggle('hide',!n)}
const itemNo=(rs,k)=>rs.reduce((a,r)=>{const p=kName(k)+' ',m=kindOf(r)===k&&(r.name||'').startsWith(p)&&/^(\d+)/.exec(r.name.slice(p.length));return m?Math.max(a,+m[1]):a},0)+1;
const genLangs=(t=$('#gl').value)=>{const v=String(t||'').trim();if(/^\d+$/.test(v))return +v>1?Array.from({length:Math.min(50,+v)},(_,i)=>'Language '+(i+1)):[];return [...new Set(v.split(',').map(x=>x.trim()).filter(Boolean))]};
function genInfo(){const n=Math.max(0,Math.floor(+$('#gn').value||0)),k=$('#gk').value,w=c=>c===1?kOne(k):kMany(k),l=genLangs();
 $('#ginfo').textContent=l.length?`${n} ${w(n)} × ${l.length} language${l.length===1?'':'s'} = ${n*l.length} ${w(n*l.length)}`:'For one set in several languages, type the languages: 5 slides in 3 languages adds 15 slides.'}
['#gn','#gl','#gk'].forEach(id=>$(id).addEventListener('input',genInfo));
$('#fk').addEventListener('change',async()=>{let k=$('#fk').value;if(k==='__new'){kindAll();k=await askKind();refreshKinds();if(!k)return}if(!k)return;$('#fk').dataset.v=k;rowsAuto=false;rowEls().forEach(e=>setKind(e,k));rowsChanged();calc();sync()});
$('#gk').addEventListener('change',async()=>{if($('#gk').value==='__new'){$('#gk').value=$('#gk').dataset.v||'reel';const k=await askKind();refreshKinds();if(k)$('#gk').value=k}$('#gk').dataset.v=$('#gk').value;genInfo()});
$('#bk').addEventListener('change',async()=>{if($('#bk').value!=='__new')return;$('#bk').value='';const k=await askKind();refreshKinds();if(k)$('#bk').value=k});
/* n items of a type, once per language, numbered after the ones already there */
const makeItems=(rs,n,k,l)=>{const st=itemNo(rs,k),add=[];for(const g of l.length?l:[''])for(let i=0;i<n;i++)add.push({id:uid(),kind:k,name:`${kName(k)} ${st+i}${g?' · '+g:''}`,...(g?{lang:g}:{}),delivered:''});return add};
/* Settings › what a new job starts with: one "count|type|languages" per line */
const defLines=v=>String(v||'').split('\n').map(x=>{const [n,k,g]=x.split('|');return {n:Math.max(0,Math.min(200,Math.floor(+n||0))),k:k||'reel',g:g||''}}).filter(x=>x.n);
const startItems=()=>{const rs=[];for(const x of defLines(B().newItems))rs.push(...makeItems(rs,x.n,x.k,genLangs(x.g)));return rs.slice(0,200)};
['#gn','#gl'].forEach(id=>$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#gadd').click()}}));
$('#gadd').addEventListener('click',()=>{
 const n=Math.floor(+$('#gn').value||0),k=$('#gk').value,l=genLangs(),rs=rowsAuto?[]:readRows(),tot=n*(l.length||1);
 if(n<1){toast('Enter how many to add');return}
 if(rs.length+tot>200){toast('A job can have up to 200 items');return}
 const add=makeItems(rs,n,k,l);
 rowsAuto=false;setRows([...rs,...add]);calc();sync();$('#gn').value=1;$('#gl').value='';genInfo();toast('Added '+itemSum(add));
});
function setKind(e,k){const i=e.querySelector('.rname'),o=kName(e.dataset.kind);if(i.value.startsWith(o+' ')&&/^\d+( · .*)?$/.test(i.value.slice(o.length+1)))i.value=kName(k)+i.value.slice(o.length);e.dataset.kind=k;e.querySelector('.rkind').value=k}
$('#rows').addEventListener('input',()=>{rowsAuto=false});
$('#rows').addEventListener('change',async e=>{rowsAuto=false;const r=e.target.closest('.rr');if(e.target.matches('.rsel'))return selChanged();if(e.target.matches('.rstage,.rdate'))return stageSync(r.querySelector('.rstage'),r.querySelector('.rdate'),e.target);if(e.target.matches('.rkind')){let k=e.target.value;if(k==='__new'){e.target.value=r.dataset.kind;k=await askKind();refreshKinds();if(!k)return}const sel=selRows();setKind(r,k);const keep=new Set(sel.map(x=>x.dataset.id));rowsChanged();rowEls().forEach(x=>x.querySelector('.rsel').checked=keep.has(x.dataset.id));selChanged()}});
$('#bsel').addEventListener('change',()=>{const v=$('#bsel').value;if(!v)return;rowEls().forEach(e=>{e.querySelector('.rsel').checked=v==='all'||(v==='open'&&!e.querySelector('.rdate').value)||v==='k:'+e.dataset.kind||(v.startsWith('l:')&&v.slice(2)===e.dataset.lang)});$('#bsel').value='';selChanged()});
$('#itdel').addEventListener('change',()=>{if($('#itdel').value)$('#bst').value='delivered'});
$('#bst').addEventListener('change',()=>{if($('#bst').value!=='delivered')$('#itdel').value='';else if(!$('#itdel').value)$('#itdel').value=today()});
/* the whole job marked delivered: its open items get the same date */
$('#fdone').addEventListener('change',()=>{const v=$('#fdone').value;if(!v)return;let n=0;for(const e of rowEls()){const s=e.querySelector('.rstage'),d=e.querySelector('.rdate');if(!d.value){d.value=v;stageSync(s,d,d);n++}}if(n)toast(`${n} item${n===1?'':'s'} marked delivered on ${fmt(v)}`)});
$('#bapply').addEventListener('click',()=>{
 const l=selRows(),k=$('#bk').value,st=$('#bst').value,du=$('#itdue').value,dl=$('#itdel').value;
 if(!k&&!st&&!du&&!dl){toast('Nothing to apply yet. Pick a due date, delivered date, type or stage first.');return}
 rowsAuto=false;for(const e of l){if(k)setKind(e,k);const s=e.querySelector('.rstage'),d=e.querySelector('.rdate');if(du)e.querySelector('.rdue').value=du;if(st){s.value=st==='todo'?'':st;stageSync(s,d,s)}if(dl){d.value=dl;stageSync(s,d,d)}}
 bulkReset();toast(`Applied to ${l.length} item${l.length===1?'':'s'}. Save the job to keep it.`);
 const ids=new Set(l.map(e=>e.dataset.id));rowsChanged();rowEls().forEach(e=>e.querySelector('.rsel').checked=ids.has(e.dataset.id));selChanged();
});
function bulkReset(){for(const id of ['#bk','#bst','#itdue','#itdel'])$(id).value=''}
$('#bclr').addEventListener('click',()=>{rowsAuto=false;const l=selRows();for(const e of l){e.querySelector('.rdue').value='';const d=e.querySelector('.rdate');d.value='';stageSync(e.querySelector('.rstage'),d,d)}toast(`Due and delivered dates cleared on ${l.length} item${l.length===1?'':'s'}`)});
$('#brm').addEventListener('click',()=>{rowsAuto=false;selRows().forEach(e=>e.remove());rowsChanged();calc();sync()});
function sync(){
 const ed=$('#fwork').value==='edit';
 $('#fsshoot').classList.toggle('hide',ed);
 $('#fsedit').classList.toggle('hide',$('#fwork').value==='shootonly');
 document.querySelectorAll('.rstage option[value=""]').forEach(o=>o.textContent=$('#fwork').value==='shootonly'?'Pending':'To edit');
 $('#fdl').textContent=ed?'Footage received on':'Shoot date';
 const b=$('#fbill').value;
 const tier=(b==='fixed'||b==='day')&&!!(num($('#fincl').value)||num($('#fextra').value));
 if(b==='fixed'&&tier&&!$('#frate').value)$('#frate').value=$('#famt').value;
 document.querySelectorAll('.br').forEach(e=>e.classList.toggle('hide',b!=='reel'&&b!=='day'&&!(b==='fixed'&&tier)));
 const own=$('#fincl').disabled;document.querySelectorAll('.bx').forEach(e=>e.classList.toggle('hide',own||b!=='fixed'&&b!=='day'));if(own)document.querySelectorAll('.br').forEach(e=>e.classList.add('hide'));$('#fbilll').classList.toggle('hide',own);$('#fbillr').classList.toggle('hide',own&&b!=='day');
 document.querySelectorAll('.bd').forEach(e=>e.classList.toggle('hide',b!=='day'));
 $('#fratel').textContent=b==='day'?'Rate per day':b==='fixed'?'Package price':'Rate per reel';
 ['#famtl','#fpayrow'].forEach(id=>$(id).classList.toggle('hide',b==='monthly'));
 $('#fmhint').classList.toggle('hide',b!=='monthly');
 $('#famt').readOnly=b==='reel'||b==='day'||(b==='fixed'&&tier);if(!tier)$('#fxs').textContent='';calc();
 syncPay('s','#fby','#fsb','#fsr','#fsr2','#fsd','#fsfee');syncPay('e','#feby','#feb','#fer','#fer2','#fed','#fefee');moreSum();
}
/* what stands under “More”: the line says what is filled in there, so nothing is hidden unseen */
function moreSum(){const top=new Set(ordOn('formParts')),put=(k,t)=>{if(!top.has(k))l.push(t)},v=i=>$(i).value.trim(),seen=i=>!$(i).classList.contains('hide'),l=[],by=v('#fby'),eb=v('#feby'),rs=readRows(),n=readExps().length,dn=rs.filter(r=>r.delivered).length;
 if(oneKind(rs)===''&&rs.length)put('items',itemSum(rs));if(dn)put('items',`${dn} of ${rs.length} delivered`);if(seen('#fsshoot')&&by&&by!=='Me')put('people','shot by '+by);if(seen('#fsedit')&&eb&&eb!=='Me')put('people','edited by '+eb);if(n)put('exps',n+(n===1?' expense':' expenses'));if(v('#floc'))put('place',v('#floc'));if(v('#ffoot')||v('#ffootp'))put('place','files');if(v('#fnotes'))put('notes','notes');
 const rest=f=>f.filter(x=>!top.has(x[0])).map(x=>x[1]).join(', ');$('#fmoreh').textContent=l.length?l.join(' · '):rest([['items','items one by one'],['people','who did it and their pay'],['exps','expenses'],['place','place, files'],['notes','notes']])||rest([['package','package'],['dates','reminder and delivery'],['paid','old payments']])}
/* Settings › New job: the ticked parts stand on the form itself, the others under “More” */
let partsWas=null;
function placeParts(){const v=B().formParts;if(v===partsWas)return;partsWas=v;const l=ordRead('formParts',v);for(const x of l)for(const e of document.querySelectorAll(`#dlg [data-fb="${x.k}"]`))$(x.on?'#fshort':'#fmore>.fmb').append(e);$('#fmore').classList.toggle('hide',l.every(x=>x.on))}
function fillPeople(extra){
 const ns=[...new Set([...staff,...extra.filter(n=>n&&n!=='Me'&&n!=='Client')])];
 document.querySelectorAll('.ppl').forEach(sel=>sel.innerHTML='<option value="Me">Me</option>'+ns.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join(''));
}
function openForm(s){
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 editId=s?s.id:null;formBase=s?JSON.parse(JSON.stringify(s)):null;placeParts();
 $('#ft').textContent=s?'Edit job':'New job';
 fillPeople(s?[shotOf(s),editOf(s)]:[]);
 $('#fmore').open=!!s;$('#fwork').value=['edit','shootonly'].includes(s?.work)?s.work:'shoot';
 $('#fdate').value=s?s.date:today();
 $('#fclient').value=s?.client||'';fcFill();$('#fproj').value=s?.project||'';$('#floc').value=s?.location||'';$('#ffoot').value=s?.footage||'';$('#ffootp').value=s?.footPath||'';$('#footl').innerHTML=[...new Set(shoots.map(x=>x.footage).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join('');$('#famt').value=s?.amount||'';$('#fnotes').value=s?.notes||'';$('#fremind').value=s?.remind??'1';fremSync();$('#fnrep').checked=!!s?.notesInReport;
 $('#fbill').value=s?bill(s):'fixed';$('#frate').value=s?.rate||'';$('#fdays').value=s?.days||1;$('#fincl').value=s?.incl||'';$('#fextra').value=s?.extra||'';
 $('#fpay').value=s?payOf(s):'Unpaid';$('#fgot').value=s?.got||'';$('#fpaid').value=s?.paidOn||'';
 $('#fby').value=s&&staffShot(s)?shotOf(s):'Me';$('#fsfee').value=s?.shootFee||'';$('#fspaid').value=s?.shootPaid?'Yes':'No';$('#fsb').value=s?basis(s,'shoot'):'fixed';$('#fsr').value=s?.shootRate||'';$('#fsr2').value=s?.shootReelRate||'';$('#fsd').value=s?.shootDays||1;
 $('#feby').value=s&&editOf(s)||'Me';$('#fefee').value=s?.editFee||'';$('#fepaid').value=s?.editPaid?'Yes':'No';$('#feb').value=s?basis(s,'edit'):'fixed';$('#fer').value=s?.editRate||'';$('#fer2').value=s?.editReelRate||'';$('#fed').value=s?.editDays||1;
 bulkReset();$('#gn').value=1;$('#gl').value='';$('#fk').dataset.v='';setRows(s?(s.reels||[]):startItems());refreshKinds();genInfo();rowsAuto=!s&&B().newItems===BDEF.newItems;setExps(s?.expenses||[]);
 $('#fdue').value=s?dueOf(s):addDays(today(),B().dueDays);$('#fdue').dataset.t=s?.due?'1':'';$('#fdone').value=s?.doneOn||'';$('#fadv').checked=false;
 $('#fpayh').textContent=s&&jobTotal(s)?`Received ${inr(num(s.got))} of ${inr(jobTotal(s))}. Payments are recorded with Record receipt, so each one gets a receipt.`:'';
 $('#fuse').checked=!s?.custom;{const q=s&&profOf(s.client);$('#fwhich').value=q?.bill2&&bill(s)===q.bill2?'2':'1'}useDefault(!s);fcurSync();$('#dlg').showModal();moreSum();setTimeout(jbal);
}
function syncPay(P,who,b,r,r2e,d,f){
 const on=$(who).value!=='Me',v=$(b).value,dr=v==='dayreel';
 document.querySelectorAll(`#dlg [class*="${P}-"]`).forEach(el=>{const c=el.classList;el.classList.toggle('hide',(c.contains(P+'-on')&&!on)||(c.contains(P+'-nosal')&&v==='salary')||(c.contains(P+'-sal')&&v!=='salary')||(c.contains(P+'-rate')&&!['reel','day','dayreel'].includes(v))||(c.contains(P+'-rate2')&&!dr)||(c.contains(P+'-days')&&v!=='day'&&!dr))});
 document.querySelector(`#dlg .${P}-rl`).textContent=v==='reel'?'Rate per reel':'Rate per day';
 $(f).readOnly=['reel','day','dayreel'].includes(v);
 const rt=num($(r).value),rr=num($(r2e).value),n=readRows().length,q=+$(d).value||0;
 if(rt&&(v==='reel'||v==='day'))$(f).value=String(Math.round(rt*(v==='reel'?n:q)*100)/100);
 if(dr&&(rt||rr))$(f).value=String(Math.round((rt*q+rr*n)*100)/100);
}
const tierExtra=(incl,extra,n)=>num(extra)&&n>num(incl)?r2((n-num(incl))*num(extra)):0;
/* final amount and balance, kept up to date while the job is edited */
function jbal(){if($('#fbill').value==='monthly'){$('#fbal').innerHTML='';return}
 const exp=readExps().reduce((a,e)=>a+num(e.amount),0),dsc=formBase?Math.min(num($('#famt').value),jobDisc(formBase)):0,fin=r2(num($('#famt').value)-dsc+exp),got=num($('#fgot').value)||($('#fpay').value==='Paid'?fin:0),k=curOf($('#fclient').value);
 if(!fin||!got&&!exp){$('#fbal').innerHTML='';return}
 paySum('#fbal',[...(dsc?[['Discount on the bill',dsc,k]]:[]),[exp?'Final amount (with expenses)':'Final amount',fin,k],['Received',got,k],['Balance due',Math.max(0,r2(fin-got)),k]])}
for(const ev of ['input','change','click'])$('#dlg').addEventListener(ev,()=>setTimeout(()=>{jbal();moreSum()}));
function calc(){const b=$('#fbill').value,r=num($('#frate').value),n=readRows().length,x=tierExtra($('#fincl').value,$('#fextra').value,n),tier=!!(num($('#fincl').value)||num($('#fextra').value));
 if(b==='fixed'&&tier){$('#famt').value=String(r2(r+x));$('#fxs').textContent=x?`${n-num($('#fincl').value)} extra ${itemWord(readRows(),n-num($('#fincl').value))}: +${inr(x)}`:'Package: no extra items yet.';return}
 if(!r||(b!=='reel'&&b!=='day'))return;const q=b==='reel'?n:(+$('#fdays').value||0);$('#famt').value=String(r2(r*q+(b==='day'?x:0)));if(b==='day'&&tier)$('#fxs').textContent=x?`${n-num($('#fincl').value)} extra ${itemWord(readRows(),n-num($('#fincl').value))}: +${inr(x)}`:'Package: no extra items yet.'}
['#fwork','#fby','#feby','#fbill','#fsb','#feb'].forEach(id=>$(id).addEventListener('change',sync));
['#fsr','#fsd','#fer','#fed','#fsr2','#fer2'].forEach(id=>$(id).addEventListener('input',sync));
/* a copy opens as a new, unsaved job: same client, work, rates and items, without payments, bills, dates, revisions or expenses */
function dupJob(s){
 if(!ready)return openForm();
 const c=JSON.parse(JSON.stringify(s));
 Object.assign(c,{date:today(),due:'',doneOn:'',pay:'Unpaid',got:'',paidOn:'',shootPaid:false,editPaid:false,footPath:'',expenses:[],reels:(s.reels||[]).map(r=>({id:uid(),kind:kindOf(r),name:r.name,...(r.lang?{lang:r.lang}:{}),stage:'',due:'',delivered:''}))});
 delete c.remind;openForm(c);editId=null;formBase=null;
 $('#fmore').open=false;$('#ft').textContent='New job (copy of '+(s.project||s.client)+')';$('#fpayh').textContent='';
 toast('Check the date and details, then save the copy');
}
/* fill an employee's rates (as at the job date) into the job form */
const SF={shoot:['#fby','#fsb','#fsr','#fsr2','#fsfee'],edit:['#feby','#feb','#fer','#fer2','#fefee']};
function fillStaff(k,force){const[w,b,r,r2e,f]=SF[k],n=$(w).value;if(n==='Me'||n==='Client'){sync();return}
 const d=$('#fdate').value||today(),rt=empRates(n,d);
 if(force){const nb=pickBasis(n,k,d);if(nb)$(b).value=nb;else if($(b).value==='salary')$(b).value='fixed'}
 const v=$(b).value;
 if(v==='fixed'&&rt.fixed)$(f).value=rt.fixed;
 if((v==='day'||v==='reel')&&rt[v])$(r).value=rt[v];
 if(v==='dayreel'){if(rt.day)$(r).value=rt.day;if(rt.reel)$(r2e).value=rt.reel}
 sync()}
$('#fby').addEventListener('change',()=>fillStaff('shoot',true));$('#feby').addEventListener('change',()=>fillStaff('edit',true));
$('#fsb').addEventListener('change',()=>fillStaff('shoot',false));$('#feb').addEventListener('change',()=>fillStaff('edit',false));
$('#fdate').addEventListener('change',()=>{if(editId)return;fillStaff('shoot',false);fillStaff('edit',false);if($('#fuse').checked)useDefault(true)});
['#frate','#fdays'].forEach(id=>$(id).addEventListener('input',calc));
['#fincl','#fextra'].forEach(id=>$(id).addEventListener('input',sync));
$('#fdue').addEventListener('input',()=>$('#fdue').dataset.t='1');
function fremSync(){$('#fremrow').classList.toggle('hide',!($('#fdate').value>today()))}
$('#fdate').addEventListener('change',fremSync);
$('#fdate').addEventListener('change',()=>{if(!$('#fdue').dataset.t)$('#fdue').value=addDays($('#fdate').value,B().dueDays)});

$('#fn').addEventListener('change',()=>{
 const n=Math.max(0,Math.min(200,Math.floor(+$('#fn').value||0))),rs=readRows(),k=$('#fk').value||(rs.length?kindOf(rs[rs.length-1]):'reel'),cut=rs.slice(n).filter(r=>r.delivered||r.stage||r.due).length;
 if(cut&&!confirm(`${cut===1?'One of the items':cut+' of the items'} that would go ${cut===1?'is':'are'} already worked on or delivered. Remove ${cut===1?'it':'them'}?`)){$('#fn').value=rs.length;return}rowsAuto=false;
 while(rs.length<n)rs.push({id:uid(),kind:k,name:kName(k)+' '+itemNo(rs,k),delivered:''});
 setRows(rs.slice(0,n));calc();sync();
});
$('#rows').addEventListener('click',e=>{if(e.target.closest('.rdel')){const keep=new Set(selRows().map(x=>x.dataset.id));e.target.closest('.rr').remove();rowsAuto=false;rowsChanged();rowEls().forEach(x=>x.querySelector('.rsel').checked=keep.has(x.dataset.id));selChanged();calc();sync()}});
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
/* ask before a form with unsaved changes is closed: Cancel, Close, Esc, or leaving Settings */
const ASK='You have unsaved changes. Close without saving?',formState=new Map();
/* helper controls (row tick boxes, the bulk tools) are not part of what gets saved */
const snap=d=>JSON.stringify([...d.querySelectorAll('input,select,textarea,[data-docs]')].filter(e=>!e.matches('.rsel,#gn,#gl,#lshow,[type=search],[type=file]')&&!e.closest('.bulk'))
 .map(e=>e.matches('[data-docs]')?e.dataset.docs:e.type==='checkbox'||e.type==='radio'?e.checked:e.value));
const rebase=d=>{const s=formState.get(d);if(s){s.base=snap(d);s.touched=false}};
const dirty=d=>{const s=formState.get(d);return !!(s&&s.touched&&s.base!=null&&snap(d)!==s.base&&!(d.id==='edlg'&&$('#efrm').classList.contains('hide')))};
for(const id of ['dlg','sdlg','leaddlg','kdlg','tdlg','pdlg','bdlg','rcdlg','spdlg','xdlg','pbfdlg','qfdlg','edlg','rvdlg']){
 const d=$('#'+id),s={base:null,touched:false};formState.set(d,s);
 new MutationObserver(()=>{if(d.open)rebase(d);else{s.base=null;s.touched=false}}).observe(d,{attributes:true,attributeFilter:['open']});
 for(const ev of ['input','change'])d.addEventListener(ev,()=>{s.touched=true},true);
 d.addEventListener('click',e=>{if(e.target.closest('button:not(.close),.attach'))s.touched=true},true);
 d.addEventListener('cancel',e=>{if(e.target===d&&dirty(d)&&!confirm(ASK))e.preventDefault()});
}
/* the Mac app asks this before quitting, closing the window or reloading */
window.unsavedChanges=()=>[...formState.keys()].some(d=>d.open&&dirty(d));
document.addEventListener('click',e=>{
 const b=e.target.closest?.('dialog .close, #ecan, .nav button');if(!b)return;
 const d=b.matches('.nav button')?($('#sdlg').open?$('#sdlg'):null):b.closest('dialog');
 if(!d||!dirty(d))return;
 if(!confirm(ASK)){e.preventDefault();e.stopImmediatePropagation()}else rebase(d);
},true);
function payFields(k,who,b,r,r2e,d,f,pd2){const on=who!=='Me',v=on?$(b).value:'fixed',sal=v==='salary';return {[k+'Basis']:v,[k+'Rate']:on&&['reel','day','dayreel'].includes(v)?$(r).value.trim():'',[k+'ReelRate']:on&&v==='dayreel'?$(r2e).value.trim():'',[k+'Days']:on&&(v==='day'||v==='dayreel')?$(d).value:'',[k+'Fee']:on&&!sal?$(f).value.trim():'',[k+'Paid']:on&&!sal&&$(pd2).value==='Yes'}}
$('#frm').addEventListener('submit',async e=>{
 e.preventDefault();
 const old=formBase,work=$('#fwork').value,ed=work==='edit',by=ed?'Me':$('#fby').value,eby=work==='shootonly'?'Me':$('#feby').value;
 const s={id:editId||uid(),work,date:$('#fdate').value,client:$('#fclient').value.trim(),project:$('#fproj').value.trim(),location:$('#floc').value.trim(),footage:$('#ffoot').value.trim(),footPath:$('#ffootp').value.trim(),
  custom:!!(profOf($('#fclient').value)?.bill&&!$('#fuse').checked),bill:$('#fbill').value,rate:$('#frate').value.trim(),days:$('#fbill').value==='day'?$('#fdays').value:'',incl:['fixed','day'].includes($('#fbill').value)?$('#fincl').value:'',extra:['fixed','day'].includes($('#fbill').value)?$('#fextra').value.trim():'',
  amount:$('#fbill').value==='monthly'?'':$('#famt').value.trim(),pay:$('#fpay').value,got:$('#fgot').value.trim(),paidOn:$('#fpaid').value,
  ...payFields('shoot',by,'#fsb','#fsr','#fsr2','#fsd','#fsfee','#fspaid'),shotBy:by,
  ...payFields('edit',eby,'#feb','#fer','#fer2','#fed','#fefee','#fepaid'),editedBy:eby,
  notes:$('#fnotes').value.trim(),remind:$('#fdate').value>today()?$('#fremind').value:(formBase?.remind??''),notesInReport:$('#fnrep').checked&&!!$('#fnotes').value.trim(),expenses:readExps(),reels:readRows(),due:$('#fdue').value,doneOn:$('#fdone').value,created:old?.created||Date.now(),updated:Date.now()};
 const ok=await commit({id:s.id,base:formBase,mine:s});
 if(ok&&quoteForJob){const q=quoteForJob;quoteForJob=null;await commit({quote:{patch:{id:q.id,status:'Accepted',jobId:s.id}}})}
 if(ok){$('#dlg').close();toast(old?'Saved':'Job saved',old?null:['Open job',()=>openJob(s.id)]);if($('#fadv').checked)payJob(shoots.find(x=>x.id===s.id)||s)}
});

