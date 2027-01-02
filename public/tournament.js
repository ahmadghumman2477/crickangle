(async()=>{const main=document.querySelector('main.tour');if(!main)return;const mre=new RegExp(main.dataset.match,'i'),nre=new RegExp(main.dataset.news,'i'),
e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),box=i=>document.getElementById(i);
try{const l=((await(await fetch('/api/all')).json()).data||[]).filter(m=>mre.test(m.name||'')).sort((a,b)=>(!!a.matchEnded)-(!!b.matchEnded)).slice(0,12);
if(l.length)box('tm').innerHTML='<h2>Matches and results</h2><div class="card">'+l.map(m=>`<p><small>${m.matchEnded?'Result':m.matchStarted?'Live':'Upcoming'}</small><br><b>${e(m.name)}</b><br>${e(m.status)}</p>`).join('')+'</div>'+'<p class="ss-credit"><a href="https://sportscore.com/" target="_blank" rel="noopener">Powered by SportScore</a></p>';
else box('tm').innerHTML='<p class="card">No matches from this tournament are in our score feed right now. <a href="/fixtures">See all matches</a></p>'}catch{box('tm').innerHTML='<p class="card">Matches cannot be loaded right now.</p>'}
try{const l=((await(await fetch('/api/news')).json()).items||[]).filter(i=>i.match==='t:'+location.pathname.split('/').pop().replace('.html','')||nre.test(i.title+' '+(i.summary||'')+' '+(i.category||''))).slice(0,6);
if(l.length)box('tn').innerHTML='<h2>Latest news</h2><div class="card">'+l.map(i=>`<p><a href="/story/${e(i.id)}">${e(i.title)}</a></p>`).join('')+'</div>'}catch{}})();

// Schedule and news as two tabs
(()=>{const s=document.getElementById('tm'),n=document.getElementById('tn');if(!s||!n||!document.querySelector('main.tour'))return;
const bar=document.createElement('div');bar.className='wtc-tabs';
const pick=i=>{s.hidden=i!==0;n.hidden=i!==1;[...bar.children].forEach((b,j)=>b.classList.toggle('on',i===j))};
['Schedule','News'].forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>pick(i);bar.append(b)});
s.before(bar);if(!n.textContent.trim())n.innerHTML='<p class="card">No stories for this tournament yet.</p>';pick(0)})();
