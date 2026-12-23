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
const team=new URLSearchParams(location.search).get('team');
function drawList(list){
  const render=()=>{
    bar.innerHTML=Object.keys(FILTERS).map(f=>`<button class="${f===filter?'on':''}">${f}</button>`).join('')+(team?`<a class="btn" href="/fixtures${location.hash}">${e(team)} ✕</a>`:'');
    bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.textContent;render()});
    const groups=new Map();
    for(const m of list.filter(FILTERS[filter])){const k=mParts(m).series;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
    document.getElementById('list').innerHTML=[...groups].map(([k,v])=>`<div class="series"><h3>${e(k)}</h3><div class="mgrid">${v.map(matchCard).join('')}</div></div>`).join('')||'<p>No matches in this group right now.</p>';
  };render();
}
async function show(){
  let [tab,id]=(location.hash.slice(1)||'live').split('=');
  if(tab==='upcoming')tab='schedule';
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===tab?'on':'');
  note.hidden=tab!=='live';out.textContent='Loading…';bar.innerHTML='';
  const here=location.hash,all=['live','schedule','results'].includes(tab);
  try{
    const res=await fetch(`/api/${all?'all':tab}${id?'?id='+encodeURIComponent(id):''}`),j=await res.json();
    if(here!==location.hash)return;
    if(!res.ok)throw 0;
    const d=j.data;let h='',list;
    if(tab==='events')h=`<div class="grid">${d.map(s=>`<a class="card" href="#series=${e(s.id)}"><h3>${e(s.name)}</h3><p>${e(s.startDate)} to ${e(s.endDate)}</p></a>`).join('')}</div>`;
    else if(tab==='series')h=`<h2>${e(d.info?.name)}</h2><div class="mgrid">${(d.matchList||[]).map(matchCard).join('')}</div>`;
    else if(tab==='card')h=`<div class="series"><h3>${e(d.name)}</h3><p class="mc-res">${e(d.status)}</p></div>`+(d.scorecard||[]).map(i=>`<h3>${e(i.inning)}</h3>`+table(['Batter','R','B','4s','6s'],(i.batting||[]).map(b=>[b.batsman?.name,b.r,b.b,b['4s'],b['6s']]))+table(['Bowler','O','M','R','W'],(i.bowling||[]).map(b=>[b.bowler?.name,b.o,b.m,b.r,b.w]))).join('');
    else{
      list=d.filter(m=>tab==='live'?isLive(m):tab==='results'?!!m.matchEnded:isUpcoming(m)).filter(m=>!team||(m.teams||[]).some(t=>t.toLowerCase()===team.toLowerCase()))
        .sort((x,y)=>tab==='schedule'?_mt(x)-_mt(y):imp(y)-imp(x)||_mt(y)-_mt(x));
      h='<div id="list"></div>';
    }
    out.innerHTML=(h||'<p>Nothing to show right now.</p>')+`<p><small>Data checked ${new Date(j.at||Date.now()).toLocaleTimeString()}${j.stale?' (older saved data)':''}</small></p>`;
    if(list)drawList(list);
  }catch{out.innerHTML='<p>Scores are unavailable right now. The free daily limit may be used up. Please try again later.</p>';}
}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>location.hash=b.dataset.t);
addEventListener('hashchange',show);show();
