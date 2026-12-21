(async()=>{
  const box=document.getElementById('tk');if(!box)return;
  const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),get=async u=>{try{const r=await fetch(u);return r.ok?(await r.json()).data||[]:[]}catch{return[]}};
  const [cur,all]=[await get('/api/all'),[]],seen=new Set(),uniq=[...cur,...all].filter(m=>!seen.has(m.id)&&seen.add(m.id));
  const t=m=>Date.parse((m.dateTimeGMT||m.date||'')+(/Z$/.test(m.dateTimeGMT||'')?'':'Z'))||0;
  const ok=uniq.filter(m=>imp(m)>0),sets={live:ok.filter(isLive).sort((a,b)=>imp(b)-imp(a)||t(b)-t(a)),upcoming:ok.filter(isUpcoming).sort((a,b)=>t(a)-t(b)),results:ok.filter(m=>m.matchEnded).sort((a,b)=>imp(b)-imp(a)||t(b)-t(a))};
  const sc=(m,n)=>m.ss?e(m.ss[(m.teams||[])[0]===n?0:1]||''):(m.score||[]).filter(x=>x.inning&&x.inning.toLowerCase().startsWith(n.toLowerCase())).map(x=>`${x.r}/${x.w}${x.o?` <small>(${x.o} ov)</small>`:''}`).join(' &amp; ');
  const card=(m,tab)=>`<a class="tc" ${m.link?`href="${e(m.link)}" target="_blank" rel="noopener"`:`href="/fixtures#card=${e(m.id)}"`}><small class="tn">${e((m.name||'').split(',').pop().trim())}</small>${(m.teams||[]).slice(0,2).map(n=>`<div class="tr"><span>${typeof flag==='function'?flag(n):''}${e(n)}</span><b>${tab==='upcoming'?'':sc(m,n)}</b></div>`).join('')}<div class="ts">${tab==='upcoming'?e(new Date(t(m)).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})):e(m.status||'')}</div></a>`;
  if(!uniq.length){box.closest('section').hidden=true;return}
  let tab=sets.live.length?'live':'upcoming';const tabs=document.getElementById('tk-tabs');
  const draw=()=>{tabs.innerHTML=['live','upcoming','results'].map(k=>`<button class="${k===tab?'on':''}" data-t="${k}">${k[0].toUpperCase()+k.slice(1)} (${sets[k].length})</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});
    box.innerHTML=sets[tab].slice(0,20).map(m=>card(m,tab)).join('')||'<p class="tn">No matches in this group right now.</p>';box.scrollLeft=0};
  draw();
  document.getElementById('tk-prev').onclick=()=>box.scrollBy({left:-600,behavior:'smooth'});document.getElementById('tk-next').onclick=()=>box.scrollBy({left:600,behavior:'smooth'});
})();
