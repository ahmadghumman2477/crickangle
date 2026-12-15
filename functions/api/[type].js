const MIN=60,HOUR=3600;
const ROUTES={live:['currentMatches',20*MIN],results:['currentMatches',20*MIN],upcoming:['matches',12*HOUR],events:['series',24*HOUR],series:['series_info',12*HOUR,true],card:['match_scorecard',20*MIN,true]};
const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export async function onRequestGet({request,env,params}){
  const route=ROUTES[params.type];
  if(!route||!env.CACHE||!env.CRICKET_API_KEY)return json({error:'unavailable'},503);
  const [endpoint,ttl,needsId]=route;
  const id=new URL(request.url).searchParams.get('id')||'';
  if(needsId&&!/^[0-9a-f-]{36}$/i.test(id))return json({error:'bad id'},400);
  const key=endpoint+(needsId?':'+id:'');
  const saved=await env.CACHE.get(key,'json');
  if(saved&&Date.now()-saved.at<ttl*1000)return json(saved);
  const fallback=()=>saved?json({...saved,stale:true}):json({error:'unavailable'},503);
  const day='calls:'+new Date().toISOString().slice(0,10);
  const used=Number(await env.CACHE.get(day))||0;
  if(used>=95||await env.CACHE.get('fail:'+key))return fallback();
  await env.CACHE.put(day,String(used+1),{expirationTtl:2*24*HOUR});
  try{
    const u=new URL('https://api.cricapi.com/v1/'+endpoint);
    u.searchParams.set('apikey',env.CRICKET_API_KEY);
    u.searchParams.set(needsId?'id':'offset',needsId?id:'0');
    const r=await (await fetch(u)).json();
    if(r.status!=='success'||!r.data)throw new Error('api');
    const fresh={at:Date.now(),data:r.data};
    await env.CACHE.put(key,JSON.stringify(fresh));
    return json(fresh);
  }catch{
    await env.CACHE.put('fail:'+key,'1',{expirationTtl:300});
    return fallback();
  }
}
