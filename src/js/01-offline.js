/* ---------- local copy on this Mac + offline queue ---------- */
const LOCALDIR='~/Library/Application Support/StoryCraft Creatives';
let mode='drive',driveDir=null,pending=[],syncing=false,macOnly=false;
const STORE='sc.store';
const LMAP={'':'Data',backups:'Backups',invoices:'Documents/Bills',receipts:'Documents/Receipts',quotations:'Documents/Quotations',gst:'Documents/GST returns',leads:'Documents/Leads',sheets:'Documents/Spreadsheets',accounts:'Documents/Accounts for CA',statements:'Documents/Statements',reports:'Documents/Client reports','staff-payments':'Documents/Staff payments','expense-vouchers':'Documents/Expense vouchers',expenses:'Attachments/Expense documents',originals:'Attachments/Full-size photos','old-backups':'Backups/Moved from Google Drive','notion':'Notes','notion-files':'Attachments/Notes files',settings:'Settings',preview:'Previews'};
const lp=x=>LOCALDIR+'/'+(LMAP[x||'']??x);
const at=x=>folder===LOCALDIR?lp(x):folder+(x?'/'+x:'');
/* move files from the old flat layout into Data, Documents, Attachments, Backups */
async function migrateLocal(){
 try{if(!await fs.exists(LOCALDIR+'/shoots.json'))return;
  const mvF=async(from,to)=>{if(!await fs.exists(from)||await fs.exists(to))return;await fs.mkdir(dirOf(to),{recursive:true});await fs.rename(from,to)};
  const mv=async(from,to)=>{if(!await fs.exists(from))return;await fs.mkdir(dirOf(to),{recursive:true});
   if(!await fs.exists(to)){try{await fs.rename(from,to);if(!await fs.exists(from))return}catch(e){}}
   await fs.mkdir(to,{recursive:true});for(const e of await fs.readdir(from))if(e.isFile)await mvF(from+'/'+e.name,to+'/'+e.name).catch(()=>{})};
  for(const k of Object.keys(LMAP))if(k&&k!=='backups'&&k!=='settings'&&k!=='preview')await mv(LOCALDIR+'/'+k,lp(k)).catch(()=>{});
  await mv(LOCALDIR+'/Preview',lp('preview')).catch(()=>{});
  for(const f of ['pending.json','logo.png','shoots.csv','shoots.json'])await mvF(LOCALDIR+'/'+f,lp('')+'/'+f).catch(()=>{});
 }catch(e){}
}
/* rolling backups on this Mac that never grow: one per day of the month, one per month */
async function localBackup(body){try{const d=lp('backups');await fs.mkdir(d+'/Daily',{recursive:true});await fs.mkdir(d+'/Monthly',{recursive:true});
 await fs.writeFile(d+'/Daily/shoots-day-'+today().slice(8,10)+'.json',body,'utf8');await fs.writeFile(d+'/Monthly/shoots-'+today().slice(0,7)+'.json',body,'utf8')}catch(e){}}
async function saveSettingsBackup(){try{const d=lp('settings');await fs.mkdir(d,{recursive:true});
 await fs.writeFile(d+'/settings.json',JSON.stringify({saved:new Date().toISOString(),by:me,biz,staff,salaries,business},null,1),'utf8');
 await fs.writeFile(d+'/this-mac.json',JSON.stringify({saved:new Date().toISOString(),user:me,googleDriveFolder:driveDir,pinLock:!!pinHash(),lockAfterMinutes:B().lockMins},null,1),'utf8')}catch(e){}}
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('ETIMEDOUT: Google Drive did not answer')),ms))]);
const dirOf=p=>p.replace(/\/[^/]+$/,'');
async function readPending(){try{const t=await fs.readFile(lp('')+'/pending.json','utf8');const a=JSON.parse(t);return Array.isArray(a)?a:[]}catch(e){return []}}
async function savePending(){try{await fs.mkdir(lp(''),{recursive:true});await fs.writeFile(lp('')+'/pending.json',JSON.stringify(pending),'utf8')}catch(e){}}
async function mirror(body){
 try{await fs.mkdir(lp(''),{recursive:true});await fs.writeFile(lp('')+'/shoots.json',body,'utf8');localBackup(body);
  if(mode==='drive'&&driveDir&&!await fs.exists(lp('')+'/logo.png')&&await fs.exists(driveDir+'/logo.png'))await fs.copyFile(driveDir+'/logo.png',lp('')+'/logo.png')}catch(e){}
}
/* can we read and write the Google Drive folder right now? */
async function driveOk(){
 if(!driveDir)return false;
 try{return await withTimeout((async()=>{
  if(!await fs.exists(dirOf(driveDir)))return false;
  if(await fs.exists(driveDir+'/shoots.json'))await fs.readFile(driveDir+'/shoots.json','utf8');
  return true})(),8000)}catch(e){return false}
}
function showMode(){
 const s=$('#status');s.classList.toggle('off',mode==='local');
 if(macOnly){s.classList.remove('off');status('Saved on this Mac only · no online backup');return}
 if(mode==='local')status(`Offline · saved on this Mac${pending.length?` · ${pending.length} change${pending.length===1?'':'s'} waiting to sync`:''}`);
}
async function goOffline(why){
 if(mode==='local'||macOnly)return;
 mode='local';folder=LOCALDIR;
 try{lastM=(await fs.stat(file())).mtimeMs}catch(e){lastM=0}
 toast('Google Drive is not reachable. Working offline: changes are saved on this Mac and will sync later.');
 showMode();
}
/* copy PDFs and documents made while offline into the Drive folder */
async function copyOffline(){
 for(const sub of ['invoices','receipts','expenses','quotations','gst']){
  try{
   if(!await fs.exists(lp(sub)))continue;
   for(const e of await fs.readdir(lp(sub))){
    if(!e.isFile)continue;const to=driveDir+'/'+sub+'/'+e.name;
    if(await fs.exists(to))continue;
    await fs.mkdir(driveDir+'/'+sub,{recursive:true});await fs.copyFile(lp(sub)+'/'+e.name,to);
   }
  }catch(e){}
 }
}
async function syncNow(){
 if(macOnly||syncing||(mode==='drive'&&!pending.length))return;
 if(!await driveOk())return;
 syncing=true;
 try{
  mode='drive';folder=driveDir;$('#status').classList.remove('off');
  await withTimeout(load(true),15000);
  const n=pending.length;
  while(pending.length){
   const ok=await apply(pending[0],true);
   if(!ok)throw new Error('save failed');
   pending.shift();await savePending();
  }
  await copyOffline();mirrorFiles();
  if(n)toast(`Back online: ${n} change${n===1?'':'s'} synced to Google Drive`);
  status('Saved in Google Drive · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
  render();
 }catch(e){mode='drive';await goOffline()}
 finally{syncing=false}
}
let lastMirror=0;
async function mirrorFiles(){
 if(mode!=='drive'||!driveDir||mirrorFiles.on)return;mirrorFiles.on=true;lastMirror=Date.now();let n=0;
 try{
  const cp=async(from,to)=>{try{const a=await fs.stat(from);let b=null;try{b=await fs.stat(to)}catch(e){}if(!b||a.mtimeMs>b.mtimeMs+1000){await fs.copyFile(from,to);n++}}catch(e){}};
  await fs.mkdir(lp(''),{recursive:true});
  for(const f of ['logo.png','shoots.csv'])if(await fs.exists(driveDir+'/'+f))await cp(driveDir+'/'+f,lp('')+'/'+f);
  for(const sub of ['invoices','receipts','expenses','quotations','gst']){
   if(mode!=='drive')break;
   if(!await fs.exists(driveDir+'/'+sub))continue;
   await fs.mkdir(lp(sub),{recursive:true});
   for(const e of await fs.readdir(driveDir+'/'+sub))if(e.isFile)await cp(driveDir+'/'+sub+'/'+e.name,lp(sub)+'/'+e.name);
  }
 }catch(e){}
 finally{mirrorFiles.on=false}
 return n;
}
/* write a PDF or document; if Google Drive fails, switch to offline and save on this Mac */
async function saveFile(sub,name,b64){
 const w=async()=>{const dir=at(sub);await withTimeout(fs.mkdir(dir,{recursive:true}),10000);const p=dir+'/'+name;await withTimeout(fs.writeFile(p,b64,'base64'),20000);return p};
 try{return await w()}catch(e){if(mode!=='drive')throw e;await goOffline();return await w()}
}
const trySync=()=>{if(!ready||busy||syncing||macOnly)return;if(mode==='local'||pending.length){queue=queue.then(syncNow).catch(()=>{})}};

