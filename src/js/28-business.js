/* ---------- business details & bills ---------- */
const BDEF={...LDEF,...ADEF,repColor:'#e0322b',planBill:'none',jobBill:'end',itemTypes:'Reel\nCarousel\nSlide\nPhoto',newItems:'1|reel|',leadSources:'Instagram\nReferral\nWebsite\nWhatsApp\nGoogle\nYouTube\nWalk-in\nOther',swift:'',lut:'',legal:'',address:'',phone:'',email:'',pan:'',gstin:'',state:'',bankName:'',accNo:'',bank:'',ifsc:'',upi:'',prefix:'SC-',start:'1',
 terms:'50% advance required for booking confirmation.\nRemaining payment due upon delivery.\nAccepted modes: UPI / Bank Transfer / Cash.',gstReg:'',gstRate:'18',sac:'998383',color:'#4DB6C4',dueDays:'7',soonDays:'7',planIncome:'plan',fyNum:'',tdsRate:'10',upiQr:'1',quotePrefix:'QT-',quoteValid:'15',quoteAdv:'50',revOn:'1',revFree:'2',revInBills:'',revInReport:'1',lockMins:'10',fullPhotos:'',expTypes:'Travel\nStay\nFood\nEquipment rental\nOther',costCats:'Rent\nEquipment\nSoftware and subscriptions\nTravel\nMarketing\nInternet and phone\nRepairs\nFuel\nOther',payModes:'UPI\nBank transfer\nCash\nCheque\nCard\nOther'};
const BF=Object.keys(BDEF);
/* the settings, with the standard for what was never set. Made again when they change */
let bjx=null;const B=()=>bjx&&bjx.of===business?bjx.v:(bjx={of:business,v:{...BDEF,...business}}).v;
/* what a bill, quotation, receipt or voucher keeps of the settings: what its PDF needs. Not the choices about the app, the lists, or what is kept here about staff and reminders */
const KEEPB=[...BF.filter(k=>!(k in ADEF)&&!['itemTypes','newItems','leadSources','expTypes','costCats','payModes'].includes(k)),'city','pin','country'];
const bizNow=()=>{const b=B();return Object.fromEntries(KEEPB.filter(k=>b[k]!==undefined).map(k=>[k,b[k]]))};
/* Amounts. Settings › Look can leave out paise that are zero. A PDF always has them: pdfDoc sets exact until the PDF is finished */
let exact=0;
const inr=v=>{const x=Math.round(num(v)*100)/100;return x.toLocaleString('en-IN',{minimumFractionDigits:exact||B().paise||x%1?2:0,maximumFractionDigits:2})};
/* the days of a week in the calendars, from Monday or from Sunday */
const wkDay=d=>(d.getDay()+(B().weekStart==='sun'?0:6))%7,wkHeads=()=>{const l=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];return B().weekStart==='sun'?l:[...l.slice(1),l[0]]};
const r2=v=>Math.round(v*100)/100;
