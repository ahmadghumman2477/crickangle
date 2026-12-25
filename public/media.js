const $=i=>document.getElementById(i),H=()=>({'x-admin':sessionStorage.pw||''}),say=t=>$('msg').textContent=t;
let all=[],shown=40,target=null;
const info=k=>k.startsWith('pg-p-')?['Player',k.slice(5)]:k.startsWith('pg-t-team-')?['Team',k.slice(10)]:k.startsWith('pg-t-learn-')?['Learn',k.slice(11)]:k.startsWith('pg-t-')?['Tour',k.slice(5)]:['Section',k.replace(/^pg-/,'')];
async function load(){const s=await(await fetch('/api/site',{cache:'no-store'})).json();
all=Object.entries(s.photos||{}).map(([k,v])=>{const [kind,n]=info(k);return{slot:k,kind,name:n.replace(/-/g,' '),src:`/api/img/slot-${k}?v=${v}`,credit:s.credits?.[k]||''}});
try{const j=await(await fetch('/api/news',{headers:H()})).json();for(const i of (Array.isArray(j)?j:j.items||[]))if(i.img)all.push({kind:'Story',name:i.title,src:`/api/img/${i.id}`,credit:i.credit||'',id:i.id})}catch{say('Story pictures could not be listed.')}draw()}
function draw(){const q=$('q').value.toLowerCase(),list=all.filter(m=>(m.name+' '+m.credit).toLowerCase().includes(q)&&(!$('kind').value||m.kind===$('kind').value)&&(!$('nc').checked||!m.credit));
$('count').textContent=list.length+' pictures';$('more').hidden=list.length<=shown;const g=$('grid');g.innerHTML='';
for(const m of list.slice(0,shown)){const c=document.createElement('div');c.className='mc';const img=new Image();img.src=m.src;img.loading='lazy';img.alt=m.name;img.onclick=()=>view(m);
const t=document.createElement('b'),p=document.createElement('div');t.textContent=`${m.name} · ${m.kind}`;p.textContent=m.credit||'No credit saved';c.append(img,t,p);
const btn=(n,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=fn;c.append(b)};
if(m.slot){btn('Replace',()=>{target=m;$('file').click()});btn('Edit credit',async()=>{const v=prompt('Photographer and licence',m.credit);if(v!==null)await post({credit:{slot:m.slot,text:v}},'Credit saved.')});
btn('Delete',async()=>{if(confirm(`Delete the picture for ${m.name}? This cannot be undone.`))await post({photo:{slot:m.slot,image:null}},'Picture deleted.')})}
else{const a=document.createElement('a');a.href='/story/'+m.id;a.target='_blank';a.textContent='Open story';c.append(a)}g.append(c)}}
function view(m){const d=document.createElement('dialog'),i=new Image();i.src=m.src;i.alt=m.name;d.append(i);d.onclick=()=>{d.close();d.remove()};document.body.append(d);d.showModal()}
async function post(body,ok){const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)return say('Could not save. Check your login or the daily storage limit.');say(ok);await load()}
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!target)return;try{const i=await createImageBitmap(f),z=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*z;c.height=i.height*z;c.getContext('2d').drawImage(i,0,0,c.width,c.height);
const credit=prompt('Credit for the new picture','');if(credit===null)return;await post({photo:{slot:target.slot,image:c.toDataURL('image/jpeg',.85),credit}},'Picture replaced.')}catch{say('That file could not be read.')}};
['q','kind','nc'].forEach(i=>$(i).oninput=()=>{shown=40;draw()});$('more').onclick=()=>{shown+=40;draw()};
async function open_(){if(!(await fetch('/api/auth',{headers:H()})).ok){say(sessionStorage.pw?'Wrong password.':'');return}say('');$('lg').hidden=true;$('app').hidden=false;load()}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
