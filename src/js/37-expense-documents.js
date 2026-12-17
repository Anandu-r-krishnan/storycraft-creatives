/* ---------- expense documents ---------- */
const safeName=s=>(s||'file').replace(/[^\w.\- ]+/g,'').replace(/\s+/g,'-').slice(-60);
function docChips(row){
 const d=JSON.parse(row.dataset.docs||'[]');
 row.querySelector('.edocs .dl').innerHTML=d.map((x,i)=>`<span class="doc"><button type="button" class="dopen" data-i="${i}" title="Open">${esc(x.name)}</button><button type="button" class="drm" data-i="${i}" aria-label="Remove ${esc(x.name)}">×</button></span>`).join('');
}
async function attachDocs(row,files){
 if(!fs||!folder){toast('Connect to Google Drive first');return}
 const d=JSON.parse(row.dataset.docs||'[]');
 for(const f of files){
  if(f.size>20e6){toast(f.name+' is over 20 MB');continue}
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(f)});
  let file=`${$('#fdate').value||today()}-${uid().slice(0,5)}-${safeName(f.name)}`,data=b64,type=f.type;
  if(/^image\//.test(f.type)&&!B().fullPhotos){try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:'+f.type+';base64,'+b64});const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const j=c.toDataURL('image/jpeg',.8).split(',')[1];
   if(j.length<b64.length){try{await saveLocal('originals',file,b64)}catch(e){}data=j;type='image/jpeg';file=file.replace(/\.[^.]+$/,'')+'.jpg'}}catch(e){}}
  await saveFile('expenses',file,data);
  d.push({name:f.name,file,type,kb:Math.round(data.length*.75/1024),origKb:Math.round(f.size/1024)});
 }
 row.dataset.docs=JSON.stringify(d);docChips(row);toast(files.length===1?'Document attached':files.length+' documents attached');
}
['#exps','#xdocs'].forEach(id=>$(id).addEventListener('change',e=>{const i=e.target.closest('.efile');if(!i)return;const f=[...i.files];i.value='';if(f.length)attachDocs(i.closest('.er'),f).catch(err=>toast('Could not attach: '+err.message))}));
const docClick=e=>{
 const row=e.target.closest('.er');if(!row)return;const d=JSON.parse(row.dataset.docs||'[]');
 const o=e.target.closest('.dopen');if(o){const x=d[+o.dataset.i];if(x)desk.shell.openPath(at('expenses')+'/'+x.file).catch(()=>toast('File not found in the expenses folder'));return}
 const r=e.target.closest('.drm');if(r){d.splice(+r.dataset.i,1);row.dataset.docs=JSON.stringify(d);docChips(row)}
};
$('#exps').addEventListener('click',docClick);$('#xdocs').addEventListener('click',docClick);$('#pbdocs').addEventListener('click',docClick);
const isImg=x=>/\.(jpe?g|png)$/i.test(x.file)||/^image\/(jpeg|png)/.test(x.type||'');
const isPdf=x=>/\.pdf$/i.test(x.file)||x.type==='application/pdf';
/* documents added to the bill itself, not to an expense of a job */
const bxDocs=()=>JSON.parse($('#bxdocs').dataset.docs||'[]'),bxSet=l=>{$('#bxdocs').dataset.docs=JSON.stringify(l);docChips($('#bxdocs'))};
$('#bxdocs').addEventListener('change',e=>{const i=e.target.closest('.efile');if(!i)return;const f=[...i.files];i.value='';if(f.length)attachDocs($('#bxdocs'),f).then(()=>{$('#bdocs').checked=true;bcalc()}).catch(err=>toast('Could not attach: '+err.message))});
$('#bxdocs').addEventListener('click',e=>{docClick(e);if(e.target.closest('.drm'))bcalc()});

