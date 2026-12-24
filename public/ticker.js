(async()=>{
  const box=document.getElementById('tk');if(!box)return;
  const sec=box.closest('section'),tabs=document.getElementById('tk-tabs');
  let data=[];try{const r=await fetch('/api/all');if(r.ok)data=(await r.json()).data||[]}catch{}
  const group=m=>m.matchEnded?2:isLive(m)?0:isUpcoming(m)?1:3;
  const old=m=>m.matchEnded&&Date.now()-_mt(m)>6*864e5;
  const list=data.filter(m=>imp(m)>0&&group(m)<3&&!old(m)).sort((a,b)=>imp(b)-imp(a)||group(a)-group(b)||(group(a)===1?_mt(a)-_mt(b):_mt(b)-_mt(a))).slice(0,30);
  if(!list.length){box.innerHTML='<p>No matches to show right now.</p>';return}
  const names=[...new Set(list.map(m=>mParts(m).series))].slice(0,6);let cur='';
  const draw=()=>{
    tabs.innerHTML=['',...names].map((n,i)=>`<button class="${n===cur?'on':''}" data-i="${i}">${n?mEsc(n):'Matches'} (${n?list.filter(m=>mParts(m).series===n).length:list.length})</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{cur=['',...names][b.dataset.i];draw()});
    box.innerHTML=list.filter(m=>!cur||mParts(m).series===cur).map(matchCard).join('');box.scrollLeft=0};
  draw();
  const tiles=document.getElementById('seriestiles'),groups=new Map();
  for(const m of data.filter(m=>imp(m)>1&&(isLive(m)||isUpcoming(m)))){const k=mParts(m).series;if(k!=='Other matches'){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}}
  if(tiles)tiles.innerHTML=[...groups].sort((a,b)=>imp(b[1][0])-imp(a[1][0])).slice(0,3).map(([k,v])=>{const live=v.some(isLive),n=v.slice().sort((a,b)=>_mt(a)-_mt(b))[0],type=String(n.matchType||(k.match(/T20I?|ODI|Test/i)||[''])[0]).toUpperCase();
    return `<a class="card" href="/fixtures?series=${encodeURIComponent(k)}#schedule"><h3>${mEsc(k)}</h3>${type?`<small class="tag">${mEsc(type)}</small>`:''}<p>${live?'<span class="st live">Live now</span>':mEsc(mWhen(n))}</p><p>${mEsc((n.teams||[]).join(' v '))}</p><em>View details →</em></a>`}).join('');
  // Today's results for "What happened today"
  const td=document.getElementById('td-res'),done=data.filter(m=>m.matchEnded&&imp(m)>0&&new Date(_mt(m)).toDateString()===new Date().toDateString()).sort((a,b)=>imp(b)-imp(a)||_mt(b)-_mt(a)).slice(0,3);
  if(td&&!done.length){td.innerHTML='<p class="card">No match results yet today. <a href="/fixtures#results">See recent results</a></p>';document.getElementById('today').hidden=false}
  if(td&&done.length){td.innerHTML=done.map(matchCard).join('');document.getElementById('today').hidden=false}
})();
