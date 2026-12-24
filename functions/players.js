// Reads the player ranking tables (batters, bowlers, all-rounders) from a rankings page
const clean=s=>String(s).replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>|<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&#?\w+;/g,'').replace(/\s+/g,' ').trim();
const format=t=>/\btests?\b/i.test(t)?'test':/t20/i.test(t)?'t20i':/\bodis?\b|one[- ]day/i.test(t)?'odi':'';
const category=t=>/all[- ]?rounder/i.test(t)?'all':/bowl/i.test(t)?'bowl':/bat(ter|sman|smen|ting)/i.test(t)?'bat':'';
const COUNTRY=/(Afghanistan|Australia|Bangladesh|England|India|Ireland|New Zealand|Pakistan|South Africa|Sri Lanka|West Indies|Zimbabwe|Netherlands|Scotland|Nepal|Namibia|Oman|United Arab Emirates|United States|Canada|Thailand|Papua New Guinea)/;
export function parsePlayers(html){
  const tables={};let date=null;
  const re=/<table[\s\S]*?<\/table>/g;let m,prev=0;
  while((m=re.exec(html))){
    const tb=m[0],before=html.slice(prev,m.index);prev=m.index+tb.length;
    const rows=[...tb.matchAll(/<tr[\s\S]*?<\/tr>/g)].map(r=>[...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(c=>c[1]));
    const hi=rows.findIndex(r=>r.some(c=>/^rating$/i.test(clean(c))));if(hi<0)continue;
    const head=rows[hi].map(c=>clean(c).toLowerCase()),ni=head.findIndex(h=>/^(name|player)$/.test(h)),ri=head.indexOf('rating'),ti=head.findIndex(h=>/^(team|country|nation)$/.test(h));
    if(ni<0)continue;
    const caption=clean((tb.match(/<caption[\s\S]*?<\/caption>/)||[''])[0]),heads=[...before.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/g)].map(h=>clean(h[1]));
    const label=caption+' '+rows.slice(0,hi).flat().map(clean).join(' ');
    const f=format(label)||[...heads].reverse().map(format).find(Boolean),c=category(label)||[...heads].reverse().map(category).find(Boolean);
    if(!f||!c||tables[c+'-'+f])continue;
    const list=[];
    for(const r of rows.slice(hi+1)){
      const name=clean(r[ni]||'').replace(/\(.*?\)/g,'').trim(),rating=clean(r[ri]||'');
      if(!name||!/^\d{2,4}$/.test(rating))continue;
      const where=ti>=0?r[ti]:r[ni],flagged=(String(where).match(/(?:title|alt)="([^"]*)"/g)||[]).join(' ').match(COUNTRY);
      const country=flagged?.[1]||(ti>=0?clean(r[ti]).match(COUNTRY)?.[1]:'')||'';
      list.push({pos:list.length+1,name:name.slice(0,60),country,rating});
    }
    if(list.length>=3){
      tables[c+'-'+f]=list.slice(0,20);
      date=date||clean(tb+html.slice(prev,prev+600)).match(/(?:as of|updated|source:.*?)\D{0,20}(\d{1,2} [A-Z][a-z]+ \d{4})/i)?.[1]||null;
    }
  }
  return {tables,date};
}
