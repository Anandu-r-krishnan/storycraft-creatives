/* ---------- app lock (PIN stored only on this Mac, as a hash) ---------- */
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('storycraft:'+t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const pinHash=()=>{try{return localStorage.getItem('pp.pin')||''}catch(e){return ''}};
let lastAct=Date.now();
function lockNow(){if(!pinHash())return;$('#lock').hidden=false;$('#lerr').textContent='';$('#lin').value='';$('#lmark').src=$('#brandmark').src;setTimeout(()=>$('#lin').focus(),50)}
function lockUi(){const on=!!pinHash();$('#lnow').classList.toggle('hide',!on);$('#lrm').disabled=!on;$('#lset').textContent=on?'Change PIN':'Set PIN'}
$('#lfrm').addEventListener('submit',async e=>{e.preventDefault();if(await sha($('#lin').value)===pinHash()){$('#lock').hidden=true;lastAct=Date.now()}else{$('#lerr').textContent='That PIN isn’t right.';$('#lin').value=''}});
$('#lforgot').addEventListener('click',async()=>{const u=prompt('To remove the PIN on this Mac, type this Mac’s user name (as shown in Finder’s sidebar under your home folder):');let me2='';try{me2=await desk.os.username()}catch(e){}if(u&&me2&&u.trim().toLowerCase()===me2.toLowerCase()){try{localStorage.removeItem('pp.pin')}catch(e){}$('#lock').hidden=true;lockUi();toast('PIN removed. Set a new one in Settings.')}else if(u)$('#lerr').textContent='That didn’t match.'});
$('#lset').addEventListener('click',async()=>{const v=$('#lpin').value.trim();if(!/^[0-9]{4,8}$/.test(v)){toast('Use 4 to 8 digits');return}try{localStorage.setItem('pp.pin',await sha(v))}catch(e){toast('Could not save the PIN');return}$('#lpin').value='';lockUi();toast('PIN set for this Mac')});
$('#lrm').addEventListener('click',()=>{try{localStorage.removeItem('pp.pin')}catch(e){}lockUi();toast('PIN removed')});
$('#lnow').addEventListener('click',lockNow);
['pointerdown','keydown','scroll'].forEach(ev=>window.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true}));
setInterval(()=>{if(pinHash()&&$('#lock').hidden&&Date.now()-lastAct>(num(B().lockMins)||10)*60000)lockNow()},15000);
lockUi();if(pinHash())lockNow();

