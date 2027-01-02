import { seoHead, jpegSize, when } from './story-seo.js';
import { json, num, esc, authed, readIndex, isPublic, readMins, goLive } from './core.js';
import { predict } from './polls.js';

// Older stories were saved without a reading time: work it out once
export async function withReadTimes(env){
  const idx=await readIndex(env),todo=idx.filter(i=>!i.read).slice(0,25);
  if(!todo.length)return idx;
  await Promise.all(todo.map(async i=>{const a=await env.CACHE.get('news:'+i.id,'json');i.read=readMins(a?.body)}));
  await env.CACHE.put('news:index',JSON.stringify(idx));return idx;
}
export async function news(request,env,url){
  const p=url.pathname,m=request.method;
  if(p==='/api/predict')return predict(request,env);
  if(p==='/api/auth')return authed(request,env)?json({ok:true}):json({error:'no'},401);
  if(p.startsWith('/api/img/')){
    const owner=(await readIndex(env)).find(i=>i.id===p.slice(9));
    const b=owner&&!owner.imgOk&&!request.headers.get('x-admin')?null:await env.CACHE.get('img:'+p.slice(9));if(!b)return new Response('',{status:404});
    return new Response(Uint8Array.from(atob(b),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=86400'}});
  }
  if(p.startsWith('/story/')){
    const stored=await env.CACHE.get('news:'+p.slice(7),'json'),a=stored&&isPublic(stored)?stored:null;
    const shell=await (await env.ASSETS.fetch(new URL('/about',url))).text();
    const more=a?(await readIndex(env)).filter(i=>isPublic(i)&&i.id!==a.id).sort((x,y)=>(y.category===a.category)-(x.category===a.category)||y.at-x.at).slice(0,6):[];
    const day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    const thumb=i=>`<div class="ph"${i.img?` style="--img:url(/api/img/${i.id})"`:''}></div>`;
    const side=`<aside class="aside">${more.length?`<section class="box"><h2>Related news</h2>${more.slice(0,3).map(i=>`<a class="rel" href="/story/${i.id}">${thumb(i)}<span><b>${esc(i.title)}</b><small>${day(i.at)}${i.read?' · '+i.read+' min read':''}</small></span></a>`).join('')}</section>`:''}<section class="box"><h2>Latest scores</h2><div id="ascores"><p>Loading scores…</p></div><p><a href="/fixtures">View all matches →</a></p></section></aside><script src="/flags.js" defer></script><script src="/match.js" defer></script><script src="/article.js" defer></script>`;
    const size=a?.imgOk?jpegSize(await env.CACHE.get('img:'+a.id)):'';
    const link=encodeURIComponent(url.origin+p),text=a?encodeURIComponent(a.title):'';
    const share=`<div class="share"><a href="https://wa.me/?text=${text}%20${link}" target="_blank" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?text=${text}&url=${link}" target="_blank" rel="noopener">Share on X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${link}" target="_blank" rel="noopener">Facebook</a><button type="button" data-copy>Copy link</button></div>`;
    const rest=more.length>3?more.slice(3):more;
    const related=rest.length?`<section class="mores"><h2>More stories</h2><div class="mgrid">${rest.map(i=>`<a class="card" href="/story/${i.id}">${thumb(i)}<small>${esc(i.category)}</small><h3>${esc(i.title)}</h3><small>${day(i.at)}</small></a>`).join('')}</div></section>`:'';
    const body=a?`<article class="story"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/latest">News</a> › ${esc(a.category)}</nav><span class="tag">${esc(a.category)}</span><h1>${esc(a.title)}</h1>${a.summary?`<p class="stand">${esc(a.summary)}</p>`:''}<div class="byline"><span>${a.author?'By '+esc(a.author)+' · ':''}Published ${when(a.at)}${a.updated&&a.updated-a.at>6e4?' · Updated '+when(a.updated):''} · ${Math.max(1,Math.round(a.body.split(/\s+/).length/220))} min read</span>${share}</div><div class="agrid"><div class="amain">${a.imgOk?`<img src="/api/img/${a.id}" alt="${esc(a.alt||a.title)}" ${size} style="max-width:100%;height:auto;border-radius:8px"><small class="cap">${esc(a.alt||'')}${a.credit?' Photo: '+esc(a.credit):''}</small>`:''}${a.body.split(/\n\s*\n/).map(x=>`<p>${esc(x)}</p>`).join('')}${(a.players||[]).length?`<div class="card"><h2>Find out more about ${a.players.length>1?'these players':'this player'}</h2><p>${a.players.map(n=>`<a class="btn" href="/players?name=${encodeURIComponent(n)}">${esc(n)}</a>`).join(' ')}</p></div>`:''}<aside class="disc"><b>Note:</b> Match details can change after publication. Found a mistake, or a picture that should not be here? Email <a href="mailto:contact@crickangle.com">contact@crickangle.com</a>. See our <a href="/disclaimer">Disclaimer</a> and <a href="/editorial-policy">Editorial Policy</a>.</aside>${rest.length?`<p class="alsor"><b>Also read:</b> <a href="/story/${rest[0].id}">${esc(rest[0].title)}</a></p>`:''}</div>${side}</div>${related}</article>`:'<article><h1>Story not found</h1><p><a href="/latest">Back to news</a></p></article>';
    const page=shell.replace(/<main[^>]*>[\s\S]*<\/main>/,()=>`<main id="main" class="w">${body}</main>`).replace(/<title>.*?<\/title>/,()=>`<title>${esc(a?(a.seoTitle||a.title):'Not found')} | CrickAngle</title>`).replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${esc(a?(a.desc||a.summary):'')}">`).replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${esc(a?a.title:'Not found')}">`).replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${esc(a?a.summary:'')}">`).replace('https://crickangle.com/og.png',()=>a&&a.imgOk?url.origin+'/api/img/'+a.id:'https://crickangle.com/og.png');
    const tagged=page.replace(/<meta property="og:title" content="[^"]*">/,()=>`<meta property="og:title" content="${esc(a?a.title:'Not found')}">`).replace(/<meta property="og:description" content="[^"]*">/,()=>`<meta property="og:description" content="${esc(a?a.summary:'')}">`).replace('https://crickangle.com/og.png',()=>a&&a.imgOk?url.origin+'/api/img/'+a.id:'https://crickangle.com/og.png');
    return new Response(seoHead(tagged,a,p),{status:a?200:404,headers:{'content-type':'text/html;charset=utf-8'}});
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
    const item={id,title:String(b.title).slice(0,160),match:String(b.match||'').slice(0,120),category:String(b.category||'News').slice(0,30),summary:String(b.summary).slice(0,300),at:when,draft:!!b.draft,img:!!img,hero:!!b.hero,feat:!!b.feat,fx:num(b.fx),fy:num(b.fy),credit:String(b.credit||'').slice(0,80),author:String(b.author||'').slice(0,60),imgOk:!!(img&&b.confirmed),review:!!(b.review&&b.draft),order:Number(b.order)||0,players:(Array.isArray(b.players)?b.players:[]).slice(0,6).map(x=>String(x).slice(0,60)),seoTitle:String(b.seoTitle||'').slice(0,70),desc:String(b.desc||'').slice(0,160),tags:String(b.tags||'').slice(0,200),alt:String(b.alt||'').slice(0,160),read:readMins(b.body)};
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
    const meta={id,updated:Date.now(),imgOk:img?!!b.confirmed:!!old.imgOk,review:b.review!=null?!!b.review:!!old.review,order:b.order!=null?Number(b.order)||0:old.order||0,title:String(b.title||old.title).slice(0,160),match:b.match!=null?String(b.match).slice(0,120):old.match||'',category:String(b.category||old.category).slice(0,30),summary:String(b.summary||old.summary).slice(0,300),at:goLive(b.publishAt,(b.draft===false&&old.draft)||(b.publishAt===''&&old.at>Date.now())?Date.now():old.at),draft:b.draft!==undefined?!!b.draft:!!old.draft,img:old.img||!!img,hero:!!b.hero,feat:b.feat!==undefined?!!b.feat:old.feat,fx:b.fx!=null?num(b.fx):old.fx,fy:b.fy!=null?num(b.fy):old.fy,credit:b.credit!=null?String(b.credit).slice(0,80):old.credit,author:b.author!=null?String(b.author).slice(0,60):old.author,seoTitle:b.seoTitle?String(b.seoTitle).slice(0,70):old.seoTitle,desc:b.desc?String(b.desc).slice(0,160):old.desc,tags:b.tags?String(b.tags).slice(0,200):old.tags,alt:b.alt?String(b.alt).slice(0,160):old.alt,players:Array.isArray(b.players)?b.players.slice(0,6).map(x=>String(x).slice(0,60)):old.players,read:readMins(b.body!=null?b.body:old.body)};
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
export const dec=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]+>/g,'').trim();
export function parseFeed(xml,source){
  return [...xml.matchAll(/<item[\s\S]*?<\/item>/g)].map(m=>{
    const g=t=>{const r=m[0].match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>'));return r?dec(r[1]):''};
    return {title:g('title'),link:g('link'),date:Date.parse(g('pubDate'))||0,source:g('source')||source};
  }).filter(i=>i.title&&/^https?:\/\//.test(i.link));
}
export async function radar(request,env,url){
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
export const SYS="You are the news editor of CrickAngle, an independent cricket website with the line 'Cricket, through your angle'. Write original, professional, neutral English in your own words. Never copy sentences from sources. Use web search to check the facts and the latest coverage. Never invent quotes, scores or statistics; if something is unconfirmed, say so. Name the main player or team in the headline and early in the story. Reply with ONLY a JSON object, no other text.";
export function parseWrite(txt){
  const m=String(txt).match(/\{[\s\S]*\}/);let j;try{j=JSON.parse(m&&m[0])}catch{return null}
  if(!j||!j.headline||!j.body)return null;
  const s=(v,n)=>String(v??'').slice(0,n),p=j.poster||{},c=j.captions||{};
  return {headline:s(j.headline,160),category:s(j.category||'News',30),summary:s(j.summary,300),body:s(j.body,20000),poster:{tag:s(p.tag||'NEWS',24),white:s(p.white,60),cyan:s(p.cyan,60),subline:s(p.subline,120)},captions:{instagram:s(c.instagram,2200),x:s(c.x,300),facebook:s(c.facebook,1500)}};
}
export async function write(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  if(!env.ANTHROPIC_API_KEY)return json({error:'The AI writer is not switched on yet. Add ANTHROPIC_API_KEY in Cloudflare (see the setup steps).'},503);
  const b=await request.json().catch(()=>({})),h=String(b.headline||'').slice(0,300);
  if(!h)return json({error:'Add a headline or topic first.'},400);
  const prompt=`Prepare a CrickAngle story from this news item.\nHeadline or topic: ${h}\nSource link (for reference, do not copy): ${String(b.link||'').slice(0,300)}\nPlayer or team to focus on: ${String(b.notes||'').slice(0,100)}\n\nReturn JSON with these keys: headline (professional, max 90 characters), category (News, Analysis, Pakistan, India, Leagues or similar), summary (max 160 characters), body (the full story: 5 to 7 paragraphs, 350 to 500 words, separated by blank lines, naming the key player in full), poster (object: tag like BREAKING or NEWS, white = first line of the picture headline in max 28 characters, cyan = second line in max 28 characters, subline = one short sentence), captions (object: instagram = caption with line breaks and 6 to 8 hashtags, x = post under 250 characters, facebook = short post).`;
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model:'claude-sonnet-5-6',max_tokens:3500,system:SYS,tools:[{type:'web_search_20250305',name:'web_search',max_uses:4}],messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(100000)});
    const d=await r.json();if(!r.ok)throw 0;
    const out=parseWrite((d.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n'));if(!out)throw 0;
    return json(out);
  }catch{return json({error:'The writer could not finish. Please try again in a minute.'},502)}
}
export async function newsquiz(request,env){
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
