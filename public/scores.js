const out=document.getElementById('out'),note=document.getElementById('note');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const when=m=>m.dateTimeGMT?new Date(m.dateTimeGMT.replace(/Z?$/,'Z')).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):e(m.date);
const card=(m,live)=>`<a class="card" ${m.link?`href="${e(m.link)}" target="_blank" rel="noopener"`:`href="#card=${e(m.id)}"`}>${live?'<small>● In progress</small>':''}<h3>${flags(m)} ${e(m.name)}</h3>${m.ss?m.teams.map((t,i)=>m.ss[i]?`<div><b>${e(t)}</b> ${e(m.ss[i])}</div>`:'').join(''):''}${(m.score||[]).map(s=>`<div><b>${e(s.inning)}</b> ${e(s.r)}/${e(s.w)} (${e(s.o)})</div>`).join('')}<p>${when(m)}${m.venue?' · '+e(m.venue):''}<br>${e(m.status)}</p></a>`;
const table=(h,rows)=>`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${e(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const bar=document.createElement('div');bar.className='tabs filters';out.before(bar);
let filter='All';
const NATIONS=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|united states( of america)?|usa|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|united arab emirates|uae|papua new guinea|italy)( women)?( under[- ]?19| u19| a)?( women)?$/i;
const LEAGUE=/premier league|super league|big bash|t20 league|league t20|\bsa20\b|\bilt20\b|the hundred|super smash|major league|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc)\b/i;
const INTL=/\bicc\b|world cup|asia cup|champions trophy|tour of|tri[- ]?(series|nation)/i;
const kind=x=>LEAGUE.test(x.name)?'Leagues':INTL.test(x.name)||(x.teams?.length&&x.teams.every(t=>NATIONS.test(t.trim())))?'International':'Domestic';
const num=m=>+((m.name||'').match(/(\d+)(?:st|nd|rd|th) (?:Match|ODI|T20I|Test)/i)||[])[1]||0;
const time=m=>Date.parse((m.dateTimeGMT||m.date||'').replace(/(T[\d:]+)$/,'$1Z'))||0;
function filtered(list,draw){
  const render=()=>{
    bar.innerHTML=['All','International','Domestic','Leagues'].map(f=>`<button class="${f===filter?'on':''}">${f}</button>`).join('');
    bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.textContent;render()});
    const rows=list.filter(x=>filter==='All'||kind(x)===filter);
    body.innerHTML=rows.map(draw).join('')||'<p>Nothing to show in this group right now.</p>';
  };
  const body=document.getElementById('list');render();
}
async function show(){
  const [tab,id]=(location.hash.slice(1)||'live').split('=');
  document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===tab?'on':'');
  note.hidden=!(tab==='live'||tab==='card');
  out.textContent='Loading…';bar.innerHTML='';
  const here=location.hash;
  try{
    const res=await fetch(`/api/${(tab==='live'||tab==='upcoming'||tab==='results')?'all':tab}${id?'?id='+encodeURIComponent(id):''}`),j=await res.json();
    if(here!==location.hash)return;
    if(!res.ok)throw 0;
    let d=j.data;let h='';
    let list,draw;
    if(tab==='events'){list=d;draw=s=>`<a class="card" href="#series=${e(s.id)}"><h3>${e(s.name)}</h3><p>${e(s.startDate)} to ${e(s.endDate)}</p></a>`;h='<div id="list"></div>';}
    else if(tab==='series')h=`<h2>${e(d.info?.name)}</h2>`+(d.matchList||[]).map(m=>card(m)).join('');
    else if(tab==='card')h=`<h2>${e(d.name)}</h2><p>${e(d.status)}</p>`+(d.scorecard||[]).map(i=>`<h3>${e(i.inning)}</h3>`+table(['Batter','R','B','4s','6s'],(i.batting||[]).map(b=>[b.batsman?.name,b.r,b.b,b['4s'],b['6s']]))+table(['Bowler','O','M','R','W'],(i.bowling||[]).map(b=>[b.bowler?.name,b.o,b.m,b.r,b.w]))).join('');
    else{list=d.filter(m=>tab==='live'?isLive(m):tab==='results'?!!m.matchEnded:isUpcoming(m)).sort((x,y)=>tab==='upcoming'?time(x)-time(y)||num(x)-num(y):imp(y)-imp(x)||time(y)-time(x)||num(y)-num(x));draw=m=>card(m,tab==='live');h='<div id="list"></div>';}
    out.innerHTML=(h||'<p>Nothing to show right now.</p>')+`<p><small>Data checked ${new Date(j.at||Date.now()).toLocaleTimeString()}${j.stale?' (older saved data)':''}</small></p>`;
    if(list)filtered(list,draw);
  }catch{out.innerHTML='<p>Scores are unavailable right now. The free daily limit may be used up. Please try again later.</p>';}
}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>location.hash=b.dataset.t);
addEventListener('hashchange',show);show();
