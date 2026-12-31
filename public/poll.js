document.querySelectorAll('[data-poll]').forEach(async box=>{
  const e=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let p;try{const r=await fetch('/api/poll');if(!r.ok)throw 0;p=await r.json();if(!Array.isArray(p.opts)||!Array.isArray(p.counts))throw 0}catch{box.innerHTML='<small class="qt">Fan poll</small><p>The poll is unavailable right now. Please check back soon.</p>';return}
  const key='pl:'+p.id,bars=()=>{const t=p.counts.reduce((a,b)=>a+b,0)||1,mine=localStorage.getItem(key);box.innerHTML=`<small class="qt">Fan poll</small><h3>${e(p.q)}</h3>`+p.opts.map((o,i)=>`<div class="bar${mine!==null&&+mine===i?' mine':''}"><span>${e(o)}${mine!==null&&+mine===i?' (your vote)':''}</span><b>${Math.round(p.counts[i]*100/t)}%</b><i style="width:${Math.round(p.counts[i]*100/t)}%"></i></div>`).join('')+`<small class="qt">${p.counts.reduce((a,b)=>a+b,0)} votes</small>`};
  const ask=()=>{const t=p.counts.reduce((a,b)=>a+b,0);box.innerHTML=`<small class="qt">Fan poll</small><h3>${e(p.q)}</h3><div class="opts">${p.opts.map((o,i)=>`<button type="button" data-i="${i}" aria-pressed="false">${e(o)}</button>`).join('')}</div><p class="qf" aria-live="polite"></p><button type="button" class="nx" disabled>Vote</button><small>${t?t+' vote'+(t===1?'':'s')+' so far':'Choose an option to vote'}</small>`;
    const opts=[...box.querySelectorAll('.opts button')],v=box.querySelector('.nx');let pick=null;
    opts.forEach((b,i)=>b.onclick=()=>{pick=i;opts.forEach(o=>{o.classList.toggle('sel',o===b);o.setAttribute('aria-pressed',o===b)});v.disabled=false});
    v.onclick=async()=>{v.disabled=true;try{const r=await fetch('/api/poll',{method:'POST',body:JSON.stringify({id:p.id,pick})}),d=await r.json();if(!r.ok)throw 0;p.counts=d.counts;localStorage.setItem(key,pick);bars()}catch{v.disabled=false;box.querySelector('.qf').textContent='Could not save your vote. Please try again.'}}};
  localStorage.getItem(key)!==null?bars():ask();
});
