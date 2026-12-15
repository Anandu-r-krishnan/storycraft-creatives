/* ---------- reel revisions ---------- */
function revHtml(x,s){if(s?!revOnFor(s.client):!B().revOn)return '';const rv=x.revs||[],pend=rv.filter(r=>!r.done).length;if(!rv.length&&!x.delivered)return '';return `<span class="revs">${rv.length?`<button type="button" class="rb" data-a="revs" data-r="${esc(x.id)}">Rev ${rv.length}${pend?' · pending':''}</button>`:''}${x.delivered&&!pend?`<button type="button" class="sm ghost" data-a="revs" data-r="${esc(x.id)}">+ Revision</button>`:''}</span>`}
let rvJob=null,rvReel=null;
function openRevs(s,rid){rvJob=s.id;rvReel=rid;const x=(s.reels||[]).find(r=>r.id===rid);if(!x)return;
 $('#rvby').innerHTML=[...new Set(['Me',...staff,editOf(s)||'Me'])].map(n=>`<option>${esc(n)}</option>`).join('');$('#rvby').value=editOf(s)||'Me';
 $('#rvt').textContent=`Revisions · ${s.client} · ${x.name}`;$('#rvreq').value=today();$('#rvnote').value='';$('#rvdone').value='';drawRevs();$('#rvdlg').showModal()}
function drawRevs(){const s=shoots.find(x=>x.id===rvJob),x=s?.reels?.find(r=>r.id===rvReel);if(!x)return;const free=num(B().revFree);
 $('#rvlist').innerHTML=(x.revs||[]).map((r,i)=>`<li><span><b>Rev ${i+1}</b>${i>=free?' <span class="pay part">chargeable</span>':''} · requested ${esc(fmt(r.req))}${r.by?' · '+esc(r.by):''}${r.note?`<br><span class="hint">${esc(r.note)}</span>`:''}</span><span>${r.done?`<span class="done">Delivered ${esc(fmt(r.done))}</span>`:`<button type="button" data-rd="${i}">Delivered today</button>`} <button type="button" class="ghost sm" data-rx="${i}">Remove</button></span></li>`).join('')||'<li><span class="hint">No revisions yet.</span></li>'}
async function saveRevs(fn){const s=shoots.find(x=>x.id===rvJob);if(!s)return;const m=JSON.parse(JSON.stringify(s)),x=m.reels.find(r=>r.id===rvReel);x.revs=x.revs||[];fn(x.revs);if(await commit({id:s.id,base:s,mine:m}))drawRevs()}
$('#rvfrm').addEventListener('submit',async e=>{e.preventDefault();await saveRevs(l=>l.push({req:$('#rvreq').value||today(),note:$('#rvnote').value.trim(),by:$('#rvby').value,done:$('#rvdone').value}));$('#rvnote').value='';$('#rvdone').value='';toast('Revision added')});
$('#rvlist').addEventListener('click',e=>{const d=e.target.closest('[data-rd]'),x=e.target.closest('[data-rx]');if(d)saveRevs(l=>{l[+d.dataset.rd].done=today()});if(x)saveRevs(l=>l.splice(+x.dataset.rx,1))});

