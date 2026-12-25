(async()=>{const DAY=864e5,now=Date.now(),get=k=>+localStorage.getItem(k)||0;
if(sessionStorage.popSeen||now<get('popOff')||now-get('popLast')<DAY)return;
let p;try{p=await(await fetch('/api/poll')).json();if(!Array.isArray(p.opts))return}catch{return}
if(localStorage.getItem('pl:'+p.id))return;
setTimeout(()=>{sessionStorage.popSeen=1;localStorage.setItem('popLast',Date.now());
const b=document.createElement('aside');b.id='pop';b.setAttribute('aria-label','Fan poll');b.innerHTML='<small>FAN POLL</small><button type="button" class="x" aria-label="Close">×</button><fieldset><legend></legend></fieldset><button type="button" class="v" disabled>Vote</button><p aria-live="polite"></p>';
const f=b.querySelector('fieldset'),v=b.querySelector('.v');b.querySelector('legend').textContent=p.q;
p.opts.forEach((o,i)=>{const l=document.createElement('label'),r=document.createElement('input');r.type='radio';r.name='popv';r.value=i;r.onchange=()=>v.disabled=false;l.append(r,' '+o);f.append(l)});
b.querySelector('.x').onclick=()=>{localStorage.setItem('popOff',Date.now()+7*DAY);b.remove()};
v.onclick=async()=>{const pick=+f.querySelector('input:checked').value;v.disabled=true;try{const r=await fetch('/api/poll',{method:'POST',body:JSON.stringify({id:p.id,pick})}),d=await r.json();if(!r.ok)throw 0;localStorage.setItem('pl:'+p.id,pick);
const t=d.counts.reduce((a,c)=>a+c,0)||1;f.querySelectorAll('label').forEach((l,i)=>{l.firstChild.remove();l.append(' '+Math.round(100*d.counts[i]/t)+'%')});v.remove();b.querySelector('p').textContent='Thanks for voting.'}catch{v.disabled=false;b.querySelector('p').textContent='Could not save your vote.'}};
document.body.append(b);requestAnimationFrame(()=>b.classList.add('on'))},20000)})();
