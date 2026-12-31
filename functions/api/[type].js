const MIN=60,HOUR=3600;
const ROUTES={live:['currentMatches',60*MIN,0,2],results:['currentMatches',60*MIN,0,2],upcoming:['matches',12*HOUR,0,4],events:['series',24*HOUR,0,1],series:['series_info',12*HOUR,1,1],card:['match_scorecard',20*MIN,1,1]};
const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export async function onRequestGet({request,env,params}){
  const route=ROUTES[params.type];
  if(!route||!env.CACHE||!env.CRICKET_API_KEY)return json({error:'unavailable'},503);
  const [endpoint,ttl,needsId,pages]=route;
  const id=new URL(request.url).searchParams.get('id')||'';
  if(needsId&&!/^[0-9a-f-]{36}$/i.test(id))return json({error:'bad id'},400);
  const key='v2:'+endpoint+(needsId?':'+id:'');
  const saved=await env.CACHE.get(key,'json');
  const keep=saved&&params.type==='card'&&saved.data?.matchEnded?30*24*HOUR:ttl;
  if(saved&&Date.now()-saved.at<keep*1000)return json(saved);
  const fallback=()=>saved?json({...saved,stale:true}):json({error:'unavailable'},503);
  const day='calls:'+new Date().toISOString().slice(0,10);
  let calls=Number(await env.CACHE.get(day))||0;
  if(calls>=95||await env.CACHE.get('fail:'+key))return fallback();
  try{
    let data=[],total=0;
    for(let off=0;off<pages*25;off+=25){
      if(off>0&&calls>=95)break;
      calls++;await env.CACHE.put(day,String(calls),{expirationTtl:2*24*HOUR});
      const u=new URL('https://api.cricapi.com/v1/'+endpoint);
      u.searchParams.set('apikey',env.CRICKET_API_KEY);
      u.searchParams.set(needsId?'id':'offset',needsId?id:String(off));
      const r=await (await fetch(u)).json();
      if(r.status!=='success'||!r.data)throw new Error('api');
      if(r.info?.hitsToday>calls){calls=r.info.hitsToday;await env.CACHE.put(day,String(calls),{expirationTtl:2*24*HOUR})}
      if(needsId){data=r.data;break}
      if(r.info&&r.info.totalRows)total=r.info.totalRows;
      data=data.concat(r.data);
      if(!(r.info?.totalRows>off+25))break;
    }
    if(!needsId)data=[...new Map(data.map(m=>[m.id,m])).values()];
    const fresh={at:Date.now(),data,total};
    await env.CACHE.put(key,JSON.stringify(fresh));
    return json(fresh);
  }catch{
    await env.CACHE.put('fail:'+key,'1',{expirationTtl:300});
    return fallback();
  }
}
