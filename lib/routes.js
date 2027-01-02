import { secure, tooMany } from './security.js';
import { setSalt } from './core.js';
import { newSession, validSession, failures, addFailure } from './auth.js';
import { restore } from './restore.js';
import { json, ipHash } from './core.js';
import { APP } from './app.js';

const routes = {
  async fetch(request,env,ctx){
    let key=request.headers.get('x-admin'),k;
    if(key?.startsWith('s.')&&await validSession(key,env.ADMIN_PASSWORD)){
      const headers=new Headers(request.headers);headers.set('x-admin',env.ADMIN_PASSWORD);request=new Request(request,{headers});key=env.ADMIN_PASSWORD;
    }
    if(key&&env.CACHE){k='bf:'+await ipHash(request);if(await failures(env,k)>=10)return json({error:'Too many wrong passwords. Please try again in 15 minutes.'},429)}
    const path=new URL(request.url).pathname;
    if(path==='/api/session'||(path==='/api/safety'&&request.method==='POST')){
      if(!env.ADMIN_PASSWORD||key!==env.ADMIN_PASSWORD){if(k)await addFailure(env,k);return json({error:'no'},401)}
      return path==='/api/session'?json({token:await newSession(env.ADMIN_PASSWORD)}):restore(request,env);
    }
    if(key&&path==='/api/news'&&(request.method==='POST'||request.method==='PUT')){
      const b=await request.clone().json().catch(()=>null);
      if(b&&b.draft!==true&&b.confirmed!==true&&key===env.ADMIN_PASSWORD)return json({error:'Confirm facts, your own view and picture rights before publishing'},400);
    }
    if(path==='/api/safety'){
      if(!env.ADMIN_PASSWORD||key!==env.ADMIN_PASSWORD){if(key&&env.CACHE)await addFailure(env,k);return json({error:'no'},401)}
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
    if(key&&env.CACHE&&res.status===401)await addFailure(env,k);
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

export default {
  async fetch(request, env, ctx) {
    setSalt(env);
    const path = new URL(request.url).pathname;
    if (request.method === 'POST' && ['/api/poll', '/api/polls', '/api/predict', '/api/views', '/api/react'].includes(path) && !request.headers.get('x-admin') && tooMany(request))
      return secure(new Response(JSON.stringify({ error: 'Too many votes. Please wait a minute.' }), { status: 429, headers: { 'content-type': 'application/json' } }));
    return secure(await routes.fetch(request, env, ctx));
  },
};
