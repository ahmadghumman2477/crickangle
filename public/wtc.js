(()=>{
const TOTAL={Australia:22,England:21,India:18,'New Zealand':16,'South Africa':14,'West Indies':14,Pakistan:13,'Sri Lanka':12,Bangladesh:12};
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let rows=[];
function grid(t){const g=[];[...t.rows].forEach((r,y)=>{g[y]??=[];let x=0;for(const c of r.cells){while(g[y][x]!==undefined)x++;for(let a=0;a<c.rowSpan;a++)for(let b=0;b<c.colSpan;b++)(g[y+a]??=[])[x+b]=c.textContent.replace(/\[.*?\]/g,'').trim();x+=c.colSpan}});return g}
function read(html){for(const t of new DOMParser().parseFromString(html,'text/html').querySelectorAll('table')){
  const g=grid(t),first=g.findIndex(r=>r.some(c=>Object.keys(TOTAL).some(n=>c?.startsWith(n))));if(first<1)continue;
  const head=g[0].map((_,x)=>g.slice(0,first).map(r=>r[x]).join(' '));
  const col=re=>head.findIndex(h=>re.test(h));
  const pct=col(/PCT/i),pld=col(/\b(Pld|P|M|Played)\b/),w=col(/\b(W|Won)\b/),l=col(/\b(L|Lost)\b/),d=col(/\b(D|Drawn?)\b/);
  let pts=head.findIndex(h=>/(Points|Pts)/i.test(h)&&!/PCT|deduct|contest|avail/i.test(h));
  if(pct<0||pld<0||pts<0)continue;
  const out=g.slice(first).map(r=>({n:Object.keys(TOTAL).find(n=>r.some(c=>c?.startsWith(n))),p:parseInt(r[pld]),w:r[w]??'',l:r[l]??'',d:r[d]??'',pts:parseInt(r[pts]),pct:parseFloat(r[pct])})).filter(r=>r.n&&!isNaN(r.p)&&!isNaN(r.pts)&&!isNaN(r.pct));
  if(out.length===9)return out.sort((a,b)=>b.pct-a.pct)}}
const fl=n=>typeof flag==='function'?flag(n):'';
function calc(){const [p,g,l,w,d]=['cp','cg','cl','cw','cd'].map(i=>+$(i).value||0);
  if(w+d>l){$('cx').value='';$('co').textContent='Wins and draws cannot be more than the Tests left.';return}
  $('cx').value=l-w-d;if(!(g+l)){$('co').textContent='Enter the points and matches.';return}
  const f=n=>(100*n/(12*(g+l))).toFixed(2),other=rows.filter(r=>r.n!==$('ct').value)[1];
  $('co').textContent=`Projected PCT: ${f(p+12*w+4*d)}. Highest possible: ${f(p+12*l)}.`+(other?` The second-best of the other teams is on ${other.pct}% today (${other.n}).`:'')}
function pick(){const n=$('ct').value,r=rows.find(x=>x.n===n);$('cp').value=r?r.pts:'';$('cg').value=r?r.p:'';$('cl').value=r?Math.max(0,TOTAL[n]-r.p):TOTAL[n];$('cw').value=0;$('cd').value=0;calc()}
function span(r){const left=Math.max(0,TOTAL[r.n]-r.p),all=12*(r.p+left);return{left,max:all?Math.min(100,100*(r.pts+12*left)/all):0,min:all?100*r.pts/all:0}}
function race(){$('wq').innerHTML=rows.map((r,i)=>{const {left,max}=span(r),out=rows.filter(o=>o!==r&&span(o).min>max).length>=2;
  const [c,t]=out?['out','Eliminated']:i<2?['top','In top two']:['in','In contention'];
  return `<div class="race"><b>${fl(r.n)}${r.n}</b><span class="rbar"><i style="width:${max}%"></i><em style="width:${r.pct}%"></em></span><mark class="${c}">${t}</mark><small>${r.pct}% now · ${max.toFixed(2)}% possible · ${left} Tests left</small></div>`}).join('')}
let list=[],state='';
function draw(){const n=$('st').value,l=list.filter(x=>(!n||x.teams.includes(n))&&(!state||(state==='done')===x.done));
  $('ws').innerHTML=l.length?l.map(x=>`<div class="ser"><b>${x.teams.map(t=>fl(t)+t).join(' <small>v</small> ')}</b><span>${esc(x.c.filter(v=>!x.teams.includes(v)).join(' · '))}</span><em class="${x.done?'out':'in'}">${x.done?'Played':'To play'}</em></div>`).join(''):'<p>No series to show here.</p>'}
function series(html){const names=Object.keys(TOTAL);
  for(const t of new DOMParser().parseFromString(html,'text/html').querySelectorAll('table'))for(const r of grid(t)){
    const c=[...new Set(r.filter(Boolean))],teams=[...new Set(c.map(x=>names.find(n=>x.replace(/\s*\(.*\)/,'')===n)).filter(Boolean))];
    if(teams.length===2)list.push({teams,c,done:c.some(x=>/^\d\s*[–—-]\s*\d(\s*\(.*\))?$/.test(x))})}
  if(!list.length){$('ws').textContent='The series list could not be read.';return}draw()}
function overview(){const card=(l,v,s)=>`<div><small>${l}</small><b>${v}</b><span>${s}</span></div>`,next=list.find(x=>!x.done);
  $('wov').innerHTML=card('Current leader',fl(rows[0].n)+rows[0].n,rows[0].pct+'%')+card('Second place',fl(rows[1].n)+rows[1].n,rows[1].pct+'%')+(next?card('Next series listed',next.teams.join(' v '),'To play'):'')}
const names=Object.keys(TOTAL);
for(const id of ['ct','st'])$(id).insertAdjacentHTML('beforeend',names.map(n=>`<option>${n}</option>`).join(''));
$('st').value=new URLSearchParams(location.search).get('team')||'';$('st').onchange=draw;
$('tabs').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;state=b.dataset.s;$('tabs').querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('on',x===b));draw()};
$('ct').onchange=pick;document.querySelector('.calc').oninput=e=>{if(e.target.id!=='ct')calc()};pick();
document.querySelectorAll('[data-co]').forEach(x=>x.innerHTML=fl(x.dataset.co)+x.dataset.co);
fetch('/api/site').then(r=>r.json()).then(d=>{const v=d.photos?.wtc;if(v)document.querySelector('.whead').style.setProperty('--photo',`url(/api/img/slot-wtc?v=${v})`)}).catch(()=>{});
fetch('https://en.wikipedia.org/w/api.php?format=json&origin=*&action=parse&prop=text&redirects=1&page='+encodeURIComponent('2025–2027 World Test Championship')).then(r=>r.json()).then(j=>{const html=j.parse.text['*'];series(html);rows=read(html)||[];if(!rows.length)throw 0;
  $('wt').innerHTML='<div class="scroll"><table class="stats"><tr><th>#</th><th>Team</th><th>Played</th><th>Won</th><th>Lost</th><th>Drawn</th><th>Points</th><th>PCT</th></tr>'+rows.map((r,i)=>`<tr${i<2?' class="q"':''}><td>${i+1}</td><td>${fl(r.n)}<b>${r.n}</b></td>${[r.p,r.w,r.l,r.d,r.pts].map(v=>`<td>${esc(v)}</td>`).join('')}<td><strong>${esc(r.pct)}%</strong><span class="rbar"><em style="width:${+r.pct||0}%"></em></span></td></tr>`).join('')+'</table></div>';
  $('upd').textContent='Loaded '+new Date().toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});race();overview();pick();
}).catch(()=>{rows=[];$('wt').textContent='The points table cannot be loaded right now. You can still use the calculator.';$('wq').textContent='The chart needs the points table.';if(!list.length)$('ws').textContent='The schedule cannot be loaded right now.'});

})();

// Split the long page into three tabs
(()=>{const main=document.getElementById('main'),heads=[...main.querySelectorAll(':scope>h2')];if(heads.length<2)return;
const panes=heads.map(h=>{const p=document.createElement('section'),list=[h];for(let n=h.nextElementSibling;n&&n.tagName!=='H2';n=n.nextElementSibling)list.push(n);h.before(p);p.append(...list);h.hidden=true;return p});
const bar=document.createElement('div');bar.className='wtc-tabs';
const pick=i=>{panes.forEach((p,j)=>p.hidden=i!==j);[...bar.children].forEach((b,j)=>b.classList.toggle('on',i===j))};
heads.forEach((h,i)=>{const b=document.createElement('button');b.type='button';b.textContent=['Points table','Race to final','Schedule and results'][i]||h.textContent;b.onclick=()=>pick(i);bar.append(b)});
panes[0].before(bar);pick(0)})();

