import { parsePlayers } from '../functions/players.js';
import { json } from './core.js';

export const WIKI={'men-test':["ICC_Men's_Test_Team_Rankings",0],'men-odi':["ICC_Men's_ODI_Team_Rankings",0],'men-t20i':["ICC_Men's_T20I_Team_Rankings",0],'women-odi':["ICC_Women's_ODI_and_T20I_Team_Rankings",0],'women-t20i':["ICC_Women's_ODI_and_T20I_Team_Rankings",1]};
export const clean=s=>s.replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>|<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#?\w+;/g,'').replace(/\s+/g,' ').trim();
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
export async function rankings(request,env){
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
export const PLAYER_PAGES={men:"ICC_Men's_Player_Rankings",women:"ICC_Women's_Player_Rankings"};
export async function playerRankings(request,env){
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
