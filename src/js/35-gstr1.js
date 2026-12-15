/* ---------- GSTR-1 export (CSV files for the GST portal's offline tool or your accountant) ---------- */
const GST_STATES={'01':'Jammu and Kashmir','02':'Himachal Pradesh','03':'Punjab','04':'Chandigarh','05':'Uttarakhand','06':'Haryana','07':'Delhi','08':'Rajasthan','09':'Uttar Pradesh','10':'Bihar','11':'Sikkim','12':'Arunachal Pradesh','13':'Nagaland','14':'Manipur','15':'Mizoram','16':'Tripura','17':'Meghalaya','18':'Assam','19':'West Bengal','20':'Jharkhand','21':'Odisha','22':'Chhattisgarh','23':'Madhya Pradesh','24':'Gujarat','26':'Dadra and Nagar Haveli and Daman and Diu','27':'Maharashtra','29':'Karnataka','30':'Goa','31':'Lakshadweep','32':'Kerala','33':'Tamil Nadu','34':'Puducherry','35':'Andaman and Nicobar Islands','36':'Telangana','37':'Andhra Pradesh','38':'Ladakh','97':'Other Territory'};
function posOf(o,own){const c=stCode(o?.gstin,o?.state)||stCode(own.gstin,own.state);return c?c+'-'+(GST_STATES[c]||''):''}
$('#stlist').innerHTML=Object.values(GST_STATES).filter(n=>n!=='Other Territory').map(n=>`<option value="${esc(n)}"></option>`).join('');
const gdate=d=>{const x=pd(d);return x?pad(x.getDate())+'-'+x.toLocaleString('en-US',{month:'short'})+'-'+String(x.getFullYear()).slice(2):''};
async function gstr1(){
 const a=await askScope({title:'GSTR-1 export',text:'Makes CSV files in the gst folder in Google Drive: B2B, B2C large, B2C small, credit notes, SAC summary and documents issued. Check them with your accountant before filing.',opts:[['from','Tax period (month)']],kind:'month',def:lastMonths(today().slice(0,7),2)[0],label:'Month'});
 if(!a?.from)return;const m=a.from,b=B(),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',csvOf=rows=>rows.map(r=>r.map(q).join(',')).join('\n');
 const inv=invoices.filter(i=>i.tax&&mOf(i.date)===m&&i.kind!=='cn'),cns=invoices.filter(i=>i.kind==='cn'&&i.tax&&mOf(i.date)===m),ok=inv.filter(i=>!i.cancelled);
 const reg=i=>/^[0-9]{2}[A-Z0-9]{13}$/.test((i.to?.gstin||'').trim());
 const b2b=[['GSTIN/UIN of Recipient','Receiver Name','Invoice Number','Invoice date','Invoice Value','Place Of Supply','Reverse Charge','Applicable % of Tax Rate','Invoice Type','E-Commerce GSTIN','Rate','Taxable Value','Cess Amount'],...ok.filter(reg).map(i=>[i.to.gstin,i.to.billName||i.to.name||i.client,i.no,gdate(i.date),r2(i.total),posOf(i.to,b),'N','','Regular B2B','',i.g,r2(i.sub),0])];
 /* B2C large: to another state, no GSTIN, above the limit (Rs 1 lakh since August 2024, Notification 12/2024). Listed bill by bill; the rest go in B2C small as totals */
 const big=i=>!reg(i)&&!i.intra&&num(i.total)>(i.date>='2024-08-01'?100000:250000),unreg=cns.filter(c=>!reg(c)),bigCn=c=>{const o=invoices.find(i=>i.id===c.refId);return !!o&&big(o)};
 const b2cl=[['Invoice Number','Invoice date','Invoice Value','Place Of Supply','Applicable % of Tax Rate','Rate','Taxable Value','Cess Amount','E-Commerce GSTIN'],...ok.filter(big).map(i=>[i.no,gdate(i.date),r2(num(i.total)),posOf(i.to,b),'',i.g,r2(num(i.sub)),0,''])];
 const cdnur=[['UR Type','Note Number','Note Date','Note Type','Place Of Supply','Note Value','Applicable % of Tax Rate','Rate','Taxable Value','Cess Amount'],...unreg.filter(bigCn).map(c=>['B2CL',c.no,gdate(c.date),'C',posOf(c.to,b),r2(num(c.total)),'',c.g,r2(num(c.sub)),0])];
 const bc={},toB=(l,sg)=>{for(const i of l){const k=posOf(i.to,b)+'|'+i.g;bc[k]=r2((bc[k]||0)+sg*num(i.sub))}};toB(ok.filter(x=>!reg(x)&&!big(x)),1);toB(unreg.filter(c=>!bigCn(c)),-1);
 const b2cs=[['Type','Place Of Supply','Applicable % of Tax Rate','Rate','Taxable Value','Cess Amount','E-Commerce GSTIN'],...Object.entries(bc).map(([k,v])=>{const[pos,g]=k.split('|');return ['OE',pos,'',g,v,0,'']})];
 const cdnr=[['GSTIN/UIN of Recipient','Receiver Name','Note Number','Note Date','Note Type','Place Of Supply','Reverse Charge','Note Supply Type','Note Value','Applicable % of Tax Rate','Rate','Taxable Value','Cess Amount'],...cns.filter(reg).map(c=>[c.to.gstin,c.to.billName||c.to.name||c.client,c.no,gdate(c.date),'C',posOf(c.to,b),'N','Regular B2B',r2(c.total),'',c.g,r2(c.sub),0])];
 const sum=(l,k)=>r2(l.reduce((a,i)=>a+num(i[k]),0)),net=(k)=>r2(sum(ok,k)-sum(cns,k));
 const HS=['HSN','Description','UQC','Total Quantity','Total Value','Taxable Value','Integrated Tax Amount','Central Tax Amount','State/UT Tax Amount','Cess Amount','Rate'];
 /* one line per tax rate; the portal asks for registered and unregistered clients separately */
 const hs=f=>{const o=ok.filter(f),c=cns.filter(f);return [HS,...[...new Set([...o,...c].map(i=>num(i.g)))].sort((x,y)=>x-y).map(g=>{const l=o.filter(i=>num(i.g)===g),d=c.filter(i=>num(i.g)===g),t=k=>r2(sum(l,k)-sum(d,k));return [b.sac||'998383','Photography and videography services','OTH',l.length,r2(t('sub')+t('cgst')+t('sgst')+t('igst')),t('sub'),t('igst'),t('cgst'),t('sgst'),0,g]})]};
 const hsn=hs(()=>true);
 const series=l=>{const n=l.map(i=>i.no).sort();return n.length?[n[0],n[n.length-1],l.length,l.filter(i=>i.cancelled).length]:null};
 const docs=[['Nature of Document','Sr. No. From','Sr. No. To','Total Number','Cancelled'],...[['Invoices for outward supply',inv],['Credit Note',cns]].map(([t,l])=>{const s=series(l);return s?[t,...s]:null}).filter(Boolean)];
 const ex=invoices.filter(i=>i.export&&i.kind!=='cn'&&i.kind!=='quote'&&!i.cancelled&&mOf(i.date)===m);
 const exp=[['Export Type','Invoice Number','Invoice date','Invoice Value','Port Code','Shipping Bill Number','Shipping Bill Date','Rate','Taxable Value','Cess Amount'],...ex.map(i=>['WOPAY',i.no,gdate(i.date),r2(toInr(i.total,i.cur,i.fx)),'','','',0,r2(toInr(i.total,i.cur,i.fx)),0])];
 if(ex.length){const s=series(invoices.filter(i=>i.export&&i.kind!=='cn'&&mOf(i.date)===m));docs.push(['Invoices for outward supply (exports)',...s])}
 const files={b2b,b2cl,b2cs,cdnr,cdnur,hsn,'hsn-b2b':hs(reg),'hsn-b2c':hs(i=>!reg(i)),docs,...(ex.length?{exp}:{})};
 try{for(const[n,rows]of Object.entries(files))await saveFile('gst',`GSTR1-${m}-${n}.csv`,btoa(unescape(encodeURIComponent(csvOf(rows)))));}catch(err){toast('Could not save the GST files: '+err.message);return}
 const tot=`${ok.length} invoice${ok.length===1?'':'s'}, ${inv.length-ok.length} cancelled, ${cns.length} credit note${cns.length===1?'':'s'} · taxable ${inr(net('sub'))} · tax ${inr(net('cgst')+net('sgst')+net('igst'))}`;
 const f=await askScope({title:'GSTR-1 files saved for '+mLabel(m),text:tot+'. Saved in the gst folder. Once you’ve filed the return, mark these bills as filed: filed bills can only be corrected with a credit note.',opts:[['no','Not filed yet'],['yes','I’ve filed GSTR-1 for this month: mark them filed']],kind:'text',label:''});
 if(f?.mode==='yes'&&await commit({inv:{patch:[...inv,...cns].map(i=>({id:i.id,filed:m}))}})){drawBills();toast('Marked as filed in GSTR-1 for '+mLabel(m))}
 desk?.shell?.openPath(at('gst')).catch(()=>{});
}

/* logo in settings */
async function showLogo(){logoCache=null;const l=await logoData();$('#slogo').innerHTML=l?`<img src="${l.url}" alt="Logo" style="height:56px;width:auto;border-radius:6px">`:'<span class="hint">No logo yet.</span>'}
$('#slogob').addEventListener('click',()=>$('#slogof').click());
$('#slogof').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
  const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error('not an image'));img.src=url});
  const k=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  await fs.writeFile(at('')+'/logo.png',c.toDataURL('image/png').split(',')[1],'base64');
  await showLogo();toast('Logo saved');
 }catch(err){toast('Could not use that file: '+err.message)}
});

