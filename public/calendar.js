const $=i=>document.getElementById(i),H=()=>({'x-admin':sessionStorage.pw||''}),say=t=>$('msg').textContent=t,f=$('f');
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,from=s=>new Date(s+'T12:00');
let items=[],cur=new Date(),week=false,editing=null;
const opt=a=>a.map(x=>`<option>${x}</option>`).join('');
f.type.innerHTML=opt(['News article','Match preview','Match report','Player spotlight','Fact of the day','On this day','Quote of the day','Fan poll','Quiz','Social post','Poster','Tournament coverage']);
f.status.innerHTML=opt(['Idea','Research','Draft','Review','Scheduled','Published']);
const onDay=(i,d)=>i.date===d||(i.weekly&&d>i.date&&from(d).getDay()===from(i.date).getDay());
function draw(){const y=cur.getFullYear(),m=cur.getMonth(),start=week?new Date(y,m,cur.getDate()-(cur.getDay()+6)%7):new Date(y,m,1-(new Date(y,m,1).getDay()+6)%7),days=week?7:42;
$('title').textContent=week?'Week of '+start.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):cur.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
const c=$('cal');c.innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(n=>`<b class="dn">${n}</b>`).join('');
for(let n=0;n<days;n++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+n),k=iso(d),box=document.createElement('div');box.className='day'+(k===iso(new Date())?' today':'')+(!week&&d.getMonth()!==m?' off':'');box.textContent=d.getDate()+' '+d.toLocaleDateString('en-GB',{weekday:'short'});box.onclick=()=>fill(null,k);
for(const i of items.filter(i=>onDay(i,k)).sort((a,b)=>a.time.localeCompare(b.time))){const b=document.createElement('button');b.type='button';b.className='it';b.textContent=`${i.time} ${i.topic} (${i.status})`;b.onclick=e=>{e.stopPropagation();fill(i)};box.append(b)}c.append(box)}
$('facts').innerHTML='';items.filter(i=>i.type==='Fact of the day').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).forEach(i=>{const l=document.createElement('li');l.textContent=`${i.date}: ${i.note||i.topic}`;$('facts').append(l)})}
function fill(i,date){editing=i;f.reset();if(i)for(const k of ['date','time','type','topic','note','status','link'])f[k].value=i[k];if(i)f.weekly.checked=i.weekly;else f.date.value=date||iso(new Date());f.topic.focus()}
async function save(next){const r=await fetch('/api/plan',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({items:next})});if(!r.ok){say('Could not save. Check your login or the daily storage limit.');return false}items=await r.json();draw();say('Saved.');return true}
f.onsubmit=async e=>{e.preventDefault();const i={id:editing?.id||Date.now().toString(36),weekly:f.weekly.checked};for(const k of ['date','time','type','topic','note','status','link'])i[k]=f[k].value;
if(i.type==='Fact of the day'&&i.note&&items.some(x=>x.id!==i.id&&x.note.trim().toLowerCase()===i.note.trim().toLowerCase())&&!confirm('This fact is already in your calendar. Save it again?'))return;
if(await save([...items.filter(x=>x.id!==i.id),i]))fill(null,i.date)};
$('del').onclick=async()=>{if(editing&&confirm('Delete this item'+(editing.weekly?' and all its repeats':'')+'?')&&await save(items.filter(x=>x.id!==editing.id)))fill()};
$('new').onclick=()=>fill();
$('draft').onclick=async()=>{if(!f.topic.value)return say('Write a topic first.');const r=await fetch('/api/news',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({title:f.topic.value,category:'News',summary:'',body:f.note.value||f.topic.value,draft:true})});say(r.ok?'Draft created. Find it under Stories in admin.':'Could not create the draft.')};
const move=n=>{cur=week?new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()+7*n):new Date(cur.getFullYear(),cur.getMonth()+n,1);draw()};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('view').onclick=()=>{week=!week;$('view').textContent=week?'Month view':'Week view';draw()};
async function open_(){const r=await fetch('/api/plan',{headers:H()});if(!r.ok){say(sessionStorage.pw?'Wrong password.':'');return}items=await r.json();say('');$('lg').hidden=true;$('app').hidden=false;draw();fill()}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
