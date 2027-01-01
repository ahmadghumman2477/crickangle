// Favourite teams, saved on this device only. Used by Home and Explore.
(()=>{
  const box=document.querySelector('.yc');if(!box)return;
  const bar=box.querySelector('.yc-teams'),list=box.querySelector('.yc-list'),KEY='myTeams';
  const x=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let mine=[],tours;
  try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v))mine=v}catch{}
  const buttons=[...bar.querySelectorAll('[data-yc]')].map(a=>{
    const b=document.createElement('button'),t=a.dataset.yc;b.type='button';b.dataset.yc=t;
    b.innerHTML=(typeof flag==='function'?flag(t):'')+x(t);
    b.onclick=()=>{mine=mine.includes(t)?mine.filter(n=>n!==t):[...mine,t];try{localStorage.setItem(KEY,JSON.stringify(mine))}catch{}draw()};
    a.replaceWith(b);return b;
  });
  function draw(){
    buttons.forEach(b=>b.setAttribute('aria-pressed',mine.includes(b.dataset.yc)));
    if(!mine.length){list.innerHTML=(tours||[]).filter(t=>t.start>Date.now()).sort((a,b)=>a.start-b.start).slice(0,3).map(t=>`<a class="yc-row" href="/fixtures#tour=${encodeURIComponent(t.key)}"><b>${x(t.away)} tour of ${x(t.home)}${t.women?' (Women)':''}</b><time>${x(t.date)}</time></a>`).join('');return}
    const all=mine.map(t=>`<a href="/fixtures?team=${encodeURIComponent(t)}#schedule">${x(t)} fixtures</a>`).join('');
    let rows='<p>Loading tours…</p>';
    if(tours===null)rows='<p>Tours could not be loaded. Use the team links below.</p>';
    else if(tours){
      const found=tours.filter(t=>t.start>Date.now()-10*864e5&&(mine.includes(t.home)||mine.includes(t.away))).sort((a,b)=>a.start-b.start).slice(0,4);
      rows=found.length?found.map(t=>`<a class="yc-row" href="/fixtures#tour=${encodeURIComponent(t.key)}"><b>${x(t.away)} tour of ${x(t.home)}${t.women?' (Women)':''}</b><time>${x(t.date)}</time></a>`).join(''):'<p>No upcoming tours are listed for your teams.</p>';
    }
    list.innerHTML=rows+`<div class="yc-all">${all}</div>`;
  }
  // Home calendar: tournament card (Event) plus the next three tours, kept as separate lists
  function calendar(){
    const ev=document.querySelector('main.home>[data-sec="Event"]');if(!ev)return;
    const next=(tours||[]).filter(t=>t.start>Date.now()).sort((a,b)=>a.start-b.start).slice(0,3);
    if(!next.length)return;
    const d=document.createElement('div');d.className='cal';
    d.innerHTML='<h3>Next tours</h3>'+next.map(t=>`<a class="yc-row" href="/fixtures#tour=${encodeURIComponent(t.key)}"><b>${x(t.away)} tour of ${x(t.home)}${t.women?' (Women)':''}</b><time>${x(t.date)}</time></a>`).join('')+'<a href="/fixtures#tours">All tours</a>';
    ev.append(d);
  }
  draw();
  fetch('/api/tours').then(r=>r.ok?r.json():Promise.reject()).then(j=>tours=j.items||[]).catch(()=>tours=null).then(()=>{draw()});
  // keep the module below Scores even when a saved Studio layout reorders the page
  const scores=document.querySelector('main.home>.scores');
  if(scores&&window.siteInfo)siteInfo().then(s=>setTimeout(()=>{if(!s?.layout?.order?.includes('Your cricket')){const top=document.getElementById('tops');if(top){scores.after(top);top.after(box)}else scores.after(box)}})).catch(()=>{});
  const hub=document.querySelector('main.home>.hub'),poll=document.querySelector('main.home>[data-sec="Quiz and polls"]');
  if(hub&&poll&&window.siteInfo)siteInfo().then(s=>setTimeout(()=>{if(!s?.layout?.order?.includes('Play and learn'))poll.before(hub)})).catch(()=>{});
})();
// Search the team directory on Explore
(()=>{
  const grid=document.querySelector('main .lgrid');if(!grid)return;
  const q=document.createElement('input'),none=document.createElement('p');
  q.type='search';q.className='tsearch';q.placeholder='Find a team or nickname';q.setAttribute('aria-label',q.placeholder);
  none.textContent='No team matches that search.';none.hidden=true;none.setAttribute('role','status');
  q.oninput=()=>{const v=q.value.trim().toLowerCase();let n=0;for(const a of grid.children){const ok=a.textContent.toLowerCase().includes(v);a.style.display=ok?'':'none';n+=ok}none.hidden=n>0};
  grid.before(q,none);
})();
// Home: World Cup 2027 and Test Championship slides
(()=>{
  const box=document.querySelector('main.home .slides');if(!box)return;
  const items=[...box.children],bar=document.createElement('div');bar.className='sl-ctl';
  let i=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,hold=false;
  const go=n=>box.scrollTo({left:(n+items.length)%items.length*box.clientWidth,behavior:'smooth'});
  const btn=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;bar.append(b);return b};
  const dots=items.map((s,n)=>btn(s.dataset.name,()=>go(n)));
  const mark=()=>{dots.forEach((d,n)=>d.setAttribute('aria-current',n===i))};
  box.addEventListener('scroll',()=>{i=Math.round(box.scrollLeft/(box.clientWidth||1));mark()},{passive:true});
  const wrap=box.parentElement;
  for(const [on,off] of [['mouseenter','mouseleave'],['focusin','focusout'],['touchstart','touchend']]){wrap.addEventListener(on,()=>hold=true,{passive:true});wrap.addEventListener(off,()=>hold=false)}
  box.after(bar);mark();
})();

(()=>{const list=document.querySelector('.home-page .yc-list');if(!list)return;
const e=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hub=document.createElement('div');hub.className='fhub';list.before(hub);
hub.innerHTML='<div class="card"><h3>Next up</h3></div><div class="card"><h3>Team news</h3><div class="fnews"></div></div>';hub.firstChild.append(list);
let news=[];const paint=()=>{const mine=[...document.querySelectorAll('[data-yc][aria-pressed="true"]')].map(b=>b.dataset.yc);
const found=news.filter(i=>!mine.length||mine.some(t=>(i.title+' '+i.summary).includes(t))).slice(0,4);
hub.querySelector('.fnews').innerHTML=(found.map(i=>`<a href="/story/${encodeURIComponent(i.id)}">${e(i.title)}</a>`).join('')||'<p>No news for your teams yet.</p>')+mine.map(t=>`<p class="flinks"><b>${e(t)}</b> <a href="/fixtures?team=${encodeURIComponent(t)}#schedule">Full schedule</a> <a href="/teams">Team profile</a> <a href="/players?q=${encodeURIComponent(t)}">Players</a></p>`).join('')};
document.querySelectorAll('[data-yc]').forEach(b=>new MutationObserver(paint).observe(b,{attributes:true,attributeFilter:['aria-pressed']}));
fetch('/api/news').then(r=>r.json()).then(j=>{news=j.items||[];paint()}).catch(paint)})();
