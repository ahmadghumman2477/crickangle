const out=document.getElementById('out'),note=document.getElementById('note')||{};
const e=mEsc;
const table=(h,rows)=>`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${e(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const bar=document.getElementById('filters');
const NATIONS=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|united states( of america)?|usa|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|united arab emirates|uae|papua new guinea|italy)( women)?( under[- ]?19| u19| a)?( women)?$/i;
const LEAGUE=/premier league|super league|big bash|t20 league|league t20|\bsa20\b|\bilt20\b|the hundred|super smash|major league|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc)\b/i;
const intl=x=>!LEAGUE.test(x.name)&&(/\bicc\b|world cup|asia cup|champions trophy|tour of|tri[- ]?(series|nation)/i.test(x.name)||(x.teams?.length&&x.teams.every(t=>NATIONS.test(t.trim()))));
const women=x=>/women/i.test(x.name+(x.teams||[]).join());
// Three groups of filters that can be combined, for example T20 + Men + Leagues
const GROUPS={Show:{All:x=>!women(x),International:x=>intl(x)&&!women(x),League:x=>LEAGUE.test(x.name)&&!women(x),Domestic:x=>!intl(x)&&!LEAGUE.test(x.name)&&!women(x),Women:women}};
const picked={Show:'All'};
const passes=m=>Object.entries(GROUPS).every(([g,o])=>o[picked[g]](m));
const filtering=()=>Object.values(picked).some(v=>v!=='All');
const params=new URLSearchParams(location.search),team=params.get('team'),only=params.get('series');
function drawFilters(redraw){
  bar.innerHTML=Object.entries(GROUPS).map(([g,o])=>`<div class="fg" role="group" aria-label="${g}"><span>${g}</span>${Object.keys(o).map(f=>`<button type="button" data-g="${g}" class="${picked[g]===f?'on':''}" aria-pressed="${picked[g]===f}">${f}</button>`).join('')}</div>`).join('')+(only?`<a class="btn" href="/fixtures${location.hash}">${e(only)} ✕</a>`:'');
  bar.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{picked[b.dataset.g]=b.textContent;drawFilters(redraw);redraw()});
}
const zone=()=>{try{return new Intl.DateTimeFormat('en-GB',{timeZoneName:'short'}).formatToParts(new Date()).find(p=>p.type==='timeZoneName').value}catch{return 'your time'}};
// Compact list grouped by series
function line(m){
  const live=isLive(m),done=!!m.matchEnded,p=mParts(m),sc=mScores(m),card='#card='+encodeURIComponent(m.id);
  const meta=[p.desc,m.venue].filter(Boolean).join(' • ');
  return `<article class="cl" data-href="/fixtures${card}">${meta?`<small>${e(meta)}</small>`:''}${batOrder(m,sc).filter(i=>i<(m.teams||[]).length).map(i=>{const n=m.teams[i],x=sc[i]||{},r=(live||done)&&!(x.r==='0/0'&&!x.o)?[x.p,x.r,x.o&&'('+x.o.replace(' ov','')+')'].filter(Boolean).join(' '):'';return `<p>${mBadge(m,n)}<span>${e(n)}</span><b>${e(r)}</b></p>`}).join('')}
<em class="${live?'live':done?'res':'up'}">${e(live||done?mStatus(m,live?'live':'res')||(live?'Match in progress':'Result'):mWhen(m)+' ('+zone()+')')}</em><nav><a href="${card}">${live?'Live score':done?'Scorecard':'Match info'}</a></nav></article>`;
}
function grouped(el,list,size=8){
  const groups=new Map();
  for(const m of list){const k=mParts(m).series;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
  let shown=size;const all=[...groups];
  const draw=()=>{
    el.innerHTML=all.slice(0,shown).map(([k,v])=>`<section class="cg"><h3>${k==='Other matches'?e(k):`<a href="/fixtures?series=${encodeURIComponent(k)}#schedule">${e(k)}<i>›</i></a>`}</h3>${v.slice(0,12).map(line).join('')}</section>`).join('')||`<p class="empty">No matches ${filtering()?'for this filter':'here'} right now.</p>`;
    if(all.length>shown){el.insertAdjacentHTML('beforeend','<p class="center"><button type="button" class="more-btn">Load more</button></p>');el.querySelector('.more-btn').onclick=()=>{shown+=size;draw()}}
  };draw();
}
function crr(m){
  const s=(m.score||[]).at(-1);if(!s||!s.o)return '';
  const o=Math.floor(s.o),balls=o*6+Math.round((s.o-o)*10);
  return balls?'Current run rate '+(s.r*6/balls).toFixed(2):'';
}
function featured(m){
  const live=isLive(m),p=mParts(m),sc=mScores(m),card='/fixtures#card='+encodeURIComponent(m.id);
  const sched=p.series==='Other matches'?'':`/fixtures?series=${encodeURIComponent(p.series)}${/^[0-9a-f-]{36}$/i.test(m.series_id||'')?'&sid='+m.series_id:''}#schedule`;
  return `<div class="feature"><article class="fmatch"><header><h2>${e(p.series==='Other matches'?'Featured match':p.series)}</h2>${sched?`<a href="${e(sched)}">View tournament ›</a>`:''}</header>
<div class="fbody"><p class="fmeta"><span class="st ${live?'live':'up'}">${live?'Live':'Upcoming'}</span><span>${e([p.desc,m.venue].filter(Boolean).join(' • '))}</span></p>
${(m.teams||[]).slice(0,2).map((n,i)=>`<div class="fteam"><span>${mBadge(m,n)}<b>${e(n)}</b></span><span class="fscore">${live?`<strong>${e(sc[i]?.r||'')}</strong>${sc[i]?.o?`<small>${e(sc[i].o)}</small>`:''}`:''}</span></div>`).join('')}
<p class="fsit">${e(mStatus(m,live?'live':'up')||(live?'Match in progress':''))}${live&&crr(m)?`<span>${crr(m)}</span>`:''}</p>${live?'':`<p class="fwhen">${e(mWhen(m))} (${e(zone())})</p>`}
<nav><a class="btn" href="${e(card)}">${live?'Scorecard':'Match info'}</a>${sched?`<a href="${e(sched)}">Schedule</a>`:''}</nav></div></article>
<a class="wc promo" href="/world-cup-2027" id="fpromo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a4 4 0 004 4M17 6h3v1a4 4 0 01-4 4M12 14v4M8 21h8M9 18h6"/></svg><small>ICC tournament</small><b>Men’s Cricket World Cup <i>2027</i></b><span>South Africa, Zimbabwe and Namibia · 2 October to 21 November 2027</span><em>Learn more →</em></a></div>`;
}
const upCard=m=>{
  const d=new Date(_mt(m)),p=mParts(m),fmt=String(m.matchType||(m.name.match(/T20I?|ODI|Test/i)||[''])[0]).toUpperCase();
  return `<a class="upc" href="/fixtures#card=${encodeURIComponent(m.id)}"><time datetime="${d.toISOString()}"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB',{month:'short'})}</span></time><div>${(m.teams||[]).slice(0,2).map(n=>`<p>${mBadge(m,n)}<b>${e(n)}</b></p>`).join('')}<small>${e([p.desc,p.series!=='Other matches'&&p.series,fmt].filter(Boolean).join(' • '))}</small>${m.venue?`<small>${e(m.venue)}</small>`:''}<small class="at">${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})} ${e(zone())}</small></div></a>`;
};
function liveView(data){
  const draw=()=>{
    const list=data.filter(passes),live=list.filter(isLive).sort((a,b)=>imp(b)-imp(a)||_mt(b)-_mt(a));
    const view=out.querySelector('#view'),show=live.length?live:list.filter(isUpcoming).sort((a,b)=>_mt(a)-_mt(b)).slice(0,8);
    view.innerHTML=(live.length?'':'<p class="empty">No match is live right now. Coming up next:</p>')+'<div id="list"></div>';
    grouped(view.querySelector('#list'),show);
  };
  drawFilters(draw);draw();
}
function drawList(list){
  const render=()=>grouped(out.querySelector('#list'),list.filter(passes));
  drawFilters(render);render();
}
const getJson=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch{return null}};
const grid=l=>`<div class="mgrid">${l.map(matchCard).join('')}</div>`;
const sDate=(d,y)=>{const t=new Date(/^\d{4}-/.test(d)?d:d+' '+y);return isNaN(t)?e(d):t.toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const sFlags=n=>{const T=['South Africa','New Zealand','West Indies','Sri Lanka','Australia','England','India','Pakistan','Bangladesh','Afghanistan','Ireland','Zimbabwe','Namibia','Nepal','Netherlands','Scotland'];let f=T.filter(t=>new RegExp('\\b'+t+'\\b').test(n)).sort((x,y)=>n.indexOf(x)-n.indexOf(y)).slice(0,2);if(/ tour of /.test(n))f.reverse();if(/Ashes/i.test(n))f=['England','Australia'];return f.map(t=>flag(t))};
const series=l=>`<div class="grid">${l.map(s=>{const y=String(s.startDate).slice(0,4);return `<a class="card sr" href="#series=${e(s.id)}"><span class="fs">${sFlags(String(s.name))[0]||''}</span><div><h3>${e(s.name)}</h3><p>${sDate(String(s.startDate),y)} – ${sDate(String(s.endDate),y)} ${/^\d{4}$/.test(y)?y:''}</p></div><span class="fs">${sFlags(String(s.name))[1]||''}</span></a>`}).join('')}</div>`;
const tourCard=t=>`<a class="card tour" href="#tour=${encodeURIComponent(t.key)}"><small>${e(t.date)}${t.women?' · Women':''}</small><h3>${flag(t.away)}${e(t.away)} <i>tour of</i> ${flag(t.home)}${e(t.home)}</h3><p>${t.games.map(g=>`<span>${g.n} ${e(g.f)}${g.n>1?'s':''}${g.r?' <b>'+e(g.r)+'</b>':''}</span>`).join('')}</p></a>`;
async function teamView(){
  const [all,ev,tr]=await Promise.all([getJson('/api/all'),getJson('/api/events'),getJson('/api/tours')]),t=team.toLowerCase();
  const visits=(tr?.items||[]).filter(x=>[x.home,x.away].some(n=>n.toLowerCase()===t)&&x.start>Date.now()-30*864e5);
  const mine=(all?.data||[]).filter(m=>(m.teams||[]).some(x=>[t,t+' women'].includes(x.toLowerCase())));
  const tours=(ev?.data||[]).filter(s=>new RegExp('\\b'+t+'\\b','i').test(s.name||''));
  const block=(title,l)=>l.length?`<div class="head"><h2>${title}</h2></div>${grid(l)}`:'';
  return `<div class="head"><h2>${e(team)}</h2><a href="/fixtures#schedule">All teams ›</a></div>`+
    block('Live',mine.filter(isLive))+block('Upcoming',mine.filter(isUpcoming).sort((x,y)=>_mt(x)-_mt(y)))+block('Recent results',mine.filter(m=>m.matchEnded).sort((x,y)=>_mt(y)-_mt(x)))+
    (visits.length?`<div class="head"><h2>International tours</h2></div><div class="grid">${visits.map(tourCard).join('')}</div>`:'')+
    (tours.length?`<div class="head"><h2>Series</h2></div><p class="hint">Tap a series to see its full schedule.</p>${series(tours)}`:'')+
    (mine.length||tours.length||visits.length?'':`<p>Our free data feed has no ${e(team)} fixtures listed at the moment. <a href="/fixtures#events">Browse all series</a>.</p>`);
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
  return '<div class="head"><h2>International tours</h2></div>'+[...months].map(([k,v])=>`<div class="series"><h3>${e(k)}</h3><div class="grid">${v.map(tourCard).join('')}</div></div>`).join('')+
    '<p><small>Tap a tour to see its matches. The date shown is when the tour starts.</small></p>';
}
async function tourView(k){
  const [j,all]=await Promise.all([getJson('/api/tour?k='+encodeURIComponent(k)),getJson('/api/all')]);
  if(!j?.tour)return '<p>This tour is no longer listed. <a href="#tours">All tours</a></p>';
  const t=j.tour,side=n=>n.toLowerCase().replace(/ women$/,''),pair=[side(t.home),side(t.away)].sort().join('|');
  const now=(all?.data||[]).filter(m=>(m.teams||[]).map(side).sort().join('|')===pair&&women(m)===t.women&&_mt(m)>t.start-3*864e5&&_mt(m)<t.start+75*864e5).sort((a,b)=>_mt(a)-_mt(b));
  const row=x=>`<div class="card fx"><small>${e([x.label,x.date,x.time&&x.time+' local'].filter(Boolean).join(' · '))}</small>${[[x.team1,x.score1],[x.team2,x.score2]].map(([t,r])=>mRow(t,r||'','',flag(t))).join('')}${x.result?`<p class="mc-res">${e(x.result)}</p>`:''}<small>${e(x.venue)}</small></div>`;
  return `<div class="head"><h2>${e(t.away)} tour of ${e(t.home)}${t.women?' (Women)':''}</h2><a href="#tours">All tours ›</a></div><p class="hint">${e(t.games.map(g=>g.n+' '+g.f+(g.n>1?'s':'')).join(', '))} · starts ${e(t.date)}</p>`+
    (now.length?`<div class="head"><h2>Scores</h2></div>${grid(now)}`:'')+
    (j.matches?.length?`<div class="head"><h2>Match schedule</h2></div><div class="mgrid">${j.matches.map(row).join('')}</div>`:'<p class="note">Match dates for this tour are not listed yet. Please check again later.</p>');
}
async function cardView(id){
  const all=await getJson('/api/all');
  const m=(all?.data||[]).find(x=>x.id===id);let d=null,info=m;
  if(!info&&id.startsWith('ss-')){d=await ssCard(id.slice(3));info=d}
  if(!info)return '<p class="note">This match could not be loaded. <a href="/fixtures">Back to all matches</a></p>';
  // SportScore detail (read straight from the visitor's browser) is preferred when it has a scorecard
  const slug=(m?.link||'').match(/cricket\/match\/([a-z0-9-]+)/)?.[1]||(id.startsWith('ss-')?id.slice(3):'');
  const ss=slug?(d&&id.startsWith('ss-')?d:await ssCard(slug,m)):null;
  if(ss){d=ss;info=ss}else if(/^[0-9a-f-]{36}$/i.test(id)){const card=await getJson('/api/card?id='+id);if(card?.data){d=card.data;info=d}}
  const inns=d?.scorecard||[],live=(info.matchStarted??m?.matchStarted)&&!(info.matchEnded??m?.matchEnded),v=x=>e(x??'–'),who=p=>p?.name?`<a href="/players?name=${encodeURIComponent(p.name)}">${e(p.name)}</a>`:'–';
  const score=t=>(info.score||[]).filter(x=>String(x.inning||'').toLowerCase().startsWith(t.toLowerCase())&&!String(x.inning).includes(',')).map(x=>`${x.r??'–'}/${x.w??'–'}`).join(' & ');
  const overs=t=>(info.score||[]).filter(x=>String(x.inning||'').toLowerCase().startsWith(t.toLowerCase())).map(x=>x.o?`(${x.o} ov)`:'').join(' ');
  const table=(head,rows)=>`<div class="scroll"><table class="stats mt"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const sum=i=>{const t=(info.score||[]).find(x=>String(x.inning).toLowerCase()===String(i.inning).toLowerCase());if(!t)return '';const runs=(i.batting||[]).reduce((a,b)=>a+(+b.r||0),0),balls=Math.floor(t.o)*6+Math.round((t.o%1)*10);return `<p class="mc-total"><span>Extras ${t.r>=runs?t.r-runs:'–'}</span><b>Total ${v(t.r)}/${v(t.w)}</b><span>${v(t.o)} overs · Run rate ${balls?(t.r*6/balls).toFixed(2):'–'}</span></p>`};
  const bars=(title,rows)=>{const max=Math.max(1,...rows.map(r=>r[1]));return `<h3>${title}</h3>`+rows.map(([n,x,note])=>`<div class="mc-bar"><span>${n}</span><i><em style="width:${100*x/max}%"></em></i><b>${note}</b></div>`).join('')};
  const stats=inns.map(i=>{const bt=i.batting||[],tot=k=>bt.reduce((a,b)=>a+(+b[k]||0),0),runs=tot('r');return `<div class="card"><h3 class="mc-inn">${e(i.inning||'Innings')}</h3><p>${tot('4s')} fours · ${tot('6s')} sixes · ${runs?Math.round(100*(4*tot('4s')+6*tot('6s'))/runs):0}% of batters’ runs in boundaries</p>`+bars('Runs by batter',bt.filter(b=>+b.r>0).map(b=>[who(b.batsman),+b.r,v(b.r)]))+bars('Wickets by bowler',(i.bowling||[]).map(b=>[who(b.bowler),+b.w||0,`${v(b.w)}/${v(b.r)}`]))+'</div>'}).join('');
  const full=inns.map((i,n)=>`${n?'</div>':''}<div data-inn="${n}"><h3 class="mc-inn">${e(i.inning||'Innings')}</h3>`+table(['Batter','R','B','4s','6s','SR'],(i.batting||[]).map(b=>[`${who(b.batsman)}<small${/not out|batting/i.test(b['dismissal-text']||b.dismissal||'')?' class="no"':''}>${e(b['dismissal-text']||b.dismissal||'')}</small>`,`<b>${v(b.r)}</b>`,v(b.b),v(b['4s']),v(b['6s']),v(b.sr)]))+sum(i)+table(['Bowler','O','M','R','W','NB','WD','Econ'],(i.bowling||[]).map(b=>[who(b.bowler),v(b.o),v(b.m),v(b.r),`<b>${v(b.w)}</b>`,v(b.nb),v(b.wd),v(b.eco)]))).join('')+(inns.length?'</div>':'');
  const pick=inns.length>1?`<div class="mc-inns">${inns.map((i,n)=>`<button type="button" data-go="${n}">${e(i.inning||'Innings '+(n+1))}</button>`).join('')}</div>`:'';
  const best=inns.map(i=>{const bat=[...(i.batting||[])].sort((x,y)=>(y.r||0)-(x.r||0)).slice(0,3),bowl=[...(i.bowling||[])].sort((x,y)=>(y.w||0)-(x.w||0)||(x.r||0)-(y.r||0)).slice(0,3);
    return `<div class="card"><h3>${e(i.inning||'Innings')}</h3>${bat.map(b=>`<p>${who(b.batsman)} <b>${v(b.r)}</b> <small>off ${v(b.b)}</small></p>`).join('')}<hr>${bowl.map(b=>`<p>${who(b.bowler)} <b>${v(b.w)}/${v(b.r)}</b> <small>in ${v(b.o)} overs</small></p>`).join('')}</div>`}).join('');
  const none='<p class="note">The batting and bowling card is not available for this match from our score feed.</p>';
  const facts=[['Status',info.status],['Toss',d?.tossWinner&&`${d.tossWinner} chose to ${d.tossChoice||''}`],['Format',info.matchType?.toUpperCase()],['Venue',info.venue],['Date',info.date]].filter(x=>x[1]);
  return `<section class="mc-head">${live?'<span class="live">● LIVE</span>':''}<p>${e(info.name)}</p>${(info.teams||[]).map(t=>mRow(t,score(t),overs(t),typeof flag==='function'?flag(t):'')).join('')}<p class="mc-status">${e(info.status)}</p></section>
  <div class="mc-tabs" onclick="const b=event.target.closest('[data-p]');if(!b)return;this.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));this.parentElement.querySelectorAll('[data-pane]').forEach(x=>x.hidden=x.dataset.pane!==b.dataset.p);window.mcTab=b.dataset.p"><button type="button" class="on" data-p="s">Summary</button><button type="button" data-p="c">Scorecard</button><button type="button" data-p="t">Statistics</button><button type="button" data-p="i">Match info</button></div>
  <div data-pane="s">${best?'<div class="mc-best">'+best+'</div>':none}</div><div data-pane="c" hidden>${pick}${full||none}</div><div data-pane="t" hidden>${stats||none}</div><div data-pane="i" hidden><div class="card">${facts.map(([k,x])=>`<p><b>${k}:</b> ${e(x)}</p>`).join('')}</div></div>
  ${ss?'<p class="ss-credit"><a href="https://sportscore.com/" rel="dofollow" target="_blank">Powered by SportScore</a></p>':''}`;
}
// Stories beside an open match: linked ones first, then ones naming a team
async function related(id){
  const main=document.getElementById('main');let box=document.getElementById('rel');
  if(!box){box=document.createElement('aside');box.id='rel';out.after(box)}
  box.innerHTML='';main.classList.toggle('iscard',!!id);if(!id)return;
  const [all,news]=await Promise.all([getJson('/api/all'),getJson('/api/news')]),m=(all?.data||[]).find(x=>x.id===id);
  if(!m||location.hash!=='#card='+encodeURIComponent(id)&&location.hash!=='#card='+id)return;
  const t=m.teams||[],pair=[...t].sort().join('|').toLowerCase(),items=(news?.items||[]).filter(i=>!i.draft);
  const linked=items.filter(i=>String(i.match||'').split('|').sort().join('|').toLowerCase()===pair),named=items.filter(i=>!linked.includes(i)&&t.some(n=>i.title.toLowerCase().includes(n.toLowerCase())));
  const list=[...linked,...named].slice(0,6);
  if(list.length)box.innerHTML='<h2>Related stories</h2>'+list.map(i=>`<a href="/story/${e(i.id)}">${i.img&&i.imgOk?`<img src="/api/img/${e(i.id)}" alt="" loading="lazy">`:''}<span>${e(i.title)}</span></a>`).join('');
}
// An open match gets tabs that cover its own tournament only
async function seriesBar(id){
  document.getElementById('sbar')?.remove();document.getElementById('spane')?.remove();out.hidden=false;document.getElementById('rel')?.removeAttribute('hidden');
  const head=document.querySelector('.maintabs');head.hidden=!!id;if(!id)return;
  const got=await Promise.all(['all','schedule','results'].map(k=>getJson('/api/'+k))),all=[...new Map(got.flatMap(r=>r?.data||[]).reverse().map(x=>[x.id,x])).values()],m=all.find(x=>x.id===decodeURIComponent(id));
  if(!location.hash.startsWith('#card=')||document.getElementById('sbar'))return;
  if(!m||mParts(m).series==='Other matches'){head.hidden=false;return}
  const key=x=>mParts(x).series.replace(/\s*\d{4}(-\d{2,4})?/g,'').trim().toLowerCase(),list=all.filter(x=>key(x)===key(m));
  const done=list.filter(x=>x.matchEnded).sort((a,b)=>_mt(b)-_mt(a)),next=list.filter(x=>!x.matchEnded).sort((a,b)=>_mt(a)-_mt(b));
  const rows={};for(const x of done)for(const t of x.teams||[]){const r=rows[t]||={p:0,w:0,l:0,o:0};r.p++;const s=String(x.status);if(s.startsWith(t+' won'))r.w++;else if((x.teams||[]).some(u=>s.startsWith(u+' won')))r.l++;else r.o++}
  const table=Object.entries(rows).sort((a,b)=>(b[1].w*2+b[1].o)-(a[1].w*2+a[1].o)||a[1].l-b[1].l);
  const note=`<p class="note">Counted from ${done.length} completed match${done.length===1?'':'es'} in our score feed. It may not be the full official table.</p>`;
  const totals=done.flatMap(x=>mScores(x).map((v,i)=>({t:x.teams[i],r:parseInt(v.r,10),s:v.r}))).filter(v=>v.r>0).sort((a,b)=>b.r-a.r).slice(0,5);
  const cards=l=>l.length?`<section class="cg">${l.map(line).join('')}</section>`:'<p class="empty">No matches to show yet.</p>';
  const panes={Scorecard:null,Schedule:()=>cards(next),Results:()=>cards(done),Table:()=>table.length?`${note}<div class="card scroll"><table class="stats stab"><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>Other</th><th>Pts</th></tr>${table.map(([t,r])=>`<tr><td>${e(t)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${r.o}</td><td>${r.w*2+r.o}</td></tr>`).join('')}</table></div>`:'<p class="empty">No results yet.</p>',
    Stats:()=>totals.length?`<h3>Highest team totals in recent results</h3><div class="card">${totals.map(v=>`<p><b>${e(v.s)}</b> ${e(v.t)}</p>`).join('')}</div>`:'<p class="empty">No stats yet.</p>'};
  const bar=document.createElement('div'),pane=document.createElement('div');bar.id='sbar';pane.id='spane';
  bar.innerHTML=`<h2>${e(mParts(m).series)}</h2><div class="wtc-tabs">${Object.keys(panes).map(t=>`<button type="button">${t}</button>`).join('')}</div>`;
  out.before(bar);out.after(pane);
  const btns=[...bar.querySelectorAll('button')];
  const pick=i=>{const draw=Object.values(panes)[i];btns.forEach((b,j)=>b.classList.toggle('on',i===j));out.hidden=!!draw;document.getElementById('rel')?.toggleAttribute('hidden',!!draw);pane.innerHTML=draw?draw():''};
  btns.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);
  wikiTables(mParts(m).series).then(w=>{if(!w)return;const src=`<p class="note">Source: <a href="${w.url}" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA). Updates may lag.</p>`;
    if(w.points)panes.Table=()=>w.points+src;if(w.fixtures.length){const old=panes.Schedule;panes.Schedule=()=>old()+`<h3>Full season schedule</h3><div class="fxl">${w.fixtures.map(x=>`<div class="card">${x.map(y=>`<span>${e(y)}</span>`).join('')}</div>`).join('')}</div>`+src}
    if(w.stats.length){const feed=panes.Stats;panes.Stats=()=>{const l=[...w.stats,{name:'Team totals',html:feed()}];setTimeout(()=>{const t=[...pane.querySelectorAll('.stt button')],b=[...pane.querySelectorAll('.stb')],go=i=>{b.forEach((x,j)=>x.hidden=i!==j);t.forEach((x,j)=>x.classList.toggle('on',i===j))};t.forEach((x,i)=>x.onclick=()=>go(i));if(t.length)go(0)});return `<div class="wtc-tabs stt">${l.map(x=>`<button type="button">${x.name}</button>`).join('')}</div>${l.map(x=>`<div class="stb">${x.html}</div>`).join('')}`+src}}const on=btns.findIndex(b=>b.classList.contains('on'));if(on>0)pick(on)});
  out.onclick=ev=>{if(document.getElementById('sbar')&&ev.target.closest('a[href$="#schedule"]')){ev.preventDefault();pick(1)}};
}
// Official-style points table and player stats from the season's Wikipedia page
async function wikiTables(series){
  const year=series.match(/\d{4}(-\d{2})?/)?.[0]?.replace('-','–');if(!year)return null;
  const api='https://en.wikipedia.org/w/api.php?format=json&origin=*&',name=series.replace(/\s*\d{4}(-\d{2,4})?/g,'').trim();
  try{const f=await(await fetch(api+'action=query&list=search&srlimit=5&srsearch='+encodeURIComponent(year+' '+name+' season'))).json();
    const hit=f.query.search.find(x=>x.title.includes(year)&&x.title.toLowerCase().includes(name.toLowerCase()));if(!hit)return null;
    const j=await(await fetch(api+'action=parse&prop=text&redirects=1&page='+encodeURIComponent(hit.title))).json(),doc=new DOMParser().parseFromString(j.parse.text['*'],'text/html');
    const clean=t=>`<div class="card scroll"><table class="stats stab">${[...t.rows].slice(0,16).map(r=>`<tr>${[...r.cells].map(c=>{c.querySelectorAll('sup,style').forEach(x=>x.remove());return `<${c.tagName.toLowerCase()} colspan="${c.colSpan}" rowspan="${c.rowSpan}">${e(c.textContent.trim())}</${c.tagName.toLowerCase()}>`}).join('')}</tr>`).join('')}</table></div>`;
    const tables=[...doc.querySelectorAll('table.wikitable')],head=t=>t.rows[0]?.textContent||'',points=tables.find(t=>/NRR/.test(head(t))),stats=tables.filter(t=>/Runs|Wickets|Wkts/.test(head(t))&&/Player/.test(head(t))).slice(0,2);
    return{url:'https://en.wikipedia.org/wiki/'+encodeURIComponent(hit.title),points:points&&clean(points),stats:stats.map(t=>({name:/Wickets|Wkts/.test(head(t))?'Most wickets':'Most runs',html:clean(t)})),fixtures:[...doc.querySelectorAll('.vevent')].map(v=>[...v.querySelectorAll('td,th')].map(c=>c.textContent.replace(/\[.*?\]/g,'').trim()).filter(x=>x&&x.length<90).slice(0,6)).filter(x=>x.length>1)}}catch{return null}
}
async function show(quiet){
  let [tab,...rest]=(location.hash.slice(1)||'live').split('='),id=rest.join('=')||undefined;
  if(tab==='upcoming')tab='schedule';
  const teamPage=team&&!['card','series'].includes(tab);
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===(tab==='tour'?'tours':tab)?'on':'');
  document.querySelector('.maintabs').hidden=!!teamPage;
    if(quiet!==true){out.textContent='Loading…';bar.innerHTML=''}
  if(quiet!==true){related(tab==='card'?id:'');seriesBar(tab==='card'?id:'')}
  if(tab==='icc'){bar.innerHTML='';const page=await fetch('/icc-events').then(r=>r.ok?r.text():'').catch(()=>''),t=new DOMParser().parseFromString(page,'text/html').querySelector('main .card');if(t)hostFlags(t);if(location.hash==='#icc')out.innerHTML=t?t.outerHTML:'<p class="empty">ICC events could not load. Please try again.</p>';return}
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
    const d=j.data,checked=`<p class="checked"><small>Data checked ${new Date(j.at||Date.now()).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}${j.stale?' (older saved data)':''}</small></p>`;
    if(tab==='live'){out.innerHTML='<div id="view"></div>'+checked;liveView(d);return}
    if(tab==='events'){out.innerHTML=(d.length?series(d):'<p class="empty">No series are listed right now.</p>')+checked;return}
    if(tab==='series'){out.innerHTML=`<h2>${e(d.info?.name)}</h2>`+grid(d.matchList||[])+checked;return}
    const list=d.filter(m=>tab==='results'?!!m.matchEnded:isUpcoming(m)).sort((x,y)=>tab==='schedule'?_mt(x)-_mt(y):_mt(y)-_mt(x)||imp(y)-imp(x));
    out.innerHTML='<div id="list"></div>'+checked;
    drawList(list);
  }catch{if(quiet!==true)out.innerHTML='<p class="empty">Scores are unavailable right now. The free daily limit may be used up. Please try again later.</p>';}
}
// The live tab updates itself; the server's saved copy keeps provider calls within limits
setInterval(()=>{if(!document.hidden&&['','#live'].includes(location.hash)&&!team&&!only)show(true)},45000);
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(only||team)location.href='/fixtures#'+b.dataset.t;else location.hash=b.dataset.t});
addEventListener('hashchange',()=>show());show();

// Match page: refresh only the match panel, keep the tab, innings and scroll position
(()=>{let busy=false,last=0,inn=null,match='';
const panel=()=>document.querySelector('.mc-head')?.parentElement,id=()=>(location.hash.split('/')[1]||new URLSearchParams(location.search).get('id')||'');
function apply(){const p=panel();if(!p)return;if(match!==id()){match=id();inn=null;window.mcTab='s'}
  if(window.mcTab&&!p.querySelector(`.mc-tabs .on[data-p="${window.mcTab}"]`))p.querySelector(`.mc-tabs [data-p="${window.mcTab}"]`)?.click();
  const all=p.querySelectorAll('[data-inn]');if(all.length>1){if(inn===null||inn>=all.length)inn=all.length-1;all.forEach(x=>x.hidden=+x.dataset.inn!==inn);p.querySelectorAll('[data-go]').forEach(x=>x.classList.toggle('on',+x.dataset.go===inn))}}
async function refresh(btn){const p=panel();if(!p||busy)return;busy=true;const key=id();if(btn)btn.textContent='Updating…';
  try{const h=await cardView(key);if(key===id()&&h.includes('mc-head')&&panel()===p){const y=scrollY;p.innerHTML=h;apply();scrollTo(0,y)}else if(btn)btn.textContent='Retry'}catch{if(btn)btn.textContent='Retry'}busy=false;last=Date.now()}
document.addEventListener('click',ev=>{const r=ev.target.closest('[data-refresh]');if(r)refresh(r);const g=ev.target.closest('[data-go]');if(g){inn=+g.dataset.go;apply()}});
new MutationObserver(apply).observe(document.body,{childList:true,subtree:true});
setInterval(()=>{if(!document.hidden&&document.querySelector('.mc-head .live')&&Date.now()-last>55000)refresh()},60000)})();

async function ssCard(slug,m){
  try{const j=await(await fetch('https://sportscore.com/api/widget/match/?sport=cricket&slug='+encodeURIComponent(slug))).json(),x=j.match,list=x?.scorecard?.innings||[];
    if(!list.length)return null;
    // the address only names the two teams, so reject a different meeting of the same sides
    const g=m?.dateTimeGMT,when=Date.parse(g?(/Z|\+/.test(g)?g:g+'Z'):m?.date);
    if(when&&Math.abs(Date.parse(x.time)-when)>6*864e5)return null;
    const used={home:0,away:0},score=[],scorecard=[];
    for(const i of list){
      const side=['home','away'].find(k=>(x[k+'_innings']||[])[used[k]]?.runs===i.batting_runs)||['home','away'].filter(k=>(x[k+'_innings']||[])[used[k]]).sort((a,b)=>Math.abs(x[a+'_innings'][used[a]].runs-i.batting_runs)-Math.abs(x[b+'_innings'][used[b]].runs-i.batting_runs))[0]||(used.home<=used.away?'home':'away');
      const info=(x[side+'_innings']||[])[used[side]]||{},n=++used[side],name=`${x[side]} Inning ${n}`;
      const out=(i.batting||[]).filter(b=>b.out).length;
      score.push({inning:name,r:info.runs??i.batting_runs,w:Math.max(info.wickets||0,out),o:info.overs});
      scorecard.push({inning:name,
        batting:(i.batting||[]).map(b=>({batsman:{name:b.name},'dismissal-text':b.dismissal,r:b.runs,b:b.balls,'4s':b.fours,'6s':b.sixes,sr:b.sr})),
        bowling:(i.bowling||[]).map(b=>({bowler:{name:b.name},o:b.overs,m:b.maidens,r:b.runs,w:b.wickets,eco:b.econ}))});
    }
    return{name:`${x.home} vs ${x.away}, ${x.competition}`,teams:[x.home,x.away],status:x.result_text||x.status_text,matchStarted:x.status!=='upcoming',matchEnded:!['live','upcoming'].includes(x.status),date:String(x.time).slice(0,10),score,scorecard};
  }catch{return null}
}

function hostFlags(root){root.querySelectorAll('td:last-child').forEach(td=>{const f=['South Africa','Zimbabwe','Namibia','Bangladesh','Nepal','England','India','Australia','New Zealand','Pakistan','Sri Lanka','West Indies','Ireland','Scotland','Netherlands'].filter(n=>td.textContent.includes(n)).map(n=>flag(n)).join('');if(f)td.insertAdjacentHTML('afterbegin',`<span class="hf">${f}</span>`)})}
