// Player stats, read live from the player's Wikipedia infobox
const API='https://en.wikipedia.org/w/api.php?format=json&origin=*&';
const pe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const call=async q=>{const r=await fetch(API+q);if(!r.ok)throw 0;return r.json()};
function plain(v){
  let s=String(v||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'').replace(/\{\{(?:nowrap|small)\|([^{}]*)\}\}/gi,'$1').replace(/\{\{(?:cr|crw|cr-rt)\|([^{}|]*)[^{}]*\}\}/gi,'$1');
  for(let i=0;i<4;i++)s=s.replace(/\{\{[^{}]*\}\}/g,'');
  return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<br\s*\/?>/gi,', ').replace(/<[^>]+>|'{2,}/g,'').replace(/&nbsp;/g,' ').replace(/&ndash;/g,'–').replace(/\s+/g,' ').trim();
}
function infobox(text){
  const at=text.search(/\{\{\s*Infobox cricketer/i);if(at<0)return null;
  const f={};let depth=0,link=0,part='',parts=[];
  for(let i=at;i<text.length;i++){const two=text.substr(i,2);
    if(two==='{{'){depth++;part+=two;i++}else if(two==='}}'){depth--;i++;if(!depth){parts.push(part);break}part+=two}
    else if(two==='[['){link++;part+=two;i++}else if(two===']]'){link--;part+=two;i++}
    else if(text[i]==='|'&&depth===1&&!link){parts.push(part);part=''}else part+=text[i]}
  for(const p of parts){const k=p.indexOf('=');if(k>0)f[p.slice(0,k).trim().toLowerCase()]=p.slice(k+1).trim()}
  return f;
}
function born(v){const m=String(v||'').match(/\{\{\s*birth[ _]date[^}]*?\|(\d{4})\|(\d{1,2})\|(\d{1,2})/i);return m?new Date(Date.UTC(+m[1],m[2]-1,+m[3])).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''}
const ROWS=[['Matches','matches'],['Runs','runs'],['Batting average','bat avg'],['100s / 50s','100s/50s'],['Top score','top score'],['Balls bowled','deliveries'],['Wickets','wickets'],['Bowling average','bowl avg'],['Five-wicket hauls','fivefor'],['Best bowling','best bowling'],['Catches / stumpings','catches/stumpings']];
const out=document.getElementById('pout'),input=document.getElementById('pq');
let ticket=0;
async function player(title){
  const mine=++ticket;out.innerHTML='<p>Loading…</p>';
  try{
    const j=await call('action=parse&prop=wikitext&redirects=1&page='+encodeURIComponent(title));
    const f=infobox(j.parse.wikitext['*']);if(mine!==ticket)return;
    if(!f){out.innerHTML='<p>No cricket statistics found on that page.</p>';return}
    const cols=[1,2,3,4].filter(i=>plain(f['column'+i])&&plain(f['matches'+i]));
    const about=[['Country',plain(f.country)],['Born',born(f.birth_date)],['Batting',plain(f.batting)],['Bowling',plain(f.bowling)],['Role',plain(f.role)]].filter(x=>x[1]);
    out.innerHTML=`<div class="card"><div class="phead" id="phead"><div><h2>${pe(plain(f.name)||j.parse.title)}</h2>${about.map(([k,v])=>`<p><b>${k}:</b> ${pe(v)}</p>`).join('')}</div></div>`+
      (cols.length?`<div class="scroll"><table class="stats"><tr><th>Career</th>${cols.map(i=>`<th>${pe(plain(f['column'+i]))}</th>`).join('')}</tr>${ROWS.map(([label,k])=>{const v=cols.map(i=>plain(f[k+i]));return v.some(Boolean)?`<tr><td>${label}</td>${v.map(x=>`<td>${pe(x||'–')}</td>`).join('')}</tr>`:''}).join('')}</table></div>`:'<p>No career table is listed for this player.</p>')+
      `<p class="hint">${plain(f.date)?'Figures as of '+pe(plain(f.date))+(plain(f.year)?' '+pe(plain(f.year)):'')+'. ':''}Source: <a href="https://en.wikipedia.org/wiki/${encodeURIComponent(j.parse.title.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA 4.0).</p></div>`;
  }catch{if(mine===ticket)out.innerHTML='<p>Stats could not be loaded. Please try again.</p>'}
}
async function search(q){
  const mine=++ticket;out.innerHTML='<p>Searching…</p>';
  try{
    const j=await call('action=query&list=search&srlimit=8&srsearch='+encodeURIComponent(q+' hastemplate:"Infobox cricketer"'));
    if(mine!==ticket)return;
    const list=j.query.search;
    if(!list.length){out.innerHTML='<p>No cricketer found with that name.</p>';return}
    if(list[0].title.toLowerCase().replace(/ \(.*\)/,'')===q.toLowerCase())return player(list[0].title);
    out.innerHTML='<p>Choose a player:</p><div class="chips">'+list.map(r=>`<button type="button" data-p="${pe(r.title)}">${pe(r.title)}</button>`).join('')+'</div>';
  }catch{if(mine===ticket)out.innerHTML='<p>Search is not available right now. Please try again.</p>'}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){input.value=b.dataset.p.replace(/ \(.*\)/,'');player(b.dataset.p)}});
document.getElementById('pform').onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q){history.replaceState(null,'','?q='+encodeURIComponent(q));search(q)}};
const start=new URLSearchParams(location.search).get('q');if(start){input.value=start;search(start)}
