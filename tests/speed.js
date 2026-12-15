// not a test: how long a redraw takes with many jobs.  ./tests/run.sh speed
const names=Array.from({length:40},(_,i)=>'Perf Client '+i);names.forEach(n=>T.profiles.push({id:T.uid(),name:n,bill:'reel',rate:'1000'}));
const ms=f=>{const t=[];for(let i=0;i<3;i++){const a=performance.now();f();t.push(performance.now()-a)}return Math.round(t.sort((a,b)=>a-b)[1])};
for(const n of [300,1500,3000]){
 while(T.shoots.length<n){const i=T.shoots.length;T.shoots.push(T.norm(job(names[i%40],`${2024+i%3}-${String(1+i%12).padStart(2,'0')}-${String(1+i%28).padStart(2,'0')}`,4)))}
 T.invoices.length=0;for(let i=0;i<n/3;i++){const s=T.shoots[i*3];T.invoices.push(bill('i'+i,'SC/'+i,s.client,4000,{date:s.date,jobIds:[s.id]}))}
 for(const v of ['dash','jobs','collect','remind']){T.showView(v);ok(`${n} jobs, ${v}: ${ms(()=>T.render())} ms`,true)}
 for(const f of (window.__parts||'raiseBadge raiseItems drawOwed invRemind clients dueItems drawDash').split(' '))if(T[f])ok(`   ${n} ${f}: ${ms(()=>T[f]())} ms`,true)}
