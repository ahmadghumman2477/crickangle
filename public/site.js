const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('header nav').classList.toggle('open'));
$$('header details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)$$('header details').forEach(x=>{if(x!==d)x.open=false})}));
document.addEventListener('click',e=>{if(!e.target.closest('header details')||e.target.closest('header details a'))$$('header details').forEach(d=>d.open=false);
  const c=e.target.closest('[data-copy]');if(c){navigator.clipboard.writeText(location.href);c.textContent='Link copied'}});
$$('header nav>a').forEach(a=>{if(a.pathname===location.pathname)a.className='on'});
if(location.pathname.startsWith('/fixtures'))$('header nav summary').className='on';
$('#theme').onclick=()=>{const d=document.documentElement,t=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=t;try{localStorage.setItem('theme',t)}catch{}};
let qt;$('#q').oninput=e=>{clearTimeout(qt);const v=e.target.value.trim(),h=$('#hits');qt=setTimeout(async()=>{if(!v){h.innerHTML='';return}try{const r=await(await fetch('/api/news?q='+encodeURIComponent(v))).json();const safe=v.replace(/[<>&"]/g,''),team=['India','Pakistan','Australia','England','South Africa','New Zealand','Sri Lanka','Bangladesh','Afghanistan','Ireland','West Indies','Zimbabwe'].find(t=>t.toLowerCase().startsWith(v.toLowerCase()));h.innerHTML=(team?`<p><a href="/fixtures?team=${encodeURIComponent(team)}#schedule"><b>${team}</b> fixtures</a></p>`:'')+`<p><a href="/players?q=${encodeURIComponent(v)}">Player stats: <b>${safe}</b></a></p>`+r.items.slice(0,5).map(s=>`<p><a href="/story/${s.id}">${s.title.replace(/[<>&]/g,'')}</a></p>`).join('')}catch{h.textContent='Search unavailable'}},250)};
(window.siteInfo?siteInfo():fetch('/api/site').then(r=>r.ok?r.json():null)).then(s=>{if(!s)return;
  if(s.breaking&&!(Date.now()-s.breakingAt>864e5)&&!$('.breaking')){const link=s.link||(s.breakingStory?'/breaking':''),bar=document.createElement(link?'a':'div');bar.className='breaking';if(link)bar.href=link;const tag=document.createElement('b');tag.textContent='Breaking';bar.append(tag,' '+s.breaking);const all=document.createElement('span');all.textContent=link?'Read full story →':'';bar.append(all);$('header').after(bar)}
  const pl=$('#player');if(pl&&s.player){const p=s.player,add=(to,tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;to.append(x);return x};
    pl.textContent='';if(p.img){const i=add(pl,'img','');i.src='/api/img/player?v='+p.v;i.alt=p.name;i.width=160;i.height=200;i.loading='lazy'}
    const tx=add(pl,'div','','ptx');add(tx,'h4','Player spotlight');add(tx,'h3',p.name);if(p.team)add(tx,'small',p.team);if(p.note)add(tx,'p',p.note);if(p.credit)add(tx,'small','Photo: '+p.credit,'credit');add(tx,'span','View profile →','view');pl.hidden=false}
  const day=(s.week||[])[new Date().getDay()]||{};if(day.quote&&!s.quoteLabel){s.quote=day.quote;s.quoteBy=day.by}
  if(day.fact){const f=$('#fact');if(f){const put=()=>{if(f.dataset.w)return;f.dataset.w=1;f.innerHTML='<h4>Fact of the day</h4><p></p>';f.querySelector('p').textContent=day.fact;if(day.factTitle)f.querySelector('h4').textContent=day.factTitle;if(day.factDetail){const m=document.createElement('p');m.textContent=day.factDetail;f.append(m)}f.removeAttribute('href')};f.childElementCount?put():new MutationObserver((_,o)=>{o.disconnect();put()}).observe(f,{childList:true})}}
  const q=$('#quote');if(q&&s.quote){q.querySelector('p').textContent='“'+s.quote+'”';q.querySelector('span').textContent=s.quoteBy||'';q.hidden=false;if(s.quoteLabel){const h=q.querySelector('h3,h2');if(h)h.textContent=s.quoteLabel}}
}).catch(()=>{});

document.querySelectorAll('a[href="/fixtures#events"]').forEach(a=>a.insertAdjacentHTML('afterend','<a href="/world-test-championship">Test Championship</a>'));


{const y=document.querySelector('footer .base span');if(y)y.textContent=y.textContent.replace(/© \d{4}/,'© '+new Date().getFullYear())}
document.querySelector('footer .base')?.insertAdjacentHTML('beforeend','<a href="/photo-credits">Photo credits</a>');

{const nav=$('header nav'),p=nav?.querySelector(':scope>a[href="/players"]'),l=nav?.querySelector(':scope>a[href="/learn"]'),more=nav?.querySelector('a[href="/predictions"]');if(p)p.insertAdjacentHTML('beforebegin','<a href="/teams">Teams</a>');if(l&&more)more.before(l)}

document.querySelector('header nav a[href="/predictions"]')?.insertAdjacentHTML('beforebegin','<a href="/tournaments">Tournaments</a>');

(window.siteInfo?siteInfo():fetch('/api/site').then(r=>r.json())).then(s=>{if(!s)return;const d=(s.week||[])[new Date().getDay()];if(!d?.why||!d.player)return;const put=()=>{const p=document.querySelector('.pimg');if(!p||document.getElementById('why'))return;const b=document.createElement('div');b.id='why';b.className='card';const t=document.createElement('p'),a=document.createElement('a');t.textContent=d.why;a.href='/players?name='+encodeURIComponent(d.player);a.textContent='See '+d.player+'’s full stats →';b.append(t,a);p.parentElement.after(b)};put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true})}).catch(()=>{});

{const icon=(l,d)=>{const s=document.querySelector(`footer .soc a[aria-label="CrickAngle on ${l}"] svg`);if(s)s.innerHTML=`<path fill="currentColor" stroke="none" d="${d}"/>`};
icon('X','M3 3h5l5 7 6-7h2l-7 8.5L22 21h-5l-5-7-6 7H4l7-8.500zM6 4.500l12 15h1.500L7.500 4.500z');
icon('Facebook','M13.500 22v-8h3l.5-3.500h-3.500V8.300c0-1 .4-1.800 2-1.800H17V3.400a18 18 0 00-2.600-.2C11.800 3.200 10 4.800 10 7.700v2.800H7V14h3v8z');}
(window.siteInfo?siteInfo():fetch('/api/site').then(r=>r.json())).then(()=>setTimeout(()=>{const bar=$('.breaking');if(!bar)return;const id=bar.childNodes[1]?.textContent.trim();{const t=bar.childNodes[1];if(t?.nodeType===3){const w=document.createElement('span');w.className='bt';w.textContent=id;w.title=id;t.replaceWith(w)}const r=[...bar.querySelectorAll('span')].find(n=>/Read full story/.test(n.textContent));if(r){r.className='brd';r.textContent='Read full story'}}try{if(localStorage.getItem('brk')===id)return bar.remove()}catch{}
const b=document.createElement('button');b.type='button';b.className='bclose';b.textContent='✕';b.setAttribute('aria-label','Close breaking news');b.onclick=e=>{e.preventDefault();e.stopPropagation();try{localStorage.setItem('brk',id)}catch{}bar.remove()};bar.append(b)})).catch(()=>{});
{const row=$('.home-page .yc-teams');if(row){const w=document.createElement('div');w.className='ycar';row.before(w);for(const [t,n] of [['‹',-1],['row'],['›',1]]){if(!n){w.append(row);continue}const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',n<0?'Previous teams':'More teams');b.onclick=()=>row.scrollBy({left:n*320,behavior:'smooth'});w.append(b)}}}
{const tk=$('.home-page #tk');if(tk){const paint=()=>tk.querySelectorAll('.mname>:first-child:not(.full)').forEach(b=>{if(b.tagName==='IMG')return;const h=[...b.parentNode.textContent].reduce((n,c)=>(n*31+c.charCodeAt(0))%360,7);b.style.background=`hsl(${h} 65% 35%)`;b.style.color='#fff'});new MutationObserver(paint).observe(tk,{childList:true});paint()}}
{const row=document.querySelector('.home-page .yc-teams');if(row){const b=document.createElement('button');b.type='button';b.className='ymore';b.textContent='More teams ⌄';b.onclick=()=>{b.textContent=row.classList.toggle('all')?'Fewer teams ⌃':'More teams ⌄'};(row.closest('.ycar')||row).after(b)}}

(()=>{if(!$('.home-page main'))return;
const el=(t,c,h)=>{const n=document.createElement(t);n.className=c;if(h)n.innerHTML=h;return n};
const e=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// score arrows, no "updated" line
const tk=$('#tk');if(tk){const nav=el('div','tknav');for(const [t,d] of [['‹',-1],['›',1]]){const b=el('button','',t);b.type='button';b.setAttribute('aria-label',d<0?'Previous matches':'More matches');b.onclick=()=>tk.scrollBy({left:d*tk.clientWidth*.9,behavior:'smooth'});nav.append(b)}const sh=tk.closest('section').querySelector('.shead');sh?sh.insertBefore(nav,sh.lastElementChild):tk.before(nav);const ends=()=>{const[a,b]=nav.children;a.style.visibility=tk.scrollLeft>4?'':'hidden';b.style.visibility=tk.scrollLeft<tk.scrollWidth-tk.clientWidth-4?'':'hidden'};tk.addEventListener('scroll',ends,{passive:true});addEventListener('resize',ends);new MutationObserver(ends).observe(tk,{childList:true});ends();
const clean=()=>tk.querySelectorAll('.mc *').forEach(n=>{if(!n.children.length&&/^Updated /.test(n.textContent))n.remove()});tk.querySelectorAll('.mrow>b').forEach(b=>{if(!b.textContent.trim())b.textContent='–'});new MutationObserver(clean).observe(tk,{childList:true});clean()}
// latest news, up to 10
const top=$('[data-sec="Top story"]');fetch('/api/news').then(r=>r.json()).then(j=>{const items=(j.items||[]).slice(0,10);if(!top||!items.length)return;
top.append(el('div','lnews',`<div class="head"><h2>Latest news</h2><a href="/latest">See all</a></div><div>${items.map(i=>`<a href="/story/${encodeURIComponent(i.id)}">${i.img&&i.imgOk?`<img src="/api/img/${encodeURIComponent(i.id)}" alt="" loading="lazy">`:'<i></i>'}<span><b>${e(i.title)}</b><small>${e(i.category||'News')}${i.at?' • '+new Date(i.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''}</small></span></a>`).join('')}</div>`))}).catch(()=>{});
// following: tabs, confirm before unfollow, flags
const row=$('.yc-teams');if(row){const chips=()=>[...row.querySelectorAll('[data-yc]')];
const tabs=el('div','ftabs','<button type="button" class="on">All teams</button><button type="button">Following</button>');(row.closest('.ycar')||row).before(tabs);
tabs.firstChild.textContent=`All teams (${chips().length})`;
const count=()=>tabs.lastChild.textContent=`Following (${chips().filter(b=>b.getAttribute('aria-pressed')==='true').length})`;
[...tabs.children].forEach((t,i)=>t.onclick=()=>{[...tabs.children].forEach(x=>x.classList.toggle('on',x===t));row.classList.toggle('mine',!!i)});
const dlg=el('dialog','unf','<p></p><button type="button" value="no">Cancel</button><button type="button" value="yes">Unfollow</button>');document.body.append(dlg);
row.addEventListener('click',ev=>{const b=ev.target.closest('[data-yc]');if(!b)return;
if(b.getAttribute('aria-pressed')==='true'&&!b.dataset.ok){ev.stopPropagation();ev.preventDefault();dlg.querySelector('p').textContent=`Are you sure you want to unfollow ${b.dataset.yc}?`;dlg.onclick=x=>{const v=x.target.value;if(!v)return;dlg.close();if(v==='yes'){b.dataset.ok=1;b.click();delete b.dataset.ok}};dlg.showModal();return}
b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');setTimeout(count)},true);
setTimeout(count,300)}
// tournament logos uploaded in admin
fetch('/api/site').then(r=>r.json()).then(j=>document.querySelectorAll('.majors>div:last-child a').forEach(a=>{const k='pg-t-logo-'+a.pathname.split('/').pop(),v=j.photos?.[k];if(!v)return;const i=new Image();i.alt=a.textContent;i.src=`/api/img/slot-${k}?v=${v}`;a.replaceChildren(i)})).catch(()=>{});
// fan zone: second card beside the poll
const duo=$('[data-sec="Quiz and polls"] .duo');if(duo){const teams=['Australia','India','South Africa','England','New Zealand','Pakistan','Sri Lanka','West Indies','Bangladesh','Afghanistan'];let pick=[];try{pick=JSON.parse(localStorage.getItem('semi27'))||[]}catch{}
const links=[['/predictions','Predictions'],['/learn','Learn cricket'],['/quiz','Daily quiz']];
const card=el('div','card semi','<header><small>World Cup 2027 predictor</small><h3>Who will reach the semi-finals?</h3></header><ol></ol><div></div><p></p><nav>'+links.map(([h,t])=>`<a href="${h}">${t}</a>`).join('')+'</nav>');duo.prepend(card);
const draw=()=>{card.querySelector('ol').innerHTML=[0,1,2,3].map(i=>`<li class="${pick[i]?'set':''}">${pick[i]?e(pick[i]):'Pick '+(i+1)}</li>`).join('');card.querySelector('div').replaceChildren(...teams.map(t=>{const b=el('button',pick.includes(t)?'on':'');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',pick.includes(t));b.onclick=()=>{pick=pick.includes(t)?pick.filter(x=>x!==t):pick.length<4?[...pick,t]:pick;try{localStorage.setItem('semi27',JSON.stringify(pick))}catch{}draw()};return b}));const p=card.querySelector('p');let locked=false;try{locked=!!localStorage.getItem('semi27lock')&&pick.length===4}catch{}locked=locked||card.dataset.locked==='1';card.classList.toggle('locked',locked);
p.textContent=locked?'✓ Your four picks are confirmed and locked.':`${pick.length} of 4 picked.${pick.length===4?' Once confirmed, they cannot be changed.':''}`;
if(locked)card.querySelectorAll('div button').forEach(b=>b.disabled=true);
else if(pick.length===4){const ok=el('button','sconfirm','Confirm my picks');ok.type='button';ok.onclick=()=>{card.dataset.locked='1';try{localStorage.setItem('semi27lock','1')}catch{}draw()};p.append(ok)}};draw()}
})();

// World Cup and Test Championship slides change every 7 seconds
(()=>{const box=document.querySelector('.home-page .slides');if(!box||matchMedia('(prefers-reduced-motion:reduce)').matches)return;let hold=false;
const w=box.parentElement;['pointerenter','touchstart','focusin'].forEach(n=>w.addEventListener(n,()=>hold=true,{passive:true}));['pointerleave','touchend','focusout'].forEach(n=>w.addEventListener(n,()=>hold=false,{passive:true}));
setInterval(()=>{if(hold||document.hidden||box.children.length<2)return;const next=(Math.round(box.scrollLeft/box.clientWidth)+1)%box.children.length;box.scrollTo({left:box.children[next].offsetLeft-box.children[0].offsetLeft,behavior:'smooth'})},7000)})();

// Following heading, and extra reading under a news story
(()=>{const yc=document.querySelector('.home-page');if(yc){const name=()=>yc.querySelectorAll('.yc h2,.yc h3').forEach(h=>{if(h.textContent.trim()==='Following')h.textContent='Follow your favourite team'});name();new MutationObserver(name).observe(yc,{childList:true,subtree:true})}
})();

// No arrows on links, and the score credit sits small under "View all matches"
(()=>{const tidy=()=>{document.querySelectorAll('a,a i,button').forEach(a=>a.childNodes.forEach(n=>{if(n.nodeType===3&&/\s*[→›]\s*$/.test(n.nodeValue)&&(a.tagName!=='BUTTON'||n.nodeValue.trim().length>1))n.nodeValue=n.nodeValue.replace(/\s*[→›]\s*$/,'')}));
const box=document.getElementById('ascores');if(box){const c=[...box.querySelectorAll('a[href*="sportscore"]')].pop();if(c){const p=c.closest('p')||c;p.classList.add('ss-credit');box.parentElement.append(p)}}};
let t;tidy();new MutationObserver(()=>{clearTimeout(t);t=setTimeout(tidy,150)}).observe(document.body,{childList:true,subtree:true})})();
