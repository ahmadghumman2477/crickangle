// Famous cricketers from Wikidata, most widely covered first
async function stars(){try{const c=JSON.parse(localStorage.stars2||'');if(Date.now()-c.at<864e5)return c.list}catch{}
const q='SELECT ?t ?img WHERE{?p wdt:P106 wd:Q12299841;wdt:P2697 [];wdt:P641 wd:Q5375;wdt:P18 ?img;wikibase:sitelinks ?n.FILTER(?n>6)?a schema:about ?p;schema:isPartOf <https://en.wikipedia.org/>;schema:name ?t}ORDER BY DESC(?n) LIMIT 800';
const j=await(await fetch('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q))).json(),m=new Map();
for(const r of j.results.bindings)if(!/Beckett|Nawaz Sharif|Douglas-Home/.test(r.t.value)&&!m.has(r.t.value))m.set(r.t.value,decodeURIComponent(r.img.value.split('/').pop()));
const list=[...m];try{localStorage.stars2=JSON.stringify({at:Date.now(),list})}catch{}return list}
const pslug=n=>'pg-p-'+n.replace(/ \(.*\)/,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,38);
