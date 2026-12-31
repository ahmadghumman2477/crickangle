import { json } from './core.js';
import { clean } from './rankings.js';

// International tours, read from the Wikipedia season pages
export const MONTHS=/^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/;
export function parseTours(html){
  const out=[];
  const text=s=>clean(s.replace(/&#91;|&#x5B;|&lbrack;/gi,'[').replace(/&#93;|&#x5D;|&rbrack;/gi,']').replace(/&#8211;|&ndash;/g,'–').replace(/<sup[^>]*reference[\s\S]*?<\/sup>/g,''));
  for(const tb of html.match(/<table[\s\S]*?<\/table>/g)||[]){
    const rows=(tb.match(/<tr[\s\S]*?<\/tr>/g)||[]).map(r=>[...r.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c=>({t:text(c[1]),h:c[1]})));
    const heads=rows.flat().map(c=>c.t);
    if(!heads.includes('Home team')||!heads.some(h=>/^(Away|Touring) team$/.test(h)))continue;
    const formats=heads.map(h=>h.match(/^W?(Test|FC|ODI|LA|T20I|T20)s?$/)).filter(Boolean).map(m=>m[1]);
    const women=heads.some(h=>/^W(Test|ODI|T20I)/.test(h));
    let last='';
    for(const r of rows){
      let cells=r,date='';
      if(MONTHS.test(r[0]?.t||'')){date=r[0].t.match(MONTHS)[0];cells=r.slice(1);last=date}
      else if(last&&r.length===formats.length+2)date=last;
      if(!date||cells.length<3)continue;
      const [h,a,...res]=cells,games=res.map((c,i)=>{const n=c.t.match(/\[(\d+)\]/);return n&&formats[i]?{f:formats[i],n:+n[1],r:c.t.replace(/\[\d+\]/,'').trim().slice(0,20)}:null}).filter(Boolean);
      if(!h.t||!a.t||!games.length)continue;
      const link=cells.map(c=>c.h.match(/href="\.\/([^"#?]*(?:_in_|_against_|Series|series)[^"#?]*)/)).find(Boolean);
      out.push({date,start:Date.parse(date+' UTC'),home:h.t.slice(0,40),away:a.t.slice(0,40),women,games,url:link?'https://en.wikipedia.org/wiki/'+link[1]:''});
    }
  }
  return out;
}
export function seasonPages(now){
  const y=now.getUTCFullYear(),m=now.getUTCMonth()+1,s=a=>'International_cricket_in_'+a+'–'+String(a+1).slice(2);
  return m>=9?[s(y),'International_cricket_in_'+(y+1)]:m<=4?[s(y-1),'International_cricket_in_'+(y)]:['International_cricket_in_'+y,s(y)];
}
export async function tours(env){
  const saved=await env.CACHE.get('tours:v2','json');
  if(saved&&Date.now()-saved.at<12*36e5)return json(saved);
  const res=await Promise.allSettled(seasonPages(new Date()).map(async p=>{const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/html/'+encodeURIComponent(p),{headers:{'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'},signal:AbortSignal.timeout(10000)});if(!r.ok)throw 0;return parseTours(await r.text()).map(t=>({...t,url:t.url||'https://en.wikipedia.org/wiki/'+encodeURIComponent(p)}))}));
  const seen=new Map();
  for(const t of res.flatMap(r=>r.status==='fulfilled'?r.value:[]))seen.set([t.date,t.home,t.away,t.women].join('|'),t);
  const items=[...seen.values()].filter(t=>t.start>Date.now()-60*864e5).sort((a,b)=>a.start-b.start);
  if(!items.length)return saved?json({...saved,stale:true}):json({error:'unavailable'},503);
  const fresh={at:Date.now(),items:items.map(t=>({...t,key:tourKey(t)}))};await env.CACHE.put('tours:v2',JSON.stringify(fresh));return json(fresh);
}
export const CODE={IND:'India',SL:'Sri Lanka',SRI:'Sri Lanka',AUS:'Australia',ENG:'England',PAK:'Pakistan',NZ:'New Zealand',NZL:'New Zealand',RSA:'South Africa',SA:'South Africa',WI:'West Indies',WIN:'West Indies',BAN:'Bangladesh',AFG:'Afghanistan',ZIM:'Zimbabwe',IRE:'Ireland',SCO:'Scotland',NED:'Netherlands',NEP:'Nepal',NAM:'Namibia',USA:'USA',UAE:'UAE',OMA:'Oman',CAN:'Canada',THA:'Thailand'};
export const DEMONYM={India:'Indian',Australia:'Australian',England:'English',Pakistan:'Pakistani','New Zealand':'New_Zealand','South Africa':'South_African','Sri Lanka':'Sri_Lankan','West Indies':'West_Indian',Bangladesh:'Bangladeshi',Afghanistan:'Afghan',Zimbabwe:'Zimbabwean',Ireland:'Irish',Scotland:'Scottish',Netherlands:'Dutch',Nepal:'Nepalese'};
export const tourKey=t=>[t.date,t.home,t.away,t.women?'w':'m'].join('|');
// Title of the tour page: the link from the season table, or the usual naming pattern
export function tourTitle(t){
  const linked=decodeURIComponent(String(t.url||'').split('/wiki/')[1]||'');
  if(!/^International_/.test(linked)&&/_(in|against)_/.test(linked))return linked;
  const d=DEMONYM[t.away];if(!d)return '';
  const y=new Date(t.start).getUTCFullYear(),m=new Date(t.start).getUTCMonth()+1,first=m>=9?y:y-1,season=m>=9||m<=4?first+'–'+String(first+1).slice(2):String(y);
  return d+(t.women?"_women's":'')+'_cricket_team_in_'+t.home.replace(/ /g,'_')+'_in_'+season;
}
// Reads the match boxes ({{Single-innings cricket match}}, {{Test match}} ...) from a tour page
export function parseMatches(wikitext){
  const src=String(wikitext).replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,''),out=[];
  const flat=v=>{let s=String(v||'').replace(/\{\{\s*(?:cr|crw|cr-rt|crw-rt)\s*\|\s*([A-Za-z]+)[^{}]*\}\}/g,(_,c)=>CODE[c.toUpperCase()]||c).replace(/\{\{\s*(?:nowrap|small)\s*\|([^{}]*)\}\}/gi,'$1');for(let i=0;i<3;i++)s=s.replace(/\{\{[^{}]*\}\}/g,'');return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>|'{2,}/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()};
  const re=/\{\{\s*(?:(?:single[- ]innings|limited[- ]overs) cricket match|limited overs matches|test ?match|two[- ]innings cricket match|one-?day cricket)\b/gi;let m;
  while((m=re.exec(src))){
    let depth=0,link=0,part='',parts=[];
    for(let i=m.index;i<src.length;i++){const two=src.substr(i,2);
      if(two==='{{'){depth++;part+=two;i++}else if(two==='}}'){depth--;i++;if(!depth){parts.push(part);break}part+=two}
      else if(two==='[['){link++;part+=two;i++}else if(two===']]'){link--;part+=two;i++}
      else if(src[i]==='|'&&depth===1&&!link){parts.push(part);part=''}else part+=src[i]}
    const f={};for(const p of parts){const k=p.indexOf('=');if(k>0)f[p.slice(0,k).trim().toLowerCase()]=p.slice(k+1)}
    const before=src.slice(0,m.index).match(/===+\s*([^=\n]+?)\s*===+/g),label=before?before[before.length-1].replace(/=/g,'').trim():'';
    const x={label:flat(label).slice(0,40),date:flat(f.date).slice(0,40),time:flat(f.time).slice(0,20),team1:flat(f.team1).slice(0,40),team2:flat(f.team2).slice(0,40),score1:flat(f.score1).slice(0,30),score2:flat(f.score2).slice(0,30),result:flat(f.result).slice(0,120),venue:flat(f.venue).slice(0,100)};
    if(x.date&&x.team1&&x.team2)out.push(x);
  }
  return out;
}
export async function tour(request,env){
  const k=new URL(request.url).searchParams.get('k')||'';
  const list=(await (await tours(env)).json()).items||[],t=list.find(x=>tourKey(x)===k);
  if(!t)return json({error:'not found'},404);
  const key='tour:'+k,saved=await env.CACHE.get(key,'json');
  if(saved&&Date.now()-saved.at<6*36e5)return json({tour:t,...saved});
  const title=tourTitle(t);let matches=[];
  if(title)try{
    const r=await fetch('https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&redirects=1&format=json&page='+encodeURIComponent(title),{headers:{'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'},signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw 0;
    matches=parseMatches((await r.json()).parse?.wikitext?.['*']||'');
  }catch{if(saved)return json({tour:t,...saved,stale:true});return json({tour:t,matches:[],unavailable:true})}
  const fresh={at:Date.now(),matches};await env.CACHE.put(key,JSON.stringify(fresh),{expirationTtl:30*86400});
  return json({tour:t,...fresh});
}
