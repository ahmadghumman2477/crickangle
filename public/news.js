const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const card=i=>`<a class="card" href="/story/${i.id}"><div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+(i.fx??50)+'% '+(i.fy??30)+'%':''}"><small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p><small>${new Date(i.at).toLocaleDateString([],{dateStyle:'medium'})}</small></p></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),feat=qs('#feat'),lat=qs('#lat');
  if(!nl&&!feat&&!lat)return;
  const items=await load();if(!items)return;
  const hero=qs('.hero');
  if(hero&&items.length){
    const pool=items.filter(i=>i.hero),hs=(pool.length?pool:items).slice(0,5),box=hero.querySelector('.w>div');
    box.innerHTML=hs.map((i,k)=>`<div class="slide"${k?' hidden':''}><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><a class="btn" href="/story/${i.id}">Read full story</a></div>`).join('')+'<div id="dots">'+hs.map((_,k)=>`<button aria-label="Story ${k+1}"${k?'':' class="on"'}></button>`).join('')+'</div>';
    hero.querySelector('aside').innerHTML='<h2>Top stories</h2>'+items.slice(0,4).map(i=>`<a href="/story/${i.id}">${esc(i.title)}</a>`).join('');
    const sl=[...box.querySelectorAll('.slide')],dt=[...box.querySelectorAll('#dots button')];let k=0,tm;
    const show=j=>{k=j;sl.forEach((s,x)=>s.hidden=x!==j);dt.forEach((d,x)=>d.className=x===j?'on':'');const i=hs[j];hero.style.backgroundPosition=(i.fx??50)+'% '+(i.fy??25)+'%';hero.style.setProperty('--img','linear-gradient(90deg,#071827 30%,#07182755)'+(i.img?`,url(/api/img/${i.id})`:''))};
    const run=()=>{clearInterval(tm);if(hs.length>1)tm=setInterval(()=>show((k+1)%hs.length),6000)};
    dt.forEach((d,x)=>d.onclick=()=>{show(x);run()});hero.onmouseenter=()=>clearInterval(tm);hero.onmouseleave=run;show(0);run();
  }
  if(items.length){
    if(feat)feat.innerHTML=items.slice(0,5).map(card).join('');
    if(lat){lat.children[0].outerHTML=card(items[0]);lat.children[1].innerHTML=items.slice(1,10).map(card).join('')}
  }
  if(nl){
    const lim=+nl.dataset.limit||999,show=l=>nl.innerHTML=l.slice(0,lim).map(card).join('')||'<p>No stories found.</p>';
    if(items.length)show(items);
    const q=qs('#nq');let t;
    const q0=new URLSearchParams(location.search).get('q');if(q&&q0){q.value=q0;const r=await load(q0);if(r)show(r)}
    if(q)q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const r=await load(q.value.trim());if(r)show(r)},250)};
  }
})();
