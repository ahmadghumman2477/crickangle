const out=document.getElementById('out'),note=document.getElementById('note');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const when=m=>m.dateTimeGMT?new Date(m.dateTimeGMT.replace(/Z?$/,'Z')).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):e(m.date);
const card=(m,live)=>`<a class="card" href="#card=${e(m.id)}">${live?'<small>● In progress</small>':''}<h3>${e(m.name)}</h3>${(m.score||[]).map(s=>`<div><b>${e(s.inning)}</b> ${e(s.r)}/${e(s.w)} (${e(s.o)})</div>`).join('')}<p>${when(m)} · ${e(m.venue)}<br>${e(m.status)}</p></a>`;
const table=(h,rows)=>`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${e(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
async function show(){
  const [tab,id]=(location.hash.slice(1)||'live').split('=');
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===tab?'on':'');
  note.hidden=!(tab==='live'||tab==='card');
  out.textContent='Loading…';
  const here=location.hash;
  try{
    const res=await fetch(`/api/${tab}${id?'?id='+encodeURIComponent(id):''}`),j=await res.json();
    if(here!==location.hash)return;
    if(!res.ok)throw 0;
    const d=j.data;let h='';
    if(tab==='events')h=d.map(s=>`<a class="card" href="#series=${e(s.id)}"><h3>${e(s.name)}</h3><p>${e(s.startDate)} to ${e(s.endDate)}</p></a>`).join('');
    else if(tab==='series')h=`<h2>${e(d.info?.name)}</h2>`+(d.matchList||[]).map(m=>card(m)).join('');
    else if(tab==='card')h=`<h2>${e(d.name)}</h2><p>${e(d.status)}</p>`+(d.scorecard||[]).map(i=>`<h3>${e(i.inning)}</h3>`+table(['Batter','R','B','4s','6s'],(i.batting||[]).map(b=>[b.batsman?.name,b.r,b.b,b['4s'],b['6s']]))+table(['Bowler','O','M','R','W'],(i.bowling||[]).map(b=>[b.bowler?.name,b.o,b.m,b.r,b.w]))).join('');
    else h=d.filter(m=>tab==='live'?m.matchStarted&&!m.matchEnded:tab==='results'?m.matchEnded:!m.matchStarted).map(m=>card(m,tab==='live')).join('');
    out.innerHTML=(h||'<p>Nothing to show right now.</p>')+`<p><small>Data checked ${new Date(j.at).toLocaleTimeString()}${j.stale?' (older saved data)':''}</small></p>`;
  }catch{out.innerHTML='<p>Scores are unavailable right now. The free daily limit may be used up. Please try again later.</p>';}
}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>location.hash=b.dataset.t);
addEventListener('hashchange',show);show();
