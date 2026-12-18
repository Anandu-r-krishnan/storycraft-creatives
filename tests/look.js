// not a test: makes a picture of one page with made-up data.  LOOK=collect SHOT=/path.png ./tests/run.sh look
const st=document.createElement('style');st.textContent='*{animation:none!important;transition:none!important}';document.head.append(st);
const ago=n=>T.addDays(T.today(),-n);
const js=[[0,1],[20,2],[50,3],[200,4]].map(([n,q])=>job('Local Client',ago(n),q));await T.commit({add:[...js,job('No State',ago(40),2),job('Registered',ago(40),2)]});
for(const[i,n]of [0,20,50,200].entries())if(i)await T.commit({inv:{add:bill('b'+i,'SC/T/00'+i,'Local Client',(i+1)*1000,{date:ago(n),jobIds:[js[i].id]})}});
await T.fs.writeFile(T.lp('backups')+'/Before updates/2020 v1 to v2/Data/shoots.json',JSON.stringify(driveFile()),'utf8');
await T.commit({purge:{shoots:[js[3].id]}});await T.commit({inv:{del:'b1'}});
const v='__LOOK__';$('#notice').hidden=true;
if(v==='restore'){await T.rsOpen();await Z(300);set('#rssel',[...$('#rssel').options].find(o=>/app update/.test(o.textContent)).value)}
else if(v==='draft'){$('#rmb').click();$('#rmgo').click()}
else if(v==='collect')$('#cpb').click();
else if(v==='remind')$('#rmb').click();
else if(v==='aihist'){const A='~/Library/Application Support/StoryCraft Creatives/Agent';let k=0;const ask=async r=>{const id='l'+(++k);await T.fs.writeFile(`${A}/in/${id}.json`,JSON.stringify(r),'utf8');for(let i=0;i<60&&!T.files[A+'/out/'+id+'.txt'];i++){await T.agPoll();await Z(50)}await Z(80)};
 for(let i=0;i<40&&!T.files[A+'/SKILL.md'];i++)await Z(100);await ask({by:'Claude',do:'job.add',client:'Local Client',date:T.today(),project:'Launch',items:3});await ask({by:'Claude',do:'att.mark',all:true,mark:'present'});await ask({by:'Claude',do:'note.add',title:'Reel script: launch',template:'Reel script',client:'Local Client'});await ask({by:'Claude',do:'lead.add',name:'Wedding enquiry',need:'Wedding film'});await ask({by:'Claude',do:'receipt.add',client:'Local Client',amount:2000});await Z(500);for(const d of $$('dialog[open]'))d.close();await Z(500);$('#set').click();await Z(100);$('#snav [data-sk="agent"]').click();await Z(500);$('#aghbox').scrollIntoView({block:'start'})}
else if(v==='bill'){T.openBill('Local Client');T.btick(()=>true);set('#bdisc','10');$('#bdiscl').scrollIntoView({block:'center'})}
else if(v==='client'){$('#add').click();await Z(100);$('#fcsel').focus();$('#fcsel').value='clie';fire($('#fcsel'),'input')}
else if(v==='table'){const late=T.shoots.find(s=>s.client==='No State');await T.commit({inv:{add:bill('late','SC/T/009','No State',2000,{jobIds:[late.id]})}});T.showView('dash');T.render();$('#dtable').closest('section').scrollIntoView({block:'center'})}
else{T.showView(v);T.render()}
await Z(500);ok('picture made',true);
