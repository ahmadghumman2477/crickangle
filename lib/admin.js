import { onRequestGet } from '../functions/api/[type].js';
import { json, authed } from './core.js';
import { isIntl } from './polls.js';

export async function site(request,env){
  const saved=(await env.CACHE.get('site:settings','json'))||{};
  if(request.method==='GET')return json(saved);
  if(request.method!=='POST')return json({error:'bad request'},405);
  if(!authed(request,env))return json({error:'no'},401);
  const b=await request.json().catch(()=>({})),next={...saved};
  const limits={breaking:160,link:300,number:12,numberText:160,quote:200,quoteBy:80,quoteLabel:40,numberMore:6000,factText:220,factMore:6000,otdText:220,otdMore:6000,breakingStory:12000};
  for(const [k,n] of Object.entries(limits))if(b[k]!==undefined)next[k]=String(b[k]).trim().slice(0,n);
  if(b.breaking!==undefined&&next.breaking!==saved.breaking)next.breakingAt=Date.now();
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
export async function diag(env){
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
export async function feed(request,env,p){
  if(!authed(request,env))return json({error:'no'},401);
  if(p==='/api/refresh'&&request.method==='POST'){
    for(const k of ['v2:currentMatches','v2:matches','fail:v2:currentMatches','fail:v2:matches','live:snap'])await env.CACHE.delete(k);
    await onRequestGet({request:new Request(new URL('/api/live',request.url)),env,params:{type:'live'}});
    await onRequestGet({request:new Request(new URL('/api/upcoming',request.url)),env,params:{type:'upcoming'}});
  }
  return json(await diag(env));
}
export async function ssProbe(request,env){
  if(!authed(request,env))return json({error:'no'},401);
  try{
    const r=await fetch('https://sportscore.com/api/widget/matches/?sport=cricket&limit=60',{headers:{'user-agent':'CrickAngle/1.0 (+https://crickangle.com)',accept:'application/json'},signal:AbortSignal.timeout(8000)});
    const t=await r.text();
    return json({httpStatus:r.status,characters:t.length,first3500Characters:t.slice(0,3500)});
  }catch{return json({error:'Could not reach SportScore from the site.'},502)}
}
