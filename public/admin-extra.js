(()=>{const g=i=>document.getElementById(i),sv=g('sv'),eid=g('eid');
// Duplicate the story that is open for editing, as a new draft
if(sv&&eid){const b=document.createElement('button');b.type='button';b.textContent='Save as a copy';sv.after(' ',b);b.onclick=()=>{if(!g('t').value)return alert('Open a story first.');eid.value='';g('t').value+=' (copy)';g('dr').checked=true;sv.click()}}
// Reminder: what is planned for today
const dash=document.querySelector('[data-view="dash"]');if(!dash)return;const card=document.createElement('div');card.className='card';dash.prepend(card);
async function load(){if(!sessionStorage.pw){card.hidden=true;return setTimeout(load,3000)}
try{const r=await fetch('/api/plan',{headers:{'x-admin':sessionStorage.pw}});if(!r.ok)throw 0;const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const list=(await r.json()).filter(i=>i.status!=='Published'&&(i.date===day||(i.weekly&&day>i.date&&new Date(i.date+'T12:00').getDay()===d.getDay())));
card.hidden=false;card.innerHTML='<h3>Planned for today</h3><ul></ul><a href="/calendar">Open calendar</a>';const u=card.querySelector('ul');for(const i of list){const l=document.createElement('li');l.textContent=`${i.time} ${i.type}: ${i.topic}`;u.append(l)}if(!list.length)u.textContent='Nothing planned yet.'}catch{card.hidden=true}}
load()})();
