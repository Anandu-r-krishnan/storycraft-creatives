/* ---------- Excel files: a small writer and reader, so nothing has to be installed ---------- */
const xesc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const xcol=n=>{let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
const xserial=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?Math.round(Date.UTC(+m[1],m[2]-1,+m[3])/864e5)+25569:null};
/* a cell is a number (an amount), text, {d:'2026-04-01'} a date, {n:5} a plain number, {b:…} bold, {t:…} a title, {s:…} struck through */
function xcell(v,ref){if(v===null||v===undefined||v==='')return '';let s=0;
 if(typeof v==='object'){if('d' in v){const n=xserial(v.d);return n===null?(v.d?xcell(String(v.d),ref):''):`<c r="${ref}" s="3"><v>${n}</v></c>`}
  if('n' in v)return `<c r="${ref}"><v>${Number(v.n)||0}</v></c>`;if('h' in v){s=1;v=v.h}else if('t' in v){s=6;v=v.t}else if('s' in v){s=7;v=v.s}else if('b' in v){v=v.b;s=typeof v==='number'?5:4}}
 else if(typeof v==='number')s=2;
 if(typeof v==='number')return Number.isFinite(v)?`<c r="${ref}" s="${s}"><v>${v}</v></c>`:'';
 return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xesc(v).slice(0,32000)}</t></is></c>`}
/* sheets: [{name,w:[column widths],rows:[[…]],head:row number of the column headings (frozen, with filters)}] */
function xlsxMake(sheets){const e=new TextEncoder(),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',M='http://schemas.openxmlformats.org/',f=[],put=(name,x)=>f.push({name,data:e.encode(H+x)});
 put('[Content_Types].xml',`<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
 put('_rels/.rels',`<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
 put('xl/workbook.xml',`<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${M}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xesc(s.name.replace(/[\[\]:*?\/\\]/g,' ').slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
 put('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${M}package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${M}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${M}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
 const xf=(n,fo,fi,al)=>`<xf numFmtId="${n}" fontId="${fo}" fillId="${fi}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${al?' applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>':'/>'}`;
 put('xl/styles.xml',`<styleSheet xmlns="${M}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yyyy"/></numFmts><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font><font><strike/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6E7A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xf(0,0,0)}${xf(0,2,2,1)}${xf(4,0,0)}${xf(164,0,0)}${xf(0,1,0)}${xf(4,1,0)}${xf(0,3,0)}${xf(0,4,0)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
 sheets.forEach((s,i)=>{const nc=Math.max(1,...s.rows.map(r=>r.length)),h=s.head;
  put(`xl/worksheets/sheet${i+1}.xml`,`<worksheet xmlns="${M}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${i?'':' tabSelected="1"'}>${h?`<pane ySplit="${h}" topLeftCell="A${h+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><cols>${Array.from({length:nc},(_,c)=>`<col min="${c+1}" max="${c+1}" width="${s.w?.[c]||14}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r,y)=>`<row r="${y+1}">${r.map((v,x)=>xcell(v,xcol(x)+(y+1))).join('')}</row>`).join('')}</sheetData>${h&&s.rows.length>h?`<autoFilter ref="A${h}:${xcol(s.rows[h-1].length-1)}${s.last||s.rows.length}"/>`:''}</worksheet>`)});
 return zipMake(f)}
const xhead=l=>l.map(h=>({h}));
/* the first sheet as rows of text; dates come out as Excel's day numbers and are read by xdate */
async function xlsxRead(u){const fl=await zipRead(u),dec=new TextDecoder(),get=n=>{const f=fl.find(x=>x.name.toLowerCase()===n.toLowerCase());return f?new DOMParser().parseFromString(dec.decode(f.data),'application/xml'):null},all=(d,t)=>[...d.getElementsByTagNameNS('*',t)];
 const wb=get('xl/workbook.xml'),rel=get('xl/_rels/workbook.xml.rels');if(!wb||!rel)throw new Error('this is not an Excel .xlsx file');
 const sh=all(wb,'sheet')[0],id=[...sh.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value,tg=all(rel,'Relationship').find(r=>r.getAttribute('Id')===id)?.getAttribute('Target')||'worksheets/sheet1.xml';
 const ws=get(tg.startsWith('/')?tg.slice(1):'xl/'+tg);if(!ws)throw new Error('the first sheet could not be read');
 const txt=n=>all(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join(''),ss=get('xl/sharedStrings.xml'),S=ss?all(ss,'si').map(txt):[];
 return all(ws,'row').map(r=>{const out=[];let c=0;for(const e of all(r,'c')){const a=/^[A-Z]+/.exec(e.getAttribute('r')||'')?.[0];if(a)c=[...a].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1;const t=e.getAttribute('t'),v=all(e,'v')[0]?.textContent??'';
   out[c++]=t==='s'?S[+v]??'':t==='inlineStr'?txt(e):t==='str'||t==='e'||t==='b'?v:v===''?'':String(Number(v))}return Array.from(out,x=>String(x??'').trim())})}
function csvRead(t){t=t.replace(/^﻿/,'');const l1=t.split(/\r?\n/)[0]||'',sep=[',',';','\t'].sort((a,b)=>l1.split(b).length-l1.split(a).length)[0],rows=[];let r=[],c='',q=false;
 for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"'&&!c)q=true;else if(ch===sep){r.push(c.trim());c=''}else if(ch==='\n'){r.push(c.trim());rows.push(r);r=[];c=''}else if(ch!=='\r')c+=ch}
 if(c||r.length){r.push(c.trim());rows.push(r)}return rows}
/* any usual way of writing a date; 5/4/2026 is read the Indian way, 5 April */
function xdate(v){v=String(v||'').trim();if(!v)return '';const ok=(y,m,d)=>{y=+y;if(y<100)y+=2000;const x=new Date(y,m-1,+d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===+d?iso(x):''};let m;
 if(/^\d{5}(\.\d+)?$/.test(v)){const x=new Date((Math.floor(+v)-25569)*864e5);return ok(x.getUTCFullYear(),x.getUTCMonth()+1,x.getUTCDate())}
 if(m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(v))return ok(m[1],+m[2],m[3]);
 if(m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/.exec(v))return +m[2]>12?ok(m[3],+m[1],m[2]):ok(m[3],+m[2],m[1]);
 const mo=x=>MONTHS.findIndex(n=>n.slice(0,3).toLowerCase()===x.slice(0,3).toLowerCase())+1;
 if((m=/^(\d{1,2})(?:st|nd|rd|th)?[\s\-]+([A-Za-z]{3,9})[\s\-,]+(\d{2,4})/.exec(v))&&mo(m[2]))return ok(m[3],mo(m[2]),m[1]);
 if((m=/^([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(v))&&mo(m[1]))return ok(m[3],mo(m[1]),m[2]);return ''}

