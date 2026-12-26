fetch('/api/site').then(r=>r.json()).then(s=>document.querySelectorAll('.tm').forEach(n=>{const k=n.dataset.slot,v=s.photos?.[k];if(v){n.style.setProperty('--photo',`url(/api/img/slot-${k}?v=${v})`)}})).catch(()=>{});
(async()=>{const m=location.pathname.match(/^\/teams\/([a-z-]+)/),main=document.querySelector('main.guide');if(!m||!main)return;
const name=m[1].split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),box=document.createElement('section');box.innerHTML='<h2>Records and statistics</h2><p>Loading figures…</p>';main.append(box);
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),clean=n=>n.textContent.replace(/\[[^\]]*\]/g,'').replace(/\s+/g,' ').trim();
const title=name==='West Indies'?'West Indies cricket team':name+' national cricket team';
try{const j=await(await fetch('https://en.wikipedia.org/w/api.php?format=json&origin=*&action=parse&prop=text&redirects=1&page='+encodeURIComponent(title))).json();
const doc=new DOMParser().parseFromString(j.parse.text['*'],'text/html');doc.querySelectorAll('style,sup,script,.reference').forEach(n=>n.remove());
const table=(cap,rows)=>`<h3>${esc(cap)}</h3><div class="scroll"><table class="stats">${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
let out='';
const info=[...(doc.querySelector('table.infobox')?.rows||[])].map(r=>[...r.cells].map(clean).filter(Boolean)).filter(r=>r.length);
if(info.length)out+=table('Team summary, rankings and recent matches',info);
let n=0;for(const t of doc.querySelectorAll('table.wikitable')){if(n>=8)break;const rows=[...t.rows].map(r=>[...r.cells].map(clean));if(rows.length<2)continue;
  const head=rows.slice(0,2).flat().join(' ');if(!/\b(Runs|Wickets|Score|Won|Opposition|Opponent|Best)\b/i.test(head))continue;
  let h=t.closest('div.mw-heading')||t,cap='';while(h&&!cap){const q=h.matches?.('h2,h3,h4,.mw-heading');if(q)cap=clean(h).replace(/\[edit\]/g,'');h=h.previousElementSibling||h.parentElement}
  out+=table(clean(t.caption||{textContent:''})||cap||'Record',rows.slice(0,13));n++}
if(!out)throw 0;box.innerHTML='<h2>Records and statistics</h2>'+out}catch{box.innerHTML='<h2>Records and statistics</h2><p>These figures cannot be loaded right now. Please try again later.</p>'}})();

if(typeof flag==='function')document.querySelectorAll('a.tm b').forEach(b=>b.insertAdjacentHTML('afterbegin',flag(b.textContent)));

(async()=>{const m=location.pathname.match(/^\/teams\/([a-z-]+)/),main=document.querySelector('main.guide');if(!m||!main)return;const name=m[1].split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
const add=(title,links)=>{if(!links.length)return;const s=document.createElement('section'),h=document.createElement('h2'),d=document.createElement('div');h.textContent=title;d.className='card';for(const [t,u] of links){const p=document.createElement('p'),a=document.createElement('a');a.href=u;a.textContent=t;p.append(a);d.append(p)}s.append(h,d);main.append(s)};
try{const j=await(await fetch('/api/news')).json();add(name+' news',(j.items||[]).filter(i=>(i.title+' '+(i.summary||'')).toLowerCase().includes(name.toLowerCase())).slice(0,5).map(i=>[i.title,'/story/'+i.id]))}catch{}
try{if(typeof stars!=='function')await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/stars.js';s.onload=ok;s.onerror=no;document.head.append(s)});
add('Well-known players, past and present',(await stars()).filter(p=>p[2]===name).slice(0,16).map(p=>[p[0].replace(/ \(.*\)/,''),'/players?name='+encodeURIComponent(p[0])]))}catch{}})();
