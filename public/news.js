const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const pos=i=>(i.fx??50)+'% '+(i.fy??30)+'%';
const when=i=>{const h=Math.floor((Date.now()-i.at)/36e5);return h<1?'Just now':h<24?h+(h===1?' hr ago':' hrs ago'):new Date(i.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const pic=i=>`<div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+pos(i):''}">`;
const meta=i=>`${when(i)}${i.read?' · '+i.read+' min read':''}`;
const card=i=>`<a class="card" href="/story/${i.id}">${pic(i)}<small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p class="meta"><small>${meta(i)}</small></p></a>`;
const row=i=>`<a class="row" href="/story/${i.id}">${pic(i)}</div><div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><small>${esc(i.category)} • ${meta(i)}${i.author?' • '+esc(i.author):''}</small><em class="rfs">Read full story ›</em></div></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),nfeat=qs('#nfeat'),feat=qs('#feat'),lat=qs('#lat'),hero=qs('.hero');
  if(!(nl||feat||lat||hero))return;
  const all=await load();if(!all)return;
  const titles=new Set(),items=all.filter(i=>{const k=i.title.toLowerCase().replace(/[^a-z0-9]/g,'');return !titles.has(k)&&titles.add(k)});
  // Banner first, then Featured, then Latest: each story is used once on the homepage
  const used=new Set(),take=(list,n)=>{const r=list.filter(i=>!used.has(i.id)).slice(0,n);r.forEach(i=>used.add(i.id));return r};
  const hs=items.length?take([items.find(i=>i.hero)||items[0]],1):[];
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
    // Latest is newest first; Featured is your picks that are not already on the page
    fill(lat,take(items,6),row);
    fill(feat,take(items.filter(i=>i.feat).sort((a,b)=>(a.order||99)-(b.order||99)),4),card);
    if(feat)feat.dataset.n=feat.children.length;
    const box=qs('#topics');
    if(box){
      const blocks=[['Analysis',/analysis|opinion/i],['Pakistan',/pakistan/i],['India',/\bindia/i],['Leagues',/league|\bipl\b|\bpsl\b|\bbbl\b|big bash/i]]
        .map(([name,re])=>[name,take(items.filter(i=>re.test(i.category+' '+i.title)),3)]).filter(([,list])=>list.length);
      box.innerHTML=blocks.map(([name,list])=>`<div><h3>${name}</h3>${list.map(i=>`<a href="/story/${i.id}">${esc(i.title)}</a>`).join('')}</div>`).join('');
      box.closest('section').hidden=!blocks.length;
    }
  }
  if(nl){
    const params=new URLSearchParams(location.search),chips=qs('#cats'),more=qs('#nmore'),title=qs('#ntitle'),q=qs('#nq');
    let cat='',found=items,word='',shown=10;
    const cats=[...new Set(items.map(i=>i.category))];
    const big=(i,cls)=>`<a class="${cls}" href="/story/${i.id}">${pic(i)}<small>${esc(i.category)}</small></div><div class="tx"><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><small>${meta(i)}</small>${cls==='lead-story'?'<span class="btn">Read full story</span>':''}</div></a>`;
    const show=()=>{
      const list=found.filter(i=>!cat||i.category===cat);
      let top=[];
      if(!word){
        const first=list.find(i=>i.hero)||list.find(i=>i.feat)||list[0];
        if(first)top=[first,...list.filter(i=>i!==first).sort((a,b)=>(!!b.feat)-(!!a.feat)).slice(0,2)];
      }
      const rest=list.filter(i=>!top.includes(i));
      // No view counts are collected, so the side list is our own choice of stories, not a "trending" claim
      const side=word?[]:rest.filter(i=>i.feat||i.hero).slice(0,5),sideName='Editor’s picks';
      nfeat.innerHTML=top.length?`<div class="nfeat" data-n="${top.length}" data-side="${side.length?1:0}">${big(top[0],'lead-story')}${top.length>1?`<div class="seconds">${top.slice(1).map(i=>big(i,'second')).join('')}</div>`:''}${side.length?`<aside class="picks"><h2>★ ${sideName}</h2><ol>${side.map(i=>`<li><a href="/story/${i.id}">${pic(i)}</div><span>${esc(i.title)}</span></a></li>`).join('')}</ol></aside>`:''}</div>`:'';
      title.textContent=word?`Results for “${word}”`:cat?cat+' news':'Latest Cricket News';
      const grid=rest.filter(i=>!side.includes(i));
      nl.innerHTML=grid.slice(0,shown).map(card).join('')||`<p class="empty">${top.length?'No more stories here yet.':'No stories found.'}</p>`;
      qs('#ngrid').hidden=!word&&top.length>0&&!grid.length;
      more.hidden=grid.length<=shown;
    };
    const draw=()=>{chips.innerHTML=['',...cats].map((c,i)=>`<button type="button" data-i="${i}" class="${c===cat?'on':''}" aria-pressed="${c===cat}">${c?esc(c):'All News'}</button>`).join('');chips.querySelectorAll('button').forEach(b=>b.onclick=()=>{cat=['',...cats][b.dataset.i];shown=10;draw();show()})};
    more.onclick=()=>{shown+=10;show()};
    draw();show();
    let t,ticket=0;
    const search=async v=>{const mine=++ticket,r=v?await load(v):items;if(mine!==ticket||!r)return;word=v;found=r;shown=10;show()};
    q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>search(q.value.trim()),250)};
    const q0=params.get('q');if(q0){q.value=q0;search(q0)}
  }
})();

// "Most read" appears on the News page only when there are real view counts
if(location.pathname==='/latest')fetch('/api/views').then(r=>r.json()).then(({items})=>{
  if(!items?.length)return;
  const box=document.createElement('section');box.className='w mostread';
  const h=document.createElement('h2');h.textContent='Most read';box.append(h);
  const list=document.createElement('ol');box.append(list);
  for(const i of items){const li=document.createElement('li'),a=document.createElement('a');a.href='/story/'+i.id;a.textContent=i.title;li.append(a);list.append(li)}
  document.querySelector('main').append(box);
}).catch(()=>{});
