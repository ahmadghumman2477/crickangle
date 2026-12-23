const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const pos=i=>(i.fx??50)+'% '+(i.fy??30)+'%';
const card=i=>`<a class="card" href="/story/${i.id}"><div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+pos(i):''}"><small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p><small>${new Date(i.at).toLocaleDateString([],{dateStyle:'medium'})}</small></p></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),feat=qs('#feat'),lat=qs('#lat'),hero=qs('.hero');
  if(!(nl||feat||lat||hero))return;
  const all=await load();if(!all)return;
  const titles=new Set(),items=all.filter(i=>{const k=i.title.toLowerCase().replace(/[^a-z0-9]/g,'');return !titles.has(k)&&titles.add(k)});
  // Banner first, then Featured, then Latest: each story is used once on the homepage
  const used=new Set(),take=(list,n)=>{const r=list.filter(i=>!used.has(i.id)).slice(0,n);r.forEach(i=>used.add(i.id));return r};
  const flagged=items.filter(i=>i.hero),hs=take(flagged.length?flagged:items,flagged.length?5:3);
  if(hero&&items.length){
    const box=hero.querySelector('.w>div'),D=4000;
    hero.style.setProperty('--img','none');
    let hp=hero.querySelector('.hp');if(!hp){hp=document.createElement('div');hp.className='hp';hero.prepend(hp)}
    box.innerHTML=hs.map((i,k)=>`<div class="slide"${k?' hidden':''}><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><a class="btn" href="/story/${i.id}">Read full story</a></div>`).join('')+'<div id="bars">'+hs.map((_,k)=>`<button aria-label="Story ${k+1}"><i></i></button>`).join('')+'</div>';
    const sl=[...box.querySelectorAll('.slide')],bt=[...box.querySelectorAll('#bars button')];let k=0,tm;
    const show=j=>{k=j;sl.forEach((s,x)=>s.hidden=x!==j);bt.forEach(b=>b.className='');void box.offsetWidth;bt.forEach((b,x)=>b.className=x<j?'done':x===j?'on':'');const i=hs[j];hp.style.backgroundImage=i.img?'url(/api/img/'+i.id+')':'none';hp.style.backgroundPosition=pos(i);hp.classList.remove('z');void hp.offsetWidth;hp.classList.add('z')};
    const run=()=>{clearTimeout(tm);if(hs.length>1)tm=setTimeout(()=>{show((k+1)%hs.length);run()},D)};
    bt.forEach((b,x)=>b.onclick=()=>{show(x);run()});
    hero.onmouseenter=()=>{clearTimeout(tm);hero.classList.add('paused')};hero.onmouseleave=()=>{hero.classList.remove('paused');show(k);run()};
    show(0);run();
  }
  if(items.length){
    const fill=(el,list)=>{if(!el)return;el.closest('section').hidden=!list.length;el.innerHTML=list.map(card).join('')};
    const marked=items.filter(i=>i.feat&&!used.has(i.id));
    fill(feat,take(marked.length?marked:items,4));
    fill(lat,take(items,8));
  }
  if(nl){
    const lim=+nl.dataset.limit||999,show=l=>nl.innerHTML=l.slice(0,lim).map(card).join('')||'<p>No stories found.</p>';
    if(items.length)show(items);
    const q=qs('#nq');let t;
    const q0=new URLSearchParams(location.search).get('q');if(q&&q0){q.value=q0;const r=await load(q0);if(r)show(r)}
    if(q)q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const r=await load(q.value.trim());if(r)show(r)},250)};
  }
})();
