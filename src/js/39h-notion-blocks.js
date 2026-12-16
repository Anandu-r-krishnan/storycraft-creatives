/* ---------- Story Notes: columns, synced text, video and audio, websites in a page, equations and diagrams ---------- */
NTB.push(['cols2','2 columns','Side by side','◫'],['cols3','3 columns','Side by side','▥'],['media','Video or audio','Plays in the page','▶'],['embed','Website in the page','Vimeo, Loom, Maps, Figma, Google Docs','🌐'],['sync','Synced text','Shows the text of another page','🔁'],['btn','Button','Adds text or pages with one click','🔘'],['math','Equation','Written in LaTeX','∑'],['dia','Diagram','Written in Mermaid','⎇']);
/* typed as plain text: no marks, Return makes a new line */
const NTRAW=new Set(['code','math','dia']);NTTEXT.add('math').add('dia');

/* ---------- columns: a “cols” block holds “col” blocks, and those hold the text, by how far each is indented ---------- */
/* the lowest place a block can be moved out to: inside its column */
function ntMin(l,k){for(let j=k-1,i=l[k].i;j>=0;j--)if(l[j].i<i){if(l[j].t==='col')return l[j].i+1;i=l[j].i}return 0}
/* puts right what a move or a deletion left behind: text beside a column goes into it, empty columns get a line, one column alone is plain text again */
function ntFixCols(l){for(let k=0;k<l.length;k++){if(l[k].t!=='cols'){if(l[k].t==='col'&&ntMin2(l,k)!=='cols'){const z=ntSpan(l,k),a=l[k].i;for(let j=k+1;j<z;j++)l[j].i--;l.splice(k,1);k--;if(!l.length)l.push(ntBlk('p','',{i:a}))}continue}
  const a=l[k].i;let z=ntSpan(l,k),n=0;for(let j=k+1;j<z;j++){if(l[j].t==='col'&&l[j].i===a+1){n++;continue}if(l[j].i<=a+1){const e=ntSpan(l,j),d=a+2-l[j].i;if(!n){l.splice(j,0,ntBlk('col','',{i:a+1}));n++;z++;for(let m=j+1;m<e+1;m++)l[m].i+=d;j=e}else{for(let m=j;m<e;m++)l[m].i+=d;j=e-1}}}
  for(let j=k+1;j<z;j++)if(l[j].t==='col'&&l[j].i===a+1&&ntSpan(l,j)===j+1){l.splice(j+1,0,ntBlk('p','',{i:a+2}));z++}
  if(n<2){const out=l.slice(k+1,z).filter(b=>!(b.t==='col'&&b.i===a+1)).map(b=>(b.i-=2,b));l.splice(k,z-k,...out);k--}}
 if(!l.length)l.push(ntBlk());return l}
const ntMin2=(l,k)=>{for(let j=k-1;j>=0;j--)if(l[j].i<l[k].i)return l[j].t;return ''};
/* the same text without columns, for Markdown and for copying */
function ntFlat(l){const out=[],up=[];for(const b of l){while(up.length&&b.i<=up[up.length-1])up.pop();if(b.t==='cols'||b.t==='col'){up.push(b.i);continue}out.push(up.length?{...b,i:Math.max(0,b.i-up.length)}:b)}return out}
function ntMakeCols(b,n){const p=ntCur(),i=ntIdx(b.id);if(b.i>4)return toast('Columns can not be made this deep inside other text');const empty=!ntTxt(b.x).trim(),l=[ntBlk('cols','',{i:b.i})];for(let k=0;k<n;k++)l.push(ntBlk('col','',{i:b.i+1}),ntBlk('p','',{i:b.i+2}));if(i===p.blocks.length-1)l.push(ntBlk('p','',{i:b.i}));if(empty)p.blocks.splice(i,1);ntPut(empty?i:ntSpan(p.blocks,i),l,l[2].id)}

/* the blocks as a page shows them. off: how far the column they stand in is indented already */
function ntHtmlOf(l,p,off=0){let hide=99,n={},o='';for(let k=0;k<l.length;k++){const b=l[k];if(b.i>hide)continue;hide=b.t==='toggle'&&b.shut?b.i:99;for(const x in n)if(+x>b.i||(+x===b.i&&b.t!=='ol'))delete n[x];if(b.t==='ol')n[b.i]=(n[b.i]||0)+1;
  if(b.t==='cols'){const z=ntSpan(l,k);let h='';for(let j=k+1;j<z;){const e=Math.min(z,ntSpan(l,j));h+=ntBlockHtml(l[j],0,p,ntHtmlOf(l.slice(j+1,e),p,l[j].i+1),l[j].i);j=e}o+=ntBlockHtml(b,0,p,`<div class="ntcs">${h}</div>`,off);k=z-1;continue}
  o+=ntBlockHtml(b,n[b.i],p,'',off)}return o}
/* a page to read only, inside another page. A synced text or a database in it shows as a link */
const ntStatic=p=>`<div class="ntst">${ntHtmlOf(ntFixCols(structuredClone(p.blocks)).map(b=>b.t==='sync'||b.t==='db'?{...b,t:'page'}:b.t==='toggle'?{...b,shut:false}:b),{...p,lock:true})}</div>`;
/* the block of the open page that something belongs to, also when it stands in a synced text */
const ntHost=e=>{let b=e.closest('.ntb');const s=e.closest('.ntst');return s?s.closest('.ntb'):b};

/* ---------- websites ---------- */
/* the address that may be shown inside a page, or nothing. Only these sites, over https.
   YouTube is not one of them: it refuses to play inside a Mac app (its error 153), so it opens in the browser */
function ntEmbed(u){let x;try{x=new URL(u)}catch(e){return ''}if(x.protocol!=='https:')return '';const h=x.hostname.replace(/^(www|m)\./,''),p=x.pathname;let m;
 if(h==='vimeo.com'&&(m=p.match(/^\/(\d+)/)))return 'https://player.vimeo.com/video/'+m[1];if(h==='loom.com'&&(m=p.match(/^\/(?:share|embed)\/(\w+)/)))return 'https://www.loom.com/embed/'+m[1];
 if(h==='figma.com'&&/^\/(file|design|proto|board)\//.test(p))return 'https://www.figma.com/embed?embed_host=storycraft&url='+encodeURIComponent(u);if(h==='docs.google.com'&&(m=p.match(/^\/(document|spreadsheets|presentation)\/d\/([\w-]+)/)))return `https://docs.google.com/${m[1]}/d/${m[2]}/${m[1]==='presentation'?'embed':'preview'}`;if(h==='drive.google.com'&&(m=p.match(/^\/file\/d\/([\w-]+)/)))return `https://drive.google.com/file/d/${m[1]}/preview`;
 if(/^(maps\.)?google\.(com|co\.in)$/.test(h)&&(h.startsWith('maps.')||p.startsWith('/maps'))){const q=x.searchParams.get('q')||decodeURIComponent((p.match(/\/(?:place|search)\/([^/]+)/)||[])[1]||'').replace(/\+/g,' ')||(p.match(/@(-?[\d.]+,-?[\d.]+)/)||[])[1];return q?'https://www.google.com/maps?output=embed&q='+encodeURIComponent(q):''}
 return ''}
/* An older Mac app would let a website in a page use the app's own file access. Only shell 4 and newer refuse that, so only they show websites */
async function ntFrameOk(){if(!desk)return false;if(desk.platform!=='mac')return true;try{return (+(await desk.app.version()).shell||0)>=4}catch(e){return false}}
async function ntShowWeb(el,b){const u=ntEmbed(b.url);if(!u)return window.open(b.url);if(!await ntFrameOk())return toast('Websites inside a page need the newer Mac app. Install it once from its DMG.',['Open in browser',()=>window.open(b.url)]);const f=document.createElement('iframe');f.src=u;f.title=b.name||b.url;f.allow='fullscreen; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-forms allow-presentation');const box=el.querySelector('.ntweb');box.innerHTML='';box.append(f)}

/* ---------- video and audio from this Mac: loaded when Play is chosen ---------- */
const NTMIME={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac'},ntExt=n=>(String(n||'').split('.').pop()||'').toLowerCase();
const ntBlob=new Map();
async function ntPlay(el,src){try{let u=ntBlob.get(src);if(!u){u=URL.createObjectURL(new Blob([b64d(await fs.readFile(await ntFilePath(src),'base64'))],{type:NTMIME[ntExt(src)]||''}));ntBlob.set(src,u);if(ntBlob.size>4){const[k,v]=ntBlob.entries().next().value;ntBlob.delete(k);URL.revokeObjectURL(v)}}
  const v=document.createElement((NTMIME[ntExt(src)]||'').startsWith('audio')?'audio':'video');v.controls=true;v.src=u;v.onerror=()=>toast('This file can not be played here. Open it instead.');const box=el.querySelector('.ntweb');box.innerHTML='';box.append(v);v.play?.()?.catch?.(()=>{})}catch(e){toast(e.message)}}

/* ---------- equations and diagrams ---------- */
const NTLIB={math:['katex','https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js','sha512-LQNxIMR5rXv7o+b1l8+N1EZMfhG7iFZ9HhnbJkTp4zjNr5Wvst75AqUeFDxeRUa7l5vEDyUiAip//r+EFLLCyA=='],dia:['mermaid','https://cdnjs.cloudflare.com/ajax/libs/mermaid/10.9.1/mermaid.min.js','sha512-6a80OTZVmEJhqYJUmYd5z8yHUCDlYnj6q9XwB/gKOEyNQV/Q8u+XeSG59a2ZKFEHGTYzgfOQKYEBtrZV7vBr+Q==']},ntLibs={};
/* loaded once, when first needed, and only when the file is exactly the known one */
const ntLib=k=>ntLibs[k]=ntLibs[k]||new Promise((ok,no)=>{const[n,src,h]=NTLIB[k],s=document.createElement('script');s.src=src;s.integrity=h;s.crossOrigin='anonymous';s.onload=()=>window[n]?ok(window[n]):no(new Error('not ready'));s.onerror=()=>{delete ntLibs[k];s.remove();no(new Error('This needs the internet the first time'))};document.head.append(s)});
const ntMade=new Map();let ntDiaN=0,ntDiaQ=Promise.resolve();
async function ntOut1(t,src){const key=t+matchMedia('(prefers-color-scheme:dark)').matches+src;if(ntMade.has(key))return ntMade.get(key);const L=await ntLib(t);let h;
 if(t==='math')h=L.renderToString(src,{output:'mathml',displayMode:true,throwOnError:true,trust:false,maxExpand:500});
 else{h=await(ntDiaQ=ntDiaQ.catch(()=>{}).then(async()=>{L.initialize({startOnLoad:false,securityLevel:'strict',theme:getComputedStyle(document.documentElement).colorScheme.includes('light')&&!matchMedia('(prefers-color-scheme:dark)').matches?'default':'dark'});await L.parse(src);return (await L.render('ntdia'+(++ntDiaN),src)).svg}))}
 if(ntMade.size>80)ntMade.clear();ntMade.set(key,h);return h}
function ntOuts(root){for(const e of root.querySelectorAll('.ntout')){const src=ntTxt(e.closest('.ntb').querySelector('.ntx')?.innerHTML||'').trim(),n=e.dataset.n=String(+(e.dataset.n||0)+1);if(!src){e.innerHTML='';continue}ntOut1(e.dataset.out,src).then(h=>{if(e.dataset.n===n)e.innerHTML=h},x=>{if(e.dataset.n===n)e.innerHTML=`<span class="hint">${esc(String(x.message||x).split('\n')[0].slice(0,160))}</span>`})}}
let ntOutT=0;const ntOutSoon=()=>{clearTimeout(ntOutT);ntOutT=setTimeout(()=>{const b=ntBox();if(b)ntOuts(b)},500)};

/* what these blocks look like */
function ntMoreHtml(b,p,x,inner){const url=ph=>`<input class="nturl" type="url" placeholder="${ph}" aria-label="Web address">`;switch(b.t){
 case 'cols':case 'col':return inner;
 case 'math':case 'dia':return `<div class="ntc">${p.lock?`<div hidden>${x}</div>`:`<span class="nth"><span class="hint">${b.t==='math'?'Equation, in LaTeX':'Diagram, in Mermaid'}</span></span>${x}`}<div class="ntout" data-out="${b.t}"></div></div>`;
 case 'media':return `<div class="ntmed"><div class="ntweb"><button type="button" class="ntu" data-nb="play" data-src="${esc(b.src||'')}"><b>▶ ${esc(b.name||'Video or audio')}</b><span class="hint">${b.size?(b.size/1e6).toFixed(2)+' MB · ':''}Click to play</span></button></div><button type="button" class="sm ghost" data-nb="file" data-src="${esc(b.src||'')}">Open the file</button></div>`;
 case 'embed':if(!b.url)return url('Paste the address of a video, map, design or document, and press Return');return `<div class="ntmed"><div class="ntweb"><button type="button" class="ntu" data-nb="web" data-url="${esc(b.url)}"><b>🌐 ${esc(b.name||b.url.replace(/^https?:\/\/(www\.)?/,'').slice(0,80))}</b><span class="hint">${ntEmbed(b.url)?'Click to show it here. The website then sees your visit.':/^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be)\//i.test(b.url)?'YouTube plays only in the browser. Click to open it.':'This site can not be shown here. Click to open it in the browser.'}</span></button></div>${ntEmbed(b.url)?`<button type="button" class="sm ghost" data-nb="weblink" data-url="${esc(b.url)}">Open in the browser</button>`:''}</div>`;
 case 'sync':{const q=ntGet(b.ref);return `<div class="ntsy"><button type="button" class="ntn1" data-go="${esc(b.ref||'')}">🔁 ${esc(ntName(q))}${p.lock?'':' <span class="hint">· click to change it</span>'}</button>${q&&q.id!==p.id?q.db?'<p class="hint">This is a database. Use “View of a database” for it.</p>':ntStatic(q):'<p class="hint">This page is not here any more.</p>'}</div>`}
 case 'btn':return `<span class="acts"><button type="button" class="sm" data-nb="run">${esc(b.name||'Button')}</button>${p.lock?'':'<button type="button" class="sm ghost" data-nb="cfg" aria-label="Change the button">⚙</button>'}</span>`}}
/* chooses a page to show as synced text */
const ntMakeSync=(b,put)=>ntPickPage(ntEl(b.id).getBoundingClientRect(),q=>put(ntBlk('sync','',{ref:q.id,i:b.i})));
/* the chosen blocks become a page of their own, shown here and wherever else it is added */
function ntToSync(ids,first){const p=ntCur(),m=ntWith(ids),a=Math.min(...m.map(x=>x.i));ntStep(true);const n=ntNew({parent:p.id,icon:'🔁',title:ntTxt(first.x).trim().slice(0,60)||'Synced text',blocks:structuredClone(m).map(x=>({...x,i:x.i-a}))});const i=p.blocks.indexOf(m[0]);p.blocks=p.blocks.filter(x=>!m.includes(x));p.blocks.splice(i,0,ntBlk('sync','',{ref:n.id,i:a}));ntTouch(p);ntBlocks();ntTree();toast('Synced. In another page, type /synced and choose “'+ntName(n)+'”.')}
