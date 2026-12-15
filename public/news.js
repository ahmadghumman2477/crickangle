const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const card=i=>`<a class="card" href="/story/${i.id}"><div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+')':''}"><small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p><small>${new Date(i.at).toLocaleDateString([],{dateStyle:'medium'})}</small></p></a>`;
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),feat=qs('#feat'),lat=qs('#lat');
  if(!nl&&!feat&&!lat)return;
  const items=await load();if(!items)return;
  if(items.length){
    if(feat)feat.innerHTML=items.slice(0,5).map(card).join('');
    if(lat){lat.children[0].outerHTML=card(items[0]);lat.children[1].innerHTML=items.slice(1,10).map(card).join('')}
  }
  if(nl){
    const lim=+nl.dataset.limit||999,show=l=>nl.innerHTML=l.slice(0,lim).map(card).join('')||'<p>No stories found.</p>';
    if(items.length)show(items);
    const q=qs('#nq');let t;
    if(q)q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const r=await load(q.value.trim());if(r)show(r)},250)};
  }
})();
