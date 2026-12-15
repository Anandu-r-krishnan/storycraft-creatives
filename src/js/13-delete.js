/* ---------- delete unwanted files and old records ---------- */
const PROTECT=/(^|\/)(shoots\.json|shoots\.json\.tmp|pending\.json|logo\.png|signature\.enc)$/;
let delFiles=[];
async function walkFiles(root){const out=[];const go=async(p,rel)=>{let es=[];try{es=await fs.readdir(p)}catch(e){return}for(const e of es){if(e.name.startsWith('.'))continue;const q=p+'/'+e.name,r=rel?rel+'/'+e.name:e.name;if(e.isDirectory)await go(q,r);else if(e.isFile&&!PROTECT.test(r)){let st={};try{st=await fs.stat(q)}catch(x){}out.push({p:q,r,size:st.size||0,t:st.mtimeMs||0})}}};await go(root,'');return out}
async function drawDelFiles(){const w=$('#delwhere').value,root=w==='drive'?driveDir:LOCALDIR;$('#dellist').innerHTML='<p class="hint">Reading files…</p>';
 if(!root||!await fs.exists(root).catch(()=>false)){$('#dellist').innerHTML='<p class="hint">Not available right now.</p>';delFiles=[];return}
 delFiles=(await walkFiles(root)).sort((a,b)=>a.r.split('/').slice(0,-1).join('/').localeCompare(b.r.split('/').slice(0,-1).join('/'))||b.t-a.t);let last=null,h='';
 delFiles.forEach((f,i)=>{const dir=f.r.includes('/')?f.r.slice(0,f.r.lastIndexOf('/')):'(main folder)';if(dir!==last){h+=`<p class="tdsl" style="margin:8px 0 2px"><b>${esc(dir.replace(/\//g,' › '))}</b></p>`;last=dir}
  h+=`<label class="pick"><input type="checkbox" data-i="${i}"><span>${esc(f.r.split('/').pop())} <span class="hint">· ${kb(f.size)}${f.t?' · '+esc(fmt(iso(new Date(f.t)))):''}</span></span></label>`});
 $('#dellist').innerHTML=h||'<p class="hint">No files to delete.</p>';delSum()}
function delSum(){const s=[...document.querySelectorAll('#dellist input:checked')].map(i=>delFiles[+i.dataset.i]);$('#delgo').textContent=s.length?`Move ${s.length} file${s.length===1?'':'s'} (${kb(s.reduce((a,f)=>a+f.size,0))}) to the Bin`:'Move selected files to the Bin';$('#delgo').disabled=!s.length}
function drRows(){const b=$('#drbefore').value||'0000',t=today(),c={
 shoots:['Jobs delivered and fully paid',shoots.filter(s=>(s.date||'')<b&&isDone(s)&&!jobDue(s))],
 quotes:['Quotations',quotes.filter(q=>(q.date||'')<b)],
 costs:['Business expenses',costs.filter(x=>(x.date||'')<b)],
 payables:['Bills to pay that are paid',payables.filter(x=>x.paid&&(x.due||'')<b)],
 staffPays:['Staff payments',staffPays.filter(x=>(x.date||'')<b)],
 receipts:['Receipts (amounts received)',receipts.filter(x=>(x.date||'')<b)],
 invoices:['Bills and credit notes',invoices.filter(x=>(x.date||'')<b)]};return c}
function drawDelRecs(){const c=drRows();$('#drlist').innerHTML=Object.entries(c).map(([k,[l,a]])=>`<label class="chk"><input type="checkbox" data-k="${k}"${a.length?'':' disabled'}> ${esc(l)} <span class="hint">· ${a.length}</span></label>`).join('')}
