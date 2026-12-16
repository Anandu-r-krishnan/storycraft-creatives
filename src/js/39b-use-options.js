/* ---------- puts the choices of Settings in place: menu, Dashboard, Jobs page ---------- */
$('#s_startPage').innerHTML=Object.entries(PAGES).filter(([k])=>k!=='client'&&k!=='set').map(([k,p])=>`<option value="${k}">${esc(p[0])}</option>`).join('');
/* Runs at each redraw, but does something only for what was changed, here or on the other Mac. What you opened, closed or sorted yourself since then stays */
let optWas=null;
function useOpts(){const b=B(),w=optWas;if(w===b)return;optWas=b;const ch=(...k)=>!w||k.some(x=>w[x]!==b[x]);
 if(ch('menuPages')){const on=new Set(ordOn('menuPages'));
  for(const e of document.querySelectorAll('.nav>button')){const g=GRP.find(x=>x.k===e.dataset.grp),k=e.id==='srb'?'search':e.dataset.view||e.dataset.pg;e.classList.toggle('hide',g?!g.tabs.some(t=>on.has(t[0])):k!=='set'&&!on.has(k))}
  drawTabs(view)}
 if(ch('dashParts'))for(const x of ordRead('dashParts',b.dashParts)){const e=$(`#vdash>[data-dp="${x.k}"]`);$('#vdash').append(e);e.classList.toggle('hide',!x.on)}
 if(ch('dueOpen'))dueFold=!!b.dueOpen;
 if(ch('jobSort'))$('#sort').value=b.jobSort;
 if(ch('jobOpen'))openJobs.clear();
 if(ch('planOpen'))planFold.all=!!b.planOpen}
/* the first page, once the data is there. If you went to another page in the meantime, you stay there */
let started=false;
function startAt(again){if(started&&!again||!ready)return;started=true;const k=B().startPage;if(k==='dash'||!PAGES[k]||view!=='dash'||trail.length)return;
 $(k==='search'?'#srb':`.nav [data-view="${k}"],.nav [data-pg="${k}"]`)?.click();trail=[];drawBack()}
