import { onRequestGet } from './functions/api/[type].js';
import { page, today, PAGE_PATHS, SITEMAP } from './functions/pages.js';
import { parsePlayers } from './functions/players.js';

const WIKI={'men-test':["ICC_Men's_Test_Team_Rankings",0],'men-odi':["ICC_Men's_ODI_Team_Rankings",0],'men-t20i':["ICC_Men's_T20I_Team_Rankings",0],'women-odi':["ICC_Women's_ODI_and_T20I_Team_Rankings",0],'women-t20i':["ICC_Women's_ODI_and_T20I_Team_Rankings",1]};
const clean=s=>s.replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>|<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#?\w+;/g,'').replace(/\s+/g,' ').trim();
export function parseRankings(html,index){
  const out=[];let from=0,t;
  while((t=html.indexOf('<table',from))>-1){
    const end=html.indexOf('</table>',t);if(end<0)break;from=end+8;
    const rows=[...html.slice(t,end).matchAll(/<tr[\s\S]*?<\/tr>/g)].map(r=>[...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c=>clean(c[1])));
    const head=rows[0]||[],ti=head.indexOf('Team'),mi=head.indexOf('Matches'),ri=head.indexOf('Rating'),pi=head.indexOf('Points');
    if(ti<0||ri<0||mi<0)continue;
    const teams=rows.slice(1).filter(r=>r[ri]&&/^\d+$/.test(r[ri].replace(/,/g,''))).map((r,i)=>({pos:i+1,team:r[ti],matches:r[mi],points:pi<0?'':r[pi],rating:r[ri]}));
    if(teams.length<8)continue;
    const after=clean(html.slice(end,end+900)),m=after.match(/Source:.*?(\d{1,2} [A-Z][a-z]+ \d{4})/);
    out.push({teams,date:m?m[1]:null});
  }
  return out[index]||null;
}
async function rankings(request,env){
  const f=new URL(request.url).searchParams.get('f'),src=WIKI[f];
  if(!src||!env.CACHE)return json({error:'bad request'},400);
  const key='rank2:'+f,saved=await env.CACHE.get(key,'json');
  if(saved&&Date.now()-saved.at<12*3600*1000)return json(saved);
  try{
    const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/html/'+encodeURIComponent(src[0]),{headers:{'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'}});
    if(!r.ok)throw 0;
    const p=parseRankings(await r.text(),src[1]);
    if(!p)throw 0;
    const fresh={at:Date.now(),...p};
    await env.CACHE.put(key,JSON.stringify(fresh));
    return json(fresh);
  }catch{return saved?json({...saved,stale:true}):json({error:'unavailable'},503)}
}
const PLAYER_PAGES={men:"ICC_Men's_Player_Rankings",women:"ICC_Women's_Player_Rankings"};
async function playerRankings(request,env){
  const g=new URL(request.url).searchParams.get('g'),src=PLAYER_PAGES[g];
  if(!src)return json({error:'bad request'},400);
  const key='prank:'+g,saved=await env.CACHE.get(key,'json');
  if(saved&&Date.now()-saved.at<12*3600*1000)return json(saved);
  try{
    const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/html/'+encodeURIComponent(src),{headers:{'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'},signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw 0;
    const fresh={at:Date.now(),...parsePlayers(await r.text())};
    if(!Object.keys(fresh.tables).length)throw 0;
    await env.CACHE.put(key,JSON.stringify(fresh));return json(fresh);
  }catch{return saved?json({...saved,stale:true}):json({error:'unavailable'},503)}
}
const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});

const APP = {
  async fetch(request, env) {
    if(env.CACHE){const kv=env.CACHE;env={...env,CACHE:{get:(...a)=>kv.get(...a),delete:k=>kv.delete(k),put:(k,...a)=>kv.put(k,...a).catch(e=>{if(/^(img:|news:|site:|msg:|poll:list|nq:|match:)/.test(k))throw e})}}}
    if (new URL(request.url).pathname === '/api/rankings') return rankings(request, env);
    const url = new URL(request.url), p = url.pathname;
    if (p === '/sitemap.xml') {
      const idx = (await env.CACHE.get('news:index', 'json')) || [];
      const pg = ['', 'latest', 'fixtures', 'rankings', 'players', 'compare', 'tournaments', 'tournaments/cricket-world-cup', 'tournaments/t20-world-cup', 'tournaments/champions-trophy', 'tournaments/asia-cup', 'tournaments/ipl', 'tournaments/psl', 'tournaments/bbl',  'icc-events', 'teams', 'teams/australia', 'teams/india', 'teams/england', 'teams/pakistan', 'teams/south-africa', 'teams/new-zealand', 'teams/west-indies', 'teams/sri-lanka', 'teams/bangladesh', 'teams/afghanistan', 'teams/zimbabwe', 'teams/ireland', 'world-test-championship', 'predictions', 'quiz', 'learn', 'learn/basics', 'learn/scoring', 'learn/dismissals', 'learn/extras', 'learn/formats', 'learn/fielding-positions', 'learn/umpire-signals', 'learn/powerplays', 'learn/reviews-rain-rules', 'learn/glossary',  'about', 'contact', 'privacy', 'terms', 'editorial-policy', 'disclaimer', ...SITEMAP];
      const urls = [...pg.map(x => url.origin + '/' + x), ...idx.filter(isPublic).map(i => url.origin + '/story/' + i.id)];
      return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(u => '<url><loc>' + u + '</loc></url>').join('') + '</urlset>', { headers: { 'content-type': 'application/xml' } });
    }
    if (p === '/api/diag' || p === '/api/refresh') return feed(request, env, p);
    if (p === '/api/all') return allMatches(request, env);
    if (p === '/api/today' && env.CACHE) return today(request, env);
    if (p === '/api/player-rankings' && env.CACHE) return playerRankings(request, env);
    if (PAGE_PATHS.test(p) && env.CACHE) return page(request, env, url);
    if (p === '/api/match') return manualMatch(request, env);
    if (p === '/api/tours' && env.CACHE) return tours(env);
    if (p === '/api/tour' && env.CACHE) return tour(request, env);
    if (p === '/api/plan') {
      if (!authed(request, env)) return new Response('{}', { status: 401 });
      if (request.method === 'POST') {
        const b = await request.json().catch(() => null);
        if (!b || !Array.isArray(b.items)) return new Response('{}', { status: 400 });
        const s = (v, n) => String(v || '').slice(0, n);
        await env.CACHE.put('site:plan', JSON.stringify(b.items.slice(-600).map(i => ({ id: s(i.id, 20), date: s(i.date, 10), time: s(i.time, 5), type: s(i.type, 30), topic: s(i.topic, 160), note: s(i.note, 1000), status: s(i.status, 20), link: s(i.link, 300), weekly: !!i.weekly }))));
      }
      return new Response((await env.CACHE.get('site:plan')) || '[]', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    if (p === '/api/site') return site(request, env);
    if (p === '/api/newsquiz') return newsquiz(request, env);
    if (p === '/api/ss' && request.method === 'GET') return ssProbe(request, env);
    if (p === '/api/poll') return poll(request, env);
    if (p === '/api/polls') return polls(request, env, url);
    if (p === '/api/reply' && request.method === 'POST') return reply(request, env);
    if (p === '/api/contact' && request.method === 'POST') return contact(request, env);
    if (p === '/api/messages') return messages(request, env, url);
    if (p === '/api/write' && request.method === 'POST') return write(request, env);
    if (p === '/api/radar') return radar(request, env, url);
    if (p === '/api/news' || p === '/api/auth' || p === '/api/predict' || p.startsWith('/api/img/') || p.startsWith('/story/')) return news(request, env, url);
    const match = new URL(request.url).pathname.match(/^\/api\/([a-z]+)$/);
    if (match && request.method === 'GET') {
      return onRequestGet({ request, env, params: { type: match[1] } });
    }
    return new Response('Page not found', { status: 404 });
  }
};

const num=v=>Number.isFinite(+v)&&v!==null&&v!==''?Math.min(100,Math.max(0,+v)):null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const authed=(r,env)=>!!env.ADMIN_PASSWORD&&r.headers.get('x-admin')===env.ADMIN_PASSWORD;
const readIndex=async env=>(await env.CACHE.get('news:index','json'))||[];
const isPublic=i=>!i.draft&&i.at<=Date.now();
const readMins=t=>Math.max(1,Math.round(String(t||'').split(/\s+/).length/220));
// Older stories were saved without a reading time: work it out once
async function withReadTimes(env){
  const idx=await readIndex(env),todo=idx.filter(i=>!i.read).slice(0,25);
  if(!todo.length)return idx;
  await Promise.all(todo.map(async i=>{const a=await env.CACHE.get('news:'+i.id,'json');i.read=readMins(a?.body)}));
  await env.CACHE.put('news:index',JSON.stringify(idx));return idx;
}
const goLive=(v,fallback)=>{const t=Date.parse(v||'');return Number.isFinite(t)?t:fallback};
async function site(request,env){
  const saved=(await env.CACHE.get('site:settings','json'))||{};
  if(request.method==='GET')return json(saved);
  if(request.method!=='POST')return json({error:'bad request'},405);
  if(!authed(request,env))return json({error:'no'},401);
  const b=await request.json().catch(()=>({})),next={...saved};
  const limits={breaking:160,link:300,number:12,numberText:160,quote:200,quoteBy:80,numberMore:6000,factText:220,factMore:6000,otdText:220,otdMore:6000,breakingStory:12000};
  for(const [k,n] of Object.entries(limits))if(b[k]!==undefined)next[k]=String(b[k]).trim().slice(0,n);
  if(next.link&&!/^(https:\/\/|\/(?!\/))/.test(next.link))return json({error:'The link must start with https:// or /'},400);
  if(typeof b.hide==='string'){const h=new Set(next.hidden||[]);b.show?h.delete(b.hide):h.add(b.hide.slice(0,200));next.hidden=[...h].slice(-100)}
  if(b.player!==undefined){
    const pl=b.player||{},cut=(k,n)=>String(pl[k]||'').trim().slice(0,n),img=typeof pl.image==='string'&&pl.image.startsWith('data:image/jpeg;base64,')?pl.image.slice(23):null;
    if(img&&img.length>2e6)return json({error:'Photo is too large'},400);
    if(!cut('name',60)){delete next.player;await env.CACHE.delete('img:player')}
    else{const same=saved.player&&saved.player.name===cut('name',60);
      next.player={name:cut('name',60),team:cut('team',60),note:cut('note',400),more:cut('more',2000),credit:cut('credit',80),img:!!img||!!(same&&saved.player.img),v:img?Date.now():(saved.player?.v||0)};
      if(img)await env.CACHE.put('img:player',img);else if(!same)await env.CACHE.delete('img:player');}
  }
  if(b.page!==undefined){
    const {slot,text}=b.page||{};
    if(!/^[a-z0-9-]{1,40}$/.test(slot||''))return json({error:'bad request'},400);
    next.pages={...next.pages};const t=String(text||'').trim().slice(0,8000);
    if(t)next.pages[slot]=t;else delete next.pages[slot];
  }
  if(Array.isArray(b.photos)){
    next.photos={...next.photos};next.credits={...next.credits};
    for(const p of b.photos.slice(0,60)){const data=typeof p.image==='string'&&p.image.startsWith('data:image/jpeg;base64,')?p.image.slice(23):null;
      if(!data||data.length>6e5||!/^(pg-[pt]-[a-z0-9-]{1,38}|wtc|wc|otd|learn|rank|pred|quiz|tours|quote)$/.test(p.slot||''))continue;
      await env.CACHE.put('img:slot-'+p.slot,data);next.photos[p.slot]=Date.now();next.credits[p.slot]=String(p.credit||'').slice(0,200)}
  }
  if(Array.isArray(b.week))next.week=b.week.slice(0,7).map(d=>({player:String(d?.player||'').slice(0,60),quote:String(d?.quote||'').slice(0,240),by:String(d?.by||'').slice(0,60),fact:String(d?.fact||'').slice(0,300),why:String(d?.why||'').slice(0,500),factTitle:String(d?.factTitle||'').slice(0,100),factDetail:String(d?.factDetail||'').slice(0,800)}));
  if(b.weekOf)next.weekOf=String(b.weekOf).slice(0,10);
  if(b.credit?.slot&&next.photos?.[b.credit.slot])next.credits={...next.credits,[b.credit.slot]:String(b.credit.text||'').slice(0,200)};
  if(b.layout){const l=x=>(Array.isArray(x)?x:[]).slice(0,30).map(v=>String(v).slice(0,40));next.layout={order:l(b.layout.order),hidden:l(b.layout.hidden)}}
  if(b.photo!==undefined){
    const {slot,image}=b.photo||{};
    if(!['wtc','wc','otd','learn','rank','pred','quiz','tours','quote'].includes(slot)&&!/^pg-[a-z0-9-]{1,40}$/.test(slot))return json({error:'bad request'},400);
    const data=typeof image==='string'&&image.startsWith('data:image/jpeg;base64,')?image.slice(23):null;
    if(data&&data.length>2e6)return json({error:'Photo is too large'},400);
    next.photos={...next.photos};
    next.credits={...next.credits};if(data)next.credits[slot]=String(b.photo.credit||'').slice(0,200);else delete next.credits[slot];
    if(data){await env.CACHE.put('img:slot-'+slot,data);next.photos[slot]=Date.now()}else{await env.CACHE.delete('img:slot-'+slot);delete next.photos[slot]}
  }
  await env.CACHE.put('site:settings',JSON.stringify(next));
  return json({ok:true});
}
async function news(request,env,url){
  const p=url.pathname,m=request.method;
  if(p==='/api/predict')return predict(request,env);
  if(p==='/api/auth')return authed(request,env)?json({ok:true}):json({error:'no'},401);
  if(p.startsWith('/api/img/')){
    const b=await env.CACHE.get('img:'+p.slice(9));if(!b)return new Response('',{status:404});
    return new Response(Uint8Array.from(atob(b),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=86400'}});
  }
  if(p.startsWith('/story/')){
    const stored=await env.CACHE.get('news:'+p.slice(7),'json'),a=stored&&isPublic(stored)?stored:null;
    const shell=await (await env.ASSETS.fetch(new URL('/about',url))).text();
    const more=a?(await readIndex(env)).filter(i=>isPublic(i)&&i.id!==a.id).sort((x,y)=>(y.category===a.category)-(x.category===a.category)||y.at-x.at).slice(0,6):[];
    const day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    const thumb=i=>`<div class="ph"${i.img?` style="--img:url(/api/img/${i.id})"`:''}></div>`;
    const side=`<aside class="aside">${more.length?`<section class="box"><h2>Related news</h2>${more.slice(0,3).map(i=>`<a class="rel" href="/story/${i.id}">${thumb(i)}<span><b>${esc(i.title)}</b><small>${day(i.at)}${i.read?' · '+i.read+' min read':''}</small></span></a>`).join('')}</section>`:''}<section class="box"><h2>Latest scores</h2><div id="ascores"><p>Loading scores…</p></div><p><a href="/fixtures">View all matches →</a></p></section></aside><script src="/article.js" defer></script>`;
    const link=encodeURIComponent(url.origin+p),text=a?encodeURIComponent(a.title):'';
    const share=`<div class="share"><a href="https://wa.me/?text=${text}%20${link}" target="_blank" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?text=${text}&url=${link}" target="_blank" rel="noopener">Share on X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${link}" target="_blank" rel="noopener">Facebook</a><button type="button" data-copy>Copy link</button></div>`;
    const rest=more.length>3?more.slice(3):more;
    const related=rest.length?`<section class="mores"><h2>More stories</h2><div class="mgrid">${rest.map(i=>`<a class="card" href="/story/${i.id}">${thumb(i)}<small>${esc(i.category)}</small><h3>${esc(i.title)}</h3><small>${day(i.at)}</small></a>`).join('')}</div></section>`:'';
    const body=a?`<article class="story"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/news">News</a> › ${esc(a.category)}</nav><span class="tag">${esc(a.category)}</span><h1>${esc(a.title)}</h1>${a.summary?`<p class="stand">${esc(a.summary)}</p>`:''}<div class="byline"><span>${a.author?'By '+esc(a.author)+' · ':''}${day(a.at)} · ${Math.max(1,Math.round(a.body.split(/\s+/).length/220))} min read</span>${share}</div><div class="agrid"><div class="amain">${a.img?`<img src="/api/img/${a.id}" alt="${esc(a.alt||a.title)}" style="max-width:100%;border-radius:8px">${a.credit?`<small>Photo: ${esc(a.credit)}</small>`:''}`:''}${a.body.split(/\n\s*\n/).map(x=>`<p>${esc(x)}</p>`).join('')}${(a.players||[]).length?`<div class="card"><h2>Find out more about ${a.players.length>1?'these players':'this player'}</h2><p>${a.players.map(n=>`<a class="btn" href="/players?name=${encodeURIComponent(n)}">${esc(n)}</a>`).join(' ')}</p></div>`:''}<aside class="disc"><b>Disclaimer:</b> Pictures are used for illustration and editorial purposes only, and all rights belong to their respective owners. Information is gathered from publicly available sources, including the internet, and may change after publication. Found a mistake or want an image removed? Email <a href="mailto:contact@crickangle.com">contact@crickangle.com</a>. See our <a href="/disclaimer">Disclaimer</a> and <a href="/editorial-policy">Editorial Policy</a>.</aside>${share}</div>${side}</div>${related}</article>`:'<article><h1>Story not found</h1><p><a href="/news">Back to news</a></p></article>';
    const page=shell.replace(/<main[^>]*>[\s\S]*<\/main>/,()=>`<main id="main" class="w">${body}</main>`).replace(/<title>.*?<\/title>/,()=>`<title>${esc(a?(a.seoTitle||a.title):'Not found')} | CrickAngle</title>`).replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${esc(a?(a.desc||a.summary):'')}">`).replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${esc(a?a.title:'Not found')}">`).replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${esc(a?a.summary:'')}">`).replace('https://crickangle.com/og.png',()=>a&&a.img?url.origin+'/api/img/'+a.id:'https://crickangle.com/og.png');
    const tagged=page.replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${esc(a?a.title:'Not found')}">`).replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${esc(a?a.summary:'')}">`).replace('https://crickangle.com/og.png',()=>a&&a.img?url.origin+'/api/img/'+a.id:'https://crickangle.com/og.png');
    return new Response(tagged,{status:a?200:404,headers:{'content-type':'text/html;charset=utf-8'}});
  }
  if(m==='GET'&&url.searchParams.get('id')){
    if(!authed(request,env))return json({error:'no'},401);
    return json(await env.CACHE.get('news:'+url.searchParams.get('id'),'json')||{});
  }
  if(m==='GET'){
    const q=(url.searchParams.get('q')||'').toLowerCase();
    const admin=authed(request,env),items=(await withReadTimes(env)).filter(i=>admin||isPublic(i)).filter(i=>!q||(i.title+' '+i.summary+' '+i.category).toLowerCase().includes(q));
    return json({items});
  }
  if(!authed(request,env))return json({error:'no'},401);
  if(m==='POST'){
    const b=await request.json();
    if(!b.title||!b.body||!b.summary)return json({error:'Headline, summary and story are required'},400);
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,4),when=goLive(b.publishAt,Date.now()),img=typeof b.image==='string'&&b.image.startsWith('data:image/jpeg;base64,')?b.image.slice(23):null;
    if(img&&img.length>2e6)return json({error:'Image too large'},400);
    const item={id,title:String(b.title).slice(0,160),category:String(b.category||'News').slice(0,30),summary:String(b.summary).slice(0,300),at:when,draft:!!b.draft,img:!!img,hero:!!b.hero,feat:!!b.feat,fx:num(b.fx),fy:num(b.fy),credit:String(b.credit||'').slice(0,80),author:String(b.author||'').slice(0,60),players:(Array.isArray(b.players)?b.players:[]).slice(0,6).map(x=>String(x).slice(0,60)),seoTitle:String(b.seoTitle||'').slice(0,70),desc:String(b.desc||'').slice(0,160),tags:String(b.tags||'').slice(0,200),alt:String(b.alt||'').slice(0,160),read:readMins(b.body)};
    await env.CACHE.put('news:'+id,JSON.stringify({...item,body:String(b.body).slice(0,30000)}));
    if(img)await env.CACHE.put('img:'+id,img);
    await env.CACHE.put('news:index',JSON.stringify([item,...await readIndex(env)].sort((x,y)=>y.at-x.at)));
    return json({ok:true,id});
  }
  if(m==='PUT'){
    const id=url.searchParams.get('id')||'',old=await env.CACHE.get('news:'+id,'json');
    if(!old)return json({error:'not found'},404);
    const b=await request.json(),img=typeof b.image==='string'&&b.image.startsWith('data:image/jpeg;base64,')?b.image.slice(23):null;
    if(img&&img.length>2e6)return json({error:'Image too large'},400);
    const meta={id,title:String(b.title||old.title).slice(0,160),category:String(b.category||old.category).slice(0,30),summary:String(b.summary||old.summary).slice(0,300),at:goLive(b.publishAt,(b.draft===false&&old.draft)||(b.publishAt===''&&old.at>Date.now())?Date.now():old.at),draft:b.draft!==undefined?!!b.draft:!!old.draft,img:old.img||!!img,hero:!!b.hero,feat:b.feat!==undefined?!!b.feat:old.feat,fx:b.fx!=null?num(b.fx):old.fx,fy:b.fy!=null?num(b.fy):old.fy,credit:b.credit!=null?String(b.credit).slice(0,80):old.credit,author:b.author!=null?String(b.author).slice(0,60):old.author,seoTitle:b.seoTitle?String(b.seoTitle).slice(0,70):old.seoTitle,desc:b.desc?String(b.desc).slice(0,160):old.desc,tags:b.tags?String(b.tags).slice(0,200):old.tags,alt:b.alt?String(b.alt).slice(0,160):old.alt,players:Array.isArray(b.players)?b.players.slice(0,6).map(x=>String(x).slice(0,60)):old.players,read:readMins(b.body!=null?b.body:old.body)};
    await env.CACHE.put('news:'+id,JSON.stringify({...meta,body:b.body!=null?String(b.body).slice(0,30000):old.body}));
    if(img)await env.CACHE.put('img:'+id,img);
    await env.CACHE.put('news:index',JSON.stringify((await readIndex(env)).map(i=>i.id===id?meta:i).sort((x,y)=>y.at-x.at)));
    return json({ok:true,id});
  }
  if(m==='DELETE'){
    const id=url.searchParams.get('id')||'';
    await env.CACHE.delete('news:'+id);await env.CACHE.delete('img:'+id);
    await env.CACHE.put('news:index',JSON.stringify((await readIndex(env)).filter(i=>i.id!==id)));
    return json({ok:true});
  }
  return json({error:'bad request'},405);
}

const NAT=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|united states( of america)?|usa|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|united arab emirates|uae|papua new guinea|italy)$/i;
const isIntl=m=>!/premier league|super league|big bash|t20 league|league t20|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc)\b/i.test(m.name)&&(/\bicc\b|world cup|asia cup|tour of|tri[- ]?series/i.test(m.name)||(m.teams||[]).every(t=>NAT.test(t.trim())));
async function openMatches(request,env){
  const d=await(await allMatches(new Request(new URL('/api/all',request.url)),env)).json();
  return (d.data||[]).filter(m=>!m.matchStarted&&!m.matchEnded&&!m.hidden&&startOf(m)>Date.now()&&m.teams&&m.teams.length===2&&!m.teams.some(t=>/^tbc$/i.test(t))&&isIntl(m));
}
async function predict(request,env){
  if(request.method==='POST'){
    const {id,pick}=await request.json().catch(()=>({}));
    if(!/^[\w-]{5,200}$/.test(id||'')||![0,1].includes(pick))return json({error:'bad request'},400);
    if(!(await openMatches(request,env)).some(m=>m.id===id))return json({error:'Voting is closed for this match'},400);
    const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+id)))].slice(0,8).map(b=>b.toString(16)).join('');
    const c=(await env.CACHE.get('pred:'+id,'json'))||[0,0];
    if(!await env.CACHE.get('pv:'+id+':'+h)){c[pick]++;await env.CACHE.put('pred:'+id,JSON.stringify(c),{expirationTtl:5184000});await env.CACHE.put('pv:'+id+':'+h,'1',{expirationTtl:5184000})}
    return json({counts:c});
  }
  const list=(await openMatches(request,env)).sort((a,b)=>startOf(a)-startOf(b)).slice(0,10);
  const items=await Promise.all(list.map(async m=>({id:m.id,name:m.name,teams:m.teams,teamInfo:m.teamInfo,dateTimeGMT:new Date(startOf(m)).toISOString(),venue:m.venue,counts:(await env.CACHE.get('pred:'+m.id,'json'))||[0,0]})));
  return json({items});
}

const dec=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]+>/g,'').trim();
export function parseFeed(xml,source){
  return [...xml.matchAll(/<item[\s\S]*?<\/item>/g)].map(m=>{
    const g=t=>{const r=m[0].match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>'));return r?dec(r[1]):''};
    return {title:g('title'),link:g('link'),date:Date.parse(g('pubDate'))||0,source:g('source')||source};
  }).filter(i=>i.title&&/^https?:\/\//.test(i.link));
}
async function radar(request,env,url){
  if(!authed(request,env))return json({error:'no'},401);
  const q=(url.searchParams.get('q')||'').trim().slice(0,60),key='radar:'+q.toLowerCase(),c=await env.CACHE.get(key,'json');
  if(c&&Date.now()-c.at<600000)return json(c);
  const feeds=[['Google News','https://news.google.com/rss/search?q='+encodeURIComponent((q?q+' ':'')+'cricket when:2d')+'&hl=en-US&gl=US&ceid=US:en',false],['BBC Sport','https://feeds.bbci.co.uk/sport/cricket/rss.xml',true],['ESPNcricinfo','https://www.espncricinfo.com/rss/content/story/feeds/0.xml',true]];
  const res=await Promise.allSettled(feeds.map(async([s,u,f])=>{const r=await fetch(u,{headers:{'user-agent':'CrickAngle/1.0'},signal:AbortSignal.timeout(6000)});if(!r.ok)throw 0;const items=parseFeed(await r.text(),s);return f&&q?items.filter(i=>i.title.toLowerCase().includes(q.toLowerCase())):items}));
  const items=res.flatMap(r=>r.status==='fulfilled'?r.value:[]).sort((a,b)=>b.date-a.date).slice(0,40);
  const out={at:Date.now(),items};
  if(items.length)await env.CACHE.put(key,JSON.stringify(out));
  return json(out);
}

const SYS="You are the news editor of CrickAngle, an independent cricket website with the line 'Cricket, through your angle'. Write original, professional, neutral English in your own words. Never copy sentences from sources. Use web search to check the facts and the latest coverage. Never invent quotes, scores or statistics; if something is unconfirmed, say so. Name the main player or team in the headline and early in the story. Reply with ONLY a JSON object, no other text.";
export function parseWrite(txt){
  const m=String(txt).match(/\{[\s\S]*\}/);let j;try{j=JSON.parse(m&&m[0])}catch{return null}
  if(!j||!j.headline||!j.body)return null;
  const s=(v,n)=>String(v??'').slice(0,n),p=j.poster||{},c=j.captions||{};
  return {headline:s(j.headline,160),category:s(j.category||'News',30),summary:s(j.summary,300),body:s(j.body,20000),poster:{tag:s(p.tag||'NEWS',24),white:s(p.white,60),cyan:s(p.cyan,60),subline:s(p.subline,120)},captions:{instagram:s(c.instagram,2200),x:s(c.x,300),facebook:s(c.facebook,1500)}};
}
async function write(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  if(!env.ANTHROPIC_API_KEY)return json({error:'The AI writer is not switched on yet. Add ANTHROPIC_API_KEY in Cloudflare (see the setup steps).'},503);
  const b=await request.json().catch(()=>({})),h=String(b.headline||'').slice(0,300);
  if(!h)return json({error:'Add a headline or topic first.'},400);
  const prompt=`Prepare a CrickAngle story from this news item.\nHeadline or topic: ${h}\nSource link (for reference, do not copy): ${String(b.link||'').slice(0,300)}\nPlayer or team to focus on: ${String(b.notes||'').slice(0,100)}\n\nReturn JSON with these keys: headline (professional, max 90 characters), category (News, Analysis, Pakistan, India, Leagues or similar), summary (max 160 characters), body (the full story: 5 to 7 paragraphs, 350 to 500 words, separated by blank lines, naming the key player in full), poster (object: tag like BREAKING or NEWS, white = first line of the picture headline in max 28 characters, cyan = second line in max 28 characters, subline = one short sentence), captions (object: instagram = caption with line breaks and 6 to 8 hashtags, x = post under 250 characters, facebook = short post).`;
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model:'claude-sonnet-5-5',max_tokens:3500,system:SYS,tools:[{type:'web_search_20250305',name:'web_search',max_uses:4}],messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(100000)});
    const d=await r.json();if(!r.ok)throw 0;
    const out=parseWrite((d.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n'));if(!out)throw 0;
    return json(out);
  }catch{return json({error:'The writer could not finish. Please try again in a minute.'},502)}
}

async function contact(request,env){
  const b=await request.json().catch(()=>null);if(!b)return json({error:'bad request'},400);
  if(b.website)return json({ok:true});
  const name=String(b.name||'').trim().slice(0,80),email=String(b.email||'').trim().slice(0,120),subject=String(b.subject||'General question').replace(/[\r\n]/g,' ').slice(0,60),message=String(b.message||'').trim().slice(0,3000);
  if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||message.length<10)return json({error:'Please enter your name, a valid email address and a message of at least 10 characters.'},400);
  const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('c'+ip)))].slice(0,8).map(x=>x.toString(16)).join(''),k='rl:'+h,n=Number(await env.CACHE.get(k))||0;
  if(n>=5)return json({error:'Too many messages from your connection. Please try again later.'},429);
  await env.CACHE.put(k,String(n+1),{expirationTtl:3600});
  const m={id:Date.now().toString(36),at:Date.now(),name,email,subject,message};
  const list=(await env.CACHE.get('msg:list','json'))||[];list.unshift(m);await env.CACHE.put('msg:list',JSON.stringify(list.slice(0,100)));
  try{
    if(env.MAILER&&env.NOTIFY_TO){
      const {EmailMessage}=await import('cloudflare:email');
      const raw=`From: CrickAngle Website <contact@crickangle.com>\r\nTo: ${env.NOTIFY_TO}\r\nReply-To: ${email}\r\nSubject: [CrickAngle] ${subject} from ${name.replace(/[\r\n]/g,' ')}\r\nMessage-ID: <${m.id}@crickangle.com>\r\nDate: ${new Date().toUTCString()}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nName: ${name}\r\nEmail: ${email}\r\nTopic: ${subject}\r\n\r\n${message}\r\n`;
      await env.MAILER.send(new EmailMessage('contact@crickangle.com',env.NOTIFY_TO,raw));
    }
  }catch{}
  return json({ok:true});
}
async function messages(request,env,url){
  if(!authed(request,env))return json({error:'no'},401);
  const list=(await env.CACHE.get('msg:list','json'))||[];
  if(request.method==='DELETE'){const id=url.searchParams.get('id');await env.CACHE.put('msg:list',JSON.stringify(list.filter(m=>m.id!==id)));return json({ok:true})}
  return json({items:list});
}

async function diag(env){
  const day='calls:'+new Date().toISOString().slice(0,10),out={callsToday:Number(await env.CACHE.get(day))||0,dailyCap:95};
  for(const k of ['currentMatches','matches']){
    const c=await env.CACHE.get('v2:'+k,'json');
    if(!c){out[k]='nothing saved yet';continue}
    const d=c.data||[];
    out[k]={savedMinutesAgo:Math.round((Date.now()-c.at)/60000),matchesInList:d.length,started:d.filter(m=>m.matchStarted).length,liveNow:d.filter(m=>m.matchStarted&&!m.matchEnded).length,lastFetchFailedRecently:!!await env.CACHE.get('fail:v2:'+k),
      totalAtSource:c.total||'unknown',
      liveLooking:d.filter(m=>!m.matchEnded&&(m.matchStarted||(m.status&&!/start|not started|yet to|tbc|schedule/i.test(m.status)))).slice(0,30).map(m=>m.name+' | '+m.status),
      mensInternationals:d.filter(m=>isIntl(m)&&!/women|u19|under|softball/i.test(m.name)).slice(0,20).map(m=>({match:m.name,started:m.matchStarted,ended:m.matchEnded,status:m.status,startTime:m.dateTimeGMT}))};
  }
  return out;
}
async function feed(request,env,p){
  if(!authed(request,env))return json({error:'no'},401);
  if(p==='/api/refresh'&&request.method==='POST'){
    for(const k of ['v2:currentMatches','v2:matches','fail:v2:currentMatches','fail:v2:matches'])await env.CACHE.delete(k);
    await onRequestGet({request:new Request(new URL('/api/live',request.url)),env,params:{type:'live'}});
    await onRequestGet({request:new Request(new URL('/api/upcoming',request.url)),env,params:{type:'upcoming'}});
  }
  return json(await diag(env));
}

async function reply(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  const b=await request.json().catch(()=>({})),list=(await env.CACHE.get('msg:list','json'))||[],m=list.find(x=>x.id===b.id);
  if(!m)return json({error:'Message not found.'},404);
  const text=String(b.text||'').trim().slice(0,5000);
  if(text.length<2)return json({error:'Write your reply first.'},400);
  if(!env.RESEND_API_KEY)return json({error:'Sending is not switched on yet. Add RESEND_API_KEY in Cloudflare (see the setup steps).'},503);
  const quoted=String(m.message).split('\n').map(l=>'> '+l).join('\n');
  try{
    const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from:'CrickAngle <contact@crickangle.com>',to:[m.email],reply_to:'contact@crickangle.com',subject:'Re: '+m.subject,html:((t)=>`<div style="background:#f5f7fa;padding:24px 12px;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e1e6eb"><div style="background:#071827;padding:18px 24px;border-bottom:4px solid #36BDF2;color:#fff;font-size:24px;font-weight:bold;font-style:italic">CRICK<span style="color:#36BDF2">/</span>ANGLE<div style="font-size:12px;font-style:normal;font-weight:normal;color:#9fb3c2">Cricket, through your angle</div></div><div style="padding:24px;color:#17212b;font-size:15px;line-height:1.6;white-space:pre-wrap">${t.replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';')}</div><div style="padding:16px 24px;background:#f5f7fa;font-size:12px;color:#687582"><a href="https://crickangle.com" style="color:#1186bd">crickangle.com</a> · contact@crickangle.com</div></div></div>`)(String(text+'\n\n--\nCrickAngle\ncrickangle.com\n\nOn '+new Date(m.at).toUTCString()+', '+m.name+' wrote:\n'+quoted)),text:text+'\n\n--\nCrickAngle\ncrickangle.com\n\nOn '+new Date(m.at).toUTCString()+', '+m.name+' wrote:\n'+quoted})});
    if(!r.ok)throw 0;
    m.replied=true;m.reply=text;m.repliedAt=Date.now();
    await env.CACHE.put('msg:list',JSON.stringify(list));
    return json({ok:true});
  }catch{return json({error:'The email could not be sent. Check your email setup and try again.'},502)}
}

const DEFP=[['Which cricket format do you enjoy most?',['Test cricket','One Day Internationals','T20','T10 and The Hundred']],['What wins a Test match most often?',['Strong batting','Quality bowling','Sharp fielding','Smart captaincy']],['How do you mostly follow cricket?',['On TV','Phone apps','Websites','Social media']],['Should more Tests be played as day-night matches?',['Yes','No','Only some of them']],['Which skill is the most exciting to watch?',['Fast bowling','Spin bowling','Big hitting','Brilliant fielding']],['How do you like to watch a match?',['At the ground','With family at home','With friends','Alone with the commentary']]];
async function curPoll(env){const l=(await env.CACHE.get('poll:list','json'))||[];if(l[0])return l[0];const wk=Math.floor(Date.now()/6048e5),i=wk%DEFP.length;return{id:'d'+i+'-'+wk,q:DEFP[i][0],opts:DEFP[i][1]}}
async function poll(request,env){
  const p=await curPoll(env);
  if(request.method==='POST'){
    const b=await request.json().catch(()=>({}));
    if(b.id!==p.id||!Number.isInteger(b.pick)||b.pick<0||b.pick>=p.opts.length)return json({error:'Voting is closed for this poll.'},400);
    const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('p'+ip+p.id)))].slice(0,8).map(x=>x.toString(16)).join(''),c=(await env.CACHE.get('pc:'+p.id,'json'))||p.opts.map(()=>0);
    if(!await env.CACHE.get('pv2:'+p.id+':'+h)){c[b.pick]++;await env.CACHE.put('pc:'+p.id,JSON.stringify(c),{expirationTtl:7776000});await env.CACHE.put('pv2:'+p.id+':'+h,'1',{expirationTtl:7776000})}
    return json({counts:c});
  }
  return json({id:p.id,q:p.q,opts:p.opts,counts:(await env.CACHE.get('pc:'+p.id,'json'))||p.opts.map(()=>0)});
}
async function polls(request,env,url){
  if(!authed(request,env))return json({error:'no'},401);
  const l=(await env.CACHE.get('poll:list','json'))||[];
  if(request.method==='POST'){
    const b=await request.json().catch(()=>({})),q=String(b.q||'').trim(),o=(Array.isArray(b.opts)?b.opts:[]).map(x=>String(x).trim().slice(0,60)).filter(Boolean).slice(0,6);
    if(q.length<5||q.length>140||o.length<2)return json({error:'Add a question (5 to 140 characters) and at least two options.'},400);
    l.unshift({id:'p'+Date.now().toString(36),q,opts:o,at:Date.now()});await env.CACHE.put('poll:list',JSON.stringify(l.slice(0,50)));return json({ok:true});
  }
  if(request.method==='DELETE'){const id=url.searchParams.get('id');await env.CACHE.put('poll:list',JSON.stringify(l.filter(x=>x.id!==id)));return json({ok:true})}
  const cur=await curPoll(env);
  return json({current:cur,items:await Promise.all(l.map(async x=>({...x,counts:(await env.CACHE.get('pc:'+x.id,'json'))||x.opts.map(()=>0)})))});
}

async function newsquiz(request,env){
  if(request.method==='GET'){
    const c=await env.CACHE.get('nq:current','json');
    return json(!c||Date.now()-c.at>36*3600*1000?{questions:[]}:c);
  }
  if(!authed(request,env))return json({error:'no'},401);
  if(request.method==='DELETE'){await env.CACHE.delete('nq:current');return json({ok:true})}
  const b=await request.json().catch(()=>({})),raw=Array.isArray(b.questions)?b.questions:[];
  const qs=raw.slice(0,5).map(x=>({q:String(x.q||x.question||'').slice(0,200),options:(Array.isArray(x.options)?x.options:[]).map(o=>String(o).slice(0,80)).slice(0,4),answer:Number(x.answer),explain:String(x.explain||x.explanation||'').slice(0,300)})).filter(x=>x.q&&x.options.length===4&&Number.isInteger(x.answer)&&x.answer>=0&&x.answer<4);
  if(qs.length<3)return json({error:'Need at least 3 valid questions, each with 4 options and a correct answer number from 0 to 3.'},400);
  await env.CACHE.put('nq:current',JSON.stringify({at:Date.now(),title:String(b.title||'').slice(0,80),questions:qs}));
  return json({ok:true,count:qs.length});
}
async function ssProbe(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  try{
    const r=await fetch('https://sportscore.com/api/widget/matches/?sport=cricket&limit=60',{headers:{'user-agent':'CrickAngle/1.0 (+https://crickangle.com)',accept:'application/json'},signal:AbortSignal.timeout(8000)});
    const t=await r.text();
    return json({httpStatus:r.status,characters:t.length,first3500Characters:t.slice(0,3500)});
  }catch{return json({error:'Could not reach SportScore from the site.'},502)}
}

async function ssMatches(env){
  const c=await env.CACHE.get('ss:m','json');if(c&&Date.now()-c.at<120000)return c.data;
  try{
    const r=await fetch('https://sportscore.com/api/widget/matches/?sport=cricket&limit=80',{headers:{'user-agent':'CrickAngle/1.0 (+https://crickangle.com)',accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw 0;const d=await r.json(),list=(Array.isArray(d.matches)?d.matches:[]).filter(m=>m.home&&m.away).map(m=>{
      const s=String(m.status||'').toLowerCase(),live=s==='live'||s==='inprogress',ended=/\b(finished|ended|result|completed?|cancell?ed|abandoned|postponed|abnormal)\b/.test(s),t=String(m.time||'').replace(/(\+00:00|Z)$/,''),sc=x=>x&&x!=='-'?String(x):'';
      return{id:'ss-'+m.home_slug+'-'+m.away_slug+'-'+t.slice(0,10),name:m.home+' vs '+m.away+', '+(m.competition||'Cricket'),teams:[m.home,m.away],matchStarted:live||ended,matchEnded:ended,status:m.status_text||m.status||'',dateTimeGMT:t,venue:'',ss:[sc(m.home_score),sc(m.away_score)],link:/^\/cricket\//.test(m.url||'')?'https://sportscore.com'+m.url:'',src:'ss'};
    });
    await env.CACHE.put('ss:m',JSON.stringify({at:Date.now(),data:list}));return list;
  }catch{return c?c.data:[]}
}
const teamKey=n=>String(n).toLowerCase().replace(/&/g,'and').replace(/\(w\)|\bw$/,' women').replace(/\b(cc|cricket( team| club| association)?)\b/g,'').replace(/[^a-z0-9]/g,'');
const pairKey=m=>(m.teams||[]).map(teamKey).sort().join('|');
const startOf=m=>Date.parse(String(m.dateTimeGMT||m.date||'').replace(/(T[\d:.]+)$/,'$1Z'))||0;
const DONE=/\bwon\b|match tied|match drawn|\bdrawn\b|no result|abandon|cancel|postpone|abnormal|walkover/i;
export function mergeMatches(main,extra){
  const out=[],seen=new Map();
  const find=m=>/^(tbc\|?)*$/.test(pairKey(m))?null:(seen.get(pairKey(m))||[]).find(x=>Math.abs(startOf(x)-startOf(m))<12*36e5);
  const add=m=>{const k=pairKey(m);if(!seen.has(k))seen.set(k,[]);seen.get(k).push(m);out.push(m)};
  const ids=new Set();
  for(const m of main){if(ids.has(m.id))continue;ids.add(m.id);if(!find(m))add({...m})}
  for(const s of extra){
    const x=find(s);
    if(!x){add({...s});continue}
    x.link=x.link||s.link;
    if(!x.ss&&!(x.score&&x.score.length)&&s.ss&&(s.ss[0]||s.ss[1]))x.ss=teamKey(x.teams[0])===teamKey(s.teams[0])?s.ss:[s.ss[1],s.ss[0]];
    if(s.matchEnded){x.matchStarted=true;x.matchEnded=true}
    else if(s.matchStarted&&!x.matchEnded){x.matchStarted=true;if(/not started|starts at/i.test(x.status||''))x.status=s.status}
  }
  for(const m of out)if(DONE.test(m.status||'')){m.matchStarted=true;m.matchEnded=true}
  return out;
}
// Matches the admin types in by hand. They use no feed calls and always win over the feed.
export function applyManual(data,list){
  const out=data.map(m=>({...m}));
  for(const e of list){
    const probe={teams:e.teams,dateTimeGMT:e.dateTimeGMT};
    let x=out.find(m=>m.id===e.id)||out.find(m=>pairKey(m)===pairKey(probe)&&Math.abs(startOf(m)-startOf(probe))<12*36e5);
    if(!x){x={id:e.id};out.push(x)}
    const flip=x.teams&&teamKey(x.teams[0])===teamKey(e.teams[1]);
    Object.assign(x,{name:e.teams.join(' vs ')+', '+[e.desc,e.series||'Other matches'].filter(Boolean).join(', '),teams:e.teams,venue:e.venue||x.venue||'',dateTimeGMT:e.dateTimeGMT,matchStarted:e.state!=='up',matchEnded:e.state==='res',status:e.status||{up:'Match not started',live:'In progress',res:'Match finished'}[e.state],admin:e.state,manualId:e.id});
    if(e.ss[0]||e.ss[1])x.ss=e.ss;else if(flip&&x.ss)x.ss=[x.ss[1],x.ss[0]];
  }
  return out;
}
async function manualMatch(request,env){
  if(request.method!=='POST')return json({error:'bad request'},405);
  if(!authed(request,env))return json({error:'no'},401);
  const b=await request.json().catch(()=>({}));
  let list=((await env.CACHE.get('match:manual','json'))||[]).filter(e=>Date.now()-startOf(e)<45*864e5);
  if(typeof b.remove==='string')list=list.filter(e=>e.id!==b.remove);
  else{
    const m=b.match||{},cut=(v,n)=>String(v??'').replace(/,/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
    const teams=[cut(m.teams?.[0],50),cut(m.teams?.[1],50)],state=m.state;
    if(!teams[0]||!teams[1])return json({error:'Add both team names.'},400);
    if(!['up','live','res'].includes(state))return json({error:'Choose upcoming, live or result.'},400);
    let t=Date.parse(m.dateTimeGMT||'');
    if(!t){if(state==='up')return json({error:'An upcoming match needs a date and time.'},400);t=Date.now()}
    const id=/^[\w-]{5,200}$/.test(m.id||'')?m.id:'m-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
    list=list.filter(e=>e.id!==id);
    list.push({id,teams,series:cut(m.series,100),desc:cut(m.desc,40),venue:cut(m.venue,80),dateTimeGMT:new Date(t).toISOString().slice(0,19),state,status:String(m.status||'').trim().slice(0,160),ss:[cut(m.ss?.[0],30),cut(m.ss?.[1],30)]});
  }
  await env.CACHE.put('match:manual',JSON.stringify(list.slice(-80)));
  return json({ok:true});
}

// International tours, read from the Wikipedia season pages
const MONTHS=/^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/;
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
async function tours(env){
  const saved=await env.CACHE.get('tours:v2','json');
  if(saved&&Date.now()-saved.at<12*36e5)return json(saved);
  const res=await Promise.allSettled(seasonPages(new Date()).map(async p=>{const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/html/'+encodeURIComponent(p),{headers:{'user-agent':'CrickAngle/1.0 (contact@crickangle.com)'},signal:AbortSignal.timeout(10000)});if(!r.ok)throw 0;return parseTours(await r.text()).map(t=>({...t,url:t.url||'https://en.wikipedia.org/wiki/'+encodeURIComponent(p)}))}));
  const seen=new Map();
  for(const t of res.flatMap(r=>r.status==='fulfilled'?r.value:[]))seen.set([t.date,t.home,t.away,t.women].join('|'),t);
  const items=[...seen.values()].filter(t=>t.start>Date.now()-60*864e5).sort((a,b)=>a.start-b.start);
  if(!items.length)return saved?json({...saved,stale:true}):json({error:'unavailable'},503);
  const fresh={at:Date.now(),items:items.map(t=>({...t,key:tourKey(t)}))};await env.CACHE.put('tours:v2',JSON.stringify(fresh));return json(fresh);
}

const CODE={IND:'India',SL:'Sri Lanka',SRI:'Sri Lanka',AUS:'Australia',ENG:'England',PAK:'Pakistan',NZ:'New Zealand',NZL:'New Zealand',RSA:'South Africa',SA:'South Africa',WI:'West Indies',WIN:'West Indies',BAN:'Bangladesh',AFG:'Afghanistan',ZIM:'Zimbabwe',IRE:'Ireland',SCO:'Scotland',NED:'Netherlands',NEP:'Nepal',NAM:'Namibia',USA:'USA',UAE:'UAE',OMA:'Oman',CAN:'Canada',THA:'Thailand'};
const DEMONYM={India:'Indian',Australia:'Australian',England:'English',Pakistan:'Pakistani','New Zealand':'New_Zealand','South Africa':'South_African','Sri Lanka':'Sri_Lankan','West Indies':'West_Indian',Bangladesh:'Bangladeshi',Afghanistan:'Afghan',Zimbabwe:'Zimbabwean',Ireland:'Irish',Scotland:'Scottish',Netherlands:'Dutch',Nepal:'Nepalese'};
const tourKey=t=>[t.date,t.home,t.away,t.women?'w':'m'].join('|');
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
async function tour(request,env){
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

async function allMatches(request,env){
  const get=async t=>{try{return await(await onRequestGet({request:new Request(new URL('/api/'+t,request.url)),env,params:{type:t}})).json()}catch{return{}}};
  const [a,b,s]=await Promise.all([get('live'),get('upcoming'),ssMatches(env)]);
  const hidden=new Set(((await env.CACHE.get('site:settings','json'))||{}).hidden||[]),admin=authed(request,env);
  const manual=(await env.CACHE.get('match:manual','json'))||[];
  const data=applyManual(mergeMatches([...(a.data||[]),...(b.data||[])],s),manual).filter(m=>admin||!hidden.has(m.id)).map(m=>hidden.has(m.id)?{...m,hidden:true}:m);
  return json({data,at:a.at||Date.now(),stale:!!a.stale});
}
async function ipHash(request){const ip=request.headers.get('cf-connecting-ip')||'';return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bf'+ip)))].slice(0,8).map(x=>x.toString(16)).join('')}
export default {
  async fetch(request,env,ctx){
    const key=request.headers.get('x-admin');let k;
    if(key&&env.CACHE){k='bf:'+await ipHash(request);if((Number(await env.CACHE.get(k))||0)>=10)return json({error:'Too many wrong passwords. Please try again in 15 minutes.'},429)}
    const path=new URL(request.url).pathname;
    if(path==='/api/safety'){
      if(!env.ADMIN_PASSWORD||key!==env.ADMIN_PASSWORD){if(key&&env.CACHE)await env.CACHE.put(k,String((Number(await env.CACHE.get(k))||0)+1),{expirationTtl:900});return json({error:'no'},401)}
      const get=async n=>await env.CACHE.get(n,'json');
      if(new URL(request.url).searchParams.has('backup')){
        const index=(await get('news:index'))||[],stories=[];
        for(const i of index.slice(0,400))stories.push(await get('news:'+i.id));
        const data={made:new Date().toISOString(),index,stories};
        for(const n of ['site:settings','site:plan','msg:list','poll:list','nq:current','match:manual'])data[n]=await get(n);
        return new Response(JSON.stringify(data),{headers:{'content-type':'application/json','cache-control':'no-store'}})
      }
      return new Response(JSON.stringify((await get('site:log'))||[]),{headers:{'content-type':'application/json','cache-control':'no-store'}})
    }
    const res=await APP.fetch(request,env,ctx);
    if(key&&env.CACHE&&res.status===401)await env.CACHE.put(k,String((Number(await env.CACHE.get(k))||0)+1),{expirationTtl:900});
    if(key&&res.ok&&env.CACHE&&request.method!=='GET'){
      try{const log=(await env.CACHE.get('site:log','json'))||[];log.unshift({at:Date.now(),what:request.method+' '+path});await env.CACHE.put('site:log',JSON.stringify(log.slice(0,100)))}catch{}
    }
    if(request.method==='GET'&&res.ok&&(res.headers.get('content-type')||'').includes('text/html')){
      const html=(await res.text()).replace(/<link rel="canonical"[^>]*>/g,'').replace(/<\/(title)>/,'</title><link rel="canonical" href="https://crickangle.com'+path.replace(/[^\w\/-]/g,'')+'">');
      const h=new Headers(res.headers);h.delete('content-length');return new Response(html,{status:res.status,headers:h})
    }
    return res;
  }
};
