// Next international tours on the homepage
(async()=>{
  const box=document.getElementById('ntl');if(!box)return;
  try{
    const r=await fetch('/api/tours');if(!r.ok)return;
    const x=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    const list=((await r.json()).items||[]).filter(t=>t.start>Date.now()-10*864e5).slice(0,6);
    if(!list.length)return;
    box.innerHTML=list.map(t=>`<a href="/fixtures#tour=${encodeURIComponent(t.key)}"><time>${x(t.date.replace(/ \d{4}$/,''))}</time><span><b>${x(t.away)} tour of ${x(t.home)}${t.women?' (Women)':''}</b><small>${x(t.games.map(g=>g.n+' '+g.f+(g.n>1?'s':'')).join(', '))}</small></span></a>`).join('');
    document.getElementById('nexttours').hidden=false;
  }catch{}
})();
