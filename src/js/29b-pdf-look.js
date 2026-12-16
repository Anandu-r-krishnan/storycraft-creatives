/* ---------- the look that all documents share: font, colours, logo and the top of the page ---------- */
/* a new A4 page. The app writes “helvetica” everywhere; the chosen font takes its place here, also in the tables */
function pdfDoc(b){const doc=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),f=b.lFont||'helvetica',add=doc.addImage;doc.pics=[];exact++;queueMicrotask(()=>exact--);
 doc.addImage=function(u,...a){if(!this.pics.includes(u))this.pics.push(u);return add.call(this,u,...a)};
 if(f!=='helvetica'){const set=doc.setFont;doc.setFont=function(n,...a){return set.call(this,n==='helvetica'?f:n,...a)};doc.setFont('helvetica','normal')}
 return doc}
/* how light a colour is, from 0 to 1 */
const lumOf=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
/* a shade that is dark enough for white text on it, and for text in it on white paper */
const deep=tc=>{let k=1;while(k>.3&&1.05/(lumOf(tc.map(v=>v*k))+.05)<4.5)k-=.05;return tc.map(v=>Math.round(v*k))};
/* text on paper in the chosen colour: a very light colour is made darker, or nobody could read it */
const inkCol=tc=>lumOf(tc)>.5?deep(tc):tc;
/* the band across the top and the text on it: white text on the deep shade, or dark text on a light colour */
const bandCols=tc=>lumOf(tc)>.5?[tc,[21,22,26]]:[deep(tc),[255,255,255]];
/* the light shade behind totals, and the text on the coloured line of a table */
const pdfTint=b=>/^#?4db6c4$/i.test(b.color||'')?[240,248,249]:hexRgb(b.color).map(v=>Math.round(255-(255-v)*.09)),headInk=tc=>lumOf(tc)>.5?[21,22,26]:255;
/* the coloured line at the top of a table: the same shade as the band, when there is one */
const headCol=(b,tc)=>b.lHead==='band'?{fillColor:bandCols(tc)[0],textColor:bandCols(tc)[1],fontStyle:'bold'}:{fillColor:tc,textColor:headInk(tc),fontStyle:'bold'};
/* the lines and fills of the table on a bill */
function pdfTable(b,tc,z){const s={fontSize:9*z,cellPadding:6*z,valign:'top'},h=headCol(b,tc);
 if(b.lTable==='stripes')return {theme:'striped',styles:s,headStyles:h};
 if(b.lTable==='rows')return {theme:'plain',styles:{...s,lineColor:[214,216,221],lineWidth:{bottom:.6}},headStyles:{...h,lineWidth:0}};
 if(b.lTable==='plain')return {theme:'plain',styles:{...s,lineColor:[226,228,232],lineWidth:{bottom:.5}},headStyles:{textColor:deep(tc),fontStyle:'bold',lineColor:tc,lineWidth:{bottom:1.4}}};
 return {styles:{...s,lineColor:[220,220,224],lineWidth:.5},headStyles:h}}
/* The top of a document: logo, title, and the lines beside it. Gives back where the text below starts.
   o: title, size and y of the title; h: height of the logo, top: where it starts; rows: {l: label, v: value} or {t: text, b: bold, c: colour, s: size}; ry: the first row; end: where the text below starts in the standard look; cut: strike the first value through; z: size of the text */
function pdfTop(doc,b,logo,o){
 const W=doc.internal.pageSize.getWidth(),tc=hexRgb(b.color),z=o.z||1,place=b.lLogo||'left',mid=place==='center',right=place==='right',pic=logo&&(mid||right||place==='left')?logo:null,top=o.top??20,h=o.h*({small:.7,large:1.3}[b.lLogoH]||1),w=pic?pic.w/pic.h*h:0;
 const band=b.lHead==='band'?bandCols(tc):null,ink=c=>doc.setTextColor(...(band?band[1]:c)),grey=()=>band?doc.setTextColor(...band[1].map((v,i)=>Math.round(v*.78+band[0][i]*.22))):doc.setTextColor(95),font=(s,n)=>{doc.setFont('helvetica',s);doc.setFontSize(n)},step=14*z;
 /* the title is made smaller when there is no room for it */
 const room=mid||place==='none'?W-80:place==='name'?W/2-50:W-84-w,fit=(t,n)=>{font('bold',n);while(n>9&&doc.getTextWidth(t)>room)doc.setFontSize(n-=.5)};
 const own=(font('bold',17),doc.splitTextToSize(T(b.legal||o.biz||''),W/2-50).slice(0,2));
 /* in the middle, the lines follow each other in one row under the title */
 const ty=mid?(pic?top+h:top)+o.size*.8+10:o.y,flat=o.rows.map(r=>r.l?r.l+': '+r.v:[].concat(r.t).join(' ')),one=mid?(font('normal',10*z),doc.splitTextToSize(flat.join('   ·   '),W-80)):[];
 const n=o.rows.length,last=mid?ty+18*z+(one.length-1)*step:o.ry+(n-1)*step+([].concat(o.rows[n-1]?.t||'').length-1)*13;
 const end=mid?last+24:Math.max(o.end,pic?top+h+12:0,last+18),down=band||b.lHead==='line'?12:0;
 if(band){doc.setFillColor(...band[0]);doc.rect(0,0,W,end-4,'F')}
 if(pic){const x=mid?W/2-w/2:right?W-34-w:34;if(band){doc.setFillColor(255,255,255);doc.roundedRect(x-5,top-5,w+10,h+10,7,7,'F')}doc.addImage(pic.url,'PNG',x,top,w,h)}
 if(place==='name'){font('bold',17);band?ink():doc.setTextColor(21,22,26);own.forEach((s,i)=>doc.text(s,40,46+i*20))}
 fit(o.title,o.size);band?ink():doc.setTextColor(...inkCol(tc));
 const cut=(x1,x2,y)=>{doc.setDrawColor(...(band?band[1]:[21,22,26]));doc.setLineWidth(1);doc.line(x1,y,x2,y)};
 if(mid){doc.text(o.title,W/2,ty,{align:'center'});font('normal',10*z);ink([21,22,26]);one.forEach((s,i)=>doc.text(s,W/2,ty+18*z+i*step,{align:'center'}));
  if(o.cut){const a=W/2-doc.getTextWidth(one[0])/2+doc.getTextWidth(o.rows[0].l+': ');cut(a-1,a+1+doc.getTextWidth(o.rows[0].v),ty+18*z-3.3*z)}}
 else{
  const x=right?40:W-40,al=right?undefined:{align:'right'};doc.text(o.title,x,ty,al);doc.setFontSize(10*z);
  const bold=(doc.setFont('helvetica','bold'),Math.max(0,...o.rows.filter(r=>r.l).map(r=>doc.getTextWidth(r.v)))),lab=(doc.setFont('helvetica','normal'),Math.max(0,...o.rows.filter(r=>r.l).map(r=>doc.getTextWidth(r.l+':')))),vx=right?40+lab+10:W-40,lx=right?40:W-40-Math.max(100*z,bold+6);
  o.rows.forEach((r,i)=>{const y=o.ry+i*step;
   if(r.l){doc.setFont('helvetica','normal');grey();doc.text(r.l+':',lx,y,al);doc.setFont('helvetica','bold');ink([21,22,26]);doc.text(r.v,vx,y,al);
    if(!i&&o.cut){const t=doc.getTextWidth(r.v);right?cut(vx-1,vx+t+1,y-3.3):cut(W-41-t,W-39,y-3.3)}return}
   font(r.b?'bold':'normal',(r.s||10)*z);ink(r.c||[21,22,26]);doc.text(r.t,x,y,al)})}
 if(b.lHead==='line'){doc.setDrawColor(...tc);doc.setLineWidth(1.4);doc.line(40,end-4,W-40,end-4)}
 return end+down}

/* Paints one page of such a document on a canvas. The Mac app can't show a PDF inside its own window, so Settings draws its picture from the commands in the PDF: lines, boxes, texts and the logo are all there is */
async function pdfPaint(doc,cv,n=1,width=440){
 const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),k=width/W*Math.min(3,window.devicePixelRatio||1),pics=await Promise.all(doc.pics.map(u=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u})));
 const c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.round(W*k);c.height=Math.round(H*k);x.scale(k,k);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle=x.strokeStyle='#000';
 const col=v=>'rgb('+(v.length>1?v:[v[0],v[0],v[0]]).map(q=>Math.round(q*255)).join(',')+')',FAM=['Helvetica, Arial, sans-serif','Courier, monospace','"Times New Roman", Times, serif'];
 let f=1,s=10,tl=11,tx=0,ty=0,rot=0,lw=1,box=null,fresh=true;const path=()=>{if(fresh){x.beginPath();fresh=false}},done=()=>{fresh=true};
 const show=t=>{x.save();x.translate(tx,H-ty);x.rotate(-rot);const st=(f-1)%4;x.font=`${st>1?'italic ':''}${st%2?'700':'400'} ${s}px ${FAM[Math.floor((f-1)/4)]||FAM[0]}`;x.fillText(t,0,0);x.restore()};
 for(const raw of (doc.internal.pages[n]||[]).join('\n').split('\n')){const line=raw.trim(),m=/^(T\* )?\((.*)\) Tj$/.exec(line);
  if(m){if(m[1])ty-=tl;show(m[2].replace(/\\([()\\])/g,'$1'));continue}
  const a=line.split(/\s+/),op=a.pop(),v=a.map(Number);
  if(op==='Tf'){f=+a[0].slice(2);s=+a[1]}else if(op==='TL')tl=v[0];else if(op==='BT')rot=0;else if(op==='Td'){tx=v[0];ty=v[1]}else if(op==='Tm'){rot=Math.atan2(v[1],v[0]);tx=v[4];ty=v[5]}
  else if(op==='g'||op==='rg')x.fillStyle=col(v);else if(op==='G'||op==='RG')x.strokeStyle=col(v);else if(op==='w')lw=v[0];
  else if(op==='q')x.save();else if(op==='Q'){x.restore();box=null}else if(op==='cm')box=v;else if(op==='gs')x.globalAlpha=.14;
  else if(op==='Do'){const i=pics[+a[0].slice(2)];if(i&&box)x.drawImage(i,box[4],H-box[5]-box[3],box[0],box[3])}
  else if(op==='re'){path();x.rect(v[0],H-v[1]-v[3],v[2],v[3])}else if(op==='m'){path();x.moveTo(v[0],H-v[1])}else if(op==='l')x.lineTo(v[0],H-v[1]);else if(op==='c')x.bezierCurveTo(v[0],H-v[1],v[2],H-v[3],v[4],H-v[5]);else if(op==='h')x.closePath();
  else if(op==='f'||op==='B'||op==='S'||op==='n'){if(op==='f'||op==='B')x.fill();if((op==='S'||op==='B')&&lw){x.lineWidth=lw;x.stroke()}done()}}
 cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0)}
