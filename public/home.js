// Homepage extras: next match, tours, featured player, uploaded photos
(()=>{
  const x=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),el=id=>document.getElementById(id);
  const json=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch{return null}};
  const site=json('/api/site');

  // photos uploaded in the Studio
  site.then(s=>{for(const [k,v] of Object.entries(s?.photos||{}))document.querySelectorAll(`[data-slot="${k}"]`).forEach(n=>{n.style.setProperty('--photo',`url(/api/img/slot-${k}?v=${v})`);n.classList.add('has-photo')})});

  // next international match
  json('/api/all').then(j=>{
    const next=(j?.data||[]).filter(m=>imp(m)>2&&isUpcoming(m)).sort((a,b)=>_mt(a)-_mt(b))[0],box=el('coming');
    if(!box||!next)return;
    box.href='/fixtures#card='+encodeURIComponent(next.id);
    box.innerHTML=`<h4>Coming up</h4><div class="vs">${next.teams.slice(0,2).map(t=>`<span>${mBadge(next,t)}<b>${x(t)}</b></span>`).join('<i>vs</i>')}</div><p>${x(mWhen(next))}</p><p><small>${x(mParts(next).desc||mParts(next).series)}</small></p>`;
  });

  // upcoming tours: one large, the rest as rows
  json('/api/tours').then(j=>{
    const box=el('ntl');if(!box)return;
    const list=(j?.items||[]).filter(t=>t.start>Date.now()-10*864e5).slice(0,5);
    if(!list.length){box.innerHTML='<p>The tour list is unavailable right now.</p>';return}
    const url=t=>'/fixtures#tour='+encodeURIComponent(t.key),games=t=>t.games.map(g=>g.n+' '+g.f+(g.n>1?'s':'')).join(', '),name=t=>`${t.away} tour of ${t.home}${t.women?' (Women)':''}`;
    list.push(...list.splice(0,Math.floor(Date.now()/18e4)%list.length));
    const f=list[0];
    box.innerHTML=`<a class="ftour" href="${url(f)}" data-slot="tours"><span class="flags">${flag(f.away)}${flag(f.home)}</span><b>${x(name(f))}</b><span>Starts ${x(f.date)} · ${x(games(f))}</span><em>View series →</em></a>`+
      list.slice(1).map(t=>`<a class="trow2" href="${url(t)}">${flag(t.away)}<b>${x(name(t))}</b><small>${x(games(t))}</small><time>${x(t.date)}</time></a>`).join('')+
      '<a class="all" href="/fixtures#tours">Explore the full international schedule →</a>';
    site.then(s=>{const own='pg-t-'+(f.away+' '+f.home+(f.women?' women':'')).toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,38),k=s?.photos?.[own]?own:'tours',v=s?.photos?.[k],n=box.querySelector('.ftour');if(v){n.style.setProperty('--photo',`url(/api/img/slot-${k}?v=${v})`);n.classList.add('has-photo')}});
  });

  // featured player with Test / ODI / T20I tabs
  const card=el('pfeat');if(!card)return;
  let ticket=0;
  async function show(name,search){
    const mine=++ticket;card.innerHTML='<p>Loading player…</p>';
    try{
      let title=name;
      if(search){const r=await call('action=query&list=search&srlimit=1&srsearch='+encodeURIComponent(name+' hastemplate:"Infobox cricketer"'));title=r.query.search[0]?.title;
        if(!title){if(mine===ticket)card.innerHTML='<p>No cricketer found with that name.</p>';return}}
      const j=await call('action=parse&prop=wikitext&redirects=1&page='+encodeURIComponent(title)),f=infobox(j.parse.wikitext['*']),s=await site;
      if(mine!==ticket)return;
      const cols=f?[1,2,3,4].filter(i=>/test|odi|one day|t20i|twenty20 int/i.test(plain(f['column'+i]))&&plain(f['matches'+i])):[];
      if(!cols.length){card.innerHTML='<p>No international figures are listed for this player.</p>';return}
      const full=(plain(f.name)||j.parse.title).replace(/ \(.*\)/,''),country=plain(f.country);
      const key='pg-p-'+full.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,38),d=await site,v=d?.photos?.[key];
      const photo=v?`<img src="/api/img/slot-${key}?v=${v}" alt="${x(full)}">`:`<span class="initials">${x(full.split(' ').map(w=>w[0]).slice(0,2).join(''))}</span>`;
      card.innerHTML=`<div class="pimg">${photo}</div><div class="pinfo">${country?`<small class="tag">${x(country)}</small>`:''}<h3>${x(full)}</h3><div class="seg">${cols.map((c,i)=>`<button type="button" data-c="${c}" class="${i?'':'on'}">${x(plain(f['column'+c]))}</button>`).join('')}</div><dl></dl><a href="/players?q=${encodeURIComponent(j.parse.title.replace(/ \(.*\)/,''))}">View full profile →</a></div>`;
      const draw=c=>{card.querySelector('dl').innerHTML=[['Matches','matches'],['Runs','runs'],['Average','bat avg'],['100s / 50s','100s/50s'],['Wickets','wickets']].map(([l,k])=>[l,plain(f[k+c])]).filter(v=>v[1]).slice(0,5).map(([l,v])=>`<div><dd>${x(v)}</dd><dt>${l}</dt></div>`).join('')};
      card.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{card.querySelectorAll('[data-c]').forEach(o=>o.classList.toggle('on',o===b));draw(b.dataset.c)});
      draw(cols[0]);
    }catch{if(mine===ticket)card.innerHTML='<p>Player figures could not be loaded. <a href="/players">Try the player page</a>.</p>'}
  }
  el('hpform').onsubmit=e=>{e.preventDefault();const q=el('hpq').value.trim();if(q)show(q,true)};
  const STARS=['Babar Azam','Virat Kohli','MS Dhoni','Joe Root','Steve Smith','Rohit Sharma','Ben Stokes','Kane Williamson','Jasprit Bumrah','Pat Cummins','Shaheen Afridi','Rashid Khan'];
  let wk=[];site.then(s=>wk=s?.week||[]);
  const star=()=>wk[new Date().getDay()]?.player||STARS[Math.floor(Date.now()/72e5)%STARS.length];let now=star();show(now,true);setInterval(()=>{if(star()!==now){now=star();show(now,true)}},60000);
})();
