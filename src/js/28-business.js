/* ---------- business details & bills ---------- */
const BDEF={...LDEF,repColor:'#e0322b',planBill:'none',jobBill:'end',itemTypes:'Reel\nCarousel\nSlide\nPhoto',newItems:'1|reel|',leadSources:'Instagram\nReferral\nWebsite\nWhatsApp\nGoogle\nYouTube\nWalk-in\nOther',swift:'',lut:'',legal:'',address:'',phone:'',email:'',pan:'',gstin:'',state:'',bankName:'',accNo:'',bank:'',ifsc:'',upi:'',prefix:'SC-',start:'1',
 terms:'50% advance required for booking confirmation.\nRemaining payment due upon delivery.\nAccepted modes: UPI / Bank Transfer / Cash.',gstReg:'',gstRate:'18',sac:'998383',color:'#4DB6C4',dueDays:'7',soonDays:'7',planIncome:'plan',fyNum:'',tdsRate:'10',upiQr:'1',quotePrefix:'QT-',quoteValid:'15',quoteAdv:'50',revOn:'1',revFree:'2',revInBills:'',revInReport:'1',lockMins:'10',fullPhotos:'',expTypes:'Travel\nStay\nFood\nEquipment rental\nOther',costCats:'Rent\nEquipment\nSoftware and subscriptions\nTravel\nMarketing\nInternet and phone\nRepairs\nFuel\nOther',payModes:'UPI\nBank transfer\nCash\nCheque\nCard\nOther'};
const BF=Object.keys(BDEF);
/* the settings, with the standard for what was never set. Made again when they change */
let bjx=null;const B=()=>bjx&&bjx.of===business?bjx.v:(bjx={of:business,v:{...BDEF,...business}}).v;
const inr=v=>(Math.round(num(v)*100)/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const r2=v=>Math.round(v*100)/100;
