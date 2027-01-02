// Match predictions, kept on this device
(async()=>{const list=document.getElementById('fzl'),score=document.getElementById('fzs'),KEY='fzPicks';
const e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let picks={};try{picks=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let all;try{all=(await(await fetch('/api/all')).json()).data||[]}catch{list.textContent='Matches cannot be loaded right now. Please try again.';return}
const started=m=>m.matchStarted||m.matchEnded||Date.parse(m.dateTimeGMT+'Z')<=Date.now();
const draw=()=>{
  const two=all.filter(m=>(m.teams||[]).length===2),open=two.filter(m=>!started(m)).sort((a,b)=>String(a.dateTimeGMT).localeCompare(b.dateTimeGMT)).slice(0,30);
  const mine=two.filter(m=>started(m)&&picks[m.id]);
  let right=0,done=0;for(const m of mine){const w=m.teams.find(t=>String(m.status).startsWith(t+' won'));if(m.matchEnded&&w){done++;if(picks[m.id].w===w)right++}}
  score.innerHTML=`<div><b>${open.filter(m=>picks[m.id]).length}</b>open picks</div><div><b>${right}/${done}</b>correct winners</div><div><b>${done?Math.round(right*100/done)+'%':'–'}</b>success rate</div>`;
  const row=(m,k,label,choices,lock)=>`<p>${label}</p><div class="fzo">${choices.map(c=>`<button type="button" data-id="${e(m.id)}" data-k="${k}" data-v="${e(c)}" class="${picks[m.id]?.[k]===c?'on':''}" ${lock?'disabled':''}>${e(c)}</button>`).join('')}</div>`;
  const card=(m,lock)=>`<article class="card"><small>${e(m.name)}</small><h3>${e(m.teams[0])} v ${e(m.teams[1])}</h3><small>${e(lock?m.status:new Date(m.dateTimeGMT+'Z').toLocaleString())}</small>${row(m,'w','Who will win?',m.teams,lock)}${row(m,'t','Who wins the toss?',m.teams,lock)}${row(m,'c','How confident are you?',['Just a hunch','Fairly sure','Certain'],lock)}</article>`;
  list.innerHTML=(open.map(m=>card(m,false)).join('')||'<p class="card">No upcoming matches are listed right now.</p>')+(mine.length?'<h2>Your locked picks</h2>'+mine.map(m=>card(m,true)).join(''):'');
};
list.onclick=ev=>{const b=ev.target.closest('button[data-id]');if(!b)return;const m=all.find(x=>x.id===b.dataset.id);if(!m||started(m)){draw();return}(picks[m.id]??={})[b.dataset.k]=b.dataset.v;try{localStorage.setItem(KEY,JSON.stringify(picks))}catch{}draw()};
draw()})();
