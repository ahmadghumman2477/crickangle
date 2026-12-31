import { json, authed } from './core.js';
import { startOf, allMatches } from './matches.js';

export const NAT=/^(afghanistan|australia|bangladesh|england|india|ireland|new zealand|pakistan|south africa|sri lanka|west indies|zimbabwe|united states( of america)?|usa|namibia|nepal|netherlands|scotland|oman|canada|uganda|kenya|hong kong|united arab emirates|uae|papua new guinea|italy)$/i;
export const isIntl=m=>!/premier league|super league|big bash|t20 league|league t20|\b(ipl|psl|bbl|bpl|cpl|lpl|mlc)\b/i.test(m.name)&&(/\bicc\b|world cup|asia cup|tour of|tri[- ]?series/i.test(m.name)||(m.teams||[]).every(t=>NAT.test(t.trim())));
export async function openMatches(request,env){
  const d=await(await allMatches(new Request(new URL('/api/all',request.url)),env)).json();
  return (d.data||[]).filter(m=>!m.matchStarted&&!m.matchEnded&&!m.hidden&&startOf(m)>Date.now()&&m.teams&&m.teams.length===2&&!m.teams.some(t=>/^tbc$/i.test(t))&&isIntl(m));
}
export async function predict(request,env){
  if(request.method==='POST'){
    const {id,pick}=await request.json().catch(()=>({}));
    if(!/^[\w-]{5,200}$/.test(id||'')||![0,1].includes(pick))return json({error:'bad request'},400);
    if(!(await openMatches(request,env)).some(m=>m.id===id))return json({error:'Voting is closed for this match'},400);
    const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((env.IP_SALT||env.ADMIN_PASSWORD||'')+ip+id)))].slice(0,8).map(b=>b.toString(16)).join('');
    const c=(await env.CACHE.get('pred:'+id,'json'))||[0,0];
    if(!await env.CACHE.get('pv:'+id+':'+h)){c[pick]++;await env.CACHE.put('pred:'+id,JSON.stringify(c),{expirationTtl:5184000});await env.CACHE.put('pv:'+id+':'+h,'1',{expirationTtl:5184000})}
    return json({counts:c});
  }
  const list=(await openMatches(request,env)).sort((a,b)=>startOf(a)-startOf(b)).slice(0,10);
  const items=await Promise.all(list.map(async m=>({id:m.id,name:m.name,teams:m.teams,teamInfo:m.teamInfo,dateTimeGMT:new Date(startOf(m)).toISOString(),venue:m.venue,counts:(await env.CACHE.get('pred:'+m.id,'json'))||[0,0]})));
  return json({items});
}
export const DEFP=[['Which cricket format do you enjoy most?',['Test cricket','One Day Internationals','T20','T10 and The Hundred']],['What wins a Test match most often?',['Strong batting','Quality bowling','Sharp fielding','Smart captaincy']],['How do you mostly follow cricket?',['On TV','Phone apps','Websites','Social media']],['Should more Tests be played as day-night matches?',['Yes','No','Only some of them']],['Which skill is the most exciting to watch?',['Fast bowling','Spin bowling','Big hitting','Brilliant fielding']],['How do you like to watch a match?',['At the ground','With family at home','With friends','Alone with the commentary']]];
export async function curPoll(env){const l=(await env.CACHE.get('poll:list','json'))||[];if(l[0])return l[0];const wk=Math.floor(Date.now()/6048e5),i=wk%DEFP.length;return{id:'d'+i+'-'+wk,q:DEFP[i][0],opts:DEFP[i][1]}}
export async function poll(request,env){
  const p=await curPoll(env);
  if(request.method==='POST'){
    const b=await request.json().catch(()=>({}));
    if(b.id!==p.id||!Number.isInteger(b.pick)||b.pick<0||b.pick>=p.opts.length)return json({error:'Voting is closed for this poll.'},400);
    const ip=request.headers.get('cf-connecting-ip')||'',h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((env.IP_SALT||env.ADMIN_PASSWORD||'')+'p'+ip+p.id)))].slice(0,8).map(x=>x.toString(16)).join(''),c=(await env.CACHE.get('pc:'+p.id,'json'))||p.opts.map(()=>0);
    if(!await env.CACHE.get('pv2:'+p.id+':'+h)){c[b.pick]++;await env.CACHE.put('pc:'+p.id,JSON.stringify(c),{expirationTtl:7776000});await env.CACHE.put('pv2:'+p.id+':'+h,'1',{expirationTtl:7776000})}
    return json({counts:c});
  }
  return json({id:p.id,q:p.q,opts:p.opts,counts:(await env.CACHE.get('pc:'+p.id,'json'))||p.opts.map(()=>0)});
}
export async function polls(request,env,url){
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
