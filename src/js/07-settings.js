/* ---------- settings ---------- */
/* groups and the sections inside them; each section is a fieldset[data-sp] in the one settings form */
const SETS=[['Business',[['biz','Business details'],['brand','Logo and signature'],['bank','Bank and UPI'],['tax','GST and TDS']]],['Bills and money',[['layout','Bill layout'],['bills','New bills and numbers'],['quotes','Quotations'],['msgs','Messages to clients'],['plans','Bill days']]],['Work',[['items','New job'],['revs','Revisions'],['rem','Reminders and Due soon'],['agent','AI agents'],['ntcal','Calendar in Story Notes']]],['The app',[['look','Look'],['menu','Menu and first page'],['dash','Dashboard'],['jobsp','Jobs page']]],['Lists',[['lexps','Expenses'],['lpay','Payment modes'],['lsrcs','Lead sources']]],['Data and security',[['drive','Google Drive'],['store','Storage on this Mac'],['exp','Export and import'],['ca','Accounts for CA'],['lock','App lock']]]];
function setTheme(t){try{localStorage.setItem('pp.theme',t)}catch(e){}document.documentElement.dataset.theme=t;document.querySelectorAll('#themes [data-th]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===t))}
$('#themes').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(b)setTheme(b.dataset.th)});
setTheme(document.documentElement.dataset.theme||'dark');
/* colour and text size of the app, kept on this Mac like the theme. '' is the standard; a colour of one’s own is kept as #rrggbb; also for the text (ink) and the background (bg) */
function setLook(k,v){const d=document.documentElement.dataset;try{v?localStorage.setItem('pp.'+k,v):localStorage.removeItem('pp.'+k)}catch(e){}if(v)d[k]=v;else delete d[k];drawLook()}
function drawLook(){const d=document.documentElement.dataset,a=d.accent||'',own=a[0]==='#';ownColour();for(const k of['ink','bg','side','box']){const v=d[k]||'',i=$('#'+k+'any');i.parentElement.classList.toggle('on',!!v);i.value=v||({ink:['#12161c','#eceef2'],bg:['#f4f6f8','#0b0d10'],side:['#0f1216','#07080a'],box:['#ffffff','#13161b']})[k][getComputedStyle(document.documentElement).colorScheme==='light'||d.theme==='light'?0:1];$(`#${k}s [data-own]`).setAttribute('aria-pressed',!v)}
 $('#accany').parentElement.classList.toggle('on',own);
 $('#accany').value=own?a:getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();document.querySelectorAll('#accs [data-ac]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ac===(d.accent||'')));document.querySelectorAll('#sizes [data-sz]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sz===(d.size||'')))}
$('#accs').addEventListener('click',e=>{const b=e.target.closest('[data-ac]');if(b)setLook('accent',b.dataset.ac)});
$('#accany').addEventListener('input',e=>setLook('accent',e.target.value));
for(const k of['ink','bg','side','box']){$('#'+k+'any').addEventListener('input',e=>setLook(k,e.target.value));$(`#${k}s [data-own]`).addEventListener('click',()=>setLook(k,''))}
$('#sizes').addEventListener('click',e=>{const b=e.target.closest('[data-sz]');if(b)setLook('size',b.dataset.sz)});drawLook();
let setSec='biz';
$('#snav').innerHTML=SETS.map(([g,l])=>`<div><b>${g}</b>${l.map(([k,n])=>`<button type="button" data-sk="${k}">${n}</button>`).join('')}</div>`).join('');
function showSet(k){setSec=k;document.querySelectorAll('#sfrm [data-sp]').forEach(e=>e.hidden=e.dataset.sp!==k);document.querySelectorAll('#snav [data-sk]').forEach(b=>b.setAttribute('aria-current',b.dataset.sk===k?'page':'false'))}
$('#snav').addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(b){showSet(b.dataset.sk);setChanged()}});showSet('biz');
$('#set').addEventListener('click',()=>{
 if(!ready){toast('Connect to Google Drive first — see the box at the top.');return}
 {const b=B();for(const k of BF){const el=$('#s_'+k);if(!el)continue;if(el.type==='checkbox')el.checked=!!b[k];else el.value=b[k]||(LONGT.includes(k)?TXT[k]:b[k]??'')}}drawOrds();drawDefs();showLogo();ownIds();
 $('#sbiz').value=biz;$('#sme').value=me;$('#spath').textContent=macOnly?lp(''):folder;$('#sdleg').textContent=macOnly?'Where your data is kept':'Data in Google Drive';$('#smaconly').textContent=macOnly?'Your data is kept only on this Mac, with daily and monthly backups here but no online backup. Move it to Google Drive to get automatic online backups and use it on another Mac.':'Every change is saved in Google Drive (with a dated backup there each day) and copied to this Mac for working offline.';$('#stodrive').classList.toggle('hide',!macOnly);$('#sfold').classList.toggle('hide',macOnly);showSig();$('#sdlg').showModal();setChanged();
});
/* your GSTIN and PAN are checked while you type */
const ownIds=()=>{const v=k=>$('#s_'+k).value,w=($('#s_gstReg').checked?ownWarn({gstin:v('gstin'),pan:v('pan'),address:v('address')}):idWarn(v('gstin'),v('pan'))).join(' ');document.querySelectorAll('#sfrm [data-idw]').forEach(e=>e.textContent=w)};
['#s_gstin','#s_pan'].forEach(id=>$(id).addEventListener('input',e=>{const el=e.target,pos=el.selectionStart;el.value=el.value.toUpperCase();el.setSelectionRange(pos,pos);ownIds()}));
['#s_address','#s_gstReg'].forEach(id=>$(id).addEventListener('input',ownIds));
/* Settings › a new job starts with */
const defRow=x=>`<div class="addl defr"><label>How many<input class="dn" type="number" min="1" max="200" value="${x.n}"></label><label>Type<select class="dk">${kindOpts(x.k,false)}</select></label><label>Languages (optional)<input class="dg" placeholder="e.g. English, Hindi" value="${esc(x.g)}"></label><button type="button" class="dx" aria-label="Remove this line">×</button></div>`;
function drawDefs(){$('#defs').innerHTML=defLines($('#s_newItems').value).map(defRow).join('')}
function saveDefs(){$('#s_newItems').value=[...document.querySelectorAll('#defs .defr')].map(e=>[Math.floor(+e.querySelector('.dn').value||0),e.querySelector('.dk').value,e.querySelector('.dg').value.replace(/[|\n]/g,' ').trim()].join('|')).filter(x=>!x.startsWith('0|')).join('\n')}
$('#defs').addEventListener('input',saveDefs);$('#defs').addEventListener('change',saveDefs);
$('#defs').addEventListener('click',e=>{const b=e.target.closest('.dx');if(b){b.closest('.defr').remove();saveDefs()}});
$('#defadd').addEventListener('click',()=>{$('#defs').insertAdjacentHTML('beforeend',defRow({n:1,k:'reel',g:''}));saveDefs()});
/* types typed in the list above can be used in the lines straight away */
$('#s_itemTypes').addEventListener('change',()=>{const t=$('#s_itemTypes').value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>normKind(x));for(const k of t)if(!newKinds.includes(k))newKinds.push(k);document.querySelectorAll('#defs .dk').forEach(e=>e.innerHTML=kindOpts(e.value,false))});
$('#sfrm').addEventListener('submit',async e=>{
 e.preventDefault();
 me=$('#sme').value.trim()||me;try{localStorage.setItem('pp.me',me)}catch(e){}
 /* what was not changed here is left as it is stored, so it can't undo what the other Mac chose a moment ago */
 const nb={...business};
 for(const k of BF){const el=$('#s_'+k);if(!el||el.tagName==='SELECT'&&el.selectedIndex<0)continue;let v=el.type==='checkbox'?(el.checked?'1':''):el.value.trim();if(LONGT.includes(k)&&v===TXT[k])v='';const was=nb[k]??BDEF[k];if(v===was||el.type==='color'&&v===was.toLowerCase())continue;nb[k]=v}
 const ok=await commit({meta:{base:{business:{...business},staff:[...staff],biz,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))},mine:{business:nb,staff:[...staff],biz:$('#sbiz').value.trim()||BIZ,plans:plans.map(p=>({...p})),salaries:salaries.map(x=>({...x}))}}});
 if(ok){rebase($('#sdlg'));$('#sdlg').close();setTimeout(saveSettingsBackup,500);toast('Settings saved')}
});
$('#sopen').addEventListener('click',()=>desk?.shell?.showItemInFolder(file()).catch(e=>toast(e.message)));
$('#simp').addEventListener('click',()=>$('#file').click());
$('#stodrive').addEventListener('click',async()=>{const d=localStorage.getItem(LS)||await findDrive();
 if(!d||!await fs.exists(dirOf(d)).catch(()=>false)){toast('Google Drive for desktop isn’t set up on this Mac. Install it, sign in, then try again.');return}
 if(await fs.exists(d+'/shoots.json').catch(()=>false)){toast('There’s already StoryCraft data in that Google Drive folder. Export here, then switch and use Import to merge.');return}
 const a=await askScope({title:'Move your data to Google Drive?',text:'Your records, logo, signature, bills, receipts and attachments are copied to '+d.replace(/^.*CloudStorage\/[^/]+\//,'')+'. From then on every change is saved there, with automatic online backups.',opts:[['yes','Move to Google Drive'],['no','Not now']],kind:'text',label:''});if(a?.mode!=='yes')return;
 try{await fs.mkdir(d,{recursive:true});await fs.writeFile(d+'/shoots.json',JSON.stringify(lastRaw,null,1),'utf8');
  for(const f of ['logo.png','signature.enc'])if(await fs.exists(lp('')+'/'+f))await fs.copyFile(lp('')+'/'+f,d+'/'+f);
  for(const sub of EXP_AT){if(!await fs.exists(lp(sub)))continue;await fs.mkdir(d+'/'+sub,{recursive:true});for(const e of await fs.readdir(lp(sub)))if(e.isFile&&!await fs.exists(d+'/'+sub+'/'+e.name))await fs.copyFile(lp(sub)+'/'+e.name,d+'/'+sub+'/'+e.name)}
  try{localStorage.removeItem(STORE);localStorage.setItem(LS,d)}catch(e){}$('#sdlg').close();await connect(true);toast('Your data is now in Google Drive, with automatic online backups')}catch(err){toast('Could not move the data: '+err.message)}});
$('#sfold').addEventListener('click',()=>{$('#sdlg').close();askFolder(false);window.scrollTo(0,0)});

