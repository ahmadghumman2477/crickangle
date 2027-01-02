(async()=>{const main=document.querySelector('main.tour');if(!main)return;const mre=new RegExp(main.dataset.match,'i'),nre=new RegExp(main.dataset.news,'i'),
e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),box=i=>document.getElementById(i);
try{const l=((await(await fetch('/api/all')).json()).data||[]).filter(m=>mre.test(m.name||'')).sort((a,b)=>(!!a.matchEnded)-(!!b.matchEnded)).slice(0,12);
if(l.length)box('tm').innerHTML='<h2>Matches and results</h2><div class="tgrid">'+l.map(m=>`<a class="card tmc" href="/fixtures#card=${encodeURIComponent(m.id)}"><small>${m.matchEnded?'Result':m.matchStarted?'Live':'Upcoming'}</small>${(m.teams||[]).map(t=>`<b>${e(t)}</b>`).join('')}<em>${e(m.matchStarted?m.status:new Date(m.dateTimeGMT+'Z').toLocaleString())}</em><span>${e(m.name)}</span></a>`).join('')+'</div>'+'<p class="ss-credit"><a href="https://sportscore.com/" target="_blank" rel="noopener">Powered by SportScore</a></p>';
else box('tm').innerHTML='<p class="card">No matches from this tournament are in our score feed right now. <a href="/fixtures">See all matches</a></p>'}catch{box('tm').innerHTML='<p class="card">Matches cannot be loaded right now.</p>'}
try{const l=((await(await fetch('/api/news')).json()).items||[]).filter(i=>i.match==='t:'+location.pathname.split('/').pop().replace('.html','')||nre.test(i.title+' '+(i.summary||'')+' '+(i.category||''))).slice(0,6);
if(l.length)box('tn').innerHTML='<h2>Latest news</h2><div class="tgrid">'+l.map(i=>`<article class="card tnc"><div><h3><a href="/story/${e(i.id)}">${e(i.title)}</a></h3><p>${e(i.summary||'')}</p><a href="/story/${e(i.id)}">Read more →</a></div>${i.img&&i.imgOk?`<a href="/story/${e(i.id)}"><img src="/api/img/${e(i.id)}" alt="" loading="lazy"></a>`:''}</article>`).join('')+'</div>'}catch{}})();

// Schedule and news as two tabs
(()=>{const s=document.getElementById('tm'),n=document.getElementById('tn');if(!s||!n||!document.querySelector('main.tour'))return;
const bar=document.createElement('div');bar.className='wtc-tabs';
const pick=i=>{s.hidden=i!==0;n.hidden=i!==1;[...bar.children].forEach((b,j)=>b.classList.toggle('on',i===j))};
['Schedule','News'].forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>pick(i);bar.append(b)});
s.before(bar);if(!n.textContent.trim())n.innerHTML='<p class="card">No stories for this tournament yet.</p>';pick(0)})();

// History box, and the announced World Cup fixtures
(()=>{const main=document.querySelector('main.tour'),tm=document.getElementById('tm');if(!main||!tm)return;
const slug=location.pathname.split('/').pop().replace('.html','');
const H={
'cricket-world-cup':['The 50-over World Cup began in England in 1975 and is held every four years. It is the oldest world title in men’s one-day cricket.',['1975: West Indies win the first final','1983: India’s first title','1992: Pakistan champions','1996: Sri Lanka champions','2019: England win their first','2023: Australia’s sixth title']],
't20-world-cup':['The men’s T20 World Cup started in South Africa in 2007 and helped turn T20 into cricket’s fastest-growing format.',['2007: India win the first edition','2009: Pakistan champions','2022: England’s second title','2024 and 2026: India champions']],
'champions-trophy':['A short one-day tournament for the leading sides, first played in 1998.',['1998: South Africa win','2017: Pakistan champions','2025: India champions']],
'asia-cup':['Asia’s championship, first held in the UAE in 1984. It has been played in both one-day and T20 formats.',['1984: India win the first','2022: Sri Lanka champions','2025: India champions']],
'ipl':['India’s franchise T20 league began in 2008 and is among the richest competitions in sport.',['2008: Rajasthan Royals win the first','Chennai and Mumbai have five titles each','2025: Bengaluru’s first title']],
'psl':['Pakistan’s franchise league began in the UAE in 2016 and later moved its matches home.',['2016: Islamabad United win the first','2022, 2023 and 2025: Lahore Qalandars champions','2024: Islamabad’s third title']],
'bbl':['Australia’s summer T20 league replaced the state T20 competition in 2011.',['2011–12: Sydney Sixers win the first','Perth Scorchers are the most successful side']],
'the-hundred':['A 100-ball competition in England and Wales, launched in 2021 with men’s and women’s teams.',['2021: first season','2023 to 2025: Oval Invincibles win three men’s titles']],
'sa20':['South Africa’s six-team franchise league, launched in 2023.',['2023 and 2024: Sunrisers Eastern Cape champions']]}[slug];
if(H)(main.querySelector(':scope>header')||tm).insertAdjacentHTML('afterend',`<section class="card thist"><h2>About and history</h2><p>${H[0]}</p><ul>${H[1].map(x=>`<li>${x}</li>`).join('')}</ul></section>`);
if(slug==='cricket-world-cup'){const F=[['2 Oct','QF1 v QF3','Windhoek'],['7 Oct','India v Australia','Cape Town'],['8 Oct','Pakistan v Afghanistan','Tshwane'],['8 Oct','England v Bangladesh','Windhoek'],['9 Oct','South Africa v New Zealand','Cape Town'],['10 Oct','India v Pakistan','Johannesburg'],['16 Oct','South Africa v England','Gqeberha'],['22 Oct','Australia v Pakistan','Paarl'],['23 Oct','England v New Zealand','Gqeberha'],['17 Nov','Semi-final 1','Cape Town'],['18 Nov','Semi-final 2','Tshwane'],['21 Nov','Final','Johannesburg']];
tm.insertAdjacentHTML('beforebegin',`<section id="wcs"><h2>2027 schedule: key fixtures</h2><div class="tgrid">${F.map(([d,m,v])=>`<div class="card tmc"><small>${d} 2027</small><b>${m}</b><span>${v}</span></div>`).join('')}</div><p><a href="https://www.icc-cricket.com/tournaments/icc-cricket-world-cup-2027/news/fixture-schedule-announced-for-icc-men-s-cricket-world-cup-2027" target="_blank" rel="noopener">Full official schedule (ICC) →</a></p></section>`);
const w=document.getElementById('wcs');new MutationObserver(()=>w.hidden=tm.hidden).observe(tm,{attributes:true});w.hidden=tm.hidden}})();
