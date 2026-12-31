(()=>{let cur='',timer;
  const load=async()=>{
  const box=document.getElementById('tk');if(!box)return;
  const sec=box.closest('section'),tabs=document.getElementById('tk-tabs');
  const title=sec.querySelector('h2').lastChild;
  const say=html=>{tabs.innerHTML='';box.classList.add('msg');box.innerHTML=html;title.textContent='Scores'};
  clearTimeout(timer);
  let data;try{const r=await fetch('/api/all');const j=r.ok?await r.json():null;if(!j||j.failed||!Array.isArray(j.data))throw 0;data=j.data}catch{
    // keep scores already on screen; only show the error when there is nothing to show
    if(!box.querySelector('.mc')){say('<p>Scores could not load. <button type="button" class="retry">Try again</button></p>');box.querySelector('.retry').onclick=()=>{say('<p>Loading scores…</p>');load()}}
    timer=setTimeout(load,45000);return}
  const group=m=>m.matchEnded?2:isLive(m)?0:isUpcoming(m)?1:3;
  const old=m=>m.matchEnded&&Date.now()-_mt(m)>6*864e5;
  const list=data.filter(m=>imp(m)>0&&group(m)<3&&!old(m)).sort((a,b)=>group(a)-group(b)||(group(a)===0?imp(b)-imp(a)||_mt(b)-_mt(a):(group(a)===1?_mt(a)-_mt(b):_mt(b)-_mt(a))||imp(b)-imp(a))).slice(0,30);
  if(!list.length){say('<p>No matches today.</p>');timer=setTimeout(load,300000);return}
  box.classList.remove('msg');title.textContent=list.some(isLive)?'Live scores':'Scores';
  const names=[...new Set(list.map(m=>mParts(m).series))].slice(0,6);if(cur&&!names.includes(cur))cur='';
  const draw=()=>{const x=box.scrollLeft;
    tabs.innerHTML=['',...names].map((n,i)=>`<button class="${n===cur?'on':''}" data-i="${i}">${n?mEsc(n):'Matches'} (${n?list.filter(m=>mParts(m).series===n).length:list.length})</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{cur=['',...names][b.dataset.i];draw()});
    box.innerHTML=list.filter(m=>!cur||mParts(m).series===cur).map(matchCard).join('');box.scrollLeft=x};
  draw();
  const tiles=document.getElementById('seriestiles'),groups=new Map();
  for(const m of data.filter(m=>imp(m)>1&&(isLive(m)||isUpcoming(m)))){const k=mParts(m).series;if(k!=='Other matches'){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}}
  if(tiles)tiles.innerHTML=[...groups].sort((a,b)=>imp(b[1][0])-imp(a[1][0])).slice(0,3).map(([k,v])=>{const live=v.some(isLive),n=v.slice().sort((a,b)=>_mt(a)-_mt(b))[0],type=String(n.matchType||(k.match(/T20I?|ODI|Test/i)||[''])[0]).toUpperCase();
    return `<a class="card" href="/fixtures?series=${encodeURIComponent(k)}#schedule"><h3>${mEsc(k)}</h3>${type?`<small class="tag">${mEsc(type)}</small>`:''}<p>${live?'<span class="st live">Live now</span>':mEsc(mWhen(n))}</p><p>${mEsc((n.teams||[]).join(' v '))}</p><em>View details →</em></a>`}).join('');
  clearTimeout(timer);timer=setTimeout(function again(){if(document.hidden)timer=setTimeout(again,45000);else load()},list.some(isLive)?45000:300000);
  };load()})();
