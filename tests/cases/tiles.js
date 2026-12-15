// amounts on the tiles are never cut off, also when large
const d=T.today();await T.commit({add:[job('Local Client',d,2,{amount:'12345678.5',custom:true})]});
for(const [view,box] of [['dash','#dkpi'],['jobs','#stats']]){T.showView(view);T.render();await Z(300);
 const bs=$$(box+' b').filter(b=>b.offsetParent);ok(view+' has tiles',bs.length>2,bs.length);
 for(const w of [1280,1000,820,700,480]){document.body.style.width=w+'px';await Z(60);const bad=bs.filter(b=>{const r=document.createRange();r.selectNodeContents(b);const p=b.parentElement.getBoundingClientRect();return r.getBoundingClientRect().right>p.right+1||b.scrollWidth>b.clientWidth+1}).map(b=>b.textContent+' '+getComputedStyle(b).fontSize);eq(view+' fits at '+w,bad,[])}
 document.body.style.width=''}
T.showView('dash');await Z(200);
