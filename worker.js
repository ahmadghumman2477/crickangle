import { onRequestGet } from './functions/api/[type].js';

const WIKI={'men-test':["ICC_Men's_Test_Team_Rankings",0],'men-odi':["ICC_Men's_ODI_Team_Rankings",0],'men-t20i':["ICC_Men's_T20I_Team_Rankings",0],'women-odi':["ICC_Women's_ODI_and_T20I_Team_Rankings",0],'women-t20i':["ICC_Women's_ODI_and_T20I_Team_Rankings",1]};
const clean=s=>s.replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>|<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#?\w+;/g,'').replace(/\s+/g,' ').trim();
export function parseRankings(html,index){
  const out=[];let from=0,t;
  while((t=html.indexOf('<table',from))>-1){
    const end=html.indexOf('</table>',t);if(end<0)break;from=end+8;
    const rows=[...html.slice(t,end).matchAll(/<tr[\s\S]*?<\/tr>/g)].map(r=>[...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c=>clean(c[1])));
    const head=rows[0]||[],ti=head.indexOf('Team'),mi=head.indexOf('Matches'),ri=head.indexOf('Rating');
    if(ti<0||ri<0||mi<0)continue;
    const teams=rows.slice(1).filter(r=>r[ri]&&/^\d+$/.test(r[ri].replace(/,/g,''))).map((r,i)=>({pos:i+1,team:r[ti],matches:r[mi],rating:r[ri]}));
    if(teams.length<8)continue;
    const after=clean(html.slice(end,end+900)),m=after.match(/Source:.*?(\d{1,2} [A-Z][a-z]+ \d{4})/);
    out.push({teams,date:m?m[1]:null});
  }
  return out[index]||null;
}
async function rankings(request,env){
  const f=new URL(request.url).searchParams.get('f'),src=WIKI[f];
  if(!src||!env.CACHE)return json({error:'bad request'},400);
  const key='rank:'+f,saved=await env.CACHE.get(key,'json');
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
const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/rankings') return rankings(request, env);
    const url = new URL(request.url), p = url.pathname;
    if (p === '/api/news' || p === '/api/auth' || p.startsWith('/api/img/') || p.startsWith('/story/')) return news(request, env, url);
    const match = new URL(request.url).pathname.match(/^\/api\/([a-z]+)$/);
    if (match && request.method === 'GET') {
      return onRequestGet({ request, env, params: { type: match[1] } });
    }
    return new Response('Page not found', { status: 404 });
  }
};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const authed=(r,env)=>!!env.ADMIN_PASSWORD&&r.headers.get('x-admin')===env.ADMIN_PASSWORD;
const readIndex=async env=>(await env.CACHE.get('news:index','json'))||[];
async function news(request,env,url){
  const p=url.pathname,m=request.method;
  if(p==='/api/auth')return authed(request,env)?json({ok:true}):json({error:'no'},401);
  if(p.startsWith('/api/img/')){
    const b=await env.CACHE.get('img:'+p.slice(9));if(!b)return new Response('',{status:404});
    return new Response(Uint8Array.from(atob(b),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=86400'}});
  }
  if(p.startsWith('/story/')){
    const a=await env.CACHE.get('news:'+p.slice(7),'json');
    const shell=await (await env.ASSETS.fetch(new URL('/about',url))).text();
    const body=a?`<article><small>${esc(a.category)} · ${new Date(a.at).toLocaleDateString('en-GB',{dateStyle:'long'})}</small><h1>${esc(a.title)}</h1>${a.img?`<img src="/api/img/${a.id}" alt="${esc(a.title)}" style="max-width:100%;border-radius:8px">`:''}${a.body.split(/\n\s*\n/).map(x=>`<p>${esc(x)}</p>`).join('')}</article>`:'<article><h1>Story not found</h1><p><a href="/news">Back to news</a></p></article>';
    const page=shell.replace(/<main class="w">[\s\S]*<\/main>/,()=>`<main class="w">${body}</main>`).replace(/<title>.*?<\/title>/,()=>`<title>${esc(a?a.title:'Not found')} | Cricket Angle</title>`).replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${esc(a?a.summary:'')}">`);
    return new Response(page,{status:a?200:404,headers:{'content-type':'text/html;charset=utf-8'}});
  }
  if(m==='GET'){
    const q=(url.searchParams.get('q')||'').toLowerCase();
    const items=(await readIndex(env)).filter(i=>!q||(i.title+' '+i.summary+' '+i.category).toLowerCase().includes(q));
    return json({items});
  }
  if(!authed(request,env))return json({error:'no'},401);
  if(m==='POST'){
    const b=await request.json();
    if(!b.title||!b.body||!b.summary)return json({error:'Headline, summary and story are required'},400);
    const id=Date.now().toString(36),img=typeof b.image==='string'&&b.image.startsWith('data:image/jpeg;base64,')?b.image.slice(23):null;
    if(img&&img.length>2e6)return json({error:'Image too large'},400);
    const item={id,title:String(b.title).slice(0,160),category:String(b.category||'News').slice(0,30),summary:String(b.summary).slice(0,300),at:Date.now(),img:!!img};
    await env.CACHE.put('news:'+id,JSON.stringify({...item,body:String(b.body).slice(0,30000)}));
    if(img)await env.CACHE.put('img:'+id,img);
    await env.CACHE.put('news:index',JSON.stringify([item,...await readIndex(env)]));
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
