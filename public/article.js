(()=>{const box=document.getElementById('ascores');if(!box)return;
const e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const draw=async()=>{try{const list=((await(await fetch('/api/all')).json()).data||[]).filter(m=>m.matchStarted).sort((a,b)=>(!!a.matchEnded)-(!!b.matchEnded)).slice(0,3);
box.innerHTML=list.map(m=>{const sc=mScores(m);return `<a class="sc" href="/fixtures#card=${encodeURIComponent(m.id)}"><small>${m.matchEnded?'RESULT':'LIVE'} · ${e(m.name)}</small>${(m.teams||[]).map((t,i)=>mRow(t,sc[i]?.r||'',[sc[i]?.p,sc[i]?.o&&'('+sc[i].o+')'].filter(Boolean).join(' '),mBadge(m,t))).join('')}<small>${e(m.status)}</small></a>`}).join('')||'<p>No live or recent matches right now.</p>';box.insertAdjacentHTML('beforeend',MCREDIT)}catch{box.innerHTML='<p>Scores are not available right now.</p>'}};draw();setInterval(()=>{if(!document.hidden)draw()},45000)})();

// A line holding only an X or Instagram post link becomes the official embedded post
document.querySelectorAll('.amain p').forEach(p=>{const u=p.textContent.trim();let src,h;
let m=u.match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/\w+\/status\/(\d+)\S*$/);if(m){src='https://platform.twitter.com/embed/Tweet.html?id='+m[1];h=560}
else{m=u.match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)\S*$/);if(m){src=`https://www.instagram.com/${m[1]}/${m[2]}/embed`;h=640}}
if(!src)return;const f=document.createElement('iframe'),a=document.createElement('a');f.src=src;f.loading='lazy';f.title='Embedded post';f.style.cssText=`width:100%;max-width:520px;height:${h}px;border:0;display:block;margin:0 auto`;a.href=u;a.textContent='View the original post';a.target='_blank';a.rel='noopener';p.replaceChildren(f,a)});

// Count this read once per visit, for the Most read list
{const id=location.pathname.split('/')[2];if(id&&!sessionStorage['r'+id]){sessionStorage['r'+id]=1;fetch('/api/views?id='+encodeURIComponent(id),{method:'POST'}).catch(()=>{})}}
