const box=document.getElementById('rk');
if(box){
const limit=+box.dataset.limit||99,e=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FM={Men:[['test','Test'],['odi','ODI'],['t20i','T20I']],Women:[['odi','ODI'],['t20i','T20I']]};
let g='Men',f=box.dataset.f||'odi';
async function draw(){
  box.innerHTML='<div class="tabs">'+['Men','Women'].map(x=>`<button data-g="${x}" class="${x===g?'on':''}">${x}</button>`).join('')+'</div><div class="tabs">'+FM[g].map(([k,v])=>`<button data-f="${k}" class="${k===f?'on':''}">${v}</button>`).join('')+'</div><div id="rt">Loading…</div>';
  box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{g=b.dataset.g;if(!FM[g].some(x=>x[0]===f))f='odi';draw()});
  box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{f=b.dataset.f;draw()});
  const mine=g+f,rt=document.getElementById('rt');
  try{
    const r=await fetch('/api/rankings?f='+g.toLowerCase()+'-'+f);if(!r.ok)throw 0;const d=await r.json();
    if(mine!==g+f)return;
    rt.innerHTML='<table><tr><th>Pos</th><th>Team</th><th>Rating</th></tr>'+d.teams.slice(0,limit).map(t=>`<tr><td>${t.pos}</td><td>${flag(t.team)} ${e(t.team)}</td><td>${e(t.rating)}</td></tr>`).join('')+'</table><p><small>Source: ICC rankings'+(d.date?', '+e(d.date):'')+'. Official table: <a href="https://www.icc-cricket.com/rankings" target="_blank" rel="noopener">icc-cricket.com</a></small></p>'+(box.dataset.limit?'<p><a href="/rankings">View all rankings</a></p>':'');
  }catch{rt.innerHTML='<p>Rankings are unavailable right now. <a href="https://www.icc-cricket.com/rankings" target="_blank" rel="noopener">View the official ICC rankings</a>.</p>'}
}
draw();}
