/* ---------- setup states ---------- */
function setup(html){const e=$('#setup');e.hidden=!html;e.innerHTML=html||''}
function askFolder(msg){
 setup(`<h2>${msg?'Google Drive not found':'Choose the data folder'}</h2><p>${msg?'Install <a href="https://www.google.com/drive/download/">Google Drive for desktop</a>, sign in, wait until “Google Drive” shows in Finder’s sidebar, then check again. Or type another folder to save in.':'Type the folder that holds shoots.json, for example a folder shared with you in Google Drive.'}</p><label>Folder path<input id="fold" placeholder="~/Library/CloudStorage/GoogleDrive-…/My Drive/StoryCraft Creatives"></label><div class="acts"><button class="primary" id="use">Use this folder</button><button id="again">${msg?'Check again':'Use Google Drive default'}</button><button id="maconly">Keep data on this Mac only</button></div><p class="hint">“On this Mac only” works without Google Drive or the internet, but there’s no online backup. You can move your data to Google Drive later in Settings.</p>`);
 $('#maconly').addEventListener('click',()=>{try{localStorage.setItem(STORE,'mac')}catch(e){}connect(true)});
 $('#again').addEventListener('click',()=>{try{localStorage.removeItem(LS)}catch(e){}connect(true)});
 $('#use').addEventListener('click',()=>{const v=$('#fold').value.trim().replace(/\/+$/,'');if(!v)return;try{localStorage.setItem(LS,v)}catch(e){}connect(true)});
}
async function connect(fromClick){
 ready=false;
 if(!desk?.fs){
  let st='unavailable';try{st=await desk?.install?.state()}catch(e){}
  setup(`<h2>Open the Mac app</h2><p>Your jobs are saved in Google Drive, which this tracker reaches only from its Mac app.</p>${st==='available'?'<div class="acts"><button class="primary" id="inst">Install as Mac app</button></div>':st==='installed'&&desk.install.open?'<div class="acts"><button class="primary" id="opn">Open Mac app</button></div>':'<p>Install it from the Claude desktop app: open this page there and use Install as app.</p>'}`);
  $('#inst')?.addEventListener('click',()=>desk.install.request().then(()=>connect()));
  $('#opn')?.addEventListener('click',()=>desk.install.open());
  status('Not connected');render();return;
 }
 fs=desk.fs;
 let p='prompt';try{p=await desk.permissions.state('full-access')}catch(e){}
 if(p!=='granted'&&!fromClick){
  setup(`<h2>Connect to Google Drive</h2><p>The app needs permission to read and write its data file in your Google Drive folder.</p><div class="acts"><button class="primary" id="allow">Allow file access</button></div>`);
  $('#allow').addEventListener('click',async()=>{try{await desk.permissions.request(['full-access'])}catch(e){}connect(true)});
  status('Waiting for permission');render();return;
 }
 try{
  let st='';try{st=localStorage.getItem(STORE)||''}catch(e){}
  if(st==='mac'){macOnly=true;driveDir=null;folder=LOCALDIR;mode='local';
   try{me=localStorage.getItem('pp.me')||''}catch(e){}if(!me){try{me=await desk.os.username()}catch(e){me='This Mac'}}
   await migrateLocal();await fs.mkdir(lp(''),{recursive:true});await load(false);ready=true;setup('');showMode();render();setTimeout(remindNow,1500);return}
  macOnly=false;
  let saved=null;try{saved=localStorage.getItem(LS)}catch(e){}
  driveDir=saved||await findDrive();folder=driveDir;
  try{me=localStorage.getItem('pp.me')||''}catch(e){}
  if(!me){try{me=await desk.os.username()}catch(e){me='This Mac'}}
  await migrateLocal();pending=await readPending();
  let ok=false;
  if(driveDir){try{ok=await withTimeout((async()=>{if(!await fs.exists(dirOf(driveDir)))return false;await fs.mkdir(driveDir,{recursive:true});await load(false);return true})(),15000)}catch(e){ok=false}}
  if(!ok){
   if(await fs.exists(lp('')+'/shoots.json')){mode='local';folder=LOCALDIR;await load(false);ready=true;setup('');setTimeout(remindNow,1500);showMode();toast('Google Drive is not reachable. Working offline from the copy on this Mac.');render();return}
   if(!driveDir){askFolder(true);status('Google Drive not found');render();return}
   throw new Error('The Google Drive folder is not reachable, and there is no offline copy on this Mac yet. Connect to the internet and open Google Drive once.');
  }
  mode='drive';ready=true;setup('');setTimeout(remindNow,1500);
  status('Saved in Google Drive · '+folder.replace(/^.*CloudStorage\/[^/]+\//,'')+'/shoots.json');
  render();
  try{if(await fs.exists(file()))await mirror(await fs.readFile(file(),'utf8'))}catch(e){}
  if(pending.length)trySync();
  mirrorFiles();
 }catch(e){
  setup(`<h2>Can’t reach the data file</h2><p>${esc(e.message)}</p><div class="acts"><button class="primary" id="again">Try again</button><button id="maconly">Keep data on this Mac only</button></div>`);
  $('#maconly').addEventListener('click',()=>{try{localStorage.setItem(STORE,'mac')}catch(e){}connect(true)});
  $('#again').addEventListener('click',()=>connect(true));status('Error');
 }
}
async function refresh(){
 if(!ready||busy||macOnly)return;
 if(mode==='local'||pending.length){trySync();return}
 if(Date.now()-lastMirror>300000)mirrorFiles();
 try{if(await fs.exists(file())&&(await fs.stat(file())).mtimeMs>lastM+1){await load(true);render()}}catch(e){}
}

