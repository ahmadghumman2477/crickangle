const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const pos=i=>(i.fx??50)+'% '+(i.fy??30)+'%';
const card=i=>`<a class="card" href="/story/${i.id}"><div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+pos(i):''}"><small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p><small>${new Date(i.at).toLocaleDateString([],{dateStyle:'medium'})}</small></p></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),feat=qs('#feat'),lat=qs('#lat'),hero=qs('.hero'),mos=qs('.mosaic');
  if(!(nl||feat||lat||hero||mos))return;
  const items=await load();if(!items)return;
  if(hero&&items.length){
    const pool=items.filter(i=>i.hero),hs=(pool.length?pool:items).slice(0,5),box=hero.querySelector('.w>div'),D=4000;
    hero.style.setProperty('--img','none');
    let hp=hero.querySelector('.hp');if(!hp){hp=document.createElement('div');hp.className='hp';hero.prepend(hp)}
    box.innerHTML=hs.map((i,k)=>`<div class="slide"${k?' hidden':''}><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><a class="btn" href="/story/${i.id}">Read full story</a></div>`).join('')+'<div id="bars">'+hs.map((_,k)=>`<button aria-label="Story ${k+1}"><i></i></button>`).join('')+'</div>';
    hero.querySelector('aside').innerHTML='<h2>Top stories</h2>'+items.slice(0,4).map(i=>`<a href="/story/${i.id}">${esc(i.title)}</a>`).join('');
    const sl=[...box.querySelectorAll('.slide')],bt=[...box.querySelectorAll('#bars button')];let k=0,tm;
    const show=j=>{k=j;sl.forEach((s,x)=>s.hidden=x!==j);bt.forEach(b=>b.className='');void box.offsetWidth;bt.forEach((b,x)=>b.className=x<j?'done':x===j?'on':'');const i=hs[j];hp.style.backgroundImage=i.img?'url(/api/img/'+i.id+')':'none';hp.style.backgroundPosition=pos(i);hp.classList.remove('z');void hp.offsetWidth;hp.classList.add('z')};
    const run=()=>{clearTimeout(tm);if(hs.length>1)tm=setTimeout(()=>{show((k+1)%hs.length);run()},D)};
    bt.forEach((b,x)=>b.onclick=()=>{show(x);run()});
    hero.onmouseenter=()=>{clearTimeout(tm);hero.classList.add('paused')};hero.onmouseleave=()=>{hero.classList.remove('paused');show(k);run()};
    show(0);run();
  }
  if(items.length){
    if(feat){const fl=items.filter(i=>i.feat);feat.innerHTML=(fl.length?fl:items).slice(0,5).map(card).join('')}
    if(lat){lat.children[0].outerHTML=card(items[0]);lat.children[1].innerHTML=items.slice(1,10).map(card).join('');
      const an=items.find(i=>/predict|analysis/i.test(i.category+' '+i.title));if(an&&lat.children[2])lat.children[2].outerHTML=card(an)}
  }
  if(mos){
    const T=[...mos.children],keys=['prediction','analysis','comparison','player','opinion','stat'],nm=x=>parseInt(String(x).replace(/,/g,''),10);
    const set=(j,o)=>{const t=T[j],a=document.createElement(o.href?'a':'div');a.className=t.className;if(o.href)a.href=o.href;a.innerHTML=`<h3>${esc(o.title)}</h3><p>${esc(o.text)}</p>`;if(o.img)a.style.cssText='--img:linear-gradient(#07182733,#071827d9),url(/api/img/'+o.img.id+');background-position:'+pos(o.img);t.replaceWith(a);T[j]=a};
    [1,3,4].forEach(j=>{const m=items.find(i=>(i.category+' '+i.title+' '+i.summary).toLowerCase().includes(keys[j]));if(m)set(j,{href:'/story/'+m.id,title:T[j].querySelector('h3').textContent,text:m.title,img:m.img?m:null})});
    try{const f=(await(await fetch('/api/predict')).json()).items[0];if(f){const c=f.counts,tt=c[0]+c[1];set(0,{href:'/predictions',title:'Match predictions',text:f.teams[0]+' v '+f.teams[1]+(tt?': '+Math.round(Math.max(c[0],c[1])*100/tt)+'% of fans back '+f.teams[c[0]>=c[1]?0:1]:': cast your prediction')})}}catch{}
    try{const a=(await(await fetch('/api/rankings?f=men-test')).json()).teams;if(a&&a[1])set(2,{href:'/rankings',title:'Team comparisons',text:a[0].team+' ('+a[0].rating+') lead '+a[1].team+' ('+a[1].rating+') in the Test rankings'})}catch{}
    try{const a=(await(await fetch('/api/rankings?f=men-t20i')).json()).teams;if(a&&a[1]){const g=nm(a[0].rating)-nm(a[1].rating);set(5,{href:'/rankings',title:'Statistical insights',text:'T20I rankings: '+a[0].team+' on '+a[0].rating+' points'+(isFinite(g)?', '+g+' clear of '+a[1].team:'')})}}catch{}
  }
  if(nl){
    const lim=+nl.dataset.limit||999,show=l=>nl.innerHTML=l.slice(0,lim).map(card).join('')||'<p>No stories found.</p>';
    if(items.length)show(items);
    const q=qs('#nq');let t;
    const q0=new URLSearchParams(location.search).get('q');if(q&&q0){q.value=q0;const r=await load(q0);if(r)show(r)}
    if(q)q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const r=await load(q.value.trim());if(r)show(r)},250)};
  }
})();
