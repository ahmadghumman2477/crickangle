const $=i=>document.getElementById(i),H=()=>({'x-admin':sessionStorage.pw||''}),say=t=>$('msg').textContent=t;
let base=[],order=[],hidden=new Set();
function draw(){$('list').innerHTML='';order.forEach((n,i)=>{const row=document.createElement('div');row.className='card';const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!hidden.has(n);c.onchange=()=>c.checked?hidden.delete(n):hidden.add(n);l.append(c,' '+n+' ');row.append(l);
for(const [t,d] of [['↑',-1],['↓',1]]){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',`Move ${n} ${d<0?'up':'down'}`);b.disabled=!order[i+d];b.onclick=()=>{[order[i],order[i+d]]=[order[i+d],order[i]];draw()};row.append(' ',b)}$('list').append(row)})}
async function save(layout){const r=await fetch('/api/site',{method:'POST',headers:{...H(),'content-type':'application/json'},body:JSON.stringify({layout})});say(r.ok?'Saved. Refresh your homepage.':'Could not save.')}
$('save').onclick=()=>save({order:[...order,'@2'],hidden:[...hidden]});
$('reset').onclick=async()=>{if(!confirm('Put the homepage back to its original order?'))return;order=[...base];hidden.clear();draw();await save({order:[],hidden:[]})};
async function open_(){if(!(await fetch('/api/auth',{headers:H()})).ok){say(sessionStorage.pw?'Wrong password.':'');return}say('');
const doc=new DOMParser().parseFromString(await(await fetch('/',{cache:'no-store'})).text(),'text/html');base=[...doc.querySelectorAll('main>[data-sec]')].map(e=>e.dataset.sec);
const l=(await(await fetch('/api/site',{cache:'no-store'})).json()).layout||{};order=[...(l.order||[]).filter(n=>base.includes(n))];base.forEach((n,i)=>{if(!order.includes(n))order.splice(i,0,n)});hidden=new Set(l.hidden||[]);$('lg').hidden=true;$('app').hidden=false;draw()}
$('lg').onsubmit=e=>{e.preventDefault();sessionStorage.pw=$('pw').value;open_()};if(sessionStorage.pw)open_();
