const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),qs=s=>document.querySelector(s);
const pos=i=>(i.fx??50)+'% '+(i.fy??30)+'%';
const when=i=>{const h=Math.floor((Date.now()-i.at)/36e5);return h<1?'Just now':h<24?h+(h===1?' hr ago':' hrs ago'):new Date(i.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const pic=i=>`<div class="ph" style="${i.img?'--img:url(/api/img/'+i.id+');background-position:'+pos(i):''}">`;
const meta=i=>`${when(i)}${i.read?' · '+i.read+' min read':''}`;
const card=i=>`<a class="card" href="/story/${i.id}">${pic(i)}<small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p class="meta"><small>${meta(i)}</small></p></a>`;
const row=i=>`<a class="row" href="/story/${i.id}">${i.img&&i.imgOk?pic(i)+'</div>':''}<div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><small>${esc(i.category)} • ${meta(i)}${i.author?' • '+esc(i.author):''}</small><em class="rfs">Read full story ›</em></div></a>`;
// Homepage top block: 1 big story and up to 3 next ones. A story with no picture becomes a text card.
const shot=(i,first)=>i.img&&i.imgOk?`<img src="/api/img/${i.id}" alt="" width="640" height="360" style="object-position:${pos(i)}"${first?' fetchpriority="high"':' loading="lazy"'}>`:'';
const lead=i=>`<a class="lead1${i.img&&i.imgOk?'':' txt'}" href="/story/${i.id}">${shot(i,true)}<span class="tx"><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><em>${meta(i)}</em></span></a>`;
const mini=i=>`<a class="mini${i.img&&i.imgOk?'':' txt'}" href="/story/${i.id}">${shot(i)}<span><small>${esc(i.category)}</small><h3>${esc(i.title)}</h3><em>${meta(i)}</em></span></a>`;
const tops=list=>'<div class="th"><h2>Top stories</h2><a href="/latest">All news →</a></div>' + lead(list[0])+(list.length>1?`<div class="side">${list.slice(1).map(mini).join('')}</div>`:'');
function pick(all){
  const titles=new Set(),items=all.filter(i=>{const k=i.title.toLowerCase().replace(/[^a-z0-9]/g,'');return !titles.has(k)&&titles.add(k)}).sort((a,b)=>b.at-a.at);
  const first=items.find(i=>i.hero)||items[0],others=items.filter(i=>i!==first);
  const next=[...others].sort((a,b)=>(!!b.feat)-(!!a.feat)||(a.feat?(a.order||99)-(b.order||99):0)||b.at-a.at).slice(0,3);
  const rest=others.filter(i=>!next.includes(i));
  return{items,top:first?[first,...next]:[],latest:rest.slice(0,6)};
}
async function load(q){try{return(await(await fetch('/api/news'+(q?'?q='+encodeURIComponent(q):''))).json()).items}catch{return null}}
(async()=>{
  const nl=qs('#nl'),nfeat=qs('#nfeat'),lat=qs('#lat'),top=qs('#tops');
  if(!(nl||lat||top))return;
  const all=await load();if(!all)return;
  const chosen=pick(all),items=chosen.items;
  const used=new Set([...chosen.top,...chosen.latest].map(i=>i.id)),take=(list,n)=>{const r=list.filter(i=>!used.has(i.id)).slice(0,n);r.forEach(i=>used.add(i.id));return r};
  if(top&&items.length){top.innerHTML=tops(chosen.top);top.dataset.n=chosen.top.length}
  if(items.length){
    if(lat){lat.closest('section').hidden=!chosen.latest.length;lat.innerHTML=chosen.latest.map(row).join('')}
    const box=qs('#topics');
    if(box){
      const blocks=[['Analysis',/analysis|opinion/i],['Pakistan',/pakistan/i],['India',/\bindia/i],['Leagues',/league|\bipl\b|\bpsl\b|\bbbl\b|big bash/i]]
        .map(([name,re])=>[name,take(items.filter(i=>re.test(i.category+' '+i.title)),3)]).filter(([,list])=>list.length);
      box.innerHTML=blocks.map(([name,list])=>`<div><h3>${name}</h3>${list.map(i=>`<a href="/story/${i.id}">${esc(i.title)}</a>`).join('')}</div>`).join('');
      box.closest('section').hidden=blocks.reduce((n,[,list])=>n+list.length,0)<3;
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
