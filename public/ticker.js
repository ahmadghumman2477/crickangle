(async()=>{
  const box=document.getElementById('tk');if(!box)return;
  const sec=box.closest('section'),tabs=document.getElementById('tk-tabs');
  let data=[];try{const r=await fetch('/api/all');if(r.ok)data=(await r.json()).data||[]}catch{}
  const group=m=>m.matchEnded?2:isLive(m)?0:isUpcoming(m)?1:3;
  const old=m=>m.matchEnded&&Date.now()-_mt(m)>6*864e5;
  const list=data.filter(m=>imp(m)>0&&group(m)<3&&!old(m)).sort((a,b)=>imp(b)-imp(a)||group(a)-group(b)||(group(a)===1?_mt(a)-_mt(b):_mt(b)-_mt(a))).slice(0,30);
  if(!list.length){sec.hidden=true;return}
  const names=[...new Set(list.map(m=>mParts(m).series))].slice(0,6);let cur='';
  const draw=()=>{
    tabs.innerHTML=['',...names].map((n,i)=>`<button class="${n===cur?'on':''}" data-i="${i}">${n?mEsc(n):'Matches'} (${n?list.filter(m=>mParts(m).series===n).length:list.length})</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{cur=['',...names][b.dataset.i];draw()});
    box.innerHTML=list.filter(m=>!cur||mParts(m).series===cur).map(matchCard).join('');box.scrollLeft=0};
  draw();
  // Today's results for "What happened today"
  const td=document.getElementById('td-res'),done=list.filter(m=>m.matchEnded&&Date.now()-_mt(m)<36*36e5).slice(0,4);
  if(td&&done.length){td.innerHTML=done.map(matchCard).join('');document.getElementById('today').hidden=false}
})();
