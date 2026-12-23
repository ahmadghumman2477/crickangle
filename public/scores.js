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
async function cardView(id){
  const [all,card]=await Promise.all([getJson('/api/all'),/^[0-9a-f-]{36}$/i.test(id)?getJson('/api/card?id='+id):null]);
  const m=(all?.data||[]).find(x=>x.id===id),d=card?.data,inns=d?.scorecard||[];
  if(!m&&!d)return '<p>This match is no longer in the feed.</p>';
  return (m?`<div class="matchhead">${matchCard(m)}</div>`:`<div class="series"><h3>${e(d.name)}</h3><p class="mc-res">${e(d.status)}</p></div>`)+
    (inns.length?inns.map(i=>`<h3>${e(i.inning)}</h3>`+table(['Batter','R','B','4s','6s'],(i.batting||[]).map(b=>[b.batsman?.name,b.r,b.b,b['4s'],b['6s']]))+table(['Bowler','O','M','R','W'],(i.bowling||[]).map(b=>[b.bowler?.name,b.o,b.m,b.r,b.w]))).join('')
    :`<p class="note">The full batting and bowling card is not available from our free data feed for this match. The latest score is shown above.</p>`);
}
async function show(){
  let [tab,id]=(location.hash.slice(1)||'live').split('=');
  if(tab==='upcoming')tab='schedule';
  const teamPage=team&&!['card','series'].includes(tab);
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===tab?'on':'');
  document.querySelector('.maintabs').hidden=!!teamPage;
  note.hidden=tab!=='live'||teamPage;out.textContent='Loading…';bar.innerHTML='';
  const here=location.hash,all=['live','schedule','results'].includes(tab);
  try{
    if(teamPage){out.innerHTML=await teamView();return}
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
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>location.hash=b.dataset.t);
addEventListener('hashchange',show);show();
