(()=>{const $=i=>document.getElementById(i),say=t=>$('cm').textContent=t;
const F=[['matches','Matches'],['runs','Runs'],['bat avg','Batting average'],['100s/50s','100s / 50s'],['top score','Top score'],['wickets','Wickets'],['bowl avg','Bowling average'],['best bowling','Best bowling'],['catches/stumpings','Catches / stumpings']];
async function load(n){const j=await call('action=parse&prop=wikitext&redirects=1&page='+encodeURIComponent(n)),f=infobox(j.parse.wikitext['*']);if(!f)throw new Error('No career figures found for '+n+'.');
const cols={};for(let i=1;i<=4;i++){const c=plain(f['column'+i]);if(c)cols[c]=Object.fromEntries(F.map(([k])=>[k,plain(f[k+i])]))}
return{name:j.parse.title.replace(/ \(.*\)/,''),cols,date:plain(f.date)}}
async function run(){say('Loading…');$('cr').innerHTML='';try{const [a,b]=await Promise.all([load($('a').value),load($('b').value)]);
const both=['Test','ODI','T20I'].filter(c=>a.cols[c]&&b.cols[c]);if(!both.length)return say('These two players have no format in common.');
$('cr').innerHTML=both.map(c=>`<h2>${c}</h2><div class="card scroll"><table class="stats" style="width:100%"><tr><th>${pe(a.name)}</th><th></th><th>${pe(b.name)}</th></tr>${F.map(([k,l])=>`<tr><td><b>${pe(a.cols[c][k]||'–')}</b></td><td>${l}</td><td><b>${pe(b.cols[c][k]||'–')}</b></td></tr>`).join('')}</table></div>`).join('');
say(`Figures from each player’s latest available record${a.date||b.date?`: ${a.name} ${a.date||'date not given'}; ${b.name} ${b.date||'date not given'}`:''}.`)}catch(e){say(e?.message||'Could not load those players. Pick names from the list.')}}
$('cf').onsubmit=e=>{e.preventDefault();history.replaceState(null,'',`/compare?a=${encodeURIComponent($('a').value)}&b=${encodeURIComponent($('b').value)}`);run()};
const q=new URLSearchParams(location.search);$('a').value=q.get('a')||'';$('b').value=q.get('b')||'';if($('a').value&&$('b').value)run();
stars().then(l=>l.forEach(([n])=>{const o=document.createElement('option');o.value=n;$('pl').append(o)})).catch(()=>{})})();
