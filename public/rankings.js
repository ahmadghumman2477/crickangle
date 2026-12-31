const box=document.getElementById('rk');
if(box){
const limit=+box.dataset.limit||0,e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FM={Men:[['test','Test'],['odi','ODI'],['t20i','T20I']],Women:[['odi','ODI'],['t20i','T20I']]};
const CATS={team:'Teams',bat:'Batters',bowl:'Bowlers',all:'All-rounders'};
const ICC='<a href="https://www.icc-cricket.com/rankings" target="_blank" rel="noopener">official ICC rankings</a>';
const fl=n=>typeof flag==='function'&&n?flag(n):'';
const cache={};
const get=u=>cache[u]||(cache[u]=fetch(u).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d)delete cache[u];return d}));
const teams=(g,f)=>get('/api/rankings?f='+g.toLowerCase()+'-'+f),players=g=>get('/api/player-rankings?g='+g.toLowerCase());
const qp=new URLSearchParams(location.search);
let g=qp.get('g')==='women'?'Women':'Men',f=box.dataset.f||qp.get('f')||'odi',cat='team',sideF=f,sideC='bat',ticket=0;
const tabs=(name,list,on)=>`<div class="seg" role="group">${list.map(([k,v])=>`<button type="button" data-${name}="${k}" class="${k===on?'on':''}" aria-pressed="${k===on}">${v}</button>`).join('')}</div>`;
const teamTable=(list,full)=>`<div class="scroll"><table class="rtable"><thead><tr><th>Pos</th><th>Team</th>${full?'<th class="wide">Matches</th>'+(list.some(t=>t.points)?'<th class="wide">Points</th>':''):''}<th>Rating</th></tr></thead><tbody>${list.map(t=>`<tr><td><b class="pos">${t.pos}</b></td><td>${fl(t.team)}<span>${e(t.team)}</span></td>${full?`<td class="wide">${e(t.matches)}</td>`+(list.some(x=>x.points)?`<td class="wide">${e(t.points)}</td>`:''):''}<td><strong>${e(t.rating)}</strong></td></tr>`).join('')}</tbody></table></div>`;
const playerTable=list=>`<div class="scroll"><table class="rtable"><thead><tr><th>Pos</th><th>Player</th><th>Rating</th></tr></thead><tbody>${list.map(p=>`<tr><td><b class="pos">${p.pos}</b></td><td>${fl(p.country)}<span><a href="/players?q=${encodeURIComponent(p.name)}">${e(p.name)}</a>${p.country?`<small>${e(p.country)}</small>`:''}</span></td><td><strong>${e(p.rating)}</strong></td></tr>`).join('')}</tbody></table></div>`;
const none=what=>`<p class="empty">${what} rankings are unavailable right now. See the ${ICC}.</p>`;

// Small table used on the homepage
async function compact(){
  box.innerHTML=tabs('g',[['Men','Men'],['Women','Women']],g)+' '+tabs('f',FM[g],f)+'<div id="rt">Loading…</div>';
  wire(compact);
  const mine=++ticket,d=await teams(g,f);if(mine!==ticket)return;
  document.getElementById('rt').innerHTML=d?teamTable(d.teams.slice(0,limit),false)+`<p><small>Source: <a href="https://en.wikipedia.org/wiki/ICC_${g==='Men'?'Men':'Women'}%27s_${f==='test'?'Test':g==='Men'?f==='odi'?'ODI':'T20I':'ODI_and_T20I'}_Team_Rankings" target="_blank" rel="noopener">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)${d.date?' · updated '+e(d.date):''}. <a href="/rankings">View all rankings</a></small></p>`:none('Team');
}
function wire(redraw){
  box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{g=b.dataset.g;if(!FM[g].some(x=>x[0]===f))f='odi';if(!FM[g].some(x=>x[0]===sideF))sideF=f;redraw()});
  box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{f=b.dataset.f;sideF=f;redraw()});
  box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;redraw()});
  box.querySelectorAll('[data-sf]').forEach(b=>b.onclick=()=>{sideF=b.dataset.sf;redraw()});
  box.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{sideC=b.dataset.sc;redraw()});
}
async function full(){
  const mine=++ticket,label=FM[g].find(x=>x[0]===f)[1];
  if(!box.firstChild)box.innerHTML='<p>Loading rankings…</p>';
  const [t,p]=await Promise.all([teams(g,f),players(g)]);if(mine!==ticket)return;
  const tb=p?.tables||{},has=c=>FM[g].some(([k])=>tb[c+'-'+k]);
  const cats=Object.entries(CATS).filter(([k])=>k==='team'||has(k));
  if(!cats.some(c=>c[0]===cat))cat='team';
  const top=(kind,name,country,rating)=>`<a class="hl" href="${kind==='No. 1 team'?(g==='Men'?'/teams/'+name.toLowerCase().replace(/ /g,'-'):'/rankings?g=women'):'/players?name='+encodeURIComponent(name)}"><small>${kind}</small><div>${fl(country)}<b>${e(name)}</b></div><span>${label} rating ${e(rating)}</span></a>`;
  const high=[t?.teams?.[0]&&top('No. 1 team',t.teams[0].team,t.teams[0].team,t.teams[0].rating),
    ...[['bat','No. 1 batter'],['bowl','No. 1 bowler'],['all','No. 1 all-rounder']].map(([c,n])=>{const x=tb[c+'-'+f]?.[0];return x&&top(n,x.name,x.country,x.rating)})].filter(Boolean);
  const date=cat==='team'?t?.date:p?.date;
  const main=cat==='team'?(t?teamTable(t.teams,true):none('Team')):(tb[cat+'-'+f]?playerTable(tb[cat+'-'+f]):none(label+' '+CATS[cat].toLowerCase()));
  let side='';
  if(cat==='team'){
    const sc=['bat','bowl','all'].filter(has);
    if(sc.length){if(!sc.includes(sideC))sideC=sc[0];const list=tb[sideC+'-'+sideF];
      side=`<aside class="rpanel"><h2>Player rankings</h2>${tabs('sf',FM[g],sideF)}${tabs('sc',sc.map(c=>[c,CATS[c]]),sideC)}${list?playerTable(list.slice(0,10)):'<p class="empty">Not available for this format.</p>'}</aside>`}
  }else if(t)side=`<aside class="rpanel"><h2>${label} teams</h2>${teamTable(t.teams.slice(0,5),false)}<button type="button" class="more-btn" data-c="team">Full team table</button></aside>`;
  box.innerHTML=`<div class="rfilters">${tabs('g',[['Men','Men'],['Women','Women']],g)}${cats.length>1?tabs('c',cats,cat):''}${tabs('f',FM[g],f)}</div>
${high.length?`<div class="hls">${high.join('')}</div>`:''}
<div class="rgrid${side?'':' one'}"><section class="rmain"><div class="rhead"><h2>${g}’s ${label} ${CATS[cat].toLowerCase()==='teams'?'team':CATS[cat].toLowerCase()} rankings</h2>${date?`<small>Last updated ${e(date)}</small>`:''}</div>${main}</section>${side}</div>
<div class="rinfo">${cat==='team'&&t?`<div><b>${t.teams.length}</b><span>ranked teams</span></div>`:''}<div><b>${label}</b><span>${g}’s format shown</span></div><details><summary>How rankings work</summary><p>Teams and players earn rating points from international matches. A win or a strong performance against higher ranked opposition counts for more, and recent matches carry more weight than old ones. The ICC publishes the official tables and updates them as series finish.</p></details><div><b>Source of these tables</b><span>Wikipedia (CC BY-SA 4.0), loaded when you open the page. Confirm with the ${ICC}.</span></div></div>`;
  wire(full);
}
limit?compact():full();}
