// One score box design, shared by the homepage and the Fixtures page
const mEsc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function mParts(m){
  const p=String(m.name||'').split(',').map(x=>x.trim()).slice(1);
  const desc=p.length>1&&/match|odi|t20|test|final|group|play|qualifier|eliminator/i.test(p[0])?p.shift():'';
  return{desc,series:p.filter(x=>!/^\d{4}$/.test(x)).join(', ')||'Other matches'};
}
function mBadge(m,n){
  const f=typeof flag==='function'?flag(n):'';if(f)return f;
  const logo=(m.teamInfo||[]).find(x=>x.name===n)?.img;
  if(logo&&!/icon512/.test(logo))return `<img class="fl logo-t" src="${mEsc(logo)}" alt="" width="24" height="24" loading="lazy">`;
  return `<span class="badge">${mEsc(n.split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase())}</span>`;
}
// Short team names for narrow cards
const MSHORT={'south africa':'RSA','new zealand':'NZ','australia':'AUS','afghanistan':'AFG','bangladesh':'BAN','england':'ENG','india':'IND','ireland':'IRE','pakistan':'PAK','sri lanka':'SL','west indies':'WI','zimbabwe':'ZIM','papua new guinea':'PNG','netherlands':'NED','scotland':'SCO','united arab emirates':'UAE','united states':'USA','namibia':'NAM','nepal':'NEP','oman':'OMA','canada':'CAN'};
function mCode(n){
  const women=/ women$/i.test(n),base=String(n).replace(/ women$/i,''),w=base.split(/\s+/);
  return (MSHORT[base.toLowerCase()]||(w.length>1?w.map(x=>x[0]).join(''):base.slice(0,3)).toUpperCase())+(women?' W':'');
}
// Cricket style: a side that is all out shows "456", not "456/10"
const mClean=s=>String(s??'').replace(/\/10(?!\d)/g,'');
// One team line, used by every score card. sub = overs and earlier innings (second line)
function mRow(name,run,sub,badge,lose){
  return `<div class="mrow${lose?' lose':''}"><span class="mname">${badge}<span class="full">${mEsc(name)}</span><abbr class="code" title="${mEsc(name)}">${mEsc(mCode(name))}</abbr></span><b>${mEsc(mClean(run))}</b>${sub?`<small>${mEsc(mClean(sub))}</small>`:''}</div>`;
}
function mScores(m){
  const t=m.teams||[];
  if(m.ss)return t.map((_,i)=>{const p=String(m.ss[i]||'').split(' & ');return{r:mClean(p.pop()),o:m.ov?.[i]?m.ov[i]+' ov':'',p:mClean(p.join(' & '))}});
  const all=m.score||[],mine=n=>all.filter(s=>{const x=String(s.inning).toLowerCase();return !x.includes(',')&&x.startsWith(n.toLowerCase())});
  const got=t.map(mine),mixed=all.filter(s=>String(s.inning).includes(','));
  got.forEach((g,i)=>{if(!g.length&&mixed.length)got[i]=[mixed.shift()]});
  return got.map(g=>{const v=g.map(s=>mClean(`${s.r}/${s.w}`)),r=v.pop()||'',last=g[g.length-1];return{r,o:last&&last.o?last.o+' ov':'',p:v.join(' & ')}});
}
function mWhen(m){
  const t=_mt(m);if(!t)return '';
  const d=new Date(t),now=new Date(),same=x=>d.toDateString()===x.toDateString(),tm=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  return (same(now)?'Today':same(new Date(+now+864e5))?'Tomorrow':same(new Date(now-864e5))?'Yesterday':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}))+', '+tm;
}
function mStatus(m,kind){
  const s=String(m.status||'');
  if(kind==='up'){const left=Math.round((_mt(m)-Date.now())/6e4);return left<=0?'Waiting to start':left<720?`Starts in ${left>=60?Math.floor(left/60)+' h ':''}${left%60} min`:'Starts '+mWhen(m)}
  const both=mScores(m).filter(x=>x.r).length>1;
  if(kind==='live'&&both&&/1st innings/i.test(s))return 'Second innings in progress';
  if(/innings/i.test(s)&&/\(/.test(s))return /2nd/i.test(s)?'Second innings in progress':'First innings in progress';
  if(/not started|starts at/i.test(s))return kind==='live'?'In progress':'';
  return s;
}
// SportScore's free terms need this link wherever its data shows
const MCREDIT='<p class="ss-credit"><a href="https://sportscore.com/" target="_blank" rel="noopener">Powered by SportScore</a></p>';
// Say how old a live score is
function mAge(m){
  if(!m.at||m.matchEnded||!m.matchStarted)return '';
  const n=Math.max(0,Math.round((Date.now()-m.at)/6e4));
  return `<p class="mc-age${n>5?' old':''}">${n>5?'May be old. ':''}Updated ${n<1?'just now':n<60?n+' min ago':Math.floor(n/60)+' h ago'}</p>`;
}
function matchCard(m){
  const kind=m.matchEnded?'res':isLive(m)?'live':'up',p=mParts(m),sc=mScores(m),st=String(m.status||'').toLowerCase();
  const win=kind==='res'&&/won/.test(st)?(m.teams||[]).findIndex(t=>st.startsWith(t.toLowerCase()+' won')):-1;
  const where=[p.desc,p.series==='Other matches'?String(m.venue||'').split(',').pop().trim():p.series].filter(Boolean).join(' • ');
  const card='/fixtures#card='+encodeURIComponent(m.id);
  const sched=p.series==='Other matches'?'':`/fixtures?series=${encodeURIComponent(p.series)}${/^[0-9a-f-]{36}$/i.test(m.series_id||'')?'&sid='+m.series_id:''}#schedule`;
  const link=`<a href="${mEsc(card)}">${kind==='up'?'Match info':'Scorecard'}</a>`+(sched?`<a href="${mEsc(sched)}">Schedule</a>`:'')+(kind==='up'?`<span class="mc-when">${mEsc(mWhen(m))}</span>`:'');
  return `<div class="mc" data-href="${mEsc(card)}"><div class="mc-top"><span class="st ${kind==='live'?'live':kind}">${/abandon|no result/.test(st)?'Abandoned':/postpone/.test(st)?'Postponed':/cancel/.test(st)?'Cancelled':/delay|rain stop/.test(st)&&kind!=='res'?'Delayed':{res:'Result',live:'Live',up:'Upcoming'}[kind]}</span><span>${mEsc(where)}</span></div>`+
  batOrder(m,sc).filter(i=>i<(m.teams||[]).length).map(i=>[m.teams[i],i]).map(([n,i])=>mRow(n,kind==='up'||(sc[i]?.r==='0/0'&&!sc[i]?.o)?'':sc[i]?.r||'',kind==='up'?'':[sc[i]?.p,sc[i]?.o&&'('+sc[i].o+')'].filter(Boolean).join(' '),mBadge(m,n),win>=0&&win!==i)).join('')+
  `<p class="mc-res" title="${mEsc(m.status)}">${mEsc(mStatus(m,kind))}</p>${mAge(m)}<div class="mc-foot">${link}</div></div>`;
}
// A tap anywhere on a score box opens its scorecard
document.addEventListener('click',e=>{const box=e.target.closest('.mc[data-href],.cl[data-href]');if(box&&!e.target.closest('a,button')&&!String(getSelection()))location.href=box.dataset.href});

document.addEventListener('click',e=>{const t=e.target.closest('.fteam');if(!t||e.target.closest('a,button'))return;const a=t.parentElement.querySelector('a[href*="#card="]');if(a)location.href=a.href});

// A feed can keep saying "Innings Break" after the chase has started
const mStatusRaw=mStatus;
mStatus=function(m,kind){
  const text=mStatusRaw(m,kind);if(!/innings? break/i.test(text))return text;
  const s=mScores(m);if(s.length<2||!s.every(x=>parseFloat(x.o)>0))return text;
  const out=x=>!String(x.r).includes('/'),first=out(s[0])?0:out(s[1])?1:parseFloat(s[0].o)>parseFloat(s[1].o)?0:1;
  if(!out(s[first])&&parseFloat(s[0].o)===parseFloat(s[1].o))return text;
  return `${m.teams[1-first]} chasing ${parseInt(s[first].r,10)+1}`;
};

// The side that batted first is listed on top
function batOrder(m,sc){
  const t=(m.teams||[]).slice(0,2),st=String(m.status||''),who=t.findIndex(n=>st.startsWith(n));
  let f=-1;
  if(who>=0){if(/(opt|chose|elected)[^,]*bat|won by .*run/i.test(st)&&!/innings and/i.test(st))f=who;else if(/(opt|chose|elected)[^,]*(bowl|field)|won by .*(wkt|wicket)/i.test(st))f=1-who}
  if(f<0){const a=sc[0]||{},b=sc[1]||{},has=x=>x.r&&!(x.r==='0/0'&&!x.o);
    if(has(a)!==has(b))f=has(a)?0:1;else f=parseFloat(b.o)>parseFloat(a.o)?1:0}
  return f===1?[1,0]:[0,1];
}
