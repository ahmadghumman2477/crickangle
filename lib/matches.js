import { progress, snapshot } from './live.js';
import { json, authed } from './core.js';

// SportScore list. Returns null when the provider fails.
export async function ssMatches(){
  try{
    const r=await fetch('https://sportscore.com/api/widget/matches/?sport=cricket&limit=80',{headers:{'user-agent':'CrickAngle/1.0 (+https://crickangle.com)',accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if(!r.ok)return null;const d=await r.json();if(!Array.isArray(d.matches))return null;
    return d.matches.filter(m=>m.home&&m.away).map(m=>{
      const s=String(m.status||'').toLowerCase(),live=s==='live'||s==='inprogress',ended=/\b(finished|ended|result|completed?|cancell?ed|abandoned|postponed|abnormal)\b/.test(s),t=String(m.time||'').replace(/(\+00:00|Z)$/,''),sc=x=>x&&x!=='-'?String(x):'',overs=x=>String(x?.at?.(-1)?.overs||'').replace(/^0$/,'');
      return{id:'ss-'+m.home_slug+'-'+m.away_slug+'-'+t.slice(0,10),name:m.home+' vs '+m.away+', '+(m.competition||'Cricket'),teams:[m.home,m.away],matchStarted:live||ended,matchEnded:ended,status:m.status_text||m.status||'',dateTimeGMT:t,venue:'',ss:[sc(m.home_score),sc(m.away_score)],ov:[overs(m.home_innings),overs(m.away_innings)],link:/^\/cricket\//.test(m.url||'')?'https://sportscore.com'+m.url:'',src:'ss'};
    });
  }catch{return null}
}
// One spelling per team, so both providers match
const ALIAS={usa:'unitedstates',unitedstatesofamerica:'unitedstates',uae:'unitedarabemirates',png:'papuanewguinea',usawomen:'unitedstateswomen',uaewomen:'unitedarabemirateswomen'};
const rawKey=n=>String(n).toLowerCase().replace(/&/g,'and').replace(/\(w\)|\bw$/,' women').replace(/\b(cc|cricket( team| club| association)?)\b/g,'').replace(/[^a-z0-9]/g,'');
export const teamKey=n=>ALIAS[rawKey(n)]||rawKey(n);
export const pairKey=m=>(m.teams||[]).map(teamKey).sort().join('|');
export const startOf=m=>Date.parse(String(m.dateTimeGMT||m.date||'').replace(/(T[\d:.]+)$/,'$1Z'))||0;
export const DONE=/\bwon\b|match tied|match drawn|\bdrawn\b|no result|abandon|cancel|postpone|abnormal|walkover/i;
function cdScores(m){
  return(m.teams||[]).map(t=>(m.score||[]).filter(s=>{const i=String(s.inning).toLowerCase();return !i.includes(',')&&i.startsWith(t.toLowerCase())}).map(s=>`${s.r}/${s.w}`).join(' & '));
}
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
    if(s.ss&&(s.ss[0]||s.ss[1])){
      const flip=teamKey(x.teams[0])!==teamKey(s.teams[0]),order=a=>a&&(flip?[a[1],a[0]]:a),theirs=order(s.ss),mine=x.ss||cdScores(x);
      const sum=a=>a.reduce((n,v)=>n+progress(v),0);
      if(sum(theirs)>sum(mine)){x.ss=theirs;x.ov=order(s.ov);x.at=s.at}
    }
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
export async function manualMatch(request,env){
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
export async function allMatches(request,env){
  const snap=await snapshot(env);
  const hidden=new Set(((await env.CACHE.get('site:settings','json'))||{}).hidden||[]),admin=authed(request,env);
  const manual=(await env.CACHE.get('match:manual','json'))||[];
  const data=applyManual(snap.data,manual).filter(m=>admin||!hidden.has(m.id)).map(m=>hidden.has(m.id)?{...m,hidden:true}:m);
  // failed: nothing to show because neither score provider answered
  const failed=!data.length&&!!snap.health&&!snap.health.sportscore?.ok&&!snap.health.cricketdata?.ok;
  return json({data,at:snap.at,stale:Date.now()-snap.at>2e6,failed});
}
