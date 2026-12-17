// Attendance for one day, for several people at once, saved in one go; other days are kept.
const d=T.today(),y=T.addDays(d,-1);
{const b=T.metaBase();await T.commit({meta:{base:b,mine:{...b,staff:['Sam','Ava','Ben'],business:{...b.business,'att:sam':JSON.stringify({[y]:'L'}),'att:ben':JSON.stringify({[d]:'H'})}}}});await Z(50)}
T.openAttDay(d);await Z(40);
const sel=n=>$(`#adlist select[data-an="${n}"]`);
eq('shows what is saved',[sel('Sam').value,sel('Ava').value,sel('Ben').value],['','','H']);
$('#adall').click();sel('Ben').value='';
$('#adfrm').requestSubmit();for(let i=0;i<40&&$('#addlg').open;i++)await Z(100);
eq('two present, one cleared',[T.attOf('Sam')[d],T.attOf('Ava')[d],T.attOf('Ben')[d]],['P','P',undefined]);
eq('the other day is kept',T.attOf('Sam')[y],'L');
T.openAttDay(y);await Z(40);eq('another date shows its own marks',sel('Sam').value,'L');$('#addlg').close();
