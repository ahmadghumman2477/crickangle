const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const pos=i=>(i.fx??50)+'% '+(i.fy??30)+'%';
const when=i=>{const h=Math.floor((Date.now()-i.at)/36e5);return h<1?'Just now':h<24?h+(h===1?' hr ago':' hrs ago'):new Date(i.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const pic=i=>`<div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+pos(i):''}">`;
const card=i=>`<a class="card" href="/story/${i.id}">${pic(i)}<small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p><small>${when(i)}</small></p></a>`;
const row=i=>`<a class="row" href="/story/${i.id}">${pic(i)}</div><div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><small>${esc(i.category)} • ${when(i)}${i.author?' • '+esc(i.author):''}</small></div></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),feat=qs('#feat'),lat=qs('#lat'),hero=qs('.hero');
  if(!(nl||feat||lat||hero))return;
  const all=await load();if(!all)return;
  const titles=new Set(),items=all.filter(i=>{const k=i.title.toLowerCase().replace(/[^a-z0-9]/g,'');return !titles.has(k)&&titles.add(k)});
  // Banner first, then Featured, then Latest: each story is used once on the homepage
  const used=new Set(),take=(list,n)=>{const r=list.filter(i=>!used.has(i.id)).slice(0,n);r.forEach(i=>used.add(i.id));return r};
  const flagged=items.filter(i=>i.hero),hs=take(flagged,5);if(hs.length<3)hs.push(...take(items,3-hs.length));
  if(hero&&items.length){
    const box=hero.querySelector('.w'),D=4000;
    let hp=hero.querySelector('.hp');if(!hp){hp=document.createElement('div');hp.className='hp';hero.prepend(hp)}
    box.innerHTML=hs.map((i,k)=>`<div class="slide"${k?' hidden':''}><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><a class="btn" href="/story/${i.id}">Read full story</a></div>`).join('')+'<div class="nav"><button type="button" class="prev" aria-label="Previous story">‹</button><button type="button" class="next" aria-label="Next story">›</button></div><div id="bars">'+hs.map((_,k)=>`<button aria-label="Story ${k+1}"><i></i></button>`).join('')+'</div>';
    const sl=[...box.querySelectorAll('.slide')],bt=[...box.querySelectorAll('#bars button')];let k=0,tm;
    const rail=qs('#rail');if(rail&&hs.length>1){rail.innerHTML=hs.slice(0,3).map(i=>`<button type="button">${pic(i)}</div><b>${esc(i.title)}</b></button>`).join('');rail.hidden=false}
    const show=j=>{k=j;sl.forEach((s,x)=>s.hidden=x!==j);bt.forEach(b=>b.className='');void box.offsetWidth;bt.forEach((b,x)=>b.className=x<j?'done':x===j?'on':'');const i=hs[j];hp.style.backgroundImage=i.img?'url(/api/img/'+i.id+')':'none';hp.style.backgroundPosition=pos(i);hp.classList.remove('z');void hp.offsetWidth;hp.classList.add('z');rail?.querySelectorAll('button').forEach((b,x)=>b.classList.toggle('on',x===j))};
    const run=()=>{clearTimeout(tm);if(hs.length>1)tm=setTimeout(()=>{show((k+1)%hs.length);run()},D)};
    bt.forEach((b,x)=>b.onclick=()=>{show(x);run()});
    rail?.querySelectorAll('button').forEach((b,x)=>b.onclick=()=>{show(x);run()});
    if(hs.length<2)box.querySelector('.nav').hidden=true;
    box.querySelector('.prev').onclick=()=>{show((k+hs.length-1)%hs.length);run()};box.querySelector('.next').onclick=()=>{show((k+1)%hs.length);run()};
    hero.onmouseenter=()=>{clearTimeout(tm);hero.classList.add('paused')};hero.onmouseleave=()=>{hero.classList.remove('paused');show(k);run()};
    show(0);run();
  }
  if(items.length){
    const fill=(el,list,draw)=>{if(!el)return;el.closest('section').hidden=!list.length;el.innerHTML=list.map(draw).join('')};
    const marked=items.filter(i=>i.feat&&!used.has(i.id));
    fill(feat,take(marked.length?marked:items,5),card);
    if(feat)feat.dataset.n=feat.children.length;
    fill(lat,take(items,6),row);
  }
  if(nl){
    const params=new URLSearchParams(location.search),chips=qs('#cats');let cat='',found=items;
    const show=()=>nl.innerHTML=found.filter(i=>!cat||i.category===cat).map(row).join('')||'<p>No stories found.</p>';
    const cats=[...new Set(items.map(i=>i.category))];
    const draw=()=>{chips.innerHTML=['',...cats].map((c,i)=>`<button data-i="${i}" class="${c===cat?'on':''}">${c?esc(c):'All'}</button>`).join('');chips.querySelectorAll('button').forEach(b=>b.onclick=()=>{cat=['',...cats][b.dataset.i];draw();show()})};
    draw();show();
    const q=qs('#nq');let t;
    const q0=params.get('q');if(q&&q0){q.value=q0;const r=await load(q0);if(r){found=r;show()}}
    if(q)q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const r=await load(q.value.trim());if(r){found=r;show()}},250)};
  }
})();
