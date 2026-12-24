// One score box design, shared by the homepage and the Fixtures page
const mEsc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function mParts(m){
  const p=String(m.name||'').split(',').map(x=>x.trim()).slice(1);
  const desc=p.length>1&&/match|odi|t20|test|final|group|play|qualifier|eliminator/i.test(p[0])?p.shift():'';
  return{desc,series:p.filter(x=>!/^\d{4}$/.test(x)).join(', ')||'Other matches'};
}
function mBadge(m,n){
  const f=typeof flag==='function'?flag(n):'';if(f)return f;
  return `<span class="badge">${mEsc(n.split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase())}</span>`;
}
function mScores(m){
  const t=m.teams||[];
  if(m.ss)return t.map((_,i)=>({r:m.ss[i]||'',o:''}));
  const all=m.score||[],mine=n=>all.filter(s=>{const x=String(s.inning).toLowerCase();return !x.includes(',')&&x.startsWith(n.toLowerCase())});
  const got=t.map(mine),mixed=all.filter(s=>String(s.inning).includes(','));
  got.forEach((g,i)=>{if(!g.length&&mixed.length)got[i]=[mixed.shift()]});
  return got.map(g=>({r:g.map(s=>`${s.r}/${s.w}`).join(' & '),o:g.length===1&&g[0].o?g[0].o+' ov':''}));
}
function mWhen(m){
  const t=_mt(m);if(!t)return '';
  const d=new Date(t),now=new Date(),same=x=>d.toDateString()===x.toDateString(),tm=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  return (same(now)?'Today':same(new Date(+now+864e5))?'Tomorrow':same(new Date(now-864e5))?'Yesterday':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}))+', '+tm;
}
function mStatus(m,kind){
  const s=String(m.status||'');
  if(kind==='up'){const left=Math.round((_mt(m)-Date.now())/6e4);return left<=0?'Waiting to start':left<720?`Starts in ${left>=60?Math.floor(left/60)+' h ':''}${left%60} min`:'Starts '+mWhen(m)}
  if(/innings/i.test(s)&&/\(/.test(s))return /2nd/i.test(s)?'Second innings in progress':'First innings in progress';
  if(/not started|starts at/i.test(s))return kind==='live'?'In progress':'';
  return s;
}
function matchCard(m){
  const kind=m.matchEnded?'res':isLive(m)?'live':'up',p=mParts(m),sc=mScores(m),st=String(m.status||'').toLowerCase();
  const win=kind==='res'&&/won/.test(st)?(m.teams||[]).findIndex(t=>st.startsWith(t.toLowerCase()+' won')):-1;
  const where=[p.desc,String(m.venue||'').split(',').pop().trim()].filter(Boolean).join(' • ')||p.series;
  const card='/fixtures#card='+encodeURIComponent(m.id);
  const sched=p.series==='Other matches'?'':`/fixtures?series=${encodeURIComponent(p.series)}${/^[0-9a-f-]{36}$/i.test(m.series_id||'')?'&sid='+m.series_id:''}#schedule`;
  const link=`<a href="${mEsc(card)}">${kind==='up'?'Match info':'Scorecard'}</a>`+(m.link?`<a href="${mEsc(m.link)}" target="_blank" rel="noopener">Match centre</a>`:'')+(sched?`<a href="${mEsc(sched)}">Schedule</a>`:'')+(kind==='up'?`<span class="mc-when">${mEsc(mWhen(m))}</span>`:'');
  return `<div class="mc" data-href="${mEsc(card)}"><div class="mc-top"><span class="st ${kind==='live'?'live':kind}">${/abandon|no result/.test(st)?'Abandoned':/postpone/.test(st)?'Postponed':/cancel/.test(st)?'Cancelled':/delay|rain stop/.test(st)&&kind!=='res'?'Delayed':{res:'Result',live:'Live',up:'Upcoming'}[kind]}</span><span>${mEsc(where)}</span></div>`+
  (m.teams||[]).slice(0,2).map((n,i)=>`<div class="mc-team${win>=0&&win!==i?' lose':''}"><span>${mBadge(m,n)}${mEsc(n)}</span><span>${kind==='up'?'':`<small>${sc[i]?.o?'('+mEsc(sc[i].o)+')':''}</small><b>${mEsc(sc[i]?.r||'')}</b>`}</span></div>`).join('')+
  `<p class="mc-res" title="${mEsc(m.status)}">${mEsc(mStatus(m,kind))}</p><div class="mc-foot">${link}</div></div>`;
}
// A tap anywhere on a score box opens its scorecard
document.addEventListener('click',e=>{const box=e.target.closest('.mc[data-href]');if(box&&!e.target.closest('a,button')&&!String(getSelection()))location.href=box.dataset.href});
