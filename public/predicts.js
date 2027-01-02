// The visitor's own picks, kept on this device
(()=>{let p={};try{p=JSON.parse(localStorage.getItem('predictPicks'))||{}}catch{}
document.querySelectorAll('.prd').forEach(c=>{const k=c.dataset.k,btns=[...c.querySelectorAll('.fzo button')],draw=()=>btns.forEach(b=>{b.classList.toggle('on',p[k]===b.textContent);b.setAttribute('aria-pressed',p[k]===b.textContent)});
btns.forEach(b=>b.onclick=()=>{p[k]=b.textContent;try{localStorage.setItem('predictPicks',JSON.stringify(p))}catch{}draw()});draw()})})();

// Agree or disagree, mood and an optional comment
(()=>{const moods=['😀 Happy','🙂 Normal','😢 Sad','😠 Angry'],e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');let data={counts:{},thoughts:[]};
const cards=[...document.querySelectorAll('.prd')].map(c=>{const k=c.dataset.k,box=document.createElement('div');box.className='react';let view=null,mood=null;
box.innerHTML=`<h3>What do you think?</h3><div class="fzo v"><button type="button">👍 I agree</button><button type="button">👎 I disagree</button></div><div class="fzo m">${moods.map(m=>`<button type="button">${m}</button>`).join('')}</div><textarea maxlength="240" rows="2" placeholder="Why? (optional)" aria-label="Why?"></textarea><input maxlength="30" placeholder="Your name (optional)" aria-label="Your name"><button type="button" class="send">Send my view</button><p class="msg" role="status"></p><p class="tally"></p><div class="said"></div>`;
c.append(box);const pick=(sel,set)=>box.querySelectorAll(sel+' button').forEach((b,i,all)=>b.onclick=()=>{set(i);all.forEach(x=>x.classList.toggle('on',x===b))});pick('.v',i=>view=i);pick('.m',i=>mood=i);
const msg=box.querySelector('.msg');box.querySelector('.send').onclick=async()=>{if(view===null||mood===null){msg.textContent='Choose agree or disagree and how you feel.';return}
try{const r=await fetch('/api/react',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({k,view,mood,text:box.querySelector('textarea').value,name:box.querySelector('input').value})}),j=await r.json();if(!r.ok)throw Error(j.error);data.counts=j.counts;msg.textContent=j.pending?'Thanks! Your comment will show after review.':'Thanks for your view!';paint()}catch(x){msg.textContent=x.message||'Could not send. Please try again.'}};
return{k,box}});
const paint=()=>cards.forEach(({k,box})=>{const c=data.counts[k],n=c?c.view[0]+c.view[1]:0;box.querySelector('.tally').textContent=n?`${Math.round(c.view[0]*100/n)}% agree · ${n} fan${n===1?'':'s'} · ${moods.map((m,i)=>m.split(' ')[0]+' '+c.mood[i]).join('  ')}`:'Be the first to react.';
box.querySelector('.said').innerHTML=data.thoughts.filter(t=>t.k===k).slice(0,5).map(t=>`<blockquote><b>${e(t.name)}</b> ${t.view?'👎':'👍'}<br>${e(t.text)}</blockquote>`).join('')});
fetch('/api/react').then(r=>r.json()).then(j=>{if(j.counts){data=j;paint()}}).catch(()=>{});paint()})();
