// Famous cricketers from Wikidata, most widely covered first
async function stars(){try{const c=JSON.parse(localStorage.stars3||'');if(Date.now()-c.at<864e5)return c.list}catch{}
const base='?p wdt:P106 wd:Q12299841;wdt:P2697 [];wdt:P641 wd:Q5375;wdt:P18 ?img;wikibase:sitelinks ?n.FILTER(?n>6)?a schema:about ?p;schema:isPartOf <https://en.wikipedia.org/>;schema:name ?t.';
const run=async q=>{const r=await fetch('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q));if(!r.ok)throw 0;return(await r.json()).results.bindings};
let rows;try{rows=await run('SELECT ?t ?img ?c ?r WHERE{'+base+'OPTIONAL{?p wdt:P1532 ?co.?co rdfs:label ?c FILTER(lang(?c)="en")}OPTIONAL{?p wdt:P413 ?po.?po rdfs:label ?r FILTER(lang(?r)="en")}}ORDER BY DESC(?n) LIMIT 1800')}catch{rows=await run('SELECT ?t ?img WHERE{'+base+'}ORDER BY DESC(?n) LIMIT 800')}
const role=r=>/wicket/i.test(r)?'Wicketkeeper':/all.?round/i.test(r)?'All-rounder':/bowl/i.test(r)?'Bowler':/bat/i.test(r)?'Batter':'',m=new Map();
for(const x of rows){const n=x.t.value;if(/Beckett|Nawaz Sharif|Douglas-Home/.test(n))continue;const o=m.get(n)||[decodeURIComponent(x.img.value.split('/').pop()),'',''];o[1]=o[1]||x.c?.value||'';o[2]=o[2]||role(x.r?.value||'');m.set(n,o)}
const list=[...m].map(([n,o])=>[n,...o]);try{localStorage.stars3=JSON.stringify({at:Date.now(),list})}catch{}return list}
const pslug=n=>'pg-p-'+n.replace(/ \(.*\)/,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,38);
