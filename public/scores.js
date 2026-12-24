const out=document.getElementById('out'),note=document.getElementById('note');
const e=mEsc;
const table=(h,rows)=>`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${e(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const bar=document.createElement('div');bar.className='chips';out.before(bar);
const NATIONS=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|united states( of america)?|usa|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|united arab emirates|uae|papua new guinea|italy)( women)?( under[- ]?19| u19| a)?( women)?$/i;
const LEAGUE=/premier league|super league|big bash|t20 league|league t20|\bsa20\b|\bilt20\b|the hundred|super smash|major league|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc)\b/i;
const intl=x=>!LEAGUE.test(x.name)&&(/\bicc\b|world cup|asia cup|champions trophy|tour of|tri[- ]?(series|nation)/i.test(x.name)||(x.teams?.length&&x.teams.every(t=>NATIONS.test(t.trim()))));
const women=x=>/women/i.test(x.name+(x.teams||[]).join());
const FILTERS={All:()=>true,"Int'l":intl,T20:x=>x.matchType==='t20'||/t20/i.test(x.name),ODI:x=>x.matchType==='odi'||/\bodi\b/i.test(x.name),Test:x=>x.matchType==='test'||/\btest\b/i.test(x.name),Men:x=>!women(x),Women:women,Domestic:x=>!intl(x)&&!LEAGUE.test(x.name),Leagues:x=>LEAGUE.test(x.name)};
let filter='All';
const params=new URLSearchParams(location.search),team=params.get('team'),only=params.get('series');
function drawList(list){
  const render=()=>{
    bar.innerHTML=Object.keys(FILTERS).map(f=>`<button class="${f===filter?'on':''}">${f}</button>`).join('')+(only?`<a class="btn" href="/fixtures${location.hash}">${e(only)} ✕</a>`:'');
    bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.textContent;render()});
    const groups=new Map();
    for(const m of list.filter(FILTERS[filter])){const k=mParts(m).series;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
    document.getElementById('list').innerHTML=[...groups].map(([k,v])=>`<div class="series"><h3>${e(k)}</h3><div class="mgrid">${v.map(matchCard).join('')}</div></div>`).join('')||'<p>No matches in this group right now.</p>';
  };render();
}
const getJson=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch{return null}};
const grid=l=>`<div class="mgrid">${l.map(matchCard).join('')}</div>`;
const series=l=>`<div class="grid">${l.map(s=>`<a class="card" href="#series=${e(s.id)}"><h3>${e(s.name)}</h3><p>${e(s.startDate)} to ${e(s.endDate)}</p></a>`).join('')}</div>`;
async function teamView(){
  const [all,ev]=await Promise.all([getJson('/api/all'),getJson('/api/events')]),t=team.toLowerCase();
  const mine=(all?.data||[]).filter(m=>(m.teams||[]).some(x=>[t,t+' women'].includes(x.toLowerCase())));
  const tours=(ev?.data||[]).filter(s=>new RegExp('\\b'+t+'\\b','i').test(s.name||''));
  const block=(title,l)=>l.length?`<div class="head"><h2>${title}</h2></div>${grid(l)}`:'';
  return `<div class="head"><h2>${e(team)}</h2><a href="/fixtures#schedule">All teams ›</a></div>`+
    block('Live',mine.filter(isLive))+block('Upcoming',mine.filter(isUpcoming).sort((x,y)=>_mt(x)-_mt(y)))+block('Recent results',mine.filter(m=>m.matchEnded).sort((x,y)=>_mt(y)-_mt(x)))+
    (tours.length?`<div class="head"><h2>Series and tours</h2></div><p class="hint">Tap a series to see its full schedule.</p>${series(tours)}`:'')+
    (mine.length||tours.length?'':`<p>Our free data feed has no ${e(team)} fixtures listed at the moment. <a href="/fixtures#events">Browse all series</a>.</p>`);
}
async function seriesView(){
  const sid=params.get('sid')||'';
  const [all,full]=await Promise.all([getJson('/api/all'),/^[0-9a-f-]{36}$/i.test(sid)?getJson('/api/series?id='+sid):null]);
  const byId=new Map((full?.data?.matchList||[]).map(m=>[m.id,{...m,series_id:sid}]));
  for(const m of all?.data||[])if(byId.has(m.id)||mParts(m).series===only)byId.set(m.id,{series_id:sid,...m});
  const list=[...byId.values()],by=(a,b)=>_mt(a)-_mt(b),block=(t,l)=>l.length?`<div class="head"><h2>${t}</h2></div>${grid(l)}`:'';
  return `<div class="head"><h2>${e(full?.data?.info?.name||only)}</h2><a href="/fixtures#schedule">All matches ›</a></div>`+
    block('Live',list.filter(isLive).sort(by))+block('Upcoming',list.filter(m=>!m.matchEnded&&!isLive(m)&&_mt(m)>Date.now()-36e5).sort(by))+block('Results',list.filter(m=>m.matchEnded).sort((a,b)=>by(b,a)))+
    (list.length?'':'<p>No matches from this series are listed right now.</p>');
}
async function toursView(){
  const j=await getJson('/api/tours');
  if(!j?.items?.length)return '<p>The international tour list is unavailable right now. Please try again later.</p>';
  const months=new Map();
  for(const t of j.items){const k=new Date(t.start).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});if(!months.has(k))months.set(k,[]);months.get(k).push(t)}
  const one=t=>`<a class="card tour" href="#tour=${encodeURIComponent(t.key)}"><small>${e(t.date)}${t.women?' · Women':''}</small><h3>${flag(t.away)}${e(t.away)} <i>tour of</i> ${flag(t.home)}${e(t.home)}</h3><p>${t.games.map(g=>`<span>${g.n} ${e(g.f)}${g.n>1?'s':''}${g.r?' <b>'+e(g.r)+'</b>':''}</span>`).join('')}</p></a>`;
  return '<div class="head"><h2>International tours</h2></div>'+[...months].map(([k,v])=>`<div class="series"><h3>${e(k)}</h3><div class="grid">${v.map(one).join('')}</div></div>`).join('')+
    '<p><small>Tap a tour to see its matches. The date shown is when the tour starts.</small></p>';
}
async function tourView(k){
  const [j,all]=await Promise.all([getJson('/api/tour?k='+encodeURIComponent(k)),getJson('/api/all')]);
  if(!j?.tour)return '<p>This tour is no longer listed. <a href="#tours">All tours</a></p>';
  const t=j.tour,side=n=>n.toLowerCase().replace(/ women$/,''),pair=[side(t.home),side(t.away)].sort().join('|');
  const now=(all?.data||[]).filter(m=>(m.teams||[]).map(side).sort().join('|')===pair&&women(m)===t.women&&_mt(m)>t.start-3*864e5&&_mt(m)<t.start+75*864e5).sort((a,b)=>_mt(a)-_mt(b));
  const row=x=>`<div class="card fx"><small>${e([x.label,x.date,x.time&&x.time+' local'].filter(Boolean).join(' · '))}</small><p>${flag(x.team1)}<b>${e(x.team1)}</b> <span>${e(x.score1)}</span></p><p>${flag(x.team2)}<b>${e(x.team2)}</b> <span>${e(x.score2)}</span></p>${x.result?`<p class="mc-res">${e(x.result)}</p>`:''}<small>${e(x.venue)}</small></div>`;
  return `<div class="head"><h2>${e(t.away)} tour of ${e(t.home)}${t.women?' (Women)':''}</h2><a href="#tours">All tours ›</a></div><p class="hint">${e(t.games.map(g=>g.n+' '+g.f+(g.n>1?'s':'')).join(', '))} · starts ${e(t.date)}</p>`+
    (now.length?`<div class="head"><h2>Scores</h2></div>${grid(now)}`:'')+
    (j.matches?.length?`<div class="head"><h2>Match schedule</h2></div><div class="mgrid">${j.matches.map(row).join('')}</div>`:'<p class="note">Match dates for this tour are not listed yet. Please check again later.</p>');
}
async function cardView(id){
  const [all,card]=await Promise.all([getJson('/api/all'),/^[0-9a-f-]{36}$/i.test(id)?getJson('/api/card?id='+id):null]);
  const m=(all?.data||[]).find(x=>x.id===id),d=card?.data,inns=d?.scorecard||[];
  if(!m&&!d)return '<p>This match is no longer in the feed.</p>';
  return (m?`<div class="matchhead">${matchCard(m)}</div>`:`<div class="series"><h3>${e(d.name)}</h3><p class="mc-res">${e(d.status)}</p></div>`)+
    (inns.length?inns.map(i=>`<h3>${e(i.inning)}</h3>`+table(['Batter','R','B','4s','6s'],(i.batting||[]).map(b=>[b.batsman?.name,b.r,b.b,b['4s'],b['6s']]))+table(['Bowler','O','M','R','W'],(i.bowling||[]).map(b=>[b.bowler?.name,b.o,b.m,b.r,b.w]))).join('')
    :`<p class="note">${m&&!m.matchStarted&&!m.matchEnded?'The scorecard appears here after the match starts.':'The full batting and bowling card is not available for this match. The latest score is shown above.'}</p>`);
}
async function show(){
  let [tab,...rest]=(location.hash.slice(1)||'live').split('='),id=rest.join('=')||undefined;
  if(tab==='upcoming')tab='schedule';
  const teamPage=team&&!['card','series'].includes(tab);
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===(tab==='tour'?'tours':tab)?'on':'');
  document.querySelector('.maintabs').hidden=!!teamPage;
  note.hidden=tab!=='live'||teamPage||!!only;out.textContent='Loading…';bar.innerHTML='';
  const here=location.hash,all=['live','schedule','results'].includes(tab);
  try{
    if(teamPage){out.innerHTML=await teamView();return}
    if(tab==='tour'){const h=await tourView(decodeURIComponent(id||''));if(here===location.hash)out.innerHTML=h;return}
    if(tab==='tours'){const h=await toursView();if(here===location.hash)out.innerHTML=h;return}
    if(only&&all){const h=await seriesView();if(here===location.hash)out.innerHTML=h;return}
    if(tab==='card'){const h=await cardView(id||'');if(here===location.hash)out.innerHTML=h;return}
    const res=await fetch(`/api/${all?'all':tab}${id?'?id='+encodeURIComponent(id):''}`),j=await res.json();
    if(here!==location.hash)return;
    if(!res.ok)throw 0;
    const d=j.data;let h='',list;
    if(tab==='events')h=series(d);
    else if(tab==='series')h=`<h2>${e(d.info?.name)}</h2>`+grid(d.matchList||[]);
    else{
      list=d.filter(m=>tab==='live'?isLive(m):tab==='results'?!!m.matchEnded:isUpcoming(m)).filter(m=>!only||mParts(m).series===only)
        .sort((x,y)=>tab==='schedule'?_mt(x)-_mt(y):imp(y)-imp(x)||_mt(y)-_mt(x));
      h='<div id="list"></div>';
    }
    out.innerHTML=(h||'<p>Nothing to show right now.</p>')+`<p><small>Data checked ${new Date(j.at||Date.now()).toLocaleTimeString()}${j.stale?' (older saved data)':''}</small></p>`;
    if(list)drawList(list);
  }catch{out.innerHTML='<p>Scores are unavailable right now. The free daily limit may be used up. Please try again later.</p>';}
}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(only||team)location.href='/fixtures#'+b.dataset.t;else location.hash=b.dataset.t});
addEventListener('hashchange',show);show();
